load("config.js");

function textFromFirst(element) {
  return element ? cleanText(element.text()) : "";
}

function htmlFromFirst(element) {
  return element ? element.html() : "";
}

function extractSuggests(doc, currentRoute) {
  if (collectSiblingEditionEntries(doc, currentRoute).length === 0) return [];
  return [
    {
      title: "Các bản dịch khác",
      input: buildDetailRoute(currentRoute),
      script: "edition.js",
    },
  ];
}

function buildDetailText(route, chapterCount, updatedAt, status) {
  var lines = [];
  if (chapterCount) lines.push("Số chương: " + chapterCount);
  if (updatedAt) lines.push("Cập nhật: " + updatedAt);
  if (status) lines.push("Trạng thái: " + status);
  lines.push("Phiên bản: " + getEditionTitle(route.edition));
  return lines.join("<br>");
}

function execute(url) {
  var route = parseRoute(url);
  if (!route) return null;

  var slug = route.slug;
  var detailUrl = buildDetailRoute(route);

  // Try API first for clean metadata
  var resApi = fetch(BASE_URL + "/api/novels/" + slug);
  if (resApi.ok) {
    var novel = resApi.json();
    var genres = [];
    if (novel.categories && Array.isArray(novel.categories)) {
      novel.categories.forEach(function (cat) {
        genres.push({
          title: cleanText(cat.name),
          input: "category:" + cat.slug,
          script: "gen.js",
        });
      });
    }

    var chapterCount = novel.latest_chapter_number ? String(novel.latest_chapter_number) : "";
    var updatedAt = novel.updated_at ? novel.updated_at.replace("T", " ") : "";
    var status = novel.status === "completed" ? "Hoàn thành" : "Đang ra";

    var suggests = [];
    if (novel.editions && novel.editions.length > 1) {
      suggests.push({
        title: "Các bản dịch khác",
        input: buildDetailRoute(route),
        script: "edition.js",
      });
    }

    return Response.success({
      name: cleanText(novel.title),
      cover: buildAbsoluteUrl(novel.image_url),
      host: BASE_URL,
      author: cleanText(novel.author || "Đang cập nhật"),
      description: novel.description || "",
      detail: buildDetailText(route, chapterCount, updatedAt, status),
      ongoing: novel.status !== "completed",
      genres: genres,
      suggests: suggests,
    });
  }

  // Fallback to HTML fetch if API is not available
  var response = fetch(buildAbsoluteUrl(detailUrl));
  if (!response.ok) return null;

  var doc = response.html();
  var chapterCount = doc.select("div:has(> div > span:contains(Số chương)) > p").text();
  var updatedAt = doc.select("div:has(> div > span:contains(Cập nhật)) > p").text();
  var status = doc.select("div:has(> div > span:contains(Trạng thái)) > p").text();

  var genres = [];
  doc.select("a[href^=/the-loai/]").forEach(function (element) {
    var href = normalizeUrl(element.attr("href"));
    var match = href.match(/^\/the-loai\/([^/?#]+)/);
    var title = cleanText(element.text());
    if (match && title) {
      genres.push({
        title: title,
        input: "category:" + match[1],
        script: "gen.js",
      });
    }
  });

  return Response.success({
    name: textFromFirst(doc.select("main header h1").first()),
    cover: buildAbsoluteUrl(doc.select("main header img").attr("src")),
    host: BASE_URL,
    author: doc.select("div:has(> div > span:contains(Tác giả)) > p").text(),
    description: htmlFromFirst(doc.select("section .prose").first()),
    detail: buildDetailText(route, chapterCount, updatedAt, status),
    ongoing: status.indexOf("Đang ra") >= 0,
    genres: genres,
    suggests: extractSuggests(doc, route),
  });
}
