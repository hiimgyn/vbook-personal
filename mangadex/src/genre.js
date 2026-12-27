load("config.js");

function execute() {
    let response = fetchWithRetry(API_URL + "/manga/tag");
    if (!response || !response.ok) return Response.error("Không tải được thể loại");
    let genres = response.json().data.map(function (tag) {
        return { title: getDisplayLanguageData(tag.attributes.name), input: tag.id, script: "gen.js" };
    });
    genres.sort(function (a, b) { return a.title < b.title ? -1 : 1; });
    return Response.success(genres);
}
