
"use strict";

/* STUDYSPRINT
   Browser-only application.
   All records are stored locally using localStorage.
*/

const STORAGE_KEY = "studysprint_v4";

const DEFAULT_SUBJECTS = {
  "Mathematics": ["Algebra", "Geometry", "Trigonometry", "Statistics", "Number Systems", "Mensuration", "Calculus"],
  "Science": ["Physics", "Chemistry", "Biology", "Experiments", "Scientific Concepts"],
  "English": ["Grammar", "Literature", "Reading", "Writing", "Vocabulary"],
  "Social Science": ["History", "Geography", "Civics", "Economics"],
  "Computer Science": ["Python", "JavaScript", "HTML & CSS", "Algorithms", "Data Structures", "Artificial Intelligence"],
  "Hindi": ["व्याकरण", "साहित्य", "लेखन", "पठन"],
  "Other Languages": ["Grammar", "Vocabulary", "Reading", "Speaking"],
  "Art & Design": ["Drawing", "Design", "Digital Art"],
  "Robotics": ["Programming", "Electronics", "CAD", "Sensors", "Mechanisms"],
  "Other": ["General Study"]
};

const $ = id => document.getElementById(id);

const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
};

const parseDate = value => {
  const [y,m,d] = value.split("-").map(Number);
  return new Date(y,m-1,d);
};

const dayDifference = (a,b) =>
  Math.round((parseDate(a)-parseDate(b))/86400000);

const safeLoad = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (raw && Array.isArray(raw.sessions)) return raw;
  } catch (error) {
    console.warn("Could not load saved data:", error);
  }
  return {
    sessions: [],
    goal: 10,
    subjects: structuredClone(DEFAULT_SUBJECTS),
    exams: [],
    interruptions: []
  };
};

let data = safeLoad();

data.subjects = {
  ...structuredClone(DEFAULT_SUBJECTS),
  ...(data.subjects || {})
};
if (!data.exams) data.exams = [];
if (!data.interruptions) data.interruptions = [];
if (!Number.isFinite(Number(data.goal)) || Number(data.goal) <= 0) data.goal = 10;

let timerSeconds = 25 * 60;
let timerInterval = null;
let timerRunning = false;
let timerElapsed = 0;
let timerStartTimestamp = null;
let timerSession = null;
let toastTimeout = null;

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    notify("Could not save. Your browser storage may be full.");
    console.error(error);
  }
}

function notify(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove("show"), 2600);
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  })[char]);
}

function allSubjects() {
  return Object.keys(data.subjects).sort((a,b) => {
    const standard = Object.keys(DEFAULT_SUBJECTS);
    return standard.includes(a) && standard.includes(b)
      ? standard.indexOf(a)-standard.indexOf(b)
      : a.localeCompare(b);
  });
}

function populateSubjects() {
  const subjects = allSubjects();
  const options = subjects.map(s =>
    `<option value="${escapeHTML(s)}">${escapeHTML(s)}</option>`
  ).join("");

  ["timerSubjectSelect","entrySubject"].forEach(id => {
    const el = $(id);
    const previous = el.value;
    el.innerHTML = options;
    if (subjects.includes(previous)) el.value = previous;
  });

  const filter = $("filterSubject");
  const previous = filter.value;
  filter.innerHTML = '<option value="">All subjects</option>' + options;
  if (subjects.includes(previous)) filter.value = previous;
}

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = parseDate(value);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0,10) === value;
}

function getWeekSessions() {
  const today = todayISO();
  return data.sessions.filter(s =>
    isValidDate(s.date) && dayDifference(today,s.date) >= 0 &&
    dayDifference(today,s.date) <= 6
  );
}

function getTotalMinutes(sessions) {
  return sessions.reduce((sum,s) => sum + Number(s.minutes),0);
}

function formatTime(minutes) {
  const hours = Math.floor(minutes/60);
  const mins = minutes%60;
  return `${hours}h ${String(mins).padStart(2,"0")}m`;
}

