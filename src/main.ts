import { app, BrowserWindow, screen } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import started from 'electron-squirrel-startup';

// Handle creating/removing shortcuts on Windows when installing/uninstalling.
if (started) {
  app.quit();
}

// Remember the window size/position between runs (saved in the user's app-data folder).
interface WindowState {
  x?: number;
  y?: number;
  width: number;
  height: number;
  maximized: boolean;
}

const MIN_WIDTH = 1100;
const MIN_HEIGHT = 680;
const stateFile = () => path.join(app.getPath('userData'), 'window-state.json');

function loadWindowState(): WindowState | null {
  try {
    const saved = JSON.parse(fs.readFileSync(stateFile(), 'utf8')) as WindowState;
    // Only reuse the position if it is still on a connected screen
    if (saved.x !== undefined && saved.y !== undefined) {
      const visible = screen.getAllDisplays().some(({ workArea: a }) =>
        saved.x! >= a.x &&
        saved.y! >= a.y &&
        saved.x! < a.x + a.width &&
        saved.y! < a.y + a.height,
      );
      if (!visible) {
        delete saved.x;
        delete saved.y;
      }
    }
    return saved;
  } catch {
    return null;
  }
}

function saveWindowState(win: BrowserWindow) {
  try {
    const bounds = win.getNormalBounds();
    const state: WindowState = { ...bounds, maximized: win.isMaximized() };
    fs.writeFileSync(stateFile(), JSON.stringify(state));
  } catch {
    // not important enough to interrupt closing
  }
}

const createWindow = () => {
  const saved = loadWindowState();
  const { workAreaSize } = screen.getPrimaryDisplay();

  // Create the browser window.
  const mainWindow = new BrowserWindow({
    x: saved?.x,
    y: saved?.y,
    width: Math.max(saved?.width ?? Math.min(1440, workAreaSize.width), MIN_WIDTH),
    height: Math.max(saved?.height ?? Math.min(900, workAreaSize.height), MIN_HEIGHT),
    minWidth: MIN_WIDTH,
    minHeight: MIN_HEIGHT,
    title: 'AutoGear POS',
    show: false, // shown once ready, so there's no white flash
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
    },
  });

  mainWindow.once('ready-to-show', () => {
    // First run (nothing saved) or last closed maximised: open maximised
    if (!saved || saved.maximized) mainWindow.maximize();
    mainWindow.show();
  });

  mainWindow.on('close', () => saveWindowState(mainWindow));

  // and load the index.html of the app.
  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(
      path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`),
    );
  }

  // Developer tools only while developing, never for shop staff using the installed app
  if (!app.isPackaged) {
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  }
};

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  createWindow();

  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
