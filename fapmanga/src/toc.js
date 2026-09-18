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
        let list = [];

        let items = doc.select('a.chapter-list-item');
        if (items.size() === 0) {
            items = doc.select('a[href*="/chap-"]');
        }

        items.forEach(el => {
            let href = el.attr('href');
            if (href && !href.endsWith('/download') && !el.hasClass('manga-cta')) {
                let name = el.select('.chapter-list-title').text().trim() || el.text().trim();
                list.push({
                    name: name,
                    url: href,
                    host: BASE_URL
                });
            }
        });

        // Reverse so Chapter 1 is first
        list.reverse();

        return Response.success(list);
    }

    return null;
}
