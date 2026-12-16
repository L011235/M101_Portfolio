'use strict';

/* =========================================================
   John Doe Portfolio — main.js
   흐름: 사용자 이벤트 → 상태(state) 변경 → 화면(render) 갱신
   ========================================================= */

/* ---------- 설정값 (README에도 명시) ---------- */
const CONFIG = {
  githubUser: 'L011235',
  scrollTopAt: 300,        // 스크롤 탑 버튼이 나타나는 스크롤 위치(px)
  navChangeAt: 60,         // 네비게이션 배경이 바뀌는 스크롤 위치(px)
  observerThreshold: 0.2,  // 스크롤 등장 애니메이션 임계값
  typingPhrases: [
    '독서와 주식에 관심이 많은 개발 입문자',
    '책에서 배우고, 직접 만들어 보는 사람',
    '순수 HTML · CSS · JavaScript로 만든 페이지',
  ],
};

/* ---------- 상태 ---------- */
const state = {
  theme: 'dark',
  menuOpen: false,
  repos: { status: 'idle', items: [], message: '' }, // idle | loading | success | empty | error
  form: { errors: {}, attempted: false, sent: false },
};

/* ---------- 유틸 ---------- */
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const escapeHtml = (value = '') =>
  String(value).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[ch]));

/* =========================================================
   1) 다크 모드  (이벤트: 토글 클릭 → 상태: theme → 화면: data-theme)
      + 보너스: 저장값이 없으면 시스템 설정(prefers-color-scheme)을 따름
   ========================================================= */
const THEME_KEY = 'portfolio-theme';
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

const readSavedTheme = () => {
  try {
    return localStorage.getItem(THEME_KEY);
  } catch {
    return null;
  }
};

const saveTheme = (theme) => {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* 저장소를 쓸 수 없는 환경이면 무시 */
  }
};

const renderTheme = () => {
  const { theme } = state;
  const button = $('#theme-toggle');
  document.documentElement.dataset.theme = theme;
  button.setAttribute('aria-pressed', String(theme === 'dark'));
  button.setAttribute(
    'aria-label',
    theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환'
  );
};

const setTheme = (theme, { persist = false } = {}) => {
  state.theme = theme;
  if (persist) saveTheme(theme);
  renderTheme();
};

const initTheme = () => {
  const saved = readSavedTheme();
  const initial =
    saved === 'light' || saved === 'dark'
      ? saved
      : systemDark.matches ? 'dark' : 'light';
  setTheme(initial);

  $('#theme-toggle').addEventListener('click', () => {
    setTheme(state.theme === 'dark' ? 'light' : 'dark', { persist: true });
  });

  // 직접 고른 적이 없을 때만 시스템 설정 변화를 따라감
  systemDark.addEventListener('change', (event) => {
    if (!readSavedTheme()) setTheme(event.matches ? 'dark' : 'light');
  });
};

/* =========================================================
   2) 햄버거 메뉴  (이벤트: 클릭 → 상태: menuOpen → 화면: .active)
   ========================================================= */
const renderMenu = () => {
  const menu = $('#nav-menu');
  const toggle = $('#nav-toggle');
  menu.classList.toggle('active', state.menuOpen);
  toggle.setAttribute('aria-expanded', String(state.menuOpen));
  toggle.setAttribute('aria-label', state.menuOpen ? '메뉴 닫기' : '메뉴 열기');
};

const setMenu = (open) => {
  state.menuOpen = open;
  renderMenu();
};

const initMenu = () => {
  $('#nav-toggle').addEventListener('click', () => setMenu(!state.menuOpen));

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && state.menuOpen) setMenu(false);
  });

  // 데스크톱 너비로 커지면 메뉴 상태 초기화
  window.matchMedia('(min-width: 768px)').addEventListener('change', (event) => {
    if (event.matches) setMenu(false);
  });
};

/* =========================================================
   3) 부드러운 스크롤 / 스크롤 탑 / 네비게이션 스타일
   ========================================================= */
const scrollBehavior = () => (prefersReducedMotion() ? 'auto' : 'smooth');

