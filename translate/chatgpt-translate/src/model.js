function execute() {
    return Response.success([
        { id: "gpt-6-luna", name: "GPT-6 Luna", description: "Mặc định; nhanh và rẻ nhất thế hệ GPT-6, hợp cho dịch số lượng lớn", isNetworkRequired: true },
        { id: "gpt-6.2-sol", name: "GPT-6.2 Sol", description: "Bản Sol mới, thay thế chính thức cho GPT-5", isNetworkRequired: true },
        { id: "gpt-6.1-sol", name: "GPT-6.1 Sol", description: "Gần bằng Astra với chi phí thấp hơn", isNetworkRequired: true },
        { id: "gpt-6.1-terra", name: "GPT-6.1 Terra", description: "Nhanh, cân bằng giữa Luna và Sol", isNetworkRequired: true },
        { id: "gpt-6.3-astra", name: "GPT-6.3 Astra", description: "Mạnh nhất; chậm và đắt", isNetworkRequired: true },
        { id: "gpt-6-astra", name: "GPT-6 Astra", description: "Astra đời trước; chậm và đắt", isNetworkRequired: true },
        { id: "gpt-5.5", name: "GPT-5.5", description: "Thế hệ GPT-5 mới nhất, chất lượng cao", isNetworkRequired: true },
        { id: "gpt-5.4", name: "GPT-5.4", description: "GPT-5 chất lượng cao, đời trước", isNetworkRequired: true },
        { id: "gpt-5.4-mini", name: "GPT-5.4 mini", description: "Nhanh, rẻ, cân bằng chất lượng", isNetworkRequired: true },
        { id: "gpt-5.2", name: "GPT-5.2", description: "GPT-5 đời trước", isNetworkRequired: true }
    ]);
}
