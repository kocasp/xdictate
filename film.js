// The film is a real chest: X-rays computed from an anonymous, openly licensed CT (video/README.md), so nothing in it is
// invented. It opens among the vessels of the lung (video/dive.mp4), leaves between the ribs and then turns for as long as
// the page is open (video/beat.mp4, which ends where it begins).
// The picture is a liquid: the pointer stirs it (a small fluid simulation) and it settles again. The dictated words make the vessels glow. Further down the page it moves behind the text and the program, and stays there, dimmed; at the end it lights up in the middle.
(() => {
  const canvas = document.getElementById('film'), gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
  const X = window.XRay = { level: 0, mouse: [.35, -.1], still: matchMedia('(prefers-reduced-motion: reduce)').matches };
  X.ready = new Promise((ok) => { X.go = ok; }); // the film can run; page.js then calls X.open()
  const opened = new Promise((ok) => { X.open = ok; });
  if (!gl) { X.go(); document.documentElement.classList.add('no-gl'); return; }
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, '#version 300 es\nprecision highp float;\n' + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const VS = 'out vec2 q; void main(){ q=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(q*2.-1.,0.,1.); }';
  const program = (fs) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
  gl.bindVertexArray(gl.createVertexArray());

  // ---------- the liquid: velocity, pressure and how far the picture has been carried; lengths are in window heights ----------
  const fluid = !X.still && gl.getExtension('EXT_color_buffer_float') && (() => {
    const N = 144, head = 'in vec2 q; out vec4 o; uniform sampler2D v, s; uniform vec2 px; uniform float asp, dt; ';
    const seg = 'uniform vec4 seg; float near(vec2 p){ p.x*=asp; vec2 a=seg.xy, b=seg.zw-a; a.x*=asp; b.x*=asp; float h=clamp(dot(p-a,b)/max(dot(b,b),1e-7),0.,1.); vec2 d=p-a-b*h; return exp(-dot(d,d)/.0052); } ';
    const P = {
      carry: program(head + seg + 'uniform float fade, top; uniform vec2 push; void main(){ vec2 w=texture(v,q).xy; vec2 c=texture(s,q-dt*w/vec2(asp,1.)).xy*exp(-dt*fade); c+=push*near(q); float l=length(c); o=vec4(l>top?c*top/l:c,0.,1.); }'),
      curl: program(head + 'float c(vec2 p){ return texture(v,p+vec2(px.x,0)).y-texture(v,p-vec2(px.x,0)).y-texture(v,p+vec2(0,px.y)).x+texture(v,p-vec2(0,px.y)).x; } void main(){ vec2 g=vec2(abs(c(q+vec2(0,px.y)))-abs(c(q-vec2(0,px.y))),abs(c(q-vec2(px.x,0)))-abs(c(q+vec2(px.x,0)))); o=vec4(texture(v,q).xy+g/(length(g)+1e-4)*c(q)*dt*11.,0.,1.); }'),
      div: program(head + 'void main(){ o=vec4(.5*(texture(v,q+vec2(px.x,0)).x-texture(v,q-vec2(px.x,0)).x+texture(v,q+vec2(0,px.y)).y-texture(v,q-vec2(0,px.y)).y),0,0,1); }'),
      press: program(head + 'void main(){ o=vec4((texture(s,q+vec2(px.x,0)).x+texture(s,q-vec2(px.x,0)).x+texture(s,q+vec2(0,px.y)).x+texture(s,q-vec2(0,px.y)).x-texture(v,q).x)*.25,0,0,1); }'),
      free: program(head + 'void main(){ o=vec4(texture(v,q).xy-.5*vec2(texture(s,q+vec2(px.x,0)).x-texture(s,q-vec2(px.x,0)).x,texture(s,q+vec2(0,px.y)).x-texture(s,q-vec2(0,px.y)).x),0,1); }'),
    };
    let W = 0, H = N, T; const field = () => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, W, H, 0, gl.RGBA, gl.HALF_FLOAT, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return { t, f }; };
    const from = []; let asp = 1;
    const run = (k, v, s, out, dt, more = {}) => { const { p, u } = P[k]; gl.useProgram(p); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, T[v].t); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, T[s].t);
      gl.uniform1i(u.v, 2); gl.uniform1i(u.s, 3); gl.uniform2f(u.px, 1 / W, 1 / H); gl.uniform1f(u.asp, asp); gl.uniform1f(u.dt, dt); for (const n in more) gl['uniform' + more[n].length + 'f'](u[n], ...more[n]);
      gl.bindFramebuffer(gl.FRAMEBUFFER, T.spare.f); gl.drawArrays(gl.TRIANGLES, 0, 3); [T[out], T.spare] = [T.spare, T[out]]; };
    return (dt, w, h, to) => {
      asp = w / h; const need = Math.round(N * asp); if (need !== W) { if (T) for (const k in T) { gl.deleteTexture(T[k].t); gl.deleteFramebuffer(T[k].f); } W = need; T = { vel: field(), pre: field(), div: field(), off: field(), spare: field() }; }
      const b = to || from, a = from.length ? from.slice() : b, dx = a.length ? (b[0] - a[0]) * asp : 0, dy = a.length ? b[1] - a[1] : 0, seg = a.length ? [a[0], a[1], b[0], b[1]] : [0, 0, 0, 0]; if (to) { from[0] = to[0]; from[1] = to[1]; }
      gl.viewport(0, 0, W, H); const k = Math.min(1, dt * 26);
      run('carry', 'vel', 'vel', 'vel', dt, { fade: [1.1], top: [2.6], push: [dx / dt * k, dy / dt * k], seg }); run('curl', 'vel', 'vel', 'vel', dt);
      run('div', 'vel', 'vel', 'div', dt); for (let i = 0; i < 16; i++) run('press', 'div', 'pre', 'pre', dt); run('free', 'vel', 'pre', 'vel', dt);
      run('carry', 'vel', 'off', 'off', dt, { fade: [1.9], top: [.16], push: [dx * .62, dy * .62], seg });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, T.off.t);
    };
  })();

  // ---------- the picture ----------
  const { p, u } = program(`
    uniform sampler2D a, b, off; uniform vec4 box; uniform vec2 size; uniform float mixed, time, show, loud, low, away; out vec4 o;
    float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    vec3 pic(vec2 u){ u=clamp(u,.001,.999); return mix(texture(a,u).rgb,texture(b,u).rgb,mixed); }
    float grey(vec3 c){ return dot(c,vec3(.25,.6,.15)); }
    vec3 look(vec2 g, float lift, float grain){
      vec2 u=(g-box.xy)/box.zw, t=vec2(4.5)/box.zw;
      float inside=smoothstep(-.001,.04,u.x)*(1.-smoothstep(1.-.08*away-.0001,1.,u.x))*step(0.,u.y)*(1.-smoothstep(low,1.,u.y));
      vec3 c=pic(u); float v=grey(c), soft=(grey(pic(u+t*vec2(1,0)))+grey(pic(u-t*vec2(1,0)))+grey(pic(u+t*vec2(0,1)))+grey(pic(u-t*vec2(0,1))))*.25;
      float amber=smoothstep(.05,.30,c.r-c.b)*inside;               // the vessels, tinted in the film
      float x=(max(v-.02,0.)+(v-soft)*(.35+lift))*inside*(1.+lift*.45);
      x=1.-exp(-2.1*x); x*=mix(mix(.45,1.,smoothstep(.30,.48,g.x/size.x+step(low,.99))),1.,away);     // whatever passes behind the text stays dim
      x*=smoothstep(show,show-.18,g.y/size.y); x=clamp(x+grain,0.,1.);
      float n=x;
      vec3 q=mix(vec3(.0157,.0314,.043),vec3(.36,.47,.53),smoothstep(0.,.52,n)); q=mix(q,vec3(.94,.975,.99),smoothstep(.40,.98,n));
      vec3 hot=mix(vec3(.10,.27,.36),vec3(.83,.95,1.),smoothstep(.05,.75,x*(1.+loud*1.1)))*(.8+loud*.35);
      return mix(q,hot,amber*.9); }
    void main(){
      vec2 s=gl_FragCoord.xy/size, g=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y), d=texture(off,s).xy*vec2(1.,-1.)*size.y;
      float m=length(d)/size.y, lift=smoothstep(.0,.10,m)*.9, grain=(h(gl_FragCoord.xy+fract(time)*83.)-.5)*.028;
      vec3 c=look(g-d,lift,grain);
      if(m>.0015){ c.r=look(g-d*1.08,lift,grain).r; c.b=look(g-d*.92,lift,grain).b; }   // the energies come apart where it is stirred
      o=vec4(c,1.); }`);
  gl.useProgram(p); gl.uniform1i(u.a, 0); gl.uniform1i(u.b, 1); gl.uniform1i(u.off, 2);
  { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); }
  const small = innerWidth <= 760 ? '-s' : '', tex = [0, 1].map((i) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); return t; });
  const put = (i, src) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); };
  const clip = (name, loop) => Object.assign(document.createElement('video'), { muted: true, playsInline: true, loop, preload: 'auto', src: `video/${name}${small}.mp4?3` });

  // The still picture is there at once, also when a browser will not play the films (data or power saving).
  let ready = false, t0 = 0, moving = false, inside = false, mixed = 0;
  const poster = new Image(); poster.src = 'video/beat.webp?2';
  poster.onload = () => { if (!moving) { put(1, poster); mixed = 1; if (X.still || failed) start(); } };
  const start = () => { if (!ready) { ready = true; t0 = performance.now(); X.go(); } };
  let failed = false; const dive = clip('dive', false), beat = clip('beat', true), fail = () => { failed = true; if (!moving && poster.complete) { mixed = 1; start(); } };
  if (!X.still) {
    // begin when the opening can run without a stop, and give the logo a moment
    const loaded = new Promise((ok) => { dive.oncanplaythrough = ok; setTimeout(ok, 5000); dive.load(); });
    Promise.all([loaded, new Promise((ok) => setTimeout(ok, 1100))]).then(() => { X.go(); return opened; }).then(() => dive.play()).then(() => { moving = true; mixed = 0; start(); }, fail); dive.onerror = beat.onerror = fail; setTimeout(() => { if (!moving) fail(); }, 10000);
    dive.onended = () => { inside = true; beat.play().catch(() => {}); };
  }

  const finale = document.getElementById('start');
  let last = performance.now(), loud = 0, gone = -1; const at = [0, 0];
  function frame(now) {
    requestAnimationFrame(frame); if (document.hidden || !ready) return;
    const s = Math.min(1, scrollY / innerHeight), away = s * s * (3 - 2 * s), e = Math.min(1, Math.max(0, (1.1 - finale.getBoundingClientRect().top / innerHeight) * 1.5)), end = e * e * (3 - 2 * e); // the end of the page: the whole chest, in the middle, lit
    if (away + end !== gone) { gone = away + end; canvas.style.opacity = 1 - .56 * away + .46 * end; document.body.style.setProperty('--away', away); }
    const dt = Math.min(.05, (now - last) / 1000), t = (now - t0) / 1000; last = now; const ease = (k) => 1 - Math.exp(-dt * k);
    const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(innerWidth * d), h = Math.round(innerHeight * d); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    if (moving) {
      if (dive.readyState > 1 && mixed < 1) put(0, dive);
      if (inside && beat.readyState > 1 && beat.currentTime > 0) put(1, beat);
      const goal = inside && beat.currentTime > 0 ? 1 : 0; mixed += Math.sign(goal - mixed) * Math.min(Math.abs(goal - mixed), dt * 30);
    }
    loud += (Math.min(1, X.level * 1.15) - loud) * ease(14);
    const to = X.touched ? X.mouse : [0, 0]; for (const i of [0, 1]) at[i] += (to[i] - at[i]) * ease(4);
    if (fluid) fluid(Math.max(dt, .004), w, h, X.touched && [(X.mouse[0] + 1) / 2, (1 - X.mouse[1]) / 2]); gl.useProgram(p);
    const phone = innerWidth <= 760, z = 1.05 + loud * .006, bh = phone ? h * (.43 + .57 * away) : (Math.max(h, w * 9 / 16) * (1 - end) + h * end) * z, bw = bh * 16 / 9, lx = X.still ? 0 : -at[0] * w * .014, ly = X.still ? 0 : -at[1] * h * .014;
    const x0 = phone ? w * 1.02 - bw + (bw * .26 - w * .52) * away : w - bw + (bw - w) * .5 * (bw < w * 1.2 ? 1 : 0) - w * .2 * away, x = x0 + (w * .5 - bw * .725 - x0) * end, y = phone ? 0 : (h - bh) * .5;
    gl.uniform4f(u.box, x + lx, y + ly, bw, bh); gl.uniform2f(u.size, w, h); gl.uniform1f(u.low, phone ? .66 + .3399 * away : .9999); gl.uniform1f(u.away, away);
    gl.uniform1f(u.mixed, mixed); gl.uniform1f(u.time, X.still ? 0 : t); gl.uniform1f(u.loud, loud); gl.uniform1f(u.show, X.still ? 1.3 : Math.min(1.3, t * 1.4)); 
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  requestAnimationFrame(frame);
})();
