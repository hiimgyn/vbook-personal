load('config.js');

function execute(url) {
    let match = /series\/([^\/\?#]+)/.exec(url);
    if (!match) return Response.error("Đường dẫn truyện không hợp lệ");
    let slug = match[1];

    // 1. Get series info to obtain numeric series ID
    let resSeries = fetch(API_URL + '/series/' + slug, {
        headers: {
            'Referer': BASE_URL + '/',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36'
        }
    });
    if (!resSeries.ok) return Response.error("Không thể tải thông tin truyện");
    let seriesData = resSeries.json();
    let seriesId = seriesData.id;

    // 2. Query all chapters for series
    let resChap = fetch(API_URL + '/chapter/query?page=1&perPage=10000&series_id=' + seriesId, {
        headers: {
            'Referer': BASE_URL + '/',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36'
        }
    });
    if (!resChap.ok) return Response.error("Không thể tải danh sách chương");

    let chapData = resChap.json();
    let rawList = chapData.data || [];

    // Reverse chapters to sort ascending (Chapter 1 -> latest)
    rawList.reverse();

    let chapters = [];
    rawList.forEach(c => {
        let name = c.chapter_name || ('Chapter ' + (c.index || ''));
        if (c.chapter_title) {
            name += ' - ' + c.chapter_title;
        }
        if (c.price > 0) {
            name += ' [🔒 ' + c.price + '🪙]';
        }
        let cSlug = c.chapter_slug || ('chapter-' + c.id);
        chapters.push({
            name: name,
            url: BASE_URL + '/series/' + slug + '/' + cSlug,
            host: BASE_URL
        });
    });

    return Response.success(chapters);
}
