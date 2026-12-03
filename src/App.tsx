import { useState, useEffect, useCallback } from 'react';
import { Camera, Settings, Folder, Keyboard, Monitor, Save, Copy, Image, FileText, X, Minus, Check, Power } from 'lucide-react';

const ASPECT_RATIOS = [
  { value: 'free', label: 'Свободное', icon: '⬜' },
  { value: '16:9', label: '16:9', icon: '🖥️' },
  { value: '1:1', label: '1:1', icon: '⬛' },
  { value: '4:3', label: '4:3', icon: '📺' },
  { value: '3:4', label: '3:4', icon: '📱' },
];

const SAVE_FORMATS = [
  { value: 'png', label: 'PNG', icon: <Image size={16} />, desc: 'Без потерь' },
  { value: 'jpg', label: 'JPG', icon: <Image size={16} />, desc: 'Меньше размер' },
  { value: 'pdf', label: 'PDF', icon: <FileText size={16} />, desc: 'Документ' },
];

const HOTKEYS = [
  { value: 'PrintScreen', label: 'Print Screen' },
  { value: 'Ctrl+PrintScreen', label: 'Ctrl + Print Screen' },
  { value: 'Alt+PrintScreen', label: 'Alt + Print Screen' },
  { value: 'Ctrl+Shift+S', label: 'Ctrl + Shift + S' },
  { value: 'Ctrl+Alt+A', label: 'Ctrl + Alt + A' },
  { value: 'F12', label: 'F12' },
  { value: 'Ctrl+F12', label: 'Ctrl + F12' },
];

