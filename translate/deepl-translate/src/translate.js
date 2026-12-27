function execute(text, from, to, source, model, style) {
    if (!text || !text.trim()) return Response.success(text || "");
    var key = typeof deepl_key === "undefined" ? "" : String(deepl_key || "").trim();
    if (!key) return Response.error("Vui lòng thêm DeepL API key trong cài đặt extension");

    var body = { text: [text], target_lang: targetCode(to), preserve_formatting: true };
    if (from && from !== "auto") body.source_lang = from.split("-")[0].toUpperCase();
    if (model) body.model_type = model;
    if (style && style !== "default") body.formality = style;

    // Key của gói Free kết thúc bằng ":fx" và dùng máy chủ riêng.
    var response = fetch("https://" + (/:fx$/.test(key) ? "api-free" : "api") + ".deepl.com/v2/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "DeepL-Auth-Key " + key },
        body: JSON.stringify(body)
    });
    if (response.ok) return Response.success(response.json().translations[0].text);
    if (response.status === 403) return Response.error("DeepL: API key không hợp lệ");
    if (response.status === 456) return Response.error("DeepL: đã hết hạn mức ký tự của tháng");
    if (response.status === 429) return Response.error("DeepL: gửi quá nhanh, hãy thử lại sau");
    var detail = "";
    try { detail = response.json().message || ""; } catch (e) {}
    return Response.error("DeepL HTTP " + response.status + (detail ? ": " + detail : ""));
}

function targetCode(to) {
    return { "en": "EN-US", "pt": "PT-BR", "zh": "ZH-HANS", "zh-TW": "ZH-HANT" }[to] || String(to).toUpperCase();
}
