load('config.js');
function execute(url, page) {
    let p = parseInt(page || "1", 10);
    let genre = url.match(/\/novels\/class\/(\d+)/);
    let paged = genre || url.indexOf("/ajax_") > -1;

    let pageUrl = url;
    if (genre) pageUrl = BASE_URL + "/ajax_novels/class/" + genre[1] + "/" + p + ".htm";
    else if (paged) pageUrl = url + "/" + p;

    let doc = getDoc(pageUrl);
    if (!doc) return loadError();

    let books = parseBooks(doc);
    let next = paged && books.length > 0 && p < MAX_PAGE ? String(p + 1) : "";
    return Response.success(books, next);
}
