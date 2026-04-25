/**
 * ZIP Manager — Main Process
 * -------------------------------------------------------------
 * - BrowserWindow + Tray 관리
 * - ZIP 읽기/해제 (adm-zip)
 * - 다운로드 폴더 감시 (chokidar)
 * - 설정 영구 저장 (electron-store)
 * - Single Instance + CLI 인자 처리 (--extract-here / --extract-to-folder)
 * - IPC 핸들러
 */

const { app, BrowserWindow, Tray, Menu, ipcMain, dialog, shell, Notification, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const AdmZip = require('adm-zip');
const chokidar = require('chokidar');
const Store = require('electron-store');

// ──────────────────────────────────────────────
// 설정 저장소
// ──────────────────────────────────────────────
const store = new Store({
  defaults: {
    settings: {
      // 일반
      openFolderAfterExtract: true,
      overwriteMode: 'ask',          // 'always' | 'ask' | 'never'
      lastTargetFolder: null,
      recentTargetFolders: [],       // 최근 해제 폴더 (LRU, 최대 10개)
      deleteZipAfterExtract: false,
      // 트레이
      minimizeToTray: true,
      startMinimized: false,
      showNotifications: true,
      // 감시
      watchDownloads: true,
      watchFolders: [],
      autoExtract: false
    }
  }
});

// ──────────────────────────────────────────────
// 최근 해제 폴더 관리 (LRU, 최대 10개)
// ──────────────────────────────────────────────
const RECENT_TARGETS_MAX = 10;

function addToRecentTargets(folder) {
  if (!folder) return;
  const current = store.get('settings.recentTargetFolders') || [];
  const next = [folder, ...current.filter(f => f !== folder)].slice(0, RECENT_TARGETS_MAX);
  store.set('settings.recentTargetFolders', next);
  store.set('settings.lastTargetFolder', folder);
}

function removeFromRecentTargets(folder) {
  const current = store.get('settings.recentTargetFolders') || [];
  const next = current.filter(f => f !== folder);
  store.set('settings.recentTargetFolders', next);
  if (store.get('settings.lastTargetFolder') === folder) {
    store.set('settings.lastTargetFolder', next[0] || null);
  }
}

// ──────────────────────────────────────────────
// 전역 상태
// ──────────────────────────────────────────────
let mainWindow = null;
let tray = null;
let watcher = null;
let isQuitting = false;
let pendingZipPath = null;       // 앱 시작 시 열어야 할 ZIP
let pendingCliMode = null;       // 'extract-here' | 'extract-to-folder' | null

// ──────────────────────────────────────────────
// CLI 인자 파싱
// ──────────────────────────────────────────────
function parseCliArgs(argv) {
  // argv[0]=exe, argv[1..]=실제 인자. dev 모드에서는 argv[0]=electron, argv[1]=.
  const args = argv.slice(app.isPackaged ? 1 : 2);
  let mode = null;
  let zipPath = null;

  for (const arg of args) {
    if (arg === '--extract-here') {
      mode = 'extract-here';
    } else if (arg === '--extract-to-folder') {
      mode = 'extract-to-folder';
    } else if (arg.toLowerCase().endsWith('.zip') && fs.existsSync(arg)) {
      zipPath = path.resolve(arg);
    }
  }

  return { mode, zipPath };
}

// ──────────────────────────────────────────────
// Single Instance
// ──────────────────────────────────────────────
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
} else {
  // 최초 실행 시 CLI 파싱
  const parsed = parseCliArgs(process.argv);
  pendingCliMode = parsed.mode;
  pendingZipPath = parsed.zipPath;

  app.on('second-instance', async (event, argv) => {
    // 이미 실행 중인 앱의 두 번째 인스턴스 → 기존 앱으로 전달
    const { mode, zipPath } = parseCliArgs(argv);

    if (mode && zipPath) {
      // 컨텍스트 메뉴 명령은 UI 없이 백그라운드 처리
      try {
        await handleContextMenuExtract(zipPath, mode);
      } catch (err) {
        console.error('컨텍스트 메뉴 해제 실패:', err);
      }
      return;
    }

    if (zipPath) {
      // 파일 더블클릭 → 기존 창으로 전달
      if (mainWindow) {
        showMainWindow();
        mainWindow.webContents.send('open-zip-file', zipPath);
      }
    } else {
      // 그냥 재실행 → 창 복원
      showMainWindow();
    }
  });
}

