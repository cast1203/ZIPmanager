/**
 * ZIP Manager — Renderer Process
 * 디자인 시안의 5개 화면(드롭존/로드됨/배너/해제진행/설정모달)을
 * 상태 기반으로 단일 DOM에서 토글하며 렌더링.
 */

(() => {
  'use strict';

  const api = window.electronAPI;

  // ─────────────────────────────────────────────
  // 아이콘 (디자인 icons.jsx 포팅 — SVG 문자열)
  // ─────────────────────────────────────────────
  const SVG_NS = 'http://www.w3.org/2000/svg';
  function svgHtml(inner, size = 15, { strokeWidth = 1.8, viewBox = '0 0 24 24', fill = 'none' } = {}) {
    return `<svg xmlns="${SVG_NS}" width="${size}" height="${size}" viewBox="${viewBox}"
              fill="${fill}" stroke="currentColor" stroke-width="${strokeWidth}"
              stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
  }

  const Icons = {
    logo: (s = 14) => svgHtml(
      '<path d="M3 7l9-4 9 4v10l-9 4-9-4V7z"/>' +
      '<path d="M12 3v18"/>' +
      '<path d="M10 9h4M10 12h4M10 15h4" stroke-width="1.2"/>',
      s, { strokeWidth: 1.6 }
    ),
    folderOpen: (s = 15) => svgHtml(
      '<path d="M3 7a2 2 0 0 1 2-2h3l2 2h7a2 2 0 0 1 2 2v1H3V7z"/>' +
      '<path d="M3 9h17l-2 9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9z"/>',
      s
    ),
    folderSolid: (s = 15) => svgHtml(
      '<path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h3.9a1.5 1.5 0 0 1 1.06.44l1.1 1.1a1.5 1.5 0 0 0 1.06.44H19.5A1.5 1.5 0 0 1 21 8.48V17.5A1.5 1.5 0 0 1 19.5 19h-15A1.5 1.5 0 0 1 3 17.5V6.5z" fill="currentColor"/>',
      s, { strokeWidth: 0, fill: 'currentColor' }
    ),
    folderPick: (s = 15) => svgHtml(
      '<path d="M3 7a2 2 0 0 1 2-2h3l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"/>' +
      '<circle cx="12" cy="13" r="1.5" fill="currentColor"/>',
      s
    ),
    bolt: (s = 14) => svgHtml(
      '<path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/>',
      s
    ),
    gear: (s = 15) => svgHtml(
      '<circle cx="12" cy="12" r="3"/>' +
      '<path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.11-1.56 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 8.9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34h.04A1.7 1.7 0 0 0 10 3.09V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1.03 1.56 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87v.04A1.7 1.7 0 0 0 20.91 10H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.56 1.03z"/>',
      s, { strokeWidth: 1.6 }
    ),
    chevron: (s = 10) => svgHtml('<polyline points="9 6 15 12 9 18"/>', s, { strokeWidth: 2 }),
    fileLine: (s = 14) => svgHtml(
      '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5z"/>' +
      '<polyline points="14 3 14 8 19 8"/>',
      s
    ),
    fileCode: (s = 13) => svgHtml(
      '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5z"/>' +
      '<polyline points="14 3 14 8 19 8"/>' +
      '<polyline points="10 13 8 15 10 17"/>' +
      '<polyline points="14 13 16 15 14 17"/>',
      s
    ),
    fileJson: (s = 13) => svgHtml(
      '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5z"/>' +
      '<path d="M10 12c-1 0-1 1-1 2s0 2 1 2M14 12c1 0 1 1 1 2s0 2-1 2"/>',
      s
    ),
    fileMd: (s = 13) => svgHtml(
      '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5z"/>' +
      '<path d="M8 16v-4l2 2 2-2v4M15 12v4M13 14h4" stroke-width="1.4"/>',
      s
    ),
    fileImg: (s = 13) => svgHtml(
      '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5z"/>' +
      '<circle cx="10" cy="13" r="1.2"/>' +
      '<path d="M19 18l-4-4-6 6"/>',
      s
    ),
    x: (s = 14) => svgHtml(
      '<line x1="6" y1="6" x2="18" y2="18"/>' +
      '<line x1="18" y1="6" x2="6" y2="18"/>',
      s
    ),
    check: (s = 10) => svgHtml('<polyline points="5 12 10 17 19 7"/>', s, { strokeWidth: 3 }),
    plus: (s = 13) => svgHtml(
      '<line x1="12" y1="5" x2="12" y2="19"/>' +
      '<line x1="5" y1="12" x2="19" y2="12"/>',
      s
    ),
    trash: (s = 12) => svgHtml(
      '<polyline points="3 6 5 6 21 6"/>' +
      '<path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>' +
      '<path d="M10 11v6M14 11v6"/>',
      s
    ),
    package: (s = 28) => svgHtml(
      '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>' +
      '<polyline points="3.3 7 12 12 20.7 7"/>' +
      '<line x1="12" y1="22" x2="12" y2="12"/>',
      s, { strokeWidth: 1.5 }
    ),
    packageLg: (s = 44) => {
      return `<svg xmlns="${SVG_NS}" width="${s}" height="${s}" viewBox="0 0 48 48"
                fill="none" stroke="currentColor" stroke-width="2"
                stroke-linecap="round" stroke-linejoin="round">
                <path d="M42 33V15a2 2 0 0 0-1-1.73l-16-9.2a2 2 0 0 0-2 0l-16 9.2A2 2 0 0 0 6 15v18a2 2 0 0 0 1 1.73l16 9.2a2 2 0 0 0 2 0l16-9.2A2 2 0 0 0 42 33z"/>
                <polyline points="6.7 14 24 24 41.3 14"/>
                <line x1="24" y1="44" x2="24" y2="24"/>
                <path d="M15 9.5l17 9.8"/>
              </svg>`;
    },
    eye: (s = 13) => svgHtml(
      '<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/>' +
      '<circle cx="12" cy="12" r="3"/>',
      s
    ),
    bell: (s = 15) => svgHtml(
      '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/>' +
      '<path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
      s
    ),
    checkCircle: (s = 14) => svgHtml(
      '<circle cx="12" cy="12" r="10"/>' +
      '<polyline points="8 12 11 15 16 9"/>',
      s
    ),
    alert: (s = 14) => svgHtml(
      '<circle cx="12" cy="12" r="10"/>' +
      '<line x1="12" y1="8" x2="12" y2="12"/>' +
      '<line x1="12" y1="16" x2="12" y2="16"/>',
      s
    ),
    info: (s = 14) => svgHtml(
      '<circle cx="12" cy="12" r="10"/>' +
      '<line x1="12" y1="16" x2="12" y2="12"/>' +
      '<line x1="12" y1="8" x2="12" y2="8"/>',
      s
    )
  };

  // ─────────────────────────────────────────────
  // 유틸
  // ─────────────────────────────────────────────
  const $ = (id) => document.getElementById(id);
  const qs = (sel, root = document) => root.querySelector(sel);
  const qsa = (sel, root = document) => [...root.querySelectorAll(sel)];

  function formatBytes(bytes) {
    if (bytes === 0 || bytes == null) return '—';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(Math.max(bytes, 1)) / Math.log(1024));
    const val = bytes / Math.pow(1024, i);
    return `${val < 10 ? val.toFixed(1) : Math.round(val)} ${units[i]}`;
  }

  function classifyExt(name) {
    const lower = name.toLowerCase();
    const ext = lower.substring(lower.lastIndexOf('.') + 1);
    if (['js', 'mjs', 'cjs'].includes(ext)) return 'js';
    if (['jsx', 'tsx', 'ts', 'vue', 'svelte'].includes(ext)) return 'code';
    if (ext === 'json') return 'json';
    if (['md', 'markdown'].includes(ext)) return 'md';
    if (['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp', 'ico', 'bmp'].includes(ext)) return 'img';
    return 'file';
  }

  function fileIconHtml(kind, open = false) {
    if (kind === 'folder') {
      return `<span class="zm-tree__icon zm-tree__icon--folder${open ? '-open' : ''}">${Icons.folderSolid(14)}</span>`;
    }
    if (kind === 'js')   return `<span class="zm-tree__icon zm-tree__icon--js">${Icons.fileCode(13)}</span>`;
    if (kind === 'code') return `<span class="zm-tree__icon zm-tree__icon--code">${Icons.fileCode(13)}</span>`;
    if (kind === 'json') return `<span class="zm-tree__icon zm-tree__icon--json">${Icons.fileJson(13)}</span>`;
    if (kind === 'md')   return `<span class="zm-tree__icon zm-tree__icon--md">${Icons.fileMd(13)}</span>`;
    if (kind === 'img')  return `<span class="zm-tree__icon zm-tree__icon--img">${Icons.fileImg(13)}</span>`;
    return `<span class="zm-tree__icon zm-tree__icon--file">${Icons.fileLine(13)}</span>`;
  }

  // ─────────────────────────────────────────────
  // 전역 상태
  // ─────────────────────────────────────────────
  const state = {
    settings: null,
    currentZipPath: null,
    currentZipData: null,      // { files, stats, singleTopFolder }
    targetFolder: null,
    ignoreTopFolder: true,
    isExtracting: false,
    flatNodes: [],             // UI 트리용
    folderOpenMap: {},         // folderPath -> open?
    detectedZip: null,         // 배너용
    banner: { timer: null }
  };

  // ─────────────────────────────────────────────
  // 초기 아이콘 삽입
  // ─────────────────────────────────────────────
  function injectStaticIcons() {
    // 제목표시줄 로고 — 실제 앱 아이콘 PNG 사용
    $('logo-slot').innerHTML = `<img src="../assets/icon.png" alt="ZIP Manager" width="16" height="16" style="display:block; image-rendering:-webkit-optimize-contrast" draggable="false">`;
    $('ico-open').innerHTML = Icons.folderOpen(15);
    $('ico-target').innerHTML = Icons.folderPick(15);
    $('ico-bolt').innerHTML = Icons.bolt(14);
    $('ico-gear').innerHTML = Icons.gear(15);
    $('dropzone-icon').innerHTML = Icons.packageLg(44);
    $('dz-ico-open').innerHTML = Icons.folderOpen(15);
    $('dz-ico-target').innerHTML = Icons.folderPick(15);
    $('fh-icon').innerHTML = Icons.package(18);
    $('banner-icon').innerHTML = Icons.bell(15);
    $('banner-open-icon').innerHTML = Icons.eye(13);
    $('banner-quick-icon').innerHTML = Icons.bolt(12);
    $('banner-close').innerHTML = Icons.x(12);
    $('target-dropdown-pick-icon').innerHTML = Icons.folderPick(13);
  }

  // ─────────────────────────────────────────────
  // 토스트 알림
  // ─────────────────────────────────────────────
  function toast(message, type = 'info', duration = 3000) {
    const icon = { success: Icons.checkCircle, error: Icons.alert, info: Icons.info, warning: Icons.alert }[type] || Icons.info;
    const el = document.createElement('div');
    el.className = `zm-toast zm-toast--${type}`;
    el.innerHTML = `
      <span class="zm-toast__icon">${icon(14)}</span>
      <span class="zm-toast__body">${escapeHtml(message)}</span>
    `;
    $('toast-container').appendChild(el);
    setTimeout(() => {
      el.classList.add('zm-toast--leaving');
      setTimeout(() => el.remove(), 220);
    }, duration);
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  // ─────────────────────────────────────────────
  // 상태바 갱신
  // ─────────────────────────────────────────────
  function updateStatusBar(opts = {}) {
    const { status, showTarget = true, showFile = true } = opts;

    if (status) $('status-text').textContent = status;

    const targetEl = $('status-target');
    const sep = $('sb-sep1');
    const targetPath = state.targetFolder || (state.settings && state.settings.lastTargetFolder);
    if (showTarget && targetPath) {
      targetEl.classList.remove('hidden');
      sep.classList.remove('hidden');
      $('status-target-path').textContent = targetPath;
    } else {
      targetEl.classList.add('hidden');
      sep.classList.add('hidden');
    }

    const fileEl = $('status-file');
    if (showFile && state.currentZipPath) {
      fileEl.classList.remove('hidden');
      $('status-file-path').textContent = state.currentZipPath;
    } else {
      fileEl.classList.add('hidden');
    }
  }

  // ─────────────────────────────────────────────
  // 빈 상태 / 로드된 상태 전환
  // ─────────────────────────────────────────────
  function showEmptyState() {
    $('dropzone-wrap').classList.remove('hidden');
    $('fileheader').classList.add('hidden');
    $('tree').classList.add('hidden');

    $('btn-quick').dataset.disabled = 'true';

    $('titlebar-title').textContent = 'ZIP Manager';
    state.currentZipPath = null;
    state.currentZipData = null;
    updateStatusBar({ status: '준비됨' });
  }

  function showLoadedState() {
    $('dropzone-wrap').classList.add('hidden');
    $('fileheader').classList.remove('hidden');
    $('tree').classList.remove('hidden');

    // 압축 해제 버튼 활성화 (해제 위치가 있을 때)
    $('btn-quick').dataset.disabled = state.targetFolder ? 'false' : 'true';
  }

  // ─────────────────────────────────────────────
  // 파일헤더 렌더
  // ─────────────────────────────────────────────
  function renderFileHeader() {
    const { currentZipPath, currentZipData } = state;
    if (!currentZipPath || !currentZipData) return;

    const fileName = pathBasename(currentZipPath);
    $('titlebar-title').textContent = `ZIP Manager — ${fileName}`;
    $('fh-name').textContent = fileName;

    // 통계
    const { fileCount, folderCount, totalSize, compressedSize, ratio } = currentZipData.stats;
    const savings = totalSize > 0 ? Math.round((1 - (compressedSize / totalSize)) * 100) : 0;

    $('fh-stats').innerHTML = `
      <span>${fileCount}개 파일</span>
      <span>${folderCount}개 폴더</span>
      <span>압축 크기 <strong style="color: var(--zm-text-2)">${formatBytes(compressedSize)}</strong></span>
      <span>원본 <strong style="color: var(--zm-text-2)">${formatBytes(totalSize)}</strong></span>
      ${savings > 0 ? `<span style="color: var(--zm-success)">${savings}% 절감</span>` : ''}
    `;

    // 최상위 폴더 무시 체크박스
    const fhOpts = $('fh-opts');
    const fhCheck = $('fh-check');
    const fhCheckLabel = $('fh-check-label');

    if (currentZipData.singleTopFolder) {
      fhOpts.classList.remove('hidden');
      fhCheckLabel.textContent = `최상위 폴더 무시 (${currentZipData.singleTopFolder}/)`;
      fhCheck.classList.toggle('zm-check--on', state.ignoreTopFolder);
    } else {
      fhOpts.classList.add('hidden');
    }

    // 해제 중 UI 토글
    $('fh-normal').classList.toggle('hidden', state.isExtracting);
    $('fh-extracting').classList.toggle('hidden', !state.isExtracting);
    if (state.isExtracting) $('fh-name-ex').textContent = fileName;
  }

  function pathBasename(p) {
    if (!p) return '';
    return p.replace(/\\/g, '/').split('/').pop();
  }

  // ─────────────────────────────────────────────
  // 파일 트리 렌더 (평탄 리스트 + 접기/펼치기)
  // ─────────────────────────────────────────────
  function buildFlatNodes() {
    const files = state.currentZipData?.files || [];
    const top = state.ignoreTopFolder ? state.currentZipData?.singleTopFolder : null;

    // 노드 맵 생성: path -> { name, kind, size, compressedSize, level, parent }
    const nodeMap = new Map();

    for (const f of files) {
      let entryPath = f.name;

      // 최상위 폴더 무시 모드: top/xxx → xxx, top/ → 제외
      if (top) {
        if (entryPath === top + '/' || entryPath === top) continue;
        if (entryPath.startsWith(top + '/')) {
          entryPath = entryPath.substring(top.length + 1);
        } else {
          continue;
        }
      }
      if (!entryPath) continue;

      const cleanPath = entryPath.replace(/\/$/, '');
      const parts = cleanPath.split('/');
      if (parts.length === 0 || parts[0] === '') continue;

      // 상위 폴더들을 자동 생성 (ZIP에 명시되지 않았더라도)
      for (let i = 0; i < parts.length; i++) {
        const partialPath = parts.slice(0, i + 1).join('/');
        const isLast = i === parts.length - 1;
        const isFolderEntry = f.isDirectory || !isLast;

        if (!nodeMap.has(partialPath)) {
          nodeMap.set(partialPath, {
            path: partialPath,
            name: parts[i],
            kind: isFolderEntry ? 'folder' : classifyExt(parts[i]),
            level: i,
            size: isFolderEntry ? null : f.size,
            compressedSize: isFolderEntry ? null : f.compressedSize,
            ratio: null,
            parent: i === 0 ? null : parts.slice(0, i).join('/'),
            isDirectory: isFolderEntry
          });
        } else if (isLast && !f.isDirectory) {
          // 파일로 업데이트 (이전에 폴더로 추정되었을 수 있음)
          const node = nodeMap.get(partialPath);
          if (node.kind === 'folder' && !f.isDirectory) {
            node.kind = classifyExt(parts[i]);
            node.size = f.size;
            node.compressedSize = f.compressedSize;
            node.isDirectory = false;
          }
        }
      }
    }

    // 압축률 계산
    for (const node of nodeMap.values()) {
      if (!node.isDirectory && node.size > 0) {
        // 화면 표시: 압축 비율 (0~1, 1 = 원본 대비 압축 크기)
        node.ratio = Math.min(1, node.compressedSize / node.size);
      }
    }

    // 정렬: 같은 부모 내에서 폴더 먼저 → 이름 오름차순
    const sorted = [...nodeMap.values()].sort((a, b) => {
      const aParent = a.parent || '';
      const bParent = b.parent || '';
      if (aParent !== bParent) return a.path.localeCompare(b.path);
      if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1;
      return a.name.localeCompare(b.name, 'ko');
    });

    // 부모 기준으로 트리 순서 재구성 (DFS)
    const childrenByParent = new Map();
    for (const n of sorted) {
      const key = n.parent || '__root__';
      if (!childrenByParent.has(key)) childrenByParent.set(key, []);
      childrenByParent.get(key).push(n);
    }

    const ordered = [];
    function dfs(parentKey) {
      const kids = childrenByParent.get(parentKey) || [];
      // 같은 레벨에서: 폴더 먼저, 그 다음 파일
      kids.sort((a, b) => {
        if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1;
        return a.name.localeCompare(b.name, 'ko');
      });
      for (const k of kids) {
        ordered.push(k);
        if (k.isDirectory) dfs(k.path);
      }
    }
    dfs('__root__');

    state.flatNodes = ordered;
  }

  function renderTree() {
    buildFlatNodes();

    const body = $('tree-body');
    body.innerHTML = '';

    // 표시 노드: 부모가 모두 열려있는 노드만
    const visible = state.flatNodes.filter(n => {
      let parent = n.parent;
      while (parent) {
        if (state.folderOpenMap[parent] === false) return false;
        // 기본값 true — 모든 폴더는 펼침
        parent = state.flatNodes.find(x => x.path === parent)?.parent || null;
      }
      return true;
    });

    const frag = document.createDocumentFragment();

    for (const node of visible) {
      const row = document.createElement('div');
      row.className = 'zm-tree__row';
      row.dataset.path = node.path;

      const isFolder = node.isDirectory;
      const isOpen = isFolder ? (state.folderOpenMap[node.path] !== false) : false;

      const caretCls = isFolder
        ? `zm-tree__caret ${isOpen ? 'zm-tree__caret--open' : ''}`
        : 'zm-tree__caret zm-tree__caret--leaf';

      const sizeCell = node.size != null
        ? `<div class="zm-tree__num">${formatBytes(node.size)}</div>`
        : `<div class="zm-tree__num zm-tree__num--dim">—</div>`;

      const packedCell = node.compressedSize != null
        ? `<div class="zm-tree__num">${formatBytes(node.compressedSize)}</div>`
        : `<div class="zm-tree__num zm-tree__num--dim">—</div>`;

      let ratioCell;
      if (state.isExtracting) {
        // 해제 중에는 4번째 열을 상태로
        ratioCell = `<div class="zm-tree__ratio" style="text-align: right; font-size: 11.5px">
          <span class="zm-tree__num--dim">대기</span>
        </div>`;
      } else if (node.ratio != null) {
        const pct = Math.round(node.ratio * 100);
        ratioCell = `<div class="zm-tree__ratio">
          <span class="zm-tree__ratio-bar"><span style="width: ${Math.max(2, pct)}%"></span></span>
          <span>${pct}%</span>
        </div>`;
      } else {
        ratioCell = `<div class="zm-tree__ratio"><span class="zm-tree__num--dim">—</span></div>`;
      }

      row.innerHTML = `
        <div class="zm-tree__name" style="padding-left: ${12 + node.level * 16}px">
          <span class="${caretCls}">${Icons.chevron(9)}</span>
          ${fileIconHtml(node.kind, isOpen)}
          <span class="zm-tree__label">${escapeHtml(node.name)}</span>
        </div>
        ${sizeCell}
        ${packedCell}
        ${ratioCell}
      `;

      if (isFolder) {
        row.addEventListener('click', () => toggleFolder(node.path));
      }

      frag.appendChild(row);
    }

    body.appendChild(frag);

    // 4번째 헤더 라벨
    $('tree-header-4').textContent = state.isExtracting ? '상태' : '압축률';
  }

  function toggleFolder(path) {
    const current = state.folderOpenMap[path] !== false;
    state.folderOpenMap[path] = !current;
    renderTree();
  }

  // ─────────────────────────────────────────────
  // ZIP 파일 열기
  // ─────────────────────────────────────────────
  async function openZipFile(zipPath) {
    if (!zipPath) return;
    try {
      const result = await api.readZip(zipPath);
      if (!result.success) {
        toast(`파일을 열 수 없습니다: ${result.error}`, 'error');
        return;
      }

      state.currentZipPath = zipPath;
      state.currentZipData = {
        files: result.files,
        stats: result.stats,
        singleTopFolder: result.singleTopFolder
      };
      state.ignoreTopFolder = !!result.singleTopFolder;
      state.folderOpenMap = {}; // 기본 모두 펼침

      showLoadedState();
      renderFileHeader();
      renderTree();
      updateStatusBar({ status: '준비됨' });
    } catch (err) {
      toast(`오류: ${err.message}`, 'error');
    }
  }

  // ─────────────────────────────────────────────
  // ZIP 해제
  // ─────────────────────────────────────────────
  async function extractCurrentZip(targetFolder) {
    if (!state.currentZipPath) {
      toast('먼저 ZIP 파일을 열어주세요', 'warning');
      return;
    }
    if (!targetFolder) {
      toast('해제 위치가 지정되지 않았습니다', 'warning');
      return;
    }

    state.isExtracting = true;
    state.targetFolder = targetFolder;

    renderFileHeader();
    renderTree();
    updateStatusBar({ status: '압축 해제 중… 0%' });

    // 진행률 초기화
    $('fh-progress-percent').textContent = '0%';
    $('fh-progress-file').textContent = '—';
    $('fh-progress-count').textContent = '0 / 0개';
    $('fh-progress-bar').style.width = '0%';

    try {
      const result = await api.extractZip({
        zipPath: state.currentZipPath,
        targetFolder,
        ignoreTopFolder: state.ignoreTopFolder,
        overwriteMode: state.settings?.overwriteMode || 'ask'
      });

      state.isExtracting = false;

      if (result.success) {
        toast(`압축 해제 완료: ${pathBasename(state.currentZipPath)}`, 'success', 3500);
        updateStatusBar({ status: '압축 해제 완료' });
        // 해제 성공 시 최근 목록 동기화
        try { state.settings = await api.getSettings(); } catch { /* ignore */ }
      } else {
        toast(`해제 실패: ${result.error}`, 'error');
        updateStatusBar({ status: '해제 실패' });
      }

      renderFileHeader();
      renderTree();
    } catch (err) {
      state.isExtracting = false;
      toast(`오류: ${err.message}`, 'error');
      renderFileHeader();
      renderTree();
    }
  }

  async function pickTargetFolder() {
    const folder = await api.selectFolderDialog('해제 위치 선택');
    if (folder) {
      await setTargetFolder(folder, { toast: true });
    }
    return folder;
  }

  /**
   * 해제 위치 설정 (최근 목록 갱신 포함)
   * @param {string} folder
   * @param {object} opts
   *   - toast: 알림 표시 여부
   *   - silent: settings 재로드 생략
   */
  async function setTargetFolder(folder, opts = {}) {
    if (!folder) return;
    const { toast: showToast = false, silent = false } = opts;

    state.targetFolder = folder;

    if (!silent) {
      try {
        const res = await api.setTargetFolder(folder);
        if (res && res.recentTargetFolders && state.settings) {
          state.settings.recentTargetFolders = res.recentTargetFolders;
          state.settings.lastTargetFolder = folder;
        }
      } catch (err) {
        console.error('최근 폴더 갱신 실패:', err);
      }
    }

    updateStatusBar({});
    if (state.currentZipPath) {
      $('btn-quick').dataset.disabled = 'false';
    }
    if (showToast) {
      toast(`해제 위치: ${folder}`, 'info', 2500);
    }
  }

  async function quickExtract() {
    if (!state.currentZipPath) {
      toast('먼저 ZIP 파일을 열어주세요', 'warning');
      return;
    }
    let target = state.targetFolder || state.settings?.lastTargetFolder;
    if (!target) {
      target = await pickTargetFolder();
      if (!target) return;
    }
    await extractCurrentZip(target);
  }

  // ─────────────────────────────────────────────
  // 감지 배너
  // ─────────────────────────────────────────────
  function showDetectedBanner(filePath, fileName) {
    state.detectedZip = { filePath, fileName };
    $('banner-filename').textContent = fileName;

    // 파일 크기 조회를 위한 간이 표시
    $('banner-sub').textContent = '다운로드 폴더 · 방금 전';
    $('banner').classList.remove('hidden');

    // 자동 사라짐 (15초)
    if (state.banner.timer) clearTimeout(state.banner.timer);
    state.banner.timer = setTimeout(() => hideBanner(), 15000);

    updateStatusBar({ status: '새 ZIP 감지됨' });
  }

  function hideBanner() {
    $('banner').classList.add('hidden');
    state.detectedZip = null;
    if (state.banner.timer) {
      clearTimeout(state.banner.timer);
      state.banner.timer = null;
    }
  }

  // ─────────────────────────────────────────────
  // 설정 모달
  // ─────────────────────────────────────────────
  function openSettingsModal() {
    $('settings-modal').classList.remove('hidden');
    populateSettingsForm(state.settings);
    switchTab('general');
  }
  function closeSettingsModal() {
    $('settings-modal').classList.add('hidden');
  }

  function switchTab(tabId) {
    qsa('.zm-modal__tab').forEach(t => {
      t.classList.toggle('zm-modal__tab--active', t.dataset.tab === tabId);
    });
    qsa('.settings-tab').forEach(p => {
      p.classList.toggle('hidden', p.dataset.panel !== tabId);
    });
  }

  function populateSettingsForm(settings) {
    if (!settings) return;

    // 체크박스
    qsa('.zm-check[data-key]').forEach(el => {
      const key = el.dataset.key;
      const on = !!settings[key];
      el.classList.toggle('zm-check--on', on);
    });

    // 셀렉트
    qsa('select[data-key]').forEach(el => {
      el.value = settings[el.dataset.key] ?? '';
    });

    // 다운로드 경로
    api.getDownloadsPath().then(p => {
      $('downloads-path').textContent = p || '—';
    });

    // 워치리스트
    renderWatchlist(settings.watchFolders || []);
  }

  function renderWatchlist(folders) {
    const listEl = $('watchlist');
    listEl.innerHTML = '';

    if (folders.length === 0) {
      listEl.innerHTML = `<div class="zm-watchlist__empty">추가된 감시 폴더가 없습니다</div>`;
    } else {
      for (const folder of folders) {
        const item = document.createElement('div');
        item.className = 'zm-watchlist__item';
        item.innerHTML = `
          ${Icons.folderSolid(13)}
          <code>${escapeHtml(folder)}</code>
          <div class="zm-watchlist__remove" title="제거">${Icons.trash(12)}</div>
        `;
        item.querySelector('.zm-watchlist__remove').addEventListener('click', async () => {
          await api.removeWatchFolder(folder);
          state.settings = await api.getSettings();
          populateSettingsForm(state.settings);
        });
        listEl.appendChild(item);
      }
    }

    // 추가 버튼
    const addBtn = document.createElement('div');
    addBtn.className = 'zm-watchlist__add';
    addBtn.innerHTML = `${Icons.plus(12)} 폴더 추가`;
    addBtn.addEventListener('click', async () => {
      const newFolder = await api.addWatchFolder();
      if (newFolder) {
        state.settings = await api.getSettings();
        populateSettingsForm(state.settings);
        toast(`감시 폴더 추가: ${newFolder}`, 'success');
      }
    });
    listEl.appendChild(addBtn);
  }

  async function saveSettingsFromForm() {
    const next = { ...state.settings };

    qsa('.zm-check[data-key]').forEach(el => {
      next[el.dataset.key] = el.classList.contains('zm-check--on');
    });
    qsa('select[data-key]').forEach(el => {
      next[el.dataset.key] = el.value;
    });

    const result = await api.saveSettings(next);
    if (result.success) {
      state.settings = await api.getSettings();
      toast('설정이 저장되었습니다', 'success');
      updateWatchIndicator();
      closeSettingsModal();
    } else {
      toast('설정 저장에 실패했습니다', 'error');
    }
  }

  function updateWatchIndicator() {
    const on = state.settings?.watchDownloads || (state.settings?.watchFolders?.length > 0);
    const indicator = $('watch-indicator');
    const label = $('watch-label');
    const dot = indicator.querySelector('.zm-watch__dot');
    if (on) {
      label.textContent = '감시중';
      dot.style.background = 'var(--zm-success)';
      dot.style.boxShadow = '0 0 0 3px rgba(74, 222, 128, 0.18)';
    } else {
      label.textContent = '감시 꺼짐';
      dot.style.background = 'var(--zm-text-4)';
      dot.style.boxShadow = 'none';
    }

    // 드롭존 감시 메시지
    if (on) {
      $('dz-watchrow').style.display = '';
    } else {
      $('dz-watchrow').style.display = 'none';
    }
  }

  // ─────────────────────────────────────────────
  // 최근 해제 위치 드롭다운
  // ─────────────────────────────────────────────
  function openTargetDropdown() {
    const caret = $('btn-target-caret');
    const dropdown = $('target-dropdown');

    renderTargetDropdown();

    // 캐럿 버튼 기준 위치 계산 (fixed)
    const rect = caret.getBoundingClientRect();
    dropdown.classList.remove('hidden');

    // 먼저 표시해야 실제 크기 측정 가능
    requestAnimationFrame(() => {
      const dropdownRect = dropdown.getBoundingClientRect();
      const viewportW = window.innerWidth;
      let left = rect.right - dropdownRect.width;
      // 왼쪽이 화면 밖이면 캐럿 왼쪽 끝에 맞춤
      if (left < 8) left = 8;
      // 오른쪽이 화면 밖이면 당김
      if (left + dropdownRect.width > viewportW - 8) {
        left = viewportW - dropdownRect.width - 8;
      }
      dropdown.style.top = `${rect.bottom + 4}px`;
      dropdown.style.left = `${left}px`;
    });

    caret.dataset.active = 'true';
  }

  function closeTargetDropdown() {
    $('target-dropdown').classList.add('hidden');
    $('btn-target-caret').dataset.active = 'false';
  }

  function isTargetDropdownOpen() {
    return !$('target-dropdown').classList.contains('hidden');
  }

  function toggleTargetDropdown() {
    if (isTargetDropdownOpen()) closeTargetDropdown();
    else openTargetDropdown();
  }

  function renderTargetDropdown() {
    const list = $('target-dropdown-list');
    list.innerHTML = '';

    const recents = state.settings?.recentTargetFolders || [];
    const currentTarget = state.targetFolder;

    if (recents.length === 0) {
      list.innerHTML = `<div class="zm-dropdown__empty">최근 사용한 폴더가 없습니다</div>`;
      return;
    }

    for (const folder of recents) {
      const isActive = folder === currentTarget;
      const item = document.createElement('div');
      item.className = `zm-dropdown__item${isActive ? ' zm-dropdown__item--active' : ''}`;
      item.innerHTML = `
        <span class="zm-dropdown__item-icon">${Icons.folderSolid(13)}</span>
        <span class="zm-dropdown__item-path" title="${escapeHtml(folder)}">${escapeHtml(folder)}</span>
        <div class="zm-dropdown__item-remove" title="목록에서 제거">${Icons.x(12)}</div>
      `;

      item.addEventListener('click', async (e) => {
        if (e.target.closest('.zm-dropdown__item-remove')) return;
        await setTargetFolder(folder, { toast: true });
        closeTargetDropdown();
      });

      item.querySelector('.zm-dropdown__item-remove').addEventListener('click', async (e) => {
        e.stopPropagation();
        try {
          const res = await api.removeRecentTargetFolder(folder);
          if (res && res.recentTargetFolders && state.settings) {
            state.settings.recentTargetFolders = res.recentTargetFolders;
          }
          // 현재 선택된 항목이 제거되었다면 상태에서도 해제 (선택 자체는 유지)
          renderTargetDropdown();
          if ((state.settings?.recentTargetFolders || []).length === 0) {
            // 빈 상태면 드롭다운은 열어둔 채 재렌더
          }
        } catch (err) {
          toast(`제거 실패: ${err.message}`, 'error');
        }
      });

      list.appendChild(item);
    }
  }


  function setupDragAndDrop() {
    const app = $('app');
    let dragDepth = 0;

    window.addEventListener('dragenter', (e) => {
      e.preventDefault();
      dragDepth += 1;
      app.classList.add('zm-app--dragover');
      const dz = $('dropzone');
      if (dz) dz.classList.add('zm-dropzone--over');
    });

    window.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
    });

    window.addEventListener('dragleave', (e) => {
      e.preventDefault();
      dragDepth -= 1;
      if (dragDepth <= 0) {
        dragDepth = 0;
        app.classList.remove('zm-app--dragover');
        const dz = $('dropzone');
        if (dz) dz.classList.remove('zm-dropzone--over');
      }
    });

    window.addEventListener('drop', (e) => {
      e.preventDefault();
      dragDepth = 0;
      app.classList.remove('zm-app--dragover');
      const dz = $('dropzone');
      if (dz) dz.classList.remove('zm-dropzone--over');

      const files = [...(e.dataTransfer.files || [])];
      const zipFile = files.find(f => f.name.toLowerCase().endsWith('.zip'));

      if (!zipFile) {
        toast('ZIP 파일만 열 수 있습니다', 'warning');
        return;
      }

      // Electron에서는 file.path가 절대경로를 제공
      const filePath = zipFile.path;
      if (!filePath) {
        toast('파일 경로를 가져올 수 없습니다', 'error');
        return;
      }
      openZipFile(filePath);
    });
  }

  // ─────────────────────────────────────────────
  // 이벤트 바인딩
  // ─────────────────────────────────────────────
  function bindEvents() {
    // 창 제어
    $('btn-minimize').addEventListener('click', () => api.minimize());
    $('btn-maximize').addEventListener('click', () => api.maximizeToggle());
    $('btn-close').addEventListener('click', () => api.close());

    // 툴바
    $('btn-open').addEventListener('click', openViaDialog);
    $('btn-target').addEventListener('click', pickTargetFolder);
    $('btn-quick').addEventListener('click', () => {
      if ($('btn-quick').dataset.disabled === 'true') return;
      quickExtract();
    });
    $('btn-settings').addEventListener('click', openSettingsModal);

    // 최근 해제 위치 드롭다운 (캐럿)
    $('btn-target-caret').addEventListener('click', (e) => {
      e.stopPropagation();
      toggleTargetDropdown();
    });
    $('target-dropdown-pick').addEventListener('click', async () => {
      closeTargetDropdown();
      await pickTargetFolder();
    });
    // 바깥 클릭 → 닫기
    document.addEventListener('click', (e) => {
      if (!isTargetDropdownOpen()) return;
      const dd = $('target-dropdown');
      const caret = $('btn-target-caret');
      if (!dd.contains(e.target) && !caret.contains(e.target)) {
        closeTargetDropdown();
      }
    });
    // 창 리사이즈 → 닫기 (위치 재계산 생략)
    window.addEventListener('resize', () => {
      if (isTargetDropdownOpen()) closeTargetDropdown();
    });

    // 상태바 해제 위치 클릭 → 탐색기 열기
    $('status-target').addEventListener('click', () => {
      const p = state.targetFolder || state.settings?.lastTargetFolder;
      if (p) api.openFolder(p);
    });

    // 드롭존 버튼
    $('dz-btn-select').addEventListener('click', openViaDialog);
    $('dz-btn-target').addEventListener('click', pickTargetFolder);

    // 파일헤더
    $('fh-close').addEventListener('click', () => {
      if (state.isExtracting) {
        toast('압축 해제 중에는 닫을 수 없습니다', 'warning');
        return;
      }
      showEmptyState();
    });
    $('fh-check').addEventListener('click', () => {
      if (state.isExtracting) return;
      state.ignoreTopFolder = !state.ignoreTopFolder;
      renderFileHeader();
      renderTree();
    });

    // 배너
    $('banner-close').addEventListener('click', hideBanner);
    $('banner-open').addEventListener('click', async () => {
      if (state.detectedZip) {
        const p = state.detectedZip.filePath;
        hideBanner();
        await openZipFile(p);
      }
    });
    $('banner-quick').addEventListener('click', async () => {
      if (!state.detectedZip) return;
      const p = state.detectedZip.filePath;
      hideBanner();
      await openZipFile(p);
      let target = state.targetFolder || state.settings?.lastTargetFolder;
      if (!target) target = await pickTargetFolder();
      if (target) await extractCurrentZip(target);
    });

    // 설정 모달
    $('settings-close').addEventListener('click', closeSettingsModal);
    $('settings-cancel').addEventListener('click', closeSettingsModal);
    $('settings-save').addEventListener('click', saveSettingsFromForm);

    qsa('.zm-modal__tab').forEach(tab => {
      tab.addEventListener('click', () => switchTab(tab.dataset.tab));
    });

    qsa('.zm-check[data-key]').forEach(el => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        el.classList.toggle('zm-check--on');
      });
    });

    // 모달 바깥 클릭 → 닫기
    $('settings-modal').addEventListener('click', (e) => {
      if (e.target === $('settings-modal')) closeSettingsModal();
    });

    // 단축키
    document.addEventListener('keydown', (e) => {
      // Ctrl+O: 파일 열기
      if (e.ctrlKey && !e.shiftKey && (e.key === 'o' || e.key === 'O')) {
        e.preventDefault();
        openViaDialog();
      }
      // Ctrl+Shift+E: 빠른 해제
      else if (e.ctrlKey && e.shiftKey && (e.key === 'e' || e.key === 'E')) {
        e.preventDefault();
        if ($('btn-quick').dataset.disabled !== 'true') quickExtract();
      }
      // Esc: 드롭다운 → 모달 → 배너 → 파일 닫기
      else if (e.key === 'Escape') {
        if (isTargetDropdownOpen()) {
          closeTargetDropdown();
        } else if (!$('settings-modal').classList.contains('hidden')) {
          closeSettingsModal();
        } else if (!$('banner').classList.contains('hidden')) {
          hideBanner();
        } else if (state.currentZipPath && !state.isExtracting) {
          showEmptyState();
        }
      }
    });
  }

  async function openViaDialog() {
    const path = await api.openZipDialog();
    if (path) await openZipFile(path);
  }

  // ─────────────────────────────────────────────
  // 메인 프로세스 이벤트
  // ─────────────────────────────────────────────
  function bindMainEvents() {
    api.onOpenZipFile(async (zipPath) => {
      await openZipFile(zipPath);
    });

    api.onNewZipDetected(({ filePath, fileName }) => {
      showDetectedBanner(filePath, fileName);
    });

    api.onAutoExtractComplete(({ zipPath, targetFolder }) => {
      toast(`자동 해제 완료: ${pathBasename(zipPath)}`, 'success');
    });

    api.onSettingsUpdated(async (newSettings) => {
      state.settings = newSettings;
      updateWatchIndicator();
    });

    api.onExtractProgress(({ current, total, currentFile }) => {
      if (!state.isExtracting) return;
      const pct = total > 0 ? Math.round((current / total) * 100) : 0;
      $('fh-progress-percent').textContent = `${pct}%`;
      $('fh-progress-file').textContent = currentFile || '—';
      $('fh-progress-count').textContent = `${current} / ${total}개`;
      $('fh-progress-bar').style.width = `${pct}%`;
      updateStatusBar({ status: `압축 해제 중… ${pct}%` });
    });

    api.onWindowStateChanged(({ maximized }) => {
      // 필요 시 최대화 아이콘 변경 처리
    });
  }

  // ─────────────────────────────────────────────
  // 부트스트랩
  // ─────────────────────────────────────────────
  async function init() {
    injectStaticIcons();
    bindEvents();
    bindMainEvents();
    setupDragAndDrop();

    try {
      state.settings = await api.getSettings();
      if (state.settings?.lastTargetFolder) {
        state.targetFolder = state.settings.lastTargetFolder;
      }
      updateWatchIndicator();
      updateStatusBar({ status: '준비됨' });
    } catch (err) {
      console.error('설정 로드 실패:', err);
    }

    showEmptyState();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
