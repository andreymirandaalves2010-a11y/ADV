import {
  WebGLRenderer,
  WebGLRenderTarget,
  Scene,
  PerspectiveCamera,
  OrthographicCamera,
  Group,
  Mesh,
  PlaneGeometry,
  BufferGeometry,
  BufferAttribute,
  Points,
  LineSegments,
  ShaderMaterial,
  DataTexture,
  Color,
  Vector2,
  Vector3,
  Matrix3,
  Matrix4,
  FloatType,
  HalfFloatType,
  RGBAFormat,
  NearestFilter,
  LinearFilter,
  AdditiveBlending,
  NoBlending,
} from 'three';
import { sceneStore, DEFAULT_STATE } from '../lib/sceneStore.js';
import { buildParticleData, buildLineData, SHAPE } from './scalesShape.js';
import { Fluid } from './Fluid.js';
import * as SH from './shaders.js';

const QUALITY = {
  high: { size: 512, dpr: 2, bloom: true, fluid: [128, 256] },
  medium: { size: 320, dpr: 1.5, bloom: true, fluid: [96, 192] },
  low: { size: 176, dpr: 1.5, bloom: false, fluid: [64, 128] },
};

const KEYS = Object.keys(DEFAULT_STATE);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mapClamp = (v, a, b, c, d) => c + (d - c) * clamp((v - a) / (b - a), 0, 1);
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

export class Experience {
  constructor(canvas, { quality = 'high', adaptive = true, reduced = false, debug = false } = {}) {
    this.canvas = canvas;
    this.q = QUALITY[quality] || QUALITY.high;
    this.qualityName = quality;
    this.adaptive = adaptive;
    this.reduced = reduced;
    this.debug = debug;
    this.state = { ...DEFAULT_STATE, ...sceneStore.target };
    this.time = 0;
    this.tilt = 0;
    this.tiltV = 0;
    this.gaze = new Vector2();
    this.pointer = { x: 0, y: 0, px: -1, py: -1, lastX: -1, lastY: -1, moved: false, lastMove: -10, lastSplat: -10, active: false };
    this.frameEMA = 1 / 60;
    this.slowFor = 0;
    this.disposed = false;
    this._v3 = new Vector3();
    this._m3 = new Matrix3();
    this._m4 = new Matrix4();
  }

