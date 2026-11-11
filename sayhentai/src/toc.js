load('config.js');
function execute(url) {
    url = url.replace(/^(?:https?:\/\/)?(?:[^@\n]+@)?(?:www\.)?([^:\/\n?]+)/img, BASE_URL);
    let doc = fetch(url).html();
    let data = [];
    doc.select("ul.box-list-chapter li a").forEach(e => data.push({ name: e.text(), url: e.attr("href"), host: BASE_URL }));
    // Trang chỉ hiển thị ~20 chap mới nhất, phần còn lại load qua "Xem thêm"
    let ajaxUrl = doc.select(".c-chapter-readmore").attr("data-ajax-url");
    if (ajaxUrl) {
        ajaxUrl = ajaxUrl.replace(/^(?:https?:\/\/)?(?:[^@\n]+@)?(?:www\.)?([^:\/\n?]+)/img, BASE_URL);
        let res = fetch(ajaxUrl);
        if (res.ok) Html.parse(res.text()).select("li a").forEach(e => data.push({ name: e.text(), url: e.attr("href"), host: BASE_URL }));
    }
    return Response.success(data.reverse());
}