const initSmoothScroll = () => {
  $$('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const hash = link.getAttribute('href');
      if (hash.length < 2) return;
      const target = $(hash);
      if (!target) return;

      event.preventDefault();
      target.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
      if (state.menuOpen) setMenu(false);
    });
  });
};

const onScroll = () => {
  const y = window.scrollY;
  $('#site-header').classList.toggle('scrolled', y > CONFIG.navChangeAt);
  $('#scroll-top').classList.toggle('show', y > CONFIG.scrollTopAt);
};

const initScrollEffects = () => {
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  $('#scroll-top').addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: scrollBehavior() });
  });
};

/* =========================================================
   4) 스크롤 등장 애니메이션 (IntersectionObserver)
   ========================================================= */
let revealObserver = null;

const initReveal = () => {
  if (!('IntersectionObserver' in window)) {
    $$('.reveal').forEach((el) => el.classList.add('visible'));
    return;
  }

  revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach(({ isIntersecting, target }) => {
        if (!isIntersecting) return;
        target.classList.add('visible');
        observer.unobserve(target);
      });
    },
    { threshold: CONFIG.observerThreshold }
  );

  observeReveals();
};

// 나중에 동적으로 추가된 카드도 관찰 대상에 넣는다
const observeReveals = (root = document) => {
  $$('.reveal:not(.visible)', root).forEach((el) => {
    if (revealObserver) revealObserver.observe(el);
    else el.classList.add('visible');
  });
};

/* =========================================================
   5) 타이핑 효과 (보너스) — 문구를 한 글자씩 쓰고 지우기
   ========================================================= */
const initTyping = () => {
  const target = $('#typing-text');
  const [firstPhrase] = CONFIG.typingPhrases;

  if (prefersReducedMotion()) {
    target.textContent = firstPhrase; // 움직임을 줄이는 설정이면 고정 문구만
    return;
  }

  let phraseIndex = 0;
  let charCount = 0;
  let deleting = false;

  const tick = () => {
    const phrase = CONFIG.typingPhrases[phraseIndex];
    charCount += deleting ? -1 : 1;
    target.textContent = phrase.slice(0, charCount);

    let delay = deleting ? 35 : 80;
    if (!deleting && charCount === phrase.length) {
      deleting = true;
      delay = 1600;               // 다 쓰면 잠시 멈춤
    } else if (deleting && charCount === 0) {
      deleting = false;
      phraseIndex = (phraseIndex + 1) % CONFIG.typingPhrases.length;
      delay = 400;
    }
    setTimeout(tick, delay);
  };

  target.textContent = '';
  setTimeout(tick, 400);
};

/* =========================================================
   6) GitHub API → Projects
      (이벤트: 로드/재시도 → 상태: repos.status → 화면: 로딩/성공/에러/빈 상태)
   ========================================================= */
const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('ko-KR', { year: 'numeric', month: 'short', day: 'numeric' });

const toRepo = ({ id, name, description, html_url, language, stargazers_count, updated_at }) => ({
  id,
  name,
  description,
  url: html_url,
  language,
  stars: stargazers_count,
  updated: formatDate(updated_at),
});

const repoCard = ({ name, description, url, language, stars, updated }) => `
  <article class="repo-card reveal">
    <h3 class="repo-name">
      <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(name)}</a>
    </h3>
    <p class="repo-desc">${escapeHtml(description || '설명이 없습니다.')}</p>
    <ul class="repo-meta">
      <li>${language ? `<span class="lang-dot" aria-hidden="true"></span>${escapeHtml(language)}` : '언어 정보 없음'}</li>
      <li><span aria-hidden="true">★</span> <span class="sr-only">별 </span>${stars}</li>
      <li>업데이트 ${updated}</li>
    </ul>
  </article>`;

const renderRepos = () => {
  const box = $('#projects-content');
  const { status, items, message } = state.repos;

  switch (status) {
    case 'loading':
      box.innerHTML = `
        <div class="status-box">
          <div class="spinner" role="status" aria-label="로딩 중"></div>
          <p>로딩 중...</p>
        </div>`;
      break;

    case 'error':
      box.innerHTML = `
        <div class="status-box">
          <p class="status-title">프로젝트를 불러올 수 없습니다.</p>
          <p class="status-detail">${escapeHtml(message)}</p>
          <button type="button" class="btn btn-ghost" data-action="retry">다시 시도</button>
        </div>`;
      break;

    case 'empty':
      box.innerHTML = `
        <div class="status-box">
          <p class="status-title">표시할 프로젝트가 없습니다.</p>
        </div>`;
      break;

    case 'success':
      box.innerHTML = `<div class="projects-grid">${items.map(repoCard).join('')}</div>`;
      observeReveals(box);
      break;

    default:
      box.innerHTML = '';
  }
};