function formatHours(minutes) {
  return (minutes/60).toFixed(1);
}

function averageConfidence(sessions) {
  return sessions.reduce((sum,s) => sum + Number(s.confidence),0)/sessions.length;
}

function getStreak() {
  const days = [...new Set(data.sessions.map(s => s.date))].sort().reverse();
  if (!days.length) return 0;

  const today = todayISO();
  const start = days[0] === today ? today : null;

  // A streak remains current if the last study day was yesterday.
  if (!start && dayDifference(today,days[0]) > 1) return 0;

  let count = 0;
  let expected = parseDate(days[0]);

  for (const day of days) {
    const d = parseDate(day);
    if (Math.round((expected-d)/86400000) === 0) {
      count++;
      expected.setDate(expected.getDate()-1);
    } else if (Math.round((expected-d)/86400000) > 0) {
      break;
    }
  }
  return count;
}

function renderDashboard() {
  const sessions = getWeekSessions();
  const total = getTotalMinutes(sessions);
  const goalMinutes = Number(data.goal)*60;
  const percent = Math.min(100,Math.round(total/goalMinutes*100));
  const remaining = Math.max(0,goalMinutes-total);

  $("totalHours").textContent = formatTime(total);
  $("targetPercent").textContent = percent+"%";
  $("targetDetail").textContent = `${formatHours(total)} of ${data.goal} hours`;
  $("sessionTotal").textContent = sessions.length;
  $("goalHours").textContent = formatHours(total)+"h";
  $("goalTargetLabel").textContent = "of "+data.goal+"h";
  $("goalBar").style.width = percent+"%";
  $("goalProgressText").textContent = percent+"% completed";
  $("goalRemaining").textContent = remaining
    ? formatTime(remaining)+" remaining"
    : "Goal achieved!";

  $("weekSessions").textContent = sessions.length;
  $("streak").textContent = getStreak();
  $("streakMessage").textContent = getStreak()
    ? "Keep building your momentum, one day at a time."
    : "Your next focused day starts whenever you do.";

  const now = new Date();
  const start = new Date(now);
  start.setDate(start.getDate()-6);
  $("dateRange").textContent =
    start.toLocaleDateString(undefined,{day:"numeric",month:"short"}) +
    " – " + now.toLocaleDateString(undefined,{day:"numeric",month:"short"});

  const averages = {};
  sessions.forEach(s => {
    if (!averages[s.subject]) averages[s.subject] = [];
    averages[s.subject].push(Number(s.confidence));
  });

  const weakest = Object.entries(averages)
    .map(([subject,values]) => ({
      subject,
      average:values.reduce((a,b)=>a+b,0)/values.length
    }))
    .sort((a,b) => a.average-b.average)[0];

  $("weakestSubject").textContent = weakest ? weakest.subject : "—";
  $("weakestDetail").textContent = weakest
    ? `Average confidence: ${weakest.average.toFixed(1)}/5`
    : "Log a session to identify a subject.";

  renderChart(sessions);
  renderAlerts(sessions,total,remaining);
  renderHistory();
  renderCoach(sessions,total,remaining);
  renderStreakAndInterruptions();
}

function renderChart(sessions) {
  const totals = {};
  sessions.forEach(s => {
    totals[s.subject] = (totals[s.subject] || 0) + Number(s.minutes);
  });

  const entries = Object.entries(totals).sort((a,b)=>b[1]-a[1]);
  const max = Math.max(1,...entries.map(e=>e[1]));

  if (!entries.length) {
    $("subjectChart").innerHTML =
      '<p class="muted">No study data yet. Add your first session!</p>';
    return;
  }

  $("subjectChart").innerHTML = entries.map(([subject,minutes]) => `
    <div class="bar-row">
      <span class="bar-name" title="${escapeHTML(subject)}">${escapeHTML(subject)}</span>
      <div class="bar-track">
        <div class="bar-fill" style="width:${minutes/max*100}%"></div>
      </div>
      <span class="bar-value">${formatHours(minutes)}h</span>
    </div>
  `).join("");
}

