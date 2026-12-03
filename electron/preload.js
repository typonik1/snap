const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  getSettings: () => ipcRenderer.invoke('get-settings'),
  setSetting: (key, value) => ipcRenderer.invoke('set-setting', { key, value }),
  captureScreenshot: () => ipcRenderer.invoke('capture-screenshot'),
  selectFolder: () => ipcRenderer.invoke('select-folder'),
  testHotkey: (hotkey) => ipcRenderer.invoke('test-hotkey', hotkey),
  minimizeWindow: () => ipcRenderer.invoke('minimize-window'),
  closeWindow: () => ipcRenderer.invoke('close-window'),
  onSelectionSettings: (callback) => {
    ipcRenderer.on('selection-settings', (event, settings) => callback(settings));
  },
  sendSelection: (selection) => {
    ipcRenderer.send('selection-complete', selection);
  },
  sendCancel: () => {
    ipcRenderer.send('selection-cancel');
  }
});
