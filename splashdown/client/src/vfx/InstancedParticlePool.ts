import * as THREE from 'three';

export interface SpawnOptions {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  gravity?: number;
  drag?: number;
  lifetime: number;
  scaleFrom: number;
  scaleTo: number;
  color: THREE.Color;
  alphaFrom?: number;
  alphaTo?: number;
  quaternion?: THREE.Quaternion;
}

interface ParticleRecord {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  gravity: number;
  drag: number;
  age: number;
  lifetime: number;
  scaleFrom: number;
  scaleTo: number;
  color: THREE.Color;
  alphaFrom: number;
  alphaTo: number;
  quaternion: THREE.Quaternion;
}

const UNLIT_VERTEX = `
  attribute vec4 aColorAlpha;
  varying vec4 vColorAlpha;
  varying vec3 vNormal;
  void main() {
    vColorAlpha = aColorAlpha;
    vNormal = normalize(mat3(instanceMatrix) * normal);
    vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const UNLIT_FRAGMENT = `
  varying vec4 vColorAlpha;
  varying vec3 vNormal;
  void main() {
    float diffuse = 0.55 + 0.45 * max(dot(vNormal, normalize(vec3(0.4, 0.9, 0.3))), 0.0);
    float rim = pow(1.0 - abs(vNormal.z), 2.0) * 0.5;
    vec3 col = vColorAlpha.rgb * diffuse + vColorAlpha.rgb * rim;
    gl_FragColor = vec4(col, vColorAlpha.a);
  }
`;

/**
 * Fixed-capacity, zero-allocation-per-frame particle pool backed by a single
 * THREE.InstancedMesh. Active particles are always packed into [0, count),
 * so dead particles are recycled with an O(1) swap instead of any array
 * push/splice. Shared by water trails, droplets, splashes and bubbles.
 */
export class InstancedParticlePool {
  readonly mesh: THREE.InstancedMesh;
  private records: ParticleRecord[];
  private activeCount = 0;
  private readonly capacity: number;
  private colorAttr: THREE.InstancedBufferAttribute;
  private readonly tmpMatrix = new THREE.Matrix4();
  private readonly tmpScale = new THREE.Vector3();

  constructor(geometry: THREE.BufferGeometry, capacity: number, opts: { depthWrite?: boolean } = {}) {
    this.capacity = capacity;
    const material = new THREE.ShaderMaterial({
      vertexShader: UNLIT_VERTEX,
      fragmentShader: UNLIT_FRAGMENT,
      transparent: true,
      depthWrite: opts.depthWrite ?? false,
      blending: THREE.NormalBlending,
    });
    this.mesh = new THREE.InstancedMesh(geometry, material, capacity);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;

    const colorArray = new Float32Array(capacity * 4);
    this.colorAttr = new THREE.InstancedBufferAttribute(colorArray, 4);
    this.colorAttr.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('aColorAlpha', this.colorAttr);

    this.records = Array.from({ length: capacity }, () => ({
      position: new THREE.Vector3(),
      velocity: new THREE.Vector3(),
      gravity: 0,
      drag: 0,
      age: 0,
      lifetime: 1,
      scaleFrom: 1,
      scaleTo: 1,
      color: new THREE.Color(),
      alphaFrom: 1,
      alphaTo: 0,
      quaternion: new THREE.Quaternion(),
    }));
  }

  spawn(opts: SpawnOptions) {
    let index: number;
    if (this.activeCount < this.capacity) {
      index = this.activeCount++;
    } else {
      // Pool full: steal the oldest particle (index 0 after our packing order).
      index = 0;
    }
    const rec = this.records[index];
    rec.position.copy(opts.position);
    rec.velocity.copy(opts.velocity);
    rec.gravity = opts.gravity ?? 9.8;
    rec.drag = opts.drag ?? 0.4;
    rec.age = 0;
    rec.lifetime = opts.lifetime;
    rec.scaleFrom = opts.scaleFrom;
    rec.scaleTo = opts.scaleTo;
    rec.color.copy(opts.color);
    rec.alphaFrom = opts.alphaFrom ?? 1;
    rec.alphaTo = opts.alphaTo ?? 0;
    rec.quaternion.copy(opts.quaternion ?? new THREE.Quaternion());
  }

  update(delta: number) {
    for (let i = 0; i < this.activeCount; i++) {
      const rec = this.records[i];
      rec.age += delta;
      rec.velocity.y -= rec.gravity * delta;
      const dragFactor = Math.max(0, 1 - rec.drag * delta);
      rec.velocity.multiplyScalar(dragFactor);
      rec.position.addScaledVector(rec.velocity, delta);
    }
    this.repack();
    this.writeBuffers();
  }

  private repack() {
    let write = 0;
    for (let read = 0; read < this.activeCount; read++) {
      const rec = this.records[read];
      if (rec.age < rec.lifetime) {
        if (write !== read) {
          const tmp = this.records[write];
          this.records[write] = rec;
          this.records[read] = tmp;
        }
        write++;
      }
    }
    this.activeCount = write;
  }

  private writeBuffers() {
    for (let i = 0; i < this.activeCount; i++) {
      const rec = this.records[i];
      const t = rec.age / rec.lifetime;
      const scale = THREE.MathUtils.lerp(rec.scaleFrom, rec.scaleTo, t);
      const alpha = THREE.MathUtils.lerp(rec.alphaFrom, rec.alphaTo, t);

      this.tmpScale.set(scale, scale, scale);
      this.tmpMatrix.compose(rec.position, rec.quaternion, this.tmpScale);
      this.mesh.setMatrixAt(i, this.tmpMatrix);

      const base = i * 4;
      this.colorAttr.array[base] = rec.color.r;
      this.colorAttr.array[base + 1] = rec.color.g;
      this.colorAttr.array[base + 2] = rec.color.b;
      this.colorAttr.array[base + 3] = alpha;
    }
    this.mesh.count = this.activeCount;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.colorAttr.needsUpdate = true;
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}