function renderAlerts(sessions,total,remaining) {
  const alerts = [];
  const today = todayISO();

  if (sessions.length === 0) {
    alerts.push("No study sessions recorded in the last seven days. Start with a short session today.");
  }

  const studiedRecently = new Set(
    data.sessions.filter(s =>
      dayDifference(today,s.date) >= 0 &&
      dayDifference(today,s.date) <= 2
    ).map(s=>s.subject)
  );

  const inactive = allSubjects().filter(s => !studiedRecently.has(s));

  if (inactive.length) {
    const subject = inactive.find(s => data.sessions.some(x=>x.subject===s)) || inactive[0];
    const last = data.sessions
      .filter(s=>s.subject===subject)
      .sort((a,b)=>b.date.localeCompare(a.date))[0];

    if (!last) {
      alerts.push(`You haven't logged ${subject} yet. Consider scheduling a first revision session.`);
    } else {
      const days = dayDifference(today,last.date);
      alerts.push(`You haven't studied ${subject} for ${days} days. Time to revise it!`);
    }
  }

  if (remaining > 0) {
    alerts.push(`You're ${formatHours(remaining)} hours short of this week's target. You can still make progress.`);
  } else {
    alerts.push("You've reached your weekly study-hours target. Excellent progress!");
  }

  const upcoming = data.exams
    .filter(e=>isValidDate(e.date) && dayDifference(e.date,today)>=0)
    .sort((a,b)=>a.date.localeCompare(b.date))[0];

  if (upcoming) {
    const days = dayDifference(upcoming.date,today);
    alerts.push(`${upcoming.name} is ${days===0?"today":`in ${days} day${days===1?"":"s"}`}. Plan a little revision.`);
  }

  $("alerts").innerHTML = alerts.map(message =>
    `<div class="alert">${escapeHTML(message)}</div>`
  ).join("");
}

function renderHistory() {
  const subject = $("filterSubject").value;
  const from = $("filterFrom").value;
  const to = $("filterTo").value;
  const query = $("search").value.trim().toLowerCase();

  const filtered = [...data.sessions]
    .filter(s => {
      if (subject && s.subject!==subject) return false;
      if (from && s.date<from) return false;
      if (to && s.date>to) return false;
      if (query && !(s.subject+" "+s.topic).toLowerCase().includes(query)) return false;
      return true;
    })
    .sort((a,b)=>b.date.localeCompare(a.date) || b.id-a.id);

  if (!filtered.length) {
    $("historyList").innerHTML =
      '<p class="muted empty">No matching sessions. Try changing your filters or add a session.</p>';
    return;
  }

  $("historyList").innerHTML = filtered.map(s=>`
    <div class="history-item">
      <div><small>${escapeHTML(s.date)}</small></div>
      <div>
        <strong>${escapeHTML(s.subject)}</strong>
        <small>${escapeHTML(s.topic || "General study")} · ${escapeHTML(s.source || "Manual entry")}</small>
      </div>
      <div class="history-min">${s.minutes} min</div>
      <div class="history-actions">
        <span class="muted">${"★".repeat(s.confidence)}${"☆".repeat(5-s.confidence)}</span>
        <button class="mini" data-edit="${s.id}">Edit</button>
        <button class="mini delete" data-delete="${s.id}">Delete</button>
      </div>
    </div>
  `).join("");
}

