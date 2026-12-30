'use strict';

const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { spawn, execFileSync } = require('child_process');

const PORT = process.env.PORT || 3001;
const ROOT_DIR = __dirname;
const DATA_DIR = path.join(ROOT_DIR, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const IDE_PATHS_FILE = path.join(DATA_DIR, 'ide-paths.json');
const IDE_WORKSPACE_DIR = path.join(ROOT_DIR, 'ide_workspace');
const DEVCPP_WORKSPACE_DIR = path.join(ROOT_DIR, 'devcpp_workspace');

// Ensure required directories exist
[DATA_DIR, IDE_WORKSPACE_DIR, DEVCPP_WORKSPACE_DIR].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// ────────────────────────── IDE & LANGUAGE CATALOG ──────────────────────────

const IDE_CATALOG = {
  devcpp: {
    id: 'devcpp',
    name: 'Dev-C++',
    vendor: 'Embarcadero',
    license: 'Free & Open-Source',
    downloadUrl: 'https://github.com/Embarcadero/Dev-Cpp/releases',
    executables: ['devcpp.exe'],
    windowsPaths: [
      'C:\\Program Files (x86)\\Embarcadero\\Dev-Cpp\\devcpp.exe',
      'C:\\Program Files\\Embarcadero\\Dev-Cpp\\devcpp.exe',
      'C:\\Program Files (x86)\\Dev-Cpp\\devcpp.exe',
      'C:\\Program Files\\Dev-Cpp\\devcpp.exe',
      'C:\\Dev-Cpp\\devcpp.exe',
    ],
    scanPrefixes: [],
  },
  'python-idle-32': {
    id: 'python-idle-32',
    name: 'Python IDLE (32-bit)',
    vendor: 'Python Software Foundation',
    license: 'Free & Open-Source',
    downloadUrl: 'https://www.python.org/downloads/windows/',
    executables: ['pythonw.exe', 'python.exe'],
    windowsPaths: [],
    scanPrefixes: [],
  },
  eclipse: {
    id: 'eclipse',
    name: 'Eclipse IDE',
    vendor: 'Eclipse Foundation',
    license: 'Free & Open-Source',
    downloadUrl: 'https://www.eclipse.org/downloads/',
    executables: ['eclipse.exe'],
    windowsPaths: [
      '%USERPROFILE%\\eclipse\\java-2024-09\\eclipse\\eclipse.exe',
      'C:\\eclipse\\eclipse.exe',
      '%PROGRAMFILES%\\eclipse\\eclipse.exe',
    ],
    scanPrefixes: ['eclipse'],
  },
  vscode: {
    id: 'vscode',
    name: 'Visual Studio Code',
    vendor: 'Microsoft',
    license: 'Free',
    downloadUrl: 'https://code.visualstudio.com/download',
    executables: ['Code.exe', 'code.cmd'],
    windowsPaths: [
      '%LOCALAPPDATA%\\Programs\\Microsoft VS Code\\Code.exe',
      '%PROGRAMFILES%\\Microsoft VS Code\\Code.exe',
      '%PROGRAMFILES(X86)%\\Microsoft VS Code\\Code.exe',
    ],
    scanPrefixes: [],
  },
  visualstudio: {
    id: 'visualstudio',
    name: 'Visual Studio Community',
    vendor: 'Microsoft',
    license: 'Free',
    downloadUrl: 'https://visualstudio.microsoft.com/vs/community/',
    executables: ['devenv.exe'],
    windowsPaths: [
      '%PROGRAMFILES%\\Microsoft Visual Studio\\2022\\Community\\Common7\\IDE\\devenv.exe',
      '%PROGRAMFILES(X86)%\\Microsoft Visual Studio\\2019\\Community\\Common7\\IDE\\devenv.exe',
    ],
    scanPrefixes: [],
  },
  liteide: {
    id: 'liteide',
    name: 'LiteIDE',
    vendor: 'visualfc',
    license: 'Free & Open-Source',
    downloadUrl: 'https://github.com/visualfc/liteide/releases',
    executables: ['liteide.exe'],
    windowsPaths: [
      'C:\\liteide\\bin\\liteide.exe',
      '%PROGRAMFILES%\\LiteIDE\\bin\\liteide.exe',
      '%LOCALAPPDATA%\\Programs\\LiteIDE\\bin\\liteide.exe',
    ],
    scanPrefixes: [],
  },
  androidstudio: {
    id: 'androidstudio',
    name: 'Android Studio',
    vendor: 'Google',
    license: 'Free',
    downloadUrl: 'https://developer.android.com/studio',
    executables: ['studio64.exe', 'studio.exe'],
    windowsPaths: [
      '%PROGRAMFILES%\\Android\\Android Studio\\bin\\studio64.exe',
      '%LOCALAPPDATA%\\Programs\\Android Studio\\bin\\studio64.exe',
    ],
    scanPrefixes: [],
  },
  netbeans: {
    id: 'netbeans',
    name: 'Apache NetBeans',
    vendor: 'Apache Foundation',
    license: 'Free & Open-Source',
    downloadUrl: 'https://netbeans.apache.org/front/main/download/',
    executables: ['netbeans64.exe', 'netbeans.exe'],
    windowsPaths: [
      '%PROGRAMFILES%\\NetBeans\\bin\\netbeans64.exe',
      '%PROGRAMFILES%\\NetBeans-22\\netbeans\\bin\\netbeans64.exe',
      '%PROGRAMFILES%\\NetBeans-21\\netbeans\\bin\\netbeans64.exe',
    ],
    scanPrefixes: ['netbeans'],
  },
  dbeaver: {
    id: 'dbeaver',
    name: 'DBeaver Community',
    vendor: 'DBeaver',
    license: 'Free & Open-Source',
    downloadUrl: 'https://dbeaver.io/download/',
    executables: ['dbeaver.exe'],
    windowsPaths: [
      '%PROGRAMFILES%\\DBeaver\\dbeaver.exe',
      '%LOCALAPPDATA%\\DBeaver\\dbeaver.exe',
    ],
    scanPrefixes: [],
  },
  gitbash: {
    id: 'gitbash',
    name: 'Git Bash',
    vendor: 'Git for Windows',
    license: 'Free & Open-Source',
    downloadUrl: 'https://git-scm.com/downloads',
    executables: ['git-bash.exe'],
    windowsPaths: [
      '%PROGRAMFILES%\\Git\\git-bash.exe',
      '%PROGRAMFILES(X86)%\\Git\\git-bash.exe',
      '%LOCALAPPDATA%\\Programs\\Git\\git-bash.exe',
    ],
    scanPrefixes: [],
  },
  rstudio: {
    id: 'rstudio',
    name: 'RStudio Desktop',
    vendor: 'Posit',
    license: 'Free & Open-Source',
    downloadUrl: 'https://posit.co/downloads/',
    executables: ['rstudio.exe'],
    windowsPaths: [
      '%PROGRAMFILES%\\RStudio\\rstudio.exe',
      '%PROGRAMFILES%\\RStudio\\bin\\rstudio.exe',
      '%LOCALAPPDATA%\\Programs\\RStudio\\rstudio.exe',
    ],
    scanPrefixes: [],
  },
  octave: {
    id: 'octave',
    name: 'GNU Octave',
    vendor: 'GNU',
    license: 'Free & Open-Source',
    downloadUrl: 'https://octave.org/download',
    executables: ['octave-gui.exe', 'octave.exe'],
    windowsPaths: [
      '%PROGRAMFILES%\\GNU Octave\\Octave-9.2.0\\mingw64\\bin\\octave-gui.exe',
      '%PROGRAMFILES%\\GNU Octave\\Octave-8.4.0\\mingw64\\bin\\octave-gui.exe',
      '%PROGRAMFILES%\\GNU Octave\\Octave-8.1.0\\mingw64\\bin\\octave-gui.exe',
    ],
    scanPrefixes: [],
  },
  zerobrane: {
    id: 'zerobrane',
    name: 'ZeroBrane Studio',
    vendor: 'ZeroBrane',
    license: 'Free & Open-Source',
    downloadUrl: 'https://studio.zerobrane.com/download',
    executables: ['zbstudio.exe'],
    windowsPaths: [
      '%PROGRAMFILES(X86)%\\ZeroBraneStudio\\zbstudio.exe',
      '%PROGRAMFILES%\\ZeroBraneStudio\\zbstudio.exe',
      'C:\\ZeroBraneStudio\\zbstudio.exe',
    ],
    scanPrefixes: [],
  },
  sasm: {
    id: 'sasm',
    name: 'SASM',
    vendor: 'Dman95',
    license: 'Free & Open-Source',
    downloadUrl: 'https://dman95.github.io/SASM/',
    executables: ['sasm.exe'],
    windowsPaths: [
      '%PROGRAMFILES(X86)%\\SASM\\sasm.exe',
      '%PROGRAMFILES%\\SASM\\sasm.exe',
      'C:\\SASM\\sasm.exe',
    ],
    scanPrefixes: [],
  },
};

const LANGUAGE_META = {
  c: { ext: 'c', ideId: 'devcpp' },
  cpp: { ext: 'cpp', ideId: 'devcpp' },
  python: { ext: 'py', ideId: 'python-idle-32' },
  java: { ext: 'java', ideId: 'eclipse' },
  javascript: { ext: 'js', ideId: 'vscode' },
  typescript: { ext: 'ts', ideId: 'vscode' },
  csharp: { ext: 'cs', ideId: 'visualstudio' },
  go: { ext: 'go', ideId: 'liteide' },
  rust: { ext: 'rs', ideId: 'vscode' },
  kotlin: { ext: 'kt', ideId: 'androidstudio' },
  swift: { ext: 'swift', ideId: 'vscode' },
  php: { ext: 'php', ideId: 'netbeans' },
  ruby: { ext: 'rb', ideId: 'vscode' },
  sql: { ext: 'sql', ideId: 'dbeaver' },
  dart: { ext: 'dart', ideId: 'androidstudio' },
  bash: { ext: 'sh', ideId: 'gitbash' },
  r: { ext: 'R', ideId: 'rstudio' },
  scala: { ext: 'scala', ideId: 'vscode' },
  perl: { ext: 'pl', ideId: 'vscode' },
  lua: { ext: 'lua', ideId: 'zerobrane' },
  haskell: { ext: 'hs', ideId: 'vscode' },
  elixir: { ext: 'ex', ideId: 'vscode' },
  clojure: { ext: 'clj', ideId: 'vscode' },
  fsharp: { ext: 'fsx', ideId: 'vscode' },
  octave: { ext: 'm', ideId: 'octave' },
  julia: { ext: 'jl', ideId: 'vscode' },
  powershell: { ext: 'ps1', ideId: 'vscode' },
  nasm: { ext: 'asm', ideId: 'sasm' },
};

function normalizeLang(lang) {
  const clean = String(lang || 'c').toLowerCase().trim();
  const aliases = {
    'c++': 'cpp',
    py: 'python',
    python3: 'python',
    js: 'javascript',
    node: 'javascript',
    ts: 'typescript',
    'c#': 'csharp',
    cs: 'csharp',
    rs: 'rust',
    kt: 'kotlin',
    rb: 'ruby',
    sqlite: 'sql',
    sqlite3: 'sql',
    sh: 'bash',
    shell: 'bash',
    rscript: 'r',
    pl: 'perl',
    hs: 'haskell',
    ex: 'elixir',
    clj: 'clojure',
    'f#': 'fsharp',
    fs: 'fsharp',
    fsx: 'fsharp',
    matlab: 'octave',
    m: 'octave',
    jl: 'julia',
    ps1: 'powershell',
    pwsh: 'powershell',
    asm: 'nasm',
    assembly: 'nasm',
    nasm64: 'nasm',
  };
  const resolved = aliases[clean] || clean;
  return LANGUAGE_META[resolved] ? resolved : 'c';
}

function sanitizeBaseName(name) {
  const base = path.basename(String(name || 'main')).replace(/\.[^.]+$/, '');
  const safe = base.replace(/[^a-zA-Z0-9_-]/g, '_').replace(/^_+|_+$/g, '');
  return safe.slice(0, 64) || 'main';
}

function expandEnvPath(p) {
  return p.replace(/%([^%]+)%/g, (_, key) => process.env[key] || '');
}

// ────────────────────────── CUSTOM IDE PATH STORAGE ──────────────────────────

function loadCustomIdePaths() {
  try {
    if (fs.existsSync(IDE_PATHS_FILE)) {
      return JSON.parse(fs.readFileSync(IDE_PATHS_FILE, 'utf8'));
    }
  } catch {}
  return {};
}

function saveCustomIdePaths(paths) {
  fs.writeFileSync(IDE_PATHS_FILE, JSON.stringify(paths, null, 2), 'utf8');
}

// ────────────────────────── IDE DETECTION ──────────────────────────

function findInJetBrainsDirs(prefixes, executables) {
  const roots = [
    process.env.ProgramFiles || 'C:\\Program Files',
    process.env.USERPROFILE || '',
    path.join(process.env.USERPROFILE || '', 'eclipse'),
    path.join(process.env.LOCALAPPDATA || '', 'Programs'),
  ];

  for (const root of roots) {
    if (!root || !fs.existsSync(root)) continue;
    try {
      const entries = fs.readdirSync(root, { withFileTypes: true });
      for (const entry of entries) {
        if (!entry.isDirectory()) continue;
        if (!prefixes.some((p) => entry.name.toLowerCase().includes(p.toLowerCase()))) continue;
        for (const exe of executables) {
          const directRoot = path.join(root, entry.name, exe);
          if (fs.existsSync(directRoot)) return directRoot;
          const directBin = path.join(root, entry.name, 'bin', exe);
          if (fs.existsSync(directBin)) return directBin;
          // Handle nested version folder (e.g. eclipse/java-2024-09/eclipse/eclipse.exe or NetBeans-22/netbeans/bin/netbeans64.exe)
          try {
            const subEntries = fs.readdirSync(path.join(root, entry.name), { withFileTypes: true });
            for (const sub of subEntries) {
              if (!sub.isDirectory()) continue;
              const nestedRoot = path.join(root, entry.name, sub.name, exe);
              if (fs.existsSync(nestedRoot)) return nestedRoot;
              const nestedBin = path.join(root, entry.name, sub.name, 'bin', exe);
              if (fs.existsSync(nestedBin)) return nestedBin;
              const nestedEclipse = path.join(root, entry.name, sub.name, 'eclipse', exe);
              if (fs.existsSync(nestedEclipse)) return nestedEclipse;
              const nestedNetbeans = path.join(root, entry.name, sub.name, 'netbeans', 'bin', exe);
              if (fs.existsSync(nestedNetbeans)) return nestedNetbeans;
            }
          } catch {}
        }
      }
    } catch {}
  }
  return null;
}

function findInGNUOctave() {
  const root = path.join(process.env.ProgramFiles || 'C:\\Program Files', 'GNU Octave');
  if (!fs.existsSync(root)) return null;
  try {
    const entries = fs.readdirSync(root, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const cand1 = path.join(root, entry.name, 'mingw64', 'bin', 'octave-gui.exe');
      if (fs.existsSync(cand1)) return cand1;
      const cand2 = path.join(root, entry.name, 'bin', 'octave-gui.exe');
      if (fs.existsSync(cand2)) return cand2;
    }
  } catch {}
  return null;
}

function findOnPath(exeName) {
  if (process.platform === 'win32') {
    try {
      const out = execFileSync('where.exe', [exeName], {
        stdio: ['ignore', 'pipe', 'ignore'],
        timeout: 2000,
        encoding: 'utf8',
      });
      const firstLine = out.split(/\r?\n/).map((l) => l.trim()).find(Boolean);
      if (firstLine && fs.existsSync(firstLine)) return firstLine;
    } catch {}
  } else {
    try {
      const out = execFileSync('which', [exeName], {
        stdio: ['ignore', 'pipe', 'ignore'],
        timeout: 2000,
        encoding: 'utf8',
      });
      const firstLine = out.split(/\r?\n/).map((l) => l.trim()).find(Boolean);
      if (firstLine && fs.existsSync(firstLine)) return firstLine;
    } catch {}
  }
  return null;
}

function is32BitPython(pythonExe) {
  try {
    const out = execFileSync(pythonExe, ['-c', 'import struct; print(struct.calcsize("P")*8)'], {
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 3000,
      encoding: 'utf8',
    });
    return out.trim() === '32';
  } catch {
    return false;
  }
}

function findPythonIdle32() {
  if (process.platform !== 'win32') return null;

  const candidates = [];
  const searchRoots = [
    path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Python'),
    process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)',
    'C:\\',
    process.env.ProgramFiles || 'C:\\Program Files',
  ];

  // Prioritize explicit *-32 folders first
  for (const root of searchRoots) {
    if (!root || !fs.existsSync(root)) continue;
    try {
      const entries = fs.readdirSync(root, { withFileTypes: true });
      const matching = entries
        .filter((e) => e.isDirectory() && /^python/i.test(e.name))
        .sort((a, b) => {
          const a32 = /-32$/i.test(a.name) ? 0 : 1;
          const b32 = /-32$/i.test(b.name) ? 0 : 1;
          if (a32 !== b32) return a32 - b32;
          return b.name.localeCompare(a.name);
        });
      for (const entry of matching) {
        const dir = path.join(root, entry.name);
        const pyw = path.join(dir, 'pythonw.exe');
        const py = path.join(dir, 'python.exe');
        const idlePyw = path.join(dir, 'Lib', 'idlelib', 'idle.pyw');
        if (fs.existsSync(idlePyw) && (fs.existsSync(pyw) || fs.existsSync(py))) {
          candidates.push(fs.existsSync(pyw) ? pyw : py);
        }
      }
    } catch {}
  }

  // Also check Windows Python launcher `py -3-32`
  try {
    const out = execFileSync('py', ['-3-32', '-c', 'import sys; print(sys.executable)'], {
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 3000,
      encoding: 'utf8',
    });
    const exe = out.trim();
    if (exe && fs.existsSync(exe)) {
      const dir = path.dirname(exe);
      const pyw = path.join(dir, 'pythonw.exe');
      const idlePyw = path.join(dir, 'Lib', 'idlelib', 'idle.pyw');
      if (fs.existsSync(idlePyw)) {
        candidates.unshift(fs.existsSync(pyw) ? pyw : exe);
      }
    }
  } catch {}

  for (const cand of candidates) {
    const dir = path.dirname(cand);
    const pyCheck = fs.existsSync(path.join(dir, 'python.exe')) ? path.join(dir, 'python.exe') : cand;
    if (/-32([\\/]|$)/i.test(cand) || is32BitPython(pyCheck)) {
      return cand;
    }
  }
  return null;
}

