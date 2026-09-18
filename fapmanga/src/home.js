load('config.js');

function execute() {
    return Response.success([
        { title: "Mới cập nhật", input: BASE_URL + "/", script: "gen.js" },
        { title: "Danh sách truyện", input: BASE_URL + "/truyen-hentai", script: "gen.js" },
        { title: "Top tuần", input: BASE_URL + "/?rank=week", script: "gen.js" },
        { title: "Top tháng", input: BASE_URL + "/?rank=month", script: "gen.js" }
    ]);
}
