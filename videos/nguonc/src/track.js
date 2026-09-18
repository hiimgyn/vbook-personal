load("config.js");

function resolveStreamc(embedUrl) {
    try {
        var res = fetch(embedUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Referer": "https://phim.nguonc.com/",
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36"
            },
            body: JSON.stringify({
                action: "bootstrap",
                referrer: "https://phim.nguonc.com/",
                frame_origins: ["https://phim.nguonc.com"],
                request_grant: true,
                playlist_format: "hls",
                pretty_url: true,
                path_chunks: true,
                bootstrap_format: "json"
            })
        });

        if (res && res.ok) {
            var json = res.json();
            var pl = json && json.preissued && json.preissued.playlist;
            if (pl) {
                if (pl.indexOf(".m3u8") === -1) {
                    pl = pl + "?.m3u8";
                }
                return pl;
            }
        }
    } catch (e) {}

    // Fallback using Engine.newBrowser if available
    try {
        if (typeof Engine !== "undefined" && Engine.newBrowser) {
            var browser = Engine.newBrowser();
            try {
                if (typeof UserAgent !== "undefined") {
                    try { browser.setUserAgent(UserAgent.android()); } catch (e) {
                        try { browser.setUserAgent(UserAgent.android); } catch (e2) {}
                    }
                }
                browser.launch(embedUrl, 6000);
                var reqs = browser.urls() || [];
                for (var i = 0; i < reqs.length; i++) {
                    var u = (reqs[i] || "") + "";
                    if (u.indexOf(".m3u8") > -1) {
                        return u;
                    }
                }
            } finally {
                try { browser.close(); } catch (e3) {}
            }
        }
    } catch (e4) {}

    return null;
}

function execute(url) {
    if (!url) return Response.error("No track url");
    url = (url || "") + "";

    var isDirect = url.indexOf(".m3u8") > -1 || url.indexOf(".mp4") > -1;

    if (isDirect) {
        return Response.success({
            data: url,
            type: "native",
            headers: {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36",
                "Referer": "https://phim.nguonc.com/"
            },
            host: BASE_URL,
            timeSkip: []
        });
    }

    if (url.indexOf("streamc.xyz") > -1 || url.indexOf("embed.php") > -1) {
        var hlsUrl = resolveStreamc(url);
        if (hlsUrl) {
            return Response.success({
                data: hlsUrl,
                type: "native",
                headers: {
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36",
                    "Referer": url
                },
                host: BASE_URL,
                timeSkip: []
            });
        }
    }

    return Response.success({
        data: url,
        type: "auto",
        headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36",
            "Referer": "https://phim.nguonc.com/"
        },
        host: BASE_URL,
        timeSkip: []
    });
}
