load('config.js');

function execute(url, page) {
    if (!page) page = '1';
    let requestUrl = url;

    if (page !== '1') {
        if (requestUrl.includes('page=')) {
            requestUrl = requestUrl.replace(/page=\d+/, 'page=' + page);
        } else {
            requestUrl = requestUrl.includes('?') ? (requestUrl + '&page=' + page) : (requestUrl + '?page=' + page);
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

        // Top tuần/tháng: lấy từ bảng xếp hạng ở trang chủ (?rank=week|month)
        let rank = /[?&]rank=(\w+)/.exec(url);
        if (rank) {
            doc.select('[data-rank-list=' + rank[1] + '] .rank-item a').forEach(a => {
                list.push({
                    name: a.attr('title') || a.text().trim(),
                    link: a.attr('href'),
                    cover: a.select('img').attr('src').replace(/width=\d+/, 'width=300'),
                    description: '',
                    host: BASE_URL
                });
            });
            return Response.success(list);
        }

        // Trang chủ lặp lại khối "Truyện HOT" ở mọi trang -> chỉ lấy section có nhiều truyện nhất
        let container = doc;
        let max = 0;
        doc.select('section').forEach(s => {
            let n = s.select('.manga-card').size();
            if (n > max) { max = n; container = s; }
        });

        container.select('.manga-card').forEach(el => {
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
