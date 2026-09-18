load('config.js');

function execute(url) {
    let match = /series\/([^\/\?#]+)\/([^\/\?#]+)/.exec(url);
    if (!match) return Response.error("Đường dẫn chương không hợp lệ");
    let seriesSlug = match[1];
    let chapterSlug = match[2];

    let res = fetch(API_URL + '/chapter/' + seriesSlug + '/' + chapterSlug, {
        headers: {
            'Referer': BASE_URL + '/',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36'
        }
    });

    if (!res.ok) return Response.error("Không thể tải nội dung chương (HTTP " + res.status + ")");

    let json = res.json();
    if (json.paywall) {
        return Response.error("Chương này đang bị khóa trả phí trên OmegaScans!");
    }

    let images = json.chapter && json.chapter.chapter_data && json.chapter.chapter_data.images;
    if (images && images.length > 0) {
        return Response.success(images);
    }

    // Fallback for novel type if any
    if (json.chapter && json.chapter.chapter_content) {
        return Response.success(json.chapter.chapter_content);
    }

    return Response.error("Không tìm thấy dữ liệu ảnh cho chương này!");
}
