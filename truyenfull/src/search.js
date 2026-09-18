load('config.js');
function execute(key, page) {
    if (!page) page = '1';
    let response = fetch(BASE_URL + "/tim-kiem/", {
        headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
            'Referer': BASE_URL + '/'
        },
        queries: {
            tukhoa: key,
            page: page
        }
    });
    if (response.ok) {
        let doc = response.html();
        let novelList = [];
        let nextEl = doc.select(".pagination > li.active + li > a").first();
        let next = nextEl ? nextEl.text().trim() : null;
        doc.select(".list-truyen div[itemscope], .list-truyen .row").forEach(e => {
            let titleEl = e.select(".truyen-title > a").first();
            let name = titleEl ? titleEl.text().trim() : "";
            let link = titleEl ? titleEl.attr("href") : "";
            if (!name || !link) return;

            let cover = "";
            let img = e.select("img.cover").first();
            if (img) {
                cover = img.attr("src") || "";
            } else {
                let lazy = e.select("[data-image]").first();
                if (lazy) cover = lazy.attr("data-image") || "";
            }

            novelList.push({
                name: name,
                link: link,
                description: e.select(".author").text().trim(),
                cover: cover,
                host: BASE_URL,
            });
        });
        return Response.success(novelList, next);
    }
    return null;
}
