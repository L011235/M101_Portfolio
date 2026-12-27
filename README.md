# John Doe | 나를 소개하는 웹페이지

순수 HTML / CSS / JavaScript만으로 만든 반응형 포트폴리오 웹사이트입니다. (미션0101 · 나를 소개하는 웹페이지 처음부터 만들기)

- 배포 URL: `https://l011235.github.io/M101_Portfolio/`
- GitHub: https://github.com/L011235

## 스크린샷

| 구분 | 스크린샷 |
|---|:---:|
| 데스크톱 | <img src="screenshots/desktop.png" width="500" alt="데스크톱 화면"> |
| 모바일 | <img src="screenshots/mobile.png" width="200" alt="모바일 화면"> |
| 다크 모드 | <img src="screenshots/dark.png" width="500" alt="다크 모드 화면"> |

## 사용 기술

- HTML5 (시맨틱 태그: `header`, `nav`, `main`, `section`, `article`, `footer`)
- CSS3 (CSS 변수, Flexbox, Grid, 미디어 쿼리, transition/animation)
- JavaScript ES6+ (화살표 함수, 템플릿 리터럴, 구조분해 할당, 배열 메서드 `map`/`filter`/`forEach`, `fetch` + `async/await`)
- GitHub API, GitHub Pages
- 외부 라이브러리 없음 (웹 폰트: Google Fonts의 Noto Sans KR만 사용)




## 폴더 구조

```text
.
├── index.html        # 메인 페이지
├── css/
│   └── style.css     # 스타일시트 (변수, 반응형, 다크 테마)
├── js/
│   └── main.js       # 모든 동작 (DOM, 이벤트, API, 상태)
├── images/
│   └── profile.svg   # 프로필 이미지(임시) 
├── screenShots/
│   └── dark.png   # 자기소개 웹페이지 다크모드 스크린샷
│   └── desktop.png   # 자기소개 웹페이지 desktop에서 본 웹페이지
│   └── mobile.png   # 자기소개 웹페이지 moblie에서 본 웹페이지
└── README.md

```

## 프로그램 구조

### 1. 전체 흐름

페이지가 열리면 `init()`이 각 기능을 한 번씩 준비하고, 이후에는 사용자 이벤트를 기다립니다.
이벤트가 발생하면 **상태(`state`)를 바꾸고 → 화면을 다시 그리는(render)** 순서로 동작합니다.

```mermaid
flowchart TD
    A["브라우저가 index.html 로드"] --> B["css/style.css 적용<br/>js/main.js 실행 (defer)"]
    B --> C["init()"]
    C --> D["initTheme<br/>다크/라이트 테마 결정"]
    C --> E["initMenu<br/>햄버거 메뉴"]
    C --> F["initSmoothScroll<br/>initScrollEffects"]
    C --> G["initReveal<br/>IntersectionObserver"]
    C --> H["initTyping<br/>타이핑 효과"]
    C --> I["initProjects<br/>GitHub API 호출"]
    C --> J["initForm<br/>문의 폼 검증"]
    D & E & F & G & H & I & J --> K["사용자 이벤트 대기<br/>click · scroll · input · submit"]
    K --> L["상태(state) 변경"]
    L --> M["render 함수가<br/>화면(DOM) 갱신"]
    M --> K
```

### 2. GitHub API → Projects

```mermaid
flowchart TD
    A["loadRepos() 호출<br/>(페이지 로드 / 다시 시도 클릭)"] --> B["status = loading<br/>스피너 + 로딩 중..."]
    B --> C["fetch: GitHub API 요청"]
    C -->|"네트워크 오류"| E
    C --> D{"응답 상태"}
    D -->|"403 · 429 (요청 한도)"| E["status = error<br/>안내 메시지 + 다시 시도 버튼"]
    D -->|"그 외 오류"| E
    D -->|"정상"| F["data.map(toRepo)<br/>필요한 값만 추려 변환"]
    F --> G{"저장소 개수"}
    G -->|"0개"| H["status = empty<br/>표시할 프로젝트가 없습니다."]
    G -->|"1개 이상"| I["status = success<br/>카드 목록 렌더링"]
    E -->|"다시 시도 클릭"| A
```
#### 데이터 변환 — filter + map

- 응답 데이터는 **`filter` → `map`** 순서로 처리합니다. 먼저 `filter`로 포크(fork)한 저장소를 제외해 "내 프로젝트"만 남기고, 그다음 `map`으로 카드에 필요한 값만 가진 객체로 변환합니다. 렌더링 단계에서는 `forEach` / `map(...).join('')`으로 카드를 만듭니다.


