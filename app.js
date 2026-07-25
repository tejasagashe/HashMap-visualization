/* ================================================================
   HashMap Deep-Dive — Animation Engine
   ================================================================ */

(function () {
  'use strict';

  // ----------------------------------------------------------------
  // 1.  PARTICLE SYSTEM (Background stars + drifting packets)
  // ----------------------------------------------------------------
  const canvas = document.getElementById('particle-canvas');
  const ctx = canvas.getContext('2d');

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  class Particle {
    constructor() { this.reset(); }
    reset() {
      this.x = Math.random() * canvas.width;
      this.y = Math.random() * canvas.height;
      this.size = Math.random() * 1.8 + 0.3;
      this.speedX = (Math.random() - 0.5) * 0.15;
      this.speedY = (Math.random() - 0.5) * 0.15;
      this.opacity = Math.random() * 0.6 + 0.1;
      this.hue = Math.random() > 0.7 ? 190 : (Math.random() > 0.5 ? 280 : 210); // cyan / magenta / blue
      this.pulse = Math.random() * Math.PI * 2;
    }
    update() {
      this.x += this.speedX;
      this.y += this.speedY;
      this.pulse += 0.02;
      if (this.x < 0 || this.x > canvas.width || this.y < 0 || this.y > canvas.height) this.reset();
    }
    draw() {
      const glow = Math.sin(this.pulse) * 0.3 + 0.7;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${this.hue}, 100%, 70%, ${this.opacity * glow})`;
      ctx.fill();
      if (this.size > 1) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size * 2.5, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${this.hue}, 100%, 70%, ${this.opacity * glow * 0.12})`;
        ctx.fill();
      }
    }
  }

  const PARTICLE_COUNT = Math.min(180, Math.floor(window.innerWidth * 0.12));
  const particles = Array.from({ length: PARTICLE_COUNT }, () => new Particle());

  // Burst effect
  const bursts = [];
  function createBurst(cx, cy, count = 40) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 3 + 1;
      bursts.push({
        x: cx, y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        decay: Math.random() * 0.02 + 0.01,
        size: Math.random() * 2 + 1,
        hue: Math.random() > 0.5 ? 190 : 320,
      });
    }
  }

  function animateParticles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw connections for nearby particles
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = dx * dx + dy * dy;
        if (dist < 8000) {
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = `rgba(0, 240, 255, ${0.04 * (1 - dist / 8000)})`;
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }
    }

    particles.forEach(p => { p.update(); p.draw(); });

    // Bursts
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.x += b.vx;
      b.y += b.vy;
      b.vx *= 0.98;
      b.vy *= 0.98;
      b.life -= b.decay;
      if (b.life <= 0) { bursts.splice(i, 1); continue; }
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.size * b.life, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${b.hue}, 100%, 65%, ${b.life * 0.8})`;
      ctx.fill();
    }

    requestAnimationFrame(animateParticles);
  }
  animateParticles();

  // ----------------------------------------------------------------
  // 2.  SECTIONS & INTERSECTION OBSERVER
  // ----------------------------------------------------------------
  const sections = document.querySelectorAll('.section');
  const navDots = document.querySelectorAll('.nav-dot');
  const progressBar = document.getElementById('progress-bar');
  let currentSection = 0;

  const observerOptions = {
    root: null,
    rootMargin: '-20% 0px -20% 0px',
    threshold: 0.3,
  };

  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const idx = Array.from(sections).indexOf(entry.target);
        if (idx !== -1) activateSection(idx);
      }
    });
  }, observerOptions);

  sections.forEach(s => sectionObserver.observe(s));

  function activateSection(idx) {
    if (idx === currentSection && sections[idx].classList.contains('active')) return;
    currentSection = idx;

    sections.forEach((s, i) => {
      if (i === idx) {
        s.classList.add('active');
      } else {
        // Keep previous sections active so re-scrolling up shows them
        // But remove active from future sections
        if (i > idx) s.classList.remove('active');
      }
    });

    // Update nav dots
    navDots.forEach((d, i) => d.classList.toggle('active', i === idx));

    // Update progress bar
    const progress = ((idx + 1) / sections.length) * 100;
    progressBar.style.width = progress + '%';

    // Trigger section-specific animations
    triggerSectionAnimation(idx);

    // Burst effect on transition
    createBurst(canvas.width / 2, canvas.height / 2, 25);
  }

  // Nav dot click
  navDots.forEach(dot => {
    dot.addEventListener('click', () => {
      const idx = parseInt(dot.dataset.section);
      sections[idx].scrollIntoView({ behavior: 'smooth' });
    });
  });

  // ----------------------------------------------------------------
  // 3.  SECTION-SPECIFIC ANIMATIONS
  // ----------------------------------------------------------------
  const sectionAnimated = new Set();

  function triggerSectionAnimation(idx) {
    if (sectionAnimated.has(idx)) return;
    sectionAnimated.add(idx);

    switch (idx) {
      case 7: // Treeification — morph list to tree
        setTimeout(() => {
          const list = document.getElementById('morph-list');
          const tree = document.getElementById('tree-visual');
          if (list && tree) {
            list.classList.add('morphed');
            setTimeout(() => {
              tree.classList.add('visible');
            }, 600);
          }
        }, 2000);
        break;

      case 10: // Best practices — generate heatmap
        generateHeatmap();
        break;
    }
  }

  // Heatmap generator
  function generateHeatmap() {
    const heatmap = document.getElementById('heatmap');
    if (!heatmap || heatmap.children.length > 0) return;

    // Good distribution (top 2 rows) + poor distribution (bottom 2 rows)
    const rows = 4;
    const cols = 16;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = document.createElement('div');
        cell.className = 'heat-cell';
        let level;
        if (r < 2) {
          // Good distribution: mostly even
          level = Math.floor(Math.random() * 3); // 0-2
        } else {
          // Poor distribution: clustered
          level = c < 4 ? Math.floor(Math.random() * 2 + 4) : Math.floor(Math.random() * 1); // high or low
        }
        cell.classList.add(`h-${level}`);
        heatmap.appendChild(cell);
      }
    }
  }

  // ----------------------------------------------------------------
  // 4.  AUTO-PLAY MODE
  // ----------------------------------------------------------------
  let autoplayInterval = null;
  let isAutoplay = false;
  const btnAutoplay = document.getElementById('btn-autoplay');

  btnAutoplay.addEventListener('click', () => {
    isAutoplay = !isAutoplay;
    btnAutoplay.classList.toggle('active', isAutoplay);
    btnAutoplay.textContent = isAutoplay ? '⏸ Pause' : '▶ Auto-Play';

    if (isAutoplay) {
      autoplayInterval = setInterval(() => {
        if (currentSection < sections.length - 1) {
          sections[currentSection + 1].scrollIntoView({ behavior: 'smooth' });
        } else {
          // Loop back to start or stop
          clearInterval(autoplayInterval);
          isAutoplay = false;
          btnAutoplay.classList.remove('active');
          btnAutoplay.textContent = '▶ Auto-Play';
        }
      }, 8000); // 8 seconds per section ≈ 96s total for 12 sections
    } else {
      clearInterval(autoplayInterval);
    }
  });

  // ----------------------------------------------------------------
  // 5.  AMBIENT AUDIO (Web Audio API — synth pad)
  // ----------------------------------------------------------------
  let audioCtx = null;
  let audioPlaying = false;
  let masterGain = null;
  let oscillators = [];
  const btnAudio = document.getElementById('btn-audio');

  function createAmbientAudio() {
    if (audioCtx) return;
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0;
    masterGain.connect(audioCtx.destination);

    // Create a pad with multiple detuned oscillators
    const frequencies = [65.41, 98.00, 130.81, 196.00]; // C2, G2, C3, G3
    frequencies.forEach((freq, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = i < 2 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      osc.detune.value = Math.random() * 10 - 5;
      gain.gain.value = 0.06;
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start();
      oscillators.push(osc);
    });

    // Sub-bass
    const sub = audioCtx.createOscillator();
    const subGain = audioCtx.createGain();
    sub.type = 'sine';
    sub.frequency.value = 32.7; // C1
    subGain.gain.value = 0.08;
    sub.connect(subGain);
    subGain.connect(masterGain);
    sub.start();
    oscillators.push(sub);

    // LFO for gentle movement
    const lfo = audioCtx.createOscillator();
    const lfoGain = audioCtx.createGain();
    lfo.frequency.value = 0.15;
    lfoGain.gain.value = 3;
    lfo.connect(lfoGain);
    lfoGain.connect(oscillators[0].frequency);
    lfo.start();
  }

  btnAudio.addEventListener('click', () => {
    if (!audioCtx) createAmbientAudio();

    audioPlaying = !audioPlaying;
    btnAudio.classList.toggle('active', audioPlaying);
    btnAudio.textContent = audioPlaying ? '🔊 Audio' : '🔇 Audio';

    const now = audioCtx.currentTime;
    if (audioPlaying) {
      audioCtx.resume();
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(masterGain.gain.value, now);
      masterGain.gain.linearRampToValueAtTime(0.5, now + 2);
    } else {
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(masterGain.gain.value, now);
      masterGain.gain.linearRampToValueAtTime(0, now + 1);
    }
  });

  // ----------------------------------------------------------------
  // 6.  KEYBOARD NAVIGATION
  // ----------------------------------------------------------------
  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
      e.preventDefault();
      if (currentSection < sections.length - 1) {
        sections[currentSection + 1].scrollIntoView({ behavior: 'smooth' });
      }
    } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
      e.preventDefault();
      if (currentSection > 0) {
        sections[currentSection - 1].scrollIntoView({ behavior: 'smooth' });
      }
    } else if (e.key === 'Home') {
      e.preventDefault();
      sections[0].scrollIntoView({ behavior: 'smooth' });
    } else if (e.key === 'End') {
      e.preventDefault();
      sections[sections.length - 1].scrollIntoView({ behavior: 'smooth' });
    }
  });

  // ----------------------------------------------------------------
  // 7.  PARALLAX MOUSE EFFECT ON SECTIONS
  // ----------------------------------------------------------------
  let mouseX = 0, mouseY = 0;
  document.addEventListener('mousemove', (e) => {
    mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
    mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
  });

  function applyParallax() {
    const activeSection = sections[currentSection];
    if (!activeSection) return;

    const visualAreas = activeSection.querySelectorAll('.visual-area, .bucket-scene, .tree-container');
    visualAreas.forEach(el => {
      el.style.transform = `translateY(0) scale(1) perspective(1000px) rotateY(${mouseX * 1.5}deg) rotateX(${-mouseY * 1}deg)`;
    });

    requestAnimationFrame(applyParallax);
  }
  applyParallax();

  // ----------------------------------------------------------------
  // 8.  INITIAL ACTIVATION
  // ----------------------------------------------------------------
  // Ensure the first section is marked active on load
  activateSection(0);

  // Log for developers
  console.log(
    '%c🔥 HashMap Deep-Dive loaded. Scroll or press ↓ to explore. Press Space for next section.',
    'color: #00f0ff; font-size: 14px; font-family: monospace;'
  );

})();
