import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import type { ParticleEvent } from '../types';
import { warmupShaders } from '../shaderWarmup';

export interface DomNode {
  index: number;
  position: THREE.Vector3;
  stringIndex: number;
  levelIndex: number;
  baseColor: THREE.Color;
}

interface PooledTrackVisual {
  group: THREE.Group;
  beam: THREE.Mesh;
  beamMat: THREE.MeshBasicMaterial;
  waveHead: THREE.Mesh;
  waveHeadMat: THREE.MeshBasicMaterial;
  cherenkovCone: THREE.Mesh;
  cherenkovConeMat: THREE.MeshBasicMaterial;
  selectRing: THREE.Mesh;
  selectRingMat: THREE.MeshBasicMaterial;
  hitMesh: THREE.Mesh;
  chevrons: THREE.Mesh[];
  chevronMat: THREE.MeshBasicMaterial;
  assignedTrackId: number | null;
}

const GRID_N = 6;
const LEVELS_Y = 10;
const CUBE_HALF = 4.6;
const POOL_SIZE = 6;

const UP_VEC = new THREE.Vector3(0, 1, 0);

export class IceArrayScene {
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly controls: OrbitControls;
  public readonly composer: EffectComposer;
  public readonly domNodes: DomNode[] = [];

  private readonly canvas: HTMLCanvasElement;
  private readonly bloomPass: UnrealBloomPass;
  private readonly domInstancedMesh: THREE.InstancedMesh;
  private readonly pmtInstancedMesh: THREE.InstancedMesh;
  private readonly trackPool: PooledTrackVisual[] = [];
  private readonly sapphireHighlight: THREE.Mesh;
  private readonly sapphireHighlightMat: THREE.ShaderMaterial;
  private readonly auroraMat: THREE.ShaderMaterial;
  private readonly iceShellMat: THREE.ShaderMaterial;
  private readonly stormPoints: THREE.Points;
  private readonly stormMat: THREE.PointsMaterial;
  private readonly stormPositions: Float32Array;
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNdc = new THREE.Vector2();
  private readonly tempColor = new THREE.Color();
  private readonly tempMatrix = new THREE.Matrix4();
  private readonly tempPos = new THREE.Vector3();
  private readonly tempQuat = new THREE.Quaternion();
  private readonly tempScale = new THREE.Vector3();
  private readonly tempDir = new THREE.Vector3();
  private readonly tempMid = new THREE.Vector3();

  private readonly loadedTextures: THREE.Texture[] = [];
  private elapsed = 0;
  private stormIntensity = 0;
  private autoRotateTitle = true;
  private pointerDownPos = { x: 0, y: 0 };
  private userHasOrbited = false;
  private onUserOrbitCallback: (() => void) | null = null;
  private onTrackClickCallback: ((trackId: number) => void) | null = null;
  private disposed = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#040d1e');
    this.scene.fog = new THREE.FogExp2('#05142d', 0.017);

    this.camera = new THREE.PerspectiveCamera(
      46,
      window.innerWidth / Math.max(window.innerHeight, 1),
      0.2,
      160
    );
    this.camera.position.set(16.2, 6.8, 17.2);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.enablePan = false;
    this.controls.minDistance = 12.0;
    this.controls.maxDistance = 30.0;
    this.controls.minPolarAngle = Math.PI * 0.14;
    this.controls.maxPolarAngle = Math.PI * 0.86;
    this.controls.target.set(0, 1.0, 0);
    this.controls.addEventListener('start', () => {
      if (!this.userHasOrbited) {
        this.userHasOrbited = true;
        this.onUserOrbitCallback?.();
      }
    });

