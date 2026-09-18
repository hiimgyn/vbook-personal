load('config.js');
function execute(url) {
    url = url.replace(/^(?:https?:\/\/)?(?:[^@\n]+@)?(?:www\.)?([^:\/\n?]+)/img, BASE_URL);
    let response = fetch(url, {
        headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
            'Referer': BASE_URL + '/'
        }
    });
    if (response.ok) {
        let doc = response.html();
        let genres = [];
        let authorEl = doc.select("a[itemprop=author], .info a[href*='/tac-gia/'], div.info div a").first();
        let authorName = authorEl ? authorEl.text().trim() : "";
        let authorHref = authorEl ? authorEl.attr("href") : "";

        if (authorName) {
            genres.push({
                title: authorName,
                input: authorHref,
                script: "gen.js"
            });
        }
        doc.select(".info a[itemprop=genre], .info a[href*='/the-loai/']").forEach(e => {
            genres.push({
                title: e.text().trim(),
                input: e.attr("href"),
                script: "gen.js"
            });
        });
        let suggests = [];
        if (authorHref) {
            suggests.push({
                title: "Cùng tác giả",
                input: authorHref,
                script: "gen.js"
            });
        }
        var name = doc.select("h1.title, h3.title, h1").first();
        var titleText = name ? name.text().trim() : "";
        var coverImg = doc.select("div.book img, .book img, .books img").first();
        var cover = coverImg ? (coverImg.attr("src") || coverImg.attr("data-image") || "") : "";

        return Response.success({
            name: titleText,
            cover: cover,
            author: authorName || "Đang cập nhật",
            description: doc.select("div.desc-text").html() || "",
            detail: "",
            ongoing: doc.select("div.info").html().indexOf(">Đang ra<") > 0,
            genres: genres,
            suggests: suggests,
            host: BASE_URL
        });
    }
    return null;
}