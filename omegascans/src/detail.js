load('config.js');

function execute(url) {
    let match = /series\/([^\/\?#]+)/.exec(url);
    if (!match) return null;
    let slug = match[1];

    let res = fetch(API_URL + '/series/' + slug, {
        headers: {
            'Referer': BASE_URL + '/',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36'
        }
    });

    if (res.ok) {
        let data = res.json();
        let genres = [];
        if (data.tags && Array.isArray(data.tags)) {
            data.tags.forEach(t => {
                genres.push({
                    title: t.name,
                    input: API_URL + '/query?series_type=Comic&orderBy=latest&order=desc&tags_ids=' + encodeURIComponent(JSON.stringify([t.id])),
                    script: 'gen.js'
                });
            });
        }

        let detailParts = [];
        if (data.status) detailParts.push("Tình trạng: " + data.status);
        if (data.series_type) detailParts.push("Loại: " + data.series_type);
        if (data.total_views) detailParts.push("Lượt xem: " + data.total_views);
        if (data.rating) detailParts.push("Đánh giá: " + data.rating + "/5");
        if (data.alternative_names) detailParts.push("Tên khác: " + data.alternative_names);
        if (data.studio) detailParts.push("Studio: " + data.studio);

        return Response.success({
            name: data.title,
            cover: data.thumbnail,
            host: BASE_URL,
            author: data.author || 'Đang cập nhật',
            description: cleanHtml(data.description),
            detail: detailParts.join('\n'),
            ongoing: data.status ? data.status.toLowerCase() === 'ongoing' : true,
            genres: genres
        });
    }

    return null;
}
