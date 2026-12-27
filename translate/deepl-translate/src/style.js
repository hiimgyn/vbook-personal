function execute() {
    return Response.success([
        { id: "default", name: "Mặc định", description: "DeepL tự chọn giọng văn" },
        { id: "prefer_more", name: "Trang trọng", description: "Áp dụng khi ngôn ngữ đích hỗ trợ" },
        { id: "prefer_less", name: "Thân mật", description: "Áp dụng khi ngôn ngữ đích hỗ trợ" }
    ]);
}
