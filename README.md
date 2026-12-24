# C Programming Daily Challenge – Code Battle ⚔️

A modern, responsive, two-player web application developed for two friends (Me & My Friend / Admin & Task Participant) to master C programming through daily challenges, competitive head-to-head duels, live compiler evaluation, and learning streak tracking.

---

## 🚀 Key Features

### 1. Dual User System & Seamless Switching
- **User 1 (Admin / Task Creator)**: Alex Rivera (`alex`) – Can create, edit, schedule, delete, and assign questions to either user or both.
- **User 2 (Friend / Task Participant)**: Sam Chen (`sam`) – Solves daily challenges, receives duels, and challenges the admin.
- **1-Click User Switcher**: Quickly switch between Alex and Sam via the top navbar pill to test the 2-person competitive dynamic instantly without re-typing passwords.
- **Full Authentication**: Registration with role selection (`admin` or `friend`), custom avatar, credentials, and Supabase Auth support.

### 2. Modern Dashboard & Head-to-Head Comparison
- Personalized welcome card with current user level (e.g. *Pointer Grandmaster*, *Recursion Ninja*).
- Real-time date display with glowing live indicator.
- Today's assigned C programming challenge card with countdown, difficulty, topic badge, and one-click solve button.
- Key Metrics: Total questions completed, Pending tasks, Current points, Daily streak flame counter, and Overall progress bar.
- Friend's progress comparison: live score differences, problem solve ratio, and weekly activity comparison graph.

### 3. Comprehensive Question Bank & Daily Task Management
- Curated challenges covering all required C programming syllabus topics:
  - **Beginner**: Introduction to C, Variables & Data Types, Operators, Conditional Statements, If-Else, Switch Case, Loops, Pattern Printing.
  - **Intermediate**: Arrays, Strings, Functions, Recursion, Pointers, Structures & Unions, Searching, Sorting.
  - **Advanced**: Dynamic Memory Allocation (`malloc`/`free`), File Handling, Linked Lists, Stack & Queue, Data Structures, Advanced Pointers.
- **Question Details**: Title, markdown problem description, input/output formats, constraints, progressive hint accordion, sample input/output, starter boilerplate code, and hidden evaluation test cases.
- **Task Creator Studio**: Admin can create, schedule future dates, set deadlines, and assign to Me, Friend, or Both.

### 4. Interactive Code Arena (Monaco IDE & Compiler Sandbox)
- Monaco Editor with C syntax highlighting (C99 standard).
- **Run Code**: Compiles and executes C code against sample test cases or custom stdin values using the Piston GCC sandbox API with resilient client-side simulation fallback.
- **Compilation Diagnostics**: Formatted compiler error outputs (`gcc`) pointing directly to error lines.
- **Submit Solution**: Evaluates all sample and hidden test cases, computes execution times, and awards points with confetti animations!
- **Points & Reward Rules**:
  - Easy: **10 points**
  - Medium: **20 points**
  - Hard: **30 points**
  - On-time bonus: **+5 points** (submitting before/on deadline)
  - Daily goal bonus: **+10 points** (completing all assigned tasks for the day)

### 5. Live Leaderboard & Head-to-Head Arena
- 2-Player Battle Arena hero card displaying Alex vs Sam with animated VS badge and crown for the #1 rank.
- Filter rankings by **All-Time**, **This Week**, and **This Month**.
- Full metrics table: Total points, Solved breakdown (Easy, Medium, Hard), Pending count, Daily streak, and Success percentage.

### 6. Performance Analytics
- Powered by **Recharts**:
  - Weekly problem-solving comparison bar chart.
  - Difficulty distribution donut chart (Easy/Medium/Hard).
  - Monthly cumulative points growth curve.
  - Topic skill radar chart comparing proficiency in Loops, Pointers, Recursion, Memory, and Data Structures.

### 7. "Challenge Your Friend" (Code Battle Duels)
- Issue direct duel challenges to your friend on any C problem.
- **Race Timer**: Calculates "Who finished first" with exact time deltas (e.g. Alex solved in 7m 12s vs Sam in 10m 10s).
- **Side-by-Side Code Comparison**: Inspect both users' submitted C implementations side-by-side to compare memory management and algorithmic approaches.

### 8. Notification & Reminder Center
- Floating bell icon with unread counter.
- Notifications for new assigned challenges, approaching deadlines (< 24h), friend completions, and streak reminders.

### 9. Database & Supabase Cloud Sync
- **Local Persistence**: Zero-configuration localStorage engine pre-seeded with rich questions, historical submissions, active challenges, and user profiles.
- **Supabase Integration**: In the Settings page, enter your Supabase URL and Anon Key to test connection. Copy-paste the ready-to-run PostgreSQL schema script directly into the Supabase SQL Editor.

---

## 🛠️ Technology Stack
- **Frontend**: React 18, TypeScript, Vite
- **Styling**: Tailwind CSS (Dark Navy `#0a0d14` theme with Indigo, Purple, and Cyan accents)
- **Code Editor**: `@monaco-editor/react` (Monaco Editor)
- **Charts**: `recharts`
- **Icons**: `lucide-react`
- **Celebrations**: `canvas-confetti`
- **Backend / Database**: Supabase (`@supabase/supabase-js`) & PostgreSQL

---

## 🏃 Running the Application

The application is running locally at:
```
http://localhost:5173/
```

To run again in development:
```bash
npm run dev
```

To build for production:
```bash
npm run build
```