const detectionCache = new Map();
const CACHE_TTL_MS = 30000;

function detectIde(ideId, bypassCache = false) {
  const config = IDE_CATALOG[ideId];
  if (!config) {
    return {
      ideId,
      ideName: ideId,
      vendor: '',
      installed: false,
      executablePath: null,
      downloadUrl: 'https://code.visualstudio.com/download',
    };
  }

  const cached = detectionCache.get(ideId);
  if (!bypassCache && cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.value;
  }

  let foundPath = null;

  // 1. Check user-configured custom path first
  const customPaths = loadCustomIdePaths();
  if (customPaths[ideId] && fs.existsSync(customPaths[ideId])) {
    foundPath = customPaths[ideId];
  }

  // 2. Specialized detector for Python IDLE (32-bit)
  if (!foundPath && ideId === 'python-idle-32') {
    foundPath = findPythonIdle32();
  }

  // 3. Check standard Windows install paths
  if (!foundPath && process.platform === 'win32') {
    for (const raw of config.windowsPaths) {
      const expanded = expandEnvPath(raw);
      if (expanded && fs.existsSync(expanded)) {
        foundPath = expanded;
        break;
      }
    }
  }

  // 4. Scan versioned install folders (Eclipse, NetBeans, GNU Octave)
  if (!foundPath && process.platform === 'win32' && config.scanPrefixes && config.scanPrefixes.length > 0) {
    foundPath = findInJetBrainsDirs(config.scanPrefixes, config.executables);
  }
  if (!foundPath && process.platform === 'win32' && ideId === 'octave') {
    foundPath = findInGNUOctave();
  }

  // 5. Check PATH via where.exe / which (skip generic PATH for python-idle-32 so 64-bit Python doesn't hijack it)
  if (!foundPath && ideId !== 'python-idle-32') {
    for (const exe of config.executables) {
      const fromPath = findOnPath(exe);
      if (fromPath) {
        foundPath = fromPath;
        break;
      }
    }
  }

  // Special case: for VS Code on Windows, prefer Code.exe over code.cmd shim for detached launch
  if (foundPath && ideId === 'vscode' && foundPath.toLowerCase().endsWith('code.cmd')) {
    const binDir = path.dirname(foundPath);
    const parentExe = path.join(binDir, '..', 'Code.exe');
    if (fs.existsSync(parentExe)) {
      foundPath = path.resolve(parentExe);
    }
  }

  const result = {
    ideId: config.id,
    ideName: config.name,
    vendor: config.vendor,
    license: config.license || 'Free',
    installed: Boolean(foundPath),
    executablePath: foundPath,
    downloadUrl: config.downloadUrl,
    cloudMode: process.platform !== 'win32' && process.env.NODE_ENV === 'production',
  };

  detectionCache.set(ideId, { ts: Date.now(), value: result });
  return result;
}

