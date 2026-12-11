/* =========================================================
   main.js  |  김종민 포트폴리오 · 시안 B "플랜트 야경"
   ---------------------------------------------------------
   모든 기능은 같은 흐름으로 움직입니다.

     ① 사용자 이벤트  →  ② 상태 변경  →  ③ 화면 업데이트(렌더링)
       (클릭·스크롤·입력)    (state 값 바꾸기)    (클래스·글자·카드 바꾸기)

   배경 야경 애니메이션은 scene.js 에 따로 있습니다.
   ========================================================= */

/* ---------------------------------------------------------
   0. 설정값 (README에 적어 둘 기준값)
   --------------------------------------------------------- */
const CONFIG = {
  githubUser: 'KimJonMin',   // GitHub 아이디
  navScrollPoint: 60,        // 이만큼(px) 내려가면 네비 배경색 변경
  topButtonPoint: 300,       // 이만큼(px) 내려가면 맨 위로 버튼 표시
  revealThreshold: 0.2,      // 섹션이 20% 보이면 등장 애니메이션
};

/* ---------------------------------------------------------
   1. 상태(state): "지금 화면이 어떤 상황인가"를 담는 상자
   --------------------------------------------------------- */
const state = {
  theme: 'dark',           // 'dark' | 'light'  (이 시안은 '야경'이 기본)
  menuOpen: false,         // 모바일 메뉴 열림 여부
  projects: {
    status: 'idle',        // 'idle' | 'loading' | 'success' | 'error' | 'empty'
    repos: [],
    filter: '전체',
    errorMessage: '',
  },
};

/* ---------------------------------------------------------
   2. 자주 쓰는 요소 미리 찾아 두기
   --------------------------------------------------------- */
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

const header = $('.site-header');
const navMenu = $('#nav-menu');
const hamburger = $('#hamburger');
const themeToggle = $('#theme-toggle');
const scrollTopBtn = $('#scroll-top');
const projectsStatus = $('#projects-status');
const projectsGrid = $('#projects-grid');
const monitorState = $('#monitor-state');
const contactForm = $('#contact-form');
const formSuccess = $('#form-success');

// 아이콘 바꾸기 도우미: <use href="#i-이름"> 의 이름만 바꿔 줌
const setIcon = (button, name) => button.querySelector('use').setAttribute('href', `#i-${name}`);


/* =========================================================
   A. 햄버거 메뉴  (click → menuOpen 변경 → 메뉴 펼침/접힘)
   ========================================================= */
const renderMenu = () => {
  navMenu.classList.toggle('active', state.menuOpen);
  hamburger.setAttribute('aria-expanded', String(state.menuOpen));
  hamburger.setAttribute('aria-label', state.menuOpen ? '메뉴 닫기' : '메뉴 열기');
  setIcon(hamburger, state.menuOpen ? 'close' : 'menu');
};

hamburger.addEventListener('click', () => {
  state.menuOpen = !state.menuOpen;
  renderMenu();
  // 키보드 사용자 배려: 메뉴가 열리면 첫 번째 메뉴로 바로 이동
  if (state.menuOpen) navMenu.querySelector('a').focus({ preventScroll: true });
});

// Esc 키를 누르면 메뉴 닫기
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && state.menuOpen) {
    state.menuOpen = false;
    renderMenu();
    hamburger.focus();
  }
});


/* =========================================================
   B. 부드러운 스크롤  (메뉴 click → 해당 섹션으로 부드럽게 이동)
   ========================================================= */
$$('a[href^="#"]').forEach((link) => {
  link.addEventListener('click', (event) => {
    const targetId = link.getAttribute('href');
    const target = targetId.length > 1 ? $(targetId) : null;
    if (!target) return;

    event.preventDefault();
    target.scrollIntoView({ behavior: 'smooth' });

    if (state.menuOpen) {
      state.menuOpen = false;
      renderMenu();
    }
  });
});


