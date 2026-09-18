load('config.js');

function execute(url, page) {
    if (!page) page = '1';
    let requestUrl = url;

    if (requestUrl.includes('/page/')) {
        requestUrl = requestUrl.replace(/\/page\/\d+\//, '/page/' + page + '/');
    } else {
        if (requestUrl.includes('?')) {
            let parts = requestUrl.split('?');
            let path = parts[0].replace(/\/+$/, '');
            requestUrl = path + '/page/' + page + '/?' + parts[1];
        } else {
            requestUrl = requestUrl.replace(/\/+$/, '') + '/page/' + page + '/';
        }
    }

    let response = fetch(requestUrl, {
        headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36'
        }
    });

    if (response.ok) {
        let doc = response.html();
        let list = [];
        doc.select('.page-item-detail, .c-tabs-item__content').forEach(el => {
            let a = el.select('h3 a, .post-title a').first();
            let img = el.select('img').first();
            let chap = el.select('.chapter-item, .list-chapter .chapter').first().text().trim();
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