function getWorkspacePathForFile(lang, filename) {
  const meta = LANGUAGE_META[lang];
  const safeBase = sanitizeBaseName(filename);
  const fullName = `${safeBase}.${meta.ext}`;
  const langDir = lang === 'c' || lang === 'cpp'
    ? DEVCPP_WORKSPACE_DIR
    : path.join(IDE_WORKSPACE_DIR, lang);

  if (!fs.existsSync(langDir)) {
    fs.mkdirSync(langDir, { recursive: true });
  }
  const resolved = path.resolve(langDir, fullName);
  if (!resolved.startsWith(path.resolve(langDir))) {
    throw new Error('Invalid file path');
  }
  return { dir: langDir, fullName, filePath: resolved };
}

function launchIdeExecutable(executablePath, filePath, ideId) {
  const lower = executablePath.toLowerCase();
  if (ideId === 'python-idle-32') {
    const dir = path.dirname(executablePath);
    const idlePyw = path.join(dir, 'Lib', 'idlelib', 'idle.pyw');
    const args = fs.existsSync(idlePyw)
      ? [idlePyw, '-e', filePath]
      : ['-m', 'idlelib', '-e', filePath];
    const child = spawn(executablePath, args, {
      detached: true,
      stdio: 'ignore',
      windowsHide: false,
    });
    child.unref();
    return;
  }

  if (ideId === 'gitbash') {
    const dir = path.dirname(filePath);
    const child = spawn(executablePath, [`--cd=${dir}`], {
      detached: true,
      stdio: 'ignore',
      windowsHide: false,
    });
    child.unref();
    return;
  }

  if (lower.endsWith('.cmd') || lower.endsWith('.bat')) {
    const child = spawn('cmd.exe', ['/c', executablePath, filePath], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
    });
    child.unref();
    return;
  }

  const child = spawn(executablePath, [filePath], {
    detached: true,
    stdio: 'ignore',
    windowsHide: false,
  });
  child.unref();
}

