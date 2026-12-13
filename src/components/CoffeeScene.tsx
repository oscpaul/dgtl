import React, { useMemo, useEffect, useState, useRef } from "react";
import { AppState } from "react-native";
import { Canvas, useFrame } from "@react-three/fiber/native";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader";
import WelcomeText from "./WelcomeText";

const geo = require("../../assets/bakedGeometry.json");
const bakedTex = require("../../assets/bakedTexture.json");
const perlinTex = require("../../assets/perlinTexture.json");
const foxModel = require("../../assets/foxModel.json");
const foxTex = require("../../assets/foxTexture.json");

const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function decode(b64: string): Uint8Array {
  const lookup = new Uint8Array(128);
  for (let i = 0; i < 64; i++) lookup[B64.charCodeAt(i)] = i;
  let len = (b64.length * 3) / 4;
  if (b64.endsWith("==")) len -= 2;
  else if (b64.endsWith("=")) len -= 1;
  const out = new Uint8Array(len);
  let p = 0;
  for (let i = 0; i < b64.length; i += 4) {
    const a = lookup[b64.charCodeAt(i)];
    const b = lookup[b64.charCodeAt(i + 1)];
    const c = lookup[b64.charCodeAt(i + 2)];
    const d = lookup[b64.charCodeAt(i + 3)];
    if (p < len) out[p++] = (a << 2) | (b >> 4);
    if (p < len) out[p++] = ((b & 15) << 4) | (c >> 2);
    if (p < len) out[p++] = ((c & 3) << 6) | d;
  }
  return out;
}

function makeBakedTexture() {
  const rgb = decode(bakedTex.rgb);
  const n = bakedTex.w * bakedTex.h;
  const rgba = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    rgba[i * 4] = rgb[i * 3];
    rgba[i * 4 + 1] = rgb[i * 3 + 1];
    rgba[i * 4 + 2] = rgb[i * 3 + 2];
    rgba[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(rgba, bakedTex.w, bakedTex.h, THREE.RGBAFormat);
  t.minFilter = THREE.LinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

function makePerlinTexture() {
  const r = decode(perlinTex.r);
  const n = perlinTex.w * perlinTex.h;
  const rgba = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    rgba[i * 4] = r[i];
    rgba[i * 4 + 1] = r[i];
    rgba[i * 4 + 2] = r[i];
    rgba[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(rgba, perlinTex.w, perlinTex.h, THREE.RGBAFormat);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

const smokeVertex = /* glsl */ `
uniform float uTime;
uniform sampler2D uPerlinTexture;
varying vec2 vUv;
vec2 rotate2D(vec2 value, float angle) {
  float s = sin(angle);
  float c = cos(angle);
  return mat2(c, s, -s, c) * value;
}
void main() {
  vec3 newPosition = position;
  float twistPerlin = texture2D(uPerlinTexture, vec2(0.5, uv.y * 0.2 - uTime * 0.005)).r;
  newPosition.xz = rotate2D(newPosition.xz, twistPerlin * 10.0);
  vec2 windOffset = vec2(
    texture2D(uPerlinTexture, vec2(0.25, uTime * 0.01)).r - 0.5,
    texture2D(uPerlinTexture, vec2(0.75, uTime * 0.01)).r - 0.5
  );
  windOffset *= pow(uv.y, 2.0) * 10.0;
  newPosition.xz += windOffset;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(newPosition, 1.0);
  vUv = uv;
}
`;

const smokeFragment = /* glsl */ `
uniform float uTime;
uniform sampler2D uPerlinTexture;
varying vec2 vUv;
void main() {
  vec2 smokeUv = vUv;
  smokeUv.x *= 0.5;
  smokeUv.y *= 0.3;
  smokeUv.y -= uTime * 0.03;
  float smoke = texture2D(uPerlinTexture, smokeUv).r;
  smoke = smoothstep(0.4, 1.0, smoke);
  smoke *= smoothstep(0.0, 0.1, vUv.x);
  smoke *= smoothstep(1.0, 0.9, vUv.x);
  smoke *= smoothstep(0.0, 0.1, vUv.y);
  smoke *= smoothstep(1.0, 0.4, vUv.y);
  gl_FragColor = vec4(0.6, 0.3, 0.2, smoke);
}
`;

const cupVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;
const cupFragment = /* glsl */ `
uniform sampler2D uMap;
varying vec2 vUv;
void main() {
  gl_FragColor = vec4(texture2D(uMap, vUv).rgb, 1.0);
}
`;

function Cup() {
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(geo.position, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(geo.uv, 2));
    g.setIndex(geo.index);
    return g;
  }, []);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: cupVertex,
        fragmentShader: cupFragment,
        uniforms: { uMap: { value: makeBakedTexture() } },
        side: THREE.DoubleSide,
      }),
    []
  );
  return <mesh geometry={geometry} material={material} position={[0, 1.826, 0]} />;
}

