/* ============================================================
 * ROBOT·KTV V3 — 机械少女舞团
 * 6 个机械少女舞者 + 程序化节拍 + 更丰富的舞蹈编舞
 * ============================================================ */

(function () {
  'use strict';
  if (typeof THREE === 'undefined') return;

  const canvas = document.getElementById('robot-scene');
  if (!canvas) return;

  // ---------- Web Audio: Procedural Beat ----------
  let beatIntensity = 0; // 0-1, updated every frame
  (function initBeat() {
    try {
      // Resume on first user gesture if needed
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      let ctx = null;
      function ensureCtx() {
        if (ctx) return ctx;
        ctx = new AC();
        return ctx;
      }
      function scheduleBeat() {
        const c = ensureCtx();
        const now = c.currentTime;
        // Kick drum every 0.5s (120 BPM)
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.frequency.setValueAtTime(140, now);
        osc.frequency.exponentialRampToValueAtTime(40, now + 0.15);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        osc.connect(gain).connect(c.destination);
        osc.start(now);
        osc.stop(now + 0.2);
        // Hi-hat (noise) every 0.25s
        for (let i = 0; i < 2; i++) {
          const hn = c.createBufferSource();
          const bufSize = c.sampleRate * 0.05;
          const buf = c.createBuffer(1, bufSize, c.sampleRate);
          const d = buf.getChannelData(0);
          for (let j = 0; j < bufSize; j++) d[j] = (Math.random() * 2 - 1) * 0.3;
          hn.buffer = buf;
          const hg = c.createGain();
          hg.gain.setValueAtTime(0.06, now + i * 0.25);
          hg.gain.exponentialRampToValueAtTime(0.001, now + i * 0.25 + 0.04);
          const hp = c.createBiquadFilter();
          hp.type = 'highpass'; hp.frequency.value = 6000;
          hn.connect(hp).connect(hg).connect(c.destination);
          hn.start(now + i * 0.25); hn.stop(now + i * 0.25 + 0.05);
        }
        // Analyser for beat detection
        if (!window.__beatAnalyser) {
          const ana = c.createAnalyser();
          ana.fftSize = 256;
          // Hook via master gain - we'll compute beat via direct envelope below
          window.__beatAnalyser = ana;
        }
        beatTimer = setTimeout(scheduleBeat, 500);
      }
      let beatTimer = null;
      // Start on click/touch
      function start() { if (!beatTimer) scheduleBeat(); }
      window.addEventListener('click', start, { once: true });
      window.addEventListener('touchstart', start, { once: true });
    } catch (e) { /* audio not available — beat will be simulated */ }
  })();

  // Simulate beat intensity if audio not yet started
  function getBeat(t) {
    // Bass component (slow)
    const b1 = Math.pow(Math.sin(t * 6), 2);
    // Snare
    const b2 = Math.pow(Math.sin(t * 12 + 1), 8);
    return b1 * 0.7 + b2 * 0.3;
  }

  // ---------- Three.js Scene ----------
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x050810, 0.02);

  const camera = new THREE.PerspectiveCamera(
    50, canvas.clientWidth / canvas.clientHeight, 0.1, 100
  );
  camera.position.set(0, 1.5, 12);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(canvas.clientWidth, canvas.clientHeight);
  renderer.setClearColor(0x050810, 0);

  // ---------- Lighting ----------
  scene.add(new THREE.AmbientLight(0x112233, 0.7));

  const neonCyan = new THREE.PointLight(0x00f0ff, 3.5, 30);
  neonCyan.position.set(-7, 5, 5); scene.add(neonCyan);

  const neonMagenta = new THREE.PointLight(0xff00aa, 3.5, 30);
  neonMagenta.position.set(7, -2, 5); scene.add(neonMagenta);

  const neonYellow = new THREE.PointLight(0xffee00, 1.8, 20);
  neonYellow.position.set(0, 7, 3); scene.add(neonYellow);

  // ---------- Dance Floor ----------
  const floorGeo = new THREE.PlaneGeometry(30, 30, 30, 30);
  const floorColors = new Float32Array(floorGeo.attributes.position.count * 3);
  for (let i = 0; i < floorGeo.attributes.position.count; i++) {
    const x = floorGeo.attributes.position.getX(i);
    const y = floorGeo.attributes.position.getY(i);
    const isEven = (Math.floor((x + 15)) + Math.floor((y + 15))) % 2 === 0;
    if (isEven) {
      floorColors[i * 3] = 0.02; floorColors[i * 3 + 1] = 0.05; floorColors[i * 3 + 2] = 0.12;
    } else {
      floorColors[i * 3] = 0.08; floorColors[i * 3 + 1] = 0.02; floorColors[i * 3 + 2] = 0.10;
    }
  }
  floorGeo.setAttribute('color', new THREE.BufferAttribute(floorColors, 3));
  const floor = new THREE.Mesh(floorGeo, new THREE.MeshStandardMaterial({
    vertexColors: true, metalness: 0.5, roughness: 0.3,
  }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -3;
  scene.add(floor);

  // ---------- Disco Ball ----------
  const mirrorGroup = new THREE.Group(); scene.add(mirrorGroup);
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 2), new THREE.MeshStandardMaterial({
    color: 0xffffff, metalness: 1.0, roughness: 0.05, emissive: 0x222233, emissiveIntensity: 0.3,
  }));
  ball.position.set(0, 6, -2); mirrorGroup.add(ball);
  mirrorGroup.add(new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 2, 6),
    new THREE.MeshStandardMaterial({ color: 0x444466, metalness: 0.8, roughness: 0.3 })
  ));
  mirrorGroup.children[1].position.set(0, 7.5, -2);

  // ---------- Light Beams ----------
  const beamCount = 16;
  const beams = [];
  const beamColors = [0x00f0ff, 0xff00aa, 0xffee00, 0x00ff88];
  for (let i = 0; i < beamCount; i++) {
    const angle = (i / beamCount) * Math.PI * 2;
    const geo = new THREE.CylinderGeometry(0.02, 0.4, 8, 6, 1, true);
    const mat = new THREE.MeshBasicMaterial({
      color: beamColors[i % 4], transparent: true, opacity: 0.15,
      side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const b = new THREE.Mesh(geo, mat);
    b.position.set(Math.cos(angle) * 2, 2, Math.sin(angle) * 2 - 2);
    b.lookAt(Math.cos(angle) * 6, -3, Math.sin(angle) * 6 - 2);
    b.userData = { baseAngle: angle };
    scene.add(b); beams.push(b);
  }

  // ============================================================
  // ROBOT GIRL DANCER — 机械少女
  // 建模：关节式层级，纤细比例 + 霓虹头发 + 心形胸饰
  // ============================================================
  const girlColorSets = [
    { body: 0x0a0a18, accent: 0x00f0ff, accent2: 0x00a0cc, name: 'cyan' },
    { body: 0x0a0a18, accent: 0xff00aa, accent2: 0xcc0088, name: 'magenta' },
    { body: 0x0a0a18, accent: 0xffee00, accent2: 0xccbb00, name: 'yellow' },
    { body: 0x0a0a18, accent: 0x00ff88, accent2: 0x00bb55, name: 'green' },
    { body: 0x0a0a18, accent: 0xb400ff, accent2: 0x8800cc, name: 'purple' },
    { body: 0x0a0a18, accent: 0xff6600, accent2: 0xcc4400, name: 'orange' },
  ];

  function makeRobotGirl(x, z, colorIdx, danceStyle) {
    const palette = girlColorSets[colorIdx % girlColorSets.length];
    const darkMat = new THREE.MeshStandardMaterial({
      color: palette.body, metalness: 0.7, roughness: 0.25,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: palette.accent, metalness: 0.4, roughness: 0.35,
      emissive: palette.accent2, emissiveIntensity: 1.3,
    });
    const hairMat = new THREE.MeshStandardMaterial({
      color: palette.accent, metalness: 0.2, roughness: 0.5,
      emissive: palette.accent2, emissiveIntensity: 1.5,
    });

    const girl = new THREE.Group();
    girl.position.set(x, -3, z);

    // ------- HEAD -------
    const headGroup = new THREE.Group();
    headGroup.position.y = 1.75;
    girl.add(headGroup);

    // Head (oval, slightly taller for feminine feel)
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 12), darkMat);
    head.scale.set(0.9, 1.05, 0.85);
    headGroup.add(head);

    // Face plate (glowing strip)
    const facePlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.08, 0.02),
      accentMat
    );
    facePlate.position.set(0, 0.02, 0.22);
    headGroup.add(facePlate);

    // 2 glowing eyes (small spheres)
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 10), accentMat);
    eyeL.position.set(-0.08, 0.02, 0.23); headGroup.add(eyeL);
    const eyeR = eyeL.clone(); eyeR.position.x = 0.08; headGroup.add(eyeR);

    // ------- HAIR — long neon strips flowing down -------
    const hairCount = 6;
    const hairStrips = [];
    for (let i = 0; i < hairCount; i++) {
      const hair = new THREE.Mesh(
        new THREE.BoxGeometry(0.015, 0.9 + Math.random() * 0.3, 0.01),
        hairMat
      );
      const spread = 0.22;
      hair.position.set(
        (Math.random() - 0.5) * spread,
        -0.25 - Math.random() * 0.1,
        -0.22 - Math.random() * 0.05
      );
      hair.rotation.x = (Math.random() - 0.5) * 0.3;
      hair.rotation.z = (Math.random() - 0.5) * 0.2;
      hair.userData = { stiffness: 0.6 + Math.random() * 0.4, baseRotZ: hair.rotation.z };
      headGroup.add(hair);
      hairStrips.push(hair);
    }

    // ------- NECK -------
    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.075, 0.22, 8), darkMat
    );
    neck.position.y = 1.42;
    girl.add(neck);

    // ------- TORSO (slim, slightly hourglass) -------
    const torso = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.95, 0.28), darkMat
    );
    torso.position.y = 0.92;
    girl.add(torso);

    // Glowing spine line down torso
    const spine = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.85, 0.29), accentMat
    );
    spine.position.set(0, 0.92, 0);
    girl.add(spine);

    // Heart-shaped chest LED
    // Build heart from 2 spheres + cone
    const heart = new THREE.Group();
    heart.position.set(0, 1.05, 0.15);
    const heartS = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), accentMat);
    heartS.scale.set(1, 0.85, 0.7); heartS.position.set(-0.035, 0.02, 0); heart.add(heartS);
    const heartS2 = heartS.clone(); heartS2.position.x = 0.035; heart.add(heartS2);
    const heartTip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.1, 10), accentMat);
    heartTip.position.set(0, -0.05, 0); heartTip.rotation.z = Math.PI; heart.add(heartTip);
    girl.add(heart);

    // Waist accent ring
    const waistRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.015, 6, 20), accentMat
    );
    waistRing.rotation.x = Math.PI / 2;
    waistRing.position.y = 0.5;
    girl.add(waistRing);

    // ------- SHOULDER JOINTS -------
    const shoulderL = new THREE.Group();
    shoulderL.position.set(-0.3, 1.25, 0);
    girl.add(shoulderL);
    const shoulderR = new THREE.Group();
    shoulderR.position.set(0.3, 1.25, 0);
    girl.add(shoulderR);

    // ------- ARMS (two-joint system: shoulder → elbow → hand) -------
    function buildArm(shoulder, side) {
      // Upper arm (shoulder → elbow)
      const upper = new THREE.Group();
      const upperMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.55, 0.08), darkMat
      );
      upperMesh.position.y = -0.28;
      upper.add(upperMesh);
      // Elbow joint (glowing)
      const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), accentMat);
      elbow.position.y = -0.56;
      upper.add(elbow);
      // Forearm group (child of elbow position)
      const fore = new THREE.Group();
      fore.position.y = -0.56;
      const foreMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.07, 0.5, 0.07), darkMat
      );
      foreMesh.position.y = -0.25;
      fore.add(foreMesh);
      // Hand (glowing sphere)
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 12), accentMat);
      hand.position.y = -0.53;
      fore.add(hand);
      // Wrist glow ring
      const wrist = new THREE.Mesh(
        new THREE.TorusGeometry(0.05, 0.012, 4, 12), accentMat
      );
      wrist.position.y = -0.5; wrist.rotation.x = Math.PI / 2;
      fore.add(wrist);
      upper.add(fore);
      shoulder.add(upper);
      return { group: shoulder, upper, fore, hand, elbow };
    }

    const armL = buildArm(shoulderL, -1);
    const armR = buildArm(shoulderR, 1);

    // ------- LEGS (two-joint: hip → knee → foot) -------
    function buildLeg(hipX) {
      const hip = new THREE.Group();
      hip.position.set(hipX, 0.45, 0);
      // Thigh
      const thigh = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.7, 0.09), darkMat
      );
      thigh.position.y = -0.35;
      hip.add(thigh);
      // Knee joint (glowing)
      const knee = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), accentMat);
      knee.position.y = -0.7;
      hip.add(knee);
      // Shin (group)
      const shin = new THREE.Group();
      shin.position.y = -0.7;
      const shinMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.65, 0.08), darkMat
      );
      shinMesh.position.y = -0.32;
      shin.add(shinMesh);
      // Foot (glowing)
      const foot = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.05, 0.2), accentMat
      );
      foot.position.set(0, -0.65, 0.03);
      shin.add(foot);
      // Ankle ring
      const ankle = new THREE.Mesh(
        new THREE.TorusGeometry(0.045, 0.01, 4, 12), accentMat
      );
      ankle.position.set(0, -0.6, 0); ankle.rotation.x = Math.PI / 2;
      shin.add(ankle);
      hip.add(shin);
      girl.add(hip);
      return { group: hip, shin, foot, knee };
    }
    const legL = buildLeg(-0.14);
    const legR = buildLeg(0.14);

    // Floor glow disc under each girl (Additive)
    const discGeo = new THREE.CircleGeometry(1.0, 24);
    const discMat = new THREE.MeshBasicMaterial({
      color: palette.accent, transparent: true, opacity: 0.25,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const floorDisc = new THREE.Mesh(discGeo, discMat);
    floorDisc.rotation.x = -Math.PI / 2;
    floorDisc.position.y = -0.05;
    girl.add(floorDisc);

    // Store dance data
    girl.userData = {
      palette,
      phase: Math.random() * Math.PI * 2,
      speed: 1.0 + Math.random() * 0.8,
      danceStyle, // enum: 'wave' 'hip' 'jump' 'sway' 'pose' 'spin'
      armL, armR, legL, legR,
      headGroup, heart, hairStrips, floorDisc,
    };
    scene.add(girl);
    return girl;
  }

  // Place 6 girls in a wide semi-circle around center robot spot
  const danceStyles = ['wave', 'hip', 'jump', 'sway', 'pose', 'spin'];
  const dancers = [];
  const dancePositions = [
    { x: -7.0, z: 0.5 },
    { x: -5.0, z: 3.0 },
    { x: -2.5, z: 4.5 },
    { x: 2.5, z: 4.5 },
    { x: 5.0, z: 3.0 },
    { x: 7.0, z: 0.5 },
  ];
  dancePositions.forEach((p, i) => {
    dancers.push(makeRobotGirl(p.x, p.z, i, danceStyles[i % 6]));
  });

  // ------- CENTER ROBOT (original, slightly smaller) -------
  const robot = new THREE.Group();
  scene.add(robot);
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x8899aa, metalness: 0.95, roughness: 0.15,
  });
  const rDark = new THREE.MeshStandardMaterial({
    color: 0x1a1a2a, metalness: 0.7, roughness: 0.3,
  });
  const rCyan = new THREE.MeshStandardMaterial({
    color: 0x00f0ff, metalness: 0.3, roughness: 0.4,
    emissive: 0x00aacc, emissiveIntensity: 1.2,
  });
  const rMag = new THREE.MeshStandardMaterial({
    color: 0xff00aa, metalness: 0.3, roughness: 0.4,
    emissive: 0xcc0088, emissiveIntensity: 1.2,
  });
  const rHead = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.85, 0.7), rDark);
  rHead.position.set(0, 1.0, 0); robot.add(rHead);
  const rEyeL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.04), rCyan);
  rEyeL.position.set(-0.2, 1.05, 0.36); robot.add(rEyeL);
  const rEyeR = rEyeL.clone(); rEyeR.position.x = 0.2; robot.add(rEyeR);
  const rAnt = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 8), metalMat);
  rAnt.position.set(0, 1.6, 0); robot.add(rAnt);
  const rAntTip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), rMag);
  rAntTip.position.set(0, 1.88, 0); robot.add(rAntTip);
  const rBody = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 0.8), rDark);
  rBody.position.set(0, -0.2, 0); robot.add(rBody);
  const rCore = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 1), rCyan);
  rCore.position.set(0, -0.1, 0.45); robot.add(rCore);
  const rSL = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 14), metalMat);
  rSL.position.set(-0.85, 0.6, 0); robot.add(rSL);
  const rSR = rSL.clone(); rSR.position.x = 0.85; robot.add(rSR);
  const rArmL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.9, 12), metalMat);
  rArmL.position.set(-0.95, 0.05, 0); robot.add(rArmL);
  const rArmR = rArmL.clone(); rArmR.position.x = 0.95; robot.add(rArmR);
  const rLegL = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.0, 12), metalMat);
  rLegL.position.set(-0.35, -1.35, 0); robot.add(rLegL);
  const rLegR = rLegL.clone(); rLegR.position.x = 0.35; robot.add(rLegR);
  robot.position.set(0, -3, 0);

  // Floating bits
  const floats = new THREE.Group(); scene.add(floats);
  const floatColors = [rCyan, rMag];
  for (let i = 0; i < 12; i++) {
    const s = 0.06 + Math.random() * 0.12;
    const geo = [
      new THREE.IcosahedronGeometry(s, 0),
      new THREE.OctahedronGeometry(s, 0),
      new THREE.TetrahedronGeometry(s, 0),
    ][Math.floor(Math.random() * 3)];
    const m = new THREE.Mesh(geo, floatColors[i % 2]);
    m.position.set((Math.random() - 0.5) * 20, -1 + Math.random() * 5, -6 - Math.random() * 10);
    m.userData = { rs: 0.01 + Math.random() * 0.015, fs: 0.5 + Math.random() };
    floats.add(m);
  }

  // Stars
  const starCount = 500;
  const starGeo = new THREE.BufferGeometry();
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    starPos[i * 3] = (Math.random() - 0.5) * 50;
    starPos[i * 3 + 1] = (Math.random() - 0.5) * 30;
    starPos[i * 3 + 2] = (Math.random() - 0.5) * 20 - 8;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({
    color: 0x88ccff, size: 0.04, transparent: true, opacity: 0.6,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  scene.add(stars);

  // ---------- Mouse Parallax ----------
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener('mousemove', (e) => {
    mouse.tx = (e.clientX / window.innerWidth - 0.5) * 2;
    mouse.ty = (e.clientY / window.innerHeight - 0.5) * 2;
  });

  // ---------- Resize ----------
  function onResize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    camera.aspect = w / h; camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  window.addEventListener('resize', onResize);

  // ---------- ANIMATION LOOP ----------
  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    const beat = getBeat(t);

    mouse.x += (mouse.tx - mouse.x) * 0.06;
    mouse.y += (mouse.ty - mouse.y) * 0.06;

    camera.position.x = mouse.x * 1.8;
    camera.position.y = 1.5 - mouse.y * 0.8 + Math.sin(t * 0.4) * 0.1;
    camera.lookAt(0, -1, 0);

    // Mirror ball
    ball.rotation.y += 0.02; ball.rotation.x += 0.01;
    ball.scale.setScalar(1 + beat * 0.1);

    // Light beams sweep
    beams.forEach((b, i) => {
      const a = b.userData.baseAngle + t * 0.2 + Math.sin(t * 0.7 + i) * 0.4;
      b.position.set(Math.cos(a) * 4, 2 + Math.sin(t * 1.5 + i) * 1.5, Math.sin(a) * 4 - 2);
      b.lookAt(Math.cos(a) * 10, -3, Math.sin(a) * 10 - 2);
      b.material.opacity = 0.1 + beat * 0.15 + Math.sin(t * 3 + i) * 0.08;
    });

    // Center robot
    robot.position.y = -3 + Math.abs(Math.sin(t * 2)) * 0.25 + beat * 0.15;
    robot.rotation.y = Math.sin(t * 0.8) * 0.3 + mouse.x * 0.15;
    rCore.scale.setScalar(1 + Math.sin(t * 4) * 0.2 + beat * 0.3);
    rCore.material.emissiveIntensity = 1 + Math.sin(t * 4) * 0.6 + beat * 0.5;
    rAntTip.material.emissiveIntensity = 1 + Math.sin(t * 5) * 0.8 + beat * 0.4;
    rArmL.rotation.z = Math.sin(t * 2) * 0.4;
    rArmR.rotation.z = Math.sin(t * 2 + Math.PI) * 0.4;

    // ============================================================
    // GIRL DANCE CHOREOGRAPHY — each has unique moves
    // ============================================================
    dancers.forEach((girl) => {
      const ud = girl.userData;
      const bs = t * ud.speed + ud.phase;
      const bs2 = bs * 2;
      const beat1 = Math.sin(bs);
      const beat2 = Math.sin(bs2);
      const beat3 = Math.sin(bs * 1.5);

      // ---- Global bounce + sway ----
      girl.position.y = -3 + Math.abs(beat1) * 0.25 + beat * 0.15;
      girl.rotation.y = Math.sin(t * 0.25 + ud.phase) * 0.25;

      // Floor disc pulse
      ud.floorDisc.material.opacity = 0.2 + beat * 0.25;
      ud.floorDisc.scale.setScalar(0.8 + beat * 0.4 + Math.sin(t * 2 + ud.phase) * 0.1);

      // Heart pulse
      ud.heart.scale.setScalar(1 + beat * 0.25 + Math.sin(t * 5) * 0.08);

      // Hair physics (each strip slightly offset from head)
      ud.hairStrips.forEach((h, i) => {
        h.rotation.x = Math.sin(t * 1.2 + ud.phase + i * 0.4) * 0.15 + beat * 0.2;
        h.rotation.z = h.userData.baseRotZ + Math.sin(t * 1.5 + i) * 0.1 + beat * 0.15;
      });

      // ---- Dance-style specific moves ----
      if (ud.danceStyle === 'wave') {
        // Wave: arms undulate up/down opposite
        ud.armL.group.rotation.x = -0.3 + beat1 * 0.8;
        ud.armR.group.rotation.x = -0.3 - beat1 * 0.8;
        ud.armL.fore.rotation.x = beat2 * 0.7;
        ud.armR.fore.rotation.x = -beat2 * 0.7;
        ud.armL.group.rotation.z = -0.2 + beat2 * 0.3;
        ud.armR.group.rotation.z = 0.2 - beat2 * 0.3;
        // head sways
        ud.headGroup.rotation.z = Math.sin(t * 1.5 + ud.phase) * 0.15;
        ud.headGroup.rotation.x = Math.sin(t * 0.8 + ud.phase) * 0.1;
        // legs march
        ud.legL.group.rotation.x = beat1 * 0.3;
        ud.legR.group.rotation.x = -beat1 * 0.3;
        ud.legL.shin.rotation.x = beat2 * 0.25;
        ud.legR.shin.rotation.x = -beat2 * 0.25;
      } else if (ud.danceStyle === 'hip') {
        // Hip: body sways side-to-side, arms swing
        girl.position.x = ud.armL.group.parent.position.x + Math.sin(t * 1.2 + ud.phase) * 0.1; // slight hip shift
        ud.armL.group.rotation.z = -0.4 - beat1 * 0.6;
        ud.armR.group.rotation.z = 0.4 + beat1 * 0.6;
        ud.armL.group.rotation.x = beat2 * 0.5;
        ud.armR.group.rotation.x = -beat2 * 0.5;
        ud.armL.fore.rotation.z = beat2 * 0.5;
        ud.armR.fore.rotation.z = -beat2 * 0.5;
        ud.legL.group.rotation.z = beat3 * 0.15;
        ud.legR.group.rotation.z = -beat3 * 0.15;
        ud.headGroup.rotation.z = Math.sin(t * 1.8 + ud.phase) * 0.12;
      } else if (ud.danceStyle === 'jump') {
        // Jump: big vertical bounce, arms up on peak
        const j = Math.abs(Math.sin(bs));
        girl.position.y = -3 + j * 0.55 + beat * 0.2;
        ud.armL.group.rotation.x = -1.2 - beat1 * 0.8;
        ud.armR.group.rotation.x = -1.2 - beat1 * 0.8;
        ud.armL.group.rotation.z = -0.15 + beat2 * 0.3;
        ud.armR.group.rotation.z = 0.15 - beat2 * 0.3;
        ud.armL.fore.rotation.z = beat2 * 0.4;
        ud.armR.fore.rotation.z = -beat2 * 0.4;
        // knees bend on landing
        const land = Math.sin(bs) < 0 ? 0.35 : 0;
        ud.legL.group.rotation.x = land;
        ud.legR.group.rotation.x = land;
        ud.legL.shin.rotation.x = -land;
        ud.legR.shin.rotation.x = -land;
      } else if (ud.danceStyle === 'sway') {
        // Sway: graceful side-to-side, arms flow like ribbons
        girl.rotation.z = Math.sin(t * 0.8 + ud.phase) * 0.06;
        ud.armL.group.rotation.x = -0.5 + Math.sin(t * 0.9 + ud.phase) * 0.7;
        ud.armR.group.rotation.x = -0.5 + Math.sin(t * 0.9 + ud.phase + 1.5) * 0.7;
        ud.armL.group.rotation.z = -0.5 + Math.sin(t * 0.7 + ud.phase) * 0.4;
        ud.armR.group.rotation.z = 0.5 + Math.sin(t * 0.7 + ud.phase + 1.5) * 0.4;
        ud.armL.fore.rotation.z = Math.sin(t * 1.1 + ud.phase) * 0.6;
        ud.armR.fore.rotation.z = Math.sin(t * 1.1 + ud.phase + 1.5) * 0.6;
        ud.headGroup.rotation.z = Math.sin(t * 0.6 + ud.phase) * 0.18;
      } else if (ud.danceStyle === 'pose') {
        // Pose: holds a pose and twitches on beat
        const holdT = Math.sin(t * 0.3 + ud.phase);
        ud.armL.group.rotation.x = -0.8;
        ud.armL.group.rotation.z = -0.6;
        ud.armR.group.rotation.x = -0.2 + beat * 0.4;
        ud.armR.group.rotation.z = 0.5;
        ud.armL.fore.rotation.z = -0.3 + beat * 0.5;
        ud.armR.fore.rotation.z = beat * 0.4;
        ud.legL.group.rotation.x = beat * 0.2;
        ud.legR.group.rotation.x = -beat * 0.15;
        ud.headGroup.rotation.z = holdT * 0.1 + beat * 0.1;
        ud.headGroup.rotation.x = holdT * 0.15;
      } else if (ud.danceStyle === 'spin') {
        // Spin: body rotates full circles + arms spread
        girl.rotation.y = (t * 1.8 + ud.phase * 0.5) % (Math.PI * 2);
        ud.armL.group.rotation.x = -0.3;
        ud.armL.group.rotation.z = -1.3;
        ud.armR.group.rotation.x = -0.3;
        ud.armR.group.rotation.z = 1.3;
        ud.armL.fore.rotation.x = beat2 * 0.5;
        ud.armR.fore.rotation.x = -beat2 * 0.5;
        ud.legL.group.rotation.x = beat1 * 0.25;
        ud.legR.group.rotation.x = -beat1 * 0.25;
      }
    });

    // Neon lights pulse with beat
    neonCyan.intensity = 2.5 + Math.sin(t * 2.2) * 1.2 + beat * 1.5;
    neonMagenta.intensity = 2.5 + Math.sin(t * 1.8 + 1) * 1.2 + beat * 1.5;
    neonYellow.intensity = 1.2 + Math.sin(t * 3) * 0.6 + beat * 0.8;

    // Floats
    floats.children.forEach((m) => {
      m.rotation.x += m.userData.rs; m.rotation.y += m.userData.rs * 0.7;
      m.position.y += Math.sin(t * m.userData.fs + m.position.x) * 0.005;
      m.scale.setScalar(1 + beat * 0.3);
    });

    stars.rotation.y += 0.0003;

    renderer.render(scene, camera);
  }
  animate();
})();
