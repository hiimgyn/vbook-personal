load('config.js');

function execute(url) {
    let response = fetch(url, {
        headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36'
        }
    });

    if (response.ok) {
        let doc = response.html();
        let nameEl = doc.select('h1, .post-title h1');
        let name = nameEl ? nameEl.text().trim() : '';

        let coverEl = doc.select('.summary_image img');
        let cover = coverEl ? (coverEl.attr('data-src') || coverEl.attr('src')) : '';

        let authorEl = doc.select('.author-content a, .author-content');
        let author = (authorEl && authorEl.text().trim()) ? authorEl.text().trim() : 'Đang cập nhật';

        let descEl = doc.select('.description-summary, .summary__content');
        let description = descEl ? descEl.html() : '';

        let statusEl = doc.select('.post-status .summary-content');
        let status = statusEl ? statusEl.text().trim() : '';

        let genres = [];
        let genreEls = doc.select('.genres-content a');
        if (genreEls) {
            genreEls.forEach(e => {
                let gName = e.text().trim();
                let href = e.attr('href');
                if (gName && href) {
                    genres.push({
                        title: gName,
                        input: href,
                        script: 'gen.js'
                    });
                }
            });
        }

        return Response.success({
            name: name,
            cover: cover,
            author: author,
            description: description,
            detail: 'Tác giả: ' + author + (status ? '<br>Trạng thái: ' + status : ''),
            host: BASE_URL,
            ongoing: status.indexOf('Hoàn thành') === -1,
            genres: genres
        });
    }

    return null;
}