function findLocalGcc(lang) {
  const exe = lang === 'cpp' ? 'g++.exe' : 'gcc.exe';
  const candidates = [
    path.join('C:\\Program Files (x86)\\Embarcadero\\Dev-Cpp\\TDM-GCC-64\\bin', exe),
    path.join('C:\\Program Files\\Embarcadero\\Dev-Cpp\\TDM-GCC-64\\bin', exe),
    path.join('C:\\Program Files (x86)\\Dev-Cpp\\MinGW64\\bin', exe),
    path.join('C:\\MinGW\\bin', exe),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return findOnPath(lang === 'cpp' ? 'g++' : 'gcc');
}

// ────────────────────────── PASSWORD HASHING ──────────────────────────

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored) return false;
  if (!stored.includes(':')) {
    // Legacy plaintext fallback comparison
    return String(password) === stored;
  }
  const [salt, keyHex] = stored.split(':');
  const derived = crypto.scryptSync(String(password), salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

// ────────────────────────── STATE PERSISTENCE ──────────────────────────

const DEFAULT_DB = {
  users: [],
  questions: [],
  submissions: [],
  challenges: [],
  notifications: [],
};

function loadDb() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
      return {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        questions: Array.isArray(parsed.questions) ? parsed.questions : [],
        submissions: Array.isArray(parsed.submissions) ? parsed.submissions : [],
        challenges: Array.isArray(parsed.challenges) ? parsed.challenges : [],
        notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      };
    }
  } catch {}
  return { ...DEFAULT_DB };
}

