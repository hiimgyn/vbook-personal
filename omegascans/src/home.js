load('config.js');

function execute() {
    return Response.success([
        { title: "Mới Cập Nhật", input: API_URL + "/query?series_type=Comic&orderBy=latest&order=desc", script: "gen.js" },
        { title: "Mới Thêm", input: API_URL + "/query?series_type=Comic&orderBy=created_at&order=desc", script: "gen.js" },
        { title: "Xem Nhiều", input: API_URL + "/query?series_type=Comic&orderBy=total_views&order=desc", script: "gen.js" },
        { title: "Đánh Giá Cao", input: API_URL + "/query?series_type=Comic&orderBy=rating&order=desc", script: "gen.js" },
        { title: "Đang Ra", input: API_URL + "/query?series_type=Comic&status=Ongoing&orderBy=latest&order=desc", script: "gen.js" },
        { title: "Hoàn Thành", input: API_URL + "/query?series_type=Comic&status=Completed&orderBy=latest&order=desc", script: "gen.js" },
        { title: "Tiểu Thuyết", input: API_URL + "/query?series_type=Novel&orderBy=latest&order=desc", script: "gen.js" }
    ]);
}
