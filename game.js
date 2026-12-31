(() => {
  'use strict';
  const error = document.getElementById('error');
  try {
    if (!window.THREE || !Array.isArray(window.TAIPEI_MAP)) throw new Error('遊戲資源載入失敗，請確認所有檔案都放在同一個資料夾。');
    const T = window.THREE;
    const root = document.getElementById('game');
    const hint = document.getElementById('hint');
    const mode = document.getElementById('mode');
    const overlay = document.getElementById('overlay');
    const isTouch = () => document.body.classList.contains('touch-device');
    if (window.matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch-device');
    document.addEventListener('pointerdown', e => {
      if (e.pointerType === 'touch' && !isTouch()) {
        document.body.classList.add('touch-device');
        resizeCamera();
      }
    }, true);
    const minimap = document.getElementById('minimap');
    const mapContext = minimap.getContext('2d');
    const roadName = document.getElementById('road-name');
    const worldMap = document.getElementById('world-map');
    const worldMapCanvas = document.getElementById('world-map-canvas');
    const worldMapContext = worldMapCanvas.getContext('2d');
    function canvasTexture(width, height, paint) {
      const canvas = document.createElement('canvas');
      canvas.width = width; canvas.height = height;
      paint(canvas.getContext('2d'), width, height);
      const texture = new T.CanvasTexture(canvas);
      texture.colorSpace = T.SRGBColorSpace;
      return texture;
    }
    function repeatingTexture(width, height, paint) {
      const texture = canvasTexture(width, height, paint);
      texture.wrapS = texture.wrapT = T.RepeatWrapping;
      return texture;
    }
    function seededRandom(seed) {
      return () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
      };
    }
    const skyTexture = canvasTexture(1024, 512, (c, width, height) => {
      const sky = c.createLinearGradient(0, 0, 0, height);
      sky.addColorStop(0, '#83afd0'); sky.addColorStop(0.48, '#d7e3e5'); sky.addColorStop(1, '#e2e4df');
      c.fillStyle = sky; c.fillRect(0, 0, width, height);
      const random = seededRandom(2026);
      for (let i = 0; i < 42; i++) {
        const x = random() * width, y = 90 + random() * 135, radius = 30 + random() * 70;
        const cloud = c.createRadialGradient(x, y, 0, x, y, radius);
        cloud.addColorStop(0, 'rgba(255,255,255,0.18)'); cloud.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = cloud;
        c.save(); c.translate(x, y); c.scale(1.8, 0.38); c.translate(-x, -y);
        c.fillRect(x - radius, y - radius, radius * 2, radius * 2); c.restore();
      }
    });
    skyTexture.mapping = T.EquirectangularReflectionMapping;
    const facadeTexture = repeatingTexture(256, 256, (c, width, height) => {
      c.fillStyle = '#d6d5ce'; c.fillRect(0, 0, width, height);
      for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
        const x = col * 64 + 12, y = row * 64 + 12;
        c.fillStyle = '#a8aaa4'; c.fillRect(x - 3, y - 3, 46, 42);
        c.fillStyle = (row + col) % 3 === 0 ? '#758f98' : '#627e88'; c.fillRect(x, y, 40, 36);
        c.fillStyle = 'rgba(220,237,239,0.27)'; c.fillRect(x + 2, y + 2, 36, 5);
        c.fillStyle = '#9baba9'; c.fillRect(x + 19, y, 2, 36);
        c.fillStyle = '#e3e1d9'; c.fillRect(x - 4, y + 38, 48, 4);
      }
    });
    const glassFacadeTexture = repeatingTexture(256, 256, (c, width, height) => {
      c.fillStyle = '#b3c5c6'; c.fillRect(0, 0, width, height);
      for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
        const x = col * 64 + 9, y = row * 64 + 10;
        c.fillStyle = (row + col) % 3 === 0 ? '#92afb4' : '#76989f'; c.fillRect(x, y, 48, 47);
        c.fillStyle = 'rgba(230,245,245,0.27)'; c.fillRect(x + 2, y + 2, 44, 5);
        c.fillStyle = '#a4b9b9'; c.fillRect(x + 23, y, 2, 47);
        c.fillStyle = '#d1dddd'; c.fillRect(x - 2, y + 48, 52, 4);
      }
    });
    const apartmentTexture = repeatingTexture(256, 256, (c, width, height) => {
      c.fillStyle = '#d4cfc5'; c.fillRect(0, 0, width, height);
      for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
        const x = col * 64 + 12, y = row * 64 + 12;
        c.fillStyle = '#859398'; c.fillRect(x, y, 40, 31);
        c.fillStyle = '#bdc5c1'; c.fillRect(x + 18, y, 3, 31);
        c.fillStyle = '#b7b2a8'; c.fillRect(x - 5, y + 35, 50, 7);
        c.fillStyle = '#eee9de'; c.fillRect(x - 5, y + 35, 50, 2);
      }
    });
    const asphaltTexture = repeatingTexture(128, 128, (c, width, height) => {
      c.fillStyle = '#858989'; c.fillRect(0, 0, width, height);
      const random = seededRandom(91);
      for (let i = 0; i < 2200; i++) {
        const shade = Math.floor(105 + random() * 65);
        c.fillStyle = `rgba(${shade},${shade},${shade},0.22)`;
        c.fillRect(random() * width, random() * height, 1 + random() * 2, 1 + random() * 2);
      }
    });
    const pavementTexture = repeatingTexture(128, 128, (c, width, height) => {
      c.fillStyle = '#c1c2b9'; c.fillRect(0, 0, width, height);
      const random = seededRandom(73);
      for (let i = 0; i < 1400; i++) {
        const shade = Math.floor(140 + random() * 65);
        c.fillStyle = `rgba(${shade},${shade},${shade},0.18)`;
        c.fillRect(random() * width, random() * height, 2, 2);
      }
      c.strokeStyle = 'rgba(100,105,100,0.25)'; c.lineWidth = 1;
      c.strokeRect(0.5, 0.5, 127, 127);
      c.beginPath(); c.moveTo(64, 0); c.lineTo(64, 128); c.moveTo(0, 64); c.lineTo(128, 64); c.stroke();
    });
    const dashTexture = repeatingTexture(16, 128, (c, width) => {
      c.fillStyle = '#f0e9ce'; c.fillRect(0, 0, width, 64);
    });
    const crossingTexture = repeatingTexture(128, 16, (c, width, height) => {
      c.fillStyle = '#f2eee2';
      for (let x = 0; x < width; x += 32) c.fillRect(x, 0, 18, height);
    });
    const towerTexture = repeatingTexture(256, 256, (c, width, height) => {
      c.fillStyle = '#72979c'; c.fillRect(0, 0, width, height);
      for (let y = 0; y < height; y += 32) for (let x = 0; x < width; x += 32) {
        c.fillStyle = (x + y) % 96 === 0 ? '#8bb0b3' : '#688d95';
        c.fillRect(x + 2, y + 2, 28, 27);
        c.fillStyle = 'rgba(230,245,240,0.2)'; c.fillRect(x + 3, y + 3, 26, 3);
      }
    });
    const plushTexture = repeatingTexture(128, 128, (c, width, height) => {
      c.fillStyle = '#f6f1e9'; c.fillRect(0, 0, width, height);
      const random = seededRandom(12);
      for (let i = 0; i < 1800; i++) {
        c.fillStyle = random() > 0.5 ? 'rgba(255,255,255,0.2)' : 'rgba(125,100,80,0.08)';
        c.fillRect(random() * width, random() * height, 1, 2);
      }
    });
    const shadowTexture = canvasTexture(128, 128, c => {
      const gradient = c.createRadialGradient(64, 64, 4, 64, 64, 64);
      gradient.addColorStop(0, 'rgba(20,25,25,0.55)'); gradient.addColorStop(1, 'rgba(20,25,25,0)');
      c.fillStyle = gradient; c.fillRect(0, 0, 128, 128);
    });
    const shadowGeometry = new T.PlaneGeometry(1, 1);
    const shadowMaterial = new T.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false });
    function addGroundShadow(parent, width, length, material = shadowMaterial) {
      const shadow = new T.Mesh(shadowGeometry, material);
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.045;
      shadow.scale.set(width, length, 1);
      parent.add(shadow);
      return shadow;
    }
    const renderer = new T.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(innerWidth, innerHeight);
    renderer.setClearColor(0xd7e3e5);
    root.appendChild(renderer.domElement);
    const scene = new T.Scene();
    scene.background = skyTexture;
    scene.fog = new T.Fog(0xd7e3e5, 400, 1100);
    const camera = new T.PerspectiveCamera(54, innerWidth / innerHeight, 0.1, 1500);
    function resizeCamera() {
      camera.fov = isTouch() && innerWidth > innerHeight ? 90 : 54;
      camera.aspect = innerWidth / innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(innerWidth, innerHeight);
    }
    resizeCamera();
    scene.add(new T.HemisphereLight(0xeaf4ff, 0x777c70, 1.15));
    const sun = new T.DirectionalLight(0xffedd6, 1.45);
    sun.position.set(-80, 180, 90);
    scene.add(sun);
    pavementTexture.repeat.set(250, 250);
    const ground = new T.Mesh(new T.PlaneGeometry(2000, 2000), new T.MeshLambertMaterial({ color: 0xd4d3c9, map: pavementTexture }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.07;
    scene.add(ground);

    const origin = { lon: 121.5645, lat: 25.03425 };
    const project = p => ({ x: (p[0] - origin.lon) * 100900, z: (origin.lat - p[1]) * 111320 });
    const buildings = [];
    const roads = [];
    const paths = [];
    const pedestrianPaths = [];
    const featureRegistry = new Map();
    const colors = [0xcbd6d6, 0xe2ddd1, 0xd5d3ca, 0xc1cfce, 0xd2d8d1, 0xe0dcd2];
    const facadeTextures = [facadeTexture, glassFacadeTexture, apartmentTexture];
    const buildingMaterials = colors.map((color, i) => new T.MeshLambertMaterial({ color, map: facadeTextures[i % facadeTextures.length] }));
    const edgeMaterial = new T.LineBasicMaterial({ color: 0x747e7d, transparent: true, opacity: 0.22 });
    const roadMaterial = new T.MeshLambertMaterial({ color: 0xb6b8b7, map: asphaltTexture });
    const pathMaterial = new T.MeshLambertMaterial({ color: 0xc9cbc5 });
    const lineMaterial = new T.MeshBasicMaterial({ color: 0xffffff, map: dashTexture, alphaTest: 0.5 });
    const crossingMaterial = new T.MeshBasicMaterial({ color: 0xffffff, map: crossingTexture, alphaTest: 0.5 });
    const streetMaterials = {
      pole: new T.MeshLambertMaterial({ color: 0x717c77 }),
      dark: new T.MeshLambertMaterial({ color: 0x29332f }),
      yellow: new T.MeshLambertMaterial({ color: 0xe7be3e }),
      lamp: new T.MeshBasicMaterial({ color: 0xf2eed5 }),
      curb: new T.MeshLambertMaterial({ color: 0xc5c4b8 }),
      plants: new T.MeshLambertMaterial({ color: 0x658465 })
    };
    const signalMaterials = Array.from({ length: 2 }, () => [
      new T.MeshBasicMaterial({ color: 0xff4040 }),
      new T.MeshBasicMaterial({ color: 0x684d17 }),
      new T.MeshBasicMaterial({ color: 0x164431 })
    ]);
    function updateSignals(time) {
      const phase = time % 32;
      for (let axis = 0; axis < 2; axis++) {
        const green = axis === 0 ? phase < 13 : phase >= 16 && phase < 29;
        const amber = axis === 0 ? phase >= 13 && phase < 16 : phase >= 29;
        signalMaterials[axis][0].color.setHex(!green && !amber ? 0xff4040 : 0x581b1b);
        signalMaterials[axis][1].color.setHex(amber ? 0xffb52b : 0x684d17);
        signalMaterials[axis][2].color.setHex(green ? 0x43f293 : 0x164431);
      }
    }
    const roadTypes = new Set(['motorway', 'motorway_link', 'trunk', 'trunk_link', 'primary', 'primary_link', 'secondary', 'secondary_link', 'tertiary', 'tertiary_link', 'residential', 'unclassified', 'living_street', 'service']);
    const geometryBox = new T.BoxGeometry(1, 1, 1);
    function box(parent, width, height, depth, x, y, z, color) {
      const mesh = new T.Mesh(geometryBox, new T.MeshLambertMaterial({ color }));
      mesh.scale.set(width, height, depth);
      mesh.position.set(x, y, z);
      parent.add(mesh);
      return mesh;
    }
    function scaleUVs(geometry, u, v) {
      const uv = geometry.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v);
      uv.needsUpdate = true;
    }
    function mapBuildingUVs(geometry, height) {
      const positions = geometry.getAttribute('position'), normals = geometry.getAttribute('normal');
      const uv = new Float32Array(positions.count * 2);
      const rows = Math.max(1, Math.round(height / 3.4));
      for (let i = 0; i < positions.count; i += 3) {
        if (Math.abs(normals.getY(i)) > 0.9) {
          for (let j = 0; j < 3; j++) { uv[(i + j) * 2] = 0.02; uv[(i + j) * 2 + 1] = 0.02; }
          continue;
        }
        const points = [0, 1, 2].map(j => ({ x: positions.getX(i + j), z: positions.getZ(i + j) }));
        const first = points[0];
        const other = points.find(p => Math.hypot(p.x - first.x, p.z - first.z) > 0.001);
        if (!other) continue;
        const start = first.x < other.x || (first.x === other.x && first.z < other.z) ? first : other;
        const end = start === first ? other : first;
        const dx = end.x - start.x, dz = end.z - start.z, length = Math.hypot(dx, dz);
        const columns = Math.max(1, Math.round(length / 3.4));
        for (let j = 0; j < 3; j++) {
          uv[(i + j) * 2] = ((points[j].x - start.x) * dx + (points[j].z - start.z) * dz) / (length * length) * columns / 4;
          uv[(i + j) * 2 + 1] = positions.getY(i + j) / height * rows / 4;
        }
      }
      geometry.setAttribute('uv', new T.BufferAttribute(uv, 2));
    }
    function roadSegment(a, b, width, material, y, parent = scene) {
      const dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz);
      if (length < 0.5) return;
      const geometry = new T.PlaneGeometry(width, length);
      if (material === roadMaterial) scaleUVs(geometry, width / 8, length / 8);
      if (material === lineMaterial) scaleUVs(geometry, 1, length / 8);
      if (material === crossingMaterial) scaleUVs(geometry, width / 4, 1);
      const road = new T.Mesh(geometry, material);
      road.rotation.x = -Math.PI / 2;
      road.rotation.z = Math.atan2(dx, dz);
      road.position.set((a.x + b.x) / 2, y, (a.z + b.z) / 2);
      parent.add(road);
      return length;
    }
    function addFeature(feature, tileKey) {
      const id = String(feature.id);
      const existing = featureRegistry.get(id);
      if (existing) { existing.tiles.add(tileKey); return existing; }
      const pts = feature.points.map(project);
      const group = new T.Group();
      const record = { id, group, tiles: new Set([tileKey]), building: null, road: null, paths: [], pedestrianPaths: [] };
      if (feature.building && pts.length >= 4) {
        const heightTag = parseFloat(feature.height);
        const levels = parseFloat(feature.levels);
        const landmarkPodium = feature.name === '台北101' || feature.name === '南山廣場';
        const height = landmarkPodium ? (feature.name === '台北101' ? 18 : 25) : Math.max(8, Math.min(300, Number.isFinite(heightTag) ? heightTag : Number.isFinite(levels) ? levels * 3.2 : 18));
        const shape = new T.Shape();
        pts.forEach((p, i) => i ? shape.lineTo(p.x, -p.z) : shape.moveTo(p.x, -p.z));
        shape.closePath();
        const geometry = new T.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
        geometry.rotateX(-Math.PI / 2);
        mapBuildingUVs(geometry, height);
        const mesh = new T.Mesh(geometry, buildingMaterials[buildings.length % buildingMaterials.length]);
        group.add(mesh);
        const edges = new T.LineSegments(new T.EdgesGeometry(geometry, 35), edgeMaterial);
        group.add(edges);
        const bounds = {
          minX: Math.min(...pts.map(p => p.x)), maxX: Math.max(...pts.map(p => p.x)),
          minZ: Math.min(...pts.map(p => p.z)), maxZ: Math.max(...pts.map(p => p.z))
        };
        record.building = { pts, height, name: feature.name, bounds, mesh };
        buildings.push(record.building);
      } else if (feature.highway) {
        const drivable = roadTypes.has(feature.highway);
        const width = drivable ? (['motorway', 'trunk', 'primary'].includes(feature.highway) ? 14 : feature.highway === 'secondary' ? 12 : 8) : 2.2;
        const bounds = {
          minX: Math.min(...pts.map(p => p.x)), maxX: Math.max(...pts.map(p => p.x)),
          minZ: Math.min(...pts.map(p => p.z)), maxZ: Math.max(...pts.map(p => p.z))
        };
        record.road = { pts, width, drivable, name: feature.name, bounds, labelOnly: !!feature.labelOnly };
        roads.push(record.road);
        for (let i = 1; !feature.labelOnly && i < pts.length; i++) {
          const a = pts[i - 1], b = pts[i];
          const length = roadSegment(a, b, width, drivable ? roadMaterial : pathMaterial, drivable ? 0.01 : 0.025, group);
          if (!length) continue;
          if (drivable && length > 16) {
            const path = { a, b, length };
            paths.push(path); record.paths.push(path);
            if (length > 24) roadSegment(a, b, 0.12, lineMaterial, 0.035, group);
          }
          if (length > 10) {
            const path = { a, b, length, offset: drivable ? width / 2 + 1.3 : 0 };
            pedestrianPaths.push(path); record.pedestrianPaths.push(path);
          }
        }
      }
      featureRegistry.set(id, record);
      return record;
    }
    for (const feature of window.TAIPEI_MAP) addFeature(feature, '0,0');
    if (!paths.length || !buildings.length) throw new Error('地圖資料不完整，無法開始遊戲。');
    const mapRender = new T.Group();
    scene.add(mapRender);
    function streetBox(parent, material, width, height, depth, x, y, z, angle = 0) {
      const mesh = new T.Mesh(new T.BoxGeometry(width, height, depth), material);
      mesh.position.set(x, y, z);
      mesh.rotation.y = angle;
      parent.add(mesh);
    }
    function createCrossings() {
      const junctions = new Map(), crossings = new T.Group(), lamps = [];
      for (const record of featureRegistry.values()) {
        const road = record.road;
        if (!road || !road.drivable || road.labelOnly) continue;
        for (let i = 1; i < road.pts.length; i++) {
          const a = road.pts[i - 1], b = road.pts[i], dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz);
          if (length < 25) continue;
          const ux = dx / length, uz = dz / length, nx = -uz, nz = ux;
          if (road.width >= 12 && length > 45) {
            const medianLength = length - 30, x = (a.x + b.x) / 2, z = (a.z + b.z) / 2;
            if (clearAt(x, z, 0.6)) {
              const angle = Math.atan2(ux, uz);
              streetBox(crossings, streetMaterials.curb, 0.85, 0.22, medianLength, x, 0.11, z, angle);
              streetBox(crossings, streetMaterials.plants, 0.58, 0.16, medianLength - 1, x, 0.3, z, angle);
            }
          }
          const count = Math.floor(length / 55);
          for (let j = 0; j < count && lamps.length < 300; j++) {
            const t = (j + 0.5) / count, side = j % 2 ? -1 : 1;
            const x = a.x + dx * t + nx * (road.width / 2 + 1.2) * side;
            const z = a.z + dz * t + nz * (road.width / 2 + 1.2) * side;
            if (!clearAt(x, z, 0.3) || lamps.some(p => Math.hypot(p.x - x, p.z - z) < 25)) continue;
            lamps.push({ x, z });
            streetBox(crossings, streetMaterials.pole, 0.16, 7, 0.16, x, 3.5, z);
            for (let stripe = 0; stripe < 4; stripe++) streetBox(crossings, stripe % 2 ? streetMaterials.dark : streetMaterials.yellow, 0.19, 0.18, 0.19, x, 0.12 + stripe * 0.18, z);
            const angle = Math.atan2(-nx, -nz);
            streetBox(crossings, streetMaterials.pole, 0.12, 0.12, 1.9, x - nx * side * 0.9, 6.95, z - nz * side * 0.9, angle);
            streetBox(crossings, streetMaterials.lamp, 0.45, 0.12, 0.65, x - nx * side * 1.8, 6.85, z - nz * side * 1.8, angle);
          }
        }
        for (let i = 0; i < road.pts.length; i++) {
          const point = road.pts[i], key = `${Math.round(point.x * 10)},${Math.round(point.z * 10)}`;
          let junction = junctions.get(key);
          if (!junction) { junction = { point, directions: [], names: new Set() }; junctions.set(key, junction); }
          if (road.name) junction.names.add(road.name);
          for (const neighbor of [road.pts[i - 1], road.pts[i + 1]]) {
            if (!neighbor) continue;
            const dx = neighbor.x - point.x, dz = neighbor.z - point.z, length = Math.hypot(dx, dz);
            if (length < 10) continue;
            const dir = { x: dx / length, z: dz / length, length, width: road.width };
            const existing = junction.directions.find(d => d.x * dir.x + d.z * dir.z > 0.97);
            if (!existing) junction.directions.push(dir);
            else if (length > existing.length) Object.assign(existing, dir);
          }
        }
      }
      const signalPoles = [];
      for (const junction of junctions.values()) {
        if (junction.directions.length < 3 || (junction.names.size < 2 && junction.directions.length < 4)) continue;
        for (const dir of junction.directions) {
          const offset = Math.max(7, dir.width / 2 + 3);
          if (dir.length < offset + 2) continue;
          const x = junction.point.x + dir.x * offset, z = junction.point.z + dir.z * offset;
          if (!clearAt(x, z, 0.5)) continue;
          roadSegment({ x: x - dir.x * 1.5, z: z - dir.z * 1.5 }, { x: x + dir.x * 1.5, z: z + dir.z * 1.5 }, dir.width * 0.8, crossingMaterial, 0.04, crossings);
          const nx = -dir.z, nz = dir.x;
          const px = x + nx * (dir.width / 2 + 1.1), pz = z + nz * (dir.width / 2 + 1.1);
          if (signalPoles.length >= 180 || !clearAt(px, pz, 0.35) || signalPoles.some(p => Math.hypot(p.x - px, p.z - pz) < 5)) continue;
          signalPoles.push({ x: px, z: pz });
          const angle = Math.atan2(-nx, -nz), hx = px - nx * 2.2, hz = pz - nz * 2.2;
          streetBox(crossings, streetMaterials.pole, 0.2, 6, 0.2, px, 3, pz);
          streetBox(crossings, streetMaterials.pole, 0.16, 0.16, 2.5, px - nx * 1.2, 5.85, pz - nz * 1.2, angle);
          streetBox(crossings, streetMaterials.dark, 1.65, 0.65, 0.4, hx, 5.55, hz, Math.atan2(-nx, -nz) + Math.PI / 2);
          const axis = Math.abs(dir.x) > Math.abs(dir.z) ? 0 : 1;
          for (let lamp = 0; lamp < 3; lamp++) {
            const along = (lamp - 1) * 0.5;
            for (const side of [-1, 1]) {
              streetBox(crossings, signalMaterials[axis][lamp], 0.33, 0.33, 0.06,
                hx + nx * along + dir.x * side * 0.22, 5.55, hz + nz * along + dir.z * side * 0.22,
                Math.atan2(-nx, -nz) + Math.PI / 2);
            }
          }
        }
      }
      return crossings;
    }
    function rebuildMapRender() {
      for (const object of mapRender.children) object.geometry.dispose();
      mapRender.clear();
      const batches = new Map();
      const crossings = createCrossings();
      for (const group of [...Array.from(featureRegistry.values(), record => record.group), crossings]) {
        for (const object of group.children) {
          let list = batches.get(object.material);
          if (!list) { list = []; batches.set(object.material, list); }
          object.updateMatrix();
          let geometry = object.geometry.clone();
          geometry.applyMatrix4(object.matrix);
          if (geometry.index) {
            const expanded = geometry.toNonIndexed();
            geometry.dispose(); geometry = expanded;
          }
          list.push({ geometry, line: object.isLineSegments });
        }
      }
      for (const object of crossings.children) object.geometry.dispose();
      for (const [material, list] of batches) {
        let length = 0;
        for (const item of list) length += item.geometry.getAttribute('position').count * 3;
        const positions = new Float32Array(length);
        const normals = list[0].line ? null : new Float32Array(length);
        const uvs = material.map ? new Float32Array(length / 3 * 2) : null;
        let offset = 0;
        for (const item of list) {
          const position = item.geometry.getAttribute('position');
          positions.set(position.array, offset);
          if (normals) normals.set(item.geometry.getAttribute('normal').array, offset);
          if (uvs) uvs.set(item.geometry.getAttribute('uv').array, offset / 3 * 2);
          offset += position.count * 3;
          item.geometry.dispose();
        }
        const geometry = new T.BufferGeometry();
        geometry.setAttribute('position', new T.BufferAttribute(positions, 3));
        if (normals) geometry.setAttribute('normal', new T.BufferAttribute(normals, 3));
        if (uvs) geometry.setAttribute('uv', new T.BufferAttribute(uvs, 2));
        mapRender.add(list[0].line ? new T.LineSegments(geometry, material) : new T.Mesh(geometry, material));
      }
    }
    rebuildMapRender();

    const taipei101 = project([121.56447, 25.03396]);
    function addTaipei101() {
      const tower = new T.Group();
      tower.position.set(taipei101.x, 0, taipei101.z);
      const glass = new T.MeshPhongMaterial({ color: 0xb3d1d1, map: towerTexture, specular: 0x6a9296, shininess: 45, emissive: 0x253d3e });
      const trim = new T.MeshLambertMaterial({ color: 0xadc3b1 });
      const coreGeometry = new T.BoxGeometry(28, 365, 28);
      scaleUVs(coreGeometry, 2, 30);
      const core = new T.Mesh(coreGeometry, glass);
      core.position.y = 18 + 365 / 2;
      tower.add(core);
      const baseGeometry = new T.CylinderGeometry(24, 21, 42, 4);
      scaleUVs(baseGeometry, 4, 3.5);
      const base = new T.Mesh(baseGeometry, glass);
      base.rotation.y = Math.PI / 4; base.position.y = 39;
      tower.add(base);
      for (let i = 0; i < 8; i++) {
        const tierGeometry = new T.CylinderGeometry(28, 21, 38, 4);
        scaleUVs(tierGeometry, 4, 3);
        const tier = new T.Mesh(tierGeometry, glass);
        tier.rotation.y = Math.PI / 4; tier.position.y = 79 + i * 38;
        tower.add(tier);
        const band = new T.Mesh(new T.BoxGeometry(40, 2, 40), trim);
        band.position.y = 98 + i * 38;
        tower.add(band);
      }
      const crown = new T.Mesh(new T.CylinderGeometry(7, 18, 22, 4), trim);
      crown.rotation.y = Math.PI / 4; crown.position.y = 375;
      tower.add(crown);
      const spire = new T.Mesh(new T.CylinderGeometry(0.5, 3, 122, 8), trim);
      spire.position.y = 447;
      tower.add(spire);
      scene.add(tower);
      const r = 20;
      const pts = [
        { x: taipei101.x - r, z: taipei101.z - r }, { x: taipei101.x + r, z: taipei101.z - r },
        { x: taipei101.x + r, z: taipei101.z + r }, { x: taipei101.x - r, z: taipei101.z + r },
        { x: taipei101.x - r, z: taipei101.z - r }
      ];
      buildings.push({ pts, height: 386, name: '台北101主塔', bounds: { minX: taipei101.x - r, maxX: taipei101.x + r, minZ: taipei101.z - r, maxZ: taipei101.z + r }, mesh: core });
    }
    addTaipei101();
    const nanshan = project([121.5669, 25.0344]);
    function addNanshan() {
      const geometry = new T.CylinderGeometry(18, 27, 247, 6);
      scaleUVs(geometry, 12, 12);
      const glass = new T.MeshPhongMaterial({ color: 0xb2c9ca, map: glassFacadeTexture, specular: 0x728e96, shininess: 55 });
      const roof = new T.MeshLambertMaterial({ color: 0x98adae });
      const tower = new T.Mesh(geometry, [glass, roof, roof]);
      tower.position.set(nanshan.x, 148.5, nanshan.z);
      tower.rotation.y = Math.PI / 6;
      scene.add(tower);
      const r = 27;
      const pts = [
        { x: nanshan.x - r, z: nanshan.z - r }, { x: nanshan.x + r, z: nanshan.z - r },
        { x: nanshan.x + r, z: nanshan.z + r }, { x: nanshan.x - r, z: nanshan.z + r },
        { x: nanshan.x - r, z: nanshan.z - r }
      ];
      buildings.push({ pts, height: 272, name: '台北南山廣場主塔', bounds: { minX: nanshan.x - r, maxX: nanshan.x + r, minZ: nanshan.z - r, maxZ: nanshan.z + r }, mesh: tower });
    }
    addNanshan();

    function polygonContains(x, z, pts) {
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const a = pts[i], b = pts[j];
        if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) inside = !inside;
      }
      return inside;
    }
    function closestWall(x, z, building) {
      let best = Infinity, nx = 0, nz = 0;
      for (let i = 1; i < building.pts.length; i++) {
        const a = building.pts[i - 1], b = building.pts[i];
        const dx = b.x - a.x, dz = b.z - a.z;
        const denom = dx * dx + dz * dz;
        if (!denom) continue;
        const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / denom));
        const vx = x - (a.x + dx * t), vz = z - (a.z + dz * t);
        const d = Math.hypot(vx, vz);
        if (d < best) { best = d; nx = d > 0.0001 ? vx / d : -dz / Math.sqrt(denom); nz = d > 0.0001 ? vz / d : dx / Math.sqrt(denom); }
      }
      const inside = polygonContains(x, z, building.pts);
      return { distance: best, nx: inside ? -nx : nx, nz: inside ? -nz : nz, inside };
    }
    function nearBuilding(x, z, building, radius) {
      const b = building.bounds;
      return x >= b.minX - radius && x <= b.maxX + radius && z >= b.minZ - radius && z <= b.maxZ + radius;
    }
    function resolveBuildings(position, radius, feet) {
      let contact = null;
      for (const building of buildings) {
        if (feet >= building.height - 0.03) continue;
        if (!nearBuilding(position.x, position.z, building, radius + 0.8)) continue;
        const wall = closestWall(position.x, position.z, building);
        if (wall.inside || wall.distance < radius) {
          const push = wall.inside ? radius + wall.distance : radius - wall.distance;
          position.x += wall.nx * push;
          position.z += wall.nz * push;
          contact = wall;
        } else if (wall.distance < radius + 0.8) contact = wall;
      }
      return contact;
    }
    function clearAt(x, z, radius = 1.5) {
      return buildings.every(b => {
        if (!nearBuilding(x, z, b, radius)) return true;
        const w = closestWall(x, z, b);
        return !w.inside && w.distance > radius;
      });
    }
    let streetLabels = [];
    const streetSigns = new T.Group();
    scene.add(streetSigns);
    function rebuildStreetLabels(centerX, centerZ) {
      streetSigns.traverse(object => {
        if (object.isSprite) object.material.map.dispose();
        if (object.material) object.material.dispose();
      });
      streetSigns.clear();
      const streetByName = new Map();
      for (const road of roads) {
        if (!road.drivable || !road.name) continue;
        for (let i = 1; i < road.pts.length; i++) {
          const a = road.pts[i - 1], b = road.pts[i], length = Math.hypot(b.x - a.x, b.z - a.z);
          const midpoint = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
          if (length < 8 || Math.abs(midpoint.x - centerX) > 750 || Math.abs(midpoint.z - centerZ) > 750) continue;
          const previous = streetByName.get(road.name);
          if (!previous || length > previous.length) streetByName.set(road.name, { name: road.name, a, b, length, width: road.width });
        }
      }
      streetLabels = [...streetByName.values()].sort((a, b) => b.width - a.width || b.length - a.length);
      for (const street of streetLabels) {
        const dx = (street.b.x - street.a.x) / street.length, dz = (street.b.z - street.a.z) / street.length;
        let location = null;
        for (const t of [0.5, 0.3, 0.7]) {
          for (const side of [-1, 1]) {
            const x = street.a.x + dx * street.length * t - dz * (street.width / 2 + 1) * side;
            const z = street.a.z + dz * street.length * t + dx * (street.width / 2 + 1) * side;
            if (clearAt(x, z, 0.4)) { location = { x, z }; break; }
          }
          if (location) break;
        }
        if (!location) continue;
        const pole = box(streetSigns, 0.13, 3.2, 0.13, location.x, 1.6, location.z, 0x637670);
        const signCanvas = document.createElement('canvas');
        signCanvas.width = 512; signCanvas.height = 192;
        const c = signCanvas.getContext('2d');
        c.fillStyle = '#206746'; c.fillRect(4, 4, 504, 184);
        c.strokeStyle = '#ebf4dd'; c.lineWidth = 6; c.strokeRect(7, 7, 498, 178);
        c.fillStyle = '#f6f8e9'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = 'bold 68px "Microsoft JhengHei", sans-serif'; c.fillText(street.name, 256, 96, 470);
        const sign = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(signCanvas), transparent: true }));
        sign.position.set(pole.position.x, 3.5, pole.position.z);
        sign.scale.set(5.2, 1.95, 1);
        streetSigns.add(sign);
      }
    }
    const spawn = project([121.5629648, 25.0362577]);
    function nearestPathPoint(path, point) {
      const dx = path.b.x - path.a.x, dz = path.b.z - path.a.z;
      const t = Math.max(0, Math.min(0.999, ((point.x - path.a.x) * dx + (point.z - path.a.z) * dz) / (path.length * path.length)));
      return { t, distance: Math.hypot(path.a.x + dx * t - point.x, path.a.z + dz * t - point.z) };
    }
    paths.sort((a, b) => nearestPathPoint(a, spawn).distance - nearestPathPoint(b, spawn).distance);
    const trafficPaths = [];
    for (const path of paths) {
      const dx = (path.b.x - path.a.x) / path.length, dz = (path.b.z - path.a.z) / path.length;
      for (const lane of [-1.5, 1.5]) {
        let start = null, previous = null;
        const steps = Math.ceil(path.length / 2);
        for (let i = 0; i <= steps; i++) {
          const point = { x: path.a.x + dx * path.length * i / steps - dz * lane, z: path.a.z + dz * path.length * i / steps + dx * lane };
          const safe = Math.abs(point.x) <= 265 && Math.abs(point.z) <= 245 && clearAt(point.x, point.z, 3.5);
          if (safe) {
            if (!start) start = point;
            previous = point;
          }
          if ((!safe || i === steps) && start && previous) {
            const length = Math.hypot(previous.x - start.x, previous.z - start.z);
            if (length >= 12) trafficPaths.push({ a: start, b: previous, length });
            start = null; previous = null;
          }
        }
      }
    }
    if (!trafficPaths.length) throw new Error('無法建立安全的車輛路線。');
    const player = { x: spawn.x, y: 0, z: spawn.z, vy: 0, vx: 0, vz: 0, grounded: true, wall: null, vehicle: null };
    rebuildStreetLabels(player.x, player.z);
    const avatar = new T.Group();
    const plushGeometry = new T.SphereGeometry(1, 16, 12);
    function plush(x, y, z, sx, sy, sz, color, angle = 0) {
      const mesh = new T.Mesh(plushGeometry, new T.MeshLambertMaterial({ color, map: color === brown || color === cream ? plushTexture : null }));
      mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz); mesh.rotation.z = angle;
      avatar.add(mesh);
      return mesh;
    }
    const brown = 0xa97759, cream = 0xe7d59a, dark = 0x202c2b;
    plush(0, 0.94, 0, 0.47, 0.62, 0.34, brown);
    plush(0, 0.96, -0.315, 0.3, 0.38, 0.06, cream);
    plush(0, 1.8, 0, 0.53, 0.53, 0.42, brown);
    plush(-0.57, 1.78, 0, 0.34, 0.22, 0.19, brown, -0.55);
    plush(0.57, 1.78, 0, 0.34, 0.22, 0.19, brown, 0.55);
    plush(-0.62, 1.81, -0.1, 0.25, 0.12, 0.12, cream, -0.55);
    plush(0.62, 1.81, -0.1, 0.25, 0.12, 0.12, cream, 0.55);
    plush(0, 1.58, -0.39, 0.37, 0.25, 0.2, cream);
    plush(0, 1.64, -0.57, 0.16, 0.14, 0.1, dark);
    for (const x of [-0.2, 0.2]) {
      plush(x, 1.94, -0.35, 0.1, 0.14, 0.055, 0xf7f7e9);
      plush(x, 1.94, -0.4, 0.048, 0.075, 0.025, dark);
    }
    function limb(x, jointY, meshY, sx, sy, sz, angle = 0) {
      const joint = new T.Group();
      joint.position.set(x, jointY, 0);
      joint.rotation.z = angle;
      const mesh = plush(0, 0, 0, sx, sy, sz, brown);
      avatar.remove(mesh);
      mesh.position.y = meshY;
      joint.add(mesh);
      avatar.add(joint);
      return joint;
    }
    const leftArm = limb(-0.49, 1.25, -0.27, 0.15, 0.42, 0.16, -0.2);
    const rightArm = limb(0.49, 1.25, -0.27, 0.15, 0.42, 0.16, 0.2);
    const leftLeg = limb(-0.23, 0.58, -0.28, 0.23, 0.32, 0.27);
    const rightLeg = limb(0.23, 0.58, -0.28, 0.23, 0.32, 0.27);
    const tail = plush(0, 0.65, 0.36, 0.12, 0.24, 0.12, brown, -0.4);
    scene.add(avatar);
    const avatarShadow = addGroundShadow(scene, 2.4, 1.8, shadowMaterial.clone());

    const vehicles = [], pedestrians = [];
    const carModels = [
      { name: 'Toyota Corolla', type: 'sedan', color: 0xe5ddd1, width: 1.95, length: 4.3, body: 0.62, cabin: 0.65, roof: 2.15 },
      { name: 'Porsche 911', type: 'sports', color: 0xd86f4f, width: 2.05, length: 4.1, body: 0.48, cabin: 0.42, roof: 1.65 },
      { name: 'Honda CR-V', type: 'suv', color: 0x6a9299, width: 2.05, length: 4.45, body: 0.82, cabin: 0.8, roof: 2.55 },
      { name: 'Tesla Model 3', type: 'sedan', color: 0xdddddc, width: 2.0, length: 4.45, body: 0.58, cabin: 0.54, roof: 2.2 },
      { name: 'BMW M4', type: 'sports', color: 0x526d7d, width: 2.05, length: 4.35, body: 0.52, cabin: 0.5, roof: 1.85 },
      { name: 'Nissan March', type: 'hatchback', color: 0xe8b663, width: 1.78, length: 3.65, body: 0.63, cabin: 0.7, roof: 2.1 }
    ];
    const carLabels = new Map();
    function modelLabel(name) {
      if (!carLabels.has(name)) {
        const canvas = document.createElement('canvas');
        canvas.width = 256; canvas.height = 64;
        const c = canvas.getContext('2d');
        c.fillStyle = 'rgba(20, 45, 40, 0.85)';
        c.fillRect(4, 8, 248, 48);
        c.fillStyle = '#f6f7e9'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = 'bold 22px sans-serif'; c.fillText(name, 128, 32, 235);
        const texture = new T.CanvasTexture(canvas);
        carLabels.set(name, new T.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
      }
      const sprite = new T.Sprite(carLabels.get(name));
      sprite.scale.set(3.2, 0.8, 1);
      return sprite;
    }
    const tireGeometry = new T.CylinderGeometry(0.36, 0.36, 0.25, 16);
    const hubGeometry = new T.CylinderGeometry(0.21, 0.21, 0.27, 16);
    const hubTexture = canvasTexture(128, 128, c => {
      c.fillStyle = '#303d3e'; c.fillRect(0, 0, 128, 128);
      c.fillStyle = '#a8b3b0'; c.beginPath(); c.arc(64, 64, 59, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#465456'; c.beginPath(); c.arc(64, 64, 48, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#c6cfcb'; c.lineWidth = 9;
      for (let i = 0; i < 5; i++) {
        const angle = i * Math.PI * 2 / 5;
        c.beginPath(); c.moveTo(64, 64); c.lineTo(64 + Math.cos(angle) * 47, 64 + Math.sin(angle) * 47); c.stroke();
      }
      c.fillStyle = '#d1d9d4'; c.beginPath(); c.arc(64, 64, 10, 0, Math.PI * 2); c.fill();
    });
    const hubMaterial = new T.MeshLambertMaterial({ map: hubTexture });
    const carDetailMaterial = new T.MeshPhongMaterial({ vertexColors: true, specular: 0x555d5b, shininess: 35 });
    function addCarDetails(parent, parts) {
      const positions = [], normals = [], colors = [];
      for (const part of parts) {
        const geometry = geometryBox.toNonIndexed();
        geometry.scale(part.w, part.h, part.d);
        geometry.translate(part.x, part.y, part.z);
        positions.push(...geometry.getAttribute('position').array);
        normals.push(...geometry.getAttribute('normal').array);
        const color = new T.Color(part.color);
        for (let i = 0; i < geometry.getAttribute('position').count; i++) colors.push(color.r, color.g, color.b);
        geometry.dispose();
      }
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
      geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
      const mesh = new T.Mesh(geometry, carDetailMaterial);
      mesh.userData.ownedGeometry = true;
      parent.add(mesh);
    }
    function profileMesh(parent, points, width, material) {
      const shape = new T.Shape();
      points.forEach(([x, y], i) => i ? shape.lineTo(x, y) : shape.moveTo(x, y));
      shape.closePath();
      const bevel = Math.min(0.06, width / 4);
      const geometry = new T.ExtrudeGeometry(shape, { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 });
      geometry.rotateY(Math.PI / 2);
      geometry.translate(-width / 2 + bevel, 0, 0);
      const mesh = new T.Mesh(geometry, material);
      mesh.userData.ownedGeometry = true;
      parent.add(mesh);
      return mesh;
    }
    function makeCar(path, index, preferred = (index * 0.23) % 1) {
      const model = carModels[index % carModels.length];
      const dir = index % 2 ? -1 : 1;
      const heading = Math.atan2(-(path.b.x - path.a.x) * dir, -(path.b.z - path.a.z) * dir);
      let progress = null;
      for (let sample = 0; sample < 10; sample++) {
        const candidate = (preferred + sample / 10) % 1;
        const x = path.a.x + (path.b.x - path.a.x) * candidate, z = path.a.z + (path.b.z - path.a.z) * candidate;
        if (Math.hypot(x - player.x, z - player.z) < 4 || !clearAt(x, z, 2.45)) continue;
        if (vehicles.some(other => carsOverlap({ model }, x, z, heading, other))) continue;
        if (pedestrians.some(person => carCircleOverlap({ model }, x, z, heading, person.group.position.x, person.group.position.z, 0.5))) continue;
        progress = candidate; break;
      }
      if (progress === null) return null;
      const group = new T.Group();
      addGroundShadow(group, model.width * 1.8, model.length * 1.45);
      const bodyY = 0.35 + model.body / 2;
      const cabinY = 0.35 + model.body + model.cabin / 2;
      const top = 0.35 + model.body;
      profileMesh(group, [
        [-model.length / 2, 0.35], [model.length / 2, 0.35],
        [model.length / 2, bodyY], [model.length * 0.43, top - 0.08],
        [model.length * 0.3, top], [-model.length * 0.35, top - 0.015],
        [-model.length * 0.46, top - 0.1], [-model.length / 2, bodyY + 0.02]
      ], model.width, new T.MeshPhongMaterial({ color: model.color, specular: 0x7d8988, shininess: 60 }));
      profileMesh(group, [
        [-model.roof * 0.76, top], [model.roof * 0.68, top],
        [model.roof * (model.type === 'hatchback' || model.type === 'suv' ? 0.42 : 0.3), top + model.cabin],
        [-model.roof * 0.32, top + model.cabin]
      ], model.width * 0.84, new T.MeshPhongMaterial({ color: 0x547b81, specular: 0xa2c4cd, shininess: 80, transparent: true, opacity: 0.7 }));
      const driver = box(group, 0.32, 0.32, 0.32, -0.38, cabinY, -0.35, 0xd3a486);
      const dogDriver = new T.Group();
      const dogHead = new T.Mesh(plushGeometry, new T.MeshLambertMaterial({ color: brown }));
      dogHead.scale.set(0.25, 0.25, 0.23);
      dogDriver.add(dogHead);
      for (const x of [-0.25, 0.25]) {
        const ear = new T.Mesh(plushGeometry, new T.MeshLambertMaterial({ color: brown }));
        ear.scale.set(0.16, 0.1, 0.1); ear.position.x = x; dogDriver.add(ear);
      }
      dogDriver.position.set(-0.38, cabinY + 0.04, -0.35);
      dogDriver.visible = false;
      group.add(dogDriver);
      box(group, model.width * 0.75, 0.08, model.roof * 0.7, 0, top + model.cabin, 0, model.color);
      const wheels = [];
      for (const x of [-model.width / 2, model.width / 2]) for (const z of [-model.length * 0.31, model.length * 0.31]) {
        const wheel = new T.Group();
        wheel.position.set(x, 0.36, z);
        const tire = new T.Mesh(tireGeometry, new T.MeshLambertMaterial({ color: 0x202827 }));
        tire.rotation.z = Math.PI / 2; wheel.add(tire);
        const hub = new T.Mesh(hubGeometry, hubMaterial);
        hub.rotation.z = Math.PI / 2; wheel.add(hub);
        group.add(wheel); wheels.push(wheel);
      }
      for (const x of [-0.62, 0.62]) {
        box(group, 0.36, 0.13, 0.08, x, bodyY + 0.04, -model.length / 2 - 0.04, 0xffedb5);
        box(group, 0.36, 0.13, 0.08, x, bodyY + 0.04, model.length / 2 + 0.04, 0xb64c3f);
      }
      box(group, model.width * 0.63, 0.15, 0.06, 0, bodyY - 0.08, -model.length / 2 - 0.035, 0x273b38);
      box(group, 0.48, 0.16, 0.04, 0, 0.45, model.length / 2 + 0.05, 0xebe8d7);
      const details = [];
      const addDetail = (w, h, d, x, y, z, color) => details.push({ w, h, d, x, y, z, color });
      for (let slat = 0; slat < 3; slat++) addDetail(model.width * 0.54, 0.018, 0.02, 0, bodyY - 0.13 + slat * 0.05, -model.length / 2 - 0.07, 0x9ca9a5);
      for (const side of [-1, 1]) {
        addDetail(0.025, 0.035, model.length * 0.28, side * model.width * 0.27, top + 0.015, -model.length * 0.33, 0xb9c2bd);
        addDetail(0.035, 0.035, model.length * 0.65, side * (model.width / 2 + 0.045), 0.4, 0, 0x394b48);
        addDetail(0.035, model.cabin * 0.75, 0.06, side * model.width * 0.425, top + model.cabin * 0.4, 0.08, 0x3c5353);
        addDetail(0.12, 0.06, 0.035, side * model.width * 0.38, bodyY + 0.05, -model.length / 2 - 0.08, 0xf1c47d);
      }
      addDetail(0.52, 0.14, 0.025, 0, 0.47, -model.length / 2 - 0.075, 0xe7e6d9);
      addCarDetails(group, details);
      const doors = {};
      for (const side of [-1, 1]) {
        const door = new T.Group();
        door.position.set(side * (model.width / 2 + 0.015), 0, -0.65);
        box(door, 0.07, model.body * 0.72, 1.35, 0, bodyY, 0.675, model.color);
        box(door, 0.09, 0.06, 0.28, side * 0.04, bodyY + model.body * 0.18, 1.02, 0x303d39);
        const glass = box(door, 0.05, model.cabin * 0.7, 1.18, 0, top + model.cabin * 0.36, 0.66, 0x709a9d);
        glass.material.transparent = true; glass.material.opacity = 0.45;
        box(door, 0.17, 0.14, 0.27, side * 0.1, top + 0.12, -0.03, model.color);
        group.add(door); doors[side] = door;
      }
      if (model.type === 'sports') box(group, model.width * 0.85, 0.1, 0.3, 0, bodyY + model.body * 0.6, model.length * 0.43, 0x333e3b);
      if (model.type === 'suv') for (const x of [-0.7, 0.7]) box(group, 0.08, 0.08, model.roof * 0.8, x, cabinY + model.cabin / 2 + 0.08, -0.15, 0x3e4d49);
      const label = modelLabel(model.name);
      label.position.y = 0.35 + model.body + model.cabin + 1.0;
      group.add(label);
      scene.add(group);
      const car = { group, driver, dogDriver, label, model, doors, wheels, path, progress, dir, speed: 5 + (index % 4), heading: 0, occupied: false, parked: false };
      setInitialActorPosition(car, true);
      vehicles.push(car);
      return car;
    }
    const nearbyTraffic = trafficPaths.map(path => ({ path, ...nearestPathPoint(path, spawn) })).sort((a, b) => a.distance - b.distance);
    for (const candidate of nearbyTraffic) {
      if (vehicles.length >= 18) break;
      makeCar(candidate.path, vehicles.length, candidate.t);
    }
    const pedestrianCapacity = 180;
    const freePedestrianSlots = Array.from({ length: pedestrianCapacity }, (_, i) => pedestrianCapacity - i - 1);
    function pedestrianMesh(geometry, material, multiplier = 1) {
      const mesh = new T.InstancedMesh(geometry, material, pedestrianCapacity * multiplier);
      mesh.count = 0;
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      scene.add(mesh);
      return mesh;
    }
    const personMaterial = new T.MeshLambertMaterial({ color: 0xffffff });
    const personSphere = new T.SphereGeometry(1, 10, 8);
    const personParts = {
      torso: pedestrianMesh(geometryBox, personMaterial),
      head: pedestrianMesh(personSphere, personMaterial),
      hair: pedestrianMesh(personSphere, personMaterial),
      hairBack: pedestrianMesh(geometryBox, personMaterial),
      arms: pedestrianMesh(geometryBox, personMaterial, 2),
      hands: pedestrianMesh(personSphere, personMaterial, 2),
      legs: pedestrianMesh(geometryBox, personMaterial, 2),
      shoes: pedestrianMesh(geometryBox, personMaterial, 2),
      shadow: pedestrianMesh(shadowGeometry, shadowMaterial)
    };
    const personPartMultipliers = { torso: 1, head: 1, hair: 1, hairBack: 1, arms: 2, hands: 2, legs: 2, shoes: 2, shadow: 1 };
    const personPartObject = new T.Object3D(), personPartMatrix = new T.Matrix4(), personShadowMatrix = new T.Matrix4(), hiddenPersonMatrix = new T.Matrix4().makeScale(0, 0, 0);
    function setPersonColor(mesh, index, color) {
      mesh.setColorAt(index, new T.Color(color));
      mesh.instanceColor.needsUpdate = true;
    }
    function updatePersonPart(mesh, index, parent, x, y, z, sx, sy, sz, rx = 0) {
      personPartObject.position.set(x, y, z);
      personPartObject.rotation.set(rx, 0, 0);
      personPartObject.scale.set(sx, sy, sz);
      personPartObject.updateMatrix();
      personPartMatrix.multiplyMatrices(parent, personPartObject.matrix);
      mesh.setMatrixAt(index, personPartMatrix);
    }
    function hidePersonParts(slot) {
      for (const [name, mesh] of Object.entries(personParts)) {
        const multiplier = personPartMultipliers[name];
        for (let i = 0; i < multiplier; i++) mesh.setMatrixAt(slot * multiplier + i, hiddenPersonMatrix);
      }
    }
    function renderPedestrians() {
      for (const person of pedestrians) {
        const group = person.group, slot = person.slot;
        if (Math.hypot(group.position.x - player.x, group.position.z - player.z) > 180) {
          if (person.visible !== false) { hidePersonParts(slot); person.visible = false; }
          continue;
        }
        person.visible = true;
        group.updateMatrix();
        const matrix = group.matrix, step = person.moving ? Math.sin(person.walkTime * 8) * 0.45 : 0;
        const width = person.slim ? 0.4 : 0.46;
        updatePersonPart(personParts.torso, slot, matrix, 0, 1.24, 0, width, 0.61, 0.24);
        updatePersonPart(personParts.head, slot, matrix, 0, 1.72, 0, 0.135, 0.17, 0.13);
        updatePersonPart(personParts.hair, slot, matrix, 0, 1.83, 0.015, 0.145, 0.095, 0.14);
        updatePersonPart(personParts.hairBack, slot, matrix, 0, 1.55, 0.095, person.longHair ? 0.27 : 0, 0.35, 0.11);
        for (let side = 0; side < 2; side++) {
          const sign = side ? 1 : -1, index = slot * 2 + side;
          const armAngle = sign * step, legAngle = -sign * step;
          const armX = sign * (width / 2 + 0.07);
          updatePersonPart(personParts.arms, index, matrix, armX, 1.49 - 0.21 * Math.cos(armAngle), -0.21 * Math.sin(armAngle), 0.12, 0.42, 0.15, armAngle);
          updatePersonPart(personParts.hands, index, matrix, armX, 1.49 - 0.46 * Math.cos(armAngle), -0.46 * Math.sin(armAngle), 0.065, 0.075, 0.06);
          updatePersonPart(personParts.legs, index, matrix, sign * 0.11, 0.94 - 0.42 * Math.cos(legAngle), -0.42 * Math.sin(legAngle), 0.17, 0.84, 0.2, legAngle);
          updatePersonPart(personParts.shoes, index, matrix, sign * 0.11, 0.94 - 0.85 * Math.cos(legAngle), -0.85 * Math.sin(legAngle) - 0.05, 0.18, 0.1, 0.28, legAngle);
        }
        personShadowMatrix.makeTranslation(group.position.x, 0, group.position.z);
        const shadowScale = 1.15 * Math.max(0.35, 1 - group.position.y / 8);
        updatePersonPart(personParts.shadow, slot, personShadowMatrix, 0, 0.045, 0, shadowScale, shadowScale, 1, -Math.PI / 2);
      }
      for (const mesh of Object.values(personParts)) mesh.instanceMatrix.needsUpdate = true;
    }
    function removePedestrian(person) {
      hidePersonParts(person.slot);
      for (const mesh of Object.values(personParts)) mesh.instanceMatrix.needsUpdate = true;
      freePedestrianSlots.push(person.slot);
      removeItem(pedestrians, person);
    }
    function makePedestrian(path, i, preferred = (i * 0.37) % 1) {
      if (!freePedestrianSlots.length) return null;
      const dx = (path.b.x - path.a.x) / path.length, dz = (path.b.z - path.a.z) / path.length;
      let progress = null;
      for (let sample = 0; sample < 10; sample++) {
        const candidate = (preferred + sample / 10) % 1;
        const x = path.a.x + (path.b.x - path.a.x) * candidate - dz * path.offset;
        const z = path.a.z + (path.b.z - path.a.z) * candidate + dx * path.offset;
        if (!clearAt(x, z, 0.4) || Math.hypot(x - player.x, z - player.z) < 1.5) continue;
        if (pedestrians.some(person => Math.hypot(x - person.group.position.x, z - person.group.position.z) < 1.2)) continue;
        if (vehicles.some(car => carCircleOverlap(car, car.group.position.x, car.group.position.z, car.heading, x, z, 0.5))) continue;
        progress = candidate; break;
      }
      if (progress === null) return null;
      const group = new T.Group();
      group.scale.y = [0.92, 0.96, 1, 1.04][i % 4];
      const slot = freePedestrianSlots.pop();
      const skin = [0xd6ac91, 0xc18d71, 0xe2bca2, 0xa9775e][i % 4];
      const hair = [0x272527, 0x3d302b, 0x292c2d, 0x584638][i % 4];
      const shirt = [0x718984, 0xb98076, 0xd4cabc, 0x637b91, 0x414d57, 0xa68f77, 0x8a9e90, 0xd1d2c8][i % 8];
      const pants = [0x39464d, 0x5b625e, 0x303b48, 0x7a7068, 0x465b68][i % 5];
      for (const [name, mesh] of Object.entries(personParts)) {
        const multiplier = personPartMultipliers[name];
        mesh.count = Math.max(mesh.count, (slot + 1) * multiplier);
        const color = name === 'head' || name === 'hands' ? skin : name === 'hair' || name === 'hairBack' ? hair : name === 'torso' || name === 'arms' ? shirt : name === 'legs' ? pants : 0x313539;
        if (name !== 'shadow') for (let side = 0; side < multiplier; side++) setPersonColor(mesh, slot * multiplier + side, color);
      }
      const person = { group, path, progress, slot, slim: i % 3 === 0, longHair: i % 4 < 2, walkTime: i * 0.7, moving: false, dir: i % 2 ? 1 : -1, speed: 1 + (i % 3) * 0.25 };
      setInitialActorPosition(person, false);
      pedestrians.push(person);
      return person;
    }
    function setInitialActorPosition(actor, isCar) {
      const p = actor.path, dx = (p.b.x - p.a.x) / p.length, dz = (p.b.z - p.a.z) / p.length;
      const offset = isCar ? 0 : p.offset;
      actor.group.position.set(p.a.x + (p.b.x - p.a.x) * actor.progress - dz * offset, 0, p.a.z + (p.b.z - p.a.z) * actor.progress + dx * offset);
      actor.heading = Math.atan2(-dx * actor.dir, -dz * actor.dir);
      actor.group.rotation.y = actor.heading;
    }
    const nearbyWalks = pedestrianPaths.map(path => ({ path, ...nearestPathPoint(path, spawn) })).sort((a, b) => a.distance - b.distance);
    for (const candidate of nearbyWalks) {
      if (pedestrians.length >= 60) break;
      makePedestrian(candidate.path, pedestrians.length, candidate.t);
    }
    function distanceSquared(ax, az, bx, bz) {
      return (ax - bx) ** 2 + (az - bz) ** 2;
    }
    function carCircleOverlap(car, carX, carZ, heading, x, z, radius) {
      const dx = x - carX, dz = z - carZ;
      const reach = (car.model.width + car.model.length) / 2 + radius;
      if (Math.abs(dx) > reach || Math.abs(dz) > reach) return false;
      const cos = Math.cos(heading), sin = Math.sin(heading);
      const localX = cos * dx - sin * dz, localZ = sin * dx + cos * dz;
      const outsideX = Math.max(0, Math.abs(localX) - car.model.width / 2);
      const outsideZ = Math.max(0, Math.abs(localZ) - car.model.length / 2);
      return outsideX * outsideX + outsideZ * outsideZ < radius * radius;
    }
    function carsOverlap(a, x, z, heading, b) {
      const dx = b.group.position.x - x, dz = b.group.position.z - z;
      if (Math.abs(dx) > 6 || Math.abs(dz) > 6) return false;
      const ca = Math.cos(heading), sa = Math.sin(heading), cb = Math.cos(b.heading), sb = Math.sin(b.heading);
      const aWidth = a.model.width / 2 + 0.05, aLength = a.model.length / 2 + 0.05;
      const bWidth = b.model.width / 2 + 0.05, bLength = b.model.length / 2 + 0.05;
      const axes = [[ca, -sa], [sa, ca], [cb, -sb], [sb, cb]];
      return axes.every(([ax, az]) => {
        const distance = Math.abs(dx * ax + dz * az);
        const aRadius = aWidth * Math.abs(ca * ax - sa * az) + aLength * Math.abs(sa * ax + ca * az);
        const bRadius = bWidth * Math.abs(cb * ax - sb * az) + bLength * Math.abs(sb * ax + cb * az);
        return distance < aRadius + bRadius;
      });
    }
    function approachingOverlap(nextOverlap, previousOverlap, oldDistance, newDistance) {
      return nextOverlap && (!previousOverlap || newDistance < oldDistance - 0.000001);
    }
    function carPositionBlocked(car, x, z, heading, includePlayer, ignorePedestrians = false) {
      const oldX = car.group.position.x, oldZ = car.group.position.z;
      for (const other of vehicles) {
        if (other === car) continue;
        const p = other.group.position;
        const next = carsOverlap(car, x, z, heading, other);
        if (next && approachingOverlap(next, carsOverlap(car, oldX, oldZ, car.heading, other), distanceSquared(oldX, oldZ, p.x, p.z), distanceSquared(x, z, p.x, p.z))) return true;
      }
      if (!ignorePedestrians) for (const person of pedestrians) {
        const p = person.group.position;
        const next = carCircleOverlap(car, x, z, heading, p.x, p.z, 0.4);
        if (next && approachingOverlap(next, carCircleOverlap(car, oldX, oldZ, car.heading, p.x, p.z, 0.4), distanceSquared(oldX, oldZ, p.x, p.z), distanceSquared(x, z, p.x, p.z))) return true;
      }
      if (includePlayer && active && !transition && !player.vehicle && player.y < 0.35 + car.model.body + car.model.cabin) {
        const next = carCircleOverlap(car, x, z, heading, player.x, player.z, 0.48);
        if (next && approachingOverlap(next, carCircleOverlap(car, oldX, oldZ, car.heading, player.x, player.z, 0.48), distanceSquared(oldX, oldZ, player.x, player.z), distanceSquared(x, z, player.x, player.z))) return true;
      }
      return false;
    }
    function launchPedestrians(car, oldX, oldZ, x, z, heading, speed) {
      const dx = x - oldX, dz = z - oldZ, distance = Math.hypot(dx, dz);
      if (distance < 0.0001 || speed < 2.5) return;
      const steps = Math.max(1, Math.ceil(distance / 0.3));
      for (const person of pedestrians) {
        const p = person.group.position;
        if (person.impact || p.y > 1.5) continue;
        let hit = false;
        for (let step = 0; step <= steps; step++) {
          const t = step / steps, cx = oldX + dx * t, cz = oldZ + dz * t;
          if (carCircleOverlap(car, cx, cz, heading, p.x, p.z, 0.4)) { hit = true; break; }
        }
        if (!hit || distanceSquared(x, z, p.x, p.z) >= distanceSquared(oldX, oldZ, p.x, p.z)) continue;
        const force = Math.min(13, 2 + speed * 0.7);
        person.impact = { vx: dx / distance * force, vz: dz / distance * force, vy: Math.min(8, 2.8 + speed * 0.3), state: 'air', time: 0 };
        person.moving = false;
      }
    }
    function resumePedestrian(person) {
      const pos = person.group.position;
      if (!clearAt(pos.x, pos.z, 0.5) || !loadedAt(pos.x, pos.z)) return false;
      if (vehicles.some(car => carCircleOverlap(car, car.group.position.x, car.group.position.z, car.heading, pos.x, pos.z, 0.6))) return false;
      if (pedestrians.some(other => other !== person && Math.hypot(other.group.position.x - pos.x, other.group.position.z - pos.z) < 0.9)) return false;
      if (!player.vehicle && Math.hypot(player.x - pos.x, player.z - pos.z) < 1) return false;
      const previous = person.path, baseAngle = Math.atan2(previous.b.z - previous.a.z, previous.b.x - previous.a.x);
      for (const length of [12, 8, 4]) for (let i = 0; i < 8; i++) {
        const angle = baseAngle + i * Math.PI / 4, dx = Math.cos(angle), dz = Math.sin(angle);
        let clear = true;
        for (let d = 1; d <= length; d++) {
          const x = pos.x + dx * d, z = pos.z + dz * d;
          if (!loadedAt(x, z) || !clearAt(x, z, 0.5)) { clear = false; break; }
        }
        if (!clear) continue;
        person.path = { a: { x: pos.x, z: pos.z }, b: { x: pos.x + dx * length, z: pos.z + dz * length }, length, offset: 0 };
        person.progress = 0; person.dir = 1;
        person.impact = null; person.group.rotation.z = 0; person.group.position.y = 0;
        return true;
      }
      return false;
    }
    function updateImpact(person, dt) {
      const impact = person.impact, pos = person.group.position;
      impact.time += dt;
      if (impact.state === 'air') {
        const x = pos.x + impact.vx * dt, z = pos.z + impact.vz * dt;
        if (loadedAt(x, z)) { pos.x = x; pos.z = z; }
        else { impact.vx = 0; impact.vz = 0; }
        impact.vy -= 18 * dt;
        pos.y += impact.vy * dt;
        const wall = resolveBuildings(pos, 0.45, pos.y);
        if (wall) {
          const toward = impact.vx * wall.nx + impact.vz * wall.nz;
          if (toward < 0) { impact.vx -= toward * wall.nx; impact.vz -= toward * wall.nz; }
        }
        person.group.rotation.z = Math.min(Math.PI / 2, impact.time * 4);
        if (pos.y <= 0.14 && impact.vy < 0) {
          pos.y = 0.14; impact.state = 'down'; impact.time = 0;
        }
      } else if (impact.state === 'down') {
        if (impact.time >= 1.2) { impact.state = 'rising'; impact.time = 0; }
      } else {
        const t = Math.min(1, impact.time / 0.7);
        person.group.rotation.z = (1 - t) * Math.PI / 2;
        pos.y = 0.14 * (1 - t);
        if (t >= 1 && !resumePedestrian(person)) {
          pos.y = 0.14; person.group.rotation.z = Math.PI / 2; impact.state = 'down'; impact.time = 0;
        }
      }
    }
    function walkingPositionBlocked(x, z, oldX, oldZ, feet, excludedPerson = null) {
      for (const car of vehicles) {
        if (feet >= 0.35 + car.model.body + car.model.cabin) continue;
        const p = car.group.position;
        const next = carCircleOverlap(car, p.x, p.z, car.heading, x, z, 0.48);
        if (next && approachingOverlap(next, carCircleOverlap(car, p.x, p.z, car.heading, oldX, oldZ, 0.48), distanceSquared(oldX, oldZ, p.x, p.z), distanceSquared(x, z, p.x, p.z))) return true;
      }
      if (feet < 1.9) for (const person of pedestrians) {
        if (person === excludedPerson) continue;
        const p = person.group.position;
        const oldDistance = distanceSquared(oldX, oldZ, p.x, p.z), newDistance = distanceSquared(x, z, p.x, p.z);
        if (approachingOverlap(newDistance < 0.88 ** 2, oldDistance < 0.88 ** 2, oldDistance, newDistance)) return true;
      }
      return false;
    }
    const tileWidth = 0.005 * 100900, tileHeight = 0.0045 * 111320;
    const tiles = new Map([['0,0', { key: '0,0', ix: 0, iz: 0, features: new Set(), cars: [], people: [] }]]);
    const tileQueue = [];
    const queuedTiles = new Set();
    const failedTiles = new Map();
    const mapStatus = document.getElementById('map-status');
    let loadingTile = false;
    let nextTileCheck = 0;
    let nextBlockedNotice = 0;
    function tileAt(x, z) {
      return { ix: Math.floor((x + tileWidth / 2) / tileWidth), iz: Math.floor((z + tileHeight / 2) / tileHeight) };
    }
    function tileKey(ix, iz) { return `${ix},${iz}`; }
    function loadedAt(x, z) {
      const tile = tileAt(x, z);
      return tiles.has(tileKey(tile.ix, tile.iz));
    }
    function removeItem(list, item) {
      const index = list.indexOf(item);
      if (index >= 0) list.splice(index, 1);
    }
    function removeTile(tile) {
      for (const car of tile.cars) {
        if (car.occupied) continue;
        scene.remove(car.group);
        car.group.traverse(object => {
          if (object.isMesh && ![shadowMaterial, hubMaterial, carDetailMaterial].includes(object.material)) object.material.dispose();
          if (object.userData.ownedGeometry) object.geometry.dispose();
        });
        removeItem(vehicles, car);
      }
      for (const person of tile.people) {
        removePedestrian(person);
      }
      for (const id of tile.features) {
        const record = featureRegistry.get(id);
        if (!record) continue;
        record.tiles.delete(tile.key);
        if (record.tiles.size) continue;
        scene.remove(record.group);
        record.group.traverse(object => {
          if (object.geometry) object.geometry.dispose();
          if (object.material && ![roadMaterial, pathMaterial, lineMaterial, edgeMaterial, ...buildingMaterials].includes(object.material)) object.material.dispose();
        });
        if (record.building) {
          removeItem(buildings, record.building);
        }
        if (record.road) removeItem(roads, record.road);
        for (const path of record.paths) removeItem(paths, path);
        for (const path of record.pedestrianPaths) removeItem(pedestrianPaths, path);
        featureRegistry.delete(id);
      }
      tiles.delete(tile.key);
    }
    function trimTiles() {
      const current = tileAt(player.x, player.z);
      while (tiles.size > 6) {
        const candidates = [...tiles.values()].filter(tile => tile.key !== '0,0' && tile.key !== tileKey(current.ix, current.iz));
        if (!candidates.length) break;
        candidates.sort((a, b) => Math.hypot(b.ix - current.ix, b.iz - current.iz) - Math.hypot(a.ix - current.ix, a.iz - current.iz));
        removeTile(candidates[0]);
      }
    }
    let vectorTools = null;
    const vectorTileCache = new Map();
    async function fetchTileMetadata() {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 30000);
      try {
        const response = await fetch('https://tiles.openfreemap.org/planet', { signal: controller.signal });
        if (!response.ok) throw new Error(`地圖設定服務回應 ${response.status}`);
        return await response.json();
      } finally {
        clearTimeout(timeout);
      }
    }
    async function getVectorTools() {
      if (!vectorTools) {
        vectorTools = Promise.all([
          import('https://esm.sh/@mapbox/vector-tile@1.3.1?bundle'),
          import('https://esm.sh/pbf@3.2.1?bundle'),
          fetchTileMetadata()
        ]).then(([tile, pbf, metadata]) => {
          if (!metadata.tiles || !metadata.tiles[0]) throw new Error('地圖服務未提供圖磚位址');
          return { VectorTile: tile.VectorTile, Pbf: pbf.default, url: metadata.tiles[0] };
        }).catch(error => { vectorTools = null; throw error; });
      }
      return vectorTools;
    }
    function tileFeatureIntersects(points, bounds) {
      let minLon = Infinity, minLat = Infinity, maxLon = -Infinity, maxLat = -Infinity;
      for (const point of points) {
        minLon = Math.min(minLon, point[0]); maxLon = Math.max(maxLon, point[0]);
        minLat = Math.min(minLat, point[1]); maxLat = Math.max(maxLat, point[1]);
      }
      return maxLon >= bounds.left && minLon <= bounds.right && maxLat >= bounds.bottom && minLat <= bounds.top;
    }
    async function getVectorTile(x, y) {
      const key = `${x},${y}`, z = 14;
      if (vectorTileCache.has(key)) return vectorTileCache.get(key);
      const promise = (async () => {
        const { VectorTile, Pbf, url } = await getVectorTools();
        const tileUrl = url.replace('{z}', z).replace('{x}', x).replace('{y}', y);
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 30000);
        try {
          const response = await fetch(tileUrl, { signal: controller.signal });
          if (!response.ok) throw new Error(`地圖圖磚服務回應 ${response.status}`);
          const tile = new VectorTile(new Pbf(await response.arrayBuffer()));
          const features = [];
          for (const layerName of ['building', 'transportation', 'transportation_name']) {
            const layer = tile.layers[layerName];
            if (!layer) continue;
            for (let i = 0; i < layer.length; i++) {
              const geometry = layer.feature(i).toGeoJSON(x, y, z);
              const p = geometry.properties;
              if (p.brunnel === 'tunnel' || p.layer < 0 || p.subclass === 'steps' || p.render_min_height > 3) continue;
              if (layerName === 'building') {
                const polygons = geometry.geometry.type === 'Polygon' ? [geometry.geometry.coordinates] :
                  geometry.geometry.type === 'MultiPolygon' ? geometry.geometry.coordinates : [];
                polygons.forEach((polygon, part) => {
                  if (polygon[0] && polygon[0].length >= 4) features.push({ id: `v:${key}:b:${i}:${part}`, points: polygon[0], building: 'yes', height: p.render_height > 0 ? p.render_height : null });
                });
              } else {
                const lines = geometry.geometry.type === 'LineString' ? [geometry.geometry.coordinates] :
                  geometry.geometry.type === 'MultiLineString' ? geometry.geometry.coordinates : [];
                const roadClass = p.class === 'minor' ? 'residential' : p.class === 'path' ? 'footway' : p.class;
                if (!roadTypes.has(roadClass) && roadClass !== 'footway') continue;
                if (layerName === 'transportation_name' && !p.name) continue;
                lines.forEach((points, part) => {
                  if (points.length >= 2) features.push({ id: `v:${key}:${layerName}:${i}:${part}`, points, highway: roadClass, name: p['name:zh-Hant'] || p['name:zh'] || p.name, labelOnly: layerName === 'transportation_name' });
                });
              }
            }
          }
          return features;
        } finally {
          clearTimeout(timeout);
        }
      })().catch(error => { vectorTileCache.delete(key); throw error; });
      vectorTileCache.set(key, promise);
      while (vectorTileCache.size > 6) vectorTileCache.delete(vectorTileCache.keys().next().value);
      return promise;
    }
    async function getTileFeatures(tile) {
      const left = 121.562 + tile.ix * 0.005, right = left + 0.005;
      const top = 25.0365 - tile.iz * 0.0045, bottom = top - 0.0045;
      const bounds = { left, right, bottom, top };
      const base = { left: 121.562, right: 121.567, bottom: 25.032, top: 25.0365 };
      const n = 2 ** 14;
      const tileX = lon => Math.floor((lon + 180) / 360 * n);
      const tileY = lat => Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * n);
      const result = [];
      for (let x = tileX(left); x <= tileX(right); x++) {
        for (let y = tileY(top); y <= tileY(bottom); y++) {
          const features = await getVectorTile(x, y);
          for (const feature of features) {
            if (tileFeatureIntersects(feature.points, bounds) && !tileFeatureIntersects(feature.points, base)) result.push(feature);
          }
        }
      }
      return result;
    }
    function populateTile(tile, records) {
      let carCount = 0, personCount = 0;
      for (const record of records) {
        for (const path of record.paths) {
          if (carCount >= 5) break;
          const dx = (path.b.x - path.a.x) / path.length, dz = (path.b.z - path.a.z) / path.length;
          const steps = Math.ceil(path.length / 2);
          let start = null, previous = null;
          for (let i = 0; i <= steps; i++) {
            const point = { x: path.a.x + dx * path.length * i / steps - dz * 1.5, z: path.a.z + dz * path.length * i / steps + dx * 1.5 };
            const area = tileAt(point.x, point.z);
            const safe = area.ix === tile.ix && area.iz === tile.iz && clearAt(point.x, point.z, 3.5);
            if (safe) { if (!start) start = point; previous = point; }
            if ((!safe || i === steps) && start && previous) {
              const length = Math.hypot(previous.x - start.x, previous.z - start.z);
              if (length >= 15) {
                const car = makeCar({ a: start, b: previous, length }, vehicles.length);
                if (!car) { start = null; previous = null; continue; }
                car.tileKey = tile.key; tile.cars.push(car); carCount++;
                updateActor(car, 0, true);
                break;
              }
              start = null; previous = null;
            }
          }
        }
        for (const path of record.pedestrianPaths) {
          if (personCount >= 12) break;
          const x = (path.a.x + path.b.x) / 2, z = (path.a.z + path.b.z) / 2;
          const area = tileAt(x, z);
          if (area.ix !== tile.ix || area.iz !== tile.iz || !clearAt(x, z, 1)) continue;
          const person = makePedestrian(path, pedestrians.length);
          if (!person) continue;
          tile.people.push(person); personCount++;
          updateActor(person, 0, false);
        }
      }
    }
    async function processTileQueue() {
      if (loadingTile || !tileQueue.length) return;
      loadingTile = true;
      const tile = tileQueue.shift();
      mapStatus.hidden = false;
      mapStatus.textContent = '正在連網載入附近街區…';
      try {
        const features = await getTileFeatures(tile);
        const records = [];
        for (const feature of features) {
          const record = addFeature(feature, tile.key);
          tile.features.add(record.id);
          records.push(record);
        }
        tiles.set(tile.key, tile);
        populateTile(tile, records);
        failedTiles.delete(tile.key);
        trimTiles();
        rebuildMapRender();
        rebuildStreetLabels(player.x, player.z);
        if (failedTiles.size) {
          mapStatus.textContent = isTouch() ? '部分街區載入失敗，請按「重試」。' : '部分街區載入失敗，按 T 重試。';
        } else {
          mapStatus.hidden = true;
        }
      } catch (e) {
        removeTile(tile);
        rebuildMapRender();
        failedTiles.set(tile.key, performance.now() + 15000);
        mapStatus.hidden = false;
        mapStatus.textContent = `街區載入失敗：${e.message}。${isTouch() ? '請按「重試」。' : '按 T 重試。'}`;
        console.error('街區載入失敗', e);
      } finally {
        queuedTiles.delete(tile.key);
        loadingTile = false;
        if (tileQueue.length) processTileQueue();
      }
    }
    function requestTile(ix, iz) {
      const key = tileKey(ix, iz);
      if (tiles.has(key) || queuedTiles.has(key) || (failedTiles.get(key) || 0) > performance.now()) return;
      const tile = { key, ix, iz, features: new Set(), cars: [], people: [] };
      queuedTiles.add(key);
      tileQueue.push(tile);
      processTileQueue();
    }
    function ensureWorldTiles() {
      const current = tileAt(player.x, player.z);
      const localX = player.x - current.ix * tileWidth, localZ = player.z - current.iz * tileHeight;
      const xs = [0], zs = [0], margin = 180;
      if (localX < -tileWidth / 2 + margin) xs.push(-1);
      if (localX > tileWidth / 2 - margin) xs.push(1);
      if (localZ < -tileHeight / 2 + margin) zs.push(-1);
      if (localZ > tileHeight / 2 - margin) zs.push(1);
      for (const dx of xs) for (const dz of zs) requestTile(current.ix + dx, current.iz + dz);
    }
    function checkLoadedPosition(x, z) {
      if (loadedAt(x, z)) return true;
      if (performance.now() > nextBlockedNotice) {
        message(isTouch() ? '前方街區尚未載入；請稍候，若載入失敗可按「重試」。' : '前方街區尚未載入；請稍候，若載入失敗可按 T 重試。', 3);
        nextBlockedNotice = performance.now() + 3000;
      }
      ensureWorldTiles();
      return false;
    }
    const keys = new Set();
    const joystick = document.getElementById('joystick');
    const joystickThumb = document.getElementById('joystick-thumb');
    const runButton = document.getElementById('touch-run');
    const touch = { x: 0, y: 0, running: false, joystickId: null, lookId: null, runId: null, lookX: 0, lookY: 0 };
    let active = false, mapOpen = false, transition = null, yaw = Math.atan2(spawn.x - taipei101.x, spawn.z - taipei101.z), pitch = 0.25, jumpQueued = false, dragging = false, last = performance.now(), elapsed = 0;
    avatar.rotation.y = yaw;
    let messageUntil = 0;
    function clearControls() {
      keys.clear();
      jumpQueued = false;
      dragging = false;
      touch.x = 0; touch.y = 0; touch.running = false;
      touch.joystickId = null; touch.lookId = null; touch.runId = null;
      joystickThumb.style.transform = '';
      runButton.classList.remove('pressed');
    }
    function message(text, seconds = 2.5) {
      hint.textContent = text;
      messageUntil = elapsed + seconds;
    }
    function reset() {
      clearControls();
      if (transition) {
        transition.car.doors[transition.side].rotation.y = 0;
        transition.car.occupied = false; transition.car.parked = true;
        transition.car.driver.visible = false; transition.car.dogDriver.visible = false;
        transition = null;
      }
      if (player.vehicle) { player.vehicle.occupied = false; player.vehicle.parked = true; player.vehicle.dogDriver.visible = false; player.vehicle = null; }
      Object.assign(player, { x: spawn.x, y: 0, z: spawn.z, vx: 0, vy: 0, vz: 0, grounded: true });
      avatar.visible = true; avatar.scale.setScalar(1);
      mode.textContent = '徒步探索';
      message('已回到起點');
    }
    function doorLocation(car, side) {
      const distance = car.model.width / 2 + 1.6;
      return { x: car.group.position.x + Math.cos(car.heading) * distance * side, z: car.group.position.z - Math.sin(car.heading) * distance * side };
    }
    function clearExit(x, z, car) {
      if (!loadedAt(x, z) || !clearAt(x, z, 0.6)) return false;
      if (vehicles.some(other => other !== car && carCircleOverlap(other, other.group.position.x, other.group.position.z, other.heading, x, z, 0.6))) return false;
      return pedestrians.every(person => distanceSquared(x, z, person.group.position.x, person.group.position.z) >= 1);
    }
    function clearWalkingPath(a, b) {
      const steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.5);
      for (let i = 0; i <= steps; i++) {
        const t = steps ? i / steps : 0;
        const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
        if (!loadedAt(x, z) || !clearAt(x, z, 0.5)) return false;
      }
      return true;
    }
    function toggleVehicle() {
      if (transition) return;
      if (player.vehicle) {
        const car = player.vehicle;
        const side = [-1, 1].find(s => { const p = doorLocation(car, s); return clearExit(p.x, p.z, car); });
        if (!side) { message('車輛兩側空間不足，請移動車輛後再下車'); return; }
        car.driveSpeed = 0;
        transition = { kind: 'exit', car, side, t: 0, end: doorLocation(car, side) };
        clearControls();
        message('正在下車…');
        return;
      }
      let nearest = null, distance = 5;
      for (const car of vehicles) {
        const d = Math.hypot(car.group.position.x - player.x, car.group.position.z - player.z);
        if (d < distance) { distance = d; nearest = car; }
      }
      if (!nearest || player.y > 2 || !player.grounded) { message(isTouch() ? '落地並靠近街上的車輛後按「上／下車」' : '落地並靠近街上的車輛後按 F 搶車'); return; }
      const sides = [-1, 1].map(side => ({ side, end: doorLocation(nearest, side) }))
        .sort((a, b) => Math.hypot(a.end.x - player.x, a.end.z - player.z) - Math.hypot(b.end.x - player.x, b.end.z - player.z));
      const door = sides.find(option => clearWalkingPath(player, option.end));
      if (!door) { message('車門附近沒有可通行的空間'); return; }
      nearest.occupied = true;
      nearest.driveSpeed = 0;
      transition = { kind: 'enter', car: nearest, side: door.side, t: 0, start: { x: player.x, z: player.z }, end: door.end };
      clearControls();
      message(`正在上車 · ${nearest.model.name}`);
    }
    function updateTransition(dt) {
      const animation = transition, car = animation.car;
      animation.t += dt;
      const t = animation.t;
      const door = car.doors[animation.side];
      const start = animation.kind === 'enter' ? animation.start : { x: car.group.position.x, z: car.group.position.z };
      const end = animation.end;
      if (animation.kind === 'enter') {
        const walk = Math.min(t / 0.65, 1);
        const sit = Math.max(0, Math.min(1, (t - 1.0) / 0.45));
        player.x = start.x + (end.x - start.x) * walk + (car.group.position.x - end.x) * sit;
        player.z = start.z + (end.z - start.z) * walk + (car.group.position.z - end.z) * sit;
        player.y = 0.5 * sit;
        avatar.scale.setScalar(1 - sit * 0.55);
        avatar.visible = sit < 1;
        door.rotation.y = animation.side * (t < 0.7 ? 0 : t < 1 ? (t - 0.7) / 0.3 : t < 1.5 ? 1 : Math.max(0, 1 - (t - 1.5) / 0.35));
        if (t >= 0.9) car.driver.visible = false;
        if (t >= 1.45) car.dogDriver.visible = true;
        if (t >= 1.85) {
          door.rotation.y = 0; player.vehicle = car; player.x = car.group.position.x; player.z = car.group.position.z; player.y = 0;
          avatar.visible = false; avatar.scale.setScalar(1); transition = null;
          mode.textContent = `駕車中 · ${car.model.name}`;
          message(isTouch() ? '搖桿加速、倒車與轉向 · 按「上／下車」下車' : 'W/S 加速倒車 · A/D 轉向 · F 下車');
        }
      } else {
        const leave = Math.max(0, Math.min(1, (t - 0.35) / 0.5));
        player.x = start.x + (end.x - start.x) * leave;
        player.z = start.z + (end.z - start.z) * leave;
        player.y = 0.5 * (1 - leave);
        avatar.visible = t >= 0.35;
        avatar.scale.setScalar(0.45 + leave * 0.55);
        door.rotation.y = animation.side * (t < 0.35 ? t / 0.35 : t < 0.9 ? 1 : Math.max(0, 1 - (t - 0.9) / 0.35));
        if (t >= 0.35) car.dogDriver.visible = false;
        if (t >= 1.25) {
          door.rotation.y = 0; car.occupied = false; car.parked = true; player.vehicle = null;
          player.x = end.x; player.z = end.z; player.y = 0; player.vy = 0; player.grounded = true;
          avatar.visible = true; avatar.scale.setScalar(1); transition = null;
          mode.textContent = '徒步探索'; message('已下車');
        }
      }
      avatar.position.set(player.x, player.y, player.z);
      const moving = animation.kind === 'enter' && t < 0.65;
      const stride = moving ? Math.sin(t * 15) * 0.65 : 0;
      leftLeg.rotation.x = stride; rightLeg.rotation.x = -stride;
      leftArm.rotation.x = -stride * 0.75; rightArm.rotation.x = stride * 0.75;
      if (moving) avatar.rotation.y = Math.atan2(start.x - end.x, start.z - end.z);
    }
    function setMapOpen(open) {
      mapOpen = open;
      worldMap.hidden = !open;
      clearControls();
      if (open) {
        if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
        drawWorldMap();
        document.getElementById('close-map').focus();
      }
    }
    function lockPointer() {
      try {
        const result = renderer.domElement.requestPointerLock();
        if (result && typeof result.catch === 'function') result.catch(() => message('無法鎖定滑鼠，請按住滑鼠左鍵拖曳來旋轉視角', 6));
      } catch (e) {
        message('無法鎖定滑鼠，請按住滑鼠左鍵拖曳來旋轉視角', 6);
      }
    }
    function startGame() {
      if (active) return;
      active = true;
      overlay.classList.add('hidden');
      document.body.classList.add('playing');
      if (isTouch()) {
        if (innerWidth > innerHeight) pitch = 0.53;
      } else lockPointer();
      message('靠近牆面跳躍，可連續牆跳登上屋頂', 7);
    }
    const startButton = document.getElementById('start');
    startButton.addEventListener('pointerdown', e => {
      if (e.pointerType === 'touch') { e.preventDefault(); startGame(); }
    });
    startButton.addEventListener('click', startGame);
    document.getElementById('close-map').addEventListener('click', () => setMapOpen(false));
    renderer.domElement.addEventListener('mousedown', () => { if (!mapOpen) dragging = true; });
    document.addEventListener('mouseup', () => { dragging = false; });
    renderer.domElement.addEventListener('click', () => { if (active && !isTouch() && document.pointerLockElement !== renderer.domElement) lockPointer(); });
    document.addEventListener('mousemove', e => {
      if (mapOpen || (document.pointerLockElement !== renderer.domElement && !dragging)) return;
      yaw -= e.movementX * 0.0025;
      pitch = Math.max(-1.0, Math.min(1.15, pitch - e.movementY * 0.0025));
    });
    function updateJoystick(e) {
      const bounds = joystick.getBoundingClientRect();
      const radius = bounds.width / 2 - joystickThumb.offsetWidth / 2;
      const dx = e.clientX - (bounds.left + bounds.width / 2);
      const dy = e.clientY - (bounds.top + bounds.height / 2);
      const distance = Math.hypot(dx, dy);
      const scale = distance > radius ? radius / distance : 1;
      touch.x = dx * scale / radius;
      touch.y = dy * scale / radius;
      joystickThumb.style.transform = `translate(calc(-50% + ${touch.x * radius}px), calc(-50% + ${touch.y * radius}px))`;
    }
    joystick.addEventListener('pointerdown', e => {
      if (!active || mapOpen || transition || touch.joystickId !== null) return;
      touch.joystickId = e.pointerId;
      joystick.setPointerCapture(e.pointerId);
      updateJoystick(e);
    });
    joystick.addEventListener('pointermove', e => {
      if (e.pointerId === touch.joystickId) updateJoystick(e);
    });
    function releaseJoystick(e) {
      if (e.pointerId !== touch.joystickId) return;
      touch.joystickId = null; touch.x = 0; touch.y = 0;
      joystickThumb.style.transform = '';
    }
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) joystick.addEventListener(event, releaseJoystick);
    renderer.domElement.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'touch' || !active || mapOpen || touch.lookId !== null) return;
      touch.lookId = e.pointerId; touch.lookX = e.clientX; touch.lookY = e.clientY;
      renderer.domElement.setPointerCapture(e.pointerId);
    });
    renderer.domElement.addEventListener('pointermove', e => {
      if (e.pointerId !== touch.lookId) return;
      yaw -= (e.clientX - touch.lookX) * 0.004;
      pitch = Math.max(-1.0, Math.min(1.15, pitch - (e.clientY - touch.lookY) * 0.004));
      touch.lookX = e.clientX; touch.lookY = e.clientY;
    });
    function releaseLook(e) {
      if (e.pointerId === touch.lookId) touch.lookId = null;
    }
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) renderer.domElement.addEventListener(event, releaseLook);
    runButton.addEventListener('pointerdown', e => {
      if (!active || mapOpen || transition || touch.runId !== null) return;
      touch.runId = e.pointerId; touch.running = true;
      runButton.classList.add('pressed');
      runButton.setPointerCapture(e.pointerId);
    });
    function releaseRun(e) {
      if (e.pointerId !== touch.runId) return;
      touch.runId = null; touch.running = false;
      runButton.classList.remove('pressed');
    }
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) runButton.addEventListener(event, releaseRun);
    function retryTiles() {
      const retry = [...failedTiles.keys()];
      failedTiles.clear();
      for (const key of retry) { const [ix, iz] = key.split(',').map(Number); requestTile(ix, iz); }
      ensureWorldTiles();
    }
    function bindTouchAction(id, action) {
      const button = document.getElementById(id);
      button.addEventListener('pointerdown', e => { if (e.button === 0) action(); });
      button.addEventListener('click', e => { if (e.detail === 0) action(); });
    }
    bindTouchAction('touch-jump', () => { if (active && !mapOpen && !transition) jumpQueued = true; });
    bindTouchAction('touch-car', () => { if (active && !mapOpen && !transition) toggleVehicle(); });
    bindTouchAction('touch-map', () => { if (active) setMapOpen(true); });
    bindTouchAction('touch-reset', () => { if (active && !mapOpen) reset(); });
    bindTouchAction('touch-retry', () => { if (active && !mapOpen && !transition) retryTiles(); });
    document.addEventListener('keydown', e => {
      if (!active) return;
      if (!e.repeat && (e.code === 'KeyM' || (mapOpen && e.code === 'Escape'))) {
        e.preventDefault();
        setMapOpen(!mapOpen);
        return;
      }
      if (mapOpen) return;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (transition) {
        if (!e.repeat && e.code === 'KeyR') reset();
        return;
      }
      if (!e.repeat) {
        if (e.code === 'Space') jumpQueued = true;
        if (e.code === 'KeyF') toggleVehicle();
        if (e.code === 'KeyR') reset();
        if (e.code === 'KeyT') retryTiles();
      }
      keys.add(e.code);
    });
    document.addEventListener('keyup', e => keys.delete(e.code));
    window.addEventListener('blur', clearControls);
    document.addEventListener('visibilitychange', () => { if (document.hidden) clearControls(); });
    window.addEventListener('resize', resizeCamera);
    function updateActor(actor, dt, isCar) {
      if (actor.occupied || actor.parked) return;
      if (!isCar && actor.impact) { updateImpact(actor, dt); return; }
      const p = actor.path;
      let next = actor.progress + actor.dir * actor.speed * dt / p.length;
      if (next >= 1) { next = 1; actor.dir = -1; }
      if (next <= 0) { next = 0; actor.dir = 1; }
      const dx = (p.b.x - p.a.x) / p.length, dz = (p.b.z - p.a.z) / p.length;
      const offset = isCar ? 0 : p.offset;
      const x = p.a.x + (p.b.x - p.a.x) * next - dz * offset;
      const z = p.a.z + (p.b.z - p.a.z) * next + dx * offset;
      const heading = Math.atan2(-dx * actor.dir, -dz * actor.dir);
      let blocked = !clearAt(x, z, isCar ? 2.45 : 0.4);
      if (isCar && !blocked) blocked = carPositionBlocked(actor, x, z, heading, true);
      if (!isCar && !blocked) {
        const old = actor.group.position;
        blocked = walkingPositionBlocked(x, z, old.x, old.z, 0, actor);
        if (!blocked && active && !transition && !player.vehicle && player.y < 1.9) {
          const previous = distanceSquared(old.x, old.z, player.x, player.z), next = distanceSquared(x, z, player.x, player.z);
          blocked = approachingOverlap(next < 0.88 ** 2, previous < 0.88 ** 2, previous, next);
        }
      }
      if (blocked) {
        actor.dir *= -1;
        if (!isCar) actor.moving = false;
        return;
      }
      actor.progress = next;
      actor.group.position.set(x, 0, z);
      actor.heading = heading;
      actor.group.rotation.y = actor.heading;
      if (isCar) for (const wheel of actor.wheels) wheel.rotation.x -= actor.speed * dt / 0.36;
      else { actor.moving = dt > 0; actor.walkTime += dt * actor.speed; }
    }
    function updatePlayer(dt) {
      if (player.vehicle) {
        const car = player.vehicle;
        const throttle = Math.max(-1, Math.min(1, (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0) - touch.y));
        car.driveSpeed += throttle * 12 * dt;
        car.driveSpeed *= Math.exp(-1.0 * dt);
        car.driveSpeed = Math.max(-8, Math.min(19, car.driveSpeed));
        const steer = Math.max(-1, Math.min(1, (keys.has('KeyA') ? 1 : 0) - (keys.has('KeyD') ? 1 : 0) - touch.x));
        const heading = car.heading + steer * Math.min(1, Math.abs(car.driveSpeed) / 4) * Math.sign(car.driveSpeed) * 1.7 * dt;
        const oldX = car.group.position.x, oldZ = car.group.position.z;
        const x = oldX - Math.sin(heading) * car.driveSpeed * dt;
        const z = oldZ - Math.cos(heading) * car.driveSpeed * dt;
        const canHitPeople = Math.abs(car.driveSpeed) >= 2.5;
        if (!checkLoadedPosition(x, z) || !clearAt(x, z, 2.45) || carPositionBlocked(car, x, z, heading, false, canHitPeople)) {
          car.driveSpeed = 0;
        } else {
          if (canHitPeople) launchPedestrians(car, oldX, oldZ, x, z, heading, Math.abs(car.driveSpeed));
          car.group.position.x = x; car.group.position.z = z; car.heading = heading;
        }
        car.group.rotation.y = car.heading;
        for (const wheel of car.wheels) wheel.rotation.x -= car.driveSpeed * dt / 0.36;
        player.x = car.group.position.x; player.z = car.group.position.z; player.y = 0;
        jumpQueued = false;
        return;
      }
      const forward = Math.max(-1, Math.min(1, (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0) - touch.y));
      const side = Math.max(-1, Math.min(1, (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0) + touch.x));
      const amount = Math.max(1, Math.hypot(forward, side));
      const speed = keys.has('ShiftLeft') || keys.has('ShiftRight') || touch.running ? 9 : 5.5;
      const dx = (-Math.sin(yaw) * forward + Math.cos(yaw) * side) / amount;
      const dz = (-Math.cos(yaw) * forward - Math.sin(yaw) * side) / amount;
      const control = 1 - Math.exp(-(player.grounded ? 15 : 5) * dt);
      player.vx += (dx * speed - player.vx) * control;
      player.vz += (dz * speed - player.vz) * control;
      if (jumpQueued) {
        if (player.grounded) { player.vy = 11; player.grounded = false; }
        else if (player.wall) {
          player.vy = 12;
          player.vx = player.wall.nx * 5;
          player.vz = player.wall.nz * 5;
          message(isTouch() ? '牆跳！持續朝牆移動並再次按「跳躍」' : '牆跳！持續朝牆移動並再次按空白鍵', 2);
        }
        jumpQueued = false;
      }
      const oldY = player.y;
      const oldX = player.x, oldZ = player.z;
      player.x += player.vx * dt; player.z += player.vz * dt;
      if (!checkLoadedPosition(player.x, player.z)) { player.x = oldX; player.z = oldZ; player.vx = 0; player.vz = 0; }
      player.wall = resolveBuildings(player, 0.48, player.y);
      if (walkingPositionBlocked(player.x, player.z, oldX, oldZ, player.y)) {
        player.x = oldX; player.z = oldZ; player.vx = 0; player.vz = 0;
      }
      player.vy -= 23 * dt;
      if (player.wall && player.vy < -3 && !player.grounded) player.vy = -3;
      player.y += player.vy * dt;
      player.grounded = false;
      if (player.vy <= 0) {
        let floor = 0;
        for (const building of buildings) {
          if (oldY >= building.height && player.y <= building.height && polygonContains(player.x, player.z, building.pts)) floor = Math.max(floor, building.height);
        }
        for (const car of vehicles) {
          const roof = 0.35 + car.model.body + car.model.cabin;
          const p = car.group.position;
          if (oldY >= roof && player.y <= roof && carCircleOverlap(car, p.x, p.z, car.heading, player.x, player.z, 0.001)) floor = Math.max(floor, roof);
        }
        if (player.y <= floor) { player.y = floor; player.vy = 0; player.grounded = true; }
      }
      if (forward || side) avatar.rotation.y = Math.atan2(-dx, -dz);
      const walking = player.grounded && (forward || side);
      const stride = walking ? Math.sin(elapsed * (speed > 6 ? 14 : 9)) * 0.7 : 0;
      avatar.position.set(player.x, player.y + (walking ? Math.abs(stride) * 0.09 : 0), player.z);
      leftLeg.rotation.x = stride; rightLeg.rotation.x = -stride;
      leftArm.rotation.x = -stride * 0.75; rightArm.rotation.x = stride * 0.75;
      tail.rotation.z = -0.4 + (walking ? Math.sin(elapsed * 12) * 0.25 : 0);
    }
    function drawMap() {
      const c = mapContext, scale = 0.29, center = 95;
      const px = x => center + (x - player.x) * scale, pz = z => center + (z - player.z) * scale;
      c.fillStyle = '#294c46'; c.fillRect(0, 0, 190, 190);
      for (const road of roads) {
        if (!nearBuilding(player.x, player.z, road, center / scale + road.width)) continue;
        c.strokeStyle = road.drivable ? '#748e81' : '#55776a';
        c.lineWidth = Math.max(1, road.width * scale);
        c.beginPath(); road.pts.forEach((p, i) => i ? c.lineTo(px(p.x), pz(p.z)) : c.moveTo(px(p.x), pz(p.z))); c.stroke();
      }
      c.fillStyle = '#a2b3a1';
      for (const b of buildings) {
        if (!nearBuilding(player.x, player.z, b, center / scale)) continue;
        c.beginPath(); b.pts.forEach((p, i) => i ? c.lineTo(px(p.x), pz(p.z)) : c.moveTo(px(p.x), pz(p.z))); c.closePath(); c.fill();
      }
      for (const landmark of [{ point: taipei101, name: '101' }, { point: nanshan, name: '南山' }]) {
        const x = px(landmark.point.x), z = pz(landmark.point.z);
        if (x < 0 || x > 190 || z < 0 || z > 190) continue;
        c.fillStyle = '#ffcb85'; c.beginPath(); c.arc(x, z, 3, 0, Math.PI * 2); c.fill();
        c.font = 'bold 9px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'bottom';
        c.fillText(landmark.name, x, z - 4);
      }
      c.fillStyle = '#e9ff79'; c.beginPath(); c.arc(center, center, 4, 0, Math.PI * 2); c.fill();
    }
    let nextStreetUpdate = 0;
    function updateNearbyStreet() {
      let nearest = null, best = Infinity;
      for (const road of roads) {
        if (!road.drivable || !road.name) continue;
        for (let i = 1; i < road.pts.length; i++) {
          const a = road.pts[i - 1], b = road.pts[i], dx = b.x - a.x, dz = b.z - a.z;
          const lengthSquared = dx * dx + dz * dz;
          if (!lengthSquared) continue;
          const t = Math.max(0, Math.min(1, ((player.x - a.x) * dx + (player.z - a.z) * dz) / lengthSquared));
          const distance = Math.hypot(player.x - a.x - t * dx, player.z - a.z - t * dz);
          if (distance < best) { best = distance; nearest = road.name; }
        }
      }
      roadName.textContent = nearest || '—';
      document.getElementById('coords').textContent = `${(origin.lat - player.z / 111320).toFixed(4)}° N  /  ${(origin.lon + player.x / 100900).toFixed(4)}° E`;
    }
    function drawWorldMap() {
      const c = worldMapContext, size = worldMapCanvas.width, scale = size / 1200, center = size / 2;
      const px = x => center + (x - player.x) * scale, pz = z => center + (z - player.z) * scale;
      c.fillStyle = '#294c46'; c.fillRect(0, 0, size, size);
      for (const road of roads) {
        c.strokeStyle = road.drivable ? '#748e81' : '#55776a';
        c.lineWidth = Math.max(1.5, road.width * scale);
        c.lineCap = 'round'; c.lineJoin = 'round';
        c.beginPath(); road.pts.forEach((p, i) => i ? c.lineTo(px(p.x), pz(p.z)) : c.moveTo(px(p.x), pz(p.z))); c.stroke();
      }
      c.fillStyle = '#a2b3a1';
      for (const building of buildings) {
        c.beginPath(); building.pts.forEach((p, i) => i ? c.lineTo(px(p.x), pz(p.z)) : c.moveTo(px(p.x), pz(p.z))); c.closePath(); c.fill();
      }
      const placed = [];
      c.font = 'bold 17px "Microsoft JhengHei", sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      for (const street of streetLabels) {
        const x = px((street.a.x + street.b.x) / 2), z = pz((street.a.z + street.b.z) / 2);
        if (x < 45 || x > size - 45 || z < 22 || z > size - 22 || placed.some(p => Math.hypot(p.x - x, p.z - z) < 60)) continue;
        let angle = Math.atan2(street.b.z - street.a.z, street.b.x - street.a.x);
        if (angle > Math.PI / 2 || angle < -Math.PI / 2) angle += Math.PI;
        c.save(); c.translate(x, z); c.rotate(angle);
        c.lineWidth = 4; c.strokeStyle = '#294c46'; c.strokeText(street.name, 0, 0);
        c.fillStyle = '#f2f4dc'; c.fillText(street.name, 0, 0); c.restore();
        placed.push({ x, z });
      }
      for (const landmark of [{ point: taipei101, name: '台北101' }, { point: nanshan, name: '台北南山廣場' }]) {
        const x = px(landmark.point.x), z = pz(landmark.point.z);
        if (x < 0 || x > size || z < 0 || z > size) continue;
        c.fillStyle = '#ffcb85'; c.beginPath(); c.arc(x, z, 7, 0, Math.PI * 2); c.fill();
        c.font = 'bold 18px "Microsoft JhengHei", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'bottom';
        c.lineWidth = 4; c.strokeStyle = '#294c46'; c.strokeText(landmark.name, x, z - 10);
        c.fillText(landmark.name, x, z - 10);
      }
      c.fillStyle = '#efb177';
      for (const car of vehicles) {
        c.beginPath(); c.arc(px(car.group.position.x), pz(car.group.position.z), 3.5, 0, Math.PI * 2); c.fill();
      }
      c.fillStyle = '#e9ff79'; c.strokeStyle = '#193b35'; c.lineWidth = 3;
      c.beginPath(); c.arc(px(player.x), pz(player.z), 8, 0, Math.PI * 2); c.fill(); c.stroke();
      c.strokeStyle = '#ffffff88'; c.lineWidth = 2;
      for (const tile of tiles.values()) c.strokeRect(px(tile.ix * tileWidth - tileWidth / 2), pz(tile.iz * tileHeight - tileHeight / 2), tileWidth * scale, tileHeight * scale);
    }
    const cameraRay = new T.Raycaster();
    function frame(now) {
      const actualDt = Math.min((now - last) / 1000, 1); last = now;
      const steps = Math.max(1, Math.ceil(actualDt / 0.05)), dt = actualDt / steps;
      if (!mapOpen) elapsed += actualDt;
      updateSignals(elapsed);
      if (active && !mapOpen) {
        for (let i = 0; i < steps; i++) {
          for (const car of vehicles) updateActor(car, dt, true);
          for (const person of pedestrians) updateActor(person, dt, false);
          if (!transition) updatePlayer(dt);
        }
        if (transition) updateTransition(actualDt);
        if (elapsed >= nextTileCheck) { ensureWorldTiles(); nextTileCheck = elapsed + 1; }
        if (elapsed > messageUntil) hint.textContent = player.vehicle ? (isTouch() ? '搖桿駕駛 · 按「上／下車」下車' : 'F 下車 · W/S 加速倒車 · A/D 轉向') : '靠近牆面跳躍，可連續牆跳登上屋頂';
      } else if (!active) {
        for (let i = 0; i < steps; i++) {
          for (const car of vehicles) updateActor(car, dt, true);
          for (const person of pedestrians) updateActor(person, dt, false);
        }
        avatar.position.set(player.x, player.y, player.z);
      }
      renderPedestrians();
      for (const car of vehicles) car.label.visible = !car.occupied && Math.hypot(car.group.position.x - player.x, car.group.position.z - player.z) < 28;
      let shadowFloor = 0;
      if (avatar.visible && player.y > 0.05) {
        for (const building of buildings) {
          if (building.height <= player.y + 0.03 && nearBuilding(player.x, player.z, building, 0) && polygonContains(player.x, player.z, building.pts)) shadowFloor = Math.max(shadowFloor, building.height);
        }
        for (const car of vehicles) {
          const roof = 0.35 + car.model.body + car.model.cabin, p = car.group.position;
          if (roof <= player.y + 0.03 && carCircleOverlap(car, p.x, p.z, car.heading, player.x, player.z, 0.001)) shadowFloor = Math.max(shadowFloor, roof);
        }
      }
      const shadowHeight = Math.max(0, player.y - shadowFloor);
      avatarShadow.visible = avatar.visible && shadowHeight < 8;
      avatarShadow.position.set(player.x, shadowFloor + 0.045, player.z);
      avatarShadow.material.opacity = Math.max(0, 1 - shadowHeight / 8);
      ground.position.x = player.x; ground.position.z = player.z;
      pavementTexture.offset.set(player.x / 8, -player.z / 8);
      if (elapsed >= nextStreetUpdate) { updateNearbyStreet(); nextStreetUpdate = elapsed + 0.5; }
      const target = new T.Vector3(player.x, player.y + (player.vehicle ? 1.6 : 1.5), player.z);
      const distance = player.vehicle ? 11 : 7;
      const desired = new T.Vector3(target.x + Math.sin(yaw) * distance, target.y + 2.2, target.z + Math.cos(yaw) * distance);
      camera.position.lerp(desired, 1 - Math.exp(-7 * actualDt));
      const cameraOffset = camera.position.clone().sub(target);
      cameraRay.set(target, cameraOffset.clone().normalize());
      cameraRay.far = cameraOffset.length();
      const nearbyMeshes = buildings.filter(b => nearBuilding(target.x, target.z, b, distance + 3)).map(b => b.mesh);
      const hit = cameraRay.intersectObjects(nearbyMeshes, false)[0];
      if (hit) camera.position.copy(target).addScaledVector(cameraRay.ray.direction, Math.max(0.25, hit.distance - 0.3));
      camera.lookAt(target.x, target.y + Math.tan(pitch) * distance, target.z);
      drawMap();
      renderer.render(scene, camera);
      requestAnimationFrame(frame);
    }
    camera.position.set(spawn.x, 5, spawn.z + 8);
    requestAnimationFrame(frame);
  } catch (e) {
    error.hidden = false;
    error.textContent = `無法啟動遊戲：${e.message}`;
    console.error(e);
  }
})();