function saveDb(state) {
  fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2), 'utf8');
}

function sanitizeUser(u) {
  if (!u) return null;
  const { password, ...rest } = u;
  return rest;
}

function sanitizedState(state) {
  return {
    users: state.users.map(sanitizeUser),
    questions: state.questions,
    submissions: state.submissions,
    challenges: state.challenges,
    notifications: state.notifications,
  };
}

let db = loadDb();

// ────────────────────────── EXPRESS & WEBSOCKET ──────────────────────────

const app = express();
// Allow Chrome/Edge Private Network Access so the deployed GitHub Pages site
// can talk to the user's own local IDE companion server (http://127.0.0.1:3001)
app.use((req, res, next) => {
  if (req.headers['access-control-request-private-network']) {
    res.setHeader('Access-Control-Allow-Private-Network', 'true');
  }
  next();
});
app.use(cors());
app.use(express.json({ limit: '15mb' }));

const server = http.createServer(app);
const wss = new WebSocket.Server({ server, path: '/ws' });
const onlineUsers = new Map(); // ws -> userId

function broadcast(payload) {
  const msg = JSON.stringify(payload);
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(msg);
    }
  });
}

function broadcastOnlineUsers() {
  const ids = Array.from(new Set(Array.from(onlineUsers.values()).filter(Boolean)));
  broadcast({ type: 'ONLINE_USERS_UPDATE', onlineUserIds: ids });
}

wss.on('connection', (ws) => {
  ws.send(JSON.stringify({ type: 'INIT_STATE', data: sanitizedState(db) }));
  broadcastOnlineUsers();

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(String(raw));
      if (msg.type === 'IDENTIFY' && msg.userId) {
        onlineUsers.set(ws, msg.userId);
        broadcastOnlineUsers();
      }
    } catch {}
  });

  ws.on('close', () => {
    onlineUsers.delete(ws);
    broadcastOnlineUsers();
  });
});

// Watch Dev-C++ and multi-language IDE workspaces for live Ctrl+S sync
try {
  fs.watch(DEVCPP_WORKSPACE_DIR, { persistent: false }, (eventType, filename) => {
    if (!filename || (!filename.endsWith('.c') && !filename.endsWith('.cpp'))) return;
    const fullPath = path.join(DEVCPP_WORKSPACE_DIR, filename);
    if (!fs.existsSync(fullPath)) return;
    try {
      const stat = fs.statSync(fullPath);
      const code = fs.readFileSync(fullPath, 'utf8');
      broadcast({
        type: 'DEVCPP_FILE_SAVED',
        filename,
        code,
        size: stat.size,
        lastModified: stat.mtimeMs,
      });
    } catch {}
  });
} catch {}

try {
  fs.watch(IDE_WORKSPACE_DIR, { persistent: false, recursive: process.platform === 'win32' }, (eventType, relName) => {
    if (!relName) return;
    const fullPath = path.join(IDE_WORKSPACE_DIR, relName);
    if (!fs.existsSync(fullPath)) return;
    try {
      const stat = fs.statSync(fullPath);
      if (!stat.isFile()) return;
      const code = fs.readFileSync(fullPath, 'utf8');
      broadcast({
        type: 'IDE_FILE_SAVED',
        filename: path.basename(fullPath),
        relativePath: relName,
        code,
        size: stat.size,
        lastModified: stat.mtimeMs,
      });
    } catch {}
  });
} catch {}

// ────────────────────────── NETWORK & STATE ROUTES ──────────────────────────

app.get('/api/health', (req, res) => {
  res.json({ ok: true, status: 'healthy', uptime: process.uptime(), languages: Object.keys(LANGUAGE_META).length });
});

app.get('/api/network-ip', (req, res) => {
  const nets = os.networkInterfaces();
  let ip = 'localhost';
  for (const list of Object.values(nets)) {
    for (const info of list || []) {
      if (info.family === 'IPv4' && !info.internal) {
        ip = info.address;
        break;
      }
    }
    if (ip !== 'localhost') break;
  }
  res.json({ ip, webUrl: `http://${ip}:5173` });
});

app.get('/api/state', (req, res) => {
  res.json(sanitizedState(db));
});

// ────────────────────────── AUTH ROUTES ──────────────────────────

