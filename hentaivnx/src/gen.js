load('config.js');

function execute(url, page) {
    if (!page) page = '1';
    let sep = url.includes('?') ? '&' : '?';
    let requestUrl = url + sep + 'page=' + page;

    let response = fetch(requestUrl, {
        headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
            'Referer': BASE_URL + '/'
        }
    });

    if (response.ok) {
        let doc = response.html();
        let next = doc.select('.pagination li.active + li a').text().trim();
        let list = [];

        doc.select('.items .item, .item').forEach(el => {
            let a = el.select('figcaption h3 a, h3 a, a.jtip').first();
            let img = el.select('.image img, img').first();
            let chap = el.select('.chapter a').first().text().trim();
            let href = a.attr('href');
            let name = a.text().trim();

            if (href && name) {
                let cover = img.attr('data-original') || img.attr('src');
                if (cover && cover.startsWith('//')) {
                    cover = 'https:' + cover;
                }
                list.push({
                    name: name,
                    link: href,
                    cover: cover,
                    description: chap,
                    host: BASE_URL
                });
            }
        });

        return Response.success(list, next);
    }

    return null;
}
