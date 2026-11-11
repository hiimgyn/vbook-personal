load("config.js");

function execute() {
    return Response.success([
        {
            title: "Video Cosplay",
            input: VIDEO_CAT + "/page/{{page}}/",
            script: "gen.js"
        }
    ]);
}