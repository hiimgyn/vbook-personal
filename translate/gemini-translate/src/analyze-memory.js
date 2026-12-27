load('prompts.js');
load('safety.js');

var ANALYSIS_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models/";
var ANALYSIS_MODEL = "gemini-3.5-flash-lite";
var ANALYSIS_TABLE = "translation_memory";
var ANALYSIS_MAX_CHAPTERS = 30;
var ANALYSIS_BLOCK_LENGTH = 24000;
var ANALYSIS_MAX_MEMORY_ROWS = 2000;
var ANALYSIS_MAX_CONTEXT_ROWS = 80;
var ANALYSIS_MAX_ENTITIES = 60;
// Chapters are saved in a run from the one being read: past this many missing ones the rest of
// the book isn't looked through (each miss is a few database reads, for thousands of chapters).
var ANALYSIS_MAX_MISSING = 50;
var ANALYSIS_PARALLEL = 4;
var ANALYSIS_TIMEOUT = 90000;
var ANALYSIS_QUOTA_WAIT = 20000;
var ANALYSIS_MAX_QUOTA_WAITS = 3;

function execute() {
    var info;
    try {
        info = localBook.getInfo();
    } catch (e) {
        return Response.error("Không lấy được thông tin truyện: " + String(e));
    }
    if (!info || !info.id) {
        return Response.error("Action này chỉ dùng được khi mở cài đặt Gemini Translate từ một truyện");
    }

    var apiKeys = translationReadApiKeys();
    if (apiKeys.length === 0) {
        return Response.error("Vui lòng thêm Gemini API key trong cài đặt extension");
    }

    var chapterLimit = analysisReadInteger("memory_analysis_chapters", 5, 1, ANALYSIS_MAX_CHAPTERS);
    var chapters = analysisCollectChapters(info, chapterLimit);
    if (chapters.length === 0) {
        return Response.error("Không tìm thấy nội dung chương gốc đã lưu từ chương đang đọc trở đi");
    }

    var memory = analysisLoadMemory(String(info.id));
    var languages = translationRecalledLanguages(String(info.id));
    var jobs = [];
    for (var chapterIndex = 0; chapterIndex < chapters.length; chapterIndex++) {
        var blocks = analysisSplitContent(chapters[chapterIndex].text, ANALYSIS_BLOCK_LENGTH);
        for (var blockIndex = 0; blockIndex < blocks.length; blockIndex++) {
            jobs.push({
                chapter: chapters[chapterIndex],
                text: blocks[blockIndex],
                blockIndex: blockIndex,
                blockCount: blocks.length
            });
        }
    }
    console.log("Phân tích " + chapters.length + " chương (" + jobs.length + " phần)");

    var state = { keyIndex: 0, waits: 0 };
    var analyzedBlocks = 0;
    var skippedBlocks = 0;
    var changedRows = 0;
    var next = 0;
    while (next < jobs.length) {
        // The first part goes alone: the names it settles are given to all the others. After a
        // wait for quota they go one by one.
        var size = next === 0 || state.waits > 0 ? 1 : ANALYSIS_PARALLEL;
        var wave = jobs.slice(next, next + size);
        next += wave.length;

        // fetch() sends right away and only reading the response waits, so a wave runs together.
        for (var sendIndex = 0; sendIndex < wave.length; sendIndex++) {
            var sending = wave[sendIndex];
            sending.body = analysisRequestBody(sending, analysisBuildMemoryContext(memory, sending.text), languages);
            sending.keyIndex = state.keyIndex;
            sending.waits = state.waits;
            sending.response = analysisSend(apiKeys[sending.keyIndex], sending.body);
        }

        // Every answer that came is kept, also when another one of the wave failed.
        var failure = "";
        for (var readIndex = 0; readIndex < wave.length; readIndex++) {
            var job = wave[readIndex];
            var label = "chương " + job.chapter.position +
                (job.blockCount > 1 ? " (phần " + (job.blockIndex + 1) + "/" + job.blockCount + ")" : "");
            var result = analysisReceive(job, apiKeys, state, failure !== "");
            if (result.error) {
                if (!failure) failure = "Phân tích dừng ở " + label + ": " + result.error;
                continue;
            }
            if (result.skipped) {
                skippedBlocks++;
                console.log("Bỏ qua " + label + ": " + result.skipped);
                continue;
            }
            changedRows += analysisMergeEntities(
                String(info.id),
                memory,
                result.entities,
                job.text,
                job.chapter.position,
                translationIsChineseSource(job.text, languages.from),
                translationIsChineseLanguage(languages.to),
                analysisIsConvert(job.text, languages)
            );
            analyzedBlocks++;
            console.log("Xong " + label + " - " + analyzedBlocks + "/" + jobs.length);
        }
        if (failure) return Response.error(failure);
    }

    if (analyzedBlocks === 0) return Response.error("Gemini không trả về kết quả phân tích dùng được. Hãy thử lại.");
    return Response.success("Đã phân tích " + chapters.length + " chương (" + analyzedBlocks + " phần" +
        (skippedBlocks > 0 ? ", bỏ qua " + skippedBlocks + " phần lỗi" : "") +
        "), thực hiện " + changedRows + " lượt cập nhật bộ nhớ dịch");
}