  /* ------------------------------------------------------------------ */
  init() {
    const renderer = new WebGLRenderer({
      canvas: this.canvas,
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
    });
    const gl = renderer.getContext();
    if (!renderer.capabilities.isWebGL2) throw new Error('WebGL2 indisponível');
    const fullFloat = !!gl.getExtension('EXT_color_buffer_float');
    const halfFloat = fullFloat || !!gl.getExtension('EXT_color_buffer_half_float');
    if (!halfFloat) throw new Error('Render targets float indisponíveis');
    renderer.setClearColor(0x000000, 1);
    renderer.autoClear = true;
    this.renderer = renderer;
    this.simType = fullFloat ? FloatType : HalfFloatType;

    this.dpr = Math.min(window.devicePixelRatio || 1, this.q.dpr);

    // --- câmeras e cena ---------------------------------------------------
    this.camera = new PerspectiveCamera(32, 1, 0.1, 100);
    this.camera.position.set(0, 0, 8);
    this.scene = new Scene();
    this.group = new Group();
    this.scene.add(this.group);

    this.ortho = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quadScene = new Scene();
    this.quad = new Mesh(new PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);

    // --- dados das partículas ------------------------------------------
    const data = buildParticleData(this.q.size);
    this.count = data.count;
    const size = data.size;
    const dataTex = (arr) => {
      const t = new DataTexture(arr, size, size, RGBAFormat, FloatType);
      t.minFilter = NearestFilter;
      t.magFilter = NearestFilter;
      t.generateMipmaps = false;
      t.needsUpdate = true;
      return t;
    };
    this.texHome = dataTex(data.homes);
    this.texDust = dataTex(data.dust);
    this.texRand = dataTex(data.rand);
    // movimento reduzido: as partículas já começam espalhadas (sem a "explosão" inicial)
    const texStart = dataTex(this.reduced ? data.dust : data.start);

    const simTarget = () =>
      new WebGLRenderTarget(size, size, {
        type: this.simType,
        format: RGBAFormat,
        minFilter: NearestFilter,
        magFilter: NearestFilter,
        depthBuffer: false,
        stencilBuffer: false,
        generateMipmaps: false,
      });
    this.simA = simTarget();
    this.simB = simTarget();

    const copyMat = new ShaderMaterial({
      vertexShader: SH.FULLSCREEN_VERT,
      fragmentShader: SH.COPY_FRAG,
      uniforms: { tSrc: { value: texStart } },
      depthTest: false,
      depthWrite: false,
      blending: NoBlending,
    });
    this.fsPass(copyMat, this.simA);
    this.fsPass(copyMat, this.simB);
    copyMat.dispose();
    texStart.dispose();

    // --- fluido do cursor -----------------------------------------------
    this.fluid = new Fluid(renderer, { simRes: this.q.fluid[0], dyeRes: this.q.fluid[1] });

    // --- material da simulação -----------------------------------------
    this.simMat = new ShaderMaterial({
      vertexShader: SH.FULLSCREEN_VERT,
      fragmentShader: SH.SIM_FRAG,
      depthTest: false,
      depthWrite: false,
      blending: NoBlending,
      uniforms: {
        tPos: { value: null },
        tHome: { value: this.texHome },
        tDust: { value: this.texDust },
        tRand: { value: this.texRand },
        tFluidVel: { value: this.fluid.velocityTexture },
        tFluidDen: { value: this.fluid.densityTexture },
        uTime: { value: 0 },
        uHz: { value: 1 },
        uForm: { value: 0 },
        uOrbit: { value: 0 },
        uDust: { value: 0 },
        uDissolve: { value: 0 },
        uExpand: { value: 0 },
        uNoise: { value: 1 },
        uTilt: { value: 0 },
        uInteract: { value: 1 },
        uDustSpread: { value: new Vector3(1, 1, 1) },
        uDustOffset: { value: new Vector3() },
        uMVP: { value: new Matrix4() },
        uRightL: { value: new Vector3() },
        uUpL: { value: new Vector3() },
        uMouse: { value: new Vector2(9, 9) },
        uMouseActive: { value: 0 },
        uAspect: { value: 1 },
        uRepelRadius: { value: 0.2 },
        uRepelForce: { value: 0.0032 },
        uFlowForce: { value: 1.6e-5 },
      },
    });

    // --- pontos -----------------------------------------------------------
    const refs = new Float32Array(this.count * 3);
    for (let i = 0; i < this.count; i++) {
      refs[i * 3] = ((i % size) + 0.5) / size;
      refs[i * 3 + 1] = (Math.floor(i / size) + 0.5) / size;
      refs[i * 3 + 2] = 0;
    }
    const pGeo = new BufferGeometry();
    pGeo.setAttribute('position', new BufferAttribute(refs, 3));
    pGeo.setAttribute('aRand', new BufferAttribute(data.rand, 4));
    this.pointsGeo = pGeo;

    const densityComp = Math.pow(262144 / this.count, 0.5);
    this.sizeComp = Math.pow(262144 / this.count, 0.3);
    this.pointsMat = new ShaderMaterial({
      vertexShader: SH.POINTS_VERT,
      fragmentShader: SH.POINTS_FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: {
        tPos: { value: null },
        uTime: { value: 0 },
        uSize: { value: 0.0092 },
        uViewH: { value: 1000 },
        uVisible: { value: 0 },
        uPointScale: { value: 1 },
        uSweep: { value: -3 },
        uIntensity: { value: 0.1 },
        uBronze: { value: new Color('#7a5a2e') },
        uGold: { value: new Color('#c6a36b') },
        uGoldLight: { value: new Color('#e2c18b') },
        uWhite: { value: new Color('#fff3dc') },
      },
    });
    this.baseIntensity = 0.042 * densityComp;
    this.points = new Points(pGeo, this.pointsMat);
    this.points.frustumCulled = false;
    this.group.add(this.points);

    // --- linhas luminosas -------------------------------------------------
    const ld = buildLineData();
    const lGeo = new BufferGeometry();
    lGeo.setAttribute('position', new BufferAttribute(ld.position, 3));
    lGeo.setAttribute('aPart', new BufferAttribute(ld.aPart, 1));
    lGeo.setAttribute('aT', new BufferAttribute(ld.aT, 1));
    lGeo.setAttribute('aL', new BufferAttribute(ld.aL, 1));
    lGeo.setAttribute('aAlpha', new BufferAttribute(ld.aAlpha, 1));
    this.linesGeo = lGeo;
    this.linesMat = new ShaderMaterial({
      vertexShader: SH.LINES_VERT,
      fragmentShader: SH.LINES_FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uTilt: { value: 0 },
        uDraw: { value: 0 },
        uLines: { value: 0 },
        uSweep: { value: -3 },
        uColor: { value: new Color('#e2c18b').multiplyScalar(0.55) },
      },
    });
    this.lines = new LineSegments(lGeo, this.linesMat);
    this.lines.frustumCulled = false;
    this.group.add(this.lines);

