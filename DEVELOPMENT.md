# ZIP Manager 개발 기획서

> **버전**: 2.0.0  
> **최종 수정일**: 2024년 12월  
> **플랫폼**: Windows (Electron)

---

## 1. 프로젝트 개요

### 1.1 프로젝트 목적

Claude AI에서 다운로드한 코드 ZIP 파일을 빠르고 편리하게 압축 해제하기 위한 전용 압축 관리 앱 개발

### 1.2 핵심 목표

- **원클릭 압축 해제**: 지정된 폴더로 즉시 압축 해제
- **최상위 폴더 자동 무시**: 불필요한 중첩 폴더 제거
- **탐색기 통합**: 우클릭 메뉴에서 바로 압축 해제
- **백그라운드 감시**: 다운로드 폴더 실시간 모니터링

### 1.3 대상 사용자

- 개발자 (특히 AI 도구에서 코드를 자주 다운로드하는 사용자)
- 반복적인 압축 해제 작업이 필요한 사용자

---

## 2. 기술 스택

### 2.1 핵심 기술

| 기술 | 버전 | 용도 |
|------|------|------|
| **Electron** | 28.x | 크로스 플랫폼 데스크톱 앱 프레임워크 |
| **Node.js** | 18.x+ | 런타임 환경 |
| **adm-zip** | 0.5.10 | ZIP 파일 읽기/쓰기/압축 해제 |
| **chokidar** | 3.5.3 | 파일 시스템 감시 |
| **electron-store** | 8.1.0 | 설정 데이터 영구 저장 |
| **electron-builder** | 24.9.1 | 앱 빌드 및 패키징 |

### 2.2 프론트엔드

- **HTML5 / CSS3**: UI 마크업 및 스타일링
- **Vanilla JavaScript**: 렌더러 프로세스 로직
- **다크 테마**: VS Code 스타일 UI

### 2.3 빌드 도구

- **NSIS**: Windows 설치 프로그램 생성
- **커스텀 스크립트**: 레지스트리 등록 (컨텍스트 메뉴)

---

## 3. 프로젝트 구조

```
zip-manager/
├── main.js                 # 메인 프로세스 (Electron)
├── preload.js              # 프리로드 스크립트 (IPC 브릿지)
├── package.json            # 프로젝트 설정 및 의존성
├── installer.nsh           # NSIS 설치 스크립트 (컨텍스트 메뉴)
├── generate-icons.js       # 아이콘 생성 스크립트
│
├── src/
│   ├── index.html          # 메인 UI
│   ├── styles.css          # 스타일시트 (다크 테마)
│   └── renderer.js         # 렌더러 프로세스 로직
│
├── assets/
│   ├── icon.png            # 앱 아이콘 (256x256)
│   ├── icon.ico            # Windows 아이콘
│   ├── icon-48.png         # 중간 아이콘
│   ├── icon-16.png         # 작은 아이콘
│   ├── icon.svg            # 벡터 원본
│   └── tray-icon.png       # 시스템 트레이 아이콘 (32x32)
│
├── README.md               # 사용자 가이드
├── DEVELOPMENT.md          # 개발 기획서 (본 문서)
└── .gitignore              # Git 제외 파일
```

---

## 4. 주요 기능

### 4.1 기본 기능

#### 4.1.1 ZIP 파일 열기
- **파일 대화상자**: Ctrl+O 또는 버튼 클릭
- **드래그 앤 드롭**: 앱 창에 ZIP 파일 드롭
- **파일 연결**: ZIP 파일 더블클릭으로 앱 실행
- **명령줄 인자**: `zipmanager.exe "파일경로.zip"`

#### 4.1.2 압축 파일 정보 표시
- 파일명 및 경로
- 파일 개수 / 폴더 개수
- 총 크기 / 압축 크기
- 압축률 (%)
- 파일 목록 테이블 (이름, 크기, 압축 크기, 압축률)

#### 4.1.3 압축 해제
- **해제 위치 선택**: 폴더 선택 대화상자
- **빠른 해제**: 마지막 선택 폴더로 즉시 해제 (Ctrl+Shift+E)
- **덮어쓰기 옵션**: 항상 / 확인 후 / 안 함

### 4.2 최상위 폴더 무시 기능

#### 4.2.1 자동 감지
압축 파일 내에 **단일 최상위 폴더**가 있고 모든 내용이 그 안에 있을 때 자동 감지

```
# 감지되는 경우
archive.zip
└── project/           ← 단일 루트 폴더
    ├── src/
    ├── package.json
    └── README.md

# 감지되지 않는 경우
archive.zip
├── src/               ← 여러 항목이 루트에 존재
├── package.json
└── README.md
```