function renderCoach(sessions,total,remaining) {
  let suggestion = "";

  if (!data.sessions.length) {
    suggestion = "Start with one manageable session. Choose a subject and spend 15 minutes on a single topic. Your dashboard will become more useful as you log sessions.";
  } else if (remaining===0) {
    suggestion = "You've reached your weekly target. If you choose to continue, focus on understanding rather than simply increasing your hours.";
  } else {
    const confidence = {};
    sessions.forEach(s => {
      if (!confidence[s.subject]) confidence[s.subject]=[];
      confidence[s.subject].push(Number(s.confidence));
    });

    const weakest = Object.entries(confidence)
      .map(([name,values])=>({
        name,
        avg:values.reduce((a,b)=>a+b,0)/values.length
      }))
      .sort((a,b)=>a.avg-b.avg)[0];

    if (weakest && weakest.avg<=3) {
      suggestion = `Your lowest average confidence this week is in ${weakest.name} (${weakest.avg.toFixed(1)}/5). Consider a short revision session on a topic you find challenging, then reassess your understanding.`;
    } else if (sessions.length<3) {
      suggestion = "You have a small amount of recent data. Try recording a few more sessions this week so your subject breakdown and recommendations become more meaningful.";
    } else {
      suggestion = `You've studied ${formatHours(total)} hours in the last seven days. You're ${formatHours(remaining)} hours from your target. Consider splitting the remaining time into manageable sessions across the days available.`;
    }
  }

  const subjects = Object.entries(
    sessions.reduce((obj,s)=>{
      obj[s.subject]=(obj[s.subject]||0)+s.minutes;
      return obj;
    },{})
  ).sort((a,b)=>a[1]-b[1]);

  if (subjects.length>1 && !suggestion.includes("lowest average")) {
    suggestion += ` Your least-studied subject this week is ${subjects[0][0]}.`;
  }

  $("coach").textContent = suggestion;
}

function renderStreakAndInterruptions() {
  const today = todayISO();
  const count = data.interruptions.filter(x=>x.date===today).length;
  $("interruptions").textContent = count;
  $("todayInterruptions").textContent = count;
}

function openEntry(session=null) {
  $("entryPanel").hidden = false;
  $("entryHeading").textContent = session ? "Edit study session" : "Add study session";
  $("entryId").value = session ? session.id : "";
  $("entryDate").value = session ? session.date : todayISO();
  $("entrySubject").value = session ? session.subject : allSubjects()[0];
  $("entryTopic").value = session ? session.topic : "";
  $("entryMinutes").value = session ? session.minutes : "";
  $("entryConfidence").value = session ? session.confidence : "";
  $("entryPanel").scrollIntoView({behavior:"smooth",block:"center"});
}

function closeEntry() {
  $("entryPanel").hidden = true;
  $("entryForm").reset();
}

function saveEntry(event) {
  event.preventDefault();

  const date = $("entryDate").value;
  const subject = $("entrySubject").value;
  const topic = $("entryTopic").value.trim();
  const minutes = Number($("entryMinutes").value);
  const confidence = Number($("entryConfidence").value);
  const id = $("entryId").value;

  if (!isValidDate(date) || date>todayISO()) {
    notify("Please enter a valid date that is not in the future.");
    return;
  }
  if (!subject || !data.subjects[subject]) {
    notify("Please select a valid subject.");
    return;
  }
  if (!Number.isInteger(minutes) || minutes<1 || minutes>1440) {
    notify("Study time must be between 1 and 1440 whole minutes.");
    return;
  }
  if (!Number.isInteger(confidence) || confidence<1 || confidence>5) {
    notify("Please select a confidence rating from 1 to 5.");
    return;
  }

  const record = {
    id:id ? Number(id) : Date.now(),
    date,subject,topic,minutes,confidence,
    source:"Manual entry"
  };

  if (id) {
    const index = data.sessions.findIndex(s=>s.id===Number(id));
    if (index>=0) data.sessions[index]=record;
  } else {
    data.sessions.push(record);
  }

  save();
  closeEntry();
  refresh();
  notify(id ? "Session updated!" : "Session saved!");
}

function deleteEntry(id) {
  if (!confirm("Delete this study session? This cannot be undone.")) return;
  data.sessions=data.sessions.filter(s=>s.id!==Number(id));
  save();
  refresh();
  notify("Session deleted.");
}

