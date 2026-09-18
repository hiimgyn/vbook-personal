load('config.js');

function execute(url, page) {
    if (!page) page = '1';
    let requestUrl = url;

    // Handle tag ID or raw query URL
    if (!requestUrl.startsWith('http')) {
        requestUrl = API_URL + '/query?page=' + page + '&perPage=20&series_type=Comic&query_string=&orderBy=latest&adult=true&order=desc&status=All&tags_ids=' + encodeURIComponent(JSON.stringify([parseInt(url)]));
    } else {
        let sep = requestUrl.includes('?') ? '&' : '?';
        if (!requestUrl.includes('page=')) {
            requestUrl += sep + 'page=' + page;
        } else {
            requestUrl = requestUrl.replace(/page=\d+/, 'page=' + page);
        }
        if (!requestUrl.includes('perPage=')) {
            requestUrl += '&perPage=20';
        }
        if (!requestUrl.includes('adult=')) {
            requestUrl += '&adult=true';
        }
    }

    let response = fetch(requestUrl, {
        headers: {
            'Referer': BASE_URL + '/',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36'
        }
    });

    if (response.ok) {
        let json = response.json();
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
