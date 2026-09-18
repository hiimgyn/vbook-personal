load('config.js');

function execute(key, page) {
    if (!page) page = '1';
    let url = BASE_URL + '/?s=' + encodeURIComponent(key);
    if (page !== '1') {
        url += '&page=' + page;
    }

    let response = fetch(url, {
        headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
            'Referer': BASE_URL + '/'
        }
    });

    if (response.ok) {
        let doc = response.html();
        let list = [];
        doc.select('.manga-card, article.manga-card').forEach(el => {
            let a = el.select('a.manga-card-link, a[href*="/truyen-hentai/"]').first();
            if (!a) a = el.select('a').first();
            let img = el.select('img').first();
            let titleEl = el.select('.title').first();
            let title = titleEl ? titleEl.text().trim() : (a ? (a.attr('title') || a.text().trim()) : '');
            let metaEl = el.select('.meta').first() || el.select('.manga-card-views').first();
            let meta = metaEl ? metaEl.text().trim() : '';
            let href = a ? a.attr('href') : null;
            let cover = img ? (img.attr('data-src') || img.attr('data-lazy-src') || img.attr('src')) : '';
            if (href && title) {
                list.push({
                    name: title,
                    link: href,
                    cover: cover,
                    description: meta,
                    host: BASE_URL
                });
            }
        });

        let next = '';
        if (list.length >= 12) {
            next = (parseInt(page) + 1) + '';
        }

        return Response.success(list, next);
    }

    return null;
}
