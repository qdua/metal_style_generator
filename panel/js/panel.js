/*
  Metal Style Generator — логіка панелі.
  Налаштування мають ті самі ключі, що й у рушії Metal_Style_Generator.jsx.
*/
(function () {
    "use strict";

    var $ = function (id) { return document.getElementById(id); };
    var t = I18N.t;
    var LS_SETTINGS = "msg.settings.v3";
    var LS_PRESETS = "msg.presets.v3";

    var info = null;          // довідка від рушія (метали, пресети, налаштування)
    var fonts = [];           // [{f, s: [[style, ps], ...]}]
    var docState = { hasDoc: false, cmyk: false, selText: 0 };
    var busy = false, pending = false, previewTimer = null;

    // ------------------------------------------------------------------
    // Демо-дані — коли панель відкрита в браузері, поза Illustrator.
    // ------------------------------------------------------------------
    var DEMO_INFO = {
        app: "Metal Style Generator", version: "3.0",
        defaults: {
            mode: 2, metal: 0, source: "lines",
            lines: [{ text: "ДИПЛОМ", size: 110 }, { text: "DIPLOM", size: 110 }, { text: "", size: 60 }, { text: "", size: 40 }],
            font: "TimesNewRomanPS-BoldMT", tracking: 40, gap: 28,
            depth: 4, bevel: true, glints: true, glow: false, autoKern: true, keepEditable: true,
            thickness: 16, margin: 12, corners: 0, radius: 24, keyline: false, frameGlints: true,
            frameSize: "artboard", shape: 0, widthMM: 210, heightMM: 297, sides: 6, fitArtboard: true,
            bgMode: 0, bgArea: 0, bgColor1: "#6A2C91", bgColor2: "#2A0F45", bgDir: 0,
            foil: false, png: false, replace: true
        },
        presets: [{ name: "Диплом A4", s: {} }, { name: "Власний (форма й розмір рамки)", s: { frameSize: "custom" }, custom: true }],
        metals: [
            { name: "Класичне золото", deep: [58, 24, 0], mid: [226, 146, 8], light: [255, 206, 40], spec: [255, 240, 150] },
            { name: "Яскраве золото", deep: [84, 36, 0], mid: [242, 166, 0], light: [255, 224, 58], spec: [255, 252, 212] },
            { name: "Шампань", deep: [82, 54, 24], mid: [212, 176, 112], light: [244, 224, 168], spec: [255, 250, 230] },
            { name: "Античне золото", deep: [46, 25, 6], mid: [178, 124, 40], light: [226, 184, 98], spec: [248, 228, 172] },
            { name: "Рожеве золото", deep: [72, 32, 26], mid: [206, 136, 116], light: [240, 190, 168], spec: [255, 236, 226] },
            { name: "Срібло", deep: [38, 40, 45], mid: [166, 170, 178], light: [218, 222, 228], spec: [252, 253, 255] },
            { name: "Хром", deep: [14, 16, 22], mid: [140, 152, 168], light: [222, 230, 240], spec: [255, 255, 255] },
            { name: "Бронза", deep: [42, 18, 6], mid: [168, 98, 46], light: [214, 150, 88], spec: [246, 212, 168] }
        ],
        corners: ["Прямі", "Заокруглені", "Ромби", "Розетки", "Квадрати", "Скошені"],
        shapes: ["Прямокутник", "Ромб", "Коло / овал", "Багатокутник"],
        formats: [["— швидкий вибір —"], ["A4 — 210 × 297 мм", 210, 297], ["Коло 150 мм", 150, 150]],
        bgModes: ["Без фону", "Колір", "Градієнт"],
        bgAreas: ["Всередині рамки", "Вся монтажна область"],
        bgDirs: ["Згори вниз", "Зліва направо", "По діагоналі", "Радіальний (від центру)"],
        bgPresets: [["— готові кольори —"], ["Королівський пурпур", "#6A2C91", "#2A0F45"], ["Бордо", "#8A2232", "#3A0A12"]],
        hasDoc: false, cmyk: false
    };
    var DEMO_FONTS = [
        { f: "Georgia", s: [["Regular", "Georgia"], ["Bold", "Georgia-Bold"], ["Italic", "Georgia-Italic"]] },
        { f: "Times New Roman", s: [["Regular", "TimesNewRomanPSMT"], ["Bold", "TimesNewRomanPS-BoldMT"]] }
    ];

    var CORNER_ROUND = 1, CORNER_CHAMFER = 5;
    var MIN_LINES = 1, MAX_LINES = 10, SHOWN_LINES = 2;

    // ------------------------------------------------------------------
    // Рядки тексту: за замовчуванням 2, кнопка «＋» додає до 10.
    // ------------------------------------------------------------------
    function lineCount() { return $("linesList").children.length; }

    function addLineRow(text, size, focus) {
        if (lineCount() >= MAX_LINES) return null;
        var row = document.createElement("div");
        row.className = "line";
        row.innerHTML = '<input type="text" class="lt" spellcheck="false">' +
                        '<input type="number" class="ls" min="6" max="1000">' +
                        '<button class="del" title="">✕</button>';
        var lt = row.querySelector(".lt"), ls = row.querySelector(".ls"), del = row.querySelector(".del");
        lt.value = text || "";
        ls.value = size || 40;
        del.title = t("Видалити рядок");
        [lt, ls].forEach(function (el) {
            el.addEventListener("change", changed);
            el.addEventListener("input", function () {
                if ($("preview").checked) { clearTimeout(previewTimer); previewTimer = setTimeout(changed, 900); }
            });
        });
        del.addEventListener("click", function () {
            if (lineCount() <= MIN_LINES) { lt.value = ""; changed(); return; }
            row.remove();
            changed();
        });
        $("linesList").appendChild(row);
        updateLineButtons();
        if (focus) lt.focus();
        return row;
    }

    function setLines(lines) {
        $("linesList").innerHTML = "";
        // Показати всі рядки до останнього непорожнього, але не менше двох.
        var last = -1;
        for (var i = 0; i < lines.length; i++) if (lines[i] && lines[i].text) last = i;
        var n = Math.min(MAX_LINES, Math.max(SHOWN_LINES, last + 1));
        for (var k = 0; k < n; k++) {
            var L = lines[k] || { text: "", size: 40 };
            addLineRow(L.text, L.size);
        }
    }

    function updateLineButtons() {
        var n = lineCount(), add = $("addLine");
        add.textContent = "＋ " + t("Додати рядок") + " (" + n + "/" + MAX_LINES + ")";
        if (!add.closest("#linesBox").dataset.off) add.disabled = n >= MAX_LINES;
        Array.prototype.forEach.call($("linesList").querySelectorAll(".del"), function (b) {
            b.style.visibility = n <= MIN_LINES ? "hidden" : "visible";
        });
    }

    // ------------------------------------------------------------------
    // Допоміжні
    // ------------------------------------------------------------------
    function clone(o) { return JSON.parse(JSON.stringify(o)); }

    function merge(base, over) {
        var r = clone(base);
        for (var k in over) if (Object.prototype.hasOwnProperty.call(over, k)) r[k] = clone(over[k]);
        return r;
    }

    function fillSelect(sel, items, valueFn) {
        sel.innerHTML = "";
        items.forEach(function (it, i) {
            var o = document.createElement("option");
            o.textContent = Array.isArray(it) ? it[0] : (it.name || it);
            o.value = valueFn ? valueFn(it, i) : String(i);
            sel.appendChild(o);
        });
    }

    function rgbCss(c) { return "rgb(" + c[0] + "," + c[1] + "," + c[2] + ")"; }

    function normHex(h) {
        var m = /^#?([0-9a-f]{6})$/i.exec(String(h || "").trim());
        return m ? "#" + m[1].toUpperCase() : null;
    }

    function setStatus(text, kind) {
        var s = $("status");
        s.textContent = text || "";
        s.className = "status" + (kind ? " " + kind : "");
        s.title = text || "";
    }

    function loadJSON(key, fallback) {
        try { var v = JSON.parse(localStorage.getItem(key)); return v || fallback; } catch (e) { return fallback; }
    }
    function saveJSON(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }

    // ------------------------------------------------------------------
    // Тема Illustrator
    // ------------------------------------------------------------------
    function applyTheme() {
        var skin = CEP.hostSkin();
        if (!skin || !skin.panelBackgroundColor) return;
        var c = skin.panelBackgroundColor.color;
        var r = Math.round(c.red), g = Math.round(c.green), b = Math.round(c.blue);
        var root = document.documentElement.style;
        root.setProperty("--bg", "rgb(" + r + "," + g + "," + b + ")");
        var lum = (0.299 * r + 0.587 * g + 0.114 * b);
        document.body.classList.toggle("light", lum > 140);
        if (lum <= 140) {
            var d = function (k) { return Math.max(0, Math.min(255, Math.round(k))); };
            root.setProperty("--ctrl", "rgb(" + d(r + 12) + "," + d(g + 12) + "," + d(b + 12) + ")");
            root.setProperty("--ctrl-hover", "rgb(" + d(r + 22) + "," + d(g + 22) + "," + d(b + 22) + ")");
            root.setProperty("--border", "rgb(" + d(r - 14) + "," + d(g - 14) + "," + d(b - 14) + ")");
            root.setProperty("--line", "rgb(" + d(r - 8) + "," + d(g - 8) + "," + d(b - 8) + ")");
        }
    }

    // ------------------------------------------------------------------
    // Шрифти
    // ------------------------------------------------------------------
    function styleScore(style) {
        var s = String(style).toLowerCase(), score = 0;
        if (/italic|oblique|kursiv/.test(s)) score -= 50;
        if (/^bold$|^bold\b/.test(s)) score += 40;
        else if (/black|heavy|extrabold|ultra/.test(s)) score += 35;
        else if (/semibold|demi/.test(s)) score += 30;
        else if (/bold/.test(s)) score += 25;
        else if (/regular|roman|book|normal/.test(s)) score += 10;
        if (/condensed|narrow|compressed/.test(s)) score -= 5;
        return score;
    }

    function findFontByPs(ps) {
        for (var i = 0; i < fonts.length; i++) {
            for (var k = 0; k < fonts[i].s.length; k++) if (fonts[i].s[k][1] === ps) return { fam: fonts[i].f, ps: ps };
        }
        return null;
    }

    function fillFamilies(preferFam, preferPs) {
        var q = $("fontSearch").value.toLowerCase().replace(/[\s\-_]/g, "");
        var fam = $("family");
        fam.innerHTML = "";
        var shown = 0, pick = -1;
        fonts.forEach(function (F) {
            if (q) {
                var hay = F.f.toLowerCase().replace(/[\s\-_]/g, "");
                var hit = hay.indexOf(q) >= 0 || F.s.some(function (s) {
                    return s[1].toLowerCase().replace(/[\s\-_]/g, "").indexOf(q) >= 0;
                });
                if (!hit) return;
            }
            var o = document.createElement("option");
            o.textContent = F.f; o.value = F.f;
            fam.appendChild(o);
            if (F.f === preferFam) pick = shown;
            shown++;
        });
        if (shown) { fam.selectedIndex = pick >= 0 ? pick : 0; fillStyles(preferPs); }
        else { $("style").innerHTML = ""; $("fontInfo").textContent = t("Нічого не знайдено"); }
    }

    function fillStyles(preferPs) {
        var famName = $("family").value, st = $("style");
        st.innerHTML = "";
        var F = fonts.filter(function (x) { return x.f === famName; })[0];
        if (!F) return;
        var arr = F.s.slice().sort(function (a, b) { return styleScore(b[0]) - styleScore(a[0]); });
        var pick = 0;
        arr.forEach(function (s, i) {
            var o = document.createElement("option");
            o.textContent = s[0]; o.value = s[1];
            st.appendChild(o);
            if (s[1] === preferPs) pick = i;
        });
        st.selectedIndex = pick;
        $("fontInfo").textContent = "PostScript: " + st.value;
    }

    function selectFont(ps) {
        var hit = findFontByPs(ps) || findFontByPs("TimesNewRomanPS-BoldMT") || findFontByPs("Georgia-Bold");
        $("fontSearch").value = "";
        if (hit) fillFamilies(hit.fam, hit.ps); else fillFamilies();
    }

    // ------------------------------------------------------------------
    // Налаштування <-> UI
    // ------------------------------------------------------------------
    var MODE = 2;

    function setMode(v) {
        MODE = v;
        Array.prototype.forEach.call($("mode").children, function (b) {
            b.classList.toggle("active", Number(b.dataset.v) === v);
        });
    }

    function setMetal(i) {
        $("metal").selectedIndex = i;
        Array.prototype.forEach.call($("metalChips").children, function (c, k) {
            c.classList.toggle("active", k === i);
        });
    }

    function setColor(n, hex) {
        var h = normHex(hex) || "#000000";
        $("bgColor" + n + "Hex").value = h;
        $("bgColor" + n + "Pick").value = h.toLowerCase();
    }

    function setUI(S) {
        setMode(S.mode);
        setMetal(Math.min(S.metal, info.metals.length - 1));
        var bySel = S.source === "selection" && docState.selText > 0;
        $("srcSel").checked = bySel; $("srcLines").checked = !bySel;
        setLines(S.lines || []);
        if (fonts.length) selectFont(S.font);
        $("tracking").value = S.tracking; $("gap").value = S.gap;
        $("depth").value = String(S.depth);
        if ($("depth").selectedIndex < 0) $("depth").value = "4";   // нестандартне значення з пресета
        ["bevel", "glints", "glow", "autoKern", "keepEditable", "keyline", "frameGlints",
         "fitArtboard", "foil", "replace"].forEach(function (k) { $(k).checked = !!S[k]; });
        $("thickness").value = S.thickness; $("margin").value = S.margin;
        $("corners").selectedIndex = S.corners; $("radius").value = S.radius;
        $("frameSize").value = S.frameSize === "custom" ? "custom" : "artboard";
        $("shape").selectedIndex = S.shape; $("sides").value = S.sides;
        $("widthMM").value = S.widthMM; $("heightMM").value = S.heightMM;
        $("bgMode").selectedIndex = S.bgMode; $("bgArea").selectedIndex = S.bgArea;
        $("bgDir").selectedIndex = S.bgDir;
        setColor(1, S.bgColor1); setColor(2, S.bgColor2);
        pendingFont = S.font;
        sync();
    }

    var pendingFont = null;

    function num(id) { return parseFloat(String($(id).value).replace(",", ".")); }

    function readUI() {
        var S = clone(info.defaults), err = [];
        S.mode = MODE;
        S.metal = $("metal").selectedIndex;
        S.source = $("srcSel").checked ? "selection" : "lines";
        S.lines = [];
        var lt = document.querySelectorAll(".lt"), ls = document.querySelectorAll(".ls");
        for (var i = 0; i < lt.length; i++) {
            var sz = parseFloat(ls[i].value);
            if (lt[i].value && (isNaN(sz) || sz < 6 || sz > 1000)) err.push(t("Розмір рядка ") + (i + 1) + ": 6–1000 pt.");
            S.lines.push({ text: lt[i].value, size: isNaN(sz) ? 60 : sz });
        }
        S.font = $("style").value || pendingFont || S.font;
        S.tracking = num("tracking"); S.gap = num("gap");
        S.depth = parseInt($("depth").value, 10);
        if (isNaN(S.depth)) S.depth = 4;
        ["bevel", "glints", "glow", "autoKern", "keepEditable", "keyline", "frameGlints",
         "fitArtboard", "foil", "replace"].forEach(function (k) { S[k] = $(k).checked; });
        S.thickness = num("thickness"); S.margin = num("margin");
        S.corners = $("corners").selectedIndex; S.radius = num("radius");
        S.frameSize = $("frameSize").value;
        S.shape = $("shape").selectedIndex; S.sides = parseInt($("sides").value, 10);
        S.widthMM = num("widthMM"); S.heightMM = num("heightMM");
        S.bgMode = $("bgMode").selectedIndex; S.bgArea = $("bgArea").selectedIndex; S.bgDir = $("bgDir").selectedIndex;
        S.bgColor1 = normHex($("bgColor1Hex").value) || $("bgColor1Hex").value;
        S.bgColor2 = normHex($("bgColor2Hex").value) || $("bgColor2Hex").value;
        S.png = false;
        S.lang = I18N.lang;

        if (S.mode !== 1) {
            if (isNaN(S.tracking)) err.push(t("Трекінг має бути числом."));
            if (isNaN(S.gap) || S.gap < 0) err.push(t("Міжряддя ≥ 0."));
            // Джерело «виділений текст» без виділення: рушій візьме оригінали з попереднього застосування.
        }
        if (S.mode !== 0) {
            if (isNaN(S.thickness) || S.thickness < 3) err.push(t("Товщина рамки ≥ 3 pt."));
            if (isNaN(S.margin) || S.margin < 0) err.push(t("Відступ ≥ 0."));
            if ((S.corners === CORNER_ROUND || S.corners === CORNER_CHAMFER) && (isNaN(S.radius) || S.radius < 0)) err.push(t("Радіус / скіс ≥ 0."));
            if (S.frameSize === "custom") {
                if (isNaN(S.widthMM) || S.widthMM < 20 || S.widthMM > 5000) err.push(t("Ширина: 20–5000 мм."));
                if (isNaN(S.heightMM) || S.heightMM < 20 || S.heightMM > 5000) err.push(t("Висота: 20–5000 мм."));
                if (S.shape === 3 && (isNaN(S.sides) || S.sides < 3 || S.sides > 24)) err.push(t("Сторін: 3–24."));
            }
        }
        if (S.bgMode > 0 && !normHex(S.bgColor1)) err.push(t("Колір 1 фону: формат #RRGGBB."));
        if (S.bgMode === 2 && !normHex(S.bgColor2)) err.push(t("Колір 2 фону: формат #RRGGBB."));
        return { S: S, errors: err };
    }

    // Вмикання/вимикання полів залежно від вибору.
    function sync() {
        var textOn = MODE !== 1, frameOn = MODE !== 0;
        $("secText").classList.toggle("disabled", !textOn);
        setDisabled($("secText"), !textOn);
        setDisabled($("secFrame"), !frameOn);

        var bySel = $("srcSel").checked;
        setDisabled($("linesBox"), bySel || !textOn);
        if (bySel || !textOn) $("linesBox").dataset.off = "1"; else delete $("linesBox").dataset.off;
        updateLineButtons();
        setDisabled($("fontBox"), bySel || !textOn);
        $("gap").disabled = bySel || !textOn;
        $("srcSelLabel").textContent = t("Виділений текст (") + docState.selText + ")";

        var custom = $("frameSize").value === "custom";
        var shp = $("shape").selectedIndex;
        $("customBox").classList.toggle("hidden", !custom);
        $("sidesRow").classList.toggle("hidden", !(custom && shp === 3));
        var isRect = !custom || shp === 0;
        var ci = $("corners").selectedIndex;
        if (!isRect && (ci === CORNER_ROUND || ci === CORNER_CHAMFER)) { $("corners").selectedIndex = 0; ci = 0; }
        // Недоступні для не-прямокутника пункти — вимкнені в списку.
        Array.prototype.forEach.call($("corners").options, function (o, i) {
            o.disabled = !isRect && (i === CORNER_ROUND || i === CORNER_CHAMFER);
        });
        $("radiusRow").classList.toggle("hidden", !(isRect && (ci === CORNER_ROUND || ci === CORNER_CHAMFER)));
        $("radiusLabel").textContent = ci === CORNER_CHAMFER ? t("Скіс, pt:") : t("Радіус, pt:");
        $("cornersLabel").textContent = isRect ? t("Кути:") : (shp === 2 ? t("Елементи:") : t("Вершини:"));
        $("frameHint").textContent = !custom ? t("Рамка за розміром активної монтажної області.")
            : (shp === 2 ? t("Елементи — зверху, знизу, ліворуч і праворуч.")
            : (shp === 0 ? t("Рамка заданого розміру по центру монтажної області.")
            : t("Елементи — на вершинах.")));

        var bm = $("bgMode").selectedIndex;
        $("bgBox").classList.toggle("hidden", bm === 0);
        $("bgColor2Row").classList.toggle("hidden", bm !== 2);
        $("bgDirRow").classList.toggle("hidden", bm !== 2);
        var c1 = normHex($("bgColor1Hex").value) || "#000000", c2 = normHex($("bgColor2Hex").value) || c1;
        var dir = $("bgDir").selectedIndex;
        $("bgPreview").style.background = bm === 1 ? c1
            : (dir === 3 ? "radial-gradient(circle, " + c1 + ", " + c2 + ")"
            : "linear-gradient(" + ["180deg", "90deg", "135deg"][dir] + ", " + c1 + ", " + c2 + ")");

        $("docInfo").textContent = !docState.hasDoc ? t("Немає відкритого документа.")
            : t("Документ: ") + (docState.name || "") + " · " + (docState.cmyk ? t("CMYK (кольори конвертуються для друку)") : "RGB");
        $("apply").disabled = busy || (!docState.hasDoc && CEP.available);
    }

    function setDisabled(container, off) {
        Array.prototype.forEach.call(container.querySelectorAll("input, select, button"), function (el) {
            if (el.closest("summary")) return;
            el.disabled = off;
        });
    }

    // ------------------------------------------------------------------
    // Пресети
    // ------------------------------------------------------------------
    var presetEntries = [];

    function fillPresets(selectName) {
        var sel = $("preset");
        sel.innerHTML = "";
        presetEntries = [null];
        var o = document.createElement("option");
        o.textContent = t("— поточні налаштування —"); o.value = "0";
        sel.appendChild(o);
        var pick = 0;
        info.presets.forEach(function (p) {
            presetEntries.push({ name: p.name, s: p.s, builtin: true, custom: !!p.custom });
            var op = document.createElement("option");
            op.textContent = p.name; op.value = String(presetEntries.length - 1);
            sel.appendChild(op);
            if (p.name === selectName) pick = presetEntries.length - 1;
        });
        var user = loadJSON(LS_PRESETS, {});
        var names = Object.keys(user).sort();
        if (names.length) {
            var g = document.createElement("optgroup");
            g.label = t("Мої пресети");
            names.forEach(function (n) {
                presetEntries.push({ name: n, s: user[n], builtin: false });
                var op = document.createElement("option");
                op.textContent = "★ " + n; op.value = String(presetEntries.length - 1);
                g.appendChild(op);
                if (n === selectName) pick = presetEntries.length - 1;
            });
            sel.appendChild(g);
        }
        sel.value = String(pick);
        $("presetDel").disabled = !(presetEntries[pick] && !presetEntries[pick].builtin);
    }

    function onPreset() {
        var e = presetEntries[Number($("preset").value)];
        $("presetDel").disabled = !(e && !e.builtin);
        if (!e) return;
        var cur = readUI().S;
        var S = merge(cur, e.s);
        S.source = cur.source; S.replace = cur.replace;
        if (!e.s.font) S.font = cur.font;
        if (e.custom && S.mode === 0) S.mode = 2;
        setUI(S);
        if (e.custom) { $("secFrame").open = true; $("secFrame").scrollIntoView({ behavior: "smooth" }); }
        changed();
    }

    // ------------------------------------------------------------------
    // Власний діалог у стилі панелі (системні prompt/confirm у CEP показують
    // шлях до файла й порожню іконку).
    // ------------------------------------------------------------------
    function modal(opts) {
        return new Promise(function (resolve) {
            var wrap = document.createElement("div");
            wrap.className = "modal";
            wrap.innerHTML =
                '<div class="modal-card" role="dialog" aria-modal="true">' +
                '<img class="modal-logo" src="icons/icon_dark@2x.png" alt="">' +
                '<div class="modal-title"></div>' +
                '<div class="modal-text"></div>' +
                (opts.input !== undefined ? '<input type="text" spellcheck="false">' : '') +
                '<div class="modal-buttons"><button class="cancel"></button><button class="primary ok"></button></div>' +
                '</div>';
            wrap.querySelector(".modal-title").textContent = opts.title || "Metal Style Generator";
            var txt = wrap.querySelector(".modal-text");
            if (opts.text) txt.textContent = opts.text; else txt.remove();
            var inp = wrap.querySelector("input");
            var ok = wrap.querySelector(".ok"), cancel = wrap.querySelector(".cancel");
            ok.textContent = opts.okText || "OK";
            cancel.textContent = t("Скасувати");
            function done(v) {
                document.removeEventListener("keydown", onKey, true);
                wrap.remove();
                resolve(v);
            }
            function onKey(e) {
                if (e.key === "Escape") { e.preventDefault(); done(null); }
                else if (e.key === "Enter") { e.preventDefault(); ok.click(); }
            }
            ok.addEventListener("click", function () {
                if (inp) { var v = inp.value.trim(); if (!v) { inp.focus(); return; } done(v); }
                else done(true);
            });
            cancel.addEventListener("click", function () { done(null); });
            wrap.addEventListener("mousedown", function (e) { if (e.target === wrap) done(null); });
            document.addEventListener("keydown", onKey, true);
            document.body.appendChild(wrap);
            if (inp) { inp.value = opts.input; inp.focus(); inp.select(); } else ok.focus();
        });
    }

    function savePreset() {
        modal({ title: t("Зберегти пресет"), text: t("Назва пресету:"), input: t("Мій пресет"), okText: t("Зберегти") })
            .then(function (name) {
                if (!name) return;
                var user = loadJSON(LS_PRESETS, {});
                if (!user[name]) return name;
                return modal({ title: t("Зберегти пресет"), text: t("Пресет «") + name + t("» уже існує. Замінити?"), okText: t("Замінити") })
                    .then(function (yes) { return yes ? name : null; });
            })
            .then(function (name) { if (name) storePreset(name); });
    }

    function storePreset(name) {
        var S = readUI().S;
        delete S.source; delete S.png; delete S.replace;
        var user = loadJSON(LS_PRESETS, {});
        user[name] = S;
        saveJSON(LS_PRESETS, user);
        fillPresets(name);
        setStatus(t("Пресет «") + name + t("» збережено."), "ok");
    }

    function deletePreset() {
        var e = presetEntries[Number($("preset").value)];
        if (!e || e.builtin) return;
        modal({ title: t("Видалити пресет"), text: t("Видалити пресет «") + e.name + "»?", okText: t("Видалити") })
            .then(function (yes) {
                if (!yes) return;
                var user = loadJSON(LS_PRESETS, {});
                delete user[e.name];
                saveJSON(LS_PRESETS, user);
                fillPresets();
            });
    }

    // ------------------------------------------------------------------
    // Дії
    // ------------------------------------------------------------------
    function apply() {
        if (busy) { pending = true; return; }
        var r = readUI();
        if (r.errors.length) { setStatus(r.errors.join(" "), "error"); return; }
        var S = r.S;
        if ($("preview").checked) S.replace = true;   // у режимі перегляду завжди замінюємо
        saveJSON(LS_SETTINGS, S);
        busy = true;
        $("apply").disabled = true;
        setStatus(t("Генерую…"), "busy");
        CEP.call("msgRun", JSON.stringify(S)).then(function (res) {
            busy = false;
            $("apply").disabled = false;
            if (/^ok/.test(res)) {
                var secs = res.split(":")[1];
                setStatus(t("Готово") + (secs ? t(" за ") + secs + t(" с") : "") + ".", "ok");
            } else {
                setStatus(String(res).replace(/^error:/, t("Помилка: ")), "error");
            }
            refreshDoc();
            if (pending) { pending = false; apply(); }
        }).catch(function (e) {
            // Будь-яка помилка в обробці відповіді не повинна лишати вічне «Генерую…».
            busy = false;
            $("apply").disabled = false;
            showFailure(e);
        });
    }

    function showFailure(e) {
        setStatus(t("Помилка: ") + (e && e.message ? e.message : e), "error");
    }

    function clearResults() {
        if (busy) return;
        CEP.call("msgClear").then(function (res) {
            if (/^ok/.test(res)) setStatus(t("Видалено об'єктів: ") + res.split(":")[1] + ".", "ok");
            else setStatus(String(res).replace(/^error:/, t("Помилка: ")), "error");
            refreshDoc();
        }).catch(showFailure);
    }

    function exportPng() {
        if (busy) return;
        CEP.call("msgExportPNG").then(function (res) {
            if (/^ok/.test(res)) setStatus(t("PNG збережено: ") + res.slice(3), "ok");
            else if (res !== "cancel") setStatus(String(res).replace(/^error:/, t("Помилка: ")), "error");
        }).catch(showFailure);
    }

    // Будь-яка зміна: зберегти налаштування, оновити поля, за потреби — перегляд.
    function changed() {
        sync();
        var r = readUI();
        if (!r.errors.length) saveJSON(LS_SETTINGS, r.S);
        if ($("preview").checked) {
            clearTimeout(previewTimer);
            previewTimer = setTimeout(apply, 700);
        }
    }

    function refreshDoc() {
        return CEP.evalScript("msgDocState()").then(function (res) {
            var st = CEP.parseSource(res);
            if (st) docState = st;
            sync();
        });
    }

    // ------------------------------------------------------------------
    // Ініціалізація
    // ------------------------------------------------------------------
    function buildStatic() {
        // Кружечки металів
        var chips = $("metalChips");
        chips.innerHTML = "";
        info.metals.forEach(function (M, i) {
            var b = document.createElement("button");
            b.className = "metal-chip";
            b.title = M.name;
            b.style.background = "radial-gradient(circle at 35% 30%, " + rgbCss(M.spec) + " 0%, " +
                rgbCss(M.light) + " 22%, " + rgbCss(M.mid) + " 55%, " + rgbCss(M.deep) + " 100%)";
            b.addEventListener("click", function () { setMetal(i); changed(); });
            chips.appendChild(b);
        });
        fillSelect($("metal"), info.metals);
        fillSelect($("corners"), info.corners);
        fillSelect($("shape"), info.shapes);
        fillSelect($("format"), info.formats);
        fillSelect($("bgMode"), info.bgModes);
        fillSelect($("bgArea"), info.bgAreas);
        fillSelect($("bgDir"), info.bgDirs);
        fillSelect($("bgPreset"), info.bgPresets);
        fillPresets();
    }

    function bindEvents() {
        $("metal").addEventListener("change", function () { setMetal($("metal").selectedIndex); changed(); });
        Array.prototype.forEach.call($("mode").children, function (b) {
            b.addEventListener("click", function () { setMode(Number(b.dataset.v)); changed(); });
        });
        $("preset").addEventListener("change", onPreset);
        $("presetSave").addEventListener("click", savePreset);
        $("presetDel").addEventListener("click", deletePreset);
        $("fontSearch").addEventListener("input", function () { fillFamilies(); changed(); });
        $("family").addEventListener("change", function () { fillStyles(); changed(); });
        $("style").addEventListener("change", function () { $("fontInfo").textContent = "PostScript: " + $("style").value; changed(); });

        $("swap").addEventListener("click", function () {
            var w = $("widthMM").value; $("widthMM").value = $("heightMM").value; $("heightMM").value = w; changed();
        });
        $("format").addEventListener("change", function () {
            var F = info.formats[$("format").selectedIndex];
            if (F && F.length > 1) {
                var landscape = num("widthMM") > num("heightMM"), w = F[1], h = F[2];
                if (landscape && w < h) { var tmp = w; w = h; h = tmp; }
                $("widthMM").value = w; $("heightMM").value = h;
                if (/^(Коло|Circle)/.test(F[0])) $("shape").selectedIndex = 2;
            }
            $("format").selectedIndex = 0;
            changed();
        });
        $("shape").addEventListener("change", function () {
            if ($("shape").selectedIndex === 2 && !isNaN(num("widthMM"))) $("heightMM").value = $("widthMM").value;
            changed();
        });

        [1, 2].forEach(function (n) {
            $("bgColor" + n + "Pick").addEventListener("input", function () {
                $("bgColor" + n + "Hex").value = this.value.toUpperCase(); changed();
            });
            $("bgColor" + n + "Hex").addEventListener("change", function () {
                var h = normHex(this.value);
                if (h) setColor(n, h); else setStatus(t("Колір має бути у форматі #RRGGBB."), "error");
                changed();
            });
        });
        $("bgPreset").addEventListener("change", function () {
            var B = info.bgPresets[$("bgPreset").selectedIndex];
            if (B && B.length > 1) {
                setColor(1, B[1]); setColor(2, B[2]);
                if ($("bgMode").selectedIndex === 0) $("bgMode").selectedIndex = 2;
            }
            $("bgPreset").selectedIndex = 0;
            changed();
        });

        // Решта полів — загальний обробник змін.
        Array.prototype.forEach.call(document.querySelectorAll("main input, main select"), function (el) {
            if (el.dataset.bound || el.classList.contains("lt") || el.classList.contains("ls")) return;
            var special = ["metal", "preset", "fontSearch", "family", "style", "format", "shape",
                           "bgColor1Pick", "bgColor2Pick", "bgColor1Hex", "bgColor2Hex", "bgPreset"];
            if (special.indexOf(el.id) >= 0) return;
            el.addEventListener("change", changed);
            if (el.type === "text" || el.type === "number") {
                el.addEventListener("input", function () {
                    if ($("preview").checked) { clearTimeout(previewTimer); previewTimer = setTimeout(changed, 900); }
                });
            }
        });

        $("authorLink").addEventListener("click", function (e) { e.preventDefault(); CEP.openURL(this.href); });
        $("addLine").addEventListener("click", function () {
            var ls = document.querySelectorAll(".ls");
            var prev = ls.length ? parseFloat(ls[ls.length - 1].value) : 40;
            // Новий рядок — трохи дрібніший за попередній (підзаголовок).
            var size = isNaN(prev) ? 40 : Math.max(18, Math.round(prev * 0.6));
            addLineRow("", size, true);
        });
        $("apply").addEventListener("click", apply);
        $("clear").addEventListener("click", clearResults);
        $("png").addEventListener("click", exportPng);
        $("preview").addEventListener("change", function () { if (this.checked) apply(); });

        // Стан документа (виділення, CMYK) — коли користувач повертається до панелі.
        window.addEventListener("focus", refreshDoc);
        document.body.addEventListener("mouseenter", refreshDoc);
        CEP.on("documentAfterActivate", refreshDoc);
        CEP.on("com.adobe.csxs.events.ThemeColorChanged", applyTheme);
    }

    function start(infoObj, fontList) {
        info = infoObj;
        fonts = fontList || [];
        buildStatic();
        var saved = loadJSON(LS_SETTINGS, null);
        var S = saved ? merge(info.defaults, saved) : clone(info.defaults);
        setUI(S);
        bindEvents();
        refreshDoc().then(function () {
            if (docState.selText > 0) { $("srcSel").checked = true; sync(); }
        });
        setStatus(CEP.available ? t("Готово до роботи.") : t("Демо-режим: панель відкрита поза Illustrator."));
    }

    function init() {
        I18N.translateDOM(document.body);
        // Перемикач мови UA | EN (кнопки, а не список: список у низу панелі обрізається).
        Array.prototype.forEach.call($("lang").children, function (b) {
            b.classList.toggle("active", b.dataset.lang === I18N.lang);
            b.addEventListener("click", function () {
                if (b.dataset.lang === I18N.lang) return;
                I18N.setLang(b.dataset.lang);
                location.reload();
            });
        });
        applyTheme();
        if (!CEP.available) {
            var D = DEMO_INFO;
            ["presets", "metals", "corners", "shapes", "formats", "bgModes", "bgAreas", "bgDirs", "bgPresets"].forEach(function (k) {
                D[k] = I18N.tArr(D[k]);
            });
            start(D, DEMO_FONTS);
            return;
        }
        setStatus(t("Завантаження…"), "busy");
        CEP.call("msgSetRoot", CEP.extensionPath(), I18N.lang)
            .then(function () { return CEP.call("msgInfo", I18N.lang); })
            .then(function (res) {
                var inf = CEP.parseSource(res);
                if (!inf) { setStatus(t("Не вдалося запустити рушій: ") + res, "error"); return; }
                start(inf, []);
                // Шрифти — після показу панелі (їх може бути кілька тисяч).
                return CEP.evalScript("msgFonts()").then(function (fr) {
                    fonts = CEP.parseSource(fr) || [];
                    var S = readUI().S;
                    selectFont((loadJSON(LS_SETTINGS, null) || {}).font || S.font);
                });
            });
    }

    document.addEventListener("DOMContentLoaded", init);
})();
