function execute() {
    return Response.success([
        { title: "Mới cập nhật", input: "https://fapmanga.com/", script: "gen.js" },
        { title: "Danh sách truyện", input: "https://fapmanga.com/truyen-hentai", script: "gen.js" },
        { title: "Top tuần", input: "https://fapmanga.com?rank=week", script: "gen.js" },
        { title: "Top tháng", input: "https://fapmanga.com?rank=month", script: "gen.js" }
    ]);
}
