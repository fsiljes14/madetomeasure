/* The 3D world behind the home page: one 3D photo scene per chapter (photo-scene.js),
 * a camera that moves through each as the visitor scrolls, and a dip through darkness
 * between photographs — the outgoing scene keeps pushing in as it darkens, the next
 * one is already moving as it emerges. Dust drifts in 3D in front of every scene.
 * Where the walk is comes from the page (js/views/world.js passes a timeline).
 * Loaded on demand; mount() returns a teardown. */
import * as THREE from 'three';
import { photoScene, LENS } from './photo-scene.js';

// Camera move per scene, in the photo's own frame (the photo is "true" from the origin,
// looking down -Z). from → to across the chapter; look is the point kept in view.
// The camera never steps behind the origin, looks stay near the photo's axis, and
// lateral moves stay within ~0.3, so parallax reveals and never tears.
const MOVES = {
  hall:   { from: [0, 0, -0.1],       to: [0.1, -0.06, -1.15], look: [0.25, -0.15, -10] }, // walk down the aisle
  light:  { from: [0.28, 0.06, -0.1], to: [-0.2, 0, -0.9],     look: [-0.15, -0.05, -7] }, // drift past him, into the light
  hands:  { from: [-0.25, 0.05, -0.1],to: [0.2, -0.04, -0.85], look: [0.15, -0.1, -6] },   // round the loom to his hands
  ledger: { from: [0, 0.2, -0.1],     to: [0.04, 0.02, -0.9],  look: [0, -0.45, -6] },     // lean over the table
  yarn:   { from: [0.3, 0, -0.1],     to: [-0.24, -0.04, -1.0],look: [-0.2, -0.12, -8] },  // past the looms to the yarn
};

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function dust(phone) {
  const count = phone ? 350 : 900;
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos.set([(Math.random() - 0.5) * 4, (Math.random() - 0.5) * 2.6, -0.6 - Math.random() * 6], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255,240,215,1)');
  grad.addColorStop(1, 'rgba(255,240,215,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 32);
  const points = new THREE.Points(geo, new THREE.PointsMaterial({
    map: new THREE.CanvasTexture(c), size: 0.018, transparent: true, opacity: 0.5,
    depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  const base = pos.slice();
  const update = time => {
    const t = time * 0.00015;
    for (let i = 0; i < count; i++) { // slow wandering, each mote on its own phase
      pos[i * 3] = base[i * 3] + Math.sin(t + i) * 0.12;
      pos[i * 3 + 1] = base[i * 3 + 1] + Math.sin(t * 1.4 + i * 0.7) * 0.08 - ((t * 0.05 + i * 0.013) % 0.4);
    }
    geo.attributes.position.needsUpdate = true;
  };
  return { points, update };
}

/** host: the element the canvas fills. keys: the scenes, in walk order.
 * timeline(): { i, t, dark } — current scene index, progress through it (0–1), and
 * how dark the dip at a seam is (0–1). */
export async function mount(host, keys, timeline) {
  const phone = matchMedia('(max-width: 760px)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.5 : 2));
  renderer.autoClear = false;
  host.appendChild(renderer.domElement);

  const manager = new THREE.LoadingManager();
  const loaded = new Promise((ok, fail) => { manager.onLoad = ok; manager.onError = url => fail(new Error(`missing ${url}`)); });
  const loader = new THREE.TextureLoader(manager);
  const scenes = keys.map(key => photoScene(loader, key, phone));
  const motes = dust(phone);

  const camera = new THREE.PerspectiveCamera(LENS.fov, 1, 0.05, 60);
  // Full-screen quad of the mill's darkness, laid over the scene during a dip.
  const fade = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { opacity: { value: 0 } },
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform float opacity; void main() { gl_FragColor = vec4(0.055, 0.04, 0.03, opacity); }',
    transparent: true, depthTest: false, depthWrite: false,
  }));
  const fadeScene = new THREE.Scene();
  fadeScene.add(fade);
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = host;
    renderer.setSize(w, h, false);
    // Keep the photo covering the frame: a wider frame than the photo narrows the lens.
    // A 6% overscan leaves room for the lateral moves.
    const tanV = Math.tan(THREE.MathUtils.degToRad(LENS.fov / 2)) * Math.min(1, LENS.aspect / (w / h)) / 1.06;
    camera.aspect = w / h;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(tanV));
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();

  const lookAt = new THREE.Vector3();
  /** Pose cam for chapter i at local progress t (may run a little past 0–1 in a dissolve). */
  const to = new THREE.Vector3();
  const pose = (cam, i, t) => {
    const m = MOVES[keys[i]];
    cam.position.set(...m.from).lerp(to.set(...m.to), clamp(t, 0, 1));
    cam.lookAt(lookAt.set(...m.look));
  };

  const frame = time => {
    const { i, t, dark } = timeline();
    motes.update(time);
    renderer.clear();
    pose(camera, i, t);
    scenes[i].add(motes.points);
    renderer.render(scenes[i], camera);
    if (dark > 0.001) {
      fade.material.uniforms.opacity.value = dark;
      renderer.render(fadeScene, flat);
    }
  };

  await loaded;
  const unsubscribe = Scroll.onFrame(frame);

  return () => {
    unsubscribe();
    observer.disconnect();
    for (const s of [...scenes, fadeScene]) s.traverse(o => {
      o.geometry?.dispose();
      const m = o.material;
      if (m) { Object.values(m.uniforms || {}).forEach(u => u.value?.isTexture && u.value.dispose()); m.map?.dispose(); m.dispose(); }
    });
    renderer.dispose();
    renderer.domElement.remove();
  };
}
