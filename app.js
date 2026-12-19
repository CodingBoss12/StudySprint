(() => {
  'use strict';
  const STORAGE_KEY = 'studysprint.sessions.v2';
  const GOAL_KEY = 'studysprint.weeklyGoal.v2';
  const TIMER_KEY = 'studysprint.timer.v2';
  const SUBJECTS = ['Maths','Science','English','Social Science','Hindi','Data Science','Other'];
  const $ = id => document.getElementById(id);
  const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
  const dateFromISO = value => { const [y,m,d] = value.split('-').map(Number); return new Date(y,m-1,d); };
  const isoFromDate = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const safeRead = (key, fallback) => { try { const value = JSON.parse(localStorage.getItem(key)); return value ?? fallback; } catch { return fallback; } };
  const makeId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);
  const escapeHTML = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let sessions = safeRead(STORAGE_KEY, []).filter(s => s && SUBJECTS.includes(s.subject) && Number.isFinite(s.minutes) && s.minutes > 0);
  let goal = Number(localStorage.getItem(GOAL_KEY)) || 10;
  let timer = safeRead(TIMER_KEY, null);
  let pendingFinished = null;
  let tickHandle = null;
  let toastHandle = null;

  function notify(message) { const el=$('toast'); el.textContent=message; el.classList.add('show'); clearTimeout(toastHandle); toastHandle=setTimeout(()=>el.classList.remove('show'),2400); }
  function saveSessions() { localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions)); }
  function saveTimer() { if(timer) localStorage.setItem(TIMER_KEY, JSON.stringify(timer)); else localStorage.removeItem(TIMER_KEY); }
  function minutesFor(s) { return Math.max(0, Math.floor(s.minutes)); }
  function weekStart() { const d=dateFromISO(todayISO()); d.setDate(d.getDate()-6); return d; }
  function inLastSevenDays(date) { const d=dateFromISO(date); return d>=weekStart() && d<=dateFromISO(todayISO()); }
  function weeklySessions() { return sessions.filter(s=>inLastSevenDays(s.date)); }
  function totalMinutes(list) { return list.reduce((sum,s)=>sum+minutesFor(s),0); }
  function formatDuration(mins) { const h=Math.floor(mins/60), m=mins%60; return `${h}h ${String(m).padStart(2,'0')}m`; }
  function formatDate(value) { return dateFromISO(value).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}); }
  function elapsedSeconds() { if(!timer || timer.status!=='running') return 0; return timer.elapsedBefore + Math.max(0,Math.floor((Date.now()-timer.startedAt)/1000)); }
  function remainingSeconds() { return Math.max(0, timer.targetSeconds-elapsedSeconds()); }
  function timerProgress() { return timer ? Math.min(1,elapsedSeconds()/timer.targetSeconds) : 0; }
  function stopTicker() { if(tickHandle) clearInterval(tickHandle); tickHandle=null; }

  function renderTimer() {
    const display=$('timerDisplay'), status=$('timerStatus'), caption=$('timerCaption'), sub=$('timerSub');
    if(!timer) {
      display.textContent=`${String(Number($('durationSelect').value)).padStart(2,'0')}:00`;
      status.textContent='READY WHEN YOU ARE'; caption.textContent='YOUR NEXT SPRINT'; sub.textContent=`${$('durationSelect').value} minutes · no pressure`;
      $('startPauseText').textContent='Start sprint'; $('startPauseIcon').textContent='▶'; $('interruptBtn').disabled=true; $('resetTimerBtn').disabled=true; $('focusSubject').disabled=false; $('durationSelect').disabled=false;
      $('timerRing').style.background='conic-gradient(var(--lime) 0deg,#293025 0deg,#293025 360deg)'; return;
    }
    const secs=timer.status==='running'?remainingSeconds():Math.max(0,timer.targetSeconds-timer.elapsedBefore);
    display.textContent=`${String(Math.floor(secs/60)).padStart(2,'0')}:${String(secs%60).padStart(2,'0')}`;
    status.textContent=timer.status==='running'?'SPRINT IN PROGRESS':timer.status==='paused'?'PAUSED · PICK IT BACK UP':'READY TO RESUME';
    caption.textContent=timer.status==='running'?'STAY WITH THIS MOMENT':'YOUR SPRINT'; sub.textContent=`${timer.subject} · ${Math.round(timer.targetSeconds/60)} min target`;
    $('startPauseText').textContent=timer.status==='running'?'Pause sprint':'Resume sprint'; $('startPauseIcon').textContent=timer.status==='running'?'Ⅱ':'▶';
    $('interruptBtn').disabled=timer.status!=='running'; $('resetTimerBtn').disabled=false; $('focusSubject').disabled=true; $('durationSelect').disabled=true;
    const deg=Math.round(timerProgress()*360); $('timerRing').style.background=`conic-gradient(var(--lime) ${deg}deg,#293025 ${deg}deg 360deg)`;
  }
  function startTicker() { stopTicker(); if(timer?.status==='running') tickHandle=setInterval(()=>{ if(remainingSeconds()<=0){completeSprint();return;} renderTimer(); },250); }
  function startSprint(subject, duration) {
    timer={subject,targetSeconds:duration*60,elapsedBefore:0,startedAt:Date.now(),status:'running',interruptions:0}; saveTimer(); renderTimer(); startTicker(); $('timerMessage').textContent='One thing at a time. You can pause whenever you need to.'; notify('Sprint started. You have got this.');
  }
  function pauseSprint(asInterruption=false) {
    if(!timer || timer.status!=='running') return;
    timer.elapsedBefore=elapsedSeconds(); timer.startedAt=null; timer.status='paused';
    if(asInterruption){timer.interruptions=(timer.interruptions||0)+1; recordInterruption(); $('timerMessage').textContent='Distraction logged. No judgement. Resume when you are ready.'; notify('Interruption logged. Take a breath, then resume.');}
    else {$('timerMessage').textContent='Sprint paused. Your progress is saved.'; notify('Sprint paused.');}
    saveTimer(); stopTicker(); renderTimer(); renderDashboard();
  }
  function recordInterruption(){const key='studysprint.interruptions.v2';const log=safeRead(key,[]);log.push({date:todayISO(),at:Date.now()});localStorage.setItem(key,JSON.stringify(log));}
  function interruptionCount(list){return list.length;}
  function completeSprint() {
    if(!timer) return;
    const actualSeconds=Math.min(timer.targetSeconds,elapsedSeconds());
    const mins=Math.max(1,Math.round(actualSeconds/60));
    pendingFinished={subject:timer.subject,minutes:mins,date:todayISO(),interruptions:timer.interruptions||0};
    stopTicker(); timer=null; saveTimer(); renderTimer();
    $('finishSummary').textContent=`${pendingFinished.subject} · ${pendingFinished.minutes} minute${pendingFinished.minutes===1?'':'s'} recorded. Your interruptions are logged separately, not subtracted from your time.`;
    $('finishDialog').showModal();
  }
  function saveFinishedSprint() {
    if(!pendingFinished) return;
    const confidence=Number($('finishConfidence').value);
    sessions.push({id:makeId(),...pendingFinished,confidence,source:'timer',created:Date.now()}); saveSessions(); pendingFinished=null; $('finishDialog').close();
    $('timerMessage').textContent='Sprint saved. Take a short break or start another when you are ready.'; renderAll(); notify('Sprint saved to your history.');
  }
  function resetSprint() { if(timer && !confirm('Reset this sprint? The unfinished time will not be saved.')) return; timer=null; saveTimer(); stopTicker(); renderTimer(); $('timerMessage').textContent='Fresh start. Choose your subject and sprint length.'; }

  function renderDashboard() {
    const week=weeklySessions(), mins=totalMinutes(week), goalMins=goal*60, pct=Math.min(100,mins/goalMins*100), remaining=Math.max(0,goalMins-mins);
    $('totalTime').textContent=formatDuration(mins); $('weekSessions').textContent=week.length; $('focusMetric').textContent=week.length;
    $('goalMetric').textContent=`${Math.round(pct)}%`; $('goalMetricNote').textContent=`${(mins/60).toFixed(1)}h of ${goal}h`;
    $('goalHours').textContent=`${(mins/60).toFixed(1)}h`; $('goalTarget').textContent=`of ${goal}h`; $('goalBar').style.width=`${pct}%`; $('goalProgress').setAttribute('aria-valuenow',String(Math.round(pct)));
    $('goalPercent').textContent=`${Math.round(pct)}% complete`; $('goalRemaining').textContent=remaining?`${(remaining/60).toFixed(1)}h to go`:'Target reached';
    $('goalMessage').textContent=remaining?`You have ${(remaining/60).toFixed(1)} hours left. ${mins===0?'Try one tiny sprint to get moving.':'Keep the next step manageable; consistency beats cramming.'}`:'You reached your weekly target. Protect your energy and keep a sustainable pace.';
    const averages=SUBJECTS.filter(subject=>sessions.some(s=>s.subject===subject)).map(subject=>{const list=sessions.filter(s=>s.subject===subject);return {subject,avg:list.reduce((a,s)=>a+s.confidence,0)/list.length,count:list.length};}).sort((a,b)=>a.avg-b.avg||a.subject.localeCompare(b.subject));
    $('weakestSubject').textContent=averages.length?averages[0].subject:'—'; $('weakestNote').textContent=averages.length?`Avg. confidence ${averages[0].avg.toFixed(1)} / 5`:'Log confidence to find a focus area';
    const subjectMins=SUBJECTS.map(subject=>({subject,mins:totalMinutes(week.filter(s=>s.subject===subject))})); const max=Math.max(1,...subjectMins.map(x=>x.mins));
    $('subjectChart').innerHTML=subjectMins.some(x=>x.mins>0)?subjectMins.filter(x=>x.mins>0).map(x=>`<div class="chart-row"><span class="chart-name">${escapeHTML(x.subject)}</span><div class="chart-track"><div class="chart-fill" style="width:${x.mins/max*100}%"></div></div><span class="chart-value">${(x.mins/60).toFixed(1)}h</span></div>`).join(''):'<p class="empty-note">Your subject breakdown will appear after your first session.</p>';
    renderAlerts(remaining,averages); renderHistory();
  }
  function renderAlerts(remaining,averages) {
    const alerts=[];
    if(remaining>0) alerts.push({good:false,msg:`You are ${(remaining/60).toFixed(1)} hours short of this week's ${goal}-hour target. One small sprint moves the needle.`});
    else alerts.push({good:true,msg:'Weekly target reached. Nice work building momentum without needing to cram.'});
    const stale=SUBJECTS.filter(s=>s!=='Other').map(subject=>{const dates=sessions.filter(x=>x.subject===subject).map(x=>x.date).sort();return {subject,last:dates.at(-1)||null};}).filter(x=>!x.last||Math.floor((dateFromISO(todayISO())-dateFromISO(x.last))/86400000)>=3).sort((a,b)=>{if(!a.last)return -1;if(!b.last)return 1;return a.last.localeCompare(b.last);});
    if(stale.length){const item=stale[0];const days=item.last?Math.floor((dateFromISO(todayISO())-dateFromISO(item.last))/86400000):null;alerts.push({good:false,msg:days===null?`No ${item.subject} sessions recorded yet. Try a five-minute starter sprint.`:`You haven't studied ${item.subject} for ${days} days. A short revision sprint could bring it back into rotation.`});}
    else alerts.push({good:true,msg:'No subject has been left untouched for three days. Your revision rotation is looking active.'});
    if(averages.length && averages[0].avg<=2.5) alerts.push({good:false,msg:`${averages[0].subject} has your lowest average confidence (${averages[0].avg.toFixed(1)}/5). Try explaining one concept aloud or doing a few practice questions.`});
    $('smartAlerts').innerHTML=alerts.map(a=>`<div class="alert-item ${a.good?'good':''}"><span class="alert-icon">${a.good?'✓':'↗'}</span><span>${escapeHTML(a.msg)}</span></div>`).join('');
  }
  function renderHistory() {
    const subject=$('filterSubject').value, from=$('fromDate').value, to=$('toDate').value;
    let list=[...sessions].sort((a,b)=>b.date.localeCompare(a.date)||(b.created||0)-(a.created||0)).filter(s=>(!subject||s.subject===subject)&&(!from||s.date>=from)&&(!to||s.date<=to));
    if(from&&to&&from>to){$('historyList').innerHTML='<div class="empty-state"><h3>Check your date range</h3><p>The start date must be on or before the end date.</p></div>';return;}
    if(!list.length){$('historyList').innerHTML='<div class="empty-state"><span>↗</span><h3>No matching sessions</h3><p>Try changing your filters or add a past session.</p></div>';return;}
    $('historyList').innerHTML=list.map(s=>`<div class="history-item"><span class="history-date">${formatDate(s.date)}</span><div><div class="history-subject">${escapeHTML(s.subject)}</div><span class="source-tag ${s.source==='timer'?'source-timer':'source-manual'}">${s.source==='timer'?'TIMER SPRINT':s.source==='demo'?'FICTIONAL SAMPLE':'MANUAL ENTRY'}</span></div><span class="history-time">${s.minutes} min</span><span class="history-confidence">${'★'.repeat(s.confidence)}${'☆'.repeat(5-s.confidence)}</span><div class="history-actions"><button class="mini-action" data-edit="${s.id}" type="button">Edit</button><button class="mini-action delete" data-delete="${s.id}" type="button">Delete</button></div></div>`).join('');
  }
  function renderAll(){renderTimer();renderDashboard();renderHeader();$('demoDataBtn').textContent=sessions.some(s=>s.source==='demo')?'Remove example data':'Load example data';}
  function renderHeader(){const now=new Date();$('todayLabel').textContent=now.toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short',year:'numeric'});const start=weekStart();$('weekRange').textContent=`${start.toLocaleDateString(undefined,{day:'numeric',month:'short'})} — ${now.toLocaleDateString(undefined,{day:'numeric',month:'short'})}`;
    const logs=safeRead('studysprint.interruptions.v2',[]);$('interruptionsValue').textContent=logs.length;$('interruptionsToday').textContent=logs.filter(x=>x.date===todayISO()).length;
    const dates=[...new Set(sessions.map(s=>s.date))].sort().reverse();let streak=0, cursor=dateFromISO(todayISO());const set=new Set(dates);if(!set.has(todayISO()))cursor.setDate(cursor.getDate()-1);while(set.has(isoFromDate(cursor))){streak++;cursor.setDate(cursor.getDate()-1);} $('streakValue').textContent=streak;
  }
  function openManual(session=null){$('manualPanel').hidden=false;$('manualForm').reset();$('editId').value=session?.id||'';$('manualDate').value=session?.date||todayISO();$('manualDate').max=todayISO();$('manualSubject').value=session?.subject||'';$('manualMinutes').value=session?.minutes||'';$('manualConfidence').value=session?String(session.confidence):'';$('manualTitle').textContent=session?'Edit session':'Add a past session';$('saveManualBtn').textContent=session?'Save changes':'Save session';$('manualPanel').scrollIntoView({behavior:'smooth',block:'center'});$('manualDate').focus();}
  function closeManual(){ $('manualPanel').hidden=true; $('manualForm').reset(); $('editId').value=''; }
  function saveManual(e){e.preventDefault();const date=$('manualDate').value,subject=$('manualSubject').value,minutes=Number($('manualMinutes').value),confidence=Number($('manualConfidence').value),id=$('editId').value;
    if(!date||!subject||!Number.isInteger(minutes)||minutes<1||minutes>1440||!Number.isInteger(confidence)||confidence<1||confidence>5){notify('Check every field. Minutes must be a whole number from 1 to 1440.');return;}
    const parsed=dateFromISO(date);if(!Number.isFinite(parsed.getTime())||isoFromDate(parsed)!==date||date>todayISO()||!SUBJECTS.includes(subject)){notify('Please enter a real date that is not in the future, and choose a subject.');return;}
    if(id){const index=sessions.findIndex(s=>s.id===id);if(index<0){notify('That session could not be found.');return;}sessions[index]={...sessions[index],date,subject,minutes,confidence};notify('Session updated.');}
    else{sessions.push({id:makeId(),date,subject,minutes,confidence,source:'manual',created:Date.now()});notify('Past session saved and labelled manual.');}
    saveSessions();closeManual();renderAll();
  }
  function editOrDelete(e){const edit=e.target.closest('[data-edit]')?.dataset.edit, del=e.target.closest('[data-delete]')?.dataset.delete;if(edit){const s=sessions.find(x=>x.id===edit);if(s)openManual(s);}if(del){const s=sessions.find(x=>x.id===del);if(!s)return;if(!confirm(`Delete the ${s.subject} session from ${formatDate(s.date)}? This cannot be undone.`))return;sessions=sessions.filter(x=>x.id!==del);saveSessions();renderAll();notify('Session deleted. Dashboard updated.');}}

  $('startPauseBtn').addEventListener('click',()=>{if(!timer){startSprint($('focusSubject').value,Number($('durationSelect').value));return;}if(timer.status==='running')pauseSprint(false);else{timer.status='running';timer.startedAt=Date.now();saveTimer();renderTimer();startTicker();notify('Back in your sprint.');}});
  $('interruptBtn').addEventListener('click',()=>pauseSprint(true));$('resetTimerBtn').addEventListener('click',resetSprint);
  $('quickRestartBtn').addEventListener('click',()=>{if(timer){if(timer.status==='running'){notify('Pause or finish your current sprint first.');return;}if(!confirm('Replace your paused sprint with a 5-minute reset?'))return;timer=null;saveTimer();} $('focusSubject').disabled=false;$('durationSelect').disabled=false;$('durationSelect').value='5';startSprint($('focusSubject').value,5);window.scrollTo({top:0,behavior:'smooth'});});
  $('durationSelect').addEventListener('change',renderTimer);
  $('finishForm').addEventListener('submit',e=>{if(e.submitter?.value==='save'){e.preventDefault();saveFinishedSprint();}});
  $('manualEntryBtn').addEventListener('click',()=>openManual());
  $('demoDataBtn').addEventListener('click',()=>{const demo=sessions.filter(s=>s.source==='demo');if(demo.length){sessions=sessions.filter(s=>s.source!=='demo');saveSessions();renderAll();notify('Example sessions removed.');return;}if(sessions.length&&!confirm('Add clearly labelled fictional example sessions to your existing history?'))return;const shift=n=>{const d=dateFromISO(todayISO());d.setDate(d.getDate()-n);return isoFromDate(d);};[['Maths',50,3,0],['Science',35,2,3],['English',30,4,1],['Maths',40,4,2],['Social Science',25,3,5],['Hindi',20,2,4],['Data Science',45,4,6]].forEach(([subject,minutes,confidence,days],i)=>sessions.push({id:makeId(),subject,minutes,confidence,date:shift(days),source:'demo',created:Date.now()+i}));saveSessions();renderAll();notify('Fictional example data loaded. Click again to remove it.');});$('closeManualBtn').addEventListener('click',closeManual);$('cancelManualBtn').addEventListener('click',closeManual);$('manualForm').addEventListener('submit',saveManual);$('historyList').addEventListener('click',editOrDelete);
  ['filterSubject','fromDate','toDate'].forEach(id=>$(id).addEventListener('change',renderHistory));$('clearFiltersBtn').addEventListener('click',()=>{$('filterSubject').value='';$('fromDate').value='';$('toDate').value='';renderHistory();});
  $('editGoalBtn').addEventListener('click',()=>{const value=prompt('Set your weekly study goal in hours (1–100):',String(goal));if(value===null)return;const next=Number(value);if(!Number.isFinite(next)||next<1||next>100){notify('Enter a goal between 1 and 100 hours.');return;}goal=next;localStorage.setItem(GOAL_KEY,String(goal));renderDashboard();notify('Weekly target updated.');});
  $('themeHint').addEventListener('click',()=>$('aboutDialog').showModal());
  $('demoDataBtn').textContent=sessions.some(s=>s.source==='demo')?'Remove example data':'Load example data';
  $('manualDate').max=todayISO(); $('todayLabel').textContent=new Date().toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short',year:'numeric'});
  if(timer){if(timer.status==='running'){timer.elapsedBefore=elapsedSeconds();timer.startedAt=Date.now();saveTimer();startTicker();}renderTimer();}else renderTimer();
  renderAll();
})();
