// Microsoft Translator qua dịch vụ của trình duyệt Edge, không cần API key.
var CODES = { "zh": "zh-Hans", "zh-TW": "zh-Hant", "tl": "fil", "no": "nb", "sr": "sr-Cyrl", "mn": "mn-Cyrl" };

function execute(text, from, to, source, model, style) {
    if (!text || !text.trim()) return Response.success(text || "");
    from = !from || from === "auto" ? "" : CODES[from] || from;
    to = CODES[to] || to;

    var response = fetch("https://edge.microsoft.com/translate/translatetext?from=" + from + "&to=" + to + "&isEnterpriseClient=false", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(text.split("\n")) // mỗi dòng một phần tử để giữ nguyên xuống dòng
    });
    if (!response.ok) return Response.error("Edge Translate HTTP " + response.status);
    return Response.success(response.json().map(function (line) {
        return line.translations[0].text;
    }).join("\n"));
}