/* =========================================================
   C. 스크롤 효과
   - 네비 배경(60px) / 맨 위로 버튼(300px)
   - 왼쪽 흐름 파이프: 스크롤한 만큼 배관에 빛(유체)이 차오름
   - 지금 보고 있는 섹션의 메뉴·노드에 표시
   ========================================================= */
const sections = [...$$('main > section')];
const flowFluid = $('#flow-fluid');
const flowNodes = [...$$('.flowline__nodes li')];
const navLinks = [...$$('.nav__link')];

const handleScroll = () => {
  const y = window.scrollY;
  header.classList.toggle('scrolled', y >= CONFIG.navScrollPoint);
  scrollTopBtn.classList.toggle('show', y >= CONFIG.topButtonPoint);

  // 진행률(0~1) = 지금 위치 ÷ 내려갈 수 있는 전체 길이
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const progress = max > 0 ? y / max : 0;
  flowFluid.style.height = `${progress * 100}%`;

  // 화면 가운데를 지나고 있는 섹션 찾기
  const middle = y + window.innerHeight * 0.45;
  const currentIndex = sections.reduce((found, sec, i) => (sec.offsetTop <= middle ? i : found), 0);
  const currentId = sections[currentIndex].id;

  flowNodes.forEach((node, i) => {
    node.classList.toggle('is-passed', i <= currentIndex);
    node.classList.toggle('is-current', i === currentIndex);
  });
  navLinks.forEach((link) => link.classList.toggle('is-current', link.getAttribute('href') === `#${currentId}`));
};

window.addEventListener('scroll', handleScroll, { passive: true });
window.addEventListener('resize', handleScroll);
handleScroll();

scrollTopBtn.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});


/* =========================================================
   D. 스크롤 등장 애니메이션 (Intersection Observer, threshold 0.2)
   - 섹션이 20% 보이면 .visible → 서서히 나타남
   - 동시에 숫자 카운터, 압력 게이지 바늘도 이때 움직이기 시작
   ========================================================= */

