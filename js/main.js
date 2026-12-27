'use strict';
// ↑ "엄격 모드": 실수(예: 변수를 선언 없이 쓰기)를 에러로 알려 줘서 버그를 빨리 찾게 도와줍니다.

/* =========================================================
   John Doe Portfolio — main.js  (초보자용 주석 버전)

   ※ 이 파일은 실제 main.js와 "코드는 똑같고 주석만 더 많은" 버전입니다.
   ※ 읽는 순서 추천: ① 맨 아래 init() → ② 위에서부터 1번~7번 구역

   이 프로그램의 핵심 규칙 하나만 기억하세요.
     [사용자 이벤트]  →  [상태(state) 변경]  →  [화면(render) 갱신]
     (클릭, 스크롤 등)     (데이터를 바꾼다)      (바뀐 데이터대로 화면을 다시 그린다)
   ========================================================= */

/* ---------- 설정값 ----------
   자주 바꾸는 숫자/문구를 한곳에 모아 두면 수정하기 쉽습니다.
   const = "한 번 정하면 다시 대입할 수 없는 변수" (값을 바꿀 일이 없으면 const를 씁니다)
   { 이름: 값 } 모양을 "객체(object)"라고 부릅니다. CONFIG.scrollTopAt 처럼 꺼내 씁니다. */
const CONFIG = {
  githubUser: 'L011235',   // GitHub 아이디: 이 계정의 저장소를 불러옵니다
  scrollTopAt: 300,        // 스크롤 탑 버튼이 나타나는 스크롤 위치(px)
  navChangeAt: 60,         // 네비게이션 배경이 바뀌는 스크롤 위치(px)
  observerThreshold: 0.2,  // 스크롤 등장 애니메이션 임계값 (요소가 20% 보이면 시작)
  typingPhrases: [         // [ ... ] 는 "배열(array)": 여러 값을 순서대로 담는 목록
    '독서와 주식에 관심이 많은 개발 입문자',
    '책에서 배우고, 직접 만들어 보는 사람',
    'AI에게 일 시키고, 하는 법도 물어보는 사람',
    '클로드 AI가 순수 HTML · CSS · JavaScript로 만들고',
    '내게 방법을 알려준 페이지'
  ],
};

/* ---------- 상태(state) ----------
   "지금 화면이 어떤 모습이어야 하는지"를 기억하는 데이터 모음입니다.
   화면(HTML)을 직접 만지기보다, 여기 값을 먼저 바꾸고 그 값대로 화면을 그립니다.
   → state가 "단일 진실 원천(single source of truth)"입니다. 화면의 모습은 항상 state 값 하나로 결정되므로,
     "지금 왜 이렇게 보이지?"가 궁금하면 state만 확인하면 되고, 같은 state는 언제나 같은 화면을 만듭니다(예측 가능).
   (let이 아니라 const여도 객체 "안의 값"은 바꿀 수 있습니다.) */
const state = {
  theme: 'dark',                                      // 현재 테마: 'dark' 또는 'light'
  menuOpen: false,                                    // 모바일 햄버거 메뉴가 열려 있는가?
  repos: { status: 'idle', items: [], message: '' },  // GitHub 저장소 목록의 상태
  //        status 종류: idle(대기) | loading(불러오는 중) | success(성공) | empty(비어 있음) | error(실패)
  form: { errors: {}, attempted: false, sent: false },// 폼: 에러 메시지들 / 제출을 시도했는가 / 전송 성공했는가
};

/* ---------- 유틸(자주 쓰는 도구 함수) ---------- */

// 화살표 함수:  (받는값) => 돌려줄값
// querySelector = CSS 선택자로 HTML 요소 "하나"를 찾음 (예: '#theme-toggle' = id가 theme-toggle인 요소)
// root = document 는 "기본값": 두 번째 값을 안 주면 문서 전체에서 찾습니다.
const $ = (selector, root = document) => root.querySelector(selector);

// querySelectorAll = 조건에 맞는 요소를 "전부" 찾음
// [...목록] 은 "전개 구문": 유사 배열(NodeList)을 진짜 배열로 바꿔서 forEach, map 등을 쓸 수 있게 합니다.
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

