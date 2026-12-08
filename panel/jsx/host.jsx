/*
  Metal Style Generator — серверна частина панелі (ExtendScript).
  Панель викликає ці функції через CEP evalScript. Уся побудова металу,
  рамок і фону виконується рушієм Metal_Style_Generator.jsx, що лежить
  у цій самій папці (його кладе туди install.sh).
*/

var MSG_ROOT = null;   // шлях до папки розширення (передає панель)
var MSG_HOST_LANG = "uk";

function msgSetRoot(path, lang) {
    MSG_ROOT = path;
    MSG_HOST_LANG = lang === "en" ? "en" : "uk";
    return "ok";
}

function msgT(uk, en) { return MSG_HOST_LANG === "en" ? en : uk; }

function msgEngineFile() {
    var candidates = [];
    if (MSG_ROOT) {
        candidates.push(MSG_ROOT + "/jsx/Metal_Style_Generator.jsx");
        candidates.push(MSG_ROOT + "/../Metal_Style_Generator.jsx");   // запуск прямо з репозиторію
    }
    try { candidates.push(File($.fileName).parent.fsName + "/Metal_Style_Generator.jsx"); } catch (e) {}
    for (var i = 0; i < candidates.length; i++) {
        var f = new File(candidates[i]);
        if (f.exists) return f;
    }
    return null;
}

// Виклик рушія в одному з режимів без вікна; повертає MSG_RESULT рядком.
function msgCall(flag, payload) {
    var f = msgEngineFile();
    if (!f) return "error:" + msgT("Не знайдено рушій Metal_Style_Generator.jsx. Перевстановіть панель (install.sh).",
        "Engine Metal_Style_Generator.jsx not found. Reinstall the panel (install.sh).");
    $.global.MSG_INFO = null; $.global.MSG_JOB = null; $.global.MSG_CLEAR = null; $.global.MSG_TEST = null;
    $.global.MSG_RESULT = "";
    $.global[flag] = payload || true;
    try {
        $.evalFile(f);
    } catch (e) {
        $.global.MSG_RESULT = "error:" + e + (e.line ? msgT(" (рядок ", " (line ") + e.line + ")" : "");
    }
    $.global[flag] = null;
    return String($.global.MSG_RESULT);
}

function msgInfo(lang) {
    return msgCall("MSG_INFO", { lang: lang || MSG_HOST_LANG });
}

// jobSource — JSON-рядок налаштувань (валідний JS-літерал).
function msgRun(jobSource) {
    var job;
    try { job = eval("(" + jobSource + ")"); }
    catch (e) { return "error:" + msgT("Невірні налаштування: ", "Invalid settings: ") + e; }
    var t0 = new Date().getTime();
    var r = msgCall("MSG_JOB", job);
    if (r === "ok") r = "ok:" + ((new Date().getTime() - t0) / 1000).toFixed(1);
    return r;
}

function msgClear() {
    return msgCall("MSG_CLEAR");
}

// Стан документа: чи є документ, режим кольору, скільки виділено текстів.
function msgDocState() {
    if (app.documents.length === 0) return ({ hasDoc: false, cmyk: false, selText: 0 }).toSource();
    var doc = app.activeDocument, n = 0;
    function walk(it) {
        if (it.typename === "TextFrame") n++;
        else if (it.typename === "GroupItem") for (var i = 0; i < it.pageItems.length; i++) walk(it.pageItems[i]);
    }
    try {
        var sel = doc.selection;
        if (sel && sel.length) for (var i = 0; i < sel.length; i++) walk(sel[i]);
    } catch (e) {}
    return ({
        hasDoc: true,
        name: doc.name,
        cmyk: doc.documentColorSpace === DocumentColorSpace.CMYK,
        selText: n
    }).toSource();
}

// Список шрифтів: [{f: родина, s: [[накреслення, PostScript-назва], ...]}, ...]
function msgFonts() {
    var map = {}, fams = [], tf = app.textFonts, n = tf.length;
    for (var i = 0; i < n; i++) {
        var f = tf[i], fam;
        try { fam = f.family; } catch (e) { continue; }
        if (!fam) continue;
        if (!map.hasOwnProperty(fam)) { map[fam] = []; fams.push(fam); }
        map[fam].push([f.style, f.name]);
    }
    fams.sort(function (a, b) { a = a.toLowerCase(); b = b.toLowerCase(); return a < b ? -1 : (a > b ? 1 : 0); });
    var out = [];
    for (var k = 0; k < fams.length; k++) out.push({ f: fams[k], s: map[fams[k]] });
    return out.toSource();
}

// Експорт активної монтажної області в PNG 300 dpi із прозорістю.
function msgExportPNG() {
    if (app.documents.length === 0) return "error:" + msgT("Немає відкритого документа.", "No document is open.");
    var target = File.saveDialog(msgT("Зберегти PNG із прозорим фоном", "Save PNG with transparent background"), "*.png");
    if (!target) return "cancel";
    if (!/\.png$/i.test(target.name)) target = new File(target.fsName + ".png");
    try {
        var opts = new ExportOptionsPNG24();
        opts.antiAliasing = true;
        opts.transparency = true;
        opts.artBoardClipping = true;
        opts.horizontalScale = 416.6667;
        opts.verticalScale = 416.6667;
        app.activeDocument.exportFile(target, ExportType.PNG24, opts);
        return "ok:" + target.fsName;
    } catch (e) {
        return "error:" + e;
    }
}
