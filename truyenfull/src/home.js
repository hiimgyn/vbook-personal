load('config.js');

var GENRES = [
    ["Tiên Hiệp", "tien-hiep"],
    ["Kiếm Hiệp", "kiem-hiep-hay"],
    ["Ngôn Tình", "ngon-tinh"],
    ["Quan Trường", "quan-truong"],
    ["Xuyên Không", "xuyen-khong"],
    ["Trinh Thám", "trinh-tham"],
    ["Thám Hiểm", "tham-hiem"],
    ["Linh Dị", "linh-di"],
    ["Ngược", "nguoc"],
    ["Sủng", "sung"],
    ["Cung Đấu", "cung-dau"],
    ["Nữ Cường", "nu-cuong"],
    ["Đông Phương", "dong-phuong"],
    ["Đam Mỹ", "dam-my"],
    ["Bách Hợp", "bach-hop"],
    ["Hài Hước", "hai-huoc"],
    ["Cổ Đại", "co-dai"],
    ["Mạt Thế", "mat-the"],
    ["Tiểu Thuyết", "tieu-thuyet"],
    ["Khác", "khac"],
    ["Võng Du", "vong-du"],
    ["Khoa Huyễn", "khoa-huyen"],
    ["Dị Năng", "di-nang"],
    ["Huyền Huyễn", "huyen-huyen"],
    ["Trọng Sinh", "trong-sinh"],
    ["Đô Thị", "do-thi"],
    ["Dị Giới", "di-gioi"],
    ["Gia Đấu", "gia-dau"],
    ["Điền Văn", "dien-van"],
    ["Nữ Phụ", "nu-phu"],
    ["Quân Sự", "quan-su"],
    ["Lịch Sử", "lich-su"],
    ["Truyện Teen", "teen"],
    ["Light Novel", "light-novel"],
    ["Đoản Văn", "doan-van"],
    ["Việt Nam", "viet-nam"],
    ["Dã Sử", "da-su"],
    ["Phương Tây", "phuong-tay"],
    ["Hệ Thống", "he-thong"],
    ["Xuyên Nhanh", "xuyen-nhanh"],
    ["Hiện Đại", "hien-dai"],
    ["Tổng tài", "tong-tai"]
];

function execute() {
    var tabs = [
        {title: "Truyện mới cập nhật", input: BASE_URL + "/truyen-moi-cap-nhat/", script: "gen.js"},
        {title: "Truyện Hot", input: BASE_URL + "/truyen-hot/", script: "gen.js"},
        {title: "Truyện Full", input: BASE_URL + "/truyen-full/", script: "gen.js"}
    ];
    GENRES.forEach(function (g) {
        tabs.push({title: g[0] + " Hoàn", input: BASE_URL + "/truyen-" + g[1] + "/hoan/", script: "gen.js"});
    });
    return Response.success(tabs);
}
