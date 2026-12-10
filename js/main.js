/* =========================================================
   main.js  |  김종민 포트폴리오
   ---------------------------------------------------------
   이 파일의 모든 기능은 같은 흐름으로 움직입니다.

     ① 사용자 이벤트  →  ② 상태 변경  →  ③ 화면 업데이트(렌더링)
       (클릭·스크롤·입력)    (state 값 바꾸기)    (클래스·글자·카드 바꾸기)

   React를 배우면 이 흐름을 그대로 "컴포넌트 + state"로 쓰게 됩니다.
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
  theme: 'light',          // 'light' | 'dark'
  menuOpen: false,         // 모바일 메뉴 열림 여부
  projects: {
    status: 'idle',        // 'idle' | 'loading' | 'success' | 'error' | 'empty'
    repos: [],             // GitHub에서 받아 온 저장소 목록
    filter: '전체',         // 선택한 언어 필터
    errorMessage: '',
  },
};

/* ---------------------------------------------------------
   2. 자주 쓰는 요소 미리 찾아 두기 (querySelector)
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
const contactForm = $('#contact-form');
const formSuccess = $('#form-success');


/* =========================================================
   A. 햄버거 메뉴  (click → menuOpen 변경 → 메뉴 펼침/접힘)
   ========================================================= */
const renderMenu = () => {
  navMenu.classList.toggle('active', state.menuOpen);
  hamburger.setAttribute('aria-expanded', String(state.menuOpen));
  hamburger.setAttribute('aria-label', state.menuOpen ? '메뉴 닫기' : '메뉴 열기');
  hamburger.innerHTML = state.menuOpen
    ? '<i class="fa-solid fa-xmark" aria-hidden="true"></i>'
    : '<i class="fa-solid fa-bars" aria-hidden="true"></i>';
};

hamburger.addEventListener('click', () => {
  state.menuOpen = !state.menuOpen;   // 상태 뒤집기 (열림 ↔ 닫힘)
  renderMenu();
});


/* =========================================================
   B. 부드러운 스크롤  (메뉴 click → 해당 섹션으로 부드럽게 이동)
   ========================================================= */
$$('a[href^="#"]').forEach((link) => {
  link.addEventListener('click', (event) => {
    const targetId = link.getAttribute('href');
    const target = targetId.length > 1 ? $(targetId) : null;
    if (!target) return;

    event.preventDefault();                       // 기본 동작(순간이동) 막기
    target.scrollIntoView({ behavior: 'smooth' }); // 부드럽게 이동

    // 모바일에서 메뉴를 누르면 메뉴는 닫아 준다
    if (state.menuOpen) {
      state.menuOpen = false;
      renderMenu();
    }
  });
});


/* =========================================================
   C. 스크롤 효과  (scroll → 위치 확인 → 네비 색 / 맨 위로 버튼)
   ========================================================= */
const handleScroll = () => {
  const y = window.scrollY;
  header.classList.toggle('scrolled', y >= CONFIG.navScrollPoint);
  scrollTopBtn.classList.toggle('show', y >= CONFIG.topButtonPoint);
};

window.addEventListener('scroll', handleScroll);
handleScroll(); // 새로고침했을 때 이미 내려가 있는 경우 대비

scrollTopBtn.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});


/* =========================================================
   D. 스크롤 등장 애니메이션 (Intersection Observer)
   - 섹션이 화면에 20% 이상 들어오면 .visible 을 붙여 서서히 나타나게
   ========================================================= */
const revealTargets = $$('.section');
revealTargets.forEach((el) => el.classList.add('reveal'));

const observer = new IntersectionObserver((entries) => {
  entries.forEach(({ isIntersecting, target }) => {   // 구조분해 할당
    if (isIntersecting) {
      target.classList.add('visible');
      observer.unobserve(target); // 한 번 나타나면 더 볼 필요 없음
    }
  });
}, { threshold: CONFIG.revealThreshold });

revealTargets.forEach((el) => observer.observe(el));


/* =========================================================
   E. 다크 모드  (click → theme 변경 → 화면 색 전체 변경 + 저장)
   ========================================================= */
const THEME_KEY = 'theme';

const renderTheme = () => {
  document.documentElement.setAttribute('data-theme', state.theme);
  const isDark = state.theme === 'dark';
  themeToggle.innerHTML = isDark
    ? '<i class="fa-solid fa-sun" aria-hidden="true"></i>'
    : '<i class="fa-solid fa-moon" aria-hidden="true"></i>';
  themeToggle.setAttribute('aria-label', isDark ? '라이트 모드로 전환' : '다크 모드로 전환');
};

// 처음 열 때: ① 저장된 값 → ② 없으면 컴퓨터 설정(prefers-color-scheme) → ③ 기본 light
const savedTheme = localStorage.getItem(THEME_KEY);
const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
state.theme = savedTheme ?? (systemPrefersDark ? 'dark' : 'light');
renderTheme();

themeToggle.addEventListener('click', () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  localStorage.setItem(THEME_KEY, state.theme);   // 새로고침해도 유지
  renderTheme();
});


