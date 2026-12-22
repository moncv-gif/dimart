import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const container = document.getElementById('office-diorama');
const canvas = document.getElementById('office-canvas');

if (container && canvas) {
  let started = false;

  const init = () => {
    if (started) return;
    started = true;

    // =========================================================================
    // ESTADO INTERACTIVO
    // =========================================================================
    const state = {
      spotlightsOn: true,
      lightingMode: 0, // 0: Día, 1: Tarde cálida, 2: Estudio suave
      wireframe: false,
      cameraResetting: false,
      targetCamPos: new THREE.Vector3(13.2, 11.4, 13.2),
      targetLookAt: new THREE.Vector3(0.0, 1.55, 0.0),
      targetFrustum: 6.45
    };

    const lightingPresets = [
      {
        name: 'Día',
        bg: 0xe7e5e2,
        hemiSky: 0xffffff,
        hemiGround: 0xc8c2b8,
        hemiInt: 1.05,
        keyColor: 0xfffaf0,
        keyInt: 1.85,
        keyPos: [9.5, 16.5, 10.5],
        fillColor: 0xdbeafe,
        fillInt: 0.45
      },
      {
        name: 'Tarde',
        bg: 0xe6ddd2,
        hemiSky: 0xffe8cc,
        hemiGround: 0xb8a38e,
        hemiInt: 0.85,
        keyColor: 0xffb86c,
        keyInt: 1.75,
        keyPos: [-12.0, 10.5, 8.5],
        fillColor: 0xfde68a,
        fillInt: 0.35
      },
      {
        name: 'Estudio',
        bg: 0xdcdfe3,
        hemiSky: 0xf8fafc,
        hemiGround: 0x94a3b8,
        hemiInt: 1.15,
        keyColor: 0xffffff,
        keyInt: 1.55,
        keyPos: [6.0, 18.0, 12.0],
        fillColor: 0xe2e8f0,
        fillInt: 0.55
      }
    ];

    // =========================================================================
    // TEXTURAS PROCEDURALES
    // =========================================================================
    function createOakWoodTexture() {
      const c = document.createElement('canvas');
      c.width = 1024;
      c.height = 1024;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#dcb07a';
      ctx.fillRect(0, 0, 1024, 1024);
      const plankCount = 6;
      const plankW = 1024 / plankCount;
      for (let p = 0; p < plankCount; p++) {
        const x0 = p * plankW;
        const toneShift = ((p * 37) % 15) - 7;
        ctx.fillStyle = `rgb(${219 + toneShift}, ${175 + toneShift}, ${120 + toneShift})`;
        ctx.fillRect(x0, 0, plankW, 1024);
        for (let i = 0; i < 160; i++) {
          const lx = x0 + ((i * 29 + p * 73) % plankW);
          const alpha = 0.03 + ((i % 7) * 0.008);
          ctx.strokeStyle = i % 2 === 0 ? `rgba(130, 82, 36, ${alpha})` : `rgba(255, 232, 195, ${alpha})`;
          ctx.lineWidth = 0.8 + (i % 3) * 0.6;
          ctx.beginPath();
          for (let y = 0; y <= 1024; y += 32) {
            const wave = Math.sin(y * 0.012 + i * 0.7 + p) * 3.2 + Math.cos(y * 0.03 + i) * 1.1;
            const px = Math.max(x0 + 1, Math.min(x0 + plankW - 1, lx + wave));
            if (y === 0) ctx.moveTo(px, y); else ctx.lineTo(px, y);
          }
          ctx.stroke();
        }
        if (p > 0) {
          ctx.fillStyle = 'rgba(110, 72, 35, 0.28)';
          ctx.fillRect(x0, 0, 1.5, 1024);
        }
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.anisotropy = 8;
      return tex;
    }

    function createCarpetTexture() {
      const c = document.createElement('canvas');
      c.width = 512; c.height = 512;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#d3cec5';
      ctx.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 512; y += 4) {
        for (let x = 0; x < 512; x += 4) {
          const hash = ((x * 73856093) ^ (y * 19349663)) & 255;
          const delta = (hash % 17) - 8;
          const checker = ((x + y) / 4) % 2 === 0 ? 3 : -3;
          const r = Math.min(255, Math.max(0, 211 + delta + checker));
          const g = Math.min(255, Math.max(0, 206 + delta + checker));
          const b = Math.min(255, Math.max(0, 197 + delta + checker));
          ctx.fillStyle = `rgb(${r},${g},${b})`;
          ctx.fillRect(x, y, 4, 4);
        }
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(14, 14);
      tex.anisotropy = 8;
      return tex;
    }

    function createCurtainTexture() {
      const c = document.createElement('canvas');
      c.width = 512; c.height = 512;
      const ctx = c.getContext('2d');
      const folds = 9;
      for (let x = 0; x < 512; x++) {
        const phase = (x / 512) * Math.PI * 2 * folds;
        const shade = Math.cos(phase) * 24 + Math.sin(phase * 0.5) * 8;
        const r = Math.min(255, Math.max(0, 134 + shade));
        const g = Math.min(255, Math.max(0, 135 + shade));
        const b = Math.min(255, Math.max(0, 138 + shade));
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(x, 0, 1, 512);
      }
      for (let i = 0; i < 4500; i++) {
        const gx = (i * 197) % 512;
        const gy = (i * 313) % 512;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(20,20,24,0.04)';
        ctx.fillRect(gx, gy, 2, 1);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.anisotropy = 4;
      return tex;
    }

    function createLaptopScreenTexture() {
      const c = document.createElement('canvas');
      c.width = 512; c.height = 320;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#14171d';
      ctx.fillRect(0, 0, 512, 320);
      ctx.fillStyle = '#1e232c';
      ctx.fillRect(0, 0, 512, 26);
      ['#ef4444', '#f59e0b', '#22c55e'].forEach((col, idx) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(16 + idx * 16, 13, 4.5, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = '#181c24';
      ctx.fillRect(0, 26, 95, 294);
      [56, 44, 62, 38, 50, 58].forEach((w, i) => {
        ctx.fillStyle = i === 1 ? '#38bdf8' : '#334155';
        ctx.fillRect(14, 46 + i * 24, w, 7);
      });
      const codeLines = [
        { indent: 115, segments: [{ w: 72, c: '#c084fc' }, { w: 45, c: '#e2e8f0' }, { w: 90, c: '#38bdf8' }] },
        { indent: 132, segments: [{ w: 58, c: '#34d399' }, { w: 110, c: '#94a3b8' }, { w: 40, c: '#fbbf24' }] },
        { indent: 132, segments: [{ w: 85, c: '#60a5fa' }, { w: 65, c: '#e2e8f0' }] },
        { indent: 132, segments: [{ w: 48, c: '#f472b6' }, { w: 125, c: '#94a3b8' }] },
        { indent: 115, segments: [{ w: 30, c: '#c084fc' }] },
        { indent: 115, segments: [{ w: 96, c: '#fbbf24' }, { w: 74, c: '#34d399' }] }
      ];
      codeLines.forEach((line, rowIdx) => {
        let cursorX = line.indent;
        const y = 46 + rowIdx * 22;
        line.segments.forEach((seg) => {
          ctx.fillStyle = seg.c;
          ctx.fillRect(cursorX, y, seg.w, 6.5);
          cursorX += seg.w + 8;
        });
      });
      ctx.fillStyle = '#1b2029';
      ctx.fillRect(115, 192, 372, 102);
      [48, 72, 56, 84, 64, 90, 52].forEach((h, idx) => {
        ctx.fillStyle = idx % 2 === 0 ? '#38bdf8' : '#818cf8';
        ctx.fillRect(136 + idx * 48, 276 - h, 24, h);
      });
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      return tex;
    }

    function createKeyboardTexture() {
      const c = document.createElement('canvas');
      c.width = 512; c.height = 192;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#f3f4f6';
      ctx.fillRect(0, 0, 512, 192);
      [14, 14, 13, 12, 9].forEach((cols, rIdx) => {
        const y = 18 + rIdx * 32;
        const padX = 16;
        const availW = 512 - padX * 2;
        const gap = 5;
        const keyW = (availW - gap * (cols - 1)) / cols;
        for (let k = 0; k < cols; k++) {
          const x = padX + k * (keyW + gap);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(x, y, keyW, 24);
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + 0.75, y + 0.75, keyW - 1.5, 22.5);
        }
      });
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      return tex;
    }

    function createLeafTexture(tintHex = '#3f7a38') {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 256;
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, 256, 256);
      const baseColor = new THREE.Color(tintHex);
      const r = Math.round(baseColor.r * 255);
      const g = Math.round(baseColor.g * 255);
      const b = Math.round(baseColor.b * 255);
      const grad = ctx.createRadialGradient(128, 120, 15, 128, 128, 118);
      grad.addColorStop(0, `rgb(${Math.min(255, r + 24)}, ${Math.min(255, g + 28)}, ${Math.min(255, b + 16)})`);
      grad.addColorStop(0.75, `rgb(${r}, ${g}, ${b})`);
      grad.addColorStop(1, `rgb(${Math.max(0, r - 28)}, ${Math.max(0, g - 28)}, ${Math.max(0, b - 18)})`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(128, 242);
      ctx.bezierCurveTo(42, 210, 24, 125, 62, 54);
      ctx.bezierCurveTo(92, 12, 164, 12, 194, 54);
      ctx.bezierCurveTo(232, 125, 214, 210, 128, 242);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = `rgba(${Math.min(255, r + 45)}, ${Math.min(255, g + 50)}, ${Math.min(255, b + 28)}, 0.65)`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(128, 238);
      ctx.quadraticCurveTo(125, 130, 128, 26);
      ctx.stroke();
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 5; i++) {
        const yBase = 62 + i * 32;
        ctx.beginPath(); ctx.moveTo(127, yBase); ctx.quadraticCurveTo(92, yBase - 12, 56, yBase - 24); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(129, yBase + 6); ctx.quadraticCurveTo(164, yBase - 6, 200, yBase - 18); ctx.stroke();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      return tex;
    }

    function createBuildingFacadeTexture(options) {
      const { bgColor, frameColor, glassColor, cols, rows, hasBand = false } = options;
      const c = document.createElement('canvas');
      c.width = 512; c.height = 1024;
      const ctx = c.getContext('2d');
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, 512, 1024);
      if (hasBand) {
        ctx.fillStyle = 'rgba(0,0,0,0.07)';
        ctx.fillRect(0, 220, 512, 18);
        ctx.fillRect(0, 620, 512, 18);
      }
      const marginX = 46, marginTop = 56, gapX = 24, gapY = 34;
      const winW = (512 - marginX * 2 - gapX * (cols - 1)) / cols;
      const winH = (920 - marginTop - gapY * (rows - 1)) / rows;
      for (let r = 0; r < rows; r++) {
        for (let cc = 0; cc < cols; cc++) {
          const x = marginX + cc * (winW + gapX);
          const y = marginTop + r * (winH + gapY);
          ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(x - 3, y - 3, winW + 6, winH + 6);
          ctx.fillStyle = frameColor; ctx.fillRect(x, y, winW, winH);
          ctx.fillStyle = glassColor; ctx.fillRect(x + 4, y + 4, winW - 8, winH - 8);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
          ctx.beginPath(); ctx.moveTo(x + 6, y + 6); ctx.lineTo(x + winW * 0.55, y + 6); ctx.lineTo(x + 6, y + winH * 0.55); ctx.closePath(); ctx.fill();
          ctx.fillStyle = frameColor; ctx.fillRect(x - 2, y + winH, winW + 4, 5);
        }
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      return tex;
    }

    // =========================================================================
    // ESCENA / CÁMARA / RENDERER
    // =========================================================================
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(lightingPresets[0].bg);

    const getSize = () => {
      const rect = container.getBoundingClientRect();
      return { width: Math.max(320, Math.floor(rect.width)), height: Math.max(320, Math.floor(rect.height)) };
    };
    const sizes = getSize();
    const aspect = sizes.width / sizes.height;
    const frustumSize = 6.45;

    const camera = new THREE.OrthographicCamera(
      (-frustumSize * aspect) / 2,
      (frustumSize * aspect) / 2,
      frustumSize / 2,
      -frustumSize / 2,
      0.1,
      120
    );
    camera.position.copy(state.targetCamPos);
    camera.lookAt(state.targetLookAt);

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(sizes.width, sizes.height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(state.targetLookAt);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.enablePan = false;
    controls.enableZoom = true;
    controls.minZoom = 0.6;
    controls.maxZoom = 2.0;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.minDistance = 4;
    controls.maxDistance = 40;
    controls.update();
    controls.addEventListener('start', () => { state.cameraResetting = false; });

    // Luces
    const hemiLight = new THREE.HemisphereLight(lightingPresets[0].hemiSky, lightingPresets[0].hemiGround, lightingPresets[0].hemiInt);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(lightingPresets[0].keyColor, lightingPresets[0].keyInt);
    keyLight.position.set(...lightingPresets[0].keyPos);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 45;
    const sBound = 8.5;
    keyLight.shadow.camera.left = -sBound;
    keyLight.shadow.camera.right = sBound;
    keyLight.shadow.camera.top = sBound;
    keyLight.shadow.camera.bottom = -sBound;
    keyLight.shadow.bias = -0.0004;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(lightingPresets[0].fillColor, lightingPresets[0].fillInt);
    fillLight.position.set(-10, 8, -8);
    scene.add(fillLight);

    const wallSpotlights = [];
    function createWallSpotlight(posX, posY, posZ) {
      const spot = new THREE.SpotLight(0xffb454, 16, 9.5, Math.PI * 0.34, 0.72, 1.35);
      spot.position.set(posX, posY, posZ);
      const targetObj = new THREE.Object3D();
      targetObj.position.set(posX, posY - 2.35, posZ + 0.55);
      scene.add(targetObj);
      spot.target = targetObj;
      scene.add(spot);
      const coneGeo = new THREE.ConeGeometry(0.92, 2.2, 24, 1, true);
      const coneMat = new THREE.MeshBasicMaterial({ color: 0xffc36b, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false });
      const coneMesh = new THREE.Mesh(coneGeo, coneMat);
      coneMesh.position.set(posX, posY - 1.12, posZ + 0.24);
      coneMesh.rotation.x = 0.22;
      scene.add(coneMesh);
      wallSpotlights.push({ spot, coneMesh });
    }

    // Materiales
    const allMaterials = [];
    function trackMat(mat) { allMaterials.push(mat); return mat; }

    const oakTex = createOakWoodTexture();
    const carpetTex = createCarpetTexture();
    const curtainTex = createCurtainTexture();
    const laptopScreenTex = createLaptopScreenTexture();
    const keyboardTex = createKeyboardTexture();
    const leafTexA = createLeafTexture('#3f7a38');
    const leafTexB = createLeafTexture('#4e8f42');

    const matWall = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6e1db, roughness: 0.88, metalness: 0.02 }));
    const matBaseTrim = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c6e73, roughness: 0.72, metalness: 0.08 }));
    const matCarpet = trackMat(new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 0.95, metalness: 0.0 }));
    const matOak = trackMat(new THREE.MeshStandardMaterial({ map: oakTex, roughness: 0.48, metalness: 0.04 }));
    const matCharcoalMetal = trackMat(new THREE.MeshStandardMaterial({ color: 0x26282c, roughness: 0.42, metalness: 0.65 }));
    const matChrome = trackMat(new THREE.MeshStandardMaterial({ color: 0xd4d8dd, roughness: 0.22, metalness: 0.88 }));
    const matWhiteBezel = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4f4f2, roughness: 0.35, metalness: 0.08 }));
    const matTvScreen = trackMat(new THREE.MeshStandardMaterial({ color: 0x181b20, roughness: 0.14, metalness: 0.72 }));
    const matChairFabric = trackMat(new THREE.MeshStandardMaterial({ color: 0x24262a, roughness: 0.78, metalness: 0.08 }));
    const matCurtain = trackMat(new THREE.MeshStandardMaterial({ map: curtainTex, roughness: 0.85, metalness: 0.02 }));
    const matWindowFrame = trackMat(new THREE.MeshStandardMaterial({ color: 0x52575e, roughness: 0.45, metalness: 0.45 }));
    const matGlass = trackMat(new THREE.MeshPhysicalMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.22, roughness: 0.08, metalness: 0.1, transmission: 0.35, reflectivity: 0.8 }));
    const matTerracotta = trackMat(new THREE.MeshStandardMaterial({ color: 0xb47b52, roughness: 0.76, metalness: 0.03 }));
    const matLightPot = trackMat(new THREE.MeshStandardMaterial({ color: 0xc5c9ce, roughness: 0.68, metalness: 0.05 }));
    const matSoil = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b2b20, roughness: 0.96, metalness: 0.0 }));
    const matLeafA = trackMat(new THREE.MeshStandardMaterial({ map: leafTexA, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.52, metalness: 0.02 }));
    const matLeafB = trackMat(new THREE.MeshStandardMaterial({ map: leafTexB, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.02 }));
    // =========================================================================
    // DIORAMA
    // =========================================================================
    const diorama = new THREE.Group();
    scene.add(diorama);

    const ROOM_SIZE = 8.4;
    const HALF_ROOM = ROOM_SIZE / 2;
    const WALL_HEIGHT = 4.65;
    const WALL_THICKNESS = 0.24;

    // Base, borde y alfombra
    const baseTrim = new THREE.Mesh(new RoundedBoxGeometry(ROOM_SIZE + 0.44, 0.26, ROOM_SIZE + 0.44, 3, 0.03), matBaseTrim);
    baseTrim.position.set(0, -0.13, 0);
    baseTrim.receiveShadow = true;
    baseTrim.castShadow = true;
    diorama.add(baseTrim);

    const carpet = new THREE.Mesh(new RoundedBoxGeometry(ROOM_SIZE, 0.06, ROOM_SIZE, 2, 0.015), matCarpet);
    carpet.position.set(0, 0.03, 0);
    carpet.receiveShadow = true;
    diorama.add(carpet);

    // Muros
    const backWall = new THREE.Mesh(new RoundedBoxGeometry(ROOM_SIZE + WALL_THICKNESS, WALL_HEIGHT, WALL_THICKNESS, 3, 0.02), matWall);
    backWall.position.set(WALL_THICKNESS * 0.5, WALL_HEIGHT * 0.5 + 0.05, -HALF_ROOM);
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    diorama.add(backWall);

    const leftWallBottom = new THREE.Mesh(new RoundedBoxGeometry(WALL_THICKNESS, 1.55, ROOM_SIZE, 2, 0.02), matWall);
    leftWallBottom.position.set(-HALF_ROOM, 0.775 + 0.05, 0);
    leftWallBottom.castShadow = true;
    leftWallBottom.receiveShadow = true;
    diorama.add(leftWallBottom);

    const leftWallTop = new THREE.Mesh(new RoundedBoxGeometry(WALL_THICKNESS, WALL_HEIGHT - 3.85, ROOM_SIZE, 2, 0.02), matWall);
    leftWallTop.position.set(-HALF_ROOM, 3.85 + (WALL_HEIGHT - 3.85) * 0.5 + 0.05, 0);
    leftWallTop.castShadow = true;
    leftWallTop.receiveShadow = true;
    diorama.add(leftWallTop);

    const leftWallRearPillar = new THREE.Mesh(new RoundedBoxGeometry(WALL_THICKNESS, 2.3, 1.55, 2, 0.02), matWall);
    leftWallRearPillar.position.set(-HALF_ROOM, 2.7 + 0.05, -HALF_ROOM + 0.775);
    leftWallRearPillar.castShadow = true;
    leftWallRearPillar.receiveShadow = true;
    diorama.add(leftWallRearPillar);

    const leftWallFrontPillar = new THREE.Mesh(new RoundedBoxGeometry(WALL_THICKNESS, 2.3, 2.55, 2, 0.02), matWall);
    leftWallFrontPillar.position.set(-HALF_ROOM, 2.7 + 0.05, 1.65 + 1.275);
    leftWallFrontPillar.castShadow = true;
    leftWallFrontPillar.receiveShadow = true;
    diorama.add(leftWallFrontPillar);

    // Ventana
    const winGroup = new THREE.Group();
    winGroup.position.set(-HALF_ROOM, 2.7 + 0.05, -0.5);
    const frameThickness = 0.09;
    const frameDepth = 0.22;
    const winW = 4.3;
    const winH = 2.3;
    const sill = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.07, winW + 0.14, 2, 0.015), matWindowFrame);
    sill.position.set(0.03, -winH * 0.5 - 0.01, 0);
    sill.castShadow = true;
    winGroup.add(sill);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(frameDepth, frameThickness, winW), matWindowFrame);
    topBar.position.set(0, winH * 0.5 - frameThickness * 0.5, 0);
    winGroup.add(topBar);
    const leftBar = new THREE.Mesh(new THREE.BoxGeometry(frameDepth, winH, frameThickness), matWindowFrame);
    leftBar.position.set(0, 0, -winW * 0.5 + frameThickness * 0.5);
    winGroup.add(leftBar);
    const rightBar = new THREE.Mesh(new THREE.BoxGeometry(frameDepth, winH, frameThickness), matWindowFrame);
    rightBar.position.set(0, 0, winW * 0.5 - frameThickness * 0.5);
    winGroup.add(rightBar);
    const vMullion = new THREE.Mesh(new THREE.BoxGeometry(frameDepth * 0.85, winH, 0.065), matWindowFrame);
    vMullion.position.set(0, 0, -0.35);
    winGroup.add(vMullion);
    const hTransom = new THREE.Mesh(new THREE.BoxGeometry(frameDepth * 0.85, 0.065, winW), matWindowFrame);
    hTransom.position.set(0, 0.55, 0);
    winGroup.add(hTransom);
    const glassPane = new THREE.Mesh(new THREE.BoxGeometry(0.02, winH - 0.12, winW - 0.12), matGlass);
    winGroup.add(glassPane);
    diorama.add(winGroup);

    // Cortinas
    const rodGroup = new THREE.Group();
    rodGroup.position.set(-HALF_ROOM + 0.2, 4.06, -0.5);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 4.75, 16), matChrome);
    rod.rotation.x = Math.PI * 0.5;
    rod.castShadow = true;
    rodGroup.add(rod);
    [-2.39, 2.39].forEach((zCap) => {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 14), matChrome);
      cap.position.set(0, 0, zCap);
      rodGroup.add(cap);
    });
    diorama.add(rodGroup);

    function createDrapeCurtain(zPos, mirror = false) {
      const cGroup = new THREE.Group();
      cGroup.position.set(-HALF_ROOM + 0.22, 2.04, zPos);
      const topDrape = new THREE.Mesh(new RoundedBoxGeometry(0.14, 4.02, 0.72, 4, 0.04), matCurtain);
      topDrape.castShadow = true;
      topDrape.receiveShadow = true;
      cGroup.add(topDrape);
      const tieback = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.11, 0.76, 3, 0.03), matCurtain);
      tieback.position.set(-0.02, -0.35, mirror ? -0.04 : 0.04);
      tieback.rotation.z = mirror ? 0.12 : -0.12;
      tieback.castShadow = true;
      cGroup.add(tieback);
      return cGroup;
    }
    diorama.add(createDrapeCurtain(-2.42, false));
    diorama.add(createDrapeCurtain(1.42, true));

    // Edificios exteriores
    const exteriorGroup = new THREE.Group();
    exteriorGroup.position.set(-HALF_ROOM - 1.35, 0.05, -0.45);
    const creamFacadeTex = createBuildingFacadeTexture({ bgColor: '#dfc49c', frameColor: '#b9976b', glassColor: '#8d7b68', cols: 3, rows: 6, hasBand: true });
    const creamBuilding = new THREE.Mesh(new RoundedBoxGeometry(1.05, 4.15, 1.15, 4, 0.08), trackMat(new THREE.MeshStandardMaterial({ map: creamFacadeTex, roughness: 0.72 })));
    creamBuilding.position.set(0, 2.075, -0.95);
    creamBuilding.castShadow = true;
    exteriorGroup.add(creamBuilding);
    const towerCap = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.28, 1.02, 5, 0.12), trackMat(new THREE.MeshStandardMaterial({ color: '#8f98a3', roughness: 0.55 })));
    towerCap.position.set(0, 4.22, -0.95);
    exteriorGroup.add(towerCap);
    const beigeFacadeTex = createBuildingFacadeTexture({ bgColor: '#e4cfb0', frameColor: '#a89276', glassColor: '#6d7b88', cols: 3, rows: 4 });
    const beigeBuilding = new THREE.Mesh(new RoundedBoxGeometry(0.95, 2.45, 1.1, 3, 0.04), trackMat(new THREE.MeshStandardMaterial({ map: beigeFacadeTex, roughness: 0.75 })));
    beigeBuilding.position.set(0.18, 1.225, 0.18);
    beigeBuilding.castShadow = true;
    exteriorGroup.add(beigeBuilding);
    const grayFacadeTex = createBuildingFacadeTexture({ bgColor: '#9fa4ab', frameColor: '#686d75', glassColor: '#4c5664', cols: 3, rows: 3 });
    const grayBuilding = new THREE.Mesh(new RoundedBoxGeometry(0.9, 1.85, 1.0, 3, 0.04), trackMat(new THREE.MeshStandardMaterial({ map: grayFacadeTex, roughness: 0.78 })));
    grayBuilding.position.set(0.28, 0.925, 1.28);
    grayBuilding.castShadow = true;
    exteriorGroup.add(grayBuilding);
    diorama.add(exteriorGroup);

    // TV / pantalla en muro derecho
    const tvGroup = new THREE.Group();
    tvGroup.position.set(0.35, 2.75, -HALF_ROOM + WALL_THICKNESS * 0.5 + 0.05);
    const tvBezel = new THREE.Mesh(new RoundedBoxGeometry(2.65, 1.56, 0.09, 3, 0.025), matWhiteBezel);
    tvBezel.castShadow = true;
    tvBezel.receiveShadow = true;
    tvGroup.add(tvBezel);
    const tvScreen = new THREE.Mesh(new THREE.BoxGeometry(2.38, 1.32, 0.02), matTvScreen);
    tvScreen.position.set(0, 0.02, 0.045);
    tvGroup.add(tvScreen);
    const tvLogo = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.025, 0.015), matChrome);
    tvLogo.position.set(0, -0.71, 0.045);
    tvGroup.add(tvLogo);
    diorama.add(tvGroup);

    [-0.75, 1.45].forEach((xPos) => {
      const sconceGroup = new THREE.Group();
      sconceGroup.position.set(xPos, 4.18, -HALF_ROOM + WALL_THICKNESS * 0.5 + 0.14);
      const bracket = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.18, 0.12, 2, 0.02), matWhiteBezel);
      bracket.position.set(0, 0, -0.04);
      sconceGroup.add(bracket);
      const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.36, 20), matWhiteBezel);
      cylinder.position.set(0, -0.05, 0.06);
      cylinder.rotation.x = 0.22;
      cylinder.castShadow = true;
      sconceGroup.add(cylinder);
      diorama.add(sconceGroup);
      createWallSpotlight(xPos, 4.02, -HALF_ROOM + WALL_THICKNESS * 0.5 + 0.22);
    });
    // Mesa de juntas
    const tableGroup = new THREE.Group();
    tableGroup.position.set(0.0, 0.06, -0.05);
    tableGroup.rotation.y = 0;

    const TABLE_W = 4.55;
    const TABLE_D = 1.65;
    const TABLE_TOP_H = 0.13;
    const TABLE_SURFACE_Y = 1.24;

    const tableTop = new THREE.Mesh(new RoundedBoxGeometry(TABLE_W, TABLE_TOP_H, TABLE_D, 4, 0.025), matOak);
    tableTop.position.set(0, TABLE_SURFACE_Y - TABLE_TOP_H * 0.5, 0);
    tableTop.castShadow = true;
    tableTop.receiveShadow = true;
    tableGroup.add(tableTop);

    const apron = new THREE.Mesh(new THREE.BoxGeometry(TABLE_W - 0.55, 0.06, TABLE_D - 0.45), matCharcoalMetal);
    apron.position.set(0, TABLE_SURFACE_Y - TABLE_TOP_H - 0.03, 0);
    tableGroup.add(apron);

    const legHeight = TABLE_SURFACE_Y - TABLE_TOP_H;
    [-1.62, 1.62].forEach((lx) => {
      [-0.56, 0.56].forEach((lz) => {
        const leg = new THREE.Mesh(new RoundedBoxGeometry(0.16, legHeight, 0.16, 2, 0.015), matCharcoalMetal);
        leg.position.set(lx, legHeight * 0.5, lz);
        leg.castShadow = true;
        leg.receiveShadow = true;
        tableGroup.add(leg);
      });
    });

    // Objetos sobre la mesa
    const folderBlue = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.022, 0.52, 2, 0.006), trackMat(new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.6 })));
    folderBlue.position.set(-0.08, TABLE_SURFACE_Y + 0.011, 0.14);
    folderBlue.rotation.y = 0.04;
    folderBlue.castShadow = true;
    tableGroup.add(folderBlue);

    const folderDark = new THREE.Mesh(new RoundedBoxGeometry(0.64, 0.02, 0.48, 2, 0.006), trackMat(new THREE.MeshStandardMaterial({ color: 0x4b382a, roughness: 0.75 })));
    folderDark.position.set(-0.1, TABLE_SURFACE_Y + 0.032, 0.08);
    folderDark.rotation.y = -0.03;
    folderDark.castShadow = true;
    tableGroup.add(folderDark);

    const laptopGroup = new THREE.Group();
    laptopGroup.position.set(-0.12, TABLE_SURFACE_Y + 0.042, 0.02);
    laptopGroup.rotation.y = 0.12;
    const laptopBase = new THREE.Mesh(new RoundedBoxGeometry(0.66, 0.025, 0.46, 2, 0.008), matChrome);
    laptopBase.position.set(0, 0.0125, 0);
    laptopBase.castShadow = true;
    laptopGroup.add(laptopBase);
    const laptopKeys = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.005, 0.24), trackMat(new THREE.MeshStandardMaterial({ map: keyboardTex, roughness: 0.5 })));
    laptopKeys.position.set(0, 0.026, -0.05);
    laptopGroup.add(laptopKeys);
    const trackpad = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.004, 0.12), trackMat(new THREE.MeshStandardMaterial({ color: 0xb8bec6, roughness: 0.3, metalness: 0.5 })));
    trackpad.position.set(0, 0.026, 0.13);
    laptopGroup.add(trackpad);
    const screenPivot = new THREE.Group();
    screenPivot.position.set(0, 0.025, -0.21);
    screenPivot.rotation.x = -0.26;
    const lidBack = new THREE.Mesh(new RoundedBoxGeometry(0.66, 0.43, 0.018, 2, 0.007), matChrome);
    lidBack.position.set(0, 0.215, 0);
    lidBack.castShadow = true;
    screenPivot.add(lidBack);
    const screenDisplay = new THREE.Mesh(new THREE.PlaneGeometry(0.61, 0.38), trackMat(new THREE.MeshStandardMaterial({ map: laptopScreenTex, emissiveMap: laptopScreenTex, emissive: 0xffffff, emissiveIntensity: 0.45, roughness: 0.2 })));
    screenDisplay.position.set(0, 0.215, 0.011);
    screenPivot.add(screenDisplay);
    laptopGroup.add(screenPivot);
    tableGroup.add(laptopGroup);

    const extKeyboard = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.022, 0.22, 2, 0.008), trackMat(new THREE.MeshStandardMaterial({ map: keyboardTex, roughness: 0.45 })));
    extKeyboard.position.set(0.86, TABLE_SURFACE_Y + 0.011, -0.24);
    extKeyboard.castShadow = true;
    tableGroup.add(extKeyboard);

    const mouseMesh = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.04, 0.16, 4, 0.018), matWhiteBezel);
    mouseMesh.position.set(1.34, TABLE_SURFACE_Y + 0.02, -0.22);
    mouseMesh.castShadow = true;
    tableGroup.add(mouseMesh);

    const phoneGroup = new THREE.Group();
    phoneGroup.position.set(1.08, TABLE_SURFACE_Y + 0.008, 0.24);
    const phoneBody = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.014, 0.28, 3, 0.005), matCharcoalMetal);
    phoneBody.castShadow = true;
    phoneGroup.add(phoneBody);
    const phoneScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.25), trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.15, metalness: 0.6 })));
    phoneScreen.rotation.x = -Math.PI * 0.5;
    phoneScreen.position.y = 0.008;
    phoneGroup.add(phoneScreen);
    tableGroup.add(phoneGroup);

    const miniPot = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.068, 0.13, 18), matLightPot);
    miniPot.position.set(1.72, TABLE_SURFACE_Y + 0.065, -0.34);
    miniPot.castShadow = true;
    tableGroup.add(miniPot);
    const miniSoil = new THREE.Mesh(new THREE.CircleGeometry(0.078, 16), matSoil);
    miniSoil.rotation.x = -Math.PI * 0.5;
    miniSoil.position.set(1.72, TABLE_SURFACE_Y + 0.131, -0.34);
    tableGroup.add(miniSoil);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.2), matLeafB);
      leaf.position.set(1.72 + Math.cos(ang) * 0.05, TABLE_SURFACE_Y + 0.19 + (i % 2) * 0.03, -0.34 + Math.sin(ang) * 0.05);
      leaf.rotation.y = -ang + Math.PI * 0.5;
      leaf.rotation.x = -0.55 - (i % 3) * 0.15;
      leaf.castShadow = true;
      tableGroup.add(leaf);
    }

    const cupMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.058, 0.15, 18), matWhiteBezel);
    cupMesh.position.set(0.45, TABLE_SURFACE_Y + 0.075, -0.52);
    cupMesh.castShadow = true;
    tableGroup.add(cupMesh);
    const coasterCard = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.012, 0.16, 2, 0.004), trackMat(new THREE.MeshStandardMaterial({ color: 0x60a5fa, roughness: 0.65 })));
    coasterCard.position.set(0.62, TABLE_SURFACE_Y + 0.006, -0.48);
    tableGroup.add(coasterCard);
    const burgundyBook = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.024, 0.34, 2, 0.006), trackMat(new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.62 })));
    burgundyBook.position.set(-1.32, TABLE_SURFACE_Y + 0.012, 0.32);
    burgundyBook.castShadow = true;
    tableGroup.add(burgundyBook);
    const tentCard = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.13, 0.11, 2, 0.006), trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 })));
    tentCard.position.set(-0.28, TABLE_SURFACE_Y + 0.065, 0.42);
    tentCard.castShadow = true;
    tableGroup.add(tentCard);

    diorama.add(tableGroup);

    // Sillas
    function createOfficeChair({ posX, posZ, rotY = 0, useChromeStar = true }) {
      const chair = new THREE.Group();
      chair.position.set(posX, 0.06, posZ);
      chair.rotation.y = rotY;
      const baseMat = useChromeStar ? matChrome : matCharcoalMetal;
      const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.44, 16), matCharcoalMetal);
      cylinder.position.set(0, 0.28, 0);
      cylinder.castShadow = true;
      chair.add(cylinder);
      if (useChromeStar) {
        for (let i = 0; i < 5; i++) {
          const angle = (i / 5) * Math.PI * 2;
          const spoke = new THREE.Mesh(new RoundedBoxGeometry(0.055, 0.032, 0.44, 2, 0.008), baseMat);
          spoke.position.set(Math.sin(angle) * 0.19, 0.11, Math.cos(angle) * 0.19);
          spoke.rotation.y = angle;
          spoke.castShadow = true;
          chair.add(spoke);
          const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.035, 14), matCharcoalMetal);
          wheel.rotation.z = Math.PI * 0.5;
          wheel.rotation.y = angle;
          wheel.position.set(Math.sin(angle) * 0.39, 0.042, Math.cos(angle) * 0.39);
          wheel.castShadow = true;
          chair.add(wheel);
        }
      }
      const seat = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.09, 0.58, 4, 0.025), matChairFabric);
      seat.position.set(0, 0.54, 0.02);
      seat.castShadow = true;
      seat.receiveShadow = true;
      chair.add(seat);
      const backrest = new THREE.Mesh(new RoundedBoxGeometry(0.58, 0.56, 0.075, 4, 0.022), matChairFabric);
      backrest.position.set(0, 0.86, -0.25);
      backrest.rotation.x = -0.08;
      backrest.castShadow = true;
      backrest.receiveShadow = true;
      chair.add(backrest);
      [-0.33, 0.33].forEach((armX) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.05), baseMat);
        post.position.set(armX, 0.65, -0.02);
        post.castShadow = true;
        chair.add(post);
        const pad = new THREE.Mesh(new RoundedBoxGeometry(0.075, 0.032, 0.32, 3, 0.01), matChairFabric);
        pad.position.set(armX, 0.76, -0.04);
        pad.castShadow = true;
        chair.add(pad);
      });
      return chair;
    }

    const tableCenterZ = tableGroup.position.z;
    const backChairZ = tableCenterZ - TABLE_D * 0.5 - 0.62;
    const frontChairZ = tableCenterZ + TABLE_D * 0.5 + 0.58;
    diorama.add(createOfficeChair({ posX: -1.12, posZ: backChairZ, rotY: 0, useChromeStar: true }));
    diorama.add(createOfficeChair({ posX: 1.08, posZ: backChairZ, rotY: 0, useChromeStar: true }));
    diorama.add(createOfficeChair({ posX: -1.36, posZ: frontChairZ, rotY: Math.PI, useChromeStar: true }));
    diorama.add(createOfficeChair({ posX: 0.04, posZ: frontChairZ, rotY: Math.PI, useChromeStar: true }));
    diorama.add(createOfficeChair({ posX: 1.38, posZ: frontChairZ, rotY: Math.PI, useChromeStar: true }));

    // Plantas
    function createTropicalPlant({ scale = 1.0, potMat = matTerracotta, leafConfigs = [] }) {
      const pGroup = new THREE.Group();
      pGroup.scale.setScalar(scale);
      const potBody = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.35, 0.62, 24), potMat);
      potBody.position.set(0, 0.31, 0);
      potBody.castShadow = true;
      potBody.receiveShadow = true;
      pGroup.add(potBody);
      const potRim = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.07, 24), potMat);
      potRim.position.set(0, 0.6, 0);
      potRim.castShadow = true;
      pGroup.add(potRim);
      const soil = new THREE.Mesh(new THREE.CircleGeometry(0.43, 20), matSoil);
      soil.rotation.x = -Math.PI * 0.5;
      soil.position.set(0, 0.61, 0);
      pGroup.add(soil);
      leafConfigs.forEach((cfg, idx) => {
        const stemCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(cfg.ox * 0.25, 0.58, cfg.oz * 0.25),
          new THREE.Vector3(cfg.ox * 0.75, 0.58 + cfg.height * 0.55, cfg.oz * 0.75),
          new THREE.Vector3(cfg.ox, 0.58 + cfg.height, cfg.oz)
        ]);
        const stemGeo = new THREE.TubeGeometry(stemCurve, 10, 0.022, 8, false);
        const stemMesh = new THREE.Mesh(stemGeo, idx % 2 === 0 ? matLeafA : matLeafB);
        stemMesh.castShadow = true;
        pGroup.add(stemMesh);
        const leafMesh = new THREE.Mesh(new THREE.PlaneGeometry(cfg.leafW, cfg.leafH), idx % 2 === 0 ? matLeafA : matLeafB);
        leafMesh.position.set(cfg.ox, 0.58 + cfg.height + cfg.leafH * 0.32, cfg.oz);
        leafMesh.rotation.y = cfg.yaw;
        leafMesh.rotation.x = cfg.pitch;
        leafMesh.castShadow = true;
        pGroup.add(leafMesh);
      });
      return pGroup;
    }

    const standardLeaves = [
      { ox: -0.18, oz: 0.14, height: 0.55, leafW: 0.46, leafH: 0.62, yaw: 0.6, pitch: -0.45 },
      { ox: 0.22, oz: 0.12, height: 0.72, leafW: 0.52, leafH: 0.68, yaw: -0.7, pitch: -0.35 },
      { ox: -0.05, oz: -0.22, height: 0.96, leafW: 0.56, leafH: 0.74, yaw: 0.2, pitch: -0.22 },
      { ox: 0.26, oz: -0.16, height: 1.12, leafW: 0.54, leafH: 0.72, yaw: -1.1, pitch: -0.25 },
      { ox: -0.28, oz: -0.08, height: 0.88, leafW: 0.5, leafH: 0.66, yaw: 1.3, pitch: -0.32 },
      { ox: 0.04, oz: 0.25, height: 0.64, leafW: 0.48, leafH: 0.62, yaw: 3.1, pitch: -0.42 },
      { ox: 0.12, oz: -0.02, height: 1.28, leafW: 0.58, leafH: 0.76, yaw: -0.3, pitch: -0.15 },
      { ox: -0.14, oz: 0.02, height: 1.05, leafW: 0.52, leafH: 0.68, yaw: 0.95, pitch: -0.28 }
    ];

    const plantFrontLeft = createTropicalPlant({ scale: 1.02, potMat: matTerracotta, leafConfigs: standardLeaves });
    plantFrontLeft.position.set(-3.32, 0.06, 2.55);
    diorama.add(plantFrontLeft);
    const plantBackLeft = createTropicalPlant({ scale: 1.22, potMat: matLightPot, leafConfigs: standardLeaves });
    plantBackLeft.position.set(-3.28, 0.06, -3.25);
    diorama.add(plantBackLeft);
    const plantFrontRight = createTropicalPlant({ scale: 1.08, potMat: matLightPot, leafConfigs: standardLeaves });
    plantFrontRight.position.set(3.32, 0.06, 2.25);
    diorama.add(plantFrontRight);
    // =========================================================================
    // CONTROLES UI
    // =========================================================================
    const btnReset = document.getElementById('btn-reset');
    const btnSpotlights = document.getElementById('btn-spotlights');
    const spotlightsLabel = document.getElementById('spotlights-label');
    const btnLighting = document.getElementById('btn-lighting');
    const lightingLabel = document.getElementById('lighting-label');
    const btnWireframe = document.getElementById('btn-wireframe');
    const wireframeLabel = document.getElementById('wireframe-label');

    if (btnReset) {
      btnReset.addEventListener('click', () => { state.cameraResetting = true; });
    }

    if (btnSpotlights) {
      btnSpotlights.addEventListener('click', () => {
        state.spotlightsOn = !state.spotlightsOn;
        wallSpotlights.forEach(({ spot, coneMesh }) => {
          spot.intensity = state.spotlightsOn ? 16 : 0;
          coneMesh.visible = state.spotlightsOn;
        });
        if (spotlightsLabel) spotlightsLabel.textContent = 'Focos';
        btnSpotlights.classList.toggle('is-active', state.spotlightsOn);
      });
    }

    if (btnLighting) {
      btnLighting.addEventListener('click', () => {
        state.lightingMode = (state.lightingMode + 1) % lightingPresets.length;
        const preset = lightingPresets[state.lightingMode];
        scene.background.setHex(preset.bg);
        hemiLight.color.setHex(preset.hemiSky);
        hemiLight.groundColor.setHex(preset.hemiGround);
        hemiLight.intensity = preset.hemiInt;
        keyLight.color.setHex(preset.keyColor);
        keyLight.intensity = preset.keyInt;
        keyLight.position.set(...preset.keyPos);
        fillLight.color.setHex(preset.fillColor);
        fillLight.intensity = preset.fillInt;
        if (lightingLabel) lightingLabel.textContent = preset.name;
      });
    }

    if (btnWireframe) {
      btnWireframe.addEventListener('click', () => {
        state.wireframe = !state.wireframe;
        allMaterials.forEach((m) => { if ('wireframe' in m) m.wireframe = state.wireframe; });
        if (wireframeLabel) wireframeLabel.textContent = state.wireframe ? 'Sólido' : 'Wire';
        btnWireframe.classList.toggle('is-active', state.wireframe);
      });
    }

    // =========================================================================
    // RESIZE / ANIMACIÓN
    // =========================================================================
    function handleResize() {
      const s = getSize();
      const asp = s.width / s.height;
      camera.left = (-frustumSize * asp) / 2;
      camera.right = (frustumSize * asp) / 2;
      camera.top = frustumSize / 2;
      camera.bottom = -frustumSize / 2;
      camera.updateProjectionMatrix();
      renderer.setSize(s.width, s.height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    }

    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(() => handleResize());
      ro.observe(container);
    } else {
      window.addEventListener('resize', handleResize);
    }

    const clock = new THREE.Clock();
    let rafId;

    function animate() {
      rafId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      plantFrontLeft.rotation.z = Math.sin(elapsed * 1.1) * 0.008;
      plantBackLeft.rotation.z = Math.cos(elapsed * 0.95) * 0.009;
      plantFrontRight.rotation.z = Math.sin(elapsed * 1.05 + 1.2) * 0.008;

      if (state.cameraResetting) {
        camera.position.lerp(state.targetCamPos, 0.08);
        controls.target.lerp(state.targetLookAt, 0.08);
        if (
          camera.position.distanceTo(state.targetCamPos) < 0.02 &&
          controls.target.distanceTo(state.targetLookAt) < 0.02
        ) {
          camera.position.copy(state.targetCamPos);
          controls.target.copy(state.targetLookAt);
          state.cameraResetting = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);
    }

    animate();

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      } else if (!rafId) {
        animate();
      }
    });
  };

  // Cargar cuando la sección sea visible
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          init();
          io.disconnect();
        }
      });
    }, { threshold: 0.15 });
    io.observe(container);
  } else {
    init();
  }
}
