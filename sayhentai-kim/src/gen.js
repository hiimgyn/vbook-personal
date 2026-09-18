load('config.js');

function execute(url, page) {
    if (!page) page = '1';
    let requestUrl = url;

    if (page !== '1') {
        if (requestUrl.includes('/page/')) {
            requestUrl = requestUrl.replace(/\/page\/\d+/, '/page/' + page);
        } else {
            let clean = requestUrl.replace(/\/+$/, '');
            requestUrl = clean + '/page/' + page + '/';
        }
    }

    let response = fetch(requestUrl, {
        headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
            'Referer': BASE_URL + '/'
        }
    });

    if (response.ok) {
        let doc = response.html();
        let list = [];
        doc.select('.halim-item, article.halim-item').forEach(el => {
            let a = el.select('a[href*="/truyen/"]').first();
            let img = el.select('img').first();
            let title = a.attr('title') || el.select('.entry-title, h2, h3').text().trim();
            let chap = el.select('.episode, .label, .status').first().text().trim();
            let href = a.attr('href');
            let cover = img.attr('data-src') || img.attr('data-original') || img.attr('src');
            if (href && title) {
                list.push({
                    name: title,
                    link: href,
                    cover: cover,
                    description: chap,
                    host: BASE_URL
                });
            }
        });

        let next = '';
        if (list.length >= 10) {
            next = (parseInt(page) + 1) + '';
        }

        return Response.success(list, next);
    }

    return null;
}
