# ZIP Manager

> Claude AI에서 다운로드한 코드 ZIP 파일을 빠르고 편리하게 풀기 위한 Windows 전용 압축 관리 앱

![version](https://img.shields.io/badge/version-2.0.0-8b5cf6) ![platform](https://img.shields.io/badge/platform-Windows-blue) ![license](https://img.shields.io/badge/license-MIT-green)

## ✨ 주요 기능

| 기능 | 설명 |
|---|---|
| 🖱 **원클릭 해제** | 마지막 사용 폴더로 즉시 압축 해제 (`Ctrl+Shift+E`) |
| 📁 **최상위 폴더 자동 무시** | `project/src/...` → `대상폴더/src/...` 로 풀기 |
| 🔔 **다운로드 폴더 감시** | 새 ZIP이 떨어지면 배너 알림 + 빠른 해제 버튼 |
| 🖱 **탐색기 우클릭 메뉴** | "여기에 풀기 / 폴더에 풀기 / ZIP Manager로 열기" |
| 🔕 **시스템 트레이** | 창을 닫아도 백그라운드에서 감시 지속 |
| 🎯 **드래그앤드롭** | 앱 창에 ZIP 파일을 놓아 바로 열기 |

## 📦 설치

### 빌드된 설치 파일 사용
1. [Releases](#) 에서 `ZIP Manager Setup 2.0.0.exe` 다운로드
2. 실행 → 설치 경로 선택 → 설치 진행
3. 바탕화면/시작 메뉴 바로가기로 실행

### 소스에서 직접 빌드
```bash
# 1. 저장소 클론
git clone <repo-url>
cd zip-manager

# 2. 의존성 설치
npm install

# 3. 아이콘 생성 (선택 — 없어도 기본 실행은 가능)
npm install --save-dev sharp png-to-ico
npm run icons

# 4. 개발 모드 실행
npm start

# 5. 설치 파일 빌드
npm run build
# → dist/ZIP Manager Setup 2.0.0.exe
```

## ⌨ 단축키

| 단축키 | 동작 |
|---|---|
| `Ctrl+O` | ZIP 파일 열기 |
| `Ctrl+Shift+E` | 빠른 해제 (마지막 폴더) |
| `Esc` | 모달/배너 닫기 → 파일 닫기 |

## 🖱 탐색기 컨텍스트 메뉴

설치 후 ZIP 파일을 우클릭하면 다음 메뉴가 나타납니다.

| 메뉴 | 결과 |
|---|---|
| **ZIP Manager로 열기** | 앱에서 파일 내용 탐색 |
| **여기에 풀기 (ZIP Manager)** | 현재 폴더에 바로 해제 (최상위 폴더 무시) |
| **폴더에 풀기 (ZIP Manager)** | `파일명/` 폴더를 만들어 그 안에 해제 |

예시 — `D:\Downloads\project-v1.0.zip` 에서 "여기에 풀기":
```
D:\Downloads\
├── project-v1.0.zip
├── src/            ← 바로 해제 (루트 폴더 무시)
├── package.json
└── README.md
```

## ⚙ 설정

톱니바퀴(⚙) 아이콘을 클릭하거나 트레이 메뉴에서 설정에 접근할 수 있습니다.

### 일반
- **해제 후 폴더 열기**: 압축 해제가 끝나면 탐색기로 결과 폴더를 엽니다
- **덮어쓰기 옵션**: `확인 후 / 항상 / 안 함`
- **해제 후 원본 ZIP 삭제**: 성공 시 원본을 휴지통으로 이동

### 폴더 감시
- **다운로드 폴더 감시**: Windows 다운로드 폴더를 실시간 모니터링
- **자동 압축 해제**: 새 ZIP 감지 시 마지막 해제 위치로 자동 해제
- **추가 감시 폴더**: 커스텀 폴더를 여러 개 추가 가능

### 트레이
- **트레이로 최소화**: X 버튼으로 앱이 종료되지 않고 트레이로 숨기기
- **시작 시 트레이로 시작**: 로그인 시 백그라운드로 실행
- **알림 표시**: 감지/해제 완료 시 Windows 토스트 알림

## 🎨 디자인

- 다크 테마 (VS Code 스타일 + 정제된 타이포)
- 보라 악센트 (`#8b5cf6`)
- 커스텀 타이틀바 (Frameless Electron)

## 🛠 기술 스택

| 레이어 | 기술 |
|---|---|
| 프레임워크 | Electron 28 |
| 런타임 | Node.js 18+ |
| ZIP 처리 | [adm-zip](https://www.npmjs.com/package/adm-zip) |
| 파일 감시 | [chokidar](https://www.npmjs.com/package/chokidar) |
| 설정 저장 | [electron-store](https://www.npmjs.com/package/electron-store) |
| UI | Vanilla HTML/CSS/JS |
| 빌드 | electron-builder + NSIS |

## 📂 설정 저장 위치

```
%APPDATA%\zip-manager\config.json
```

## 🔒 보안

- `contextIsolation: true` — 렌더러와 메인 프로세스 격리
- `nodeIntegration: false` — 렌더러에서 Node.js 직접 접근 차단
- CSP (Content Security Policy) 적용
- Zip Slip 공격 방어 (경로 탈출 검증)

## 🗺 향후 계획 (v3.0)

- 7Z / TAR / RAR 포맷 지원
- 선택적 파일 해제
- 압축 파일 생성
- 암호화된 ZIP 지원
- 다국어 (영어)

## 📜 라이선스

MIT

---

## 🔧 빌드 트러블슈팅

### `winCodeSign` 심볼릭 링크 오류

```
ERROR: Cannot create symbolic link : 클라이언트에 필요한 권한이 가지고 있지 않습니다.
: darwin/10.12/lib/libcrypto.dylib
```

**원인**: electron-builder가 내려받는 `winCodeSign-2.6.0.7z` 안에 macOS용 심볼릭 링크가 포함되어 있어, 기본 권한의 Windows 사용자는 압축 해제가 실패합니다.

**해결 (택 1)**:

1. **`npm run prepare-build`** — 포함된 prebuild 스크립트가 darwin 폴더를 제외하고 미리 추출해 둡니다. `npm run build`를 실행하면 자동으로 먼저 실행됩니다.
2. **Windows 개발자 모드 활성화** — 설정 → 업데이트 및 보안 → 개발자용 → 개발자 모드 ON (관리자 권한 없이 심볼릭 링크 생성 가능)
3. **PowerShell/cmd를 관리자로 실행** 후 `npm run build`

> 프록시/방화벽 환경이라 다운로드가 안 되면:
> `winCodeSign-2.6.0.7z`를 수동으로 받아서
> `%LOCALAPPDATA%\electron-builder\Cache\winCodeSign\winCodeSign-2.6.0.7z`
> 에 배치한 뒤 `npm run prepare-build` 실행.

---

> 🐛 버그/요청: Issue 등록 환영
