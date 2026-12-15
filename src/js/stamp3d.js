/* The Trulinq rubber stamp in Three.js: a turned navy handle, a blue rubber base and the seal on its face. Shared by
   the pricing hero and the homepage hero. It stands still; it only moves when it presses (on load, or when someone
   clicks it), and it renders only while it moves. The caller tweens `press.t` (0 = resting, 1 = pressed onto the
   desk) and calls `play()` for the duration of the tween. */
import { isTouch } from './main.js';
import { handOverDone } from './wow.js';

function sealTexture(T) {
  const size = 1024, c = document.createElement('canvas'); c.width = c.height = size;
  const ctx = c.getContext('2d');
  const faceGrad = ctx.createRadialGradient(size * .38, size * .3, 0, size * .38, size * .3, size * .85);
  faceGrad.addColorStop(0, '#1A2E4C'); faceGrad.addColorStop(.55, '#06132A'); faceGrad.addColorStop(1, '#020511');
  ctx.fillStyle = faceGrad; ctx.beginPath(); ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2); ctx.fill();
  const rimGrad = ctx.createLinearGradient(size * .2, 0, size * .8, size);
  rimGrad.addColorStop(0, '#77D9FF'); rimGrad.addColorStop(.5, '#007DF3'); rimGrad.addColorStop(1, '#4FC1FF');
  ctx.strokeStyle = rimGrad; ctx.lineWidth = 28; ctx.beginPath(); ctx.arc(size / 2, size / 2, size * .46, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(54,172,255,.45)'; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(size / 2, size / 2, size * .285, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#36ACFF'; ctx.font = '600 92px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const text = 'TRULINQ · VERIFIED · ENTREPRENEUR · '; const radius = size * .37;
  ctx.save(); ctx.translate(size / 2, size / 2);
  const per = (Math.PI * 2) / text.length;
  for (let i = 0; i < text.length; i++) { ctx.save(); ctx.rotate(i * per - Math.PI / 2); ctx.translate(0, -radius); ctx.fillText(text[i], 0, 0); ctx.restore(); }
  ctx.restore();
  const markT = new Path2D('M28 139H775L654 289H406V938H271V289H28Z');
  const markD = new Path2D('M473 362H600V487H668V362H763A288 288 0 0 1 763 938H473ZM600 487H763A163 163 0 0 1 763 813H600Z');
  ctx.save(); ctx.translate(size / 2, size / 2); const mk = (size * .36) / 1080; ctx.scale(mk, mk); ctx.translate(-540, -540);
  const tGrad = ctx.createLinearGradient(0, 139, 0, 938); tGrad.addColorStop(0, '#FCFCFC'); tGrad.addColorStop(1, '#C6C6C6'); ctx.fillStyle = tGrad; ctx.fill(markT);
  const dGrad = ctx.createLinearGradient(0, 362, 0, 938); dGrad.addColorStop(0, '#0080FF'); dGrad.addColorStop(1, '#003CAC'); ctx.fillStyle = dGrad; ctx.fill(markD, 'evenodd');
  ctx.restore();
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

export async function createStamp(canvas, host, o = {}) {
  const T = await import('./three-stamp.js');
  /* arriving through the page hand-over, the WebGL start-up (a blocking task that also stalls the browser's own
     frames) waits until the last sheet has stopped, so it never stutters the sheets or holds them on the screen; the
     stamp then presses without its usual opening pause (arrivedByHandOver in wow.js) */
  await handOverDone();
  const opt = {
    fov: 28, camPos: [0, .9, 9.4], look: [0, .45, 0],
    rest: { x: -.55, y: -.5, z: .12 }, restY: .55, dropY: 1.7,
    /* 'tip' leans the stamp forward as it presses (pricing); 'straight' squares it up so the face lands flat (hero) */
    mode: 'tip', shadowY: -1.9, shadowOpacity: .14, pressShadow: .3, position: [0, 0, 0], scale: 1,
    ...o
  };
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isTouch ? 1.5 : 2));
  renderer.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(opt.fov, 1, .1, 50);
  camera.position.set(...opt.camPos);
  camera.lookAt(...opt.look);

  const hemi = new T.HemisphereLight(0xFFFFFF, 0xDCEBFF, 1.4); scene.add(hemi);
  const key = new T.DirectionalLight(0xFFFFFF, 2.2); key.position.set(3, 6, 4); scene.add(key);
  const rim = new T.DirectionalLight(0x4AB3FF, .9); rim.position.set(-4, 3, -3); scene.add(rim);

  const group = new T.Group();
  const wood = new T.MeshStandardMaterial({ color: 0x102857, roughness: .55, metalness: .05 });
  const navy = new T.MeshStandardMaterial({ color: 0x051B49, roughness: .5, metalness: .1 });
  const rubber = new T.MeshStandardMaterial({ color: 0x2981FB, roughness: .85 });
  const cream = new T.MeshStandardMaterial({ color: 0xF4F7FB, roughness: .6 });
  const pts = [];
  [[.0, 0], [.42, 0], [.46, .12], [.36, .3], [.3, .55], [.34, .8], [.5, 1.05], [.56, 1.35], [.5, 1.6], [.3, 1.78], [.0, 1.82]].forEach(([x, y]) => pts.push(new T.Vector2(x, y)));
  const handle = new T.Mesh(new T.LatheGeometry(pts, 48), wood); handle.position.y = .62; group.add(handle);
  const collar = new T.Mesh(new T.CylinderGeometry(.62, .7, .34, 48), navy); collar.position.y = .45; group.add(collar);
  const plate = new T.Mesh(new T.CylinderGeometry(1.15, 1.15, .18, 64), cream); plate.position.y = .19; group.add(plate);
  const base = new T.Mesh(new T.CylinderGeometry(1.12, 1.12, .2, 64), rubber); base.position.y = 0; group.add(base);
  const face = new T.Mesh(new T.CylinderGeometry(1.1, 1.1, .02, 64), new T.MeshBasicMaterial({ map: sealTexture(T) })); face.position.y = -.1; face.rotation.set(Math.PI, 0, 0); group.add(face);
  const band = new T.Mesh(new T.TorusGeometry(1.14, .05, 16, 64), navy); band.rotation.x = Math.PI / 2; band.position.y = .1; group.add(band);
  group.position.set(opt.position[0], opt.restY, opt.position[2]);
  group.rotation.set(opt.rest.x, opt.rest.y, opt.rest.z);
  group.scale.setScalar(opt.scale);
  scene.add(group);

  /* a hard disc under the stamp, or with softShadow a navy blur that fades out from the centre (on paper) */
  let shadow;
  if (opt.softShadow) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const ctx = c.getContext('2d'), g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(4,22,70,1)'); g.addColorStop(.45, 'rgba(4,22,70,.55)'); g.addColorStop(1, 'rgba(4,22,70,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
    shadow = new T.Mesh(new T.PlaneGeometry(3, 3), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, opacity: opt.shadowOpacity }));
    shadow.rotation.x = -Math.PI / 2;
  } else shadow = new T.Mesh(new T.CylinderGeometry(1.35, 1.35, .01, 64), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: opt.shadowOpacity }));
  shadow.position.set(opt.position[0], opt.shadowY, opt.position[2]); scene.add(shadow);

  /* At night the desk is dark: less light bounces up from it, a stronger blue rim keeps the navy handle's edge against
     it, and the shadow is black rather than navy. It follows the page's theme as it changes. */
  let shadeK = 1;
  const night = () => {
    const dark = document.documentElement.dataset.theme === 'dark';
    hemi.groundColor.setHex(dark ? 0x0B1A36 : 0xDCEBFF); hemi.intensity = dark ? 1.25 : 1.4;
    key.intensity = dark ? 2.6 : 2.2; rim.intensity = dark ? 2.4 : .9;
    if (opt.softShadow) shadow.material.color.setHex(dark ? 0x000000 : 0xFFFFFF); /* tints the navy blur; the hard disc is black already */
    shadeK = dark ? 1.6 : 1;
  };
  night();
  window.addEventListener('themechange', () => { night(); render(); });

  const press = { t: 0 };
  /* lift raises the stamp above its resting height (it can arrive from above and leave again); o fades its shadow */
  const lift = { y: 0, o: 1 };
  const lerp = (a, b, k) => a + (b - a) * k;
  function render() {
    const { x: rx, y: ry, z: rz } = opt.rest;
    if (opt.mode === 'tip') group.rotation.set(rx + press.t * 1.2, ry, rz);
    else group.rotation.set(lerp(rx, 0, press.t), lerp(ry, -.35, press.t), lerp(rz, 0, press.t));
    group.position.y = opt.restY + lift.y - press.t * opt.dropY;
    shadow.scale.setScalar(opt.scale * (1 - press.t * .25)); shadow.material.opacity = Math.min(1, (opt.shadowOpacity + press.t * opt.pressShadow) * lift.o * shadeK);
    renderer.render(scene, camera);
  }
  function resize() { const w = host.clientWidth, h = host.clientHeight || w; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); render(); }
  resize(); new ResizeObserver(resize).observe(host);

  /* render every frame only while a press is playing */
  let raf = null, until = 0;
  const loop = () => { render(); raf = performance.now() < until ? requestAnimationFrame(loop) : null; };
  const play = (seconds) => { until = Math.max(until, performance.now() + seconds * 1000 + 100); if (!raf) raf = requestAnimationFrame(loop); };

  /* screen position (host pixels) of a world point, for lining DOM up with the stamp's landing spot */
  const v = new T.Vector3();
  const project = (x = opt.position[0], y = 0, z = opt.position[2]) => { v.set(x, y, z).project(camera); return { x: (v.x * .5 + .5) * host.clientWidth, y: (-v.y * .5 + .5) * host.clientHeight }; };

  /* how high it rests and how far it drops, for a layout that changes them (the hero's card grows on wider screens) */
  const setRest = (restY, dropY) => { opt.restY = restY; opt.dropY = dropY; render(); };

  return { T, renderer, scene, camera, group, shadow, press, lift, render, play, resize, project, setRest };
}
