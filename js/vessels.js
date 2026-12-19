/* Üfle — cam formları.
   Her form tek bir profil eğrisidir (yarıçap, yükseklik). WebGL gövdesi, SVG teknik çizimi,
   clip-path penceresi ve parallax siluetleri aynı eğriden üretilir. */
(function () {
  const ring = (r, n = 18) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const a = (i / n) * Math.PI;
      return [Math.max(0, Math.sin(a) * r), -Math.cos(a) * r];
    });

  const PROFILES = {
    damla: ring(0.66),
    balon: ring(0.82),
    laledan: [[0, -1], [0.26, -1], [0.33, -0.975], [0.3, -0.93], [0.17, -0.88], [0.19, -0.82], [0.38, -0.7], [0.53, -0.48], [0.52, -0.26], [0.36, -0.04], [0.19, 0.14], [0.125, 0.36], [0.11, 0.62], [0.13, 0.82], [0.2, 0.95], [0.27, 1]],
    kandil: [[0, -1], [0.3, -1], [0.38, -0.97], [0.3, -0.88], [0.2, -0.76], [0.3, -0.66], [0.56, -0.48], [0.66, -0.24], [0.6, 0], [0.4, 0.2], [0.3, 0.32], [0.36, 0.5], [0.52, 0.76], [0.68, 1]],
    incebelli: [[0, -1], [0.34, -1], [0.45, -0.96], [0.54, -0.8], [0.56, -0.58], [0.48, -0.3], [0.375, -0.04], [0.345, 0.14], [0.385, 0.4], [0.48, 0.72], [0.54, 1]],
    gulabdan: [[0, -1], [0.3, -1], [0.34, -0.97], [0.16, -0.86], [0.15, -0.8], [0.36, -0.66], [0.47, -0.46], [0.39, -0.26], [0.17, -0.08], [0.08, 0.12], [0.052, 0.45], [0.04, 0.8], [0.052, 0.92], [0.095, 0.97], [0.05, 1]],
    kase: [[0, -0.58], [0.28, -0.58], [0.34, -0.55], [0.26, -0.46], [0.34, -0.38], [0.62, -0.24], [0.84, 0], [0.93, 0.3], [0.95, 0.42], [0.99, 0.5]],
    surahi: [[0, -1], [0.44, -1], [0.56, -0.95], [0.66, -0.74], [0.64, -0.46], [0.46, -0.16], [0.26, 0.1], [0.19, 0.32], [0.2, 0.58], [0.28, 0.82], [0.4, 1]],
    vazo: [[0, -1], [0.26, -1], [0.32, -0.95], [0.34, -0.7], [0.42, -0.3], [0.56, 0.15], [0.58, 0.45], [0.44, 0.7], [0.28, 0.8], [0.26, 0.88], [0.4, 1]],
    karpuz: [[0, -0.74], [0.3, -0.74], [0.38, -0.71], [0.36, -0.64], [0.6, -0.52], [0.82, -0.2], [0.86, 0.1], [0.72, 0.4], [0.46, 0.58], [0.31, 0.65], [0.31, 0.73], [0.38, 0.8]]
  };

  const cr = (a, b, c, d, t) => {
    const t2 = t * t, t3 = t2 * t;
    return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3);
  };

  // Kontrol noktaları -> Catmull-Rom -> eşit yay uzunluğunda n örnek
  function resample(pts, n) {
    const fine = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      for (let k = 0; k < 24; k++) {
        const t = k / 24;
        fine.push([Math.max(0, cr(p0[0], p1[0], p2[0], p3[0], t)), cr(p0[1], p1[1], p2[1], p3[1], t)]);
      }
    }
    fine.push(pts[pts.length - 1].slice());
    const len = [0];
    for (let i = 1; i < fine.length; i++) len[i] = len[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]);
    const total = len[len.length - 1], out = [];
    let j = 0;
    for (let i = 0; i < n; i++) {
      const target = (i / (n - 1)) * total;
      while (j < fine.length - 2 && len[j + 1] < target) j++;
      const span = len[j + 1] - len[j] || 1, t = (target - len[j]) / span;
      out.push([fine[j][0] + (fine[j + 1][0] - fine[j][0]) * t, fine[j][1] + (fine[j + 1][1] - fine[j][1]) * t]);
    }
    return out;
  }

  const names = Object.keys(PROFILES);
  const GLN = 256, SVN = 72;
  const gl = {}, sv = {};
  names.forEach((k) => { gl[k] = resample(PROFILES[k], GLN); sv[k] = resample(PROFILES[k], SVN); });

  // İki form arasında ara profil (WebGL'deki karışımla aynı)
  function blend(a, b, m) {
    const A = sv[a], B = sv[b];
    return A.map((p, i) => [p[0] + (B[i][0] - p[0]) * m, p[1] + (B[i][1] - p[1]) * m]);
  }

  // Profil -> kapalı SVG yolu. cx, cy merkez, u birim başına piksel
  function path(pts, cx, cy, u) {
    let d = "";
    const f = (n) => n.toFixed(1);
    for (let i = 0; i < pts.length; i++) d += (i ? "L" : "M") + f(cx + pts[i][0] * u) + " " + f(cy - pts[i][1] * u);
    for (let i = pts.length - 1; i >= 0; i--) d += "L" + f(cx - pts[i][0] * u) + " " + f(cy - pts[i][1] * u);
    return d + "Z";
  }

  const bounds = (pts) => {
    let r = 0, lo = 9, hi = -9;
    for (const p of pts) { if (p[0] > r) r = p[0]; if (p[1] < lo) lo = p[1]; if (p[1] > hi) hi = p[1]; }
    return { r, lo, hi };
  };

  const reach = {}; names.forEach((k) => (reach[k] = bounds(sv[k]).r));
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

  /* Koleksiyon. tint: camın soğurduğu renk, bg: kart ve sayfa rengi */
  const PIECES = [
    { id: "bulbul", ad: "Bülbül", form: "laledan", teknik: "burgulu", renk: "Kobalt", boy: 24, hacim: "0,4 L", sure: "3 saat", tint: "#2346ff", cB: "#1433d6", bg: ["#ffa9c2", "#ff7fa6", "#ffd2cf"], ink: "#4d0622", stripes: 1, ns: 14, twist: 7,
      metin: "Tek bir lale için. Opal ve kobalt çubuklar gövdeye sarılır, sonra boyun çekilirken burgu incelir." },
    { id: "ince", ad: "İnce", form: "incebelli", teknik: "düz", renk: "Altın yakutu", boy: 9, hacim: "0,1 L", sure: "20 dakika", tint: "#f01545", body: 0.2, cB: "#b80a3a", bg: ["#ffc52e", "#ffae12", "#ffe07a"], ink: "#4a1500", stripes: 0, ns: 12, twist: 0,
      metin: "Çay bardağı. Beli parmakla kavrayacak kadar ince, dibi çayı sıcak tutacak kadar kalın." },
    { id: "kandil", ad: "Kandil", form: "kandil", teknik: "burgulu", renk: "Bakır", boy: 31, hacim: "1,8 L", sure: "5 saat", tint: "#10c9bb", body: 0.35, cB: "#08877f", bg: ["#07566b", "#053c55", "#0c8a8c"], ink: "#e8fffb", stripes: 1, ns: 18, twist: -5,
      metin: "İçine yağ değil, artık ampul konuyor. Çizgiler yandığında duvara dönen bir gölge bırakır." },
    { id: "sis", ad: "Sis", form: "gulabdan", teknik: "düz", renk: "Manganez", boy: 27, hacim: "0,2 L", sure: "2 saat", tint: "#8d3cff", cB: "#6a1fd0", bg: ["#cfc0ff", "#b39bff", "#f0dcff"], ink: "#2a0a66", stripes: 0, ns: 10, twist: 0,
      metin: "Gülabdan. Boyun dört milimetreye iner; gül suyu dökülmez, serpilir." },
    { id: "dalga", ad: "Dalga", form: "kase", teknik: "yivli", renk: "Uranyum", boy: 14, hacim: "2,6 L", sure: "4 saat", tint: "#c9f21a", body: 0.95, cB: "#8fbf00", bg: ["#3d1166", "#270848", "#6a2a9c"], ink: "#f4ecff", stripes: 0, ns: 10, twist: 2.2, ribs: 1,
      metin: "Kalıba üflenen on sekiz yiv, açılırken dalgaya döner. Mor ışıkta kendi kendine parlar." },
    { id: "nar", ad: "Nar", form: "karpuz", teknik: "yivli", renk: "Selenyum", boy: 19, hacim: "3,1 L", sure: "4 saat", tint: "#ff4a14", cB: "#d42a00", bg: ["#ffd7cb", "#ffb9a6", "#fff0e4"], ink: "#5c1200", stripes: 0, ns: 10, twist: 0.6, ribs: 1,
      metin: "Fırından sarı çıkar, ikinci ısıtmada kızarır. Aynı tonu iki kez tutturmak zordur." },
    { id: "bogaz", ad: "Boğaz", form: "surahi", teknik: "burgulu", renk: "Demir", boy: 28, hacim: "1,5 L", sure: "5 saat", tint: "#1fbf74", body: 0.55, cB: "#0a7d48", bg: ["#1433d6", "#0b1fa0", "#3f6bff"], ink: "#f4f1fa", stripes: 1, ns: 16, twist: 4,
      metin: "Sürahi. Boynu elin ölçüsüne, gövdesi sofranın ortasına göre." },
    { id: "kehribar", ad: "Kehribar", form: "vazo", teknik: "yivli", renk: "Kükürt", boy: 33, hacim: "1,9 L", sure: "4 saat", tint: "#ffa01e", body: 0.8, cB: "#d87400", bg: ["#7a0c33", "#520321", "#b01a4e"], ink: "#ffe9ef", stripes: 0, ns: 10, twist: -1.6, ribs: 1,
      metin: "Omzu geniş, ayağı dar. Yivler yukarı çıktıkça hafifçe sola yatar." }
  ];

  window.UFLE = { PROFILES, names, GLN, gl, sv, blend, path, bounds, reach, hex, PIECES };
})();
