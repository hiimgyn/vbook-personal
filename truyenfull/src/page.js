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
        let list = [];
        let truyenIdEl = doc.select("input#truyen-id").first();
        let truyenId = truyenIdEl ? truyenIdEl.attr("value") : "";
        let truyenAsciiEl = doc.select("input#truyen-ascii").first();
        let truyenAscii = truyenAsciiEl ? truyenAsciiEl.attr("value") : "";

        if (truyenId && truyenAscii) {
            let page = doc.select("input#total-page").attr("value");
            if (page) page = parseInt(page, 10); else page = 1;
            for (let i = 1; i <= page; i++) {
                list.push(BASE_URL + "/ajax.php?type=list_chapter&tid=" + truyenId + "&tascii=" + truyenAscii + "&page=" + i + "&totalp=" + page);
            }
            return Response.success(list);
        }

        let cleanUrl = url.endsWith('/') ? url : url + '/';
        let totalPage = 1;
        doc.select(".pagination li a").forEach(a => {
            let href = a.attr("href") || "";
            let m = href.match(/trang-(\d+)/);
            if (m) {
                let p = parseInt(m[1], 10);
                if (p > totalPage) totalPage = p;
            }
        });

        for (let i = 1; i <= totalPage; i++) {
            if (i === 1) {
                list.push(cleanUrl);
            } else {
                list.push(cleanUrl + "trang-" + i + "/#chapter-list");
            }
        }
        return Response.success(list);
    }

    return null;
}