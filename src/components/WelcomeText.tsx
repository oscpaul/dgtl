import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber/native";
import * as THREE from "three";

// baked by bakeText.mjs, same idea as your bakedGeometry.json
const textGeo = require("../../assets/textGeometry.json");

// ---------------------------------------------------------------
// TWEAK THESE
// ---------------------------------------------------------------
const TEXT_Y = 6.4; // height above the table (the smoke tops out around 7.8)
const SWING = 0.35; // radians the sign swings left/right around the camera
const BOB = 0.12; // how far the whole sign floats up/down
const INTRO_STAGGER = 0.12; // seconds between each letter popping in
const LETTER_BOB = 0.08; // each letter's own up/down wobble
const LETTER_WOBBLE = 0.18; // each letter's own left/right twist (radians)
const SHINE_SPEED = 0.35; // speed of the white shine bar sweeping across
const COLOR_SPEED = 0.08; // speed the color gradient scrolls
// ---------------------------------------------------------------

const vertexShader = /* glsl */ `
uniform float uTime;
uniform float uStagger;
uniform float uBob;
uniform float uWobble;
attribute float aLetter;
attribute vec3 aCenter;
varying vec3 vNormal;
varying vec3 vView;
varying float vX;

vec3 rotateY(vec3 p, float a) {
  float s = sin(a);
  float c = cos(a);
  return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z);
}

float easeOutBack(float t) {
  float c1 = 1.70158;
  float c3 = c1 + 1.0;
  float u = t - 1.0;
  return 1.0 + c3 * u * u * u + c1 * u * u;
}

void main() {
  // each letter pops in one after another: spins a full turn while growing
  float p = clamp((uTime - aLetter * uStagger) / 0.9, 0.0, 1.0);
  float e = easeOutBack(p);

  float angle = (1.0 - p) * 6.2832 + sin(uTime * 1.2 + aLetter * 0.8) * uWobble * p;

  vec3 local = rotateY(position - aCenter, angle) * max(e, 0.0001);
  vec3 pos = aCenter + local;

  // rise up into place, then keep bobbing
  pos.y -= (1.0 - p) * 1.5;
  pos.y += sin(uTime * 1.6 + aLetter * 0.7) * uBob * p;

  vNormal = normalMatrix * rotateY(normal, angle);
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  vView = -mv.xyz;
  vX = pos.x;
  gl_Position = projectionMatrix * mv;
}
`;

const fragmentShader = /* glsl */ `
uniform float uTime;
uniform float uShine;
uniform float uColor;
varying vec3 vNormal;
varying vec3 vView;
varying float vX;

vec3 palette(float t) {
  return vec3(0.55) + vec3(0.45) * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67)));
}

void main() {
  vec3 n = normalize(vNormal);
  vec3 v = normalize(vView);
  if (dot(n, v) < 0.0) n = -n;

  vec3 light = normalize(vec3(0.5, 0.8, 0.6));
  float diff = max(dot(n, light), 0.0);
  float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);

  // scrolling color gradient, pulled toward gold so it fits the coffee scene
  vec3 base = mix(palette(vX * 0.12 + uTime * uColor), vec3(1.0, 0.78, 0.3), 0.45);

  // white shine bar that sweeps across the letters
  float s = fract(vX * 0.2 - uTime * uShine);
  float shine = smoothstep(0.08, 0.0, abs(s - 0.5));

  vec3 col = base * (0.3 + 0.8 * diff);
  col += rim * vec3(1.0, 0.9, 0.6) * 0.8;
  col += shine * 0.6;

  gl_FragColor = vec4(col, 1.0);
}
`;

export default function WelcomeText() {
  const group = useRef<THREE.Group>(null);
  const startTime = useRef<number | null>(null);

  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(textGeo.position, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(textGeo.normal, 3));
    g.setAttribute("aLetter", new THREE.Float32BufferAttribute(textGeo.letter, 1));
    g.setAttribute("aCenter", new THREE.Float32BufferAttribute(textGeo.center, 3));
    return g;
  }, []);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: {
          uTime: { value: 0 },
          uStagger: { value: INTRO_STAGGER },
          uBob: { value: LETTER_BOB },
          uWobble: { value: LETTER_WOBBLE },
          uShine: { value: SHINE_SPEED },
          uColor: { value: COLOR_SPEED },
        },
        side: THREE.DoubleSide,
      }),
    []
  );

  useFrame((s) => {
    // the intro starts when this component first draws, not when the canvas was created
    if (startTime.current === null) startTime.current = s.clock.elapsedTime;
    const t = s.clock.elapsedTime - startTime.current;
    material.uniforms.uTime.value = t;

    const g = group.current;
    if (!g) return;
    // face the camera, plus a slow swing so you can see the letters have depth
    const facing = Math.atan2(s.camera.position.x - g.position.x, s.camera.position.z - g.position.z);
    g.rotation.y = facing + Math.sin(t * 0.6) * SWING;
    g.position.y = TEXT_Y + Math.sin(t * 0.9) * BOB;
  });

  return (
    <group ref={group} position={[0, TEXT_Y, 0]}>
      <mesh geometry={geometry} material={material} frustumCulled={false} />
    </group>
  );
}