// 사용자가 "움직임 줄이기" 설정을 켰는지 알려 줍니다. (true/false)
// matchMedia = CSS의 미디어 쿼리를 JS에서 확인하는 도구
const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// HTML에 글자를 넣을 때 <, > 같은 특수문자를 안전한 글자로 바꿔 줍니다.
// 왜 필요? GitHub에서 받아온 설명 속에 <script> 같은 글이 있으면 그대로 실행될 수 있어서(보안 문제) 막는 것입니다.
// replace(정규식, 함수): 정규식에 걸린 글자를 함수가 돌려준 글자로 바꿈
const escapeHtml = (value = '') =>
  String(value).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[ch]));

/* =========================================================
   1) 다크 모드
      이벤트: 토글 버튼 클릭 → 상태: state.theme → 화면: <html data-theme="...">
      + 보너스: 저장된 값이 없으면 "내 컴퓨터의 다크 모드 설정"을 따라갑니다.
   ========================================================= */
const THEME_KEY = 'portfolio-theme'; // localStorage에 저장할 때 쓰는 "이름표"
// 시스템(윈도우/맥)이 다크 모드인지 알아보는 도구
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

// 브라우저에 저장해 둔 테마를 읽어 옵니다.
// localStorage = 브라우저에 글자를 저장해 두는 창고 (새로고침해도 남아 있음)
// try / catch = "일단 해 보고, 에러가 나면 catch 쪽을 실행" (저장소를 못 쓰는 환경 대비)
const readSavedTheme = () => {
  try {
    return localStorage.getItem(THEME_KEY);
  } catch {
    return null; // 못 읽으면 "저장된 값 없음"으로 취급
  }
};

// 테마를 브라우저에 저장합니다.
const saveTheme = (theme) => {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* 저장소를 쓸 수 없는 환경이면 무시 */
  }
};

// 화면 갱신(render): state.theme 값대로 화면을 바꿉니다.
const renderTheme = () => {
  const { theme } = state; // 구조분해 할당: state.theme 를 theme 라는 이름으로 꺼냄 (const theme = state.theme 와 같음)
  const button = $('#theme-toggle');
  // <html data-theme="dark"> 처럼 속성이 바뀌면, CSS의 [data-theme="dark"] 변수들이 적용되어 색이 바뀝니다.
  document.documentElement.dataset.theme = theme;
  // aria-*: 화면 낭독기(시각장애인용 프로그램)에 버튼의 상태를 알려 주는 속성
  button.setAttribute('aria-pressed', String(theme === 'dark'));
  button.setAttribute(
    'aria-label',
    theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환' // 조건 ? 참일 때 : 거짓일 때
  );
};

// 상태 변경 + 화면 갱신을 한 번에 하는 함수
// { persist = false } = {} : "persist 옵션을 주지 않으면 false" 라는 뜻 (저장은 사용자가 직접 바꿨을 때만)
const setTheme = (theme, { persist = false } = {}) => {
  state.theme = theme;               // ① 상태 변경
  if (persist) saveTheme(theme);     // (필요하면) 브라우저에 저장
  renderTheme();                     // ② 화면 갱신
};

const initTheme = () => {
  const saved = readSavedTheme();
  // 첫 테마 결정 순서: ① 저장된 값 → ② 시스템 설정 (삼항 연산자 사용)
  const initial =
    saved === 'light' || saved === 'dark'
      ? saved
      : systemDark.matches ? 'dark' : 'light';
  setTheme(initial);

  // addEventListener('이벤트이름', 실행할함수): 해당 이벤트가 일어나면 함수를 실행
  // ▶ 이 프로젝트가 HTML에 onclick="..." 같은 "인라인 이벤트"를 쓰지 않고 addEventListener를 쓰는 이유
  //   ① 역할 분리: HTML에는 구조만, 동작은 main.js에만 두어 유지보수가 쉽습니다. (동작을 고칠 때 이 파일만 열면 됨)
  //   ② 한 요소에 여러 동작을 겹쳐 등록할 수 있습니다. (onclick 속성은 하나만 가능, 나중 것이 덮어씀)
  //   ③ {passive: true} 같은 옵션과 이벤트 위임을 쓸 수 있고, removeEventListener로 해제도 가능합니다.
  //   ④ 인라인 코드가 없으면 보안 정책(CSP)을 엄격하게 적용하기 쉽습니다.
  $('#theme-toggle').addEventListener('click', () => {
    setTheme(state.theme === 'dark' ? 'light' : 'dark', { persist: true }); // 반대 테마로 + 저장
  });

  // 직접 고른 적이 없을 때만, 시스템 설정이 바뀌면 따라갑니다.
  systemDark.addEventListener('change', (event) => {
    if (!readSavedTheme()) setTheme(event.matches ? 'dark' : 'light');
  });
};

