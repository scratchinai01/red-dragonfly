import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { FoodModelKind } from '../types/redDragonfly';

export interface PlateFoodSpec {
  kind: FoodModelKind;
  label: string;
}

interface MealStage3DProps {
  foods: PlateFoodSpec[];
  aromaIds: string[];
  headline: string;
  subline: string;
  compact?: boolean;
}

const VESSEL_KINDS = new Set<FoodModelKind>(['soymilk', 'milk', 'soup', 'drink']);

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function makeCanvasTexture(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function disposeObjectTree(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const mat = mesh.material;
    if (!mat) return;
    const mats = Array.isArray(mat) ? mat : [mat];
    mats.forEach((m) => {
      const std = m as THREE.MeshStandardMaterial;
      if (std.map) std.map.dispose();
      if (std.bumpMap) std.bumpMap.dispose();
      m.dispose();
    });
  });
}

function buildPorcelainPlate(maxAniso: number): THREE.Group {
  const g = new THREE.Group();
  const V = (x: number, y: number) => new THREE.Vector2(x, y);
  const topCurve = new THREE.SplineCurve([
    V(0, 0.14),
    V(1.6, 0.14),
    V(2.35, 0.22),
    V(2.85, 0.42),
    V(3.25, 0.5),
  ]).getPoints(28);
  const lip = [V(3.32, 0.48), V(3.36, 0.42), V(3.28, 0.35)];
  const under = new THREE.SplineCurve([
    V(3.28, 0.35),
    V(2.6, 0.22),
    V(2.0, 0.08),
    V(1.85, 0.0),
    V(1.72, 0.0),
    V(1.65, 0.08),
    V(0, 0.08),
  ]).getPoints(16);

  const geo = new THREE.LatheGeometry([...topCurve, ...lip, ...under], 72);
  const ceramicTex = makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#FBF8F1';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 450; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(205,192,172,0.16)' : 'rgba(255,255,255,0.22)';
        ctx.beginPath();
        ctx.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    maxAniso
  );
  const plateMat = new THREE.MeshPhysicalMaterial({
    color: '#FBF7EE',
    map: ceramicTex,
    roughness: 0.24,
    metalness: 0.02,
    clearcoat: 0.6,
    clearcoatRoughness: 0.2,
  });
  const plateMesh = new THREE.Mesh(geo, plateMat);
  plateMesh.castShadow = true;
  plateMesh.receiveShadow = true;
  g.add(plateMesh);

  // Warm champagne-gold rim accent
  const goldRim = new THREE.Mesh(
    new THREE.TorusGeometry(3.24, 0.026, 8, 96),
    new THREE.MeshStandardMaterial({
      color: '#C9A25B',
      metalness: 0.65,
      roughness: 0.28,
    })
  );
  goldRim.rotation.x = Math.PI / 2;
  goldRim.position.y = 0.5;
  g.add(goldRim);

  return g;
}

function buildEggSubgroup(): THREE.Group {
  const g = new THREE.Group();
  const eggGeo = new THREE.SphereGeometry(0.28, 28, 22);
  eggGeo.scale(1, 1.32, 1);
  const eggMat = new THREE.MeshStandardMaterial({ color: '#9E6B40', roughness: 0.42 });
  const egg = new THREE.Mesh(eggGeo, eggMat);
  egg.rotation.z = 0.72;
  egg.position.set(-0.18, 0.28, 0);
  egg.castShadow = true;
  g.add(egg);

  const whiteHalf = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#F9F3E6', roughness: 0.38 })
  );
  whiteHalf.rotation.x = Math.PI;
  whiteHalf.position.set(0.26, 0.26, 0.08);
  g.add(whiteHalf);

  const yolk = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 18, 12),
    new THREE.MeshStandardMaterial({ color: '#E89B1E', roughness: 0.5 })
  );
  yolk.scale.y = 0.55;
  yolk.position.set(0.26, 0.27, 0.08);
  g.add(yolk);
  return g;
}

function buildTofuSubgroup(): THREE.Group {
  const g = new THREE.Group();
  const tofuMat = new THREE.MeshStandardMaterial({ color: '#F7EFE0', roughness: 0.72 });
  const glazeMat = new THREE.MeshStandardMaterial({ color: '#A96934', roughness: 0.3 });
  const coords = [
    [-0.28, 0.21, -0.14],
    [0.22, 0.21, -0.1],
    [-0.03, 0.21, 0.26],
  ];
  coords.forEach(([x, y, z], idx) => {
    const cube = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.38), tofuMat);
    cube.position.set(x, y, z);
    cube.rotation.y = idx * 0.25;
    cube.castShadow = true;
    cube.receiveShadow = true;
    g.add(cube);

    const glaze = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.04, 0.31), glazeMat);
    glaze.position.set(x, y + 0.19, z);
    glaze.rotation.y = idx * 0.25;
    g.add(glaze);
  });

  const scMat = new THREE.MeshStandardMaterial({ color: '#3F8F3D', roughness: 0.55 });
  for (let i = 0; i < 6; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.017, 6, 14), scMat);
    ring.rotation.x = Math.PI / 2 + (i % 2) * 0.2;
    ring.position.set((i - 2.5) * 0.09, 0.42, ((i % 3) - 1) * 0.11);
    g.add(ring);
  }
  return g;
}

function buildClearCupShell(radiusTop = 0.54, radiusBottom = 0.4, height = 0.68): THREE.Group {
  const cupGroup = new THREE.Group();
  const wallMat = new THREE.MeshPhysicalMaterial({
    color: '#EAF7FF',
    roughness: 0.15,
    metalness: 0.05,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const wall = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 32, 1, true),
    wallMat
  );
  wall.position.y = height / 2 + 0.02;
  wall.renderOrder = 3;
  cupGroup.add(wall);

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusBottom, radiusBottom * 0.96, 0.05, 32),
    new THREE.MeshStandardMaterial({ color: '#DCEEF8', roughness: 0.35 })
  );
  base.position.y = 0.025;
  cupGroup.add(base);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(radiusTop, 0.022, 8, 32),
    new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.25 })
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = height + 0.02;
  cupGroup.add(rim);

  return cupGroup;
}

