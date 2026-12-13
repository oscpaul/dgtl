// Bakes 3D text into assets/textGeometry.json (same idea as your bakedGeometry.json).
//
// Run from your project root (needs `three` installed there):
//   node bakeText.mjs "Welcome" "Home"
//
// Each argument is one line of text. Output goes to ./assets/textGeometry.json
import fs from "fs";
import path from "path";
import * as THREE from "three";
import { FontLoader } from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";

const lines = process.argv.slice(2);
if (lines.length === 0) lines.push("Welcome", "Home");

// ---- tweak these ----
const TARGET_WIDTH = 3.6; // world width of the widest line (the screen is narrow, keep it small)
const LINE_HEIGHT = 1.25; // line spacing, in letter heights
const DEPTH = 0.4; // how thick the letters are
const FONT_FILE = "helvetiker_bold.typeface.json"; // put this file next to the script (see notes)
const OUT_FILE = "assets/textGeometry.json";

const font = new FontLoader().parse(JSON.parse(fs.readFileSync(FONT_FILE, "utf8")));
const unit = 1 / font.data.resolution;

function advance(ch) {
  const g = font.data.glyphs[ch] ?? font.data.glyphs["?"];
  return (g?.ha ?? 0.4 / unit) * unit;
}

// how wide is each line, so we can center it and scale the widest to TARGET_WIDTH
const widths = lines.map((l) => [...l].reduce((w, ch) => w + advance(ch), 0));
const k = TARGET_WIDTH / Math.max(...widths);

const position = [];
const normal = [];
const letter = [];
const center = [];
let letterIndex = 0;

lines.forEach((text, li) => {
  let x = -widths[li] / 2;
  const y = ((lines.length - 1) / 2 - li) * LINE_HEIGHT - 0.35;

  for (const ch of text) {
    if (ch !== " ") {
      const g = new TextGeometry(ch, {
        font,
        size: 1,
        depth: DEPTH, // newer three
        height: DEPTH, // older three
        curveSegments: 4,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.025,
        bevelSegments: 1,
      });
      g.translate(x, y, -DEPTH / 2);
      g.scale(k, k, k);

      g.computeBoundingBox();
      const c = new THREE.Vector3();
      g.boundingBox.getCenter(c);

      const pos = g.attributes.position;
      const nor = g.attributes.normal;
      for (let i = 0; i < pos.count; i++) {
        position.push(+pos.getX(i).toFixed(4), +pos.getY(i).toFixed(4), +pos.getZ(i).toFixed(4));
        normal.push(+nor.getX(i).toFixed(3), +nor.getY(i).toFixed(3), +nor.getZ(i).toFixed(3));
        letter.push(letterIndex);
        center.push(+c.x.toFixed(4), +c.y.toFixed(4), +c.z.toFixed(4));
      }
      letterIndex++;
    }
    x += advance(ch);
  }
});

fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
fs.writeFileSync(OUT_FILE, JSON.stringify({ position, normal, letter, center, letters: letterIndex }));
console.log(
  `baked ${letterIndex} letters, ${position.length / 3} vertices -> ${OUT_FILE} (${(
    fs.statSync(OUT_FILE).size / 1024
  ).toFixed(0)} KB)`
);