    // Post-processing pipeline (single pipeline across all renderers)
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(
        Math.max(1, Math.floor(window.innerWidth * 0.5)),
        Math.max(1, Math.floor(window.innerHeight * 0.5))
      ),
      0.34, // strength
      0.42, // radius
      0.86 // threshold
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    // 3-point balanced polar lighting (constant light count!)
    const hemiLight = new THREE.HemisphereLight('#78c6ff', '#0b2147', 1.45);
    this.scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#bfe6ff', 2.2);
    keyLight.position.set(12, 20, 10);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 48;
    const s = 14;
    keyLight.shadow.camera.left = -s;
    keyLight.shadow.camera.right = s;
    keyLight.shadow.camera.top = s;
    keyLight.shadow.camera.bottom = -s;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#ffcf66', 0.85);
    rimLight.position.set(-14, -8, -12);
    rimLight.castShadow = false;
    this.scene.add(rimLight);

    // Sky dome & aurora curtain
    this.buildSkyDome();
    this.auroraMat = this.buildAuroraRibbons();

    // Ice surface shelf & deep bedrock glow
    this.buildSurfaceAndBedrock();

    // Deep sapphire crystal ice cube shell & frame
    this.iceShellMat = this.buildIceCubeShell();

    // 36 vertical sensor strings & 360 DOM optical spheres (InstancedMesh)
    const { domMesh, pmtMesh } = this.buildSensorArray();
    this.domInstancedMesh = domMesh;
    this.pmtInstancedMesh = pmtMesh;

    // Soft sapphire active-region highlight cylinder
    const highlight = this.buildSapphireRegionHighlight();
    this.sapphireHighlight = highlight.mesh;
    this.sapphireHighlightMat = highlight.mat;
    this.scene.add(this.sapphireHighlight);

    // Pooled particle track visuals
    this.buildTrackPool();

    // Atmospheric muon storm interference particles
    const storm = this.buildStormParticles();
    this.stormPoints = storm.points;
    this.stormMat = storm.mat;
    this.stormPositions = storm.positions;
    this.scene.add(this.stormPoints);

    // Ambient suspended glacial sparkles
    this.buildAmbientSparkles();