function buildFoodItemMesh(kind: FoodModelKind, maxAniso: number): THREE.Group {
  const g = new THREE.Group();

  switch (kind) {
    case 'chicken': {
      // Sliced tender sous-vide herb chicken breast (3-piece composite group)
      const tex = makeCanvasTexture(
        256,
        256,
        (c, w, h) => {
          c.fillStyle = '#E8BE9E';
          c.fillRect(0, 0, w, h);
          c.strokeStyle = 'rgba(255,240,226,0.7)';
          c.lineWidth = 4;
          for (let i = -4; i < 12; i++) {
            c.beginPath();
            c.moveTo(i * 26, 0);
            c.bezierCurveTo(i * 26 + 24, 80, i * 26 - 12, 170, i * 26 + 32, 256);
            c.stroke();
          }
          c.fillStyle = '#3F6A34';
          for (let i = 0; i < 60; i++) {
            c.fillRect(Math.random() * w, Math.random() * h, 4, 2);
          }
        },
        maxAniso
      );
      const shape = new THREE.Shape();
      shape.moveTo(0, -0.45);
      shape.bezierCurveTo(0.6, -0.45, 0.72, 0.08, 0.48, 0.38);
      shape.bezierCurveTo(0.25, 0.62, -0.1, 0.56, -0.32, 0.34);
      shape.bezierCurveTo(-0.56, 0.04, -0.48, -0.42, 0, -0.45);

      const sliceGeo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.16,
        bevelEnabled: true,
        bevelThickness: 0.05,
        bevelSize: 0.04,
        bevelSegments: 3,
      });
      const sliceMat = [
        new THREE.MeshStandardMaterial({ color: '#FFFFFF', map: tex, roughness: 0.62 }),
        new THREE.MeshStandardMaterial({ color: '#D49E72', roughness: 0.55 }),
      ];
      for (let i = 0; i < 3; i++) {
        const m = new THREE.Mesh(sliceGeo, sliceMat);
        m.rotation.x = -Math.PI / 2 + 0.25;
        m.rotation.z = -0.18 + i * 0.12;
        m.position.set((i - 1) * 0.34, 0.16 + i * 0.04, (i - 1) * 0.08);
        m.castShadow = true;
        m.receiveShadow = true;
        g.add(m);
      }
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.022, 0.85, 8),
        new THREE.MeshStandardMaterial({ color: '#3E6B2E', roughness: 0.75 })
      );
      stem.rotation.z = Math.PI / 2 - 0.18;
      stem.position.set(0.05, 0.38, 0.1);
      g.add(stem);
      break;
    }

    case 'salmon': {
      // Seared coral-orange salmon fillet with marbled white fat stripes & lemon slice
      const salmonTex = makeCanvasTexture(
        256,
        256,
        (c, w, h) => {
          c.fillStyle = '#EB784A';
          c.fillRect(0, 0, w, h);
          c.strokeStyle = 'rgba(255,228,205,0.85)';
          c.lineWidth = 7;
          for (let x = -40; x < w + 60; x += 28) {
            c.beginPath();
            c.moveTo(x, 0);
            c.bezierCurveTo(x + 18, h * 0.35, x - 14, h * 0.7, x + 16, h);
            c.stroke();
          }
          // Subtle grill marks
          c.strokeStyle = 'rgba(130,52,22,0.28)';
          c.lineWidth = 6;
          for (let y = 30; y < h; y += 68) {
            c.beginPath();
            c.moveTo(0, y);
            c.lineTo(w, y + 22);
            c.stroke();
          }
        },
        maxAniso
      );
      const shape = new THREE.Shape();
      shape.moveTo(-0.62, -0.34);
      shape.lineTo(0.56, -0.26);
      shape.quadraticCurveTo(0.7, 0.02, 0.52, 0.3);
      shape.lineTo(-0.58, 0.36);
      shape.quadraticCurveTo(-0.74, 0.02, -0.62, -0.34);

      const filletGeo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.26,
        bevelEnabled: true,
        bevelThickness: 0.05,
        bevelSize: 0.04,
        bevelSegments: 3,
      });
      const filletMat = [
        new THREE.MeshStandardMaterial({ color: '#FFFFFF', map: salmonTex, roughness: 0.42 }),
        new THREE.MeshStandardMaterial({ color: '#B4532A', roughness: 0.6 }),
      ];
      const fillet = new THREE.Mesh(filletGeo, filletMat);
      fillet.rotation.x = -Math.PI / 2;
      fillet.position.set(0, 0.08, 0);
      fillet.castShadow = true;
      fillet.receiveShadow = true;
      g.add(fillet);

      // Fresh lemon wheel & herb accent
      const lemonOuter = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, 0.05, 20),
        new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.45 })
      );
      lemonOuter.position.set(0.32, 0.41, 0.14);
      lemonOuter.rotation.set(0.18, 0.2, -0.15);
      g.add(lemonOuter);

      const lemonInner = new THREE.Mesh(
        new THREE.CylinderGeometry(0.19, 0.19, 0.055, 20),
        new THREE.MeshStandardMaterial({ color: '#FEF08A', roughness: 0.35 })
      );
      lemonInner.position.copy(lemonOuter.position);
      lemonInner.rotation.copy(lemonOuter.rotation);
      g.add(lemonInner);
      break;
    }

    case 'cherry': {
      // Clear fresh fruit cup overflowing with glossy deep-red Chilean cherries & curved green stems
      g.add(buildClearCupShell(0.56, 0.42, 0.66));

      const cherryMat1 = new THREE.MeshPhysicalMaterial({
        color: '#9B111E',
        roughness: 0.14,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
      });
      const cherryMat2 = new THREE.MeshPhysicalMaterial({
        color: '#C81D25',
        roughness: 0.16,
        clearcoat: 1.0,
        clearcoatRoughness: 0.1,
      });
      const stemMat = new THREE.MeshStandardMaterial({ color: '#3E7A2E', roughness: 0.65 });
      const cherryGeo = new THREE.SphereGeometry(0.165, 20, 16);
      cherryGeo.scale(1.06, 0.92, 1.06);

      const cherryPositions: [number, number, number][] = [
        // Lower layer inside clear cup
        [-0.2, 0.2, -0.14],
        [0.2, 0.2, -0.12],
        [0.0, 0.2, 0.2],
        [-0.18, 0.2, 0.16],
        [0.2, 0.2, 0.16],
        // Middle layer
        [-0.24, 0.44, 0.02],
        [0.24, 0.44, -0.04],
        [0.0, 0.44, -0.22],
        [0.04, 0.44, 0.24],
        [0.0, 0.42, 0.0],
        // Top heaped cherries visible above rim
        [-0.2, 0.67, -0.12],
        [0.21, 0.68, -0.1],
        [-0.15, 0.68, 0.18],
        [0.18, 0.66, 0.16],
        [0.01, 0.78, 0.02],
      ];

      cherryPositions.forEach(([x, y, z], idx) => {
        const berry = new THREE.Mesh(cherryGeo, idx % 2 === 0 ? cherryMat1 : cherryMat2);
        berry.position.set(x, y, z);
        berry.castShadow = true;
        g.add(berry);

        // Add curved green cherry stems on top berries
        if (idx >= 10) {
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.016, 0.34, 6), stemMat);
          stem.position.set(x + 0.04, y + 0.22, z - 0.02);
          stem.rotation.set(0.25 - (idx % 3) * 0.2, idx * 0.7, -0.28 + (idx % 2) * 0.5);
          g.add(stem);
        }
      });

      // Small fresh green leaf accent on top
      const leaf = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 10, 8),
        new THREE.MeshStandardMaterial({ color: '#4B9B3A', roughness: 0.55 })
      );
      leaf.scale.set(1.5, 0.22, 0.75);
      leaf.position.set(0.12, 0.94, 0.02);
      leaf.rotation.set(0.3, 0.4, -0.25);
      g.add(leaf);
      break;
    }

    case 'grape': {
      // Clear fruit cup packed with glossy purple & green grapes
      g.add(buildClearCupShell(0.56, 0.42, 0.66));
      const purpleMat = new THREE.MeshPhysicalMaterial({
        color: '#5B2178',
        roughness: 0.22,
        clearcoat: 0.85,
      });
      const greenMat = new THREE.MeshPhysicalMaterial({
        color: '#7CB342',
        roughness: 0.24,
        clearcoat: 0.8,
      });
      const grapeGeo = new THREE.SphereGeometry(0.135, 16, 14);
      grapeGeo.scale(0.95, 1.18, 0.95);
      const pts: [number, number, number][] = [
        [-0.2, 0.22, -0.14],
        [0.2, 0.22, -0.14],
        [0.0, 0.22, 0.18],
        [-0.22, 0.45, 0.05],
        [0.22, 0.45, 0.04],
        [0.0, 0.45, -0.2],
        [0.02, 0.45, 0.18],
        [-0.2, 0.68, -0.1],
        [0.2, 0.68, -0.08],
        [-0.14, 0.69, 0.16],
        [0.16, 0.67, 0.15],
        [0.0, 0.8, 0.0],
      ];
      pts.forEach(([x, y, z], i) => {
        const m = new THREE.Mesh(grapeGeo, i % 3 === 0 ? greenMat : purpleMat);
        m.position.set(x, y, z);
        m.rotation.z = (i % 2 ? 1 : -1) * 0.25;
        m.castShadow = true;
        g.add(m);
      });
      break;
    }

    case 'fruit_cup': {
      // Colorful fresh-cut fruit cup: pineapple chunks, kiwi, watermelon/apple cubes & berries
      g.add(buildClearCupShell(0.58, 0.44, 0.66));
      const pineappleMat = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.35 });
      const kiwiMat = new THREE.MeshStandardMaterial({ color: '#65A30D', roughness: 0.4 });
      const melonMat = new THREE.MeshStandardMaterial({ color: '#EF4444', roughness: 0.32 });
      const mangoMat = new THREE.MeshStandardMaterial({ color: '#FB923C', roughness: 0.35 });
      const mats = [pineappleMat, kiwiMat, melonMat, mangoMat];

      const chunks: [number, number, number][] = [
        [-0.2, 0.22, -0.14],
        [0.18, 0.22, -0.12],
        [-0.14, 0.22, 0.18],
        [0.18, 0.22, 0.16],
        [-0.22, 0.46, 0.0],
        [0.22, 0.46, 0.02],
        [0.0, 0.46, -0.2],
        [0.0, 0.46, 0.2],
        [-0.18, 0.68, -0.1],
        [0.18, 0.68, -0.08],
        [-0.12, 0.68, 0.16],
        [0.16, 0.68, 0.16],
        [0.0, 0.82, 0.02],
      ];
      chunks.forEach(([x, y, z], i) => {
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.22), mats[i % mats.length]);
        box.position.set(x, y, z);
        box.rotation.set(i * 0.4, i * 0.7, i * 0.25);
        box.castShadow = true;
        g.add(box);
      });
      break;
    }

    case 'apple': {
      // Crisp red-skinned apple wedges standing upright with vivid crimson skin facing outward
      const skinMat = new THREE.MeshPhysicalMaterial({
        color: '#C8232C',
        roughness: 0.22,
        clearcoat: 0.8,
      });
      const fleshMat = new THREE.MeshStandardMaterial({ color: '#FFF4D6', roughness: 0.5 });

      for (let i = 0; i < 4; i++) {
        const wedge = new THREE.Group();
        const outer = new THREE.Mesh(
          new THREE.CylinderGeometry(0.36, 0.36, 0.16, 18, 1, false, 0, Math.PI * 0.85),
          skinMat
        );
        const inner = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.32, 0.17, 18, 1, false, 0, Math.PI * 0.85),
          fleshMat
        );
        wedge.add(outer, inner);
        const angle = (i / 4) * Math.PI * 2 + 0.3;
        wedge.position.set(Math.cos(angle) * 0.26, 0.26, Math.sin(angle) * 0.26);
        wedge.rotation.set(Math.PI / 2 - 0.35, angle, 0.2);
        wedge.castShadow = true;
        g.add(wedge);
      }
      break;
    }

    case 'bamboo': {
      // Tender Taiwanese green bamboo shoot wedges (綠竹筍) with ivory flesh + green outer husk
      const fleshMat = new THREE.MeshStandardMaterial({ color: '#F5E7BE', roughness: 0.48 });
      const huskMat = new THREE.MeshStandardMaterial({ color: '#5D8F3F', roughness: 0.72 });
      const tipMat = new THREE.MeshStandardMaterial({ color: '#83B354', roughness: 0.65 });

      const shoots: [number, number, number, number][] = [
        [-0.28, 0.18, -0.08, 0.35],
        [0.14, 0.22, 0.12, -0.45],
        [-0.04, 0.34, -0.18, 1.1],
      ];
      shoots.forEach(([x, y, z, ry]) => {
        const sub = new THREE.Group();
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.88, 14), fleshMat);
        cone.rotation.z = Math.PI / 2 - 0.15;
        cone.castShadow = true;
        sub.add(cone);

        // Bamboo segment rings
        for (let r = 0; r < 3; r++) {
          const seg = new THREE.Mesh(
            new THREE.TorusGeometry(0.19 - r * 0.045, 0.015, 6, 14),
            new THREE.MeshStandardMaterial({ color: '#D8C289', roughness: 0.6 })
          );
          seg.rotation.y = Math.PI / 2;
          seg.position.set(-0.2 + r * 0.2, 0.02, 0);
          sub.add(seg);
        }

        // Fresh green husk base & leaf tip
        const husk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.26, 0.34, 14, 1, false, 0, Math.PI * 1.25),
          huskMat
        );
        husk.rotation.z = Math.PI / 2 - 0.15;
        husk.position.set(-0.26, -0.02, 0);
        sub.add(husk);

        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 10), tipMat);
        tip.rotation.z = Math.PI / 2 - 0.15;
        tip.position.set(0.46, 0.06, 0);
        sub.add(tip);

        sub.position.set(x, y, z);
        sub.rotation.y = ry;
        g.add(sub);
      });
      break;
    }

    case 'salad': {
      // Fresh green salad bowl with ruffled lettuce, cherry tomatoes, golden corn & carrot ribbons
      const bowl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.46, 0.44, 32),
        new THREE.MeshStandardMaterial({ color: '#C99E6B', roughness: 0.78 })
      );
      bowl.position.y = 0.22;
      bowl.castShadow = true;
      g.add(bowl);

      const leaf1 = new THREE.MeshStandardMaterial({ color: '#4E9A3A', roughness: 0.78 });
      const leaf2 = new THREE.MeshStandardMaterial({ color: '#78BC4E', roughness: 0.74 });
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const r = i < 3 ? 0.14 : 0.34;
        const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 1), i % 2 ? leaf1 : leaf2);
        m.scale.set(1.2, 0.55, 1.0);
        m.position.set(Math.cos(a) * r, 0.48 + (i % 3) * 0.05, Math.sin(a) * r);
        m.rotation.set(i * 0.4, a, i * 0.2);
        m.castShadow = true;
        g.add(m);
      }

      // Bright red cherry tomatoes
      const tomMat = new THREE.MeshPhysicalMaterial({ color: '#E03124', roughness: 0.18, clearcoat: 0.9 });
      [
        [-0.22, 0.62, 0.12],
        [0.24, 0.64, -0.08],
        [0.02, 0.68, 0.22],
      ].forEach(([x, y, z]) => {
        const tom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), tomMat);
        tom.position.set(x, y, z);
        g.add(tom);
      });

      // Sweet golden corn kernels
      const cornMat = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.45 });
      for (let i = 0; i < 8; i++) {
        const k = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), cornMat);
        k.position.set(-0.2 + (i % 4) * 0.13, 0.62, -0.18 + Math.floor(i / 4) * 0.24);
        g.add(k);
      }
      break;
    }

    case 'onigiri': {
      // Classic triangular Taiwanese convenience-store rice ball (御飯糰) with toasted nori wrap
      const tri = new THREE.Shape();
      tri.moveTo(0, 0.52);
      tri.quadraticCurveTo(0.46, 0.42, 0.52, -0.34);
      tri.quadraticCurveTo(0.42, -0.46, 0, -0.46);
      tri.quadraticCurveTo(-0.42, -0.46, -0.52, -0.34);
      tri.quadraticCurveTo(-0.46, 0.42, 0, 0.52);

      const riceGeo = new THREE.ExtrudeGeometry(tri, {
        depth: 0.28,
        bevelEnabled: true,
        bevelThickness: 0.07,
        bevelSize: 0.06,
        bevelSegments: 4,
      });
      riceGeo.center();
      const riceMesh = new THREE.Mesh(
        riceGeo,
        new THREE.MeshStandardMaterial({ color: '#FAF8F2', roughness: 0.85 })
      );
      riceMesh.position.set(0, 0.48, 0);
      riceMesh.rotation.y = 0.22;
      riceMesh.castShadow = true;
      g.add(riceMesh);

      // Dark toasted nori seaweed wrap around lower half
      const noriMat = new THREE.MeshStandardMaterial({ color: '#1F3124', roughness: 0.88 });
      const nori = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.48, 0.44), noriMat);
      nori.position.set(0, 0.26, 0);
      nori.rotation.y = 0.22;
      g.add(nori);

      // Peek of salmon/tuna filling on top peak
      const filling = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 12, 10),
        new THREE.MeshStandardMaterial({ color: '#EA7A4E', roughness: 0.55 })
      );
      filling.scale.set(1.1, 0.7, 0.9);
      filling.position.set(0, 0.94, 0.02);
      g.add(filling);
      break;
    }

    case 'sandwich': {
      // Stacked triangular convenience-store sandwich halves with lettuce, tomato, egg & ham layers
      const tri = new THREE.Shape();
      tri.moveTo(-0.56, -0.38);
      tri.lineTo(0.56, -0.38);
      tri.lineTo(-0.56, 0.52);
      tri.closePath();

      const buildHalf = (ox: number, oz: number, ry: number) => {
        const sub = new THREE.Group();
        const breadMat = new THREE.MeshStandardMaterial({ color: '#FAF0D7', roughness: 0.85 });
        const crustMat = new THREE.MeshStandardMaterial({ color: '#C68642', roughness: 0.78 });
        const sliceGeo = new THREE.ExtrudeGeometry(tri, {
          depth: 0.12,
          bevelEnabled: true,
          bevelThickness: 0.02,
          bevelSize: 0.02,
          bevelSegments: 2,
        });
        const b1 = new THREE.Mesh(sliceGeo, [breadMat, crustMat]);
        b1.position.z = -0.22;
        b1.castShadow = true;
        sub.add(b1);

        const b2 = new THREE.Mesh(sliceGeo, [breadMat, crustMat]);
        b2.position.z = 0.1;
        b2.castShadow = true;
        sub.add(b2);

        // Filling layers: lettuce, tomato, egg salad
        const fillGeo = new THREE.ExtrudeGeometry(tri, { depth: 0.06, bevelEnabled: false });
        const lettuce = new THREE.Mesh(
          fillGeo,
          new THREE.MeshStandardMaterial({ color: '#4E9A3A', roughness: 0.75 })
        );
        lettuce.position.z = -0.09;
        sub.add(lettuce);

        const tomato = new THREE.Mesh(
          fillGeo,
          new THREE.MeshStandardMaterial({ color: '#E03E2D', roughness: 0.4 })
        );
        tomato.position.z = -0.02;
        sub.add(tomato);

        const eggLayer = new THREE.Mesh(
          fillGeo,
          new THREE.MeshStandardMaterial({ color: '#F6C945', roughness: 0.55 })
        );
        eggLayer.position.z = 0.04;
        sub.add(eggLayer);

        sub.position.set(ox, 0.42, oz);
        sub.rotation.y = ry;
        g.add(sub);
      };

      buildHalf(-0.18, -0.08, 0.35);
      buildHalf(0.24, 0.16, 0.55);
      break;
    }

    case 'noodles': {
      // Ceramic bowl with golden wavy noodles, rich sauce, green herbs & egg half
      const bowl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.76, 0.48, 0.46, 36),
        new THREE.MeshStandardMaterial({ color: '#3F4B56', roughness: 0.35 })
      );
      bowl.position.y = 0.23;
      bowl.castShadow = true;
      g.add(bowl);

      const noodleMat = new THREE.MeshStandardMaterial({ color: '#F4CF74', roughness: 0.55 });
      for (let i = 0; i < 5; i++) {
        const coil = new THREE.Mesh(
          new THREE.TorusGeometry(0.5 - i * 0.08, 0.055, 8, 26),
          noodleMat
        );
        coil.rotation.x = Math.PI / 2 + (i % 2 ? 0.08 : -0.08);
        coil.position.set((i % 2 ? 1 : -1) * 0.03, 0.46 + i * 0.045, 0);
        g.add(coil);
      }

      // Savory tomato/sesame sauce drizzle + green herb garnish
      const sauce = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.36, 0.04, 20),
        new THREE.MeshStandardMaterial({ color: '#C84B28', roughness: 0.3 })
      );
      sauce.position.set(0, 0.67, 0);
      g.add(sauce);

      const herbMat = new THREE.MeshStandardMaterial({ color: '#3F8E3B', roughness: 0.6 });
      for (let i = 0; i < 6; i++) {
        const h = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.025, 0.04), herbMat);
        h.position.set(Math.cos(i * 1.1) * 0.22, 0.71, Math.sin(i * 1.1) * 0.22);
        h.rotation.y = i * 0.9;
        g.add(h);
      }
      break;
    }

    case 'bento': {
      // Taiwanese healthy bento tray (健康餐盒) with rice, protein, green broccoli & egg
      const tray = new THREE.Mesh(
        new THREE.BoxGeometry(1.26, 0.26, 0.94),
        new THREE.MeshStandardMaterial({ color: '#3B3530', roughness: 0.45 })
      );
      tray.position.y = 0.13;
      tray.castShadow = true;
      g.add(tray);

      // Fluffy rice compartment
      const rice = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.18, 0.78),
        new THREE.MeshStandardMaterial({ color: '#FAF8F0', roughness: 0.88 })
      );
      rice.position.set(-0.29, 0.24, 0);
      g.add(rice);

      // Braised protein compartment
      const meat = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.16, 0.36),
        new THREE.MeshStandardMaterial({ color: '#C57B48', roughness: 0.55 })
      );
      meat.position.set(0.28, 0.25, -0.2);
      g.add(meat);

      // Fresh broccoli side
      const vegMat = new THREE.MeshStandardMaterial({ color: '#3D843B', roughness: 0.8 });
      for (let i = 0; i < 3; i++) {
        const flo = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 1), vegMat);
        flo.position.set(0.16 + i * 0.14, 0.3, 0.22);
        g.add(flo);
      }

      // Golden tamagoyaki/egg slice
      const egg = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.14, 0.24),
        new THREE.MeshStandardMaterial({ color: '#F2BC38', roughness: 0.5 })
      );
      egg.position.set(-0.28, 0.36, 0.15);
      g.add(egg);
      break;
    }

    case 'tofu': {
      g.add(buildTofuSubgroup());
      break;
    }

    case 'tofu_egg': {
      // Composite dish showing BOTH silky braised tofu cubes AND tea egg + halved egg!
      const tofu = buildTofuSubgroup();
      tofu.scale.setScalar(0.84);
      tofu.position.set(-0.34, 0, 0.04);
      g.add(tofu);

      const egg = buildEggSubgroup();
      egg.scale.setScalar(0.88);
      egg.position.set(0.42, 0, -0.04);
      g.add(egg);
      break;
    }

    case 'egg': {
      g.add(buildEggSubgroup());
      break;
    }

    case 'sweetpotato': {
      // Golden roasted sweet potato (tapered maroon skin + glowing golden flesh cross-section)
      const skinGeo = new THREE.SphereGeometry(0.42, 32, 22);
      const pos = skinGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i) * 1.95;
        const y = pos.getY(i);
        const z = pos.getZ(i);
        const nx = x / 0.84;
        const taper = Math.max(0.25, 1 - 0.56 * nx * nx);
        pos.setXYZ(i, x, y * taper * 0.85, z * taper * 0.92);
      }
      skinGeo.computeVertexNormals();
      const skin = new THREE.Mesh(
        skinGeo,
        new THREE.MeshStandardMaterial({ color: '#8F363D', roughness: 0.88 })
      );
      skin.position.set(0, 0.34, 0);
      skin.rotation.y = 0.3;
      skin.castShadow = true;
      g.add(skin);

      const flesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.32, 0.32, 24),
        new THREE.MeshStandardMaterial({ color: '#F4AE2F', roughness: 0.65 })
      );
      flesh.rotation.z = Math.PI / 2 - 0.12;
      flesh.position.set(0.26, 0.38, 0.12);
      g.add(flesh);
      break;
    }

    case 'broccoli': {
      // Composite broccoli florets + edamame pods
      const stemMat = new THREE.MeshStandardMaterial({ color: '#94BC63', roughness: 0.72 });
      const flo1 = new THREE.MeshStandardMaterial({ color: '#2E7031', roughness: 0.85 });
      const flo2 = new THREE.MeshStandardMaterial({ color: '#408A3F', roughness: 0.82 });

      const buildOne = (ox: number, oz: number, rot: number, sc: number) => {
        const sub = new THREE.Group();
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 0.45, 10), stemMat);
        stem.position.y = 0.22;
        sub.add(stem);
        const clusters = [
          [0, 0.55, 0, 0.22],
          [0.18, 0.46, 0.1, 0.16],
          [-0.18, 0.47, 0.08, 0.16],
          [0.04, 0.45, -0.18, 0.17],
          [-0.08, 0.44, 0.18, 0.15],
        ];
        clusters.forEach(([x, y, z, r], i) => {
          const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), i % 2 ? flo1 : flo2);
          b.position.set(x, y, z);
          b.castShadow = true;
          sub.add(b);
        });
        sub.position.set(ox, 0.02, oz);
        sub.rotation.set(0.32, rot, 0.2);
        sub.scale.setScalar(sc);
        g.add(sub);
      };
      buildOne(-0.24, -0.05, 0.2, 1.0);
      buildOne(0.24, 0.12, 2.4, 0.92);
      buildOne(0.02, -0.26, 4.1, 0.85);
      break;
    }

    case 'carrot': {
      const matC = new THREE.MeshStandardMaterial({ color: '#E87722', roughness: 0.55 });
      for (let i = 0; i < 3; i++) {
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.14, 20), matC);
        disc.position.set((i - 1) * 0.28, 0.12 + i * 0.05, (i % 2) * 0.14);
        disc.rotation.z = 0.18 * (i - 1);
        disc.castShadow = true;
        g.add(disc);
      }
      break;
    }

    case 'almond': {
      // Roasted almonds scattered in a small ceramic ramekin
      const dish = new THREE.Mesh(
        new THREE.CylinderGeometry(0.48, 0.36, 0.2, 24),
        new THREE.MeshStandardMaterial({ color: '#EAE1D3', roughness: 0.35 })
      );
      dish.position.y = 0.1;
      g.add(dish);

      const nutMat = new THREE.MeshStandardMaterial({ color: '#8D5524', roughness: 0.68 });
      const nutGeo = new THREE.SphereGeometry(0.11, 12, 10);
      nutGeo.scale(1.6, 0.55, 0.85);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const r = i === 0 ? 0 : 0.22;
        const nut = new THREE.Mesh(nutGeo, nutMat);
        nut.position.set(Math.cos(a) * r, 0.23 + (i % 2) * 0.04, Math.sin(a) * r);
        nut.rotation.set(0.2, a + 0.5, 0.15);
        g.add(nut);
      }
      break;
    }

    case 'dessert': {
      // Creamy caramel custard pudding / yogurt parfait cup
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.54, 0.48, 32),
        new THREE.MeshPhysicalMaterial({ color: '#FCE59A', roughness: 0.22, clearcoat: 0.7 })
      );
      body.position.y = 0.24;
      body.castShadow = true;
      g.add(body);

      const caramel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.43, 0.45, 0.12, 32),
        new THREE.MeshPhysicalMaterial({ color: '#7C3510', roughness: 0.14, clearcoat: 1.0 })
      );
      caramel.position.y = 0.49;
      g.add(caramel);

      const berry = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 14, 12),
        new THREE.MeshPhysicalMaterial({ color: '#C81D25', roughness: 0.18, clearcoat: 0.9 })
      );
      berry.position.set(0, 0.61, 0);
      g.add(berry);
      break;
    }

    case 'soup': {
      // Warm kraft/ceramic soup bowl with golden broth, shiitake slices & scallions
      const bowlProfile = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.55, 0),
        new THREE.Vector2(0.68, 0.14),
        new THREE.Vector2(0.86, 0.56),
        new THREE.Vector2(0.92, 0.88),
        new THREE.Vector2(0.84, 0.88),
        new THREE.Vector2(0.76, 0.52),
        new THREE.Vector2(0.56, 0.14),
        new THREE.Vector2(0, 0.12),
      ];
      const bowl = new THREE.Mesh(
        new THREE.LatheGeometry(bowlProfile, 48),
        new THREE.MeshStandardMaterial({ color: '#C99B6B', roughness: 0.72, side: THREE.DoubleSide })
      );
      bowl.castShadow = true;
      bowl.receiveShadow = true;
      g.add(bowl);

      const broth = new THREE.Mesh(
        new THREE.CircleGeometry(0.8, 36),
        new THREE.MeshPhysicalMaterial({
          color: '#D49A3A',
          roughness: 0.14,
          clearcoat: 0.9,
          clearcoatRoughness: 0.1,
        })
      );
      broth.rotation.x = -Math.PI / 2;
      broth.position.y = 0.74;
      g.add(broth);

      const capMat = new THREE.MeshStandardMaterial({ color: '#6E472B', roughness: 0.65 });
      const gillMat = new THREE.MeshStandardMaterial({ color: '#E8D5B7', roughness: 0.78 });
      [
        [-0.28, 0.76, -0.15],
        [0.3, 0.76, 0.1],
        [-0.05, 0.76, 0.28],
      ].forEach(([x, y, z], idx) => {
        const mush = new THREE.Group();
        const cap = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
          capMat
        );
        cap.scale.y = 0.55;
        const gill = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.08, 0.05, 14), gillMat);
        gill.position.y = -0.02;
        mush.add(cap, gill);
        mush.position.set(x, y, z);
        mush.rotation.y = idx * 1.4;
        g.add(mush);
      });

      const scMat = new THREE.MeshStandardMaterial({ color: '#4C9A44', roughness: 0.55 });
      for (let i = 0; i < 8; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.016, 6, 12), scMat);
        ring.rotation.x = Math.PI / 2;
        const a = (i / 8) * Math.PI * 2;
        ring.position.set(Math.cos(a) * 0.16, 0.76, Math.sin(a) * 0.16);
        g.add(ring);
      }
      g.userData.hasSteam = true;
      break;
    }

    case 'drink': {
      // Cafe tumbler / iced tea beverage cup with sleeve & straw
      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.5, 0.38, 1.02, 32),
        new THREE.MeshPhysicalMaterial({ color: '#C67B39', roughness: 0.22, clearcoat: 0.7 })
      );
      cup.position.y = 0.52;
      cup.castShadow = true;
      g.add(cup);

      const sleeve = new THREE.Mesh(
        new THREE.CylinderGeometry(0.47, 0.43, 0.36, 32),
        new THREE.MeshStandardMaterial({ color: '#E8D5B8', roughness: 0.85 })
      );
      sleeve.position.y = 0.48;
      g.add(sleeve);

      const lid = new THREE.Mesh(
        new THREE.CylinderGeometry(0.53, 0.52, 0.09, 32),
        new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.3 })
      );
      lid.position.y = 1.05;
      g.add(lid);

      const straw = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.035, 0.42, 10),
        new THREE.MeshStandardMaterial({ color: '#2E6F40', roughness: 0.4 })
      );
      straw.position.set(0.1, 1.24, 0);
      straw.rotation.z = -0.15;
      g.add(straw);
      break;
    }

    case 'soymilk':
    case 'milk': {
      // Warm porcelain mug of unsweetened soy milk with wooden saucer
      const saucer = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.52, 0.08, 36),
        new THREE.MeshStandardMaterial({ color: '#8C6239', roughness: 0.68 })
      );
      saucer.position.y = 0.04;
      saucer.receiveShadow = true;
      g.add(saucer);

      const cupGeo = new THREE.CylinderGeometry(0.54, 0.44, 0.88, 36, 1, true);
      const cupMat = new THREE.MeshPhysicalMaterial({
        color: '#F5EFE4',
        roughness: 0.28,
        clearcoat: 0.5,
        side: THREE.DoubleSide,
      });
      const cup = new THREE.Mesh(cupGeo, cupMat);
      cup.position.y = 0.5;
      cup.castShadow = true;
      g.add(cup);

      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(0.54, 0.03, 10, 36),
        new THREE.MeshStandardMaterial({ color: '#D9C8B2', roughness: 0.4 })
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.94;
      g.add(rim);

      const liquid = new THREE.Mesh(
        new THREE.CircleGeometry(0.51, 32),
        new THREE.MeshPhysicalMaterial({
          color: kind === 'soymilk' ? '#F3E8D0' : '#FFFFFF',
          roughness: 0.18,
          clearcoat: 0.6,
        })
      );
      liquid.rotation.x = -Math.PI / 2;
      liquid.position.y = 0.82;
      g.add(liquid);

      const handle = new THREE.Mesh(
        new THREE.TorusGeometry(0.22, 0.045, 10, 24, Math.PI),
        cupMat
      );
      handle.rotation.z = -Math.PI / 2;
      handle.position.set(0.5, 0.52, 0);
      g.add(handle);
      g.userData.hasSteam = true;
      break;
    }

    case 'rice':
    case 'oats': {
      const bowlColor = kind === 'oats' ? '#B97E4B' : '#FFFFFF';
      const foodColor = kind === 'oats' ? '#E4CC99' : '#FAF8F0';
      const bowl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.44, 0.52, 36),
        new THREE.MeshStandardMaterial({ color: bowlColor, roughness: 0.35 })
      );
      bowl.position.y = 0.26;
      bowl.castShadow = true;
      g.add(bowl);

      const heap = new THREE.Mesh(
        new THREE.SphereGeometry(0.6, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: foodColor, roughness: 0.85 })
      );
      heap.scale.y = 0.55;
      heap.position.y = 0.48;
      g.add(heap);
      break;
    }

    default: {
      const fallback = new THREE.Mesh(
        new THREE.SphereGeometry(0.38, 24, 18),
        new THREE.MeshStandardMaterial({ color: '#D99B52', roughness: 0.6 })
      );
      fallback.position.y = 0.38;
      g.add(fallback);
    }
  }

  return g;
}

