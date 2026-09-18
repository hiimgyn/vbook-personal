load('config.js');

function execute() {
    let response = fetch(BASE_URL, {
        headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
            'Referer': BASE_URL + '/'
        }
    });
    let data = [];
    let seen = {};

    if (response.ok) {
        let doc = response.html();
        doc.select('a[href*="/the-loai/"]').forEach(e => {
            let href = e.attr('href');
            let match = href.match(/\/the-loai\/([^\/\?#]+)/);
            if (!match) return;
            let slug = match[1];
            let title = e.text().replace(/^[\s\-\–]+/, '').trim();
            if (!title || seen[slug]) return;
            seen[slug] = true;
            data.push({
                title: title,
                input: BASE_URL + '/the-loai/' + slug,
                script: 'gen.js'
            });
        });
    }

    if (data.length > 0) {
        return Response.success(data);
    }

    let fallback = [
        ["18+", "18"], ["3D Hentai", "3d-hentai"], ["3P", "3p"],
        ["Action", "action"], ["Adult", "adult"], ["Adventure", "adventure"],
        ["Ahegao", "ahegao"], ["Anal", "anal"], ["Big Ass", "big-ass"],
        ["Big Boobs", "big-boobs"], ["BlowJobs", "blowjobs"], ["Cheating", "cheating"],
        ["Comedy", "comedy"], ["Cosplay", "cosplay"], ["Drama", "drama"],
        ["Futanari", "futanari"], ["Harem", "harem"], ["Incest", "incest"],
        ["Isekai", "isekai"], ["Không Che", "khong-che"], ["Manhwa", "manhwa"],
        ["Manga", "manga"], ["MILF", "milf"], ["Netori", "netori"],
        ["Romance", "romance"], ["School Girl", "school-girl"], ["Truyện Màu", "full-color"],
        ["Yuri", "yuri"]
    ];

    data = fallback.map(item => ({
        title: item[0],
        input: BASE_URL + '/the-loai/' + item[1],
        script: 'gen.js'
    }));

    return Response.success(data);
}
