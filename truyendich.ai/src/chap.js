load("config.js");

function execute(url) {
  var route = parseRoute(url);
  if (!route) return null;

  var fullUrl = buildAbsoluteUrl(buildRoute(route));
  var response = fetch(fullUrl, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
    },
  });

  if (response.ok) {
    var doc = response.html();
    var contentRoot =
      doc.select("section.prose-novel").first() ||
      doc.select("[itemprop=text]").first() ||
      doc.select("[itemProp=text]").first() ||
      doc.select(".prose-novel").first();

    if (contentRoot) {
      var toRemove = contentRoot.select("script,style,button,nav,header");
      if (toRemove) toRemove.remove();
      var content = contentRoot.select("div").first();
      var html = content ? content.html() : contentRoot.html();
      if (html && html.trim().length > 50) {
        return Response.success(html);
      }
    }
  }

  // Fallback to API if chapter number can be parsed
  var match = (route.chapterSegment || "").match(/chuong-(\d+)/);
  if (match) {
    var chapNo = match[1];
    var apiUrl =
      BASE_URL +
      "/api/novels/" +
      route.slug +
      "/chapters/" +
      chapNo +
      (route.edition && route.edition !== "base"
        ? "?edition=" + route.edition
        : "");
    var resApi = fetch(apiUrl);
    if (resApi.ok) {
      var json = resApi.json();
      if (json.content && json.content.length > 50) {
        return Response.success(json.content);
      }
    }
  }

  return Response.error("Không thể tải nội dung chương");
}
