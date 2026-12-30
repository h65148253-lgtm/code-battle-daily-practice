import React, { useState, useEffect, useRef } from 'react';
import Editor from '@monaco-editor/react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useTheme } from '../context/ThemeContext';
import { useIde } from '../context/IdeContext';
import { DifficultyBadge, TargetBadge, LanguageBadge } from '../components/common/Badge';
import { ProgrammingLanguage } from '../types';
import { LANGUAGE_LIST, getLanguageMeta, getIdeForLanguage, normalizeLanguage } from '../data/languages';
import { DAILY_PRACTICE_BANK } from '../data/dailyPracticeBank';
import {
  executeCode,
  runAllTestCases,
  TestCaseEvaluation,
  detectDevCpp,
  readFromIdeWorkspace,
  saveToIdeWorkspace,
  runDevCppConsole,
  openIdeFolder,
  downloadSourceFile,
  uploadCodeDocument,
} from '../services/cExecution';
import { realtime } from '../services/realtime';
import {
  Play,
  Send,
  CheckCircle2,
  XCircle,
  Code2,
  Terminal,
  HelpCircle,
  Layers,
  Sparkles,
  ChevronDown,
  History,
  FileCode,
  Radio,
  Download,
  Upload,
  Monitor,
  Cpu,
  Check,
  FolderOpen,
  RefreshCw,
  Copy,
  Settings as SettingsIcon,
  Trash2,
  PlaySquare,
  AlertCircle,
  Database,
  FileText,
  UploadCloud,
  FileUp,
  FileCheck2,
  PenLine,
} from 'lucide-react';

interface CodeEditorPageProps {
  selectedQuestionId?: string;
  setSelectedQuestionId: (id: string) => void;
  setActiveTab: (tab: string) => void;
  selectedLanguage?: ProgrammingLanguage;
  setSelectedLanguage?: (lang: ProgrammingLanguage) => void;
}

