load("config.js");

function normalizeLink(link) {
    if (!link) return "";
    link = link + "";
    if (link.startsWith("//")) return "https:" + link;
    if (link.startsWith("/")) return BASE_URL + link;
    if (!link.startsWith("http")) return BASE_URL + "/" + link;
    return link;
}

function resolveEmbed(pageUrl) {
    try {
        if (typeof Engine !== "undefined" && Engine.newBrowser) {
            var browser = Engine.newBrowser();
            try {
                if (typeof UserAgent !== "undefined") {
                    try { browser.setUserAgent(UserAgent.android()); } catch (e) {
                        try { browser.setUserAgent(UserAgent.android); } catch (e2) {}
                    }
                }
                browser.launch(pageUrl, 8000);
                var reqs = browser.urls() || [];
                for (var i = 0; i < reqs.length; i++) {
                    var u = (reqs[i] || "") + "";
                    if (u.indexOf(".m3u8") > -1 || u.indexOf(".mp4") > -1) {
                        return u;
                    }
                }
            } finally {
                try { browser.close(); } catch (e3) {}
            }
        }
    } catch (err) {}
    return null;
}

function execute(url) {
    if (!url) return Response.error("No track");
    url = normalizeLink(url);
    var postUrl = null;
    var pm = url.match(/#post=(.+)$/);
    if (pm) {
        postUrl = pm[1];
        url = url.replace(/#post=.+$/, "");
    }

    var host = BASE_URL;
    var m = url.match(/^(https?:\/\/[^\/]+)/);
    if (m && m[1]) host = m[1];

    if (url.indexOf(".mp4") > -1 || url.indexOf(".m3u8") > -1 || url.indexOf(".m3u9") > -1) {
        return Response.success({
            data: url,
            type: "native",
            headers: {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36",
                "Referer": host + "/"
            },
            host: host,
            timeSkip: []
        });
    }

    // Try resolving embed stream with VBook browser engine
    var streamUrl = resolveEmbed(postUrl || url);
    if (streamUrl) {
        var streamHost = host;
        var sm = streamUrl.match(/^(https?:\/\/[^\/]+)/);
        if (sm && sm[1]) streamHost = sm[1];

        return Response.success({
            data: streamUrl,
            type: "native",
            headers: {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36",
                "Referer": host + "/"
            },
            host: streamHost,
            timeSkip: []
        });
    }

    return Response.success({
        data: url,
        type: "auto",
        headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36",
            "Referer": host + "/"
        },
        host: host,
        timeSkip: []
    });
}