function addCustomSubject(event) {
  event.preventDefault();
  const name = $("newSubject").value.trim();
  const topics = $("newTopics").value.split(",").map(x=>x.trim()).filter(Boolean);

  if (!name || name.length>32) {
    notify("Enter a subject name of up to 32 characters.");
    return;
  }
  if (data.subjects[name]) {
    notify("That subject already exists.");
    return;
  }

  data.subjects[name] = topics.length ? topics : ["General study"];
  save();
  $("subjectForm").reset();
  populateSubjects();
  renderCustomSubjects();
  notify(`${name} added!`);
}

function renderCustomSubjects() {
  const custom = Object.keys(data.subjects).filter(s=>!DEFAULT_SUBJECTS[s]);
  $("customSubjects").innerHTML = custom.length
    ? custom.map(s=>`
      <div class="custom-item">
        <span>${escapeHTML(s)} <small>· ${data.subjects[s].length} topics</small></span>
        <button class="mini delete" data-remove-subject="${escapeHTML(s)}">Remove</button>
      </div>`).join("")
    : '<p class="muted small">Your custom subjects will appear here.</p>';
}

function removeSubject(name) {
  if (data.sessions.some(s=>s.subject===name)) {
    notify("This subject has study records. Delete those records first.");
    return;
  }
  if (!confirm(`Remove ${name} from your subject list?`)) return;
  delete data.subjects[name];
  save();
  populateSubjects();
  renderCustomSubjects();
  renderDashboard();
}

function renderExams() {
  const today=todayISO();
  data.exams=data.exams.filter(e=>isValidDate(e.date));
  data.exams.sort((a,b)=>a.date.localeCompare(b.date));

  $("examList").innerHTML=data.exams.length
    ? data.exams.map(e=>{
      const days=dayDifference(e.date,today);
      return `<div class="exam-item">
        <span>${escapeHTML(e.name)}<small class="muted">${escapeHTML(e.date)}</small></span>
        <span><b>${days<0?"Passed":days===0?"Today":days+" days"}</b>
        <button class="mini delete" data-delete-exam="${e.id}">×</button></span>
      </div>`;
    }).join("")
    : '<p class="muted small">No exams added yet.</p>';
}

function addExam(event) {
  event.preventDefault();
  const name=$("examName").value.trim();
  const date=$("examDate").value;

  if (!name || !isValidDate(date) || date<todayISO()) {
    notify("Enter an exam name and a valid date today or later.");
    return;
  }

  data.exams.push({id:Date.now(),name,date});
  save();
  $("examForm").reset();
  renderExams();
  renderDashboard();
  notify("Exam added!");
}

function refresh() {
  populateSubjects();
  renderDashboard();
  renderExams();
  renderCustomSubjects();
}

/* FOCUS TIMER */

function selectedDuration() {
  const value=$("timerDuration").value;
  const minutes=value==="custom"
    ? Number($("customDuration").value)
    : Number(value);

  if (!Number.isInteger(minutes) || minutes<1 || minutes>180) {
    notify("Choose a timer duration between 1 and 180 minutes.");
    return null;
  }
  return minutes;
}

function displayTimer() {
  const mins=Math.floor(timerSeconds/60);
  const secs=timerSeconds%60;
  $("timerDisplay").textContent=
    `${String(mins).padStart(2,"0")}:${String(secs).padStart(2,"0")}`;
  const subject=$("timerSubjectSelect").value;
  $("timerSubject").textContent=subject || "Choose a subject";
}

