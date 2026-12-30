import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { ProgrammingLanguage } from '../types';
import { IdeDetectionInfo, IdeId, IDE_CATALOG, IDE_LIST } from '../data/ideCatalog';
import { getIdeForLanguage, getLanguageMeta, normalizeLanguage } from '../data/languages';
import {
  fetchIdeCatalog,
  openInSpecifiedIde,
  setCustomIdePath,
  downloadSourceFile,
  triggerIdeDownloadRedirect,
  OpenIdeResponse,
} from '../services/cExecution';
import {
  Download,
  ExternalLink,
  FolderOpen,
  Monitor,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  X,
} from 'lucide-react';

interface OpenForLanguageParams {
  language: ProgrammingLanguage;
  code?: string;
  filename?: string;
  meta?: { title?: string; topic?: string; difficulty?: string };
  isAuto?: boolean;
}

interface MissingIdeState {
  response: OpenIdeResponse;
  code: string;
  filename: string;
  popupBlocked: boolean;
}

interface IdeContextType {
  ideCatalog: Record<IdeId, IdeDetectionInfo>;
  backendReachable: boolean;
  workspaceDir: string;
  autoOpenEnabled: boolean;
  setAutoOpenEnabled: (enabled: boolean) => void;
  refreshCatalog: () => Promise<void>;
  getIdeStatus: (langOrIde: ProgrammingLanguage | IdeId) => IdeDetectionInfo;
  openForLanguage: (params: OpenForLanguageParams) => Promise<OpenIdeResponse>;
  saveCustomPath: (ideId: IdeId, customPath: string) => Promise<{ success: boolean; error?: string }>;
  lastToast: { message: string; type: 'success' | 'info' | 'warning' } | null;
}

const IdeContext = createContext<IdeContextType | undefined>(undefined);

function buildDefaultCatalog(): Record<IdeId, IdeDetectionInfo> {
  const map = {} as Record<IdeId, IdeDetectionInfo>;
  for (const ide of IDE_LIST) {
    map[ide.id] = {
      ideId: ide.id,
      ideName: ide.name,
      vendor: ide.vendor,
      installed: false,
      executablePath: null,
      downloadUrl: ide.downloadUrl,
    };
  }
  return map;
}

