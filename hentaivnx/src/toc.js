load('config.js');

function execute(url) {
    let response = fetch(url, {
        headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
            'Referer': BASE_URL + '/'
        }
    });

    if (response.ok) {
        let doc = response.html();
        let el = doc.select('.list-chapter a, #nt_listchapter a');
        let chaps = [];

        for (let i = el.size() - 1; i >= 0; i--) {
            let e = el.get(i);
            let name = e.text().trim();
            let href = e.attr('href');
            if (name && href) {
                chaps.push({
                    name: name,
                    url: href.startsWith('http') ? href : BASE_URL + href,
                    host: BASE_URL
                });
            }
        }

        if (chaps.length > 0) {
            return Response.success(chaps);
        }
    }

    return Response.error("Không tìm thấy chương nào!");
}