#### 4.2.2 동작 방식

| 옵션 | 결과 |
|------|------|
| ✅ 최상위 폴더 무시 | `project/src/main.js` → `대상폴더/src/main.js` |
| ❌ 체크 해제 | `project/src/main.js` → `대상폴더/project/src/main.js` |

#### 4.2.3 UI 표시
```
┌─────────────────────────────────────────────────────────────────┐
│ archive.zip │ 10개 파일... │ [✓] 최상위 폴더 무시 (project/) │ ✕ │
└─────────────────────────────────────────────────────────────────┘
```

### 4.3 시스템 트레이

#### 4.3.1 기능
- 창 닫기 시 트레이로 최소화 (종료하지 않음)
- 트레이 아이콘 더블클릭으로 창 복원
- 시작 시 트레이로 시작 옵션

#### 4.3.2 트레이 메뉴
```
┌─────────────────────┐
│ ZIP Manager 열기    │
├─────────────────────┤
│ ✓ 다운로드 감시     │
├─────────────────────┤
│ 종료               │
└─────────────────────┘
```

### 4.4 다운로드 폴더 감시

#### 4.4.1 기능
- **실시간 감시**: chokidar를 이용한 파일 시스템 모니터링
- **새 ZIP 감지**: 다운로드 완료 시 알림 표시
- **추가 폴더 감시**: 사용자 지정 폴더도 감시 가능

#### 4.4.2 알림 배너
```
┌─────────────────────────────────────────────────────────────────┐
│ 📦 새 ZIP 파일: project-v1.0.zip  [열기] [⚡ 빠른 해제] [✕]    │
└─────────────────────────────────────────────────────────────────┘
```

#### 4.4.3 자동 해제 옵션
- 설정에서 활성화 시 새 ZIP 파일 자동 압축 해제
- 마지막 해제 위치로 자동 해제

### 4.5 탐색기 우클릭 컨텍스트 메뉴

#### 4.5.1 등록되는 메뉴

| 메뉴 | 명령줄 인자 | 동작 |
|------|------------|------|
| ZIP Manager로 열기 | (없음) | 앱에서 파일 열기 |
| 여기에 풀기 (ZIP Manager) | `--extract-here` | 현재 폴더에 압축 해제 |
| 폴더에 풀기 (ZIP Manager) | `--extract-to-folder` | 파일명 폴더 생성 후 해제 |

#### 4.5.2 동작 예시

**`project-v1.0.zip`** 파일이 `D:\Downloads`에 있을 때:

**"여기에 풀기":**
```
D:\Downloads\
├── project-v1.0.zip
├── src/              ← 바로 해제 (루트 폴더 무시)
├── package.json
└── README.md
```

**"폴더에 풀기":**
```
D:\Downloads\
├── project-v1.0.zip
└── project-v1.0\     ← 폴더 생성 후 해제
    ├── src/
    ├── package.json
    └── README.md
```

#### 4.5.3 레지스트리 등록 위치
```
HKCU\Software\Classes\SystemFileAssociations\.zip\shell\ZIPManager
HKCU\Software\Classes\SystemFileAssociations\.zip\shell\ZIPManager_ExtractHere
HKCU\Software\Classes\SystemFileAssociations\.zip\shell\ZIPManager_ExtractToFolder
HKCU\Software\Classes\CompressedFolder\shell\ZIPManager
...
```

### 4.6 Single Instance 처리

#### 4.6.1 동작 방식
- 앱이 이미 실행 중일 때 새 인스턴스 실행 시 기존 창으로 전달
- 컨텍스트 메뉴 명령은 별도 처리 (GUI 없이 바로 해제)

#### 4.6.2 시나리오

| 상황 | 동작 |
|------|------|
| 앱 미실행 + 파일 더블클릭 | 앱 실행 후 파일 열기 |
| 앱 실행 중 + 파일 더블클릭 | 기존 창에서 파일 열기 |
| 앱 미실행 + "여기에 풀기" | 앱 실행 → 해제 → 종료 |
| 앱 실행 중 + "여기에 풀기" | 백그라운드에서 해제 (창 영향 없음) |

---

## 5. UI/UX 설계

### 5.1 레이아웃

