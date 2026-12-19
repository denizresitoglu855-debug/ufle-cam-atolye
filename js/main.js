/* Üfle — sahne yönetimi (GSAP)
   Kaydırma konumu tek bir "hikâye" durumuna çevrilir; WebGL, SVG ve metin hep o durumu okur. */
(function () {
  // yenilemede hep baştan: ScrollTrigger kaydırma hafızasını geri yüklemesin
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  gsap.registerPlugin(ScrollTrigger, SplitText, MorphSVGPlugin, DrawSVGPlugin, Flip, CustomEase);
  const U = window.UFLE, G = U.gfx, V = U.view;
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const root = document.documentElement;
  const clamp = gsap.utils.clamp, map = (p, a, b) => clamp(0, 1, (p - a) / (b - a)), lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);
  const rgb = (a) => `rgb(${a.map((v) => Math.round(v * 255)).join(",")})`;
  const fmt = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, ".");
  const fine = matchMedia("(hover:hover) and (pointer:fine)").matches;
  CustomEase.create("cam", "M0,0 C0.16,0.9 0.2,1 1,1");

  /* ---------- hareket tercihi ---------- */
  let pref = null; try { pref = localStorage.getItem("ufle-hareket"); } catch (e) {}
  const motion = pref ? pref === "1" : !matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (motion) root.classList.add("force-motion");
  const tog = $(".motion-toggle"); tog.textContent = motion ? "Hareketi azalt" : "Hareketi aç";
  tog.addEventListener("click", () => { try { localStorage.setItem("ufle-hareket", motion ? "0" : "1"); } catch (e) {} scrollTo(0, 0); location.reload(); });

  /* ---------- içerik üretimi ---------- */
  let sid = 0;
  function silhouette(form, color, lines) {
    const p = U.sv[form], b = U.bounds(p), u = 100, id = "sil" + sid++;
    const inner = p.filter((q) => q[0] > 0.05 && q[1] > b.lo + 0.1 && q[1] < b.hi - 0.05).map((q, i) => (i ? "L" : "M") + (-q[0] * 72).toFixed(1) + " " + (-q[1] * u).toFixed(1)).join("");
    let rods = "";
    if (lines) for (let k = -5; k <= 5; k++) { let d = ""; p.forEach((q, i) => { const a = k * 0.46 + q[1] * 1.25; d += (i ? "L" : "M") + (Math.sin(clamp(-1.57, 1.57, a)) * q[0] * u).toFixed(1) + " " + (-q[1] * u).toFixed(1); }); rods += `<path d="${d}" fill="none" stroke="#fff" stroke-width="3.2" opacity=".75"/>`; }
    const B = b.r * u + 3;
    return `<svg viewBox="${-B} ${-b.hi * u - 3} ${B * 2} ${(b.hi - b.lo) * u + 6}" aria-hidden="true"><defs><clipPath id="${id}"><path d="${U.path(p, 0, 0, u)}"/></clipPath></defs>
      <path class="sil" d="${U.path(p, 0, 0, u)}" fill="${color}"/><g clip-path="url(#${id})">${rods}<rect x="${-B}" y="${-b.lo * u - 9}" width="${B * 2}" height="12" fill="${color}" opacity=".7"/></g>
      <path d="${inner}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55"/></svg>`;
  }

  const batch = $(".batch-grid");
  batch.innerHTML = Array.from("S".repeat(72) + "N".repeat(14) + "C".repeat(10) + "+".repeat(4)).map((c) => `<span data-k="${c}">${c}</span>`).join("");

  $$(".marquee i").forEach((i) => (i.innerHTML = silhouette(i.dataset.form, "currentColor", i.dataset.form === "laledan" || i.dataset.form === "kandil")));
  const rows = $$(".marquee").map((m) => {
    const inner = $(".marquee-in", m), set = document.createElement("div"); set.className = "marquee-set"; set.append(...inner.childNodes); inner.append(set);
    for (let k = 0; k < 2; k++) { const c = set.cloneNode(true); c.setAttribute("aria-hidden", "true"); inner.append(c); }
    return { inner, set, dir: +m.dataset.dir, x: 0 };
  });

  const SHELF = [
    ["surahi", "#2f5bff", 43, 12, 92, 0.35, 1], ["kandil", "#ffc21a", 55, 34, 78, 0.8, 0], ["incebelli", "#f2356f", 68, 6, 56, 0.55, 0],
    ["gulabdan", "#8b4dff", 76, 30, 98, 1.2, 0], ["karpuz", "#12c4b4", 63, 58, 62, 0.45, 1], ["laledan", "#ff6a2b", 86, 4, 92, 0.7, 1], ["kase", "#f2356f", 38, 78, 46, 1.35, 0]
  ];
  const narrow = innerWidth < 760;
  $(".shelf-items").innerHTML = SHELF.map(([f, c, l, t, h, sp, ln]) => {
    const b = U.bounds(U.sv[f]), H = h * (narrow ? 0.58 : 1);
    return `<div data-speed="${sp}" style="left:${narrow ? (l - 38) * 1.5 - 8 : l}%;top:${narrow ? 34 + t * 0.62 : t}%;height:${H * (b.hi - b.lo) / 2}vh;width:${H * b.r}vh">${silhouette(f, c, ln)}</div>`;
  }).join("");

  const ORDER = ["bulbul", "ince", "kandil", "sis", "nar", "dalga", "bogaz", "kehribar"];
  const PIECES = ORDER.map((id) => U.PIECES.find((p) => p.id === id));
  const grid = $(".grid");
  grid.innerHTML = PIECES.map((p, i) => `<a class="card${i === 0 ? " big" : p.id === "dalga" ? " wide" : ""}" href="#eser-${p.id}" data-id="${p.id}" data-flip-id="${p.id}" data-t="${p.teknik}" aria-label="${p.ad}, ${p.teknik}, ${p.renk}. Parçayı aç">
    <span class="card-in" style="--c:${p.bg[0]};--i:${p.ink}"><canvas width="${G ? G.CARD[0] : 4}" height="${G ? G.CARD[1] : 5}"></canvas><span class="card-t"><b>${p.ad}</b><span>${p.renk}</span></span></span></a>`).join("");
  const cards = $$(".card").map((el, i) => ({ el, p: PIECES[i], inner: $(".card-in", el), ctx: $("canvas", el).getContext("2d"), ry: 0.5, v: 0, hot: false, live: 0, dirty: true }));
  if (!G) cards.forEach((c) => { $("canvas", c.el).outerHTML = `<span class="card-sil">${silhouette(c.p.form, c.p.tint, c.p.stripes)}</span>`; });

  const MOVES = [["Parallax scrolling", "raf"], ["Morphing", "kalip"], ["Magnetic hover", "son"], ["Liquid animation", "giris"], ["Glassmorphism", "tavlama"], ["3D tilt", "koleksiyon"], ["Text reveal", "kum"], ["Clip-path reveal", "pencere-acilis"], ["Stagger animation", "harman"], ["Elastic animation", "iplik"], ["Scroll-triggered animation", "kalip"], ["Infinite marquee", "renk"], ["Gradient flow", "ates"], ["Blur reveal", "nefes"], ["Image distortion", "pencere"], ["Particle animation", "kum"], ["Kinetic typography", "ates"], ["SVG path animation", "tavlama"], ["FLIP animation", "koleksiyon"], ["Page transition", "eser-kandil"], ["ASCII hybrid", "ascii"]];
  $(".moves").innerHTML = MOVES.map(([n, h], i) => `<li><a href="#${h}">${n}<span aria-hidden="true">${i < MOVES.length - 1 ? "," : "."}</span></a></li>`).join("");

  /* ---------- hikâye: renkler ve durumlar ---------- */
  const PAL = [
    { c: ["#1433d6", "#0b1fa0", "#3d6bff"], ink: "#f4f1fa" }, // 0 kobalt
    { c: ["#101857", "#0a0f3c", "#2440c8"], ink: "#f4f1fa" }, // 1 gece
    { c: ["#ff5a12", "#f02c06", "#ffb41f"], ink: "#3b0413" }, // 2 eriyik
    { c: ["#ffa3bb", "#ff7c94", "#ffd9c4"], ink: "#6e0a2c" }, // 3 nefes
    { c: ["#f5f3fb", "#dfe5ff", "#ffe6ee"], ink: "#1433d6" }, // 4 opal
    { c: ["#067a78", "#04506b", "#12aa95"], ink: "#f0fffb" }  // 5 bakır
  ].map((p) => ({ c: p.c.map(U.hex), ink: U.hex(p.ink) }));
  const CLEAR = [0.74, 0.87, 1], KOB = [0.12, 0.26, 1], WARM = [1, 0.62, 0.35], TURQ = [0.3, 0.95, 0.88], WHITE = [0.97, 0.96, 1], BLUE = [0.1, 0.2, 0.86], SKY = [0.42, 0.62, 1];

  // [bölüm, ilerleme, ekran kayması, değişenler, dar ekranda değişenler]
  const KEYS = [
    ["#giris", 0, 0, { shape: "laledan", x: 0, y: -0.02, s: 1.02, rx: 0.1, rz: 0, heat: 0, noise: 0, stripes: 1, twist: 6, dens: 0.5, body: 0, tint: CLEAR, cB: SKY, sand: 0, word: 1, wo: 0, wk: 1, drip: 0, ascii: 0, lens: 1, pal: 0, temp: 24 }, { s: 0.72, y: 0.1 }],
    ["#giris", 0.5, 0, { s: 1.16, twist: 9, drip: 0.12, rz: -0.06 }, { s: 0.88, y: 0.1 }],
    ["#giris", 1, 0, { s: 1.06, twist: 12, drip: 1, ascii: 0.75, lens: 0.4, pal: 0.35 }, { s: 0.8, y: 0.06 }],
    ["#kum", 0, -0.35, { word: 0, ascii: 1, lens: 0, pal: 0.85 }, { y: -0.1 }],
    ["#kum", 0.06, 0, { ascii: 1, sand: 0, pal: 1, rz: 0.05, s: 0.98 }, { s: 0.74, y: -0.3 }],
    ["#kum", 0.16, 0, { ascii: 0, sand: 0.16, stripes: 1 }],
    ["#kum", 0.52, 0, { sand: 1, temp: 24 }],
    ["#kum", 0.99, 0, { sand: 1, temp: 60, pal: 1 }],
    ["#kum", 1, 0, { shape: "damla", stripes: 0, twist: 0, s: 1.15, y: -0.02, heat: 0.4 }, { s: 0.82, y: -0.05 }],
    ["#ates", 0, -0.2, { sand: 1, heat: 1, pal: 1.35, temp: 700 }],
    ["#ates", 0.3, 0, { sand: 0, heat: 1, noise: 0.1, pal: 2, temp: 1450 }],
    ["#ates", 1, 0, { s: 1.3, noise: 0.14, heat: 1.02, temp: 1450 }, { s: 0.95 }],
    ["#nefes", 0, 0.05, { shape: "balon", rz: 0, x: 0.46, s: 0.34, noise: 0.05, heat: 0.92, pal: 2.8, temp: 1150, tint: WARM }, { x: 0, y: 0.5, s: 0.3 }],
    ["#nefes", 0.2, 0, { s: 0.42, pal: 3 }],
    ["#nefes", 0.9, 0, { s: 1.08, noise: 0.012, heat: 0.5, temp: 1060 }, { x: 0, y: 0.42, s: 0.66 }],
    ["#kalip", 0, -0.1, { shape: "laledan", x: 0, y: 0, s: 0.86, heat: 0.4, noise: 0, pal: 3.8, temp: 980, tint: KOB, cB: BLUE, dens: 0.7, rx: 0.02 }, { y: 0.2, s: 0.56 }],
    ["#kalip", 0.07, 0, { pal: 4, heat: 0.12, temp: 900 }],
    ["#kalip", 0.17, 0, { heat: 0, stripes: 1, twist: 6 }],
    ["#kalip", 0.21, 0, { stripes: 0.7 }],
    ["#kalip", 0.29, 0, { shape: "kandil", stripes: 1, twist: -5, temp: 860 }],
    ["#kalip", 0.39, 0, { stripes: 0.6 }],
    ["#kalip", 0.47, 0, { shape: "incebelli", stripes: 0, twist: 0, temp: 820 }],
    ["#kalip", 0.72, 0, { temp: 800 }],
    ["#kalip", 0.9, 0, { shape: "kandil", x: 0.6, y: 0.02, s: 0.95, pal: 5, heat: 0.75, stripes: 0.5, twist: -4, tint: TURQ, cB: [0.02, 0.42, 0.5], dens: 0.6, body: 0.45, temp: 1100 }, { x: 0, y: 0.62, s: 0.62 }],
    ["#tavlama", 0.1, 0, { heat: 0.72, temp: 1100 }],
    ["#tavlama", 0.34, 0, { heat: 0.06, stripes: 1 }],
    ["#tavlama", 0.9, 0, { heat: 0, twist: -8, temp: 24, rz: 0.04 }],
    ["#renk", 0, -0.9, {}],
    ["#renk", 0, -0.1, { y: 2.6, pal: 5 }, { y: 2.6 }],
    ["#koleksiyon", 0, 0, { shape: "laledan", x: 0, y: -2.6, s: 1, pal: 0, heat: 0, twist: 6, tint: CLEAR, cB: SKY, dens: 0.5, body: 0, stripes: 1, rx: 0.1, rz: 0 }, { y: -2.6, s: 0.8 }],
    ["#son", 0, -0.6, { word: 1, wo: 0.12, wk: 0.82, drip: 0.9, ascii: 1, y: -1.6 }, { y: -1.2 }],
    ["#son", 0.35, 0, { y: 0.1, s: 0.94, drip: 0, ascii: 0.78, lens: 0.5 }, { y: -0.08, s: 0.54, wo: -0.05, wk: 0.8 }],
    ["#son", 1, 0, { ascii: 0.5, twist: 9 }]
  ];
  let frames = [], vh = innerHeight, vw = root.clientWidth, gh = innerHeight, aspect = 1, portrait = false;
  const track = {};
  const rectTop = (el) => el.getBoundingClientRect().top + scrollY;
  function measure() {
    vh = innerHeight; vw = root.clientWidth; gh = $("#gl").clientHeight || vh; aspect = vw / gh; portrait = aspect < 0.85;
    $$("section[id]").forEach((el) => (track[el.id] = { top: rectTop(el), h: el.offsetHeight }));
    let st = {};
    frames = KEYS.map(([sel, f, o, d, m]) => {
      const t = track[sel.slice(1)]; st = Object.assign({}, st, d, portrait && m ? m : {});
      const k = Object.assign({}, st); if (!portrait && aspect < 1.5) { k.s *= lerp(0.8, 1, map(aspect, 0.85, 1.5)); }
      k.at = t.top + f * (t.h - vh) + o * vh; return k;
    });
    for (let i = 1; i < frames.length; i++) frames[i].at = Math.max(frames[i].at, frames[i - 1].at + 1);
  }
  const prog = (id) => { const t = track[id]; return clamp(0, 1, (scrollY - t.top) / Math.max(1, t.h - vh)); };
  const story = {};
  function tell(y) {
    let i = 0; while (i < frames.length - 2 && y >= frames[i + 1].at) i++;
    const a = frames[i], b = frames[i + 1], t = smooth(map(y, a.at, b.at));
    for (const k in b) {
      const p = a[k], q = b[k];
      if (k === "shape") { story.a = p; story.b = q; story.mix = t; }
      else if (Array.isArray(q)) story[k] = q.map((v, n) => lerp(p[n], v, t));
      else story[k] = lerp(p, q, t);
    }
    const j = Math.min(PAL.length - 1, Math.floor(story.pal)), P = PAL[j], Q = PAL[Math.min(PAL.length - 1, j + 1)], f = story.pal - j;
    story.c = P.c.map((c, n) => c.map((v, m) => lerp(v, Q.c[n][m], f))); story.ink = P.ink.map((v, n) => lerp(v, Q.ink[n], f));
  }

  /* ---------- yumuşak kaydırma ---------- */
  ScrollTrigger.clearScrollMemory("manual");
  let lenis = null, vel = 0;
  if (motion) { lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 }); lenis.on("scroll", ScrollTrigger.update); lenis.stop(); }
  gsap.ticker.lagSmoothing(0);
  const jump = (y) => { lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y); ScrollTrigger.update(); };

  /* ---------- erimiş cam geçişi ---------- */
  const pours = $$(".pour path"), PN = 9; let pouring = false;
  function pourPath(pts, up) {
    let d = `M0 ${up ? 100 : 0} V${pts[0].toFixed(2)}`;
    for (let i = 0; i < PN - 1; i++) { const x = ((i + 1) / (PN - 1)) * 100, c = x - 50 / (PN - 1); d += ` C${c.toFixed(2)} ${pts[i].toFixed(2)} ${c.toFixed(2)} ${pts[i + 1].toFixed(2)} ${x.toFixed(2)} ${pts[i + 1].toFixed(2)}`; }
    return d + ` V${up ? 100 : 0}Z`;
  }
  function pour(mid, skipIn) {
    if (!motion) { mid && mid(); return Promise.resolve(); }
    if (pouring) return Promise.resolve();
    pouring = true;
    return new Promise((done) => {
      const layers = pours.map(() => Array(PN).fill(0)), tl = gsap.timeline({ onComplete() { pours.forEach((p) => p.setAttribute("d", "")); pouring = false; done(); } });
      const run = (up, at) => {
        const delay = Array.from({ length: PN }, () => Math.random() * 0.28);
        layers.forEach((pts, L) => {
          const o = (up ? 2 - L : L) * 0.11;
          if (up) tl.call(() => pts.fill(0), null, at);
          for (let i = 0; i < PN; i++) tl.fromTo(pts, { [i]: 0 }, { [i]: 100, duration: 0.72, ease: up ? "power2.in" : "power2.inOut", immediateRender: false }, at + o + delay[i]);
          const prx = { v: 0 };
          tl.fromTo(prx, { v: 0 }, { v: 1, duration: 1.24, ease: "none", immediateRender: false, onUpdate: () => pours[L].setAttribute("d", pourPath(pts, up)) }, at);
        });
      };
      if (!skipIn) run(false, 0);
      else pours.forEach((p) => p.setAttribute("d", "M0 0H100V100H0Z"));
      const m = skipIn ? 0.02 : 1.26;
      tl.call(() => mid && mid(), null, m);
      run(true, m + 0.08);
    });
  }

  /* ---------- bağlantılar ---------- */
  const GOTO = { giris: ["giris", 0], kum: ["kum", 0.28], harman: ["kum", 0.42], ascii: ["kum", 0.05], ates: ["ates", 0.5], nefes: ["nefes", 0.86], kalip: ["kalip", 0.2], "pencere-acilis": ["kalip", 0.62], pencere: ["kalip", 0.94], tavlama: ["tavlama", 0.55], son: ["son", 0.95] };
  function targetY(id) {
    measure(); const g = GOTO[id];
    if (g) { const t = track[g[0]]; return t.top + g[1] * (t.h - vh); }
    const el = document.getElementById(id); return el ? rectTop(el) - vh * 0.06 : 0;
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const id = a.getAttribute("href").slice(1); e.preventDefault();
    if (id.startsWith("eser-")) { history.pushState(null, "", "#" + id); route(a); return; }
    if (view.open) { history.pushState(null, "", "#" + id); view.y = targetY(id); route(); return; }
    const y = targetY(id), go = () => jump(y);
    if (Math.abs(y - scrollY) < vh * 1.2 && lenis) lenis.scrollTo(y, { duration: 1.2 }); else pour(go);
    const el = document.getElementById(id); if (el) { el.tabIndex = -1; el.focus({ preventScroll: true }); el.style.outline = "none"; }
  });

  /* ---------- metin ---------- */
  function texts() {
    if (!motion) return;
    $$(".split").forEach((el) => SplitText.create(el, {
      type: "lines,words", mask: "lines", linesClass: "line", autoSplit: true,
      onSplit: (s) => gsap.from(s.words, { yPercent: 115, rotate: 7, transformOrigin: "0% 100%", duration: 1.15, ease: "cam", stagger: 0.07, scrollTrigger: { trigger: el, start: "top 84%", toggleActions: "play none none reverse" } })
    }));
    gsap.to([".hero-text", ".blow"], { autoAlpha: 0, ease: "none", scrollTrigger: { trigger: "#giris", start: "18% top", end: "48% top", scrub: true } });
    $$(".split-p").forEach((el) => SplitText.create(el, {
      type: "lines", mask: "lines", linesClass: "line", autoSplit: true,
      onSplit: (s) => gsap.from(s.lines, { yPercent: 105, duration: 1, ease: "cam", stagger: 0.09, delay: 0.25, scrollTrigger: { trigger: el, start: "top 88%", toggleActions: "play none none reverse" } })
    }));
    // harman: merkezden dışa, sırayla
    gsap.from(".batch-grid span", { scale: 0, rotate: () => gsap.utils.random(-180, 180), y: () => gsap.utils.random(60, 220), opacity: 0, ease: "back.out(2.2)", duration: 0.5, stagger: { each: 0.018, grid: [5, 20], from: "start", axis: "x" }, scrollTrigger: { trigger: "#kum", start: "8% top", end: "46% bottom+=20%", scrub: 0.6 } });
    gsap.from(".batch figcaption span", { x: 30, opacity: 0, stagger: 0.1, duration: 0.6, ease: "cam", scrollTrigger: { trigger: "#kum", start: "22% top", toggleActions: "play none none reverse" } });
    gsap.from(".fire-copy", { y: 40, opacity: 0, duration: 0.9, ease: "cam", scrollTrigger: { trigger: "#ates", start: "20% top", toggleActions: "play none none reverse" } });
    // nefes: camın buğusu çözülür
    const bw = SplitText.create(".blur-words", { type: "words", wordsClass: "w" });
    gsap.fromTo(bw.words, { filter: "blur(22px)", opacity: 0, scale: 1.25 }, { filter: "blur(0px)", opacity: 1, scale: 1, ease: "power2.out", duration: 1, stagger: 0.28, scrollTrigger: { trigger: "#nefes", start: "top 30%", end: "82% bottom", scrub: 0.4 } });
    gsap.from(".window-copy p", { opacity: 0, y: 24, duration: 0.8, paused: true });
    gsap.from(".end-side > *", { y: 50, opacity: 0, duration: 1, ease: "cam", stagger: 0.1, scrollTrigger: { trigger: "#son", start: "12% top", toggleActions: "play none none reverse" } });
    const et = SplitText.create(".end-title", { type: "words,chars", mask: "words", wordsClass: "line" });
    gsap.from(et.chars, { yPercent: 120, duration: 1.1, ease: "elastic.out(1,.75)", stagger: 0.025, scrollTrigger: { trigger: "#son", start: "12% top", toggleActions: "play none none reverse" } });
    gsap.from(".moves li", { yPercent: 70, opacity: 0, ease: "cam", duration: 0.9, stagger: 0.035, scrollTrigger: { trigger: ".moves", start: "top 82%", toggleActions: "play none none reverse" } });
    // raf: her cam kendi hızında
    $$(".shelf-items div").forEach((d, i) => {
      const s = +d.dataset.speed;
      gsap.fromTo(d, { y: () => innerHeight * s * 0.62, rotate: (i % 2 ? 5 : -5) }, { y: () => -innerHeight * s * 0.62, rotate: (i % 2 ? -5 : 5), ease: "none", scrollTrigger: { trigger: "#raf", start: "top bottom", end: "bottom top", scrub: true, invalidateOnRefresh: true } });
    });
    // kartlar
    gsap.set(".card", { transformPerspective: 1200 });
    ScrollTrigger.batch(".card", { start: "top 92%", once: true, onEnter: (els) => { gsap.fromTo(els, { y: 140, rotationX: -38, scale: 0.86, opacity: 0 }, { y: 0, rotationX: 0, scale: 1, opacity: 1, duration: 1.25, ease: "elastic.out(1,.82)", stagger: 0.09, clearProps: "transform,opacity" }); els.forEach((el) => { const c = cards.find((q) => q.el === el); c.v = 5; c.live = 1.6; }); } });
    gsap.set(".card", { opacity: 0 });
  }

  /* ---------- kinetik yazı ---------- */
  const kins = $$(".kin").map((el) => { const t = Array.from(el.textContent); el.innerHTML = t.map((c) => `<b>${c}</b>`).join(""); return { el, ch: $$("b", el), w: t.map(() => 100) }; });
  function kinetic(p, pull) {
    kins.forEach((k, r) => {
      const n = k.ch.length, hc = lerp(-0.25, 1.25, map(p, 0.02 + r * 0.12, 0.8 + r * 0.16));
      const raw = k.ch.map((_, i) => { const c = (i + 0.5) / n; let h = Math.exp(-Math.pow((c - hc) / 0.17, 2)); if (pull && fine) h = Math.max(h, 0.8 * Math.exp(-Math.pow((c - G.ptr.x) / 0.13, 2)) * pull[r]); return h; });
      const base = 0.42, sum = raw.reduce((a, b) => a + b + base, 0);
      k.ch.forEach((b, i) => {
        const tw = clamp(50, 150, 50 + ((raw[i] + base) / sum) * n * 47); k.w[i] += (tw - k.w[i]) * 0.22;
        const h = raw[i]; b.style.fontVariationSettings = `"wdth" ${k.w[i].toFixed(1)},"wght" ${Math.round(780 + h * 120)}`;
        b.style.transform = `translateY(${(h * 5).toFixed(2)}%) scaleY(${(1 + h * 0.3).toFixed(3)})`;
      });
    });
  }
  function fitKinetic() { kins.forEach((k) => { k.el.style.fontSize = "100px"; k.el.style.width = "max-content"; const w = k.el.offsetWidth; k.el.style.width = ""; const max = vw - parseFloat(getComputedStyle($(".kinetic")).paddingLeft) * 2; k.el.style.fontSize = Math.min((max / w) * 98, innerHeight * (portrait ? 0.3 : 0.46)) + "px"; }); }

  /* ---------- kalıp defteri + pencere ---------- */
  const dr = { out: $(".draft-out"), axis: $(".draft-axis"), grid: $(".draft-grid"), h: $(".draft-h"), w: $(".draft-w"), ht: $(".draft-ht"), wt: $(".draft-wt"), svg: $(".draft") };
  [dr.out, dr.h, dr.w].forEach((p) => p.setAttribute("pathLength", "1"));
  const arts = $$(".mold-copy article"), win = $(".window"); let artOn = -1, winOn = false;
  const artT = arts.map((a) => (motion ? SplitText.create($("h3", a), { type: "chars", mask: "chars", charsClass: "line" }) : null));
  const wt = motion ? SplitText.create(".window-title", { type: "words,chars", mask: "words", wordsClass: "line" }) : null;
  if (wt) { gsap.set(wt.chars, { yPercent: 120 }); gsap.set(".window-copy p", { opacity: 0, y: 20 }); }
  function setArt(n) {
    if (n === artOn) return; const old = artOn; artOn = n;
    if (old >= 0) { const s = artT[old]; if (s) { gsap.to(s.chars, { yPercent: -120, duration: 0.45, ease: "power2.in", stagger: 0.02, overwrite: true }); gsap.to($("p", arts[old]), { opacity: 0, duration: 0.3, overwrite: true }); gsap.set(arts[old], { visibility: "hidden", delay: 0.62, overwrite: true }); } else arts[old].style.visibility = "hidden"; }
    if (n >= 0) { const s = artT[n]; gsap.set(arts[n], { visibility: "inherit", overwrite: true }); if (s) { gsap.fromTo(s.chars, { yPercent: 120 }, { yPercent: 0, duration: 1, ease: "elastic.out(1,.7)", stagger: 0.035, delay: 0.1, overwrite: true }); gsap.fromTo($("p", arts[n]), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.7, delay: 0.3, ease: "cam", overwrite: true }); } }
  }
  const dash = (el, t) => { el.style.strokeDasharray = t >= 1 ? "none" : "1 1"; el.style.strokeDashoffset = t >= 1 ? 0 : 1 - t; };
  function mold() {
    const p = prog("kalip"), t = track.kalip, seen = scrollY > t.top - vh && scrollY < t.top + t.h;
    if (!seen) {
      if (V) V.on = false; setArt(-1);
      if (winOn) { winOn = false; if (wt) { gsap.set(wt.chars, { yPercent: 120, overwrite: true }); gsap.set(".window-copy p", { opacity: 0, y: 20, overwrite: true }); } }
      return;
    }
    const unit = gh / 2 / 1.35, u = unit * story.s, cx = vw / 2 * (1 + story.x), cy = gh / 2 - story.y * unit;
    const open = map(p, 0.585, 0.75);
    if (open < 1) {
      const pts = U.blend(story.a, story.b, story.mix), b = U.bounds(pts), f = (n) => n.toFixed(1);
      const vis = map(p, 0.0, 0.03); dr.svg.style.opacity = vis;
      const top = cy - b.hi * u, bot = cy - b.lo * u, r = b.r * u, gx = cx + r + (portrait ? 16 : 46), gy = top - 34;
      dr.out.setAttribute("d", U.path(pts, cx, cy, u)); dash(dr.out, map(p, 0.015, 0.13));
      dr.axis.setAttribute("d", `M${f(cx)} ${f(gy - 24)}V${f(bot + 40)}`);
      let g = ""; for (let k = 1; k < 6; k++) { const q = pts[Math.round(pts.length * (0.18 + k * 0.135))]; const y = cy - q[1] * u; g += `M${f(cx - q[0] * u)} ${f(y)}H${f(cx + q[0] * u)}`; }
      dr.grid.setAttribute("d", g); dr.grid.style.opacity = 0.35 * map(p, 0.08, 0.14);
      dr.h.setAttribute("d", `M${f(cx + r * 0.5)} ${f(top)}H${f(gx + 10)}M${f(gx)} ${f(top)}V${f(bot)}M${f(cx + r * 0.5)} ${f(bot)}H${f(gx + 10)}`); dash(dr.h, map(p, 0.07, 0.15));
      dr.w.setAttribute("d", `M${f(cx - r)} ${f(gy - 10)}V${f(gy + 14)}M${f(cx - r)} ${f(gy)}H${f(cx + r)}M${f(cx + r)} ${f(gy - 10)}V${f(gy + 14)}`); dash(dr.w, map(p, 0.09, 0.16));
      const cm = p < 0.21 ? 24 : p < 0.39 ? lerp(24, 31, smooth(map(p, 0.21, 0.29))) : lerp(31, 9, smooth(map(p, 0.39, 0.47)));
      const lab = map(p, 0.12, 0.16) * (1 - map(p, 0.56, 0.585));
      dr.ht.setAttribute("x", f(gx + 12)); dr.ht.setAttribute("y", f((top + bot) / 2 + 6)); dr.ht.textContent = `${Math.round(cm)} cm`; dr.ht.style.opacity = lab;
      dr.wt.setAttribute("x", f(cx + 10)); dr.wt.setAttribute("y", f(gy - 12)); dr.wt.textContent = `${((cm / (b.hi - b.lo)) * b.r * 2).toFixed(1).replace(".", ",")} cm`; dr.wt.style.opacity = lab;
      dr.h.style.opacity = dr.w.style.opacity = 1 - map(p, 0.56, 0.585);
    }
    setArt(p < 0.09 ? -1 : p < 0.25 ? 0 : p < 0.43 ? 1 : p < 0.6 ? 2 : -1);
    // pencere: ince belli bardağın silueti büyür ve manzaraya dönüşür
    if (open > 0) {
      win.style.visibility = "inherit";
      if (open < 1) {
        const pts = U.sv.incebelli, kmax = Math.max(vw * 0.62, vh * 0.3) / (0.3 * u), e = Math.pow(open, 1.35), k = Math.exp(Math.log(Math.max(1.01, kmax)) * e);
        const wy = lerp(cy - 0.1 * u, vh / 2, e);
        win.style.clipPath = `path("${U.path(pts, cx, wy + 0.1 * u * k, u * k)}")`; win.style.opacity = map(open, 0, 0.1);
      } else { win.style.clipPath = "none"; win.style.opacity = 1; }
      if (V) { V.on = true; V.V.zoom = lerp(1.6, 1.08, smooth(open)); V.V.reed = smooth(map(p, 0.79, 0.97)); V.V.ship = lerp(0.02, 0.62, map(p, 0.58, 1)); }
    } else { win.style.visibility = "hidden"; if (V) V.on = false; }
    const on = open > 0.9;
    if (on !== winOn) { winOn = on; if (wt) { gsap.to(wt.chars, { yPercent: on ? 0 : 120, duration: on ? 1.2 : 0.4, ease: on ? "elastic.out(1,.8)" : "power2.in", stagger: on ? 0.018 : 0.004, overwrite: true }); gsap.to(".window-copy p", { opacity: on ? 1 : 0, y: on ? 0 : 20, duration: 0.8, delay: on ? 0.5 : 0, ease: "cam", overwrite: true }); } }
  }

  /* ---------- tavlama eğrisi ---------- */
  const HRS = [[0, 1100], [0.9, 560], [1.6, 540], [3.6, 535], [8.5, 400], [14, 24]];
  const tempAt = (h) => { let i = 0; while (i < HRS.length - 2 && h > HRS[i + 1][0]) i++; const a = HRS[i], b = HRS[i + 1]; return lerp(a[1], b[1], map(h, a[0], b[0])); };
  const cv = { line: $(".curve-line"), ghost: $(".curve-ghost"), dot: $(".curve-dot"), h: $(".curve-h"), t: $(".curve-t") };
  let cw = 640, ch = 220, drawCurve = null; const cl = [0];
  const pt = (h) => [8 + (h / 14) * (cw - 16), ch - 6 - ((tempAt(h) - 24) / 1076) * (ch - 16)];
  function plotCurve() {
    const s = $(".curve svg"); cw = s.clientWidth || 640; ch = s.clientHeight || 220; let cd = "";
    for (let i = 0; i <= 140; i++) { const q = pt(i / 10); cd += (i ? "L" : "M") + q[0].toFixed(1) + " " + q[1].toFixed(1); if (i) { const o = pt((i - 1) / 10); cl[i] = cl[i - 1] + Math.hypot(q[0] - o[0], q[1] - o[1]); } }
    cv.line.setAttribute("d", cd); cv.ghost.setAttribute("d", cd); $(".curve-base").setAttribute("d", `M0 ${ch - 1}H${cw}`);
    if (drawCurve) drawCurve.kill();
    drawCurve = gsap.fromTo(cv.line, { drawSVG: "0% 0%" }, { drawSVG: "0% 100%", duration: 1, ease: "none", paused: true });
  }
  plotCurve();
  let coolT = null;
  function cool() {
    const t = track.tavlama; coolT = null;
    if (scrollY < t.top - vh || scrollY > t.top + t.h) return;
    const h = map(prog("tavlama"), 0.06, 0.92) * 14, i = Math.min(139, Math.floor(h * 10)), f = h * 10 - i;
    drawCurve.progress(lerp(cl[i], cl[i + 1], f) / cl[140]); const q = pt(h); cv.dot.setAttribute("cx", q[0]); cv.dot.setAttribute("cy", q[1]);
    cv.h.textContent = Math.floor(h); cv.t.textContent = fmt(tempAt(h));
    if (scrollY > t.top) coolT = tempAt(h);
  }

  /* ---------- sıvı kenarlar ---------- */
  const eT = $(".edge-top path"), eB = $(".edge-bottom path"), light = $(".light");
  const DT = [[12, 9, 0.5], [34, 12, 0.95], [58, 8, 0.4], [79, 13, 0.8]], DB = [[8, 5, 0.75], [22, 4, 0.35], [39, 7, 1], [56, 4, 0.5], [71, 6, 0.85], [88, 5, 0.6]];
  const edge = (D, amp, tm, base) => { let d = ""; for (let x = 0; x <= 100; x += 1) { let y = base; for (let i = 0; i < D.length; i++) y += D[i][2] * amp * (0.9 + 0.1 * Math.sin(tm * 0.9 + i * 2)) * Math.exp(-Math.pow((x - D[i][0] - Math.sin(tm * 0.4 + i) * 1.2) / D[i][1], 2)); d += (x ? "L" : "M") + x + " " + y.toFixed(2); } return d; };
  function edges(tm) {
    const a = light.getBoundingClientRect(); const k = clamp(-2, 2, vel * 0.03);
    if (a.top < vh * 1.3 && a.top > -vh * 0.3) eT.setAttribute("d", edge(DT, -(2 + 6.2 * map(a.top, 0, vh * 1.1) + k), tm, 9.6) + "L100 10.8L0 10.8Z");
    if (a.bottom < vh * 1.1 && a.bottom > -vh * 0.4) eB.setAttribute("d", edge(DB, 1.5 + 7.5 * map(a.bottom, vh, vh * 0.15) + k, tm, 0.4) + "L100 -.8L0 -.8Z");
    return a;
  }

  /* ---------- üfle: basılı tut ---------- */
  const blow = { v: 0, hold: false, full: 0, crack: 0, busy: false }, btn = $(".blow"), ringEl = $(".blow-ring"), btnT = $("span", btn);
  gsap.set(ringEl, { drawSVG: "0%" });
  function pulse(z, r) { if (!G) return; G.ring.x = 0.5 + story.x / 2; G.ring.y = 0.5 + story.y / 2.7; G.ring.z = z; G.ring.r = r; }
  const start = (e) => { if (blow.busy) return; if (e) e.preventDefault(); gsap.killTweensOf(blow, "v"); blow.hold = true; btnT.textContent = "Üflüyorsun"; gsap.to(btn, { scale: 0.92, duration: 0.3 }); };
  const stop = () => {
    if (!blow.hold) return; blow.hold = false; blow.full = 0;
    gsap.to(blow, { v: 0, duration: 2.2, ease: "elastic.out(1.25,.22)" }); gsap.to(btn, { scale: 1, duration: 1.1, ease: "elastic.out(1.2,.35)" });
    if (blow.v > 0.15) pulse(0.5 * blow.v + 0.1, 0.16 + blow.v * 0.1);
    btnT.textContent = blow.v > 0.6 ? "Biraz daha" : "Basılı tut, üfle";
  };
  function crack() {
    blow.hold = false; blow.busy = true; blow.full = 0; btnT.textContent = "Çatladı"; pulse(0.9, 0.2);
    gsap.timeline({ onComplete() { blow.busy = false; btnT.textContent = "Bir daha dene"; } })
      .to(btn, { scale: 1, duration: 1.1, ease: "elastic.out(1.4,.3)" }, 0).to(blow, { crack: 1, duration: 1.1, ease: "power2.out" }, 0).set(blow, { v: 0 }, 1.1).to(blow, { crack: 0, duration: 1.9, ease: "power2.inOut" }, 1.55);
  }
  btn.addEventListener("pointerdown", (e) => { start(e); try { btn.setPointerCapture(e.pointerId); } catch (x) {} });
  ["pointerup", "pointercancel", "lostpointercapture", "blur"].forEach((n) => btn.addEventListener(n, stop));
  btn.addEventListener("contextmenu", (e) => e.preventDefault());
  btn.addEventListener("keydown", (e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) start(e); });
  btn.addEventListener("keyup", (e) => { if (e.key === " " || e.key === "Enter") stop(); });

  /* ---------- fare ---------- */
  const tilt = { x: 0, y: 0 };
  addEventListener("pointermove", (e) => {
    const x = e.clientX / vw, y = 1 - e.clientY / gh;
    if (G) { if (!G.ptr.live) { G.ptr.px = G.ptr.sx = x; G.ptr.py = G.ptr.sy = y; } G.ptr.x = x; G.ptr.y = y; G.ptr.live = e.pointerType === "mouse" || e.buttons ? 1 : 0; }
    if (V) { V.V.amp = Math.min(1, V.V.amp + Math.hypot(x - V.V.mx, y - V.V.my) * 3.2); V.V.mx = x; V.V.my = y; }
    tilt.x = x - 0.5; tilt.y = y - 0.5;
  }, { passive: true });
  document.addEventListener("pointerleave", () => { if (G) G.ptr.live = 0; });

  if (motion && fine) {
    $$("[data-magnetic]").forEach((el) => {
      const X = gsap.quickTo(el, "x", { duration: 0.9, ease: "elastic.out(1,.45)" }), Y = gsap.quickTo(el, "y", { duration: 0.9, ease: "elastic.out(1,.45)" });
      const R = Math.max(60, 0), k = el.classList.contains("cta") ? 0.42 : 0.3; let on = false;
      addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect(); if (!r.width || r.bottom < -200 || r.top > innerHeight + 200) return;
        const ox = gsap.getProperty(el, "x"), oy = gsap.getProperty(el, "y"), cx = r.left - ox + r.width / 2, cy = r.top - oy + r.height / 2, dx = e.clientX - cx, dy = e.clientY - cy;
        if (Math.abs(dx) < r.width / 2 + R * 0.6 && Math.abs(dy) < r.height / 2 + R * 0.6) { on = true; X(dx * k); Y(dy * k); } else if (on) { on = false; X(0); Y(0); }
      }, { passive: true });
    });
    $$(".shelf-items svg").forEach((s, i) => { const d = (i % 3 + 1) * 16, X = gsap.quickTo(s, "x", { duration: 1.2, ease: "power3" }), Y = gsap.quickTo(s, "y", { duration: 1.2, ease: "power3" }); $("#raf").addEventListener("pointermove", () => { X(-tilt.x * d * 2); Y(tilt.y * d); }); });
  }
  const cta = $(".cta"), fill = $(".cta-fill");
  const ctaAt = (e) => { const r = cta.getBoundingClientRect(); return { x: (e.clientX || r.left + r.width / 2) - r.left, y: (e.clientY || r.top + r.height / 2) - r.top }; };
  cta.addEventListener("pointerenter", (e) => { gsap.set(fill, ctaAt(e)); gsap.to(fill, { scale: 26, duration: 0.9, ease: "power2.out", overwrite: "auto" }); });
  cta.addEventListener("pointerleave", (e) => { gsap.to(fill, Object.assign(ctaAt(e), { scale: 0, duration: 0.6, ease: "power2.in", overwrite: "auto" })); });

  /* ---------- kartlar: 3B eğim, canlı cam, FLIP süzgeç ---------- */
  cards.forEach((c) => {
    if (motion && fine) {
      const o = { duration: 0.9, ease: "elastic.out(1,.6)" }, rx = gsap.quickTo(c.inner, "rotationX", o), ry = gsap.quickTo(c.inner, "rotationY", o), z = gsap.quickTo(c.inner, "z", o);
      gsap.set(c.inner, { transformPerspective: 900 });
      c.el.addEventListener("pointermove", (e) => { const r = c.el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; rx(-y * 20); ry(x * 24); z(34); c.inner.style.setProperty("--gx", (x + 0.5) * 100 + "%"); c.inner.style.setProperty("--gy", (y + 0.5) * 100 + "%"); c.v += e.movementX * 0.02; });
      c.el.addEventListener("pointerenter", () => { c.hot = true; c.el.style.zIndex = 2; gsap.to(c.inner, { "--go": 1, duration: 0.4 }); });
      c.el.addEventListener("pointerleave", () => { c.hot = false; c.live = 1.6; c.el.style.zIndex = ""; rx(0); ry(0); z(0); gsap.to(c.inner, { "--go": 0, duration: 0.6 }); });
    }
    c.el.addEventListener("focus", () => { c.live = 2; c.v = 3; });
  });
  function drawCards(dt) {
    if (!G || view.open) return;
    const gr = grid.getBoundingClientRect(); if (gr.bottom < 0 || gr.top > vh) { cards.forEach((c) => (c.live = 0)); return; }
    const active = cards.filter((c) => { if (!(c.hot || c.live > 0)) return false; const r = c.el.getBoundingClientRect(); return r.bottom > 0 && r.top < vh && r.width > 0; });
    active.slice(0, 3).forEach((c) => {
      c.v *= Math.exp(-dt * 1.9); if (c.hot) c.v += (0.9 - c.v) * dt; c.ry += c.v * dt; c.live -= dt; c.dirty = false;
      G.renderCard(c.p, c.ry, c.ctx);
    });
  }
  const filters = $$(".filters button");
  filters.forEach((b) => b.addEventListener("click", () => {
    const f = b.dataset.f, els = cards.map((c) => c.el);
    filters.forEach((q) => { q.classList.toggle("on", q === b); q.setAttribute("aria-pressed", q === b); });
    gsap.killTweensOf(els); gsap.set(els, { clearProps: "transform,opacity" });
    const state = Flip.getState(els), h0 = grid.offsetHeight;
    cards.forEach((c, i) => { c.el.style.display = !f || c.p.teknik === f ? "" : "none"; c.el.classList.toggle("big", !f && i === 0); c.el.classList.toggle("wide", !f && c.p.id === "dalga"); if (c.el.style.display === "") { c.v = 6; c.live = 1.8; } });
    grid.classList.toggle("few", !!f);
    if (!motion) { refresh(); return; }
    const h1 = grid.offsetHeight;
    Flip.from(state, { duration: 1.05, ease: "elastic.out(1,.9)", stagger: 0.035, absolute: true, zIndex: 3,
      onEnter: (e) => gsap.fromTo(e, { scale: 0, rotation: -14, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: 1, ease: "elastic.out(1,.7)", stagger: 0.05 }),
      onLeave: (e) => gsap.to(e, { scale: 0, rotation: 14, opacity: 0, duration: 0.45, ease: "power2.in" }) });
    gsap.fromTo(grid, { height: h0 }, { height: h1, duration: 0.9, ease: "power3.inOut", clearProps: "height", onComplete: refresh });
  }));

  /* ---------- cam ipliği ---------- */
  const thr = $(".thread"), thp = $("path", thr), th = { x: 0, y: 0, grab: false, side: 0 };
  const thread = () => { const w = thr.clientWidth, y = thr.clientHeight * 0.58, pad = parseFloat(getComputedStyle(thr).paddingLeft); thp.setAttribute("d", `M${pad} ${y}Q${(th.x || w / 2).toFixed(1)} ${(y + th.y * 2).toFixed(1)} ${w - pad} ${y}`); };
  thr.addEventListener("pointermove", (e) => {
    const r = thr.getBoundingClientRect(), y = e.clientY - r.top - r.height * 0.58, s = Math.sign(y);
    if (!th.grab && th.side && s !== th.side && Math.abs(y) < 60) { th.grab = true; gsap.killTweensOf(th); }
    th.side = s;
    if (th.grab) { th.x = e.clientX - r.left; th.y = y; if (Math.abs(y) > r.height * 0.26) pluck(); else thread(); }
  });
  function pluck() { if (!th.grab) return; th.grab = false; gsap.to(th, { y: 0, duration: 2.6, ease: "elastic.out(1.3,.07)", onUpdate: thread }); }
  thr.addEventListener("pointerleave", pluck);

  /* ---------- cam kırılması (Chromium): kenarlarda gerçek mercek etkisi ---------- */
  const chromium = navigator.userAgentData ? navigator.userAgentData.brands.some((b) => /Chromium/.test(b.brand)) : false;
  function lens() {
    if (!chromium) return; $("#defs").querySelectorAll("[data-lens]").forEach((n) => n.remove());
    $$(".glass").forEach((el, n) => {
      const w = el.offsetWidth, h = el.offsetHeight; if (!w || !h) return;
      const q = w > 300 ? 2 : 1, cw = Math.ceil(w / q), chh = Math.ceil(h / q), r = Math.min(+el.dataset.glass, w / 2, h / 2) / q, bz = Math.min(w > 300 ? 46 : 20, h / 2.2) / q;
      const c = document.createElement("canvas"); c.width = cw; c.height = chh; const x = c.getContext("2d"), im = x.createImageData(cw, chh), d = im.data;
      for (let j = 0; j < chh; j++) for (let i = 0; i < cw; i++) {
        const px = i + 0.5 - cw / 2, py = j + 0.5 - chh / 2, qx = Math.abs(px) - (cw / 2 - r), qy = Math.abs(py) - (chh / 2 - r);
        const mx = Math.max(qx, 0), my = Math.max(qy, 0), len = Math.hypot(mx, my), dist = -(len + Math.min(Math.max(qx, qy), 0) - r);
        let nx = 0, ny = 0; if (len > 0) { nx = (mx / len) * Math.sign(px); ny = (my / len) * Math.sign(py); } else if (qx > qy) nx = Math.sign(px); else ny = Math.sign(py);
        const t = clamp(0, 1, 1 - dist / bz), m = t * t * t, k = (j * cw + i) * 4; d[k] = 128 - nx * m * 127; d[k + 1] = 128 - ny * m * 127; d[k + 2] = 128; d[k + 3] = 255;
      }
      x.putImageData(im, 0, 0); const id = "lens" + n;
      $("#defs").insertAdjacentHTML("beforeend", `<filter data-lens id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceGraphic" stdDeviation="${w > 300 ? 7 : 2.5}" result="b"/><feImage href="${c.toDataURL()}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="m"/><feDisplacementMap in="b" in2="m" scale="${w > 300 ? 120 : 46}" xChannelSelector="R" yChannelSelector="G"/></filter>`);
      el.style.backdropFilter = `url(#${id}) saturate(1.45) brightness(1.05)`;
    });
  }

  /* ---------- parça sayfası ---------- */
  const pv = $(".piece"), view = { x: 0, open: false, cur: null, from: null, m: 1, ry: 0, v: 0.35, y: 0, drag: false, back: null };
  const heroWord = () => { if (G) G.word.gap = 0; setWord("üfle"); };
  const pieceWord = (p) => {
    if (!G) return; const n = Array.from(p.ad).length;
    G.word.gapAt = Math.floor(n / 2); G.word.gap = portrait ? 0 : clamp(0.08, 0.27, (U.reach[p.form] * 0.8) / (G.HALF * aspect));
    setWord(p.ad, portrait ? 0.75 : 0.54);
  };
  function setWord(t, wy) {
    if (!G) return; const narrowW = aspect < 0.85; G.setWord(t, narrowW);
    const nat = ((1 - G.S.wx * 2 - G.word.gap) * aspect) / G.word.aspect; G.S.wh = clamp(narrowW ? 0.3 : 0.4, 0.7, nat * 1.05); G.S.wy = wy || (narrowW ? 0.56 : 0.53);
    for (let i = 0; i < G.word.n; i++) { G.word.H[i] = 0; G.word.w[i] = G.word.base[i] * 0.4; }
    intro.t = 0;
  }
  const intro = { t: 9, a: 0 };
  function fillPiece(p) {
    $("#piece-name").textContent = p.ad; $(".piece-desc").textContent = p.metin;
    $(".piece-spec").innerHTML = [["Teknik", p.teknik], ["Renk", p.renk], ["Boy", p.boy + " cm"], ["Yapımı", p.sure]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("");
    pv.style.setProperty("--ink", p.ink); pv.style.setProperty("--bg", p.bg[0]);
    pieceWord(p);
    if (motion) gsap.fromTo([".piece-desc", ".piece-spec > *", ".piece-nav button"], { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: "cam", stagger: 0.03, delay: 0.15, overwrite: true, clearProps: "transform,opacity" });
  }
  function showPiece(p) {
    view.from = view.cur && view.open ? view.cur : p; view.cur = p;
    if (view.from !== p) { gsap.fromTo(view, { m: 0 }, { m: 1, duration: motion ? 1.5 : 0.01, ease: "power3.inOut", overwrite: "auto" }); view.v = 7; } else { view.m = 1; view.v = 6; }
    fillPiece(p);
  }
  function route(from) {
    const m = location.hash.match(/^#eser-(.+)$/), p = m && PIECES.find((q) => q.id === m[1]);
    if (p) {
      if (view.open) { if (view.cur !== p) showPiece(p); return; }
      view.back = from && from.classList ? from : null; view.y = view.back ? scrollY : null;
      pour(() => { view.open = true; view.cur = null; document.body.classList.add("in-piece"); pv.hidden = false; lenis && lenis.stop(); showPiece(p); $(".piece-back").focus({ preventScroll: true }); });
    } else if (view.open) {
      pour(() => { view.open = false; pv.hidden = true; document.body.classList.remove("in-piece"); lenis && lenis.start(); heroWord(); intro.t = 3; for (let i = 0; i < 4 && G; i++) { G.word.H[i] = 1; G.word.w[i] = G.word.base[i]; } jump(view.y === null ? targetY("koleksiyon") : view.y); if (view.back) view.back.focus({ preventScroll: true }); });
    }
  }
  const step = (d) => { const i = PIECES.indexOf(view.cur), p = PIECES[(i + d + PIECES.length) % PIECES.length]; history.replaceState(null, "", "#eser-" + p.id); showPiece(p); };
  const closePiece = () => { history.pushState(null, "", "#koleksiyon"); route(); };
  $(".piece-next").addEventListener("click", () => step(1)); $(".piece-prev").addEventListener("click", () => step(-1)); $(".piece-back").addEventListener("click", closePiece);
  addEventListener("popstate", () => route());
  addEventListener("keydown", (e) => { if (!view.open) return; if (e.key === "Escape") closePiece(); if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); });
  pv.addEventListener("pointerdown", (e) => { if (!e.target.closest("button")) { view.drag = true; view.px = e.clientX; } });
  addEventListener("pointermove", (e) => { if (view.drag) { view.v = (e.clientX - view.px) * 0.35; view.px = e.clientX; } });
  addEventListener("pointerup", () => (view.drag = false));
  function pieceFrame(dt) {
    const S = G.S, A = G.pieceState(view.from, 0), B = G.pieceState(view.cur, 0), m = view.m;
    for (const k in B) { const q = B[k]; if (k === "a" || k === "b" || k === "mix" || k === "ns") continue; S[k] = Array.isArray(q) ? q.map((v, n) => lerp(A[k][n], v, m)) : lerp(A[k], q, m); }
    S.a = view.from.form; S.b = view.cur.form; S.mix = m; S.ns = m < 0.5 ? A.ns : B.ns; S.stripes = m < 0.5 ? A.stripes * (1 - 2 * m) : B.stripes * (2 * m - 1);
    const gx = portrait || !G.word.gapX ? 0 : (G.word.gapX * 2 - 1) * G.HALF * aspect; view.x += (gx - view.x) * Math.min(1, dt * 5); S.x = view.x;
    const k = portrait ? 0.66 : 1; S.s = k * 0.98 * (1 + 0.1 * Math.sin(m * Math.PI)); S.y = S.y * k + (portrait ? 0.12 : 0.0); S.heat = Math.sin(m * Math.PI) * 0.75;
    view.v += ((motion ? 0.35 : 0) - view.v) * Math.min(1, dt * 1.7); view.ry += view.v * dt; S.ry = view.ry; S.rx = 0.1 - tilt.y * 0.25; S.rz = -tilt.x * 0.12;
    S.word = 1; S.wo = 0; S.wk = 1; S.wordCol = S.ink; S.drip = 0; S.ascii = intro.a; S.lens = 0.9; S.noise = 0; S.sand = 0; S.blow = 0;
  }

  /* ---------- ana döngü ---------- */
  const tempN = $(".temp-n"), temp = $(".temp"), nav = $(".nav"); let lastT = "", lastInk = "", lastBg = "", slow = 0, frame = 0, ready = false, calm = 0, hy = 0, ly = 0;
  const cold = [0.56, 0.69, 1], hotA = [1, 0.31, 0.07], hotB = [1, 0.83, 0.3];
  function word(dt) {
    const W = G.word, n = W.n; if (!n) return; intro.t += dt; const tw = [], thh = [], cx = 0.5 + G.S.x / (2 * G.HALF * aspect);
    for (let i = 0; i < n; i++) {
      const c = (W.L[i] + W.L[i + 1]) / 2, near = motion ? Math.exp(-Math.pow((G.ptr.x - c) / 0.15, 2)) * G.ptr.live : 0, v = Math.exp(-Math.pow((c - cx) / 0.22, 2)), on = intro.t > i * 0.09 + 0.05 ? 1 : 0;
      tw.push(W.base[i] * (1 + near * 0.8) * (1 - blow.v * 0.42 * v) * (on ? 1 : 0.4)); thh.push(on * (1 - near * 0.1 + clamp(-0.16, 0.16, vel * 0.0035) + blow.v * 0.14 * (1 - v)));
    }
    G.springWord(dt, tw, thh);
  }
  function tick(_, ms) {
    const dt = Math.min(ms / 1000, 0.05), tm = gsap.ticker.time; frame++;
    if (lenis) { lenis.raf(tm * 1000); vel += ((lenis.velocity || 0) - vel) * 0.2; }
    if (!ready) return;
    const y = scrollY; if (Math.abs(y - ly) > 3) { nav.classList.toggle("away", y > ly && y > vh * 0.6 && !view.open); ly = y; } if (view.open) nav.classList.remove("away"); tell(y); hy += dt * (motion ? 0.32 : 0.04) + Math.abs(vel) * 0.0006;

    const a = edges(tm), covered = a.top <= 0 && a.bottom >= vh, col = $("#kunye").getBoundingClientRect().top <= 0;
    if (!view.open) { mold(); cool(); }
    const pa = track.ates; if (!view.open && y > pa.top - vh && y < pa.top + pa.h && motion) { const yy = G ? 1 - G.ptr.y : 0; kinetic(clamp(0, 1, (y - pa.top + vh * 0.35) / (pa.h - vh * 0.65)), G && G.ptr.live ? [yy < 0.52 ? 1 : 0, yy >= 0.52 ? 1 : 0] : null); }

    // kayan yazılar
    if (motion && a.top < vh && !view.open) rows.forEach((r) => { const w = r.set.offsetWidth; r.x += r.dir * (dt * 95 + Math.abs(vel) * 1.1); if (r.x <= -w) r.x += w; if (r.x >= 0) r.x -= w; r.inner.style.transform = `translate3d(${r.x.toFixed(1)}px,0,0) skewX(${clamp(-14, 14, -vel * 0.35 * r.dir).toFixed(2)}deg)`; });

    // üfleme
    if (blow.hold) { blow.v = Math.min(1, blow.v + dt * (0.75 - blow.v * 0.35)); if (blow.v >= 1) { blow.full += dt; if (blow.full > 0.35) crack(); } if (frame % 14 === 0) pulse(0.05 + blow.v * 0.06, 0.12 + blow.v * 0.1); }
    if (frame % 2 === 0) ringEl.style.strokeDasharray = `${Math.max(0.01, clamp(0, 1, blow.v) * 351.9).toFixed(1)} 400`, ringEl.style.strokeDashoffset = 0;

    const winFull = winOn && prog("kalip") > 0.76 && y < track.kalip.top + track.kalip.h - vh;
    if (G) {
      if (view.open) { pieceFrame(dt); word(dt); intro.a = Math.max(0, intro.a - dt * 0.9); G.render(motion ? dt : dt * 0.1); }
      else if (!col) {
        drawCards(dt);
        if (!covered && !winFull) {
          const S = G.S; Object.assign(S, { a: story.a, b: story.b, mix: story.mix, s: story.s, heat: Math.min(1.1, story.heat + blow.v * 0.42), noise: story.noise, stripes: story.stripes, twist: story.twist + blow.v * 5, dens: story.dens, tint: story.tint, cB: story.cB, cA: WHITE, drip: story.drip, word: story.word, wo: story.wo, wk: story.wk, body: story.body, lens: story.lens, ns: 14, ribs: 0, blow: blow.v });
          S.x = story.x * G.HALF * aspect; S.y = story.y; S.ry = hy; S.c1 = story.c[0]; S.c2 = story.c[1]; S.c3 = story.c[2]; S.ink = story.ink; S.wordCol = S.ink;
          const still = y > track.kalip.top - vh * 0.1 && y < track.kalip.top + track.kalip.h ? 0 : 1; calm += (still - calm) * Math.min(1, dt * 6);
          S.rx = story.rx - tilt.y * 0.22 * calm; S.rz = (story.rz - tilt.x * 0.1) * calm;
          S.sand = Math.max(story.sand, blow.crack); S.ascii = Math.max(story.ascii, intro.a); intro.a = Math.max(0, intro.a - dt * 0.55);
          if (story.word > 0.002) word(dt);
          G.render(motion ? dt : dt * 0.1);
        }
      }
    }
    if (V && V.on && !view.open) { V.V.amp *= Math.exp(-dt * 1.5); V.render(motion ? tm : 4); }

    // sıcaklık ve üst bar rengi
    const T = coolT !== null ? coolT : Math.min(1450, story.temp + blow.v * 380), ts = fmt(view.open ? 24 : T);
    if (ts !== lastT) { lastT = ts; tempN.textContent = ts; const h = view.open ? 0 : map(T, 24, 900), g = map(T, 900, 1450); temp.style.setProperty("--hot", rgb(cold.map((v, i) => lerp(lerp(v, hotA[i], h), hotB[i], g)))); }
    const ink = view.open ? view.cur.ink : a.top < 40 && a.bottom > 40 ? "#0a0f3c" : col ? "#f4f1fa" : winOn && y < track.kalip.top + track.kalip.h - 40 ? "#fff6ea" : rgb(PAL[Math.round(story.pal)].ink);
    if (ink !== lastInk) { lastInk = ink; nav.style.setProperty("--ink", ink); }
    const bg = view.open ? view.cur.bg[0] : rgb(story.c[0]); if (bg !== lastBg) { lastBg = bg; root.style.setProperty("--bg", bg); }

    // yavaş makinede çözünürlüğü düşür
    if (G && !document.hidden && tm > 6 && ms < 120) { slow = ms > 25 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 50) { slow = -120; G.lower(); } }
  }
  gsap.ticker.add(tick);

  /* ---------- ölçü ve açılış ---------- */
  function refresh() { ScrollTrigger.refresh(); measure(); if (lenis) lenis.resize(); }
  let rw = 0, rt; const size = () => { if (G) G.resize(); if (V) V.resize(); measure(); fitKinetic(); thread(); plotCurve(); };
  addEventListener("resize", () => { clearTimeout(rt); size(); rt = setTimeout(() => { if (Math.abs(innerWidth - rw) > 2) { rw = innerWidth; lens(); if (!view.open) { heroWord(); intro.t = 3; } else pieceWord(view.cur); } refresh(); }, 180); });

  async function boot() {
    const fonts = Promise.all([document.fonts.load('800 100px Anybody', "üfle ğİışB"), document.fonts.load('500 18px Instrument', "Beykoz ğış"), document.fonts.load('700 40px Martian', "S#@")]).catch(() => {});
    const tl = gsap.timeline(), lp = $(".loader-form path"), shape = (f) => U.path(U.sv[f], 0, 0, 100), n = { v: 24 };
    lp.setAttribute("d", shape("damla"));
    if (motion) {
      tl.to(n, { v: 1100, duration: 1.9, ease: "power2.inOut", onUpdate: () => ($(".loader-temp span").textContent = fmt(n.v)) }, 0);
      ["balon", "kandil", "laledan"].forEach((f, i) => tl.to(lp, { morphSVG: { shape: shape(f), shapeIndex: 0 }, duration: 0.62, ease: "elastic.out(1,.75)" }, 0.15 + i * 0.58));
      tl.to(lp, { fill: "#ff4e11", duration: 1.9, ease: "power1.in" }, 0);
    }
    await Promise.race([fonts, new Promise((r) => setTimeout(r, 4000))]);
    rw = innerWidth; scrollTo(0, 0); measure();
    if (G) { G.resize(); G.buildGlyphs(); setWord("üfle"); intro.t = -9; cards.forEach((c) => { G.renderCard(c.p, c.ry, c.ctx); c.dirty = false; }); }
    if (V) V.resize();
    texts(); fitKinetic(); thread(); plotCurve(); lens(); ScrollTrigger.refresh(); measure(); tell(0);
    if (G) { Object.assign(G.S, { a: "laledan", b: "laledan", s: 1.02 }); U.app.perf = G.calibrate(); }
    if (motion) await tl;
    const open = () => {
      $(".loader").remove(); document.body.classList.remove("loading"); ready = true; intro.t = motion ? -0.35 : 3; intro.a = motion ? 1 : 0; if (lenis) { lenis.resize(); lenis.start(); }
      if (motion) { gsap.from(".nav > *", { y: -70, duration: 1.1, ease: "cam", stagger: 0.08, delay: 0.7, clearProps: "transform" }); const ht = SplitText.create(".hero-text", { type: "lines", mask: "lines", linesClass: "line", autoSplit: true, onSplit: (s) => gsap.from(s.lines, { yPercent: 110, duration: 1.1, ease: "cam", stagger: 0.1, delay: 0.9 }) }); gsap.from(".blow", { scale: 0, duration: 1.5, ease: "elastic.out(1,.5)", delay: 1.05 }); setTimeout(() => pulse(0.6, 0.12), 900); }
      const h = location.hash.slice(1);
      if (h.startsWith("eser-")) { pouring = false; route(); } else if (h && (GOTO[h] || document.getElementById(h))) jump(targetY(h)); else scrollTo(0, 0);
    };
    if (motion) pour(open, true); else open();
    setTimeout(refresh, 600);
  }
  U.app = { story, tell, view, prog, track, jump, targetY, get frames() { return frames; } };
  boot();
})();
