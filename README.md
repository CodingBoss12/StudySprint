# StudySprint — Less scrolling. More doing.

StudySprint is a distraction-aware study companion designed around a simple insight: students often do not need another complicated planner; they need help starting, a forgiving way to recover when interrupted, and a clearer picture of their study habits.

The main interaction is a focus sprint. The timer records elapsed time while it is running. Students can pause, resume, and self-report an interruption without losing their progress. At the end of a sprint, they rate their confidence. Older sessions can also be entered manually, but the history labels timer-recorded, manual, and fictional sample entries separately.

## Features

### The six required features

- **F1 — Add an entry:** Complete a focus sprint to create a timer-recorded session, or use **Add past session** for a manual record. Both flows validate required fields, real dates, future dates, subject choices, positive whole-number minutes, and confidence ratings from 1–5.
- **F2 — Saved history:** All sessions appear newest-first and persist in browser `localStorage` after refresh or reopening the browser.
- **F3 — Edit and delete:** Any history record can be edited or deleted. The dashboard, chart, progress and alerts recalculate immediately.
- **F4 — Filter:** Filter history by subject and a date range. Clear filters restores the full history.
- **F5 — Goal and dashboard:** Set a weekly study-hours goal. The dashboard shows the last-seven-days total, subject-wise chart, weakest subject by average recorded confidence, weekly progress and a progress bar.
- **F6 — Smart alerts:** Alerts calculate the remaining weekly target and identify a subject with no recent session (three or more days). Alerts update when records change. A low-confidence nudge is also provided when relevant.

### Product features beyond the minimum

- **Focus sprint timer:** 5, 15, 25, 45 or 60-minute sessions; start, pause, resume and reset.
- **Distraction check-in:** Self-report an interruption, pause the sprint, and resume without losing elapsed time. Interruption counts are shown separately and are not used to shame or grade the student.
- **Confidence reflection:** Rate confidence after each completed sprint.
- **Honest data labels:** Timer sprints, manual historical entries and fictional sample records are visibly distinguished.
- **Quick reset:** Start a five-minute sprint when a full study session feels too difficult.
- **Example data:** Load or remove a clearly labelled fictional dataset for demonstrations.
- **Responsive layout:** Designed for desktop and narrow mobile screens.

## How to run locally

1. Download or clone this repository.
2. Open the project folder in VS Code.
3. Open `index.html` with the VS Code Live Server extension, or open the file directly in a modern browser.
4. No build step, package installation, login, API key or backend is required.

## Data and privacy

StudySprint stores sessions, goals, timer state and interruption counts in the browser's `localStorage`. It does not send study records to a server. Data is local to the browser and device profile being used; it does not automatically sync between devices. The timer records elapsed time while the page's timer is running, but it cannot verify what the student is doing or prove attention. Interruptions are self-reported. Manual entries are labelled separately for transparency.

The example-data button adds fictional sessions only. Click it again to remove those example records.

## Definition of the weekly period

“This week” means the last seven calendar dates: today and the six preceding dates. This definition is used consistently for total study time, session counts, subject chart, goal progress and target alerts.

The weakest subject is the subject with the lowest average confidence across all recorded sessions for that subject. Subjects without a confidence rating are not included.

## Technologies and tools used

- **OpenAI ChatGPT (GPT-6):** product planning, code-generation assistance, debugging support and documentation.
- **Visual Studio Code:** local code editor.
- **Git:** local version control.
- **GitHub:** public source-code repository.
- **GitHub Pages:** static website hosting/deployment.
- **HTML5:** semantic page structure and forms.
- **CSS3:** responsive layout, styling, timer ring and visual design.
- **Vanilla JavaScript (ES6+):** timer, validation, data calculations, history editing/filtering and alerts.
- **Browser `localStorage`:** local persistence.
- **No external JavaScript libraries, frameworks, APIs, fonts, app builders or backend services.**

## Project structure

```text
studysprint/
├── index.html
├── styles.css
├── app.js
├── README.md
├── VIDEO-SCRIPT.md
└── assets/
    ├── mark.webp
    └── studysprint-logo.webp
```

## Screenshots

Add current screenshots of the running application here before final submission. Recommended captures:

1. Desktop dashboard with the focus sprint and momentum metrics.
2. Subject chart, weekly target and smart alerts with fictional example data loaded.
3. Session history showing the timer/manual/sample labels and filters.
4. Mobile layout.

## Known limitations

- A browser timer cannot prove that a student is studying; it measures elapsed time while the sprint is running. Students can pause it, and interruptions are self-reported.
- `localStorage` is browser/device-specific and can be cleared by the user. There is no cross-device sync or account system, by design.
- The project is a lightweight static web app and does not use an AI model inside the product.