function startTimer() {
  if (timerRunning) return;

  if (!timerSession) {
    const duration=selectedDuration();
    if (!duration) return;
    timerSeconds=duration*60;
    timerElapsed=0;
    timerSession={
      subject:$("timerSubjectSelect").value,
      topic:$("timerTopic").value.trim(),
      duration
    };
  }

  timerRunning=true;
  timerStartTimestamp=Date.now();
  $("timerStatus").textContent="FOCUSING";
  $("timerMessage").textContent="You're in a sprint. One thing at a time.";
  $("startTimer").disabled=true;
  $("pauseTimer").disabled=false;
  $("distractionButton").disabled=false;

  timerInterval=setInterval(()=>{
    const elapsed=Math.floor((Date.now()-timerStartTimestamp)/1000);
    const total=timerSession.duration*60;
    const left=Math.max(0,total-timerElapsed-elapsed);
    timerSeconds=left;
    displayTimer();

    if (left<=0) finishTimer();
  },250);
}

function pauseTimer() {
  if (!timerRunning) return;
  timerElapsed+=Math.floor((Date.now()-timerStartTimestamp)/1000);
  timerRunning=false;
  clearInterval(timerInterval);
  timerSeconds=Math.max(0,timerSession.duration*60-timerElapsed);
  $("timerStatus").textContent="PAUSED";
  $("startTimer").disabled=false;
  $("pauseTimer").disabled=true;
  $("timerMessage").textContent="Paused. Resume whenever you're ready.";
  displayTimer();
}

function stopTimer() {
  clearInterval(timerInterval);
  timerInterval=null;
  timerRunning=false;
  timerSession=null;
  timerElapsed=0;
  timerSeconds=25*60;
  $("timerStatus").textContent="READY";
  $("startTimer").disabled=false;
  $("pauseTimer").disabled=true;
  $("distractionButton").disabled=true;
  $("timerMessage").textContent="Ready for another sprint.";
  displayTimer();
}

function finishTimer() {
  if (!timerSession) return;
  const completed=timerSession;
  const elapsed=completed.duration;
  stopTimer();

  const rating=Number(prompt(
    "Sprint complete! How confident do you feel about this topic? Enter a number from 1 to 5.",
    "3"
  ));

  if (!Number.isInteger(rating) || rating<1 || rating>5) {
    notify("Sprint finished. Add a confidence rating using Add session.");
    openEntry({
      date:todayISO(),
      subject:completed.subject,
      topic:completed.topic,
      minutes:elapsed,
      confidence:3
    });
    $("entryId").value="";
    return;
  }

  data.sessions.push({
    id:Date.now(),
    date:todayISO(),
    subject:completed.subject,
    topic:completed.topic,
    minutes:elapsed,
    confidence:rating,
    source:"Focus timer"
  });

  save();
  refresh();
  notify("Sprint saved. Great work!");
}

function logDistraction() {
  if (!timerSession) return;
  pauseTimer();
  data.interruptions.push({id:Date.now(),date:todayISO()});
  save();
  renderStreakAndInterruptions();
  notify("Interruption recorded. Take a moment, then resume.");
}

function resetSprintToFive() {
  pauseTimer();
  timerSession=null;
  timerElapsed=0;
  timerSeconds=300;
  $("timerDuration").value="custom";
  $("customDuration").value=5;
  displayTimer();
  $("timerMessage").textContent="A fresh five-minute reset. You can do this.";
  $("timerStatus").textContent="READY";
  $("startTimer").disabled=false;
  $("pauseTimer").disabled=true;
  $("distractionButton").disabled=true;
}

/* FICTIONAL DEMO DATA */

function loadDemo() {
  if (data.sessions.length && !confirm("Replace your current sessions with fictional demo records?")) return;

  const today=parseDate(todayISO());
  const samples=[
    ["Mathematics","Algebra",45,3,0],
    ["Science","Physics",50,4,1],
    ["English","Grammar",30,4,1],
    ["Mathematics","Geometry",40,4,2],
    ["Science","Chemistry",35,2,3],
    ["Social Science","History",45,3,4],
    ["Computer Science","Python",60,5,5],
    ["Mathematics","Statistics",30,3,6],
    ["Science","Biology",25,3,7]
  ];

  data.sessions=samples.map((s,i)=>{
    const d=new Date(today);
    d.setDate(d.getDate()-s[4]);
    const date=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
    return {
      id:Date.now()+i,
      subject:s[0],
      topic:s[1],
      minutes:s[2],
      confidence:s[3],
      date,
      source:"Fictional demo"
    };
  });

  data.goal=10;
  save();
  $("filterSubject").value="";
  $("filterFrom").value="";
  $("filterTo").value="";
  $("search").value="";
  refresh();
  notify("Fictional demo data loaded.");
}