function buildAromaGarnishGroup(aromaIds: string[]): THREE.Group {
  const g = new THREE.Group();
  if (aromaIds.includes('ginger')) {
    const mat = new THREE.MeshStandardMaterial({ color: '#E8C568', roughness: 0.55 });
    for (let i = 0; i < 12; i++) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.036, 0.044), mat);
      const a = (i / 12) * Math.PI * 2;
      strip.position.set(Math.cos(a) * 1.15, 0.24, Math.sin(a) * 1.15);
      strip.rotation.y = a + 0.5;
      g.add(strip);
    }
  }
  if (aromaIds.includes('green_onion')) {
    const mat = new THREE.MeshStandardMaterial({ color: '#3F8E3B', roughness: 0.55 });
    for (let i = 0; i < 10; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.028, 6, 12), mat);
      ring.rotation.x = Math.PI / 2;
      const a = (i / 10) * Math.PI * 2 + 0.3;
      ring.position.set(Math.cos(a) * 1.48, 0.25, Math.sin(a) * 1.48);
      g.add(ring);
    }
  }
  if (aromaIds.includes('lemon')) {
    const peelMat = new THREE.MeshStandardMaterial({ color: '#EAB308', roughness: 0.5 });
    const pulpMat = new THREE.MeshStandardMaterial({ color: '#FEF08A', roughness: 0.35 });
    const wedge = new THREE.Group();
    const outer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.5, 0.2, 18, 1, false, 0, Math.PI),
      peelMat
    );
    const inner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.43, 0.43, 0.21, 18, 1, false, 0, Math.PI),
      pulpMat
    );
    wedge.add(outer, inner);
    wedge.rotation.set(0.35, 0.5, 0.2);
    wedge.position.set(0.08, 0.32, 2.02);
    g.add(wedge);
  }
  if (aromaIds.includes('white_sesame')) {
    const mat = new THREE.MeshStandardMaterial({ color: '#EFE2C3', roughness: 0.65 });
    const geo = new THREE.SphereGeometry(0.046, 8, 6);
    geo.scale(1.4, 0.6, 0.9);
    for (let i = 0; i < 22; i++) {
      const s = new THREE.Mesh(geo, mat);
      const r = 0.95 + (i % 5) * 0.3;
      const a = i * 1.15;
      s.position.set(Math.cos(a) * r, 0.25, Math.sin(a) * r);
      s.rotation.y = a;
      g.add(s);
    }
  }
  if (aromaIds.includes('mushroom')) {
    const capMat = new THREE.MeshStandardMaterial({ color: '#7A5033', roughness: 0.68 });
    for (let i = 0; i < 3; i++) {
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        capMat
      );
      cap.scale.y = 0.55;
      cap.position.set(-0.48 + i * 0.48, 0.26, -1.92 + (i % 2) * 0.16);
      g.add(cap);
    }
  }
  if (aromaIds.includes('kombu_bonito_stock')) {
    const kelpMat = new THREE.MeshStandardMaterial({ color: '#3F6356', roughness: 0.55 });
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.042, 0.34), kelpMat);
    leaf.position.set(1.98, 0.27, 0.12);
    leaf.rotation.y = 0.6;
    g.add(leaf);
  }
  return g;
}

