import type { ClusterConfig, SourceConfig } from '../types';
import { massToEinsteinRadius } from '../optics/lensingMath';

const VERT_SRC = `#version 300 es
precision highp float;
const vec2 POS[3] = vec2[3](
  vec2(-1.0, -1.0),
  vec2( 3.0, -1.0),
  vec2(-1.0,  3.0)
);
out vec2 vUv;
void main() {
  vec2 p = POS[gl_VertexID];
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}
`;

const FRAG_SRC = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uBgTex;
uniform float uHasBg;
uniform vec2 uResolution;
uniform float uTime;

// Up to 2 foreground clusters
uniform int uClusterCount;
uniform vec4 uCluster0; // x, y, thetaE, ellipticity
uniform float uCluster0Angle;
uniform vec4 uCluster1; // x, y, thetaE, ellipticity
uniform float uCluster1Angle;

// Background source
uniform vec2 uSourcePos;
uniform float uSourceRadius;
uniform vec3 uSourceColor;
uniform int uSourceKind; // 0=galaxy, 1=quasar, 2=ancient_star, 3=supernova

uniform float uFocus;
uniform float uFlash; // 0..1 sparkle refraction flash

vec2 calcDeflection(vec2 theta, vec4 cl, float angle) {
  vec2 d = theta - cl.xy;
  float c = cos(angle);
  float s = sin(angle);
  vec2 r = vec2(d.x * c + d.y * s, -d.x * s + d.y * c);

  float core = 0.014;
  float ell = cl.w;
  float q = max(0.55, 1.0 - ell * 0.85);
  float rEll = sqrt(r.x * r.x * q + (r.y * r.y) / q + core * core);
  float baseScale = cl.z / rEll;

  vec2 aLocal = vec2(
    baseScale * r.x * q + ell * 0.65 * r.x,
    baseScale * (r.y / q) - ell * 0.65 * r.y
  );
  return vec2(aLocal.x * c - aLocal.y * s, aLocal.x * s + aLocal.y * c);
}

// Compute lensing potential psi for supernova Fermat arrival time delay
float calcPotential(vec2 theta, vec4 cl, float angle) {
  vec2 d = theta - cl.xy;
  float c = cos(angle);
  float s = sin(angle);
  vec2 r = vec2(d.x * c + d.y * s, -d.x * s + d.y * c);
  float ell = cl.w;
  float q = max(0.55, 1.0 - ell * 0.85);
  float rEll = sqrt(r.x * r.x * q + (r.y * r.y) / q + 0.0004);
  return cl.z * rEll + 0.32 * ell * (r.x * r.x - r.y * r.y);
}