function analysisIsConvert(text, languages) {
    return languages.to === "vi" && !translationIsChineseSource(text, languages.from) && translationLooksVietnamese(text);
}

function analysisCollectChapters(info, limit) {
    var toc;
    try {
        toc = localBook.getTableOfContent();
    } catch (e) {
        return [];
    }
    if (!Array.isArray(toc) || toc.length === 0) return [];

    toc.sort(function (left, right) {
        return Number(left.position || 0) - Number(right.position || 0);
    });

    var startPosition = parseInt(info.lastReadChapterIndex, 10);
    if (isNaN(startPosition) || startPosition < 0) startPosition = 0;
    var selected = [];
    var seenPositions = {};
    var missing = 0;
    for (var index = 0; index < toc.length && selected.length < limit && missing < ANALYSIS_MAX_MISSING; index++) {
        var tocItem = toc[index];
        var position = Number(tocItem.position);
        if (isNaN(position) || position < startPosition) continue;
        if (String(tocItem.id || "").indexOf("_section_") >= 0) continue;
        if (seenPositions[position]) continue;
        seenPositions[position] = true;
        missing++;

        var content;
        try {
            content = localBook.getChapterContent(position);
        } catch (e2) {
            continue;
        }
        if (!content || !content.content) continue;

        var raw = content.content.raw;
        if (raw === null || raw === undefined) raw = content.content[""];
        if (raw === null || raw === undefined || String(raw).trim() === "") continue;
        var cleaned = analysisCleanContent(String(raw));
        if (!cleaned) continue;

        missing = 0;
        selected.push({
            position: position,
            title: analysisChapterTitle(tocItem.title, position),
            text: cleaned
        });
    }
    return selected;
}

function analysisChapterTitle(value, position) {
    if (value && value.raw) return String(value.raw);
    if (value && value[""]) return String(value[""]);
    if (value) {
        for (var key in value) {
            if (value.hasOwnProperty(key) && value[key]) return String(value[key]);
        }
    }
    return "Chương " + position;
}

function analysisCleanContent(value) {
    var text = String(value || "");
    if (/<[a-z][\s\S]*>/i.test(text)) {
        try {
            text = Html.parse(text).text();
        } catch (e) {}
    }
    return text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
}

function analysisSplitContent(text, maxLength) {
    var blocks = [];
    var remaining = String(text || "").trim();
    while (remaining.length > maxLength) {
        var cut = remaining.lastIndexOf("\n\n", maxLength);
        if (cut < Math.floor(maxLength * 0.6)) cut = remaining.lastIndexOf("\n", maxLength);
        if (cut < Math.floor(maxLength * 0.6)) cut = maxLength;
        blocks.push(remaining.substring(0, cut).trim());
        remaining = remaining.substring(cut).trim();
    }
    if (remaining) blocks.push(remaining);
    return blocks;
}

