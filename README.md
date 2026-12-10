# 김종민 포트폴리오 · Engineer × AI

> 20년 동안 압력용기를 설계한 엔지니어가, 같은 정밀함으로 AI와 웹을 배우며 만든 자기소개 웹사이트입니다.
> 외부 라이브러리 없이 **순수 HTML · CSS · JavaScript** 로 만들었습니다.

- **배포 URL**: (배포 후 기입 예정) `https://kimjonmin.github.io/저장소이름/`
- **코디세이 AI올인원 · 미션 1-1** "나를 소개하는 웹페이지 처음부터 만들기"

---

## 스크린샷

| 데스크톱 | 모바일 | 다크 모드 |
|---|---|---|
| ![데스크톱 화면](images/screenshots/desktop.png) | ![모바일 화면](images/screenshots/mobile.png) | ![다크 모드 화면](images/screenshots/dark.png) |

---

## 디자인 콘셉트: 설계 도면 (Blueprint)

- 모눈종이 배경, 도면번호(`DWG. NO.`), 섹션 번호(01~04)로 **설계 도면처럼** 구성
- 메인 색상은 청사진 남색, 포인트 색상은 안전모 주황
- 다크 모드는 파란 청사진 느낌으로 도면 이미지 색까지 반전

---

## 사용 기술

| 구분 | 내용 |
|---|---|
| HTML5 | 시맨틱 태그(`header` `nav` `main` `section` `article` `footer`), 앵커 링크, 접근성(`alt`, `label for`, `aria-*`) |
| CSS3 | CSS 변수(`:root`), 다크 테마(`[data-theme="dark"]`), Flexbox(네비게이션), Grid(`auto-fit` + `minmax`), 모바일 퍼스트 반응형 |
| JavaScript (ES6+) | `const`/`let`, 화살표 함수, 템플릿 리터럴, 구조분해 할당, `map`/`filter`/`forEach`, `fetch` + `async/await`, `try/catch` |
| Web API | DOM 조작, `addEventListener`, `localStorage`, `IntersectionObserver`, `matchMedia` |
| 외부 리소스 | Google Fonts(Noto Sans KR, JetBrains Mono), Font Awesome 아이콘 (미션 허용 항목) |
| 개발 환경 | VS Code + Live Server, 최신 Chrome |

---

## 주요 기능

### 1. 반응형 레이아웃 (모바일 퍼스트)
| 화면 | 기준 | 변화 |
|---|---|---|
| 모바일 | 기본 | 카드 1열, 메뉴 숨김 + 햄버거 버튼 |
| 태블릿 | `768px` 이상 | 스킬 카드 2열, 프로필 사진과 소개글 나란히 |
| 데스크톱 | `1024px` 이상 | 스킬 카드 4열, 메뉴 가로 배치, 햄버거 숨김 |

### 2. 인터랙션
- **햄버거 메뉴**: `classList.toggle('active')`로 열기/닫기, 메뉴를 누르면 자동으로 닫힘
- **부드러운 스크롤**: 메뉴 클릭 시 `scrollIntoView({ behavior: 'smooth' })`
- **네비게이션 스타일 변경**: 스크롤 **60px** 이상에서 배경색과 그림자 표시
- **맨 위로 버튼**: 스크롤 **300px** 이상에서 표시, 클릭 시 맨 위로 이동
- **스크롤 애니메이션**: Intersection Observer, 임계값(threshold) **0.2** (섹션이 20% 보이면 등장)
- **다크 모드**: 토글 버튼으로 전환, `localStorage`에 저장해 새로고침 후에도 유지

### 3. 문의 폼 유효성 검사
- 이름 · 이메일 · 메시지 **필수값 검사** (빈 칸 제출 불가)
- **이메일 형식 검사** (정규식)
- 오류 메시지를 **입력칸 바로 아래**에 표시, 입력을 고치면 즉시 사라짐
- 제출 시 `event.preventDefault()`로 새로고침을 막고 성공 메시지 표시

### 4. GitHub API 연동
- `https://api.github.com/users/KimJonMin/repos` 를 `fetch` + `async/await`로 호출
- 받아 온 저장소를 `map()`으로 카드 HTML로 변환해 Projects 섹션에 렌더링

| 상태 | 화면 |
|---|---|
| 로딩 | 스피너 + "프로젝트를 불러오는 중..." |
| 성공 | 저장소 카드 목록 (이름, 설명, 언어, 별 수, 수정일) |
| 에러 | "프로젝트를 불러올 수 없습니다" + **[다시 시도]** 버튼 |
| 빈 상태 | "표시할 프로젝트가 없습니다" |

- 비로그인 호출은 **시간당 60회 제한**이 있어, 초과 시(403 응답) 안내 메시지와 함께 에러 상태로 표시합니다.

---

## 상태 관리 흐름: 이벤트 → 상태 변경 → 화면 업데이트

모든 기능은 `state` 객체의 값을 바꾼 뒤, render 함수가 그 값에 맞게 화면을 다시 그리는 구조입니다.

| 이벤트 | 상태 변경 | 화면 업데이트 |
|---|---|---|
| 다크 모드 버튼 클릭 | `state.theme` light ↔ dark | `<html data-theme>` 변경 → 전체 색상 변경 |
| 페이지 로드 (API 호출) | `state.projects.status` loading → success / error / empty | Projects 영역 렌더링 변경 |
| 폼 입력 · 제출 | 입력칸별 오류 여부 | 오류 메시지 표시 / 숨김 |
| 햄버거 버튼 클릭 | `state.menuOpen` true ↔ false | 모바일 메뉴 펼침 / 접힘 |
| 언어 필터 클릭 | `state.projects.filter` | 해당 언어 카드만 표시 |

---

## 보너스 과제

- [x] **프로젝트 필터링**: 언어별 필터 버튼 (`array.filter()`)
- [x] **시스템 다크 모드 감지**: 저장된 설정이 없으면 `prefers-color-scheme`을 따름
- [ ] 타이핑 효과
- [ ] 폼 실제 전송 (Formspree / EmailJS)

---

## 폴더 구조

```
portfolio/
├── index.html          메인 페이지
├── css/
│   └── style.css       스타일시트
├── js/
│   └── main.js         기능 스크립트
├── images/
│   ├── profile.svg     일러스트 프로필
│   ├── hero-vessel.svg 압력용기 도면 일러스트
│   └── screenshots/    README용 스크린샷
└── README.md
```

## 실행 방법

1. 이 저장소를 내려받습니다.
2. VS Code로 폴더를 열고 `index.html`에서 **Open with Live Server**를 실행합니다.

---

© 2026 김종민
