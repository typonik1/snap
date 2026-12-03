export {};

interface ElectronAPI {
  getSettings: () => Promise<{
    hotkey: string;
    saveFormat: string;
    savePath: string;
    autoStart: boolean;
    aspectRatio: string;
    lastUsedSaveMethod: string;
  }>;
  setSetting: (key: string, value: any) => Promise<boolean>;
  captureScreenshot: () => Promise<void>;
  selectFolder: () => Promise<string | null>;
  testHotkey: (hotkey: string) => Promise<boolean>;
  minimizeWindow: () => Promise<void>;
  closeWindow: () => Promise<void>;
  onSelectionSettings: (callback: (settings: any) => void) => void;
  sendSelection: (selection: { x: number; y: number; width: number; height: number }) => void;
  sendCancel: () => void;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
