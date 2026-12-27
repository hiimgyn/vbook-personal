load("common.js");

var API_URL = "https://api.anthropic.com/v1/messages";
// Bản API này vẫn nhận temperature (cho Opus/Sonnet 4.6, Haiku 4.5).
var API_VERSION = "2023-06-01";
var FALLBACK_BETA = "server-side-fallback-2026-07-01";
// sampling: nhận temperature và để tắt suy nghĩ. fallback: bộ lọc an toàn từ chối thì API tự chạy lại bằng model khác.
var SAMPLING_MODELS = { "claude-opus-4-6": true, "claude-sonnet-4-6": true, "claude-haiku-4-5": true };
var FALLBACK_MODELS = {
    "claude-opus-5-6": true, "claude-fable-5-2": true, "claude-sonnet-5-6": true, "claude-opus-5-5": true,
    "claude-fable-5-1": true, "claude-sonnet-5-5": true, "claude-opus-5": true
};

// Messages API dạng stream, kèm vòng lặp tool. Vòng cuối tắt tool để buộc model trả lời.
function execute(messagesJson, selectedModel) {
    var keys = readApiKeys();
    if (keys.length === 0) return Response.error(aiError("no_key"));

    var modelId = selectedModel || orDefault(typeof model === "undefined" ? "" : model, "claude-opus-5-6");
    var messages = JSON.parse(messagesJson).filter(function (m) { return m && m.content; });
    var system = messages.filter(function (m) { return m.role === "system"; }).map(function (m) { return m.content; }).join("\n\n");
    var body = {
        model: modelId,
        max_tokens: numberOr(typeof max_output_tokens === "undefined" ? "" : max_output_tokens, 16000),
        messages: messages.filter(function (m) { return m.role !== "system"; }).map(toClaudeMessage),
        cache_control: { type: "ephemeral" },
        stream: true
    };
    if (system) body.system = system;
    if (SAMPLING_MODELS[modelId]) {
        body.temperature = Math.min(1, numberOr(typeof temperature === "undefined" ? "" : temperature, 0.7));
    } else {
        body.thinking = { type: "adaptive", display: "summarized" };
    }
    if (modelId !== "claude-haiku-4-5") {
        body.output_config = { effort: orDefault(typeof claude_effort === "undefined" ? "" : claude_effort, "medium") };
    }
    if (FALLBACK_MODELS[modelId]) body.fallbacks = "default";
    var tools = readTools().map(function (t) {
        return { name: t.name, description: t.description, input_schema: t.schema };
    });
    if (tools.length > 0) body.tools = tools;

    function headersFor(key) {
        var headers = { "x-api-key": key, "anthropic-version": API_VERSION };
        if (body.fallbacks) headers["anthropic-beta"] = FALLBACK_BETA;
        return headers;
    }

    var keyIndex = 0;
    for (var round = 0; round <= MAX_TOOL_ROUNDS; round++) {
        if (body.tools && round === MAX_TOOL_ROUNDS) body.tool_choice = { type: "none" };
        emitStatus("thinking");
        var opened = openStream(API_URL, keys, keyIndex, headersFor, body);
        if (opened.error) return Response.error(opened.error);
        keyIndex = opened.keyIndex;

        var turn;
        try {
            turn = readTurn(opened.response);
        } catch (e) {
            return Response.error(aiError("server", String(e)));
        }
        if (turn.error) return Response.error(turn.error);
        if (turn.stop === "refusal") return Response.error(aiError("blocked", turn.refusal));
        if (turn.stop === "max_tokens" && (turn.calls.length > 0 || !turn.text)) {
            return Response.error(aiError("empty", "Hết token đầu ra. Hãy tăng Max output tokens trong cài đặt extension."));
        }
        if (turn.stop !== "tool_use") return turn.text ? Response.success("") : Response.error(aiError("empty", turn.stop));

        // Gửi lại nguyên các block (gồm thinking và chữ ký), mọi kết quả tool trong cùng một message.
        body.messages.push({ role: "assistant", content: turn.blocks });
        body.messages.push({
            role: "user",
            content: turn.calls.map(function (call) {
                var result = runTool(call.block.name, call.json);
                return { type: "tool_result", tool_use_id: call.block.id, content: result.text, is_error: result.failed };
            })
        });
    }
    return Response.error(aiError("empty"));
}

function toClaudeMessage(m) {
    if (!m.images || m.images.length === 0) return { role: m.role, content: m.content };
    var parts = m.images.map(function (img) {
        return { type: "image", source: { type: "base64", media_type: img.mime_type, data: img.data } };
    });
    parts.push({ type: "text", text: m.content });
    return { role: m.role, content: parts };
}

function readTurn(response) {
    var turn = { text: "", blocks: [], calls: [], stop: "", refusal: "", error: "" };
    var emit = newEmitter();
    var json = {};
    readEvents(response, function (event) {
        var block = turn.blocks[event.index];
        if (event.type === "content_block_start") {
            turn.blocks[event.index] = event.content_block;
            json[event.index] = "";
        } else if (event.type === "content_block_delta" && block) {
            var delta = event.delta;
            if (delta.type === "text_delta") {
                block.text += delta.text;
                turn.text += delta.text;
                emit.text(delta.text);
            } else if (delta.type === "thinking_delta") {
                block.thinking += delta.thinking;
                emit.reasoning(delta.thinking);
            } else if (delta.type === "signature_delta") {
                block.signature = delta.signature;
            } else if (delta.type === "input_json_delta") {
                json[event.index] += delta.partial_json;
            }
        } else if (event.type === "content_block_stop" && block && block.type === "tool_use") {
            try { block.input = JSON.parse(json[event.index] || "{}"); } catch (e) { block.input = {}; }
            turn.calls.push({ block: block, json: json[event.index] });
        } else if (event.type === "message_delta") {
            turn.stop = String(event.delta.stop_reason || turn.stop);
            var details = event.delta.stop_details;
            if (details && details.category) turn.refusal = String(details.category);
        } else if (event.type === "error") {
            turn.error = aiError(event.error.type === "rate_limit_error" ? "quota" : "server", String(event.error.message || ""));
        }
    });
    turn.blocks = turn.blocks.filter(function (b) { return b; });
    return turn;
}