/* =========================================================
   2) 햄버거 메뉴 (모바일)
      이벤트: 버튼 클릭 → 상태: state.menuOpen → 화면: 메뉴에 .active 클래스 붙이기/떼기
   ========================================================= */
const renderMenu = () => {
  const menu = $('#nav-menu');
  const toggle = $('#nav-toggle');
  // classList.toggle('클래스', true/false): 두 번째 값이 true면 클래스를 붙이고, false면 뗍니다.
  // CSS에서 .nav-menu.active { display: flex } 로 정의해 둬서, 붙으면 메뉴가 보입니다.
  menu.classList.toggle('active', state.menuOpen);
  toggle.setAttribute('aria-expanded', String(state.menuOpen));
  toggle.setAttribute('aria-label', state.menuOpen ? '메뉴 닫기' : '메뉴 열기');
};

const setMenu = (open) => {
  state.menuOpen = open;
  renderMenu();
};

const initMenu = () => {
  // !state.menuOpen = 현재 값의 반대 (열려 있으면 닫고, 닫혀 있으면 엽니다)
  $('#nav-toggle').addEventListener('click', () => setMenu(!state.menuOpen));

  // 키보드 Esc를 누르면 메뉴 닫기 (event.key = 누른 키 이름)
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && state.menuOpen) setMenu(false);
  });

  // 화면이 넓어져서(768px 이상) 데스크톱 모양이 되면 메뉴 상태를 초기화
  window.matchMedia('(min-width: 768px)').addEventListener('change', (event) => {
    if (event.matches) setMenu(false);
  });
};

/* =========================================================
   3) 부드러운 스크롤 / 스크롤 탑 버튼 / 네비게이션 스타일
   ========================================================= */
// 움직임 줄이기 설정이면 부드러운 이동 대신 즉시 이동
const scrollBehavior = () => (prefersReducedMotion() ? 'auto' : 'smooth');

const initSmoothScroll = () => {
  // href가 #으로 시작하는 모든 링크(<a href="#about"> 등)를 찾아서 하나씩(forEach) 처리
  $$('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const hash = link.getAttribute('href'); // 예: '#about'
      if (hash.length < 2) return;            // '#' 한 글자뿐이면 아무것도 안 함
      const target = $(hash);                 // '#about' → id가 about인 섹션 요소
      if (!target) return;                    // 그런 요소가 없으면 중단

      event.preventDefault(); // 링크의 "기본 동작(갑자기 점프)"을 막고
      target.scrollIntoView({ behavior: scrollBehavior(), block: 'start' }); // 부드럽게 이동
      if (state.menuOpen) setMenu(false);     // 모바일 메뉴가 열려 있었다면 닫기
    });
  });
};

// 스크롤할 때마다 실행되는 함수
const onScroll = () => {
  const y = window.scrollY; // 현재 얼마나 아래로 스크롤했는지(px)
  // y가 60보다 크면(true) 헤더에 .scrolled 클래스를 붙여 배경색을 바꿉니다. (CSS에서 .scrolled 정의)
  $('#site-header').classList.toggle('scrolled', y > CONFIG.navChangeAt);
  // y가 300보다 크면 맨 위로 버튼에 .show 를 붙여 보이게 합니다.
  $('#scroll-top').classList.toggle('show', y > CONFIG.scrollTopAt);
};