### 3. 문의 폼 검증

```mermaid
flowchart TD
    A["submit"] --> B["event.preventDefault()"]
    B --> C["validateAll(form)<br/>이름 · 이메일 · 메시지 검사"]
    C --> D{"에러가 있는가?"}
    D -->|"예"| E["state.form.errors 저장<br/>입력 필드 근처에 에러 표시<br/>첫 에러 필드로 포커스"]
    D -->|"아니오"| F["성공 메시지 표시<br/>폼 초기화"]
    E --> G["input 이벤트 (입력할 때마다)"]
    G --> H["해당 필드만 즉시 재검사"]
    H --> E
```

### 4. 다크 모드 결정

```mermaid
flowchart TD
    A["페이지 로드"] --> B{"localStorage에<br/>저장된 테마가 있는가?"}
    B -->|"있음"| C["저장된 테마 사용"]
    B -->|"없음"| D{"시스템이 다크 모드인가?<br/>prefers-color-scheme"}
    D -->|"예"| E["dark"]
    D -->|"아니오"| F["light"]
    C & E & F --> G["html의 data-theme 적용<br/>CSS 변수 교체"]
    G --> H["토글 버튼 클릭"]
    H --> I["테마 반전 + localStorage 저장"]
    I --> G
```

### 5. 파일별 역할

| 파일 | 역할 |
|---|---|
| `index.html` | 시맨틱 태그로 짠 뼈대. `header`(네비게이션) → `main`(Hero · About · Skills · Projects · Contact) → `footer` 순서 |
| `css/style.css` | `:root` 변수(색상·간격·폰트) + `[data-theme="dark"]` 변수, 모바일 퍼스트 레이아웃, 768px/1024px 미디어 쿼리 |
| `js/main.js` | 모든 동작. 아래 표 참고 |
| `images/profile.svg` | About 섹션의 프로필 이미지 |

### 6. `js/main.js` 구성

| 구역 | 주요 함수 | 하는 일 |
|---|---|---|
| 설정 · 상태 | `CONFIG`, `state` | 기준값(300px · 60px · 0.2)과 화면에 영향을 주는 모든 상태를 한곳에 모음 |
| 유틸 | `$`, `$$`, `escapeHtml` | 요소 선택 단축, API 문자열을 안전하게 HTML에 넣기 |
| 다크 모드 | `initTheme`, `setTheme`, `renderTheme` | 저장값 → 시스템 설정 순으로 테마 결정, 토글, 저장 |
| 햄버거 메뉴 | `initMenu`, `setMenu`, `renderMenu` | `state.menuOpen`에 따라 `.active` 토글, Esc로 닫기 |
| 스크롤 | `initSmoothScroll`, `onScroll` | 부드러운 이동, 네비게이션 색 변경, 스크롤 탑 버튼 표시 |
| 등장 애니메이션 | `initReveal`, `observeReveals` | 화면에 20% 이상 보이면 `.visible` 추가 (동적 카드도 관찰) |
| 타이핑 효과 | `initTyping` | 문구를 한 글자씩 쓰고 지우기 반복 (움직임 줄이기 설정이면 고정 문구) |
| GitHub API | `loadRepos`, `toRepo`, `repoCard`, `renderRepos` | `fetch` + `async/await`, 상태별 화면 렌더링, 다시 시도 |
| 문의 폼 | `validators`, `validateAll`, `renderForm`, `initForm` | 필수값·이메일 형식 검사, 에러 표시, 성공 메시지 |
| 시작 | `init` | 위 기능을 순서대로 준비 |

## 이벤트 → 상태 → 화면 + 실제 함수명 


### 이벤트 → 상태 → 화면: 기능별 함수 연결

| 기능 | ① 이벤트 (등록 함수) | ② 상태 변경 | ③ 화면 갱신 |
|---|---|---|---|
| 다크 모드 | 토글 버튼 `click` (`initTheme`) | `setTheme()` → `state.theme` | `renderTheme()` → `<html data-theme>`, `aria-pressed` |
| 햄버거 메뉴 | 버튼 `click`, `Esc` 키, 화면 폭 변경 (`initMenu`) | `setMenu()` → `state.menuOpen` | `renderMenu()` → `.active` 클래스, `aria-expanded` |
| GitHub 목록 | 페이지 로드, "다시 시도" 클릭 (`initProjects`) | `loadRepos()` → `setRepos()` → `state.repos` | `renderRepos()` → 로딩/성공/빈 상태/에러 UI |
| 문의 폼 | `submit`, `input` (`initForm`) | `validateAll()` 결과 → `state.form` | `renderForm()` → 에러·성공 문구, `.invalid` |

