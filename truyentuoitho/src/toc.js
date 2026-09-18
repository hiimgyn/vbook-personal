load('config.js');

function execute(url) {
    let cleanUrl = url.replace(/\/+$/, '');
    let chaps = [];

    // Try POST ajax/chapters/ which is standard for Madara
    let ajaxUrl = cleanUrl + '/ajax/chapters/';
    let resAjax = fetch(ajaxUrl, {
        method: 'POST',
        headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
            'X-Requested-With': 'XMLHttpRequest'
        }
    });

    if (resAjax.ok) {
        let doc = resAjax.html();
        let el = doc.select('.wp-manga-chapter a, li.wp-manga-chapter a');
        for (let i = el.size() - 1; i >= 0; i--) {
            let e = el.get(i);
            let name = e.text().trim();
            let href = e.attr('href');
            if (name && href) {
                chaps.push({
                    name: name,
                    url: href,
                    host: BASE_URL
                });
            }
        }
    }

    // Fallback if ajax didn't return chapters
    if (chaps.length === 0) {
        let resHtml = fetch(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36'
            }
        });
        if (resHtml.ok) {
            let doc = resHtml.html();
            let el = doc.select('.wp-manga-chapter a, li.wp-manga-chapter a');
            for (let i = el.size() - 1; i >= 0; i--) {
                let e = el.get(i);
                let name = e.text().trim();
                let href = e.attr('href');
                if (name && href) {
                    chaps.push({
                        name: name,
                        url: href,
                        host: BASE_URL
                    });
                }
            }
        }
    }

    if (chaps.length > 0) {
        return Response.success(chaps);
    }

    return Response.error("Không tìm thấy chương nào!");
}
