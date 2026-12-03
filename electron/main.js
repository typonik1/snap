const { app, BrowserWindow, globalShortcut, ipcMain, Tray, Menu, screen, clipboard, nativeImage, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const screenshot = require('screenshot-desktop');
const sharp = require('sharp');
const { jsPDF } = require('jspdf');
const Store = require('electron-store');

const store = new Store({
  defaults: {
    hotkey: 'PrintScreen',
    saveFormat: 'png',
    savePath: path.join(app.getPath('pictures'), 'Screenshots'),
    autoStart: false,
    aspectRatio: 'free',
    lastUsedSaveMethod: 'clipboard'
  }
});

let mainWindow = null;
let tray = null;
let selectionWindow = null;
let isCapturing = false;

// Ensure save directory exists
function ensureSaveDir() {
  const savePath = store.get('savePath');
  if (!fs.existsSync(savePath)) {
    fs.mkdirSync(savePath, { recursive: true });
  }
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 480,
    height: 620,
    resizable: false,
    frame: false,
    transparent: true,
    alwaysOnTop: false,
    skipTaskbar: false,
    icon: path.join(__dirname, '..', 'public', 'icon.svg'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  // Load the React app
  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:3000');
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.on('close', (e) => {
    e.preventDefault();
    mainWindow.hide();
  });
}

function createTray() {
  const iconPath = path.join(__dirname, '..', 'public', 'icon.svg');
  
  // Create tray with icon
  try {
    if (fs.existsSync(iconPath)) {
      tray = new Tray(iconPath);
    } else {
      // Create a simple colored icon as fallback
      const iconBuffer = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><rect width="16" height="16" rx="3" fill="#3b82f6"/><rect x="3" y="5" width="10" height="7" rx="1" fill="white"/></svg>`);
      const img = nativeImage.createFromBuffer(iconBuffer);
      tray = new Tray(img);
    }
  } catch (e) {
    // Fallback: create empty tray
    tray = new Tray(nativeImage.createEmpty());
  }

  const contextMenu = Menu.buildFromTemplate([
    {
      label: '📸 SnapShot Tool',
      enabled: false
    },
    { type: 'separator' },
    {
      label: '⌨️ Сделать скриншот',
      accelerator: store.get('hotkey'),
      click: () => startCapture()
    },
    { type: 'separator' },
    {
      label: '⚙️ Настройки',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        }
      }
    },
    {
      label: '📂 Открыть папку скриншотов',
      click: () => {
        const savePath = store.get('savePath');
        ensureSaveDir();
        require('electron').shell.openPath(savePath);
      }
    },
    { type: 'separator' },
    {
      label: '❌ Выход',
      click: () => {
        app.isQuitting = true;
        app.quit();
      }
    }
  ]);

  tray.setToolTip('SnapShot Tool');
  tray.setContextMenu(contextMenu);
  
  tray.on('double-click', () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

function createSelectionWindow(displayBounds) {
  return new Promise((resolve) => {
    selectionWindow = new BrowserWindow({
      x: displayBounds.x,
      y: displayBounds.y,
      width: displayBounds.width,
      height: displayBounds.height,
      frame: false,
      transparent: true,
      alwaysOnTop: true,
      skipTaskbar: true,
      resizable: false,
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false
      }
    });

    selectionWindow.loadFile(path.join(__dirname, 'selection.html'));
    selectionWindow.setAlwaysOnTop(true, 'screen-saver');
    
    // Send settings to selection window
    selectionWindow.webContents.on('did-finish-load', () => {
      selectionWindow.webContents.send('selection-settings', {
        aspectRatio: store.get('aspectRatio'),
        screenWidth: displayBounds.width,
        screenHeight: displayBounds.height
      });
    });

    ipcMain.once('selection-complete', (event, selection) => {
      if (selectionWindow && !selectionWindow.isDestroyed()) {
        selectionWindow.destroy();
      }
      selectionWindow = null;
      resolve(selection);
    });

    ipcMain.once('selection-cancel', () => {
      if (selectionWindow && !selectionWindow.isDestroyed()) {
        selectionWindow.destroy();
      }
      selectionWindow = null;
      resolve(null);
    });
  });
}

async function startCapture() {
  if (isCapturing) return;
  isCapturing = true;

  try {
    const primaryDisplay = screen.getPrimaryDisplay();
    const displayBounds = primaryDisplay.bounds;

    // Hide main window during capture
    if (mainWindow) mainWindow.hide();

    // Small delay to ensure window is hidden
    await new Promise(r => setTimeout(r, 200));

    // Take full screenshot first
    const fullScreenshot = await screenshot({ format: 'png' });
    
    // Show selection overlay
    const selection = await createSelectionWindow(displayBounds);
    
    if (!selection) {
      isCapturing = false;
      return;
    }

    // Crop the screenshot based on selection
    const croppedImage = await sharp(fullScreenshot)
      .extract({
        left: selection.x,
        top: selection.y,
        width: selection.width,
        height: selection.height
      })
      .toBuffer();

    const saveFormat = store.get('saveFormat');
    const saveMethod = store.get('lastUsedSaveMethod');

    if (saveMethod === 'clipboard') {
      // Save to clipboard
      const img = nativeImage.createFromBuffer(croppedImage);
      clipboard.writeImage(img);
      showNotification('Скриншот скопирован в буфер обмена!');
    } else {
      // Save to file
      ensureSaveDir();
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const savePath = store.get('savePath');
      
      if (saveFormat === 'pdf') {
        const img = nativeImage.createFromBuffer(croppedImage);
        const imgSize = img.getSize();
        const pdf = new jsPDF({
          orientation: imgSize.width > imgSize.height ? 'landscape' : 'portrait',
          unit: 'px',
          format: [imgSize.width, imgSize.height]
        });
        const dataUrl = `data:image/png;base64,${croppedImage.toString('base64')}`;
        pdf.addImage(dataUrl, 'PNG', 0, 0, imgSize.width, imgSize.height);
        const pdfBuffer = Buffer.from(pdf.output('arraybuffer'));
        const filePath = path.join(savePath, `screenshot_${timestamp}.pdf`);
        fs.writeFileSync(filePath, pdfBuffer);
      } else {
        const ext = saveFormat;
        const filePath = path.join(savePath, `screenshot_${timestamp}.${ext}`);
        
        let outputBuffer;
        if (ext === 'jpg' || ext === 'jpeg') {
          outputBuffer = await sharp(croppedImage).jpeg({ quality: 95 }).toBuffer();
        } else {
          outputBuffer = await sharp(croppedImage).png().toBuffer();
        }
        fs.writeFileSync(filePath, outputBuffer);
      }
      
      showNotification(`Скриншот сохранён: screenshot_${timestamp}.${saveFormat}`);
    }

  } catch (error) {
    console.error('Capture error:', error);
    showNotification('Ошибка при создании скриншота');
  } finally {
    isCapturing = false;
    if (mainWindow) mainWindow.show();
  }
}

function showNotification(body) {
  if (tray) {
    tray.displayBalloon({
      title: 'SnapShot Tool',
      content: body,
      noSound: true
    });
  }
}

function registerHotkey() {
  globalShortcut.unregisterAll();
  const hotkey = store.get('hotkey');
  
  try {
    globalShortcut.register(hotkey, () => {
      startCapture();
    });
  } catch (e) {
    console.error('Failed to register hotkey:', hotkey, e);
  }
}

// Auto-start management
function setAutoStart(enable) {
  app.setLoginItemSettings({
    openAtLogin: enable,
    path: app.getPath('exe')
  });
}

// IPC Handlers
ipcMain.handle('get-settings', () => {
  return {
    hotkey: store.get('hotkey'),
    saveFormat: store.get('saveFormat'),
    savePath: store.get('savePath'),
    autoStart: store.get('autoStart'),
    aspectRatio: store.get('aspectRatio'),
    lastUsedSaveMethod: store.get('lastUsedSaveMethod')
  };
});

ipcMain.handle('set-setting', (event, { key, value }) => {
  store.set(key, value);
  
  if (key === 'hotkey') {
    registerHotkey();
  }
  if (key === 'autoStart') {
    setAutoStart(value);
  }
  if (key === 'savePath') {
    ensureSaveDir();
  }
  
  return true;
});

ipcMain.handle('capture-screenshot', () => {
  startCapture();
});

ipcMain.handle('select-folder', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
    title: 'Выберите папку для сохранения скриншотов'
  });
  if (!result.canceled && result.filePaths.length > 0) {
    return result.filePaths[0];
  }
  return null;
});

ipcMain.handle('test-hotkey', (event, hotkey) => {
  try {
    const ret = globalShortcut.isRegistered(hotkey);
    return !ret; // true if available
  } catch {
    return false;
  }
});

ipcMain.handle('minimize-window', () => {
  if (mainWindow) mainWindow.hide();
});

ipcMain.handle('close-window', () => {
  if (mainWindow) mainWindow.hide();
});

// App lifecycle
app.whenReady().then(() => {
  ensureSaveDir();
  createMainWindow();
  createTray();
  registerHotkey();
  
  if (store.get('autoStart')) {
    setAutoStart(true);
  }
});

app.on('window-all-closed', (e) => {
  // Don't quit - keep in tray
});

app.on('before-quit', () => {
  app.isQuitting = true;
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});
