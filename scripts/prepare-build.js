#!/usr/bin/env node
/**
 * scripts/prepare-build.js
 * -----------------------------------------------------------------
 * Windows에서 electron-builder 빌드 시 발생하는 winCodeSign 추출
 * 오류를 회피합니다.
 *
 * 문제: winCodeSign-2.6.0.7z 내부의 darwin 심볼릭 링크(*.dylib)를
 *       Windows에서 생성하려면 관리자 권한 또는 개발자 모드가
 *       필요해서 기본 사용자는 빌드가 실패합니다.
 *
 * 해결: darwin 폴더를 제외하고 electron-builder 캐시에 미리 추출해두면
 *       빌드 과정에서 재추출을 시도하지 않습니다.
 *
 * 사용: node scripts/prepare-build.js
 *       (npm run build로 실행 시 자동 실행됨)
 */

const fs = require('fs');
const path = require('path');
const os = require('os');
const https = require('https');
const { execFileSync } = require('child_process');

if (process.platform !== 'win32') {
  console.log('⏭  prepare-build: Windows가 아니므로 건너뜁니다.');
  process.exit(0);
}

const NAME = 'winCodeSign';
const VERSION = '2.6.0';
const FULL = `${NAME}-${VERSION}`;
const URL = `https://github.com/electron-userland/electron-builder-binaries/releases/download/${FULL}/${FULL}.7z`;

// electron-builder 캐시 경로 규약
const CACHE_ROOT = process.env.ELECTRON_BUILDER_CACHE
  || path.join(os.homedir(), 'AppData', 'Local', 'electron-builder', 'Cache');
const CACHE_DIR = path.join(CACHE_ROOT, NAME);
const TARGET_DIR = path.join(CACHE_DIR, FULL);
const ARCHIVE_PATH = path.join(CACHE_DIR, `${FULL}.7z`);

const SEVEN_ZIP = path.join(__dirname, '..', 'node_modules', '7zip-bin', 'win', 'x64', '7za.exe');

// ── 유틸 ────────────────────────────────────────────────────
function log(icon, msg) { console.log(`${icon} ${msg}`); }

function isDirNonEmpty(dir) {
  try {
    return fs.statSync(dir).isDirectory() && fs.readdirSync(dir).length > 0;
  } catch { return false; }
}

function download(url, dest) {
  return new Promise((resolve, reject) => {
    const tmp = dest + '.part';
    const file = fs.createWriteStream(tmp);
    const get = (u) => {
      https.get(u, { headers: { 'User-Agent': 'electron-builder-prepare' } }, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          return get(res.headers.location);
        }
        if (res.statusCode !== 200) {
          return reject(new Error(`HTTP ${res.statusCode} from ${u}`));
        }
        res.pipe(file);
        file.on('finish', () => {
          file.close(() => {
            fs.renameSync(tmp, dest);
            resolve();
          });
        });
      }).on('error', (err) => {
        try { fs.unlinkSync(tmp); } catch { /* ignore */ }
        reject(err);
      });
    };
    get(url);
  });
}

// ── 메인 ────────────────────────────────────────────────────
async function main() {
  // 이미 추출된 경우 스킵
  if (isDirNonEmpty(TARGET_DIR)) {
    log('✓', `${FULL} already prepared: ${TARGET_DIR}`);
    return;
  }

  fs.mkdirSync(CACHE_DIR, { recursive: true });

  // 1. 다운로드
  if (!fs.existsSync(ARCHIVE_PATH)) {
    log('↓', `Downloading ${FULL}.7z (~5.5MB)...`);
    try {
      await download(URL, ARCHIVE_PATH);
      log('✓', 'Download complete');
    } catch (err) {
      console.error(`✗ Download failed: ${err.message}`);
      console.error(`  URL: ${URL}`);
      console.error(`  프록시/방화벽 환경이면 수동으로 받아 다음 경로에 두세요:`);
      console.error(`  ${ARCHIVE_PATH}`);
      process.exit(1);
    }
  } else {
    log('•', `Archive already downloaded: ${ARCHIVE_PATH}`);
  }

  // 2. 7za 존재 확인
  if (!fs.existsSync(SEVEN_ZIP)) {
    console.error(`✗ 7za.exe를 찾을 수 없습니다: ${SEVEN_ZIP}`);
    console.error(`  먼저 "npm install"을 실행하세요.`);
    process.exit(1);
  }

  // 3. darwin 폴더 제외하고 추출
  log('↻', `Extracting to ${TARGET_DIR} (excluding darwin/*)...`);
  fs.mkdirSync(TARGET_DIR, { recursive: true });
  try {
    execFileSync(SEVEN_ZIP, [
      'x',
      ARCHIVE_PATH,
      `-o${TARGET_DIR}`,
      '-xr!darwin',   // darwin 디렉터리 재귀 제외
      '-y',           // 모든 프롬프트에 Yes
      '-bso0',        // stdout 억제
      '-bsp0'         // progress 억제
    ], {
      stdio: ['ignore', 'inherit', 'inherit'],
      windowsHide: true
    });
    log('✓', 'Extraction complete — 빌드를 진행해도 됩니다');
  } catch (err) {
    console.error(`✗ Extraction failed: ${err.message}`);
    // 실패 시 빈 TARGET_DIR 정리
    try {
      if (isDirNonEmpty(TARGET_DIR) === false) fs.rmdirSync(TARGET_DIR);
    } catch { /* ignore */ }
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
