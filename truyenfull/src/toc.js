load('config.js');
function execute(url) {
    url = url.replace(/^(?:https?:\/\/)?(?:[^@\n]+@)?(?:www\.)?([^:\/\n?]+)/img, BASE_URL);
    let headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
        'Referer': BASE_URL + '/'
    };
    let response = fetch(url, { headers: headers });
    if (!response.ok) {
        sleep(500);
        response = fetch(url, { headers: headers });
    }
    if (response.ok) {
        let doc;
        if (url.indexOf("ajax.php") > -1) {
            try {
                let json = response.json();
                if (json && json.chap_list) {
                    doc = Html.parse(json.chap_list);
                }
            } catch (e) {}
        }
        if (!doc) {
            doc = response.html();
        }

        let list = [];
        doc.select(".list-chapter li a").forEach(e => {
            let name = e.text().trim();
            let chapUrl = e.attr("href");
            if (name && chapUrl) {
                list.push({
                    name: name,
                    url: chapUrl,
                    host: BASE_URL
                });
            }
        });
        return Response.success(list);
    }
    return null;
}