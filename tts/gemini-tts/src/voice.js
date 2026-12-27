// Gemini's 30 prebuilt voices speak every supported language; one entry per voice and language.
var GEMINI_VOICES = [
    ["Zephyr", "Bright"], ["Puck", "Upbeat"], ["Charon", "Informative"], ["Kore", "Firm"],
    ["Fenrir", "Excitable"], ["Leda", "Youthful"], ["Orus", "Firm"], ["Aoede", "Breezy"],
    ["Callirrhoe", "Easy-going"], ["Autonoe", "Bright"], ["Enceladus", "Breathy"], ["Iapetus", "Clear"],
    ["Umbriel", "Easy-going"], ["Algieba", "Smooth"], ["Despina", "Smooth"], ["Erinome", "Clear"],
    ["Algenib", "Gravelly"], ["Rasalgethi", "Informative"], ["Laomedeia", "Upbeat"], ["Achernar", "Soft"],
    ["Alnilam", "Firm"], ["Schedar", "Even"], ["Gacrux", "Mature"], ["Pulcherrima", "Forward"],
    ["Achird", "Friendly"], ["Zubenelgenubi", "Casual"], ["Vindemiatrix", "Gentle"], ["Sadachbia", "Lively"],
    ["Sadaltager", "Knowledgeable"], ["Sulafat", "Warm"]
];

// Where the voices are listed in the app: the model reads 100+ languages and detects the
// language from the text, so these are only the shelves a voice can be picked from.
var GEMINI_LANGUAGES = [
    "vi-VN", "en-US", "en-GB", "zh-CN", "zh-TW", "yue-HK", "ja-JP", "ko-KR", "th-TH", "id-ID",
    "ms-MY", "fil-PH", "km-KH", "lo-LA", "my-MM", "fr-FR", "de-DE", "es-ES", "it-IT", "pt-BR",
    "ru-RU", "uk-UA", "pl-PL", "nl-NL", "ro-RO", "tr-TR", "ar-EG", "hi-IN", "bn-BD", "ta-IN",
    "te-IN", "mr-IN"
];

function execute() {
    var voices = [];
    for (var l = 0; l < GEMINI_LANGUAGES.length; l++) {
        for (var v = 0; v < GEMINI_VOICES.length; v++) {
            voices.push({
                id: GEMINI_VOICES[v][0] + "@" + GEMINI_LANGUAGES[l],
                name: GEMINI_VOICES[v][0] + " (" + GEMINI_VOICES[v][1] + ")",
                language: GEMINI_LANGUAGES[l]
            });
        }
    }
    return Response.success(voices);
}
