# StudySprint — Smart Study Planner

StudySprint is a responsive, browser-based study tracker. Students can log study sessions, review subject-wise study time and confidence, set a weekly target, and receive automatic revision reminders.

## Features

- **F1 — Add an entry:** date, subject, minutes and confidence form with required-field, date, range and numeric validation.
- **F2 — Saved history:** records are shown newest first and saved in browser `localStorage`, so they persist after refresh.
- **F3 — Edit and delete:** update or remove any session; all dashboard calculations refresh immediately.
- **F4 — Filter:** filter history by subject and a from/to date range.
- **F5 — Goal and dashboard:** editable weekly study-hours goal, last-seven-days total, subject-wise chart and progress bar.
- **F6 — Smart alerts:** subject inactivity reminders based on dates and a live calculation of remaining weekly goal time.
- Responsive layout for laptop and mobile screens.

## How to run

No installation or backend is required. Open `index.html` in a modern browser, or deploy the folder as a static website. Data is stored locally in the browser that is being used.

## Data and privacy

StudySprint does not collect personal information or send study records to a server. The **Load demo data** button inserts fictional sample sessions for demonstration. Use fictional data in judging demonstrations.

## Tools and technologies used

- OpenAI ChatGPT — planning, coding assistance and documentation.
- HTML5 — application structure and form controls.
- CSS3 — responsive layout and visual design.
- Vanilla JavaScript — application logic, validation, calculations and interactions.
- Browser `localStorage` — persistent local data storage.
- No external libraries, frameworks, APIs, fonts, accounts or backend services.

## Screenshots

Add screenshots of the running app here before submission. Suggested captures: full dashboard, study-entry form, and filtered study history.

## Important note

The app calculates “this week” as the last 7 calendar dates, including today and the previous 6 days. The weakest subject is calculated using the lowest average confidence across all logged sessions for each subject.
