load('config.js');

function execute() {
    return Response.success([
        { title: "Mới nhất", input: BASE_URL + "/manga/?m_orderby=latest", script: "gen.js" },
        { title: "Phổ biến", input: BASE_URL + "/manga/?m_orderby=views", script: "gen.js" },
        { title: "Truyện mới", input: BASE_URL + "/manga/?m_orderby=new-manga", script: "gen.js" },
        { title: "Trending", input: BASE_URL + "/manga/?m_orderby=trending", script: "gen.js" },
        { title: "Đánh giá cao", input: BASE_URL + "/manga/?m_orderby=rating", script: "gen.js" }
    ]);
}
