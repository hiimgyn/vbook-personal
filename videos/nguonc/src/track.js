load("config.js");

function execute(url) {
    if (!url) return Response.error("No track url");
    url = (url || "") + "";

    var isDirect = url.indexOf(".m3u8") > -1 || url.indexOf(".mp4") > -1;

    return Response.success({
        data: url,
        type: isDirect ? "native" : "auto",
        headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36",
            "Referer": "https://phim.nguonc.com/"
        },
        host: BASE_URL,
        timeSkip: []
    });
}