export function MealStage3D({ foods, aromaIds, headline, subline, compact = false }: MealStage3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneGroupRef = useRef<THREE.Group | null>(null);
  const foodItemsGroupRef = useRef<THREE.Group | null>(null);
  const popScaleRef = useRef<number>(1);
  const steamParticlesRef = useRef<THREE.Mesh[]>([]);
  const maxAnisoRef = useRef<number>(4);
  const [contextLost, setContextLost] = useState(false);

  // Initialize Three.js renderer & studio rig once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 260);
    const initAspect = width / height;

    const scene = new THREE.Scene();
    const skyBgTex = makeCanvasTexture(
      64,
      512,
      (ctx, w, h) => {
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#38BDF8');
        grad.addColorStop(0.52, '#7DD3FC');
        grad.addColorStop(1, '#BAE6FD');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      },
      1
    );
    scene.background = skyBgTex;
    scene.fog = new THREE.Fog('#BAE6FD', 16, 34);

    // Widen FOV slightly on narrow portrait mobile so both plate and behind-plate drink/soup fit cleanly
    const camera = new THREE.PerspectiveCamera(initAspect < 0.95 ? 43 : 36, initAspect, 0.1, 100);
    camera.position.set(0, initAspect < 0.95 ? 7.4 : 6.4, initAspect < 0.95 ? 10.6 : 9.4);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    maxAnisoRef.current = renderer.capabilities.getMaxAnisotropy();

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Studio RoomEnvironment reflection map on every device
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    // Warm sunlit key + crisp sky-blue hemisphere fill + cool rim light
    const hemi = new THREE.HemisphereLight('#E6F7FF', '#6EC5F5', 1.05);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFF5E4', 1.55);
    keyLight.position.set(5.5, 9.5, 6.0);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -6.5;
    keyLight.shadow.camera.right = 6.5;
    keyLight.shadow.camera.top = 6.5;
    keyLight.shadow.camera.bottom = -6.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#BAE6FD', 0.78);
    rimLight.position.set(-6, 5, -5);
    scene.add(rimLight);

    // Bright sky-blue woven linen dining table + crisp contact shadow
    const tableTex = makeCanvasTexture(
      512,
      512,
      (ctx, w, h) => {
        ctx.fillStyle = '#8AD2FA';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 2;
        for (let y = 0; y < h; y += 16) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(30,115,175,0.12)';
        ctx.lineWidth = 1.5;
        for (let x = 0; x < w; x += 16) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, h);
          ctx.stroke();
        }
      },
      maxAnisoRef.current
    );
    tableTex.wrapS = tableTex.wrapT = THREE.RepeatWrapping;
    tableTex.repeat.set(4, 4);
    const table = new THREE.Mesh(
      new THREE.CylinderGeometry(12, 12, 0.3, 64),
      new THREE.MeshStandardMaterial({ map: tableTex, roughness: 0.84 })
    );
    table.position.y = -0.15;
    table.receiveShadow = true;
    scene.add(table);

    // Contact shadow plane directly under plate
    const shadowTex = makeCanvasTexture(256, 256, (ctx, w, h) => {
      const grad = ctx.createRadialGradient(w / 2, h / 2, w * 0.14, w / 2, h / 2, w * 0.48);
      grad.addColorStop(0, 'rgba(12,74,110,0.32)');
      grad.addColorStop(0.65, 'rgba(12,74,110,0.12)');
      grad.addColorStop(1, 'rgba(12,74,110,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    });
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(8.6, 8.6),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.015;
    scene.add(contactShadow);

    // Turntable group for plate + foods
    const turntable = new THREE.Group();
    scene.add(turntable);
    sceneGroupRef.current = turntable;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 5.8;
    controls.maxDistance = 15.5;
    controls.maxPolarAngle = Math.PI / 2 - 0.14;
    controls.target.set(0, 0.55, -0.45);
    controls.update();

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 260);
      const h = Math.max(container.clientHeight, 220);
      const aspect = w / h;
      camera.fov = aspect < 0.95 ? 43 : 36;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    let disposed = false;
    let frameId = 0;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !gl.fenceSync) {
        frameId = window.setTimeout(cb, 90);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 8);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 8);
    }

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.elapsedTime;
      turntable.rotation.y += dt * 0.14;

      // Smooth spring pop-in when newly chosen items appear
      if (foodItemsGroupRef.current && popScaleRef.current < 0.999) {
        popScaleRef.current = THREE.MathUtils.damp(popScaleRef.current, 1, 10, dt);
        foodItemsGroupRef.current.scale.setScalar(popScaleRef.current);
      }

      // Subtle rising steam animation over warm soups & soy milk
      const steams = steamParticlesRef.current;
      for (let i = 0; i < steams.length; i++) {
        const p = steams[i];
        const phase = (elapsed * 0.55 + i * 0.31) % 1;
        p.position.y = (p.userData.baseY as number) + phase * 1.15;
        p.position.x = (p.userData.baseX as number) + Math.sin(elapsed * 1.6 + i) * 0.12;
        const mat = p.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.sin(phase * Math.PI) * 0.46;
        const sc = 0.75 + phase * 0.9;
        p.scale.setScalar(sc);
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      ro.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      disposeObjectTree(scene);
      skyBgTex.dispose();
      envTarget.dispose();
      renderer.dispose();
      sceneGroupRef.current = null;
      foodItemsGroupRef.current = null;
      steamParticlesRef.current = [];
    };
  }, []);

  // Rebuild plate items whenever selected foods or aroma boosters change
  useEffect(() => {
    const turntable = sceneGroupRef.current;
    if (!turntable) return;

    while (turntable.children.length > 0) {
      const child = turntable.children[0];
      turntable.remove(child);
      disposeObjectTree(child);
    }
    steamParticlesRef.current = [];

    // Face newly chosen menu items forward cleanly with a gentle pop-in
    turntable.rotation.y = 0;
    const maxAniso = maxAnisoRef.current;
    const plate = buildPorcelainPlate(maxAniso);
    turntable.add(plate);

    const foodGroup = new THREE.Group();
    popScaleRef.current = 0.72;
    foodGroup.scale.setScalar(0.72);
    turntable.add(foodGroup);
    foodItemsGroupRef.current = foodGroup;

    // Split plate items vs side vessel items (soup bowl / warm soy milk mug / drinks)
    let onPlate = foods.filter((f) => !VESSEL_KINDS.has(f.kind));
    let vessels = foods.filter((f) => VESSEL_KINDS.has(f.kind));

    // If a combo consists only of soups/drinks (no solid plate item), present the primary bowl/cup right on the plate
    if (onPlate.length === 0 && vessels.length > 0) {
      const soupIdx = vessels.findIndex((v) => v.kind === 'soup');
      const heroIdx = soupIdx >= 0 ? soupIdx : 0;
      onPlate = [vessels[heroIdx]];
      vessels = vessels.filter((_, i) => i !== heroIdx);
    }

    const plateSlots: [number, number][] =
      onPlate.length === 1
        ? [[0, 0]]
        : onPlate.length === 2
        ? [
            [-1.18, 0.16],
            [1.18, -0.14],
          ]
        : [
            [-1.22, -0.58],
            [1.22, -0.5],
            [0.06, 1.15],
            [0.0, -1.35],
          ];

    const steamGeo = new THREE.SphereGeometry(0.17, 10, 8);
    const addSteamAbove = (mesh: THREE.Group, kind: FoodModelKind, x: number, baseOffsetY: number, z: number) => {
      if (!mesh.userData.hasSteam) return;
      const steamBaseY = baseOffsetY + (kind === 'soymilk' || kind === 'milk' ? 1.54 : 1.38);
      for (let s = 0; s < 4; s++) {
        const puff = new THREE.Mesh(
          steamGeo,
          new THREE.MeshBasicMaterial({
            color: '#FFFFFF',
            transparent: true,
            opacity: 0.38,
            depthWrite: false,
          })
        );
        puff.userData.baseX = x + (s - 1.5) * 0.15;
        puff.userData.baseY = steamBaseY;
        puff.position.set(puff.userData.baseX as number, steamBaseY, z);
        foodGroup.add(puff);
        steamParticlesRef.current.push(puff);
      }
    };

    // 150% larger food portions for vivid, appetizing senior readability
    const plateItemScale = onPlate.length === 1 ? 1.62 : onPlate.length === 2 ? 1.54 : 1.44;
    onPlate.forEach((item, idx) => {
      const mesh = buildFoodItemMesh(item.kind, maxAniso);
      const [x, z] = plateSlots[idx % plateSlots.length];
      mesh.position.set(x, 0.16, z);
      mesh.scale.setScalar(plateItemScale);
      foodGroup.add(mesh);
      addSteamAbove(mesh, item.kind, x, 0.16, z);
    });

    // Place side vessels cleanly behind the porcelain plate (zero rim overlap & centered for portrait mobile)
    const vesselSlots: [number, number][] =
      vessels.length === 1
        ? [[0.0, -4.85]]
        : [
            [2.35, -4.35],
            [-2.35, -4.35],
          ];
    vessels.forEach((item, idx) => {
      const mesh = buildFoodItemMesh(item.kind, maxAniso);
      const [x, z] = vesselSlots[idx % vesselSlots.length];
      mesh.position.set(x, 0.02, z);
      mesh.scale.setScalar(1.56);
      foodGroup.add(mesh);
      addSteamAbove(mesh, item.kind, x, 0.02, z);
    });

    // Add 3D natural aroma garnishes directly onto the porcelain plate (only in solar/taste modes)
    if (aromaIds.length > 0) {
      const garnish = buildAromaGarnishGroup(aromaIds);
      foodGroup.add(garnish);
    }
  }, [foods, aromaIds]);

  return (
    <div
      className={`flex w-full flex-col overflow-hidden rounded-2xl border border-[#7DD3FC] bg-[#7DD3FC] ${
        compact ? 'min-h-[300px]' : 'min-h-[320px] sm:min-h-[450px] lg:h-full lg:min-h-[520px]'
      }`}
    >
      <div className={`relative w-full flex-1 ${compact ? 'min-h-[210px]' : 'min-h-[220px] sm:min-h-[330px]'}`}>
        <div
          ref={mountRef}
          className="absolute inset-0 cursor-grab active:cursor-grabbing"
          role="img"
          aria-label={`3D 餐點預覽：${headline}`}
        />

        {contextLost && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#BAE6FD] p-6 text-center">
            <p className="text-lg font-bold text-[#1F1D1A]">3D 餐盤畫面重新整理中</p>
            <p className="mt-1 text-base text-[#575049]">您仍可於右側檢視完整的營養與餐點組合。</p>
          </div>
        )}
      </div>

      {/* Full-width horizontal banner caption below the 3D viewport */}
      <div className="mx-3 mb-3 flex flex-col gap-1.5 rounded-xl border border-[#D8CFC4] bg-[#FFFFFF]/95 px-4 py-3 shadow-sm">
        <p className="w-full break-words text-base font-bold leading-snug text-[#1F1D1A]">
          {headline}
        </p>
        <p className="w-full break-words text-sm leading-relaxed text-[#575049] tabular-nums">
          {subline}
        </p>
        {foods.length > 0 && (
          <p className="w-full break-words text-xs font-bold text-[#1F4E2C]">
            目前 3D 模型品項：{foods.map((f) => f.label).join(' ＋ ')}
          </p>
        )}
        <p className="w-full border-t border-[#EFE8DC] pt-1.5 text-xs font-medium text-[#575049]">
          手指或滑鼠拖曳可 360° 旋轉餐盤
        </p>
      </div>
    </div>
  );
}