// ──────────────────────────────────────────────
// 메인 윈도우
// ──────────────────────────────────────────────
function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 900,
    height: 600,
    minWidth: 720,
    minHeight: 480,
    frame: false,
    backgroundColor: '#1e1e1e',
    show: false,
    icon: path.join(__dirname, 'assets', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'));

  mainWindow.once('ready-to-show', () => {
    const settings = store.get('settings');
    if (!settings.startMinimized) {
      mainWindow.show();
    }

    // 대기중인 ZIP 파일이 있으면 열기
    if (pendingZipPath && !pendingCliMode) {
      mainWindow.webContents.send('open-zip-file', pendingZipPath);
      pendingZipPath = null;
    }
  });

  // X 버튼 → 트레이로 최소화 (옵션)
  mainWindow.on('close', (e) => {
    const settings = store.get('settings');
    if (!isQuitting && settings.minimizeToTray) {
      e.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // 최대화 상태 변경 알림 (타이틀바 버튼 갱신용)
  mainWindow.on('maximize', () => {
    mainWindow.webContents.send('window-state-changed', { maximized: true });
  });
  mainWindow.on('unmaximize', () => {
    mainWindow.webContents.send('window-state-changed', { maximized: false });
  });
}

function showMainWindow() {
  if (!mainWindow) {
    createMainWindow();
    return;
  }
  if (mainWindow.isMinimized()) mainWindow.restore();
  if (!mainWindow.isVisible()) mainWindow.show();
  mainWindow.focus();
}

// ──────────────────────────────────────────────
// 시스템 트레이
// ──────────────────────────────────────────────
function createTray() {
  const iconPath = path.join(__dirname, 'assets', 'tray-icon.png');
  let trayImage;
  try {
    trayImage = nativeImage.createFromPath(iconPath);
    if (trayImage.isEmpty()) {
      // 폴백: 기본 아이콘
      trayImage = nativeImage.createFromPath(path.join(__dirname, 'assets', 'icon.png'));
    }
  } catch {
    trayImage = nativeImage.createEmpty();
  }

  tray = new Tray(trayImage);
  tray.setToolTip('ZIP Manager');

  updateTrayMenu();

  tray.on('double-click', () => showMainWindow());
  tray.on('click', () => showMainWindow());
}

function updateTrayMenu() {
  if (!tray) return;
  const settings = store.get('settings');
  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'ZIP Manager 열기',
      click: () => showMainWindow()
    },
    { type: 'separator' },
    {
      label: '다운로드 감시',
      type: 'checkbox',
      checked: !!settings.watchDownloads,
      click: () => {
        const next = !store.get('settings.watchDownloads');
        store.set('settings.watchDownloads', next);
        restartWatcher();
        updateTrayMenu();
        if (mainWindow) mainWindow.webContents.send('settings-updated', store.get('settings'));
      }
    },
    { type: 'separator' },
    {
      label: '종료',
      click: () => {
        isQuitting = true;
        app.quit();
      }
    }
  ]);
  tray.setContextMenu(contextMenu);
}

// ──────────────────────────────────────────────
// 폴더 감시 (chokidar)
// ──────────────────────────────────────────────
function getDownloadsPath() {
  return app.getPath('downloads');
}

