// The far background: Milky Way, dust, and the hills you start from. Drawn at low
// resolution on the GPU, which suits it because everything here is soft.
const frag = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 res;
uniform float time, cam, lift, side;
uniform vec2 look;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0., a = .5;
  for (int i = 0; i < 6; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; }
  return v;
}
float ridge(float x, float seed, float size) { return fbm(vec2(x * size + seed, seed)) ; }

void main() {
  vec2 uv = (gl_FragCoord.xy - .5 * res) / res.y;
  vec2 sky = uv + look * .03;
  float up = uv.y + .5;

  vec3 col = mix(vec3(.02, .036, .078), vec3(.008, .013, .028), smoothstep(0., 1., up));

  // The galaxy turns and slides past as you travel.
  float a = .62 + cam * .16;
  vec2 p = mat2(cos(a), sin(a), -sin(a), cos(a)) * (sky - vec2(.12, .08));
  p.x += cam * .42 + time * .0015;
  float warp = fbm(p * 1.7 + 3.1);
  float band = exp(-pow((p.y + (warp - .5) * .22) * 3.4, 2.));
  float cloud = fbm(p * 2.6 + warp * 1.3);
  float fine = fbm(p * 9. + warp * 3.);
  float dust = smoothstep(.42, .74, fbm(vec2(p.x * 2.2, p.y * 6.) + warp * 1.8 + 9.));
  float core = exp(-pow(p.y * 7., 2.)) * smoothstep(.3, .75, cloud);
  vec3 milk = vec3(.2, .25, .4) * band * (.22 + cloud * .95) + vec3(.62, .4, .27) * core * .5;
  milk *= .72 + fine * .6;
  milk *= 1. - dust * band * .82;
  milk += vec3(.42, .1, .2) * band * smoothstep(.62, .82, fbm(p * 4.3 + 20.)) * .28;
  col += milk * mix(.8, .34, lift);

  // Unresolved starlight gives the band its grain.
  col += band * pow(hash(floor(gl_FragCoord.xy) + floor(cam * 90.)), 26.) * .08;

  // Keep the reading side quiet.
  float shade = smoothstep(-.15, .75, -side * uv.x / (res.x / res.y) * 2.);
  col *= 1. - .5 * abs(side) * shade;

  // Lift-off: the hills and the last light on the horizon drop away.
  float drop = lift * 1.5;
  float ground = uv.y + drop;
  if (lift < .999) {
    col += vec3(.95, .47, .22) * exp(-max(ground + .33, 0.) * 7.5) * .36 * (1. - lift);
    col += vec3(.16, .36, .5) * exp(-max(ground + .33, 0.) * 2.7) * .26 * (1. - lift);
    float px = 1.6 / res.y;
    float far = -.35 + (ridge(uv.x + look.x * .012, 4., 1.7) - .5) * .3;
    float mid = -.42 + (ridge(uv.x + look.x * .025, 11., 2.3) - .5) * .28;
    float near = -.5 + (ridge(uv.x + look.x * .05, 23., 3.1) - .5) * .2;
    // Trees along the closest ridge.
    near += .018 * noise(vec2(uv.x * 90., 2.)) + .012 * noise(vec2(uv.x * 210., 7.));
    col = mix(col, vec3(.07, .085, .13), smoothstep(px, -px, ground - far));
    col = mix(col, vec3(.032, .044, .075), smoothstep(px, -px, ground - mid));
    col = mix(col, vec3(.008, .012, .024), smoothstep(px, -px, ground - near));
  }

  col *= 1. - .35 * dot(uv, uv);
  // Dither, so the dark gradients never band.
  col += (hash(gl_FragCoord.xy + fract(time)) - .5) / 200.;
  o = vec4(col, 1);
}`

export function createNebula(host: HTMLElement) {
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false })
  if (!gl) return null
  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!
    gl.shaderSource(s, src)
    gl.compileShader(s)
    return s
  }
  const prog = gl.createProgram()
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}'))
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, frag))
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn('Sky shader failed, using a plain background.', gl.getProgramInfoLog(prog))
    return null
  }
  gl.useProgram(prog)
  gl.bindVertexArray(gl.createVertexArray())
  const at = Object.fromEntries(['res', 'time', 'cam', 'lift', 'side', 'look'].map((n) => [n, gl.getUniformLocation(prog, n)]))
  host.append(canvas)
  return {
    size(w: number, h: number) {
      const k = Math.min(0.75, 900 / Math.max(w, h))
      canvas.width = Math.max(1, Math.round(w * k))
      canvas.height = Math.max(1, Math.round(h * k))
      gl.viewport(0, 0, canvas.width, canvas.height)
    },
    draw(u: { time: number; cam: number; lift: number; side: number; look: [number, number] }) {
      gl.uniform2f(at.res, canvas.width, canvas.height)
      gl.uniform1f(at.time, u.time)
      gl.uniform1f(at.cam, u.cam)
      gl.uniform1f(at.lift, u.lift)
      gl.uniform1f(at.side, u.side)
      gl.uniform2f(at.look, ...u.look)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    dispose() {
      gl.getExtension('WEBGL_lose_context')?.loseContext()
      canvas.remove()
    },
  }
}