app.post('/api/auth/register', (req, res) => {
  const { email, loginId, username, password, name, role, avatar } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanUser = String(loginId || username || cleanEmail.split('@')[0] || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-zA-Z0-9_-]/g, '');

  if (!cleanEmail || !cleanUser || !password || !name) {
    return res.status(400).json({ success: false, error: 'All fields are required.' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ success: false, error: 'Password must be at least 6 characters.' });
  }
  if (db.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
    return res.status(409).json({ success: false, error: 'An account with this email already exists.' });
  }
  if (db.users.some((u) => u.username.toLowerCase() === cleanUser)) {
    return res.status(409).json({ success: false, error: `Login ID "@${cleanUser}" is already taken.` });
  }

  const newUser = {
    id: `user_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
    username: cleanUser,
    name: String(name).trim(),
    email: cleanEmail,
    password: hashPassword(password),
    role: role === 'admin' ? 'admin' : 'friend',
    avatar: avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(cleanUser)}`,
    streak: 0,
    bestStreak: 0,
    lastActiveDate: new Date().toISOString().split('T')[0],
    bio: role === 'admin' ? 'Task Creator & Polyglot Coder' : 'Task Participant & Polyglot Coder',
    level: 'Code Apprentice',
    created_at: new Date().toISOString(),
  };

  db.users.push(newUser);
  saveDb(db);
  const safe = sanitizeUser(newUser);
  broadcast({ type: 'USER_REGISTERED', user: safe });
  res.json({ success: true, user: safe });
});

app.post('/api/auth/login', (req, res) => {
  const { identifier, loginId, email, password } = req.body || {};
  const cleanId = String(identifier || loginId || email || '').trim().toLowerCase();
  const found = db.users.find(
    (u) =>
      u.email.toLowerCase() === cleanId ||
      u.username.toLowerCase() === cleanId ||
      u.id.toLowerCase() === cleanId
  );

  if (!found) {
    return res.status(401).json({ success: false, error: 'No account found with this Login ID or Email.' });
  }
  if (!verifyPassword(password, found.password)) {
    return res.status(401).json({ success: false, error: 'Incorrect password.' });
  }
  res.json({ success: true, user: sanitizeUser(found) });
});

// ────────────────────────── QUESTIONS / SUBMISSIONS / CHALLENGES ──────────────────────────

app.post('/api/questions', (req, res) => {
  const question = {
    ...req.body,
    id: req.body.id || `q_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
    language: normalizeLang(req.body.language),
    created_at: new Date().toISOString(),
  };
  db.questions.unshift(question);
  saveDb(db);
  broadcast({ type: 'QUESTION_ASSIGNED', question, state: sanitizedState(db) });
  res.json({ success: true, question });
});

app.put('/api/questions/:id', (req, res) => {
  const idx = db.questions.findIndex((q) => q.id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, error: 'Not found' });
  db.questions[idx] = { ...db.questions[idx], ...req.body };
  saveDb(db);
  broadcast({ type: 'QUESTION_UPDATED', question: db.questions[idx] });
  res.json({ success: true, question: db.questions[idx] });
});

app.delete('/api/questions/:id', (req, res) => {
  db.questions = db.questions.filter((q) => q.id !== req.params.id);
  saveDb(db);
  broadcast({ type: 'QUESTION_DELETED', questionId: req.params.id });
  res.json({ success: true });
});

app.post('/api/submissions', (req, res) => {
  const submission = {
    ...req.body,
    id: `sub_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
    language: normalizeLang(req.body.language),
    submittedAt: new Date().toISOString(),
  };
  db.submissions.unshift(submission);
  saveDb(db);
  broadcast({ type: 'SUBMISSION_RECORDED', submission, state: sanitizedState(db) });
  res.json({ success: true, submission });
});

app.post('/api/submissions/review', (req, res) => {
  const { submissionId, comment } = req.body || {};
  const idx = db.submissions.findIndex((s) => s.id === submissionId);
  if (idx === -1) return res.status(404).json({ success: false, error: 'Submission not found' });
  db.submissions[idx] = { ...db.submissions[idx], reviewComment: String(comment || '') };
  saveDb(db);
  broadcast({ type: 'REVIEW_ADDED', submission: db.submissions[idx], state: sanitizedState(db) });
  res.json({ success: true, submission: db.submissions[idx] });
});

