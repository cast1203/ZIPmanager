/**
 * generate-icons.js
 * -----------------------------------------------------
 * ZIP Manager의 아이콘 에셋을 생성합니다.
 * - icon.svg  → 벡터 원본
 * - icon.png  → 256x256 앱 아이콘
 * - icon-48.png, icon-16.png → 중간/작은 사이즈
 * - tray-icon.png → 32x32 트레이 아이콘
 * - icon.ico  → Windows용 ICO (여러 사이즈 포함)
 *
 * 의존성 없이 SVG → PNG 변환은 sharp 또는 jimp 등이 필요합니다.
 * 이 스크립트는 SVG를 직접 생성하고, png-to-ico 패키지가 있으면
 * ICO로 변환하는 최소 구현입니다.
 *
 * 사용법:
 *   npm install --save-dev sharp png-to-ico
 *   node generate-icons.js
 */

const fs = require('fs');
const path = require('path');

const ASSETS_DIR = path.join(__dirname, 'assets');
if (!fs.existsSync(ASSETS_DIR)) fs.mkdirSync(ASSETS_DIR, { recursive: true });

// 커스텀 아이콘이 이미 있으면 덮어쓰지 않음 (--force 옵션으로 강제)
const FORCE = process.argv.includes('--force');
const CUSTOM_EXISTS = fs.existsSync(path.join(ASSETS_DIR, 'icon.png'))
                  && fs.existsSync(path.join(ASSETS_DIR, 'icon.ico'));

if (CUSTOM_EXISTS && !FORCE) {
  console.log('✓ 커스텀 아이콘이 이미 존재합니다 (assets/icon.png, assets/icon.ico).');
  console.log('  재생성하려면: node generate-icons.js --force');
  process.exit(0);
}

// ───── SVG 로고 (디자인 Icon.Logo를 256px로 스케일) ─────
const LOGO_SVG = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">
  <!-- 배경 -->
  <rect width="256" height="256" rx="48" fill="#1a1a1c"/>
  <!-- 보라 악센트 배경 그라디언트 -->
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#8b5cf6"/>
      <stop offset="100%" stop-color="#7c3aed"/>
    </linearGradient>
  </defs>
  <rect x="24" y="24" width="208" height="208" rx="36" fill="url(#g)" opacity="0.14"/>
  <!-- 로고 아이콘 (stylized zipper on box) - 중심으로 스케일 -->
  <g transform="translate(48, 48) scale(6.67)" fill="none"
     stroke="#8b5cf6" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
    <path d="M3 7l9-4 9 4v10l-9 4-9-4V7z"/>
    <path d="M12 3v18"/>
    <g stroke-width="1">
      <path d="M10 9h4"/>
      <path d="M10 12h4"/>
      <path d="M10 15h4"/>
    </g>
  </g>
</svg>
`;

const TRAY_SVG = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32">
  <g fill="none" stroke="#e4e4e7" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M6 10l10-5 10 5v12l-10 5-10-5V10z"/>
    <path d="M16 5v22"/>
  </g>
</svg>
`;

// ───── SVG 파일 저장 ─────
fs.writeFileSync(path.join(ASSETS_DIR, 'icon.svg'), LOGO_SVG);
fs.writeFileSync(path.join(ASSETS_DIR, 'tray-icon.svg'), TRAY_SVG);
console.log('✓ icon.svg, tray-icon.svg 생성');

// ───── PNG / ICO 변환 (sharp + png-to-ico 옵셔널 의존) ─────
let sharp = null;
let pngToIco = null;
try { sharp = require('sharp'); } catch { /* noop */ }
try { pngToIco = require('png-to-ico'); } catch { /* noop */ }

async function generateRaster() {
  if (!sharp) {
    console.warn('⚠ sharp가 설치되지 않아 PNG/ICO를 생성하지 않습니다.');
    console.warn('  npm install --save-dev sharp png-to-ico');
    return;
  }

  const svgBuffer = Buffer.from(LOGO_SVG);
  const traySvgBuffer = Buffer.from(TRAY_SVG);

  // 256 / 48 / 16
  await sharp(svgBuffer).resize(256, 256).png().toFile(path.join(ASSETS_DIR, 'icon.png'));
  await sharp(svgBuffer).resize(48, 48).png().toFile(path.join(ASSETS_DIR, 'icon-48.png'));
  await sharp(svgBuffer).resize(16, 16).png().toFile(path.join(ASSETS_DIR, 'icon-16.png'));
  await sharp(traySvgBuffer).resize(32, 32).png().toFile(path.join(ASSETS_DIR, 'tray-icon.png'));

  console.log('✓ icon.png (256), icon-48.png, icon-16.png, tray-icon.png 생성');

  if (!pngToIco) {
    console.warn('⚠ png-to-ico 미설치로 icon.ico는 생성하지 않습니다.');
    return;
  }

  // 여러 크기의 PNG 버퍼를 합쳐 ICO 생성
  const sizes = [16, 24, 32, 48, 64, 128, 256];
  const buffers = await Promise.all(
    sizes.map(s => sharp(svgBuffer).resize(s, s).png().toBuffer())
  );
  const icoBuffer = await pngToIco(buffers);
  fs.writeFileSync(path.join(ASSETS_DIR, 'icon.ico'), icoBuffer);
  console.log('✓ icon.ico 생성 (16/24/32/48/64/128/256)');
}

generateRaster().catch(err => {
  console.error('아이콘 생성 실패:', err);
  process.exit(1);
});
