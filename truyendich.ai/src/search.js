load("config.js");

function buildDescription(item) {
  var parts = [];
  if (item.author) parts.push(cleanText(item.author));
  if (item.latest_chapter_number) {
    parts.push("Chương " + item.latest_chapter_number);
  }
  if (item.status === "completed") parts.push("Full");
  if (item.status === "ongoing") parts.push("Đang ra");
  return parts.join(" | ");
}

function execute(key, page) {
  key = safeString(key);
  if (!key) return Response.success([]);

  var pageNo = parseInt(page || "1", 10);
  if (!pageNo || pageNo < 1) pageNo = 1;

  var apiUrl =
    BASE_URL +
    "/api/novels/search?q=" +
    encodeURIComponent(key) +
    "&page=" +
    pageNo +
    "&size=20";

  var response = fetch(apiUrl);
  if (!response.ok) return null;

  var json = response.json();
  var items = json.items || [];
  var data = [];

  items.forEach(function (item) {
    if (!item || !item.slug || !item.title) return;
    data.push({
      name: cleanText(item.title),
      link: buildRoute({ edition: "base", slug: item.slug, kind: "detail" }),
      host: BASE_URL,
      cover: buildAbsoluteUrl(item.image_url),
      description: buildDescription(item),
    });
  });

  var total = json.total ? parseInt(json.total, 10) : 0;
  var next = "";
  if (total > pageNo * 20) next = String(pageNo + 1);

  return Response.success(data, next);
}