const initScrollEffects = () => {
  // { passive: true } = "이 함수는 스크롤을 막지 않아요"라고 알려 줘서 스크롤이 더 부드러워집니다.
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll(); // 페이지를 열자마자 한 번 실행 (새로고침 후 중간 위치에서 시작할 수도 있으니까)

  // 맨 위로 버튼: 클릭하면 (0, 위쪽 끝)으로 이동
  $('#scroll-top').addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: scrollBehavior() });
  });
};

/* =========================================================
   4) 스크롤 등장 애니메이션 (IntersectionObserver)
      IntersectionObserver = "이 요소가 화면에 보이기 시작했나?"를 감시해 주는 브라우저 도구
   ========================================================= */
let revealObserver = null; // 감시자(나중에 만들어서 넣음). 값이 바뀌니까 const가 아니라 let

const initReveal = () => {
  // 오래된 브라우저라 IntersectionObserver가 없으면, 그냥 전부 바로 보이게 합니다.
  if (!('IntersectionObserver' in window)) {
    $$('.reveal').forEach((el) => el.classList.add('visible'));
    return;
  }

  // 감시자 만들기: 요소가 보이면 이 함수가 실행됩니다.
  revealObserver = new IntersectionObserver(
    (entries, observer) => {
      // entries = 감시 중인 요소들의 현재 상태 목록
      entries.forEach(({ isIntersecting, target }) => { // 구조분해: entry.isIntersecting, entry.target 를 바로 꺼냄
        if (!isIntersecting) return;     // 아직 안 보이면 건너뜀
        target.classList.add('visible'); // 보이면 .visible 추가 → CSS transition으로 스르륵 나타남
        observer.unobserve(target);      // 한 번 나타났으면 더 이상 감시하지 않음
      });
    },
    { threshold: CONFIG.observerThreshold } // 요소가 20% 이상 보였을 때 작동
  );

  observeReveals();
};

// 감시할 요소들을 감시자에게 등록합니다.
// 나중에 JS가 새로 만든 카드(GitHub 저장소 카드)도 등록해야 해서 따로 함수로 뺐습니다.
const observeReveals = (root = document) => {
  // :not(.visible) = 아직 나타나지 않은 .reveal 요소만
  $$('.reveal:not(.visible)', root).forEach((el) => {
    if (revealObserver) revealObserver.observe(el);
    else el.classList.add('visible');
  });
};

/* =========================================================
   5) 타이핑 효과 (보너스) — 문구를 한 글자씩 쓰고, 다 쓰면 지우기
   ========================================================= */
const initTyping = () => {
  const target = $('#typing-text');
  const [firstPhrase] = CONFIG.typingPhrases; // 배열의 첫 번째 값을 꺼냄 (구조분해)

  if (prefersReducedMotion()) {
    target.textContent = firstPhrase; // 움직임을 줄이는 설정이면 고정 문구만
    return;
  }

  let phraseIndex = 0;   // 지금 몇 번째 문구인지 (0부터 시작)
  let charCount = 0;     // 지금 몇 글자까지 보여 주는지
  let deleting = false;  // true면 지우는 중, false면 쓰는 중

  const tick = () => {
    const phrase = CONFIG.typingPhrases[phraseIndex];
    charCount += deleting ? -1 : 1;                  // 쓰는 중이면 +1, 지우는 중이면 -1
    target.textContent = phrase.slice(0, charCount); // slice(0, n): 앞에서 n글자만 잘라냄

    let delay = deleting ? 35 : 80; // 다음 글자까지 기다릴 시간(ms). 지울 때가 더 빠릅니다.
    if (!deleting && charCount === phrase.length) {
      deleting = true;   // 문구를 다 썼으면 이제 지우기 시작
      delay = 1600;      // 다 쓴 뒤 잠시 멈춤
    } else if (deleting && charCount === 0) {
      deleting = false;  // 다 지웠으면 다시 쓰기 시작
      phraseIndex = (phraseIndex + 1) % CONFIG.typingPhrases.length; // 다음 문구로 (마지막이면 처음으로: % 나머지 연산)
      delay = 400;
    }
    setTimeout(tick, delay); // delay ms 뒤에 tick을 다시 실행 → 반복
  };

  target.textContent = '';
  setTimeout(tick, 400);
};

