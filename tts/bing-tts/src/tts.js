// Bing Translator read-aloud. One request reads at most 200 characters (longer -> HTTP 413).
const TOKEN_KEY = "bing_tts_token";

function execute(text, voice) {
    let parts = voice.split(";");
    let name = parts[0];
    let gender = parts[1] || "Female";
    let lang = name.split("-").slice(0, 2).join("-");

    let token = getToken(false);
    if (!token) return Response.error("Bing: không lấy được token");
    let response = speak(text, lang, name, gender, token);
    if (response.status === 401 || response.status === 403) {
        // token expired or rejected: refresh once
        token = getToken(true);
        if (!token) return Response.error("Bing: không lấy được token");
        response = speak(text, lang, name, gender, token);
    }
    if (!response.ok) return Response.error("Bing TTS HTTP " + response.status);
    return Response.success(response.base64());
}

function speak(text, lang, name, gender, token) {
    return fetch("https://www.bing.com/tfettts?isVertical=1&&IG=" + token.IG + "&IID=" + token.IID, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: {
            ssml: "<speak version='1.0' xml:lang='" + lang + "'><voice xml:lang='" + lang + "' xml:gender='" + gender +
                "' name='" + name + "'><prosody rate='-20.00%'>" + escapeXml(text) + "</prosody></voice></speak>",
            token: token.token,
            key: token.key
        }
    });
}

// The translator page hands out a token valid for ~1 h; cache it instead of loading the
// 600 KB page for every sentence.
function getToken(refresh) {
    if (!refresh) {
        let cached = cacheStorage.getItem(TOKEN_KEY);
        if (cached) {
            let t = JSON.parse(cached);
            if (t.expires > Date.now()) return t;
        }
    }
    let response = fetch("https://www.bing.com/translator");
    if (!response.ok) return null;
    let html = response.text();
    let params = /var params_AbusePreventionHelper\s?=\s?(\[.*?]);/.exec(html);
    let ig = /IG:"([A-Z0-9]+)"/.exec(html);
    let iid = /data-iid="(translator\.\d+)"/.exec(html);
    if (!params || !ig || !iid) return null;
    let p = JSON.parse(params[1]);
    let t = {
        IG: ig[1],
        IID: iid[1],
        key: String(p[0]),
        token: p[1],
        // renew a minute before the stated lifetime runs out
        expires: Date.now() + (Number(p[2]) || 3600000) - 60000
    };
    cacheStorage.setItem(TOKEN_KEY, JSON.stringify(t));
    return t;
}

function escapeXml(text) {
    return text.replace(/[<>&'"]/g, function (c) {
        return { "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", "\"": "&quot;" }[c];
    });
}
