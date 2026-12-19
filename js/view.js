/* Üfle — pencere. Boğaz manzarası 2B tuvale çizilir; su yansıması, yivli cam ve
   fareyle yayılan dalga bozulması gölgelendiricide yapılır. */
(function () {
  const U = window.UFLE;
  const canvas = document.getElementById("view");
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
  if (!gl) { U.view = null; return; }
  const W = 2048, H = 900; // yalnızca ufkun üstü

  function paint() {
    const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
    let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const g = x.createLinearGradient(0, 0, 0, H);
    [[0, "#2b1c8f"], [0.3, "#8a2f9e"], [0.56, "#ee4f78"], [0.79, "#ff8f42"], [1, "#ffd978"]].forEach((a) => g.addColorStop(a[0], a[1]));
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    // güneş
    const sx = 760, sy = 610, gl0 = x.createRadialGradient(sx, sy, 60, sx, sy, 620);
    gl0.addColorStop(0, "rgba(255,240,190,.95)"); gl0.addColorStop(0.25, "rgba(255,205,120,.5)"); gl0.addColorStop(1, "rgba(255,160,90,0)");
    x.fillStyle = gl0; x.fillRect(0, 0, W, H);
    x.fillStyle = "#fff6d8"; x.beginPath(); x.arc(sx, sy, 128, 0, 7); x.fill();
    // ince bulutlar
    for (let i = 0; i < 16; i++) {
      const cx = rnd() * W, cy = 110 + rnd() * 470, w = 160 + rnd() * 460, h = 5 + rnd() * 13;
      x.fillStyle = cy < 320 ? "rgba(255,130,170,.5)" : "rgba(255,226,170,.6)";
      x.beginPath(); x.ellipse(cx, cy, w, h, 0, 0, 7); x.ellipse(cx + w * 0.4, cy - h * 1.2, w * 0.5, h * 0.8, 0, 0, 7); x.fill();
    }
    const hill = (base, amp, f, ph, top, bot) => {
      const q = x.createLinearGradient(0, base - amp * 1.6, 0, H); q.addColorStop(0, top); q.addColorStop(1, bot); x.fillStyle = q;
      x.beginPath(); x.moveTo(0, H);
      for (let i = 0; i <= W; i += 8) { const t = i / W; x.lineTo(i, base - amp * (Math.sin(t * f + ph) * 0.6 + Math.sin(t * f * 2.3 + ph * 2) * 0.28 + Math.sin(t * f * 5.1 + ph) * 0.1)); }
      x.lineTo(W, H); x.closePath(); x.fill();
      return (i) => { const t = i / W; return base - amp * (Math.sin(t * f + ph) * 0.6 + Math.sin(t * f * 2.3 + ph * 2) * 0.28 + Math.sin(t * f * 5.1 + ph) * 0.1); };
    };
    hill(770, 72, 7, 0.4, "#e0617f", "#ff9f63");
    hill(815, 62, 5.2, 2.2, "#a93a83", "#e0607a");

    // köprü
    const deck = 770, T1 = 620, T2 = 1390, TY = 470;
    x.strokeStyle = "#54206f"; x.fillStyle = "#54206f"; x.lineCap = "round";
    const cable = (x0, y0, x1, y1, sag) => { x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo((x0 + x1) / 2, sag, x1, y1); x.stroke(); };
    x.lineWidth = 5; cable(T1, TY, T2, TY, 1000); cable(T1, TY, 210, deck, 700); cable(T2, TY, 1800, deck, 700);
    x.lineWidth = 1.6;
    for (let i = 1; i < 34; i++) { const t = i / 34, px = T1 + (T2 - T1) * t, py = (1 - t) * (1 - t) * TY + 2 * t * (1 - t) * 1000 + t * t * TY; x.beginPath(); x.moveTo(px, py); x.lineTo(px, deck); x.stroke(); }
    x.fillRect(120, deck, 1770, 9);
    [T1, T2].forEach((t) => { x.fillRect(t - 17, TY - 12, 8, H); x.fillRect(t + 9, TY - 12, 8, H); [0, 95, 190].forEach((o) => x.fillRect(t - 17, TY + o, 34, 8)); });

    // yakın kıyılar
    const L = hill(905, 150, 3.1, 1.45, "#4a1c78", "#2c1260");
    x.globalCompositeOperation = "source-over";
    const R = (() => { x.fillStyle = "#33145f"; x.beginPath(); x.moveTo(1180, H); for (let i = 1180; i <= W; i += 8) { const t = (i - 1180) / (W - 1180); x.lineTo(i, H - Math.pow(t, 0.7) * 235 - Math.sin(t * 9) * 12); } x.lineTo(W, H); x.fill(); return (i) => { const t = (i - 1180) / (W - 1180); return H - Math.pow(t, 0.7) * 235 - Math.sin(t * 9) * 12; }; })();
    const tree = (px, py, h, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(px, py - h); x.bezierCurveTo(px + h * 0.17, py - h * 0.5, px + h * 0.13, py, px, py + 4); x.bezierCurveTo(px - h * 0.13, py, px - h * 0.17, py - h * 0.5, px, py - h); x.fill(); };
    const puff = (px, py, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(px, py, r, 0, 7); x.arc(px + r * 0.9, py + r * 0.3, r * 0.75, 0, 7); x.arc(px - r * 0.9, py + r * 0.35, r * 0.7, 0, 7); x.fill(); };
    for (let i = 0; i < 46; i++) { const px = rnd() * 560, py = L(px) + 4; rnd() > 0.45 ? tree(px, py, 46 + rnd() * 52, "#2c1260") : puff(px, py, 12 + rnd() * 14, "#371669"); }
    for (let i = 0; i < 60; i++) { const px = 1290 + rnd() * 750, py = R(px) + 6; rnd() > 0.5 ? tree(px, py, 42 + rnd() * 56, "#270f55") : puff(px, py, 11 + rnd() * 15, "#270f55"); }

    // cami
    const m = 1640, my = R(1640) + 18; x.fillStyle = "#22104f";
    x.fillRect(m - 74, my - 62, 148, 90); x.beginPath(); x.arc(m, my - 62, 60, Math.PI, 0); x.fill();
    x.beginPath(); x.arc(m - 70, my - 40, 26, Math.PI, 0); x.arc(m + 70, my - 40, 26, Math.PI, 0); x.fill(); x.fillRect(m - 2, my - 140, 4, 22);
    [m - 112, m + 112].forEach((q) => { x.fillRect(q - 6, my - 168, 12, 196); x.fillRect(q - 11, my - 124, 22, 6); x.beginPath(); x.moveTo(q - 8, my - 168); x.lineTo(q, my - 214); x.lineTo(q + 8, my - 168); x.fill(); });
    x.fillStyle = "#ffcf6b"; for (let i = 0; i < 5; i++) x.fillRect(m - 54 + i * 25, my - 34, 8, 17);

    // yalılar
    const cols = ["#f7d9c0", "#d8546f", "#f3a65a", "#ede3f5", "#b8406e", "#f7c98b"];
    const yali = (px, w, h) => {
      const y0 = H - h, c0 = cols[Math.floor(rnd() * cols.length)];
      x.fillStyle = c0; x.fillRect(px, y0, w, h); x.fillStyle = "rgba(45,10,90,.34)"; x.fillRect(px + w * 0.62, y0, w * 0.38, h);
      x.fillStyle = "#6b1f52"; x.beginPath(); x.moveTo(px - 7, y0); x.lineTo(px + w * 0.2, y0 - 22); x.lineTo(px + w * 0.8, y0 - 22); x.lineTo(px + w + 7, y0); x.fill();
      const n = Math.max(2, Math.floor(w / 21));
      for (let r = 0; r < Math.floor(h / 34); r++) for (let k = 0; k < n; k++) { x.fillStyle = rnd() > 0.45 ? "#ffd970" : "#472063"; x.fillRect(px + 8 + k * ((w - 12) / n), y0 + 10 + r * 33, 8, 17); }
      x.fillStyle = "#2c1260"; x.fillRect(px - 3, H - 8, w + 6, 8);
    };
    let px = 16; while (px < 470) { const w = 56 + rnd() * 62; yali(px, w, 56 + rnd() * 50); px += w + 5 + rnd() * 16; }
    px = 1370; while (px < W - 20) { const w = 60 + rnd() * 74; yali(px, w, 58 + rnd() * 58); px += w + 4 + rnd() * 15; }

    // martılar
    x.strokeStyle = "#3a1560"; x.lineWidth = 4;
    [[940, 300, 26], [1010, 340, 19], [900, 372, 15], [1120, 270, 21], [420, 330, 17], [1500, 250, 16]].forEach(([a, b, r]) => { x.beginPath(); x.moveTo(a - r, b - r * 0.35); x.quadraticCurveTo(a - r * 0.4, b - r * 0.7, a, b); x.quadraticCurveTo(a + r * 0.4, b - r * 0.7, a + r, b - r * 0.35); x.stroke(); });
    return c;
  }

  function ferry() {
    const c = document.createElement("canvas"); c.width = 512; c.height = 256; const x = c.getContext("2d");
    x.fillStyle = "#2a1058"; x.beginPath(); x.moveTo(18, 176); x.lineTo(494, 176); x.lineTo(462, 222); x.lineTo(52, 222); x.fill();
    x.fillStyle = "#f7ecdf"; x.fillRect(62, 138, 384, 40); x.fillRect(100, 104, 302, 34);
    x.fillStyle = "#d9c3d8"; x.fillRect(330, 138, 116, 40); x.fillRect(310, 104, 92, 34);
    x.fillStyle = "#d8546f"; x.fillRect(52, 134, 404, 6); x.fillRect(92, 99, 318, 6);
    x.fillStyle = "#4a1c78"; for (let i = 0; i < 17; i++) x.fillRect(74 + i * 22, 149, 12, 15); for (let i = 0; i < 12; i++) x.fillRect(114 + i * 24, 112, 13, 14);
    x.fillStyle = "#ffd970"; for (let i = 0; i < 17; i += 3) x.fillRect(74 + i * 22, 149, 12, 15);
    x.fillStyle = "#f7c23c"; x.beginPath(); x.moveTo(232, 99); x.lineTo(240, 44); x.lineTo(286, 44); x.lineTo(280, 99); x.fill(); x.fillStyle = "#2a1058"; x.fillRect(238, 40, 50, 12);
    x.fillStyle = "#f7ecdf"; x.fillRect(134, 76, 54, 25); x.fillStyle = "#4a1c78"; x.fillRect(140, 82, 42, 10);
    return c;
  }

  const VS = "#version 300 es\nout vec2 uv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); uv=p; gl_Position=vec4(p*2.-1.,0.,1.); }";
  const FS = `#version 300 es
  precision highp float; in vec2 uv; out vec4 o;
  uniform sampler2D uSky,uFerry; uniform vec2 uRes,uM; uniform float uT,uReed,uAmp,uZoom,uShip;
  const float HZ=.36;
  float n1(float x){ return sin(x)*.5+sin(x*2.17+1.3)*.3+sin(x*4.31+.7)*.2; }
  vec3 boat(vec3 c,vec2 p,float mir){
    vec2 q=(p-vec2(uShip,HZ-.052))/vec2(.19,.095*1.78); if(mir>.5) q.y=-q.y*1.1;
    q.y+=.135+sin(uT*.9)*.012; vec2 t=vec2(q.x+.5,1.-q.y);
    if(t.x<0.||t.x>1.||t.y<0.||t.y>.87) return c; vec4 f=texture(uFerry,t); return mix(c,f.rgb*(mir>.5?.62:1.),f.a*(mir>.5?.5:1.)); }
  vec3 scene(vec2 p){
    vec3 c;
    if(p.y>HZ){ float y=(p.y-HZ)/(1.-HZ); c=texture(uSky,vec2(p.x,1.-y)).rgb; }
    else {
      float d=(HZ-p.y)/HZ, z=-log(d+.03), fx=p.x/(d+.22);
      float w=n1(z*13.+uT*1.3+sin(fx*1.7)*1.1)*.65+n1(z*31.-uT*1.9+fx*2.3)*.35;
      vec2 r=vec2(p.x+w*(.0025+.011*d),HZ+(HZ-p.y)*.82+w*.012*d);
      c=textureLod(uSky,vec2(clamp(r.x,.001,.999),1.-(r.y-HZ)/(1.-HZ)),.6+4.2*d).rgb;
      c=mix(c*vec3(.82,.7,.94),vec3(.15,.07,.42),.2+.55*d);
      float sx=.371+w*(.02+.06*d); float path=exp(-pow((p.x-sx)/(.035+.11*d),2.));
      float gl=smoothstep(.1,.5,n1(z*27.+uT*2.2+sin(fx*2.6)*1.6)+.4*n1(fx*9.+uT)); c+=vec3(1.,.8,.45)*path*gl*(.95-.45*d);
      c=boat(c,p+vec2(w*.006,0.),1.);
    }
    if(p.y>HZ-.075) c=boat(c,p,0.);
    return c; }
  void main(){
    float A=uRes.x/uRes.y; vec2 p=uv;
    vec2 f=A>1.78?vec2(1.,1.78/A):vec2(A/1.78,1.);
    vec2 ctr=vec2(A>1.2?.5:.44,.46); p=ctr+(p-vec2(.5,.46))*f/uZoom;
    vec2 d=(uv-uM)*vec2(A,1.); float l=length(d)+1e-4;
    p+=d/l*sin(l*46.-uT*9.)*exp(-l*5.5)*uAmp*.035;
    float edge=uReed; vec3 c;
    float on=smoothstep(edge+.0012,edge-.0012,uv.x);
    float N=max(12.,A*17.); float k=uv.x*N; float g=fract(k)-.5;
    vec2 q=p; float bend=g*abs(g)*3.2+g*.55; float push=1.+uAmp*1.1*exp(-l*l*9.);
    q.x-=bend*.15*push*f.x; q.y+=(.25-g*g)*.03*push;
    vec3 a=scene(p);
    vec3 b=vec3(scene(q+vec2(.0035*push,0.)).r,scene(q).g,scene(q-vec2(.0035*push,0.)).b);
    float sh=smoothstep(.5,.36,abs(g)); b*=.72+.28*sh; b+=pow(max(0.,1.-abs(g+.24)*7.),2.)*.2; b+=vec3(.03,.02,.06);
    c=mix(a,b,on);
    float lip=exp(-pow((uv.x-edge)*uRes.x/5.,2.)); c+=lip*.55*step(.002,edge)*step(edge,.998);
    c*=1.-.42*smoothstep(.42,0.,uv.y);
    o=vec4(c,1.);
  }`;
  const sh = (t, s) => { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) console.error("View:", gl.getShaderInfoLog(q)); return q; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p);
  const u = {}; ["uSky", "uFerry", "uRes", "uM", "uT", "uReed", "uAmp", "uZoom", "uShip"].forEach((n) => (u[n] = gl.getUniformLocation(p, n)));
  const up = (img, i) => {
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };
  up(paint(), 0); up(ferry(), 1); gl.uniform1i(u.uSky, 0); gl.uniform1i(u.uFerry, 1);

  const V = { reed: 0, amp: 0, zoom: 1.12, ship: 0.2, mx: 0.5, my: 0.5 };
  U.view = {
    V,
    resize() {
      const d = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(canvas.clientWidth * d), h = Math.round(canvas.clientHeight * d);
      if (w && h && (canvas.width !== w || canvas.height !== h)) { canvas.width = w; canvas.height = h; }
    },
    render(t) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u.uRes, canvas.width, canvas.height); gl.uniform2f(u.uM, V.mx, V.my); gl.uniform1f(u.uT, t);
      gl.uniform1f(u.uReed, V.reed); gl.uniform1f(u.uAmp, V.amp); gl.uniform1f(u.uZoom, V.zoom); gl.uniform1f(u.uShip, V.ship);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
})();
