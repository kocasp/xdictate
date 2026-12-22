// A radiograph computed, not drawn: every surface adds the length of the path a ray travels
// inside it (Beer–Lambert), so overlapping bones get denser exactly as they do on film.
(() => {
  const canvas = document.getElementById('film');
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) { document.documentElement.classList.add('no-gl'); return; }

  // ---------- anatomy ----------
  const P = [], N = [], T = [], A = [], I = []; // position, normal, tangent, (radius, hollow, weight, rib), index
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };

  function tube(f, { r, hollow = 0.72, w = 1, rib = -1, seg = 64, sides = 14 }) {
    const base = P.length / 3, pts = [];
    for (let i = 0; i <= seg; i++) pts.push(f(i / seg));
    let n = null;
    for (let i = 0; i <= seg; i++) {
      const t = norm(sub(pts[Math.min(seg, i + 1)], pts[Math.max(0, i - 1)]));
      if (!n) n = norm(cross(t, Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
      const d = n[0] * t[0] + n[1] * t[1] + n[2] * t[2];
      n = norm([n[0] - t[0] * d, n[1] - t[1] * d, n[2] - t[2] * d]);
      const b = cross(t, n), u = i / seg, rad = typeof r === 'function' ? r(u) : r;
      for (let s = 0; s <= sides; s++) {
        const a = (s / sides) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a);
        const nn = [n[0] * c + b[0] * q, n[1] * c + b[1] * q, n[2] * c + b[2] * q];
        P.push(pts[i][0] + nn[0] * rad, pts[i][1] + nn[1] * rad, pts[i][2] + nn[2] * rad);
        N.push(...nn); T.push(...t); A.push(rad, hollow, typeof w === 'function' ? w(u) : w, rib);
      }
    }
    const k = sides + 1;
    for (let i = 0; i < seg; i++) for (let s = 0; s < sides; s++) {
      const a = base + i * k + s; I.push(a, a + k, a + 1, a + 1, a + k, a + k + 1);
    }
  }
  const tubeOf = (pts, o) => tube((u) => { // Catmull–Rom through the given points
    const x = u * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(x)), t = x - i;
    const g = (j) => pts[Math.max(0, Math.min(pts.length - 1, j))], [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    return [0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t));
  }, o);

  const W = [.33, .47, .57, .645, .70, .74, .77, .785, .78, .74, .65, .50];
  const D = [.22, .29, .34, .38, .41, .43, .44, .44, .43, .41, .37, .32];
  const END = [.93, .90, .88, .86, .84, .82, .79, .74, .69, .63, .52, .40];
  for (let i = 0; i < 12; i++) for (const s of [-1, 1]) {
    const y0 = 0.96 - i * 0.153, drop = 0.16 + i * 0.024;
    tube((u) => {
      const t = u * END[i], p = t * Math.PI;
      const wob = Math.sin(i * 7.3 + s * 2 + t * 5) * 0.006; // nobody is symmetrical
      return [s * (0.055 + W[i] * Math.pow(Math.sin(p), 0.8)), y0 + 0.055 * Math.sin(p * 1.5) - drop * Math.pow(t, 1.25) * 1.5 + wob, -0.30 * (1 - t) - D[i] * Math.cos(p) * 0.85 + 0.12 * t];
    }, { r: (u) => 0.0265 - 0.006 * Math.abs(u - .45) + (u > .94 ? .006 : 0), rib: i, w: (u) => 1.45 * (1 - .8 * Math.pow(Math.max(0, (u - .62) / .38), 1.6)), seg: 84 });
  }
  for (let k = 0; k < 27; k++) { // vertebrae: waisted bodies, rings of the pedicles, processes
    const y = 1.36 - k * 0.153, big = 0.066 + Math.min(k, 20) * 0.0022, z = -0.33 - 0.07 * Math.sin((k / 17) * Math.PI);
    tube((u) => [0.004 * Math.sin(k), y + (u - .5) * 0.118, z], { r: (u) => big * (0.88 + 0.16 * Math.pow(Math.abs(u * 2 - 1), 2.5)), hollow: 0.84, w: 0.62, seg: 12, sides: 26 });
    for (const s of [-1, 1]) {
      tube((u) => [s * (.045 + .017 * Math.cos(u * 6.2832)), y + .012 + .025 * Math.sin(u * 6.2832), z - .09], { r: .008, hollow: .3, w: 1.1, seg: 18, sides: 8 });
      tubeOf([[s * .05, y + .01, z - .1], [s * .11, y + .022, z - .13], [s * .145, y + .028, z - .15]], { r: .015, w: .7, seg: 10, sides: 10 });
    }
    tubeOf([[0, y, z - .1], [0, y - .04, z - .17], [0, y - .085, z - .21]], { r: .014, w: .7, seg: 10, sides: 10 });
  }
  for (const s of [-1, 1]) {
    tubeOf([[s * .07, .86, .30], [s * .22, .93, .33], [s * .42, .99, .22], [s * .60, 1.04, .05], [s * .76, 1.05, -.02]], { r: (u) => .027 + .012 * Math.pow(Math.abs(u * 2 - 1), 3), w: (u) => 1.1 * Math.min(1, Math.min(u, 1 - u) * 12 + .15), seg: 50 });
    tubeOf([[s * .42, .86, -.44], [s * .47, .55, -.5], [s * .55, .20, -.48]], { r: .013, w: .8, seg: 30, sides: 10 });
    tubeOf([[s * .55, .20, -.48], [s * .66, .45, -.40], [s * .77, .78, -.24]], { r: .018, w: .85, seg: 30, sides: 10 });
    tubeOf([[s * .43, .80, -.46], [s * .60, .90, -.42], [s * .80, 1.03, -.22], [s * .86, 1.06, -.1]], { r: .017, w: .9, seg: 30, sides: 10 });
    tubeOf([[s * .74, .86, -.2], [s * .73, .96, -.08], [s * .72, .93, .04]], { r: .02, w: .9, seg: 16, sides: 10 });
    tubeOf([[s * .85, .955, -.14], [s * .92, .80, -.14], [s * .98, .45, -.14], [s * 1.03, -.1, -.12], [s * 1.07, -.75, -.1], [s * 1.10, -1.5, -.1], [s * 1.12, -2.2, -.1]], { r: (u) => .046 + .042 * Math.exp(-u * 26), hollow: .7, w: .85, seg: 60, sides: 20 });
  }

  // ---------- soft tissue: ellipsoids, some of them air ----------
  const E = [ // centre, radii, weight, softness of the edge
    [[0, -.9, 0], [.97, 2.6, .56], .17, .35], [[0, 1.42, -.08], [.25, .62, .26], .20, .4],
    [[1.05, -.25, -.12], [.23, 1.5, .22], .20, .5], [[-1.05, -.25, -.12], [.23, 1.5, .22], .20, .5],
    [[.76, .92, -.1], [.30, .26, .24], .20, .9], [[-.76, .92, -.1], [.30, .26, .24], .20, .9],
    [[.38, .16, -.02], [.35, .84, .42], -.165, .5], [[-.39, .18, -.02], [.36, .82, .42], -.165, .5],
    [[.05, -.20, .12], [.19, .36, .24], .27, .5], [[.17, -.31, .12], [.23, .25, .22], .24, .6], [[.27, -.40, .12], [.19, .18, .18], .20, .7],
    [[.01, .30, .02], [.10, .46, .16], .30, .7], [[.10, .33, .02], [.07, .10, .10], .7, .7],
    [[-.17, -.02, .02], [.12, .15, .10], .22, 1], [[.20, .05, .02], [.11, .13, .10], .22, 1],
    [[-.36, -2.55, .02], [.66, 1.96, .46], .20, .3], [[.35, -2.62, .02], [.66, 1.95, .44], .16, .3], [[0, -2.7, .02], [.86, 1.95, .46], .12, .8],
    [[0, 1.02, -.06], [.034, .46, .04], -1.3, .5], [[.42, -.90, .1], [.16, .09, .12], -.55, .7],
    [[0, .30, .37], [.075, .42, .022], .45, .6],
  ];
  const SP = [], SI = [];
  for (let i = 0; i <= 28; i++) for (let j = 0; j <= 40; j++) {
    const a = (i / 28) * Math.PI, b = (j / 40) * Math.PI * 2; SP.push(Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b));
    if (i < 28 && j < 40) { const q = i * 41 + j; SI.push(q, q + 41, q + 1, q + 1, q + 41, q + 42); }
  }

  // ---------- programs ----------
  const program = (v, f) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const o = gl.createShader(t); gl.shaderSource(o, '#version 300 es\nprecision highp float;\n' + s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o);
    }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n); }
    return { p, u };
  };
  const bone = program(`
    layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 t; layout(location=3) in vec4 a;
    uniform mat4 m; uniform vec3 eye; uniform float breath; uniform float lv[12];
    out vec3 vn, vt, vv; out vec3 k;
    void main(){ vec3 q=p; float l=0.;
      if(a.w>=0.){ int i=int(a.w+.5); l=lv[i]; float s=smoothstep(.05,.45,abs(q.x));
        q.x*=1.+s*(l*.30+breath*.018); q.z*=1.+s*(l*.16+breath*.03); q.y+=s*(breath*.012+l*.03); }
      k=vec3(a.x,a.y,a.z*(1.+l*1.1)); vn=n; vt=t; vv=eye-q; gl_Position=m*vec4(q,1.); }`, `
    in vec3 vn, vt, vv; in vec3 k; out vec4 o;
    void main(){ vec3 v=normalize(vv), n=normalize(vn), t=normalize(vt);
      float al=max(1.-pow(dot(v,t),2.),.09), nv=dot(n,v)/sqrt(al); if(nv<=0.) discard; nv=min(nv,1.);
      float s2=1.-nv*nv, c=nv-sqrt(max(k.y*k.y-s2,0.))*.86;
      o=vec4(2.*k.x*c*k.z/sqrt(al),0.,0.,1.); }`);
  const soft = program(`
    layout(location=0) in vec3 p; uniform mat4 m; uniform vec3 eye,c,r; out vec3 q,d;
    void main(){ vec3 w=c+p*r; q=p; d=eye-w; gl_Position=m*vec4(w,1.); }`, `
    in vec3 q,d; uniform vec3 r; uniform float w,edge; out vec4 o;
    void main(){ vec3 e=normalize(d)/r; float h=dot(normalize(q),e); if(h<=0.) discard; float c=2.*h/dot(e,e); o=vec4(c*w*smoothstep(0.,edge,h/length(e)),0.,0.,1.); }`);
  const film = program(`layout(location=0) in vec2 p; out vec2 u; void main(){ u=p*.5+.5; gl_Position=vec4(p,0.,1.); }`, `
    in vec2 u; uniform sampler2D s; uniform vec2 px,wl; uniform float inv,time,expo,ratio,loud; out vec4 o;
    float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    void main(){
      float a=texture(s,u).r*.4; for(int i=0;i<6;i++){ float g=float(i)*1.0472; a+=texture(s,u+vec2(cos(g),sin(g))*px*1.1).r*.1; }
      float wide=0.; for(int i=0;i<12;i++){ float g=float(i)*2.4; wide+=texture(s,u+vec2(cos(g),sin(g))*px*(6.+float(i)*2.6)).r; } wide/=12.;
      a+=wide*.16; float x=1.-exp(-max(a,0.)*5.2);
      x=clamp((x-wl.x)/wl.y+.5,0.,1.); x=x*x*(3.-2.*x)*.55+x*.45;
      // the exposure runs down the detector once, when the page opens
      float y=1.-u.y, f=smoothstep(expo,expo-.10,y); x=mix(0.,x,f)+exp(-abs(y-expo)*70.)*.55*step(expo,1.15);
      vec2 c=(u-.5)*vec2(ratio,1.); x*=1.-smoothstep(.45,1.25,length(c))*.6;
      x+=(h(gl_FragCoord.xy+fract(time)*91.)-.5)*(.055+.05*(1.-x)*x);
      x=mix(x,1.-x*.93,inv);
      vec3 k=mix(vec3(.018,.027,.036),vec3(.42,.50,.55),smoothstep(0.,.55,x)); k=mix(k,vec3(.955,.965,.95),smoothstep(.45,1.,x));
      o=vec4(k,1.); }`);

  const vao = (set, idx) => { const v = gl.createVertexArray(); gl.bindVertexArray(v);
    set.forEach(([d, n], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); });
    if (idx) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(idx), gl.STATIC_DRAW); } return v; };
  const vBone = vao([[P, 3], [N, 3], [T, 3], [A, 4]], I), vSoft = vao([[SP, 3]], SI), vQuad = vao([[[-1, -1, 3, -1, -1, 3], 2]]);
  const tex = gl.createTexture(), fb = gl.createFramebuffer(); let w = 0, h = 0, scale = 1;
  function resize() {
    const d = Math.min(devicePixelRatio || 1, 2) * scale, nw = Math.round(innerWidth * d), nh = Math.round(innerHeight * d);
    if (nw === w && nh === h) return; canvas.width = w = nw; canvas.height = h = nh;
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  }

  // ---------- camera and loop ----------
  const X = window.XRay = { level: 0, inv: 0, window: [.46, .92], view: { yaw: 0, pitch: 0, dist: 4.3, x: 0, y: 0 }, mouse: [0, 0], still: matchMedia('(prefers-reduced-motion: reduce)').matches };
  const cur = { yaw: .5, pitch: 0, dist: 5.4, x: X.view.x, y: 0, inv: 0, w0: .46, w1: .92, mx: 0, my: 0 }, lv = new Float32Array(12);
  let t0 = performance.now(), last = t0, slow = 0, frames = 0, acc = 0;
  function camera() {
    const cy = Math.cos(cur.yaw), sy = Math.sin(cur.yaw), cp = Math.cos(cur.pitch), sp = Math.sin(cur.pitch), dist = cur.dist;
    const eyeZ = [cp * sy, sp, cp * cy], r = [cy, 0, -sy], up = cross(eyeZ, r), tgt = [0, cur.y, 0], eye = eyeZ.map((v, i) => tgt[i] + v * dist);
    const f = 1 / Math.tan(.30), ar = w / h, n = .05, q = 20, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const V = [r, up, eyeZ].map((a) => [...a, -dot(a, eye)]), zz = -(q + n) / (q - n), zw = -2 * q * n / (q - n);
    const R = [V[0].map((v, i) => v * f / ar - V[2][i] * cur.x), V[1].map((v) => v * f), V[2].map((v, i) => v * zz + (i === 3 ? zw : 0)), V[2].map((v) => -v)];
    const m = new Float32Array(16); for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) m[b * 4 + a] = R[a][b]; return { m, eye };
  }
  function draw(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; const t = (now - t0) / 1000, k = 1 - Math.exp(-dt * 3.2);
    for (const a of ['yaw', 'pitch', 'dist', 'x', 'y']) cur[a] += (X.view[a] - cur[a]) * k;
    cur.inv += (X.inv - cur.inv) * (1 - Math.exp(-dt * 9)); cur.w0 += (X.window[0] - cur.w0) * k * 2; cur.w1 += (X.window[1] - cur.w1) * k * 2;
    acc += dt; while (acc > .045) { acc -= .045; for (let i = 11; i > 0; i--) lv[i] = lv[i - 1] * .985; lv[0] = X.level; } // sound travels down the ribs
    const sv = [cur.yaw, cur.pitch]; if (!X.still) { cur.yaw += X.mouse[0] * .16 + Math.sin(t * .23) * .035; cur.pitch += X.mouse[1] * .07; }
    resize(); const { m, eye } = camera(); [cur.yaw, cur.pitch] = sv;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(soft.p); gl.uniformMatrix4fv(soft.u.m, false, m); gl.uniform3fv(soft.u.eye, eye); gl.bindVertexArray(vSoft);
    for (const [c, r, wt, e] of E) { gl.uniform1f(soft.u.edge, e); gl.uniform3fv(soft.u.c, c); gl.uniform3fv(soft.u.r, r); gl.uniform1f(soft.u.w, wt * .62); gl.drawElements(gl.TRIANGLES, SI.length, gl.UNSIGNED_INT, 0); }
    gl.useProgram(bone.p); gl.uniformMatrix4fv(bone.u.m, false, m); gl.uniform3fv(bone.u.eye, eye); gl.uniform1f(bone.u.breath, X.still ? 0 : Math.sin(t * 1.15)); gl.uniform1fv(bone.u.lv, lv);
    gl.bindVertexArray(vBone); gl.drawElements(gl.TRIANGLES, I.length, gl.UNSIGNED_INT, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.BLEND); gl.useProgram(film.p); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform2f(film.u.px, 1.3 / innerWidth, 1.3 / innerHeight); gl.uniform2f(film.u.wl, cur.w0, cur.w1); gl.uniform1f(film.u.inv, cur.inv); gl.uniform1f(film.u.time, X.still ? 0 : t); gl.uniform1f(film.u.ratio, w / h);
    gl.uniform1f(film.u.expo, X.still ? 1.3 : Math.min(1.3, Math.max(0, t - .25) * .75)); gl.bindVertexArray(vQuad); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (++frames > 30 && scale > .5) { slow = slow * .95 + dt * .05; if (slow > .030) { scale *= .8; slow = .016; frames = 0; } } // keep weak machines smooth
  }
  const loop = (now) => { if (!document.hidden) draw(now); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
})();
