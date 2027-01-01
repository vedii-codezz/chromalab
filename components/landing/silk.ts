import {
  DoubleSide,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { blueHour } from "@/lib/color/demo-palettes";

const FOV = 30;

/** Raw sRGB channels: the shader writes them straight out, so the dye matches its CSS hex. */
function dye(step: (typeof blueHour)[number]["step"]) {
  const n = parseInt(blueHour.find((s) => s.step === step)!.hex.slice(1), 16);
  return new Vector3(n >> 16, (n >> 8) & 255, n & 255).divideScalar(255);
}

// The only edge ever on screen is the hem: one cubic curve that enters from the right and
// leaves through the bottom, so the screen shows a corner of a much larger cloth.
// Units are the silk box, y pointing down.
const vertexShader = /* glsl */ `
uniform vec2 uSize;
uniform float uTime;
uniform float uFold;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vOut;
varying vec3 vFold;
varying vec2 vCloth;
varying float vHem;

const vec2 P0 = vec2(1.12, 0.08);
const vec2 P1 = vec2(0.46, 0.06);
const vec2 P2 = vec2(0.42, 0.62);
const vec2 P3 = vec2(-0.02, 1.2);
// The cloth hangs from a point above the top right corner; folds fall away from it.
const vec2 GATHER = vec2(1.25, -0.3);

vec2 grad(vec2 p) {
  float a = 6.2831853 * fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  return vec2(cos(a), sin(a));
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(
    mix(dot(grad(i), f), dot(grad(i + vec2(1, 0)), f - vec2(1, 0)), u.x),
    mix(dot(grad(i + vec2(0, 1)), f - vec2(0, 1)), dot(grad(i + vec2(1, 1)), f - vec2(1, 1)), u.x),
    u.y);
}

vec2 toBox(vec2 unit) {
  return vec2(unit.x - 0.5, 0.5 - unit.y) * uSize;
}
vec2 hem(float v) {
  float k = 1.0 - v;
  return toBox(k * k * k * P0 + 3.0 * k * k * v * P1 + 3.0 * k * v * v * P2 + v * v * v * P3);
}
// Far side of the sheet, well off screen.
vec2 far(float v) {
  return toBox(mix(vec2(1.8, 0.42), vec2(1.1, 1.75), v));
}

vec2 fall(vec2 q) {
  return normalize(q - toBox(GATHER));
}

// u runs inward from the hem, v along it. Returns position and distance from the hem in px.
vec4 cloth(float u, float v) {
  vec2 edge = hem(v);
  vec2 reach = far(v) - edge;
  vec2 tangent = normalize(hem(v + 0.001) - edge);
  float fromHem = u * abs(tangent.x * reach.y - tangent.y * reach.x);
  vec2 q = edge + reach * u;
  vec2 hung = q - toBox(GATHER);
  float radius = length(hung);
  float angle = atan(hung.y, hung.x);
  float reachOut = radius / uSize.y;
  float drift = noise(vec2(angle * 4.0, reachOut * 1.1 - uTime * 0.02));
  float phase = angle * 24.0 + drift * 2.4 - uTime * 0.09;
  // Skewed ridges: one steep flank, one long slack one.
  float ridge = sin(phase + 0.55 * sin(phase));
  float strength = 0.75 + 0.7 * noise(vec2(angle * 4.0 + 5.0, reachOut * 0.8 - uTime * 0.012));
  float depth = uFold * radius * strength *
    (0.042 * ridge + 0.055 * noise(vec2(angle * 3.5 - uTime * 0.01, reachOut + 7.0)));
  // Folds ease toward the hem so they ripple the edge without notching it.
  depth *= 0.3 + 0.7 * smoothstep(0.0, 90.0, fromHem);
  return vec4(q, depth, fromHem);
}

void main() {
  // Columns bunch up at the hem, where the roll needs them.
  float u = uv.x * (0.2 + 0.8 * uv.x), v = uv.y;
  vec4 c = cloth(u, v);
  vec3 du = cloth(u + 0.002, v).xyz - c.xyz;
  vec3 dv = cloth(u, v + 0.002).xyz - c.xyz;
  vNormal = normalize(mat3(modelMatrix) * cross(du, dv));
  vec2 tangent = normalize(hem(v + 0.001) - hem(v));
  vec2 out2 = vec2(-tangent.y, tangent.x);
  vOut = vec3(dot(out2, far(v) - hem(v)) > 0.0 ? -out2 : out2, 0.0);
  vec2 down = fall(c.xy);
  vFold = vec3(down, 0.0);
  vec2 hung = c.xy - toBox(GATHER);
  // Weave coordinates that fan with the folds: threads follow the hang of the cloth.
  vCloth = vec2(atan(hung.y, hung.x) * uSize.y, length(hung));
  vHem = c.w;
  vec4 world = modelMatrix * vec4(c.xyz, 1.0);
  vView = cameraPosition - world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const fragmentShader = /* glsl */ `
uniform float uTime;
uniform vec3 uDeep;
uniform vec3 uBase;
uniform vec3 uLight;
uniform vec3 uSheen;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vOut;
varying vec3 vFold;
varying vec2 vCloth;
varying float vHem;

void main() {
  vec3 view = normalize(vView);
  vec3 n = normalize(vNormal);
  if (dot(n, view) < 0.0) n = -n;
  // Rolled hem: the last few pixels turn away like the side of a cord.
  float roll = mix(0.55, 1.0, clamp(vHem / 8.0, 0.0, 1.0)) * 1.5707963;
  n = normalize(n * sin(roll) + vOut * cos(roll));

  vec3 key = normalize(vec3(-0.55 + 0.12 * sin(uTime * 0.17), 0.45, 0.7));
  float lit = dot(n, key) * 0.5 + 0.5;
  vec3 color = mix(uDeep, uBase, smoothstep(0.56, 0.84, lit));
  color = mix(color, uLight, 0.7 * smoothstep(0.88, 1.02, lit));

  // Soft sheen, narrow across the folds and long along them.
  vec3 t = normalize(vFold - n * dot(n, vFold));
  vec3 h = normalize(key + view);
  vec2 off = vec2(dot(h, cross(n, t)) / 0.26, dot(h, t) / 0.8);
  color = mix(color, uSheen, 0.26 * exp(-dot(off, off)) * smoothstep(0.4, 0.8, lit));
  // The shadow the roll casts on the cloth beside it.
  color *= 1.0 - 0.07 * exp(-pow((vHem - 10.0) / 3.0, 2.0));

  // Fine weave fixed to the cloth; fades out before it can shimmer.
  vec2 thread = vCloth * 6.2831853 / 3.5;
  float fade = 1.0 - smoothstep(1.6, 2.8, max(fwidth(thread.x), fwidth(thread.y)));
  float weave = 0.5 * (sin(thread.x) + sin(thread.y));
  float grain = fract(sin(dot(floor(vCloth * 2.0), vec2(12.9898, 78.233))) * 43758.5453);
  gl_FragColor = vec4(color + fade * (0.022 * weave + 0.022 * (grain - 0.5)), 1.0);
}
`;

/** Does nothing without WebGL; returns a function that releases everything. */
export function startSilk(host: HTMLElement): () => void {
  const story = host.closest<HTMLElement>(".story")!;
  const slot = story.querySelector<HTMLElement>('[data-silk-slot="hero"]')!;
  const phone = window.matchMedia("(max-width: 800px)").matches;

  // Probe first: three.js logs a console error before throwing without WebGL.
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { antialias: true });
  if (!context) return () => {};
  const renderer = new WebGLRenderer({ canvas, context });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, phone ? 1.5 : 2));
  host.append(canvas);

  const geometry = new PlaneGeometry(1, 1, phone ? 80 : 150, phone ? 110 : 200);
  const uniforms = {
    uSize: { value: new Vector2() },
    uTime: { value: 0 },
    uFold: { value: 1 },
    uDeep: { value: dye(800) },
    uBase: { value: dye(500) },
    uLight: { value: dye(300) },
    uSheen: { value: dye(200) },
  };
  const material = new ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    side: DoubleSide,
  });
  const mesh = new Mesh(geometry, material);
  // The shader moves every vertex, so the flat plane's bounds are meaningless.
  mesh.frustumCulled = false;
  const scene = new Scene().add(mesh);
  const camera = new PerspectiveCamera(FOV);

  function resize() {
    const { clientWidth: width, clientHeight: height } = host;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // One world unit equals one CSS pixel at z = 0, so HTML boxes map directly.
    camera.position.z = height / 2 / Math.tan((FOV * Math.PI) / 360);
    camera.far = camera.position.z * 3;
    camera.updateProjectionMatrix();
  }

  let last = 0;
  function frame(now: number) {
    // Capped step: no jump after the tab or scene was away.
    uniforms.uTime.value += Math.min((now - last) / 1000, 0.05);
    last = now;
    const box = slot.getBoundingClientRect();
    // The box runs from the slot to the viewport's edge, so the cloth bleeds off it.
    const width = host.clientWidth - box.left;
    uniforms.uSize.value.set(width, box.height);
    mesh.position.set(
      box.left + width / 2 - host.clientWidth / 2,
      host.clientHeight / 2 - (box.top + box.height / 2),
      0,
    );
    renderer.render(scene, camera);
  }

  let onScreen = true;
  function sync() {
    const run = onScreen && !document.hidden;
    canvas.style.visibility = onScreen ? "visible" : "hidden";
    renderer.setAnimationLoop(run ? frame : null);
  }

  const sizes = new ResizeObserver(() => {
    resize();
    frame(last);
  });
  const view = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    sync();
  });

  let stopped = false;
  function stop() {
    if (stopped) return;
    stopped = true;
    delete story.dataset.silk;
    renderer.setAnimationLoop(null);
    sizes.disconnect();
    view.disconnect();
    document.removeEventListener("visibilitychange", sync);
    canvas.removeEventListener("webglcontextlost", stop);
    geometry.dispose();
    material.dispose();
    renderer.dispose();
    canvas.remove();
  }

  try {
    resize();
    frame(0);
  } catch (error) {
    stop();
    throw error;
  }
  story.dataset.silk = "on";
  canvas.addEventListener("webglcontextlost", stop);
  document.addEventListener("visibilitychange", sync);
  sizes.observe(host);
  // The cloth reaches past the slot, so visibility follows the whole scene.
  view.observe(slot.closest(".scene")!);
  sync();
  return stop;
}
