load('config.js');
function execute() {
    return Response.success([
        {title: "Xếp hạng", input: BASE_URL + "/ajax_topindex", script: "gen.js"},
        {title: "Hoàn thành", input: BASE_URL + "/ajax_wanben", script: "gen.js"},
        {title: "Truyện nam", input: BASE_URL + "/novels/male", script: "gen.js"},
        {title: "Truyện nữ", input: BASE_URL + "/novels/female", script: "gen.js"}
    ]);
}
