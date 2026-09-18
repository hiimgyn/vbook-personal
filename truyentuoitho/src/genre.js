load('config.js');

function execute() {
    let response = fetch(BASE_URL + '/manga/');
    let data = [];
    let seen = {};

    if (response.ok) {
        let doc = response.html();
        doc.select('a[href*="/manga-genre/"]').forEach(e => {
            let href = e.attr('href');
            let match = href.match(/\/manga-genre\/([^\/]+)/);
            if (!match) return;
            let slug = match[1];
            let title = e.text().replace(/\(\d+\)/g, '').trim();
            if (!title || seen[slug]) return;
            seen[slug] = true;
            data.push({
                title: title,
                input: BASE_URL + '/manga-genre/' + slug + '/',
                script: 'gen.js'
            });
        });
    }

    if (data.length > 0) {
        return Response.success(data);
    }

    // Fallback genres
    let fallback = [
        ["Action", "action"], ["Adult", "adult"], ["Adventure", "adventure"],
        ["Anime", "anime"], ["Comedy", "comedy"], ["Comic", "comic"],
        ["Cooking", "cooking"], ["Drama", "drama"], ["Fantasy", "fantasy"],
        ["Historical", "historical"], ["Horror", "horror"], ["Manga", "manga"],
        ["Manhua", "manhua"], ["Manhwa", "manhwa"], ["Martial Arts", "martial-arts"],
        ["Mystery", "mystery"], ["Psychological", "psychological"], ["Romance", "romance"],
        ["School Life", "school-life"], ["Sci-fi", "sci-fi"], ["Seinen", "seinen"],
        ["Shoujo", "shoujo"], ["Shounen", "shounen"], ["Slice of Life", "slice-of-life"],
        ["Sports", "sports"], ["Thiếu Nhi", "thieu-nhi"], ["Trinh thám", "detective"],
        ["Truyện giấy", "truyen-giay"], ["Truyện hay", "truyen-hay"]
    ];

    data = fallback.map(item => ({
        title: item[0],
        input: BASE_URL + '/manga-genre/' + item[1] + '/',
        script: 'gen.js'
    }));

    return Response.success(data);
}
