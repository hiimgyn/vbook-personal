load('config.js');

function execute(url) {
    let response = fetch(url, {
        headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36'
        }
    });

    if (response.ok) {
        let doc = response.html();
        let images = [];
        doc.select('.reading-content img, .page-break img').forEach(e => {
            let src = e.attr('data-src') || e.attr('src') || e.attr('data-lazy-src');
            if (src) {
                src = src.trim();
                if (!src.includes('logo-chuan.jpg') && !src.includes('banner')) {
                    images.push(src);
                }
            }
        });

        if (images.length > 0) {
            return Response.success(images);
        }
    }

    return Response.error("Không tìm thấy ảnh nào trong chương!");
}
