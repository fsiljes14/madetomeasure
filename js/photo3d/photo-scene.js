/* One archive photograph as a 3D scene. Its depth map (tools/photo_depth.py) lifts
 * every pixel back to where it stood: seen from the origin with the reference lens the
 * mesh looks exactly like the photo, and any move of the camera gives true parallax.
 * Two layers: the near one turns transparent where depth jumps (an object's edge would
 * otherwise stretch like rubber), and the back one — the same photo on an eroded depth,
 * with near objects pushed back — fills what those edges uncover. */
import * as THREE from 'three';

// near/far: where the nearest and farthest pixels are put. The camera walks at most about
// half of `near` into a scene, or it would pass through what's in the foreground.
export const LENS = { fov: 46, aspect: 1398 / 932, near: 2.2, far: 14 };

const vertex = /* glsl */ `
  uniform sampler2D depthMap;
  uniform vec2 texel;
  uniform float tanHalf, aspect, nearInv, farInv;
  varying vec2 vUv;
  varying float vDist, vStretch;
  float dist(vec2 uv) { // relative inverse depth (1 = near) back to a distance
    return 1.0 / (texture2D(depthMap, uv).r * (nearInv - farInv) + farInv);
  }
  void main() {
    // The mesh runs 7% past every edge of the photo (its edge pixels stretched out), so
    // a moving camera never sees past the print into the void.
    vec2 st = uv * 1.14 - 0.07;
    vec2 tuv = clamp(st, 0.0, 1.0);
    vUv = tuv;
    float d = dist(tuv);
    // How fast depth changes around this vertex: high on an object's silhouette.
    float dx = abs(dist(tuv + vec2(texel.x, 0.0)) - dist(tuv - vec2(texel.x, 0.0)));
    float dy = abs(dist(tuv + vec2(0.0, texel.y)) - dist(tuv - vec2(0.0, texel.y)));
    vStretch = max(dx, dy) / d;
    vDist = d;
    vec3 p = vec3((st.x * 2.0 - 1.0) * tanHalf * aspect * d, (st.y * 2.0 - 1.0) * tanHalf * d, -d);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }`;

const fragment = /* glsl */ `
  uniform sampler2D map;
  uniform float cutEdges, haze;
  uniform vec3 hazeColor, tint;
  varying vec2 vUv;
  varying float vDist, vStretch;
  void main() {
    vec3 c = texture2D(map, vUv).rgb;
    float g = dot(c, vec3(0.299, 0.587, 0.114));
    c = mix(vec3(g), vec3(g) * tint, 0.85);                     // warm silver print, not cold grey
    c = mix(c, hazeColor, smoothstep(2.0, 15.0, vDist) * haze); // the hall's dusty air
    float alpha = cutEdges > 0.5 ? 1.0 - smoothstep(0.05, 0.14, vStretch) : 1.0;
    if (alpha < 0.02) discard;
    gl_FragColor = vec4(c, alpha);
    #include <colorspace_fragment>
  }`;

function layer(loader, key, depthFile, cutEdges, segments) {
  const map = loader.load(`assets/scenes/${key}.webp`);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const depthMap = loader.load(`assets/scenes/${key}-${depthFile}.png`);
  depthMap.minFilter = depthMap.magFilter = THREE.LinearFilter;
  depthMap.generateMipmaps = false;
  const material = new THREE.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    transparent: cutEdges,
    uniforms: {
      map: { value: map },
      depthMap: { value: depthMap },
      texel: { value: new THREE.Vector2(1 / segments[0], 1 / segments[1]) },
      tanHalf: { value: Math.tan(THREE.MathUtils.degToRad(LENS.fov / 2)) },
      aspect: { value: LENS.aspect },
      nearInv: { value: 1 / LENS.near },
      farInv: { value: 1 / LENS.far },
      cutEdges: { value: cutEdges ? 1 : 0 },
      haze: { value: 0.28 },
      hazeColor: { value: new THREE.Color(0x6b5a45) },
      tint: { value: new THREE.Color(1.1, 0.98, 0.82) },
    },
  });
  if (!cutEdges) { // the back layer sits a hair behind, so the two never z-fight where they agree
    material.polygonOffset = true;
    material.polygonOffsetFactor = 2;
    material.polygonOffsetUnits = 4;
  }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, ...segments).translate(0.5, 0.5, 0), material);
  mesh.frustumCulled = false; // the shader moves every vertex; the plane's own bounds mean nothing
  mesh.renderOrder = cutEdges ? 1 : 0;
  return mesh;
}

/** A Scene holding the photo's two layers. Phones get a coarser mesh. */
export function photoScene(loader, key, phone) {
  const segments = phone ? [256, 170] : [420, 280];
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x14100c);
  scene.add(layer(loader, key, 'back', false, segments));
  scene.add(layer(loader, key, 'depth', true, segments));
  return scene;
}