app.post('/api/challenges', (req, res) => {
  const challenge = {
    ...req.body,
    id: req.body.id || `chal_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
    language: normalizeLang(req.body.language),
  };
  db.challenges.unshift(challenge);
  saveDb(db);
  broadcast({ type: 'CHALLENGE_CREATED', challenge, state: sanitizedState(db) });
  res.json({ success: true, challenge });
});

app.put('/api/challenges/:id', (req, res) => {
  const idx = db.challenges.findIndex((c) => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, error: 'Challenge not found' });
  db.challenges[idx] = { ...db.challenges[idx], ...req.body };
  saveDb(db);
  broadcast({ type: 'CHALLENGE_UPDATED', challenge: db.challenges[idx] });
  res.json({ success: true, challenge: db.challenges[idx] });
});

app.post('/api/notifications/read', (req, res) => {
  const { userId, notifId } = req.body || {};
  db.notifications = db.notifications.map((n) => {
    if (notifId && n.id === notifId) return { ...n, read: true };
    if (!notifId && userId && n.userId === userId) return { ...n, read: true };
    return n;
  });
  saveDb(db);
  res.json({ success: true });
});

app.post('/api/reset', (req, res) => {
  db = { ...DEFAULT_DB, users: db.users };
  saveDb(db);
  broadcast({ type: 'RESET_STATE', state: sanitizedState(db) });
  res.json({ success: true });
});

// ────────────────────────── MULTI-IDE ROUTES ──────────────────────────

app.get('/api/ide/catalog', (req, res) => {
  const refresh = req.query.refresh === '1' || req.query.refresh === 'true';
  const catalog = Object.keys(IDE_CATALOG).map((ideId) => detectIde(ideId, refresh));
  res.json({
    success: true,
    platform: process.platform,
    workspaceDir: IDE_WORKSPACE_DIR,
    ides: catalog,
  });
});

app.get('/api/ide/detect', (req, res) => {
  const lang = normalizeLang(req.query.language);
  const ideId = req.query.ideId && IDE_CATALOG[req.query.ideId]
    ? req.query.ideId
    : LANGUAGE_META[lang].ideId;
  const info = detectIde(ideId, req.query.refresh === '1');
  const workspaceDir = lang === 'c' || lang === 'cpp'
    ? DEVCPP_WORKSPACE_DIR
    : path.join(IDE_WORKSPACE_DIR, lang);
  res.json({
    ...info,
    language: lang,
    workspaceDir,
  });
});

app.post('/api/ide/open', (req, res) => {
  try {
    const lang = normalizeLang(req.body.language);
    const meta = LANGUAGE_META[lang];
    const code = typeof req.body.code === 'string' ? req.body.code : '';
    const filename = req.body.filename || 'main';
    const { fullName, filePath, dir } = getWorkspacePathForFile(lang, filename);

    // Save the file on disk (preserve existing non-empty file if caller passed empty string and file already exists)
    if (code.length > 0 || !fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, code, 'utf8');
    }

    const ideInfo = detectIde(meta.ideId, true);

    if (!ideInfo.installed || !ideInfo.executablePath) {
      return res.json({
        success: true,
        installed: false,
        launched: false,
        language: lang,
        ideId: ideInfo.ideId,
        ideName: ideInfo.ideName,
        downloadUrl: ideInfo.downloadUrl,
        filePath,
        filename: fullName,
        workspaceDir: dir,
        message: `${ideInfo.ideName} is not installed on this computer. Redirecting to official download page.`,
      });
    }

    launchIdeExecutable(ideInfo.executablePath, filePath, ideInfo.ideId);

    return res.json({
      success: true,
      installed: true,
      launched: true,
      language: lang,
      ideId: ideInfo.ideId,
      ideName: ideInfo.ideName,
      executablePath: ideInfo.executablePath,
      downloadUrl: ideInfo.downloadUrl,
      filePath,
      filename: fullName,
      workspaceDir: dir,
      message: `Opened ${fullName} in ${ideInfo.ideName}!`,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      error: err?.message || 'Failed to open IDE',
    });
  }
});

app.post('/api/ide/save-file', (req, res) => {
  try {
    const lang = normalizeLang(req.body.language);
    const code = typeof req.body.code === 'string' ? req.body.code : '';
    const { fullName, filePath } = getWorkspacePathForFile(lang, req.body.filename || 'main');
    fs.writeFileSync(filePath, code, 'utf8');
    const stat = fs.statSync(filePath);
    res.json({
      success: true,
      filename: fullName,
      filePath,
      size: stat.size,
      lastModified: stat.mtimeMs,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err?.message || 'Save failed' });
  }
});

app.get('/api/ide/read-file', (req, res) => {
  try {
    const lang = normalizeLang(req.query.language);
    const { fullName, filePath } = getWorkspacePathForFile(lang, req.query.filename || 'main');
    if (!fs.existsSync(filePath)) {
      return res.json({ success: true, exists: false, code: '', filename: fullName, filePath });
    }
    const stat = fs.statSync(filePath);
    const code = fs.readFileSync(filePath, 'utf8');
    res.json({
      success: true,
      exists: true,
      code,
      filename: fullName,
      filePath,
      size: stat.size,
      lastModified: stat.mtimeMs,
    });
  } catch (err) {
    res.status(500).json({ success: false, exists: false, error: err?.message || 'Read failed' });
  }
});

app.post('/api/ide/set-custom-path', (req, res) => {
  const ideId = req.body.ideId && IDE_CATALOG[req.body.ideId] ? req.body.ideId : 'devcpp';
  const customPath = String(req.body.customPath || '').trim().replace(/^"(.*)"$/, '$1');
  if (!customPath || !fs.existsSync(customPath)) {
    return res.status(400).json({
      success: false,
      error: `Executable not found at "${customPath}". Please verify the full path.`,
    });
  }
  const paths = loadCustomIdePaths();
  paths[ideId] = customPath;
  saveCustomIdePaths(paths);
  detectionCache.delete(ideId);
  const updated = detectIde(ideId, true);
  res.json({
    success: true,
    ideId,
    devCppPath: ideId === 'devcpp' ? customPath : undefined,
    executablePath: updated.executablePath,
    installed: updated.installed,
    ideName: updated.ideName,
  });
});

app.post('/api/ide/open-folder', (req, res) => {
  try {
    const lang = req.body?.language ? normalizeLang(req.body.language) : null;
    const targetDir = lang
      ? (lang === 'c' || lang === 'cpp' ? DEVCPP_WORKSPACE_DIR : path.join(IDE_WORKSPACE_DIR, lang))
      : IDE_WORKSPACE_DIR;
    if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });
    if (process.platform === 'win32') {
      const child = spawn('explorer.exe', [targetDir], { detached: true, stdio: 'ignore' });
      child.unref();
    }
    res.json({ success: true, workspaceDir: targetDir });
  } catch (err) {
    res.status(500).json({ success: false, error: err?.message || 'Could not open folder' });
  }
});

app.get('/api/ide/workspace-files', (req, res) => {
  const files = [];
  const collect = (dir) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) collect(full);
      else {
        const st = fs.statSync(full);
        files.push({ name: entry.name, path: full, size: st.size, lastModified: st.mtimeMs });
      }
    }
  };
  collect(DEVCPP_WORKSPACE_DIR);
  collect(IDE_WORKSPACE_DIR);
  res.json({ success: true, files, workspaceDir: IDE_WORKSPACE_DIR });
});

// Legacy Dev-C++ endpoints wired to unified multi-IDE engine
app.get('/api/ide/detect-devcpp', (req, res) => {
  const info = detectIde('devcpp', req.query.refresh === '1');
  const filesCount = fs.existsSync(DEVCPP_WORKSPACE_DIR) ? fs.readdirSync(DEVCPP_WORKSPACE_DIR).length : 0;
  res.json({
    installed: info.installed,
    devCppPath: info.executablePath,
    gccPath: findLocalGcc('c'),
    workspaceDir: DEVCPP_WORKSPACE_DIR,
    filesCount,
    ready: info.installed,
    downloadUrl: info.downloadUrl,
  });
});

app.post('/api/ide/open-devcpp', (req, res) => {
  req.body = { ...req.body, language: req.body.language || 'c' };
  const lang = normalizeLang(req.body.language);
  try {
    const code = typeof req.body.code === 'string' ? req.body.code : '';
    const { fullName, filePath } = getWorkspacePathForFile(lang, req.body.filename || 'main');
    if (code.length > 0 || !fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, code, 'utf8');
    }
    const ideInfo = detectIde('devcpp', true);
    if (!ideInfo.installed || !ideInfo.executablePath) {
      return res.json({
        success: true,
        installed: false,
        launched: false,
        ideId: 'devcpp',
        ideName: 'Dev-C++',
        downloadUrl: ideInfo.downloadUrl,
        filePath,
        filename: fullName,
        message: 'Dev-C++ is not installed on this computer.',
      });
    }
    launchIdeExecutable(ideInfo.executablePath, filePath, 'devcpp');
    res.json({
      success: true,
      installed: true,
      launched: true,
      ideId: 'devcpp',
      ideName: 'Dev-C++',
      devCppPath: ideInfo.executablePath,
      filePath,
      filename: fullName,
      message: `Opened ${fullName} in Dev-C++!`,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err?.message || 'Failed to launch Dev-C++' });
  }
});

app.post('/api/ide/run-devcpp-console', (req, res) => {
  const safeBase = sanitizeBaseName(req.body?.filename || 'main');
  const exePath = path.join(DEVCPP_WORKSPACE_DIR, `${safeBase}.exe`);
  if (!fs.existsSync(exePath)) {
    return res.json({
      success: false,
      needCompile: true,
      message: `Compiled executable ${safeBase}.exe not found yet. Press F9/F11 in Dev-C++ to compile first.`,
    });
  }
  const child = spawn('cmd.exe', ['/k', exePath], { detached: true, stdio: 'ignore' });
  child.unref();
  res.json({ success: true, exePath, message: `Running ${safeBase}.exe in console window.` });
});

app.post('/api/ide/compile-run', (req, res) => {
  const lang = normalizeLang(req.body?.language || 'c');
  if (lang !== 'c' && lang !== 'cpp') {
    return res.json({ usePistonFallback: true });
  }
  const compiler = findLocalGcc(lang);
  if (!compiler) {
    return res.json({ usePistonFallback: true });
  }

  const code = typeof req.body?.code === 'string' ? req.body.code : '';
  const stdin = typeof req.body?.stdin === 'string' ? req.body.stdin : '';
  const tmpId = `run_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
  const srcPath = path.join(os.tmpdir(), `${tmpId}.${lang === 'cpp' ? 'cpp' : 'c'}`);
  const binPath = path.join(os.tmpdir(), `${tmpId}${process.platform === 'win32' ? '.exe' : ''}`);
  const start = Date.now();

  try {
    fs.writeFileSync(srcPath, code, 'utf8');
    try {
      execFileSync(compiler, ['-O2', '-Wall', srcPath, '-o', binPath], {
        stdio: ['ignore', 'pipe', 'pipe'],
        timeout: 10000,
        encoding: 'utf8',
      });
    } catch (compileErr) {
      return res.json({
        stdout: '',
        stderr: String(compileErr.stderr || compileErr.message || 'Compilation failed'),
        exitCode: compileErr.status || 1,
        executionTimeMs: Date.now() - start,
        success: false,
        isCompileError: true,
        isTimeout: false,
      });
    }

    try {
      const stdout = execFileSync(binPath, [], {
        input: stdin,
        stdio: ['pipe', 'pipe', 'pipe'],
        timeout: 3500,
        encoding: 'utf8',
      });
      return res.json({
        stdout: String(stdout || '').trimEnd(),
        stderr: '',
        exitCode: 0,
        executionTimeMs: Date.now() - start,
        success: true,
        isCompileError: false,
        isTimeout: false,
      });
    } catch (runErr) {
      const isTimeout = runErr.killed || runErr.code === 'ETIMEDOUT';
      return res.json({
        stdout: String(runErr.stdout || '').trimEnd(),
        stderr: isTimeout ? 'Time Limit Exceeded' : String(runErr.stderr || runErr.message || ''),
        exitCode: runErr.status || 1,
        executionTimeMs: Date.now() - start,
        success: false,
        isCompileError: false,
        isTimeout,
      });
    }
  } finally {
    try { if (fs.existsSync(srcPath)) fs.unlinkSync(srcPath); } catch {}
    try { if (fs.existsSync(binPath)) fs.unlinkSync(binPath); } catch {}
  }
});

app.post('/api/ide/upload-document', async (req, res) => {
  try {
    const { filename, base64, text } = req.body || {};
    const ext = path.extname(String(filename || '')).toLowerCase().replace('.', '');
    let extracted = '';

    if (typeof text === 'string' && text.length > 0) {
      extracted = text;
    } else if (base64) {
      const cleanB64 = String(base64).includes(',') ? String(base64).split(',')[1] : String(base64);
      const buffer = Buffer.from(cleanB64, 'base64');

      if (ext === 'docx') {
        const mammoth = require('mammoth');
        const out = await mammoth.extractRawText({ buffer });
        extracted = out.value || '';
      } else if (ext === 'pdf') {
        const pdfMod = require('pdf-parse');
        if (typeof pdfMod === 'function') {
          const out = await pdfMod(buffer);
          extracted = out.text || '';
        } else if (pdfMod && pdfMod.PDFParse) {
          const parser = new pdfMod.PDFParse({ data: buffer });
          const out = await parser.getText();
          extracted = out.text || '';
        }
      } else {
        extracted = buffer.toString('utf8');
      }
    }

    res.json({
      success: true,
      code: extracted,
      filename,
      documentName: filename,
      size: Buffer.byteLength(extracted, 'utf8'),
      linesCount: extracted ? extracted.split(/\r?\n/).length : 0,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err?.message || 'Document parse failed' });
  }
});

// Serve production frontend build (dist/) for single-server online deployment
const DIST_DIR = path.join(ROOT_DIR, 'dist');
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/ws')) return next();
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Code Practice Backend + Multi-IDE Launcher running on http://localhost:${PORT}`);
  console.log(`WebSocket endpoint ready at ws://localhost:${PORT}/ws`);
});