/* =========================================================
   6) GitHub API → Projects
      이벤트: 페이지 로드 / 다시 시도 클릭 → 상태: repos.status → 화면: 로딩/성공/에러/빈 상태
   ========================================================= */

// 날짜 글자(예: 2026-12-01T00:00:00Z)를 "2026년 12월 1일" 모양으로 바꿉니다.
const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('ko-KR', { year: 'numeric', month: 'short', day: 'numeric' });

// GitHub가 주는 데이터는 정보가 아주 많습니다. 우리가 쓸 것만 골라서 새 객체로 만듭니다.
// 매개변수 자리의 { id, name, ... } 는 구조분해: 객체에서 필요한 값만 바로 꺼내 쓰는 문법
// (html_url 은 우리 코드에서 url 이라는 이름으로 바꿔 담습니다)
const toRepo = ({ id, name, description, html_url, language, stargazers_count, updated_at }) => ({
  id,
  name,
  description,
  url: html_url,
  language,
  stars: stargazers_count,
  updated: formatDate(updated_at),
});

// 저장소 하나를 HTML 카드 글자로 만들어 돌려줍니다.
// 백틱(`)으로 감싼 글자를 "템플릿 리터럴"이라고 해요: ${값} 자리에 변수 값이 들어갑니다.
// 안쪽의 ${조건 ? A : B} 로 "언어 정보가 있으면 보여 주고, 없으면 '언어 정보 없음'"을 처리합니다.
// (description || '설명이 없습니다.') = description이 비어 있으면 오른쪽 글자를 대신 사용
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

// 화면 갱신(render): state.repos.status 값에 따라 보여 줄 화면을 고릅니다.
const renderRepos = () => {
  const box = $('#projects-content');
  const { status, items, message } = state.repos; // 구조분해로 한 번에 꺼냄

  // switch: status 값이 case 중 무엇과 같은지 보고 해당 줄부터 실행. break로 빠져나옵니다.
  switch (status) {
    case 'loading': // 불러오는 중: 스피너와 "로딩 중..."
      box.innerHTML = `
        <div class="status-box">
          <div class="spinner" role="status" aria-label="로딩 중"></div>
          <p>로딩 중...</p>
        </div>`;
      break;

    case 'error': // 실패: 안내 문구 + "다시 시도" 버튼 (data-action="retry" 는 아래 initProjects에서 사용)
      box.innerHTML = `
        <div class="status-box">
          <p class="status-title">프로젝트를 불러올 수 없습니다.</p>
          <p class="status-detail">${escapeHtml(message)}</p>
          <button type="button" class="btn btn-ghost" data-action="retry">다시 시도</button>
        </div>`;
      break;

    case 'empty': // 성공했지만 저장소가 하나도 없음
      box.innerHTML = `
        <div class="status-box">
          <p class="status-title">표시할 프로젝트가 없습니다.</p>
        </div>`;
      break;

    case 'success': // 성공: items(배열)의 각 저장소를 map으로 카드 글자로 바꾸고, join('')으로 하나로 이어 붙임
      box.innerHTML = `<div class="projects-grid">${items.map(repoCard).join('')}</div>`;
      observeReveals(box); // 새로 만든 카드도 "스르륵 나타나기" 대상으로 등록
      break;

    default: // 그 외(idle): 아무것도 안 보여 줌
      box.innerHTML = '';
  }
};

// repos 상태의 "일부만" 바꾸고 화면을 갱신하는 함수
// { ...state.repos, ...patch }: 기존 값을 펼친 뒤 patch의 값으로 덮어씀 (전개 구문)
const setRepos = (patch) => {
  state.repos = { ...state.repos, ...patch };
  renderRepos();
};