function analysisRequestBody(job, memoryContext, languages) {
    var chapter = job.chapter;
    var text = job.text;
    var chinese = translationIsChineseSource(text, languages.from);
    var convert = analysisIsConvert(text, languages);
    var sourceName = chinese ? translationLanguageName("zh") : translationLanguageName(convert ? "vi" : languages.from);
    var targetName = translationLanguageName(languages.to);
    var instruction = "Bạn là biên tập viên phân tích truyện để xây dựng bộ nhớ dịch bền vững từ " + sourceName +
        " sang " + targetName + ". " +
        "Chỉ trích xuất thông tin có độ tin cậy cao từ đoạn được cung cấp; không dịch toàn chương và không suy đoán khi thiếu bằng chứng. " +
        "Tên/cách dịch đã có trong BỘ NHỚ HIỆN TẠI là chuẩn bắt buộc, không tự đổi. " +
        "Phân biệt nhân vật trùng họ, gộp biệt danh vào đúng nhân vật, và ghi quan hệ theo góc nhìn của nhân vật đang xét. " +
        "Xưng hô chỉ ghi khi lời thoại hoặc vai vế cho thấy rõ. " +
        "Trả về duy nhất một JSON hợp lệ, không Markdown, dạng: " +
        '{"entities":[{"source":"tên/thuật ngữ đúng như nguyên văn","target":"cách dịch ổn định sang ngôn ngữ đích",' +
        '"kind":"character|place|organization|term","aliases":["biệt danh đúng như nguyên văn"],' +
        '"gender":"male|female|unknown","role":"vai trò ngắn gọn",' +
        '"relationships":[{"with":"tên nguyên văn của người kia","type":"quan hệ",' +
        '"addressTo":"nhân vật này gọi người kia","addressFrom":"người kia gọi nhân vật này"}],' +
        '"note":"ghi chú ngắn cần cho các chương sau"}]}. ' +
        "source và aliases phải là chuỗi xuất hiện nguyên văn trong đoạn hoặc đã có trong bộ nhớ; target viết bằng " + targetName + ". " +
        "Không lấy đại từ, từ thông thường, câu dài, dữ liệu mơ hồ; tối đa " + ANALYSIS_MAX_ENTITIES + " mục. " +
        "Mục đã có trong bộ nhớ mà đoạn này không cho biết gì thêm thì không ghi lại; mục đã có và có thông tin mới thì chỉ ghi source, target và phần mới. " +
        "Bỏ hẳn các trường không có dữ liệu.";
    if (convert) {
        instruction += " Nguyên văn là bản convert tiếng Việt: chỉ lấy tên và thuật ngữ viết hoa; tên không đổi thì target ghi giống source.";
    }

    var userText = "CHƯƠNG: " + chapter.title + " (vị trí " + chapter.position +
        ", phần " + (job.blockIndex + 1) + "/" + job.blockCount + ")";
    if (memoryContext) userText += "\n\nBỘ NHỚ HIỆN TẠI:\n" + memoryContext;
    userText += "\n\nNỘI DUNG CẦN PHÂN TÍCH:\n" + text;

    var request = {
        systemInstruction: { parts: [{ text: instruction }] },
        contents: [{ role: "user", parts: [{ text: userText }] }],
        generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 8192,
            responseMimeType: "application/json"
        }
    };
    applyGeminiSafetySettings(request);
    return JSON.stringify(request);
}

function analysisSend(apiKey, body) {
    return fetch(ANALYSIS_API_BASE + encodeURIComponent(ANALYSIS_MODEL) + ":generateContent", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey
        },
        body: body,
        timeout: ANALYSIS_TIMEOUT
    });
}