function restartWatcher() {
  if (watcher) {
    watcher.close().catch(() => {});
    watcher = null;
  }

  const settings = store.get('settings');
  const paths = [];
  if (settings.watchDownloads) paths.push(getDownloadsPath());
  if (Array.isArray(settings.watchFolders)) paths.push(...settings.watchFolders);

  if (paths.length === 0) return;

  watcher = chokidar.watch(paths, {
    ignored: /(^|[\/\\])\../,
    persistent: true,
    ignoreInitial: true,
    depth: 0,
    awaitWriteFinish: {
      stabilityThreshold: 800,
      pollInterval: 100
    }
  });

  watcher.on('add', async (filePath) => {
    if (!filePath.toLowerCase().endsWith('.zip')) return;

    const fileName = path.basename(filePath);

    if (settings.showNotifications && Notification.isSupported()) {
      new Notification({
        title: '새 ZIP 파일 감지됨',
        body: fileName
      }).show();
    }

    if (settings.autoExtract && settings.lastTargetFolder) {
      try {
        await extractZip(filePath, settings.lastTargetFolder, { ignoreTopFolder: true });
        if (mainWindow) {
          mainWindow.webContents.send('auto-extract-complete', {
            zipPath: filePath,
            targetFolder: settings.lastTargetFolder
          });
        }
        if (settings.showNotifications && Notification.isSupported()) {
          new Notification({
            title: '자동 압축 해제 완료',
            body: fileName
          }).show();
        }
      } catch (err) {
        console.error('자동 해제 실패:', err);
      }
    } else if (mainWindow) {
      mainWindow.webContents.send('new-zip-detected', { filePath, fileName });
    }
  });

  watcher.on('error', (err) => console.error('Watcher error:', err));
}

// ──────────────────────────────────────────────
// ZIP 유틸리티
// ──────────────────────────────────────────────
function readZipInfo(zipPath) {
  const zip = new AdmZip(zipPath);
  const entries = zip.getEntries();

  let totalSize = 0;
  let compressedSize = 0;
  let fileCount = 0;
  let folderCount = 0;
  const files = [];

  for (const entry of entries) {
    const isFolder = entry.isDirectory;
    if (isFolder) folderCount += 1;
    else {
      fileCount += 1;
      totalSize += entry.header.size;
      compressedSize += entry.header.compressedSize;
    }

    files.push({
      name: entry.entryName,
      isDirectory: isFolder,
      size: entry.header.size,
      compressedSize: entry.header.compressedSize,
      time: entry.header.time
    });
  }

  // 최상위 단일 폴더 감지
  const topLevelSet = new Set();
  for (const entry of entries) {
    const parts = entry.entryName.split('/').filter(Boolean);
    if (parts.length > 0) topLevelSet.add(parts[0]);
  }
  const topLevels = [...topLevelSet];
  const singleTopFolder = (topLevels.length === 1 && entries.some(e =>
    e.isDirectory && e.entryName.replace(/\/$/, '') === topLevels[0]
  )) ? topLevels[0] : null;

  const stats = {
    fileCount,
    folderCount,
    totalSize,
    compressedSize,
    ratio: totalSize > 0 ? compressedSize / totalSize : 1
  };

  return { files, stats, singleTopFolder };
}

/**
 * ZIP 해제
 * @param {string} zipPath
 * @param {string} targetFolder
 * @param {object} opts
 *   - ignoreTopFolder: boolean — 단일 최상위 폴더 무시
 *   - overwriteMode: 'always' | 'ask' | 'never'
 *   - onProgress: (p) => void  { current, total, currentFile }
 */
async function extractZip(zipPath, targetFolder, opts = {}) {
  const {
    ignoreTopFolder = true,
    overwriteMode = 'always',
    onProgress = null
  } = opts;

  const zip = new AdmZip(zipPath);
  const entries = zip.getEntries();

  // 최상위 폴더 감지
  let topFolder = null;
  if (ignoreTopFolder) {
    const topLevelSet = new Set();
    for (const entry of entries) {
      const parts = entry.entryName.split('/').filter(Boolean);
      if (parts.length > 0) topLevelSet.add(parts[0]);
    }
    if (topLevelSet.size === 1) {
      topFolder = [...topLevelSet][0];
    }
  }

  // 폴더 생성 보장
  if (!fs.existsSync(targetFolder)) {
    fs.mkdirSync(targetFolder, { recursive: true });
  }

  const fileEntries = entries.filter(e => !e.isDirectory);
  let processed = 0;

  for (const entry of entries) {
    let relPath = entry.entryName;
    if (topFolder) {
      if (relPath === topFolder + '/' || relPath === topFolder) continue;
      if (relPath.startsWith(topFolder + '/')) {
        relPath = relPath.substring(topFolder.length + 1);
      }
    }
    if (!relPath) continue;

    const destPath = path.join(targetFolder, relPath);

    // 경로 탈출 방어 (Zip Slip)
    const resolvedDest = path.resolve(destPath);
    const resolvedTarget = path.resolve(targetFolder);
    if (!resolvedDest.startsWith(resolvedTarget + path.sep) && resolvedDest !== resolvedTarget) {
      console.warn('Zip Slip 차단:', entry.entryName);
      continue;
    }

    if (entry.isDirectory) {
      fs.mkdirSync(destPath, { recursive: true });
      continue;
    }

    // 덮어쓰기 처리
    if (fs.existsSync(destPath)) {
      if (overwriteMode === 'never') continue;
      // 'ask' 모드는 렌더러에서 확인 후 내려옴 → 여기서는 overwriteMode=always로 치환되어 옴
    }

    // 부모 폴더 생성
    fs.mkdirSync(path.dirname(destPath), { recursive: true });

    // 파일 쓰기
    const data = entry.getData();
    fs.writeFileSync(destPath, data);

    processed += 1;
    if (onProgress) {
      onProgress({
        current: processed,
        total: fileEntries.length,
        currentFile: relPath
      });
    }
  }

  return { success: true, targetFolder, fileCount: processed };
}

