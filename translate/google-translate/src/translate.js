// Google Translate (web), không cần API key.
var HOME = "https://translate.google.com/";
var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36";
var TOKEN_KEY = "google_token";
var TOKEN_LIFE = 10 * 60 * 1000;

function execute(text, from, to, source, model, style) {
    if (!text || !text.trim()) return Response.success(text || "");
    var response = request(text, from || "auto", to, false);
    if (response && !response.ok) response = request(text, from || "auto", to, true);
    if (!response) return Response.error("Google Translate: không lấy được token");
    if (!response.ok) return Response.error("Google Translate HTTP " + response.status);

    var translated = parseResult(response.text());
    return translated ? Response.success(translated) : Response.error("Google Translate không trả về bản dịch");
}

function request(text, from, to, refresh) {
    var token = getToken(refresh);
    if (!token) return null;
    var payload = JSON.stringify([[["MkEWBc", JSON.stringify([[text, from, to, 1], []]), null, "generic"]]]);
    return fetch(HOME + "_/TranslateWebserverUi/data/batchexecute?rpcids=MkEWBc&source-path=%2F&f.sid=" + encodeURIComponent(token.sid) +
        "&bl=" + encodeURIComponent(token.bl) + "&hl=vi&soc-app=1&soc-platform=1&soc-device=1&rt=c", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8", "Referer": HOME, "User-Agent": UA },
        body: "f.req=" + encodeURIComponent(payload)
    });
}

// Mỗi câu là một phần tử; phần tử có cờ [2] đứng sau một dấu cách, xuống dòng nằm sẵn trong chữ.
function parseResult(raw) {
    var lines = String(raw).split("\n");
    for (var i = 0; i < lines.length; i++) {
        if (lines[i].indexOf('"wrb.fr"') < 0) continue;
        var data = JSON.parse(JSON.parse(lines[i])[0][2] || "null");
        var parts = data && data[1] && data[1][0] && data[1][0][0] && data[1][0][0][5];
        if (!parts) return "";
        var out = "";
        parts.forEach(function (p) {
            if (p[2] && out && !/\s$/.test(out)) out += " ";
            out += p[0] || "";
        });
        return out;
    }
    return "";
}

function getToken(refresh) {
    if (!refresh) {
        var cached = JSON.parse(cacheStorage.getItem(TOKEN_KEY) || "null");
        if (cached && cached.expires > Date.now()) return cached;
    }
    var response = fetch(HOME, { headers: { "User-Agent": UA } });
    if (!response.ok) return null;
    var html = response.text();
    var sid = /"FdrFJe":"(.*?)"/.exec(html);
    var bl = /"cfb2h":"(.*?)"/.exec(html);
    if (!sid || !bl) return null;
    var token = { sid: sid[1], bl: bl[1], expires: Date.now() + TOKEN_LIFE };
    cacheStorage.setItem(TOKEN_KEY, JSON.stringify(token));
    return token;
}
