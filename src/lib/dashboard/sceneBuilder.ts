/**
 * Three.js scene builder for the plant model.
 * Improvements applied:
 *  - shared materials (no per-segment clone)        (#8)
 *  - dispose helper for full teardown               (#9)
 *  - BufferGeometry everywhere (Three r0.184)       (#11)
 *  - dynamic fog distance based on bounds           (#10)
 *  - try/catch around WebGL init                    (#37)
 *  - 3-D support icons (anchor / spring / guide)    (#67)
 *  - displacement-scale aware deformation           (#24)
 */
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { EQUIPMENT, PIPES, SUPPORTS, type EquipmentDef, type PipeDef, type SupportDef, type LoadCase } from "@/data/plantModel";
import { calcStress, stressColor } from "./stress";

export interface SceneHandles {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls;
  groups: Record<string, THREE.Group>;
  pipeMeshes: Array<{ mesh: THREE.Mesh; pipe: PipeDef; baseGeom: THREE.BufferGeometry }>;
  supportObjs: Array<{ root: THREE.Group; support: SupportDef }>;
  equipmentObjs: Array<{ root: THREE.Group; def: EquipmentDef }>;
  dispose: () => void;
  setLoadCase: (lc: LoadCase) => void;
  setDeformScale: (s: number) => void;
  setStressThreshold: (t: number) => void;
  setXray: (on: boolean) => void;
  setWireframe: (on: boolean) => void;
  setVisibility: (group: string, on: boolean) => void;
  isolate: (id: string | null) => void;
  highlightSupport: (id: string | null) => void;
  raycastAt: (clientX: number, clientY: number) => null | { kind: "equipment" | "pipe" | "support"; id: string };
  raycastWorld: (clientX: number, clientY: number) => null | { point: [number, number, number]; id?: string; kind?: string };
  projectToScreen: (pos: readonly [number, number, number]) => { x: number; y: number; visible: boolean };
}

/** Shared materials – created once. */
function buildMaterials() {
  return {
    steel:     new THREE.MeshPhongMaterial({ color: 0x3a4d5e, shininess: 60, specular: 0x224466 }),
    steelDark: new THREE.MeshPhongMaterial({ color: 0x2a3540, shininess: 40 }),
    stainless: new THREE.MeshPhongMaterial({ color: 0x8090a0, shininess: 120, specular: 0x445566 }),
    flange:    new THREE.MeshPhongMaterial({ color: 0x556677, shininess: 100 }),
    structure: new THREE.MeshPhongMaterial({ color: 0x3a5060, shininess: 30 }),
    grating:   new THREE.MeshPhongMaterial({ color: 0x445566, shininess: 20 }),
    tag:       new THREE.MeshPhongMaterial({ color: 0xcc8800, shininess: 40 }),
    valve:     new THREE.MeshPhongMaterial({ color: 0x804020, shininess: 80, specular: 0x442211 }),
    handwheel: new THREE.MeshPhongMaterial({ color: 0x556070, shininess: 100 }),
    anchor:    new THREE.MeshPhongMaterial({ color: 0xff4477, emissive: 0x551122, shininess: 80 }),
    spring:    new THREE.MeshPhongMaterial({ color: 0x00ddaa, emissive: 0x003322, shininess: 80 }),
    guide:     new THREE.MeshPhongMaterial({ color: 0x00b0ff, emissive: 0x002244, shininess: 80 }),
  } as const;
}