// ──────────────────────────────────────────────
// 컨텍스트 메뉴 해제 (UI 없이)
// ──────────────────────────────────────────────
async function handleContextMenuExtract(zipPath, mode) {
  const zipDir = path.dirname(zipPath);
  const zipBase = path.basename(zipPath, path.extname(zipPath));

  let targetFolder;
  if (mode === 'extract-here') {
    targetFolder = zipDir;
  } else if (mode === 'extract-to-folder') {
    targetFolder = path.join(zipDir, zipBase);
    if (!fs.existsSync(targetFolder)) {
      fs.mkdirSync(targetFolder, { recursive: true });
    }
  }

  const settings = store.get('settings');
  try {
    await extractZip(zipPath, targetFolder, {
      ignoreTopFolder: mode === 'extract-here', // "여기에 풀기"일 때만 최상위 무시
      overwriteMode: 'always'
    });

    if (settings.showNotifications && Notification.isSupported()) {
      new Notification({
        title: '압축 해제 완료',
        body: path.basename(zipPath)
      }).show();
    }

    if (settings.openFolderAfterExtract) {
      shell.openPath(targetFolder);
    }
  } catch (err) {
    if (Notification.isSupported()) {
      new Notification({
        title: '압축 해제 실패',
        body: err.message
      }).show();
    }
  }

  // UI가 없는 상태면 종료
  if (!mainWindow || !mainWindow.isVisible()) {
    setTimeout(() => {
      if (!mainWindow || !mainWindow.isVisible()) {
        isQuitting = true;
        app.quit();
      }
    }, 2500);
  }
}

