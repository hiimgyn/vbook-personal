// Dùng chung cho chat_stream.js: dựng URL + body Gemini từ danh sách
// message chuẩn của vBook ([{role:"system"|"user"|"assistant", content}]).

var GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

// App tự inject mỗi config key thành biến toàn cục `const <key> = "<value>"`
// (không có localConfig.getItem). Các hàm dưới đọc thẳng biến đó; cfg() bọc lại
// để an toàn khi biến chưa được inject (typeof undefined).
function cfg(value, fallback) {
    return (typeof value !== "undefined" && value !== null && value !== "") ? value : fallback;
}

// Ưu tiên model app truyền xuống (người dùng chọn trong màn chat), sau đó config.
// Models Google has shut down or dropped from the list, mapped to their replacements so
// a previously saved choice keeps working.
var RETIRED_MODELS = {
    "gemini-4-argon": "gemini-4-carbon",
    "gemini-3.7-flash": "gemini-3.8-flash",
    "gemini-3.5-flash": "gemini-3.6-flash",
    "gemini-2.5-pro": "gemini-3.8-flash",
    "gemini-2.5-flash": "gemini-3.5-flash-lite",
    "gemini-flash-lite-latest": "gemini-3.5-flash-lite",
    "gemini-2.0-flash": "gemini-3.5-flash-lite",
    "gemini-2.0-flash-lite": "gemini-3.5-flash-lite"
};

function geminiModel(override) {
    var selected = override || cfg(typeof model !== "undefined" ? model : "", "gemini-3.5-flash-lite");
    return RETIRED_MODELS[selected] || selected;
}

// api_key là list (mode "list") — app lưu dạng JSON array ["k1","k2"].
// Tolerant: nếu không phải JSON hợp lệ (giá trị cũ) thì tách theo dòng.
function geminiApiKeys() {
    var raw = cfg(typeof api_key !== "undefined" ? api_key : "", "");
    if (!raw) return [];

    var arr;
    try {
        arr = JSON.parse(raw);
    } catch (e) {
        arr = raw.split("\n");
    }
    if (!Array.isArray(arr)) arr = [String(arr)];

    var keys = [];
    for (var i = 0; i < arr.length; i++) {
        var k = String(arr[i]).trim();
        if (k) keys.push(k);
    }
    return keys;
}

// Số hợp lệ từ 1 giá trị config (string), fallback nếu rỗng/không hợp lệ.
function configNumber(value, fallback) {
    if (value === null || value === undefined || value === "") return fallback;
    var n = parseFloat(value);
    return isNaN(n) ? fallback : n;
}

// Chuyển messages vBook -> body Gemini. System gộp vào systemInstruction,
// user/assistant -> contents với role user/model.
function buildGeminiBody(messages, modelId) {
    var systemParts = [];
    var contents = [];
    for (var i = 0; i < messages.length; i++) {
        var m = messages[i];
        if (!m || !m.content) continue;
        if (m.role === "system") {
            systemParts.push(m.content);
        } else {
            var parts = [];
            for (var j = 0; m.images && j < m.images.length; j++) {
                parts.push({ inlineData: { mimeType: m.images[j].mime_type, data: m.images[j].data } });
            }
            parts.push({ text: m.content });
            contents.push({ role: m.role === "assistant" ? "model" : "user", parts: parts });
        }
    }

    var body = {
        contents: contents,
        generationConfig: {
            temperature: configNumber(typeof temperature !== "undefined" ? temperature : null, 0.7),
            topP: configNumber(typeof top_p !== "undefined" ? top_p : null, 0.95),
            topK: configNumber(typeof top_k !== "undefined" ? top_k : null, 40),
            maxOutputTokens: configNumber(typeof max_output_tokens !== "undefined" ? max_output_tokens : null, 8192)
        }
    };

    // Mức suy nghĩ (Gemini 3): low = nhanh/rẻ, high = kỹ hơn/chậm hơn.
    var thinkingLevel = cfg(typeof thinking_level !== "undefined" ? thinking_level : "", "low");
    // Gemini 2.x takes thinkingBudget instead and rejects thinkingLevel.
    var supportsThinkingLevel = String(modelId || "").indexOf("gemini-2.") !== 0;
    if (supportsThinkingLevel && (thinkingLevel === "low" || thinkingLevel === "high")) {
        // Gemma 4 only switches thinking on ("high") or off ("minimal").
        if (String(modelId || "").indexOf("gemma-") === 0 && thinkingLevel === "low") thinkingLevel = "minimal";
        body.generationConfig.thinkingConfig = { thinkingLevel: thinkingLevel };
    }

    if (systemParts.length > 0) {
        body.systemInstruction = { parts: [{ text: systemParts.join("\n\n") }] };
    }

    return body;
}

// Gemma 4 trên Gemini API hay trả 500/503 ngẫu nhiên; gọi lại thường qua.
var SERVER_ERROR_RETRIES = 2;

function fetchGemini(url, options) {
    var res = fetch(url, options);
    for (var attempt = 0; attempt < SERVER_ERROR_RETRIES && (res.status === 500 || res.status === 503); attempt++) {
        res = fetch(url, options);
    }
    return res;
}

// Mã lỗi chuẩn "ai_error:<code>" để app tự dịch nhãn. Google báo key sai/hết hạn bằng 400.
function geminiErrorCode(status, message) {
    if (status === 429) return "quota";
    if (status === 401 || status === 403) return "key";
    if (status === 400) return /api key/i.test(message || "") ? "key" : "bad_request";
    if (status === 404) return "model_not_found";
    if (status >= 500) return "server";
    return "http_" + status;
}

function geminiErrorMessage(response) {
    var text = "";
    try {
        text = String(response.text() || "");
        var data = JSON.parse(text);
        if (Array.isArray(data)) data = data[0];
        if (data && data.error && data.error.message) return String(data.error.message);
    } catch (e) {}
    return text.substring(0, 300);
}

// Báo cho nhóm API key đã liên kết: "quota" cho key nghỉ, "invalid" tắt key. Không tắt vì 403
// (có thể do khu vực hoặc quyền dùng model). Key tự nhập thì không có tác dụng.
function reportKey(key, status, message) {
    try {
        localConfig.reportApiKey(key, status, message || "");
    } catch (e) {}
}

function aiError(code, message) {
    if (message) return "ai_error:" + code + " - " + message;
    return "ai_error:" + code;
}
