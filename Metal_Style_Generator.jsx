#target illustrator
/*
  METAL STYLE GENERATOR 3.0
  Adobe Illustrator ExtendScript (.jsx)

  Векторна металева типографіка (золото, срібло, хром, бронза...) з фаскою,
  обідком, відблисками на штрихах і об'ємом, та металева рамка-багет
  з митровими/заокругленими кутами й декоративними кутами.

  Запуск: File > Scripts > Metal Style Generator
  (або File > Scripts > Other Script...)

  Принципи:
  - Текст переводиться у криві; прихована редагована копія лишається.
  - Відблиски ставляться точно на штрихи: скрипт перетинає контури літер
    горизонталлю і знаходить реальні вертикальні штрихи.
  - Автокернінг розсуває лише ті пари, де обідки налазили б один на одного.
  - Рамка — концентричні кільця-смуги (профіль багета) => митрові кути.
  - Відблиски — радіальні градієнти в режимі "Екран", що згасають у чорний
    і прозорий, обрізані маскою по металу.
  - У CMYK-документах кольори явно конвертуються; є шар під фольгу
    (плашкова фарба "Foil", overprint) для тиснення.
*/

(function () {
    var APP_NAME = "Metal Style Generator";
    var VERSION = "3.0";
    var TAG = "MSG3:";
    var PREFIX = "Metal Style — ";
    var AUTHOR_URL = "https://sparklingman.com";

    // Відкрити посилання в браузері за замовчуванням (через тимчасовий ярлик).
    function openURL(url) {
        try {
            var mac = $.os.toLowerCase().indexOf("mac") >= 0;
            var f = new File(Folder.temp.fsName + "/MetalStyleGenerator-link" + (mac ? ".webloc" : ".url"));
            f.encoding = "UTF-8";
            f.open("w");
            if (mac) {
                f.write('<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" ' +
                    '"http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0"><dict><key>URL</key><string>' +
                    url + '</string></dict></plist>\n');
            } else {
                f.write("[InternetShortcut]\r\nURL=" + url + "\r\n");
            }
            f.close();
            f.execute();
        } catch (e) {
            alert(url);
        }
    }

    // ==================================================================
    // Мова інтерфейсу: українська (основна) / English
    // ==================================================================

    var LANG = "uk";
    var LANGS = [["uk", "Українська"], ["en", "English"]];
    var EN = {
        " (потрібно, напр., #6A2C91).": " (expected e.g. #6A2C91).",
        " (рядок ": " (line ",
        " з ": " of ",
        " кути доступні лише для прямокутника.": " corners are only available for rectangles.",
        "A3 — 297 × 420 мм": "A3 — 297 × 420 mm",
        "A4 — 210 × 297 мм": "A4 — 210 × 297 mm",
        "A5 — 148 × 210 мм": "A5 — 148 × 210 mm",
        "A6 — 105 × 148 мм": "A6 — 105 × 148 mm",
        "DL — 99 × 210 мм": "DL — 99 × 210 mm",
        "Квадрат 150 × 150 мм": "Square 150 × 150 mm",
        "Квадрат 200 × 200 мм": "Square 200 × 200 mm",
        "Коло 100 мм": "Circle 100 mm",
        "Коло 150 мм": "Circle 150 mm",
        "CMYK (кольори конвертуються для друку)": "CMYK (colours are converted for print)",
        "\" не знайдено.": "\" was not found.",
        "Шрифт \"": "Font \"",
        "Не вдалося створити маску обрізки для \"": "Could not create a clipping mask for \"",
        "Не вдалося експортувати PNG:\n": "Could not export PNG:\n",
        "Помилка під час генерації:\n": "Generation error:\n",
        "Автокернінг": "Auto-kerning",
        "Активний шар заблоковано або приховано. Оберіть інший шар.": "The active layer is locked or hidden. Choose another layer.",
        "Античне золото": "Antique gold",
        "Багатокутник": "Polygon",
        "Без фону": "No background",
        "Бордо": "Burgundy",
        "Бронза": "Bronze",
        "Введіть колір у форматі #RRGGBB, напр. #6A2C91.": "Enter a colour as #RRGGBB, e.g. #6A2C91.",
        "Введіть хоча б один рядок тексту.": "Enter at least one line of text.",
        "Вершини:": "Vertices:",
        "Видалити": "Delete",
        "Видалити пресет «": "Delete preset «",
        "Виділений текст у документі (": "Selected text in the document (",
        "Висота рамки: 20–5000 мм.": "Frame height: 20–5000 mm.",
        "Висота, мм:": "Height, mm:",
        "Власна форма і розмір": "Custom shape and size",
        "Власний": "Custom",
        "Власний (форма й розмір рамки)": "Custom (frame shape and size)",
        "Всередині рамки": "Inside the frame",
        "Вся монтажна область": "Whole artboard",
        "Відблиски": "Glints",
        "Відкрийте або створіть документ Illustrator перед запуском скрипту.": "Open or create an Illustrator document before running the script.",
        "Відступ від краю, pt:": "Edge margin, pt:",
        "Відступ ≥ 0.": "Margin ≥ 0.",
        "Градієнт": "Gradient",
        "Грамота": "Certificate of Merit",
        "Графіт": "Graphite",
        "Декоративні елементи стануть зверху, знизу, ліворуч і праворуч.": "Ornaments are placed at the top, bottom, left and right.",
        "Декоративні елементи стануть на вершини; «Заокруглені» і «Скошені» — лише для прямокутника.": "Ornaments are placed on the vertices; «Rounded» and «Chamfered» are for rectangles only.",
        "Джерело:": "Source:",
        "Диплом A4": "Diploma A4",
        "Для друку краще CMYK-документ: File > Document Color Mode > CMYK.": "For print, use a CMYK document: File > Document Color Mode > CMYK.",
        "Друк і вивід": "Print & output",
        "Елементи:": "Ornaments:",
        "За монтажною областю": "Fit to artboard",
        "Закрити": "Close",
        "Замінювати результат попереднього запуску": "Replace the result of the previous run",
        "Заокруглені": "Rounded",
        "Застосувати": "Apply",
        "Зберегти PNG із прозорим фоном": "Save PNG with transparent background",
        "Зберегти редагований текст": "Keep editable text",
        "Зберегти як…": "Save as…",
        "Згори вниз": "Top to bottom",
        "Зліва направо": "Left to right",
        "Квадрати": "Squares",
        "Класичне золото": "Classic gold",
        "Коло / овал": "Circle / oval",
        "Кольори": "Colours",
        "Колір": "Colour",
        "Колір 1 фону має бути у форматі #RRGGBB.": "Background colour 1 must be #RRGGBB.",
        "Колір 1:": "Colour 1:",
        "Колір 2 фону має бути у форматі #RRGGBB.": "Background colour 2 must be #RRGGBB.",
        "Колір 2:": "Colour 2:",
        "Колірний режим документа: ": "Document colour mode: ",
        "Королівський пурпур": "Royal purple",
        "Кути:": "Corners:",
        "Кількість сторін: 3–24.": "Number of sides: 3–24.",
        "Метал:": "Metal:",
        "Міжряддя має бути числом ≥ 0.": "Line gap must be a number ≥ 0.",
        "Міжряддя, pt:": "Line gap, pt:",
        "Мій пресет": "My preset",
        "Назва пресету:": "Preset name:",
        "Накреслення:": "Style:",
        "Напрямок:": "Direction:",
        "Невірний другий колір фону: ": "Invalid second background colour: ",
        "Невірний колір фону: ": "Invalid background colour: ",
        "Немає виділеного тексту.": "No text is selected.",
        "Немає виділеного тексту. Виділіть текст у документі або оберіть джерело «Рядки».": "No text is selected. Select text in the document or choose the «Lines» source.",
        "Немає виділеного тексту. Виділіть текстові об'єкти перед запуском скрипту.": "No text is selected. Select text objects before running the script.",
        "Нічого не знайдено": "Nothing found",
        "Об'єм:": "Depth:",
        "Оберіть шрифт.": "Choose a font.",
        "Область:": "Area:",
        "Обрати…": "Pick…",
        "Основне": "General",
        "По діагоналі": "Diagonal",
        "Подвійний контур": "Double keyline",
        "Подяка": "Letter of Thanks",
        "Поміняти ширину й висоту (книжкова / альбомна)": "Swap width and height (portrait / landscape)",
        "Пошук:": "Search:",
        "Пресет:": "Preset:",
        "Прямокутник": "Rectangle",
        "Прямі": "Square",
        "Підігнати монтажну область під рамку (+ відступ)": "Fit the artboard to the frame (+ margin)",
        "Після «Створити» експортувати PNG 300 dpi із прозорістю": "After «Create», export a 300 dpi PNG with transparency",
        "Радіальний (від центру)": "Radial (from centre)",
        "Радіус ≥ 0.": "Radius ≥ 0.",
        "Радіус, pt:": "Radius, pt:",
        "Рамка": "Frame",
        "Рамка будується за розміром активної монтажної області.": "The frame follows the size of the active artboard.",
        "Рамка заданого розміру по центру монтажної області.": "A frame of the given size, centred on the artboard.",
        "Рамка замала для такої товщини. Зменште відступ або товщину, або збільште розмір.": "The frame is too small for this thickness. Reduce the margin or thickness, or increase the size.",
        "Рамка надто товста для такої форми. Зменште товщину або збільште розмір.": "The frame is too thick for this shape. Reduce the thickness or increase the size.",
        "Рамку": "Frame",
        "Родина:": "Family:",
        "Рожеве золото": "Rose gold",
        "Розетки": "Rosettes",
        "Розмір рамки:": "Frame size:",
        "Розмір рядка ": "Size of line ",
        "Ромб": "Rhombus",
        "Ромби": "Diamonds",
        "Рядки (порожні пропускаються)": "Lines (empty ones are skipped)",
        "Рядки нижче": "Lines below",
        "Рядки": "Lines",
        "Світіння": "Glow",
        "Сертифікат": "Certificate",
        "Скошені": "Chamfered",
        "Скіс ≥ 0.": "Chamfer ≥ 0.",
        "Скіс, pt:": "Chamfer, pt:",
        "Слонова кістка": "Ivory",
        "Смарагд": "Emerald",
        "Срібло": "Silver",
        "Створити": "Create",
        "Створити й лишити вікно відкритим. Повторне натискання замінює попередній варіант.": "Create and keep the window open. Pressing again replaces the previous result.",
        "Створити:": "Create:",
        "Сторін:": "Sides:",
        "Текст": "Text",
        "Текст + рамку": "Text + frame",
        "Темно-синій": "Navy",
        "Товщина рамки має бути від 3 pt і не більше 1/6 коротшої сторони.": "Frame thickness must be at least 3 pt and at most 1/6 of the shorter side.",
        "Товщина рамки ≥ 3 pt.": "Frame thickness ≥ 3 pt.",
        "Товщина, pt:": "Thickness, pt:",
        "Трекінг має бути числом.": "Tracking must be a number.",
        "Трекінг:": "Tracking:",
        "Фаска": "Bevel",
        "Фон": "Background",
        "Фон кладеться в самий низ шару, під текст і рамку. «Всередині рамки» — за формою рамки (прямокутник, скошені кути, ромб, коло…).": "The background goes to the very bottom of the layer, under the text and frame. «Inside the frame» follows the frame shape (rectangle, chamfered corners, rhombus, circle…).",
        "Фон не створюється (прозорий).": "No background is created (transparent).",
        "Фон:": "Background:",
        "Форма:": "Shape:",
        "Хром": "Chrome",
        "Частина назви, напр. times, georgia, playfair": "Part of the name, e.g. times, georgia, playfair",
        "Шампань": "Champagne",
        "Шар під фольгу: силуети плашковою фарбою «Foil» (overprint)": "Foil layer: silhouettes in the «Foil» spot colour (overprint)",
        "Ширина рамки: 20–5000 мм.": "Frame width: 20–5000 mm.",
        "Ширина, мм:": "Width, mm:",
        "Шрифт": "Font",
        "Яскраве золото": "Bright gold",
        "розмір, pt:": "size, pt:",
        "— готові кольори —": "— ready colours —",
        "— поточні налаштування —": "— current settings —",
        "— швидкий вибір формату —": "— quick format —",
        "Відкрийте або створіть документ Illustrator.": "Open or create an Illustrator document.",
        "Українська": "Українська",
        "Developed by": "Developed by"
    };

    // Переклад рядка на поточну мову (ключ — український текст).
    function T(s) {
        if (LANG === "en" && EN.hasOwnProperty(s)) return EN[s];
        return s;
    }
    function TA(arr) {
        var out = [];
        for (var i = 0; i < arr.length; i++) out.push(T(arr[i]));
        return out;
    }
    function setLang(l) { LANG = (l === "en") ? "en" : "uk"; }

    // Збережена мова (з файлу налаштувань) — щоб і перші повідомлення були потрібною мовою.
    try {
        var langFile = new File(Folder.userData + "/MetalStyleGenerator/settings.txt");
        langFile.encoding = "UTF-8";
        if (langFile.exists && langFile.open("r")) {
            var lm = /lang:"(en|uk)"/.exec(langFile.read());
            langFile.close();
            if (lm) setLang(lm[1]);
        }
    } catch (eLang) {}
    if ($.global.MSG_LANG) setLang($.global.MSG_LANG);
    if ($.global.MSG_JOB && $.global.MSG_JOB.lang) setLang($.global.MSG_JOB.lang);

    // Режими без вікна (для панелі та автотестів):
    //   $.global.MSG_INFO  — повернути довідкові дані (метали, пресети, налаштування) у MSG_RESULT;
    //   $.global.MSG_JOB   — виконати завдання; MSG_RESULT = "ok" або "error:<текст>";
    //   $.global.MSG_CLEAR — видалити результати генерації з документа;
    //   $.global.MSG_TEST  — як MSG_JOB, але помилки не перехоплюються.
    var HEADLESS = !!($.global.MSG_INFO || $.global.MSG_JOB || $.global.MSG_CLEAR || $.global.MSG_TEST);

    if (app.documents.length === 0 && !$.global.MSG_INFO) {
        if (HEADLESS) { $.global.MSG_RESULT = "error:" + T("Відкрийте або створіть документ Illustrator."); return; }
        alert(T("Відкрийте або створіть документ Illustrator перед запуском скрипту."));
        return;
    }
    var doc = app.documents.length ? app.activeDocument : null;
    var IS_CMYK = !!doc && doc.documentColorSpace === DocumentColorSpace.CMYK;

    // Профілювання (лише в режимі автотесту).
    var PROF_T = new Date().getTime();
    function prof(label) {
        if ($.global.MSG_PROF) {
            var now = new Date().getTime();
            $.global.MSG_PROF.push(label + "=" + ((now - PROF_T) / 1000).toFixed(1));
            PROF_T = now;
        }
    }

    // ==================================================================
    // Кольори
    // ==================================================================

    var colorCache = {};

    function col(arr) {
        var r = Math.round(arr[0]), g = Math.round(arr[1]), b = Math.round(arr[2]);
        if (!IS_CMYK) {
            var c = new RGBColor();
            c.red = r; c.green = g; c.blue = b;
            return c;
        }
        var key = r + "," + g + "," + b, v = colorCache[key];
        if (!v) {
            try {
                v = app.convertSampleColor(ImageColorSpace.RGB, [r, g, b],
                    ImageColorSpace.CMYK, ColorConvertPurpose.defaultpurpose);
            } catch (e) {
                // Запасна наївна конверсія
                var k = 1 - Math.max(r, g, b) / 255;
                var d = (1 - k) || 1;
                v = [(1 - r / 255 - k) / d * 100, (1 - g / 255 - k) / d * 100, (1 - b / 255 - k) / d * 100, k * 100];
            }
            colorCache[key] = v;
        }
        var m = new CMYKColor();
        m.cyan = v[0]; m.magenta = v[1]; m.yellow = v[2]; m.black = v[3];
        return m;
    }

    function mix(a, b, t) {
        return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    }

    // Illustrator 2026 зрідка кидає внутрішню помилку 'MRAP' при роботі
    // з колекцією градієнтів (відтворюється і без цього скрипта). Збій
    // випадковий — повтор після короткої паузи його обходить.
    function withRetry(fn) {
        var last;
        for (var k = 0; k < 6; k++) {
            try { return fn(); }
            catch (e) { last = e; $.sleep(80 * (k + 1)); }
        }
        throw last;
    }

    // stops: [[rampPoint, [r,g,b], opacity?], ...]
    function makeGradient(name, type, stops) {
        return withRetry(function () { return makeGradientOnce(name, type, stops); });
    }

    function makeGradientOnce(name, type, stops) {
        // gradients.getByName() ненадійний (Illustrator 2026), шукаємо вручну.
        // У колекції інколи трапляється "битий" запис, читання якого завжди
        // падає з 'MRAP' — такі пропускаємо.
        var g = null, i, n = doc.gradients.length;
        for (i = 0; i < n; i++) {
            try {
                var cand = doc.gradients[i];
                if (cand.name === name) { g = cand; break; }
            } catch (eBad) {}
        }
        if (!g) {
            g = doc.gradients.add();
            try { g.name = name; } catch (e) {}
        }
        g.type = type;
        while (g.gradientStops.length < 2) g.gradientStops.add();
        while (g.gradientStops.length > 2) g.gradientStops[g.gradientStops.length - 1].remove();
        var refs = [g.gradientStops[0], g.gradientStops[1]];
        for (i = 2; i < stops.length; i++) refs.push(g.gradientStops.add());
        for (i = 0; i < stops.length; i++) {
            var s = refs[i];
            s.rampPoint = stops[i][0];
            s.midPoint = 50;
            s.color = col(stops[i][1]);
            if (stops[i].length > 2) { try { s.opacity = stops[i][2]; } catch (e2) {} }
        }
        return g;
    }

    function gradColor(gradient, angle) {
        var gc = new GradientColor();
        gc.gradient = gradient;
        if (angle !== undefined) gc.angle = angle;
        return gc;
    }

    function normAngle(a) { a = a % 360; return a < 0 ? a + 360 : a; }

    function setGradientFill(path, gradient, angle) {
        path.filled = true;
        path.fillColor = gradColor(gradient, angle);
        if (gradient.type === GradientType.LINEAR && angle !== undefined) {
            try {
                var diff = normAngle(angle) - normAngle(path.fillColor.angle);
                if (Math.abs(diff) > 0.5 && Math.abs(Math.abs(diff) - 360) > 0.5) {
                    path.rotate(diff, false, false, true, false, Transformation.CENTER);
                }
            } catch (e) {}
        }
    }

    // ==================================================================
    // Метали
    // ==================================================================

    var METALS = [
        { name: "Класичне золото",
          deep: [58, 24, 0], dark: [150, 72, 0], mid: [226, 146, 8], light: [255, 206, 40], spec: [255, 240, 150], glow: [235, 92, 0] },
        { name: "Яскраве золото",
          deep: [84, 36, 0], dark: [178, 98, 0], mid: [242, 166, 0], light: [255, 224, 58], spec: [255, 252, 212], glow: [255, 110, 0] },
        { name: "Шампань",
          deep: [82, 54, 24], dark: [150, 110, 60], mid: [212, 176, 112], light: [244, 224, 168], spec: [255, 250, 230], glow: [230, 170, 90] },
        { name: "Античне золото",
          deep: [46, 25, 6], dark: [110, 68, 16], mid: [178, 124, 40], light: [226, 184, 98], spec: [248, 228, 172], glow: [190, 90, 20] },
        { name: "Рожеве золото",
          deep: [72, 32, 26], dark: [150, 82, 70], mid: [206, 136, 116], light: [240, 190, 168], spec: [255, 236, 226], glow: [235, 120, 100] },
        { name: "Срібло",
          deep: [38, 40, 45], dark: [100, 104, 112], mid: [166, 170, 178], light: [218, 222, 228], spec: [252, 253, 255], glow: [190, 205, 230] },
        { name: "Хром",
          deep: [14, 16, 22], dark: [62, 70, 84], mid: [140, 152, 168], light: [222, 230, 240], spec: [255, 255, 255], glow: [120, 170, 255],
          // Класичний хром: "небо" зверху, різкий темний горизонт, тепла "земля", світлий низ.
          face: [
              [0, [150, 175, 205]], [16, [215, 230, 246]], [38, [255, 255, 255]],
              [46, [150, 165, 182]], [49, [26, 30, 40]], [56, [70, 62, 58]],
              [70, [150, 140, 132]], [86, [228, 230, 234]], [100, [110, 118, 132]]
          ] },
        { name: "Бронза",
          deep: [42, 18, 6], dark: [108, 52, 20], mid: [168, 98, 46], light: [214, 150, 88], spec: [246, 212, 168], glow: [205, 90, 35] }
    ];

    function metalGradients(P) {
        var n = PREFIX + P.name + " - ";
        return {
            face: makeGradient(n + "Face", GradientType.LINEAR, P.face || [
                [0, P.dark], [10, P.mid], [27, P.light], [40, P.spec], [50, P.light],
                [61, P.mid], [75, P.dark], [87, P.mid], [95, P.light], [100, P.dark]
            ]),
            rim: makeGradient(n + "Rim", GradientType.LINEAR, [
                [0, P.spec], [22, P.light], [46, P.mid], [70, P.dark], [86, P.mid], [100, P.deep]
            ]),
            inner: makeGradient(n + "Inner edge", GradientType.LINEAR, [
                [0, P.spec], [40, P.light], [72, P.mid], [100, P.dark]
            ]),
            glint: makeGradient(n + "Glint", GradientType.RADIAL, [
                [0, [255, 255, 245], 100],
                [18, mix(P.spec, [255, 255, 255], 0.3), 95],
                [42, P.light, 55],
                [70, mix(P.mid, [0, 0, 0], 0.55), 15],
                [100, [0, 0, 0], 0]
            ])
        };
    }

    function frameProfile(P) {
        return [
            [0.00, P.deep], [0.06, P.dark], [0.13, P.light], [0.19, P.spec], [0.26, P.mid],
            [0.34, P.deep], [0.42, P.dark], [0.52, P.light], [0.60, P.spec], [0.68, P.light],
            [0.78, P.mid], [0.86, P.deep], [0.93, P.mid], [1.00, P.deep]
        ];
    }

    function ornamentProfile(P) {
        return [
            [0.00, P.deep], [0.10, P.light], [0.20, P.spec], [0.34, P.mid], [0.48, P.dark],
            [0.60, P.light], [0.74, P.spec], [0.88, P.light], [1.00, P.mid]
        ];
    }

    function sampleProfile(prof, t) {
        for (var i = 1; i < prof.length; i++) {
            if (t <= prof[i][0]) {
                var a = prof[i - 1], b = prof[i];
                var u = (t - a[0]) / (b[0] - a[0]);
                u = u * u * (3 - 2 * u);
                return mix(a[1], b[1], u);
            }
        }
        return prof[prof.length - 1][1];
    }

    // ==================================================================
    // Загальні помічники
    // ==================================================================

    function artboardInfo() {
        var r = doc.artboards[doc.artboards.getActiveArtboardIndex()].artboardRect;
        return { left: r[0], top: r[1], right: r[2], bottom: r[3],
                 width: r[2] - r[0], height: r[1] - r[3],
                 cx: (r[0] + r[2]) / 2, cy: (r[1] + r[3]) / 2 };
    }

    function toGroup(item, group, atTop) {
        item.move(group, atTop === false ? ElementPlacement.PLACEATEND : ElementPlacement.PLACEATBEGINNING);
        return item;
    }

    function leaves(container, out) {
        out = out || [];
        for (var i = 0; i < container.pageItems.length; i++) {
            var it = container.pageItems[i];
            if (it.typename === "GroupItem") leaves(it, out);
            else if (it.typename === "PathItem" || it.typename === "CompoundPathItem") out.push(it);
        }
        return out;
    }

    function subPaths(leaf) {
        if (leaf.typename === "CompoundPathItem") {
            var arr = [];
            for (var i = 0; i < leaf.pathItems.length; i++) arr.push(leaf.pathItems[i]);
            return arr;
        }
        return [leaf];
    }

    function largestSubPath(leaf) {
        var ps = subPaths(leaf), best = ps[0], bestA = -1;
        for (var i = 0; i < ps.length; i++) {
            var b = ps[i].geometricBounds;
            var a = Math.abs((b[2] - b[0]) * (b[1] - b[3]));
            if (a > bestA) { bestA = a; best = ps[i]; }
        }
        return best;
    }

    // o: {fill, fillGrad, fillAngle, stroke, strokeGrad, strokeAngle, width, join, overprint}
    function styleLeaf(leaf, o) {
        var ps = subPaths(leaf);
        for (var i = 0; i < ps.length; i++) {
            var p = ps[i];
            if (o.fill) { p.filled = true; p.fillColor = o.fill; }
            else if (!o.fillGrad) p.filled = false;
            if (o.stroke) { p.stroked = true; p.strokeColor = o.stroke; }
            else if (!o.strokeGrad) p.stroked = false;
            if (o.stroke || o.strokeGrad) {
                p.strokeWidth = o.width;
                p.strokeJoin = o.join || StrokeJoin.BEVELENDJOIN;
                p.strokeCap = StrokeCap.ROUNDENDCAP;
                p.strokeMiterLimit = 2;
            }
            if (o.overprint) {
                try { p.fillOverprint = true; p.strokeOverprint = true; } catch (e) {}
            }
        }
        var main = largestSubPath(leaf);
        if (o.fillGrad) setGradientFill(main, o.fillGrad, o.fillAngle);
        if (o.strokeGrad) {
            main.stroked = true;
            main.strokeColor = gradColor(o.strokeGrad, o.strokeAngle);
            main.strokeWidth = o.width;
            main.strokeJoin = o.join || StrokeJoin.BEVELENDJOIN;
        }
    }

    function styleAll(group, o) {
        var ls = leaves(group);
        for (var i = 0; i < ls.length; i++) styleLeaf(ls[i], o);
    }

    function addGlint(parent, cx, cy, w, h, gradient, opacity, name) {
        var d = Math.max(w, h);
        var c = doc.activeLayer.pathItems.ellipse(cy + d / 2, cx - d / 2, d, d);
        c.stroked = false;
        setGradientFill(c, gradient);
        c.resize(w / d * 100, h / d * 100, true, true, true, true, true, Transformation.CENTER);
        try { c.blendingMode = BlendModes.SCREEN; } catch (e) {}
        c.opacity = opacity;
        c.name = name;
        toGroup(c, parent);
        return c;
    }

    // Маска обрізки. Скриптом не можна робити маску складеним шляхом
    // (літери з отворами), тому для них — команда меню.
    function makeClip(group) {
        var top = group.pageItems[0];
        if (top.typename === "PathItem") { group.clipped = true; return; }
        doc.selection = null;
        group.selected = true;
        app.executeMenuCommand("makeMask");
        doc.selection = null;
        if (!group.clipped) throw new Error(T("Не вдалося створити маску обрізки для \"") + group.name + "\".");
    }

    function jitter(seed) {
        var x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
        return x - Math.floor(x);
    }

    function tag(item, kind) { try { item.note = TAG + kind; } catch (e) {} return item; }

    // ==================================================================
    // Геометрія контурів: полілінії та горизонтальні перетини
    // ==================================================================

    function bez(p0, p1, p2, p3, t) {
        var u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
        return [a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0],
                a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]];
    }

    function pathPoly(p) {
        var pts = p.pathPoints, n = pts.length, A = [], R = [], L = [], i, out = [];
        if (n < 2) return out;
        for (i = 0; i < n; i++) {
            var pp = pts[i];
            A.push(pp.anchor); R.push(pp.rightDirection); L.push(pp.leftDirection);
        }
        var segs = p.closed ? n : n - 1;
        for (i = 0; i < segs; i++) {
            var j = (i + 1) % n, p0 = A[i], p1 = R[i], p2 = L[j], p3 = A[j];
            var straight = p1[0] === p0[0] && p1[1] === p0[1] && p2[0] === p3[0] && p2[1] === p3[1];
            var steps = straight ? 1 : 10;
            for (var k = 0; k < steps; k++) out.push(bez(p0, p1, p2, p3, k / steps));
        }
        return out;
    }

    function leafPolys(leaf) {
        var ps = subPaths(leaf), out = [];
        for (var i = 0; i < ps.length; i++) {
            var poly = pathPoly(ps[i]);
            if (poly.length > 1) out.push(poly);
        }
        return out;
    }

    // Інтервали [x0,x1] всередині фігури на висоті y (правило парності).
    function intervalsAt(polys, y) {
        var xs = [], i, k;
        for (i = 0; i < polys.length; i++) {
            var poly = polys[i], n = poly.length;
            for (k = 0; k < n; k++) {
                var a = poly[k], b = poly[(k + 1) % n];
                if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) {
                    xs.push(a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
                }
            }
        }
        xs.sort(function (p, q) { return p - q; });
        var out = [];
        for (i = 0; i + 1 < xs.length; i += 2) out.push([xs[i], xs[i + 1]]);
        return out;
    }

    // ==================================================================
    // ТЕКСТ
    // ==================================================================

    function resolveFont(f) {
        if (f && typeof f === "object" && f.typename === "TextFont") return f;
        var name = String(f || "").replace(/^\s+|\s+$/g, "");
        if (name) {
            try { return app.textFonts.getByName(name); } catch (e) {}
            var q = name.toLowerCase().replace(/[\s\-_]/g, ""), bold = null, any = null;
            for (var i = 0; i < app.textFonts.length; i++) {
                var tf = app.textFonts[i];
                var full = (tf.name + "|" + tf.family + " " + tf.style).toLowerCase().replace(/[\s\-_]/g, "");
                if (full.indexOf(q) >= 0) {
                    if (!any) any = tf;
                    if (!bold && /bold/i.test(tf.style)) bold = tf;
                }
            }
            if (bold || any) return bold || any;
        }
        var fb = ["TimesNewRomanPS-BoldMT", "Georgia-Bold", "BookAntiqua-Bold", "Arial-BoldMT"];
        for (var k = 0; k < fb.length; k++) { try { return app.textFonts.getByName(fb[k]); } catch (e2) {} }
        throw new Error(T("Шрифт \"") + name + T("\" не знайдено."));
    }

    function effectSizes(size, depth) {
        var outerW = size * 0.009, rimW = size * 0.024;
        return {
            outerW: outerW, rimW: rimW,
            // мінімальний зазор між контурами сусідніх літер
            kernGap: 2 * (rimW + outerW) + size * 0.03 + depth * size * 0.0045
        };
    }

    // Автокернінг: розсуваємо лише пари, де обідки торкалися б.
    // Обідок розширює літеру в усі боки однаково, тому потрібна справжня
    // (евклідова) відстань між контурами, а не лише горизонтальна.
    // glyphs — масив листків одного рядка. Повертає сумарний зсув.
    function profileSides(polys, ys) {
        var right = [], left = [];
        for (var r = 0; r < ys.length; r++) {
            var iv = intervalsAt(polys, ys[r]);
            if (iv.length) { left.push(iv[0][0]); right.push(iv[iv.length - 1][1]); }
            else { left.push(null); right.push(null); }
        }
        return { left: left, right: right };
    }

    function autoKernLine(glyphs, required) {
        var info = [], i;
        for (i = 0; i < glyphs.length; i++) {
            info.push({ item: glyphs[i], b: glyphs[i].geometricBounds, polys: leafPolys(glyphs[i]) });
        }
        info.sort(function (p, q) { return p.b[0] - q.b[0]; });
        if (info.length < 2) return 0;

        // Спільна сітка зрізів для всього рядка.
        var top = -1e9, bottom = 1e9;
        for (i = 0; i < info.length; i++) {
            top = Math.max(top, info[i].b[1]);
            bottom = Math.min(bottom, info[i].b[3]);
        }
        var ROWS = 48, ys = [];
        for (var r = 0; r < ROWS; r++) ys.push(bottom + (top - bottom) * (r + 0.5) / ROWS);
        var step = (top - bottom) / ROWS;
        var reach = Math.ceil(required / step);
        for (i = 0; i < info.length; i++) info[i].side = profileSides(info[i].polys, ys);

        var acc = 0;
        for (i = 1; i < info.length; i++) {
            var A = info[i - 1].side, B = info[i].side, need = 0;
            for (var ra = 0; ra < ROWS; ra++) {
                if (A.right[ra] === null) continue;
                var r0 = Math.max(0, ra - reach), r1 = Math.min(ROWS - 1, ra + reach);
                for (var rb = r0; rb <= r1; rb++) {
                    if (B.left[rb] === null) continue;
                    var dy = Math.abs(ra - rb) * step;
                    if (dy >= required) continue;
                    var dx = B.left[rb] - A.right[ra];
                    var n = Math.sqrt(required * required - dy * dy) - dx;
                    if (n > need) need = n;
                }
            }
            acc += need;
            if (acc > 0) info[i].item.translate(acc, 0);
        }
        return acc;
    }

    // Групує листки за рядками (для виділеного тексту з кількох рядків).
    function clusterLines(glyphs, tol) {
        var arr = [], i;
        for (i = 0; i < glyphs.length; i++) {
            var b = glyphs[i].geometricBounds;
            arr.push({ item: glyphs[i], cy: (b[1] + b[3]) / 2 });
        }
        arr.sort(function (p, q) { return q.cy - p.cy; });
        var lines = [], cur = null;
        for (i = 0; i < arr.length; i++) {
            if (!cur || Math.abs(arr[i].cy - cur.cy) > tol) {
                cur = { cy: arr[i].cy, items: [] };
                lines.push(cur);
            }
            cur.items.push(arr[i].item);
        }
        return lines;
    }

    function layerCopy(base, parent, name) {
        var g = base.duplicate();
        g.name = name;
        toGroup(g, parent);
        return g;
    }

    // Оздоблення рядка/блоку тексту, вже переведеного в криві (base).
    function decorate(parent, base, size, P, G, opt, label, source) {
        var lg = parent.groupItems.add();
        lg.name = label;
        var E = effectSizes(size, opt.depth);
        var deepC = col(P.deep);

        if (source) {
            if (opt.keepEditable) {
                toGroup(source, lg, false);
                source.hidden = true;
                source.name = "Редагований текст (прихований)";
            } else {
                source.remove();
            }
        }

        // 1. Тепле світіння (векторні шари з наростаючою шириною)
        if (opt.glow) {
            var glowG = lg.groupItems.add();
            glowG.name = "Світіння";
            for (var gs = 7; gs >= 1; gs--) {
                var gl0 = base.duplicate();
                toGroup(gl0, glowG);
                var gc0 = col(mix(P.glow, P.light, (7 - gs) / 7 * 0.5));
                styleAll(gl0, { fill: gc0, stroke: gc0, width: 2 * (E.rimW + E.outerW) + size * 0.014 * gs,
                                join: StrokeJoin.ROUNDENDJOIN });
                gl0.opacity = 9;
            }
        }

        // 2. Об'єм
        for (var k = opt.depth; k >= 1; k--) {
            var ex = layerCopy(base, lg, "Об'єм " + k);
            var c = col(mix(P.deep, P.dark, 1 - k / (opt.depth + 1)));
            styleAll(ex, { fill: c, stroke: c, width: 2 * (E.rimW + E.outerW) });
            ex.translate(k * size * 0.0045, -k * size * 0.0065);
        }

        // 3. Зовнішній темний контур
        var border = layerCopy(base, lg, "Зовнішній контур");
        styleAll(border, { fill: deepC, stroke: deepC, width: 2 * (E.rimW + E.outerW) });

        // 4. Обідок-фаска
        if (opt.bevel) {
            var rim = layerCopy(base, lg, "Обідок фаски");
            styleAll(rim, { fill: deepC, strokeGrad: G.rim, strokeAngle: -90, width: 2 * E.rimW });
            var rimHi = layerCopy(base, lg, "Бліск фаски");
            styleAll(rimHi, { fill: null, stroke: col(P.spec), width: E.rimW * 0.9 });
            rimHi.translate(-size * 0.002, size * 0.006);
            rimHi.opacity = 55;
        }

        prof("layers");
        // 5. Лице
        var face = layerCopy(base, lg, "Лице");
        styleAll(face, { fillGrad: G.face, fillAngle: -90, stroke: null });

        // 6. Кромка + відблиски на штрихах, обрізані по літері
        var glyphs = leaves(face);
        for (var i = 0; i < glyphs.length; i++) {
            var gl = glyphs[i];
            var b = gl.geometricBounds, gw = b[2] - b[0], gh = b[1] - b[3];
            if (gw < 0.5 || gh < 0.5) continue;

            var clip = lg.groupItems.add();
            clip.name = "Літера " + (i + 1) + " — світло";

            if (opt.bevel) {
                var edge = gl.duplicate();
                toGroup(edge, clip);
                styleLeaf(edge, { fill: null, strokeGrad: G.inner, strokeAngle: -90, width: size * 0.016 });
                edge.opacity = 85;
            }

            if (opt.glints) {
                var polys = leafPolys(gl);
                var gy = b[1] - gh * (0.33 + 0.07 * jitter(i * 5 + 1));
                var iv = intervalsAt(polys, gy), placed = 0;
                for (var j = 0; j < iv.length; j++) {
                    var w = iv[j][1] - iv[j][0];
                    if (w < size * 0.03) continue;           // волосні лінії — без відблиску
                    var gx = (iv[j][0] + iv[j][1]) / 2;
                    var gwid = Math.min(Math.max(w * 1.3, size * 0.09), size * 0.2);
                    var ghei = Math.min(gwid * 1.35, size * 0.27);
                    addGlint(clip, gx, gy, gwid, ghei, G.glint, 100, "Відблиск");
                    addGlint(clip, gx, gy, gwid * 0.55, ghei * 0.55, G.glint, 100, "Відблиск (підсилення)");
                    addGlint(clip, gx, gy, gwid * 0.25, ghei * 0.25, G.glint, 100, "Ядро відблиску");
                    placed++;
                }
                if (!placed) {
                    addGlint(clip, b[0] + gw / 2, b[1] - gh / 2, Math.min(gw, size * 0.2), Math.min(gh, size * 0.2), G.glint, 100, "Відблиск");
                }
                addGlint(clip, b[0] + gw * 0.5, b[3] + gh * 0.1, gw * 0.7, size * 0.06, G.glint, 45, "Нижній рефлекс");
            }

            if (clip.pageItems.length === 0) { clip.remove(); continue; }
            toGroup(gl.duplicate(), clip);
            makeClip(clip);
        }

        prof("glyph light+clip");
        // 7. Тонка темна лінія фаски
        var line2 = layerCopy(base, lg, "Лінія фаски");
        styleAll(line2, { fill: null, stroke: col(mix(P.deep, P.dark, 0.35)), width: size * 0.0045 });

        // 8. Силует під фольгу
        if (opt.foil) {
            var fs = base.duplicate();
            fs.name = label + " — фольга";
            styleAll(fs, { fill: opt.foil.color, stroke: opt.foil.color,
                           width: 2 * (E.rimW + E.outerW), overprint: true });
            fs.move(opt.foil.group, ElementPlacement.PLACEATBEGINNING);
        }

        base.remove();
        return lg;
    }

    function outlineText(text, font, size, tracking) {
        var tf = doc.activeLayer.textFrames.add();
        tf.contents = text;
        var ca = tf.textRange.characterAttributes;
        ca.textFont = font; ca.size = size; ca.tracking = tracking;
        ca.fillColor = col([0, 0, 0]);
        try { tf.textRange.paragraphAttributes.justification = Justification.LEFT; } catch (e) {}
        tf.position = [0, 0];
        var source = tf.duplicate();
        return { outlined: tf.createOutline(), source: source };
    }

    function moveTo(item, left, top) {
        var b = item.geometricBounds;
        item.translate(left - b[0], top - b[1]);
        return [left - b[0], top - b[1]];
    }

    function makeTextFromLines(S, P, G, opt) {
        var a = artboardInfo();
        var font = resolveFont(S.font);
        var group = tag(doc.activeLayer.groupItems.add(), "text");
        var names = [], i;
        for (i = 0; i < S.lines.length; i++) if (S.lines[i].text) names.push(S.lines[i].text);
        group.name = "METAL TYPOGRAPHY — " + P.name + " — " + names.join(" / ");

        var built = [], total = 0;
        for (i = 0; i < S.lines.length; i++) {
            var L = S.lines[i];
            if (!L.text) continue;
            var sz = L.size > 0 ? L.size : 100;
            var o = outlineText(L.text, font, sz, S.tracking);
            prof("outline " + i);
            if (opt.autoKern) {
                autoKernLine(leaves(o.outlined), effectSizes(sz, opt.depth).kernGap);
            }
            prof("kern " + i);
            var gb = o.outlined.geometricBounds;
            o.w = gb[2] - gb[0]; o.h = gb[1] - gb[3]; o.size = sz; o.text = L.text;
            built.push(o);
            total += o.h;
        }
        if (!built.length) { group.remove(); throw new Error(T("Введіть хоча б один рядок тексту.")); }
        total += S.gap * (built.length - 1);

        var y = a.cy + total / 2;
        for (i = 0; i < built.length; i++) {
            var d = moveTo(built[i].outlined, a.cx - built[i].w / 2, y);
            built[i].source.translate(d[0], d[1]);
            y -= built[i].h + S.gap;
        }
        for (i = 0; i < built.length; i++) {
            decorate(group, built[i].outlined, built[i].size, P, G, opt,
                     "Рядок " + (i + 1) + " — " + built[i].text, built[i].source);
        }
        return group;
    }

    function frameFontSize(tf) {
        var s = 0;
        try { s = tf.textRange.characterAttributes.size; } catch (e) {}
        if (!s) { try { s = tf.characters[0].characterAttributes.size; } catch (e2) {} }
        if (!s) s = 72;
        try {
            var m = tf.matrix;
            s *= Math.sqrt(Math.abs(m.mValueA * m.mValueD - m.mValueB * m.mValueC));
        } catch (e3) {}
        return s;
    }

    function makeTextFromSelection(frames, P, G, opt) {
        if (!frames.length) throw new Error(T("Немає виділеного тексту. Виділіть текстові об'єкти перед запуском скрипту."));
        var group = tag(doc.activeLayer.groupItems.add(), "text");
        group.name = "METAL TYPOGRAPHY — " + P.name + " — виділений текст";
        for (var f = 0; f < frames.length; f++) {
            var src = frames[f];
            var size = frameFontSize(src);
            var just = null;
            try { just = src.textRange.paragraphAttributes.justification; } catch (e) {}

            var work = src.duplicate();
            work.hidden = false;
            var outlined = work.createOutline();

            if (opt.autoKern) {
                var lines = clusterLines(leaves(outlined), size * 0.45);
                for (var l = 0; l < lines.length; l++) {
                    var acc = autoKernLine(lines[l].items, effectSizes(size, opt.depth).kernGap);
                    var back = just === Justification.CENTER ? acc / 2 : (just === Justification.RIGHT ? acc : 0);
                    if (back) for (var q = 0; q < lines[l].items.length; q++) lines[l].items[q].translate(-back, 0);
                }
            }

            // Оригінал лишається на місці прихованим — його можна показати
            // (Object > Show All), відредагувати і запустити скрипт знову.
            src.hidden = true;
            tag(src, "source");
            var label = "Текст " + (f + 1);
            try { label += " — " + src.contents.replace(/[\r\n]+/g, " / ").substr(0, 40); } catch (e2) {}
            decorate(group, outlined, size, P, G, opt, label, null);
        }
        return group;
    }

    // ==================================================================
    // РАМКА
    // ==================================================================

    var MM = 72 / 25.4;   // 1 мм у пунктах

    // ---- Форми рамки ----
    // sh: { kind: "rect" | "ellipse" | "poly", cx, cy, w, h, radius, pts }
    // Усі контури будуються як "форма, зміщена всередину на d".

    function polyArea(pts) {
        var a = 0, n = pts.length;
        for (var i = 0; i < n; i++) {
            var j = (i + 1) % n;
            a += pts[i][0] * pts[j][1] - pts[j][0] * pts[i][1];
        }
        return a / 2;
    }

    // Зміщення опуклого багатокутника всередину на d (паралельні сторони).
    function offsetPolygon(pts, d) {
        var n = pts.length, i;
        if (!d) return pts.slice(0);
        var ccw = polyArea(pts) > 0, lines = [];
        for (i = 0; i < n; i++) {
            var a = pts[i], b = pts[(i + 1) % n];
            var dx = b[0] - a[0], dy = b[1] - a[1], L = Math.sqrt(dx * dx + dy * dy) || 1;
            var ux = dx / L, uy = dy / L;
            var nx = ccw ? -uy : uy, ny = ccw ? ux : -ux;
            lines.push({ px: a[0] + nx * d, py: a[1] + ny * d, ux: ux, uy: uy });
        }
        var out = [];
        for (i = 0; i < n; i++) {
            var L1 = lines[(i - 1 + n) % n], L2 = lines[i];
            var cross = L1.ux * L2.uy - L1.uy * L2.ux;
            if (Math.abs(cross) < 1e-9) { out.push([L2.px, L2.py]); continue; }
            var t = ((L2.px - L1.px) * L2.uy - (L2.py - L1.py) * L2.ux) / cross;
            out.push([L1.px + t * L1.ux, L1.py + t * L1.uy]);
        }
        return out;
    }

    // Чи лишається форма коректною після зміщення на d.
    function shapeValidAt(sh, d) {
        if (sh.kind === "poly") {
            var a0 = polyArea(sh.pts), a1 = polyArea(offsetPolygon(sh.pts, d));
            return a0 * a1 > 0 && Math.abs(a1) > Math.abs(a0) * 0.02;
        }
        return sh.w - 2 * d > 1 && sh.h - 2 * d > 1;
    }

    function rectPath(container, top, left, w, h, r) {
        if (r > 0.05) return container.pathItems.roundedRectangle(top, left, w, h, r, r);
        return container.pathItems.rectangle(top, left, w, h);
    }

    function shapePath(container, sh, d) {
        var w = sh.w - 2 * d, h = sh.h - 2 * d;
        var top = sh.cy + h / 2, left = sh.cx - w / 2;
        if (sh.kind === "ellipse") return container.pathItems.ellipse(top, left, w, h);
        if (sh.kind === "poly") {
            var p = container.pathItems.add();
            p.setEntirePath(offsetPolygon(sh.pts, d));
            p.closed = true;
            return p;
        }
        return rectPath(container, top, left, w, h, Math.max(0, (sh.radius || 0) - d));
    }

    // Ламана середньої лінії форми на відстані d від краю (для відблисків).
    function shapePolyline(sh, d) {
        var out = [], i;
        if (sh.kind === "poly") return offsetPolygon(sh.pts, d);
        var w = sh.w / 2 - d, h = sh.h / 2 - d;
        if (sh.kind === "ellipse") {
            for (i = 0; i < 120; i++) {
                var a = Math.PI / 2 - i / 120 * Math.PI * 2;   // за годинниковою від верху
                out.push([sh.cx + Math.cos(a) * w, sh.cy + Math.sin(a) * h]);
            }
            return out;
        }
        return [[sh.cx - w, sh.cy + h], [sh.cx + w, sh.cy + h], [sh.cx + w, sh.cy - h], [sh.cx - w, sh.cy - h]];
    }

    // Точки для декоративних елементів (середина товщини багета).
    function shapeCorners(sh, t) {
        var c = t / 2;
        if (sh.kind === "poly") return offsetPolygon(sh.pts, c);
        var w = sh.w / 2 - c, h = sh.h / 2 - c;
        if (sh.kind === "ellipse") {
            return [[sh.cx, sh.cy + h], [sh.cx + w, sh.cy], [sh.cx, sh.cy - h], [sh.cx - w, sh.cy]];
        }
        return [[sh.cx - w, sh.cy + h], [sh.cx + w, sh.cy + h], [sh.cx + w, sh.cy - h], [sh.cx - w, sh.cy - h]];
    }

    // Вершини правильного багатокутника / ромба, вписані в прямокутник w × h.
    function polygonPoints(cx, cy, w, h, sides) {
        var n = Math.max(3, sides), start = Math.PI / 2 + (n % 2 === 0 ? Math.PI / n : 0);
        var u = [], i, minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
        for (i = 0; i < n; i++) {
            var a = start - i * 2 * Math.PI / n;
            var x = Math.cos(a), y = Math.sin(a);
            u.push([x, y]);
            minX = Math.min(minX, x); maxX = Math.max(maxX, x);
            minY = Math.min(minY, y); maxY = Math.max(maxY, y);
        }
        var sx = w / (maxX - minX), sy = h / (maxY - minY);
        var ox = (minX + maxX) / 2, oy = (minY + maxY) / 2, pts = [];
        for (i = 0; i < n; i++) pts.push([cx + (u[i][0] - ox) * sx, cy + (u[i][1] - oy) * sy]);
        return pts;
    }

    // Кільце між контурами форми на відстанях in0 та in1 від краю.
    function ringPath(parent, sh, in0, in1, name) {
        var cp = doc.activeLayer.compoundPathItems.add();
        var o = shapePath(cp, sh, in0);
        var n = shapePath(cp, sh, in1);
        try { o.evenodd = true; n.evenodd = true; } catch (e) {}
        try { n.polarity = PolarityValues.NEGATIVE; } catch (e2) {}
        cp.name = name;
        toGroup(cp, parent);
        return cp;
    }

    function ringFill(cp, color, overprint) {
        var ps = subPaths(cp);
        for (var i = 0; i < ps.length; i++) {
            ps[i].filled = true; ps[i].fillColor = color; ps[i].stroked = false;
            if (overprint) { try { ps[i].fillOverprint = true; } catch (e) {} }
        }
    }

    function ringGradient(cp, gradient, angle) {
        var ps = subPaths(cp);
        for (var i = 0; i < ps.length; i++) ps[i].stroked = false;
        setGradientFill(largestSubPath(cp), gradient, angle);
    }

    // Багет: смуги профілю від відстані start до start + thick.
    function buildMolding(parent, sh, start, thick, prof, bandsHint, label) {
        var bands = Math.max(12, Math.min(48, bandsHint));
        var step = thick / bands;
        for (var i = 0; i < bands; i++) {
            var in0 = start + i * step;
            var in1 = start + ((i === bands - 1) ? thick : (i + 1) * step + Math.min(0.25, step * 0.5));
            var r = ringPath(parent, sh, in0, in1, label + " — смуга " + (i + 1));
            ringFill(r, col(sampleProfile(prof, (i + 0.5) / bands)));
        }
    }

    // Відблиски вздовж контуру, повернуті за напрямком сторони.
    function shapeGlints(parent, sh, t, G, avoid, avoidR) {
        var pts = shapePolyline(sh, t * 0.6), n = pts.length, segs = [], per = 0, i;
        for (i = 0; i < n; i++) {
            var a = pts[i], b = pts[(i + 1) % n];
            var L = Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1]));
            segs.push({ a: a, b: b, L: L, s: per });
            per += L;
        }
        var count = Math.max(4, Math.round(per / (t * 15)));
        var len = t * 4.2, thin = t * 1.05;
        for (i = 0; i < count; i++) {
            var f = (i + 0.5) / count + (jitter(i * 3 + 7) - 0.5) * (0.5 / count);
            var dist = ((f % 1) + 1) % 1 * per;
            var sg = segs[0];
            for (var k = 0; k < segs.length; k++) if (dist >= segs[k].s) sg = segs[k];
            var u = sg.L ? (dist - sg.s) / sg.L : 0;
            var x = sg.a[0] + (sg.b[0] - sg.a[0]) * u, y = sg.a[1] + (sg.b[1] - sg.a[1]) * u;

            var near = false;
            for (var q = 0; q < avoid.length && !near; q++) {
                var ddx = avoid[q][0] - x, ddy = avoid[q][1] - y;
                if (Math.sqrt(ddx * ddx + ddy * ddy) < avoidR) near = true;
            }
            if (near) continue;

            var ang = Math.atan2(sg.b[1] - sg.a[1], sg.b[0] - sg.a[0]) * 180 / Math.PI;
            var big = 0.8 + jitter(i * 5 + 3) * 0.5;
            var g1 = addGlint(parent, x, y, len * big, thin, G.glint, 100, "Відблиск");
            var g2 = addGlint(parent, x, y, len * 0.35, thin * 0.45, G.glint, 100, "Ядро");
            if (Math.abs(ang % 180) > 0.5) { g1.rotate(ang); g2.rotate(ang); }
        }
    }

    function shapeAt(container, kind, cx, cy, r) {
        var p;
        if (kind === "diamond") {
            p = container.pathItems.add();
            p.setEntirePath([[cx, cy + r], [cx + r, cy], [cx, cy - r], [cx - r, cy]]);
            p.closed = true;
        } else if (kind === "square") {
            p = container.pathItems.rectangle(cy + r, cx - r, 2 * r, 2 * r);
        } else {
            p = container.pathItems.ellipse(cy + r, cx - r, 2 * r, 2 * r);
        }
        p.stroked = false;
        return p;
    }

    function domeBands(parent, kind, cx, cy, R, prof, bands) {
        for (var i = 0; i < bands; i++) {
            var r = R * (1 - i / bands);
            var s = shapeAt(doc, kind, cx, cy, r);
            s.filled = true;
            s.fillColor = col(sampleProfile(prof, (i + 0.5) / bands));
            toGroup(s, parent);
        }
    }

    // Декоративний кут: ромб / розетка / квадрат.
    function ornament(parent, kind, cx, cy, R, P, G, foil) {
        var g = parent.groupItems.add();
        g.name = "Кутовий елемент";
        var prof = ornamentProfile(P);
        if (kind === "rosette") {
            domeBands(g, "circle", cx, cy, R, prof, 16);
            for (var k = 0; k < 8; k++) {
                var ang = k * Math.PI / 4;
                domeBands(g, "circle", cx + Math.cos(ang) * R * 0.66, cy + Math.sin(ang) * R * 0.66,
                          R * 0.17, [[0, P.deep], [0.3, P.light], [0.6, P.spec], [1, P.mid]], 5);
            }
            domeBands(g, "circle", cx, cy, R * 0.38, [[0, P.deep], [0.25, P.mid], [0.55, P.light], [0.8, P.spec], [1, P.spec]], 8);
        } else {
            domeBands(g, kind, cx, cy, R, prof, 16);
        }
        addGlint(g, cx - R * 0.22, cy + R * 0.22, R * 0.9, R * 0.7, G.glint, 100, "Відблиск");
        addGlint(g, cx - R * 0.22, cy + R * 0.22, R * 0.35, R * 0.28, G.glint, 100, "Ядро");
        if (foil) {
            var fsil = shapeAt(doc, kind === "rosette" ? "circle" : kind, cx, cy, R);
            fsil.filled = true; fsil.fillColor = foil.color;
            try { fsil.fillOverprint = true; } catch (e) {}
            fsil.name = "Кут — фольга";
            fsil.move(foil.group, ElementPlacement.PLACEATBEGINNING);
        }
        return g;
    }

    // Індекси збережені в налаштуваннях — нові стилі лише додаємо в кінець.
    var CORNERS = ["Прямі", "Заокруглені", "Ромби", "Розетки", "Квадрати", "Скошені"];
    var CORNER_KIND = [null, null, "diamond", "rosette", "square", null];
    var CORNER_ROUND = 1, CORNER_CHAMFER = 5;
    var SHAPES = ["Прямокутник", "Ромб", "Коло / овал", "Багатокутник"];
    var FORMATS = [
        ["— швидкий вибір формату —"],
        ["A3 — 297 × 420 мм", 297, 420], ["A4 — 210 × 297 мм", 210, 297],
        ["A5 — 148 × 210 мм", 148, 210], ["A6 — 105 × 148 мм", 105, 148],
        ["DL — 99 × 210 мм", 99, 210], ["Квадрат 200 × 200 мм", 200, 200],
        ["Квадрат 150 × 150 мм", 150, 150], ["Коло 150 мм", 150, 150], ["Коло 100 мм", 100, 100]
    ];

    function isCustom(S) { return S.frameSize === "custom"; }

    // Наскільки кутові елементи виступають за зовнішній край багета.
    function ornamentOverhang(S) {
        return CORNER_KIND[S.corners] ? Math.max(0, S.thickness * 1.45 - S.thickness / 2) + 3 : 0;
    }

    // Прямокутник зі скошеними (зрізаними під 45°) кутами — це восьмикутник.
    function chamferPoints(cx, cy, w, h, c) {
        var l = cx - w / 2, r = cx + w / 2, t = cy + h / 2, b = cy - h / 2;
        return [[l + c, t], [r - c, t], [r, t - c], [r, b + c], [r - c, b], [l + c, b], [l, b + c], [l, t - c]];
    }

    // Прямокутник з урахуванням стилю кутів (звичайні / заокруглені / скошені).
    function rectShape(S, cx, cy, w, h) {
        var lim = Math.min(w, h) / 4;
        if (S.corners === CORNER_CHAMFER) {
            var c = Math.max(0.5, Math.min(S.radius, lim));
            return { kind: "poly", cx: cx, cy: cy, w: w, h: h, radius: 0, pts: chamferPoints(cx, cy, w, h, c) };
        }
        return { kind: "rect", cx: cx, cy: cy, w: w, h: h,
                 radius: S.corners === CORNER_ROUND ? Math.max(0, Math.min(S.radius, lim)) : 0 };
    }

    // Геометрія рамки з налаштувань.
    function frameShape(S) {
        var a = artboardInfo(), t = S.thickness;
        if (!isCustom(S)) {
            var margin = Math.max(S.margin, ornamentOverhang(S));
            return rectShape(S, a.cx, a.cy, a.width - margin * 2, a.height - margin * 2);
        }
        var w = S.widthMM * MM, h = S.heightMM * MM;
        var sh = { kind: "rect", cx: a.cx, cy: a.cy, w: w, h: h, radius: 0 };
        if (S.shape === 0) sh = rectShape(S, a.cx, a.cy, w, h);
        else if (S.shape === 1) {
            // Ромб: вершини зверху, праворуч, знизу, ліворуч.
            sh.kind = "poly";
            sh.pts = [[a.cx, a.cy + h / 2], [a.cx + w / 2, a.cy], [a.cx, a.cy - h / 2], [a.cx - w / 2, a.cy]];
        }
        else if (S.shape === 2) sh.kind = "ellipse";
        else { sh.kind = "poly"; sh.pts = polygonPoints(a.cx, a.cy, w, h, S.sides); }
        return sh;
    }

    // Власний розмір: монтажна область під рамку (центр не зміщується).
    function fitArtboardToFrame(S) {
        var idx = doc.artboards.getActiveArtboardIndex();
        var a = artboardInfo();
        var pad = Math.max(S.margin, ornamentOverhang(S));
        var hw = S.widthMM * MM / 2 + pad, hh = S.heightMM * MM / 2 + pad;
        doc.artboards[idx].artboardRect = [a.cx - hw, a.cy + hh, a.cx + hw, a.cy - hh];
    }

    function makeFrame(S, P, G, opt) {
        var t = S.thickness;
        var sh = frameShape(S);
        var orn = CORNER_KIND[S.corners];
        var gapK = Math.max(1.5, t * 0.22), kt = Math.max(1.6, t * 0.22);

        if (sh.w <= t * 4 || sh.h <= t * 4) throw new Error(T("Рамка замала для такої товщини. Зменште відступ або товщину, або збільште розмір."));
        if (t < 3 || t > Math.min(sh.w, sh.h) / 6) throw new Error(T("Товщина рамки має бути від 3 pt і не більше 1/6 коротшої сторони."));
        var deepest = t + (S.keyline ? gapK + kt : 0);
        if (!shapeValidAt(sh, deepest * 1.05)) throw new Error(T("Рамка надто товста для такої форми. Зменште товщину або збільште розмір."));

        var group = tag(doc.activeLayer.groupItems.add(), "frame");
        group.name = "METAL FRAME — " + P.name + (isCustom(S) ? " — " + SHAPES[S.shape] + " " + S.widthMM + "×" + S.heightMM + " мм" : "");
        try {
            var metal = group.groupItems.add();
            metal.name = "Багет — профіль";
            buildMolding(metal, sh, 0, t, frameProfile(P), Math.round(t / 0.45), "Багет");

            // Нерівномірні мазки металу (Multiply; біле = без змін)
            var streakStops = [];
            for (var s = 0; s <= 9; s++) {
                streakStops.push([Math.round(s / 9 * 100),
                    jitter(s * 3.1 + 1) > 0.55 ? mix(P.mid, [255, 255, 255], 0.35) : [255, 255, 255]]);
            }
            var gStreak = makeGradient(PREFIX + P.name + " - Streaks", GradientType.LINEAR, streakStops);
            var stH = ringPath(group, sh, 0, t, "Мазки по горизонталі");
            ringGradient(stH, gStreak, 0);
            try { stH.blendingMode = BlendModes.MULTIPLY; } catch (e1) {}
            stH.opacity = 55;
            var stV = ringPath(group, sh, 0, t, "Мазки по вертикалі");
            ringGradient(stV, gStreak, 90);
            try { stV.blendingMode = BlendModes.MULTIPLY; } catch (e2) {}
            stV.opacity = 45;

            // Спрямоване світло (Overlay; 50% сірий = без змін)
            var gLight = makeGradient(PREFIX + "Frame light", GradientType.LINEAR, [
                [0, [255, 255, 255]], [50, [128, 128, 128]], [100, [70, 70, 70]]
            ]);
            var lt = ringPath(group, sh, 0, t, "Спрямоване світло");
            ringGradient(lt, gLight, -35);
            try { lt.blendingMode = BlendModes.OVERLAY; } catch (e3) {}
            lt.opacity = 40;

            if (S.keyline) {
                var inner = group.groupItems.add();
                inner.name = "Внутрішній контур";
                buildMolding(inner, sh, t + gapK, kt,
                    [[0, P.deep], [0.3, P.light], [0.5, P.spec], [0.75, P.mid], [1, P.deep]],
                    Math.round(kt / 0.3), "Внутрішній контур");
            }

            var R = t * 1.45;
            var corners = shapeCorners(sh, t);

            // Відблиски вздовж контуру (оминаючи кути й декоративні елементи)
            if (S.frameGlints) {
                var gg = group.groupItems.add();
                gg.name = "Відблиски рамки";
                var avoidPts = (sh.kind === "ellipse" && !orn) ? [] : corners;
                var avoidR = orn ? R + t * 1.5 : Math.max(t * 2, sh.radius || 0);
                shapeGlints(gg, sh, t, G, avoidPts, avoidR);
                if (gg.pageItems.length) {
                    ringFill(ringPath(gg, sh, 0, t, "Маска відблисків"), col([0, 0, 0]));
                    makeClip(gg);
                } else {
                    gg.remove();
                }
            }

            // Фольга: силует рамки
            if (opt.foil) {
                ringFill(ringPath(opt.foil.group, sh, 0, t, "Рамка — фольга"), opt.foil.color, true);
                if (S.keyline) {
                    ringFill(ringPath(opt.foil.group, sh, t + gapK, t + gapK + kt, "Внутрішній контур — фольга"),
                             opt.foil.color, true);
                }
            }

            // Декоративні елементи на кутах / вершинах
            if (orn) {
                var og = group.groupItems.add();
                og.name = "Декоративні кути";
                for (var c = 0; c < corners.length; c++) {
                    ornament(og, orn, corners[c][0], corners[c][1], R, P, G, opt.foil);
                }
            }
            return group;
        } catch (err) {
            try { group.remove(); } catch (e) {}
            throw err;
        }
    }

    // ==================================================================
    // ФОН
    // ==================================================================

    var BG_MODES = ["Без фону", "Колір", "Градієнт"];
    var BG_AREAS = ["Всередині рамки", "Вся монтажна область"];
    var BG_DIRS = ["Згори вниз", "Зліва направо", "По діагоналі", "Радіальний (від центру)"];
    var BG_DIR_ANGLE = [-90, 0, -45, null];
    var BG_PRESETS = [
        ["— готові кольори —"],
        ["Королівський пурпур", "#6A2C91", "#2A0F45"],
        ["Темно-синій", "#24457A", "#0B1730"],
        ["Бордо", "#8A2232", "#3A0A12"],
        ["Смарагд", "#1F7457", "#0A2E22"],
        ["Графіт", "#4A4A4E", "#141416"],
        ["Слонова кістка", "#FFF9EA", "#EAD7AE"]
    ];

    function hexToRgb(hex) {
        var m = /^#?([0-9a-f]{6})$/i.exec(String(hex).replace(/\s/g, ""));
        if (!m) return null;
        var v = parseInt(m[1], 16);
        return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
    }

    function rgbToHex(c) {
        var h = ((1 << 24) + (Math.round(c[0]) << 16) + (Math.round(c[1]) << 8) + Math.round(c[2])).toString(16);
        return "#" + h.substr(1).toUpperCase();
    }

    function makeBackground(S) {
        var c1 = hexToRgb(S.bgColor1), c2 = hexToRgb(S.bgColor2);
        if (!c1) throw new Error(T("Невірний колір фону: ") + S.bgColor1 + T(" (потрібно, напр., #6A2C91)."));
        if (S.bgMode === 2 && !c2) throw new Error(T("Невірний другий колір фону: ") + S.bgColor2 + ".");

        var group = tag(doc.activeLayer.groupItems.add(), "background");
        group.name = "ФОН — " + BG_MODES[S.bgMode] + " " + S.bgColor1 + (S.bgMode === 2 ? " → " + S.bgColor2 : "");
        try {
            var p;
            if (S.bgArea === 0) {
                // Під внутрішню половину багета — щоб між фоном і рамкою не було щілини.
                p = shapePath(doc.activeLayer, frameShape(S), S.mode !== 0 ? S.thickness * 0.5 : 0);
            } else {
                var a = artboardInfo();
                p = doc.activeLayer.pathItems.rectangle(a.top, a.left, a.width, a.height);
            }
            p.stroked = false;
            p.name = "Фон";
            toGroup(p, group);
            if (S.bgMode === 1) {
                p.filled = true;
                p.fillColor = col(c1);
            } else {
                var radial = BG_DIR_ANGLE[S.bgDir] === null;
                var g = makeGradient(PREFIX + "Фон " + S.bgColor1 + " - " + S.bgColor2 + (radial ? " R" : ""),
                    radial ? GradientType.RADIAL : GradientType.LINEAR, [[0, c1], [100, c2]]);
                setGradientFill(p, g, radial ? undefined : BG_DIR_ANGLE[S.bgDir]);
            }
            // Фон — у самий низ шару, під усе інше.
            group.move(doc.activeLayer, ElementPlacement.PLACEATEND);
            return group;
        } catch (err) {
            try { group.remove(); } catch (e) {}
            throw err;
        }
    }

    // ==================================================================
    // ФОЛЬГА
    // ==================================================================

    var FOIL_LAYER = "Фольга — тиснення";

    function foilColor() {
        var sp = null, i;
        for (i = 0; i < doc.spots.length; i++) {
            if (doc.spots[i].name === "Foil") { sp = doc.spots[i]; break; }
        }
        if (!sp) {
            sp = doc.spots.add();
            sp.name = "Foil";
            sp.colorType = ColorModel.SPOT;
            var c = new CMYKColor();
            c.cyan = 0; c.magenta = 25; c.yellow = 70; c.black = 15;
            sp.color = c;
        }
        var sc = new SpotColor();
        sc.spot = sp;
        sc.tint = 100;
        return sc;
    }

    function foilLayer() {
        var L = null;
        try { L = doc.layers.getByName(FOIL_LAYER); } catch (e) {}
        if (!L) {
            for (var i = 0; i < doc.layers.length; i++) {
                if (doc.layers[i].name === FOIL_LAYER) { L = doc.layers[i]; break; }
            }
        }
        if (!L) {
            L = doc.layers.add();
            L.name = FOIL_LAYER;
        }
        L.locked = false;
        L.visible = true;
        return L;
    }

    // ==================================================================
    // Заміна попередніх результатів
    // ==================================================================

    // Illustrator не дає змінювати вміст прихованого шару (а шар фольги після
    // побудови прихований), тож на час видалення шар тимчасово показуємо.
    function removeItem(it) {
        var L = null, wasHidden = false;
        try { L = it.layer; wasHidden = !L.visible; if (wasHidden) L.visible = true; } catch (e) {}
        var ok = false;
        try { it.remove(); ok = true; } catch (e2) {}
        if (L && wasHidden) { try { L.visible = false; } catch (e3) {} }
        return ok;
    }

    // Чи можна змінювати шар: він і всі батьківські шари видимі, не заблоковані
    // й не є шаблонами (шаблони не друкуються й не експортуються).
    function layerEditable(L) {
        try {
            for (var x = L; x && x.typename === "Layer"; x = x.parent) {
                if (x.locked || !x.visible || x.isTemplate) return false;
            }
            return true;
        } catch (e) { return false; }
    }

    var OWN_LAYER = "Metal Style";

    // Підготувати документ до побудови: вийти з режиму ізоляції (у ньому
    // Illustrator не дає змінювати решту документа) і вибрати шар, у який
    // можна писати. Якщо придатного немає — створюється шар «Metal Style».
    function prepareTarget() {
        try {
            if (/isolation|ізоляц/i.test(doc.activeLayer.name)) app.executeMenuCommand("exitFocus");
        } catch (eI) {}
        try { app.executeMenuCommand("exitFocus"); } catch (eF) {}
        try { doc.selection = null; } catch (eS) {}
        var L = null;
        try { L = doc.activeLayer; } catch (eA) {}
        if (L && layerEditable(L) && !/isolation|ізоляц/i.test(L.name)) return L;
        for (var i = 0; i < doc.layers.length; i++) {
            if (doc.layers[i].name !== FOIL_LAYER && layerEditable(doc.layers[i])) { L = doc.layers[i]; break; }
            L = null;
        }
        if (!L) {
            L = doc.layers.add();
            L.name = OWN_LAYER;
        }
        doc.activeLayer = L;
        return L;
    }

    // Усі шари й підшари документа (результат може бути на підшарі).
    function allLayers() {
        var out = [];
        function walk(col) { for (var i = 0; i < col.length; i++) { out.push(col[i]); walk(col[i].layers); } }
        walk(doc.layers);
        return out;
    }

    function removeTagged() {
        var removed = 0, active = null;
        try { active = doc.activeLayer; } catch (eA) {}
        var layers = allLayers();
        for (var l = 0; l < layers.length; l++) {
            var L = layers[l];
            if (L.locked) continue;
            var wasHidden = !L.visible;
            if (wasHidden) { try { L.visible = true; } catch (eV) {} }
            for (var i = L.pageItems.length - 1; i >= 0; i--) {
                var it = L.pageItems[i], n = "";
                try { n = it.note; } catch (e) {}
                if (n && n.indexOf(TAG) === 0 && n !== TAG + "source") {
                    try { it.remove(); removed++; } catch (e2) {}
                }
            }
            if (wasHidden) { try { L.visible = false; } catch (eH) {} }
        }
        // Показ/приховування шару може змінити активний шар — повертаємо як було.
        if (active) { try { doc.activeLayer = active; } catch (eR) {} }
        return removed;
    }

    // Технічний звіт про невдалу генерацію — щоб причину можна було знайти.
    function writeErrorLog(err, S) {
        try {
            var f = new File(Folder.userData + "/MetalStyleGenerator/last-error.txt");
            if (!f.parent.exists) f.parent.create();
            f.encoding = "UTF-8";
            if (!f.open("w")) return;
            var L = null, chain = [];
            try { for (L = doc.activeLayer; L && L.typename === "Layer"; L = L.parent) chain.push(L.name + " (visible=" + L.visible + ", locked=" + L.locked + ", template=" + L.isTemplate + ")"); } catch (e1) {}
            f.writeln(APP_NAME + " " + VERSION + " — " + new Date());
            f.writeln("Illustrator " + app.version + ", " + $.os);
            f.writeln("Error: " + err + (err && err.line ? " (line " + err.line + ")" : ""));
            try { f.writeln("Document: " + doc.name + ", " + doc.documentColorSpace + ", layers=" + doc.layers.length + ", selection=" + (doc.selection ? doc.selection.length : 0)); } catch (e2) {}
            f.writeln("Active layer: " + chain.join(" < "));
            try { f.writeln("Stack:\n" + $.stack); } catch (e3) {}
            try { f.writeln("Settings: " + S.toSource()); } catch (e4) {}
            f.close();
        } catch (e) {}
    }

    function removeItems(items) {
        for (var i = 0; i < items.length; i++) removeItem(items[i]);
    }

    // Наскільки зменшити рядки, щоб текст уміщався всередині рамки (1 — не треба).
    // Міряємо простий текст у кривих (швидко), а оздоблений будуємо один раз.
    function textFitScale(S) {
        var sh = frameShape(S), t = S.thickness;
        var w = sh.w - 2 * t, h = sh.h - 2 * t;
        // Частка внутрішнього простору, придатна для тексту, залежно від форми.
        var k = 0.86;
        if (isCustom(S)) {
            if (S.shape === 1) k = 0.46;
            else if (S.shape === 2) k = 0.66;
            else if (S.shape === 3) k = S.sides <= 3 ? 0.36 : (S.sides <= 5 ? 0.52 : 0.68);
        }
        if (w <= 0 || h <= 0) return 1;
        var font = resolveFont(S.font), maxW = 0, total = 0, n = 0, maxSize = 0;
        for (var i = 0; i < S.lines.length; i++) {
            var L = S.lines[i];
            if (!L.text) continue;
            var sz = L.size > 0 ? L.size : 100;
            var tf = doc.activeLayer.textFrames.add();
            try {
                tf.contents = L.text;
                var ca = tf.textRange.characterAttributes;
                ca.textFont = font; ca.size = sz; ca.tracking = S.tracking;
                var ol = tf.createOutline();
                var b = ol.geometricBounds;
                maxW = Math.max(maxW, b[2] - b[0]);
                total += b[1] - b[3];
                ol.remove();
            } catch (e) {
                try { tf.remove(); } catch (e2) {}
                return 1;
            }
            maxSize = Math.max(maxSize, sz);
            n++;
        }
        if (!n) return 1;
        total += S.gap * (n - 1);
        // Обідок, контур, об'єм і світіння додають до габаритів.
        var pad = maxSize * (0.1 + (S.depth || 0) * 0.006) + (S.glow ? maxSize * 0.08 : 0);
        return Math.min(1, (w * k) / (maxW + pad), (h * k) / (total + pad));
    }

    // ==================================================================
    // Виконання завдання
    // ==================================================================

    function runJob(S, selFrames) {
        prepareTarget();
        var created = [];
        var oldCS = app.coordinateSystem;
        app.coordinateSystem = CoordinateSystem.DOCUMENTCOORDINATESYSTEM;
        try {
            var P = METALS[S.metal] || METALS[0];
            if (S.mode !== 0 && isCustom(S) && S.fitArtboard) fitArtboardToFrame(S);
            prof("start");
            var G = metalGradients(P);
            prof("gradients");
            var activeLayer = doc.activeLayer;
            var opt = {
                depth: S.depth, bevel: S.bevel, glints: S.glints, glow: S.glow,
                autoKern: S.autoKern, keepEditable: S.keepEditable, foil: null
            };
            if (S.foil) {
                var fl = foilLayer();
                doc.activeLayer = activeLayer;
                var fg = tag(fl.groupItems.add(), "foil");
                fg.name = "Фольга — " + P.name;
                opt.foil = { color: foilColor(), group: fg };
                created.push(fg);
            }
            if (S.bgMode > 0) created.push(makeBackground(S));
            if (S.mode !== 1) {
                if (S.source === "selection") {
                    created.push(makeTextFromSelection(selFrames || [], P, G, opt));
                } else {
                    // Текст разом із рамкою: завеликий текст зменшуємо, щоб він уміщався
                    // всередині рамки (до побудови — обідок і відблиски пропорційні).
                    var TSet = S;
                    var fit = S.mode === 2 ? textFitScale(S) : 1;
                    if (fit < 0.98) {
                        TSet = clone(S);
                        for (var li = 0; li < TSet.lines.length; li++) TSet.lines[li].size = Math.max(4, TSet.lines[li].size * fit);
                        TSet.gap = TSet.gap * fit;
                    }
                    created.push(makeTextFromLines(TSet, P, G, opt));
                }
            }
            prof("text");
            if (S.mode !== 0) created.push(makeFrame(S, P, G, opt));
            prof("frame");
            // Шар фольги — окрема форма для друкарні. Ховаємо його, щоб
            // суцільна плашка не закривала метал на екрані та в PNG.
            if (opt.foil) {
                try { opt.foil.group.layer.visible = false; } catch (eV) {}
            }
        } catch (err) {
            removeItems(created);
            throw err;
        } finally {
            app.coordinateSystem = oldCS;
        }
        app.redraw();
        return created;
    }

    // ==================================================================
    // Налаштування та пресети
    // ==================================================================

    var DEFAULTS = {
        mode: 2, metal: 0, source: "lines",
        lines: [{ text: "ДИПЛОМ", size: 110 }, { text: "DIPLOM", size: 110 }, { text: "", size: 60 }, { text: "", size: 40 }],
        font: "TimesNewRomanPS-BoldMT", tracking: 40, gap: 28,
        depth: 4, bevel: true, glints: true, glow: false, autoKern: true, keepEditable: true,
        thickness: 16, margin: 12, corners: 0, radius: 24, keyline: false, frameGlints: true,
        frameSize: "artboard", shape: 0, widthMM: 210, heightMM: 297, sides: 6, fitArtboard: true,
        bgMode: 0, bgArea: 0, bgColor1: "#6A2C91", bgColor2: "#2A0F45", bgDir: 0,
        foil: false, png: false, replace: true
    };

    var BUILTIN_PRESETS = [
        { name: "Диплом A4", s: { metal: 0, lines: [{ text: "ДИПЛОМ", size: 110 }, { text: "DIPLOM", size: 110 }, { text: "", size: 60 }, { text: "", size: 40 }],
                                  corners: 0, keyline: false, thickness: 16, frameSize: "artboard" } },
        { name: "Грамота", s: { metal: 0, lines: [{ text: "ГРАМОТА", size: 100 }, { text: "", size: 60 }, { text: "", size: 60 }, { text: "", size: 40 }],
                                corners: 3, keyline: true, thickness: 14, frameSize: "artboard" } },
        { name: "Подяка", s: { metal: 4, lines: [{ text: "ПОДЯКА", size: 100 }, { text: "", size: 60 }, { text: "", size: 60 }, { text: "", size: 40 }],
                               corners: 1, radius: 28, keyline: true, thickness: 12, frameSize: "artboard" } },
        { name: "Сертифікат", s: { metal: 6, lines: [{ text: "СЕРТИФІКАТ", size: 72 }, { text: "CERTIFICATE", size: 54 }, { text: "", size: 60 }, { text: "", size: 40 }],
                                   corners: 2, keyline: true, thickness: 14, frameSize: "artboard" } },
        // "Власний" — лише вмикає власну форму й розмір рамки, решту не чіпає.
        { name: "Власний (форма й розмір рамки)", s: { frameSize: "custom" }, custom: true }
    ];

    function clone(o) { return eval(o.toSource()); }

    function merge(base, over) {
        var r = clone(base);
        for (var k in over) if (over.hasOwnProperty(k)) r[k] = clone({ v: over[k] }).v;
        return r;
    }

    var SETTINGS_FILE = new File(Folder.userData + "/MetalStyleGenerator/settings.txt");

    function loadStore() {
        var store = { last: null, presets: {} };
        try {
            if (SETTINGS_FILE.exists) {
                SETTINGS_FILE.encoding = "UTF-8";
                if (SETTINGS_FILE.open("r")) {
                    var txt = SETTINGS_FILE.read();
                    SETTINGS_FILE.close();
                    var obj = eval(txt);
                    if (obj && typeof obj === "object") {
                        store.last = obj.last || null;
                        store.presets = obj.presets || {};
                        if (obj.lang) store.lang = obj.lang;
                    }
                }
            }
        } catch (e) {}
        return store;
    }

    function saveStore(store) {
        try {
            var dir = SETTINGS_FILE.parent;
            if (!dir.exists) dir.create();
            SETTINGS_FILE.encoding = "UTF-8";
            if (SETTINGS_FILE.open("w")) {
                SETTINGS_FILE.write("(" + store.toSource() + ")");
                SETTINGS_FILE.close();
            }
        } catch (e) {}
    }

    function captureSelection() {
        var out = [], sel = doc.selection;
        if (!sel || !sel.length) return out;
        function walk(it) {
            if (it.typename === "TextFrame") out.push(it);
            else if (it.typename === "GroupItem") {
                for (var i = 0; i < it.pageItems.length; i++) walk(it.pageItems[i]);
            }
        }
        for (var i = 0; i < sel.length; i++) walk(sel[i]);
        return out;
    }

    // Приховані оригінали виділеного тексту з попередніх запусків.
    function findTaggedSources() {
        var out = [];
        for (var i = 0; i < doc.textFrames.length; i++) {
            var tf = doc.textFrames[i], n = "";
            try { n = tf.note; } catch (e) {}
            if (n === TAG + "source") out.push(tf);
        }
        return out;
    }

    // ==================================================================
    // Режими без вікна
    // ==================================================================

    if ($.global.MSG_INFO) {
        if ($.global.MSG_INFO.lang) setLang($.global.MSG_INFO.lang);
        var metalInfo = [];
        for (var mi0 = 0; mi0 < METALS.length; mi0++) {
            var M = METALS[mi0];
            metalInfo.push({ name: T(M.name), deep: M.deep, mid: M.mid, light: M.light, spec: M.spec });
        }
        var presetInfo = [];
        for (var pi0 = 0; pi0 < BUILTIN_PRESETS.length; pi0++) {
            var BP = BUILTIN_PRESETS[pi0];
            presetInfo.push({ name: T(BP.name), s: BP.s, custom: !!BP.custom });
        }
        // Списки виду [назва, ...значення] — з перекладом назви.
        var TL = function (arr) {
            var out = [];
            for (var i = 0; i < arr.length; i++) {
                var r = arr[i].slice(0);
                r[0] = T(r[0]);
                out.push(r);
            }
            return out;
        };
        $.global.MSG_RESULT = ({
            app: APP_NAME, version: VERSION, lang: LANG, defaults: DEFAULTS, presets: presetInfo,
            metals: metalInfo, corners: TA(CORNERS), shapes: TA(SHAPES), formats: TL(FORMATS),
            bgModes: TA(BG_MODES), bgAreas: TA(BG_AREAS), bgDirs: TA(BG_DIRS), bgPresets: TL(BG_PRESETS),
            hasDoc: !!doc, cmyk: IS_CMYK
        }).toSource();
        return;
    }

    if ($.global.MSG_CLEAR) {
        var nRemoved = removeTagged();
        // Повернути видимість оригіналам виділеного тексту.
        var srcs = findTaggedSources();
        for (var si = 0; si < srcs.length; si++) {
            try { srcs[si].hidden = false; srcs[si].note = ""; } catch (eS) {}
        }
        $.global.MSG_RESULT = "ok:" + nRemoved;
        return;
    }

    if ($.global.MSG_JOB) {
        try {
            var JS = merge(DEFAULTS, $.global.MSG_JOB);
            if (JS.lang) setLang(JS.lang);
            // Перевірки до очищення — щоб помилка не знищила попередній результат.
            if (JS.bgMode > 0 && !hexToRgb(JS.bgColor1)) throw new Error(T("Невірний колір фону: ") + JS.bgColor1 + T(" (потрібно, напр., #6A2C91)."));
            if (JS.bgMode === 2 && !hexToRgb(JS.bgColor2)) throw new Error(T("Невірний другий колір фону: ") + JS.bgColor2 + ".");
            var frames = captureSelection();
            // Панель: після першого застосування виділення зникає — беремо збережені оригінали.
            if (JS.mode !== 1 && JS.source === "selection" && !frames.length) frames = findTaggedSources();
            if (JS.mode !== 1 && JS.source === "selection" && !frames.length)
                throw new Error(T("Немає виділеного тексту. Виділіть текст у документі або оберіть джерело «Рядки»."));
            prepareTarget();
            if (JS.replace) removeTagged();
            runJob(JS, frames);
            $.global.MSG_RESULT = "ok";
        } catch (eJob) {
            writeErrorLog(eJob, JS);
            var msg = String(eJob.message || eJob);
            // Номер рядка — лише для неочікуваних (не наших) помилок.
            // «Наші» помилки (зрозумілі повідомлення) — без номера рядка.
            var ours = /[а-яіїєґ]/i.test(msg) || /^(No text|Invalid|The frame|Frame|Font|Enter|The active|Could not)/.test(msg);
            $.global.MSG_RESULT = "error:" + msg + (eJob.line && !ours ? T(" (рядок ") + eJob.line + ")" : "");
        }
        return;
    }

    // ==================================================================
    // Автотест без діалогу: $.global.MSG_TEST = {...налаштування}
    // ==================================================================

    if ($.global.MSG_TEST) {
        var TS = merge(DEFAULTS, $.global.MSG_TEST);
        prof("init");
        if (TS.replace) removeTagged();
        prof("removeTagged");
        runJob(TS, captureSelection());
        $.global.MSG_RESULT = "ok";
        return;
    }

    // ==================================================================
    // UI
    // ==================================================================

    var store = loadStore();
    if (store.lang && !$.global.MSG_LANG) setLang(store.lang);
    var relaunch = false;
    var selFrames = captureSelection();

    var win = new Window("dialog", APP_NAME + " " + VERSION);
    win.orientation = "column";
    win.alignChildren = "fill";
    win.spacing = 8;
    win.margins = 14;

    function row(parent) { var g = parent.add("group"); g.orientation = "row"; g.alignChildren = "center"; return g; }
    function num(parent, label, chars) {
        if (label) parent.add("statictext", undefined, label);
        var f = parent.add("edittext", undefined, "");
        f.characters = chars || 6;
        return f;
    }

    // ---- Верх: пресет, об'єкт, метал ----
    var top = win.add("panel", undefined, T("Основне"));
    top.orientation = "column";
    top.alignChildren = "fill";
    top.margins = 10;

    var tp1 = row(top);
    tp1.add("statictext", undefined, T("Пресет:"));
    var presetList = tp1.add("dropdownlist", undefined, []);
    presetList.preferredSize.width = 220;
    var savePresetBtn = tp1.add("button", undefined, T("Зберегти як…"));
    var delPresetBtn = tp1.add("button", undefined, T("Видалити"));

    var tp2 = row(top);
    tp2.add("statictext", undefined, T("Створити:"));
    var modeList = tp2.add("dropdownlist", undefined, [T("Текст"), T("Рамку"), T("Текст + рамку")]);
    modeList.preferredSize.width = 150;
    tp2.add("statictext", undefined, T("Метал:"));
    var metalNames = [];
    for (var mi = 0; mi < METALS.length; mi++) metalNames.push(T(METALS[mi].name));
    var metalList = tp2.add("dropdownlist", undefined, metalNames);
    metalList.preferredSize.width = 170;

    var tabs = win.add("tabbedpanel");
    tabs.alignChildren = "fill";

    // ---- Вкладка: Текст ----
    var tText = tabs.add("tab", undefined, T("Текст"));
    tText.orientation = "column";
    tText.alignChildren = "fill";
    tText.margins = 10;

    var srcRow = row(tText);
    srcRow.add("statictext", undefined, T("Джерело:"));
    var srcLines = srcRow.add("radiobutton", undefined, T("Рядки нижче"));
    var srcSel = srcRow.add("radiobutton", undefined,
        T("Виділений текст у документі (") + selFrames.length + ")");
    srcSel.enabled = selFrames.length > 0;

    var linesPanel = tText.add("panel", undefined, T("Рядки (порожні пропускаються)"));
    linesPanel.orientation = "column";
    linesPanel.alignChildren = "left";
    linesPanel.margins = 8;
    var lineText = [], lineSize = [];
    for (var li = 0; li < 4; li++) {
        var lr = row(linesPanel);
        lr.add("statictext", undefined, (li + 1) + ".");
        lineText.push(num(lr, "", 30));
        lineSize.push(num(lr, T("розмір, pt:"), 5));
    }

    var fontPanel = tText.add("panel", undefined, T("Шрифт"));
    fontPanel.orientation = "column";
    fontPanel.alignChildren = "fill";
    fontPanel.margins = 8;

    var fr1 = row(fontPanel);
    fr1.add("statictext", undefined, T("Пошук:"));
    var fontSearch = fr1.add("edittext", undefined, "");
    fontSearch.characters = 18;
    fontSearch.helpTip = T("Частина назви, напр. times, georgia, playfair");
    var fontCount = fr1.add("statictext", undefined, "");
    fontCount.characters = 12;
    var fr2 = row(fontPanel);
    fr2.add("statictext", undefined, T("Родина:"));
    var familyList = fr2.add("dropdownlist", undefined, []);
    familyList.preferredSize.width = 240;
    fr2.add("statictext", undefined, T("Накреслення:"));
    var styleList = fr2.add("dropdownlist", undefined, []);
    styleList.preferredSize.width = 140;
    var fontInfo = fontPanel.add("statictext", undefined, "");
    fontInfo.characters = 50;

    var tr = row(tText);
    var trackingInput = num(tr, T("Трекінг:"));
    var gapInput = num(tr, T("Міжряддя, pt:"));
    tr.add("statictext", undefined, T("Об'єм:"));
    var depthList = tr.add("dropdownlist", undefined, ["0", "2", "4", "6", "8"]);

    var ef = row(tText);
    var bevelCheck = ef.add("checkbox", undefined, T("Фаска"));
    var glintCheck = ef.add("checkbox", undefined, T("Відблиски"));
    var glowCheck = ef.add("checkbox", undefined, T("Світіння"));
    var kernCheck = ef.add("checkbox", undefined, T("Автокернінг"));
    var editCheck = ef.add("checkbox", undefined, T("Зберегти редагований текст"));

    // ---- Вкладка: Рамка ----
    var tFrame = tabs.add("tab", undefined, T("Рамка"));
    tFrame.orientation = "column";
    tFrame.alignChildren = "fill";
    tFrame.margins = 10;
    var fq0 = row(tFrame);
    fq0.add("statictext", undefined, T("Розмір рамки:"));
    var sizeModeList = fq0.add("dropdownlist", undefined, [T("За монтажною областю"), T("Власний")]);
    sizeModeList.preferredSize.width = 200;

    // Власна форма й розмір
    var customPanel = tFrame.add("panel", undefined, T("Власна форма і розмір"));
    customPanel.orientation = "column";
    customPanel.alignChildren = "fill";
    customPanel.margins = 8;
    var cp1 = row(customPanel);
    cp1.add("statictext", undefined, T("Форма:"));
    var shapeList = cp1.add("dropdownlist", undefined, TA(SHAPES));
    shapeList.preferredSize.width = 160;
    var sidesLabel = cp1.add("statictext", undefined, T("Сторін:"));
    var sidesInput = cp1.add("edittext", undefined, "");
    sidesInput.characters = 3;
    var cp2 = row(customPanel);
    var widthInput = num(cp2, T("Ширина, мм:"));
    var heightInput = num(cp2, T("Висота, мм:"));
    var swapBtn = cp2.add("button", undefined, "⇄");
    swapBtn.preferredSize.width = 34;
    swapBtn.helpTip = T("Поміняти ширину й висоту (книжкова / альбомна)");
    var cp3 = row(customPanel);
    var formatList = cp3.add("dropdownlist", undefined, []);
    for (var fi = 0; fi < FORMATS.length; fi++) formatList.add("item", T(FORMATS[fi][0]));
    formatList.selection = 0;
    formatList.preferredSize.width = 230;
    var fitCheck = customPanel.add("checkbox", undefined, T("Підігнати монтажну область під рамку (+ відступ)"));

    var fq1 = row(tFrame);
    var thicknessInput = num(fq1, T("Товщина, pt:"));
    var marginInput = num(fq1, T("Відступ від краю, pt:"));
    var fq2 = row(tFrame);
    var cornersLabel = fq2.add("statictext", undefined, T("Кути:"));
    var cornerList = fq2.add("dropdownlist", undefined, TA(CORNERS));
    cornerList.preferredSize.width = 140;
    var radiusLabel = fq2.add("statictext", undefined, T("Радіус, pt:"));
    radiusLabel.characters = 9;
    var radiusInput = num(fq2, "");
    var fq3 = row(tFrame);
    var keylineCheck = fq3.add("checkbox", undefined, T("Подвійний контур"));
    var fGlintCheck = fq3.add("checkbox", undefined, T("Відблиски"));
    var frameHint = tFrame.add("statictext", undefined, "");
    frameHint.characters = 60;

    // ---- Вкладка: Фон ----
    var tBg = tabs.add("tab", undefined, T("Фон"));
    tBg.orientation = "column";
    tBg.alignChildren = "fill";
    tBg.margins = 10;
    var bg1 = row(tBg);
    bg1.add("statictext", undefined, T("Фон:"));
    var bgModeList = bg1.add("dropdownlist", undefined, TA(BG_MODES));
    bgModeList.preferredSize.width = 130;
    bg1.add("statictext", undefined, T("Область:"));
    var bgAreaList = bg1.add("dropdownlist", undefined, TA(BG_AREAS));
    bgAreaList.preferredSize.width = 190;

    var bgColors = tBg.add("panel", undefined, T("Кольори"));
    bgColors.orientation = "column";
    bgColors.alignChildren = "fill";
    bgColors.margins = 8;

    // Рядок кольору: зразок + HEX + кнопка системної палітри.
    function colorRow(parent, label) {
        var r = row(parent);
        var lb = r.add("statictext", undefined, label);
        lb.characters = 9;
        var sw = r.add("panel");
        sw.preferredSize = [34, 20];
        var hex = r.add("edittext", undefined, "");
        hex.characters = 8;
        var btn = r.add("button", undefined, T("Обрати…"));
        sw.rgb = [0, 0, 0];
        sw.onDraw = function () {
            try {
                var g = this.graphics, c = this.rgb;
                g.rectPath(0, 0, this.size[0], this.size[1]);
                g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, [c[0] / 255, c[1] / 255, c[2] / 255, 1]));
            } catch (e) {}
        };
        var api = {
            row: r, label: lb, hex: hex,
            set: function (h) {
                var c = hexToRgb(h);
                if (!c) return;
                hex.text = rgbToHex(c);
                sw.rgb = c;
                try { sw.hide(); sw.show(); } catch (e) {}   // перемалювати зразок
            }
        };
        hex.onChange = function () {
            var c = hexToRgb(hex.text);
            if (c) api.set(hex.text);
            else alert(T("Введіть колір у форматі #RRGGBB, напр. #6A2C91."));
        };
        btn.onClick = function () {
            var cur = hexToRgb(hex.text) || [0, 0, 0];
            var picked = -1;
            try { picked = $.colorPicker((cur[0] << 16) + (cur[1] << 8) + cur[2]); } catch (e) {}
            if (picked >= 0) api.set(rgbToHex([(picked >> 16) & 255, (picked >> 8) & 255, picked & 255]));
        };
        return api;
    }

    var bgC1 = colorRow(bgColors, T("Колір 1:"));
    var bgC2 = colorRow(bgColors, T("Колір 2:"));
    var bg3 = row(bgColors);
    var bgDirLabel = bg3.add("statictext", undefined, T("Напрямок:"));
    var bgDirList = bg3.add("dropdownlist", undefined, TA(BG_DIRS));
    bgDirList.preferredSize.width = 200;
    var bg4 = row(bgColors);
    var bgPresetList = bg4.add("dropdownlist", undefined, []);
    for (var bpi = 0; bpi < BG_PRESETS.length; bpi++) bgPresetList.add("item", T(BG_PRESETS[bpi][0]));
    bgPresetList.selection = 0;
    bgPresetList.preferredSize.width = 230;
    var bgHint = tBg.add("statictext", undefined, "", { multiline: true });
    bgHint.preferredSize = [460, 34];

    // ---- Вкладка: Друк і вивід ----
    var tOut = tabs.add("tab", undefined, T("Друк і вивід"));
    tOut.orientation = "column";
    tOut.alignChildren = "fill";
    tOut.margins = 10;
    tOut.add("statictext", undefined, T("Колірний режим документа: ") + (IS_CMYK ? T("CMYK (кольори конвертуються для друку)") : "RGB"));
    var foilCheck = tOut.add("checkbox", undefined, T("Шар під фольгу: силуети плашковою фарбою «Foil» (overprint)"));
    var replaceCheck = tOut.add("checkbox", undefined, T("Замінювати результат попереднього запуску"));
    var pngCheck = tOut.add("checkbox", undefined, T("Після «Створити» експортувати PNG 300 dpi із прозорістю"));
    if (!IS_CMYK) tOut.add("statictext", undefined, T("Для друку краще CMYK-документ: File > Document Color Mode > CMYK."));

    tabs.selection = tText;

    var bottom = win.add("group");
    bottom.orientation = "row";
    bottom.alignment = "fill";
    bottom.alignChildren = ["left", "center"];

    // Автор: «Developed by sparklingman» — ім'я рожеве й веде на сайт.
    var credit = bottom.add("group");
    credit.spacing = 4;
    credit.add("statictext", undefined, "Developed by");
    var creditLink = credit.add("statictext", undefined, "sparklingman");
    creditLink.helpTip = AUTHOR_URL;
    try {
        var cg = creditLink.graphics;
        cg.foregroundColor = cg.newPen(cg.PenType.SOLID_COLOR, [1, 0.36, 0.66, 1], 1);
        cg.font = ScriptUI.newFont(cg.font.name, "BOLD", cg.font.size);
    } catch (eC) {}
    creditLink.addEventListener("mousedown", function () { openURL(AUTHOR_URL); });

    // Мова інтерфейсу — після зміни вікно перевідкривається з тими самими налаштуваннями.
    var langList = bottom.add("dropdownlist", undefined, [LANGS[0][1], LANGS[1][1]]);
    langList.selection = LANG === "en" ? 1 : 0;
    langList.helpTip = "Мова / Language";
    langList.onChange = function () {
        var l = LANGS[langList.selection.index][0];
        if (l === LANG) return;
        store.lang = l;
        var r = readUI();
        if (!r.errors.length) store.last = r.S;
        saveStore(store);
        relaunch = true;
        win.close();
    };

    var btns = bottom.add("group");
    btns.alignment = ["right", "center"];
    var applyBtn = btns.add("button", undefined, T("Застосувати"));
    applyBtn.helpTip = T("Створити й лишити вікно відкритим. Повторне натискання замінює попередній варіант.");
    var createBtn = btns.add("button", undefined, T("Створити"), { name: "ok" });
    var closeBtn = btns.add("button", undefined, T("Закрити"), { name: "cancel" });

    // ---- Логіка вибору шрифту ----
    var fontFamilies = {}, familyNames = [], currentStyles = [];
    (function () {
        var tf = app.textFonts, n = tf.length;
        for (var i = 0; i < n; i++) {
            var f = tf[i], fam;
            try { fam = f.family; } catch (e) { continue; }
            if (!fam) continue;
            if (!fontFamilies.hasOwnProperty(fam)) { fontFamilies[fam] = []; familyNames.push(fam); }
            fontFamilies[fam].push({ style: f.style, font: f });
        }
        familyNames.sort(function (a, b) { a = a.toLowerCase(); b = b.toLowerCase(); return a < b ? -1 : (a > b ? 1 : 0); });
    })();

    function styleScore(style) {
        var s = style.toLowerCase(), score = 0;
        if (/italic|oblique|kursiv/.test(s)) score -= 50;
        if (/^bold$|^bold\b/.test(s)) score += 40;
        else if (/black|heavy|extrabold|ultra/.test(s)) score += 35;
        else if (/semibold|demi/.test(s)) score += 30;
        else if (/bold/.test(s)) score += 25;
        else if (/regular|roman|book|normal/.test(s)) score += 10;
        if (/condensed|narrow|compressed/.test(s)) score -= 5;
        return score;
    }

    function fillStyles(preferPs) {
        styleList.removeAll();
        currentStyles = [];
        if (!familyList.selection) { fontInfo.text = ""; return; }
        var arr = fontFamilies[familyList.selection.text].slice(0);
        arr.sort(function (a, b) { return styleScore(b.style) - styleScore(a.style); });
        var pick = 0;
        for (var i = 0; i < arr.length; i++) {
            styleList.add("item", arr[i].style);
            currentStyles.push(arr[i].font);
            if (preferPs && arr[i].font.name === preferPs) pick = i;
        }
        styleList.selection = pick;
    }

    function fillFamilies(preferFamily, preferPs) {
        var q = fontSearch.text.toLowerCase().replace(/[\s\-_]/g, "");
        familyList.removeAll();
        var pick = -1, shown = 0;
        for (var i = 0; i < familyNames.length; i++) {
            var fam = familyNames[i];
            if (q && fam.toLowerCase().replace(/[\s\-_]/g, "").indexOf(q) < 0) {
                var hit = false, list = fontFamilies[fam];
                for (var k = 0; k < list.length && !hit; k++) {
                    if (list[k].font.name.toLowerCase().replace(/[\s\-_]/g, "").indexOf(q) >= 0) hit = true;
                }
                if (!hit) continue;
            }
            familyList.add("item", fam);
            if (fam === preferFamily) pick = shown;
            shown++;
        }
        fontCount.text = shown + T(" з ") + familyNames.length;
        if (shown) { familyList.selection = pick >= 0 ? pick : 0; fillStyles(preferPs); }
        else { styleList.removeAll(); currentStyles = []; fontInfo.text = T("Нічого не знайдено"); }
    }

    function selectedFont() { return styleList.selection ? currentStyles[styleList.selection.index] : null; }

    familyList.onChange = function () { fillStyles(); styleList.onChange(); };
    styleList.onChange = function () { var f = selectedFont(); fontInfo.text = f ? "PostScript: " + f.name : ""; };
    fontSearch.onChanging = function () { fillFamilies(); styleList.onChange(); };

    function selectFontByName(ps) {
        var names = [ps, "TimesNewRomanPS-BoldMT", "Georgia-Bold"];
        for (var i = 0; i < names.length; i++) {
            if (!names[i]) continue;
            try {
                var f = app.textFonts.getByName(names[i]);
                fontSearch.text = "";
                fillFamilies(f.family, f.name);
                styleList.onChange();
                return;
            } catch (e) {}
        }
        fillFamilies();
        styleList.onChange();
    }

    // ---- Налаштування <-> UI ----
    function setUI(S) {
        modeList.selection = S.mode;
        metalList.selection = Math.min(S.metal, METALS.length - 1);
        srcSel.value = S.source === "selection" && selFrames.length > 0;
        srcLines.value = !srcSel.value;
        for (var i = 0; i < 4; i++) {
            var L = S.lines[i] || { text: "", size: 60 };
            lineText[i].text = L.text;
            lineSize[i].text = String(L.size);
        }
        selectFontByName(S.font);
        trackingInput.text = String(S.tracking);
        gapInput.text = String(S.gap);
        var di = 0;
        for (var d = 0; d < depthList.items.length; d++) if (parseInt(depthList.items[d].text, 10) === S.depth) di = d;
        depthList.selection = di;
        bevelCheck.value = S.bevel; glintCheck.value = S.glints; glowCheck.value = S.glow;
        kernCheck.value = S.autoKern; editCheck.value = S.keepEditable;
        thicknessInput.text = String(S.thickness); marginInput.text = String(S.margin);
        cornerList.selection = S.corners; radiusInput.text = String(S.radius);
        sizeModeList.selection = isCustom(S) ? 1 : 0;
        shapeList.selection = Math.min(Math.max(0, S.shape), SHAPES.length - 1);
        sidesInput.text = String(S.sides);
        widthInput.text = String(S.widthMM); heightInput.text = String(S.heightMM);
        fitCheck.value = S.fitArtboard;
        bgModeList.selection = Math.min(Math.max(0, S.bgMode), BG_MODES.length - 1);
        bgAreaList.selection = Math.min(Math.max(0, S.bgArea), BG_AREAS.length - 1);
        bgDirList.selection = Math.min(Math.max(0, S.bgDir), BG_DIRS.length - 1);
        bgC1.set(S.bgColor1); bgC2.set(S.bgColor2);
        keylineCheck.value = S.keyline; fGlintCheck.value = S.frameGlints;
        foilCheck.value = S.foil; replaceCheck.value = S.replace; pngCheck.value = S.png;
        syncUI();
    }

    function readUI() {
        var S = clone(DEFAULTS), err = [];
        S.mode = modeList.selection.index;
        S.metal = metalList.selection.index;
        S.source = srcSel.value ? "selection" : "lines";
        S.lines = [];
        for (var i = 0; i < 4; i++) {
            var sz = parseFloat(lineSize[i].text);
            if (lineText[i].text && (isNaN(sz) || sz < 6 || sz > 1000)) err.push(T("Розмір рядка ") + (i + 1) + ": 6–1000 pt.");
            S.lines.push({ text: lineText[i].text, size: isNaN(sz) ? 60 : sz });
        }
        var f = selectedFont();
        S.font = f ? f.name : "";
        S.tracking = parseFloat(trackingInput.text);
        S.gap = parseFloat(gapInput.text);
        S.depth = parseInt(depthList.selection.text, 10);
        S.bevel = bevelCheck.value; S.glints = glintCheck.value; S.glow = glowCheck.value;
        S.autoKern = kernCheck.value; S.keepEditable = editCheck.value;
        S.thickness = parseFloat(thicknessInput.text);
        S.margin = parseFloat(marginInput.text);
        S.corners = cornerList.selection.index;
        S.radius = parseFloat(radiusInput.text);
        S.keyline = keylineCheck.value; S.frameGlints = fGlintCheck.value;
        S.frameSize = sizeModeList.selection.index === 1 ? "custom" : "artboard";
        S.shape = shapeList.selection.index;
        S.sides = parseInt(sidesInput.text, 10);
        S.widthMM = parseFloat(String(widthInput.text).replace(",", "."));
        S.heightMM = parseFloat(String(heightInput.text).replace(",", "."));
        S.fitArtboard = fitCheck.value;
        S.bgMode = bgModeList.selection.index;
        S.bgArea = bgAreaList.selection.index;
        S.bgDir = bgDirList.selection.index;
        S.bgColor1 = bgC1.hex.text; S.bgColor2 = bgC2.hex.text;
        if (S.bgMode > 0 && !hexToRgb(S.bgColor1)) err.push(T("Колір 1 фону має бути у форматі #RRGGBB."));
        if (S.bgMode === 2 && !hexToRgb(S.bgColor2)) err.push(T("Колір 2 фону має бути у форматі #RRGGBB."));
        S.foil = foilCheck.value; S.replace = replaceCheck.value; S.png = pngCheck.value;

        if (S.mode !== 1) {
            if (isNaN(S.tracking)) err.push(T("Трекінг має бути числом."));
            if (isNaN(S.gap) || S.gap < 0) err.push(T("Міжряддя має бути числом ≥ 0."));
            if (S.source === "lines" && !f) err.push(T("Оберіть шрифт."));
        }
        if (S.mode !== 0) {
            if (isNaN(S.thickness) || S.thickness < 3) err.push(T("Товщина рамки ≥ 3 pt."));
            if (isNaN(S.margin) || S.margin < 0) err.push(T("Відступ ≥ 0."));
            if ((S.corners === CORNER_ROUND || S.corners === CORNER_CHAMFER) && (isNaN(S.radius) || S.radius < 0)) {
                err.push(S.corners === CORNER_CHAMFER ? T("Скіс ≥ 0.") : T("Радіус ≥ 0."));
            }
            if (isCustom(S)) {
                if (isNaN(S.widthMM) || S.widthMM < 20 || S.widthMM > 5000) err.push(T("Ширина рамки: 20–5000 мм."));
                if (isNaN(S.heightMM) || S.heightMM < 20 || S.heightMM > 5000) err.push(T("Висота рамки: 20–5000 мм."));
                if (S.shape === 3 && (isNaN(S.sides) || S.sides < 3 || S.sides > 24)) err.push(T("Кількість сторін: 3–24."));
            }
        }
        return { S: S, errors: err };
    }

    function syncUI() {
        var m = modeList.selection ? modeList.selection.index : 2;
        tText.enabled = m !== 1;
        tFrame.enabled = m !== 0;
        var bySel = srcSel.value;
        linesPanel.enabled = !bySel;
        fontPanel.enabled = !bySel;
        gapInput.enabled = !bySel;
        var bm = bgModeList.selection ? bgModeList.selection.index : 0;
        bgAreaList.enabled = bgColors.enabled = bm > 0;
        bgC2.row.enabled = bm === 2;
        bgDirLabel.enabled = bgDirList.enabled = bm === 2;
        bgHint.text = bm === 0 ? T("Фон не створюється (прозорий).")
            : T("Фон кладеться в самий низ шару, під текст і рамку. «Всередині рамки» — за формою рамки (прямокутник, скошені кути, ромб, коло…).");
        var custom = sizeModeList.selection && sizeModeList.selection.index === 1;
        var shp = shapeList.selection ? shapeList.selection.index : 0;
        customPanel.enabled = custom;
        sidesLabel.enabled = sidesInput.enabled = custom && shp === 3;
        var isRect = !custom || shp === 0;
        // Заокруглені та скошені кути — лише для прямокутника.
        var ci = cornerList.selection ? cornerList.selection.index : 0;
        if (!isRect && (ci === CORNER_ROUND || ci === CORNER_CHAMFER)) { cornerList.selection = 0; ci = 0; }
        radiusInput.enabled = isRect && (ci === CORNER_ROUND || ci === CORNER_CHAMFER);
        radiusLabel.text = ci === CORNER_CHAMFER ? T("Скіс, pt:") : T("Радіус, pt:");
        cornersLabel.text = isRect ? T("Кути:") : (shp === 2 ? T("Елементи:") : T("Вершини:"));
        frameHint.text = !custom ? T("Рамка будується за розміром активної монтажної області.")
            : (shp === 2 ? T("Декоративні елементи стануть зверху, знизу, ліворуч і праворуч.")
            : (shp === 0 ? T("Рамка заданого розміру по центру монтажної області.")
            : T("Декоративні елементи стануть на вершини; «Заокруглені» і «Скошені» — лише для прямокутника.")));
    }
    modeList.onChange = syncUI;
    sizeModeList.onChange = syncUI;
    bgModeList.onChange = syncUI;
    bgPresetList.onChange = function () {
        if (!bgPresetList.selection || bgPresetList.selection.index === 0) return;
        var B = BG_PRESETS[bgPresetList.selection.index];
        bgC1.set(B[1]); bgC2.set(B[2]);
        if (bgModeList.selection.index === 0) bgModeList.selection = 2;
        bgPresetList.selection = 0;
        syncUI();
    };
    shapeList.onChange = function () {
        // Коло за замовчуванням — однакові ширина й висота.
        if (shapeList.selection && shapeList.selection.index === 2) {
            var w = parseFloat(widthInput.text);
            if (!isNaN(w)) heightInput.text = String(w);
        }
        syncUI();
    };
    cornerList.onChange = function () {
        var custom = sizeModeList.selection && sizeModeList.selection.index === 1;
        var shp = shapeList.selection ? shapeList.selection.index : 0;
        var ci = cornerList.selection ? cornerList.selection.index : 0;
        if (custom && shp !== 0 && (ci === CORNER_ROUND || ci === CORNER_CHAMFER)) {
            alert((ci === CORNER_ROUND ? T("Заокруглені") : T("Скошені")) + T(" кути доступні лише для прямокутника."));
            cornerList.selection = 0;
        }
        syncUI();
    };
    swapBtn.onClick = function () {
        var w = widthInput.text;
        widthInput.text = heightInput.text;
        heightInput.text = w;
    };
    formatList.onChange = function () {
        if (!formatList.selection || formatList.selection.index === 0) return;
        var F = FORMATS[formatList.selection.index];
        var landscape = parseFloat(widthInput.text) > parseFloat(heightInput.text);
        var w = F[1], h = F[2];
        if (landscape && w < h) { var tmp = w; w = h; h = tmp; }
        widthInput.text = String(w);
        heightInput.text = String(h);
        if (/^Коло/.test(F[0])) shapeList.selection = 2;
        formatList.selection = 0;
        syncUI();
    };
    srcLines.onClick = syncUI;
    srcSel.onClick = syncUI;

    // ---- Пресети ----
    var presetEntries = [];
    function fillPresets(selectName) {
        presetList.removeAll();
        presetEntries = [];
        presetList.add("item", T("— поточні налаштування —"));
        presetEntries.push(null);
        var i, pick = 0;
        for (i = 0; i < BUILTIN_PRESETS.length; i++) {
            presetList.add("item", T(BUILTIN_PRESETS[i].name));
            presetEntries.push({ name: BUILTIN_PRESETS[i].name, s: BUILTIN_PRESETS[i].s, builtin: true,
                                 custom: !!BUILTIN_PRESETS[i].custom });
            if (BUILTIN_PRESETS[i].name === selectName) pick = presetEntries.length - 1;
        }
        var userNames = [];
        for (var k in store.presets) if (store.presets.hasOwnProperty(k)) userNames.push(k);
        userNames.sort();
        if (userNames.length) presetList.add("separator");
        for (i = 0; i < userNames.length; i++) {
            presetList.add("item", "★ " + userNames[i]);
            presetEntries.push({ name: userNames[i], s: store.presets[userNames[i]], builtin: false });
            if (userNames[i] === selectName) pick = presetList.items.length - 1;
        }
        presetList.selection = pick;
    }

    function entryForSelection() {
        if (!presetList.selection) return null;
        // Роздільник займає позицію в items, але не в presetEntries.
        var idx = presetList.selection.index, seen = -1;
        for (var i = 0; i <= idx; i++) if (presetList.items[i].type !== "separator") seen++;
        return presetEntries[seen] || null;
    }

    var suppressPreset = false;
    presetList.onChange = function () {
        if (suppressPreset) return;
        var e = entryForSelection();
        delPresetBtn.enabled = !!(e && !e.builtin);
        if (!e) return;
        var cur = readUI().S;
        // Пресет не змінює джерело тексту і параметри виводу.
        var S = merge(cur, e.s);
        S.source = cur.source; S.png = cur.png; S.replace = cur.replace;
        if (e.builtin && !e.s.font) S.font = cur.font;
        if (e.custom && S.mode === 0) S.mode = 2;   // рамка має бути увімкнена
        setUI(S);
        if (e.custom) tabs.selection = tFrame;
    };

    savePresetBtn.onClick = function () {
        var name = prompt(T("Назва пресету:"), T("Мій пресет"));
        if (!name) return;
        name = name.replace(/^\s+|\s+$/g, "");
        if (!name) return;
        var r = readUI().S;
        delete r.source; delete r.png; delete r.replace;
        store.presets[name] = r;
        saveStore(store);
        suppressPreset = true;
        fillPresets(name);
        suppressPreset = false;
        delPresetBtn.enabled = true;
    };

    delPresetBtn.onClick = function () {
        var e = entryForSelection();
        if (!e || e.builtin) return;
        if (!confirm(T("Видалити пресет «") + e.name + "»?")) return;
        delete store.presets[e.name];
        saveStore(store);
        suppressPreset = true;
        fillPresets();
        suppressPreset = false;
        delPresetBtn.enabled = false;
    };

    // ---- Створення ----
    var sessionItems = [];
    var firstRun = true;

    function doApply() {
        var r = readUI();
        if (r.errors.length) { alert(r.errors.join("\n")); return false; }
        var S = r.S;
        if (S.mode !== 1 && S.source === "selection" && !selFrames.length) {
            alert(T("Немає виділеного тексту."));
            return false;
        }
        try {
            removeItems(sessionItems);
            sessionItems = [];
            prepareTarget();
            if (firstRun && S.replace) removeTagged();
            firstRun = false;
            sessionItems = runJob(S, selFrames);
            store.last = S;
            saveStore(store);
            return true;
        } catch (err) {
            writeErrorLog(err, S);
            alert(T("Помилка під час генерації:\n") + err + (err.line ? T(" (рядок ") + err.line + ")" : ""));
            return false;
        }
    }

    applyBtn.onClick = function () { doApply(); };

    createBtn.onClick = function () {
        if (!doApply()) return;
        var S = readUI().S;
        if (S.png) {
            var target = File.saveDialog(T("Зберегти PNG із прозорим фоном"), "*.png");
            if (target) {
                if (!/\.png$/i.test(target.name)) target = new File(target.fsName + ".png");
                var opts = new ExportOptionsPNG24();
                opts.antiAliasing = true;
                opts.transparency = true;
                opts.artBoardClipping = true;
                opts.horizontalScale = 416.6667;
                opts.verticalScale = 416.6667;
                try { doc.exportFile(target, ExportType.PNG24, opts); }
                catch (e) { alert(T("Не вдалося експортувати PNG:\n") + e); }
            }
        }
        win.close();
    };

    closeBtn.onClick = function () { win.close(); };

    // ---- Старт ----
    fillPresets();
    delPresetBtn.enabled = false;
    var initial = store.last ? merge(DEFAULTS, store.last) : clone(DEFAULTS);
    if (selFrames.length) initial.source = "selection";
    else if (initial.source === "selection") initial.source = "lines";
    setUI(initial);

    // Тест інтерфейсу без показу вікна.
    if ($.global.MSG_UITEST) {
        var log = [];
        var tabNames = [];
        for (var tbi = 0; tbi < tabs.children.length; tbi++) tabNames.push(tabs.children[tbi].text);
        log.push("lang=" + LANG + " tabs=" + tabNames.join("/") + " metal=" + metalList.items[6].text +
                 " corners=" + cornerList.items[5].text + " apply=" + applyBtn.text + " bg=" + bgModeList.items[2].text +
                 " preset=" + presetList.items[1].text + " langList=" + langList.selection.text);
        log.push("fonts=" + familyNames.length + " font=" + (selectedFont() ? selectedFont().name : "none"));
        for (var pt = 1; pt < presetList.items.length; pt++) {
            if (presetList.items[pt].type === "separator") continue;
            presetList.selection = pt;
            var rr = readUI();
            log.push(presetList.items[pt].text + ": metal=" + METALS[rr.S.metal].name + " corners=" + CORNERS[rr.S.corners] +
                     " line1=" + rr.S.lines[0].text + " err=" + rr.errors.length);
        }
        // Пресет "Власний" + форма/формат
        for (var pc = 0; pc < presetList.items.length; pc++) {
            if (/^(Власний|Custom)/.test(presetList.items[pc].text)) { presetList.selection = pc; break; }
        }
        var rc = readUI().S;
        log.push("Власний: frameSize=" + rc.frameSize + " tab=" + tabs.selection.text + " customPanel=" + customPanel.enabled);
        shapeList.selection = 2; shapeList.onChange();
        log.push("коло: " + widthInput.text + "x" + heightInput.text + " sidesEnabled=" + sidesInput.enabled + " label=" + cornersLabel.text);
        shapeList.selection = 3; shapeList.onChange();
        log.push("полігон: sidesEnabled=" + sidesInput.enabled);
        widthInput.text = "300"; heightInput.text = "200";
        formatList.selection = 3; formatList.onChange();
        log.push("A5 (альбомна): " + widthInput.text + "x" + heightInput.text);
        swapBtn.onClick();
        log.push("⇄: " + widthInput.text + "x" + heightInput.text + " err=" + readUI().errors.length);
        // Фон і скошені кути
        bgModeList.selection = 0; syncUI();
        log.push("фон вимк.: colorsEnabled=" + bgColors.enabled);
        bgPresetList.selection = 2; bgPresetList.onChange();
        var rb = readUI().S;
        log.push("пресет фону: mode=" + BG_MODES[rb.bgMode] + " " + rb.bgColor1 + "→" + rb.bgColor2 + " c2Enabled=" + bgC2.row.enabled);
        bgC1.hex.text = "#abc"; log.push("невірний hex -> err=" + readUI().errors.length);
        bgC1.set("#112233");
        sizeModeList.selection = 0; cornerList.selection = 5; cornerList.onChange();
        log.push("скошені: radiusEnabled=" + radiusInput.enabled + " label=" + radiusLabel.text);
        sizeModeList.selection = 1; shapeList.selection = 2; shapeList.onChange(); cornerList.selection = 5; syncUI();
        log.push("скошені на колі -> corners=" + CORNERS[cornerList.selection.index]);
        fontSearch.text = "georgia"; fontSearch.onChanging();
        log.push("search georgia -> " + fontCount.text + " / " + (selectedFont() ? selectedFont().name : "none"));
        $.global.MSG_RESULT = log.join(" | ");
        return;
    }

    win.center();
    win.show();
    if (relaunch) {
        try { $.evalFile(new File($.fileName)); } catch (eR) { alert(eR); }
    }
})();
