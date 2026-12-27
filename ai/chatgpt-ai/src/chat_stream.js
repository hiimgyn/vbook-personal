load("common.js");

var API_URL = "https://api.openai.com/v1/responses";
// Mức suy luận thấp nhất mà model nhận; model không có ở đây dùng "low".
var MIN_EFFORT = {
    "gpt-6-luna": "none", "gpt-6.1-terra": "none", "gpt-5.5": "none",
    "gpt-5.4": "none", "gpt-5.4-mini": "none", "gpt-5.2": "none"
};

// Responses API dạng stream, kèm vòng lặp tool. Vòng cuối tắt tool để buộc model trả lời.
function execute(messagesJson, selectedModel) {
    var keys = readApiKeys();
    if (keys.length === 0) return Response.error(aiError("no_key"));

    var modelId = selectedModel || orDefault(typeof model === "undefined" ? "" : model, "gpt-6-luna");
    var effort = orDefault(typeof reasoning_effort === "undefined" ? "" : reasoning_effort, "auto");
    var messages = JSON.parse(messagesJson).filter(function (m) { return m && m.content; });
    var body = {
        model: modelId,
        instructions: messages.filter(function (m) { return m.role === "system"; }).map(function (m) { return m.content; }).join("\n\n"),
        input: messages.filter(function (m) { return m.role !== "system"; }).map(toInput),
        reasoning: { effort: effort === "auto" ? MIN_EFFORT[modelId] || "low" : effort },
        max_output_tokens: numberOr(typeof max_output_tokens === "undefined" ? "" : max_output_tokens, 8192),
        // Không lưu hội thoại phía OpenAI; phần suy luận mã hoá được gửi lại trong vòng lặp tool.
        store: false,
        include: ["reasoning.encrypted_content"],
        stream: true
    };
    var tools = readTools().map(function (t) {
        return { type: "function", name: t.name, description: t.description, parameters: t.schema, strict: false };
    });
    if (tools.length > 0) body.tools = tools;

    var keyIndex = 0;
    for (var round = 0; round <= MAX_TOOL_ROUNDS; round++) {
        if (body.tools && round === MAX_TOOL_ROUNDS) body.tool_choice = "none";
        emitStatus("thinking");
        var opened = openStream(API_URL, keys, keyIndex, bearer, body);
        if (opened.error) return Response.error(opened.error);
        keyIndex = opened.keyIndex;

        var turn;
        try {
            turn = readTurn(opened.response);
        } catch (e) {
            return Response.error(aiError("server", String(e)));
        }
        if (turn.error) return Response.error(turn.error);
        if (turn.incomplete === "content_filter") return Response.error(aiError("blocked"));
        if (turn.incomplete && (turn.calls.length > 0 || !turn.text)) {
            return Response.error(aiError("empty", "Hết token đầu ra. Hãy tăng Max output tokens trong cài đặt extension."));
        }
        if (turn.calls.length === 0) return turn.text ? Response.success("") : Response.error(aiError("empty"));

        body.input = body.input.concat(turn.items);
        turn.calls.forEach(function (call) {
            body.input.push({ type: "function_call_output", call_id: call.call_id, output: runTool(call.name, call.arguments).text });
        });
    }
    return Response.error(aiError("empty"));
}

function bearer(key) {
    return { "Authorization": "Bearer " + key };
}

function toInput(m) {
    if (!m.images || m.images.length === 0) return { role: m.role, content: m.content };
    var parts = m.images.map(function (img) {
        return { type: "input_image", image_url: "data:" + img.mime_type + ";base64," + img.data };
    });
    parts.push({ type: "input_text", text: m.content });
    return { role: m.role, content: parts };
}

function readTurn(response) {
    var turn = { text: "", items: [], calls: [], incomplete: "", error: "" };
    var emit = newEmitter();
    readEvents(response, function (event) {
        if (event.type === "response.output_text.delta" || event.type === "response.refusal.delta") {
            turn.text += event.delta;
            emit.text(event.delta);
        } else if (event.type === "response.output_item.done") {
            turn.items.push(event.item);
            if (event.item.type === "function_call") turn.calls.push(event.item);
        } else if (event.type === "response.incomplete") {
            var details = event.response && event.response.incomplete_details;
            turn.incomplete = String((details && details.reason) || "max_output_tokens");
        } else if (event.type === "response.failed" || event.type === "error") {
            var error = (event.response && event.response.error) || event.error || event;
            turn.error = aiError(/rate_limit|quota/.test(error.code || "") ? "quota" : "server", String(error.message || ""));
        }
    });
    return turn;
}
