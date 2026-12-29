load('config.js');
function execute() {
    return Response.success([
        ["Tất cả", 0],
        ["Huyền huyễn ma pháp", 1],
        ["Tu chân võ hiệp", 2],
        ["Ngôn tình", 3],
        ["Lịch sử quân sự", 4],
        ["Game thể thao", 5],
        ["Khoa huyễn không gian", 6],
        ["Huyền nghi kinh dị", 7],
        ["Đồng nhân", 8],
        ["Đô thị", 9],
        ["Quan trường chức nghiệp", 10],
        ["Xuyên không", 11],
        ["Thanh xuân vườn trường", 12]
    ].map(g => ({title: g[0], input: BASE_URL + "/novels/class/" + g[1] + ".htm", script: "gen.js"})));
}
