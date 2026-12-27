load("common.js");
load("tools.js");

var MAX_TOOL_ROUNDS = 6;
var BLOCKED_REASONS = { SAFETY: true, PROHIBITED_CONTENT: true, BLOCKLIST: true, RECITATION: true, SPII: true };

// Agent loop, mọi vòng đều stream: token hiện ngay và functionCall gom từ cùng stream đó, nên mỗi
// câu trả lời chỉ gọi API một lần. Vòng cuối tắt tool để buộc model trả lời bằng chữ.
function execute(messagesJson, selectedModel) {
    var keys = geminiApiKeys();
    if (keys.length === 0) return Response.error(aiError("no_key"));

    var modelId = geminiModel(selectedModel);
    var body;
    try {
        body = buildGeminiBody(JSON.parse(messagesJson), modelId);
    } catch (e) {
        return Response.error(aiError("bad_request", "messagesJson không hợp lệ"));
    }
    var declarations = getToolDeclarations();
    if (declarations.length > 0) body.tools = [{ functionDeclarations: declarations }];
    var keyIndex = 0;

    for (var round = 0; round <= MAX_TOOL_ROUNDS; round++) {
        if (round === MAX_TOOL_ROUNDS) body.toolConfig = { functionCallingConfig: { mode: "NONE" } };
        emitStatus("thinking");
        var opened = openStream(modelId, keys, keyIndex, body);
        if (opened.error) return Response.error(opened.error);
        keyIndex = opened.keyIndex;

        var turn = readTurn(opened.response);
        if (turn.error) return Response.error(turn.error);
        if (turn.blocked) return Response.error(aiError("blocked", turn.blocked));
        // Bị cắt vì hết token: tham số tool có thể thiếu nên không chạy.
        if (turn.finishReason === "MAX_TOKENS" && (turn.calls.length > 0 || !turn.text)) {
            return Response.error(aiError("empty", "Hết số token đầu ra trước khi trả lời xong. Hãy tăng Max output tokens trong cài đặt extension."));
        }
        if (turn.calls.length === 0) {
            if (turn.text) return Response.success("");
            return Response.error(aiError("empty", turn.finishReason === "STOP" ? "" : turn.finishReason));
        }

        // Gửi lại nguyên các part của model: thoughtSignature phải còn đúng chỗ.
        body.contents.push({ role: "model", parts: turn.parts });
        var responseParts = [];
        for (var i = 0; i < turn.calls.length; i++) {
            var call = turn.calls[i];
            var args = call.args || {};
            // Gửi type + tool + args thô; app dịch nhãn (vd "Đang đọc chương 42…").
            var statusData = { tool: call.name };
            for (var k in args) if (args.hasOwnProperty(k)) statusData[k] = args[k];
            emitStatus("tool_call", statusData);
            var functionResponse = { name: call.name, response: runTool(call.name, args) };
            if (call.id) functionResponse.id = call.id;
            responseParts.push({ functionResponse: functionResponse });
        }
        body.contents.push({ role: "user", parts: responseParts });
    }
    return Response.error(aiError("empty"));
}

// Mở stream từ key đang dùng, xoay sang key kế khi hết quota hoặc key hỏng.
function openStream(modelId, keys, startIndex, body) {
    var payload = JSON.stringify(body);
    var lastError = "";
    for (var n = 0; n < keys.length; n++) {
        var index = (startIndex + n) % keys.length;
        var response = fetchGemini(GEMINI_BASE + "/" + modelId + ":streamGenerateContent", {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-goog-api-key": keys[index] },
            queries: { "alt": "sse" },
            stream: true,
            timeout: 300000,
            body: payload
        });
        if (response.ok) {
            reportKey(keys[index], "ok");
            return { response: response, keyIndex: index };
        }

        var message = geminiErrorMessage(response);
        var code = geminiErrorCode(response.status, message);
        lastError = aiError(code, message);
        if (code === "quota") reportKey(keys[index], "quota", message);
        else if (code === "key" && response.status !== 403) reportKey(keys[index], "invalid", message);
        else if (code !== "key") return { error: lastError };
    }
    return { error: lastError || aiError("key") };
}

// Đọc một lượt trả lời: emit token chữ, gom part và functionCall.
function readTurn(response) {
    var turn = { parts: [], calls: [], text: "", finishReason: "", blocked: "", error: "" };
    var generating = false;
    var line;
    while ((line = response.readLine()) !== null) {
        line = String(line);
        if (line.indexOf("data:") !== 0) continue;
        var chunk;
        try {
            chunk = JSON.parse(line.substring(5).trim());
        } catch (e) {
            continue;
        }
        if (chunk.error) {
            turn.error = aiError(geminiErrorCode(chunk.error.code || 500, chunk.error.message), String(chunk.error.message || ""));
            return turn;
        }
        if (chunk.promptFeedback && chunk.promptFeedback.blockReason) {
            turn.blocked = String(chunk.promptFeedback.blockReason);
            return turn;
        }
        var candidate = chunk.candidates && chunk.candidates[0];
        if (!candidate) continue;

        var parts = candidate.content && candidate.content.parts ? candidate.content.parts : [];
        for (var i = 0; i < parts.length; i++) {
            var part = parts[i];
            if (!part) continue;
            turn.parts.push(part);
            if (part.functionCall) turn.calls.push(part.functionCall);
            // Gemma trả cả nội dung suy nghĩ (thought: true) — không hiện ra chat.
            if (!part.text || part.thought) continue;
            if (!generating) {
                emitStatus("generating");
                generating = true;
            }
            ai.emitToken(part.text);
            turn.text += part.text;
        }
        if (candidate.finishReason) turn.finishReason = String(candidate.finishReason);
    }
    if (BLOCKED_REASONS[turn.finishReason]) turn.blocked = turn.finishReason;
    return turn;
}
