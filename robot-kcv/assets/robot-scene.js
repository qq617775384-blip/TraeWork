/* ============================================================
 * ROBOT·KTV v2 — Three.js Scene
 * 机器人 + 舞池地面 + 光束柱 + 3D 低模舞者剪影
 * ============================================================ */

(function () {
  'use strict';
  if (typeof THREE === 'undefined') return;

  const canvas = document.getElementById('robot-scene');
  if (!canvas) return;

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
  neonCyan.position.set(-7, 5, 5);
  scene.add(neonCyan);

  const neonMagenta = new THREE.PointLight(0xff00aa, 3.5, 30);
  neonMagenta.position.set(7, -2, 5);
  scene.add(neonMagenta);

  const neonYellow = new THREE.PointLight(0xffee00, 1.8, 20);
  neonYellow.position.set(0, 7, 3);
  scene.add(neonYellow);

  // ---------- Dance Floor (checkerboard + glowing tiles) ----------
  const floorGeo = new THREE.PlaneGeometry(30, 30, 30, 30);
  const floorPositions = floorGeo.attributes.position;
  const floorColors = new Float32Array(floorPositions.count * 3);
  for (let i = 0; i < floorPositions.count; i++) {
    const x = floorPositions.getX(i);
    const y = floorPositions.getY(i);
    const cx = Math.floor((x + 15));
    const cy = Math.floor((y + 15));
    const isEven = (cx + cy) % 2 === 0;
    if (isEven) {
      floorColors[i * 3] = 0.02;
      floorColors[i * 3 + 1] = 0.05;
      floorColors[i * 3 + 2] = 0.12;
    } else {
      floorColors[i * 3] = 0.08;
      floorColors[i * 3 + 1] = 0.02;
      floorColors[i * 3 + 2] = 0.10;
    }
  }
  floorGeo.setAttribute('color', new THREE.BufferAttribute(floorColors, 3));
  const floorMat = new THREE.MeshStandardMaterial({
    vertexColors: true, metalness: 0.5, roughness: 0.3,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -3;
  scene.add(floor);

  // ---------- Mirror Ball (disco ball) ----------
  const mirrorGroup = new THREE.Group();
  scene.add(mirrorGroup);
  const ball = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.8, 2),
    new THREE.MeshStandardMaterial({
      color: 0xffffff, metalness: 1.0, roughness: 0.05,
      emissive: 0x222233, emissiveIntensity: 0.3,
    })
  );
  ball.position.set(0, 6, -2);
  mirrorGroup.add(ball);
  // support pole
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 2, 6),
    new THREE.MeshStandardMaterial({ color: 0x444466, metalness: 0.8, roughness: 0.3 })
  );
  pole.position.set(0, 7.5, -2);
  mirrorGroup.add(pole);

  // ---------- Light Beams coming from mirror ball ----------
  const beamCount = 12;
  const beams = [];
  const beamColors = [0x00f0ff, 0xff00aa, 0xffee00, 0x00ff88];
  for (let i = 0; i < beamCount; i++) {
    const angle = (i / beamCount) * Math.PI * 2;
    const color = beamColors[i % beamColors.length];
    const beamGeo = new THREE.CylinderGeometry(0.02, 0.4, 8, 6, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: color, transparent: true, opacity: 0.15,
      side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(Math.cos(angle) * 2, 2, Math.sin(angle) * 2 - 2);
    beam.lookAt(Math.cos(angle) * 6, -3, Math.sin(angle) * 6 - 2);
    beam.userData = { baseAngle: angle, colorIdx: i % 4 };
    scene.add(beam);
    beams.push(beam);
  }

  // ---------- 3D Low-Poly Dancer Silhouettes ----------
  // Abstract humanoid figures made of simple geometry, standing around the robot
  function makeDancer(x, z, colorIdx) {
    const g = new THREE.Group();
    const colors = [0x00f0ff, 0xff00aa, 0xffee00, 0x00ff88];
    const mat = new THREE.MeshStandardMaterial({
      color: colors[colorIdx], metalness: 0.3, roughness: 0.5,
      emissive: colors[colorIdx], emissiveIntensity: 0.8,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x0a0a18, metalness: 0.5, roughness: 0.3,
    });

    // Body (elongated box)
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.2, 0.3), darkMat);
    body.position.y = 0.6;
    g.add(body);

    // Head (sphere)
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), darkMat);
    head.position.y = 1.55;
    g.add(head);

    // Neck connector
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.25, 8), darkMat);
    neck.position.y = 1.3;
    g.add(neck);

    // Left arm — pivot at shoulder
    const armL = new THREE.Group();
    armL.position.set(-0.3, 1.1, 0);
    const armUpperL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.65, 0.15), darkMat);
    armUpperL.position.y = -0.3;
    armL.add(armUpperL);
    const armForeL = new THREE.Group();
    armForeL.position.y = -0.6;
    const armLowerL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.55, 0.13), darkMat);
    armForeL.add(armLowerL);
    // glowing hand
    const handL = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), mat);
    handL.position.y = -0.32;
    armForeL.add(handL);
    armL.add(armForeL);
    g.add(armL);

    // Right arm (mirror)
    const armR = armL.clone();
    armR.position.x = 0.3;
    armR.scale.x = -1;
    g.add(armR);

    // Legs
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.9, 0.18), darkMat);
    legL.position.set(-0.13, -0.45, 0);
    g.add(legL);
    const legR = legL.clone();
    legR.position.x = 0.13;
    g.add(legR);

    // Shoes (glowing)
    const shoeL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.3), mat);
    shoeL.position.set(-0.13, -0.95, 0.05);
    g.add(shoeL);
    const shoeR = shoeL.clone();
    shoeR.position.x = 0.13;
    g.add(shoeR);

    g.position.set(x, -3, z);
    g.userData = {
      baseX: x, baseZ: z,
      phase: Math.random() * Math.PI * 2,
      speed: 0.8 + Math.random() * 0.6,
      armL, armR, armForeL: armL.children[1], armForeR: armR.children[1],
      body, colorIdx,
    };
    scene.add(g);
    return g;
  }

  const dancers = [
    makeDancer(-5, -1, 0),
    makeDancer(-3.5, 2, 1),
    makeDancer(3.5, 2, 2),
    makeDancer(5, -1, 3),
  ];

  // ---------- Original Robot (rebuilt compact) ----------
  const robot = new THREE.Group();
  scene.add(robot);
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x8899aa, metalness: 0.95, roughness: 0.15 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1a1a2a, metalness: 0.7, roughness: 0.3 });
  const cyanMat = new THREE.MeshStandardMaterial({ color: 0x00f0ff, metalness: 0.3, roughness: 0.4, emissive: 0x00aacc, emissiveIntensity: 1.2 });
  const magentaMat = new THREE.MeshStandardMaterial({ color: 0xff00aa, metalness: 0.3, roughness: 0.4, emissive: 0xcc0088, emissiveIntensity: 1.2 });

  // Head with eyes
  const head = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.85, 0.7), darkMat);
  head.position.set(0, 1.0, 0);
  robot.add(head);
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.04), cyanMat);
  eyeL.position.set(-0.2, 1.05, 0.36);
  robot.add(eyeL);
  const eyeR = eyeL.clone(); eyeR.position.x = 0.2;
  robot.add(eyeR);
  // Antenna
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 8), metalMat);
  ant.position.set(0, 1.6, 0);
  robot.add(ant);
  const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), magentaMat);
  antTip.position.set(0, 1.88, 0);
  robot.add(antTip);

  // Body
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 0.8), darkMat);
  body.position.set(0, -0.2, 0);
  robot.add(body);
  // Glowing chest core
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 1), cyanMat);
  core.position.set(0, -0.1, 0.45);
  robot.add(core);
  // Shoulder balls
  const sL = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 14), metalMat);
  sL.position.set(-0.85, 0.6, 0); robot.add(sL);
  const sR = sL.clone(); sR.position.x = 0.85; robot.add(sR);
  // Arms
  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.9, 12), metalMat);
  armL.position.set(-0.95, 0.05, 0); robot.add(armL);
  const armR = armL.clone(); armR.position.x = 0.95; robot.add(armR);
  // Legs
  const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.0, 12), metalMat);
  legL.position.set(-0.35, -1.35, 0); robot.add(legL);
  const legR = legL.clone(); legR.position.x = 0.35; robot.add(legR);

  robot.position.set(0, -1.2, -2);

  // ---------- Floating Circuit Bits ----------
  const floats = new THREE.Group();
  scene.add(floats);
  for (let i = 0; i < 8; i++) {
    const colors = [cyanMat, magentaMat];
    const s = 0.08 + Math.random() * 0.12;
    const geo = [
      new THREE.IcosahedronGeometry(s, 0),
      new THREE.OctahedronGeometry(s, 0),
      new THREE.TetrahedronGeometry(s, 0),
    ][Math.floor(Math.random() * 3)];
    const m = new THREE.Mesh(geo, colors[i % 2]);
    m.position.set(
      (Math.random() - 0.5) * 18,
      -2 + Math.random() * 6,
      -6 - Math.random() * 8
    );
    m.userData = { rotSpeed: 0.01 + Math.random() * 0.015, floatSpeed: 0.5 + Math.random() };
    floats.add(m);
  }

  // ---------- Background Stars ----------
  const starGeo = new THREE.BufferGeometry();
  const starCount = 500;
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
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  window.addEventListener('resize', onResize);

  // ---------- Animation Loop ----------
  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();

    mouse.x += (mouse.tx - mouse.x) * 0.06;
    mouse.y += (mouse.ty - mouse.y) * 0.06;

    camera.position.x = mouse.x * 1.5;
    camera.position.y = 1.5 - mouse.y * 1.0 + Math.sin(t * 0.4) * 0.15;
    camera.lookAt(0, 0, -1);

    // Mirror ball spin
    mirrorGroup.children[0].rotation.y += 0.02;
    mirrorGroup.children[0].rotation.x += 0.01;

    // Light beams sweep
    beams.forEach((beam) => {
      const angle = beam.userData.baseAngle + t * 0.3 + Math.sin(t * 0.7 + beam.userData.baseAngle) * 0.5;
      beam.position.set(Math.cos(angle) * 3, 2 + Math.sin(t * 1.5 + beam.userData.baseAngle) * 1.5, Math.sin(angle) * 3 - 2);
      beam.lookAt(Math.cos(angle) * 8, -3, Math.sin(angle) * 8 - 2);
      beam.material.opacity = 0.12 + Math.sin(t * 3 + beam.userData.baseAngle) * 0.1;
    });

    // Robotic dance
    robot.position.y = -1.2 + Math.abs(Math.sin(t * 1.5)) * 0.2;
    robot.rotation.y = Math.sin(t * 0.8) * 0.3 + mouse.x * 0.2;
    core.scale.setScalar(1 + Math.sin(t * 3) * 0.15);
    core.material.emissiveIntensity = 1 + Math.sin(t * 3) * 0.6;
    antTip.material.emissiveIntensity = 1 + Math.sin(t * 4) * 0.8;
    // robot arms sway
    armL.rotation.z = Math.sin(t * 1.5) * 0.3;
    armR.rotation.z = Math.sin(t * 1.5 + Math.PI) * 0.3;

    // Dancers dancing
    dancers.forEach((d) => {
      const ud = d.userData;
      const beat = Math.sin(t * ud.speed + ud.phase);
      const beat2 = Math.sin(t * ud.speed * 2 + ud.phase);
      // body bounce
      d.position.y = -3 + Math.abs(beat) * 0.3;
      d.rotation.y = Math.sin(t * 0.3 + ud.phase) * 0.25;
      // arm swing
      ud.armL.rotation.z = -0.5 - beat * 0.8;
      ud.armL.rotation.x = beat2 * 0.4;
      ud.armR.rotation.z = 0.5 + beat * 0.8;
      ud.armR.rotation.x = -beat2 * 0.4;
      // forearm wave
      ud.armForeL.rotation.z = beat2 * 0.6;
      ud.armForeR.rotation.z = -beat2 * 0.6;
      // upper arm raise
      ud.armL.rotation.x = beat * 0.5;
      ud.armR.rotation.x = -beat * 0.5;
    });

    // Neon lights pulse
    neonCyan.intensity = 2.5 + Math.sin(t * 2.2) * 1.2;
    neonMagenta.intensity = 2.5 + Math.sin(t * 1.8 + 1) * 1.2;
    neonYellow.intensity = 1.2 + Math.sin(t * 3) * 0.6;

    // Floats
    floats.children.forEach((m) => {
      m.rotation.x += m.userData.rotSpeed;
      m.rotation.y += m.userData.rotSpeed * 0.7;
      m.position.y += Math.sin(t * m.userData.floatSpeed + m.position.x) * 0.004;
    });

    stars.rotation.y += 0.0003;

    renderer.render(scene, camera);
  }
  animate();
})();