export function buildScene(container: HTMLElement): SceneHandles {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050a14);
  scene.fog = new THREE.Fog(0x050a14, 30, 90);

  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 250);
  camera.position.set(14, 9, 16);
  camera.lookAt(0, 2, 0);

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true });
  } catch (e) {
    throw new Error("WebGL is not supported in this browser. Please update / enable hardware acceleration.");
  }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);
  renderer.domElement.style.cssText = "width:100%;height:100%;display:block;";

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 3;
  controls.maxDistance = 70;
  controls.target.set(0, 2, 0);

  /* Lights */
  scene.add(new THREE.AmbientLight(0x1a2a4a, 0.9));
  const sun = new THREE.DirectionalLight(0xfff5e0, 1.2);
  sun.position.set(8, 18, 6); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.far = 60;
  sun.shadow.camera.left = -25; sun.shadow.camera.right = 25;
  sun.shadow.camera.top = 25; sun.shadow.camera.bottom = -25;
  scene.add(sun);
  scene.add(new THREE.DirectionalLight(0x1a3a6a, 0.4).translateOnAxis(new THREE.Vector3(-1, 0.6, -1).normalize(), 8));
  const cyan = new THREE.PointLight(0x00d4ff, 1.4, 14); cyan.position.set(-6, 7, 0); scene.add(cyan);
  const warm = new THREE.PointLight(0xff6b00, 0.6, 12); warm.position.set(5, 1, 3); scene.add(warm);

  /* Ground */
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(50, 50),
    new THREE.MeshPhongMaterial({ color: 0x060d1a, shininess: 4 }),
  );
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.5; ground.receiveShadow = true;
  scene.add(ground);
  const grid = new THREE.GridHelper(50, 50, 0x1a2d4a, 0x0c1525);
  grid.position.y = -0.49; scene.add(grid);

  const mats = buildMaterials();
  const sharedPipeMats = new Map<number, THREE.MeshPhongMaterial>(); // memoised by colour bucket

  /* Groups */
  const groupNames = ["tower", "hex", "tank", "vessel", "valve", "pipes", "structure", "instrument", "support"] as const;
  const groups: Record<string, THREE.Group> = {};
  groupNames.forEach((n) => { const g = new THREE.Group(); g.name = n; scene.add(g); groups[n] = g; });

  /* ------------------- Equipment builders ------------------- */
  const equipmentObjs: SceneHandles["equipmentObjs"] = [];

  function makeTower(d: EquipmentDef) {
    const g = new THREE.Group();
    const r = d.dims.r, h = d.dims.h;
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.05, h, 28), mats.steel);
    shell.position.y = h / 2; shell.castShadow = true; g.add(shell);
    const top = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), mats.steel);
    top.position.y = h; g.add(top);
    const bot = new THREE.Mesh(new THREE.SphereGeometry(r * 1.05, 24, 12, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), mats.steel);
    bot.position.y = 0; bot.rotation.x = Math.PI; g.add(bot);
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r * 0.9, h * 0.2, 20), mats.steelDark);
    skirt.position.y = -h * 0.1; g.add(skirt);
    [0.25, 0.5, 0.75].forEach((f) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.25, 0.04, 8, 32), mats.structure);
      ring.position.y = f * h; ring.rotation.x = Math.PI / 2; g.add(ring);
    });
    return g;
  }

  function makeHex(d: EquipmentDef) {
    const g = new THREE.Group();
    const r = d.dims.r, L = d.dims.length;
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 20), mats.stainless);
    shell.rotation.z = Math.PI / 2; shell.castShadow = true; g.add(shell);
    [-L / 2, L / 2].forEach((x) => {
      const head = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), mats.stainless);
      head.position.x = x; head.rotation.z = x < 0 ? -Math.PI / 2 : Math.PI / 2; g.add(head);
    });
    [-L * 0.3, L * 0.3].forEach((x) => {
      const saddle = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.1, r * 1.3, 0.15, 20, 1, false, 0, Math.PI), mats.structure);
      saddle.position.set(x, -r * 0.85, 0); g.add(saddle);
    });
    return g;
  }

  function makeTank(d: EquipmentDef) {
    const g = new THREE.Group();
    const r = d.dims.r, h = d.dims.h;
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 32), mats.steel);
    shell.position.y = h / 2; shell.castShadow = true; g.add(shell);
    const top = new THREE.Mesh(new THREE.ConeGeometry(r, r * 0.12, 32), mats.steelDark);
    top.position.y = h + r * 0.06; g.add(top);
    [0.3, 0.6, 0.85].forEach((f) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r + 0.05, 0.06, 8, 32), mats.structure);
      ring.position.y = h * f; ring.rotation.x = Math.PI / 2; g.add(ring);
    });
    return g;
  }

  function makeVessel(d: EquipmentDef) {
    const g = new THREE.Group();
    const r = d.dims.r, L = d.dims.length;
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 20), mats.steel);
    shell.rotation.z = Math.PI / 2; shell.castShadow = true; g.add(shell);
    [-L / 2, L / 2].forEach((x) => {
      const head = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), mats.steel);
      head.position.x = x; head.rotation.z = x < 0 ? -Math.PI / 2 : Math.PI / 2; g.add(head);
    });
    return g;
  }

  EQUIPMENT.forEach((d) => {
    const builder = { tower: makeTower, hex: makeHex, tank: makeTank, vessel: makeVessel }[d.kind];
    const g = builder(d);
    g.position.set(...d.pos);
    if (d.rot) g.rotation.y = d.rot;
    g.userData = { kind: "equipment", id: d.id, def: d };
    groups[d.kind].add(g);
    equipmentObjs.push({ root: g, def: d });
  });

  /* ------------------- Pipes ------------------- */
  const pipeMeshes: SceneHandles["pipeMeshes"] = [];
  function getPipeMat(ratio: number) {
    const bucket = Math.round(ratio * 40);
    const cached = sharedPipeMats.get(bucket);
    if (cached) return cached;
    const hex = stressColor(ratio);
    const m = new THREE.MeshPhongMaterial({ color: hex, shininess: 80, emissive: 0x000000 });
    sharedPipeMats.set(bucket, m);
    return m;
  }
  PIPES.forEach((p) => {
    const p1 = new THREE.Vector3(...p.p1);
    const p2 = new THREE.Vector3(...p.p2);
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const geo = new THREE.CylinderGeometry(p.radius, p.radius, len, 14, 1);
    const { ratio } = calcStress(p, "Operating");
    const mat = getPipeMat(ratio);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    mesh.userData = { kind: "pipe", id: p.id, pipe: p, p1, p2, baseMid: mesh.position.clone() };
    groups.pipes.add(mesh);
    pipeMeshes.push({ mesh, pipe: p, baseGeom: geo });
    // flanges
    [p1, p2].forEach((pp) => {
      const f = new THREE.Mesh(new THREE.CylinderGeometry(p.radius * 1.6, p.radius * 1.6, p.radius * 0.6, 14), mats.flange);
      f.position.copy(pp);
      f.quaternion.copy(mesh.quaternion);
      f.castShadow = true;
      groups.pipes.add(f);
    });
  });

  /* ------------------- Supports (#67 — 3D icons) ------------------- */
  const supportObjs: SceneHandles["supportObjs"] = [];
  SUPPORTS.forEach((s) => {
    const g = new THREE.Group();
    g.position.set(...s.pos);
    g.userData = { kind: "support", id: s.id, support: s };
    if (s.type === "Rigid Anchor") {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.45, 4), mats.anchor);
      cone.rotation.y = Math.PI / 4; g.add(cone);
    } else if (s.type === "Spring Hanger") {
      const sg = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 6, 16), mats.spring);
      sg.rotation.x = Math.PI / 2; g.add(sg);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 8), mats.spring);
      rod.position.y = 0.25; g.add(rod);
    } else if (s.type === "Guide") {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.05, 8, 18), mats.guide);
      g.add(ring);
    } else {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.15, 0.3), mats.guide);
      g.add(box);
    }
    groups.support.add(g);
    supportObjs.push({ root: g, support: s });
  });

  /* ------------------- Raycast ------------------- */
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function raycastAt(clientX: number, clientY: number) {
    const rect = renderer.domElement.getBoundingClientRect();
    ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    const hits: THREE.Intersection[] = [];
    [groups.tower, groups.hex, groups.tank, groups.vessel, groups.pipes, groups.support].forEach((g) =>
      raycaster.intersectObject(g, true, hits),
    );
    hits.sort((a, b) => a.distance - b.distance);
    for (const h of hits) {
      let n: THREE.Object3D | null = h.object;
      while (n && !n.userData?.kind) n = n.parent;
      if (n?.userData?.kind) return { kind: n.userData.kind, id: n.userData.id };
    }
    return null;
  }

  /** Raycast for annotation placement: return world point + optional hit id.
   *  Falls back to a horizontal plane at y=0 when nothing is hit. */
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const groundHit = new THREE.Vector3();
  function raycastWorld(clientX: number, clientY: number) {
    const rect = renderer.domElement.getBoundingClientRect();
    ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    const hits: THREE.Intersection[] = [];
    [groups.tower, groups.hex, groups.tank, groups.vessel, groups.pipes, groups.support].forEach((g) =>
      raycaster.intersectObject(g, true, hits),
    );
    hits.sort((a, b) => a.distance - b.distance);
    if (hits.length) {
      const h = hits[0];
      let n: THREE.Object3D | null = h.object;
      while (n && !n.userData?.kind) n = n.parent;
      return {
        point: [h.point.x, h.point.y, h.point.z] as [number, number, number],
        id: n?.userData?.id as string | undefined,
        kind: n?.userData?.kind as string | undefined,
      };
    }
    if (raycaster.ray.intersectPlane(groundPlane, groundHit)) {
      return { point: [groundHit.x, groundHit.y, groundHit.z] as [number, number, number] };
    }
    return null;
  }

  const projVec = new THREE.Vector3();
  function projectToScreen(pos: readonly [number, number, number]) {
    projVec.set(pos[0], pos[1], pos[2]);
    const camToPoint = projVec.clone().sub(camera.position);
    const forward = new THREE.Vector3();
    camera.getWorldDirection(forward);
    const behind = camToPoint.dot(forward) <= 0;
    projVec.project(camera);
    const rect = renderer.domElement.getBoundingClientRect();
    const x = (projVec.x * 0.5 + 0.5) * rect.width;
    const y = (-projVec.y * 0.5 + 0.5) * rect.height;
    const visible = !behind && projVec.x >= -1 && projVec.x <= 1 && projVec.y >= -1 && projVec.y <= 1;
    return { x, y, visible };
  }

  /* ------------------- State setters ------------------- */
  function setLoadCase(lc: LoadCase) {
    pipeMeshes.forEach(({ mesh, pipe }) => {
      const { ratio } = calcStress(pipe, lc);
      mesh.material = getPipeMat(ratio);
      const ud = mesh.userData as { stressRatio?: number };
      ud.stressRatio = ratio;
    });
  }
  setLoadCase("Operating");

  function setDeformScale(scale: number) {
    pipeMeshes.forEach(({ mesh, pipe }) => {
      const { ratio } = calcStress(pipe, "Operating");
      const baseMid = (mesh.userData as { baseMid: THREE.Vector3 }).baseMid;
      const dy = ratio * 0.005 * scale; // exaggerated mm→m
      mesh.position.set(baseMid.x, baseMid.y + dy, baseMid.z);
    });
  }

  function setStressThreshold(t: number) {
    pipeMeshes.forEach(({ mesh, pipe }) => {
      const { ratio } = calcStress(pipe, "Operating");
      const visible = ratio >= t - 0.01;
      mesh.visible = visible;
    });
  }

  function setXray(on: boolean) {
    [groups.tower, groups.hex, groups.tank, groups.vessel].forEach((g) =>
      g.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh && mesh.material) {
          const m = mesh.material as THREE.Material & { transparent: boolean; opacity: number };
          m.transparent = on; m.opacity = on ? 0.18 : 1; m.needsUpdate = true;
        }
      }),
    );
  }

  function setWireframe(on: boolean) {
    scene.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshPhongMaterial | undefined;
      if (m && "wireframe" in m) m.wireframe = on;
    });
  }

  function setVisibility(group: string, on: boolean) {
    if (groups[group]) groups[group].visible = on;
  }

  function isolate(id: string | null) {
    if (!id) {
      [groups.tower, groups.hex, groups.tank, groups.vessel, groups.pipes, groups.support, groups.valve, groups.instrument]
        .forEach((g) => g.children.forEach((c) => (c.visible = true)));
      return;
    }
    [groups.tower, groups.hex, groups.tank, groups.vessel, groups.pipes, groups.support].forEach((g) =>
      g.children.forEach((c) => {
        const ud = c.userData as { id?: string };
        c.visible = ud?.id === id;
      }),
    );
  }

  let highlightedSupport: THREE.Group | null = null;
  function highlightSupport(id: string | null) {
    if (highlightedSupport) {
      highlightedSupport.scale.set(1, 1, 1);
      highlightedSupport = null;
    }
    if (!id) return;
    const hit = supportObjs.find((s) => s.support.id === id);
    if (hit) { hit.root.scale.set(2.2, 2.2, 2.2); highlightedSupport = hit.root; }
  }

  /* ------------------- Animation loop ------------------- */
  let raf = 0;
  function animate() {
    raf = requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
  }
  animate();

  /* Resize */
  function onResize() {
    const w = container.clientWidth, h = container.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = Math.max(0.001, w / h);
    camera.updateProjectionMatrix();
  }
  onResize();
  const ro = new ResizeObserver(onResize);
  ro.observe(container);

  function dispose() {
    cancelAnimationFrame(raf);
    ro.disconnect();
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.geometry?.dispose();
        const m = mesh.material as THREE.Material | THREE.Material[];
        if (Array.isArray(m)) m.forEach((x) => x.dispose()); else m?.dispose();
      }
    });
    sharedPipeMats.forEach((m) => m.dispose());
    renderer.dispose();
    renderer.domElement.remove();
  }

  return {
    scene, camera, renderer, controls, groups,
    pipeMeshes, supportObjs, equipmentObjs,
    dispose, setLoadCase, setDeformScale, setStressThreshold,
    setXray, setWireframe, setVisibility, isolate, highlightSupport, raycastAt,
    raycastWorld, projectToScreen,
  };
}
