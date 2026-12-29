load('config.js');
// ponytail: tìm kiếm của trang nằm sau Turnstile nên chỉ lọc tên/tác giả trong bảng xếp hạng + hoàn thành
// (~1000 truyện, 2 request mỗi trang kết quả). Truyện khác: dán link vào app hoặc nhập ID truyện.
function execute(key, page) {
    key = key.trim().toLowerCase();
    if (!key) return Response.success([], "");

    if (/^\d+$/.test(key)) {
        let link = BASE_URL + "/book/" + key + ".htm";
        let doc = getDoc(link);
        let name = doc ? doc.select(".booknav2 h1").text().trim() : "";
        if (name) {
            return Response.success([{
                name: name,
                link: link,
                cover: doc.select(".bookimg2 img").attr("src"),
                description: doc.select(".booknav2 a[href*='author']").text(),
                host: BASE_URL
            }], "");
        }
    }

    let p = parseInt(page || "1", 10);
    let found = [];
    // Trang rỗng có thể khiến app dừng tải, nên quét tiếp tới khi có kết quả
    while (p <= MAX_PAGE && found.length === 0) {
        let lists = ["/ajax_topindex/", "/ajax_wanben/"];
        for (let i = 0; i < lists.length; i++) {
            let doc = getDoc(BASE_URL + lists[i] + p);
            if (!doc) return loadError();
            parseBooks(doc).forEach(b => {
                if ((b.name + " " + b.description.split(" | ")[0]).toLowerCase().indexOf(key) > -1) found.push(b);
            });
        }
        p++;
    }
    return Response.success(found, p <= MAX_PAGE ? String(p) : "");
}
