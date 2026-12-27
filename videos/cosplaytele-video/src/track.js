load("config.js");
load("crypto.js");

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36";

function playNative(url, referer) {
    return Response.success({
        data: url,
        type: "native",
        mimeType: url.indexOf(".m3u8") > -1 ? "application/x-mpegURL" : "",
        headers: { "User-Agent": UA, "Referer": referer },
        host: referer,
        timeSkip: []
    });
}

// Player cossora chỉ gọi m3u8 sau khi bấm play nên không dò request được ("auto" cũng vậy).
// Link nằm sẵn trong trang: videoURL = base64(iv 16 byte + AES-CBC), khoá ở lệnh decryptLink(videoURL, '<khoá>').
// Trang trả 404 nếu thiếu Referer.
function decryptEmbed(embedUrl, referer) {
    try {
        var res = fetch(embedUrl, { headers: { "User-Agent": UA, "Referer": referer } });
        if (!res.ok) return "";
        var html = res.text() + "";
        var data = html.match(/videoURL\s*=\s*['"]([^'"]+)['"]/);
        var key = html.match(/decryptLink\(\s*videoURL\s*,\s*['"]([^'"]+)['"]/);
        if (!data || !key) return "";

        var raw = CryptoJS.enc.Base64.parse(data[1]);
        var iv = CryptoJS.lib.WordArray.create(raw.words.slice(0, 4), 16);
        var body = CryptoJS.lib.WordArray.create(raw.words.slice(4), raw.sigBytes - 16);
        var url = CryptoJS.AES.decrypt({ ciphertext: body }, CryptoJS.enc.Utf8.parse(key[1]), {
            iv: iv,
            mode: CryptoJS.mode.CBC,
            padding: CryptoJS.pad.Pkcs7
        }).toString(CryptoJS.enc.Utf8) + "";
        return /^https?:\/\//.test(url) ? url : "";
    } catch (e) {
        return "";
    }
}

function execute(data) {
    if (!data) return Response.error("No track");
    // chap.js gửi "<embed>#post=<url bài viết>"
    var parts = (data + "").split("#post=");
    var url = parts[0];
    var postUrl = parts[1] || BASE_URL + "/";

    if (/\.(mp4|m3u8)(\?|$)/.test(url)) return playNative(url, BASE_URL + "/");

    var stream = decryptEmbed(url, postUrl);
    if (stream) return playNative(stream, url.match(/^https?:\/\/[^\/]+/)[0] + "/");

    // Không giải mã được: nhúng thẳng player của trang, bấm play để xem.
    return Response.success({
        type: "webview",
        data: JSON.stringify({
            data: '<html><body><iframe src="' + url + '" allowfullscreen></iframe></body></html>',
            host: postUrl,
            embed: url
        }),
        headers: { "User-Agent": UA, "Referer": postUrl },
        host: postUrl,
        timeSkip: []
    });
}