```
┌─────────────────────────────────────────────────────────────────┐
│ [📂 열기] │ [📁 해제 위치] [⚡ 빠른 해제] │        │ 🔵감시 중│ [⚙️] │  ← 툴바
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│                     📁                                          │
│                                                                 │
│            ZIP 파일을 여기에 드래그하거나                         │  ← 드롭존
│                  [파일 선택]                                     │
│                                                                 │
│            💡 다운로드 폴더를 감시 중입니다.                       │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│ 준비됨 │ 해제 위치: D:\Projects\MyApp │              file.zip   │  ← 상태바
└─────────────────────────────────────────────────────────────────┘
```

### 5.2 파일 목록 뷰

```
┌─────────────────────────────────────────────────────────────────┐
│ archive.zip │ 15개 파일, 3개 폴더 │ [✓] 최상위 폴더 무시 │ [✕] │
├─────────────────────────────────────────────────────────────────┤
│ 이름                    │ 크기      │ 압축 크기  │ 압축률     │
├─────────────────────────────────────────────────────────────────┤
│ 📁 src                  │ -         │ -          │ -          │
│ 📁 assets               │ -         │ -          │ -          │
│ 📄 package.json         │ 1.2 KB    │ 0.5 KB     │ 58%        │
│ 📄 README.md            │ 3.4 KB    │ 1.2 KB     │ 65%        │
│ 📄 main.js              │ 15.2 KB   │ 4.8 KB     │ 68%        │
└─────────────────────────────────────────────────────────────────┘
```

### 5.3 설정 모달

```
┌─────────────────────────────────────────────────────────────────┐
│ 설정                                                       [✕] │
├─────────────────────────────────────────────────────────────────┤
│ [일반] [폴더 감시] [트레이]                                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│ 일반 설정                                                       │
│ ┌─────────────────────────────────────────────────────────────┐ │
│ │ [✓] 해제 후 폴더 열기                                        │ │
│ │                                                             │ │
│ │ 덮어쓰기 옵션: [확인 후 덮어쓰기 ▼]                           │ │
│ └─────────────────────────────────────────────────────────────┘ │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│                              [취소]  [저장]                     │
└─────────────────────────────────────────────────────────────────┘
```

### 5.4 색상 테마 (다크 모드)

```css
:root {
  --bg-primary: #1e1e1e;      /* 메인 배경 */
  --bg-secondary: #252526;    /* 보조 배경 */
  --bg-tertiary: #2d2d30;     /* 3차 배경 */
  --text-primary: #cccccc;    /* 주요 텍스트 */
  --text-secondary: #808080;  /* 보조 텍스트 */
  --accent: #8b5cf6;          /* 강조색 (보라) */
  --accent-hover: #a78bfa;    /* 강조색 호버 */
  --border: #3e3e42;          /* 테두리 */
  --success: #4ade80;         /* 성공 */
  --error: #f87171;           /* 오류 */
  --warning: #fbbf24;         /* 경고 */
}
```

---

## 6. 데이터 저장

### 6.1 설정 스키마

```javascript
{
  settings: {
    // 일반 설정
    openFolderAfterExtract: true,     // 해제 후 폴더 열기
    overwriteMode: 'ask',             // 'always' | 'ask' | 'never'
    lastTargetFolder: null,           // 마지막 해제 폴더
    
    // 트레이 설정
    minimizeToTray: true,             // 트레이로 최소화
    startMinimized: false,            // 시작 시 최소화
    showNotifications: true,          // 알림 표시
    
    // 폴더 감시 설정
    watchDownloads: true,             // 다운로드 폴더 감시
    watchFolders: [],                 // 추가 감시 폴더 목록
    autoExtract: false                // 자동 압축 해제
  }
}
```

### 6.2 저장 위치
- Windows: `%APPDATA%\zip-manager\config.json`
- electron-store 라이브러리 사용

---

## 7. IPC 통신

### 7.1 Main → Renderer 이벤트

| 이벤트 | 데이터 | 설명 |
|--------|--------|------|
| `open-zip-file` | `zipPath` | 파일 열기 요청 |
| `new-zip-detected` | `{filePath, fileName}` | 새 ZIP 감지 |
| `auto-extract-complete` | `{zipPath, targetFolder}` | 자동 해제 완료 |
| `settings-updated` | `settings` | 설정 변경 |

### 7.2 Renderer → Main 핸들러

| 핸들러 | 파라미터 | 반환값 |
|--------|----------|--------|
| `open-zip-dialog` | - | `zipPath \| null` |
| `read-zip` | `zipPath` | `{success, files, stats, ...}` |
| `extract-zip` | `{zipPath, targetFolder, ...}` | `{success, ...}` |
| `select-folder-dialog` | - | `folderPath \| null` |
| `get-settings` | - | `settings` |
| `save-settings` | `settings` | `{success}` |
| `open-folder` | `folderPath` | - |
| `get-downloads-path` | - | `path` |
| `add-watch-folder` | - | `folderPath \| null` |
| `remove-watch-folder` | `folderPath` | `{success}` |

