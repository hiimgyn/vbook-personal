var API_URL = "https://api.deepseek.com/chat/completions";

// API có hai model; bật/tắt suy nghĩ được tách thành mục riêng "-thinking" trong danh sách chọn.
function applyModel(body, selectedModel) {
    var id = selectedModel || orDefault(typeof model === "undefined" ? "" : model, "deepseek-flash");
    var thinking = /-thinking$/.test(id);
    body.model = id.replace(/-thinking$/, "");
    body.thinking = { type: thinking ? "enabled" : "disabled" };
    if (!thinking) body.temperature = numberOr(typeof temperature === "undefined" ? "" : temperature, 0.7);
}