/* =========================================================
   F. 문의 폼 검사  (input/submit → 오류 상태 변경 → 오류 문구 표시/숨김)
   ========================================================= */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// 각 칸의 검사 규칙: 문제가 있으면 오류 문구, 없으면 빈 문자열('')
const validators = {
  name: (value) => (value ? '' : '이름을 입력해 주세요.'),
  email: (value) => {
    if (!value) return '이메일을 입력해 주세요.';
    if (!EMAIL_PATTERN.test(value)) return '이메일 형식이 올바르지 않습니다. (예: name@example.com)';
    return '';
  },
  message: (value) => (value ? '' : '메시지를 입력해 주세요.'),
};

// 한 칸을 검사하고 화면에 반영 → 통과하면 true
const validateField = (input) => {
  const { name, value } = input;                    // 구조분해 할당
  const errorText = validators[name](value.trim());
  const field = input.closest('.form-field');
  const errorBox = $(`#${name}-error`);             // 템플릿 리터럴

  if (errorText) {
    field.classList.add('invalid');      // 문제 있음 → 빨간 테두리
  } else {
    field.classList.remove('invalid');   // 문제 없음 → 원래대로
  }
  errorBox.textContent = errorText;
  input.setAttribute('aria-invalid', String(errorText !== ''));
  return errorText === '';
};

const formInputs = contactForm.querySelectorAll('input, textarea');

// 입력하는 동안: 이미 빨간 칸이면 바로 다시 검사해서 고치면 오류가 사라지게
formInputs.forEach((input) => {
  input.addEventListener('input', () => {
    formSuccess.textContent = '';
    if (input.closest('.form-field').classList.contains('invalid')) {
      validateField(input);
    }
  });
});

contactForm.addEventListener('submit', (event) => {
  event.preventDefault();  // 페이지 새로고침(기본 제출) 막기

  const results = [...formInputs].map(validateField);   // 모든 칸 검사
  const allValid = results.every(Boolean);

  if (!allValid) {
    contactForm.querySelector('.invalid input, .invalid textarea').focus();
    return;
  }

  const name = $('#name').value.trim();
  formSuccess.textContent = `${name}님, 메시지가 전송되었습니다. 감사합니다!`;
  contactForm.reset();
});


/* =========================================================
   G. GitHub 프로젝트  (API 호출 → 로딩/성공/에러/빈 상태 → 카드 렌더링)
   ========================================================= */

// innerHTML에 남의 글을 넣을 때 태그로 해석되지 않게 바꿔 주는 안전장치
const escapeHTML = (text = '') =>
  String(text).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[ch]);

const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('ko-KR', { year: 'numeric', month: 'short', day: 'numeric' });

// 저장소 1개 → 카드 HTML 1개
const createCard = ({ name, description, html_url, language, stargazers_count, updated_at }) => `
  <article class="project-card">
    <h3 class="project-card__title">
      <a href="${escapeHTML(html_url)}" target="_blank" rel="noopener">${escapeHTML(name)}</a>
    </h3>
    <p class="project-card__desc">${escapeHTML(description || '설명이 아직 없습니다.')}</p>
    <div class="project-card__meta">
      <span><i class="fa-solid fa-code" aria-hidden="true"></i> ${escapeHTML(language || '기타')}</span>
      <span><i class="fa-solid fa-star" aria-hidden="true"></i> ${stargazers_count}</span>
      <span><i class="fa-regular fa-clock" aria-hidden="true"></i> ${formatDate(updated_at)}</span>
    </div>
  </article>
`;

// 언어 필터 버튼 줄 (보너스 과제: filter)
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
              data-lang="${escapeHTML(lang)}" aria-pressed="${lang === filter}">
        ${escapeHTML(lang)}
      </button>`)
    .join('');
};

// 상태(status)에 따라 Projects 영역을 다시 그린다
const renderProjects = () => {
  const { status, repos, filter, errorMessage } = state.projects;

  projectsStatus.innerHTML = '';
  projectsGrid.innerHTML = '';

  if (status === 'loading') {
    projectsStatus.innerHTML = `
      <span class="spinner" aria-hidden="true"></span>
      <span>프로젝트를 불러오는 중...</span>`;
  }

  if (status === 'error') {
    projectsStatus.innerHTML = `
      <span><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
        프로젝트를 불러올 수 없습니다. ${escapeHTML(errorMessage)}</span>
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

// 필터 버튼 click → filter 상태 변경 → 카드 목록 변경
filterBar.addEventListener('click', (event) => {
  const button = event.target.closest('.filter-btn');
  if (!button) return;
  state.projects.filter = button.dataset.lang;
  renderProjects();
});

// 상태를 바꾸고 바로 화면에 반영하는 도우미
const setProjects = (changes) => {
  state.projects = { ...state.projects, ...changes };
  renderProjects();
};

// GitHub API 호출 (비동기: 응답이 올 때까지 기다리는 동안 화면은 멈추지 않음)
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
      ? '인터넷 연결을 확인해 주세요.'   // fetch 자체가 실패한 경우
      : error.message;
    setProjects({ status: 'error', errorMessage: message });
  }
}

loadProjects();
