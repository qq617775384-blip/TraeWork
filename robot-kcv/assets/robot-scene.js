/* ============================================================
 * ROBOT·KTV — Three.js Embodied AI Robot Scene
 * 机器人骨架 + 漂浮电路板元件 + 霓虹发光
 * ============================================================ */

(function () {
  'use strict';
  if (typeof THREE === 'undefined') return;

  const canvas = document.getElementById('robot-scene');
  if (!canvas) return;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x050810, 0.025);

  const camera = new THREE.PerspectiveCamera(
    50, canvas.clientWidth / canvas.clientHeight, 0.1, 100
  );
  camera.position.set(0, 0.5, 10);

  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: true, alpha: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(canvas.clientWidth, canvas.clientHeight);
  renderer.setClearColor(0x050810, 0);

  // ---------- Lighting ----------
  const amb = new THREE.AmbientLight(0x112233, 0.8);
  scene.add(amb);

  const neonCyan = new THREE.PointLight(0x00f0ff, 3, 30);
  neonCyan.position.set(-6, 4, 6);
  scene.add(neonCyan);

  const neonMagenta = new THREE.PointLight(0xff00aa, 3, 30);
  neonMagenta.position.set(6, -3, 6);
  scene.add(neonMagenta);

  const neonYellow = new THREE.PointLight(0xffee00, 1.5, 20);
  neonYellow.position.set(0, 6, 4);
  scene.add(neonYellow);

  const keyLight = new THREE.DirectionalLight(0xfff0dd, 0.6);
  keyLight.position.set(3, 5, 4);
  scene.add(keyLight);

  // ---------- Materials ----------
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x1a1a2a, metalness: 0.7, roughness: 0.3,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x8899aa, metalness: 0.95, roughness: 0.15,
  });
  const cyanMat = new THREE.MeshStandardMaterial({
    color: 0x00f0ff, metalness: 0.3, roughness: 0.4,
    emissive: 0x00aacc, emissiveIntensity: 1.2,
  });
  const magentaMat = new THREE.MeshStandardMaterial({
    color: 0xff00aa, metalness: 0.3, roughness: 0.4,
    emissive: 0xcc0088, emissiveIntensity: 1.2,
  });
  const yellowMat = new THREE.MeshStandardMaterial({
    color: 0xffee00, metalness: 0.2, roughness: 0.5,
    emissive: 0xccaa00, emissiveIntensity: 1.0,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x00f0ff, metalness: 0.0, roughness: 0.05,
    transparent: true, opacity: 0.35,
    emissive: 0x003344, emissiveIntensity: 0.5,
  });

  // ---------- Robot Skeleton ----------
  const robot = new THREE.Group();
  scene.add(robot);

  // HEAD — box with two glowing eye slits
  const head = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.0, 0.9), darkMat);
  head.position.set(0, 2.8, 0);
  robot.add(head);
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.05), cyanMat);
  eyeL.position.set(-0.25, 2.85, 0.46);
  robot.add(eyeL);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.25;
  robot.add(eyeR);
  // antenna
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 8), metalMat);
  antenna.position.set(0, 3.6, 0);
  robot.add(antenna);
  const antennaTip = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 16), magentaMat);
  antennaTip.position.set(0, 3.95, 0);
  robot.add(antennaTip);

  // NECK
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.3, 12), metalMat);
  neck.position.set(0, 2.15, 0);
  robot.add(neck);

  // TORSO — box with glowing chest plate
  const torso = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.0, 1.0), darkMat);
  torso.position.set(0, 1.0, 0);
  robot.add(torso);
  const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 0.05), glassMat);
  chestPlate.position.set(0, 1.2, 0.53);
  robot.add(chestPlate);
  // glowing core inside chest
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), cyanMat);
  core.position.set(0, 1.2, 0.6);
  robot.add(core);

  // SHOULDERS
  const shoulderL = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), metalMat);
  shoulderL.position.set(-1.05, 1.75, 0);
  robot.add(shoulderL);
  const shoulderR = shoulderL.clone();
  shoulderR.position.x = 1.05;
  robot.add(shoulderR);

  // ARMS
  const upperArmGeo = new THREE.CylinderGeometry(0.15, 0.15, 1.1, 12);
  const foreArmGeo = new THREE.CylinderGeometry(0.12, 0.12, 1.0, 12);
  const armGroupL = new THREE.Group();
  armGroupL.position.set(-1.2, 1.75, 0);
  robot.add(armGroupL);
  const upperArmL = new THREE.Mesh(upperArmGeo, metalMat);
  upperArmL.position.y = -0.55;
  armGroupL.add(upperArmL);
  const elbowL = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), metalMat);
  elbowL.position.y = -1.1;
  armGroupL.add(elbowL);
  const foreArmL = new THREE.Mesh(foreArmGeo, metalMat);
  foreArmL.position.y = -1.6;
  armGroupL.add(foreArmL);
  const handL = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 0.25), darkMat);
  handL.position.y = -2.1;
  armGroupL.add(handL);

  const armGroupR = armGroupL.clone();
  armGroupR.position.x = 1.2;
  robot.add(armGroupR);

  // LEGS
  const legGeo = new THREE.CylinderGeometry(0.18, 0.18, 1.5, 12);
  const legL = new THREE.Mesh(legGeo, metalMat);
  legL.position.set(-0.45, -0.75, 0);
  robot.add(legL);
  const legR = legL.clone();
  legR.position.x = 0.45;
  robot.add(legR);
  const footL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.15, 0.6), darkMat);
  footL.position.set(-0.45, -1.55, 0.08);
  robot.add(footL);
  const footR = footL.clone();
  footR.position.x = 0.45;
  robot.add(footR);

  // Small glowing indicator dots on torso
  for (let i = 0; i < 5; i++) {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8),
      i % 2 === 0 ? cyanMat : magentaMat);
    dot.position.set(-0.7 + i * 0.35, 0.3, 0.53);
    dot.userData.blinkDelay = i * 0.3;
    robot.add(dot);
  }

  // ---------- Floating Circuit Elements ----------
  const floats = new THREE.Group();
  scene.add(floats);

  // IC chip — black box with pins
  const icGroup = new THREE.Group();
  const icBody = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.25, 0.3), darkMat);
  icGroup.add(icBody);
  for (let i = -2; i <= 2; i++) {
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.12, 6), metalMat);
    pin.rotation.z = Math.PI / 2;
    pin.position.set(i * 0.09, 0.16, 0);
    icGroup.add(pin);
    const pin2 = pin.clone();
    pin2.position.y = -0.16;
    icGroup.add(pin2);
  }
  icGroup.position.set(-5.5, 2.5, -2);
  icGroup.userData = { rotSpeed: 0.005, floatAmp: 0.3, floatFreq: 0.7 };
  floats.add(icGroup);

  // Capacitor
  const capGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.4, 12);
  for (let i = 0; i < 3; i++) {
    const cap = new THREE.Mesh(capGeo, i === 1 ? magentaMat : metalMat);
    cap.position.set(5 + i * 0.3, -1 + i * 0.2, -1 - i * 0.5);
    cap.userData = { rotSpeed: 0.003, floatAmp: 0.25, floatFreq: 0.9 };
    floats.add(cap);
  }

  // Resistor (small colored cylinder with bands)
  const resGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.4, 12);
  const resMat = new THREE.MeshStandardMaterial({ color: 0x886644 });
  for (let i = 0; i < 4; i++) {
    const res = new THREE.Mesh(resGeo, resMat);
    res.rotation.z = Math.PI / 2;
    res.position.set(-4 - i * 0.4, -2.5 + i * 0.3, -3 + i * 0.2);
    res.userData = { rotSpeed: 0.008, floatAmp: 0.4, floatFreq: 0.5 };
    floats.add(res);
  }

  // Wires — glowing torus segments
  const wireColors = [cyanMat, magentaMat, yellowMat];
  for (let i = 0; i < 6; i++) {
    const wire = new THREE.Mesh(
      new THREE.TorusGeometry(1.5 + Math.random(), 0.02, 6, 24, Math.PI * 0.8),
      wireColors[i % 3]
    );
    wire.position.set(
      (Math.random() - 0.5) * 14,
      (Math.random() - 0.5) * 8,
      -4 - Math.random() * 6
    );
    wire.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
    wire.userData = { rotSpeed: 0.002 + Math.random() * 0.003, floatAmp: 0.15, floatFreq: 0.3 + Math.random() };
    floats.add(wire);
  }

  // ---------- Circuit Board Grid Floor ----------
  const gridFloor = new THREE.Group();
  scene.add(gridFloor);
  const lineMat = new THREE.LineBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.25 });
  const gridSize = 20;
  const step = 0.5;
  for (let i = -gridSize; i <= gridSize; i += step) {
    const g1 = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-gridSize, -3, i), new THREE.Vector3(gridSize, -3, i),
    ]);
    const g2 = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(i, -3, -gridSize), new THREE.Vector3(i, -3, gridSize),
    ]);
    gridFloor.add(new THREE.Line(g1, lineMat));
    gridFloor.add(new THREE.Line(g2, lineMat));
  }

  // ---------- Neon Ring behind robot ----------
  const ringGroup = new THREE.Group();
  scene.add(ringGroup);
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(4 + i * 0.8, 0.03, 8, 64),
      i % 2 === 0 ? cyanMat : magentaMat
    );
    ring.position.set(0, 1, -5 - i * 0.5);
    ring.rotation.x = Math.PI / 2 + i * 0.15;
    ring.userData = { spinAxis: 'y', spinSpeed: 0.003 + i * 0.001 };
    ringGroup.add(ring);
  }

  // ---------- Background star field ----------
  const starGeo = new THREE.BufferGeometry();
  const starCount = 600;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    starPos[i * 3] = (Math.random() - 0.5) * 50;
    starPos[i * 3 + 1] = (Math.random() - 0.5) * 30;
    starPos[i * 3 + 2] = (Math.random() - 0.5) * 30 - 5;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0x88ccff, size: 0.05,
    transparent: true, opacity: 0.6,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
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

    // Smooth mouse follow
    mouse.x += (mouse.tx - mouse.x) * 0.06;
    mouse.y += (mouse.ty - mouse.y) * 0.06;

    // Camera parallax
    camera.position.x = mouse.x * 1.2;
    camera.position.y = 0.5 - mouse.y * 0.8;
    camera.lookAt(0, 1, 0);

    // Robot idle breathe
    robot.position.y = Math.sin(t * 1.5) * 0.08;
    robot.rotation.y = Math.sin(t * 0.5) * 0.1 + mouse.x * 0.15;

    // Chest core pulse
    core.scale.setScalar(1 + Math.sin(t * 3) * 0.15);
    core.material.emissiveIntensity = 1 + Math.sin(t * 3) * 0.6;

    // Eye blink
    if (Math.sin(t * 0.5) > 0.97) {
      eyeL.scale.y = 0.1;
      eyeR.scale.y = 0.1;
    } else {
      eyeL.scale.y = 1;
      eyeR.scale.y = 1;
    }

    // Indicator dots blink
    robot.children.forEach((c) => {
      if (c.userData.blinkDelay !== undefined) {
        const s = 0.5 + Math.abs(Math.sin(t * 2 + c.userData.blinkDelay)) * 1.5;
        c.scale.setScalar(s);
      }
    });

    // Antenna tip pulse
    antennaTip.material.emissiveIntensity = 1 + Math.sin(t * 4) * 0.8;

    // Floating elements
    floats.children.forEach((m) => {
      if (m.userData.rotSpeed) {
        m.rotation.x += m.userData.rotSpeed;
        m.rotation.y += m.userData.rotSpeed * 0.8;
      }
      if (m.userData.floatAmp) {
        m.position.y += Math.sin(t * m.userData.floatFreq + m.position.x) * 0.003;
      }
    });

    // Neon rings spin
    ringGroup.children.forEach((r) => {
      r.rotation.y += r.userData.spinSpeed;
      r.material.emissiveIntensity = 0.8 + Math.sin(t * 2 + r.position.z) * 0.5;
    });

    // Neon lights pulse
    neonCyan.intensity = 2.5 + Math.sin(t * 2.2) * 1.0;
    neonMagenta.intensity = 2.5 + Math.sin(t * 1.8 + 1) * 1.0;
    neonYellow.intensity = 1.2 + Math.sin(t * 3) * 0.6;

    // Stars drift
    stars.rotation.y += 0.0002;

    // Breathing camera Z
    camera.position.z = 10 + Math.sin(t * 0.3) * 0.5;

    renderer.render(scene, camera);
  }
  animate();
})();