---

## 8. 빌드 및 배포

### 8.1 빌드 명령어

```bash
# 의존성 설치
npm install

# 개발 모드 실행
npm start

# 아이콘 생성
npm run icons

# Windows 설치 파일 빌드
npm run build
```

### 8.2 빌드 출력

```
dist/
├── ZIP Manager Setup 2.0.0.exe    # NSIS 설치 파일
├── win-unpacked/                   # 미설치 버전
│   ├── ZIP Manager.exe
│   ├── resources/
│   └── ...
└── builder-effective-config.yaml
```

### 8.3 설치 프로그램 동작

1. 프로그램 파일 설치
2. 시작 메뉴 바로가기 생성
3. 파일 연결 등록 (.zip → ZIP Manager)
4. 컨텍스트 메뉴 레지스트리 등록
5. 제거 프로그램 등록

### 8.4 제거 시 정리

1. 프로그램 파일 삭제
2. 바로가기 삭제
3. 파일 연결 해제
4. 컨텍스트 메뉴 레지스트리 삭제

---

## 9. 단축키

| 단축키 | 기능 |
|--------|------|
| `Ctrl+O` | ZIP 파일 열기 |
| `Ctrl+Shift+E` | 빠른 해제 (마지막 폴더로) |
| `Esc` | 모달 닫기 / 파일 닫기 |

---

## 10. 알림 시스템

### 10.1 토스트 알림 (앱 내)

| 타입 | 색상 | 예시 |
|------|------|------|
| 성공 | 초록 | "압축 해제 완료!" |
| 오류 | 빨강 | "파일을 열 수 없습니다" |
| 정보 | 기본 | "해제 위치 설정: D:\Projects" |

### 10.2 시스템 알림 (Windows)

- 새 ZIP 파일 감지 시
- 자동 압축 해제 완료 시
- 컨텍스트 메뉴 압축 해제 완료 시

---

## 11. 보안 고려사항

### 11.1 Context Isolation
- `contextIsolation: true` 설정
- preload 스크립트를 통한 안전한 IPC 통신

### 11.2 Node Integration
- `nodeIntegration: false` 설정
- 렌더러 프로세스에서 Node.js 직접 접근 차단

### 11.3 CSP (Content Security Policy)
```html
<meta http-equiv="Content-Security-Policy" 
      content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'">
```

---

## 12. 향후 개발 계획

### 12.1 추가 포맷 지원 (v3.0)
- 7Z (7-Zip)
- TAR / TAR.GZ / TAR.BZ2
- RAR (읽기 전용)

### 12.2 기능 확장
- 선택적 파일 압축 해제
- 압축 파일 생성 기능
- 암호화된 ZIP 지원
- 분할 압축 지원

### 12.3 UX 개선
- 진행률 표시 (대용량 파일)
- 파일 미리보기
- 검색 기능
- 다국어 지원

---

## 13. 변경 이력

### v2.0.0 (현재)
- 시스템 트레이 지원
- 다운로드 폴더 감시
- 최상위 폴더 무시 기능
- 탐색기 컨텍스트 메뉴 통합
- 파일 연결 지원
- Single Instance 처리

### v1.0.0
- 기본 ZIP 열기/해제 기능
- 드래그 앤 드롭
- 빠른 해제 기능
- 설정 저장

---

## 14. 라이선스

MIT License

Copyright (c) 2024

---

## 부록 A: 파일별 역할

| 파일 | 역할 |
|------|------|
| `main.js` | Electron 메인 프로세스, 윈도우/트레이/IPC 관리 |
| `preload.js` | IPC 브릿지, electronAPI 노출 |
| `renderer.js` | UI 로직, 이벤트 처리, 상태 관리 |
| `index.html` | UI 마크업 |
| `styles.css` | 스타일시트 (다크 테마) |
| `installer.nsh` | NSIS 스크립트 (컨텍스트 메뉴 등록) |
| `generate-icons.js` | PNG/ICO 아이콘 생성 |

---

## 부록 B: 의존성 목록

### 런타임 의존성
```json
{
  "adm-zip": "^0.5.10",
  "chokidar": "^3.5.3",
  "electron-store": "^8.1.0"
}
```

### 개발 의존성
```json
{
  "electron": "^28.0.0",
  "electron-builder": "^24.9.1"
}
```
