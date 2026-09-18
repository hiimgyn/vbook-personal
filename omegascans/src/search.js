load('config.js');

function execute(key, page) {
    if (!page) page = '1';
    let url = API_URL + '/query?page=' + page + '&perPage=20&series_type=Comic&query_string=' + encodeURIComponent(key) + '&orderBy=created_at&adult=true&order=desc&status=All&tags_ids=%5B%5D';

    let res = fetch(url, {
        headers: {
            'Referer': BASE_URL + '/',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36'
        }
    });

    if (res.ok) {
        let json = res.json();
        let list = [];
        let data = json.data || [];
        data.forEach(item => {
            let slug = item.series_slug || item.slug;
            let desc = '';
            if (item.latest_chapter && item.latest_chapter.chapter_name) {
                desc = item.latest_chapter.chapter_name;
            } else if (item.meta && item.meta.chapters_count) {
                desc = item.meta.chapters_count + ' chaps';
            }
            list.push({
                name: item.title,
                link: BASE_URL + '/series/' + slug,
                cover: item.thumbnail,
                description: desc,
                host: BASE_URL
            });
        });

        let next = '';
        if (json.meta && json.meta.current_page < json.meta.last_page) {
            next = (json.meta.current_page + 1) + '';
        }

        return Response.success(list, next);
    }

    return null;
}
