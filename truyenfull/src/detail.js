load('config.js');
function execute(url) {
    url = url.replace(/^(?:https?:\/\/)?(?:[^@\n]+@)?(?:www\.)?([^:\/\n?]+)/img, BASE_URL);
    let response = fetch(url);
    if (response.ok) {
        let doc = response.html();
        let genres = [];
        let author = doc.select("a[itemprop=author]");
        genres.push({
            title: author.text(),
            input: author.attr("href"),
            script: "gen.js"
        });
        doc.select(".info a[itemprop=genre]").forEach(e => {
            genres.push({
                title: e.text(),
                input: e.attr("href"),
                script: "gen.js"
            });
        });
        let suggests = [];
        suggests.push({
            title: "Cùng tác giả",
            input: author.attr('href'),
            script: "gen.js"
        });
        var name = doc.select("h1.title, h3.title, h1").first();
        var titleText = name ? name.text().trim() : "";
        var coverImg = doc.select("div.book img, .book img, .books img").first();
        var cover = coverImg ? (coverImg.attr("src") || coverImg.attr("data-image") || "") : "";

        return Response.success({
            name: titleText,
            cover: cover,
            author: doc.select("div.info div a").first().text(),
            description: doc.select("div.desc-text").html(),
            detail: "",
            ongoing: doc.select("div.info").html().indexOf(">Đang ra<") > 0,
            genres: genres,
            suggests: suggests,
            host: BASE_URL
        });
    }
    return null;
}