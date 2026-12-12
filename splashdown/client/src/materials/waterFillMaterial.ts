import { shaderMaterial } from '@react-three/drei';
import { extend } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * Animated "living water" material used for the liquid inside every
 * translucent reservoir. Wobbles gently, has a fresnel cyan rim, a soft
 * internal caustic shimmer, and fades out above the current fill level so
 * ammo draining can visibly lower the water line.
 */
const WaterFillMaterial = shaderMaterial(
  {
    uTime: 0,
    uColor: new THREE.Color('#4fd6ff'),
    uGlowColor: new THREE.Color('#aef5ff'),
    uFillLevel: 1,
    uOpacity: 0.85,
    uFlowSpeed: 1,
  },
  /* vertex */ `
    uniform float uTime;
    uniform float uFlowSpeed;
    varying vec3 vNormal;
    varying vec3 vViewDir;
    varying vec3 vLocalPos;

    void main() {
      vec3 pos = position;
      float wobble = sin(pos.y * 6.0 + uTime * 2.2 * uFlowSpeed) * 0.012
                   + cos(pos.x * 5.0 + uTime * 1.6 * uFlowSpeed) * 0.012;
      pos += normal * wobble;
      vLocalPos = pos;
      vec4 worldPos = modelMatrix * vec4(pos, 1.0);
      vNormal = normalize(normalMatrix * normal);
      vViewDir = normalize(cameraPosition - worldPos.xyz);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    }
  `,
  /* fragment */ `
    uniform float uTime;
    uniform vec3 uColor;
    uniform vec3 uGlowColor;
    uniform float uFillLevel;
    uniform float uOpacity;
    varying vec3 vNormal;
    varying vec3 vViewDir;
    varying vec3 vLocalPos;

    void main() {
      float fresnel = pow(1.0 - clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0), 2.2);
      float caustic = sin(vLocalPos.x * 10.0 + uTime * 1.8) * sin(vLocalPos.z * 10.0 - uTime * 1.3);
      caustic = smoothstep(0.2, 1.0, caustic) * 0.35;

      float level = smoothstep(uFillLevel - 0.06, uFillLevel + 0.02, vLocalPos.y * 0.5 + 0.5);
      float visible = 1.0 - level;

      vec3 color = mix(uColor, uGlowColor, fresnel * 0.9 + caustic);
      float alpha = (uOpacity * 0.55 + fresnel * 0.5 + caustic * 0.3) * visible;
      gl_FragColor = vec4(color, clamp(alpha, 0.0, 1.0));
    }
  `,
);

extend({ WaterFillMaterial });

declare module '@react-three/fiber' {
  interface ThreeElements {
    waterFillMaterial: Partial<{
      uTime: number;
      uColor: THREE.Color | string;
      uGlowColor: THREE.Color | string;
      uFillLevel: number;
      uOpacity: number;
      uFlowSpeed: number;
      transparent: boolean;
      depthWrite: boolean;
      side: THREE.Side;
      attach: string;
      ref: React.Ref<unknown>;
    }>;
  }
}

export { WaterFillMaterial };
