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
        let title = doc.select('h1').text().trim();
        let cover = doc.select('.manga-hero-thumb img, .manga-cover img, .poster img, main img').attr('src');
        let desc = doc.select('.manga-desc, .manga-synopsis, .description, .entry-content, .detail-content, .manga-summary').text().trim();

        let genres = [];
        doc.select('a[href*="/the-loai/"]').forEach(el => {
            let t = el.text().trim();
            if (t && !genres.some(g => g.title === t)) {
                genres.push({
                    title: t,
                    input: el.attr('href'),
                    script: 'gen.js'
                });
            }
        });

        return Response.success({
            name: title,
            cover: cover,
            author: 'FapManga',
            description: desc || title,
            detail: '',
            genres: genres,
            ongoing: true,
            host: BASE_URL
        });
    }

    return null;
}