프로그램은 `init()`에서 시작하며, 위 `init...` 함수들이 이벤트를 등록한 뒤 사용자 행동을 기다립니다. 상태가 바뀌어도 화면은 저절로 바뀌지 않기 때문에, **상태 변경 직후 `render...()`를 호출해** 바뀐 `state` 값대로 화면을 다시 그립니다.



## 기능

| 구분 | 내용 |
|---|---|
| 반응형 | 모바일 퍼스트, 브레이크포인트 768px(태블릿) · 1024px(데스크톱) |
| 섹션 | Hero, About, Skills, Projects, Contact, Footer |
| 네비게이션 | 앵커 링크 + 부드러운 스크롤, 모바일 햄버거 메뉴(`classList.toggle`) |
| 다크 모드 | 토글 버튼, `localStorage` 저장(새로고침 후 유지), **보너스: 저장값이 없으면 시스템 설정(`prefers-color-scheme`) 감지** |
| 스크롤 효과 | 스크롤 탑 버튼, 네비게이션 배경 변경, `IntersectionObserver` 등장 애니메이션 |
| GitHub API | `https://api.github.com/users/L011235/repos` → 카드 렌더링, 로딩/성공/에러(+재시도)/빈 상태 UI |
| 폼 UX | 필수값·이메일 형식 검사, 입력 필드 근처 에러 메시지, `preventDefault()` 후 성공 메시지 |
| 보너스 | **Hero 타이핑 효과**(커서 깜빡임 포함, 움직임 줄이기 설정 시 고정 문구) |



### 기준값 (자유 변경 가능 항목)

`js/main.js` 맨 위 `CONFIG`에서 바꿀 수 있습니다.

| 항목 | 값 |
|---|---|
| 스크롤 탑 버튼 표시 | 스크롤 **300px** 이상 |
| 네비게이션 배경 변경 | 스크롤 **60px** 이상 |
| IntersectionObserver `threshold` | **0.2** |

## 모바일 퍼스트를 쓰는 이유 (성능 중심)

### 왜 모바일 퍼스트인가?

- **가볍게 시작**: 기본 CSS는 모바일용으로 최소한만 쓰고, 큰 화면에 필요한 규칙만 `@media (min-width: 768px / 1024px)` 안에 덧붙입니다. 모바일은 조건에 맞지 않는 큰 화면용 규칙을 적용(스타일 계산)할 필요가 없어, 성능이 낮은 기기와 느린 네트워크에 유리합니다.
- **덮어쓰기 최소화**: 데스크톱 우선(`max-width`)으로 쓰면 모바일에서 "큰 화면 규칙을 적용한 뒤 다시 취소하는" 코드가 늘어납니다. 모바일 우선은 중복이 적어 CSS가 단순하게 유지됩니다.
- **브레이크포인트별 변화**: 모바일(기본) 햄버거 메뉴 · 1열 → 768px 이상 가로 메뉴 · 스킬 2열 → 1024px 이상 스킬 3열 · 제목 확대
- **viewport 설정**: `<meta name="viewport" content="width=device-width, initial-scale=1">`로 모바일에서 화면 폭을 기기 폭에 맞춥니다.


## 상태 관리 패턴 (이벤트 → 상태 변경 → 화면 갱신)

| 예시 | 이벤트 | 상태 | 화면 |
|---|---|---|---|
| 다크 모드 | 토글 클릭 / 시스템 설정 변경 | `state.theme` | `<html data-theme>` 변경 → CSS 변수 교체 |
| GitHub API | 페이지 로드 / "다시 시도" 클릭 | `state.repos.status` | 로딩 · 카드 목록 · 에러 · 빈 상태 렌더링 |
| 폼 검사 | `submit` / `input` | `state.form.errors` | 에러 메시지 표시·숨김 |
| 햄버거 메뉴 | 버튼 클릭 | `state.menuOpen` | `.active` 클래스 토글 |



### 이벤트 처리 방식: `addEventListener`

HTML에 `onclick="..."`를 쓰지 않고 `main.js`에서 `addEventListener`로 등록합니다.

