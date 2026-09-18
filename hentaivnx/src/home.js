load('config.js');

function execute() {
    return Response.success([
        { title: "Mới cập nhật", input: BASE_URL + "/tim-truyen", script: "gen.js" },
        { title: "Truyện mới", input: BASE_URL + "/tim-truyen?status=-1&sort=15", script: "gen.js" },
        { title: "Top all", input: BASE_URL + "/tim-truyen?status=-1&sort=10", script: "gen.js" },
        { title: "Top tháng", input: BASE_URL + "/tim-truyen?status=-1&sort=11", script: "gen.js" },
        { title: "Top tuần", input: BASE_URL + "/tim-truyen?status=-1&sort=12", script: "gen.js" },
        { title: "Top ngày", input: BASE_URL + "/tim-truyen?status=-1&sort=13", script: "gen.js" },
        { title: "Không che", input: BASE_URL + "/tim-truyen/truyen-khong-che", script: "gen.js" },
        { title: "Truyện màu", input: BASE_URL + "/tim-truyen/truyen-mau", script: "gen.js" }
    ]);
}