export default function App() {
  const [settings, setSettings] = useState({
    hotkey: 'PrintScreen',
    saveFormat: 'png',
    savePath: '',
    autoStart: false,
    aspectRatio: 'free',
    lastUsedSaveMethod: 'clipboard'
  });
  const [activeTab, setActiveTab] = useState('capture');
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadSettings = useCallback(async () => {
    try {
      if (window.electronAPI) {
        const s = await window.electronAPI.getSettings();
        setSettings(s);
      }
    } catch (e) {
      console.log('Running in browser mode');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const updateSetting = async (key: string, value: any) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);
    
    try {
      if (window.electronAPI) {
        await window.electronAPI.setSetting(key, value);
      }
    } catch (e) {
      console.log('Setting saved locally');
    }

    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };

  const selectFolder = async () => {
    try {
      if (window.electronAPI) {
        const folder = await window.electronAPI.selectFolder();
        if (folder) {
          updateSetting('savePath', folder);
        }
      }
    } catch (e) {
      console.log('Folder selection not available');
    }
  };

  const takeScreenshot = async () => {
    try {
      if (window.electronAPI) {
        await window.electronAPI.captureScreenshot();
      }
    } catch (e) {
      console.log('Screenshot not available');
    }
  };

  const minimizeWindow = async () => {
    try {
      if (window.electronAPI) {
        await window.electronAPI.minimizeWindow();
      }
    } catch (e) {}
  };

  const closeWindow = async () => {
    try {
      if (window.electronAPI) {
        await window.electronAPI.closeWindow();
      }
    } catch (e) {}
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gradient-to-br from-slate-900 to-slate-800">
        <div className="animate-pulse text-white text-lg">Загрузка...</div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white flex flex-col overflow-hidden select-none"
         style={{ borderRadius: '12px' }}>
      
      {/* Title Bar */}
      <div className="flex items-center justify-between px-4 py-2 bg-slate-800/50 backdrop-blur-sm border-b border-slate-700/50"
           style={{ borderRadius: '12px 12px 0 0' }}>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-gradient-to-br from-blue-500 to-cyan-400 rounded-lg flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Camera size={14} className="text-white" />
          </div>
          <span className="font-semibold text-sm tracking-wide">SnapShot Tool</span>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={minimizeWindow} className="w-7 h-7 rounded-md hover:bg-slate-700/50 flex items-center justify-center transition-colors">
            <Minus size={14} />
          </button>
          <button onClick={closeWindow} className="w-7 h-7 rounded-md hover:bg-red-500/80 flex items-center justify-center transition-colors">
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex px-3 pt-3 gap-1">
        {[
          { id: 'capture', label: 'Захват', icon: <Camera size={15} /> },
          { id: 'settings', label: 'Настройки', icon: <Settings size={15} /> },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeTab === tab.id
                ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
        {saved && (
          <span className="ml-auto flex items-center gap-1 text-xs text-green-400 animate-pulse">
            <Check size={12} /> Сохранено
          </span>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {activeTab === 'capture' && (
          <CaptureTab settings={settings} onCapture={takeScreenshot} />
        )}
        {activeTab === 'settings' && (
          <SettingsTab
            settings={settings}
            onUpdate={updateSetting}
            onSelectFolder={selectFolder}
          />
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-2 bg-slate-800/30 border-t border-slate-700/30 flex items-center justify-between"
           style={{ borderRadius: '0 0 12px 12px' }}>
        <span className="text-[10px] text-slate-500">v1.0.0</span>
        <span className="text-[10px] text-slate-500">
          Горячая клавиша: <kbd className="px-1 py-0.5 bg-slate-700 rounded text-slate-300 text-[10px]">{settings.hotkey}</kbd>
        </span>
      </div>
    </div>
  );
}

interface AppSettings {
  hotkey: string;
  saveFormat: string;
  savePath: string;
  autoStart: boolean;
  aspectRatio: string;
  lastUsedSaveMethod: string;
}

function CaptureTab({ settings, onCapture }: { settings: AppSettings; onCapture: () => void }) {
  const ratioLabels: Record<string, string> = {
    'free': 'Свободное',
    '16:9': '16:9 (Широкоэкран)',
    '1:1': '1:1 (Квадрат)',
    '4:3': '4:3 (Стандарт)',
    '3:4': '3:4 (Портрет)',
  };

  return (
    <div className="space-y-4">
      {/* Main Capture Button */}
      <button
        onClick={onCapture}
        className="w-full py-6 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 rounded-xl font-semibold text-lg shadow-lg shadow-blue-500/25 transition-all hover:shadow-blue-500/40 hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-3"
      >
        <Camera size={24} />
        Сделать скриншот
      </button>

      {/* Current Settings Display */}
      <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50 space-y-3">
        <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Текущие параметры</h3>
        
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-slate-700/30 rounded-lg p-3">
            <div className="text-[10px] text-slate-500 uppercase mb-1">Горячая клавиша</div>
            <div className="text-sm font-medium text-white">
              <kbd className="px-2 py-0.5 bg-slate-600 rounded text-xs">{settings.hotkey}</kbd>
            </div>
          </div>
          
          <div className="bg-slate-700/30 rounded-lg p-3">
            <div className="text-[10px] text-slate-500 uppercase mb-1">Формат</div>
            <div className="text-sm font-medium text-white uppercase">{settings.saveFormat}</div>
          </div>
          
          <div className="bg-slate-700/30 rounded-lg p-3 col-span-2">
            <div className="text-[10px] text-slate-500 uppercase mb-1">Соотношение сторон</div>
            <div className="text-sm font-medium text-white">{ratioLabels[settings.aspectRatio]}</div>
          </div>
          
          <div className="bg-slate-700/30 rounded-lg p-3 col-span-2">
            <div className="text-[10px] text-slate-500 uppercase mb-1">Сохранение</div>
            <div className="text-sm font-medium text-white flex items-center gap-2">
              {settings.lastUsedSaveMethod === 'clipboard' ? (
                <>
                  <Copy size={14} className="text-blue-400" />
                  В буфер обмена
                </>
              ) : (
                <>
                  <Folder size={14} className="text-green-400" />
                  В файл ({settings.saveFormat.toUpperCase()})
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Quick Tips */}
      <div className="bg-slate-800/30 rounded-xl p-4 border border-slate-700/30">
        <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Подсказки</h3>
        <ul className="space-y-1.5 text-xs text-slate-400">
          <li className="flex items-start gap-2">
            <span className="text-blue-400 mt-0.5">•</span>
            Нажмите <kbd className="px-1 py-0.5 bg-slate-700 rounded text-slate-300">{settings.hotkey}</kbd> для быстрого скриншота
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-400 mt-0.5">•</span>
            Выделите область мышью на экране
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-400 mt-0.5">•</span>
            ESC — отменить выделение
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-400 mt-0.5">•</span>
            Приложение сворачивается в трей
          </li>
        </ul>
      </div>
    </div>
  );
}

function SettingsTab({ settings, onUpdate, onSelectFolder }: { settings: AppSettings; onUpdate: (key: string, value: any) => void; onSelectFolder: () => void }) {
  return (
    <div className="space-y-4">
      {/* Hotkey Setting */}
      <SettingSection icon={<Keyboard size={16} />} title="Горячая клавиша">
        <div className="grid grid-cols-1 gap-1.5">
          {HOTKEYS.map(hk => (
            <button
              key={hk.value}
              onClick={() => onUpdate('hotkey', hk.value)}
              className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-all ${
                settings.hotkey === hk.value
                  ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                  : 'bg-slate-700/30 text-slate-300 hover:bg-slate-700/50 border border-transparent'
              }`}
            >
              <span>{hk.label}</span>
              {settings.hotkey === hk.value && <Check size={12} />}
            </button>
          ))}
        </div>
      </SettingSection>

      {/* Aspect Ratio */}
      <SettingSection icon={<Monitor size={16} />} title="Соотношение сторон">
        <div className="grid grid-cols-2 gap-1.5">
          {ASPECT_RATIOS.map(ar => (
            <button
              key={ar.value}
              onClick={() => onUpdate('aspectRatio', ar.value)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs transition-all ${
                settings.aspectRatio === ar.value
                  ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                  : 'bg-slate-700/30 text-slate-300 hover:bg-slate-700/50 border border-transparent'
              }`}
            >
              <span>{ar.icon}</span>
              <span>{ar.label}</span>
            </button>
          ))}
        </div>
      </SettingSection>

      {/* Save Method */}
      <SettingSection icon={<Save size={16} />} title="Способ сохранения">
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => onUpdate('lastUsedSaveMethod', 'clipboard')}
            className={`flex flex-col items-center gap-1.5 p-3 rounded-lg text-xs transition-all ${
              settings.lastUsedSaveMethod === 'clipboard'
                ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                : 'bg-slate-700/30 text-slate-300 hover:bg-slate-700/50 border border-transparent'
            }`}
          >
            <Copy size={20} />
            <span>Буфер обмена</span>
          </button>
          <button
            onClick={() => onUpdate('lastUsedSaveMethod', 'file')}
            className={`flex flex-col items-center gap-1.5 p-3 rounded-lg text-xs transition-all ${
              settings.lastUsedSaveMethod === 'file'
                ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                : 'bg-slate-700/30 text-slate-300 hover:bg-slate-700/50 border border-transparent'
            }`}
          >
            <Folder size={20} />
            <span>В файл</span>
          </button>
        </div>
      </SettingSection>

      {/* Save Format */}
      {settings.lastUsedSaveMethod === 'file' && (
        <SettingSection icon={<Image size={16} />} title="Формат файла">
          <div className="grid grid-cols-3 gap-2">
            {SAVE_FORMATS.map(fmt => (
              <button
                key={fmt.value}
                onClick={() => onUpdate('saveFormat', fmt.value)}
                className={`flex flex-col items-center gap-1 p-3 rounded-lg text-xs transition-all ${
                  settings.saveFormat === fmt.value
                    ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                    : 'bg-slate-700/30 text-slate-300 hover:bg-slate-700/50 border border-transparent'
                }`}
              >
                {fmt.icon}
                <span className="font-medium">{fmt.label}</span>
                <span className="text-[10px] text-slate-500">{fmt.desc}</span>
              </button>
            ))}
          </div>
        </SettingSection>
      )}

      {/* Save Path */}
      {settings.lastUsedSaveMethod === 'file' && (
        <SettingSection icon={<Folder size={16} />} title="Папка сохранения">
          <div className="flex gap-2">
            <div className="flex-1 bg-slate-700/30 rounded-lg px-3 py-2 text-xs text-slate-300 truncate border border-slate-600/30">
              {settings.savePath || 'Не выбрана'}
            </div>
            <button
              onClick={onSelectFolder}
              className="px-3 py-2 bg-slate-700/50 hover:bg-slate-600/50 rounded-lg text-xs transition-colors border border-slate-600/30"
            >
              Выбрать
            </button>
          </div>
        </SettingSection>
      )}

      {/* Auto Start */}
      <SettingSection icon={<Power size={16} />} title="Автозапуск">
        <button
          onClick={() => onUpdate('autoStart', !settings.autoStart)}
          className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs transition-all ${
            settings.autoStart
              ? 'bg-green-500/20 text-green-300 border border-green-500/30'
              : 'bg-slate-700/30 text-slate-300 hover:bg-slate-700/50 border border-transparent'
          }`}
        >
          <span>Запускать при включении ПК</span>
          <div className={`w-9 h-5 rounded-full transition-all flex items-center ${
            settings.autoStart ? 'bg-green-500 justify-end' : 'bg-slate-600 justify-start'
          }`}>
            <div className="w-4 h-4 bg-white rounded-full mx-0.5 shadow-sm" />
          </div>
        </button>
      </SettingSection>
    </div>
  );
}

function SettingSection({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50 space-y-3">
      <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
        {icon}
        {title}
      </h3>
      {children}
    </div>
  );
}