vec3 evalSource(vec2 beta, vec2 theta, float time, float focus) {
  vec2 d = beta - uSourcePos;
  float r = length(d);

  // Soft-focus blur when misaligned; sharpens crisply as focus climbs
  float softness = mix(1.9, 0.88, focus);
  float brightnessBoost = mix(0.42, 1.65, focus);

  if (uSourceKind == 0) {
    // Distant spiral/starburst galaxy (creates glowing cyan arcs & Einstein rings)
    float R = uSourceRadius * softness;
    float core = exp(-pow(r / (R * 0.42), 1.8));
    float disk = exp(-pow(r / (R * 1.15), 1.35));
    float ang = atan(d.y, d.x);
    float spiral = 0.72 + 0.28 * sin(ang * 2.0 - r * 55.0);
    float intensity = (core * 1.65 + disk * 0.85 * spiral) * brightnessBoost;
    vec3 col = mix(uSourceColor, vec3(0.92, 0.99, 1.0), clamp(core * 0.85, 0.0, 1.0));
    return col * intensity;
  } else if (uSourceKind == 1) {
    // Compact brilliant Quasar (splits cleanly into 4 distinct sparkling Einstein Cross images!)
    float R = uSourceRadius * mix(1.45, 0.44, focus);
    float core = exp(-pow(r / (R * 0.48), 2.0));
    float halo = exp(-pow(r / (R * 1.35), 1.55));
    // Crisp astronomical diffraction spikes at high focus
    float spikeX = exp(-abs(d.y) / (R * 0.24)) * exp(-abs(d.x) / (R * 4.2));
    float spikeY = exp(-abs(d.x) / (R * 0.24)) * exp(-abs(d.y) / (R * 4.2));
    float spikes = (spikeX + spikeY) * 0.85 * focus;
    float intensity = (core * 2.5 + halo * 0.65 + spikes) * brightnessBoost;
    vec3 col = mix(vec3(0.28, 0.88, 1.0), vec3(1.0, 0.99, 0.94), clamp(core, 0.0, 1.0));
    return col * intensity;
  } else if (uSourceKind == 2) {
    // Ancient Star Earendel + faint Sunrise Arc host galaxy
    // Faint elongated host galaxy arc
    vec2 g = vec2(d.x * 0.55 + d.y * 0.83, -d.x * 0.83 + d.y * 0.55);
    float host = exp(-pow(g.x / 0.075, 2.0) - pow(g.y / 0.016, 2.0)) * 0.52;
    // Ultra-tiny ancient star that dramatically blooms as magnification/focus surges
    float starR = uSourceRadius * mix(1.3, 0.65, focus);
    float starCore = exp(-pow(r / (starR * 0.48), 2.0));
    float starHalo = exp(-pow(r / (starR * 2.2), 1.2));
    // Dramatic 4-point JWST-style sparkle spikes when near critical curve
    float sp1 = exp(-abs(d.y) / (starR * 0.18)) * exp(-abs(d.x) / (starR * 6.5));
    float sp2 = exp(-abs(d.x) / (starR * 0.18)) * exp(-abs(d.y) / (starR * 6.5));
    float twinkle = 0.88 + 0.12 * sin(time * 4.2);
    float starBoost = mix(0.22, 3.1, pow(focus, 2.2)) * twinkle;
    vec3 hostCol = vec3(0.22, 0.78, 1.0) * host * mix(0.5, 1.3, focus);
    vec3 starCol = mix(vec3(0.55, 0.95, 1.0), vec3(1.0, 0.97, 0.84), starCore)
      * (starCore * 2.6 + starHalo * 0.95 + (sp1 + sp2) * 1.15 * focus) * starBoost;
    return hostCol + starCol;
  } else {
    // Time-Delayed Supernova: phase depends on Fermat arrival time tau(theta)!
    float R = uSourceRadius * mix(1.5, 0.82, focus);
    float core = exp(-pow(r / (R * 0.5), 2.0));
    float halo = exp(-pow(r / (R * 1.8), 1.2));

    // Fermat arrival time surface tau = 0.5*|theta - beta|^2 - psi(theta)
    vec2 diff = theta - beta;
    float psi = calcPotential(theta, uCluster0, uCluster0Angle);
    float tau = 0.5 * dot(diff, diff) - psi;

    // Staggered repeating supernova wave across the 4 images
    float phase = fract(time * 0.34 - tau * 14.0);
    float pulse = pow(max(0.0, sin(phase * 3.14159265)), 2.2);
    float wave = 0.25 + 1.45 * pulse;

    vec3 snCol = mix(vec3(0.25, 0.82, 1.0), vec3(1.0, 0.96, 0.78), clamp(core * pulse, 0.0, 1.0));
    return snCol * (core * 2.1 + halo * 0.85) * wave * brightnessBoost;
  }
}

