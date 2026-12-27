var LLM_NAME = "ChatGPT";
var LLM_ENDPOINT = "https://api.openai.com/v1/chat/completions";
var LLM_DEFAULT_MODEL = "gpt-6-luna";
var LLM_ANALYSIS_MODEL = "gpt-6-luna";
var LLM_SUPPORTS_TEMPERATURE = false;
var LLM_TEMPERATURE_NOTE = "";
var LLM_ROTATE_KEY_STATUSES = { 401: true, 403: true, 429: true };
// Reasoning requests can run for minutes.
var LLM_REASONING_TIMEOUT = 300000;
// minEffort: lowest reasoning_effort the model accepts.
var LLM_MODEL_INFO = {
    "gpt-6-luna": { minEffort: "none" },
    "gpt-6.2-sol": { minEffort: "low" },
    "gpt-6.1-sol": { minEffort: "low" },
    "gpt-6.1-terra": { minEffort: "none" },
    "gpt-6.3-astra": { minEffort: "low" },
    "gpt-6-astra": { minEffort: "low" },
    "gpt-5.5": { minEffort: "none" },
    "gpt-5.4": { minEffort: "none" },
    "gpt-5.4-mini": { minEffort: "none" },
    "gpt-5.2": { minEffort: "none" }
};

function llmAddProviderConfig(config) {
    config[translationConfigKey("reasoning_effort")] = {
        title: "Mức suy luận (reasoning effort)",
        subtitle: "auto: mức thấp nhất model hỗ trợ (nhanh, rẻ). Mức cao dịch kỹ hơn nhưng chậm và tốn token hơn",
        default: "auto",
        values: ["auto", "none", "low", "medium", "high"],
        mode: "select",
        format: "single"
    };
}

// GPT-5 shut down on 11 Dec 2026, GPT-4.1 / 4o shut down on 14 Jan 2027: mapped to OpenAI's own
// replacements so a saved choice keeps working.
var LLM_RETIRED_MODELS = {
    "gpt-5": "gpt-6.2-sol",
    "gpt-5-mini": "gpt-6.1-terra",
    "gpt-5-nano": "gpt-6-luna",
    "gpt-4.1": "gpt-6-luna",
    "gpt-4.1-mini": "gpt-6-luna",
    "gpt-4o": "gpt-6-luna",
    "gpt-4o-mini": "gpt-6-luna"
};

function llmNormalizeModel(model) {
    var selected = String(model || "").trim();
    selected = LLM_RETIRED_MODELS[selected] || selected;
    return LLM_MODEL_INFO[selected] ? selected : LLM_DEFAULT_MODEL;
}

function llmReasoningEffort(minEffort) {
    var effort = "auto";
    try {
        effort = String(localConfig.getItem(translationConfigKey("reasoning_effort")) || "auto");
    } catch (e) {}
    if (effort === "low" || effort === "medium" || effort === "high") return effort;
    return minEffort;
}

// options: { maxTokens, json }; reasoning models take no temperature.
function llmBuildBody(model, systemPrompt, userText, options) {
    options = options || {};
    model = llmNormalizeModel(model);
    var minEffort = LLM_MODEL_INFO[model].minEffort;
    var body = {
        model: model,
        messages: [
            { role: "developer", content: systemPrompt },
            { role: "user", content: userText }
        ],
        max_completion_tokens: options.maxTokens || 4096
    };
    // JSON requests (names, leftovers) are short lookups with a small token limit.
    body.reasoning_effort = options.json ? minEffort : llmReasoningEffort(minEffort);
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
        timeout: body.reasoning_effort && body.reasoning_effort !== "none" ? LLM_REASONING_TIMEOUT : timeout || TRANSLATION_TIMEOUT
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
        var finishReason = choice && choice.finish_reason ? String(choice.finish_reason) : "";
        if (message && message.refusal && !message.content) finishReason = "refusal: " + String(message.refusal);
        return {
            text: message && message.content ? String(message.content) : "",
            finishReason: finishReason,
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