// GitHub에서 저장소 목록을 가져오는 함수
// async = 이 함수 안에서 await 를 쓸 수 있음.  await = "응답이 올 때까지 기다렸다가 다음 줄 실행"
const loadRepos = async () => {
  setRepos({ status: 'loading', message: '' }); // 먼저 "로딩 중" 화면

  // 흐름 요약: [성공] 요청 → 응답 확인 → 변환 → success/empty  /  [실패] 어느 단계에서든 throw·에러 → catch → error 화면
  try {
    const url = `https://api.github.com/users/${CONFIG.githubUser}/repos?sort=updated&per_page=30`;
    const response = await fetch(url, { headers: { Accept: 'application/vnd.github+json' } }); // 인터넷으로 요청

    // 요청 한도 초과(403/429): 로그인 없이는 시간당 60회까지만 가능
    if (response.status === 403 || response.status === 429) {
      throw new Error('GitHub API 요청 한도(시간당 60회)를 넘었습니다. 잠시 후 다시 시도해 주세요.'); // 에러를 일부러 발생 → 아래 catch로 이동
    }
    if (!response.ok) { // 그 밖의 오류 (404, 500 등)
      throw new Error(`서버 응답 오류가 발생했습니다. (HTTP ${response.status})`);
    }

    const data = await response.json();  // 받은 글자를 JavaScript 배열로 변환
    // filter → map 순서: 먼저 "보여 줄 저장소"만 골라낸 뒤(filter), 카드용 데이터로 바꿉니다(map).
    // filter((repo) => 조건): 조건이 true인 요소만 남긴 새 배열을 돌려줍니다.
    // 다른 사람 저장소를 복제(fork)한 것은 내 프로젝트가 아니므로 제외합니다. (fork 값이 없으면 !undefined = true → 포함)
    const items = data
      .filter((repo) => !repo.fork)
      .map(toRepo);                      // 남은 저장소마다 toRepo를 적용해 필요한 값만 남긴 새 배열
    setRepos({ status: items.length ? 'success' : 'empty', items }); // 0개면 empty, 있으면 success
  } catch (error) {
    // 네트워크가 끊기면 fetch가 TypeError를 던집니다. 그 경우만 다른 안내 문구를 씁니다.
    const isNetwork = error instanceof TypeError;
    setRepos({
      status: 'error',
      items: [],
      message: isNetwork ? '네트워크 연결을 확인해 주세요.' : error.message,
    });
  }
};

const initProjects = () => {
  // 이벤트 위임: "다시 시도" 버튼은 JS가 나중에 만드는 요소라서 처음엔 존재하지 않습니다.
  // 그래서 버튼 대신 "항상 있는 바깥 상자"에 클릭 감시를 걸어 두고, 클릭된 곳이 retry 버튼인지 확인합니다.
  // (HTML 문자열에 onclick="loadRepos()"를 직접 넣는 방식은 쓰지 않습니다 → addEventListener로 한 곳에서 관리)
  $('#projects-content').addEventListener('click', (event) => {
    if (event.target.closest('[data-action="retry"]')) loadRepos();
  });
  loadRepos(); // 페이지가 열리면 바로 저장소를 불러옵니다.
};

/* =========================================================
   7) 문의 폼 유효성 검사
      이벤트: submit / input → 상태: form.errors → 화면: 에러 메시지 표시
   ========================================================= */
// 정규식(정규표현식): 글자 모양을 검사하는 규칙. "글자@글자.글자" 형태인지 확인합니다.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// 필드마다 "검사 함수"를 하나씩 둡니다. 문제가 없으면 '' (빈 글자), 문제가 있으면 안내 문구를 돌려줍니다.
// trim() = 앞뒤 공백 제거 (공백만 입력한 경우도 "빈 값"으로 취급하려고)
const validators = {
  name: (value) => (value.trim() ? '' : '이름을 입력해 주세요.'),
  email: (value) => {
    const email = value.trim();
    if (!email) return '이메일을 입력해 주세요.';
    return EMAIL_PATTERN.test(email) ? '' : '올바른 이메일 형식이 아닙니다. (예: name@example.com)';
  },
  message: (value) => (value.trim() ? '' : '메시지를 입력해 주세요.'),
};