// Waits for a job's answer; on a refused key moves on to the next ones, from the key it was sent
// with. state.keyIndex is the key that last worked. lastTry: another job of the wave has failed
// for good, no more requests for this one.
// Returns { entities, error, skipped }: error ends the run, skipped only leaves this part out.
function analysisReceive(job, apiKeys, state, lastTry) {
    var response = job.response;
    var keyIndex = job.keyIndex;
    var refusedKeys = 0;
    var retried = false;

    while (true) {
        if (response.ok) {
            state.keyIndex = keyIndex;
            translationReportKey(apiKeys[keyIndex], 200);
            return analysisReadAnswer(response);
        }

        var status = response.status;
        var details = analysisApiError(response);
        // Google answers a wrong or expired key with 400.
        var invalidKey = status === 400 && /api key/i.test(details.message);
        translationReportKey(apiKeys[keyIndex], invalidKey ? 401 : status, details.message);
        if (lastTry) return { entities: [], error: details.message };

        if (translationIsServerError(status) && !retried) {
            retried = true;
            sleep(2000);
        } else if (invalidKey || status === 401 || status === 403 || status === 429) {
            refusedKeys++;
            if (refusedKeys >= apiKeys.length) {
                // The limit per minute passes, the one per day doesn't.
                if (status !== 429 || details.isDaily) return { entities: [], error: details.message };
                // Refused before the wait another job of the wave has done: just sent again.
                if (job.waits === state.waits) {
                    if (state.waits >= ANALYSIS_MAX_QUOTA_WAITS) return { entities: [], error: details.message };
                    state.waits++;
                    console.log("Hết lượt gọi trong phút này, chờ " + ANALYSIS_QUOTA_WAIT / 1000 + " giây");
                    sleep(ANALYSIS_QUOTA_WAIT);
                }
                job.waits = state.waits;
                refusedKeys = 0;
            }
            keyIndex = (keyIndex + 1) % apiKeys.length;
        } else {
            return { entities: [], error: details.message };
        }
        response = analysisSend(apiKeys[keyIndex], job.body);
    }
}

function analysisReadAnswer(response) {
    var data;
    try {
        data = JSON.parse(response.text());
    } catch (e) {
        return { entities: [], error: "", skipped: "Gemini trả về dữ liệu không hợp lệ" };
    }
    var parsed = analysisParseEntities(analysisExtractText(data));
    return { entities: parsed.entities, error: "", skipped: parsed.error };
}

function analysisParseEntities(value) {
    var text = analysisStripFence(value);
    var data;
    try {
        data = JSON.parse(text);
    } catch (e) {
        var objectMatch = text.match(/\{[\s\S]*\}/);
        try {
            data = objectMatch ? JSON.parse(objectMatch[0]) : null;
        } catch (e2) {
            data = null;
        }
    }
    var entities = null;
    if (Array.isArray(data)) {
        entities = data;
    } else if (data && Array.isArray(data.entities)) {
        entities = data.entities;
    } else if (data && Array.isArray(data.items)) {
        entities = data.items;
    } else if (data && data.result && Array.isArray(data.result.entities)) {
        entities = data.result.entities;
    } else if (data && data.data && Array.isArray(data.data.entities)) {
        entities = data.data.entities;
    }
    if (!entities && data && typeof data === "object") {
        var discovered = [];
        for (var key in data) {
            if (!data.hasOwnProperty(key) || !Array.isArray(data[key])) continue;
            for (var itemIndex = 0; itemIndex < data[key].length; itemIndex++) {
                var item = data[key][itemIndex];
                if (item && (item.source || item.target)) discovered.push(item);
            }
        }
        if (discovered.length > 0) entities = discovered;
        else return { entities: [], error: "" };
    }
    if (!entities) return { entities: [], error: "Gemini trả về JSON không thể phân tích" };
    return { entities: entities.slice(0, ANALYSIS_MAX_ENTITIES), error: "" };
}

function analysisLoadMemory(bookId) {
    var memory = {};
    try {
        var total = localDatabase.count(bookId, ANALYSIS_TABLE);
        var rows = localDatabase.list(bookId, ANALYSIS_TABLE, 0, Math.min(total, ANALYSIS_MAX_MEMORY_ROWS));
        for (var index = 0; rows && index < rows.length; index++) {
            var key = analysisOneLine(rows[index].key);
            if (!key) continue;
            memory[key] = analysisParseMemoryValue(rows[index].value);
        }
    } catch (e) {}
    return memory;
}

function analysisParseMemoryValue(value) {
    var raw = String(value || "");
    try {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.target) return parsed;
    } catch (e) {}
    return { target: raw, kind: "term", note: "", aliases: [], relationships: [], chapters: [] };
}

