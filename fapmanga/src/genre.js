load('config.js');

function execute() {
    let response = fetch(BASE_URL + '/the-loai', {
        headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
            'Referer': BASE_URL + '/'
        }
    });

    if (response.ok) {
        let doc = response.html();
        let genres = [];
        doc.select('a[href*="/the-loai/"]').forEach(el => {
            let title = el.text().trim();
            let href = el.attr('href');
            if (title && href && !title.includes('Thể loại')) {
                genres.push({
                    title: title,
                    input: href,
                    script: 'gen.js'
                });
            }
        });
        return Response.success(genres);
    }

    return null;
}
