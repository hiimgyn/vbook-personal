load('config.js');
function execute(url) {
    let doc = getDoc(url);
    if (!doc) return loadError();

    let content = doc.select(".txtnav");
    content.select("h1, .txtinfo, #txtright, script, .contentadv, .bottom-ad").remove();
    let html = content.html()
        .replace(/^\s*(?:\d+\.)?第[^<。]{1,60}(?=<br)/, "") // tên chương lặp lại ở dòng đầu
        .replace(/[（(]本章完[)）]/g, "")
        .replace(/^(?:\s|&nbsp;|&emsp;|<br\s*\/?>)+/, "");
    return Response.success(html);
}