const setRepos = (patch) => {
  state.repos = { ...state.repos, ...patch };
  renderRepos();
};

const loadRepos = async () => {
  setRepos({ status: 'loading', message: '' });

  try {
    const url = `https://api.github.com/users/${CONFIG.githubUser}/repos?sort=updated&per_page=30`;
    const response = await fetch(url, { headers: { Accept: 'application/vnd.github+json' } });

    if (response.status === 403 || response.status === 429) {
      throw new Error('GitHub API 요청 한도(시간당 60회)를 넘었습니다. 잠시 후 다시 시도해 주세요.');
    }
    if (!response.ok) {
      throw new Error(`서버 응답 오류가 발생했습니다. (HTTP ${response.status})`);
    }

    const data = await response.json();
    const items = data.map(toRepo);
    setRepos({ status: items.length ? 'success' : 'empty', items });
  } catch (error) {
    const isNetwork = error instanceof TypeError;
    setRepos({
      status: 'error',
      items: [],
      message: isNetwork ? '네트워크 연결을 확인해 주세요.' : error.message,
    });
  }
};

const initProjects = () => {
  // 이벤트 위임: 동적으로 생기는 "다시 시도" 버튼
  $('#projects-content').addEventListener('click', (event) => {
    if (event.target.closest('[data-action="retry"]')) loadRepos();
  });
  loadRepos();
};

/* =========================================================
   7) 문의 폼 유효성 검사
      (이벤트: submit/input → 상태: form.errors → 화면: 에러 메시지)
   ========================================================= */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validators = {
  name: (value) => (value.trim() ? '' : '이름을 입력해 주세요.'),
  email: (value) => {
    const email = value.trim();
    if (!email) return '이메일을 입력해 주세요.';
    return EMAIL_PATTERN.test(email) ? '' : '올바른 이메일 형식이 아닙니다. (예: name@example.com)';
  },
  message: (value) => (value.trim() ? '' : '메시지를 입력해 주세요.'),
};

const renderForm = () => {
  const { errors, sent } = state.form;

  Object.keys(validators).forEach((field) => {
    const input = $(`#${field}`);
    const errorBox = $(`#${field}-error`);
    const error = errors[field] || '';

    input.classList.toggle('invalid', Boolean(error));
    input.setAttribute('aria-invalid', String(Boolean(error)));
    errorBox.textContent = error;
    errorBox.hidden = !error;
  });

  $('#form-success').hidden = !sent;
};

const validateAll = (form) => {
  const data = Object.fromEntries(new FormData(form));
  return Object.fromEntries(
    Object.entries(validators).map(([field, validate]) => [field, validate(data[field] ?? '')])
  );
};

const initForm = () => {
  const form = $('#contact-form');

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const errors = validateAll(form);
    const hasError = Object.values(errors).some(Boolean);
    state.form = { errors, attempted: true, sent: !hasError };
    renderForm();

    if (hasError) {
      $('.invalid', form)?.focus();
    } else {
      form.reset();
      state.form.errors = {};
      renderForm();
    }
  });

  // 한 번 제출을 시도한 뒤에는 입력할 때마다 해당 필드를 바로 검사
  form.addEventListener('input', ({ target }) => {
    const { name, value } = target;
    if (!(name in validators)) return;

    state.form.sent = false;
    if (state.form.attempted) {
      state.form.errors = { ...state.form.errors, [name]: validators[name](value) };
    }
    renderForm();
  });
};

/* =========================================================
   시작
   ========================================================= */
const init = () => {
  document.documentElement.classList.add('js');
  initTheme();
  initMenu();
  initSmoothScroll();
  initScrollEffects();
  initReveal();
  initTyping();
  initProjects();
  initForm();
};

init();
