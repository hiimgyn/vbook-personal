// Dùng chung cho các plugin AI: đọc cài đặt, xoay API key, đọc SSE, gọi tool của app.
var MAX_TOOL_ROUNDS = 6;

function orDefault(value, fallback) {
    return value === undefined || value === null || value === "" ? fallback : value;
}

function numberOr(value, fallback) {
    var n = parseFloat(value);
    return isNaN(n) ? fallback : n;
}

// api_key: app lưu mảng JSON (mode "list"); giá trị cũ có thể là mỗi dòng một key.
function readApiKeys() {
    var raw = typeof api_key === "undefined" ? "" : String(api_key || "");
    var list;
    try {
        list = JSON.parse(raw);
    } catch (e) {
        list = raw.split("\n");
    }
    if (!Array.isArray(list)) list = [list];
    return list.map(function (k) { return String(k || "").trim(); }).filter(function (k) { return k; });
}

function aiError(code, detail) {
    return "ai_error:" + code + (detail ? " - " + detail : "");
}

function errorCode(status, message) {
    if (/credit balance|insufficient balance/i.test(message)) return "quota";
    if (status === 402 || status === 429) return "quota";
    if (status === 401 || status === 403 || (status === 400 && /api key/i.test(message))) return "key";
    if (status === 404) return "model_not_found";
    return status >= 500 ? "server" : "bad_request";
}

// Lỗi có dạng { error: { message } } hoặc { error: "..." }.
function errorMessage(response) {
    var text = "";
    try {
        text = String(response.text() || "");
        var error = JSON.parse(text).error;
        return String((error && error.message) || error || text).substring(0, 300);
    } catch (e) {}
    return text.substring(0, 300) || "HTTP " + response.status;
}

function reportKey(key, status, message) {
    try { localConfig.reportApiKey(key, status, message || ""); } catch (e) {}
}

function emitStatus(type, data) {
    var payload = { type: type };
    for (var k in data || {}) payload[k] = data[k];
    ai.emitStatus(JSON.stringify(payload));
}

// Mở stream bằng key đang dùng; key hỏng hoặc hết quota thì sang key kế tiếp.
// headersFor(key) trả header xác thực. Trả { response, keyIndex } hoặc { error, status, message }.
function openStream(url, keys, start, headersFor, body) {
    var payload = JSON.stringify(body);
    var last = null;
    for (var n = 0; n < keys.length; n++) {
        var index = (start + n) % keys.length;
        var headers = headersFor(keys[index]);
        headers["Content-Type"] = "application/json";
        var options = { method: "POST", headers: headers, body: payload, stream: true, timeout: 300000 };
        var response = fetch(url, options);
        for (var retry = 0; retry < 2 && response.status >= 500; retry++) {
            sleep(1000);
            response = fetch(url, options);
        }
        if (response.ok) {
            reportKey(keys[index], "ok");
            return { response: response, keyIndex: index };
        }
        var message = errorMessage(response);
        var code = errorCode(response.status, message);
        last = { error: aiError(code, message), status: response.status, message: message };
        if (code === "quota") reportKey(keys[index], "quota", message);
        else if (code === "key" && response.status !== 403) reportKey(keys[index], "invalid", message);
        else if (code !== "key") return last;
    }
    return last;
}

// Gọi onEvent(json) cho từng dòng "data:" của SSE.
function readEvents(response, onEvent) {
    var line;
    while ((line = response.readLine()) !== null) {
        line = String(line);
        if (line.indexOf("data:") !== 0) continue;
        var event;
        try {
            event = JSON.parse(line.substring(5).trim());
        } catch (e) {
            continue; // [DONE] hoặc dòng không phải JSON
        }
        onEvent(event);
    }
}

// App khai báo tool theo kiểu Gemini (type viết hoa); OpenAI và Claude cần JSON Schema chữ thường.
function toJsonSchema(schema) {
    if (!schema || typeof schema !== "object") return schema;
    if (Array.isArray(schema)) return schema.map(toJsonSchema);
    var out = {};
    for (var k in schema) {
        out[k] = k === "type" && typeof schema[k] === "string" ? schema[k].toLowerCase() : toJsonSchema(schema[k]);
    }
    return out;
}

// [{ name, description, schema }] các tool người dùng đang bật.
function readTools() {
    var list;
    try { list = ai.getToolList() || []; } catch (e) { list = []; }
    return list.map(function (t) {
        var schema = toJsonSchema(t.parameters || {});
        schema.type = "object";
        if (!schema.properties) schema.properties = {};
        return { name: t.name, description: t.description || "", schema: schema };
    });
}

// Chạy tool với tham số dạng chuỗi JSON, trả { text, failed } để gửi lại cho model.
function runTool(name, argsJson) {
    var args;
    try {
        args = JSON.parse(argsJson || "{}");
    } catch (e) {
        return { text: JSON.stringify({ error: "invalid_json", input: argsJson }), failed: true };
    }
    var status = { tool: name };
    for (var k in args) if (k !== "type") status[k] = args[k];
    emitStatus("tool_call", status);
    try {
        var result = ai.executeTool(name, args);
        return { text: JSON.stringify(result === undefined ? null : result), failed: !!(result && result.error) };
    } catch (e) {
        return { text: JSON.stringify({ error: String(e) }), failed: true };
    }
}

// Phát chữ trả lời / phần suy nghĩ ra màn chat.
function newEmitter() {
    var started = false;
    return {
        text: function (token) {
            if (!token) return;
            if (!started) emitStatus("generating");
            started = true;
            ai.emitToken(token);
        },
        reasoning: function (text) {
            if (text) emitStatus("reasoning", { text: text });
        }
    };
}