export const CodeEditorPage: React.FC<CodeEditorPageProps> = ({
  selectedQuestionId,
  setSelectedQuestionId,
  selectedLanguage,
  setSelectedLanguage,
}) => {
  const { currentUser } = useAuth();
  const {
    questions,
    getQuestionById,
    submitCode,
    submissions,
    isQuestionSolvedByUser,
    isRealtimeConnected,
  } = useData();
  const {
    autoOpenEnabled,
    setAutoOpenEnabled,
    openForLanguage,
    getIdeStatus,
    saveCustomPath,
    workspaceDir: globalIdeWorkspace,
  } = useIde();

  // Active question (supports both assigned tasks and multi-language daily practice bank)
  const activeQuestion =
    (selectedQuestionId && getQuestionById(selectedQuestionId)) ||
    questions[0] ||
    DAILY_PRACTICE_BANK[0] ||
    null;

  const [activeLanguage, setActiveLanguage] = useState<ProgrammingLanguage>(() =>
    normalizeLanguage(selectedLanguage || activeQuestion?.language || 'c')
  );
  const langMeta = getLanguageMeta(activeLanguage);
  const activeIde = getIdeForLanguage(activeLanguage);
  const activeIdeStatus = getIdeStatus(activeLanguage);
  const isDevCppLang = langMeta.supportsDevCpp;

  const handleLanguageChange = (newLang: ProgrammingLanguage) => {
    setActiveLanguage(newLang);
    setSelectedLanguage?.(newLang);
  };

  const { theme } = useTheme();

  // Code state synchronized from Dev-C++ on disk
  const [code, setCode] = useState<string>('');
  const [fileSize, setFileSize] = useState<number>(0);
  const [lastModifiedTime, setLastModifiedTime] = useState<number | null>(null);
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const [usePlainEditor, setUsePlainEditor] = useState<boolean>(false);

  // Dev-C++ Desktop integration state
  const [devCppInstalled, setDevCppInstalled] = useState<boolean>(false);
  const [devCppPath, setDevCppPath] = useState<string | null>(null);
  const [workspaceDir, setWorkspaceDir] = useState<string>('');
  const [devCppToast, setDevCppToast] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [autoEvaluateOnSave, setAutoEvaluateOnSave] = useState<boolean>(true);
  const [autoDirectDevCpp, setAutoDirectDevCpp] = useState<boolean>(true);
  const lastAutoOpenedIdRef = useRef<string | null>(null);
  const [showConfigModal, setShowConfigModal] = useState<boolean>(false);
  const [customPathInput, setCustomPathInput] = useState<string>('');
  const [fileSyncPulse, setFileSyncPulse] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Dual Code Input Mode: Manual Typing vs Document Upload
  const [inputMode, setInputMode] = useState<'manual' | 'document'>('manual');
  const [uploadedDocInfo, setUploadedDocInfo] = useState<{
    name: string;
    size: number;
    lines: number;
    uploadedAt: string;
  } | null>(null);
  const [isDocumentUploading, setIsDocumentUploading] = useState<boolean>(false);
  const [isDragOver, setIsDragOver] = useState<boolean>(false);
  const docFileInputRef = useRef<HTMLInputElement>(null);
  const manualSaveTimerRef = useRef<any>(null);

  // Bottom pane state
  const [activeConsoleTab, setActiveConsoleTab] = useState<'testcases' | 'output' | 'result' | 'compilerlog'>('testcases');
  const [selectedTestCaseIdx, setSelectedTestCaseIdx] = useState<number>(0);
  const [customStdin, setCustomStdin] = useState<string>('');
  const [useCustomStdin, setUseCustomStdin] = useState<boolean>(false);

  // Execution state
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [compilerLog, setCompilerLog] = useState<string>(
    'Dev-C++ MinGW GCC Compiler Engine ready.\nEdit hands-on in Dev-C++ • Press F11 in Dev-C++ to Compile & Run.'
  );

  const [runOutput, setRunOutput] = useState<{
    stdout: string;
    stderr: string;
    exitCode: number;
    timeMs: number;
    isCompileError: boolean;
  } | null>(null);

  // Submission results
  const [submissionVerdict, setSubmissionVerdict] = useState<{
    verdict: string;
    passed: number;
    total: number;
    evaluations: TestCaseEvaluation[];
    timeMs: number;
    errorMessage?: string;
  } | null>(null);

  // Left pane tab
  const [leftTab, setLeftTab] = useState<'description' | 'hints' | 'history'>('description');
  const [showHintIdx, setShowHintIdx] = useState<number | null>(null);

  const draftKeyFor = (qId: string, lang: ProgrammingLanguage) =>
    `codebattle_draft_${qId}_${lang}`;

  const activeFileName = activeQuestion
    ? activeQuestion.title.replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase()
    : 'main';
  const activeFileWithExt = `${activeFileName}.${langMeta.extension}`;

  const showToast = (message: string, type: 'success' | 'info' | 'error' = 'info', timeoutMs = 4500) => {
    setDevCppToast({ message, type });
    setTimeout(() => {
      setDevCppToast(prev => (prev?.message === message ? null : prev));
    }, timeoutMs);
  };

  // Sync active language when selected question or selectedLanguage prop changes
  useEffect(() => {
    if (selectedLanguage) {
      setActiveLanguage(normalizeLanguage(selectedLanguage));
    } else if (activeQuestion?.language) {
      setActiveLanguage(normalizeLanguage(activeQuestion.language));
    }
  }, [activeQuestion?.id, selectedLanguage]);

  // Initial detection & load
  useEffect(() => {
    detectDevCpp().then(info => {
      setDevCppInstalled(info.installed);
      setDevCppPath(info.devCppPath);
      setWorkspaceDir(info.workspaceDir);
    });
  }, []);

  // Fetch file from disk IDE workspace (for all 28 languages) with localStorage fallback
  const loadDevCppFile = async (showNotification = false) => {
    if (!activeQuestion) return;

    setIsSyncing(true);
    const res = await readFromIdeWorkspace(activeLanguage, activeFileName);
    setIsSyncing(false);

    if (res.success && res.exists && res.code !== undefined) {
      setCode(res.code);
      setFileSize(res.size || res.code.length);
      setLastModifiedTime(res.lastModified || Date.now());
      if (showNotification) {
        showToast(`Loaded ${activeFileWithExt} from ${activeIde.name} workspace!`, 'success');
      }
      return;
    }

    const savedDraft = localStorage.getItem(draftKeyFor(activeQuestion.id, activeLanguage)) || '';
    setCode(savedDraft);
    setFileSize(savedDraft.length);
    setLastModifiedTime(Date.now());
    if (showNotification) {
      showToast(`Loaded ${langMeta.name} draft for "${activeQuestion.title}"`, 'info');
    }
  };

  // 1. Open active code in the language's specified IDE (auto-redirects to download page if missing)
  const handleOpenInDevCpp = async (isAuto: boolean = false) => {
    if (!activeQuestion) return;
    await openForLanguage({
      language: activeLanguage,
      code,
      filename: activeFileName,
      meta: {
        title: activeQuestion.title,
        topic: activeQuestion.topic,
        difficulty: activeQuestion.difficulty,
      },
      isAuto,
    });
  };

  useEffect(() => {
    if (activeQuestion) {
      setRunOutput(null);
      setSubmissionVerdict(null);
      setSelectedTestCaseIdx(0);
      setCustomStdin(activeQuestion.sampleInput);
      setCompilerLog(
        isDevCppLang
          ? `${activeIde.name} MinGW GCC Compiler Engine ready for ${langMeta.name} (${langMeta.runtimeLabel}).`
          : `${langMeta.name} Runtime Ready (${langMeta.runtimeLabel} via Piston Sandbox) • Specified IDE: ${activeIde.name}.`
      );
      loadDevCppFile(false);

      // Automatically open the specified IDE for the active programming language (or redirect to download page if missing)
      const autoKey = `${activeQuestion.id}_${activeLanguage}`;
      if (autoOpenEnabled && lastAutoOpenedIdRef.current !== autoKey) {
        lastAutoOpenedIdRef.current = autoKey;
        handleOpenInDevCpp(true);
      }
    }
  }, [activeQuestion?.id, activeLanguage, autoOpenEnabled]);

  // Real-Time WebSocket event listener: Live sync when Dev-C++ file is saved or program executed
  useEffect(() => {
    const unsubscribe = realtime.subscribe(async event => {
      const targetName = activeFileWithExt;
      const isTarget = event.filename === targetName || event.filename?.toLowerCase() === targetName.toLowerCase();

      // 1. When file is saved in Dev-C++ or any watched desktop IDE (Ctrl+S)
      if (event.type === 'DEVCPP_FILE_SAVED' || event.type === 'IDE_FILE_SAVED') {
        if (isTarget) {
          setCode(event.code || '');
          setFileSize(event.size || 0);
          setLastModifiedTime(event.lastModified || Date.now());
          setFileSyncPulse(true);
          setTimeout(() => setFileSyncPulse(false), 2000);
          showToast(`Code synced from ${activeIde.name} (${targetName})!`, 'success', 3500);

          // Auto-evaluate against test cases if enabled
          if (autoEvaluateOnSave && event.code && activeQuestion) {
            handleRunCodeWithCode(event.code);
          }
        }
      }

      // 2. When program is compiled & executed in Dev-C++ (F9/F11)
      if (event.type === 'DEVCPP_EXE_EXECUTED') {
        if (isTarget) {
          setCode(event.code || '');
          setFileSize(event.code ? event.code.length : 0);
          setLastModifiedTime(event.lastModified || Date.now());
          setFileSyncPulse(true);
          setTimeout(() => setFileSyncPulse(false), 2000);

          // Automatically paste output produced by program into code server console
          setRunOutput({
            stdout: event.stdout,
            stderr: event.stderr,
            exitCode: event.exitCode,
            timeMs: event.executionTimeMs,
            isCompileError: false,
          });

          setCompilerLog(
            `[Dev-C++ Program Execution Output]\n` +
            `Source: ${event.filename} | Binary: ${event.exeName}\n` +
            `Execution time: ${event.executionTimeMs}ms | Exit code: ${event.exitCode}\n` +
            `----------------------------------------\n` +
            (event.stderr ? `Notice/Errors:\n${event.stderr}\n\n` : '') +
            `Program Output:\n${event.stdout || '(No output produced)'}`
          );

          setActiveConsoleTab('output');
          showToast(`⚡ Output produced by ${event.exeName} & pasted into Code Server!`, 'success', 4000);

          // Auto-evaluate against all test cases
          if (autoEvaluateOnSave && event.code && activeQuestion) {
            handleAutoEvaluateAllTestCases(event.code);
          }
        }
      }
    });

    return () => unsubscribe();
  }, [activeFileWithExt, activeIde.name, autoEvaluateOnSave, activeQuestion]);

  if (!activeQuestion) {
    return (
      <div className="p-12 text-center text-slate-400">
        No question selected. Please choose a challenge from the list.
      </div>
    );
  }

  const isSolved = currentUser ? isQuestionSolvedByUser(activeQuestion.id, currentUser.id) : false;
  const questionSubmissions = submissions.filter(
    s => s.questionId === activeQuestion.id && s.userId === currentUser?.id
  );

  // Auto-grade against test cases when program is executed from Dev-C++
  const handleAutoEvaluateAllTestCases = async (codeToRun: string) => {
    if (!activeQuestion) return;
    const testResult = await runAllTestCases(codeToRun, activeQuestion.testCases, activeLanguage);
    setSubmissionVerdict({
      verdict: testResult.verdict,
      passed: testResult.totalPassed,
      total: testResult.totalCount,
      evaluations: testResult.evaluations,
      timeMs: testResult.avgTimeMs,
      errorMessage: testResult.errorMessage,
    });
    if (testResult.verdict === 'Accepted') {
      await submitCode({
        questionId: activeQuestion.id,
        code: codeToRun,
        language: activeLanguage,
        verdict: testResult.verdict,
        passedTests: testResult.totalPassed,
        totalTests: testResult.totalCount,
        executionTimeMs: testResult.avgTimeMs,
      });
      showToast(`Accepted! ${langMeta.name} solution passed all ${testResult.totalPassed}/${testResult.totalCount} test cases!`, 'success', 5000);
    }
  };

  // 2. Run output through interactive Dev-C++ Console Terminal Window
  const handleRunDevCppConsole = async () => {
    showToast('Launching output terminal console...', 'info');
    const res = await runDevCppConsole(activeFileName);
    if (res.success) {
      showToast(res.message || 'Launched output in Windows console terminal!', 'success');
    } else if (res.needCompile) {
      showToast(res.message || 'Executable not found yet. In Dev-C++, press F9 or F11 to compile, then run!', 'info', 6000);
    } else {
      showToast(res.error || 'Could not launch console window', 'error');
    }
  };

  // 3. Open IDE Workspace Folder in Windows Explorer
  const handleOpenWorkspaceFolder = async () => {
    const res = await openIdeFolder(activeLanguage);
    if (res.success) {
      showToast(`Opened ${langMeta.name} workspace folder in Windows Explorer`, 'success');
    } else {
      showToast(`Could not open folder: ${res.error}`, 'error');
    }
  };

  // 4. Force Reload from Workspace
  const handleReloadFromDevCpp = () => {
    loadDevCppFile(true);
  };

  // 5. Clear file to 100% blank slate for manual typing from scratch
  const handleClearFile = async () => {
    await saveToIdeWorkspace('', activeLanguage, activeFileName);
    if (activeQuestion) {
      localStorage.removeItem(draftKeyFor(activeQuestion.id, activeLanguage));
    }
    setCode('');
    setFileSize(0);
    showToast('File cleared to blank slate for manual typing from scratch!', 'info');
  };

  const handleInsertTemplate = () => {
    handleManualCodeChange(langMeta.starterTemplate);
    showToast(`Inserted ${langMeta.name} starter template (${langMeta.runtimeLabel})!`, 'info', 2500);
  };

  // 6. Copy code
  const handleCopyCode = () => {
    navigator.clipboard.writeText(code);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
    showToast('Copied C code to clipboard!', 'info', 2000);
  };

  // 7. Save custom path for the active language's specified IDE
  const handleSaveCustomPath = async () => {
    if (!customPathInput.trim()) return;
    const res = await saveCustomPath(activeIde.id, customPathInput.trim());
    if (res.success) {
      setShowConfigModal(false);
      showToast(`Updated ${activeIde.name} path successfully!`, 'success');
    } else {
      showToast(res.error || `Invalid ${activeIde.name} executable path`, 'error');
    }
  };

  // 8. Download / Upload
  const handleDownloadFile = () => {
    downloadSourceFile(code, activeFileName, activeLanguage);
    showToast(`Downloaded ${activeFileWithExt} source file!`, 'success');
  };

  // Manual Code Typing on Web (saves draft locally + auto-syncs to disk IDE workspace)
  const handleManualCodeChange = (newCode: string) => {
    setCode(newCode);
    setFileSize(newCode.length);
    setLastModifiedTime(Date.now());
    if (activeQuestion) {
      localStorage.setItem(draftKeyFor(activeQuestion.id, activeLanguage), newCode);
    }

    clearTimeout(manualSaveTimerRef.current);
    manualSaveTimerRef.current = setTimeout(async () => {
      await saveToIdeWorkspace(newCode, activeLanguage, activeFileName);
    }, 450);
  };

  // Document Upload & Auto-Execute (.docx, .pdf, .c, .cpp, .txt, .doc, .md)
  const handleDocumentUpload = async (file: File) => {
    if (!file || !activeQuestion) return;

    setIsDocumentUploading(true);
    showToast(`📄 Parsing document "${file.name}"...`, 'info', 4000);

    const res = await uploadCodeDocument(file, activeQuestion.title);
    setIsDocumentUploading(false);

    if (res.success && res.code !== undefined) {
      setCode(res.code);
      setFileSize(res.size || res.code.length);
      setLastModifiedTime(Date.now());
      setUploadedDocInfo({
        name: file.name,
        size: file.size,
        lines: res.linesCount || res.code.split('\n').length,
        uploadedAt: new Date().toLocaleTimeString(),
      });
      showToast(
        `⚡ Extracted ${res.linesCount || res.code.split('\n').length} lines from "${file.name}"! Executing code...`,
        'success',
        4500
      );

      // Automatically execute and produce output in web console
      handleRunCodeWithCode(res.code);
      handleAutoEvaluateAllTestCases(res.code);
      setActiveConsoleTab('output');
    } else {
      showToast(res.error || `Could not parse document "${file.name}"`, 'error', 6000);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    handleDocumentUpload(file);
    e.target.value = '';
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const val = target.value;
      const newVal = val.substring(0, start) + '  ' + val.substring(end);
      handleManualCodeChange(newVal);
      setTimeout(() => {
        target.selectionStart = target.selectionEnd = start + 2;
      }, 0);
    }
  };

  // Compile Only (F9)
  const handleCompileOnly = async () => {
    setIsRunning(true);
    setActiveConsoleTab('compilerlog');
    const startTime = Date.now();
    const result = await executeCode(code, activeLanguage, '');
    const elapsed = Date.now() - startTime;

    setCompilerLog(
      `Checking & building ${langMeta.name} file: ${activeFileWithExt}...\n` +
      `Runtime: ${result.compiler || langMeta.runtimeLabel}\n` +
      `----------------------------------------\n` +
      (result.isCompileError
        ? `Build failed with exit code ${result.exitCode}:\n${result.stderr}`
        : `Build / syntax check successful!\nExecution time: ${result.executionTimeMs || elapsed}ms`)
    );

    setRunOutput({
      stdout: result.stdout,
      stderr: result.stderr,
      exitCode: result.exitCode,
      timeMs: result.executionTimeMs,
      isCompileError: result.isCompileError,
    });
    setIsRunning(false);
  };

  // Compile & Run against sample test cases (F11)
  const handleRunCodeWithCode = async (codeToRun: string) => {
    setIsRunning(true);
    setActiveConsoleTab('output');
    setSubmissionVerdict(null);

    const inputToUse = useCustomStdin
      ? customStdin
      : activeQuestion.testCases[selectedTestCaseIdx]?.input ?? activeQuestion.sampleInput;

    const result = await executeCode(codeToRun, activeLanguage, inputToUse);

    setCompilerLog(
      `Executing ${langMeta.name} solution: ${activeFileWithExt}...\n` +
      `Runtime: ${result.compiler || langMeta.runtimeLabel}\n` +
      `----------------------------------------\n` +
      (result.isCompileError
        ? `Build failed with exit code ${result.exitCode}:\n${result.stderr}`
        : `Execution complete (${result.executionTimeMs}ms • Exit code: ${result.exitCode})\n${result.compileOutput || ''}`)
    );

    setRunOutput({
      stdout: result.stdout,
      stderr: result.stderr,
      exitCode: result.exitCode,
      timeMs: result.executionTimeMs,
      isCompileError: result.isCompileError,
    });

    setIsRunning(false);
  };

  const handleRunCode = () => {
    handleRunCodeWithCode(code);
  };

  // Submit Solution against all test cases in the active language
  const handleSubmitCode = async () => {
    setIsSubmitting(true);
    setActiveConsoleTab('result');

    const testResult = await runAllTestCases(code, activeQuestion.testCases, activeLanguage);

    await submitCode({
      questionId: activeQuestion.id,
      code,
      language: activeLanguage,
      verdict: testResult.verdict,
      passedTests: testResult.totalPassed,
      totalTests: testResult.totalCount,
      executionTimeMs: testResult.avgTimeMs,
      errorMessage: testResult.errorMessage,
    });

    setSubmissionVerdict({
      verdict: testResult.verdict,
      passed: testResult.totalPassed,
      total: testResult.totalCount,
      evaluations: testResult.evaluations,
      timeMs: testResult.avgTimeMs,
      errorMessage: testResult.errorMessage,
    });

    setIsSubmitting(false);
  };

  const lines = code ? code.split('\n') : [`${langMeta.commentPrefix} (Empty ${langMeta.name} file - start typing or insert template)`];

  return (
    <div className="h-[calc(100vh-80px)] flex flex-col gap-2 max-w-[1700px] mx-auto">
      {/* Hidden file input for uploading code documents */}
      <input
        type="file"
        ref={fileInputRef}
        accept=".c,.cpp,.h,.py,.java,.js,.ts,.cs,.go,.rs,.kt,.swift,.php,.rb,.sql,.dart,.sh,.r,.R,.scala,.pl,.lua,.hs,.ex,.exs,.clj,.fs,.fsx,.m,.jl,.ps1,.asm,.txt,.text,.docx,.doc,.pdf,.md,.rtf"
        onChange={handleFileUpload}
        className="hidden"
      />
      <input
        type="file"
        ref={docFileInputRef}
        accept=".c,.cpp,.h,.py,.java,.js,.ts,.cs,.go,.rs,.kt,.swift,.php,.rb,.sql,.dart,.sh,.r,.R,.scala,.pl,.lua,.hs,.ex,.exs,.clj,.fs,.fsx,.m,.jl,.ps1,.asm,.txt,.text,.docx,.doc,.pdf,.md,.rtf"
        onChange={handleFileUpload}
        className="hidden"
      />

      {/* Dev-C++ Status Toast Notification */}
      {devCppToast && (
        <div
          className={`px-4 py-2.5 rounded-xl border text-xs flex items-center justify-between shadow-xl animate-in fade-in ${
            devCppToast.type === 'success'
              ? 'bg-emerald-950/90 border-emerald-500/50 text-emerald-100'
              : devCppToast.type === 'error'
              ? 'bg-rose-950/90 border-rose-500/50 text-rose-100'
              : 'bg-slate-900 dark:bg-[#18181b] border-slate-700 text-slate-100'
          }`}
        >
          <span className="flex items-center gap-2 font-medium">
            <Monitor className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>{devCppToast.message}</span>
          </span>
          <button
            onClick={() => setDevCppToast(null)}
            className="text-slate-400 hover:text-white ml-3 text-xs"
          >
            ✕
          </button>
        </div>
      )}

      {/* Dual Format Deployment Banner */}
      <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-950 dark:text-emerald-200 px-4 py-2.5 rounded-2xl text-xs flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-2.5">
          <span className="p-1.5 rounded-xl bg-emerald-500/20 text-emerald-700 dark:text-emerald-400">
            <Sparkles className="h-4 w-4" />
          </span>
          <span className="leading-relaxed">
            <strong>⚡ Dual Code Deployment Modes:</strong> You can choose <strong>Manual Typing</strong> (type directly on web or in Dev-C++ with 0-byte clean start), OR <strong>Deploy Document</strong> (upload your solution as Word <code className="font-mono font-bold">.docx</code>, PDF <code className="font-mono font-bold">.pdf</code>, Text <code className="font-mono font-bold">.txt</code>, or C <code className="font-mono font-bold">.c</code>). Uploaded documents are automatically parsed, displayed, and executed to produce program output!
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setAutoOpenEnabled(!autoOpenEnabled)}
            className={`px-3 py-1 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all ${
              autoOpenEnabled
                ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-300 dark:border-slate-700'
            }`}
            title={`Automatically launches ${activeIde.name} for ${langMeta.name} (or directs to its official download page if missing)`}
          >
            <Monitor className="h-3 w-3" />
            <span>Auto-Open IDE ({activeIde.shortName}): {autoOpenEnabled ? 'ON' : 'OFF'}</span>
          </button>
        </div>
      </div>

      {/* Top Bar: Problem Selector, Dev-C++ Connection Badge & Primary Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 rounded-2xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 text-xs shadow-sm text-slate-900 dark:text-slate-100">
        {/* Left: Problem Selector, Language Switcher & Status Badges */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
            <Code2 className="h-4 w-4 text-slate-700 dark:text-slate-300" />
            <span className="hidden sm:inline">Challenge:</span>
          </div>

          <div className="relative">
            <select
              value={activeQuestion.id}
              onChange={e => {
                const newId = e.target.value;
                const nextQ = getQuestionById(newId);
                setSelectedQuestionId(newId);
                if (nextQ?.language) {
                  handleLanguageChange(normalizeLanguage(nextQ.language));
                }
              }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1 text-xs text-slate-900 dark:text-white font-semibold outline-none cursor-pointer max-w-[200px] sm:max-w-[240px] truncate"
            >
              <optgroup label="Assigned Challenges">
                {questions.map(q => (
                  <option key={q.id} value={q.id} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                    [{getLanguageMeta(q.language).shortName}] {q.title} ({q.difficulty})
                  </option>
                ))}
              </optgroup>
              <optgroup label="Daily Practice Bank (All Languages)">
                {DAILY_PRACTICE_BANK.map(q => (
                  <option key={q.id} value={q.id} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                    [{getLanguageMeta(q.language).shortName}] {q.title} ({q.difficulty})
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          {/* Language Switcher (All 28 Languages) */}
          <select
            value={activeLanguage}
            onChange={e => handleLanguageChange(e.target.value as ProgrammingLanguage)}
            aria-label="Programming Language"
            className="bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1 text-xs text-slate-900 dark:text-white font-bold outline-none cursor-pointer"
          >
            {LANGUAGE_LIST.map(lang => (
              <option key={lang.id} value={lang.id} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                {lang.name} ({lang.runtimeLabel})
              </option>
            ))}
          </select>

          <LanguageBadge language={activeLanguage} />
          <DifficultyBadge difficulty={activeQuestion.difficulty} />
          {!activeQuestion.isDailyPractice && <TargetBadge assignedTo={activeQuestion.assignedTo} />}

          {isSolved && (
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
              <CheckCircle2 className="h-3 w-3" /> Solved
            </span>
          )}

          {isRealtimeConnected && (
            <span className="hidden xl:inline-flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded-full">
              <Radio className="h-3 w-3 animate-pulse" /> Real-Time Sync
            </span>
          )}
        </div>

        {/* Center: Specified Desktop IDE Status Indicator */}
        <div className="flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 text-[11px]">
          <span className="relative flex h-2.5 w-2.5">
            <span
              className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                activeIdeStatus.installed ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            <span
              className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                activeIdeStatus.installed ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />
          </span>
          <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1">
            <Monitor className="h-3.5 w-3.5 text-emerald-500" />
            {activeIde.name}: {activeIdeStatus.installed ? 'Installed' : 'Download Needed'}
          </span>
          <span className="font-mono text-slate-500 dark:text-slate-400 hidden md:inline">
            ({activeFileWithExt})
          </span>
        </div>

        {/* Right: Launch Specified IDE, Template, Run & Submit Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => handleOpenInDevCpp(false)}
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 font-extrabold flex items-center gap-1.5 border border-slate-700 dark:border-white shadow-sm transition-all"
            title={
              activeIdeStatus.installed
                ? `Open ${activeFileWithExt} in ${activeIde.name}`
                : `${activeIde.name} not found — click to open official download page`
            }
          >
            <Monitor className={`h-4 w-4 ${activeIdeStatus.installed ? 'text-emerald-400 dark:text-emerald-600' : 'text-amber-400 dark:text-amber-600'}`} />
            <span>{activeIdeStatus.installed ? `Open ${activeIde.shortName}` : `Get ${activeIde.shortName}`}</span>
          </button>

          {isDevCppLang ? (
            <button
              onClick={handleRunDevCppConsole}
              className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5 shadow-sm transition-all"
              title="Run the compiled program in interactive Windows console terminal"
            >
              <PlaySquare className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Console</span>
            </button>
          ) : (
            <button
              onClick={handleInsertTemplate}
              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white font-bold border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 transition-all"
              title={`Insert ${langMeta.name} starter boilerplate`}
            >
              <FileCode className="h-3.5 w-3.5 text-emerald-500" />
              <span className="hidden sm:inline">Template</span>
            </button>
          )}

          {/* Run Test Suite (F11) */}
          <button
            onClick={handleRunCode}
            disabled={isRunning || isSubmitting}
            className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center gap-1.5 shadow-sm transition-all disabled:opacity-50"
            title={`Run ${langMeta.name} code against sample input`}
          >
            <Play className={`h-3.5 w-3.5 ${isRunning ? 'animate-spin' : ''}`} />
            <span>{isRunning ? 'Running...' : 'Run Code'}</span>
          </button>

          {/* Submit Solution Button */}
          <button
            onClick={handleSubmitCode}
            disabled={isSubmitting || isRunning}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-bold flex items-center gap-1.5 shadow-md shadow-emerald-600/20 transition-all disabled:opacity-50"
            title="Submit solution and grade all test cases"
          >
            <Send className={`h-3.5 w-3.5 ${isSubmitting ? 'animate-pulse' : ''}`} />
            <span>Submit</span>
          </button>
        </div>
      </div>

      {/* Main Split Body: Left = Problem Statement; Right = Dev-C++ Workspace & Test Console */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-3 min-h-0">
        {/* Left Side: Problem Statement & Hints & History (5 cols) */}
        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden shadow-sm text-slate-900 dark:text-slate-100">
          {/* Tabs */}
          <div className="flex items-center border-b border-slate-200 dark:border-slate-800 px-3 bg-slate-50 dark:bg-slate-900/60 text-xs">
            <button
              onClick={() => setLeftTab('description')}
              className={`px-3 py-2.5 font-semibold flex items-center gap-1.5 border-b-2 transition-all ${
                leftTab === 'description'
                  ? 'border-slate-900 text-slate-900 dark:border-white dark:text-white font-bold'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <FileCode className="h-3.5 w-3.5 text-slate-700 dark:text-slate-300" /> Description
            </button>
            <button
              onClick={() => setLeftTab('hints')}
              className={`px-3 py-2.5 font-semibold flex items-center gap-1.5 border-b-2 transition-all ${
                leftTab === 'hints'
                  ? 'border-slate-900 text-slate-900 dark:border-white dark:text-white font-bold'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <HelpCircle className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" /> Hints ({activeQuestion.hints?.length || 0})
            </button>
            <button
              onClick={() => setLeftTab('history')}
              className={`px-3 py-2.5 font-semibold flex items-center gap-1.5 border-b-2 transition-all ${
                leftTab === 'history'
                  ? 'border-slate-900 text-slate-900 dark:border-white dark:text-white font-bold'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <History className="h-3.5 w-3.5 text-slate-700 dark:text-indigo-400" /> Submissions ({questionSubmissions.length})
            </button>
          </div>

          {/* Left Content Area */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            {leftTab === 'description' && (
              <>
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">{activeQuestion.title}</h2>
                  <p className="text-xs text-slate-600 dark:text-cyan-300 font-medium mt-0.5">
                    Topic: {activeQuestion.topic} ({activeQuestion.category})
                  </p>
                </div>

                {activeQuestion.teacherNote && (
                  <div className="bg-slate-50 dark:bg-indigo-950/30 border border-slate-200 dark:border-indigo-500/20 p-2.5 rounded-xl text-xs text-slate-800 dark:text-indigo-300">
                    <span className="font-semibold text-slate-900 dark:text-white">Study Note: </span>
                    {activeQuestion.teacherNote}
                  </div>
                )}

                <div className="whitespace-pre-line text-slate-700 dark:text-slate-300 space-y-2">
                  {activeQuestion.description}
                </div>

                <div className="pt-2">
                  <h4 className="font-bold text-slate-900 dark:text-slate-200 mb-1">Input Format:</h4>
                  <p className="text-slate-700 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/60 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
                    {activeQuestion.inputFormat}
                  </p>
                </div>

                <div>
                  <h4 className="font-bold text-slate-900 dark:text-slate-200 mb-1">Output Format:</h4>
                  <p className="text-slate-700 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/60 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
                    {activeQuestion.outputFormat}
                  </p>
                </div>

                {/* Sample Test Case */}
                <div className="space-y-2 pt-1">
                  <h4 className="font-bold text-slate-900 dark:text-slate-200">Sample Test Case:</h4>
                  <div className="grid grid-cols-2 gap-2 font-mono">
                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 mb-1 font-semibold">Input (stdin)</div>
                      <pre className="text-slate-900 dark:text-cyan-300 whitespace-pre-wrap font-medium">{activeQuestion.sampleInput}</pre>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 mb-1 font-semibold">Output (stdout)</div>
                      <pre className="text-emerald-700 dark:text-emerald-300 whitespace-pre-wrap font-medium">{activeQuestion.sampleOutput}</pre>
                    </div>
                  </div>
                </div>

                {activeQuestion.constraints?.length > 0 && (
                  <div>
                    <h4 className="font-bold text-slate-900 dark:text-slate-200 mb-1">Constraints:</h4>
                    <ul className="list-disc list-inside text-slate-700 dark:text-slate-400 space-y-0.5">
                      {activeQuestion.constraints.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}

            {leftTab === 'hints' && (
              <div className="space-y-3">
                <p className="text-slate-500 dark:text-slate-400">
                  Stuck on this C challenge? Click a hint below to reveal guidance step-by-step:
                </p>
                {activeQuestion.hints?.map((hint, idx) => {
                  const isOpen = showHintIdx === idx;
                  return (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 overflow-hidden"
                    >
                      <button
                        onClick={() => setShowHintIdx(isOpen ? null : idx)}
                        className="w-full text-left p-3 flex items-center justify-between text-xs font-semibold text-slate-900 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/50"
                      >
                        <span className="flex items-center gap-2">
                          <HelpCircle className="h-4 w-4 text-amber-500 dark:text-amber-400" />
                          Hint #{idx + 1}
                        </span>
                        <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                      </button>
                      {isOpen && (
                        <div className="p-3 pt-0 text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-950/40 border-t border-slate-200 dark:border-slate-800 text-xs">
                          {hint}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {leftTab === 'history' && (
              <div className="space-y-3">
                <h4 className="font-bold text-slate-900 dark:text-slate-200">Your Submission History:</h4>
                {questionSubmissions.length === 0 ? (
                  <p className="text-slate-500 py-4">No submissions yet for this problem.</p>
                ) : (
                  questionSubmissions.map(sub => (
                    <div
                      key={sub.id}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                            sub.verdict === 'Accepted'
                              ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-400'
                              : 'bg-rose-500/20 text-rose-700 dark:text-rose-400'
                          }`}
                        >
                          {sub.verdict}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          {new Date(sub.submittedAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-400">
                        <span>{sub.passedTests}/{sub.totalTests} tests passed</span>
                        <span>{sub.executionTimeMs} ms</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Dev-C++ Workspace Code Inspector + Execution & Test Console (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-2 min-h-0">
          {/* Dev-C++ Real-Time Workspace Inspector */}
          <div className="flex-1 min-h-[340px] rounded-2xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm flex flex-col">
            {/* Dev-C++ File Header Bar */}
            <div className="px-4 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Monitor className="h-4 w-4 text-emerald-500" />
                  {activeFileWithExt}
                </span>
                <span className="text-[10px] bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-400 px-1.5 py-0.5 rounded font-mono">
                  {isDevCppLang ? 'Dev-C++ Workspace' : langMeta.runtimeLabel}
                </span>
                <span
                  className={`text-[10px] border px-2 py-0.5 rounded-full font-semibold transition-all flex items-center gap-1 ${
                    fileSyncPulse
                      ? 'bg-emerald-500 text-white border-emerald-400 scale-105'
                      : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                  }`}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  {isDevCppLang ? 'Live Synced with Dev-C++' : 'Draft Auto-Saved'}
                </span>
              </div>

              {/* Dev-C++ Controls */}
              <div className="flex items-center gap-1.5">
                {/* Reload from Disk */}
                <button
                  onClick={handleReloadFromDevCpp}
                  disabled={isSyncing}
                  className="p-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                  title="Reload from Dev-C++ file on disk"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                </button>

                {/* Open Folder in Windows Explorer */}
                <button
                  onClick={handleOpenWorkspaceFolder}
                  className="p-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                  title="Open devcpp_workspace folder in Windows Explorer"
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                </button>

                {/* Clear File to Blank Slate */}
                <button
                  onClick={handleClearFile}
                  className="p-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-rose-500 hover:text-rose-600 dark:text-rose-400 border border-slate-200 dark:border-slate-700"
                  title="Clear file to 100% blank slate (0 bytes) for manual typing from scratch"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>

                {/* Copy Code */}
                <button
                  onClick={handleCopyCode}
                  className="p-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                  title="Copy code to clipboard"
                >
                  {isCopied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                </button>

                {/* Download source */}
                <button
                  onClick={handleDownloadFile}
                  className="p-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                  title={`Download ${activeFileWithExt}`}
                >
                  <Download className="h-3.5 w-3.5" />
                </button>

                {/* Upload source */}
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="p-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                  title="Upload source file or document (.c, .cpp, .py, .java, .js, .docx, .pdf, ...)"
                >
                  <Upload className="h-3.5 w-3.5" />
                </button>

                {/* Settings Modal */}
                <button
                  onClick={() => {
                    setCustomPathInput(devCppPath || 'C:\\Program Files (x86)\\Dev-Cpp\\devcpp.exe');
                    setShowConfigModal(true);
                  }}
                  className="p-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                  title="Dev-C++ Configuration"
                >
                  <SettingsIcon className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Dual Input Format Switcher Bar */}
            <div className="px-4 py-2 bg-slate-100/90 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Provide Code Via:</span>
                <div className="flex items-center rounded-xl bg-slate-200/80 dark:bg-slate-800/90 p-0.5 border border-slate-300 dark:border-slate-700">
                  <button
                    onClick={() => setInputMode('manual')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                      inputMode === 'manual'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm border border-slate-200/50 dark:border-slate-700'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <PenLine className="h-3.5 w-3.5 text-emerald-500" />
                    <span>✍️ Manual Typing</span>
                  </button>

                  <button
                    onClick={() => setInputMode('document')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                      inputMode === 'document'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm border border-slate-200/50 dark:border-slate-700'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <FileUp className="h-3.5 w-3.5 text-indigo-500" />
                    <span>📄 Deploy Document</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 text-[11px]">
                {inputMode === 'manual' ? (
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1 font-mono">
                    {isDevCppLang
                      ? 'Type hands-on • Auto-syncs to Dev-C++ on disk'
                      : `Type hands-on • Runs on ${langMeta.runtimeLabel} sandbox`}
                  </span>
                ) : (
                  <span className="text-indigo-600 dark:text-indigo-400 font-semibold flex items-center gap-1">
                    <FileText className="h-3.5 w-3.5" />
                    Supports Word (.docx), PDF (.pdf), Text (.txt), Source (.{langMeta.extension})
                  </span>
                )}
              </div>
            </div>

            {/* Dev-C++ Hands-On Shortcuts Bar */}
            <div className="px-4 py-1.5 bg-slate-50/70 dark:bg-slate-900/40 border-b border-slate-200 dark:border-slate-800 text-[11px] flex flex-wrap items-center justify-between text-slate-600 dark:text-slate-400 font-mono">
              <div className="flex items-center gap-3">
                <span><kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-bold">F9</kbd> Compile</span>
                <span><kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-bold">F10</kbd> Run Console</span>
                <span><kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-bold">F11</kbd> Compile & Run</span>
                <span><kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-bold">Ctrl+S</kbd> Auto-Sync</span>
              </div>
              <div className="flex items-center gap-2 font-sans text-[11px]">
                <label className="flex items-center gap-1 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={autoEvaluateOnSave}
                    onChange={e => setAutoEvaluateOnSave(e.target.checked)}
                    className="rounded text-emerald-600"
                  />
                  <span>Auto-Test on Save</span>
                </label>
              </div>
            </div>

            {/* Main Interactive Workspace Area */}
            <div className="flex-1 w-full overflow-hidden flex flex-col bg-slate-50 dark:bg-[#09090b]">
              {/* MODE 1: MANUAL TYPING */}
              {inputMode === 'manual' && (
                <div className="flex-1 flex flex-col min-h-0">
                  {/* Status header inside manual editor */}
                  <div className="px-4 py-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121214] text-[11px] font-sans flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                      <Database className="h-3.5 w-3.5" />
                      {isDevCppLang
                        ? `Manual Typing Mode (${langMeta.name}) • Synced with Dev-C++ & Web Draft`
                        : `Manual Typing Mode (${langMeta.name}) • Auto-saved locally • ${langMeta.runtimeLabel}`}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleClearFile}
                        className="px-2.5 py-1 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold flex items-center gap-1 border border-rose-200 dark:border-rose-900 transition-all"
                        title="Reset code to 0-byte blank slate"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Clear Blank</span>
                      </button>
                      {isDevCppLang ? (
                        <button
                          onClick={() => handleOpenInDevCpp(false)}
                          className="px-2.5 py-1 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-bold flex items-center gap-1 hover:scale-105 transition-all"
                          title="Open in native desktop Dev-C++ application"
                        >
                          <Monitor className="h-3 w-3 text-emerald-400 dark:text-emerald-600" />
                          <span>Open in Dev-C++</span>
                        </button>
                      ) : (
                        <button
                          onClick={handleInsertTemplate}
                          className="px-2.5 py-1 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-bold flex items-center gap-1 hover:scale-105 transition-all"
                          title={`Insert ${langMeta.name} starter code`}
                        >
                          <FileCode className="h-3 w-3 text-emerald-400 dark:text-emerald-600" />
                          <span>Template</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Built-in Free IDE Editor (Monaco Editor / VS Code Engine) */}
                  <div className="flex-1 flex flex-col min-h-[300px] overflow-hidden">
                    <div className="px-3 py-1 bg-slate-100/70 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-[10px]">
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                        Built-in Free {langMeta.name} IDE (Monaco Engine • {langMeta.runtimeLabel})
                      </span>
                      <button
                        type="button"
                        onClick={() => setUsePlainEditor(v => !v)}
                        className="text-slate-500 hover:text-slate-900 dark:hover:text-white font-semibold underline"
                      >
                        {usePlainEditor ? 'Switch to Monaco IDE' : 'Simple Editor'}
                      </button>
                    </div>
                    {usePlainEditor ? (
                      <div className="flex-1 flex overflow-auto min-h-[280px]">
                        <div className="w-11 select-none text-right pr-3 pt-3 text-slate-400 dark:text-slate-600 font-mono text-xs leading-relaxed shrink-0 border-r border-slate-200 dark:border-slate-800 bg-slate-100/40 dark:bg-slate-900/40">
                          {(code ? code.split('\n') : ['']).map((_, i) => (
                            <div key={i}>{i + 1}</div>
                          ))}
                        </div>
                        <textarea
                          value={code}
                          onChange={e => handleManualCodeChange(e.target.value)}
                          onKeyDown={handleEditorKeyDown}
                          placeholder={`${langMeta.commentPrefix} Type your ${langMeta.name} code manually here...`}
                          spellCheck={false}
                          className="w-full h-full min-h-[280px] p-3 bg-transparent font-mono text-xs leading-relaxed text-slate-900 dark:text-slate-100 outline-none resize-none placeholder:text-slate-400 dark:placeholder:text-slate-600"
                        />
                      </div>
                    ) : (
                      <div className="flex-1 min-h-[280px]">
                        <Editor
                          height="100%"
                          language={langMeta.monacoLanguage}
                          value={code}
                          theme={theme === 'dark' ? 'vs-dark' : 'light'}
                          onChange={val => handleManualCodeChange(val ?? '')}
                          options={{
                            fontSize: 13,
                            fontFamily: "'JetBrains Mono', Consolas, monospace",
                            minimap: { enabled: false },
                            scrollBeyondLastLine: false,
                            automaticLayout: true,
                            tabSize: 2,
                            wordWrap: 'on',
                            bracketPairColorization: { enabled: true },
                            padding: { top: 10, bottom: 10 },
                          }}
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* MODE 2: DOCUMENT UPLOAD */}
              {inputMode === 'document' && (
                <div className="flex-1 flex flex-col min-h-0 overflow-auto">
                  {/* Dropzone Area */}
                  <div
                    onDragOver={e => {
                      e.preventDefault();
                      setIsDragOver(true);
                    }}
                    onDragLeave={() => setIsDragOver(false)}
                    onDrop={e => {
                      e.preventDefault();
                      setIsDragOver(false);
                      const file = e.dataTransfer.files?.[0];
                      if (file) handleDocumentUpload(file);
                    }}
                    className={`m-3 p-5 rounded-2xl border-2 border-dashed transition-all text-center flex flex-col items-center justify-center ${
                      isDragOver
                        ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/20 scale-[1.01]'
                        : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-[#121214] hover:border-indigo-400'
                    }`}
                  >
                    <div className="h-12 w-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center text-indigo-600 dark:text-indigo-400 mb-2 shadow-sm">
                      {isDocumentUploading ? (
                        <RefreshCw className="h-6 w-6 animate-spin" />
                      ) : (
                        <UploadCloud className="h-6 w-6" />
                      )}
                    </div>

                    <h3 className="font-bold text-sm text-slate-900 dark:text-white mb-1">
                      {isDocumentUploading ? 'Extracting Code from Document...' : 'Deploy Code as Document'}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md mb-3 leading-relaxed">
                      Upload your solution document. The code content will be automatically extracted, displayed in the web, and <strong>immediately executed to produce output</strong>!
                    </p>

                    {/* Supported Format Badges */}
                    <div className="flex flex-wrap items-center justify-center gap-1.5 mb-3">
                      <span className="px-2 py-0.5 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-[10px] font-bold">
                        Word (.docx, .doc)
                      </span>
                      <span className="px-2 py-0.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-[10px] font-bold">
                        PDF (.pdf)
                      </span>
                      <span className="px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10px] font-bold">
                        Source (.c, .cpp, .py, .java, .js, .rs, ...)
                      </span>
                      <span className="px-2 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-[10px] font-bold">
                        Text (.txt, .md)
                      </span>
                    </div>

                    <button
                      onClick={() => docFileInputRef.current?.click()}
                      disabled={isDocumentUploading}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-2 shadow-md transition-all hover:scale-105 disabled:opacity-50"
                    >
                      <FileUp className="h-4 w-4" />
                      <span>Choose Document to Deploy</span>
                    </button>
                  </div>

                  {/* Extracted Code View */}
                  {code && code.trim().length > 0 && (
                    <div className="flex-1 flex flex-col mx-3 mb-3 border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-[#121214] overflow-hidden">
                      {/* Document Details Header */}
                      <div className="px-4 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                            <FileCheck2 className="h-4 w-4" />
                            {uploadedDocInfo?.name || activeFileWithExt}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold border border-emerald-500/30">
                            Parsed & Executed ({lines.length} lines • {fileSize} bytes)
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleRunCodeWithCode(code)}
                            disabled={isRunning}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1 transition-all"
                          >
                            <Play className="h-3 w-3" />
                            <span>Re-Execute Code</span>
                          </button>
                          <button
                            onClick={() => docFileInputRef.current?.click()}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold flex items-center gap-1 border border-slate-200 dark:border-slate-700 transition-all"
                          >
                            <Upload className="h-3 w-3" />
                            <span>Replace Document</span>
                          </button>
                        </div>
                      </div>

                      {/* Code Display / Editable Area (Monaco Editor) */}
                      <div className="flex-1 min-h-[240px]">
                        <Editor
                          height="100%"
                          language={langMeta.monacoLanguage}
                          value={code}
                          theme={theme === 'dark' ? 'vs-dark' : 'light'}
                          onChange={val => handleManualCodeChange(val ?? '')}
                          options={{
                            fontSize: 13,
                            fontFamily: "'JetBrains Mono', Consolas, monospace",
                            minimap: { enabled: false },
                            scrollBeyondLastLine: false,
                            automaticLayout: true,
                            tabSize: 2,
                            wordWrap: 'on',
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Console / Test Runner Bottom Pane */}
          <div className="h-56 rounded-2xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden shadow-sm text-slate-900 dark:text-slate-100">
            {/* Console Header Tabs */}
            <div className="flex items-center justify-between px-3 bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-xs">
              <div className="flex items-center">
                <button
                  onClick={() => setActiveConsoleTab('testcases')}
                  className={`px-3 py-2 font-semibold flex items-center gap-1.5 border-b-2 transition-all ${
                    activeConsoleTab === 'testcases'
                      ? 'border-slate-900 text-slate-900 dark:border-white dark:text-white font-bold'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Terminal className="h-3.5 w-3.5 text-slate-700 dark:text-slate-300" /> Test Cases
                </button>
                <button
                  onClick={() => setActiveConsoleTab('output')}
                  className={`px-3 py-2 font-semibold flex items-center gap-1.5 border-b-2 transition-all ${
                    activeConsoleTab === 'output'
                      ? 'border-slate-900 text-slate-900 dark:border-white dark:text-white font-bold'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Layers className="h-3.5 w-3.5 text-slate-700 dark:text-amber-400" /> Execution Output
                  {runOutput && (
                    <span
                      className={`h-2 w-2 rounded-full ${
                        runOutput.exitCode === 0 && !runOutput.isCompileError
                          ? 'bg-emerald-500'
                          : 'bg-rose-500'
                      }`}
                    />
                  )}
                </button>
                <button
                  onClick={() => setActiveConsoleTab('compilerlog')}
                  className={`px-3 py-2 font-semibold flex items-center gap-1.5 border-b-2 transition-all ${
                    activeConsoleTab === 'compilerlog'
                      ? 'border-slate-900 text-slate-900 dark:border-white dark:text-white font-bold'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Cpu className="h-3.5 w-3.5 text-slate-700 dark:text-indigo-400" /> Compiler Log
                </button>
                <button
                  onClick={() => setActiveConsoleTab('result')}
                  className={`px-3 py-2 font-semibold flex items-center gap-1.5 border-b-2 transition-all ${
                    activeConsoleTab === 'result'
                      ? 'border-slate-900 text-slate-900 dark:border-white dark:text-white font-bold'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> Evaluation Result
                  {submissionVerdict && (
                    <span
                      className={`text-[10px] px-1.5 rounded font-bold ${
                        submissionVerdict.verdict === 'Accepted'
                          ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                          : 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {submissionVerdict.verdict}
                    </span>
                  )}
                </button>
              </div>

              {runOutput && (
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono hidden sm:inline">
                  Time: {runOutput.timeMs}ms
                </span>
              )}
            </div>

            {/* Console Content */}
            <div className="flex-1 overflow-y-auto p-3 text-xs font-mono">
              {activeConsoleTab === 'testcases' && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    {activeQuestion.testCases.map((tc, idx) => (
                      <button
                        key={tc.id}
                        onClick={() => {
                          setSelectedTestCaseIdx(idx);
                          setUseCustomStdin(false);
                        }}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                          !useCustomStdin && selectedTestCaseIdx === idx
                            ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow'
                            : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        Case {idx + 1} {tc.isHidden && '(Hidden)'}
                      </button>
                    ))}
                    <button
                      onClick={() => setUseCustomStdin(true)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                        useCustomStdin
                          ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow'
                          : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      Custom Input
                    </button>
                  </div>

                  {useCustomStdin ? (
                    <div className="space-y-1">
                      <span className="text-slate-600 dark:text-slate-400 text-[11px]">Enter stdin values:</span>
                      <textarea
                        rows={3}
                        value={customStdin}
                        onChange={e => setCustomStdin(e.target.value)}
                        placeholder="Provide space/line separated input..."
                        className="w-full p-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-cyan-300 font-mono outline-none"
                      />
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                        <span className="text-slate-500 text-[10px] block font-semibold">Input (stdin):</span>
                        <pre className="text-slate-900 dark:text-cyan-300 whitespace-pre-wrap font-semibold">
                          {activeQuestion.testCases[selectedTestCaseIdx]?.input || '(Empty input)'}
                        </pre>
                      </div>
                      <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                        <span className="text-slate-500 text-[10px] block font-semibold">Expected (stdout):</span>
                        <pre className="text-emerald-700 dark:text-emerald-300 whitespace-pre-wrap font-semibold">
                          {activeQuestion.testCases[selectedTestCaseIdx]?.expectedOutput || '(None)'}
                        </pre>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeConsoleTab === 'output' && (
                <div>
                  {!runOutput ? (
                    <p className="text-slate-500 font-sans">
                      Click "Run Code" above{isDevCppLang ? ' or save in Dev-C++' : ''} to execute your {langMeta.name} code against test cases.
                    </p>
                  ) : runOutput.isCompileError ? (
                    <div className="text-rose-600 dark:text-rose-400 space-y-1">
                      <div className="flex items-center gap-1.5 font-bold">
                        <XCircle className="h-4 w-4" /> Compilation / Syntax Error ({langMeta.name})
                      </div>
                      <pre className="whitespace-pre-wrap text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/20 p-2.5 rounded-lg border border-rose-200 dark:border-rose-900/40">
                        {runOutput.stderr}
                      </pre>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div>
                        <span className="text-slate-600 dark:text-slate-500 text-[10px] block font-semibold">Program Output (stdout):</span>
                        <pre className="text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-950 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 whitespace-pre-wrap">
                          {runOutput.stdout || '(No output)'}
                        </pre>
                      </div>
                      {runOutput.stderr && (
                        <div>
                          <span className="text-amber-700 dark:text-amber-500 text-[10px] block font-semibold">Standard Error (stderr):</span>
                          <pre className="text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/20 p-2 rounded-lg whitespace-pre-wrap border border-amber-200 dark:border-amber-900/40">
                            {runOutput.stderr}
                          </pre>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {activeConsoleTab === 'compilerlog' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-400 border-b border-slate-200 dark:border-slate-800 pb-1.5">
                    <span className="font-sans font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <Cpu className="h-3.5 w-3.5 text-indigo-500 dark:text-cyan-400" />
                      {isDevCppLang
                        ? (devCppInstalled ? 'Dev-C++ Desktop MinGW GCC Toolchain' : `Dev-C++ / Piston ${langMeta.runtimeLabel}`)
                        : `Piston ${langMeta.name} (${langMeta.runtimeLabel}) Runtime`}
                    </span>
                    <span className="text-[10px] text-indigo-600 dark:text-cyan-400 font-mono">F9: Compile • F11: Compile & Run</span>
                  </div>
                  <pre className="text-slate-900 dark:text-slate-200 font-mono text-xs whitespace-pre-wrap leading-relaxed bg-white dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800/80 max-h-44 overflow-y-auto">
                    {compilerLog}
                  </pre>
                </div>
              )}

              {activeConsoleTab === 'result' && (
                <div>
                  {!submissionVerdict ? (
                    <p className="text-slate-500 font-sans">
                      Click "Submit" to evaluate all test cases in {langMeta.name} and record your progress.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {submissionVerdict.verdict === 'Accepted' ? (
                            <span className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                              <CheckCircle2 className="h-5 w-5" /> Verdict: Accepted!
                            </span>
                          ) : (
                            <span className="text-sm font-extrabold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                              <XCircle className="h-5 w-5" /> Verdict: {submissionVerdict.verdict}
                            </span>
                          )}
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            ({submissionVerdict.passed}/{submissionVerdict.total} test cases passed)
                          </span>
                        </div>

                        <div className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold bg-emerald-500/10 px-3 py-1 rounded-xl border border-emerald-500/20">
                          Synced with your partner in Real Time!
                        </div>
                      </div>

                      {/* Test Case evaluations row */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {submissionVerdict.evaluations.map((ev, i) => (
                          <div
                            key={i}
                            className={`p-2 rounded-lg border text-[11px] ${
                              ev.passed
                                ? 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                                : 'bg-rose-50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300'
                            }`}
                          >
                            <div className="font-bold flex items-center justify-between">
                              <span>Case #{i + 1}</span>
                              <span>{ev.passed ? '✓ Passed' : '✗ Failed'}</span>
                            </div>
                            <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                              {ev.executionTimeMs}ms
                            </div>
                          </div>
                        ))}
                      </div>

                      {submissionVerdict.errorMessage && (
                        <p className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/30 p-2 rounded-lg border border-rose-200 dark:border-rose-900/40">
                          {submissionVerdict.errorMessage}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Specified IDE Path Configuration Modal */}
      {showConfigModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white dark:bg-[#18181b] border border-slate-200 dark:border-slate-700 rounded-2xl p-6 max-w-lg w-full space-y-4 shadow-2xl text-slate-900 dark:text-white">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Monitor className="h-5 w-5 text-emerald-500" />
                <h3 className="font-bold text-base">Configure {activeIde.name} ({langMeta.name})</h3>
              </div>
              <button
                onClick={() => setShowConfigModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-slate-600 dark:text-slate-300">
                The platform automatically opens <strong>{activeIde.name}</strong> ({activeIde.vendor}) for <strong>{langMeta.name}</strong> files. If it is installed in a custom directory, enter its full executable path below:
              </p>

              <div>
                <label className="font-semibold block mb-1 text-slate-700 dark:text-slate-300">
                  {activeIde.name} Executable Path:
                </label>
                <input
                  type="text"
                  value={customPathInput}
                  onChange={e => setCustomPathInput(e.target.value)}
                  placeholder={`Full path to ${activeIde.name} executable`}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono text-xs outline-none focus:border-slate-900 dark:focus:border-white"
                />
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-[11px] space-y-1 text-slate-600 dark:text-slate-400">
                <div className="font-semibold text-slate-900 dark:text-slate-200">Current Status:</div>
                <div>
                  Status:{' '}
                  <span className={activeIdeStatus.installed ? 'text-emerald-500 font-bold' : 'text-amber-500 font-bold'}>
                    {activeIdeStatus.installed ? 'Installed & Ready' : 'Not Detected'}
                  </span>
                </div>
                <div>Detected Path: <span className="font-mono break-all">{activeIdeStatus.executablePath || 'None'}</span></div>
                <div>Workspace Directory: <span className="font-mono break-all">{globalIdeWorkspace || workspaceDir}</span></div>
                {!activeIdeStatus.installed && (
                  <div className="pt-1">
                    <a
                      href={activeIde.downloadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-amber-600 dark:text-amber-400 font-bold hover:underline"
                    >
                      Not installed — Download {activeIde.name} (Free) →
                    </a>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                onClick={() => setShowConfigModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveCustomPath}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 text-xs font-bold transition-all"
              >
                Save & Apply Path
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
