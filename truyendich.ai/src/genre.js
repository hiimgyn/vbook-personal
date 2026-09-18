load("config.js");

const FALLBACK_GENRES = [
  ["Tiên Hiệp", "tien-hiep"],
  ["Kiếm Hiệp", "kiem-hiep"],
  ["Ngôn Tình", "ngon-tinh"],
  ["Đô Thị", "do-thi"],
  ["Huyền Huyễn", "huyen-huyen"],
  ["Võng Du", "vong-du"],
  ["Khoa Huyễn", "khoa-huyen"],
  ["Hệ Thống", "he-thong"],
  ["Dị Giới", "di-gioi"],
  ["Lịch Sử", "lich-su"],
  ["Quân Sự", "quan-su"],
  ["Trinh Thám", "trinh-tham"],
  ["Thám Hiểm", "tham-hiem"],
  ["Linh Dị", "linh-di"],
  ["Mạt Thế", "mat-the"],
  ["Xuyên Nhanh", "xuyen-nhanh"],
  ["Nữ Cường", "nu-cuong"],
  ["Cung Đấu", "cung-dau"],
  ["Đam Mỹ", "dam-my"],
  ["Bách Hợp", "bach-hop"],
];

function buildGenreItem(title, slug) {
  return {
    title: title,
    input: "category:" + slug,
    script: "gen.js",
  };
}

function execute() {
  var response = fetch(BASE_URL + "/api/categories");
  if (response.ok) {
    var categories = response.json();
    if (Array.isArray(categories) && categories.length > 0) {
      var data = [];
      categories.forEach(function (cat) {
        if (cat.name && cat.slug) {
          data.push(buildGenreItem(cleanText(cat.name), cat.slug));
        }
      });
      return Response.success(data);
    }
  }

  return Response.success(
    FALLBACK_GENRES.map(function (item) {
      return buildGenreItem(item[0], item[1]);
    })
  );
}
