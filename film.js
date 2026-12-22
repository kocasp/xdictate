// The film: a flight in between the ribs (video/dive.mp4), then the beating heart for as long as the page is open
// (video/beat.mp4, whose last frame is its first). Both were generated; nobody's scan is shown.
// The pointer is the X-ray beam, the voice makes the contrast agent glow, the wheel flies back out and in again.
(() => {
  const canvas = document.getElementById('film'), gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
  const X = window.XRay = { level: 0, inv: 0, mouse: [.35, -.1], still: matchMedia('(prefers-reduced-motion: reduce)').matches };
  if (!gl) { document.documentElement.classList.add('no-gl'); return; }
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, '#version 300 es\nprecision highp float;\n' + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, 'void main(){ gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0.,1.); }'));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `
    uniform sampler2D a, b; uniform vec4 box; uniform vec2 size, beam; uniform float mixed, inv, time, on, show, loud, unit, low; out vec4 o;
    float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    vec3 pic(vec2 u){ u=clamp(u,.001,.999); return mix(texture(a,u).rgb,texture(b,u).rgb,mixed); }
    float grey(vec3 c){ return dot(c,vec3(.25,.6,.15)); }
    void main(){
      vec2 g=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y), u=(g-box.xy)/box.zw, t=vec2(4.5)/box.zw;
      float d=length(g-beam)/unit, k=exp(-d*d*5.2)*on;
      float inside=smoothstep(-.001,.04,u.x)*step(u.x,1.)*step(0.,u.y)*(1.-smoothstep(low,1.,u.y));
      vec3 c=pic(u); float v=grey(c), soft=(grey(pic(u+t*vec2(1,0)))+grey(pic(u-t*vec2(1,0)))+grey(pic(u+t*vec2(0,1)))+grey(pic(u-t*vec2(0,1))))*.25;
      float amber=smoothstep(.05,.30,c.r-c.b)*inside;               // the contrast agent
      float x=(max(v-.02,0.)+(v-soft)*(.25+k*.8))*inside*(.92+k*.55)+k*.010;
      x*=smoothstep(show,show-.18,g.y/size.y); x+=exp(-abs(g.y/size.y-show)*90.)*.32*step(show,1.05);
      x*=mix(.45,1.,smoothstep(.30,.48,g.x/size.x+step(low,.99)));     // whatever passes behind the text stays dim
      x+=(h(gl_FragCoord.xy+fract(time)*83.)-.5)*.03; x=clamp(x,0.,1.);
      float n=mix(x,1.-x*.94,inv);
      vec3 q=mix(vec3(.018,.027,.038),vec3(.42,.49,.535),smoothstep(0.,.52,n)); q=mix(q,vec3(.955,.968,.96),smoothstep(.40,.98,n));
      vec3 hot=mix(vec3(1.,.60,.14)*(.25+x*1.25)*(1.+loud*.9),mix(vec3(.93,.95,.93),vec3(.77,.07,.17),smoothstep(.0,.55,x*(1.+loud*.5))),inv);
      o=vec4(mix(q,hot,amber*.9),1.); }`));
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  gl.useProgram(p); gl.bindVertexArray(gl.createVertexArray());
  const u = Object.fromEntries(['a', 'b', 'box', 'size', 'beam', 'mixed', 'inv', 'time', 'on', 'show', 'loud', 'unit', 'low'].map((n) => [n, gl.getUniformLocation(p, n)]));
  gl.uniform1i(u.a, 0); gl.uniform1i(u.b, 1);
  const small = innerWidth <= 760 ? '-s' : '', tex = [0, 1].map((i) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); return t; });
  const put = (i, src) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); };
  const clip = (name, loop) => Object.assign(document.createElement('video'), { muted: true, playsInline: true, loop, preload: 'auto', src: `video/${name}${small}.mp4` });

  // The still picture is there at once, also when a browser will not play the films (data or power saving).
  let ready = false, t0 = 0, moving = false, inside = false, mixed = 0;
  const poster = new Image(); poster.src = 'video/beat.webp';
  poster.onload = () => { if (!moving) { put(1, poster); mixed = 1; if (X.still || failed) start(); } };
  const start = () => { if (!ready) { ready = true; t0 = performance.now(); } };
  let failed = false; const dive = clip('dive', false), beat = clip('beat', true), fail = () => { failed = true; if (!moving && poster.complete) { mixed = 1; start(); } };
  if (!X.still) {
    dive.play().then(() => { moving = true; mixed = 0; start(); }, fail); dive.onerror = beat.onerror = fail; setTimeout(() => { if (!moving) fail(); }, 6000);
    dive.onended = () => { inside = true; beat.play().catch(() => {}); };
    // the wheel or a swipe flies out and back in
    let back = 0; const fly = (dy) => { if (!inside || Math.abs(dy) < 8 || performance.now() - back < 1500) return; back = performance.now(); inside = false; dive.currentTime = 0; mixed = Math.min(mixed, .999); dive.play().catch(() => { inside = true; }); };
    addEventListener('wheel', (e) => fly(e.deltaY), { passive: true });
  }

  let last = performance.now(), loud = 0, inv = 0, on = 0; const at = [0.35, -.1];
  function frame(now) {
    requestAnimationFrame(frame); if (document.hidden || !ready) return;
    const dt = Math.min(.05, (now - last) / 1000), t = (now - t0) / 1000; last = now; const ease = (k) => 1 - Math.exp(-dt * k);
    const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(innerWidth * d), h = Math.round(innerHeight * d); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    if (moving) {
      if (dive.readyState > 1 && mixed < 1) put(0, dive);
      if (inside && beat.readyState > 1 && beat.currentTime > 0) put(1, beat);
      const goal = inside && beat.currentTime > 0 ? 1 : 0; mixed += Math.sign(goal - mixed) * Math.min(Math.abs(goal - mixed), dt * 2.6);
    }
    loud += (Math.min(1, X.level * 1.15) - loud) * ease(14); inv += (X.inv - inv) * ease(9); on += (1 - on) * ease(1.2);
    const idle = X.touched ? X.mouse : [.42 + Math.sin(t * .5) * .22, -.12 + Math.sin(t * .37) * .42]; for (const i of [0, 1]) at[i] += (idle[i] - at[i]) * ease(7);
    const phone = innerWidth <= 760, z = 1.05 + loud * .006, bh = phone ? h * .43 : Math.max(h, w * 9 / 16) * z, bw = bh * 16 / 9, lx = X.still ? 0 : -at[0] * w * .014, ly = X.still ? 0 : -at[1] * h * .014;
    const x = phone ? w * 1.02 - bw : w - bw + (bw - w) * .5 * (bw < w * 1.2 ? 1 : 0), y = phone ? 0 : (h - bh) * .5;
    gl.uniform4f(u.box, x + lx, y + ly, bw, bh); gl.uniform2f(u.size, w, h); gl.uniform2f(u.beam, (at[0] + 1) / 2 * w, (at[1] + 1) / 2 * h); gl.uniform1f(u.unit, h * .62); gl.uniform1f(u.low, phone ? .66 : .9999);
    gl.uniform1f(u.mixed, mixed); gl.uniform1f(u.inv, inv); gl.uniform1f(u.time, X.still ? 0 : t); gl.uniform1f(u.on, X.still ? 0 : on); gl.uniform1f(u.loud, loud); gl.uniform1f(u.show, X.still ? 1.3 : Math.min(1.3, t * 1.4));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  requestAnimationFrame(frame);
})();
