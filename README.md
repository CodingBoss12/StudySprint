
# StudySprint ⚡
### Less scrolling. More doing.

StudySprint is a browser-based, distraction-aware study companion designed to help students understand their study habits, build consistency, and make more informed revision decisions.

Rather than simply recording study hours, StudySprint combines study tracking, a focus timer, interruption tracking, confidence ratings, progress visualisation, and personalised recommendations.

## Live Application

https://codingboss12.github.io/StudySprint/

## Features

### 1. Study Session Logging
- Record date, subject, topic, minutes studied, and confidence (1–5).
- Validate inputs and reject invalid dates, blank fields, and invalid study durations.
- Add custom subjects and topics.

### 2. Persistent Study History
- Records are stored in browser localStorage.
- Records remain available after refreshing or reopening the browser.
- History is displayed newest first.

### 3. Editing and Deleting
- Edit any saved study session.
- Delete unwanted records.
- Dashboard calculations update after changes.

### 4. Search and Filtering
- Filter by subject.
- Filter using start and end dates.
- Search by subject or topic.

### 5. Dashboard and Weekly Goals
- Total study time over the last seven days.
- Subject-wise study-time chart.
- Weakest subject based on average recorded confidence.
- Editable weekly study-hours target.
- Visual goal progress bar and remaining time.

### 6. Smart Alerts
- Revision reminders for inactive subjects.
- Dynamic weekly goal reminders.
- Upcoming examination reminders.

### Additional Features
- Customisable focus timer.
- Multiple timer durations.
- Distraction and interruption tracking.
- Study streak tracking.
- Examination countdown.
- Data-driven study coach.
- Fictional demonstration data.

## Privacy

StudySprint does not require an account or login.

Study records, subjects, examination dates, and goals are stored locally in the user's browser using localStorage. No study records are transmitted to a backend server.

The application does not claim to independently verify whether a student actually studied. Its recommendations are based on recorded information.

## Technology Stack

- HTML5
- CSS-based chart visualisation
- CSS3
- Vanilla JavaScript
- Browser localStorage
- SVG/CSS-based visualisation (if added in future versions)
- Google Fonts: Manrope and DM Mono

### Development Tools
- Visual Studio Code
- Git
- GitHub
- GitHub Pages
- ChatGPT (OpenAI), used for development ideas, code assistance, debugging guidance, and documentation.

No JavaScript frameworks, external component libraries, backend services, or API keys are required.

## Running Locally

1. Download or clone the repository.
2. Open the project folder in Visual Studio Code.
3. Open index.html using a local development server or browser.
4. Start using StudySprint.

## Project Structure

```text
StudySprint/
├── assets/
│   └── mark.webp
├── index.html
├── styles.css
├── app.js
├── README.md
└── VIDEO-SCRIPT.md
```

## Demonstration

Use the fictional demo data button to explore the dashboard without entering real personal information.

## Screenshots of the Project
![alt text](image.png)
![alt text](image-1.png)

## Future Improvements

- Optional browser-extension integration.
- More detailed distraction-pattern analysis.
- Weekly and monthly trend visualisations.
- Calendar-based revision planning.
- A genuinely AI-powered study coach with an appropriately secured backend.

---

Built for IAIB 2026.