// 숫자가 0부터 목표값까지 올라가는 카운터
const runCounter = (el) => {
  const target = Number(el.dataset.count);
  const duration = 1600;
  const startTime = performance.now();
  const tick = (now) => {
    const k = Math.min((now - startTime) / duration, 1);
    const eased = 1 - (1 - k) ** 3;          // 처음엔 빠르게, 끝에서 천천히
    el.textContent = Math.round(target * eased);
    if (k < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};

// 게이지 눈금 만들기 (0~100을 10칸으로)
$$('.gauge__ticks').forEach((group) => {
  const ticks = [];
  for (let i = 0; i <= 10; i++) {
    const angle = Math.PI - (Math.PI * i) / 10;          // 왼쪽(180°) → 오른쪽(0°)
    const r1 = i % 5 === 0 ? 60 : 64;
    const r2 = 70;
    const x1 = 100 + r1 * Math.cos(angle);
    const y1 = 110 - r1 * Math.sin(angle);
    const x2 = 100 + r2 * Math.cos(angle);
    const y2 = 110 - r2 * Math.sin(angle);
    ticks.push(`<line class="${i % 5 === 0 ? 'major' : ''}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`);
  }
  group.innerHTML = ticks.join('');
});

// 게이지 켜기: CSS 변수 --level 에 값을 넣으면 바늘과 호가 그만큼 돌아감
const runGauge = (card) => {
  const level = Number(card.dataset.level);
  card.style.setProperty('--level', level);
  card.classList.add('is-on');
  const num = card.querySelector('.gauge-card__num');
  num.dataset.count = level;
  runCounter(num);
};

const revealTargets = $$('.section');
revealTargets.forEach((el) => el.classList.add('reveal'));

const observer = new IntersectionObserver((entries) => {
  entries.forEach(({ isIntersecting, target }) => {
    if (!isIntersecting) return;
    target.classList.add('visible');
    target.querySelectorAll('.counter').forEach(runCounter);
    target.querySelectorAll('.gauge-card').forEach((card, i) => setTimeout(() => runGauge(card), i * 180));
    observer.unobserve(target);
  });
}, { threshold: CONFIG.revealThreshold });

revealTargets.forEach((el) => observer.observe(el));


/* =========================================================
   E. 다크 모드  (click → theme 변경 → 전체 색 변경 + 저장)
   - 다크 = 플랜트 야경, 라이트 = 새벽 플랜트
   ========================================================= */
const THEME_KEY = 'theme-plant';

const renderTheme = () => {
  document.documentElement.setAttribute('data-theme', state.theme);
  const isDark = state.theme === 'dark';
  setIcon(themeToggle, isDark ? 'sun' : 'moon');
  themeToggle.setAttribute('aria-label', isDark ? '라이트 모드로 전환' : '다크 모드로 전환');
  $('meta[name="theme-color"]').setAttribute('content', isDark ? '#05070d' : '#f3eee6');
};

// 처음 열 때: 저장된 값이 있으면 그 값, 없으면 '야경(dark)'
state.theme = localStorage.getItem(THEME_KEY) ?? 'dark';
renderTheme();

themeToggle.addEventListener('click', () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  localStorage.setItem(THEME_KEY, state.theme);
  renderTheme();
});


/* =========================================================
   F. Hero 시계: 플랜트는 24시간 운전 중
   ========================================================= */
const heroClock = $('#hero-clock');
const renderClock = () => {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  heroClock.textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
};
renderClock();
setInterval(renderClock, 1000);


/* =========================================================
   G. 문의 폼 검사  (input/submit → 오류 상태 → 오류 문구 표시/숨김)
   ========================================================= */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validators = {
  name: (value) => (value ? '' : '이름을 입력해 주세요.'),
  email: (value) => {
    if (!value) return '이메일을 입력해 주세요.';
    if (!EMAIL_PATTERN.test(value)) return '이메일 형식이 올바르지 않습니다. (예: name@example.com)';
    return '';
  },
  message: (value) => (value ? '' : '메시지를 입력해 주세요.'),
};

const validateField = (input) => {
  const { name, value } = input;
  const errorText = validators[name](value.trim());
  const field = input.closest('.form-field');

  if (errorText) {
    field.classList.add('invalid');
  } else {
    field.classList.remove('invalid');
  }
  $(`#${name}-error`).textContent = errorText;
  input.setAttribute('aria-invalid', String(errorText !== ''));
  return errorText === '';
};

const formInputs = contactForm.querySelectorAll('input, textarea');

formInputs.forEach((input) => {
  input.addEventListener('input', () => {
    formSuccess.textContent = '';
    if (input.closest('.form-field').classList.contains('invalid')) validateField(input);
  });
});

contactForm.addEventListener('submit', (event) => {
  event.preventDefault();

  const allValid = [...formInputs].map(validateField).every(Boolean);
  if (!allValid) {
    contactForm.querySelector('.invalid input, .invalid textarea').focus();
    return;
  }

  const name = $('#name').value.trim();
  formSuccess.textContent = `${name}님, 신호가 전달되었습니다. 감사합니다!`;
  contactForm.reset();
});


/* =========================================================
   H. GitHub 프로젝트  (API 호출 → 로딩/성공/에러/빈 상태 → 카드)
   - 모니터 오른쪽 위 표시등도 상태에 따라 바뀜
     STANDBY → LOADING → ONLINE / ALARM / NO DATA
   ========================================================= */
const escapeHTML = (text = '') =>
  String(text).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[ch]);

const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('ko-KR', { year: 'numeric', month: 'short', day: 'numeric' });

const icon = (name) => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"></use></svg>`;

// 저장소 1개 → 카드 HTML 1개 (index는 등장 순서 지연용)
const createCard = ({ name, description, html_url, language, stargazers_count, updated_at }, index) => `
  <article class="project-card" style="--i:${index}">
    <div class="project-card__top">
      <span>TAG P-${String(index + 1).padStart(2, '0')}</span>
      <span>ONLINE</span>
    </div>
    <h3 class="project-card__title">
      <a href="${escapeHTML(html_url)}" target="_blank" rel="noopener">${escapeHTML(name)}${icon('arrow')}</a>
    </h3>
    <p class="project-card__desc">${escapeHTML(description || '설명이 아직 없습니다.')}</p>
    <div class="project-card__meta">
      <span>${icon('code')} ${escapeHTML(language || '기타')}</span>
      <span>${icon('star')} ${stargazers_count}</span>
      <span>${icon('clock')} ${formatDate(updated_at)}</span>
    </div>
  </article>
`;

