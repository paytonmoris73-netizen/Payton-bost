/**
 * Generic Three.js scene renderer shared by every 3D Learning Lab topic —
 * one renderer, many content sets (see labs3d.ts), not a parallel engine per
 * scene. Handles camera/controls/resize/lighting and raycasts taps against
 * each object's hotspot markers so the caller can show real labeled info.
 */
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Lab3DObject } from "../labs3d";

export function Scene3D({
  objects,
  onSelectHotspot,
  className,
}: {
  objects: Lab3DObject[];
  onSelectHotspot: (objectId: string, hotspotId: string) => void;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const onSelectRef = useRef(onSelectHotspot);
  onSelectRef.current = onSelectHotspot;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 3, 9);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.6;
    controls.minDistance = 2;
    controls.maxDistance = 30;

    scene.add(new THREE.AmbientLight(0xffffff, 0.75));
    const dir = new THREE.DirectionalLight(0xffffff, 0.9);
    dir.position.set(4, 6, 5);
    scene.add(dir);

    const groups: { objectId: string; group: THREE.Object3D }[] = [];
    for (const obj of objects) {
      const group = obj.build();
      group.userData.objectId = obj.id;
      group.traverse((child) => {
        if (child.userData.hotspotId) child.userData.objectId = obj.id;
      });
      scene.add(group);
      const orbitRing = group.userData.orbitRing as THREE.Object3D | undefined;
      if (orbitRing) scene.add(orbitRing);
      groups.push({ objectId: obj.id, group });
    }

    function resize() {
      if (!container) return;
      const { width, height } = container.getBoundingClientRect();
      if (width === 0 || height === 0) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    }
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    function onPointerDown(e: PointerEvent) {
      downPos = { x: e.clientX, y: e.clientY };
    }
    function onPointerUp(e: PointerEvent) {
      const movedFar = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6;
      if (movedFar || !container) return;
      const rect = container.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(scene.children, true);
      for (const hit of hits) {
        const hotspotId = hit.object.userData.hotspotId as string | undefined;
        const objectId = hit.object.userData.objectId as string | undefined;
        if (hotspotId && objectId) {
          onSelectRef.current(objectId, hotspotId);
          break;
        }
      }
    }
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    let raf = 0;
    function animate() {
      controls.update();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(animate);
    }
    animate();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      controls.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) m.dispose();
        }
      });
      renderer.dispose();
      container.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [objects]);

  return <div ref={containerRef} className={`relative h-full w-full touch-none ${className ?? ""}`} />;
}
