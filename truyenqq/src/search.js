load('bypass.js');
load('config.js');
function execute(key, page) {
    if (!page) page = '1';

    var response = fetch(BASE_URL + "/frontend/search/search", {
        method: "POST",
        headers: {
            "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
            "X-Requested-With": "XMLHttpRequest"
        },
        body: {
            search: key,
            type: 0
        }
    });

    if (response.ok) {
        var doc = response.html();
        var novelList = [];
        doc.select("li").forEach(function(e) {
            var a = e.select("a").first();
            if (!a) return;
            var name = e.select(".name").text() || a.text();
            var link = a.attr("href");
            var cover = e.select("img").attr("src");
            if (cover && cover.startsWith("//")) {
                cover = "https:" + cover;
            }
            var desc = e.select(".search_info p").last().text() || e.select(".search_info").text();
            if (name && link) {
                novelList.push({
                    name: name.trim(),
                    link: link,
                    description: desc ? desc.trim() : "",
                    cover: cover || "",
                    host: BASE_URL
                });
            }
        });

        if (novelList.length > 0) {
            return Response.success(novelList);
        }
    }

    var url = BASE_URL + "/tim-kiem/trang-" + page + "?q=" + encodeURIComponent(key);
    var doc = bypass(url, fetch(url).html());

    if (doc) {
        var novelList = [];
        var next = doc.select(".page_redirect").select("a:has(p.active) + a").last().text();
        doc.select("#main_homepage .list_grid li").forEach(function(e) {
            var cover = e.select(".book_avatar img").attr("src");
            if (cover && cover.startsWith("//")) {
                cover = "https:" + cover;
            }
            novelList.push({
                name: e.select(".book_name").text(),
                link: e.select(".book_name a").first().attr("href"),
                description: e.select(".last_chapter").text(),
                cover: cover,
                host: BASE_URL 
            });
        });
        return Response.success(novelList, next);
    }

    return null;
}