export const IdeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ideCatalog, setIdeCatalog] = useState<Record<IdeId, IdeDetectionInfo>>(buildDefaultCatalog);
  const [backendReachable, setBackendReachable] = useState(false);
  const [workspaceDir, setWorkspaceDir] = useState('');
  const [autoOpenEnabled, setAutoOpenEnabledState] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const saved = localStorage.getItem('codebattle_auto_open_ide');
    return saved === null ? true : saved === 'true';
  });
  const [missingIde, setMissingIde] = useState<MissingIdeState | null>(null);
  const [customPathInput, setCustomPathInput] = useState('');
  const [customPathError, setCustomPathError] = useState<string | null>(null);
  const [copiedPath, setCopiedPath] = useState(false);
  const [lastToast, setLastToast] = useState<{ message: string; type: 'success' | 'info' | 'warning' } | null>(null);
  const dismissedAutoIdesRef = useRef<Set<IdeId>>(new Set());
  const recentAutoLaunchRef = useRef<Map<string, number>>(new Map());

  const showToast = (message: string, type: 'success' | 'info' | 'warning' = 'info', ms = 4200) => {
    setLastToast({ message, type });
    setTimeout(() => {
      setLastToast((prev) => (prev?.message === message ? null : prev));
    }, ms);
  };

  const setAutoOpenEnabled = (enabled: boolean) => {
    setAutoOpenEnabledState(enabled);
    localStorage.setItem('codebattle_auto_open_ide', String(enabled));
  };

  const refreshCatalog = useCallback(async () => {
    const res = await fetchIdeCatalog(true);
    setBackendReachable(res.reachable);
    if (res.workspaceDir) setWorkspaceDir(res.workspaceDir);
    if (res.reachable && res.ides.length > 0) {
      setIdeCatalog((prev) => {
        const next = { ...prev };
        for (const item of res.ides) {
          next[item.ideId] = item;
        }
        return next;
      });
    }
  }, []);

  useEffect(() => {
    refreshCatalog();
  }, [refreshCatalog]);

  const getIdeStatus = useCallback(
    (langOrIde: ProgrammingLanguage | IdeId): IdeDetectionInfo => {
      if (langOrIde in IDE_CATALOG) {
        return ideCatalog[langOrIde as IdeId];
      }
      const ide = getIdeForLanguage(langOrIde as ProgrammingLanguage);
      return ideCatalog[ide.id];
    },
    [ideCatalog]
  );

  const openForLanguage = useCallback(
    async ({ language, code = '', filename = 'main', meta, isAuto = false }: OpenForLanguageParams): Promise<OpenIdeResponse> => {
      const lang = normalizeLanguage(language);
      const langMeta = getLanguageMeta(lang);
      const ide = getIdeForLanguage(lang);

      // Deduplicate rapid auto-launch calls (e.g. card click + Arena mount effect)
      const dedupeKey = `${ide.id}::${filename}::${lang}`;
      if (isAuto) {
        const prevTs = recentAutoLaunchRef.current.get(dedupeKey) || 0;
        if (Date.now() - prevTs < 4000) {
          return {
            success: true,
            installed: ideCatalog[ide.id]?.installed ?? false,
            launched: false,
            backendReachable,
            language: lang,
            ideId: ide.id,
            ideName: ide.name,
            downloadUrl: ide.downloadUrl,
          };
        }
        recentAutoLaunchRef.current.set(dedupeKey, Date.now());
      }

      // Avoid repeatedly auto-redirecting for an IDE the user already dismissed in this session
      if (isAuto && dismissedAutoIdesRef.current.has(ide.id)) {
        return {
          success: true,
          installed: ideCatalog[ide.id]?.installed ?? false,
          launched: false,
          backendReachable,
          language: lang,
          ideId: ide.id,
          ideName: ide.name,
          downloadUrl: ide.downloadUrl,
        };
      }

      const res = await openInSpecifiedIde(code, lang, filename, meta);

      // Refresh single IDE status cache in UI
      setBackendReachable(res.backendReachable);
      if (res.backendReachable) {
        setIdeCatalog((prev) => ({
          ...prev,
          [res.ideId]: {
            ...prev[res.ideId],
            ideId: res.ideId,
            ideName: res.ideName,
            installed: res.installed,
            executablePath: res.executablePath ?? prev[res.ideId]?.executablePath ?? null,
            downloadUrl: res.downloadUrl,
          },
        }));
      }

      if (res.installed && res.launched) {
        // Installed app opened automatically — no download link shown.
        showToast(`Opened ${res.filename || `${filename}.${langMeta.extension}`} automatically in ${res.ideName}!`, 'success');
        setMissingIde(null);
        return res;
      }

      // NOT installed -> only THEN show the official free download link for that language's IDE.
      if (!isAuto || (!dismissedAutoIdesRef.current.has(res.ideId) && res.backendReachable && !res.installed)) {
        if (res.backendReachable) {
          showToast(
            `${res.ideName} is not installed — use the download link to install it.`,
            'warning',
            5000
          );
          setCustomPathInput(ideCatalog[res.ideId]?.executablePath || '');
          setCustomPathError(null);
          setMissingIde({ response: res, code, filename, popupBlocked: false });
        } else if (!isAuto) {
          showToast(
            `${res.ideName} could not be checked from this browser — free download link provided.`,
            'info',
            4500
          );
          setCustomPathInput('');
          setCustomPathError(null);
          setMissingIde({ response: res, code, filename, popupBlocked: true });
        }
      }

      return res;
    },
    [ideCatalog, backendReachable]
  );

  const saveCustomPath = useCallback(
    async (ideId: IdeId, pathValue: string) => {
      const res = await setCustomIdePath(ideId, pathValue.trim());
      if (res.success) {
        await refreshCatalog();
        dismissedAutoIdesRef.current.delete(ideId);
        showToast(`Updated ${IDE_CATALOG[ideId].name} executable path!`, 'success');
        return { success: true };
      }
      return { success: false, error: res.error || 'Executable not found at that path.' };
    },
    [refreshCatalog]
  );

  const handleSaveCustomPathFromModal = async () => {
    if (!missingIde || !customPathInput.trim()) return;
    setCustomPathError(null);
    const saved = await saveCustomPath(missingIde.response.ideId, customPathInput.trim());
    if (saved.success) {
      const retry = await openForLanguage({
        language: missingIde.response.language,
        code: missingIde.code,
        filename: missingIde.filename,
        isAuto: false,
      });
      if (retry.launched) {
        setMissingIde(null);
      }
    } else {
      setCustomPathError(saved.error || 'Invalid path.');
    }
  };

  const handleDismissModal = (rememberForSession: boolean) => {
    if (missingIde && rememberForSession) {
      dismissedAutoIdesRef.current.add(missingIde.response.ideId);
    }
    setMissingIde(null);
  };

  const modalLangMeta = missingIde ? getLanguageMeta(missingIde.response.language) : null;
  const modalIdeConfig = missingIde ? IDE_CATALOG[missingIde.response.ideId] : null;

  return (
    <IdeContext.Provider
      value={{
        ideCatalog,
        backendReachable,
        workspaceDir,
        autoOpenEnabled,
        setAutoOpenEnabled,
        refreshCatalog,
        getIdeStatus,
        openForLanguage,
        saveCustomPath,
        lastToast,
      }}
    >
      {children}

      {/* Floating global IDE toast */}
      {lastToast && (
        <div
          className={`fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-2xl border text-xs font-semibold shadow-2xl flex items-center gap-2 max-w-[92vw] ${
            lastToast.type === 'success'
              ? 'bg-emerald-950 border-emerald-500/50 text-emerald-100'
              : lastToast.type === 'warning'
              ? 'bg-amber-950 border-amber-500/50 text-amber-100'
              : 'bg-slate-900 border-slate-700 text-slate-100'
          }`}
        >
          <Monitor className="h-4 w-4 shrink-0" />
          <span className="truncate">{lastToast.message}</span>
        </div>
      )}

      {/* Missing IDE -> Direct Download Modal */}
      {missingIde && modalLangMeta && modalIdeConfig && (
        <div className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-700 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 text-slate-900 dark:text-slate-100">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400">
                  {missingIde.response.backendReachable ? (
                    <Download className="h-5 w-5" />
                  ) : (
                    <AlertTriangle className="h-5 w-5" />
                  )}
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
                    <span>
                      {missingIde.response.backendReachable
                        ? `${modalIdeConfig.name} Not Installed`
                        : `Free IDE: ${modalIdeConfig.name}`}
                    </span>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                      {modalIdeConfig.license}
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Specified free IDE for <strong>{modalLangMeta.name}</strong> ({modalIdeConfig.vendor})
                  </p>
                </div>
              </div>
              <button
                onClick={() => handleDismissModal(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white p-1"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                {missingIde.response.backendReachable ? (
                  <>
                    <strong>{modalIdeConfig.name}</strong> is not installed on this computer. Use the free official download link below to install it, or continue coding right now inside the built-in free {modalLangMeta.name} IDE.
                  </>
                ) : (
                  <>
                    The local companion server (<code className="font-mono font-bold">server.cjs</code>) was not found at <code className="font-mono font-bold">127.0.0.1:3001</code>, so the browser cannot check or auto-open desktop apps on this device. Start <code className="font-mono font-bold">npm run dev</code> on your PC for automatic desktop launching, or use the free download link below for <strong>{modalIdeConfig.name}</strong>.
                  </>
                )}
              </p>

              {modalLangMeta.ideNote && (
                <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-800 dark:text-blue-200 text-[11px]">
                  {modalLangMeta.ideNote}
                </div>
              )}

              {/* Primary Official Download Action */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <a
                  href={missingIde.response.downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-w-[200px] px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-all"
                >
                  <Download className="h-4 w-4" />
                  <span>Download {modalIdeConfig.name}</span>
                  <ExternalLink className="h-3.5 w-3.5 opacity-80" />
                </a>

                <button
                  onClick={() => downloadSourceFile(missingIde.code, missingIde.filename, missingIde.response.language)}
                  className="px-4 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 font-semibold text-xs flex items-center gap-1.5"
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                  Save .{modalLangMeta.extension}
                </button>
              </div>

              {modalLangMeta.toolchainUrl && (
                <a
                  href={modalLangMeta.toolchainUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                  <ExternalLink className="h-3 w-3" />
                  {modalLangMeta.toolchainLabel || `Toolchain for ${modalLangMeta.name}`}
                </a>
              )}

              {missingIde.response.filePath && (
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono text-slate-600 dark:text-slate-300 truncate">
                    Saved: {missingIde.response.filePath}
                  </span>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(missingIde.response.filePath || '');
                      setCopiedPath(true);
                      setTimeout(() => setCopiedPath(false), 2000);
                    }}
                    className="p-1 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white shrink-0"
                    title="Copy file path"
                  >
                    {copiedPath ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                </div>
              )}

              {/* Already installed elsewhere? Set Custom Path */}
              {missingIde.response.backendReachable && (
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block">
                    Already installed in a custom location? Paste the executable path:
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={customPathInput}
                      onChange={(e) => setCustomPathInput(e.target.value)}
                      placeholder={`Full path to ${modalIdeConfig.name} .exe`}
                      className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono text-[11px] outline-none focus:border-slate-900 dark:focus:border-white"
                    />
                    <button
                      onClick={handleSaveCustomPathFromModal}
                      className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 text-xs font-bold whitespace-nowrap"
                    >
                      Save & Open
                    </button>
                  </div>
                  {customPathError && (
                    <p className="text-[11px] text-rose-500 font-semibold">{customPathError}</p>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                onClick={() => handleDismissModal(true)}
                className="text-[11px] font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white underline"
              >
                Don't auto-prompt for {modalIdeConfig.shortName} this session
              </button>
              <button
                onClick={() => handleDismissModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-white text-xs font-bold flex items-center gap-1.5"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                Continue in Web Arena
              </button>
            </div>
          </div>
        </div>
      )}
    </IdeContext.Provider>
  );
};

export const useIde = (): IdeContextType => {
  const ctx = useContext(IdeContext);
  if (!ctx) throw new Error('useIde must be used within an IdeProvider');
  return ctx;
};

