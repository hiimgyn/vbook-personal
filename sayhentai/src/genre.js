load('config.js');
function execute() {
    let response = fetch(BASE_URL + '/genre');
    if (response.ok) {
        let doc = response.html();
        const data = [];
        const seen = {};
        doc.select('a[href*="/genre/"]').forEach(e => {
            let title = e.text().replace(e.select('span').text(), '').replace(/\s*[\d.,]+\s*truyện\s*$/i, '').trim();
            let href = e.attr('href');
            if (!title || seen[href]) return;
            seen[href] = true;
            data.push({ title: title, input: href, script: 'gen.js' });
        });
        return Response.success(data);
    }
    return null;
}