// post.js
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";

const DreamPostShader = {
  uniforms: {
    tDiffuse: { value: null },
    time: { value: 0 },

    // Your requested vibe knobs
    saturation: { value: 2.4 },       // aggressive
    wb: { value: new THREE.Vector2(1.1, 0.9) }, // white balance skew (R,G) with B implied
    chromAb: { value: 0.014 },        // chromatic aberration strength
    noise: { value: 0.17 },           // chromatic noise
    channelMix: { value: 0.40 },      // mismatching color channels
    warp: { value: 0.24 },            // texture warp / UV wobble
    vignette: { value: 0.55 },        // atmosphere
    crush: { value: 0.20 }            // low micro-detail: crush highlights/shadows a bit
  },

  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,

  fragmentShader: /* glsl */ `
    varying vec2 vUv;
    uniform sampler2D tDiffuse;
    uniform float time;

    uniform float saturation;
    uniform vec2 wb;
    uniform float chromAb;
    uniform float noise;
    uniform float channelMix;
    uniform float warp;
    uniform float vignette;
    uniform float crush;

    // hash noise
    float hash(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 34.345);
      return fract(p.x * p.y);
    }

    vec3 sat(vec3 c, float s) {
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      return mix(vec3(l), c, s);
    }

    void main() {
      // UV warp (dreamy “texture warp”)
      vec2 uv = vUv;
      float w = warp;
      uv += vec2(
        sin(uv.y * 9.0 + time * 1.1) * 0.0025 * w,
        cos(uv.x * 7.0 + time * 0.9) * 0.0020 * w
      );
      uv += vec2(
        sin((uv.x + uv.y) * 14.0 + time * 0.6) * 0.0015 * w,
        cos((uv.x - uv.y) * 11.0 - time * 0.7) * 0.0012 * w
      );

      // chromatic aberration (per-channel uv offsets)
      vec2 ab = chromAb * vec2(1.0 / 700.0, 1.0 / 700.0) * (1.0 + 2.0 * w);
      vec2 dir = (uv - 0.5);
      vec2 off = dir * ab * 500.0;

      vec3 cR = texture2D(tDiffuse, uv + off).rgb;
      vec3 cG = texture2D(tDiffuse, uv).rgb;
      vec3 cB = texture2D(tDiffuse, uv - off).rgb;

      vec3 col = vec3(cR.r, cG.g, cB.b);

      // mismatching color channels (intentional “wrong” mixing)
      float m = channelMix;
      col = vec3(
        mix(col.r, col.g, 0.35 * m) + 0.05 * m,
        mix(col.g, col.b, 0.30 * m),
        mix(col.b, col.r, 0.25 * m) + 0.04 * m
      );

      // unnatural white balance (skew R/G vs B)
      col.r *= wb.x;
      col.g *= wb.y;
      col.b *= (2.0 - 0.5 * (wb.x + wb.y));

      // aggressive saturation
      col = sat(col, saturation);

      // chromatic noise (different noise per channel)
      float n = (hash(uv * (900.0 + time * 0.1)) - 0.5) * noise;
      col += vec3(n, n * 0.6, -n * 0.8);

      // low micro-detail feel: slight crush + soft “milky blacks”
      col = pow(max(col, 0.0), vec3(1.0 + crush * 0.6));
      col = mix(col, vec3(dot(col, vec3(0.333))), 0.05 + crush * 0.15);

      // vignette for atmosphere
      vec2 d = (uv - 0.5);
      float vig = smoothstep(0.85, 0.25, dot(d, d) * 1.6);
      col *= mix(1.0, vig, vignette);

      gl_FragColor = vec4(col, 1.0);
    }
  `
};

export function makePost(renderer, scene, camera) {
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));

  const pass = new ShaderPass(DreamPostShader);
  composer.addPass(pass);

  return {
    composer,
    pass,
    setThemePost(themePost) {
      pass.uniforms.saturation.value = themePost.sat;
      pass.uniforms.wb.value.set(themePost.wb[0], themePost.wb[1]);
      pass.uniforms.chromAb.value = themePost.ca;
      pass.uniforms.noise.value = themePost.noise;
      pass.uniforms.channelMix.value = themePost.channelMix;
      pass.uniforms.warp.value = themePost.warp;
    }
  };
}