    // --- pós: cena HDR, bloom, composição -----------------------------------
    this.postMats = {
      down: new ShaderMaterial({
        vertexShader: SH.FULLSCREEN_VERT,
        fragmentShader: SH.DOWNSAMPLE_FRAG,
        uniforms: { tSrc: { value: null }, uTexel: { value: new Vector2() }, uThreshold: { value: 0.12 } },
        depthTest: false,
        depthWrite: false,
        blending: NoBlending,
      }),
      blur: new ShaderMaterial({
        vertexShader: SH.FULLSCREEN_VERT,
        fragmentShader: SH.BLUR_FRAG,
        uniforms: { tSrc: { value: null }, uDir: { value: new Vector2() } },
        depthTest: false,
        depthWrite: false,
        blending: NoBlending,
      }),
      composite: new ShaderMaterial({
        vertexShader: SH.FULLSCREEN_VERT,
        fragmentShader: SH.COMPOSITE_FRAG,
        uniforms: {
          tScene: { value: null },
          tBloomA: { value: null },
          tBloomB: { value: null },
          uBloom: { value: this.q.bloom ? 1 : 0 },
          uExposure: { value: 1.0 },
          uDim: { value: 0 },
          uTime: { value: 0 },
          uGrain: { value: 0.028 },
          uRes: { value: new Vector2(1, 1) },
          uBg: { value: new Vector3(5 / 255, 5 / 255, 5 / 255) },
        },
        depthTest: false,
        depthWrite: false,
        blending: NoBlending,
      }),
    };

