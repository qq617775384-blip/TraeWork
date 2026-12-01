/* ============================================================
 * Cyber Space — Particle System & Interactive Effects
 * ============================================================ */

(function () {
  'use strict';

  // ---------- Particle Background ----------
  const canvas = document.getElementById('particle-canvas');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    let particles = [];
    let mouse = { x: null, y: null, radius: 150 };
    let animationId;

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }

    function Particle() {
      this.x = Math.random() * canvas.width;
      this.y = Math.random() * canvas.height;
      this.vx = (Math.random() - 0.5) * 0.5;
      this.vy = (Math.random() - 0.5) * 0.5;
      this.size = Math.random() * 2 + 0.5;
      this.baseColor = Math.random() > 0.5 ? '#00f0ff' : '#ff00aa';
      this.alpha = Math.random() * 0.5 + 0.2;
    }

    Particle.prototype.update = function () {
      this.x += this.vx;
      this.y += this.vy;

      // Mouse interaction
      if (mouse.x !== null && mouse.y !== null) {
        const dx = mouse.x - this.x;
        const dy = mouse.y - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < mouse.radius) {
          const force = (mouse.radius - dist) / mouse.radius;
          this.vx -= (dx / dist) * force * 0.02;
          this.vy -= (dy / dist) * force * 0.02;
        }
      }

      // Boundary wrap
      if (this.x < 0) this.x = canvas.width;
      if (this.x > canvas.width) this.x = 0;
      if (this.y < 0) this.y = canvas.height;
      if (this.y > canvas.height) this.y = 0;

      // Damping
      this.vx *= 0.99;
      this.vy *= 0.99;
    };

    Particle.prototype.draw = function () {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fillStyle = this.baseColor;
      ctx.globalAlpha = this.alpha;
      ctx.fill();
      ctx.globalAlpha = 1;
    };

    function connect() {
      const maxDist = 120;
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < maxDist) {
            const opacity = (1 - dist / maxDist) * 0.3;
            ctx.beginPath();
            ctx.strokeStyle = `rgba(0, 240, 255, ${opacity})`;
            ctx.lineWidth = 0.5;
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }
    }

    function initParticles() {
      particles = [];
      const count = Math.min(120, Math.floor((canvas.width * canvas.height) / 15000));
      for (let i = 0; i < count; i++) {
        particles.push(new Particle());
      }
    }

    function animate() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particles) {
        p.update();
        p.draw();
      }
      connect();
      animationId = requestAnimationFrame(animate);
    }

    // Events
    window.addEventListener('resize', () => {
      resize();
      initParticles();
    });

    canvas.addEventListener('mousemove', (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    });
    canvas.addEventListener('mouseleave', () => {
      mouse.x = null;
      mouse.y = null;
    });

    // Init
    resize();
    initParticles();
    animate();
  }

  // ---------- Typewriter Effect ----------
  const typewriterEl = document.getElementById('typewriter');
  if (typewriterEl) {
    const phrases = [
      '全栈开发者',
      'UI/UX 设计爱好者',
      '开源贡献者',
      '未来技术探索者',
      '终身学习者',
    ];
    let phraseIndex = 0;
    let charIndex = 0;
    let isDeleting = false;
    const typingSpeed = 100;
    const deletingSpeed = 50;
    const pauseTime = 2000;

    function type() {
      const current = phrases[phraseIndex];
      if (isDeleting) {
        charIndex--;
      } else {
        charIndex++;
      }
      typewriterEl.textContent = current.substring(0, charIndex);

      let delay = isDeleting ? deletingSpeed : typingSpeed;
      if (!isDeleting && charIndex === current.length) {
        delay = pauseTime;
        isDeleting = true;
      } else if (isDeleting && charIndex === 0) {
        isDeleting = false;
        phraseIndex = (phraseIndex + 1) % phrases.length;
      }
      setTimeout(type, delay);
    }
    type();
  }

  // ---------- Scroll Reveal ----------
  const revealEls = document.querySelectorAll('.reveal');
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );
  revealEls.forEach((el) => revealObserver.observe(el));

  // ---------- Custom Cursor ----------
  const cursor = document.getElementById('custom-cursor');
  const cursorDot = document.getElementById('cursor-dot');
  if (cursor && cursorDot) {
    let mouseX = 0, mouseY = 0;
    let cursorX = 0, cursorY = 0;

    document.addEventListener('mousemove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      cursorDot.style.left = mouseX + 'px';
      cursorDot.style.top = mouseY + 'px';
    });

    function animateCursor() {
      cursorX += (mouseX - cursorX) * 0.15;
      cursorY += (mouseY - cursorY) * 0.15;
      cursor.style.left = cursorX + 'px';
      cursor.style.top = cursorY + 'px';
      requestAnimationFrame(animateCursor);
    }
    animateCursor();

    // Hover effect on links & buttons
    const interactiveEls = document.querySelectorAll('a, button, .card, .glitch-btn');
    interactiveEls.forEach((el) => {
      el.addEventListener('mouseenter', () => {
        cursor.classList.add('hover');
      });
      el.addEventListener('mouseleave', () => {
        cursor.classList.remove('hover');
      });
    });
  }

  // ---------- Glitch Text Effect ----------
  const glitchEls = document.querySelectorAll('.glitch');
  glitchEls.forEach((el) => {
    const originalText = el.textContent;
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%&*!?<>/\\|[]{}()';
    let iteration = 0;
    let interval;

    function glitchOn() {
      clearInterval(interval);
      iteration = 0;
      interval = setInterval(() => {
        el.textContent = originalText
          .split('')
          .map((char, idx) => {
            if (idx < iteration || char === ' ') return char;
            return chars[Math.floor(Math.random() * chars.length)];
          })
          .join('');
        if (iteration >= originalText.length) {
          clearInterval(interval);
          el.textContent = originalText;
        }
        iteration += 1 / 3;
      }, 30);
    }

    el.addEventListener('mouseenter', glitchOn);
  });

  // ---------- Skill Progress Animation ----------
  const skillBars = document.querySelectorAll('.skill-bar-fill');
  const skillObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const bar = entry.target;
          const targetWidth = bar.getAttribute('data-level') + '%';
          bar.style.width = targetWidth;
          skillObserver.unobserve(bar);
        }
      });
    },
    { threshold: 0.5 }
  );
  skillBars.forEach((bar) => skillObserver.observe(bar));

  // ---------- Navbar Scroll Effect ----------
  const navbar = document.getElementById('navbar');
  if (navbar) {
    window.addEventListener('scroll', () => {
      if (window.scrollY > 50) {
        navbar.classList.add('scrolled');
      } else {
        navbar.classList.remove('scrolled');
      }
    });
  }

  // ---------- Smooth Scroll for Anchors ----------
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', function (e) {
      const targetId = this.getAttribute('href');
      if (targetId === '#') return;
      const target = document.querySelector(targetId);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // ---------- Count Up Animation ----------
  const statNumbers = document.querySelectorAll('.stat-number');
  const statObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const el = entry.target;
          const target = parseInt(el.getAttribute('data-count'));
          const duration = 2000;
          const startTime = performance.now();

          function updateCount(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const easeOut = 1 - Math.pow(1 - progress, 3);
            el.textContent = Math.floor(easeOut * target);
            if (progress < 1) {
              requestAnimationFrame(updateCount);
            } else {
              el.textContent = target;
              el.classList.add('counted');
            }
          }
          requestAnimationFrame(updateCount);
          statObserver.unobserve(el);
        }
      });
    },
    { threshold: 0.5 }
  );
  statNumbers.forEach((el) => statObserver.observe(el));

  // ---------- Tilt Effect on Cards ----------
  const cards = document.querySelectorAll('.tilt-card');
  cards.forEach((card) => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const rotateX = ((y - centerY) / centerY) * -10;
      const rotateY = ((x - centerX) / centerX) * 10;
      card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`;
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
    });
  });

  // ---------- Matrix Rain Effect (on demand) ----------
  // This creates a brief matrix rain overlay effect
  const matrixBtn = document.getElementById('matrix-trigger');
  if (matrixBtn) {
    matrixBtn.addEventListener('click', () => {
      const matrixCanvas = document.createElement('canvas');
      matrixCanvas.style.cssText =
        'position:fixed;top:0;left:0;width:100%;height:100%;z-index:9999;pointer-events:none;';
      document.body.appendChild(matrixCanvas);
      const mctx = matrixCanvas.getContext('2d');
      matrixCanvas.width = window.innerWidth;
      matrixCanvas.height = window.innerHeight;

      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%&*日本語テスト';
      const fontSize = 14;
      const columns = matrixCanvas.width / fontSize;
      const drops = new Array(Math.floor(columns)).fill(1);

      const matrixInterval = setInterval(() => {
        mctx.fillStyle = 'rgba(10, 10, 15, 0.05)';
        mctx.fillRect(0, 0, matrixCanvas.width, matrixCanvas.height);
        mctx.fillStyle = '#00f0ff';
        mctx.font = fontSize + 'px JetBrainsMono-Regular, monospace';
        for (let i = 0; i < drops.length; i++) {
          const text = chars.charAt(Math.floor(Math.random() * chars.length));
          mctx.fillText(text, i * fontSize, drops[i] * fontSize);
          if (drops[i] * fontSize > matrixCanvas.height && Math.random() > 0.975) {
            drops[i] = 0;
          }
          drops[i]++;
        }
      }, 50);

      setTimeout(() => {
        clearInterval(matrixInterval);
        matrixCanvas.style.transition = 'opacity 1s';
        matrixCanvas.style.opacity = '0';
        setTimeout(() => matrixCanvas.remove(), 1000);
      }, 3000);
    });
  }
})();
