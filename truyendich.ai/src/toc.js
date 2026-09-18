load("config.js");

function execute(url) {
  var apiUrl = url;
  var slug = "";
  var edition = "base";

  if (url.indexOf("/api/novels/") >= 0) {
    apiUrl = url;
    var matchSlug = url.match(/\/api\/novels\/([^/?#]+)\/chapters/);
    slug = matchSlug ? matchSlug[1] : "";
    var matchEdition = url.match(/[?&]edition=([^&#]+)/);
    if (matchEdition) edition = matchEdition[1];
  } else {
    var route = parseRoute(url);
    if (!route) return null;
    slug = route.slug;
    edition = route.edition || "base";
    apiUrl = BASE_URL + "/api/novels/" + slug + "/chapters?page=1&size=100";
  }

  var response = fetch(apiUrl);
  if (!response.ok) return null;

  var json = response.json();
  var items = json.items || [];
  var data = [];

  items.forEach(function (item) {
    var name = "Chương " + item.chapter_number;
    if (item.title) {
      name += ": " + cleanText(item.title);
    }

    var chapterSegment = "chuong-" + item.chapter_number;
    var chapRoute = {
      edition: edition,
      slug: slug,
      kind: "chapter",
      chapterSegment: chapterSegment,
    };

    data.push({
      name: name,
      url: buildRoute(chapRoute),
      host: BASE_URL,
    });
  });

  return Response.success(data);
}
