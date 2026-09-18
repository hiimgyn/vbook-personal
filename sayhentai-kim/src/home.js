load('config.js');

function execute() {
    return Response.success([
        { title: "Mới cập nhật", input: BASE_URL + "/", script: "gen.js" },
        { title: "Manhwa", input: BASE_URL + "/the-loai/manhwa", script: "gen.js" },
        { title: "Manga", input: BASE_URL + "/the-loai/manga", script: "gen.js" },
        { title: "3D Hentai", input: BASE_URL + "/the-loai/3d-hentai", script: "gen.js" },
        { title: "Không Che", input: BASE_URL + "/the-loai/khong-che", script: "gen.js" },
        { title: "Truyện Màu", input: BASE_URL + "/the-loai/full-color", script: "gen.js" },
        { title: "Loạn Luân", input: BASE_URL + "/the-loai/incest", script: "gen.js" }
    ]);
}
