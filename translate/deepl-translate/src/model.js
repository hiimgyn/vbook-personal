function execute() {
    return Response.success([
        { id: "prefer_quality_optimized", name: "Ưu tiên chất lượng", description: "Mô hình mới của DeepL, tự lùi về mô hình thường nếu cặp ngôn ngữ chưa hỗ trợ" },
        { id: "latency_optimized", name: "Ưu tiên tốc độ", description: "Nhanh hơn, chất lượng thấp hơn" }
    ]);
}
