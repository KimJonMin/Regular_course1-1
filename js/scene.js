/* =========================================================
   scene.js  |  Hero 배경 "플랜트 야경" 애니메이션 (canvas)
   ---------------------------------------------------------
   <canvas>는 자바스크립트로 그림을 그리는 도화지입니다.
   1초에 약 60번, 지우고 → 다시 그리기를 반복해 움직임을 만듭니다.

   그리는 순서 (뒤에서 앞으로, 화가가 덧칠하듯)
     ① 하늘 그라데이션 + 별
     ② 지평선의 주황빛 아지랑이
     ③ 플랜트 실루엣 3겹 (먼 곳 → 가까운 곳)  ← 스크롤·마우스에 따라 다르게 움직임(패럴랙스)
     ④ 각 설비의 불빛 (반짝임), 굴뚝 꼭대기의 빨간 항공장애등
     ⑤ 플레어 스택의 불꽃, 배관을 따라 흐르는 빛
     ⑥ 굴뚝에서 피어오르는 증기 (파티클)
   ========================================================= */

(() => {
  const canvas = document.getElementById('plant-scene');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const hero = document.getElementById('hero');
  const heroInner = hero.querySelector('.hero__inner');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 테마별 색상표 (밤 / 새벽) ---------- */
  const PALETTE = {
    dark: {
      sky: ['#02040a', '#060c1c', '#0d1a36', '#3b2216'],
      haze: 'rgba(255, 120, 40, ',
      layers: ['#121a2c', '#0b111e', '#04070d'],
      lamp: '#ffb04a',
      white: '#fff1d6',
      steamTint: [190, 170, 165],
      stars: true,
      lightPower: 1,
    },
    light: {
      sky: ['#7fa6cf', '#b9cde0', '#f2d6b8', '#ffc08a'],
      haze: 'rgba(255, 170, 110, ',
      layers: ['#c3c8d0', '#a1aabb', '#76829a'],
      lamp: '#ffcf8a',
      white: '#ffffff',
      steamTint: [250, 248, 245],
      stars: false,
      lightPower: 0.35,
    },
  };
  const theme = () => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');

  /* ---------- 같은 모양이 매번 나오도록 하는 난수 (seeded random) ---------- */
  const makeRng = (seed) => () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  /* ---------- 빛 번짐 스프라이트 (미리 한 번 그려 두고 복사해서 씀 → 빠름) ---------- */
  const makeGlow = (color, size = 64) => {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.12, color);
    grad.addColorStop(0.4, color + '55');
    grad.addColorStop(1, color + '00');
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    return c;
  };
  const makePuff = ([r, gr, b], size = 128) => {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, `rgba(${r},${gr},${b},0.55)`);
    grad.addColorStop(0.5, `rgba(${r},${gr},${b},0.18)`);
    grad.addColorStop(1, `rgba(${r},${gr},${b},0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    return c;
  };
  const GLOW = {
    amber: makeGlow('#ffa63d'),
    white: makeGlow('#ffe9c4'),
    red: makeGlow('#ff3b4b'),
    cyan: makeGlow('#4fe0ff'),
    flare: makeGlow('#ff6a1a', 128),
  };
  const PUFF = { dark: makePuff(PALETTE.dark.steamTint), light: makePuff(PALETTE.light.steamTint) };

  /* ---------- 상태 ---------- */
  let W = 0, H = 0, dpr = 1;
  let layers = [];
  let stars = [];
  let particles = [];
  let running = false;
  let steamScale = 1;   // 휴대폰처럼 작은 화면에서는 증기 양을 줄여 배터리 절약
  let scrollY = 0;
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };   // tx/ty: 목표값, x/y: 부드럽게 따라가는 값

  /* =========================================================
     1. 장면 만들기: 화면 크기에 맞춰 설비 배치를 계산
     ========================================================= */
  const buildLayer = (rng, index) => {
    // index 0 = 먼 곳(작고 흐림), 2 = 가까운 곳(크고 진함)
    const scale = [0.42, 0.68, 1][index];
    const depth = [0.15, 0.35, 0.65][index];
    const unit = Math.min(H, Math.max(W * 1.1, H * 0.72)) * scale;        // 설비 크기의 기준 단위
    const baseY = H - [H * 0.2, H * 0.1, 0][index];   // 땅의 높이
    const items = [];
    const lights = [];
    const emitters = [];
    const flares = [];
    const racks = [];

    let x = -W * 0.08;
    const end = W * 1.08;
    while (x < end) {
      const roll = rng();
      let w;
      if (roll < 0.22) {
        // 증류탑 (가늘고 높은 기둥 + 작업 발판)
        w = unit * (0.05 + rng() * 0.03);
        const h = unit * (0.35 + rng() * 0.3);
        items.push({ type: 'column', x, w, h });
        const floors = 3 + Math.floor(rng() * 4);
        for (let i = 1; i <= floors; i++) {
          const y = baseY - (h * i) / (floors + 1);
          lights.push({ x: x - 3, y, r: 1, c: 'amber', p: rng() * 6, s: 0.5 + rng() });
          lights.push({ x: x + w + 3, y, r: 1, c: 'amber', p: rng() * 6, s: 0.5 + rng() });
        }
        lights.push({ x: x + w / 2, y: baseY - h - w / 2 - 4, r: 1.2, c: 'red', p: rng() * 6, s: 2, beacon: true });
      } else if (roll < 0.36) {
        // 굴뚝 (증기 배출)
        w = unit * (0.025 + rng() * 0.015);
        const h = unit * (0.45 + rng() * 0.35);
        items.push({ type: 'stack', x, w, h });
        emitters.push({ x: x + w / 2, y: baseY - h, rate: 0.12 + rng() * 0.18, size: w * 1.6 });
        lights.push({ x: x + w / 2, y: baseY - h - 3, r: 1.3, c: 'red', p: rng() * 6, s: 2, beacon: true });
        lights.push({ x: x + w / 2, y: baseY - h * 0.5, r: 1.1, c: 'red', p: rng() * 6, s: 2, beacon: true });
      } else if (roll < 0.5) {
        // 원통형 저장탱크
        w = unit * (0.12 + rng() * 0.1);
        const h = unit * (0.08 + rng() * 0.1);
        items.push({ type: 'tank', x, w, h });
        for (let i = 0; i < 3; i++) lights.push({ x: x + (w * (i + 1)) / 4, y: baseY - h - 2, r: 0.9, c: 'white', p: rng() * 6, s: 0.4 });
      } else if (roll < 0.6) {
        // 구형(공 모양) 가스탱크
        const r = unit * (0.05 + rng() * 0.04);
        w = r * 2.3;
        items.push({ type: 'sphere', x, w, r, leg: r * 0.7 });
        lights.push({ x: x + w / 2, y: baseY - r * 0.7 - r * 2 - 2, r: 1, c: 'amber', p: rng() * 6, s: 0.6 });
      } else if (roll < 0.68 && index > 0) {
        // 플레어 스택 (꼭대기에서 불이 타는 탑)
        w = unit * 0.02;
        const h = unit * (0.6 + rng() * 0.25);
        items.push({ type: 'flare', x, w, h });
        flares.push({ x: x + w / 2, y: baseY - h, size: unit * 0.06, p: rng() * 10 });
      } else if (roll < 0.86) {
        // 파이프랙 (가로로 길게 놓인 배관 다리)
        w = unit * (0.25 + rng() * 0.3);
        const h = unit * (0.06 + rng() * 0.05);
        items.push({ type: 'rack', x, w, h });
        racks.push({ x, w, y: baseY - h, speed: 40 + rng() * 60, offset: rng() * w });
        for (let lx = x + 10; lx < x + w; lx += 26 + rng() * 20) {
          lights.push({ x: lx, y: baseY - h - 2, r: 0.8, c: 'amber', p: rng() * 6, s: 0.8 });
        }
      } else {
        // 건물 (창문 불빛)
        w = unit * (0.1 + rng() * 0.1);
        const h = unit * (0.08 + rng() * 0.12);
        items.push({ type: 'block', x, w, h });
        for (let wy = baseY - h + 6; wy < baseY - 4; wy += 7) {
          for (let wx = x + 5; wx < x + w - 4; wx += 8) {
            if (rng() < 0.35) lights.push({ x: wx, y: wy, r: 0.6, c: rng() < 0.7 ? 'amber' : 'white', p: rng() * 6, s: 0.15, win: true });
          }
        }
      }
      x += w + unit * (0.01 + rng() * 0.06);
    }
    return { index, depth, baseY, items, lights, emitters, flares, racks };
  };

  const buildScene = () => {
    const rng = makeRng(20261211);
    layers = [0, 1, 2].map((i) => buildLayer(rng, i));
    stars = Array.from({ length: Math.round((W * H) / 6000) }, () => ({
      x: rng() * W,
      y: rng() * H * 0.7,
      r: rng() * 1.2 + 0.2,
      p: rng() * 6,
      s: 0.5 + rng() * 2,
    }));
    particles = [];
  };

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    steamScale = W < 768 ? 0.5 : 1;
    buildScene();
    // 증기를 미리 채워 둠: 첫 화면부터 연기가 길게 피어오른 상태로 시작
    for (let i = 0; i < 420; i++) updateParticles(1 / 60);
    if (reduceMotion) draw(0);   // 움직임 줄이기 사용자: 정지 화면 한 장만 그림
  };

  /* =========================================================
     2. 그리기 도우미
     ========================================================= */
  const drawSilhouette = (layer, color) => {
    const { baseY, items } = layer;
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.beginPath();
    items.forEach((it) => {
      const { x, w } = it;
      switch (it.type) {
        case 'column': {
          ctx.rect(x, baseY - it.h, w, it.h);
          ctx.moveTo(x, baseY - it.h);
          ctx.arc(x + w / 2, baseY - it.h, w / 2, Math.PI, 0);
          const floors = 5;
          for (let i = 1; i < floors; i++) ctx.rect(x - 4, baseY - (it.h * i) / floors, w + 8, 2);
          break;
        }
        case 'stack':
          ctx.moveTo(x - w * 0.25, baseY);
          ctx.lineTo(x, baseY - it.h);
          ctx.lineTo(x + w, baseY - it.h);
          ctx.lineTo(x + w * 1.25, baseY);
          ctx.closePath();
          ctx.rect(x - 1.5, baseY - it.h - 2, w + 3, 3);
          break;
        case 'tank':
          ctx.rect(x, baseY - it.h, w, it.h);
          ctx.moveTo(x, baseY - it.h);
          ctx.quadraticCurveTo(x + w / 2, baseY - it.h - w * 0.12, x + w, baseY - it.h);
          break;
        case 'sphere': {
          const cx = x + w / 2;
          const cy = baseY - it.leg - it.r;
          ctx.moveTo(cx + it.r, cy);
          ctx.arc(cx, cy, it.r, 0, Math.PI * 2);
          [-0.8, -0.3, 0.3, 0.8].forEach((k) => ctx.rect(cx + it.r * k - 1.5, cy, 3, it.leg + it.r));
          break;
        }
        case 'flare':
          ctx.moveTo(x - w * 1.5, baseY);
          ctx.lineTo(x + w * 0.2, baseY - it.h);
          ctx.lineTo(x + w * 0.8, baseY - it.h);
          ctx.lineTo(x + w * 2.5, baseY);
          ctx.closePath();
          break;
        case 'rack':
          ctx.rect(x, baseY - it.h, w, 3);
          ctx.rect(x, baseY - it.h * 0.55, w, 2);
          for (let sx = x; sx <= x + w; sx += 22) ctx.rect(sx, baseY - it.h, 2, it.h);
          break;
        case 'block':
          ctx.rect(x, baseY - it.h, w, it.h);
          break;
        default:
      }
    });
    ctx.fill();
    // 땅
    ctx.fillRect(-W * 0.1, baseY - 1, W * 1.2, H);
  };

  const drawGlow = (sprite, x, y, size, alpha) => {
    ctx.globalAlpha = alpha;
    ctx.drawImage(sprite, x - size / 2, y - size / 2, size, size);
  };

  /* ---------- 증기 파티클 ---------- */
  const updateParticles = (dt) => {
    layers.forEach((layer) => {
      layer.emitters.forEach((em) => {
        if (Math.random() < em.rate * steamScale) {
          particles.push({
            layer: layer.index,
            x: em.x + (Math.random() - 0.5) * em.size * 0.4,
            y: em.y,
            vx: 4 + Math.random() * 6,           // 바람: 오른쪽으로 살짝
            vy: -(10 + Math.random() * 10),
            r: em.size * (0.5 + Math.random() * 0.3),
            grow: em.size * (0.35 + Math.random() * 0.35),
            life: 0,
            max: 5 + Math.random() * 4,
          });
        }
      });
    });
    particles.forEach((p) => {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy *= 0.995;
      p.vx += 2.5 * dt;
      p.r += p.grow * dt;
    });
    particles = particles.filter((p) => p.life < p.max);
  };

  /* =========================================================
     3. 매 프레임 그리기
     ========================================================= */
  const draw = (t) => {
    const mode = theme();
    const pal = PALETTE[mode];
    const power = pal.lightPower;

    // ① 하늘
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, pal.sky[0]);
    sky.addColorStop(0.45, pal.sky[1]);
    sky.addColorStop(0.78, pal.sky[2]);
    sky.addColorStop(1, pal.sky[3]);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    if (pal.stars) {
      ctx.fillStyle = '#ffffff';
      stars.forEach((s) => {
        ctx.globalAlpha = 0.25 + 0.6 * Math.abs(Math.sin(t * 0.001 * s.s + s.p));
        ctx.fillRect(s.x - scrollY * 0.05, s.y + scrollY * 0.6, s.r, s.r);
      });
    } else {
      // 새벽: 지평선 위로 떠오르는 해
      const sx = W * 0.78;
      const sy = H * 0.66 + scrollY * 0.5;
      const sun = ctx.createRadialGradient(sx, sy, 0, sx, sy, H * 0.5);
      sun.addColorStop(0, 'rgba(255,240,210,0.95)');
      sun.addColorStop(0.06, 'rgba(255,214,160,0.8)');
      sun.addColorStop(0.3, 'rgba(255,180,120,0.25)');
      sun.addColorStop(1, 'rgba(255,180,120,0)');
      ctx.fillStyle = sun;
      ctx.fillRect(0, 0, W, H);
    }

    // ② 지평선 아지랑이 (플랜트 불빛이 하늘을 물들임)
    const haze = ctx.createLinearGradient(0, H * 0.45, 0, H);
    haze.addColorStop(0, pal.haze + '0)');
    haze.addColorStop(1, pal.haze + (mode === 'dark' ? 0.22 : 0.15) + ')');
    ctx.globalAlpha = 1;
    ctx.fillStyle = haze;
    ctx.fillRect(0, 0, W, H);

    // ③~⑥ 레이어별로: 실루엣 → 증기 → 불빛 → 불꽃
    layers.forEach((layer) => {
      const ox = -mouse.x * layer.depth * 40;
      const oy = scrollY * (1 - layer.depth) * 0.55 + mouse.y * layer.depth * 12;
      ctx.save();
      ctx.translate(ox, oy);

      // 증기는 실루엣 뒤에서 피어오름
      // 밤에는 'screen' 합성: 밝게만 겹쳐서 연기 둘레가 어둡게 얼룩지지 않음
      const puff = PUFF[mode];
      ctx.globalCompositeOperation = mode === 'dark' ? 'screen' : 'source-over';
      particles.forEach((p) => {
        if (p.layer !== layer.index) return;
        const k = p.life / p.max;
        const alpha = (k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85) * (mode === 'dark' ? 0.22 : 0.6) * (0.5 + layer.depth);
        drawGlow(puff, p.x, p.y, p.r * 2, Math.max(alpha, 0));
      });

      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      drawSilhouette(layer, pal.layers[layer.index]);

      // 불빛은 'lighter' 합성: 겹칠수록 밝아지는 빛의 성질
      ctx.globalCompositeOperation = 'lighter';
      const sizeK = 0.6 + layer.depth;
      layer.lights.forEach((l) => {
        let a;
        if (l.beacon) a = Math.sin(t * 0.003 + l.p) > 0.2 ? 1 : 0.12;   // 항공장애등: 깜빡깜빡
        else if (l.win) a = 0.55 + 0.1 * Math.sin(t * 0.0005 + l.p);
        else a = 0.6 + 0.4 * Math.sin(t * 0.001 * l.s + l.p);
        drawGlow(GLOW[l.c], l.x, l.y, (l.win ? 8 : 18) * sizeK * (l.r + 0.4), a * power);
      });

      // 배관 위를 흐르는 시안 빛 (제품이 배관을 따라 흐르는 느낌)
      layer.racks.forEach((r) => {
        const pos = (r.offset + (t / 1000) * r.speed) % (r.w + 40);
        const px = r.x + pos - 20;
        if (px > r.x && px < r.x + r.w) {
          drawGlow(GLOW.cyan, px, r.y + 1.5, 26 * sizeK, 0.9 * Math.max(power, 0.6));
          drawGlow(GLOW.cyan, px - 10, r.y + 1.5, 16 * sizeK, 0.4 * Math.max(power, 0.6));
        }
      });

      // 플레어 불꽃: 여러 겹의 빛을 흔들어 일렁이게
      layer.flares.forEach((f) => {
        const flick = 0.85 + 0.15 * Math.sin(t * 0.017 + f.p) + 0.08 * Math.sin(t * 0.041 + f.p * 2);
        const s = f.size * flick;
        drawGlow(GLOW.flare, f.x, f.y - s * 0.6, s * 9, 0.55 * (mode === 'dark' ? 1 : 0.7));
        drawGlow(GLOW.flare, f.x + Math.sin(t * 0.01) * 2, f.y - s * 0.9, s * 3.4, 0.9);
        drawGlow(GLOW.white, f.x, f.y - s * 0.5, s * 1.6, 0.9);
      });

      ctx.globalCompositeOperation = 'source-over';
      ctx.restore();
    });

    ctx.globalAlpha = 1;
  };

  /* =========================================================
     4. 애니메이션 루프
     ========================================================= */
  let last = 0;
  const loop = (t) => {
    if (!running) return;
    const dt = Math.min((t - last) / 1000, 0.05);
    last = t;
    mouse.x += (mouse.tx - mouse.x) * 0.05;   // 마우스를 부드럽게 따라감
    mouse.y += (mouse.ty - mouse.y) * 0.05;
    updateParticles(dt);
    draw(t);
    requestAnimationFrame(loop);
  };

  const start = () => {
    if (running || reduceMotion) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(loop);
  };
  const stop = () => { running = false; };

  /* ---------- 이벤트 연결 ---------- */
  window.addEventListener('resize', resize);

  window.addEventListener('scroll', () => {
    scrollY = Math.min(window.scrollY, H);
    // 제목이 배경보다 빠르게 올라가며 서서히 사라짐 (시네마틱 패럴랙스)
    const k = scrollY / H;
    heroInner.style.transform = `translateY(${scrollY * -0.25}px)`;
    heroInner.style.opacity = String(1 - k * 1.3);
    if (reduceMotion) draw(0);
  }, { passive: true });

  window.addEventListener('pointermove', (e) => {
    mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
  });

  // Hero가 화면에서 사라지면 그리기를 멈춰 배터리·CPU 절약
  new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop())).observe(hero);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));

  // 테마가 바뀌면(다크↔라이트) 정지 화면도 다시 그림
  new MutationObserver(() => reduceMotion && draw(0))
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  resize();
})();
