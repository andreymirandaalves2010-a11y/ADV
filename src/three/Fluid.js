import {
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  HalfFloatType,
  RGBAFormat,
  LinearFilter,
  NoBlending,
} from 'three';
import {
  FLUID_VERT,
  FLUID_SPLAT,
  FLUID_CURL,
  FLUID_VORTICITY,
  FLUID_DIVERGENCE,
  FLUID_SCALE,
  FLUID_PRESSURE,
  FLUID_GRADIENT,
  FLUID_ADVECT,
} from './shaders.js';

/*
 * Fluido 2D clássico em GPU (curl → vorticidade → divergência → pressão →
 * subtração do gradiente → advecção). O cursor injeta velocidade e "densidade";
 * a densidade funciona como máscara: só empurra partículas por onde o cursor passou.
 */

function makeTarget(size) {
  return new WebGLRenderTarget(size, size, {
    type: HalfFloatType,
    format: RGBAFormat,
    minFilter: LinearFilter,
    magFilter: LinearFilter,
    depthBuffer: false,
    stencilBuffer: false,
    generateMipmaps: false,
  });
}

function doubleTarget(size) {
  const t = { read: makeTarget(size), write: makeTarget(size) };
  t.swap = () => {
    const tmp = t.read;
    t.read = t.write;
    t.write = tmp;
  };
  t.dispose = () => {
    t.read.dispose();
    t.write.dispose();
  };
  return t;
}

export class Fluid {
  constructor(renderer, { simRes = 128, dyeRes = 256 } = {}) {
    this.renderer = renderer;
    this.simRes = simRes;
    this.dyeRes = dyeRes;
    this.config = {
      velocityDissipation: 0.98,
      densityDissipation: 0.97,
      pressureDissipation: 0.95,
      pressureIterations: 5,
      curl: 30,
    };

    this.scene = new Scene();
    this.camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new Mesh(new PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);

    const simTexel = new Vector2(1 / simRes, 1 / simRes);
    const dyeTexel = new Vector2(1 / dyeRes, 1 / dyeRes);
    const mat = (frag, uniforms, texel = simTexel) =>
      new ShaderMaterial({
        vertexShader: FLUID_VERT,
        fragmentShader: frag,
        uniforms: { texelSize: { value: texel }, ...uniforms },
        depthTest: false,
        depthWrite: false,
        blending: NoBlending,
      });

    this.mats = {
      splat: mat(FLUID_SPLAT, {
        uTarget: { value: null },
        aspectRatio: { value: 1 },
        color: { value: new Vector3() },
        pointA: { value: new Vector2() },
        pointB: { value: new Vector2() },
        radius: { value: 0.001 },
      }),
      curl: mat(FLUID_CURL, { uVelocity: { value: null } }),
      vorticity: mat(FLUID_VORTICITY, {
        uVelocity: { value: null },
        uCurl: { value: null },
        curl: { value: this.config.curl },
        dt: { value: 1 / 60 },
      }),
      divergence: mat(FLUID_DIVERGENCE, { uVelocity: { value: null } }),
      scale: mat(FLUID_SCALE, { uTexture: { value: null }, value: { value: 0.95 } }),
      pressure: mat(FLUID_PRESSURE, { uPressure: { value: null }, uDivergence: { value: null } }),
      gradient: mat(FLUID_GRADIENT, { uPressure: { value: null }, uVelocity: { value: null } }),
      advectVel: mat(FLUID_ADVECT, {
        uVelocity: { value: null },
        uSource: { value: null },
        dt: { value: 1 / 60 },
        dissipation: { value: 0.98 },
      }),
      advectDen: mat(
        FLUID_ADVECT,
        {
          uVelocity: { value: null },
          uSource: { value: null },
          dt: { value: 1 / 60 },
          dissipation: { value: 0.97 },
        },
        dyeTexel,
      ),
    };
    // a advecção da densidade lê a velocidade com o texel da simulação
    this.mats.advectDen.uniforms.texelSize.value = simTexel;

    this.velocity = doubleTarget(simRes);
    this.pressure = doubleTarget(simRes);
    this.divergence = makeTarget(simRes);
    this.curl = makeTarget(simRes);
    this.density = doubleTarget(dyeRes);

    this.splats = [];
    this.aspect = 1;
    this.idle = 0; // segundos desde o último splat
  }

