; ZIP Manager — NSIS Installer Hook
; ------------------------------------------------
; 설치/제거 시 Windows 레지스트리에 탐색기 우클릭 메뉴를 등록/해제합니다.
; HKCU 경로를 사용해 일반 사용자 권한으로 등록 가능.

; ─── 설치 ─────────────────────────────────────
!macro customInstall
  ; 변수로 설치된 exe의 전체 경로와 아이콘 경로 확보
  StrCpy $0 "$INSTDIR\${PRODUCT_FILENAME}.exe"
  StrCpy $1 "$INSTDIR\resources\assets\icon.ico"

  ; ── 1. .zip 파일 연결 (SystemFileAssociations) ──────────────

  ; "ZIP Manager로 열기"
  WriteRegStr HKCU "Software\Classes\SystemFileAssociations\.zip\shell\ZIPManager" "" "ZIP Manager로 열기"
  WriteRegStr HKCU "Software\Classes\SystemFileAssociations\.zip\shell\ZIPManager" "Icon" "$1"
  WriteRegStr HKCU "Software\Classes\SystemFileAssociations\.zip\shell\ZIPManager\command" "" '"$0" "%1"'

  ; "여기에 풀기 (ZIP Manager)"
  WriteRegStr HKCU "Software\Classes\SystemFileAssociations\.zip\shell\ZIPManager_ExtractHere" "" "여기에 풀기 (ZIP Manager)"
  WriteRegStr HKCU "Software\Classes\SystemFileAssociations\.zip\shell\ZIPManager_ExtractHere" "Icon" "$1"
  WriteRegStr HKCU "Software\Classes\SystemFileAssociations\.zip\shell\ZIPManager_ExtractHere\command" "" '"$0" --extract-here "%1"'

  ; "폴더에 풀기 (ZIP Manager)"
  WriteRegStr HKCU "Software\Classes\SystemFileAssociations\.zip\shell\ZIPManager_ExtractToFolder" "" "폴더에 풀기 (ZIP Manager)"
  WriteRegStr HKCU "Software\Classes\SystemFileAssociations\.zip\shell\ZIPManager_ExtractToFolder" "Icon" "$1"
  WriteRegStr HKCU "Software\Classes\SystemFileAssociations\.zip\shell\ZIPManager_ExtractToFolder\command" "" '"$0" --extract-to-folder "%1"'

  ; ── 2. CompressedFolder 클래스에도 동일 등록 (Windows 기본 ZIP 핸들러) ──

  WriteRegStr HKCU "Software\Classes\CompressedFolder\shell\ZIPManager" "" "ZIP Manager로 열기"
  WriteRegStr HKCU "Software\Classes\CompressedFolder\shell\ZIPManager" "Icon" "$1"
  WriteRegStr HKCU "Software\Classes\CompressedFolder\shell\ZIPManager\command" "" '"$0" "%1"'

  WriteRegStr HKCU "Software\Classes\CompressedFolder\shell\ZIPManager_ExtractHere" "" "여기에 풀기 (ZIP Manager)"
  WriteRegStr HKCU "Software\Classes\CompressedFolder\shell\ZIPManager_ExtractHere" "Icon" "$1"
  WriteRegStr HKCU "Software\Classes\CompressedFolder\shell\ZIPManager_ExtractHere\command" "" '"$0" --extract-here "%1"'

  WriteRegStr HKCU "Software\Classes\CompressedFolder\shell\ZIPManager_ExtractToFolder" "" "폴더에 풀기 (ZIP Manager)"
  WriteRegStr HKCU "Software\Classes\CompressedFolder\shell\ZIPManager_ExtractToFolder" "Icon" "$1"
  WriteRegStr HKCU "Software\Classes\CompressedFolder\shell\ZIPManager_ExtractToFolder\command" "" '"$0" --extract-to-folder "%1"'

  ; 탐색기 리프레시를 위한 메시지
  System::Call 'Shell32::SHChangeNotify(i 0x08000000, i 0, i 0, i 0)'
!macroend

; ─── 제거 ─────────────────────────────────────
!macro customUnInstall
  ; .zip 연결 메뉴 제거
  DeleteRegKey HKCU "Software\Classes\SystemFileAssociations\.zip\shell\ZIPManager"
  DeleteRegKey HKCU "Software\Classes\SystemFileAssociations\.zip\shell\ZIPManager_ExtractHere"
  DeleteRegKey HKCU "Software\Classes\SystemFileAssociations\.zip\shell\ZIPManager_ExtractToFolder"

  ; CompressedFolder 메뉴 제거
  DeleteRegKey HKCU "Software\Classes\CompressedFolder\shell\ZIPManager"
  DeleteRegKey HKCU "Software\Classes\CompressedFolder\shell\ZIPManager_ExtractHere"
  DeleteRegKey HKCU "Software\Classes\CompressedFolder\shell\ZIPManager_ExtractToFolder"

  ; 탐색기 리프레시
  System::Call 'Shell32::SHChangeNotify(i 0x08000000, i 0, i 0, i 0)'
!macroend
