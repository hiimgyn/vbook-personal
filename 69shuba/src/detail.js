load('config.js');
function execute(url) {
    url = BASE_URL + "/book/" + bookId(url) + ".htm";
    let doc = getDoc(url);
    if (!doc) return loadError();

    let info = doc.select(".booknav2");
    let genre = info.select("a[href*='/novels/class/']").first();
    let genreItem = {
        title: genre.text().trim(),
        input: genre.attr("href"),
        script: "gen.js"
    };
    let rows = info.select("p").map(p => p.text().trim());

    return Response.success({
        name: info.select("h1").text().trim(),
        cover: doc.select(".bookimg2 img").attr("src"),
        author: info.select("a[href*='author']").text().trim(),
        description: doc.select(".navtxt p").first().html(),
        detail: rows.join("<br>"),
        ongoing: doc.select("meta[property='og:novel:status']").attr("content") !== "全本",
        genres: genreItem.title ? [genreItem] : [],
        suggests: genreItem.title ? [{title: "Cùng thể loại", input: genreItem.input, script: "gen.js"}] : [],
        url: url,
        host: BASE_URL
    });
}