function analysisBuildMemoryContext(memory, text) {
    var lines = [];
    for (var source in memory) {
        if (!memory.hasOwnProperty(source)) continue;
        var data = memory[source] || {};
        var aliases = Array.isArray(data.aliases) ? data.aliases : [];
        var matched = translationTermInText(text, source);
        for (var aliasIndex = 0; !matched && aliasIndex < aliases.length; aliasIndex++) {
            if (translationTermInText(text, String(aliases[aliasIndex]))) matched = true;
        }
        if (!matched) continue;

        var line = "- " + source;
        if (aliases.length > 0) line += " (còn gọi: " + aliases.join(", ") + ")";
        line += " => " + String(data.target || "") + " [" + String(data.kind || "term") + "]";
        var details = [];
        if (data.gender && data.gender !== "unknown") details.push("giới tính " + data.gender);
        if (data.role) details.push(String(data.role));
        if (data.note) details.push(String(data.note));
        if (data.autoNote) details.push(String(data.autoNote));
        if (Array.isArray(data.relationships)) {
            for (var relationshipIndex = 0; relationshipIndex < data.relationships.length; relationshipIndex++) {
                var relationship = data.relationships[relationshipIndex];
                if (!relationship || !relationship.with || !relationship.type) continue;
                var relationshipText = relationship.with + ": " + relationship.type;
                if (relationship.addressTo) relationshipText += ", gọi " + relationship.addressTo;
                if (relationship.addressFrom) relationshipText += ", được gọi " + relationship.addressFrom;
                details.push(relationshipText);
            }
        }
        if (details.length > 0) line += " — " + details.join("; ");
        lines.push(line);
        if (lines.length >= ANALYSIS_MAX_CONTEXT_ROWS) break;
    }
    return lines.join("\n");
}

function analysisMergeEntities(bookId, memory, entities, text, position, chinese, chineseTarget, convert) {
    if (!Array.isArray(entities) || entities.length === 0) return 0;
    var records = [];
    var touched = {};

    for (var index = 0; index < entities.length; index++) {
        var entity = entities[index];
        if (!entity) continue;
        var source = analysisOneLine(entity.source);
        var target = analysisOneLine(entity.target);
        if (!source || !target) continue;
        if (analysisContainsChinese(target) && !chineseTarget) continue;

        var canonical = analysisFindCanonical(memory, source);
        if (!canonical && !translationIsMemoryTerm(source, target, text, chinese, convert)) continue;
        if (!canonical) canonical = source;
        if (touched[canonical]) continue;

        var old = memory[canonical] || {};
        var merged = {};
        merged.target = analysisOneLine(old.target) || target;
        merged.kind = analysisNormalizeKind(old.kind || entity.kind);
        merged.note = analysisOneLine(old.note || "");
        merged.aliases = analysisMergeAliases(old.aliases, entity.aliases, canonical, text, chinese);
        if (source !== canonical && merged.aliases.indexOf(source) < 0) merged.aliases.push(source);
        merged.gender = analysisMergeSingle(old.gender, entity.gender, "unknown");
        merged.role = analysisMergeText(old.role, entity.role, 400);
        merged.relationships = analysisMergeRelationships(old.relationships, entity.relationships);
        merged.autoNote = analysisMergeText(old.autoNote, entity.note, 500);
        merged.chapters = analysisMergeChapters(old.chapters, position);
        merged.updatedAt = Date.now();

        memory[canonical] = merged;
        records.push({ key: canonical, value: JSON.stringify(merged) });
        touched[canonical] = true;
    }

    if (records.length === 0) return 0;
    try {
        return Number(localDatabase.upsertAll(bookId, ANALYSIS_TABLE, records)) || 0;
    } catch (e) {
        return 0;
    }
}

function analysisFindCanonical(memory, source) {
    if (memory[source]) return source;
    for (var key in memory) {
        if (!memory.hasOwnProperty(key)) continue;
        var aliases = memory[key] && Array.isArray(memory[key].aliases) ? memory[key].aliases : [];
        for (var index = 0; index < aliases.length; index++) {
            if (String(aliases[index]) === source) return key;
        }
    }
    return "";
}

function analysisMergeAliases(oldAliases, newAliases, source, text, chinese) {
    var result = [];
    var lists = [Array.isArray(oldAliases) ? oldAliases : [], Array.isArray(newAliases) ? newAliases : []];
    for (var listIndex = 0; listIndex < lists.length; listIndex++) {
        for (var index = 0; index < lists[listIndex].length; index++) {
            var alias = analysisOneLine(lists[listIndex][index]);
            if (!alias || alias === source) continue;
            if (chinese && !analysisContainsChinese(alias)) continue;
            if (listIndex === 1 && !translationTermInText(text, alias)) continue;
            if (result.indexOf(alias) < 0) result.push(alias);
            if (result.length >= 20) return result;
        }
    }
    return result;
}

