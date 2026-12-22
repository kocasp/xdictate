// The speaking skull: one still picture on a fine mesh. The mandible, lower teeth, tongue and lip turn about the
// jaw joint as loud as the voice is; the pointer is the X-ray beam. img/jaw.webp says how much each point follows.
(() => {
  const canvas = document.getElementById('film'), gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: true });
  const X = window.XRay = { level: 0, inv: 0, mouse: [.35, -.1], still: matchMedia('(prefers-reduced-motion: reduce)').matches };
  if (!gl) { document.documentElement.classList.add('no-gl'); return; }
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, '#version 300 es\nprecision highp float;\n' + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, `
    layout(location=0) in vec2 a; uniform sampler2D jaw; uniform vec4 box; uniform vec2 size; uniform float shut, back; out vec2 u;
    void main(){ if(back>.5){ u=vec2(-1.); gl_Position=vec4(a*4.-1.,.999,1.); return; }
      u=a; vec2 px=vec2(1017.6,1080.), q=a*px, c=vec2(437.6,440.); float w=textureLod(jaw,a,0.).r, t=-shut*.20*w;
      vec2 d=q-c; q=c+vec2(d.x*cos(t)+d.y*sin(t),-d.x*sin(t)+d.y*cos(t))+vec2(25.,0.)*shut*w;
      vec2 g=box.xy+q/px*box.zw; gl_Position=vec4(g.x/size.x*2.-1.,1.-g.y/size.y*2.,.5-w*.4,1.); }`));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `
    in vec2 u; uniform sampler2D s; uniform vec4 box; uniform vec2 size, beam; uniform float inv, time, on, show, loud, unit, low; out vec4 o;
    float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    float pic(vec2 u){ u=clamp(u,.001,.999); return texture(s,u).g; }
    void main(){
      vec2 g=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y);
      float d=length(g-beam)/unit, b=exp(-d*d*5.2)*on;
      float inside=smoothstep(0.,.12,u.x)*(1.-smoothstep(.985,1.,u.x)*step(u.x,1.))*(1.-smoothstep(low,1.,u.y))*step(0.,u.y)*step(u.x,1.);
      float v=max(pic(u)-.045,0.)*inside;
      vec2 t=vec2(1.6)/box.zw; float soft=(pic(u+t*vec2(3,0))+pic(u-t*vec2(3,0))+pic(u+t*vec2(0,3))+pic(u-t*vec2(0,3)))*.25-.045;
      float bone=v+(v-max(soft,0.)*inside)*(.55+b*.95);            // the beam sharpens the trabeculae
      float x=pow(max(bone,0.),1.12)*(.80+b*.62+loud*.10)+b*.012;
      x*=smoothstep(show,show-.18,g.y/size.y);                      // read out line by line once
      x+=exp(-abs(g.y/size.y-show)*90.)*.32*step(show,1.05);
      x+=(h(gl_FragCoord.xy+fract(time)*83.)-.5)*.035;
      x=clamp(x,0.,1.); x=mix(x,1.-x*.92,inv);
      vec3 c=mix(vec3(.018,.027,.038),vec3(.40,.485,.54),smoothstep(0.,.52,x)); c=mix(c,vec3(.955,.968,.96),smoothstep(.40,.98,x));
      o=vec4(c,1.); }`));
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  gl.useProgram(p); const u = Object.fromEntries(['box', 'size', 'beam', 'shut', 'back', 'inv', 'time', 'on', 'show', 'loud', 'unit', 'low', 's', 'jaw'].map((n) => [n, gl.getUniformLocation(p, n)]));
  const G = 240, grid = [], idx = []; for (let y = 0; y <= G; y++) for (let x = 0; x <= G; x++) { grid.push(x / G, y / G); if (x < G && y < G) { const i = y * (G + 1) + x; idx.push(i, i + 1, i + G + 1, i + 1, i + G + 2, i + G + 1); } }
  const buf = (d) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); return v; };
  const back = buf([0, 0, 1, 0, 0, 1]), mesh = buf(grid); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(idx), gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);

  let ready = false; const ratio = 1017.6 / 1080;
  const load = (src, unit) => new Promise((ok, no) => { const m = new Image(); m.onerror = no; m.src = src; m.onload = () => {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, m); if (!unit) gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, unit ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); ok(); }; });
  gl.uniform1i(u.s, 0); gl.uniform1i(u.jaw, 1);
  Promise.all([load('img/skull.webp', 0), load('img/jaw.webp', 1)]).then(() => { ready = true; t0 = performance.now(); }).catch(() => document.documentElement.classList.add('no-gl'));

  let t0 = 0, last = performance.now(), open = 0, inv = 0, on = 0; const at = [0.35, -.1];
  function frame(now) {
    requestAnimationFrame(frame); if (document.hidden || !ready) return;
    const dt = Math.min(.05, (now - last) / 1000), t = (now - t0) / 1000; last = now;
    const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(innerWidth * d), h = Math.round(innerHeight * d); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    const goal = Math.min(1, X.level * 1.15); open += (goal - open) * (1 - Math.exp(-dt * (goal > open ? 22 : 13))); // jaws open faster than they close
    inv += (X.inv - inv) * (1 - Math.exp(-dt * 9)); on += (1 - on) * (1 - Math.exp(-dt * 1.2));
    const idle = X.touched ? X.mouse : [.42 + Math.sin(t * .5) * .22, -.12 + Math.sin(t * .37) * .42]; for (const i of [0, 1]) at[i] += (idle[i] - at[i]) * (1 - Math.exp(-dt * 7));
    // the picture leans a little away from the pointer
    const phone = innerWidth <= 760, bh = phone ? h * .43 : Math.max(h * 1.04, (w * 1.04) / (16 / 9)), bw = bh * ratio, lx = X.still ? 0 : -at[0] * w * .011, ly = X.still ? 0 : -at[1] * h * .011;
    const x = phone ? w * .5 - bw * .44 : w * 1.02 - bw, y = phone ? h * .005 : (h - bh) * .5;
    gl.uniform4f(u.box, x + lx, y + ly, bw, bh); gl.uniform2f(u.size, w, h); gl.uniform2f(u.beam, (at[0] + 1) / 2 * w, (at[1] + 1) / 2 * h); gl.uniform1f(u.unit, h * .62); gl.uniform1f(u.low, phone ? .66 : .999);
    gl.uniform1f(u.shut, X.still ? 0 : .93 - open * .93); gl.uniform1f(u.inv, inv); gl.uniform1f(u.time, X.still ? 0 : t); gl.uniform1f(u.on, X.still ? 0 : on); gl.uniform1f(u.loud, open); gl.uniform1f(u.show, X.still ? 1.3 : Math.min(1.3, t * .8));
    gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniform1f(u.back, 1); gl.bindVertexArray(back); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.uniform1f(u.back, 0); gl.bindVertexArray(mesh); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_INT, 0);
  }
  requestAnimationFrame(frame);
})();
