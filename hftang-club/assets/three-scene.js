/* ============================================================
 * HFTANG CLUB — Three.js 3D Scene
 * 抽象几何 + 鼠标视差 + 粒子星尘
 * ============================================================ */

(function () {
  'use strict';

  if (typeof THREE === 'undefined') {
    console.warn('[HFTANG] Three.js not loaded');
    return;
  }

  // ---------- Hero 3D Scene ----------
  const heroCanvas = document.getElementById('hero-3d');
  if (!heroCanvas) return;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    55,
    heroCanvas.clientWidth / heroCanvas.clientHeight,
    0.1,
    100
  );
  camera.position.set(0, 0, 14);

  const renderer = new THREE.WebGLRenderer({
    canvas: heroCanvas,
    antialias: true,
    alpha: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(heroCanvas.clientWidth, heroCanvas.clientHeight);
  renderer.setClearColor(0x000000, 0);

  // ---------- Lighting ----------
  const ambient = new THREE.AmbientLight(0x403020, 0.6);
  scene.add(ambient);

  const goldLight = new THREE.PointLight(0xc9a962, 2, 50);
  goldLight.position.set(6, 8, 6);
  scene.add(goldLight);

  const wineLight = new THREE.PointLight(0x7a1f2b, 1.5, 50);
  wineLight.position.set(-8, -4, 4);
  scene.add(wineLight);

  const rimLight = new THREE.DirectionalLight(0xe8c98a, 0.8);
  rimLight.position.set(0, 0, -10);
  scene.add(rimLight);

  // ---------- Materials ----------
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xc9a962,
    metalness: 0.95,
    roughness: 0.2,
    emissive: 0x3a2f10,
    emissiveIntensity: 0.3,
  });

  const wineMat = new THREE.MeshStandardMaterial({
    color: 0x7a1f2b,
    metalness: 0.6,
    roughness: 0.3,
    emissive: 0x1a080a,
    emissiveIntensity: 0.4,
  });

  const ivoryMat = new THREE.MeshStandardMaterial({
    color: 0xf5e9d6,
    metalness: 0.3,
    roughness: 0.5,
  });

  const wireGoldMat = new THREE.MeshBasicMaterial({
    color: 0xc9a962,
    wireframe: true,
    transparent: true,
    opacity: 0.15,
  });

  // ---------- Floating Geometry ----------
  const group = new THREE.Group();
  scene.add(group);

  // Torus Knot (gold)
  const knotGeo = new THREE.TorusKnotGeometry(1.8, 0.55, 200, 32);
  const knot = new THREE.Mesh(knotGeo, goldMat);
  knot.position.set(-3, 0.5, 0);
  knot.userData = { rotSpeed: 0.003, floatSpeed: 0.8, floatAmp: 0.4 };
  group.add(knot);

  // Icosahedron (wine)
  const icoGeo = new THREE.IcosahedronGeometry(1.4, 0);
  const ico = new THREE.Mesh(icoGeo, wineMat);
  ico.position.set(3.5, -0.8, 1);
  ico.userData = { rotSpeed: -0.005, floatSpeed: 1.1, floatAmp: 0.5 };
  group.add(ico);

  // Octahedron (ivory, wireframe overlay)
  const octaGeo = new THREE.OctahedronGeometry(1.0, 0);
  const octa = new THREE.Mesh(octaGeo, ivoryMat);
  octa.position.set(0.5, 1.2, -2);
  octa.userData = { rotSpeed: 0.004, floatSpeed: 0.6, floatAmp: 0.35 };
  group.add(octa);

  // Wireframe sphere surrounding knot
  const wireGeo = new THREE.IcosahedronGeometry(2.6, 1);
  const wireSphere = new THREE.Mesh(wireGeo, wireGoldMat);
  wireSphere.position.set(-3, 0.5, -1);
  wireSphere.userData = { rotSpeed: 0.0015, floatSpeed: 0.4, floatAmp: 0.2 };
  group.add(wireSphere);

  // Small tetrahedrons orbiting
  const tets = [];
  for (let i = 0; i < 5; i++) {
    const tGeo = new THREE.TetrahedronGeometry(0.25, 0);
    const tMat = i % 2 === 0 ? goldMat : wineMat;
    const tet = new THREE.Mesh(tGeo, tMat);
    const angle = (i / 5) * Math.PI * 2;
    tet.position.set(
      Math.cos(angle) * 5,
      Math.sin(angle) * 2 - 1,
      Math.sin(angle * 2) * 2
    );
    tet.userData = {
      rotSpeed: 0.02 + i * 0.005,
      orbitRadius: 5,
      orbitSpeed: 0.0006 + i * 0.0001,
      orbitAngle: angle,
      yOffset: Math.sin(angle * 2) * 2 - 1,
    };
    group.add(tet);
    tets.push(tet);
  }

  // ---------- Star Dust Particles ----------
  const starCount = 400;
  const starGeo = new THREE.BufferGeometry();
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    starPos[i * 3] = (Math.random() - 0.5) * 40;
    starPos[i * 3 + 1] = (Math.random() - 0.5) * 30;
    starPos[i * 3 + 2] = (Math.random() - 0.5) * 20 - 10;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xc9a962,
    size: 0.04,
    transparent: true,
    opacity: 0.7,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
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
    if (!heroCanvas) return;
    const w = heroCanvas.clientWidth;
    const h = heroCanvas.clientHeight;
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
    mouse.x += (mouse.tx - mouse.x) * 0.05;
    mouse.y += (mouse.ty - mouse.y) * 0.05;

    // Camera parallax
    camera.position.x = mouse.x * 1.5;
    camera.position.y = -mouse.y * 1.0;
    camera.lookAt(scene.position);

    // Float + rotate each mesh
    group.children.forEach((mesh) => {
      if (mesh.userData.rotSpeed) {
        mesh.rotation.x += mesh.userData.rotSpeed;
        mesh.rotation.y += mesh.userData.rotSpeed * 0.7;
      }
      if (mesh.userData.floatSpeed) {
        mesh.position.y +=
          Math.sin(t * mesh.userData.floatSpeed + mesh.position.x) *
          0.005;
      }
    });

    // Orbit tetrahedrons
    tets.forEach((tet, i) => {
      tet.userData.orbitAngle += tet.userData.orbitSpeed;
      tet.position.x = Math.cos(tet.userData.orbitAngle) * tet.userData.orbitRadius;
      tet.position.z = Math.sin(tet.userData.orbitAngle) * tet.userData.orbitRadius * 0.6;
      tet.position.y = tet.userData.yOffset + Math.sin(t * 0.5 + i) * 0.15;
    });

    // Stars drift
    stars.rotation.y += 0.0003;
    stars.rotation.x += 0.0001;

    renderer.render(scene, camera);
  }
  animate();

  // ---------- Member Card 3D Flip ----------
  document.querySelectorAll('.member-card').forEach((card) => {
    card.addEventListener('mouseenter', () => {
      card.querySelector('.member-card-inner').style.transform = 'rotateY(180deg)';
    });
    card.addEventListener('mouseleave', () => {
      card.querySelector('.member-card-inner').style.transform = 'rotateY(0deg)';
    });
  });

  // ---------- Scroll-triggered Scene Dispose ----------
  // Pause rendering when hero off-screen to save perf
  let rafPaused = false;
  const heroSection = document.querySelector('.hero-section');
  if (heroSection) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          rafPaused = !e.isIntersecting;
        });
      },
      { threshold: 0.1 }
    );
    io.observe(heroSection);
  }
})();