function analysisMergeRelationships(oldRelationships, newRelationships) {
    var result = [];
    var seen = {};
    var lists = [
        Array.isArray(oldRelationships) ? oldRelationships : [],
        Array.isArray(newRelationships) ? newRelationships : []
    ];
    for (var listIndex = 0; listIndex < lists.length; listIndex++) {
        for (var index = 0; index < lists[listIndex].length; index++) {
            var item = lists[listIndex][index];
            if (!item) continue;
            var withName = analysisOneLine(item.with);
            var type = analysisOneLine(item.type);
            if (!withName || !type) continue;
            var key = withName.toLowerCase() + "|" + type.toLowerCase();
            if (seen[key]) continue;
            seen[key] = true;
            result.push({
                with: withName,
                type: type,
                addressTo: analysisOneLine(item.addressTo || ""),
                addressFrom: analysisOneLine(item.addressFrom || "")
            });
            if (result.length >= 20) return result;
        }
    }
    return result;
}

function analysisMergeChapters(oldChapters, position) {
    var result = Array.isArray(oldChapters) ? oldChapters.slice(0) : [];
    if (result.indexOf(position) < 0) result.push(position);
    if (result.length > 30) result = result.slice(result.length - 30);
    return result;
}

function analysisMergeSingle(oldValue, newValue, fallback) {
    var oldText = analysisOneLine(oldValue || "");
    var newText = analysisOneLine(newValue || "");
    if (oldText && oldText !== fallback) return oldText;
    return newText || oldText || fallback;
}

function analysisMergeText(oldValue, newValue, maxLength) {
    var oldText = analysisOneLine(oldValue || "");
    var newText = analysisOneLine(newValue || "");
    if (!oldText) return newText.substring(0, maxLength);
    if (!newText || oldText.indexOf(newText) >= 0) return oldText.substring(0, maxLength);
    return (oldText + "; " + newText).substring(0, maxLength);
}

function analysisNormalizeKind(value) {
    var kind = String(value || "term").toLowerCase();
    if (kind === "character" || kind === "place" || kind === "organization" || kind === "term") return kind;
    return "term";
}

function analysisReadConfig(key, fallback) {
    var value = localConfig.getItem(translationConfigKey(key));
    return value === null || value === undefined || value === "" ? fallback : String(value);
}

function analysisReadInteger(key, fallback, min, max) {
    var value = parseInt(analysisReadConfig(key, String(fallback)), 10);
    if (isNaN(value)) value = fallback;
    if (value < min) value = min;
    if (value > max) value = max;
    return value;
}

function analysisExtractText(data) {
    if (!data || !data.candidates || data.candidates.length === 0) return "";
    var content = data.candidates[0].content;
    if (!content || !content.parts) return "";
    var result = "";
    var fallback = "";
    for (var index = 0; index < content.parts.length; index++) {
        var part = content.parts[index];
        if (!part || !part.text) continue;
        fallback += String(part.text);
        if (!part.thought) result += String(part.text);
    }
    return result || fallback;
}

function analysisApiError(response) {
    var text = response.text();
    var data;
    try {
        data = JSON.parse(text);
    } catch (e) {
        data = null;
    }
    var message = data && data.error && data.error.message ? String(data.error.message) : "";
    return {
        message: translationHttpError("Gemini", response.status, message),
        isDaily: /PerDay/i.test(String(text))
    };
}

function analysisStripFence(value) {
    var text = String(value || "").trim();
    var match = text.match(/^```[^\n]*\n([\s\S]*?)\n```$/);
    return match ? match[1] : text;
}

function analysisContainsChinese(value) {
    return /[\u3400-\u9fff\uf900-\ufaff]/.test(String(value || ""));
}

function analysisOneLine(value) {
    return String(value || "").replace(/[\r\n\t]+/g, " ").replace(/\s{2,}/g, " ").trim();
}
