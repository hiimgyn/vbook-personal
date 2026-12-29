load('config.js');
function execute(url) {
    let doc = getDoc(BASE_URL + "/book/" + bookId(url) + "/");
    if (!doc) return loadError();

    let list = [];
    doc.select("#catalog li a").forEach(a => {
        list.push({
            name: a.text().trim(),
            url: a.attr("href"),
            host: BASE_URL
        });
    });
    // Trang liệt kê chương mới nhất trước
    return Response.success(list.reverse());
}
