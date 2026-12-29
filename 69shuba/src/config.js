let BASE_URL = "https://www.69shuba.com";
try {
    if (CONFIG_URL) {
        BASE_URL = CONFIG_URL;
    }
} catch (error) {
}

// Server chỉ có tối đa 10 trang mỗi danh sách, trang > 10 bị lặp lại trang cũ
let MAX_PAGE = 10;

// Không đặt User-Agent: cf_clearance chỉ hợp lệ với đúng UA mặc định của trình duyệt trong app
function getDoc(url) {
    let response = fetch(url, { headers: { "Referer": BASE_URL + "/" } });
    return response.ok ? response.html("gbk") : null;
}

function loadError() {
    return Response.error("Không tải được trang. Nếu bị Cloudflare chặn, hãy mở " + BASE_URL + " bằng trình duyệt trong app, xác minh rồi thử lại.");
}

function bookId(url) {
    let m = url.match(/\/(?:book|txt)\/(\d+)/);
    return m ? m[1] : "";
}

function parseBooks(doc) {
    let books = [];
    doc.select(".newnav").forEach(e => {
        let id = bookId(e.select("h3 a").attr("href"));
        if (!id) return;
        let labels = e.select(".labelbox label").map(l => l.text().trim());
        let latest = e.select(".zxzj p").text().replace("最近章节", "").trim();
        books.push({
            name: e.select("h3").text().trim(),
            link: BASE_URL + "/book/" + id + ".htm",
            cover: "https://cdn.cdnshu.com/files/article/image/" + Math.floor(id / 1000) + "/" + id + "/" + id + "s.jpg",
            description: labels.concat(latest).filter(s => s).join(" | "),
            host: BASE_URL
        });
    });
    return books;
}
