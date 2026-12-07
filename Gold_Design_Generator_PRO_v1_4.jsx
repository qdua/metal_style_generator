#target illustrator
/*
  GOLD DESIGN GENERATOR PRO
  Adobe Illustrator ExtendScript (.jsx)
  Editable vector gold typography and A4 frames.
  Run: File > Scripts > Other Script...
*/

(function () {
    if (app.documents.length === 0) {
        alert("Відкрийте або створіть документ Illustrator перед запуском скрипту.");
        return;
    }

    var doc = app.activeDocument;

    function rgb(r, g, b) {
        var c = new RGBColor();
        c.red = r; c.green = g; c.blue = b;
        return c;
    }

    function getOrCreateGradient(name, colors, angle) {
        var g;
        try {
            g = doc.gradients.getByName(name);
        } catch (e) {
            g = doc.gradients.add();
            g.name = name;
            g.type = GradientType.LINEAR;

            var i;
            // Some Illustrator documents/versions expose a new gradient with
            // zero stops. Create the first stop before indexing the collection.
            if (g.gradientStops.length === 0) {
                g.gradientStops.add();
            }

            // Reuse available stops and append only the missing ones.
            for (i = 0; i < colors.length; i++) {
                var stop;
                if (i < g.gradientStops.length) {
                    stop = g.gradientStops[i];
                } else {
                    stop = g.gradientStops.add();
                }
                stop.rampPoint = colors[i][0];
                stop.midPoint = 50;
                stop.color = rgb(colors[i][1], colors[i][2], colors[i][3]);
            }

            // Remove surplus stops after the palette has been applied.
            while (g.gradientStops.length > colors.length) {
                g.gradientStops[g.gradientStops.length - 1].remove();
            }
        }
        var gc = new GradientColor();
        gc.gradient = g;
        gc.angle = angle;
        return gc;
    }

    var PALETTES = [
        {
            name: "Класичне золото",
            main: [[0,54,25,3],[10,125,63,5],[23,255,218,80],[38,174,91,5],[52,255,239,151],[66,191,112,8],[82,255,205,48],[100,69,31,3]],
            edge: [[0,35,15,2],[35,116,58,5],[65,55,24,2],[100,145,82,12]],
            highlight: [255,235,155],
            shadow: [55,25,3]
        },
        {
            name: "Шампань",
            main: [[0,91,59,25],[18,179,135,65],[34,255,239,190],[50,194,146,72],[68,255,248,213],[84,206,161,88],[100,91,59,25]],
            edge: [[0,59,37,15],[45,139,98,39],[100,78,48,17]],
            highlight: [255,249,216],
            shadow: [72,47,20]
        },
        {
            name: "Античне золото",
            main: [[0,48,25,5],[15,119,75,15],[32,222,171,50],[48,133,80,13],[65,238,194,84],[82,155,99,18],[100,53,29,5]],
            edge: [[0,30,14,3],[50,105,60,8],[100,49,24,3]],
            highlight: [245,211,128],
            shadow: [43,24,5]
        },
        {
            name: "Яскраве золото",
            main: [[0,103,52,0],[12,207,129,0],[27,255,236,91],[42,222,146,0],[56,255,250,184],[70,222,151,0],[87,255,213,55],[100,104,48,0]],
            edge: [[0,53,25,0],[40,155,79,0],[70,77,34,0],[100,184,105,0]],
            highlight: [255,250,194],
            shadow: [72,31,0]
        }
    ];

    function paletteGradient(palette, edge, angle) {
        return getOrCreateGradient(
            "GDPRO - " + palette.name + (edge ? " - Edge" : " - Metal"),
            edge ? palette.edge : palette.main,
            angle
        );
    }

    function artboardInfo() {
        var r = doc.artboards[doc.artboards.getActiveArtboardIndex()].artboardRect;
        return {
            left: r[0], top: r[1], right: r[2], bottom: r[3],
            width: r[2] - r[0], height: r[1] - r[3],
            cx: (r[0] + r[2]) / 2, cy: (r[1] + r[3]) / 2
        };
    }

    function addRect(parent, top, left, width, height, fill, name) {
        // Create at document level so Illustrator does not interpret the
        // coordinates relative to a newly-created GroupItem.
        var p = doc.pathItems.rectangle(top, left, width, height);
        p.filled = true;
        p.fillColor = fill;
        p.stroked = false;
        p.name = name;
        if (parent && parent.typename === "GroupItem") {
            p.move(parent, ElementPlacement.PLACEATEND);
        }
        return p;
    }

    function addLine(parent, top, left, width, height, color, name) {
        return addRect(parent, top, left, width, height, color, name);
    }

    function makeFrame(orientation, margin, thickness, palette, detailLevel) {
        // Use document coordinates consistently. This prevents offsets when
        // the Illustrator document uses a custom artboard ruler origin.
        var oldCoordinateSystem = app.coordinateSystem;
        app.coordinateSystem = CoordinateSystem.DOCUMENTCOORDINATESYSTEM;

        try {
            var a = artboardInfo();

            // Fit the frame to the actual active artboard, not a hard-coded
            // A4 rectangle. This keeps it aligned even if the artboard origin
            // or document setup differs.
            var x = a.left + margin;
            var y = a.top - margin;
            var w = a.width - margin * 2;
            var h = a.height - margin * 2;
            var t = thickness;

            if (margin < 0 || w <= t * 2 || h <= t * 2) {
                throw new Error("Недопустимі параметри рамки. Зменште відступ або товщину.");
            }
            if (t < 4 || t > Math.min(w, h) / 8) {
                throw new Error("Товщина рамки має бути від 4 pt і не перевищувати 1/8 коротшої сторони.");
            }

            var group = doc.activeLayer.groupItems.add();
            group.name = "GOLD FRAME PRO 1.4 - A4";

            // Metallic construction: dark bronze substrate + reflective
            // multi-stop gold face + narrow specular and shadow bevels.
            var bronze = rgb(55, 27, 4);
            var darkGold = rgb(112, 62, 7);
            var brightGold = rgb(255, 229, 139);
            var specular = rgb(255, 249, 211);
            var innerShadow = rgb(77, 39, 4);

            function rect(top, left, width, height, color, name) {
                return addRect(group, top, left, width, height, color, name);
            }

            function frameMetalGradient(angle) {
                var stops = [
                    [0, 65, 31, 3],
                    [9, 133, 76, 8],
                    [20, 232, 166, 38],
                    [31, 255, 238, 133],
                    [39, 185, 111, 14],
                    [51, 255, 248, 190],
                    [60, 206, 137, 22],
                    [73, 255, 218, 91],
                    [86, 145, 78, 8],
                    [100, 58, 27, 2]
                ];
                return getOrCreateGradient(
                    "GDPRO - Frame Reflective Gold " + angle,
                    stops,
                    angle
                );
            }

            var horizontalMetal = frameMetalGradient(90);
            var verticalMetal = frameMetalGradient(0);

            function horizontalRail(left, top, width, height, isTop, label) {
                rect(top, left, width, height, bronze, label + " - dark bronze substrate");

                var bevel = Math.max(0.8, t * 0.075);
                var faceTop = top - bevel;
                var faceLeft = left + bevel;
                var faceWidth = width - bevel * 2;
                var faceHeight = height - bevel * 2;

                rect(faceTop, faceLeft, faceWidth, faceHeight,
                     horizontalMetal, label + " - reflective gold metal");

                var outerLine = Math.max(0.55, t * 0.045);
                var innerLine = Math.max(0.6, t * 0.05);

                // The top rail catches a bright light on its upper bevel;
                // the lower edge falls into a darker bronze reflection.
                if (isTop) {
                    rect(top - outerLine, left + bevel, faceWidth, outerLine,
                         specular, label + " - polished upper glint");
                    rect(top - height + bevel, left + bevel, faceWidth, innerLine,
                         innerShadow, label + " - inner bevel shadow");
                    rect(top - bevel - outerLine * 1.7, left + bevel,
                         faceWidth, Math.max(0.35, outerLine * 0.42),
                         brightGold, label + " - fine gold highlight");
                } else {
                    rect(top - height + bevel, left + bevel, faceWidth, innerLine,
                         innerShadow, label + " - lower shadow bevel");
                    rect(top - bevel - outerLine, left + bevel,
                         faceWidth, outerLine, brightGold,
                         label + " - lower reflected glint");
                }
            }

            function verticalRail(left, top, width, height, isLeft, label) {
                rect(top, left, width, height, bronze, label + " - dark bronze substrate");

                var bevel = Math.max(0.8, t * 0.075);
                var faceTop = top - bevel;
                var faceLeft = left + bevel;
                var faceWidth = width - bevel * 2;
                var faceHeight = height - bevel * 2;

                rect(faceTop, faceLeft, faceWidth, faceHeight,
                     verticalMetal, label + " - reflective gold metal");

                var outerLine = Math.max(0.55, t * 0.045);
                var innerLine = Math.max(0.6, t * 0.05);

                if (isLeft) {
                    rect(top - bevel, left + bevel, outerLine, faceHeight,
                         specular, label + " - polished outer glint");
                    rect(top - bevel, left + width - bevel - innerLine,
                         innerLine, faceHeight, innerShadow,
                         label + " - inner bevel shadow");
                    rect(top - bevel, left + bevel + outerLine * 1.7,
                         Math.max(0.35, outerLine * 0.42), faceHeight,
                         brightGold, label + " - fine gold highlight");
                } else {
                    rect(top - bevel, left + bevel, innerLine, faceHeight,
                         innerShadow, label + " - inner shadow bevel");
                    rect(top - bevel, left + width - bevel - outerLine,
                         outerLine, faceHeight, brightGold,
                         label + " - outer reflected glint");
                }
            }

            // Four connected rails. Their outer bounds are exactly the active
            // artboard bounds minus the requested margin.
            horizontalRail(x, y, w, t, true, "Top rail");
            horizontalRail(x, y - h + t, w, t, false, "Bottom rail");
            verticalRail(x, y - t, t, h - 2 * t, true, "Left rail");
            verticalRail(x + w - t, y - t, t, h - 2 * t, false, "Right rail");

            // Fine inner keyline, inset from the opening. This adds a crisp
            // premium finish without cluttering the frame.
            if (detailLevel >= 2) {
                var k = Math.max(0.45, t * 0.035);
                var ix = x + t + k * 1.8;
                var iy = y - t - k * 1.8;
                var iw = w - 2 * (t + k * 1.8);
                var ih = h - 2 * (t + k * 1.8);
                var keyline = rgb(238, 190, 77);

                rect(iy, ix, iw, k, keyline, "Inner keyline - top");
                rect(iy - ih + k, ix, iw, k, darkGold, "Inner keyline - bottom");
                rect(iy, ix, k, ih, keyline, "Inner keyline - left");
                rect(iy, ix + iw - k, k, ih, darkGold, "Inner keyline - right");
            }

            // Final alignment pass: compare the generated group's actual
            // bounds with the intended active-artboard bounds and translate
            // the complete group as one object. No manual ruler-origin guess.
            var actual = group.geometricBounds; // [left, top, right, bottom]
            var targetLeft = x;
            var targetTop = y;
            var dx = targetLeft - actual[0];
            var dy = targetTop - actual[1];
            if (Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01) {
                group.translate(dx, dy);
            }

            // Validate the final bounds and fail clearly rather than silently
            // leaving a visibly misplaced frame.
            var finalBounds = group.geometricBounds;
            var tolerance = 1.5;
            if (Math.abs(finalBounds[0] - targetLeft) > tolerance ||
                Math.abs(finalBounds[1] - targetTop) > tolerance ||
                Math.abs(finalBounds[2] - (x + w)) > tolerance ||
                Math.abs(finalBounds[3] - (y - h)) > tolerance) {
                throw new Error(
                    "Illustrator не зміг точно вирівняти рамку. " +
                    "Межі монтажної області: " + a.left + ", " + a.top +
                    ", " + a.right + ", " + a.bottom +
                    ". Фактичні межі рамки: " + finalBounds.join(", ")
                );
            }

            return group;
        } finally {
            app.coordinateSystem = oldCoordinateSystem;
        }
    }

    function resolveFont(fontName) {
        try {
            return app.textFonts.getByName(fontName);
        } catch (e) {
            var fallbacks = ["TimesNewRomanPS-BoldMT", "Georgia-Bold", "Arial-BoldMT"];
            for (var i = 0; i < fallbacks.length; i++) {
                try { return app.textFonts.getByName(fallbacks[i]); } catch (e2) {}
            }
            throw new Error("Шрифт не знайдено. Введіть PostScript-назву встановленого шрифту.");
        }
    }

    function setTextAppearance(tf, contents, font, size, tracking, fill, stroke, strokeWeight) {
        tf.kind = TextType.POINT;
        tf.contents = contents;
        var ca = tf.textRange.characterAttributes;
        ca.textFont = font;
        ca.size = size;
        ca.tracking = tracking;
        ca.fillColor = fill;
        ca.strokeColor = stroke;
        ca.strokeWeight = strokeWeight;
        try { tf.textRange.paragraphAttributes.justification = Justification.CENTER; } catch (e) {}
    }

    function createTextLayer(group, contents, x, baseline, font, size, tracking, fill, stroke, sw, dx, dy, layerName) {
        var tf = group.textFrames.add();
        setTextAppearance(tf, contents, font, size, tracking, fill, stroke, sw);
        tf.position = [x + dx, baseline + dy];

        // Correct centring from actual visible bounds, not approximate character width.
        var b = tf.visibleBounds;
        var currentCenter = (b[0] + b[2]) / 2;
        tf.translate(x - currentCenter, 0);
        tf.name = layerName;
        return tf;
    }

    function makeGoldText(textTop, textBottom, size, fontName, gap, tracking, depth, palette, bevel) {
        var a = artboardInfo();
        var group = doc.activeLayer.groupItems.add();
        group.name = "GOLD TYPOGRAPHY PRO - " + textTop + " / " + textBottom;

        var font = resolveFont(fontName);
        var frontFill = paletteGradient(palette, false, 90);
        var edgeFill = paletteGradient(palette, true, 90);
        var outline = rgb(palette.shadow[0], palette.shadow[1], palette.shadow[2]);
        var highlight = rgb(palette.highlight[0], palette.highlight[1], palette.highlight[2]);

        var topBaseline = a.cy + gap / 2 + size * 0.35;
        var bottomBaseline = a.cy - gap / 2 - size * 0.75;
        var stroke = Math.max(0.55, size * (bevel ? 0.018 : 0.009));

        function buildLine(text, baseline, label) {
            if (!text || text.length === 0) return;

            // Build extrusion first so the live metallic face stays on top.
            for (var i = depth; i >= 1; i--) {
                var factor = i / Math.max(1, depth);
                createTextLayer(
                    group, text, a.cx, baseline, font, size, tracking,
                    edgeFill, outline, stroke * 1.35,
                    factor * size * 0.012,
                    -factor * size * 0.018,
                    label + " - extrusion " + i
                );
            }

            if (bevel) {
                createTextLayer(
                    group, text, a.cx, baseline, font, size, tracking,
                    edgeFill, outline, stroke * 1.8,
                    0, -size * 0.008,
                    label + " - bevel shadow"
                );
            }

            createTextLayer(
                group, text, a.cx, baseline, font, size, tracking,
                frontFill, outline, stroke,
                0, 0,
                label + " - editable gold face"
            );

            // Narrow highlight stroke overlay, intentionally subtle.
            if (bevel) {
                var top = createTextLayer(
                    group, text, a.cx, baseline, font, size, tracking,
                    frontFill, highlight, Math.max(0.25, stroke * 0.22),
                    -size * 0.003, size * 0.006,
                    label + " - highlight edge"
                );
                try { top.opacity = 38; } catch (e) {}
            }
        }

        buildLine(textTop, topBaseline, "Top line");
        buildLine(textBottom, bottomBaseline, "Bottom line");
        return group;
    }

    // ---------- UI ----------
    var win = new Window("dialog", "Gold Design Generator PRO 1.4");
    win.orientation = "column";
    win.alignChildren = "fill";
    win.spacing = 9;
    win.margins = 16;

    var modePanel = win.add("panel", undefined, "Генерація");
    modePanel.orientation = "row";
    modePanel.alignChildren = "center";
    modePanel.margins = 10;
    modePanel.add("statictext", undefined, "Об'єкт:");
    var mode = modePanel.add("dropdownlist", undefined, [
        "Золотистий текст",
        "Золота рамка A4",
        "Текст + рамка A4"
    ]);
    mode.selection = 0;
    mode.preferredSize.width = 210;

    var textPanel = win.add("panel", undefined, "Золотиста типографіка");
    textPanel.orientation = "column";
    textPanel.alignChildren = "fill";
    textPanel.margins = 10;

    function addInputRow(parent, label, value, chars) {
        var g = parent.add("group");
        g.orientation = "row";
        g.add("statictext", undefined, label);
        var field = g.add("edittext", undefined, value);
        field.characters = chars || 18;
        return field;
    }

    var textTop = addInputRow(textPanel, "Верхній рядок:", "ДИПЛОМ", 22);
    var textBottom = addInputRow(textPanel, "Нижній рядок:", "DIPLOM", 22);

    var textRow = textPanel.add("group");
    textRow.add("statictext", undefined, "Шрифт (PostScript):");
    var fontInput = textRow.add("edittext", undefined, "TimesNewRomanPS-BoldMT");
    fontInput.characters = 24;

    var textRow2 = textPanel.add("group");
    textRow2.add("statictext", undefined, "Розмір, pt:");
    var sizeInput = textRow2.add("edittext", undefined, "100");
    sizeInput.characters = 6;
    textRow2.add("statictext", undefined, "Трекінг:");
    var trackingInput = textRow2.add("edittext", undefined, "0");
    trackingInput.characters = 6;
    textRow2.add("statictext", undefined, "Міжряддя:");
    var gapInput = textRow2.add("edittext", undefined, "35");
    gapInput.characters = 6;

    var effectRow = textPanel.add("group");
    effectRow.add("statictext", undefined, "Глибина 3D:");
    var depthInput = effectRow.add("dropdownlist", undefined, ["2","4","6","8","10"]);
    depthInput.selection = 2;
    effectRow.add("statictext", undefined, "Фаска:");
    var bevelCheck = effectRow.add("checkbox", undefined, "Увімкнена");
    bevelCheck.value = true;

    var framePanel = win.add("panel", undefined, "Золота рамка");
    framePanel.orientation = "column";
    framePanel.alignChildren = "fill";
    framePanel.margins = 10;

    var frameRow = framePanel.add("group");
    frameRow.add("statictext", undefined, "Орієнтація монтажної області:");
    var orientation = frameRow.add("dropdownlist", undefined, ["За монтажною областю"]);
    orientation.selection = 0;
    frameRow.add("statictext", undefined, "Деталізація:");
    var detail = frameRow.add("dropdownlist", undefined, ["Стандартна", "Подвійний контур"]);
    detail.selection = 1;

    var frameRow2 = framePanel.add("group");
    frameRow2.add("statictext", undefined, "Товщина, pt:");
    var thicknessInput = frameRow2.add("edittext", undefined, "14");
    thicknessInput.characters = 6;
    frameRow2.add("statictext", undefined, "Відступ, pt:");
    var marginInput = frameRow2.add("edittext", undefined, "12");
    marginInput.characters = 6;

    var stylePanel = win.add("panel", undefined, "Металевий стиль");
    stylePanel.orientation = "row";
    stylePanel.alignChildren = "center";
    stylePanel.margins = 10;
    stylePanel.add("statictext", undefined, "Палітра:");
    var paletteList = stylePanel.add("dropdownlist", undefined, [
        "Класичне золото",
        "Шампань",
        "Античне золото",
        "Яскраве золото"
    ]);
    paletteList.selection = 0;
    paletteList.preferredSize.width = 190;

    var exportPanel = win.add("panel", undefined, "Після створення");
    exportPanel.orientation = "row";
    exportPanel.alignChildren = "center";
    exportPanel.margins = 10;
    var pngCheck = exportPanel.add("checkbox", undefined, "Експортувати PNG із прозорістю");
    pngCheck.value = false;
    var outlineCheck = exportPanel.add("checkbox", undefined, "Перетворити текст у криві");
    outlineCheck.value = false;

    var note = win.add("statictext", undefined,
        "Створює згруповані векторні об'єкти на активному монтажному полі. Текст можна залишити редагованим.");
    note.characters = 88;

    var buttons = win.add("group");
    buttons.alignment = "right";
    buttons.add("button", undefined, "Скасувати", {name:"cancel"});
    var createBtn = buttons.add("button", undefined, "Створити PRO", {name:"ok"});

    mode.onChange = function () {
        var showText = mode.selection.index !== 1;
        var showFrame = mode.selection.index !== 0;
        textPanel.enabled = showText;
        framePanel.enabled = showFrame;
    };

    createBtn.onClick = function () {
        var size = parseFloat(sizeInput.text);
        var tracking = parseFloat(trackingInput.text);
        var gap = parseFloat(gapInput.text);
        var depth = parseInt(depthInput.selection.text, 10);
        var thickness = parseFloat(thicknessInput.text);
        var margin = parseFloat(marginInput.text);

        if (isNaN(size) || size < 6 || size > 1000 ||
            isNaN(tracking) || isNaN(gap) || gap < 0 ||
            isNaN(depth) || isNaN(thickness) || thickness < 3 ||
            isNaN(margin) || margin < 0) {
            alert("Перевірте параметри. Розмір тексту: 6–1000 pt; міжряддя, відступ і товщина рамки мають бути коректними числами.");
            return;
        }

        if (!paletteList.selection || !mode.selection || !depthInput.selection ||
            !orientation.selection || !detail.selection) {
            alert("Оберіть усі параметри у списках.");
            return;
        }

        var paletteIndex = paletteList.selection.index;
        if (paletteIndex < 0 || paletteIndex >= PALETTES.length) {
            alert("Не вдалося визначити вибрану палітру золота.");
            return;
        }

        var palette = PALETTES[paletteIndex];
        var created = [];

        try {
            if (mode.selection.index === 0 || mode.selection.index === 2) {
                created.push(makeGoldText(
                    textTop.text, textBottom.text, size, fontInput.text,
                    gap, tracking, depth, palette, bevelCheck.value
                ));
            }

            if (mode.selection.index === 1 || mode.selection.index === 2) {
                created.push(makeFrame(
                    orientation.selection.index, margin, thickness,
                    palette, detail.selection.index + 1
                ));
            }

            if (outlineCheck.value) {
                for (var i = 0; i < created.length; i++) {
                    var group = created[i];
                    for (var j = group.textFrames.length - 1; j >= 0; j--) {
                        group.textFrames[j].createOutline();
                    }
                }
            }

            if (pngCheck.value) {
                var target = File.saveDialog("Зберегти PNG із прозорим фоном", "*.png");
                if (target) {
                    if (!/\.png$/i.test(target.name)) target = new File(target.fsName + ".png");
                    var opts = new ExportOptionsPNG24();
                    opts.antiAliasing = true;
                    opts.transparency = true;
                    opts.artBoardClipping = true;
                    opts.horizontalScale = 416.6667;
                    opts.verticalScale = 416.6667;
                    doc.exportFile(target, ExportType.PNG24, opts);
                }
            }

            win.close();
            alert("Готово. Створено редаговану векторну рамку з металевим золотим градієнтом.");
        } catch (err) {
            alert("Помилка під час генерації:\n" + err + "\n\nПеревірте шрифт, параметри та вільне місце на монтажному полі.");
        }
    };

    win.center();
    win.show();
})();
