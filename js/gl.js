/* Üfle — WebGL2 motoru (kütüphanesiz)
   Sıra: su dalgası -> akan renk + kelime -> camın arkası -> camın önü -> kum -> ASCII karışımı */
(function () {
  const U = window.UFLE;
  const HALF = 1.35, DIST = 8;
  const canvas = document.getElementById("gl");
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
  if (!gl) { document.documentElement.classList.add("no-gl"); U.gfx = null; return; }
  const floatRT = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float");
  const small = Math.min(innerWidth, innerHeight) < 600;

  /* ---------- GLSL ---------- */
  const HEAD = "#version 300 es\nprecision highp float;\n";
  const NOISE = `
  float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  vec3 h3(vec3 p){ p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))); return -1.+2.*fract(sin(p)*43758.5453); }
  float noise(vec3 p){ vec3 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);
    return mix(mix(mix(dot(h3(i),f),dot(h3(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x),mix(dot(h3(i+vec3(0,1,0)),f-vec3(0,1,0)),dot(h3(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),
      mix(mix(dot(h3(i+vec3(0,0,1)),f-vec3(0,0,1)),dot(h3(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x),mix(dot(h3(i+vec3(0,1,1)),f-vec3(0,1,1)),dot(h3(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y),u.z); }`;
  const QUAD = HEAD + `out vec2 uv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); uv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;

  const SURF = `
  uniform sampler2D uProf; uniform vec3 uShape; uniform float uNoise,uBlow,uRibs,uTwist,uTime,uAspect,uScale;
  uniform vec3 uPos; uniform mat3 uRot;
  const float ROWS=${U.names.length}.;
  vec2 prof(float v){ float x=v*(255./256.)+.5/256.;
    return mix(texture(uProf,vec2(x,(uShape.x+.5)/ROWS)).rg,texture(uProf,vec2(x,(uShape.y+.5)/ROWS)).rg,uShape.z); }
  vec3 surf(float u,float v){
    vec2 p=prof(v); float a=u*6.2831853;
    float bell=exp(-pow((p.y+.3)*1.5,2.));
    float r=p.x*(1.+uBlow*.75*bell);
    r*=1.+uRibs*.05*cos(a*18.+uTwist*p.y*2.)*smoothstep(0.,.25,p.x);
    vec3 q=vec3(cos(a)*r,p.y,sin(a)*r);
    if(uNoise>.0005){ float n=noise(q*1.25+vec3(0.,-uTime*.45,uTime*.2)); q+=normalize(q+vec3(1e-4))*n*uNoise*2.2; }
    return q; }
  vec4 proj(vec3 w){ float z=${DIST}.-w.z; return vec4(w.x*${DIST}./(${HALF}*uAspect),w.y*${DIST}./${HALF},((z-3.)/10.*2.-1.)*z,z); }
  float startAt(float y,float h){ return (1.-clamp(y*.5+.5,0.,1.))*.42+h*.2; }`;

  const VESSEL_VS = HEAD + NOISE + SURF + `
  in vec2 aUV; out vec3 vN,vP,vL; out vec2 vUv;
  void main(){
    vec3 p=surf(aUV.x,aUV.y); float e=.004, sv=aUV.y>.5?-1.:1.;
    vec3 du=surf(aUV.x+e,aUV.y)-p, dv=(surf(aUV.x,aUV.y+e*sv)-p)*sv;
    vec3 n=cross(dv,du); n=length(n)<1e-7?vec3(0.,sign(p.y),0.):normalize(n);
    vec3 w=uRot*(p*uScale)+uPos;
    vN=uRot*n; vP=w; vL=p; vUv=aUV; gl_Position=proj(w);
  }`;

  const VESSEL_FS = HEAD + NOISE + `
  in vec3 vN,vP,vL; in vec2 vUv; out vec4 o;
  uniform sampler2D uScene; uniform vec2 uRes; uniform float uBack,uBody,uHeat,uStripes,uNs,uTw,uDens,uSand,uTime,uScale;
  uniform vec3 uTint,uCA,uCB,uC1,uC2,uC3;
  float box(vec2 p,vec2 b,float s){ vec2 d=abs(p)-b; return (1.-smoothstep(-s,s,d.x))*(1.-smoothstep(-s,s,d.y)); }
  vec3 env(vec3 d){
    vec3 c=mix(uC2,mix(uC3,vec3(1.),.35),smoothstep(-.7,.9,d.y));
    float a=atan(d.x,d.z);
    float win=box(vec2(a+.85,d.y-.34),vec2(.36,.36),.02);
    win*=1.-box(vec2(a+.85,d.y-.34),vec2(.025,.5),.008); win*=1.-box(vec2(a+.85,d.y-.42),vec2(.5,.022),.008);
    float strip=box(vec2(a-1.15,d.y-.05),vec2(.09,.72),.03);
    float top=smoothstep(.78,.96,d.y);
    return c*.75+vec3(1.,.985,.96)*(win*1.9+strip*1.25+top*.8);
  }
  vec3 ember(float h){
    vec3 c=mix(vec3(.36,.0,.03),vec3(.93,.12,.02),smoothstep(.0,.35,h));
    c=mix(c,vec3(1.,.5,.04),smoothstep(.3,.6,h)); c=mix(c,vec3(1.,.86,.32),smoothstep(.55,.82,h));
    return mix(c,vec3(1.,.99,.86),smoothstep(.8,1.05,h)); }
  void main(){
    if(uSand>.001){ float h=hash(floor(vUv*vec2(170.,110.))); float s=(1.-clamp(vL.y*.5+.5,0.,1.))*.42+h*.2; if(uSand>s) discard; }
    vec3 N=normalize(vN); vec3 V=normalize(vec3(0.,0.,${DIST}.)-vP);
    if(dot(N,V)<0.) N=-N;
    float ndv=clamp(dot(N,V),0.,1.), rim=1.-ndv;
    vec2 suv=gl_FragCoord.xy/uRes;
    float k=(uBack>.5?.035:.085)*uScale; vec2 off=-N.xy*k*(.35+2.2*rim*rim);
    off.y*=1.; off.x*=uRes.y/uRes.x;
    vec3 bg=vec3(texture(uScene,suv+off*.94).r,texture(uScene,suv+off).g,texture(uScene,suv+off*1.07).b);
    vec3 ab=pow(max(uTint,vec3(.02)),vec3(uDens*(uBack>.5?.35:(.3+1.5*rim*rim))));
    vec3 c=bg*ab;
    c=mix(c,uTint*(.74+.5*clamp(dot(N,normalize(vec3(-.4,.7,.6))),0.,1.)),uBody*(uBack>.5?.35:.4+.5*rim));
    if(uStripes>.01){
      float ang=vUv.x*uNs+uTw*vL.y*.5; float f=fract(ang), w=fwidth(ang)*1.1;
      float a=abs(f-.5)*2.;
      float white=smoothstep(.30+w,.30-w,a);
      float col=smoothstep(.76-w,.76+w,a);
      float foot=smoothstep(.015,.06,vUv.y);
      float lit=.72+.38*clamp(dot(N,normalize(vec3(-.5,.6,.75))),0.,1.);
      float op=(uBack>.5?.42:.94)*uStripes*foot;
      c=mix(c,uCA*lit,white*op); c=mix(c,uCB*lit,col*op*.92);
    }
    vec3 R=reflect(-V,N); float fr=.05+.95*pow(rim,4.2);
    vec3 e=env(R);
    c+=max(e-vec3(.75),0.)*(uBack>.5?.16:.62);
    c=mix(c,e,fr*(uBack>.5?.2:.62));
    c*=1.-.2*smoothstep(.72,1.,rim)*(uBack>.5?.2:1.);
    if(uHeat>.003){
      float n=noise(vL*2.3+vec3(0.,-uTime*.5,uTime*.3))*.55+noise(vL*5.5-vec3(uTime*.3))*.2;
      float h=uHeat*(.3+.6*ndv)+n*.85*uHeat;
      vec3 hot=ember(h); hot+=max(e-vec3(1.),0.)*.22;
      c=mix(c,hot,smoothstep(.0,.42,uHeat)*(uBack>.5?.5:1.)*clamp(uHeat*1.4+.25*ndv,0.,1.));
    }
    o=vec4(c,1.);
  }`;

  const FLOW_FS = HEAD + NOISE + `
  in vec2 uv; out vec4 o; uniform float uTime,uAspect; uniform vec3 uC1,uC2,uC3;
  void main(){
    vec2 p=vec2(uv.x*uAspect,uv.y); float t=uTime*.05;
    vec2 q=vec2(noise(vec3(p*.9,t)),noise(vec3(p*.9+7.,t*1.1)));
    float n1=noise(vec3(p*.8+q*1.5,t*.8)), n2=noise(vec3(p*1.15-q*1.8+3.,t*1.4));
    vec3 c=mix(uC2,uC1,smoothstep(-.32,.22,n1));
    o=vec4(mix(c,uC3,smoothstep(.02,.46,n2)*.9),0.);
  }`;

  const BG_FS = HEAD + `
  float wob(float a,float b){ return sin(a)*.5+sin(a*2.3+b)*.3+sin(a*4.7-b*1.7)*.2; }
  in vec2 uv; out vec4 o;
  uniform sampler2D uFlow,uWave,uText; uniform float uTime,uAspect,uWord,uDrip,uHasWave; uniform vec2 uTexel;
  uniform vec3 uC3,uWordCol; uniform float uL[13],uE[12],uM[13],uH[12]; uniform int uN; uniform vec2 uTY;
  void main(){
    vec2 g=vec2(0.); float sp=0.;
    if(uHasWave>.5){
      float a=texture(uWave,uv-vec2(uTexel.x,0.)).r,b=texture(uWave,uv+vec2(uTexel.x,0.)).r,c=texture(uWave,uv-vec2(0.,uTexel.y)).r,d=texture(uWave,uv+vec2(0.,uTexel.y)).r;
      g=vec2(b-a,d-c); vec3 n=normalize(vec3(-g*6.,1.)); sp=pow(max(dot(n,normalize(vec3(-.45,.6,.7))),0.),26.)-.0035;
      sp=clamp(sp,0.,1.);
    }
    vec3 c=texture(uFlow,uv+g*vec2(.5/uAspect,.5)).rgb;
    float m=0.;
    if(uWord>.002){
      vec2 w=uv+g*.16;
      w.x+=uDrip*wob(w.y*5.+w.x*2.,uTime*.3)*.035;
      float fall=wob(w.x*17.,1.5)*.5+.5; fall*=fall;
      for(int i=0;i<12;i++){ if(i>=uN) break;
        if(w.x>=uL[i]&&w.x<uE[i]){
          float hh=uTY.y*uH[i]*(1.+uDrip*fall*2.4); float top=uTY.x+uTY.y*uH[i]*.5;
          float ty=(top-w.y)/max(hh,1e-4);
          float tx=mix(uM[i],uM[i+1],(w.x-uL[i])/max(uE[i]-uL[i],1e-4));
          if(ty>0.&&ty<1.&&uH[i]>.01){ m=textureLod(uText,vec2(tx,ty),0.).r; }
        } }
      float aw=.22; m=smoothstep(.5-aw,.5+aw,m)*uWord;
    }
    c=mix(c,uWordCol,m);
    c+=sp*mix(vec3(1.),uC3,.3)*.5;
    o=vec4(c,m*.5);
  }`;

  const WAVE_FS = HEAD + `
  in vec2 uv; out vec4 o; uniform sampler2D uPrev; uniform vec2 uTexel; uniform vec4 uHit,uRing; uniform float uAspect;
  void main(){
    vec2 s=texture(uPrev,uv).rg;
    float n=texture(uPrev,uv+vec2(uTexel.x,0.)).r+texture(uPrev,uv-vec2(uTexel.x,0.)).r+texture(uPrev,uv+vec2(0.,uTexel.y)).r+texture(uPrev,uv-vec2(0.,uTexel.y)).r;
    float h=(n*.5-s.g)*.978;
    vec2 d=(uv-uHit.xy)*vec2(uAspect,1.); h+=uHit.z*exp(-dot(d,d)*900.);
    vec2 e=(uv-uRing.xy)*vec2(uAspect,1.); float r=length(e)-uRing.w; h+=uRing.z*exp(-r*r*700.);
    o=vec4(clamp(h,-1.,1.),s.r,0.,1.);
  }`;

  const COPY_FS = HEAD + `in vec2 uv; out vec4 o; uniform sampler2D uScene; void main(){ o=texture(uScene,uv); }`;

  const POST_FS = HEAD + NOISE + `
  in vec2 uv; out vec4 o; uniform sampler2D uScene,uGlyph; uniform vec2 uRes,uCell,uMouse,uFull; uniform float uAscii,uLens,uGN,uTime,uAspect; uniform vec3 uC1,uC2,uInk;
  void main(){
    vec4 s=texture(uScene,uv); vec3 c=s.rgb;
    if(uAscii>.001||uLens>.001){
      vec2 f=gl_FragCoord.xy; vec2 id=floor(f/uCell); vec2 cc=(id+.5)*uCell/uRes;
      float h=hash(id+3.1);
      float sweep=clamp(uAscii*2.2-(1.-cc.y)*1.1-.05,0.,1.1);
      float d=length((cc-uMouse)*vec2(uAspect,1.)), lens=0.;
      if(uLens>.001&&d<.34){ d+=noise(vec3(cc*vec2(uAspect,1.)*7.,uTime*.6))*.09; lens=uLens*(1.-smoothstep(.13,.24,d)); }
      if(h<max(sweep,lens)){
        vec2 q=uCell*.25/uRes;
        vec4 a=(texture(uScene,cc+q)+texture(uScene,cc-q)+texture(uScene,cc+vec2(q.x,-q.y))+texture(uScene,cc+vec2(-q.x,q.y)))*.25;
        vec3 base=mix(uC1,uC2,.55); vec3 W=vec3(.3,.59,.11);
        float isV=smoothstep(.6,.95,a.a), isT=smoothstep(.2,.45,a.a)*(1.-isV);
        float dif=length(a.rgb-base);
        float v=isV>.3?clamp(.16+dif*.95,0.,1.):(isT>.3?.62+.25*h:(h>.965?.1:0.));
        v+= (hash(id+floor(uTime*6.+h*9.))-.5)*.08*step(.01,v);
        float ix=floor(clamp(v,0.,.999)*uGN);
        float g=texture(uGlyph,vec2((ix+fract(f.x/uCell.x))/uGN,1.-fract(f.y/uCell.y))).r;
        vec3 gc=isV>.3?mix(uInk,a.rgb,.5):uInk;
        vec3 under=mix(s.rgb,base*.92,max(isV,isT));
        c=mix(under,gc,g);
      }
    }
    c+=(hash(gl_FragCoord.xy+fract(uTime))-.5)/180.;
    o=vec4(c,1.);
  }`;

  const SAND_VS = HEAD + NOISE + SURF + `
  in vec4 aS; out vec3 vC; out float vA,vG,vR; uniform float uSand,uPx,uGN,uHeat; uniform vec2 uMouseW;
  void main(){
    vec3 local=surf(aS.x,aS.y); vec3 a=uRot*(local*uScale)+uPos;
    float h=fract(sin(dot(aS.zw,vec2(12.9898,78.233)))*43758.5453); float st=startAt(local.y,h);
    float k=clamp((uSand-st)/.38,0.,1.);
    float W=${HALF}*uAspect;
    float x=(aS.z-.5)*2.*W*1.12, z=(aS.w-.5)*2.6;
    float dune=.2*sin(x*1.15+.8)+.1*sin(x*2.7+z*1.4)+.05*sin(x*6.+z*3.);
    vec3 b=vec3(x,-1.06+dune+z*.07-h*h*.42,z);
    float kk=k*k*k, air=sin(k*3.14159);
    vec3 p=mix(a,b,vec3(kk*k,k*k,kk));
    vec3 f=vec3(noise(a*1.3+vec3(uTime*.25,h*4.,0.)),noise(a*1.3+vec3(5.,uTime*.2,h*3.)),noise(a*1.1+vec3(h*3.,2.,uTime*.2)));
    p+=f*air*vec3(.95,.7,1.1); p.y+=air*.1*h;
    p.xy+=vec2(sin(uTime*.7+h*40.),cos(uTime*.6+h*70.))*.006*k;
    vec2 m=p.xy-uMouseW; float md=dot(m,m); p.xy+=normalize(m+1e-4)*exp(-md*9.)*.2*k;
    gl_Position=proj(p);
    vA=smoothstep(0.,.04,k); if(uSand<=.001) vA=0.;
    float t=fract(h*17.3);
    vC=t<.62?vec3(1.,.95,.84):t<.78?vec3(1.,.62,.72):t<.9?vec3(.5,.94,.88):vec3(1.,.77,.18);
    vC=mix(vC,mix(vec3(1.,.3,.03),vec3(1.,.85,.35),h),uHeat);
    vC*=.82+.25*fract(h*7.);
    vG=floor(fract(h*53.)*uGN*.7+uGN*.22); vR=fract(h*29.)<.5?1.:0.;
    gl_PointSize=uPx*(.55+1.*h*h+.5*air)*(${DIST}./gl_Position.w);
    if(vA<.01) gl_Position=vec4(2.,2.,2.,1.);
  }`;
  const SAND_FS = HEAD + `
  in vec3 vC; in float vA,vG,vR; out vec4 o; uniform sampler2D uGlyph; uniform float uGN;
  void main(){ vec2 p=gl_PointCoord; float g;
    if(vR>.5) g=texture(uGlyph,vec2((vG+p.x)/uGN,p.y)).r; else g=1.-smoothstep(.2,.3,length(p-.5));
    if(g<.12) discard; o=vec4(vC,g*vA); }`;

  /* ---------- yardımcılar ---------- */
  function prog(vs, fs, attribs) {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([t, src]) => {
      const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error("Shader:", gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    });
    (attribs || []).forEach((a, i) => gl.bindAttribLocation(p, i, a));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error("Program:", gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const a = gl.getActiveUniform(p, i), name = a.name.replace("[0]", "");
      u[name] = { loc: gl.getUniformLocation(p, a.name), type: a.type, size: a.size };
    }
    return { p, u };
  }
  const blank = gl.createTexture();
  let unit = 0;
  function use(pr, vals) {
    gl.useProgram(pr.p); unit = 0; put(pr, vals);
  }
  function put(pr, vals) {
    for (const k in vals) {
      const u = pr.u[k]; if (!u) continue; const v = vals[k];
      switch (u.type) {
        case gl.FLOAT: u.size > 1 ? gl.uniform1fv(u.loc, v) : gl.uniform1f(u.loc, v); break;
        case gl.INT: gl.uniform1i(u.loc, v); break;
        case gl.FLOAT_VEC2: gl.uniform2fv(u.loc, v); break;
        case gl.FLOAT_VEC3: gl.uniform3fv(u.loc, v); break;
        case gl.FLOAT_VEC4: gl.uniform4fv(u.loc, v); break;
        case gl.FLOAT_MAT3: gl.uniformMatrix3fv(u.loc, false, v); break;
        case gl.SAMPLER_2D: gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v || blank); gl.uniform1i(u.loc, unit++); break;
      }
    }
  }
  function tex(w, h, int, fmt, type, data, filter) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, int, w, h, 0, fmt, type, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter || gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter || gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  function fbo(t) {
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return f;
  }
  function targets(w, h) {
    const T = { w, h, t: [], f: [], fw: Math.max(40, Math.round(w / 9)), fh: Math.max(40, Math.round(h / 9)) };
    T.flow = floatRT ? tex(T.fw, T.fh, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null) : tex(T.fw, T.fh, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null); T.ff = fbo(T.flow);
    for (let i = 0; i < 2; i++) { T.t[i] = tex(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null); T.f[i] = fbo(T.t[i]); }
    const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
    T.ms = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms);
    T.rc = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, T.rc);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.RGBA8, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, T.rc);
    T.rd = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, T.rd);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, T.rd);
    return T;
  }
  function drop(T) {
    if (!T) return;
    T.t.forEach((t) => gl.deleteTexture(t)); T.f.forEach((f) => gl.deleteFramebuffer(f)); gl.deleteTexture(T.flow); gl.deleteFramebuffer(T.ff);
    gl.deleteFramebuffer(T.ms); gl.deleteRenderbuffer(T.rc); gl.deleteRenderbuffer(T.rd);
  }
  function resolve(T, i, b) {
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.f[i]);
    gl.blitFramebuffer(b[0], b[1], b[2], b[3], b[0], b[1], b[2], b[3], gl.COLOR_BUFFER_BIT, gl.NEAREST);
  }
  const tri = () => { gl.bindVertexArray(null); gl.drawArrays(gl.TRIANGLES, 0, 3); };

  /* ---------- geometri ---------- */
  const NU = small ? 108 : 136, NV = small ? 96 : 116;
  const verts = new Float32Array((NU + 1) * (NV + 1) * 2); let vi = 0;
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { verts[vi++] = i / NU; verts[vi++] = j / NV; }
  const idx = new Uint32Array(NU * NV * 6); vi = 0;
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
    const a = j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1; idx.set([a, b, c, b, d, c], vi); vi += 6;
  }
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);

  const PN = small ? 15000 : 34000;
  const seeds = new Float32Array(PN * 4);
  for (let i = 0; i < PN * 4; i += 4) { seeds[i] = Math.random(); seeds[i + 1] = 0.06 + Math.random() * 0.94; seeds[i + 2] = Math.random(); seeds[i + 3] = Math.random(); }
  const pvao = gl.createVertexArray(); gl.bindVertexArray(pvao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  const row = {}; const pd = new Float32Array(U.GLN * U.names.length * 2);
  U.names.forEach((n, j) => { row[n] = j; U.gl[n].forEach((p, i) => { pd[(j * U.GLN + i) * 2] = p[0]; pd[(j * U.GLN + i) * 2 + 1] = p[1]; }); });
  const profTex = tex(U.GLN, U.names.length, gl.RG16F, gl.RG, gl.FLOAT, pd);

  const P = {
    vessel: prog(VESSEL_VS, VESSEL_FS, ["aUV"]), flow: prog(QUAD, FLOW_FS), bg: prog(QUAD, BG_FS), wave: prog(QUAD, WAVE_FS),
    copy: prog(QUAD, COPY_FS), post: prog(QUAD, POST_FS), sand: prog(SAND_VS, SAND_FS, ["aS"])
  };

  /* ---------- ASCII atlası: karakterler gerçek mürekkep yoğunluğuna göre sıralanır ---------- */
  const CW = 40, CH = 64; let glyphTex = null, GN = 1;
  function buildGlyphs() {
    const set = Array.from("·.:-~+=ıicüfölesSOCaN27#%&@"); const c = document.createElement("canvas"); c.width = CW; c.height = CH;
    const x = c.getContext("2d", { willReadFrequently: true });
    const draw = (ctx, ch, ox) => { ctx.fillStyle = "#fff"; ctx.font = `700 ${CH * 0.74}px Martian, Consolas, monospace`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(ch, ox + CW / 2, CH * 0.53, CW); };
    const ink = set.map((ch) => { x.clearRect(0, 0, CW, CH); draw(x, ch, 0); const d = x.getImageData(0, 0, CW, CH).data; let s = 0; for (let i = 3; i < d.length; i += 4) s += d[i]; return [ch, s]; }).sort((a, b) => a[1] - b[1]);
    const a = document.createElement("canvas"); GN = ink.length + 1; a.width = CW * GN; a.height = CH; const y = a.getContext("2d");
    y.fillStyle = "#000"; y.fillRect(0, 0, a.width, CH); ink.forEach(([ch], i) => draw(y, ch, (i + 1) * CW));
    if (glyphTex) gl.deleteTexture(glyphTex);
    glyphTex = tex(a.width, CH, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, a);
  }

  /* ---------- Kelime: her harf kendi hücresinde, genişliği yaylı ---------- */
  const word = { tex: tex(1, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])), n: 0, M: new Float32Array(13), L: new Float32Array(13), E: new Float32Array(12), gap: 0, gapAt: 0, H: new Float32Array(12).fill(1), w: [], vw: [], vh: [], text: "", aspect: 3 };
  const wc = document.createElement("canvas"), wx = wc.getContext("2d");
  function setWord(text, narrow) {
    const W = small ? 1400 : 2560, H = small ? 700 : 1100; wc.width = W; wc.height = H;
    const font = (s) => { wx.font = `800 ${s}px Anybody, "Arial Black", sans-serif`; if ("fontStretch" in wx) wx.fontStretch = narrow ? "condensed" : "extra-expanded"; };
    wx.fillStyle = "#000"; wx.fillRect(0, 0, W, H); wx.fillStyle = "#fff"; wx.textBaseline = "alphabetic";
    font(200);
    const ch = Array.from(text); let adv = ch.map((c) => wx.measureText(c).width), tot = adv.reduce((a, b) => a + b, 0);
    const m = wx.measureText(text), asc = m.actualBoundingBoxAscent, desc = m.actualBoundingBoxDescent;
    const sx = (W - 8) / tot, sy = (H - 24) / (asc + desc);
    let x = 4; word.M[0] = 0;
    ch.forEach((c, i) => { wx.setTransform(sx, 0, 0, sy, x, 12 + asc * sy); wx.fillText(c, 0, 0); x += adv[i] * sx; word.M[i + 1] = x / W; });
    wx.setTransform(1, 0, 0, 1, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, word.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, wc);
    word.n = ch.length; word.text = text; word.aspect = tot / (asc + desc);
    word.base = adv.map((a) => a / tot); word.w = word.base.slice(); word.vw = adv.map(() => 0); word.vh = adv.map(() => 0);
  }

  /* ---------- durum ---------- */
  const S = {
    a: "laledan", b: "laledan", mix: 0, x: 0, y: 0, s: 1, rx: 0, ry: 0, rz: 0,
    heat: 0, noise: 0, stripes: 1, ns: 14, twist: 6, ribs: 0, dens: 0.6, sand: 0, blow: 0,
    tint: [0.75, 0.88, 1], cA: [0.97, 0.96, 1], cB: [0.2, 0.36, 1],
    c1: [0, 0, 1], c2: [0, 0, 0.6], c3: [0.3, 0.4, 1], ink: [0.96, 0.95, 0.98],
    word: 1, wordCol: [0.96, 0.95, 0.98], drip: 0, ascii: 0, lens: 0, show: 1, wy: 0.5, wh: 0.6, wx: 0.02
  };
  const ptr = { x: 0.5, y: 0.5, px: 0.5, py: 0.5, vx: 0, vy: 0, sx: 0.5, sy: 0.5, live: 0 };
  const ring = { z: 0, r: 0, x: 0.5, y: 0.5 };
  let main = null, card = null, waves = [], wi = 0, quality = 1, acc = 0, W = 0, H = 0, time = 0;
  const CARD = [small ? 440 : 640, small ? 550 : 800];

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, small ? 2 : 1.5) * quality;
    const w = Math.max(2, Math.round(canvas.clientWidth * dpr)), h = Math.max(2, Math.round(canvas.clientHeight * dpr));
    U.gfx.dpr = dpr;
    if (w === W && h === H) return;
    W = w; H = h; canvas.width = w; canvas.height = h; drop(main); main = targets(w, h); drop(card); card = null;
    if (floatRT) {
      waves.forEach((o) => { gl.deleteTexture(o.t); gl.deleteFramebuffer(o.f); });
      const a = w / h, ww = a > 1 ? 240 : Math.round(240 * a), wh = a > 1 ? Math.round(240 / a) : 240;
      waves = [0, 1].map(() => { const t = tex(ww, wh, gl.RG16F, gl.RG, gl.HALF_FLOAT, null); const f = fbo(t); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return { t, f, w: ww, h: wh }; });
    }
  }

  function rot(rx, ry, rz) {
    const [a, b, c, d, e, f] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)];
    // Rz * Rx * Ry, sütun öncelikli
    return new Float32Array([e * c - f * b * d, f * c + e * b * d, -a * d, -f * a, e * a, b, e * d + f * b * c, f * d - e * b * c, a * c]);
  }

  function drawScene(T, s, o) {
    const aspect = T.w / T.h;
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.viewport(0, 0, T.fw, T.fh);
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.ff); use(P.flow, { uTime: time + (o.seed || 0), uAspect: aspect, uC1: s.c1, uC2: s.c2, uC3: s.c3 }); tri();
    gl.viewport(0, 0, T.w, T.h); gl.bindFramebuffer(gl.FRAMEBUFFER, T.f[0]);
    use(P.bg, { uFlow: T.flow, uWave: o.wave ? waves[wi].t : blank, uText: word.tex, uHasWave: o.wave ? 1 : 0, uTexel: o.wave ? [1 / waves[wi].w, 1 / waves[wi].h] : [0.01, 0.01], uTime: time + (o.seed || 0), uAspect: aspect,
      uWord: o.word ? s.word : 0, uDrip: s.drip || 0, uC3: s.c3, uWordCol: s.wordCol || s.ink, uL: word.L, uE: word.E, uM: word.M, uH: word.H, uN: word.n, uTY: [(s.wy || 0.5) + (s.wo || 0), (s.wh || 0.5) * (s.wk || 1)] });
    tri();
    const visible = s.show > 0.01 && s.s > 0.01 && Math.abs(s.y) < HALF + 1.1 * s.s;
    if (visible) {
      const base = { uProf: profTex, uShape: [row[s.a], row[s.b], s.mix], uNoise: s.noise, uBlow: s.blow, uRibs: s.ribs, uTwist: s.twist, uTime: time, uAspect: aspect, uScale: s.s, uPos: [s.x, s.y, 0], uRot: rot(s.rx, s.ry, s.rz) };
      const look = { uRes: [T.w, T.h], uHeat: s.heat, uStripes: s.stripes, uNs: s.ns, uTw: s.twist, uDens: s.dens, uBody: s.body || 0, uSand: s.sand, uTint: s.tint, uCA: s.cA, uCB: s.cB, uC1: s.c1, uC2: s.c2, uC3: s.c3 };
      // yalnızca camın kapladığı kutu işlenir; kum varsa bütün ekran
      const R = (1.12 + s.noise * 2.4 + s.blow * 0.35) * s.s + 0.1, rw = s.sand > 0.001 ? 99 : Math.min(R, (Math.max(U.reach[s.a], U.reach[s.b]) * (1 + s.blow * 0.8) + Math.abs(s.rz) * 1.1 + s.noise * 2.4) * s.s + 0.16), u = T.h / 2 / HALF;
      const full = s.sand > 0.001, c0 = (v, m) => Math.max(0, Math.min(m, Math.round(v)));
      const box = full ? [0, 0, T.w, T.h] : [c0(T.w / 2 + (s.x - rw) * u, T.w), c0(T.h / 2 + (s.y - R) * u, T.h), c0(T.w / 2 + (s.x + rw) * u, T.w), c0(T.h / 2 + (s.y + R) * u, T.h)];
      gl.enable(gl.SCISSOR_TEST); gl.scissor(box[0], box[1], Math.max(1, box[2] - box[0]), Math.max(1, box[3] - box[1]));
      gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms); gl.clear(gl.DEPTH_BUFFER_BIT);
      use(P.copy, { uScene: T.t[0] }); tri();
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
      if (s.sand < 0.66) {
        gl.enable(gl.CULL_FACE); gl.bindVertexArray(vao);
        use(P.vessel, Object.assign({ uScene: T.t[0], uBack: 1 }, base, look));
        gl.cullFace(gl.FRONT); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_INT, 0);
        resolve(T, 1, box);
        gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms); gl.clear(gl.DEPTH_BUFFER_BIT);
        use(P.vessel, Object.assign({ uScene: T.t[1], uBack: 0 }, base, look));
        gl.cullFace(gl.BACK); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_INT, 0);
        gl.disable(gl.CULL_FACE);
      }
      if (s.sand > 0.001) {
        gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.bindVertexArray(pvao);
        use(P.sand, Object.assign({ uSand: s.sand, uPx: (small ? 8.5 : 10) * U.gfx.dpr, uGN: GN, uGlyph: glyphTex, uHeat: s.heat, uMouseW: ptr.live ? [(ptr.sx * 2 - 1) * HALF * aspect, (ptr.sy * 2 - 1) * HALF] : [99, 99] }, base));
        gl.drawArrays(gl.POINTS, 0, PN); gl.disable(gl.BLEND); gl.depthMask(true);
      }
      gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(null);
      resolve(T, 0, box); gl.disable(gl.SCISSOR_TEST);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, T.w, T.h);
    const c = (small ? 8 : 10) * U.gfx.dpr;
    use(P.post, { uScene: T.t[0], uGlyph: glyphTex, uRes: [T.w, T.h], uCell: [c, c * 1.6], uMouse: [ptr.sx, ptr.sy], uAscii: o.ascii ? s.ascii : 0, uLens: o.ascii ? s.lens * ptr.live : 0, uGN: GN, uTime: time, uAspect: aspect, uC1: s.c1, uC2: s.c2, uInk: s.ink });
    tri();
  }

  function stepWaves() {
    if (!waves.length) return;
    const speed = Math.min(1, Math.hypot(ptr.x - ptr.px, ptr.y - ptr.py) * 14);
    const cur = waves[wi], nxt = waves[1 - wi];
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.viewport(0, 0, cur.w, cur.h); gl.bindFramebuffer(gl.FRAMEBUFFER, nxt.f);
    use(P.wave, { uPrev: cur.t, uTexel: [1 / cur.w, 1 / cur.h], uHit: [ptr.x, ptr.y, ptr.live * speed * 0.16, 0], uRing: [ring.x, ring.y, ring.z, ring.r], uAspect: W / H });
    tri(); wi = 1 - wi; ring.z = 0;
    ptr.px = ptr.x; ptr.py = ptr.y;
  }

  // Harf genişlikleri: hedefe yay ile gider (esneklik buradan gelir)
  function springWord(dt, targetW, targetH, stiff) {
    const k = stiff || 120, damp = 9, n = word.n; let sum = 0;
    const h = Math.min(dt, 0.033);
    for (let i = 0; i < n; i++) {
      word.vw[i] += ((targetW[i] - word.w[i]) * k - word.vw[i] * damp) * h; word.w[i] = Math.max(0.0005, word.w[i] + word.vw[i] * h); sum += word.w[i];
      word.vh[i] += ((targetH[i] - word.H[i]) * k - word.vh[i] * damp) * h; word.H[i] = Math.max(0, word.H[i] + word.vh[i] * h);
    }
    let x = S.wx; const span = 1 - S.wx * 2 - word.gap; word.L[0] = x;
    for (let i = 0; i < n; i++) { x += (word.w[i] / Math.max(sum, 1e-4)) * span; word.E[i] = x; if (word.gap && i === word.gapAt - 1) { word.gapX = x + word.gap / 2; x += word.gap; } word.L[i + 1] = x; }
  }

  function render(dt) {
    time += dt;
    ptr.sx += (ptr.x - ptr.sx) * Math.min(1, dt * 9); ptr.sy += (ptr.y - ptr.sy) * Math.min(1, dt * 9);
    acc = Math.min(acc + dt, 0.05); while (acc >= 1 / 60) { stepWaves(); acc -= 1 / 60; }
    drawScene(main, S, { wave: waves.length > 0, word: S.word > 0.002, ascii: true });
  }

  // Koleksiyon kartı: aynı motor, küçük hedef, sonuç 2B tuvale kopyalanır
  function pieceState(p, ry, extra) {
    const h = U.hex, b = U.bounds(U.sv[p.form]);
    return Object.assign({ a: p.form, b: p.form, mix: 0, x: 0, y: -(b.hi + b.lo) / 2 * 0.86 + 0.06, s: 0.86, rx: 0.1, ry: ry || 0, rz: 0, heat: 0, noise: 0, stripes: p.stripes, ns: p.ns, twist: p.twist, ribs: p.ribs || 0,
      dens: p.stripes ? 0.75 : 1.05, sand: 0, blow: 0, body: p.body || 0, tint: h(p.tint), cA: [0.98, 0.97, 1], cB: h(p.cB), c1: h(p.bg[0]), c2: h(p.bg[1]), c3: h(p.bg[2]), ink: h(p.ink), show: 1, drip: 0 }, extra || {});
  }
  function renderCard(p, ry, ctx, extra) {
    if (!card) { const k = Math.min(1, W / CARD[0], H / CARD[1]); card = targets(Math.floor(CARD[0] * k), Math.floor(CARD[1] * k)); }
    const keep = time; drawScene(card, pieceState(p, ry, extra), { seed: p.id.length * 37 });
    time = keep;
    ctx.drawImage(canvas, 0, H - card.h, card.w, card.h, 0, 0, ctx.canvas.width, ctx.canvas.height);
  }

  U.gfx = {
    S, ptr, ring, word, HALF, CARD, dpr: 1, resize, render, renderCard, pieceState, setWord, springWord, buildGlyphs,
    get time() { return time; },
    calibrate() {
      const px = new Uint8Array(4), sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), keep = time;
      for (let i = 0; i < 4; i++) render(0.001); sync(); const t0 = performance.now(); for (let i = 0; i < 8; i++) render(0.001); sync();
      const ms = (performance.now() - t0) / 8; time = keep; if (ms > 11.5) { quality = Math.max(0.6, Math.sqrt(11.5 / ms)); resize(); } return { ms, quality };
    },
    lower() { if (quality > 0.55) { quality *= 0.82; resize(); return true; } return false; }
  };
})();