    this.resize();
    this.bindEvents();
    sceneStore.ready = true;
    return this;
  }

  /* ------------------------------------------------------------------ */
  makePostTargets() {
    const w = this.width;
    const h = this.height;
    const rt = (rw, rh) =>
      new WebGLRenderTarget(Math.max(1, rw), Math.max(1, rh), {
        type: HalfFloatType,
        format: RGBAFormat,
        minFilter: LinearFilter,
        magFilter: LinearFilter,
        depthBuffer: false,
        stencilBuffer: false,
        generateMipmaps: false,
      });
    this.disposePostTargets();
    const bw = Math.round(w * this.dpr);
    const bh = Math.round(h * this.dpr);
    this.sceneRT = rt(bw, bh);
    if (this.q.bloom) {
      this.bloomA = rt(bw >> 2, bh >> 2);
      this.bloomB = rt(bw >> 2, bh >> 2);
      this.bloomC = rt(bw >> 3, bh >> 3);
      this.bloomD = rt(bw >> 3, bh >> 3);
    }
  }

  disposePostTargets() {
    ['sceneRT', 'bloomA', 'bloomB', 'bloomC', 'bloomD'].forEach((k) => {
      if (this[k]) {
        this[k].dispose();
        this[k] = null;
      }
    });
  }

  resize() {
    // o canvas usa 100lvh: não muda quando a barra do navegador do celular aparece/some
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.width = w;
    this.height = h;
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.fluid.setAspect(w / h);
    sceneStore.portrait = w / h < 0.85;
    this.makePostTargets();
    const bh = Math.round(h * this.dpr);
    this.pointsMat.uniforms.uViewH.value = bh / (2 * Math.tan((this.camera.fov * Math.PI) / 360));
    this.postMats.composite.uniforms.uRes.value.set(Math.round(w * this.dpr), bh);
  }

  /* ------------------------------------------------------------------ */
  bindEvents() {
    const setPointer = (x, y) => {
      const p = this.pointer;
      p.px = x;
      p.py = y;
      p.x = (x / this.width) * 2 - 1;
      p.y = -(y / this.height) * 2 + 1;
      p.lastMove = this.time;
      p.active = true;
    };
    this.onPointerMove = (e) => setPointer(e.clientX, e.clientY);
    this.onTouch = (e) => {
      const t = e.touches && e.touches[0];
      if (t) setPointer(t.clientX, t.clientY);
    };
    this.onLeave = () => {
      this.pointer.active = false;
    };
    let rz = 0;
    this.onResize = () => {
      clearTimeout(rz);
      rz = setTimeout(() => {
        const w = this.canvas.clientWidth;
        const h = this.canvas.clientHeight;
        if (w === this.width && h === this.height) return;
        this.resize();
      }, 120);
    };
    window.addEventListener('pointermove', this.onPointerMove, { passive: true });
    window.addEventListener('touchstart', this.onTouch, { passive: true });
    window.addEventListener('touchmove', this.onTouch, { passive: true });
    document.documentElement.addEventListener('mouseleave', this.onLeave);
    window.addEventListener('resize', this.onResize);
  }

  /* ------------------------------------------------------------------ */
  fsPass(material, target) {
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.quadScene, this.ortho);
  }

  /** Avança e desenha um quadro. time e dt em segundos. */
  update(time, dt) {
    if (this.disposed) return;
    dt = Math.min(Math.max(dt, 1 / 240), 1 / 20);
    this.time = time;
    const hz = this.reduced ? dt * 60 * 0.5 : dt * 60;

    // 1) estado: a intro dita os valores; depois, amortecimento suave
    if (sceneStore.mode === 'live' && sceneStore.compute) sceneStore.compute();
    const s = this.state;
    const tgt = sceneStore.target;
    const k = sceneStore.mode === 'intro' ? 1 : 1 - Math.exp(-dt * 3.4);
    for (const key of KEYS) s[key] += (tgt[key] - s[key]) * k;

    // 2) cursor
    const p = this.pointer;
    const sinceMove = time - p.lastMove;
    const mouseActive = p.active ? 1 - smooth(1.2, 2.6, sinceMove) : 0;
    const interact = this.reduced ? 0 : s.interact;

    // olhar da câmera segue o cursor (suave)
    const gx = p.active ? p.x : 0;
    const gy = p.active ? p.y : 0;
    const gk = 1 - Math.pow(1 - 0.05, dt * 60);
    this.gaze.x += (gx * -0.22 * interact - this.gaze.x) * gk;
    this.gaze.y += (gy * 0.16 * interact - this.gaze.y) * gk;

    // 3) câmera e grupo
    const cam = this.camera;
    cam.position.set(s.camX + this.gaze.x, s.camY + this.gaze.y, s.camZ);
    cam.lookAt(s.lookX + this.gaze.x * 0.25, s.lookY + this.gaze.y * 0.25, 0);
    cam.updateMatrixWorld();

    const g = this.group;
    g.position.set(s.gX, s.gY, 0);
    g.scale.setScalar(s.gS);
    g.rotation.set(s.gRotX, s.gRotY + Math.sin(time * 0.13) * 0.42 * s.spin, 0);
    g.updateMatrixWorld();

    // 4) inclinação da balança: mola leve; o lado mais perto do cursor desce
    const center = this._v3.set(SHAPE.center[0], SHAPE.center[1], SHAPE.center[2]).applyMatrix4(g.matrixWorld).project(cam);
    const dx = center.x - p.x;
    const dist = Math.hypot(dx * cam.aspect, center.y - p.y);
    const prox = p.active ? 1 - smooth(0.35, 0.95, dist) : 0;
    const formed = smooth(0.6, 1, s.form);
    const tiltTarget = Math.sin(time * 0.55) * 0.012 + clamp(dx * 0.32, -0.075, 0.075) * prox * formed * interact * mouseActive;
    this.tiltV += (tiltTarget - this.tilt) * 22 * dt;
    this.tiltV *= Math.exp(-dt * 5.2);
    this.tilt += this.tiltV * dt;

    // 5) luz que percorre a escultura
    let sweep = s.sweep;
    if (sceneStore.mode === 'live' && s.autoSweep > 0.5 && !this.reduced) {
      const cyc = time % 9;
      sweep = cyc < 2.8 ? -1.7 + (cyc / 2.8) * 3.4 : -3;
    }

    // 6) fluido
    let fluidOn = false;
    if (interact > 0.01 && p.active && p.px >= 0) {
      if (p.lastX >= 0) {
        const mx = p.px - p.lastX;
        const my = p.py - p.lastY;
        const len = Math.hypot(mx, my);
        if (len > 0.01) {
          const fresh = time - p.lastSplat > 0.05;
          const ax = fresh ? p.px : p.lastX;
          const ay = fresh ? p.py : p.lastY;
          const radius = mapClamp(len, 0, 8, 0.00025, 0.0016) * (this.qualityName === 'low' ? 0.8 : 1);
          const mult = mapClamp(len, 0, 15, 0, 10);
          this.fluid.splat([ax / this.width, 1 - ay / this.height], [p.px / this.width, 1 - p.py / this.height], mx * mult, -my * mult, radius);
          p.lastSplat = time;
        }
      }
      p.lastX = p.px;
      p.lastY = p.py;
    }

    const dark = s.dim > 0.995;
    if (!dark && interact > 0.01) fluidOn = this.fluid.update(dt);

    // 7) simulação
    if (!dark) {
      const u = this.simMat.uniforms;
      u.tPos.value = this.simA.texture;
      u.tFluidVel.value = this.fluid.velocityTexture;
      u.tFluidDen.value = this.fluid.densityTexture;
      u.uTime.value = time;
      u.uHz.value = hz;
      u.uForm.value = s.form;
      u.uOrbit.value = s.orbit;
      u.uDust.value = s.dust;
      u.uDissolve.value = s.dissolve;
      u.uExpand.value = s.expand;
      u.uNoise.value = s.noise * (this.reduced ? 0.25 : 1);
      u.uTilt.value = this.tilt;
      u.uInteract.value = interact;
      // campo de poeira ajustado à proporção da tela (retrato: mais alto que largo)
      const ar = cam.aspect / 1.7;
      u.uDustSpread.value.set(clamp(ar, 0.42, 1.25), clamp(1 / ar, 1, 1.45), 1).multiplyScalar(s.dustSpread);
      u.uMouse.value.set(p.x, p.y);
      u.uMouseActive.value = mouseActive;
      u.uAspect.value = cam.aspect;
      u.uFlowForce.value = fluidOn ? 1.6e-5 : 0;

      // matrizes: local → clip, e direções de tela convertidas para o espaço local
      u.uMVP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(g.matrixWorld);
      const inv = this._m3.setFromMatrix4(g.matrixWorld).invert();
      const tanHalf = Math.tan((cam.fov * Math.PI) / 360);
      u.uRightL.value.setFromMatrixColumn(cam.matrixWorld, 0).multiplyScalar(tanHalf * cam.aspect).applyMatrix3(inv);
      u.uUpL.value.setFromMatrixColumn(cam.matrixWorld, 1).multiplyScalar(tanHalf).applyMatrix3(inv);
      u.uDustOffset.value.set(-s.gX, -s.gY, 0).applyMatrix3(inv);

      this.fsPass(this.simMat, this.simB);
      const tmp = this.simA;
      this.simA = this.simB;
      this.simB = tmp;

      // 8) desenho
      const pu = this.pointsMat.uniforms;
      pu.tPos.value = this.simA.texture;
      pu.uTime.value = time;
      pu.uVisible.value = s.visible;
      pu.uPointScale.value = s.pointScale * this.sizeComp;
      pu.uSweep.value = sweep;
      pu.uIntensity.value = this.baseIntensity * s.intensity;

      const lu = this.linesMat.uniforms;
      lu.uTime.value = time;
      lu.uTilt.value = this.tilt;
      lu.uDraw.value = s.draw;
      lu.uLines.value = s.lines * clamp(s.form * 1.4 - 0.2, 0, 1);
      lu.uSweep.value = sweep;
      this.lines.visible = lu.uLines.value > 0.002;

      this.renderer.setRenderTarget(this.sceneRT);
      this.renderer.clear();
      this.renderer.render(this.scene, cam);

      if (this.q.bloom) {
        const pm = this.postMats;
        pm.down.uniforms.tSrc.value = this.sceneRT.texture;
        pm.down.uniforms.uTexel.value.set(1 / this.sceneRT.width, 1 / this.sceneRT.height);
        pm.down.uniforms.uThreshold.value = 0.22;
        this.fsPass(pm.down, this.bloomA);
        this.blur(this.bloomA, this.bloomB);
        pm.down.uniforms.tSrc.value = this.bloomA.texture;
        pm.down.uniforms.uTexel.value.set(1 / this.bloomA.width, 1 / this.bloomA.height);
        pm.down.uniforms.uThreshold.value = 0.0;
        this.fsPass(pm.down, this.bloomC);
        this.blur(this.bloomC, this.bloomD);
      }
    }

    // 9) composição final
    const cu = this.postMats.composite.uniforms;
    cu.tScene.value = this.sceneRT.texture;
    cu.tBloomA.value = this.q.bloom ? this.bloomA.texture : this.sceneRT.texture;
    cu.tBloomB.value = this.q.bloom ? this.bloomC.texture : this.sceneRT.texture;
    cu.uBloom.value = this.q.bloom ? 0.42 * s.bloom : 0;
    cu.uDim.value = clamp(s.dim, 0, 1);
    cu.uTime.value = time;
    this.fsPass(this.postMats.composite, null);

    this.adapt(dt);
  }

  blur(a, b) {
    const m = this.postMats.blur;
    m.uniforms.tSrc.value = a.texture;
    m.uniforms.uDir.value.set(1.4 / a.width, 0);
    this.fsPass(m, b);
    m.uniforms.tSrc.value = b.texture;
    m.uniforms.uDir.value.set(0, 1.4 / a.height);
    this.fsPass(m, a);
  }

  /* qualidade adaptativa: se o FPS cair por um tempo, reduz a resolução */
  adapt(dt) {
    this.frameEMA += (dt - this.frameEMA) * 0.05;
    if (this.debug) {
      this._dbg = (this._dbg || 0) + dt;
      if (this._dbg > 2) {
        this._dbg = 0;
        console.info(`[cena] ${Math.round(1 / this.frameEMA)} fps · dpr ${this.dpr} · ${this.count} partículas`);
      }
    }
    if (!this.adaptive) return;
    if (this.frameEMA > 1 / 42) this.slowFor += dt;
    else this.slowFor = Math.max(0, this.slowFor - dt * 0.5);
    if (this.slowFor > 2.5 && this.dpr > 1) {
      this.slowFor = 0;
      this.dpr = Math.max(1, this.dpr - 0.25);
      this.resize();
    } else if (this.slowFor > 2.5 && this.q.bloom) {
      this.slowFor = 0;
      this.q = { ...this.q, bloom: false };
    }
  }

  dispose() {
    this.disposed = true;
    sceneStore.ready = false;
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('touchstart', this.onTouch);
    window.removeEventListener('touchmove', this.onTouch);
    document.documentElement.removeEventListener('mouseleave', this.onLeave);
    window.removeEventListener('resize', this.onResize);
    this.disposePostTargets();
    this.simA?.dispose();
    this.simB?.dispose();
    this.fluid?.dispose();
    [this.texHome, this.texDust, this.texRand].forEach((t) => t?.dispose());
    [this.simMat, this.pointsMat, this.linesMat].forEach((m) => m?.dispose());
    Object.values(this.postMats || {}).forEach((m) => m.dispose());
    this.pointsGeo?.dispose();
    this.linesGeo?.dispose();
    this.quad?.geometry.dispose();
    this.renderer?.dispose();
  }
}
