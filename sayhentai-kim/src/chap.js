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
        doc.select('.contentimg img, .imageload img, .content-chap img, #chapter_content img, .chapter-content img, .reading-detail img, .halim-content img').forEach(e => {
            let src = e.attr('data-src') || e.attr('data-original') || e.attr('data-cdn') || e.attr('src');
            if (src) {
                src = src.trim();
                if (!src.startsWith('data:') && !src.includes('banner') && !src.includes('logo')) {
                    if (!seen[src]) {
                        seen[src] = true;
                        images.push(src);
                    }
                }
            }
        });

        if (images.length > 0) {
            return Response.success(images);
        }
    }

    return Response.error("Không tìm thấy ảnh nào trong chương!");
}
