/*
  Metal Style Generator — мова панелі. Основна — українська, ключі словника —
  український текст. Назви металів, форм, пресетів тощо перекладає рушій.
*/
(function (global) {
    "use strict";

    var LS_LANG = "msg.lang";
    var lang = "uk";
    try { lang = localStorage.getItem(LS_LANG) === "en" ? "en" : "uk"; } catch (e) {}

    var EN = {
        // Розмітка
        "Метал": "Metal",
        "Пресет:": "Preset:",
        "Метал:": "Metal:",
        "Створити:": "Create:",
        "Текст": "Text",
        "Рамку": "Frame",
        "Обидва": "Both",
        "Джерело:": "Source:",
        "Рядки": "Lines",
        "Виділений текст": "Selected text",
        "Рядки тексту": "Text lines",
        "Додати рядок": "Add line",
        "Додати рядок (до 10)": "Add a line (up to 10)",
        "Видалити рядок": "Remove line",
        "Шрифт:": "Font:",
        "Пошук: times, georgia…": "Search: times, georgia…",
        "Родина:": "Family:",
        "Накреслення:": "Style:",
        "Трекінг:": "Tracking:",
        "Міжряддя:": "Line gap:",
        "Об'єм:": "Depth:",
        "Фаска": "Bevel",
        "Відблиски": "Glints",
        "Світіння": "Glow",
        "Автокернінг": "Auto-kerning",
        "Зберегти редагований текст": "Keep editable text",
        "Рамка": "Frame",
        "Розмір:": "Size:",
        "За монтажною областю": "Fit to artboard",
        "Власний": "Custom",
        "Форма:": "Shape:",
        "Сторін:": "Sides:",
        "Ширина, мм:": "Width, mm:",
        "Висота:": "Height:",
        "Формат:": "Format:",
        "Поміняти ширину й висоту": "Swap width and height",
        "Підігнати монтажну область під рамку": "Fit the artboard to the frame",
        "Товщина:": "Thickness:",
        "Відступ:": "Margin:",
        "Кути:": "Corners:",
        "Радіус, pt:": "Radius, pt:",
        "Скіс, pt:": "Chamfer, pt:",
        "Подвійний контур": "Double keyline",
        "Фон": "Background",
        "Фон:": "Background:",
        "Область:": "Area:",
        "Колір 1:": "Colour 1:",
        "Колір 2:": "Colour 2:",
        "Напрямок:": "Direction:",
        "Готові:": "Ready:",
        "Друк і вивід": "Print & output",
        "Шар під фольгу (плашка «Foil»)": "Foil layer («Foil» spot colour)",
        "Замінювати попередній результат": "Replace the previous result",
        "Перегляд": "Preview",
        "Автоматично перебудовувати після кожної зміни": "Rebuild automatically after every change",
        "Очистити": "Clear",
        "Видалити згенеровані об'єкти з документа": "Remove generated objects from the document",
        "Експортувати монтажну область у PNG 300 dpi": "Export the artboard to a 300 dpi PNG",
        "Застосувати": "Apply",
        "Зберегти поточні налаштування як пресет": "Save the current settings as a preset",
        "Видалити вибраний власний пресет": "Delete the selected custom preset",
        "Мова / Language": "Language / Мова",
        // Повідомлення
        "— поточні налаштування —": "— current settings —",
        "Мої пресети": "My presets",
        "Скасувати": "Cancel",
        "Зберегти": "Save",
        "Замінити": "Replace",
        "Видалити": "Delete",
        "Зберегти пресет": "Save preset",
        "Видалити пресет": "Delete preset",
        "» уже існує. Замінити?": "» already exists. Replace it?",
        "Мій пресет": "My preset",
        "Назва пресету:": "Preset name:",
        "Пресет «": "Preset «",
        "» збережено.": "» saved.",
        "Видалити пресет «": "Delete preset «",
        "Виділений текст (": "Selected text (",
        "Елементи:": "Ornaments:",
        "Вершини:": "Vertices:",
        "Рамка за розміром активної монтажної області.": "The frame follows the size of the active artboard.",
        "Елементи — зверху, знизу, ліворуч і праворуч.": "Ornaments at the top, bottom, left and right.",
        "Рамка заданого розміру по центру монтажної області.": "A frame of the given size, centred on the artboard.",
        "Елементи — на вершинах.": "Ornaments on the vertices.",
        "Немає відкритого документа.": "No document is open.",
        "Документ: ": "Document: ",
        "CMYK (кольори конвертуються для друку)": "CMYK (colours are converted for print)",
        "Розмір рядка ": "Size of line ",
        "Трекінг має бути числом.": "Tracking must be a number.",
        "Міжряддя ≥ 0.": "Line gap ≥ 0.",
        "Товщина рамки ≥ 3 pt.": "Frame thickness ≥ 3 pt.",
        "Відступ ≥ 0.": "Margin ≥ 0.",
        "Радіус / скіс ≥ 0.": "Radius / chamfer ≥ 0.",
        "Ширина: 20–5000 мм.": "Width: 20–5000 mm.",
        "Висота: 20–5000 мм.": "Height: 20–5000 mm.",
        "Сторін: 3–24.": "Sides: 3–24.",
        "Колір 1 фону: формат #RRGGBB.": "Background colour 1: format #RRGGBB.",
        "Колір 2 фону: формат #RRGGBB.": "Background colour 2: format #RRGGBB.",
        "Колір має бути у форматі #RRGGBB.": "The colour must be #RRGGBB.",
        "Нічого не знайдено": "Nothing found",
        "Генерую…": "Generating…",
        "Готово": "Done",
        " за ": " in ",
        " с": " s",
        "Помилка: ": "Error: ",
        "Видалено об'єктів: ": "Objects removed: ",
        "PNG збережено: ": "PNG saved: ",
        "Готово до роботи.": "Ready.",
        "Демо-режим: панель відкрита поза Illustrator.": "Demo mode: the panel is open outside Illustrator.",
        "Завантаження…": "Loading…",
        "Не вдалося запустити рушій: ": "Could not start the engine: ",
        // Демо-дані (поза Illustrator)
        "Класичне золото": "Classic gold", "Яскраве золото": "Bright gold", "Шампань": "Champagne",
        "Античне золото": "Antique gold", "Рожеве золото": "Rose gold", "Срібло": "Silver",
        "Хром": "Chrome", "Бронза": "Bronze",
        "Прямі": "Square", "Заокруглені": "Rounded", "Ромби": "Diamonds", "Розетки": "Rosettes",
        "Квадрати": "Squares", "Скошені": "Chamfered",
        "Прямокутник": "Rectangle", "Ромб": "Rhombus", "Коло / овал": "Circle / oval", "Багатокутник": "Polygon",
        "— швидкий вибір —": "— quick format —", "A4 — 210 × 297 мм": "A4 — 210 × 297 mm", "Коло 150 мм": "Circle 150 mm",
        "Без фону": "No background", "Колір": "Colour", "Градієнт": "Gradient",
        "Всередині рамки": "Inside the frame", "Вся монтажна область": "Whole artboard",
        "Згори вниз": "Top to bottom", "Зліва направо": "Left to right", "По діагоналі": "Diagonal",
        "Радіальний (від центру)": "Radial (from centre)",
        "— готові кольори —": "— ready colours —", "Королівський пурпур": "Royal purple", "Бордо": "Burgundy",
        "Диплом A4": "Diploma A4", "Власний (форма й розмір рамки)": "Custom (frame shape and size)"
    };

    function t(s) { return lang === "en" && Object.prototype.hasOwnProperty.call(EN, s) ? EN[s] : s; }

    function tArr(arr) {
        return arr.map(function (x) {
            if (Array.isArray(x)) { var r = x.slice(); r[0] = t(r[0]); return r; }
            if (x && typeof x === "object" && x.name) { var o = Object.assign({}, x); o.name = t(x.name); return o; }
            return t(x);
        });
    }

    // Переклад статичної розмітки: тексти й атрибути title / placeholder / aria-label.
    function translateDOM(root) {
        if (lang === "uk") return;
        var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false), n;
        while ((n = walker.nextNode())) {
            var raw = n.nodeValue, key = raw.trim();
            if (key && Object.prototype.hasOwnProperty.call(EN, key)) n.nodeValue = raw.replace(key, EN[key]);
        }
        Array.prototype.forEach.call(root.querySelectorAll("[title],[placeholder],[aria-label]"), function (el) {
            ["title", "placeholder", "aria-label"].forEach(function (a) {
                var v = el.getAttribute(a);
                if (v && Object.prototype.hasOwnProperty.call(EN, v)) el.setAttribute(a, EN[v]);
            });
        });
    }

    function setLang(l) {
        try { localStorage.setItem(LS_LANG, l === "en" ? "en" : "uk"); } catch (e) {}
    }

    global.I18N = { lang: lang, t: t, tArr: tArr, translateDOM: translateDOM, setLang: setLang };
})(window);
