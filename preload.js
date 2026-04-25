/**
 * ZIP Manager — Preload Script
 * 렌더러에 안전하게 노출되는 API (contextBridge)
 */

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // ───── 창 제어 ─────
  minimize: () => ipcRenderer.send('window-minimize'),
  maximizeToggle: () => ipcRenderer.send('window-maximize-toggle'),
  close: () => ipcRenderer.send('window-close'),
  isMaximized: () => ipcRenderer.invoke('is-window-maximized'),

  // ───── 파일/폴더 대화상자 ─────
  openZipDialog: () => ipcRenderer.invoke('open-zip-dialog'),
  selectFolderDialog: (title) => ipcRenderer.invoke('select-folder-dialog', title),

  // ───── ZIP 작업 ─────
  readZip: (zipPath) => ipcRenderer.invoke('read-zip', zipPath),
  extractZip: (args) => ipcRenderer.invoke('extract-zip', args),

  // ───── 설정 ─────
  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),

  // ───── 최근 해제 폴더 ─────
  setTargetFolder: (folder) => ipcRenderer.invoke('set-target-folder', folder),
  removeRecentTargetFolder: (folder) => ipcRenderer.invoke('remove-recent-target-folder', folder),

  // ───── 폴더 ─────
  getDownloadsPath: () => ipcRenderer.invoke('get-downloads-path'),
  openFolder: (folderPath) => ipcRenderer.send('open-folder', folderPath),
  openFileLocation: (filePath) => ipcRenderer.send('open-file-location', filePath),

  // ───── 감시 폴더 ─────
  addWatchFolder: () => ipcRenderer.invoke('add-watch-folder'),
  removeWatchFolder: (folder) => ipcRenderer.invoke('remove-watch-folder', folder),

  // ───── 앱 정보/종료 ─────
  getAppInfo: () => ipcRenderer.invoke('get-app-info'),
  quitApp: () => ipcRenderer.send('quit-app'),

  // ───── 이벤트 구독 ─────
  onOpenZipFile: (cb) => ipcRenderer.on('open-zip-file', (_, p) => cb(p)),
  onNewZipDetected: (cb) => ipcRenderer.on('new-zip-detected', (_, d) => cb(d)),
  onAutoExtractComplete: (cb) => ipcRenderer.on('auto-extract-complete', (_, d) => cb(d)),
  onSettingsUpdated: (cb) => ipcRenderer.on('settings-updated', (_, s) => cb(s)),
  onExtractProgress: (cb) => ipcRenderer.on('extract-progress', (_, p) => cb(p)),
  onWindowStateChanged: (cb) => ipcRenderer.on('window-state-changed', (_, s) => cb(s))
});