  get velocityTexture() {
    return this.velocity.read.texture;
  }
  get densityTexture() {
    return this.density.read.texture;
  }

  setAspect(a) {
    this.aspect = a;
  }

  /** a, b em UV (0..1, y para cima); vel em px/quadro; radius em UV² */
  splat(a, b, vx, vy, radius) {
    this.splats.push({ a, b, vx, vy, radius });
  }

  pass(material, target) {
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.scene, this.camera);
  }

  update(dt) {
    const m = this.mats;
    const c = this.config;
    dt = Math.min(dt, 1 / 30);

    if (this.splats.length) this.idle = 0;
    else this.idle += dt;
    if (this.idle > 3.5) return false; // fluido parado: economiza GPU

    for (const s of this.splats) {
      const u = m.splat.uniforms;
      u.aspectRatio.value = this.aspect;
      u.pointA.value.set(s.a[0], s.a[1]);
      u.pointB.value.set(s.b[0], s.b[1]);
      u.radius.value = s.radius;
      u.uTarget.value = this.velocity.read.texture;
      u.color.value.set(s.vx, s.vy, 0);
      this.pass(m.splat, this.velocity.write);
      this.velocity.swap();
      u.uTarget.value = this.density.read.texture;
      u.color.value.set(1, 1, 1);
      this.pass(m.splat, this.density.write);
      this.density.swap();
    }
    this.splats.length = 0;

    m.curl.uniforms.uVelocity.value = this.velocity.read.texture;
    this.pass(m.curl, this.curl);

    m.vorticity.uniforms.uVelocity.value = this.velocity.read.texture;
    m.vorticity.uniforms.uCurl.value = this.curl.texture;
    m.vorticity.uniforms.dt.value = dt;
    this.pass(m.vorticity, this.velocity.write);
    this.velocity.swap();

    m.divergence.uniforms.uVelocity.value = this.velocity.read.texture;
    this.pass(m.divergence, this.divergence);

    m.scale.uniforms.uTexture.value = this.pressure.read.texture;
    m.scale.uniforms.value.value = c.pressureDissipation;
    this.pass(m.scale, this.pressure.write);
    this.pressure.swap();

    m.pressure.uniforms.uDivergence.value = this.divergence.texture;
    for (let i = 0; i < c.pressureIterations; i++) {
      m.pressure.uniforms.uPressure.value = this.pressure.read.texture;
      this.pass(m.pressure, this.pressure.write);
      this.pressure.swap();
    }

    m.gradient.uniforms.uPressure.value = this.pressure.read.texture;
    m.gradient.uniforms.uVelocity.value = this.velocity.read.texture;
    this.pass(m.gradient, this.velocity.write);
    this.velocity.swap();

    m.advectVel.uniforms.uVelocity.value = this.velocity.read.texture;
    m.advectVel.uniforms.uSource.value = this.velocity.read.texture;
    m.advectVel.uniforms.dt.value = dt;
    m.advectVel.uniforms.dissipation.value = c.velocityDissipation;
    this.pass(m.advectVel, this.velocity.write);
    this.velocity.swap();

    m.advectDen.uniforms.uVelocity.value = this.velocity.read.texture;
    m.advectDen.uniforms.uSource.value = this.density.read.texture;
    m.advectDen.uniforms.dt.value = dt;
    m.advectDen.uniforms.dissipation.value = c.densityDissipation;
    this.pass(m.advectDen, this.density.write);
    this.density.swap();

    return true;
  }

  dispose() {
    Object.values(this.mats).forEach((mm) => mm.dispose());
    this.quad.geometry.dispose();
    this.velocity.dispose();
    this.pressure.dispose();
    this.density.dispose();
    this.divergence.dispose();
    this.curl.dispose();
  }
}