void main() {
  // Cover-fit background deep-field texture
  vec2 uv = vUv;
  vec3 bg = vec3(0.02, 0.03, 0.08);
  if (uHasBg > 0.5) {
    float screenAspect = uResolution.x / max(1.0, uResolution.y);
    float texAspect = 2.0; // 2048x1024
    vec2 bgUv = uv;
    if (screenAspect > texAspect) {
      float scale = texAspect / screenAspect;
      bgUv.y = (bgUv.y - 0.5) * scale + 0.5;
    } else {
      float scale = screenAspect / texAspect;
      bgUv.x = (bgUv.x - 0.5) * scale + 0.5;
    }
    bg = texture(uBgTex, bgUv).rgb * 0.82;
  }

  // Convert pixel to normalized observatory coordinates (shorter side = [-1, 1])
  float minDim = min(uResolution.x, uResolution.y);
  vec2 theta = (gl_FragCoord.xy - 0.5 * uResolution) / (0.5 * minDim);
  // Flip Y so +Y is downward matching 2D canvas overlay
  theta.y = -theta.y;

  // Evaluate gravitational deflection alpha(theta)
  vec2 alpha = calcDeflection(theta, uCluster0, uCluster0Angle);
  if (uClusterCount > 1) {
    alpha += calcDeflection(theta, uCluster1, uCluster1Angle);
  }
  vec2 beta = theta - alpha;

  // Subtle background starfield lensing around the cluster (micro-distortion)
  vec2 bgWarpUv = clamp(uv - alpha * 0.035, 0.002, 0.998);
  if (uHasBg > 0.5) {
    float screenAspect = uResolution.x / max(1.0, uResolution.y);
    float texAspect = 2.0;
    vec2 bUv = bgWarpUv;
    if (screenAspect > texAspect) {
      float scale = texAspect / screenAspect;
      bUv.y = (bUv.y - 0.5) * scale + 0.5;
    } else {
      float scale = screenAspect / texAspect;
      bUv.x = (bUv.x - 0.5) * scale + 0.5;
    }
    bg = texture(uBgTex, bUv).rgb * 0.85;
  }

  // Evaluate lensed distant source
  vec3 lensed = evalSource(beta, theta, uTime, uFocus);

  // Also show a very faint unlensed ghost cue at the true source position when misaligned
  // so students can spot the distant galaxy/star they are trying to magnify!
  float distTrue = length(theta - uSourcePos);
  float cueR = max(0.022, uSourceRadius * 1.15);
  float cueGlow = exp(-pow(distTrue / cueR, 2.0)) * (1.0 - uFocus * 0.85) * 0.32;
  vec3 cueCol = uSourceColor * cueGlow;

  // Subtle ambient golden cluster halo in WebGL for seamless integration with sprite
  vec3 clusterGlow = vec3(0.0);
  float d0 = length(theta - uCluster0.xy);
  clusterGlow += vec3(1.0, 0.72, 0.25) * exp(-d0 / (uCluster0.z * 0.75)) * 0.28;
  if (uClusterCount > 1) {
    float d1 = length(theta - uCluster1.xy);
    clusterGlow += vec3(1.0, 0.72, 0.25) * exp(-d1 / (uCluster1.z * 0.75)) * 0.28;
  }

  // Refraction sparkle flash on lock
  vec3 flashCol = vec3(0.55, 0.94, 1.0) * uFlash * (0.35 + length(lensed) * 0.45);

  vec3 color = bg + cueCol + lensed + clusterGlow + flashCol;

  // Gentle vignette to frame the observatory viewport
  float vig = 1.0 - 0.28 * dot(uv - 0.5, uv - 0.5);
  color *= vig;

  // Filmic soft clamp to preserve electric cyan & golden highlights
  color = color / (1.0 + color * 0.28);

  fragColor = vec4(color, 1.0);
}
`;

export class WebGLLensRenderer {
  private canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private bgTex: WebGLTexture | null = null;
  private hasBg = false;
  private contextLost = false;
  private uniforms: Record<string, WebGLUniformLocation | null> = {};

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.initGL();

    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.contextLost = true;
    });
    canvas.addEventListener('webglcontextrestored', () => {
      this.contextLost = false;
      this.initGL();
    });
  }

  private initGL(): void {
    const gl = this.canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      powerPreference: 'high-performance',
    });
    if (!gl) {
      this.gl = null;
      return;
    }
    this.gl = gl;

    const vs = this.compile(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = this.compile(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error('WebGL2 link error:', gl.getProgramInfoLog(prog));
      return;
    }
    this.program = prog;

    const names = [
      'uBgTex',
      'uHasBg',
      'uResolution',
      'uTime',
      'uClusterCount',
      'uCluster0',
      'uCluster0Angle',
      'uCluster1',
      'uCluster1Angle',
      'uSourcePos',
      'uSourceRadius',
      'uSourceColor',
      'uSourceKind',
      'uFocus',
      'uFlash',
    ];
    for (const n of names) {
      this.uniforms[n] = gl.getUniformLocation(prog, n);
    }
  }

  private compile(
    gl: WebGL2RenderingContext,
    type: number,
    src: string
  ): WebGLShader | null {
    const sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.error('Shader compile error:', gl.getShaderInfoLog(sh));
      return null;
    }
    return sh;
  }

  public setBackgroundImage(img: HTMLImageElement): void {
    const gl = this.gl;
    if (!gl) return;
    const tex = gl.createTexture();
    if (!tex) return;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.generateMipmap(gl.TEXTURE_2D);
    this.bgTex = tex;
    this.hasBg = true;
  }

  public resize(width: number, height: number, dpr: number): void {
    const w = Math.max(1, Math.floor(width * dpr));
    const h = Math.max(1, Math.floor(height * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    if (this.gl) {
      this.gl.viewport(0, 0, w, h);
    }
  }

  public render(
    time: number,
    clusters: ClusterConfig[],
    source: SourceConfig,
    focus: number,
    flash: number
  ): void {
    const gl = this.gl;
    if (!gl || !this.program || this.contextLost) return;

    gl.useProgram(this.program);
    gl.uniform2f(this.uniforms.uResolution, this.canvas.width, this.canvas.height);
    gl.uniform1f(this.uniforms.uTime, time);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.bgTex);
    gl.uniform1i(this.uniforms.uBgTex, 0);
    gl.uniform1f(this.uniforms.uHasBg, this.hasBg ? 1 : 0);

    const count = Math.min(2, clusters.length);
    gl.uniform1i(this.uniforms.uClusterCount, count);

    if (count > 0) {
      const c0 = clusters[0];
      gl.uniform4f(
        this.uniforms.uCluster0,
        c0.x,
        c0.y,
        massToEinsteinRadius(c0.mass),
        c0.ellipticity
      );
      gl.uniform1f(this.uniforms.uCluster0Angle, c0.angle);
    }
    if (count > 1) {
      const c1 = clusters[1];
      gl.uniform4f(
        this.uniforms.uCluster1,
        c1.x,
        c1.y,
        massToEinsteinRadius(c1.mass),
        c1.ellipticity
      );
      gl.uniform1f(this.uniforms.uCluster1Angle, c1.angle);
    } else {
      gl.uniform4f(this.uniforms.uCluster1, 10, 10, 0.001, 0);
      gl.uniform1f(this.uniforms.uCluster1Angle, 0);
    }

    gl.uniform2f(this.uniforms.uSourcePos, source.x, source.y);
    gl.uniform1f(this.uniforms.uSourceRadius, source.radius);
    gl.uniform3f(
      this.uniforms.uSourceColor,
      source.color[0],
      source.color[1],
      source.color[2]
    );
    const kindMap: Record<SourceConfig['kind'], number> = {
      galaxy: 0,
      quasar: 1,
      ancient_star: 2,
      supernova: 3,
    };
    gl.uniform1i(this.uniforms.uSourceKind, kindMap[source.kind]);
    gl.uniform1f(this.uniforms.uFocus, focus);
    gl.uniform1f(this.uniforms.uFlash, flash);

    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