1. **역할 분리**: HTML은 구조만, 동작은 JS에만 두어 유지보수가 쉽습니다.
2. **여러 동작 등록 가능**: 한 요소에 같은 이벤트를 여러 번 등록할 수 있습니다. (`onclick` 속성은 하나만 가능)
3. **옵션과 위임 사용**: `{ passive: true }` 옵션, 이벤트 위임("다시 시도" 버튼처럼 나중에 만들어지는 요소 처리)을 쓸 수 있고, `removeEventListener`로 해제도 가능합니다.
4. **보안**: 인라인 코드가 없으면 CSP 같은 보안 정책을 적용하기 쉽습니다.


##  GitHub API 상태 전환 표 

### GitHub 저장소 목록의 상태 전환 (`state.repos.status`)

| 상태 | 화면(UI) | 이 상태로 바뀌는 조건 |
|---|---|---|
| `idle` | 아무것도 표시하지 않음 | 초기값 (아직 요청 전) |
| `loading` | 스피너 + "로딩 중..." | 페이지가 열릴 때, 또는 "다시 시도" 버튼을 눌렀을 때 `loadRepos()` 시작 |
| `success` | 저장소 카드 목록 | 응답이 정상(`response.ok`)이고, `filter`(포크 제외) 후 저장소가 1개 이상 |
| `empty` | "표시할 프로젝트가 없습니다." | 응답은 정상이지만 `filter` 후 저장소가 0개 |
| `error` | 안내 문구 + **다시 시도** 버튼 | ① 요청 한도 초과(HTTP 403/429) ② 그 밖의 서버 오류(404, 500 등) ③ 네트워크 끊김(`TypeError`) |

흐름: `idle → loading → success | empty | error`, 에러에서 "다시 시도"를 누르면 다시 `loading`부터 시작합니다. 성공 시에는 `response.json()`으로 변환 → `filter`(포크 제외) → `map(toRepo)` → `setRepos()`로 상태 반영 → `renderRepos()`가 `repoCard`로 카드를 그립니다.

### 스크롤·메뉴 인터랙션 (한곳에 정리)

| 기능 | 동작 | 구현 |
|---|---|---|
| 모바일 햄버거 메뉴 | 768px 미만에서 버튼을 누르면 메뉴가 펼쳐지고 ☰가 X로 바뀜. 버튼 재클릭 / `Esc` / 메뉴 링크 클릭 / 화면이 768px 이상으로 커지면 닫힘 | `initMenu()` + `state.menuOpen` + CSS `.nav-menu.active` |
| 부드러운 스크롤 | 메뉴 링크(`#about` 등)를 누르면 해당 섹션으로 부드럽게 이동 (움직임 줄이기 설정이면 즉시 이동) | `initSmoothScroll()` |
| 네비게이션 배경 변경 | 스크롤이 60px을 넘으면 헤더 배경이 진해짐 | `onScroll()` → `.scrolled` 클래스 |
| 맨 위로 버튼 | 스크롤이 300px을 넘으면 나타나고, 누르면 맨 위로 이동 | `initScrollEffects()` → `.show` 클래스 |
| 스크롤 등장 애니메이션 | 요소가 20% 이상 보이면 아래에서 스르륵 나타남 (한 번만) | `initReveal()` — `IntersectionObserver` + CSS `.reveal` / `.visible` |




## 로컬 실행

1. VS Code로 폴더를 열고 **Live Server** 확장을 설치합니다.
2. `index.html`에서 우클릭 → **Open with Live Server**
3. 최신 Chrome에서 확인합니다.

## GitHub Pages 배포

1. GitHub에서 새 저장소를 만들고 이 폴더의 파일을 올립니다. (`index.html`이 저장소 최상위에 있어야 합니다)
2. 저장소 **Settings → Pages**
3. **Build and deployment → Source: Deploy from a branch**, Branch: `main` / `/ (root)` → **Save**
4. 잠시 뒤 표시되는 URL(`https://l011235.github.io/<저장소이름>/`)을 위의 **배포 URL**에 적습니다.

## 주의사항

- 로그인 없이 GitHub API를 호출하면 **시간당 60회** 제한이 있습니다. 짧은 시간에 새로고침을 반복하면 403이 발생하며, 이때는 에러 상태 UI와 "다시 시도" 버튼이 표시됩니다.
- 문의 폼은 실제 메일을 보내지 않고 화면에서 검증 후 성공 메시지만 보여 줍니다. (메일 전송은 보너스 범위에서 제외)
