# 김종민 포트폴리오 · 시안 B "플랜트 야경 시네마틱"

> 밤에도 멈추지 않는 석유화학 플랜트의 불빛을 콘셉트로 다시 만든 자기소개 웹사이트입니다.
> 외부 라이브러리 없이 **순수 HTML · CSS · JavaScript** 로 만들었습니다. (Google Fonts만 사용)

- **코디세이 AI올인원 · 미션 1-1** "나를 소개하는 웹페이지 처음부터 만들기"
- **배포 URL**: (배포 후 기입 예정) `https://kimjonmin.github.io/저장소이름/`
- **GitHub 저장소**: (업로드 후 기입 예정)

---

## 스크린샷

| 데스크톱 (라이트 · 새벽) | 모바일 | 다크 모드 (야경) |
|---|---|---|
| ![데스크톱 화면](images/screenshots/desktop.png) | ![모바일 화면](images/screenshots/mobile.png) | ![다크 모드 화면](images/screenshots/dark.png) |

---

## 사용 기술

| 구분 | 내용 |
|---|---|
| HTML5 | 시맨틱 태그(`header` `nav` `main` `section` `article` `footer`), 앵커 링크, SVG 아이콘 모음(`<symbol>` + `<use>`), 접근성(`alt`, `label for`, `aria-*`) |
| CSS3 | CSS 변수(`:root`), 다크 테마(`[data-theme="dark"]`), Flexbox(네비게이션), Grid(`auto-fit` + `minmax`), 모바일 퍼스트 반응형, `@keyframes` 애니메이션 |
| JavaScript (ES6+) | `const`/`let`, 화살표 함수, 템플릿 리터럴, 구조분해 할당, `map`/`filter`/`forEach`/`reduce`, `fetch` + `async/await`, `try/catch` |
| Web API | Canvas 2D, `requestAnimationFrame`, `IntersectionObserver`, `MutationObserver`, `localStorage`, `matchMedia` |
| 외부 리소스 | Google Fonts (Gothic A1, IBM Plex Sans KR, Chakra Petch, IBM Plex Mono) |

## 연출 포인트

| 섹션 | 연출 | 쓰인 기술 |
|---|---|---|
| Hero | 캔버스에 그린 플랜트 야경: 별, 3겹 실루엣, 반짝이는 설비 불빛, 깜빡이는 항공장애등, 일렁이는 플레어 불꽃, 배관을 흐르는 빛, 피어오르는 증기 | `<canvas>`, `requestAnimationFrame`, 파티클 |
| Hero | 스크롤하면 먼 설비는 느리게, 가까운 설비는 빠르게 움직이고(패럴랙스) 마우스를 따라 장면이 살짝 기울어짐 | scroll / pointermove 이벤트 |
| 전체 | 왼쪽 세로 배관에 스크롤한 만큼 빛(유체)이 차오르는 진행 표시, 섹션 이름은 P&ID 태그(V-101, E-201 …) | `scrollY`, `offsetTop` |
| About | 숫자 카운터(20·3·1), 빛이 흐르는 공정 흐름형 타임라인, 회전하는 빛의 링 | IntersectionObserver, CSS 애니메이션 |
| Skills | 압력 게이지 바늘이 숙련도까지 돌아감 | SVG + CSS 변수(`--level`) |
| Projects | 중앙제어실(DCS) 모니터: STANDBY → LOADING → ONLINE / ALARM / NO DATA | GitHub API, `fetch` + `async/await` |
| Contact | 신호 송신 패널 형태의 폼, 오류 시 빨간 테두리와 흔들림 | 정규식, `preventDefault` |
| 테마 | 다크 = 플랜트 야경(기본), 라이트 = 해 뜨는 새벽 플랜트 | `data-theme`, `localStorage` |

## 상태 관리 흐름: 이벤트 → 상태 변경 → 화면 업데이트

| 이벤트 | 상태 변경 | 화면 업데이트 |
|---|---|---|
| 다크 모드 버튼 클릭 | `state.theme` dark ↔ light | `<html data-theme>` 변경 → 전체 색 + 캔버스 하늘이 밤/새벽으로 |
| 페이지 로드 (API 호출) | `state.projects.status` loading → success / error / empty | 모니터 표시등 + Projects 영역 |
| 폼 입력 · 제출 | 입력칸별 오류 여부 | 오류 문구 표시 / 숨김 |
| 햄버거 버튼 클릭 | `state.menuOpen` true ↔ false | 모바일 메뉴 펼침 / 접힘 |
| 언어 필터 클릭 | `state.projects.filter` | 해당 언어 카드만 표시 |
| 스크롤 | 현재 섹션 · 진행률 | 네비 배경, 맨 위로 버튼, 왼쪽 배관 빛, 패럴랙스 |

## 미션 요구사항 체크

- [x] 시맨틱 태그, Hero/About/Skills/Projects/Contact/Footer
- [x] 모바일 퍼스트 반응형 (768px / 1024px), 햄버거 메뉴
- [x] 부드러운 스크롤, 네비 배경 변경(60px), 맨 위로 버튼(300px)
- [x] IntersectionObserver (threshold 0.2)
- [x] 다크 모드 + localStorage 저장
- [x] 폼 유효성 검사 (필수값·이메일 형식·입력칸 아래 오류 문구)
- [x] GitHub API: 로딩 / 성공 / 에러(다시 시도, 403 안내) / 빈 상태, try/catch
- [x] 보너스: 언어 필터, 움직임 줄이기(prefers-reduced-motion) 배려
- [x] 접근성: 키보드로 메뉴 열기·이동, Esc로 메뉴 닫기, 모든 이미지 `alt`, 입력칸 `label for`

## 폴더 구조

```
portfolio_v3_plant/
├── index.html      페이지 뼈대 (아이콘은 SVG sprite로 직접 포함)
├── css/style.css   야경 색상·레이아웃·애니메이션
├── js/scene.js     Hero 플랜트 야경 캔버스 애니메이션
├── js/main.js      메뉴·스크롤·다크모드·폼·GitHub API 기능
└── images/
    ├── profile.svg     일러스트 프로필
    └── screenshots/    README용 스크린샷 3종
```

## 실행 방법
VS Code로 폴더를 열고 `index.html`에서 **Open with Live Server**를 실행합니다.

© 2026 김종민
