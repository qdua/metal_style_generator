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

    if (app.documents.length === 0) {
        alert("Відкрийте або створіть документ Illustrator перед запуском скрипту.");
        return;
    }
    var doc = app.activeDocument;
    var IS_CMYK = doc.documentColorSpace === DocumentColorSpace.CMYK;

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
        var c = doc.pathItems.ellipse(cy + d / 2, cx - d / 2, d, d);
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
        if (!group.clipped) throw new Error("Не вдалося створити маску обрізки для \"" + group.name + "\".");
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
        throw new Error("Шрифт \"" + name + "\" не знайдено.");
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
        var tf = doc.textFrames.add();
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
        if (!built.length) { group.remove(); throw new Error("Введіть хоча б один рядок тексту."); }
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
        if (!frames.length) throw new Error("Немає виділеного тексту. Виділіть текстові об'єкти перед запуском скрипту.");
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

    function rectPath(container, top, left, w, h, r) {
        if (r > 0.05) return container.pathItems.roundedRectangle(top, left, w, h, r, r);
        return container.pathItems.rectangle(top, left, w, h);
    }

    // Кільце між вкладеними прямокутниками; radius — радіус зовнішнього краю.
    function ringPath(parent, L, T, W, H, in0, in1, radius, name) {
        var cp = doc.compoundPathItems.add();
        var o = rectPath(cp, T - in0, L + in0, W - 2 * in0, H - 2 * in0, Math.max(0, radius - in0));
        var n = rectPath(cp, T - in1, L + in1, W - 2 * in1, H - 2 * in1, Math.max(0, radius - in1));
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

    function buildMolding(parent, L, T, W, H, thick, radius, prof, bandsHint, label) {
        var bands = Math.max(12, Math.min(48, bandsHint));
        var step = thick / bands;
        for (var i = 0; i < bands; i++) {
            var in0 = i * step;
            var in1 = (i === bands - 1) ? thick : (i + 1) * step + Math.min(0.25, step * 0.5);
            var r = ringPath(parent, L, T, W, H, in0, in1, radius, label + " — смуга " + (i + 1));
            ringFill(r, col(sampleProfile(prof, (i + 0.5) / bands)));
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

    var CORNERS = ["Прямі", "Заокруглені", "Ромби", "Розетки", "Квадрати"];
    var CORNER_KIND = [null, null, "diamond", "rosette", "square"];

    function makeFrame(S, P, G, opt) {
        var a = artboardInfo();
        var margin = S.margin, t = S.thickness;
        var orn = CORNER_KIND[S.corners];
        // Кутові елементи ширші за багет — відсуваємо рамку, щоб їх не обрізав край аркуша.
        if (orn) margin = Math.max(margin, t * 1.45 - t / 2 + 3);
        var x = a.left + margin, y = a.top - margin;
        var w = a.width - margin * 2, h = a.height - margin * 2;

        if (margin < 0 || w <= t * 4 || h <= t * 4) throw new Error("Недопустимі параметри рамки. Зменште відступ або товщину.");
        if (t < 3 || t > Math.min(w, h) / 6) throw new Error("Товщина рамки має бути від 3 pt і не більше 1/6 коротшої сторони.");

        var radius = S.corners === 1 ? Math.max(0, Math.min(S.radius, Math.min(w, h) / 4)) : 0;

        var group = tag(doc.activeLayer.groupItems.add(), "frame");
        group.name = "METAL FRAME — " + P.name;
        try {
            var metal = group.groupItems.add();
            metal.name = "Багет — профіль";
            buildMolding(metal, x, y, w, h, t, radius, frameProfile(P), Math.round(t / 0.45), "Багет");

            // Нерівномірні мазки металу (Multiply; біле = без змін)
            var streakStops = [];
            for (var s = 0; s <= 9; s++) {
                streakStops.push([Math.round(s / 9 * 100),
                    jitter(s * 3.1 + 1) > 0.55 ? mix(P.mid, [255, 255, 255], 0.35) : [255, 255, 255]]);
            }
            var gStreak = makeGradient(PREFIX + P.name + " - Streaks", GradientType.LINEAR, streakStops);
            var stH = ringPath(group, x, y, w, h, 0, t, radius, "Мазки по горизонталі");
            ringGradient(stH, gStreak, 0);
            try { stH.blendingMode = BlendModes.MULTIPLY; } catch (e1) {}
            stH.opacity = 55;
            var stV = ringPath(group, x, y, w, h, 0, t, radius, "Мазки по вертикалі");
            ringGradient(stV, gStreak, 90);
            try { stV.blendingMode = BlendModes.MULTIPLY; } catch (e2) {}
            stV.opacity = 45;

            // Спрямоване світло (Overlay; 50% сірий = без змін)
            var gLight = makeGradient(PREFIX + "Frame light", GradientType.LINEAR, [
                [0, [255, 255, 255]], [50, [128, 128, 128]], [100, [70, 70, 70]]
            ]);
            var lt = ringPath(group, x, y, w, h, 0, t, radius, "Спрямоване світло");
            ringGradient(lt, gLight, -35);
            try { lt.blendingMode = BlendModes.OVERLAY; } catch (e3) {}
            lt.opacity = 40;

            var gapK = Math.max(1.5, t * 0.22), kt = Math.max(1.6, t * 0.22);
            var kRadius = Math.max(0, radius - t - gapK);
            if (S.keyline) {
                var inner = group.groupItems.add();
                inner.name = "Внутрішній контур";
                buildMolding(inner, x + t + gapK, y - t - gapK, w - 2 * (t + gapK), h - 2 * (t + gapK), kt, kRadius,
                    [[0, P.deep], [0.3, P.light], [0.5, P.spec], [0.75, P.mid], [1, P.deep]],
                    Math.round(kt / 0.3), "Внутрішній контур");
            }

            // Відблиски вздовж планок
            var R = t * 1.45;
            if (S.frameGlints) {
                var gg = group.groupItems.add();
                gg.name = "Відблиски рамки";
                var crest = t * 0.6, len = t * 4.2, thin = t * 1.05;
                var inset = Math.max(t * 2, radius, orn ? R + t * 1.5 : 0);
                var railGlints = function (horizontal, fixed, from, to, seed) {
                    var Ln = to - from;
                    if (Ln <= 0) return;
                    var count = Math.max(2, Math.round(Ln / (t * 15)));
                    for (var i = 0; i < count; i++) {
                        var f = (i + 0.5) / count + (jitter(seed + i) - 0.5) * (0.5 / count);
                        var p = from + Ln * f, big = 0.8 + jitter(seed * 2 + i) * 0.5;
                        if (horizontal) {
                            addGlint(gg, p, fixed, len * big, thin, G.glint, 100, "Відблиск");
                            addGlint(gg, p, fixed, len * 0.35, thin * 0.45, G.glint, 100, "Ядро");
                        } else {
                            addGlint(gg, fixed, p, thin, len * big, G.glint, 100, "Відблиск");
                            addGlint(gg, fixed, p, thin * 0.45, len * 0.35, G.glint, 100, "Ядро");
                        }
                    }
                };
                railGlints(true, y - crest, x + inset, x + w - inset, 11);
                railGlints(true, y - h + crest, x + inset, x + w - inset, 23);
                railGlints(false, x + crest, y - h + inset, y - inset, 37);
                railGlints(false, x + w - crest, y - h + inset, y - inset, 51);
                ringFill(ringPath(gg, x, y, w, h, 0, t, radius, "Маска відблисків"), col([0, 0, 0]));
                makeClip(gg);
            }

            // Фольга: силует рамки
            if (opt.foil) {
                var fr = ringPath(opt.foil.group, x, y, w, h, 0, t, radius, "Рамка — фольга");
                ringFill(fr, opt.foil.color, true);
                if (S.keyline) {
                    var fk = ringPath(opt.foil.group, x + t + gapK, y - t - gapK, w - 2 * (t + gapK), h - 2 * (t + gapK),
                                      0, kt, kRadius, "Внутрішній контур — фольга");
                    ringFill(fk, opt.foil.color, true);
                }
            }

            // Декоративні кути
            if (orn) {
                var og = group.groupItems.add();
                og.name = "Декоративні кути";
                var c = t / 2;
                ornament(og, orn, x + c, y - c, R, P, G, opt.foil);
                ornament(og, orn, x + w - c, y - c, R, P, G, opt.foil);
                ornament(og, orn, x + c, y - h + c, R, P, G, opt.foil);
                ornament(og, orn, x + w - c, y - h + c, R, P, G, opt.foil);
            }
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

    function removeTagged() {
        var removed = 0;
        for (var l = 0; l < doc.layers.length; l++) {
            var L = doc.layers[l];
            if (L.locked) continue;
            for (var i = L.pageItems.length - 1; i >= 0; i--) {
                var it = L.pageItems[i], n = "";
                try { n = it.note; } catch (e) {}
                if (n && n.indexOf(TAG) === 0 && n !== TAG + "source") {
                    try { it.remove(); removed++; } catch (e2) {}
                }
            }
        }
        return removed;
    }

    function removeItems(items) {
        for (var i = 0; i < items.length; i++) { try { items[i].remove(); } catch (e) {} }
    }

    // ==================================================================
    // Виконання завдання
    // ==================================================================

    function runJob(S, selFrames) {
        if (doc.activeLayer.locked || !doc.activeLayer.visible) {
            throw new Error("Активний шар заблоковано або приховано. Оберіть інший шар.");
        }
        var created = [];
        var oldCS = app.coordinateSystem;
        app.coordinateSystem = CoordinateSystem.DOCUMENTCOORDINATESYSTEM;
        try {
            var P = METALS[S.metal] || METALS[0];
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
            if (S.mode !== 1) {
                created.push(S.source === "selection"
                    ? makeTextFromSelection(selFrames || [], P, G, opt)
                    : makeTextFromLines(S, P, G, opt));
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
        foil: false, png: false, replace: true
    };

    var BUILTIN_PRESETS = [
        { name: "Диплом A4", s: { metal: 0, lines: [{ text: "ДИПЛОМ", size: 110 }, { text: "DIPLOM", size: 110 }, { text: "", size: 60 }, { text: "", size: 40 }],
                                  corners: 0, keyline: false, thickness: 16 } },
        { name: "Грамота", s: { metal: 0, lines: [{ text: "ГРАМОТА", size: 100 }, { text: "", size: 60 }, { text: "", size: 60 }, { text: "", size: 40 }],
                                corners: 3, keyline: true, thickness: 14 } },
        { name: "Подяка", s: { metal: 4, lines: [{ text: "ПОДЯКА", size: 100 }, { text: "", size: 60 }, { text: "", size: 60 }, { text: "", size: 40 }],
                               corners: 1, radius: 28, keyline: true, thickness: 12 } },
        { name: "Сертифікат", s: { metal: 6, lines: [{ text: "СЕРТИФІКАТ", size: 72 }, { text: "CERTIFICATE", size: 54 }, { text: "", size: 60 }, { text: "", size: 40 }],
                                   corners: 2, keyline: true, thickness: 14 } }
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
    var top = win.add("panel", undefined, "Основне");
    top.orientation = "column";
    top.alignChildren = "fill";
    top.margins = 10;

    var tp1 = row(top);
    tp1.add("statictext", undefined, "Пресет:");
    var presetList = tp1.add("dropdownlist", undefined, []);
    presetList.preferredSize.width = 220;
    var savePresetBtn = tp1.add("button", undefined, "Зберегти як…");
    var delPresetBtn = tp1.add("button", undefined, "Видалити");

    var tp2 = row(top);
    tp2.add("statictext", undefined, "Створити:");
    var modeList = tp2.add("dropdownlist", undefined, ["Текст", "Рамку", "Текст + рамку"]);
    modeList.preferredSize.width = 150;
    tp2.add("statictext", undefined, "Метал:");
    var metalNames = [];
    for (var mi = 0; mi < METALS.length; mi++) metalNames.push(METALS[mi].name);
    var metalList = tp2.add("dropdownlist", undefined, metalNames);
    metalList.preferredSize.width = 170;

    var tabs = win.add("tabbedpanel");
    tabs.alignChildren = "fill";

    // ---- Вкладка: Текст ----
    var tText = tabs.add("tab", undefined, "Текст");
    tText.orientation = "column";
    tText.alignChildren = "fill";
    tText.margins = 10;

    var srcRow = row(tText);
    srcRow.add("statictext", undefined, "Джерело:");
    var srcLines = srcRow.add("radiobutton", undefined, "Рядки нижче");
    var srcSel = srcRow.add("radiobutton", undefined,
        "Виділений текст у документі (" + selFrames.length + ")");
    srcSel.enabled = selFrames.length > 0;

    var linesPanel = tText.add("panel", undefined, "Рядки (порожні пропускаються)");
    linesPanel.orientation = "column";
    linesPanel.alignChildren = "left";
    linesPanel.margins = 8;
    var lineText = [], lineSize = [];
    for (var li = 0; li < 4; li++) {
        var lr = row(linesPanel);
        lr.add("statictext", undefined, (li + 1) + ".");
        lineText.push(num(lr, "", 30));
        lineSize.push(num(lr, "розмір, pt:", 5));
    }

    var fontPanel = tText.add("panel", undefined, "Шрифт");
    fontPanel.orientation = "column";
    fontPanel.alignChildren = "fill";
    fontPanel.margins = 8;

    var fr1 = row(fontPanel);
    fr1.add("statictext", undefined, "Пошук:");
    var fontSearch = fr1.add("edittext", undefined, "");
    fontSearch.characters = 18;
    fontSearch.helpTip = "Частина назви, напр. times, georgia, playfair";
    var fontCount = fr1.add("statictext", undefined, "");
    fontCount.characters = 12;
    var fr2 = row(fontPanel);
    fr2.add("statictext", undefined, "Родина:");
    var familyList = fr2.add("dropdownlist", undefined, []);
    familyList.preferredSize.width = 240;
    fr2.add("statictext", undefined, "Накреслення:");
    var styleList = fr2.add("dropdownlist", undefined, []);
    styleList.preferredSize.width = 140;
    var fontInfo = fontPanel.add("statictext", undefined, "");
    fontInfo.characters = 50;

    var tr = row(tText);
    var trackingInput = num(tr, "Трекінг:");
    var gapInput = num(tr, "Міжряддя, pt:");
    tr.add("statictext", undefined, "Об'єм:");
    var depthList = tr.add("dropdownlist", undefined, ["0", "2", "4", "6", "8"]);

    var ef = row(tText);
    var bevelCheck = ef.add("checkbox", undefined, "Фаска");
    var glintCheck = ef.add("checkbox", undefined, "Відблиски");
    var glowCheck = ef.add("checkbox", undefined, "Світіння");
    var kernCheck = ef.add("checkbox", undefined, "Автокернінг");
    var editCheck = ef.add("checkbox", undefined, "Зберегти редагований текст");

    // ---- Вкладка: Рамка ----
    var tFrame = tabs.add("tab", undefined, "Рамка");
    tFrame.orientation = "column";
    tFrame.alignChildren = "fill";
    tFrame.margins = 10;
    var fq1 = row(tFrame);
    var thicknessInput = num(fq1, "Товщина, pt:");
    var marginInput = num(fq1, "Відступ від краю, pt:");
    var fq2 = row(tFrame);
    fq2.add("statictext", undefined, "Кути:");
    var cornerList = fq2.add("dropdownlist", undefined, CORNERS);
    cornerList.preferredSize.width = 140;
    var radiusInput = num(fq2, "Радіус, pt:");
    var fq3 = row(tFrame);
    var keylineCheck = fq3.add("checkbox", undefined, "Подвійний контур");
    var fGlintCheck = fq3.add("checkbox", undefined, "Відблиски");
    tFrame.add("statictext", undefined, "Рамка будується за розміром активної монтажної області.");

    // ---- Вкладка: Друк і вивід ----
    var tOut = tabs.add("tab", undefined, "Друк і вивід");
    tOut.orientation = "column";
    tOut.alignChildren = "fill";
    tOut.margins = 10;
    tOut.add("statictext", undefined, "Колірний режим документа: " + (IS_CMYK ? "CMYK (кольори конвертуються для друку)" : "RGB"));
    var foilCheck = tOut.add("checkbox", undefined, "Шар під фольгу: силуети плашковою фарбою «Foil» (overprint)");
    var replaceCheck = tOut.add("checkbox", undefined, "Замінювати результат попереднього запуску");
    var pngCheck = tOut.add("checkbox", undefined, "Після «Створити» експортувати PNG 300 dpi із прозорістю");
    if (!IS_CMYK) tOut.add("statictext", undefined, "Для друку краще CMYK-документ: File > Document Color Mode > CMYK.");

    tabs.selection = tText;

    var btns = win.add("group");
    btns.alignment = "right";
    var applyBtn = btns.add("button", undefined, "Застосувати");
    applyBtn.helpTip = "Створити й лишити вікно відкритим. Повторне натискання замінює попередній варіант.";
    var createBtn = btns.add("button", undefined, "Створити", { name: "ok" });
    var closeBtn = btns.add("button", undefined, "Закрити", { name: "cancel" });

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
        fontCount.text = shown + " з " + familyNames.length;
        if (shown) { familyList.selection = pick >= 0 ? pick : 0; fillStyles(preferPs); }
        else { styleList.removeAll(); currentStyles = []; fontInfo.text = "Нічого не знайдено"; }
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
            if (lineText[i].text && (isNaN(sz) || sz < 6 || sz > 1000)) err.push("Розмір рядка " + (i + 1) + ": 6–1000 pt.");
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
        S.foil = foilCheck.value; S.replace = replaceCheck.value; S.png = pngCheck.value;

        if (S.mode !== 1) {
            if (isNaN(S.tracking)) err.push("Трекінг має бути числом.");
            if (isNaN(S.gap) || S.gap < 0) err.push("Міжряддя має бути числом ≥ 0.");
            if (S.source === "lines" && !f) err.push("Оберіть шрифт.");
        }
        if (S.mode !== 0) {
            if (isNaN(S.thickness) || S.thickness < 3) err.push("Товщина рамки ≥ 3 pt.");
            if (isNaN(S.margin) || S.margin < 0) err.push("Відступ ≥ 0.");
            if (S.corners === 1 && (isNaN(S.radius) || S.radius < 0)) err.push("Радіус ≥ 0.");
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
        radiusInput.enabled = cornerList.selection && cornerList.selection.index === 1;
    }
    modeList.onChange = syncUI;
    srcLines.onClick = syncUI;
    srcSel.onClick = syncUI;
    cornerList.onChange = syncUI;

    // ---- Пресети ----
    var presetEntries = [];
    function fillPresets(selectName) {
        presetList.removeAll();
        presetEntries = [];
        presetList.add("item", "— поточні налаштування —");
        presetEntries.push(null);
        var i, pick = 0;
        for (i = 0; i < BUILTIN_PRESETS.length; i++) {
            presetList.add("item", BUILTIN_PRESETS[i].name);
            presetEntries.push({ name: BUILTIN_PRESETS[i].name, s: BUILTIN_PRESETS[i].s, builtin: true });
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
        setUI(S);
    };

    savePresetBtn.onClick = function () {
        var name = prompt("Назва пресету:", "Мій пресет");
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
        if (!confirm("Видалити пресет «" + e.name + "»?")) return;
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
            alert("Немає виділеного тексту.");
            return false;
        }
        try {
            removeItems(sessionItems);
            sessionItems = [];
            if (firstRun && S.replace) removeTagged();
            firstRun = false;
            sessionItems = runJob(S, selFrames);
            store.last = S;
            saveStore(store);
            return true;
        } catch (err) {
            alert("Помилка під час генерації:\n" + err + (err.line ? " (рядок " + err.line + ")" : ""));
            return false;
        }
    }

    applyBtn.onClick = function () { doApply(); };

    createBtn.onClick = function () {
        if (!doApply()) return;
        var S = readUI().S;
        if (S.png) {
            var target = File.saveDialog("Зберегти PNG із прозорим фоном", "*.png");
            if (target) {
                if (!/\.png$/i.test(target.name)) target = new File(target.fsName + ".png");
                var opts = new ExportOptionsPNG24();
                opts.antiAliasing = true;
                opts.transparency = true;
                opts.artBoardClipping = true;
                opts.horizontalScale = 416.6667;
                opts.verticalScale = 416.6667;
                try { doc.exportFile(target, ExportType.PNG24, opts); }
                catch (e) { alert("Не вдалося експортувати PNG:\n" + e); }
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
        log.push("fonts=" + familyNames.length + " font=" + (selectedFont() ? selectedFont().name : "none"));
        for (var pt = 1; pt < presetList.items.length; pt++) {
            if (presetList.items[pt].type === "separator") continue;
            presetList.selection = pt;
            var rr = readUI();
            log.push(presetList.items[pt].text + ": metal=" + METALS[rr.S.metal].name + " corners=" + CORNERS[rr.S.corners] +
                     " line1=" + rr.S.lines[0].text + " err=" + rr.errors.length);
        }
        fontSearch.text = "georgia"; fontSearch.onChanging();
        log.push("search georgia -> " + fontCount.text + " / " + (selectedFont() ? selectedFont().name : "none"));
        $.global.MSG_RESULT = log.join(" | ");
        return;
    }

    win.center();
    win.show();
})();
