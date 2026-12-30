# Code Battle – Multi-Language Daily Coding Practice

Practice daily coding challenges across **28 programming languages** with a **built-in free Monaco Editor IDE** in the browser and **automatic launching of each language's free standalone desktop IDE** (with download links shown only when an IDE is not installed).

## Live Public Links

- **Live Website (Public – Works on Any Wi-Fi / Phone / PC):**  
  https://h65148253-lgtm.github.io/code-battle-daily-practice/
- **GitHub Repository:**  
  https://github.com/h65148253-lgtm/code-battle-daily-practice
- **1-Click Full-Stack Auto-Deploy (Node.js + Real-Time WebSocket Sync):**  
  https://render.com/deploy?repo=https://github.com/h65148253-lgtm/code-battle-daily-practice

---

## Features

- **Daily Practice Hub (28 Languages / 84 Challenges):** Warmup (Easy), Core (Medium), and Mastery (Hard) problems with daily rotation, category/difficulty/status filters, customizable daily language goals, and streak tracking.
- **Built-in Free Web IDE (Monaco Editor):** Syntax highlighting, bracket pair colorization, light/dark themes, line numbers, word wrap, template insertion, document upload (`.docx`, `.pdf`, `.txt`, source files), and remote execution via Piston API (with offline simulator fallback).
- **Auto-Open Free Desktop IDEs (14 Free / Open-Source IDEs):** When running the local companion server (`server.cjs`), opening a challenge automatically launches that language's installed IDE with your file. **If an IDE is installed, it opens automatically with no download prompt.** Download links are shown **only** when an IDE is not installed.
- **Works from the Public Website Too:** Chrome/Edge on the live HTTPS GitHub Pages site automatically checks the local companion server (`http://127.0.0.1:3001`) via Private Network Access headers to launch installed IDEs directly from your PC.
- **Two-Player Real-Time Practice:** Register with personal Login ID/email, assign challenges to yourself or a friend, compare code side-by-side in duels, review submissions, and track analytics by language and topic.
- **Optional Cloud Database:** Built-in Supabase configuration and SQL schema in **Settings**.

---

## Supported Languages & Free IDEs (28 Languages → 14 Free IDEs)

| Languages | Specified Free IDE | License | Official Download Page |
|---|---|---|---|
| **C, C++** | Dev-C++ (Embarcadero) | Free & Open-Source | https://github.com/Embarcadero/Dev-Cpp/releases |
| **Python** | **Python IDLE (32-bit)** | Free & Open-Source | https://www.python.org/downloads/windows/ |
| **Java** | Eclipse IDE | Free & Open-Source | https://www.eclipse.org/downloads/ |
| **Go** | LiteIDE | Free & Open-Source | https://github.com/visualfc/liteide/releases |
| **PHP** | Apache NetBeans | Free & Open-Source | https://netbeans.apache.org/front/main/download/ |
| **C#** | Visual Studio Community | Free | https://visualstudio.microsoft.com/vs/community/ |
| **Kotlin, Dart** | Android Studio | Free | https://developer.android.com/studio |
| **SQL** | DBeaver Community | Free & Open-Source | https://dbeaver.io/download/ |
| **Bash** | Git Bash | Free & Open-Source | https://git-scm.com/downloads |
| **R** | RStudio Desktop | Free & Open-Source | https://posit.co/downloads/ |
| **MATLAB / Octave** | GNU Octave | Free & Open-Source | https://octave.org/download |
| **Lua** | ZeroBrane Studio | Free & Open-Source | https://studio.zerobrane.com/download |
| **Assembly (NASM)** | SASM | Free & Open-Source | https://dman95.github.io/SASM/ |
| **JavaScript, TypeScript, Rust, Ruby, Swift, Scala, Perl, Haskell, Elixir, Clojure, F#, Julia, PowerShell** | Visual Studio Code | Free | https://code.visualstudio.com/download |

> **Python 32-bit note:** On `python.org/downloads/windows/`, choose the **Windows installer (32-bit)** link and keep **tcl/tk and IDLE** checked. When installed, the backend strictly detects 32-bit Python IDLE (such as `Python36-32`) and launches `pythonw.exe Lib\idlelib\idle.pyw -e <file.py>`.

---

## Run Locally (with Auto Desktop IDE Launch + Real-Time Sync)

```bash
npm install
npm run dev
```

- Frontend: `http://localhost:5173/`
- Backend API, WebSocket & Desktop IDE Launcher: `http://127.0.0.1:3001`

### Production Build & Single-Server Start

```bash
npm run build
npm start
```

`server.cjs` serves the built `dist/` frontend together with `/api/*` REST routes, `/api/health`, and `/ws` WebSocket sync on a single port (`process.env.PORT || 3001`).

### Deployment

- **GitHub Pages (Live Now):** https://h65148253-lgtm.github.io/code-battle-daily-practice/ (static hosting; runs in browser with Monaco IDE + Piston execution + per-browser storage, or optional Supabase sync).
- **Render (Full-Stack with WebSockets & Auto-Deploy):** Click the Render deploy button/link above — uses [`render.yaml`](render.yaml) (`autoDeploy: true`, free Node.js Web Service).
- **Docker:** Built with [`Dockerfile`](Dockerfile).

---

## Tech Stack

React 18 · TypeScript · Vite · Tailwind CSS · Monaco Editor (`@monaco-editor/react`) · Recharts · Express · WebSocket (`ws`) · Supabase (optional) · Piston API