    // Pointer listeners for track picking
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('pointerup', this.handlePointerUp);
    this.canvas.addEventListener('webglcontextlost', this.handleContextLost);
    window.addEventListener('resize', this.handleResize);
  }

  public async loadAssetsAndWarmup(): Promise<void> {
    const loader = new GLTFLoader();
    const texLoader = new THREE.TextureLoader();

    // Load tileable ice surface texture
    const iceTex = await new Promise<THREE.Texture | null>((resolve) => {
      texLoader.load(
        'assets/textures/ice_surface.png',
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.repeat.set(5, 5);
          this.loadedTextures.push(tex);
          resolve(tex);
        },
        undefined,
        () => resolve(null)
      );
    });

    if (iceTex) {
      const shelf = this.scene.getObjectByName('AntarcticIceShelf') as THREE.Mesh | undefined;
      if (shelf && shelf.material instanceof THREE.MeshStandardMaterial) {
        shelf.material.map = iceTex;
        shelf.material.needsUpdate = true;
      }
    }

    // Load South Pole Surface Lab GLB
    await new Promise<void>((resolve) => {
      loader.load(
        'assets/models/surface_lab.glb',
        (gltf) => {
          const root = gltf.scene;
          const box = new THREE.Box3().setFromObject(root);
          const size = new THREE.Vector3();
          box.getSize(size);
          const targetWidth = 3.8;
          const scale = targetWidth / Math.max(size.x, 0.01);
          root.scale.setScalar(scale);
          root.position.set(0, 6.2 - box.min.y * scale, 0);
          root.traverse((obj) => {
            if (obj instanceof THREE.Mesh) {
              obj.castShadow = true;
              obj.receiveShadow = true;
            }
          });
          this.scene.add(root);
          resolve();
        },
        undefined,
        () => resolve()
      );
    });

    // Load Hero DOM Module GLB mounted at top borehole collar
    await new Promise<void>((resolve) => {
      loader.load(
        'assets/models/dom_module.glb',
        (gltf) => {
          const root = gltf.scene;
          const box = new THREE.Box3().setFromObject(root);
          const size = new THREE.Vector3();
          box.getSize(size);
          const scale = 0.72 / Math.max(size.y, 0.01);
          root.scale.setScalar(scale);
          root.position.set(0, 5.25 - box.min.y * scale, 0);
          root.name = 'HeroBoreholeDOM';
          this.scene.add(root);
          resolve();
        },
        undefined,
        () => resolve()
      );
    });

    // Warm up all shaders + EffectComposer passes asynchronously
    await warmupShaders({
      renderer: this.renderer,
      scene: this.scene,
      camera: this.camera,
      composer: this.composer,
      textures: this.loadedTextures,
    });
  }

  public setCallbacks(opts: {
    onUserOrbit?: () => void;
    onTrackClick?: (trackId: number) => void;
  }): void {
    this.onUserOrbitCallback = opts.onUserOrbit ?? null;
    this.onTrackClickCallback = opts.onTrackClick ?? null;
  }

  public setAutoRotate(enabled: boolean): void {
    this.autoRotateTitle = enabled;
  }

  public resetCamera(): void {
    this.camera.position.set(16.2, 6.8, 17.2);
    this.controls.target.set(0, 1.0, 0);
    this.controls.update();
  }

  public getOrbitAngle(): number {
    return this.controls.getAzimuthalAngle();
  }

  public updateVisuals(
    dt: number,
    activeTracks: ParticleEvent[],
    selectedTrackId: number | null,
    stormActive: boolean
  ): void {
    if (this.disposed) return;
    this.elapsed += dt;

    if (this.autoRotateTitle) {
      const ang = this.elapsed * 0.14;
      this.camera.position.x = Math.cos(ang) * 18.5;
      this.camera.position.z = Math.sin(ang) * 18.5;
      this.camera.position.y = 5.2 + Math.sin(this.elapsed * 0.35) * 0.8;
      this.controls.target.set(0, 0.3, 0);
    }
    this.controls.update();

    this.auroraMat.uniforms.uTime.value = this.elapsed;
    this.iceShellMat.uniforms.uTime.value = this.elapsed;
    this.sapphireHighlightMat.uniforms.uTime.value = this.elapsed;

    // Smooth storm intensity
    const targetStorm = stormActive ? 1.0 : 0.0;
    this.stormIntensity += (targetStorm - this.stormIntensity) * Math.min(1, dt * 3.5);
    this.stormMat.opacity = this.stormIntensity * 0.72;
    if (this.stormIntensity > 0.02) {
      const posAttr = this.stormPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < this.stormPositions.length; i += 3) {
        this.stormPositions[i + 1] -= dt * (6.5 + (i % 5) * 0.9);
        if (this.stormPositions[i + 1] < -5.2) {
          this.stormPositions[i + 1] = 5.4;
        }
      }
      posAttr.needsUpdate = true;
    }

    // Update pooled track visuals
    const selectedTrack = activeTracks.find((t) => t.id === selectedTrackId) ?? null;
    for (let i = 0; i < POOL_SIZE; i++) {
      const poolItem = this.trackPool[i];
      const track = activeTracks[i];
      if (!track) {
        poolItem.group.visible = false;
        poolItem.assignedTrackId = null;
        continue;
      }

      poolItem.group.visible = true;
      poolItem.assignedTrackId = track.id;
      const isSelected = track.id === selectedTrackId;
      const isNeutrino = track.type === 'neutrino';

      this.tempDir.subVectors(track.end, track.start);
      const len = Math.max(this.tempDir.length(), 0.01);
      this.tempDir.divideScalar(len);
      this.tempMid.addVectors(track.start, track.end).multiplyScalar(0.5);
      this.tempQuat.setFromUnitVectors(UP_VEC, this.tempDir);

      // Beam & hit cylinder
      poolItem.beam.position.copy(this.tempMid);
      poolItem.beam.quaternion.copy(this.tempQuat);
      poolItem.beam.scale.set(isSelected ? 1.6 : 1.0, len, isSelected ? 1.6 : 1.0);

      poolItem.hitMesh.position.copy(this.tempMid);
      poolItem.hitMesh.quaternion.copy(this.tempQuat);
      poolItem.hitMesh.scale.set(1, len, 1);

      const baseHex = isNeutrino ? 0x5ce6ff : 0xff9f4a;
      poolItem.beamMat.color.setHex(baseHex);
      poolItem.beamMat.opacity = isSelected ? 0.78 : 0.42;

      // Animated traveling Cherenkov photon wave front along start -> end
      const p = track.wavePhase;
      this.tempPos.lerpVectors(track.start, track.end, p);
      poolItem.waveHead.position.copy(this.tempPos);
      const headScale = (isSelected ? 1.25 : 0.92) * (0.9 + 0.18 * Math.sin(this.elapsed * 10));
      poolItem.waveHead.scale.setScalar(headScale);
      poolItem.waveHeadMat.color.setHex(isNeutrino ? 0x9cf7ff : 0xffd082);

      // Cherenkov cone trailing behind the moving photon front
      const conePos = Math.max(0.05, p - 0.12);
      poolItem.cherenkovCone.position.lerpVectors(track.start, track.end, conePos);
      poolItem.cherenkovCone.quaternion.copy(this.tempQuat);
      poolItem.cherenkovConeMat.color.setHex(isNeutrino ? 0x3dc4ff : 0xff8c3a);
      poolItem.cherenkovConeMat.opacity = isSelected ? 0.46 : 0.25;

      // Direction chevrons pulsing sequentially from start to end
      for (let c = 0; c < poolItem.chevrons.length; c++) {
        const frac = (c + 0.5) / poolItem.chevrons.length;
        const ch = poolItem.chevrons[c];
        ch.position.lerpVectors(track.start, track.end, frac);
        ch.quaternion.copy(this.tempQuat);
        const distWave = Math.abs(((p - frac + 1.5) % 1.0) - 0.5);
        const pulse = Math.max(0.55, 1.35 - distWave * 2.4);
        ch.scale.setScalar(pulse * (isSelected ? 1.2 : 0.95));
      }
      poolItem.chevronMat.color.setHex(isNeutrino ? 0xffe07d : 0xffb163);
      poolItem.chevronMat.opacity = isSelected ? 0.92 : 0.58;

      // Selection ring around midpoint
      poolItem.selectRing.visible = isSelected;
      if (isSelected) {
        poolItem.selectRing.position.copy(this.tempMid);
        poolItem.selectRing.lookAt(this.camera.position);
        const sRing = 1.0 + 0.12 * Math.sin(this.elapsed * 5.0);
        poolItem.selectRing.scale.setScalar(sRing);
        poolItem.selectRingMat.color.setHex(isNeutrino ? 0x5ce6ff : 0xffcf66);
      }
    }

    // Soft sapphire active-region highlight framing selected track
    if (selectedTrack) {
      this.tempMid.addVectors(selectedTrack.start, selectedTrack.end).multiplyScalar(0.5);
      this.sapphireHighlight.visible = true;
      this.sapphireHighlight.position.lerp(
        new THREE.Vector3(this.tempMid.x, 0, this.tempMid.z),
        Math.min(1, dt * 8)
      );
      this.sapphireHighlightMat.uniforms.uOpacity.value = 0.28 + 0.1 * Math.sin(this.elapsed * 3.2);
    } else {
      this.sapphireHighlight.visible = false;
    }

    // Illuminate DOM optical spheres along active tracks with time-of-arrival glow!
    this.updateDomGlow(activeTracks, selectedTrackId);
  }

  public render(): void {
    if (this.disposed) return;
    this.composer.render();
  }

  public dispose(): void {
    this.disposed = true;
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('pointerup', this.handlePointerUp);
    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    window.removeEventListener('resize', this.handleResize);
    this.controls.dispose();
    this.composer.dispose();
    this.renderer.dispose();
  }

  private updateDomGlow(activeTracks: ParticleEvent[], selectedTrackId: number | null): void {
    const domCount = this.domNodes.length;
    const hitIntensity = new Float32Array(domCount);
    const hitType = new Uint8Array(domCount); // 1 = muon, 2 = neutrino
    const hitSelected = new Uint8Array(domCount);

    for (const track of activeTracks) {
      const isSel = track.id === selectedTrackId ? 1 : 0;
      const tVal = track.type === 'neutrino' ? 2 : 1;
      const trackVec = this.tempDir.subVectors(track.end, track.start);
      const lenSq = Math.max(trackVec.lengthSq(), 0.001);

      for (const domIdx of track.domIndices) {
        const node = this.domNodes[domIdx];
        if (!node) continue;
        // Project DOM onto track [0..1]
        const proj = Math.max(
          0,
          Math.min(
            1,
            ((node.position.x - track.start.x) * trackVec.x +
              (node.position.y - track.start.y) * trackVec.y +
              (node.position.z - track.start.z) * trackVec.z) /
              lenSq
          )
        );
        // Wave arrival pulse: DOM lights brightly right as photon wave passes it
        let waveDiff = track.wavePhase - proj;
        if (waveDiff < 0) waveDiff += 1.0;
        const glow = waveDiff < 0.45 ? 1.0 - waveDiff / 0.45 : 0.22;
        const boost = (isSel ? 1.25 : 0.85) * glow;
        if (boost > hitIntensity[domIdx]) {
          hitIntensity[domIdx] = boost;
          hitType[domIdx] = tVal;
          hitSelected[domIdx] = isSel;
        }
      }
    }

    for (let i = 0; i < domCount; i++) {
      const node = this.domNodes[i];
      const inten = hitIntensity[i];
      if (inten > 0.01) {
        if (hitType[i] === 2) {
          // Upward Cosmic Neutrino: luminous electric cyan -> golden-white peak
          this.tempColor.setRGB(
            0.35 + inten * 0.95,
            0.85 + inten * 0.75,
            1.15 + inten * 0.65
          );
        } else {
          // Downward Atmospheric Muon: warm amber-gold interference glow
          this.tempColor.setRGB(
            1.1 + inten * 0.75,
            0.55 + inten * 0.55,
            0.2 + inten * 0.25
          );
        }
        const scale = 1.0 + inten * (hitSelected[i] ? 1.05 : 0.65);
        this.tempScale.setScalar(scale);
      } else {
        // Calm idle sapphire/gold shimmer
        const shimmer = 0.86 + 0.14 * Math.sin(this.elapsed * 1.4 + node.stringIndex * 0.7 + node.levelIndex * 0.4);
        this.tempColor.copy(node.baseColor).multiplyScalar(shimmer);
        this.tempScale.setScalar(1.0);
      }

      this.tempMatrix.compose(node.position, new THREE.Quaternion(), this.tempScale);
      this.domInstancedMesh.setMatrixAt(i, this.tempMatrix);
      this.domInstancedMesh.setColorAt(i, this.tempColor);
    }

    this.domInstancedMesh.instanceMatrix.needsUpdate = true;
    if (this.domInstancedMesh.instanceColor) {
      this.domInstancedMesh.instanceColor.needsUpdate = true;
    }
  }

  private buildSkyDome(): void {
    const geo = new THREE.SphereGeometry(78, 32, 20);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uZenith: { value: new THREE.Color('#020817') },
        uHorizon: { value: new THREE.Color('#0c3366') },
        uGround: { value: new THREE.Color('#020a1a') },
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uZenith;
        uniform vec3 uHorizon;
        uniform vec3 uGround;
        varying vec3 vDir;
        void main() {
          float h = clamp(vDir.y, -1.0, 1.0);
          vec3 col = h >= 0.0
            ? mix(uHorizon, uZenith, pow(max(h, 1e-4), 0.52))
            : mix(uHorizon, uGround, pow(max(-h, 1e-4), 0.48));
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });
    this.scene.add(new THREE.Mesh(geo, mat));
  }

  private buildAuroraRibbons(): THREE.ShaderMaterial {
    const geo = new THREE.CylinderGeometry(34, 42, 16, 48, 1, true);
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          float wave = sin(vUv.x * 18.849 + uTime * 0.45) * 0.5 + 0.5;
          float wave2 = sin(vUv.x * 31.415 - uTime * 0.3) * 0.5 + 0.5;
          float band = smoothstep(0.0, 0.35, vUv.y) * (1.0 - smoothstep(0.45, 1.0, vUv.y));
          float alpha = band * (0.14 + 0.2 * wave * wave2);
          vec3 col = mix(vec3(0.12, 0.72, 0.96), vec3(0.22, 0.95, 0.72), wave);
          gl_FragColor = vec4(col, alpha * 0.65);
        }
      `,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = 17.5;
    this.scene.add(mesh);
    return mat;
  }

  private buildSurfaceAndBedrock(): void {
    // Antarctic ice surface shelf above the cubic-kilometer detector
    const shelfGeo = new THREE.CylinderGeometry(24, 26, 0.6, 36);
    const shelfMat = new THREE.MeshStandardMaterial({
      color: '#6fb4e8',
      roughness: 0.85,
      metalness: 0.02,
      emissive: '#082040',
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.84,
    });
    const shelf = new THREE.Mesh(shelfGeo, shelfMat);
    shelf.name = 'AntarcticIceShelf';
    shelf.position.y = 5.9;
    shelf.receiveShadow = true;
    this.scene.add(shelf);

    // Subtle glowing ring around the borehole on the ice surface
    const ringGeo = new THREE.RingGeometry(4.8, 5.25, 48);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#5ce6ff',
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 6.22;
    this.scene.add(ring);

    // Deep Earth Bedrock plane below the ice cube (visually cues "Through Earth ↑")
    const bedGeo = new THREE.CircleGeometry(15, 36);
    bedGeo.rotateX(-Math.PI / 2);
    const bedMat = new THREE.MeshBasicMaterial({
      color: '#071c3d',
      transparent: true,
      opacity: 0.72,
    });
    const bed = new THREE.Mesh(bedGeo, bedMat);
    bed.position.y = -5.65;
    this.scene.add(bed);

    const earthRingGeo = new THREE.RingGeometry(5.3, 5.55, 48);
    earthRingGeo.rotateX(-Math.PI / 2);
    const earthRingMat = new THREE.MeshBasicMaterial({
      color: '#3d9eff',
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
    });
    const earthRing = new THREE.Mesh(earthRingGeo, earthRingMat);
    earthRing.position.y = -5.6;
    this.scene.add(earthRing);
  }

  private buildIceCubeShell(): THREE.ShaderMaterial {
    const size = CUBE_HALF * 2 + 1.0;
    const boxGeo = new THREE.BoxGeometry(size, size, size);

    // Fresnel translucent sapphire crystal shell
    const shellMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        varying vec3 vLocalPos;
        void main() {
          vLocalPos = position;
          vNormal = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mv.xyz;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        varying vec3 vLocalPos;
        void main() {
          vec3 N = normalize(vNormal);
          vec3 V = normalize(vViewPos);
          float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.4);
          float pulse = 0.88 + 0.12 * sin(uTime * 1.6 + vLocalPos.y * 0.5);
          vec3 col = mix(vec3(0.08, 0.32, 0.68), vec3(0.32, 0.82, 1.0), fresnel);
          float alpha = (0.045 + fresnel * 0.24) * pulse;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    const shell = new THREE.Mesh(boxGeo, shellMat);
    this.scene.add(shell);

    // Crisp luminous sapphire wireframe edges of the 1 km³ ice block
    const edges = new THREE.EdgesGeometry(boxGeo);
    const edgeMat = new THREE.LineBasicMaterial({
      color: '#4fc3ff',
      transparent: true,
      opacity: 0.52,
    });
    this.scene.add(new THREE.LineSegments(edges, edgeMat));

    // Bottom "Through Earth ↑" sapphire grid
    const bottomGrid = new THREE.GridHelper(size, 6, '#5ce6ff', '#1b508f');
    bottomGrid.position.y = -size / 2;
    this.scene.add(bottomGrid);

    // Top "Atmosphere ↓" warm-gold tinted grid
    const topGrid = new THREE.GridHelper(size, 6, '#ffcf66', '#284a78');
    topGrid.position.y = size / 2;
    this.scene.add(topGrid);

    return shellMat;
  }

  private buildSensorArray(): {
    domMesh: THREE.InstancedMesh;
    pmtMesh: THREE.InstancedMesh;
  } {
    const totalDoms = GRID_N * GRID_N * LEVELS_Y;
    const spacingXZ = (CUBE_HALF * 2) / (GRID_N - 1);
    const spacingY = (CUBE_HALF * 2) / (LEVELS_Y - 1);

    const linePositions: number[] = [];
    const domGeo = new THREE.SphereGeometry(0.145, 12, 10);
    const domMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: '#2266aa',
      emissiveIntensity: 0.55,
      roughness: 0.18,
      metalness: 0.15,
    });
    const domMesh = new THREE.InstancedMesh(domGeo, domMat, totalDoms);
    domMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    const pmtGeo = new THREE.TorusGeometry(0.16, 0.025, 6, 12);
    pmtGeo.rotateX(Math.PI / 2);
    const pmtMat = new THREE.MeshStandardMaterial({
      color: '#ffcf66',
      emissive: '#ffb838',
      emissiveIntensity: 0.8,
      roughness: 0.25,
      metalness: 0.75,
    });
    const pmtMesh = new THREE.InstancedMesh(pmtGeo, pmtMat, totalDoms);

    let idx = 0;
    let stringIdx = 0;
    const dummyMat = new THREE.Matrix4();

    for (let gx = 0; gx < GRID_N; gx++) {
      for (let gz = 0; gz < GRID_N; gz++) {
        const x = -CUBE_HALF + gx * spacingXZ;
        const z = -CUBE_HALF + gz * spacingXZ;

        // Vertical glowing fiber-optic cable up to the surface shelf
        linePositions.push(x, -CUBE_HALF - 0.35, z, x, 5.75, z);

        const isGoldenString = (gx + gz) % 2 === 0;
        const baseCol = isGoldenString
          ? new THREE.Color('#ffd373')
          : new THREE.Color('#5ce6ff');

        for (let ly = 0; ly < LEVELS_Y; ly++) {
          const y = -CUBE_HALF + ly * spacingY;
          const pos = new THREE.Vector3(x, y, z);

          this.domNodes.push({
            index: idx,
            position: pos,
            stringIndex: stringIdx,
            levelIndex: ly,
            baseColor: baseCol.clone(),
          });

          dummyMat.makeTranslation(x, y, z);
          domMesh.setMatrixAt(idx, dummyMat);
          domMesh.setColorAt(idx, baseCol);
          pmtMesh.setMatrixAt(idx, dummyMat);
          idx++;
        }
        stringIdx++;
      }
    }

    domMesh.instanceMatrix.needsUpdate = true;
    if (domMesh.instanceColor) domMesh.instanceColor.needsUpdate = true;
    pmtMesh.instanceMatrix.needsUpdate = true;

    this.scene.add(domMesh);
    this.scene.add(pmtMesh);

    // Vertical sensor cables
    const cableGeo = new THREE.BufferGeometry();
    cableGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
    const cableMat = new THREE.LineBasicMaterial({
      color: '#3489c8',
      transparent: true,
      opacity: 0.36,
    });
    this.scene.add(new THREE.LineSegments(cableGeo, cableMat));

    return { domMesh, pmtMesh };
  }

  private buildSapphireRegionHighlight(): {
    mesh: THREE.Mesh;
    mat: THREE.ShaderMaterial;
  } {
    const geo = new THREE.CylinderGeometry(2.15, 2.15, CUBE_HALF * 2 + 0.6, 28, 1, true);
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0.25 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          float edge = smoothstep(0.0, 0.15, vUv.y) * (1.0 - smoothstep(0.85, 1.0, vUv.y));
          float scan = 0.65 + 0.35 * sin(vUv.y * 24.0 - uTime * 3.5);
          vec3 col = vec3(0.24, 0.72, 1.0);
          gl_FragColor = vec4(col, edge * scan * uOpacity);
        }
      `,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.visible = false;
    return { mesh, mat };
  }

  private buildTrackPool(): void {
    const beamGeo = new THREE.CylinderGeometry(0.06, 0.06, 1, 8, 1, true);
    const hitGeo = new THREE.CylinderGeometry(0.82, 0.82, 1, 8, 1, false);
    const headGeo = new THREE.SphereGeometry(0.32, 14, 12);
    const coneGeo = new THREE.ConeGeometry(0.88, 1.75, 18, 1, true);
    const ringGeo = new THREE.RingGeometry(0.85, 1.02, 28);
    const chevGeo = new THREE.ConeGeometry(0.22, 0.42, 6);

    const hitMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });

    for (let i = 0; i < POOL_SIZE; i++) {
      const group = new THREE.Group();
      group.visible = false;

      const beamMat = new THREE.MeshBasicMaterial({
        color: '#5ce6ff',
        transparent: true,
        opacity: 0.6,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const beam = new THREE.Mesh(beamGeo, beamMat);
      group.add(beam);

      const waveHeadMat = new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const waveHead = new THREE.Mesh(headGeo, waveHeadMat);
      group.add(waveHead);

      const cherenkovConeMat = new THREE.MeshBasicMaterial({
        color: '#3dc4ff',
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const cherenkovCone = new THREE.Mesh(coneGeo, cherenkovConeMat);
      group.add(cherenkovCone);

      const selectRingMat = new THREE.MeshBasicMaterial({
        color: '#5ce6ff',
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const selectRing = new THREE.Mesh(ringGeo, selectRingMat);
      group.add(selectRing);

      const chevronMat = new THREE.MeshBasicMaterial({
        color: '#ffcf66',
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const chevrons: THREE.Mesh[] = [];
      for (let c = 0; c < 4; c++) {
        const ch = new THREE.Mesh(chevGeo, chevronMat);
        group.add(ch);
        chevrons.push(ch);
      }

      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.userData.poolIndex = i;
      group.add(hitMesh);

      this.scene.add(group);
      this.trackPool.push({
        group,
        beam,
        beamMat,
        waveHead,
        waveHeadMat,
        cherenkovCone,
        cherenkovConeMat,
        selectRing,
        selectRingMat,
        hitMesh,
        chevrons,
        chevronMat,
        assignedTrackId: null,
      });
    }
  }

  private buildStormParticles(): {
    points: THREE.Points;
    mat: THREE.PointsMaterial;
    positions: Float32Array;
  } {
    const count = 140;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 10.2;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 10.2;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 10.2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: '#ffab5e',
      size: 0.18,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const points = new THREE.Points(geo, mat);
    return { points, mat, positions };
  }

  private buildAmbientSparkles(): void {
    const count = 110;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 24;
      pos[i * 3 + 1] = -6 + Math.random() * 18;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 24;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: '#88ddff',
      size: 0.11,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.scene.add(new THREE.Points(geo, mat));
  }

  private handlePointerDown = (e: PointerEvent): void => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (!this.onTrackClickCallback) return;
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    // Only treat as a click/tap if the user didn't drag to orbit
    if (Math.hypot(dx, dy) > 10) return;

    const rect = this.canvas.getBoundingClientRect();
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hitMeshes = this.trackPool
      .filter((p) => p.group.visible && p.assignedTrackId !== null)
      .map((p) => p.hitMesh);

    if (hitMeshes.length === 0) return;

    const hits = this.raycaster.intersectObjects(hitMeshes, false);
    if (hits.length > 0) {
      const pIdx = hits[0].object.userData.poolIndex as number;
      const trackId = this.trackPool[pIdx]?.assignedTrackId;
      if (trackId !== null && trackId !== undefined) {
        this.onTrackClickCallback(trackId);
      }
    }
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private handleResize = (): void => {
    const w = window.innerWidth;
    const h = Math.max(window.innerHeight, 1);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    this.bloomPass.setSize(
      Math.max(1, Math.floor(w * 0.5)),
      Math.max(1, Math.floor(h * 0.5))
    );
  };
}
