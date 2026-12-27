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
        let nameEl = doc.select('h1');
        let name = nameEl ? nameEl.text().trim() : '';

        let coverEl = doc.select('.movie-poster img, .poster img, .thumb img');
        let cover = coverEl ? (coverEl.attr('src') || coverEl.attr('data-src')) : '';

        let authorEl = doc.select('.author, .director, dd.author');
        let author = (authorEl && authorEl.text().trim()) ? authorEl.text().trim() : 'Đang cập nhật';

        doc.select('.the_tag_list').remove();
        let descEl = doc.select('article.item-content');
        let description = descEl ? descEl.html() : '';

        let statusEl = doc.select('.status, .movie-detail');
        let status = statusEl ? statusEl.text() : '';

        let genres = [];
        let genreEls = doc.select('.movie-detail a[href*="/the-loai/"]');
        if (genreEls) {
            genreEls.forEach(e => {
                let gName = e.text().replace(/^[\s\-\–]+/, '').trim();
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
            detail: 'Tác giả: ' + author + (status ? '<br>' + status.slice(0, 50) : ''),
            host: BASE_URL,
            ongoing: status.toLowerCase().indexOf('hoàn thành') === -1,
            genres: genres
        });
    }

    return null;
}
