import { useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useSettingsStore } from '../state/settingsStore';
import { usePerfStore } from '../state/perfStore';
import { computeInternalResolution } from './resolutionMath';

const sizeVec = new THREE.Vector2();

/**
 * Drives the real stretched-resolution mechanism: the WebGL drawing buffer
 * (what the camera actually renders) is sized independently of the canvas's
 * CSS box. When they have different aspect ratios, the browser compositor
 * stretches the rendered image non-uniformly to fill the CSS box — exactly
 * how real stretched resolution works on a desktop GPU, with no extra
 * render pass. R3F reasserts its own drawing-buffer size on every resize, so
 * this self-heals every frame instead of racing that.
 */
export function ResolutionController() {
  const { gl, camera, size } = useThree();
  const display = useSettingsStore((s) => s.applied.display);
  const dynamicScale = usePerfStore((s) => s.dynamicScaleMultiplier);

  const dynamicResolutionEnabled = useSettingsStore((s) => s.applied.graphics.dynamicResolution);

  useEffect(() => {
    gl.setPixelRatio(1); // we bake device pixel ratio into our own width/height math instead
  }, [gl]);

  useEffect(() => {
    usePerfStore.getState().setDynamicResolutionEnabled(dynamicResolutionEnabled);
  }, [dynamicResolutionEnabled]);

  useFrame((_state, delta) => {
    usePerfStore.getState().recordFrame(delta * 1000);
    const { width, height } = computeInternalResolution(display, { width: size.width, height: size.height, left: 0, top: 0 }, dynamicScale);
    gl.getSize(sizeVec);
    if (Math.round(sizeVec.x) !== width || Math.round(sizeVec.y) !== height) {
      gl.setSize(width, height, false);
      const persp = camera as THREE.PerspectiveCamera;
      if ('aspect' in persp) {
        persp.aspect = width / height;
        persp.updateProjectionMatrix();
      }
    }
    const perf = usePerfStore.getState();
    if (perf.internalWidth !== width || perf.internalHeight !== height) {
      perf.setInternalResolution(width, height);
    }
  });

  return null;
}
