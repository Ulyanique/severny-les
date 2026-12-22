// @module: слова-фонари вдоль трассы (3D-текст) (первую строку build.mjs срезает; исходник — legacy v93)
    function drawLanternLinework(ink, rows, overlay = false) {
      const glyphs = {
        "\u0410": [57, "M0 100L28.5 0L57 100M9 69H48"],
        "\u0411": [49, "M47 0H0V100H22Q49 100 49 73Q49 47 22 47H0"],
        "\u0412": [50, "M0 49H22Q46 49 46 24Q46 0 22 0H0V100H24Q50 100 50 75Q50 49 22 49"],
        "\u0413": [44, "M0 100V0H44"],
        "\u0414": [68, "M0 114V100H68V114M5 100C16 81 17 42 17 0H56V100"],
        "\u0415": [44, "M44 0H0V100H44M0 49H38"],
        "\u0401": [44, "M44 0H0V100H44M0 49H38M11 -19V-11M33 -19V-11"],
        "\u0416": [88, "M44 0V100M0 0L31 49H57L88 0M31 49L0 100M57 49L88 100"],
        "\u0417": [48, "M1 15Q6 -1 23 -1Q46 -1 46 24Q46 48 22 48H14M22 48Q48 48 48 75Q48 101 22 101Q3 101 0 84"],
        "\u0418": [54, "M0 0V100L54 0V100"],
        "\u041A": [53, "M0 0V100M0 49H19L51 0M19 49L53 100"],
        "\u041B": [58, "M0 100C12 98 15 71 15 0H58V100"],
        "\u041C": [70, "M0 100V0L35 79L70 0V100"],
        "\u041D": [53, "M0 0V100M0 49H53M53 0V100"],
        "\u041E": [57, "M0 31Q0 -1 28.5 -1Q57 -1 57 31V69Q57 101 28.5 101Q0 101 0 69Z"],
        "\u041F": [53, "M0 100V0H53V100"],
        "\u0420": [50, "M0 100V0H22Q50 0 50 28Q50 56 22 56H0"],
        "\u0421": [53, "M53 22Q50 -1 27 -1Q0 -1 0 31V69Q0 101 27 101Q50 101 53 78"],
        "\u0422": [54, "M0 0H54M27 0V100"],
        "\u0423": [56, "M0 0L30 71M56 0L25 84Q19 101 5 100"],
        "\u0424": [75, "M37.5 -4V104M37.5 12Q75 12 75 50Q75 88 37.5 88Q0 88 0 50Q0 12 37.5 12Z"],
        "\u0425": [55, "M0 0L55 100M55 0L0 100"],
        "\u0426": [64, "M0 0V100H64V114M52 0V100"],
        "\u0427": [51, "M0 0V34Q0 60 23 60Q40 60 51 52M51 0V100"],
        "\u0428": [80, "M0 0V100H80V0M40 0V100"],
        "\u042C": [49, "M0 0V100H23Q49 100 49 73Q49 46 23 46H0"],
        "\u042F": [51, "M51 100V0H27Q0 0 0 27Q0 54 27 54H51M25 54L0 100"],
        "\u2014": [79, "M0 50H79"],
        ".": [5, "M2 92V100"],
        ",": [9, "M8 92L1 114"],
        "?": [45, "M0 21Q3 -1 23 -1Q45 -1 45 21Q45 33 32 48Q21 60 21 73M21 92V100"],
        " ": [20, ""],
        "\u0419": [54, "M0 0V100L54 0V100M12 -23Q27 -4 42 -23"],
        "\u0429": [92, "M0 0V100H92V114M40 0V100M80 0V100"],
        "\u042A": [67, "M0 0H18V100H41Q67 100 67 73Q67 46 41 46H18"],
        "\u042B": [73, "M0 0V100H23Q49 100 49 73Q49 46 23 46H0M73 0V100"],
        "\u042D": [54, "M0 21Q4 -1 26 -1Q54 -1 54 31V69Q54 101 26 101Q3 101 0 79M54 49H16"],
        "\u042E": [89, "M0 0V100M0 49H32M32 31Q32 -1 60 -1Q89 -1 89 31V69Q89 101 60 101Q32 101 32 69Z"],
        "0": [54, "M0 28Q0 -1 27 -1Q54 -1 54 28V72Q54 101 27 101Q0 101 0 72Z"],
        "1": [26, "M0 22L24 0V100"],
        "2": [48, "M0 22Q2 -1 24 -1Q48 -1 48 22Q48 35 33 55L0 98V100H48"],
        "3": [49, "M0 0H47L18 43H24Q49 43 49 72Q49 101 23 101Q3 101 0 81"],
        "4": [55, "M34 0L0 70H55M42 35V100"],
        "5": [49, "M47 0H4L1 46Q14 39 24 39Q49 39 49 70Q49 101 24 101Q4 101 0 82"],
        "6": [50, "M41 0L7 53Q0 65 0 74Q0 101 25 101Q50 101 50 74Q50 47 25 47Q13 47 7 53"],
        "7": [50, "M0 0H50L13 100"],
        "8": [50, "M25 47Q2 47 2 23Q2 -1 25 -1Q48 -1 48 23Q48 47 25 47Q0 47 0 74Q0 101 25 101Q50 101 50 74Q50 47 25 47"],
        "9": [50, "M9 100L43 47Q50 35 50 26Q50 -1 25 -1Q0 -1 0 26Q0 53 25 53Q37 53 43 47"],
        "_": [55, "M0 108H55"]
      };
      const same = { A: "\u0410", B: "\u0412", C: "\u0421", E: "\u0415", H: "\u041D", M: "\u041C", O: "\u041E", P: "\u0420", T: "\u0422", X: "\u0425" };
      for (const [to, from] of Object.entries(same)) glyphs[to] = glyphs[from];
      Object.assign(glyphs, {
        D: [54, "M0 0H22Q54 0 54 34V66Q54 100 22 100H0Z"],
        F: [44, "M44 0H0V100M0 49H38"],
        G: [55, "M54 21Q50 -1 28 -1Q0 -1 0 31V69Q0 101 28 101Q55 101 55 71V54H32"],
        I: [3, "M1.5 0V100"],
        J: [41, "M41 0V73Q41 101 18 101Q6 101 0 90"],
        K: [54, "M0 0V100M0 61L51 0M17 41L54 100"],
        L: [44, "M0 0V100H44"],
        N: [54, "M0 100V0L54 100V0"],
        Q: [61, glyphs.O[1] + "M34 79L61 110"],
        R: [53, glyphs.P[1] + "M26 56L53 100"],
        S: [49, "M47 20Q44 -1 24 -1Q0 -1 0 22C0 52 49 48 49 77Q49 101 24 101Q2 101 0 80"],
        U: [54, "M0 0V71Q0 101 27 101Q54 101 54 71V0"],
        V: [56, "M0 0L28 100L56 0"],
        W: [82, "M0 0L20 100L41 18L62 100L82 0"],
        Y: [56, "M0 0L28 55L56 0M28 55V100"],
        Z: [51, "M0 0H51L0 100H51"],
        "\u2019": [10, "M8 0L1 22"],
        "-": [32, "M0 56H32"],
        "\xBF": [45, "M45 79Q42 101 22 101Q0 101 0 79Q0 67 13 52Q24 40 24 27M24 8V0"]
      });
      for (const c of "\xC1\xC9\xCD\xDA\xC0\xC8\xCA\xC3") {
        const [w2, path] = glyphs[c.normalize("NFD")[0]], x = w2 / 2;
        const accent = c === "\xCA" ? "M6 -9L22 -24L38 -9" : c === "\xC3" ? "M9 -12c11 -22 27 16 38 -7" : "\xC0\xC8".includes(c) ? "M" + (x + 6) + " -10l-13 -16" : "M" + (x - 6) + " -10l13 -16";
        glyphs[c] = [w2, path + accent];
      }
      const layout = rows.map((row) => Array.from(row, (c) => glyphs[c]));
      if (overlay && layout.some((line) => line.includes(void 0))) return 0;
      const measure = (line, gap) => line.reduce((n, [dx]) => n + dx + gap, -gap);
      const tracking = Math.min(24, ...layout.map((line) => (ink.canvas.width - 172 - measure(line, 0)) / Math.max(line.length - 1, 1)));
      if (overlay && tracking < 7) return 0;
      const step = 151, paths = new Path2D();
      let span = 0;
      for (let j = 0; j < rows.length; j++) {
        const line = layout[j], w2 = measure(line, tracking);
        const y = ink.canvas.height * 0.5 - 50 + step * (j - (rows.length - 1) * 0.5);
        let x = (ink.canvas.width - w2) * 0.5;
        span = Math.max(span, w2);
        for (const [dx, d] of line) {
          if (d) paths.addPath(new Path2D(d), new DOMMatrix().translate(x, y));
          x += dx + tracking;
        }
      }
      ink.save();
      if (!overlay) {
        ink.fillStyle = "#000";
        ink.fillRect(0, 0, ink.canvas.width, ink.canvas.height);
      }
      ink.strokeStyle = "white";
      ink.lineCap = "butt";
      ink.lineJoin = "bevel";
      ink.lineWidth = 5.1;
      ink.shadowColor = "rgba(255,255,255,.55)";
      ink.shadowBlur = 28;
      ink.stroke(paths);
      ink.shadowColor = "rgba(255,255,255,.54)";
      ink.shadowBlur = 8;
      ink.stroke(paths);
      ink.restore();
      return span;
    }
    function lanternHasScript(ink, code) {
      const height = (ch) => {
        const m = ink.measureText(ch);
        return m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
      };
      if (code === "ar") return height("\u0627") > height("\u0640") * 1.6;
      return height("\u68EE") > height("\u4E00") * 1.6 && (code !== "ja" || height("\u306F") > height("\u30FC") * 1.6);
    }
    function lanternMask(row) {
      const data = lanternMaskData(row);
      if (!data) return null;
      const [w2, h2, runs] = data;
      const canvas = document.createElement("canvas");
      canvas.width = w2;
      canvas.height = h2;
      const ctx = canvas.getContext("2d"), pixels = ctx.createImageData(w2, h2);
      const bytes = atob(runs);
      pixels.data.fill(255);
      let p = 3;
      for (let i = 0; i < bytes.length; i++) {
        const byte = bytes.charCodeAt(i), alpha = (byte >> 6) * 85;
        for (let j = 0; j <= (byte & 63); j++, p += 4) pixels.data[p] = alpha;
      }
      ctx.putImageData(pixels, 0, 0);
      return canvas;
    }
    function drawLanternScript(ink, rows, code) {
      const fonts = {
        ar: '300 136px "SF Arabic","Geeza Pro","Segoe UI","Noto Sans Arabic",Tahoma,sans-serif',
        ja: '300 116px "Hiragino Sans","Yu Gothic Light","Yu Gothic","Noto Sans CJK JP","Meiryo",sans-serif',
        zh: '300 116px "PingFang SC","Microsoft YaHei Light","Microsoft YaHei","Noto Sans CJK SC","Hiragino Sans GB",sans-serif'
      };
      const { width: w2, height: h2 } = ink.canvas;
      ink.canvas.lang = code === "zh" ? "zh-Hans" : code;
      ink.save();
      ink.fillStyle = "black";
      ink.fillRect(0, 0, w2, h2);
      ink.font = fonts[code];
      ink.direction = code === "ar" ? "rtl" : "ltr";
      ink.textAlign = "center";
      ink.textBaseline = "alphabetic";
      if ("letterSpacing" in ink) ink.letterSpacing = code === "ar" ? "0px" : "8px";
      const masks = lanternHasScript(ink, code) ? null : rows.map(lanternMask);
      const metrics = rows.map((row, j) => {
        const mask = masks?.[j];
        if (!mask) return ink.measureText(row);
        return {
          actualBoundingBoxLeft: mask.width,
          actualBoundingBoxRight: mask.width,
          actualBoundingBoxAscent: mask.height,
          actualBoundingBoxDescent: mask.height
        };
      });
      const span = Math.max(...metrics.map((m) => m.actualBoundingBoxLeft + m.actualBoundingBoxRight));
      const height = Math.max(...metrics.map((m) => m.actualBoundingBoxAscent + m.actualBoundingBoxDescent));
      const scale = Math.min(1, (w2 - 172) / span, 128 / height);
      ink.fillStyle = "white";
      ink.translate(w2 * 0.5, h2 * 0.5);
      ink.scale(scale, scale);
      rows.forEach((row, j) => {
        const m = metrics[j];
        const x = (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) * 0.5;
        const y = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) * 0.5 + (j - (rows.length - 1) * 0.5) * (code === "ar" ? 169 : 151);
        const mask = masks?.[j];
        const paint = mask ? () => ink.drawImage(mask, x - mask.width, y - mask.height, mask.width * 2, mask.height * 2) : () => ink.fillText(row, x, y);
        ink.shadowColor = "rgba(255,255,255,.55)";
        ink.shadowBlur = 28;
        paint();
        ink.shadowColor = "rgba(255,255,255,.54)";
        ink.shadowBlur = 8;
        paint();
      });
      ink.restore();
      return span * scale;
    }
    function drawPersonalLantern(ink, name, line, code) {
      const nickname = name.toUpperCase().normalize("NFC");
      const { width: w2, height: h2 } = ink.canvas;
      const lower = ["", line];
      const span = ["ar", "ja", "zh"].includes(code) ? drawLanternScript(ink, lower, code) : drawLanternLinework(ink, lower);
      ink.save();
      ink.globalCompositeOperation = "multiply";
      ink.fillStyle = "#f00";
      ink.fillRect(0, 0, w2, h2);
      ink.globalCompositeOperation = "lighter";
      let top = drawLanternLinework(ink, [nickname, ""], true);
      if (!top) {
        const first = nickname.match(/\p{Letter}/u)?.[0] || "";
        const rtl = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}]/u.test(first);
        const east = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(nickname);
        ink.canvas.lang = east ? code === "zh" ? "zh-Hans" : code === "ja" ? "ja" : "" : rtl ? "" : code;
        ink.direction = rtl ? "rtl" : "ltr";
        ink.font = east ? "300 116px sans-serif" : '300 137px "Helvetica Neue","Segoe UI",sans-serif';
        ink.textAlign = "center";
        ink.textBaseline = "alphabetic";
        if ("letterSpacing" in ink) ink.letterSpacing = east ? "8px" : "0px";
        const b = ink.measureText(nickname);
        const width = b.actualBoundingBoxLeft + b.actualBoundingBoxRight;
        const height = b.actualBoundingBoxAscent + b.actualBoundingBoxDescent;
        const scale = Math.min(1, (w2 - 172) / Math.max(1, width), 116 / Math.max(1, height));
        ink.translate(w2 * 0.5, h2 * 0.5 - (code === "ar" ? 84.5 : 75.5));
        ink.scale(scale, scale);
        const x = (b.actualBoundingBoxLeft - b.actualBoundingBoxRight) * 0.5;
        const y = (b.actualBoundingBoxAscent - b.actualBoundingBoxDescent) * 0.5;
        ink.fillStyle = "white";
        ink.shadowColor = "rgba(255,255,255,.55)";
        ink.shadowBlur = 28;
        ink.fillText(nickname, x, y);
        ink.shadowBlur = 8;
        ink.fillText(nickname, x, y);
        top = width * scale;
      }
      ink.restore();
      return { width: Math.max(span, top), top };
    }
    const inscriptionMetres = [1e4, 11500, 14500, 14800, 15300, 20300, 26300, 63500];
    function createLanternWords(T2, world2) {
      if (!lastLantern) return () => {
      };
      const stations = inscriptionMetres;
      const words = {
        ru: [
          ["\u042F \u0422\u041E\u0416\u0415 \u0418\u0421\u041A\u0410\u041B", "\u041A\u041E\u041D\u0415\u0426 \u0414\u041E\u0420\u041E\u0413\u0418."],
          ["\u0414\u0423\u041C\u0410\u041B, \u041E\u041D \u0417\u0410 \u041B\u0415\u0421\u041E\u041C."],
          ["\u041F\u041E\u0422\u041E\u041C \u2014", "\u0417\u0410 \u041F\u041E\u0421\u041B\u0415\u0414\u041D\u0418\u041C \u0424\u041E\u041D\u0410\u0420\u0401\u041C."],
          ["\u042F \u0414\u041E \u041D\u0415\u0413\u041E \u0414\u041E\u0415\u0425\u0410\u041B."],
          ["\u0414\u041E\u0420\u041E\u0413\u0410 \u0428\u041B\u0410 \u0414\u0410\u041B\u042C\u0428\u0415."],
          ["\u0425\u041E\u0427\u0415\u0428\u042C, \u041F\u041E\u041A\u0410\u0416\u0423?"],
          ["\u0421\u0415\u0420\u042C\u0401\u0417\u041D\u041E,", "\u0422\u0410\u041C \u041D\u0418\u0427\u0415\u0413\u041E \u041D\u0415\u0422."],
          ["\u042F \u0416\u0415 \u0413\u041E\u0412\u041E\u0420\u0418\u041B.", "\u041E\u041D\u0410 \u0411\u0415\u0421\u041A\u041E\u041D\u0415\u0427\u041D\u0410."]
        ],
        en: [
          ["I WAS LOOKING FOR", "THE END OF THE ROAD, TOO."],
          ["I THOUGHT IT WAS", "BEYOND THE FOREST."],
          ["THEN \u2014 BEYOND", "THE LAST STREETLIGHT."],
          ["I DROVE THAT FAR."],
          ["THE ROAD KEPT GOING."],
          ["WANT ME TO SHOW YOU?"],
          ["SERIOUSLY,", "THERE\u2019S NOTHING THERE."],
          ["I TOLD YOU.", "IT NEVER ENDS."]
        ],
        de: [
          ["AUCH ICH SUCHTE", "DAS ENDE DER STRASSE."],
          ["ICH DACHTE, ES LIEGT", "HINTER DEM WALD."],
          ["DANN \u2014 HINTER", "DER LETZTEN LATERNE."],
          ["ICH FUHR BIS ZU IHR."],
          ["DIE STRASSE GING WEITER."],
          ["SOLL ICH\u2019S DIR ZEIGEN?"],
          ["IM ERNST.", "DA IST NICHTS."],
          ["ICH HAB\u2019S DIR GESAGT.", "SIE HAT KEIN ENDE."]
        ],
        fr: [
          ["MOI AUSSI, J\u2019AI CHERCH\xC9", "LE BOUT DE LA ROUTE."],
          ["JE LE CROYAIS", "AU-DEL\xC0 DE LA FOR\xCAT."],
          ["PUIS \u2014 APR\xC8S", "LE DERNIER LAMPADAIRE."],
          ["J\u2019AI ROUL\xC9 JUSQUE-L\xC0."],
          ["LA ROUTE CONTINUAIT."],
          ["JE TE MONTRE ?"],
          ["JE T\u2019ASSURE,", "IL N\u2019Y A RIEN L\xC0-BAS."],
          ["JE TE L\u2019AVAIS DIT.", "ELLE N\u2019A PAS DE FIN."]
        ],
        es: [
          ["YO TAMBI\xC9N BUSQU\xC9", "EL FINAL DE LA CARRETERA."],
          ["CRE\xCD QUE ESTABA", "AL OTRO LADO DEL BOSQUE."],
          ["LUEGO \u2014 M\xC1S ALL\xC1", "DE LA \xDALTIMA FAROLA."],
          ["LLEGU\xC9 HASTA ALL\xCD."],
          ["LA CARRETERA SEGU\xCDA."],
          ["\xBFTE LO MUESTRO?"],
          ["EN SERIO,", "AH\xCD NO HAY NADA."],
          ["YA TE LO DIJE.", "NO TIENE FIN."]
        ],
        pt: [
          ["EU TAMB\xC9M PROCUREI", "O FIM DA ESTRADA."],
          ["ACHEI QUE FOSSE", "DEPOIS DA FLORESTA."],
          ["ENT\xC3O \u2014 AL\xC9M", "DO \xDALTIMO POSTE DE LUZ."],
          ["FUI AT\xC9 L\xC1."],
          ["A ESTRADA CONTINUAVA."],
          ["QUER QUE EU TE MOSTRE?"],
          ["\xC9 S\xC9RIO.", "N\xC3O TEM NADA L\xC1."],
          ["EU TE DISSE.", "ELA N\xC3O TEM FIM."]
        ],
        ar: [
          ["\u0628\u062D\u062B\u062A \u0623\u0646\u0627 \u0623\u064A\u0636\u064B\u0627", "\u0639\u0646 \u0646\u0647\u0627\u064A\u0629 \u0647\u0630\u0627 \u0627\u0644\u0637\u0631\u064A\u0642."],
          ["\u0638\u0646\u0646\u062A\u0647\u0627 \u0648\u0631\u0627\u0621 \u0627\u0644\u063A\u0627\u0628\u0629."],
          ["\u062B\u0645 \u0638\u0646\u0646\u062A\u0647\u0627 \u0648\u0631\u0627\u0621", "\u0622\u062E\u0631 \u0645\u0635\u0628\u0627\u062D \u0639\u0644\u0649 \u0627\u0644\u0637\u0631\u064A\u0642."],
          ["\u0648\u0635\u0644\u062A \u0625\u0644\u0649 \u0630\u0644\u0643 \u0627\u0644\u0645\u0635\u0628\u0627\u062D."],
          ["\u0644\u0643\u0646\u0651 \u0627\u0644\u0637\u0631\u064A\u0642 \u0627\u0645\u062A\u062F\u0651 \u0623\u0645\u0627\u0645\u064A."],
          ["\u0623\u062A\u0631\u064A\u062F \u0623\u0646 \u0623\u0631\u064A\u0643\u061F"],
          ["\u0623\u0646\u0627 \u062C\u0627\u062F\u0651.", "\u0644\u0627 \u0634\u064A\u0621 \u0647\u0646\u0627\u0643."],
          ["\u0642\u0644\u062A \u0644\u0643.", "\u0647\u0630\u0627 \u0627\u0644\u0637\u0631\u064A\u0642 \u0644\u0627 \u064A\u0646\u062A\u0647\u064A."]
        ],
        ja: [
          ["\u50D5\u3082\u3053\u306E\u9053\u306E\u7D42\u308F\u308A\u3092", "\u63A2\u3057\u3066\u3044\u305F\u3002"],
          ["\u68EE\u306E\u5411\u3053\u3046\u3060\u3068\u601D\u3063\u305F\u3002"],
          ["\u6B21\u306F\u3001\u6700\u5F8C\u306E\u8857\u706F\u306E", "\u5411\u3053\u3046\u3060\u3068\u3002"],
          ["\u305D\u306E\u8857\u706F\u307E\u3067\u8D70\u3063\u305F\u3002"],
          ["\u9053\u306F\u307E\u3060\u7D9A\u3044\u3066\u3044\u305F\u3002"],
          ["\u898B\u305B\u3088\u3046\u304B\uFF1F"],
          ["\u672C\u5F53\u306B\u3001", "\u305D\u306E\u5148\u306B\u306F\u4F55\u3082\u306A\u3044\u3002"],
          ["\u8A00\u3063\u305F\u3060\u308D\u3046\u3002", "\u3053\u306E\u9053\u306B\u7D42\u308F\u308A\u306F\u306A\u3044\u3002"]
        ],
        zh: [
          ["\u6211\u4E5F\u66FE\u5BFB\u627E\u8FC7", "\u8FD9\u6761\u8DEF\u7684\u5C3D\u5934\u3002"],
          ["\u6211\u4EE5\u4E3A\u5C31\u5728\u68EE\u6797\u90A3\u5934\u3002"],
          ["\u540E\u6765\u53C8\u4EE5\u4E3A\uFF0C", "\u5728\u6700\u540E\u4E00\u76CF\u8DEF\u706F\u7684\u90A3\u5934\u3002"],
          ["\u6211\u5F00\u5230\u4E86\u90A3\u76CF\u706F\u4E0B\u3002"],
          ["\u53EF\u8DEF\u8FD8\u5728\u5F80\u524D\u5EF6\u4F38\u3002"],
          ["\u8981\u6211\u5E26\u4F60\u53BB\u770B\u770B\u5417\uFF1F"],
          ["\u8BF4\u771F\u7684\uFF0C", "\u90A3\u91CC\u4EC0\u4E48\u90FD\u6CA1\u6709\u3002"],
          ["\u6211\u8BF4\u8FC7\u7684\u3002", "\u8FD9\u6761\u8DEF\u6CA1\u6709\u5C3D\u5934\u3002"]
        ]
      };
      const reach = 105, hold = 10, dissolve = 3.35, behind = 18;
      const source = lightUniforms.wordCenter.value, axis = lightUniforms.wordAxis.value;
      let fullSpan = 0, firstSpan = 0, rise = 0;
      const seen = new Float64Array(stations.length).fill(-1);
      let lo = -Infinity, hi = stations[0] - reach, active = -1, lettering;
      const warning = 6, delay = 2;
      let panel, canvas, ink, texture, addressee = "", replay = null;
      const nameAt = (i) => i === warning ? (replay ? replay.name : driverBook.name) || "" : "";
      const language = () => replay?.language ?? langCode();
      function prepare(camera) {
        canvas = document.createElement("canvas");
        canvas.width = 1920;
        canvas.height = 688;
        ink = canvas.getContext("2d", { alpha: false });
        texture = new T2.CanvasTexture(canvas);
        const material = new T2.ShaderMaterial({
          uniforms: { mask: { value: texture }, amount: { value: 0 }, vapor: { value: 0 }, reply: { value: 1 }, veil: { value: 0 }, drift: { value: 0 }, nearInk: { value: 0 } },
          transparent: true,
          depthWrite: false,
          toneMapped: false,
          fog: false,
          blending: T2.CustomBlending,
          blendSrc: T2.OneFactor,
          blendDst: T2.OneFactor,
          blendSrcAlpha: T2.ZeroFactor,
          blendDstAlpha: T2.OneFactor,
          vertexShader: `
       varying vec2 uv0;
       void main(){
         uv0=uv;
         gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
       }`,
          fragmentShader: `
       uniform sampler2D mask;
       uniform float amount,vapor,reply,veil,drift,nearInk;
       varying vec2 uv0;
       float noiseHash(vec2 q){
         vec3 p=fract(q.xyx*vec3(.1031,.103,.0973));
         p+=dot(p,p.yzx+33.33);
         return fract((p.x+p.y)*p.z);
       }
       float field(vec2 q){
         vec2 cell=floor(q),p=fract(q);
         p=p*p*(3.-2.*p);
         return mix(mix(noiseHash(cell),noiseHash(cell+vec2(1.,0.)),p.x),
           mix(noiseHash(cell+vec2(0.,1.)),noiseHash(cell+vec2(1.)),p.x),p.y);
       }
       void main(){
         float t=vapor;
         vec2 p=uv0;
         // Refraction belongs to the strokes alone. Coordinates are local to
         // the inscription; neither camera motion nor the HUD drives them.
         if(nearInk>0.){
           vec2 cell=(p-.5)*vec2(19.2,6.88);
           vec2 flow=vec2(.19,-.43)*drift;
           vec2 n=vec2(field(cell*vec2(1.3,2.1)+flow),
                       field(cell*vec2(1.65,.84)+flow.yx+4.1))-.5;
           vec2 wave=sin(vec2(5.2*cell.y,3.8*cell.x)+vec2(1.25,-1.05)*drift+2.6*n);
           p+=(n*.115+wave*.015)*nearInk/vec2(19.2,6.88);
         }
         float opacity=1.;
         float level=0.;
         if(t>0.){
           // Advect bright strokes upwards at different speeds. Low frequency
           // curl gives each stroke a tail, fine eddies break up its edges.
           vec2 q=p*vec2(19.2,6.88);
           float plume=field(q*vec2(1.35,.46)-vec2(.21,1.8)*t);
           float swirl=field(q*vec2(2.6,.93)-vec2(-.8,2.4)*t);
           float fine=field(q*vec2(6.6,2.2)-vec2(.2,4.2)*t);
           float age=t*(.35+.98*plume+.42*swirl);
           float side=t*(.36+1.4*(swirl-.5)+.6*(fine-.5));
           p-=vec2(side/19.2,age*(.48+1.38*t)/6.88);
           opacity=(1.-smoothstep(.2,1.,t))*(1.-smoothstep(.35,1.2,age+.5*t*fine));
           float blur=1.+t*2.7;
           vec2 trail=vec2(.002*side,.026*age);
           level=.48*texture2D(mask,p,blur-1.).r+.31*texture2D(mask,p+trail,blur-.45).r+
                 .21*texture2D(mask,p+2.*trail,blur).r;
         }else{
           // In the distance the strokes blend into a low-frequency glow.
           vec2 lines=texture2D(mask,p,veil*2.35).rg;
           level=mix(lines.g,lines.r,reply);
         }
         vec3 red=vec3(1.,.006,.015)+vec3(0.,.026,.03)*level;
         gl_FragColor=vec4(red*level*amount*opacity,0.);
       }`
        });
        panel = new T2.Mesh(new T2.PlaneGeometry(1, 1), material);
        panel.name = "\u0421\u043B\u043E\u0432\u0430 \u0432 \u0442\u0443\u043C\u0430\u043D\u0435";
        panel.renderOrder = 8;
        panel.layers.set(27);
        camera.layers.enable(27);
      }
      function show(i, camera) {
        if (!panel) prepare(camera);
        lettering = language();
        addressee = nameAt(i);
        const rows = (words[lettering] || words.en)[i];
        const personal = addressee ? drawPersonalLantern(ink, addressee, rows[1], lettering) : null;
        const width = personal ? personal.width : lettering === "ja" || lettering === "zh" || lettering === "ar" ? drawLanternScript(ink, rows, lettering) : drawLanternLinework(ink, rows);
        const s = roadStation(stations[i]);
        const size = Math.min(0.0106, 13.3 / width);
        panel.position.set(roadX(s), roadLevel(s) + 2.46 + (rows.length === 2 ? 0.52 : 0), -s);
        panel.rotation.y = -Math.atan(roadSlope(s));
        const glyphSize = size * 0.45;
        panel.scale.set(canvas.width * glyphSize, canvas.height * glyphSize, 1);
        fullSpan = Math.max(0.65, width * size * 0.48);
        firstSpan = personal ? Math.max(0.65, personal.top * size * 0.48) : fullSpan;
        rise = personal ? size * (lettering === "ar" ? 84.5 : 75.5) : 0;
        axis.set(Math.cos(panel.rotation.y), 0, -Math.sin(panel.rotation.y), fullSpan);
        panel.matrixAutoUpdate = false;
        panel.updateMatrix();
        texture.needsUpdate = true;
        if (!panel.parent) world2.add(panel);
      }
      function update(st, camera) {
        const m = st.distance ?? trackDistance(st.s);
        source.w = 0;
        if (m < lo || m >= hi) {
          let i = 0;
          while (i < stations.length && m >= stations[i] + behind) i++;
          const next = i < stations.length ? stations[i] : Infinity;
          if (m < next - reach) {
            lo = i ? stations[i - 1] + behind : -Infinity;
            hi = next - reach;
            if (panel?.parent) world2.remove(panel);
            active = -1;
          } else {
            lo = next - reach;
            hi = next + behind;
            active = i;
            show(i, camera);
          }
        }
        if (active < 0) return;
        const until = stations[active] - m;
        if (lettering !== language() || addressee !== nameAt(active)) show(active, camera);
        const sight = addressee ? Math.max(70, Math.min(96, 2 * st.speed + 12)) : 78;
        if (seen[active] < 0 && until <= sight) seen[active] = st.t;
        const elapsed = seen[active] < 0 ? -1 : st.t - seen[active];
        const age = Math.max(0, elapsed - hold);
        if (age >= dissolve) {
          if (panel.parent) world2.remove(panel);
          return;
        }
        const reply = addressee ? smoothEdge(delay, delay + 0.42, elapsed) : 1;
        const veil = smoothEdge(35, 76, until);
        const fade = smoothEdge(0, 2, until) * (1 - smoothEdge(43, 81, until));
        const u2 = panel.material.uniforms;
        u2.reply.value = reply;
        u2.veil.value = veil;
        const farInk = smoothEdge(17, 54, until);
        u2.amount.value = fade * (1.72 + 0.015 * Math.max(0, until)) * (1 + 1.65 * farInk);
        u2.nearInk.value = (1 - smoothEdge(6, 23, until)) * (1 - smoothEdge(0, 0.35, age / dissolve));
        u2.drift.value = Math.max(0, elapsed);
        u2.vapor.value = age / dissolve;
        const power = smoothEdge(-behind, -6, until) * (1 - smoothEdge(86, reach, until)) * (1 - smoothEdge(0, 0.94, age / dissolve)) * (addressee ? 0.56 + 0.44 * reply : 1);
        axis.w = firstSpan + (fullSpan - firstSpan) * reply;
        source.set(panel.position.x, panel.position.y + rise * (1 - reply), panel.position.z, power);
        panel.visible = until > 0;
      }
      function clearPanel() {
        source.w = 0;
        if (panel?.parent) world2.remove(panel);
        lo = -Infinity;
        hi = stations[0] - reach;
        active = -1;
      }
      update.playback = (view) => {
        replay = view;
      };
      update.reset = () => {
        clearPanel();
        seen.fill(-1);
      };
      update.checkpoint = () => {
        const snapshot = seen.slice();
        return () => {
          clearPanel();
          seen.set(snapshot);
        };
      };
      return update;
    }