// 화면 갱신(render): state.form 값대로 에러 메시지와 성공 메시지를 보여 주거나 숨깁니다.
const renderForm = () => {
  const { errors, sent } = state.form;

  // Object.keys(validators) = ['name', 'email', 'message']  → 각 필드를 반복
  Object.keys(validators).forEach((field) => {
    const input = $(`#${field}`);            // 예: #name 입력칸
    const errorBox = $(`#${field}-error`);   // 예: #name-error 에러 문구 칸
    const error = errors[field] || '';       // 에러가 없으면 빈 글자

    input.classList.toggle('invalid', Boolean(error));  // 에러가 있으면 빨간 테두리 클래스
    input.setAttribute('aria-invalid', String(Boolean(error)));
    errorBox.textContent = error;
    errorBox.hidden = !error;                // 에러가 없으면 칸 자체를 숨김
  });

  $('#form-success').hidden = !sent;         // 성공했을 때만 성공 메시지 보이기
};

// 폼 전체를 검사해서 { name: '...', email: '...', message: '...' } 모양의 결과를 돌려줍니다.
const validateAll = (form) => {
  const data = Object.fromEntries(new FormData(form)); // 입력값들을 { name: '..', email: '..', ... } 객체로
  return Object.fromEntries(
    Object.entries(validators).map(([field, validate]) => [field, validate(data[field] ?? '')])
    // ?? '' : 값이 없으면 빈 글자로 대신 (null 합병 연산자)
  );
};

const initForm = () => {
  const form = $('#contact-form');

  // 제출(submit) 이벤트: Send 버튼을 눌렀을 때
  form.addEventListener('submit', (event) => {
    event.preventDefault(); // 기본 동작(페이지 새로고침 + 서버로 전송)을 막습니다.

    const errors = validateAll(form);
    const hasError = Object.values(errors).some(Boolean); // 에러 글자가 하나라도 있으면 true
    state.form = { errors, attempted: true, sent: !hasError }; // 상태 변경
    renderForm();                                              // 화면 갱신

    if (hasError) {
      $('.invalid', form)?.focus(); // 첫 번째 에러 칸으로 커서 이동. ?. = "없으면 그냥 넘어감"
    } else {
      form.reset();                 // 입력칸 비우기
      state.form.errors = {};
      renderForm();
    }
  });

  // 입력(input) 이벤트: 글자를 입력할 때마다 실행
  // 한 번 제출을 시도한 뒤에는, 입력하는 즉시 그 칸만 다시 검사해서 에러를 바로 지워 줍니다.
  form.addEventListener('input', ({ target }) => {
    const { name, value } = target; // 입력한 칸의 name 속성값과 입력된 글자
    if (!(name in validators)) return; // 검사 대상이 아닌 칸이면 무시

    state.form.sent = false; // 새로 입력을 시작했으니 이전 성공 메시지는 숨김
    if (state.form.attempted) {
      state.form.errors = { ...state.form.errors, [name]: validators[name](value) };
      // [name]: 대괄호 = "name 변수에 든 글자를 키로 사용" (예: 'email')
    }
    renderForm();
  });
};

/* =========================================================
   시작 — 여기서부터 프로그램이 실행됩니다.
   위에서 만든 "준비 함수(init...)"들을 순서대로 한 번씩 호출합니다.
   ========================================================= */
const init = () => {
  // <html class="js"> 를 붙여 "JS가 동작 중"이라고 CSS에 알립니다.
  // (CSS는 .js 가 있을 때만 .reveal 요소를 숨겨 둡니다 → JS가 꺼져 있어도 내용은 보이게 하려는 안전장치)
  document.documentElement.classList.add('js');
  initTheme();         // 1) 다크 모드
  initMenu();          // 2) 햄버거 메뉴
  initSmoothScroll();  // 3) 부드러운 스크롤
  initScrollEffects(); // 3) 스크롤 탑 버튼 / 네비게이션 색
  initReveal();        // 4) 스크롤 등장 애니메이션
  initTyping();        // 5) 타이핑 효과
  initProjects();      // 6) GitHub API
  initForm();          // 7) 문의 폼
};

init(); // ← 실제 시작 버튼! 이 줄이 없으면 위의 함수들은 정의만 되고 실행되지 않습니다.