// ──────────────────────────────────────────────
// IPC 핸들러
// ──────────────────────────────────────────────
function registerIpcHandlers() {
  // 창 제어
  ipcMain.on('window-minimize', () => mainWindow?.minimize());
  ipcMain.on('window-maximize-toggle', () => {
    if (!mainWindow) return;
    if (mainWindow.isMaximized()) mainWindow.unmaximize();
    else mainWindow.maximize();
  });
  ipcMain.on('window-close', () => mainWindow?.close());

  // 파일 대화상자
  ipcMain.handle('open-zip-dialog', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'ZIP 파일 열기',
      filters: [{ name: 'ZIP 파일', extensions: ['zip'] }],
      properties: ['openFile']
    });
    if (result.canceled || result.filePaths.length === 0) return null;
    return result.filePaths[0];
  });

  ipcMain.handle('select-folder-dialog', async (_, title = '해제 위치 선택') => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title,
      properties: ['openDirectory', 'createDirectory']
    });
    if (result.canceled || result.filePaths.length === 0) return null;
    return result.filePaths[0];
  });

  // ZIP 읽기
  ipcMain.handle('read-zip', async (_, zipPath) => {
    try {
      const info = readZipInfo(zipPath);
      return { success: true, zipPath, ...info };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  // ZIP 해제
  ipcMain.handle('extract-zip', async (event, args) => {
    const { zipPath, targetFolder, ignoreTopFolder = true, overwriteMode = 'ask' } = args;
    try {
      // 'ask' 모드는 미구현 (단순화) — 'always'로 처리
      const resolvedOverwrite = overwriteMode === 'ask' ? 'always' : overwriteMode;

      const result = await extractZip(zipPath, targetFolder, {
        ignoreTopFolder,
        overwriteMode: resolvedOverwrite,
        onProgress: (p) => {
          event.sender.send('extract-progress', p);
        }
      });

      // 최근 대상 폴더에 추가 (LRU)
      addToRecentTargets(targetFolder);

      const settings = store.get('settings');

      // 원본 삭제 옵션
      if (settings.deleteZipAfterExtract) {
        try { await shell.trashItem(zipPath); } catch { /* ignore */ }
      }

      // 해제 후 폴더 열기
      if (settings.openFolderAfterExtract) {
        shell.openPath(targetFolder);
      }

      return result;
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  // 설정
  ipcMain.handle('get-settings', () => store.get('settings'));
  ipcMain.handle('save-settings', (_, newSettings) => {
    store.set('settings', { ...store.get('settings'), ...newSettings });
    restartWatcher();
    updateTrayMenu();
    return { success: true };
  });

  // 최근 해제 폴더 관리
  ipcMain.handle('set-target-folder', (_, folder) => {
    addToRecentTargets(folder);
    return { success: true, recentTargetFolders: store.get('settings.recentTargetFolders') };
  });
  ipcMain.handle('remove-recent-target-folder', (_, folder) => {
    removeFromRecentTargets(folder);
    return { success: true, recentTargetFolders: store.get('settings.recentTargetFolders') };
  });

  // 경로/폴더
  ipcMain.handle('get-downloads-path', () => getDownloadsPath());
  ipcMain.on('open-folder', (_, folderPath) => {
    if (folderPath && fs.existsSync(folderPath)) shell.openPath(folderPath);
  });
  ipcMain.on('open-file-location', (_, filePath) => {
    if (filePath && fs.existsSync(filePath)) shell.showItemInFolder(filePath);
  });

  // 감시 폴더 추가/제거
  ipcMain.handle('add-watch-folder', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: '감시할 폴더 선택',
      properties: ['openDirectory']
    });
    if (result.canceled || result.filePaths.length === 0) return null;

    const folder = result.filePaths[0];
    const current = store.get('settings.watchFolders') || [];
    if (!current.includes(folder)) {
      store.set('settings.watchFolders', [...current, folder]);
      restartWatcher();
    }
    return folder;
  });

  ipcMain.handle('remove-watch-folder', (_, folder) => {
    const current = store.get('settings.watchFolders') || [];
    store.set('settings.watchFolders', current.filter(p => p !== folder));
    restartWatcher();
    return { success: true };
  });

  // 앱 정보
  ipcMain.handle('get-app-info', () => ({
    version: app.getVersion(),
    name: app.getName(),
    platform: process.platform
  }));

  // 종료
  ipcMain.on('quit-app', () => {
    isQuitting = true;
    app.quit();
  });

  // 윈도우 최대화 상태
  ipcMain.handle('is-window-maximized', () => !!mainWindow?.isMaximized());
}

// ──────────────────────────────────────────────
// 앱 라이프사이클
// ──────────────────────────────────────────────
app.whenReady().then(async () => {
  // 컨텍스트 메뉴 명령 — GUI 없이 바로 처리 후 종료
  if (pendingCliMode && pendingZipPath) {
    await handleContextMenuExtract(pendingZipPath, pendingCliMode);
    return;
  }

  registerIpcHandlers();
  createMainWindow();
  createTray();
  restartWatcher();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
    else showMainWindow();
  });
});

app.on('window-all-closed', () => {
  // 트레이에 있을 수 있으므로 즉시 종료하지 않음 (Windows/Linux)
  if (process.platform === 'darwin') return;
  if (!tray) app.quit();
});

app.on('before-quit', () => {
  isQuitting = true;
  if (watcher) watcher.close().catch(() => {});
});

// 보안: 새 창 차단
app.on('web-contents-created', (_, contents) => {
  contents.setWindowOpenHandler(() => ({ action: 'deny' }));
});
