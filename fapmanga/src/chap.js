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
        let images = [];
        let seen = {};

        doc.select('img').forEach(el => {
            let src = el.attr('data-src') || el.attr('data-lazy-src') || el.attr('src');
            if (src && (src.includes('cdn.fapmanga.com') || src.includes('/manga/')) && !src.includes('thumb')) {
                if (!seen[src]) {
                    seen[src] = true;
                    images.push(src);
                }
            }
        });

        return Response.success(images);
    }

    return null;
}
