load("config.js");

function execute(url) {
  var route = parseRoute(url);
  if (!route) return null;

  var slug = route.slug;
  var edition = route.edition || "base";

  // Query chapters API to get total count
  var apiUrl = BASE_URL + "/api/novels/" + slug + "/chapters?page=1&size=100";
  var res = fetch(apiUrl);
  if (!res.ok) return null;

  var json = res.json();
  var total = json.total || 0;
  var totalPages = Math.ceil(total / 100);
  if (totalPages < 1) totalPages = 1;

  var pages = [];
  for (var i = 1; i <= totalPages; i++) {
    pages.push(
      BASE_URL + "/api/novels/" + slug + "/chapters?page=" + i + "&size=100&edition=" + edition
    );
  }

  return Response.success(pages);
}
