load("common.js");
load("provider.js");

// Chat Completions dạng stream, kèm vòng lặp tool. Vòng cuối tắt tool để buộc model trả lời.
function execute(messagesJson, selectedModel) {
    var keys = readApiKeys();
    if (keys.length === 0) return Response.error(aiError("no_key"));

    var body = {
        messages: toChatMessages(JSON.parse(messagesJson)),
        max_tokens: numberOr(typeof max_output_tokens === "undefined" ? "" : max_output_tokens, 8192),
        stream: true
    };
    applyModel(body, selectedModel);
    var tools = readTools().map(function (t) {
        return { type: "function", function: { name: t.name, description: t.description, parameters: t.schema } };
    });
    if (tools.length > 0) body.tools = tools;

    var keyIndex = 0;
    for (var round = 0; round <= MAX_TOOL_ROUNDS; round++) {
        if (body.tools && round === MAX_TOOL_ROUNDS) body.tool_choice = "none";
        emitStatus("thinking");
        var opened = openStream(API_URL, keys, keyIndex, bearer, body);
        // DeepSeek thinking + tools đòi reasoning_content của mọi lượt cũ, mà app không lưu phần đó:
        // bỏ tool thì API không đòi nữa.
        if (opened.error && round === 0 && body.tools && /reasoning_content/.test(opened.message)) {
            delete body.tools;
            opened = openStream(API_URL, keys, keyIndex, bearer, body);
        }
        if (opened.error) return Response.error(opened.error);
        keyIndex = opened.keyIndex;

        var turn;
        try {
            turn = readTurn(opened.response);
        } catch (e) {
            return Response.error(aiError("server", String(e)));
        }
        if (turn.error) return Response.error(turn.error);
        if (turn.finish === "content_filter") return Response.error(aiError("blocked"));
        if (turn.finish === "length" && (turn.calls.length > 0 || !turn.text)) {
            return Response.error(aiError("empty", "Hết token đầu ra. Hãy tăng Max output tokens trong cài đặt extension."));
        }
        if (turn.calls.length === 0) return turn.text ? Response.success("") : Response.error(aiError("empty", turn.finish));

        var message = { role: "assistant", content: turn.text, tool_calls: turn.calls };
        if (turn.reasoning) message.reasoning_content = turn.reasoning;
        body.messages.push(message);
        turn.calls.forEach(function (call) {
            body.messages.push({
                role: "tool",
                tool_call_id: call.id,
                content: runTool(call.function.name, call.function.arguments).text
            });
        });
    }
    return Response.error(aiError("empty"));
}

function bearer(key) {
    return { "Authorization": "Bearer " + key };
}

function toChatMessages(messages) {
    return messages.filter(function (m) { return m && m.content; }).map(function (m) {
        if (!m.images || m.images.length === 0) return { role: m.role, content: m.content };
        var parts = m.images.map(function (img) {
            return { type: "image_url", image_url: { url: "data:" + img.mime_type + ";base64," + img.data } };
        });
        parts.push({ type: "text", text: m.content });
        return { role: m.role, content: parts };
    });
}

function readTurn(response) {
    var turn = { text: "", reasoning: "", calls: [], finish: "", error: "" };
    var emit = newEmitter();
    readEvents(response, function (event) {
        if (event.error) {
            turn.error = aiError("server", String(event.error.message || event.error));
            return;
        }
        var choice = event.choices && event.choices[0];
        if (!choice) return;
        var delta = choice.delta || {};
        if (delta.reasoning_content) {
            turn.reasoning += delta.reasoning_content;
            emit.reasoning(delta.reasoning_content);
        }
        if (delta.content) {
            turn.text += delta.content;
            emit.text(delta.content);
        }
        // Tham số tool có thể đến thành nhiều mảnh, ghép theo index.
        (delta.tool_calls || []).forEach(function (part, i) {
            var index = part.index === undefined ? i : part.index;
            var call = turn.calls[index] || (turn.calls[index] = { id: "", type: "function", function: { name: "", arguments: "" } });
            if (part.id) call.id = part.id;
            if (part.function && part.function.name) call.function.name = part.function.name;
            if (part.function && part.function.arguments) call.function.arguments += part.function.arguments;
        });
        if (choice.finish_reason) turn.finish = String(choice.finish_reason);
    });
    turn.calls = turn.calls.filter(function (c) { return c; });
    return turn;
}