/* EVENT LISTENERS */

$("entryForm").addEventListener("submit",saveEntry);
$("subjectForm").addEventListener("submit",addCustomSubject);
$("examForm").addEventListener("submit",addExam);

$("addEntry").addEventListener("click",()=>openEntry());
$("closeEntry").addEventListener("click",closeEntry);
$("cancelEntry").addEventListener("click",closeEntry);

$("historyList").addEventListener("click",event=>{
  const edit=event.target.closest("[data-edit]");
  const del=event.target.closest("[data-delete]");
  if (edit) {
    const record=data.sessions.find(s=>s.id===Number(edit.dataset.edit));
    if (record) openEntry(record);
  }
  if (del) deleteEntry(del.dataset.delete);
});

$("customSubjects").addEventListener("click",event=>{
  const button=event.target.closest("[data-remove-subject]");
  if (button) removeSubject(button.dataset.removeSubject);
});

$("examList").addEventListener("click",event=>{
  const button=event.target.closest("[data-delete-exam]");
  if (!button) return;
  data.exams=data.exams.filter(e=>e.id!==Number(button.dataset.deleteExam));
  save();
  renderExams();
  renderDashboard();
  notify("Exam removed.");
});

["filterSubject","filterFrom","filterTo","search"].forEach(id=>{
  $(id).addEventListener("input",renderHistory);
});

$("clearFilters").addEventListener("click",()=>{
  ["filterSubject","filterFrom","filterTo","search"].forEach(id=>$(id).value="");
  renderHistory();
});

$("editGoal").addEventListener("click",()=>{
  const answer=prompt("Set your weekly study goal in hours (1–168):",data.goal);
  if (answer===null) return;
  const goal=Number(answer);
  if (!Number.isFinite(goal) || goal<1 || goal>168) {
    notify("Enter a goal between 1 and 168 hours.");
    return;
  }
  data.goal=goal;
  save();
  renderDashboard();
  notify("Weekly goal updated.");
});

$("startTimer").addEventListener("click",startTimer);
$("pauseTimer").addEventListener("click",pauseTimer);
$("resetTimer").addEventListener("click",()=>{
  if (timerRunning) pauseTimer();
  stopTimer();
});
$("distractionButton").addEventListener("click",logDistraction);
$("resetSprint").addEventListener("click",resetSprintToFive);

$("timerDuration").addEventListener("change",()=>{
  $("customDuration").hidden=$("timerDuration").value!=="custom";
});

$("timerSubjectSelect").addEventListener("change",displayTimer);

$("demoButton").addEventListener("click",loadDemo);
$("refreshCoach").addEventListener("click",()=>{
  const sessions=getWeekSessions();
  const total=getTotalMinutes(sessions);
  renderCoach(sessions,total,Math.max(0,data.goal*60-total));
  notify("Your suggestions have been refreshed.");
});

function initialise() {
  $("today").textContent=new Date().toLocaleDateString(undefined,{
    weekday:"short",day:"numeric",month:"short"
  });
  $("entryDate").max=todayISO();
  $("examDate").min=todayISO();

  populateSubjects();
  refresh();
  displayTimer();

  // Keep the timer display accurate after the browser tab is restored.
  document.addEventListener("visibilitychange",()=>{
    if (timerRunning) {
      const elapsed=Math.floor((Date.now()-timerStartTimestamp)/1000);
      timerSeconds=Math.max(0,timerSession.duration*60-timerElapsed-elapsed);
      displayTimer();
      if (timerSeconds<=0) finishTimer();
    }
  });
}

initialise();