function Smoke() {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1, 16, 64);
    g.translate(0, 0.5, 0);
    g.scale(1.5, 6, 1.5);
    return g;
  }, []);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: smokeVertex,
        fragmentShader: smokeFragment,
        uniforms: {
          uTime: { value: 0 },
          uPerlinTexture: { value: makePerlinTexture() },
        },
        side: THREE.DoubleSide,
        transparent: true,
        depthWrite: false,
      }),
    []
  );
  useFrame((s) => {
    material.uniforms.uTime.value = s.clock.elapsedTime;
  });
  return <mesh geometry={geometry} material={material} position={[0, 1.83, 0]} />;
}

function makeFoxTexture() {
  const rgb = decode(foxTex.rgb);
  const n = foxTex.w * foxTex.h;
  const rgba = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    rgba[i * 4] = rgb[i * 3];
    rgba[i * 4 + 1] = rgb[i * 3 + 1];
    rgba[i * 4 + 2] = rgb[i * 3 + 2];
    rgba[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(rgba, foxTex.w, foxTex.h, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.minFilter = THREE.LinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

const FOX_RADIUS = 2.6; // distance from the cup
const FOX_SPEED = 0.8; // radians per second
const FOX_SCALE = 0.012;

function Fox() {
  const group = useRef<THREE.Group>(null);
  const mixer = useRef<THREE.AnimationMixer | null>(null);
  const [fox, setFox] = useState<THREE.Object3D | null>(null);

  useEffect(() => {
    const nav: any = (globalThis as any).navigator;
    if (nav && !nav.userAgent) {
      try { nav.userAgent = "ReactNative"; } catch (e) {}
    }
    const bytes = decode(foxModel.glb);
    new GLTFLoader().parse(
      bytes.buffer as ArrayBuffer,
      "",
      (gltf) => {
        const tex = makeFoxTexture();
        gltf.scene.traverse((o: any) => {
          if (o.isMesh) {
            o.material = new THREE.MeshBasicMaterial({ map: tex });
            o.frustumCulled = false;
          }
        });
        const m = new THREE.AnimationMixer(gltf.scene);
        const clip = gltf.animations.find((a) => a.name === "Run") ?? gltf.animations[0];
        m.clipAction(clip).play();
        mixer.current = m;
        setFox(gltf.scene);
      },
      (e) => console.warn("fox load failed", e)
    );
  }, []);

  useFrame((s, dt) => {
    mixer.current?.update(dt);
    const g = group.current;
    if (!g) return;
    const a = s.clock.elapsedTime * FOX_SPEED;
    g.position.set(Math.sin(a) * FOX_RADIUS, 0, Math.cos(a) * FOX_RADIUS);
    g.rotation.y = Math.atan2(Math.cos(a), -Math.sin(a));
  });

  return (
    <group ref={group}>
      {fox && <primitive object={fox} scale={FOX_SCALE} />}
    </group>
  );
}
// slight sway around the cup
function CameraRig() {
  useFrame((s) => {
    const t = 0.6 + Math.sin(s.clock.elapsedTime * 0.3) * 0.25;
    const r = Math.hypot(9, 14);
    s.camera.position.set(Math.sin(t) * r, 11.5, Math.cos(t) * r);
    s.camera.lookAt(0, 3.2, 0);
  });
  return null;
}

export default function CoffeeScene() {
  const [active, setActive] = useState(AppState.currentState === "active");
  useEffect(() => {
    const sub = AppState.addEventListener("change", (st) => setActive(st === "active"));
    return () => sub.remove();
  }, []);
  return (
    <Canvas frameloop={active ? "always" : "never"} camera={{ fov: 25, near: 0.1, far: 100, position: [9, 11.5, 14] }}>
      <color attach="background" args={["#201919"]} />
      <CameraRig />
      <Cup />
      <Smoke />
      <Fox />
      <WelcomeText />
    </Canvas>
  );
}