// 언어 필터 버튼 줄 (보너스: filter)
const filterBar = document.createElement('div');
filterBar.className = 'filter-bar';
filterBar.setAttribute('role', 'group');
filterBar.setAttribute('aria-label', '언어별 프로젝트 필터');
projectsGrid.before(filterBar);

const renderFilters = () => {
  const { repos, filter, status } = state.projects;
  if (status !== 'success') {
    filterBar.innerHTML = '';
    return;
  }
  const languages = ['전체', ...new Set(repos.map((repo) => repo.language || '기타'))];
  filterBar.innerHTML = languages
    .map((lang) => `
      <button type="button" class="filter-btn ${lang === filter ? 'is-active' : ''}"
              data-lang="${escapeHTML(lang)}" aria-pressed="${lang === filter}">${escapeHTML(lang)}</button>`)
    .join('');
};

const MONITOR_LABEL = { idle: 'STANDBY', loading: 'LOADING', success: 'ONLINE', error: 'ALARM', empty: 'NO DATA' };

const renderProjects = () => {
  const { status, repos, filter, errorMessage } = state.projects;

  monitorState.textContent = MONITOR_LABEL[status];
  monitorState.dataset.state = status;

  projectsStatus.className = `status status--${status}`;
  projectsStatus.innerHTML = '';
  projectsGrid.innerHTML = '';

  if (status === 'loading') {
    projectsStatus.innerHTML = `
      <span class="spinner" aria-hidden="true"></span>
      <span>프로젝트를 불러오는 중...</span>`;
  }

  if (status === 'error') {
    projectsStatus.innerHTML = `
      ${icon('alert')}
      <b>ALARM</b>
      <p>프로젝트를 불러올 수 없습니다. ${escapeHTML(errorMessage)}</p>
      <button type="button" class="btn btn--ghost btn--small" id="retry-btn">다시 시도</button>`;
    $('#retry-btn').addEventListener('click', loadProjects);
  }

  if (status === 'empty') {
    projectsStatus.innerHTML = '<span>표시할 프로젝트가 없습니다.</span>';
  }

  if (status === 'success') {
    const visibleRepos = filter === '전체'
      ? repos
      : repos.filter((repo) => (repo.language || '기타') === filter);
    projectsGrid.innerHTML = visibleRepos.map(createCard).join('');
  }

  renderFilters();
};

filterBar.addEventListener('click', (event) => {
  const button = event.target.closest('.filter-btn');
  if (!button) return;
  state.projects.filter = button.dataset.lang;
  renderProjects();
});

const setProjects = (changes) => {
  state.projects = { ...state.projects, ...changes };
  renderProjects();
};

async function loadProjects() {
  setProjects({ status: 'loading', errorMessage: '' });

  try {
    const url = `https://api.github.com/users/${CONFIG.githubUser}/repos?sort=updated&per_page=100`;
    const response = await fetch(url);

    if (response.status === 403) {
      throw new Error('요청 한도(시간당 60회)를 넘었습니다. 잠시 후 다시 시도해 주세요.');
    }
    if (response.status === 404) {
      throw new Error('GitHub 사용자를 찾을 수 없습니다.');
    }
    if (!response.ok) {
      throw new Error(`(응답 코드 ${response.status})`);
    }

    const repos = await response.json();

    if (repos.length === 0) {
      setProjects({ status: 'empty', repos: [] });
      return;
    }
    setProjects({ status: 'success', repos, filter: '전체' });
  } catch (error) {
    const message = error instanceof TypeError
      ? '인터넷 연결을 확인해 주세요.'
      : error.message;
    setProjects({ status: 'error', errorMessage: message });
  }
}

loadProjects();
