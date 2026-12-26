// A table with the printed sheet on it, seen from anywhere. The sheet really is flat here: it is one picture on one flat surface.
const VERT = "attribute vec2 a; varying vec2 v; void main() { v = a; gl_Position = vec4(a, 0., 1.); }";
const FRAG = `precision highp float; varying vec2 v; uniform vec3 eye, f, r, u; uniform vec2 size, shift; uniform float zoom, glow, pen; uniform sampler2D sheet;
float pencil(vec3 o, vec3 d, out vec3 n, out float s) { // a real pencil next to the paper, to compare with
  vec3 a = vec3(12.6, 1.5, .36), ax = normalize(vec3(.12, 1., 0.)); vec3 q = o - a; float da = dot(d, ax), qa = dot(q, ax); vec3 dp = d - da * ax, qp = q - qa * ax; float A = dot(dp, dp), B = dot(dp, qp), D = B * B - A * (dot(qp, qp) - .13); if (D < 0.) return -1.;
  float t = (-B - sqrt(D)) / A; s = qa + t * da; if (s > 0. && s < 13.5) { n = normalize(qp + t * dp); return t; }
  float k = .36 / 2.; vec3 tip = a - ax * 2.; q = o - tip; qa = dot(q, ax); qp = q - qa * ax; A = dot(dp, dp) - k * k * da * da; B = dot(dp, qp) - k * k * qa * da; D = B * B - A * (dot(qp, qp) - k * k * qa * qa); if (D < 0.) return -1.; t = (-B - sqrt(D)) / A; s = qa + t * da - 2.; if (s < -2. || s > 0.) return -1.; n = normalize(normalize(qp + t * dp) - k * ax); return t; }
void main() {
  vec2 p = (v - shift) * vec2(size.x / size.y, 1.) * .5 / zoom; vec3 d = normalize(f + r * p.x + u * p.y), c = vec3(.09, .2, .62); float fog = 1.;
  if (d.z < -.001) { float t = -eye.z / d.z; vec2 g = eye.xy + d.xy * t; fog = clamp((t - 70.) / 160., 0., 1.);
    c = mix(vec3(.15, .3, .84), vec3(.12, .25, .75), smoothstep(12., 60., length(g - vec2(0., 12.))));
    vec2 uv = vec2(g.x / 21. + .5, 1. - g.y / 29.7); vec4 s = texture2D(sheet, uv), under = texture2D(sheet, uv - vec2(.012, -.004));
    float along = clamp(dot(g - vec2(12.9, 1.3), vec2(.1191, .9929)), -1.5, 13.5), away = length(g - vec2(12.9, 1.3) - along * vec2(.1191, .9929)); c *= 1. - .35 * pen * (1. - smoothstep(.1, .75, away));
    vec2 q = uv - vec2(.012, -.004); if (q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) c *= 1. - .28 * under.a;
    if (uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.) c = c * (1. - s.a) + s.rgb;
    c = mix(c, vec3(.09, .2, .62), fog); }
  vec3 n; float s, t = pencil(eye, d, n, s); if (t > 0. && pen > .5) { vec3 k = s < -1.45 ? vec3(.13) : s < 0. ? vec3(.93, .8, .6) : s > 12.7 ? vec3(1., .45, .6) : s > 12.1 ? vec3(.8) : vec3(1., .78, .1); c = k * (.5 + .55 * max(0., dot(n, normalize(vec3(-.6, -.78, 1.))))); }
  c += glow * .25 * (1. - length(v) * .5); gl_FragColor = vec4(c, 1.); }`;
export const AIM = [0, 10.5, 0];
const sub = (a, b) => a.map((x, i) => x - b[i]), unit = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// Chooses the zoom and the shift that keep all the points inside an area of the picture (in pixels: left, top, right, bottom).
export function frame(eye, points, [left, top, right, bottom], w, h) {
  const f = unit(sub(AIM, eye)), r = unit(cross(f, [0, 0, 1])), u = cross(r, f), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], ratio = w / h; let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
  for (const p of points) { const d = sub(p, eye), z = dot(d, f), x = dot(d, r) / z, y = dot(d, u) / z; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const zoom = Math.min(((right - left) / h) / (x1 - x0), ((bottom - top) / h) / (y1 - y0), 1.5);
  return { zoom, shift: [(left + right) / w - 1 - ((x0 + x1) * zoom) / ratio, 1 - (top + bottom) / h - (y0 + y1) * zoom] };
}
export function viewer(canvas) {
  const gl = canvas.getContext("webgl", { preserveDrawingBuffer: true, antialias: false, alpha: false }); if (!gl) return null;
  const prog = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(prog, x); } gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, "a"); gl.linkProgram(prog); gl.useProgram(prog); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const at = (n) => gl.getUniformLocation(prog, n), U = Object.fromEntries(["eye", "f", "r", "u", "size", "shift", "zoom", "glow", "pen"].map((n) => [n, at(n)])), aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  return {
    load(sheet) { // the sheet is squeezed into a square picture, because old phones only smooth those
      const a = document.createElement("canvas"); a.width = sheet.width; a.height = sheet.height; a.getContext("2d").putImageData(new ImageData(sheet.data, sheet.width, sheet.height), 0, 0); const b = document.createElement("canvas"); b.width = b.height = 2048; const x = b.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(a, 0, 0, 2048, 2048);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    },
    show(eye, { zoom = 1.25, shift = [0, 0], glow = 0, aim = AIM, pen = true } = {}) {
      const f = unit(sub(aim, eye)), r = unit(cross(f, [0, 0, 1])), u = cross(r, f); gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform3fv(U.eye, eye); gl.uniform3fv(U.f, f); gl.uniform3fv(U.r, r); gl.uniform3fv(U.u, u); gl.uniform2f(U.size, canvas.width, canvas.height); gl.uniform2fv(U.shift, shift); gl.uniform1f(U.zoom, zoom); gl.uniform1f(U.glow, glow); gl.uniform1f(U.pen, pen ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
