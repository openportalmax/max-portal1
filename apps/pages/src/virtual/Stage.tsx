import { SVGRenderer } from "three/examples/jsm/renderers/SVGRenderer.js";
import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Scene, Part } from "../../../../src/virtual";

function clear(root: T.Group) {
  const materials = new Set<T.Material>();
  root.traverse((o) => {
    if (o instanceof T.Mesh || o instanceof T.LineSegments) {
      o.geometry.dispose();
      for (const m of Array.isArray(o.material) ? o.material : [o.material])
        materials.add(m);
    }
  });
  for (const material of materials) material.dispose();
  root.clear();
}
function build(p: Part, selected: boolean, tiles: T.Texture) {
  const node = new T.Group();
  node.position.set(p.x, p.y, p.z);
  node.rotation.y = (p.turn * Math.PI) / 180;
  const mat = new T.MeshStandardMaterial({
    color: p.color,
    metalness: p.finish === "metal" ? 0.65 : 0,
    roughness: p.finish === "metal" ? 0.25 : 0.8,
    transparent: p.finish === "glass",
    opacity: p.finish === "glass" ? 0.42 : 1,
    map: p.finish === "tiles" ? tiles : null,
    emissive: selected
      ? "#246382"
      : p.kind === "portal"
        ? "#782da4"
        : "#000000",
  });
  function add(geometry: T.BufferGeometry, x: number, y: number, z: number) {
    const m = new T.Mesh(geometry, mat);
    m.position.set(x, y, z);
    m.userData.id = p.id;
    node.add(m);
    return m;
  }
  const { width: w, height: h, depth: d } = p;
  const box = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
  ) => add(new T.BoxGeometry(w, h, d), x, y, z);
  switch (p.kind) {
    case "mesh": {
      if (!p.mesh) {
        box(w, h, d, 0, h / 2, 0);
        break;
      }
      const geometry = new T.BufferGeometry();
      geometry.setAttribute(
        "position",
        new T.Float32BufferAttribute(p.mesh.positions, 3),
      );
      geometry.setIndex(p.mesh.triangles);
      geometry.computeVertexNormals();
      geometry.computeBoundingBox();
      mat.side = T.DoubleSide;
      add(geometry, 0, -(geometry.boundingBox?.min.y ?? 0) * h, 0).scale.set(
        w,
        h,
        d,
      );
      break;
    }
    case "room":
      box(w, 0.1, d, 0, 0, 0).renderOrder = -1;
      box(w, h, 0.16, 0, h / 2, -d / 2);
      for (const sign of [-1, 1]) {
        box(0.16, h, d, (sign * w) / 2, h / 2, 0);
        if (w > 2)
          box((w - 2) / 2, h, 0.16, (sign * (w + 2)) / 4, h / 2, d / 2);
      }
      break;
    case "tree":
      add(new T.CylinderGeometry(0.14, 0.22, h / 2), 0, h / 4, 0);
      add(new T.ConeGeometry(1, h * 0.75, 12), 0, h * 0.63, 0).scale.set(
        w / 2,
        1,
        d / 2,
      );
      break;
    case "orb":
      add(new T.SphereGeometry(0.5, 24, 16), 0, h / 2, 0).scale.set(w, h, d);
      break;
    case "pillar":
      add(new T.CylinderGeometry(0.5, 0.5, 1, 20), 0, h / 2, 0).scale.set(
        w,
        h,
        d,
      );
      break;
    case "portal":
      add(new T.TorusGeometry(0.45, 0.06, 10, 32), 0, h / 2, 0).scale.set(
        w,
        h,
        d,
      );
      break;
    case "door":
      box(w, h, d, p.open ? w : 0, h / 2, 0);
      break;
    case "slope":
      box(w, 0.2, d, 0, h / 2, 0).rotation.x = Math.atan2(h, d);
      break;
    default:
      box(w, h, d, 0, h / 2, 0);
  }
  return node;
}
type Props = {
  scene: Scene;
  selected: string;
  mode: string;
  pick: (id: string) => void;
  doors: Record<string, boolean>;
};
export default function Stage(props: Props) {
  const host = useRef<HTMLDivElement>(null),
    hud = useRef<HTMLOutputElement>(null);
  const update = useRef<(p: Props) => void>(() => {});
  const [failed, fail] = useState(false);
  useEffect(() => {
    const el = host.current!;
    let renderer: T.WebGLRenderer | SVGRenderer;
    try {
      renderer = new T.WebGLRenderer({ antialias: true });
    } catch {
      renderer = new SVGRenderer();
      renderer.setPrecision(2);
    }
    const canvas = document.createElement("div");
    canvas.style.height = "100%";
    canvas.append(renderer.domElement);
    const gpu = renderer instanceof T.WebGLRenderer;
    canvas.tabIndex = 0;
    canvas.setAttribute(
      "aria-label",
      "World. Drag to look, WASD to walk, click to interact.",
    );
    el.append(canvas);
    const world = new T.Scene(),
      camera = new T.PerspectiveCamera(65, 1, 0.05, 1400);
    const orbit = new OrbitControls(camera, canvas);
    const light = gpu
      ? new T.HemisphereLight(0xffffff, 0x8bacdc)
      : new T.AmbientLight(0xffffff);
    const sun = new T.DirectionalLight(0xffecd6, 2);
    sun.position.set(6, 12, 3);
    const objects = new T.Group(),
      base = new T.Group();
    const ground = new T.Mesh(
      new T.PlaneGeometry(900, 900, gpu ? 1 : 24, gpu ? 1 : 24),
      new T.MeshStandardMaterial(),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.06;
    const avatar = new T.Mesh(
      new T.CapsuleGeometry(0.32, 1),
      new T.MeshStandardMaterial(),
    );
    const grid = new T.GridHelper(100, 50, 0x69eacc, 0x456685);
    // SVG uses painter ordering; keep terrain beneath structures.
    ground.renderOrder = -3;
    grid.renderOrder = -2;
    base.add(ground, grid, avatar);
    world.add(objects, base, light, sun);
    const tiles = new T.DataTexture(
      new Uint8Array([
        255, 255, 255, 255, 155, 155, 155, 255, 155, 155, 155, 255, 255, 255,
        255, 255,
      ]),
      2,
      2,
    );
    tiles.wrapS = tiles.wrapT = T.RepeatWrapping;
    tiles.repeat.set(4, 4);
    tiles.needsUpdate = true;
    let mode = "",
      yaw = 0,
      pitch = 0,
      px = 0,
      py = 0,
      drag = false,
      moved = false;
    let pick: Props["pick"];
    const pos = new T.Vector3(0, 1.6, 15),
      keys = new Set<string>(),
      ray = new T.Raycaster();
    const nodes = new Map<
      string,
      { part: Part; open: boolean; node: T.Group; walls: T.Box3[] }
    >();
    let needsFrame = true;
    const invalidate = () => {
      needsFrame = true;
    };
    orbit.addEventListener("change", invalidate);
    const step = new T.Vector3();
    let previousScene: Scene | undefined;
    let previousDoors: Props["doors"] | undefined;
    let previousSelected: string | undefined;
    update.current = ({ scene, selected, mode: next, pick: action, doors }) => {
      pick = action;
      if (mode !== next) {
        invalidate();
        mode = next;
        keys.clear();
        orbit.enabled = grid.visible = mode === "Build";
        avatar.visible = mode === "Follow";
        if (orbit.enabled) {
          camera.position.set(13, 17, 21);
          orbit.target.set(0, 0, 0);
          orbit.update();
        }
      }
      if (
        scene === previousScene &&
        doors === previousDoors &&
        selected === previousSelected
      )
        return;
      invalidate();
      previousScene = scene;
      previousDoors = doors;
      previousSelected = selected;
      world.background = new T.Color(scene.sky);
      light.intensity = scene.light;
      if (!gpu) light.color.setScalar(scene.light / 4);
      ground.material.color.set(scene.ground);
      avatar.material.color.set(scene.tint);
      const remaining = new Set(nodes.keys());
      for (const p of scene.parts) {
        remaining.delete(p.id);
        const open = doors[p.id] ?? p.open;
        let entry = nodes.get(p.id);
        if (!entry || entry.part !== p || entry.open !== open) {
          if (entry) {
            objects.remove(entry.node);
            clear(entry.node);
          }
          const node = build({ ...p, open }, false, tiles);
          objects.add(node);
          node.updateMatrixWorld();
          const walls =
            p.kind === "portal"
              ? []
              : node.children.map((child) =>
                  new T.Box3().setFromObject(child).expandByScalar(0.18),
                );
          entry = { part: p, open, node, walls };
          nodes.set(p.id, entry);
        }
        const material = (
          entry.node.children[0] as T.Mesh<
            T.BufferGeometry,
            T.MeshStandardMaterial
          >
        ).material;
        material.emissive.set(
          p.id === selected
            ? "#246382"
            : p.kind === "portal"
              ? "#782da4"
              : "#000000",
        );
      }
      for (const id of remaining) {
        const { node } = nodes.get(id)!;
        objects.remove(node);
        clear(node);
        nodes.delete(id);
      }
    };
    const resize = new ResizeObserver(() => {
      camera.aspect = el.clientWidth / Math.max(1, el.clientHeight);
      camera.updateProjectionMatrix();
      if (renderer instanceof T.WebGLRenderer)
        renderer.setPixelRatio(Math.min(2, devicePixelRatio));
      renderer.setSize(el.clientWidth, el.clientHeight);
      invalidate();
    });
    resize.observe(el);
    renderer.domElement.addEventListener("webglcontextlost", () => fail(true));
    renderer.domElement.addEventListener("webglcontextrestored", () => {
      fail(false);
      invalidate();
    });
    canvas.onkeydown = (e) => {
      keys.add(e.code);
      if (e.code.startsWith("Arrow")) e.preventDefault();
    };
    canvas.onkeyup = (e) => keys.delete(e.code);
    canvas.onblur = () => keys.clear();
    canvas.onpointerdown = (e) => {
      canvas.focus();
      px = e.clientX;
      py = e.clientY;
      drag = true;
      moved = false;
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove = (e) => {
      if (!drag) return;
      const dx = e.clientX - px,
        dy = e.clientY - py;
      if (!moved && Math.hypot(dx, dy) < 4) return;
      moved = true;
      px = e.clientX;
      py = e.clientY;
      if (!orbit.enabled) {
        yaw -= dx * 0.005;
        pitch = T.MathUtils.clamp(pitch - dy * 0.005, -1.3, 1.3);
        invalidate();
      }
    };
    canvas.onpointercancel = () => {
      drag = false;
    };
    canvas.onpointerup = (e) => {
      drag = false;
      if (moved) return;
      const b = canvas.getBoundingClientRect();
      ray.setFromCamera(
        new T.Vector2(
          (2 * (e.clientX - b.left)) / b.width - 1,
          1 - (2 * (e.clientY - b.top)) / b.height,
        ),
        camera,
      );
      const hit = ray.intersectObjects(objects.children, true)[0];
      if (hit) pick(hit.object.userData.id);
    };
    let last = performance.now(),
      stamp = last,
      frames = 0;
    let frame = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!orbit.enabled) {
        const key = (k: string) => Number(keys.has(k));
        const turn = key("ArrowLeft") - key("ArrowRight");
        yaw += dt * 2 * turn;
        step
          .set(key("KeyD") - key("KeyA"), 0, key("KeyS") - key("KeyW"))
          .normalize()
          .multiplyScalar(dt * 6)
          .applyAxisAngle(T.Object3D.DEFAULT_UP, yaw);
        if (turn || step.lengthSq()) invalidate();
        for (const axis of ["x", "z"] as const) {
          if (!step[axis]) continue;
          pos[axis] += step[axis];
          let blocked = Math.abs(pos[axis]) > 440;
          for (const entry of nodes.values()) {
            if (blocked) break;
            blocked = entry.walls.some((w) => w.containsPoint(pos));
          }
          if (blocked) pos[axis] -= step[axis];
        }
        avatar.position.copy(pos);
        avatar.position.y = 0.83;
        camera.position.copy(pos);
        camera.rotation.set(pitch, yaw, 0, "YXZ");
        if (avatar.visible) {
          camera.translateZ(5);
          camera.position.y += 1;
        }
      }
      if (needsFrame) {
        renderer.render(world, camera);
        frames++;
        needsFrame = false;
      }
      if (now - stamp > 500 && hud.current) {
        hud.current.textContent =
          (frames > 1
            ? Math.round((frames * 1000) / (now - stamp)) + " rendered fps"
            : "Idle") +
          " · X " +
          camera.position.x.toFixed(1) +
          " / Z " +
          camera.position.z.toFixed(1) +
          " · " +
          (renderer instanceof T.WebGLRenderer
            ? renderer.info.render.calls + " draws"
            : "Software 3D · flat shading");
        stamp = now;
        frames = 0;
      }
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      orbit.dispose();
      clear(objects);
      nodes.clear();
      clear(base);
      tiles.dispose();
      if (renderer instanceof T.WebGLRenderer) renderer.dispose();
      canvas.remove();
    };
  }, []);
  useEffect(
    () => update.current(props),
    [props.scene, props.selected, props.mode, props.pick, props.doors],
  );
  return (
    <div className="mv-stage" ref={host}>
      <output ref={hud} />
      {failed && (
        <p role="alert">
          WebGL unavailable. Reopen with graphics acceleration.
        </p>
      )}
    </div>
  );
}
