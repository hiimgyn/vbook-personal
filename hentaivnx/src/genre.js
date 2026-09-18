load('config.js');

function execute() {
    let response = fetch(BASE_URL + '/tim-truyen', {
        headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
            'Referer': BASE_URL + '/'
        }
    });

    let data = [];
    let seen = {};

    if (response.ok) {
        let doc = response.html();
        doc.select('a[href*="/tim-truyen/"]').forEach(e => {
            let href = e.attr('href');
            let match = href.match(/\/tim-truyen\/([^\/\?#]+)/);
            if (!match) return;
            let slug = match[1];
            let title = e.text().trim();
            if (!title || seen[slug]) return;
            seen[slug] = true;
            data.push({
                title: title,
                input: href.startsWith('http') ? href : BASE_URL + href,
                script: 'gen.js'
            });
        });
    }

    if (data.length > 0) {
        return Response.success(data);
    }

    let fallback = [
        ["Adult", "adult"], ["Ahegao", "ahegao"], ["Anal", "anal"],
        ["Bạo Dâm", "bao-dam"], ["Big-boobs", "big-boobs"], ["Blowjob", "blowjob"],
        ["Cheating", "cheating"], ["Cosplay", "cosplay"], ["Doujinshi", "doujinshi"],
        ["Furry", "furry"], ["Futanari", "futanari"], ["Gangbang", "gangbang"],
        ["Garter-belt", "garter-belt"], ["Glasses", "glasses"], ["Harem", "harem"],
        ["Incest", "incest"], ["Lolicon", "lolicon"], ["Masturbation", "masturbation"],
        ["Milf", "milf"], ["Mind-break", "mind-break"], ["Monster", "monster"],
        ["Netori", "netori"], ["Ntr", "ntr"], ["Paizuri", "paizuri"],
        ["Rape", "rape"], ["Scat", "scat"], ["Schoolgirl", "schoolgirl"],
        ["Stockings", "stockings"], ["Succubus", "succubus"], ["Tentacles", "tentacles"],
        ["Truyện Không Che", "truyen-khong-che"], ["Truyện Màu", "truyen-mau"],
        ["Truyện Ngắn", "truyen-ngan"], ["X-ray", "x-ray"], ["Yaoi", "yaoi"], ["Yuri", "yuri"]
    ];

    data = fallback.map(item => ({
        title: item[0],
        input: BASE_URL + '/tim-truyen/' + item[1],
        script: 'gen.js'
    }));

    return Response.success(data);
}
