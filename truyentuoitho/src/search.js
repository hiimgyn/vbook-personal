load('config.js');

function execute(key, page) {
    if (!page) page = '1';
    let url = BASE_URL + '/page/' + page + '/?s=' + encodeURIComponent(key) + '&post_type=wp-manga';

    let response = fetch(url, {
        headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36'
        }
    });

    if (response.ok) {
        let doc = response.html();
        let list = [];
        doc.select('.c-tabs-item__content, .search-wrap .row, .page-item-detail').forEach(el => {
            let a = el.select('h3 a, .post-title a').first();
            let img = el.select('img').first();
            let chap = el.select('.chapter-item, .latest-chap').first().text().trim();
            if (a.attr('href')) {
                list.push({
                    name: a.text().trim(),
                    link: a.attr('href'),
                    cover: img.attr('data-src') || img.attr('src'),
                    description: chap,
                    host: BASE_URL
                });
            }
        });

        let next = '';
        if (list.length >= 6) {
            next = (parseInt(page) + 1) + '';
        }

        return Response.success(list, next);
    }

    return null;
}
