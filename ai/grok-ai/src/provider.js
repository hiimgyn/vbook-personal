var API_URL = "https://api.x.ai/v1/chat/completions";
var EFFORT_MODELS = { "grok-4.5": true, "grok-4.6": true, "grok-4.7": true };

// Grok 4.5 trở lên là model suy luận: nhận reasoning_effort, không nhận temperature.
function applyModel(body, selectedModel) {
    body.model = selectedModel || orDefault(typeof model === "undefined" ? "" : model, "grok-4.20-0309-non-reasoning");
    if (EFFORT_MODELS[body.model]) body.reasoning_effort = orDefault(typeof reasoning_effort === "undefined" ? "" : reasoning_effort, "low");
    else body.temperature = numberOr(typeof temperature === "undefined" ? "" : temperature, 0.7);
}
