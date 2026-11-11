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
        let chaps = [];
        let seen = {};

        // Find chapter links in the episode container or all /doc-truyen/ links
        let el = doc.select('.halim-list-eps a, ul.list-eps a, a[href*="/doc-truyen/"]');
        if (el) {
            el.forEach(e => {
                let href = e.attr('href');
                let name = e.select('.chap-name').text().trim() || e.attr('title') || e.text().trim();
                // Filter out navigation buttons
                if (!href || seen[href]) return;
                if (name.includes('Đọc từ đầu') || name.includes('Đọc chap mới')) return;
                seen[href] = true;
                chaps.push({
                    name: name,
                    url: href,
                    host: BASE_URL
                });
            });
        }

        // Check if chapters are descending (e.g. Chap 10, Chap 9... or Chap 1, Chap 2...)
        if (chaps.length > 1) {
            let num1 = (chaps[0].name.match(/\d+/) || [0])[0];
            let num2 = (chaps[chaps.length - 1].name.match(/\d+/) || [0])[0];
            if (parseInt(num1) > parseInt(num2)) {
                chaps.reverse();
            }
        }

        return Response.success(chaps);
    }

    return Response.error("Không thể tải danh sách chương!");
}
