var LLM_NAME = "DeepSeek";
var LLM_ENDPOINT = "https://api.deepseek.com/chat/completions";
var LLM_DEFAULT_MODEL = "deepseek-flash";
var LLM_ANALYSIS_MODEL = "deepseek-flash";
var LLM_SUPPORTS_TEMPERATURE = true;
var LLM_TEMPERATURE_NOTE = "; bị bỏ qua với các model thinking";
var LLM_ROTATE_KEY_STATUSES = { 401: true, 402: true, 403: true, 429: true };
// Reasoning requests can run for minutes.
var LLM_REASONING_TIMEOUT = 300000;
// The API only has two models; thinking on/off is exposed as separate picker entries.
var LLM_MODEL_INFO = {
    "deepseek-flash": { apiModel: "deepseek-flash", thinking: false },
    "deepseek-flash-thinking": { apiModel: "deepseek-flash", thinking: true },
    "deepseek-v4-pro": { apiModel: "deepseek-v4-pro", thinking: false },
    "deepseek-v4-pro-thinking": { apiModel: "deepseek-v4-pro", thinking: true }
};

function llmAddProviderConfig(config) {}

function llmNormalizeModel(model) {
    var selected = String(model || "").trim();
    return LLM_MODEL_INFO[selected] ? selected : LLM_DEFAULT_MODEL;
}

// options: { temperature, maxTokens, json }
function llmBuildBody(model, systemPrompt, userText, options) {
    options = options || {};
    var info = LLM_MODEL_INFO[llmNormalizeModel(model)];
    // JSON requests (names, leftovers) are short lookups with a small token limit.
    var thinking = info.thinking && !options.json;
    var body = {
        model: info.apiModel,
        messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userText }
        ],
        max_tokens: options.maxTokens || 4096,
        stream: false,
        thinking: { type: thinking ? "enabled" : "disabled" }
    };
    if (!thinking && options.temperature !== undefined) body.temperature = options.temperature;
    if (options.json) body.response_format = { type: "json_object" };
    return body;
}

function llmRequestOptions(apiKey, body, timeout) {
    return {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + apiKey
        },
        body: JSON.stringify(body),
        timeout: body.thinking.type === "enabled" ? LLM_REASONING_TIMEOUT : timeout || TRANSLATION_TIMEOUT
    };
}

// Sends the request without waiting for the answer: that comes from llmRequest, given this as sent.
function llmSend(apiKey, body, timeout) {
    return fetch(LLM_ENDPOINT, llmRequestOptions(apiKey, body, timeout));
}

// Tries each key in order; rotates on auth/quota errors. sent: the first key's request, already on
// its way (llmSend). Returns { text, finishReason, error, keyIndex, status }, status on errors only.
function llmRequest(apiKeys, body, timeout, sent) {
    var lastError = "";
    var lastStatus = 0;
    for (var keyIndex = 0; keyIndex < apiKeys.length; keyIndex++) {
        var response;
        try {
            response = keyIndex === 0 && sent && !translationIsServerError(sent.status)
                ? sent
                : translationFetch(LLM_ENDPOINT, llmRequestOptions(apiKeys[keyIndex], body, timeout), 1);
        } catch (e) {
            return { text: "", finishReason: "", error: LLM_NAME + ": " + String(e), keyIndex: keyIndex };
        }

        if (!response.ok) {
            lastStatus = response.status;
            lastError = llmApiError(response);
            translationReportKey(apiKeys[keyIndex], response.status, lastError);
            if (LLM_ROTATE_KEY_STATUSES[response.status]) continue;
            return { text: "", finishReason: "", error: lastError, keyIndex: keyIndex, status: lastStatus };
        }

        translationReportKey(apiKeys[keyIndex], 200);
        var data;
        try {
            data = JSON.parse(response.text());
        } catch (e2) {
            return { text: "", finishReason: "", error: LLM_NAME + " trả về dữ liệu không hợp lệ", keyIndex: keyIndex, status: 200 };
        }

        var choice = data && data.choices && data.choices.length > 0 ? data.choices[0] : null;
        var message = choice && choice.message ? choice.message : null;
        return {
            text: message && message.content ? String(message.content) : "",
            finishReason: choice && choice.finish_reason ? String(choice.finish_reason) : "",
            error: "",
            keyIndex: keyIndex
        };
    }
    return { text: "", finishReason: "", error: lastError || "Không có " + LLM_NAME + " API key khả dụng", keyIndex: -1, status: lastStatus };
}

function llmApiError(response) {
    var message = "";
    try {
        var data = JSON.parse(response.text());
        if (data && data.error && data.error.message) message = String(data.error.message);
    } catch (e) {}
    return translationHttpError(LLM_NAME, response.status, message);
}
