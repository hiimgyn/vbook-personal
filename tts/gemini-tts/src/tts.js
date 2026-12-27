var GEMINI_API = "https://generativelanguage.googleapis.com/v1beta/";

function execute(text, voice) {
    var keys = readKeys();
    if (keys.length === 0) {
        return Response.error("Chưa có API key Gemini: thêm key trong cài đặt của extension (aistudio.google.com/app/apikey)");
    }
    // "Kore@vi-VN": the language only files the voice under it in the app; the model detects
    // the language from the text itself.
    var voiceName = String(voice || "").split("@")[0] || "Kore";
    var model = readSetting("tts_model", "gemini-3.8-flash-tts");

    var lastError = "";
    for (var i = 0; i < keys.length; i++) {
        var key = keys[i];
        var result = synthesize(key, model, text, voiceName);
        if (result.modelMissing) {
            // The model was renamed or retired: take the TTS model the key can see, once.
            var found = findTtsModel(key, model);
            if (found) {
                localStorage.setItem("tts_model", found);
                model = found;
                result = synthesize(key, model, text, voiceName);
            }
        }
        if (result.audio) {
            reportKey(key, "ok", "");
            return Response.success(result.audio);
        }
        lastError = result.error;
        if (result.keyStatus) reportKey(key, result.keyStatus, result.error);
    }
    return Response.error(lastError || "Gemini TTS không trả về âm thanh");
}

// One sentence through the Interactions API (POST v1beta/interactions): a WAV back.
function synthesize(key, model, text, voiceName) {
    var item = { type: "text", text: text };
    var style = readSetting("tts_style", "");
    if (style) item.annotations = [{ type: "speech_metadata", style: style }];
    var body = JSON.stringify({
        model: model,
        input: [{ type: "user_input", content: [item] }],
        response_format: { type: "audio", mime_type: "audio/wav" },
        generation_config: { speech_config: [{ voice: voiceName }] }
    });

    // A reply now and then comes back with no audio: asked once more.
    for (var attempt = 0; attempt < 2; attempt++) {
        var response = fetch(GEMINI_API + "interactions", {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-goog-api-key": key },
            body: body,
            timeout: 60000
        });
        var status = Number(response.status);
        if (status === 429) return { error: errorText(response), keyStatus: "quota" };
        if (status === 404) return { error: errorText(response), modelMissing: true };
        if (status === 400 || status === 401 || status === 403) {
            var message = errorText(response);
            if (/API_KEY_INVALID|API key not valid|PERMISSION_DENIED|API_KEY_SERVICE_BLOCKED/i.test(message)) {
                return { error: message, keyStatus: "invalid" };
            }
            // A request the model refused (text it won't read): the next key would do the same.
            return { error: message };
        }
        if (!response.ok) {
            if (attempt === 0 && status >= 500) { sleep(1000); continue; }
            return { error: errorText(response) };
        }
        var audio = findAudio(response.json());
        if (audio) return { audio: toWav(audio.data, audio.mime_type || audio.mimeType || "audio/wav") };
    }
    return { error: "Gemini TTS không trả về âm thanh" };
}

// The last audio item of the model's output: steps[type=model_output].content[type=audio].data.
function findAudio(json) {
    var steps = (json && json.steps) || [];
    var found = null;
    for (var s = 0; s < steps.length; s++) {
        if (steps[s].type !== "model_output") continue;
        var content = steps[s].content || [];
        for (var c = 0; c < content.length; c++) {
            if (content[c].type === "audio" && content[c].data) found = content[c];
        }
    }
    return found;
}

// Asked for audio/wav; raw PCM (audio/l16, 24 kHz 16-bit mono) if that is what comes back
// gets a WAV header so the app can play it.
function toWav(pcmBase64, mimeType) {
    var mime = String(mimeType || "");
    if (!/l16|pcm/i.test(mime)) return pcmBase64;
    var rateMatch = /rate=(\d+)/.exec(mime);
    var sampleRate = rateMatch ? parseInt(rateMatch[1]) : 24000;
    var pcm = CryptoJS.enc.Base64.parse(pcmBase64);
    var dataSize = pcm.sigBytes;
    var hex = ascii("RIFF") + le32(36 + dataSize) + ascii("WAVE") +
        ascii("fmt ") + le32(16) + le16(1) + le16(1) + le32(sampleRate) + le32(sampleRate * 2) + le16(2) + le16(16) +
        ascii("data") + le32(dataSize);
    var wav = CryptoJS.enc.Hex.parse(hex);
    wav.concat(pcm);
    return wav.toString(CryptoJS.enc.Base64);
}

function ascii(s) {
    var out = "";
    for (var i = 0; i < s.length; i++) out += hexByte(s.charCodeAt(i));
    return out;
}

function le16(n) {
    return hexByte(n & 0xff) + hexByte((n >> 8) & 0xff);
}

function le32(n) {
    return hexByte(n & 0xff) + hexByte((n >>> 8) & 0xff) + hexByte((n >>> 16) & 0xff) + hexByte((n >>> 24) & 0xff);
}

function hexByte(b) {
    var h = b.toString(16);
    return h.length < 2 ? "0" + h : h;
}

function findTtsModel(key, current) {
    var response = fetch(GEMINI_API + "models?pageSize=1000", { headers: { "x-goog-api-key": key } });
    if (!response.ok) return null;
    var models = (response.json().models) || [];
    var best = null;
    for (var i = 0; i < models.length; i++) {
        var name = String(models[i].name || "").replace("models/", "");
        if (name === current || !/tts/i.test(name)) continue;
        // Flash over pro: faster, and the free tier allows it more often.
        if (!best || (/flash/i.test(name) && !/flash/i.test(best))) best = name;
    }
    return best;
}

// The user's keys: a linked API key group or the list typed in the settings (JSON array),
// or the old one-key-per-line text.
function readKeys() {
    var raw = "";
    try { raw = String(api_key || ""); } catch (e) {}
    var keys = [];
    try {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.length !== undefined) keys = parsed;
    } catch (e) {
        keys = raw.split(/[\n,]/);
    }
    var out = [];
    for (var i = 0; i < keys.length; i++) {
        var k = String(keys[i] || "").trim();
        if (k && out.indexOf(k) < 0) out.push(k);
    }
    return out;
}

function readSetting(name, fallback) {
    if (name === "tts_model") {
        var remembered = localStorage.getItem("tts_model");
        var chosen = "";
        try { chosen = String(tts_model || ""); } catch (e) {}
        // A model found after the chosen one 404'd stands in until the user picks another.
        if (remembered && localStorage.getItem("tts_model_for") === chosen) return String(remembered);
        localStorage.removeItem("tts_model");
        localStorage.setItem("tts_model_for", chosen);
        return chosen || fallback;
    }
    try { return String(tts_style || "").trim() || fallback; } catch (e) {}
    return fallback;
}

// Tells a linked API key group how the key went (quota rests it, invalid turns it off).
// Typed keys, or an app without key groups: nothing to tell.
function reportKey(key, status, message) {
    try { localConfig.reportApiKey(key, status, message); } catch (e) {}
}

function errorText(response) {
    var text = "";
    try {
        var json = response.json();
        text = (json.error && json.error.message) || "";
        if (json.error && json.error.status) text = json.error.status + ": " + text;
    } catch (e) {
        try { text = response.text(); } catch (e2) {}
    }
    return "HTTP " + response.status + (text ? " — " + text : "");
}
