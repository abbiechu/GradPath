(() => {
  const Store=window.GradPathStore;
  const Planner=window.GradPathPlanner;
  const TargetUtils=window.GradPathTargetUtils;
  const state=Store.storage.load();
  const $=(selector,root=document)=>root.querySelector(selector);
  const $$=(selector,root=document)=>[...root.querySelectorAll(selector)];
  const screens={overview:'總覽',targets:'報考學校',plan:'讀書計畫',checkin:'每日回報',review:'每週回顧',settings:'時間與偏好'};
  const weekdays=['星期一','星期二','星期三','星期四','星期五','星期六','星期日'];
  const weekdayShort=['一','二','三','四','五','六','日'];
  const subjectColors=['blue','teal','orange'];
  let currentScreen='overview',currentSchoolId=null,toastTimer=null,parsedChapters=[],parsedSource='basic',parsedScopeText=null,scopeParsing=false,scopeParseButton=null,reviewPlan=null,lastReviewRefresh=null;
  if(!state.selectedDate)state.selectedDate=Store.dateKey(new Date());
  if(state.weekOffset===undefined)state.weekOffset=0;
  if(state.monthOffset===undefined)state.monthOffset=0;
  if(!state.availability)state.availability=[3,3,3,3,3,3,3];
  if(!state.dailyNotes)state.dailyNotes={};
  if(!Array.isArray(state.history))state.history=[];
  if(!Array.isArray(state.targets))state.targets=[];
  if(!Array.isArray(state.chapters))state.chapters=[];
  if(!Array.isArray(state.tasks))state.tasks=[];
  if(!Array.isArray(state.archivedTasks))state.archivedTasks=[];

  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const parseKey=key=>{const [y,m,d]=key.split('-').map(Number);return new Date(y,m-1,d);};
  const keyOf=d=>Store.dateKey(d);
  const addDays=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x;};
  const weekStart=(d)=>Store.mondayOf(d);
  const dateForDay=(index,offset=state.weekOffset)=>addDays(weekStart(new Date()),offset*7+index);
  const dayIndex=date=>{const d=typeof date==='string'?parseKey(date):date;return (d.getDay()+6)%7;};
  const fmtDate=(d,opt={month:'long',day:'numeric'})=>new Intl.DateTimeFormat('zh-TW',opt).format(d);
  const fullDate=d=>`${d.getFullYear()} 年 ${d.getMonth()+1} 月 ${d.getDate()} 日`;
  const todayKey=()=>Store.dateKey(new Date());
  const tasksOn=(date,filter='all')=>state.tasks.filter(t=>t.date===date&&(filter==='all'||t.subject===filter));
  const chapterById=id=>state.chapters.find(c=>c.id===id);
  const targetById=id=>state.targets.find(t=>t.id===id);
  const targetLabel=target=>target?.school||target?.name||'未命名學校';
  const chapterHasCompletedTask=chapter=>state.tasks.some(task=>task.chapterId===chapter.id&&task.done);
  const chapterIsRead=chapter=>Boolean(chapter.manualDone||chapterHasCompletedTask(chapter));
  const lowFamiliarityReadChapters=()=>state.chapters.filter(chapter=>chapterIsRead(chapter)&&Number(chapter.familiarity)>=1&&Number(chapter.familiarity)<=2);
  const chaptersForTargetSubject=(target,subject)=>state.chapters.filter(chapter=>chapter.subject===subject&&(chapter.goalIds||[]).includes(target.id));
  const subjectReadProgress=(target,subject)=>{const chapters=chaptersForTargetSubject(target,subject),read=chapters.filter(chapterIsRead),ratio=chapters.length?read.length/chapters.length:0;return {chapters,read,ratio,percent:Math.round(ratio*100),familiar:read.filter(chapter=>Number(chapter.familiarity||0)>=4).length};};
  const targetWeightedProgress=target=>{const subjects=[...new Set(target.subjects||[])],weights=subjects.map(subject=>Number(target.subjectWeights?.[subject]||0)),weightTotal=weights.reduce((sum,weight)=>sum+weight,0);if(!subjects.length)return 0;return Math.round(100*subjects.reduce((sum,subject,index)=>sum+subjectReadProgress(target,subject).ratio*(weightTotal?weights[index]:1),0)/(weightTotal||subjects.length));};
  const expectedProgress=target=>{const start=parseKey(state.studyStartDate||todayKey()),today=parseKey(todayKey()),exam=parseKey(target.examDate),total=exam-start;if(total<=0)return today>=exam?1:0;return Math.max(0,Math.min(1,(today-start)/total));};
  const subjectColor=subject=>subjectColors[Math.max(0,[...new Set(state.chapters.map(c=>c.subject))].indexOf(subject))%subjectColors.length];
  const save=()=>Store.storage.save(state);
  if(!state.studyStartDate){const today=todayKey(),activityDates=[...state.tasks.map(task=>task.date),...Object.keys(state.dailyNotes),...state.history.map(entry=>String(entry.createdAt||'').slice(0,10)),...state.archivedTasks.map(task=>String(task.archivedAt||'').slice(0,10))].filter(date=>/^\d{4}-\d{2}-\d{2}$/.test(date)&&date<=today).sort();state.studyStartDate=activityDates[0]||today;save();}
  function toast(message){const el=$('#toast');el.textContent=message;el.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),2400);}
  function go(name){if(!screens[name])return;const nextHash=`#${name}`;if(window.location.hash===nextHash){applyLocationRoute(false);return;}window.location.hash=name;}
  function goSchool(id){if(!id)return;const nextHash=`#school/${encodeURIComponent(id)}`;if(window.location.hash===nextHash){applyLocationRoute();return;}window.location.hash=`school/${encodeURIComponent(id)}`;}
  function applyLocationRoute(scroll=true){
    const raw=window.location.hash.replace(/^#/,''),schoolRoute=raw.startsWith('school/');
    try{currentSchoolId=schoolRoute?decodeURIComponent(raw.slice('school/'.length)):null;}catch{currentSchoolId=null;}
    currentScreen=schoolRoute?'school':(screens[raw]?raw:'overview');
    const activeScreen=currentScreen==='school'?'targets':currentScreen;
    $$('[data-page]').forEach(section=>section.hidden=section.dataset.page!==currentScreen);
    $$('[data-screen]').forEach(button=>{const active=button.dataset.screen===activeScreen;button.classList.toggle('active',active);if(active)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');});
    document.body.dataset.currentScreen=currentScreen;
    $('#breadcrumb-title').textContent=currentScreen==='school'?'報考學校':screens[currentScreen];
    const crumbTarget=targetById(currentSchoolId),schoolCrumb=$('#school-breadcrumb');schoolCrumb.hidden=currentScreen!=='school'||!crumbTarget;
    $('#school-breadcrumb-name').textContent=crumbTarget?targetLabel(crumbTarget):'';
    render();if(scroll)window.scrollTo({top:0,behavior:'smooth'});
  }
  function showDialog(html){$('#dialog-content').innerHTML=html;$('#app-dialog').showModal();}
  function closeDialog(){$('#app-dialog').close();$('#dialog-content').innerHTML='';}

  function archiveCompletedTask(task,chapter,reason){
    if(!task.done||state.archivedTasks.some(item=>item.id===task.id))return;
    state.archivedTasks.push({...task,goalIds:[],chapterName:chapter?.name||task.chapterName||task.title,archivedAt:new Date().toISOString(),archivedReason:reason});
  }
  function cleanOrphanStudyData(reason='清理沒有報考學校的章節'){
    const targetIds=new Set(state.targets.map(target=>target.id)),orphanChapterIds=new Set();let changed=false;
    state.chapters.forEach(chapter=>{
      const original=Array.isArray(chapter.goalIds)?chapter.goalIds:[],valid=original.filter(id=>targetIds.has(id));
      if(valid.length!==original.length)changed=true;
      chapter.goalIds=valid;
      if(!valid.length)orphanChapterIds.add(chapter.id);
    });
    const orphanNames=new Map(state.chapters.filter(chapter=>orphanChapterIds.has(chapter.id)).map(chapter=>[chapter.id,chapter]));
    const keptChapters=state.chapters.filter(chapter=>!orphanChapterIds.has(chapter.id));
    const validChapterIds=new Set(keptChapters.map(chapter=>chapter.id));
    const keptTasks=[];
    state.tasks.forEach(task=>{
      if(!validChapterIds.has(task.chapterId)){
        archiveCompletedTask(task,orphanNames.get(task.chapterId),reason);
        changed=true;
        return;
      }
      const chapter=keptChapters.find(item=>item.id===task.chapterId),original=Array.isArray(task.goalIds)?task.goalIds:[];
      const valid=original.filter(id=>targetIds.has(id));
      const next=valid.length?valid:[...chapter.goalIds];
      if(next.length!==original.length||next.some((id,index)=>id!==original[index]))changed=true;
      task.goalIds=next;
      keptTasks.push(task);
    });
    if(keptChapters.length!==state.chapters.length)changed=true;
    if(keptTasks.length!==state.tasks.length)changed=true;
    state.chapters=keptChapters;state.tasks=keptTasks;
    state.history.forEach(entry=>{
      if(!Array.isArray(entry.tasks))return;
      const kept=[];
      entry.tasks.forEach(task=>{
        if(validChapterIds.has(task.chapterId)){kept.push(task);return;}
        archiveCompletedTask(task,orphanNames.get(task.chapterId),reason);
        changed=true;
      });
      if(kept.length!==entry.tasks.length)entry.tasks=kept;
    });
    return changed;
  }
  function noTargetsPrompt(){return '<div class="panel empty-state first-target-prompt"><b>還沒有報考學校</b><p>先新增第一所學校，再整理考科與考試範圍。</p><button class="button primary" data-action="add-first-school">＋ 新增第一所學校</button></div>';}
  function renderNoTargetPrompts(){const empty=!state.targets.length;$$('[data-no-targets]').forEach(host=>{host.hidden=!empty;host.innerHTML=empty?noTargetsPrompt():'';});}
  if(cleanOrphanStudyData())save();
  function render(){renderNoTargetPrompts();renderSidebar();renderOverview();renderTargets();renderSchoolDetail();renderPlan();renderCheckin();renderReview();renderSettings();}
  function renderSidebar(){
    $('#sidebar-targets').innerHTML=state.targets.length?state.targets.map((t,i)=>{const selected=currentScreen==='school'&&currentSchoolId===t.id;return `<button class="sidebar-target ${selected?'selected':''}" data-action="open-school" data-id="${esc(t.id)}" ${selected?'aria-current="page"':''}><span class="target-dot ${i%2?'teal':''}"></span><span>${esc(targetLabel(t))}<small>${esc(t.department)}</small></span></button>`;}).join(''):'<p class="muted small">尚未新增目標</p>';
  }
  function renderOverview(){
    const today=parseKey(todayKey()),week=weekStart(today),weekDates=Array.from({length:7},(_,i)=>keyOf(addDays(week,i)));
    $('#today-label').textContent=`${weekdays[dayIndex(today)]}・${fullDate(today)}`;
    const hour=new Date().getHours();$('#greeting').textContent=hour>=5&&hour<11?'早安，':hour>=11&&hour<18?'午安，':'晚安，';
    const weekTasks=state.tasks.filter(t=>weekDates.includes(t.date));
    const done=weekTasks.filter(t=>t.done).length,percent=weekTasks.length?Math.round(done/weekTasks.length*100):0;
    $('#weekly-completion').textContent=`${percent}%`;$('#weekly-count').textContent=`${done} / ${weekTasks.length} 項已完成`;
    $('#weekly-progress').style.width=`${percent}%`;$('#weekly-progress').parentElement.setAttribute('aria-valuenow',percent);
    const minutes=weekTasks.reduce((sum,t)=>sum+t.minutes,0);$('#weekly-hours').textContent=`${(minutes/60).toFixed(minutes%60?1:0)} 小時`;
    $('#weak-chapters').textContent=`${lowFamiliarityReadChapters().length} 個`;
    const todayTasks=tasksOn(todayKey());$('#today-summary').textContent=`${fmtDate(today,{month:'long',day:'numeric'})}・${todayTasks.length} 項任務`;
    $('#today-task-list').innerHTML=todayTasks.length?todayTasks.map(taskRow).join(''):'<div class="empty-state"><b>今天沒有排定任務</b>可以在讀書計畫新增任務，或享受休息日。</div>';
    $('#week-strip').innerHTML=weekDates.map((key,i)=>{const d=parseKey(key),items=tasksOn(key),isToday=key===todayKey();return `<button class="week-day ${isToday?'today':''}" data-date="${key}" aria-label="${weekdays[i]} ${fmtDate(d)}，${items.length} 項任務"><div class="week-day-name">${weekdayShort[i]}${isToday?'・今天':''}</div><div class="week-day-date">${d.getDate()}</div><div class="week-day-count">${items.length?`${items.length} 項`:state.availability[i]?'空白':'休息'}</div></button>`;}).join('');
    $('#goal-list').innerHTML=state.targets.length?state.targets.map((t,i)=>{const chapters=state.chapters.filter(c=>(c.goalIds||[]).includes(t.id)),progress=targetWeightedProgress(t);return `<div class="goal-row"><span class="target-dot ${i%2?'teal':''}"></span><div><div class="goal-name">${esc(targetLabel(t))}</div><div class="goal-sub">${esc(t.department)}・${chapters.length} 個章節</div></div><div class="goal-progress">${progress}%<span>整體進度</span><div class="progress goal-progress-bar"><span style="width:${progress}%"></span></div></div></div>`;}).join(''):'<div class="muted small">新增學校後，這裡會顯示準備進度。</div>';
    const ratedRead=state.chapters.filter(chapter=>chapter.name!=='綜合複習'&&chapterIsRead(chapter)).sort((a,b)=>{const aRating=Number(a.familiarity)||Infinity,bRating=Number(b.familiarity)||Infinity;return aRating-bRating;});
    const nextTask=state.tasks.filter(task=>!task.done&&task.date>=todayKey()).sort((a,b)=>a.date.localeCompare(b.date)).map(task=>({task,chapter:chapterById(task.chapterId)})).find(item=>item.chapter&&item.chapter.name!=='綜合複習');
    const focusChapter=ratedRead[0]||nextTask?.chapter,focusRating=focusChapter&&Number(focusChapter.familiarity)>0?`熟悉度 ${Number(focusChapter.familiarity)} / 5`:'尚未評分';
    $('#focus-title').textContent=focusChapter?`${focusChapter.subject}・${focusChapter.name}`:'先建立你的讀書計畫';
    const focusReason=focusChapter&&Number(focusChapter.familiarity)>0?'已讀章節中熟悉度最低，建議列為近期複習。':focusChapter&&chapterIsRead(focusChapter)?'這個已讀章節尚未評分，可補上熟悉度。':'最近排定的任務章節，依計畫完成可推進進度。';
    $('#focus-copy').textContent=focusChapter?`${focusRating}。${focusReason}${(focusChapter.goalIds||[]).length>1?'這個共用章節完成一次即可推進所有關聯目標。':''}`:'新增考試目標及考試範圍，開始建立你的專屬進度。';
    const pending=todayTasks.filter(t=>!t.done).length,reminders=[];
    if(pending)reminders.push(['✓','完成今日學習回報',`還有 ${pending} 項任務尚未回報`]);
    reminders.push(['↺','進行本週回顧','檢視落後任務並調整下週安排']);
    if(!state.targets.length)reminders.unshift(['＋','建立第一個考試目標','開始設定校系、考科與範圍']);
    $('#reminder-list').innerHTML=reminders.map(r=>`<div class="reminder"><span class="reminder-icon">${r[0]}</span><div><b>${r[1]}</b><span>${r[2]}</span></div></div>`).join('');
  }
  function taskRow(t){const c=chapterById(t.chapterId),chapterName=c?.name||t.title,activity=t.title===chapterName?(t.kind==='generated'?(t.description?.includes('已讀完')?'複習':'觀念複習與練習'):t.title):t.title;return `<div class="task-row"><button class="task-toggle ${t.done?'done':''}" data-action="toggle-task" data-id="${esc(t.id)}" aria-label="${t.done?'取消完成':'標記完成'}：${esc(t.title)}" aria-pressed="${t.done}">✓</button><div class="task-copy"><div class="task-title ${t.done?'done-text':''}"><span class="subject-dot ${subjectColor(t.subject)}"></span>${esc(t.subject)}・${esc(chapterName)}</div><div class="task-meta">${esc(activity)}${t.goalIds.length>1?'・共用章節':''}</div></div><span class="task-duration">${t.minutes} 分鐘</span></div>`;}
  function renderTargets(){
    const host=$('#targets-page-list');
    if(!state.targets.length){host.innerHTML='<div class="panel empty-state"><b>還沒有報考學校</b><p>從清單選擇學校，或自行輸入；之後可修改考試日期、考科與配分。</p><p><button class="button primary" data-action="add-first-school">＋ 新增第一所學校</button></p></div>';return;}
    host.innerHTML=state.targets.map((t,index)=>{
      const date=parseKey(t.examDate),days=Math.max(0,Math.ceil((date-new Date(new Date().setHours(0,0,0,0)))/86400000)),progress=targetWeightedProgress(t);
      return `<article class="target-card" data-school-card data-id="${esc(t.id)}" tabindex="0" aria-label="${esc(targetLabel(t))}報考進度，按 Enter 查看詳細"><div class="target-card-head"><div><h2><span class="target-dot ${index%2?'teal':''}"></span>${esc(targetLabel(t))}</h2><p>${esc(t.department)}</p></div><div class="target-card-actions"><button class="link-button" data-action="open-school" data-id="${esc(t.id)}">查看詳細 →</button><button class="text-button" data-action="delete-target" data-id="${esc(t.id)}" aria-label="移除 ${esc(targetLabel(t))}">移除</button></div></div><div class="target-meta"><span>考試日期<b>${fullDate(date)}</b></span><span>距離考試<b>${days} 天</b></span></div><div class="target-overall-progress"><div class="target-overall-heading"><b>整體進度</b><strong>${progress}%</strong></div><div class="target-overall-bar" role="progressbar" aria-label="${esc(targetLabel(t))}整體進度" aria-valuenow="${progress}" aria-valuemin="0" aria-valuemax="100"><span style="width:${progress}%"></span></div><small>依考科配分加權</small></div><div class="subject-block"><div class="subject-block-head"><b>考科進度</b></div><div class="target-subject-list">${renderTargetSubjectSummary(t)||'<span class="muted small">尚未設定考科</span>'}</div></div></article>`;
    }).join('');
  }
  function renderTargetSubjectSummary(target){
    const chapters=state.chapters.filter(chapter=>(chapter.goalIds||[]).includes(target.id)),subjects=[...new Set([...(target.subjects||[]),...chapters.map(chapter=>chapter.subject)])];
    return subjects.map(subject=>{
      const progress=subjectReadProgress(target,subject),weight=Number(target.subjectWeights?.[subject]||0),count=progress.chapters.length?`${progress.read.length} / ${progress.chapters.length} 章`:'尚未加入章節';
      return `<div class="target-subject-row"><div class="target-subject-heading"><b>${esc(subject)} <span>${weight}%</span></b><small>${count}</small></div><div class="target-subject-bar" role="progressbar" aria-label="${esc(subject)}已讀章節進度" aria-valuenow="${progress.percent}" aria-valuemin="0" aria-valuemax="100"><span style="width:${progress.percent}%"></span></div></div>`;
    }).join('');
  }
  function targetPreset(target){
    const presets=Array.isArray(window.GRADPATH_SCHOOLS)?window.GRADPATH_SCHOOLS:[];
    return presets.find(item=>item.school===target.school&&item.department===target.department)||null;
  }
  function renderSchoolDetail(){
    const host=$('#school-detail-content');if(!host)return;
    const target=targetById(currentSchoolId);
    if(currentScreen!=='school'){host.innerHTML='';return;}
    if(!target){host.innerHTML='<div class="school-not-found"><p class="eyebrow">報考學校</p><h1>找不到這所學校</h1><p class="subheading">這所學校可能已移除，或連結已失效。</p><button class="button primary" data-action="return-to-targets">返回報考學校</button></div>';return;}
    const examDate=parseKey(target.examDate),today=parseKey(todayKey()),diff=Math.ceil((examDate-today)/86400000),distance=diff>0?`距離考試 ${diff} 天`:diff===0?'今天考試':`考試已過 ${Math.abs(diff)} 天`;
    const progress=targetWeightedProgress(target),preset=targetPreset(target),meta=window.GRADPATH_SCHOOLS_META||{},estimated=Boolean(preset&&(preset.estimated===true||(preset.estimated==null&&meta.estimated===true)));
    const estimateInfo=estimated?`<div class="school-detail-source"><span class="school-estimate-badge">預估</span>${preset.source?`<a href="${esc(preset.source)}" target="_blank" rel="noopener noreferrer">查看招生資訊 ↗</a>`:''}</div>`:'';
    const subjectRows=renderTargetSubjectProgress(target,new Set([...(target.subjects||[]),...state.chapters.filter(chapter=>(chapter.goalIds||[]).includes(target.id)).map(chapter=>chapter.subject)].map(subject=>`${target.id}::${subject}`)));
    const horizon=keyOf(addDays(today,6)),recent=state.tasks.filter(task=>(task.goalIds||[]).includes(target.id)&&task.date>=todayKey()&&task.date<=horizon).sort((a,b)=>a.date.localeCompare(b.date));
    const recentRows=recent.length?recent.map(task=>`<div class="school-task-item"><div class="school-task-date">${fmtDate(parseKey(task.date),{weekday:'short',month:'numeric',day:'numeric'})}</div>${taskRow(task)}</div>`).join(''):'<div class="school-detail-empty">未來 7 天沒有這所學校的排定任務。</div>';
    const shared=state.chapters.filter(chapter=>(chapter.goalIds||[]).includes(target.id)&&(chapter.goalIds||[]).some(id=>id!==target.id));
    const sharedRows=shared.length?shared.map(chapter=>{const names=chapter.goalIds.filter(id=>id!==target.id).map(id=>targetById(id)).filter(Boolean).map(targetLabel);return `<div class="shared-chapter-row"><div><b>${esc(chapter.subject)}・${esc(chapter.name)}</b><span>共用學校：${names.map(esc).join('、')}</span></div><span class="pill">${names.length+1} 校共用</span></div>`;}).join(''):'<div class="school-detail-empty">目前沒有與其他學校共用的章節。</div>';
    host.innerHTML=`<div class="school-detail"><div class="school-detail-topline"><button class="back-link" data-action="return-to-targets">← 返回報考學校</button><span class="eyebrow">SCHOOL PROFILE / 01</span></div><header class="school-detail-hero"><div class="school-detail-title"><p class="eyebrow">${esc(target.department)}</p><h1>${esc(targetLabel(target))}</h1>${estimateInfo}</div><div class="school-detail-progress"><span>整體準備進度</span><b>${progress}<small>%</small></b><div class="progress" role="progressbar" aria-label="${esc(targetLabel(target))}整體進度" aria-valuenow="${progress}" aria-valuemin="0" aria-valuemax="100"><span style="width:${progress}%"></span></div><small>依各考科配分加權</small></div><div class="school-detail-exam"><span>考試日期</span><b>${fullDate(examDate)}</b><small>${distance}</small></div></header>${estimated&&preset?.note?`<p class="school-detail-note">${esc(preset.note)}</p>`:''}<section class="school-detail-section"><div class="school-detail-section-head"><div><p class="eyebrow">SUBJECTS / PROGRESS</p><h2>各考科進度</h2></div><span class="muted small">勾選章節即可更新此校進度</span></div><div class="school-subjects">${subjectRows||'<div class="school-detail-empty">尚未設定考科。</div>'}</div></section><section class="school-detail-section"><div class="school-detail-section-head"><div><p class="eyebrow">NEXT 7 DAYS</p><h2>近期任務</h2></div><span class="muted small">只顯示與此校相關的任務</span></div><div class="school-recent-tasks">${recentRows}</div></section><section class="school-detail-section"><div class="school-detail-section-head"><div><p class="eyebrow">SHARED CHAPTERS</p><h2>共用章節</h2></div><span class="muted small">共用章節的完成狀態會同步推進</span></div><div class="school-shared-list">${sharedRows}</div></section><div class="school-detail-actions"><button class="button" data-action="add-scope" data-id="${esc(target.id)}">整理範圍＋</button><button class="button danger-outline" data-action="delete-target" data-id="${esc(target.id)}">移除這所學校</button><button class="button" data-action="return-to-targets">返回報考學校</button></div></div>`;
  }
  function renderTargetSubjectProgress(target,expanded=new Set()){
    const chapters=state.chapters.filter(chapter=>(chapter.goalIds||[]).includes(target.id)),subjects=[...new Set([...(target.subjects||[]),...chapters.map(chapter=>chapter.subject)])];
    return subjects.map(subject=>{
      const progress=subjectReadProgress(target,subject),weight=target.subjectWeights?.[subject],key=`${target.id}::${subject}`,isOpen=expanded.has(key);
      if(!progress.chapters.length)return `<details class="subject-progress" data-progress-key="${esc(key)}" ${isOpen?'open':''}><summary><span class="subject-progress-name">${esc(subject)}${weight!=null?`<small>${esc(weight)}%</small>`:''}</span><span class="subject-progress-empty">尚未加入章節</span></summary><div class="subject-chapter-empty">這個考科還沒有章節，請使用「整理範圍＋」加入。</div></details>`;
      const segments=progress.chapters.map(chapter=>{const read=chapterIsRead(chapter),familiarity=Number(chapter.familiarity??3),tone=read?(familiarity>=4?'read-strong':'read-soft'):'unread';return `<span class="chapter-progress-segment ${tone}" title="${esc(chapter.name)}・${read?'已讀完':'未讀完'}"></span>`;}).join('');
      const rows=progress.chapters.map(chapter=>{const read=chapterIsRead(chapter),familiarity=Math.max(1,Math.min(5,Number(chapter.familiarity)||3));return `<div class="subject-chapter-row"><span class="subject-chapter-title">${esc(chapter.name)}</span><label class="chapter-read-label"><input type="checkbox" data-manual-chapter="${esc(chapter.id)}" ${read?'checked':''}><span>已讀完</span></label><label class="chapter-familiarity-label"><span>熟悉度</span><select data-chapter-familiarity="${esc(chapter.id)}" aria-label="${esc(chapter.name)}熟悉度">${[1,2,3,4,5].map(rating=>`<option value="${rating}" ${rating===familiarity?'selected':''}>${rating}</option>`).join('')}</select></label><button class="chapter-delete" type="button" data-action="delete-chapter" data-chapter-id="${esc(chapter.id)}" data-target-id="${esc(target.id)}" aria-label="刪除章節：${esc(chapter.name)}">刪除</button></div>`;}).join('');
      return `<details class="subject-progress" data-progress-key="${esc(key)}" ${isOpen?'open':''}><summary><span class="subject-progress-name">${esc(subject)}${weight!=null?`<small>${esc(weight)}%</small>`:''}</span><span class="subject-progress-count">${progress.read.length} / ${progress.chapters.length} 章・${progress.percent}%</span><span class="chapter-progress-bar" role="progressbar" aria-label="${esc(subject)}已讀章節進度" aria-valuenow="${progress.read.length}" aria-valuemin="0" aria-valuemax="${progress.chapters.length}">${segments}</span><span class="subject-progress-meta">熟悉 ${progress.familiar} 章</span></summary><div class="subject-chapter-list">${rows}</div></details>`;
    }).join('');
  }
  function renderPlan(){
    const start=dateForDay(0),end=dateForDay(6),view=state.planView||'week',month=new Date(new Date().getFullYear(),new Date().getMonth()+(state.monthOffset||0),1);
    $('#plan-range').textContent=view==='month'?`${month.getFullYear()} 年 ${month.getMonth()+1} 月`:`${start.getMonth()+1} 月 ${start.getDate()} 日 - ${end.getMonth()+1} 月 ${end.getDate()} 日`;
    $('[data-action="previous-week"]').setAttribute('aria-label',view==='month'?'上個月':'前一週');
    $('[data-action="next-week"]').setAttribute('aria-label',view==='month'?'下個月':'下一週');
    const filter=$('#goal-filter'),examSubjects=[...new Set(state.targets.flatMap(target=>target.subjects||[]))];if(filter){const selected=filter.value||'all';filter.innerHTML='<option value="all">所有考科</option>'+examSubjects.map(subject=>`<option value="${esc(subject)}">${esc(subject)}</option>`).join('');if([...filter.options].some(o=>o.value===selected))filter.value=selected;}
    const subjectFilter=filter?.value||'all';$$('[data-view]').forEach(b=>b.classList.toggle('selected',b.dataset.view===view));
    const host=$('#plan-calendar');
    const taskChapterName=task=>chapterById(task.chapterId)?.name||task.title;
    if(view==='day'){
      const key=state.selectedDate||todayKey(),items=tasksOn(key,subjectFilter);host.innerHTML=`<section class="day-view"><p class="eyebrow">${weekdays[dayIndex(key)]}・${fullDate(parseKey(key))}</p><h2>當日任務</h2>${items.length?items.map(taskRow).join(''):`<div class="empty-state"><b>${state.availability[dayIndex(key)]?'目前沒有任務':'這是你的休息日'}</b>${state.availability[dayIndex(key)]?'可新增任務或保留彈性時間。':'先好好休息，再繼續下一步。'}</div>`}</section>`;
    }else if(view==='month'){
      const gridStart=weekStart(month),monthDates=Array.from({length:42},(_,i)=>addDays(gridStart,i));
      host.innerHTML=`<div class="calendar-month">${monthDates.map(d=>{const key=keyOf(d),items=tasksOn(key,subjectFilter),inside=d.getMonth()===month.getMonth()&&d.getFullYear()===month.getFullYear(),visible=items.slice(0,3);return `<button class="month-cell ${inside?'':'outside'} ${key===todayKey()?'today':''}" data-date="${key}" data-action="select-date"><span class="month-date-number">${d.getDate()}</span>${visible.map(task=>`<span class="month-task ${task.done?'done':''}"><b>${esc(task.subject)}</b>・${esc(taskChapterName(task))}</span>`).join('')}${items.length>visible.length?`<span class="month-count">另有 ${items.length-visible.length} 項</span>`:''}</button>`;}).join('')}</div>`;
    }else{
      host.innerHTML=`<div class="calendar-grid">${Array.from({length:7},(_,i)=>{const d=dateForDay(i),key=keyOf(d),items=tasksOn(key,subjectFilter),today=key===todayKey();return `<section class="calendar-day"><button class="calendar-day-head ${today?'today':''}" data-date="${key}" data-action="select-date"><b>${weekdays[i]}</b><span>${d.getMonth()+1}/${d.getDate()}${today?'・今天':''}</span></button><div class="calendar-items">${items.length?items.map(t=>`<button class="calendar-task ${subjectColor(t.subject)}" data-action="edit-task" data-id="${esc(t.id)}"><b>${esc(t.subject)}・${esc(taskChapterName(t))}</b><span>${t.minutes} 分鐘${t.done?'・已完成':''}${t.goalIds.length>1?'・共用':''}</span></button>`).join(''):state.availability[i]===0?'<div class="calendar-rest">休息日<br>留給自己一點空白</div>':'<div class="calendar-rest">尚未安排</div>'}</div></section>`;}).join('')}</div>`;
    }
    const weekTasks=state.tasks.filter(t=>Array.from({length:7},(_,i)=>keyOf(dateForDay(i))).includes(t.date)&&(subjectFilter==='all'||t.subject===subjectFilter));
    const mins=weekTasks.reduce((s,t)=>s+t.minutes,0);$('#plan-summary').innerHTML=`<span>本週計畫 <b>${(mins/60).toFixed(mins%60?1:0)} 小時</b>・<b>${weekTasks.length} 項任務</b></span><span>已完成 <b>${weekTasks.filter(t=>t.done).length} 項</b>・計畫版本 <b>${state.planVersion}</b></span>`;
  }
  function renderCheckin(){
    const key=state.selectedDate||todayKey(),date=parseKey(key),items=tasksOn(key);$('#checkin-date-label').textContent=`${weekdays[dayIndex(key)]}・${fullDate(date)}`;const done=items.filter(t=>t.done).length,ratio=items.length?Math.round(done/items.length*100):0;
    $('#checkin-counter').textContent=items.length?`${done} / ${items.length} 項已完成`:'這一天沒有排定任務';$('#checkin-pill').textContent=`${done} / ${items.length} 已完成`;
    $('#checkin-tasks').innerHTML=items.length?items.map(t=>{const c=chapterById(t.chapterId),rating=t.familiarity||c?.familiarity||0;return `<article class="checkin-item" data-checkin-item="${esc(t.id)}"><div class="checkin-top"><button class="task-toggle ${t.done?'done':''}" data-action="toggle-task" data-id="${esc(t.id)}" aria-label="${t.done?'取消完成':'標記完成'}：${esc(t.title)}" aria-pressed="${t.done}">✓</button><div><div class="checkin-title"><span class="subject-dot ${subjectColor(t.subject)}"></span>${esc(t.subject)}・${esc(c?.name||t.title)}</div><div class="checkin-desc">${esc(t.description||t.title)}</div></div><span class="task-duration">${t.minutes} 分鐘</span></div><div class="rating-row"><span>今天的熟悉度</span><div class="stars" role="group" aria-label="熟悉度評分">${[1,2,3,4,5].map(i=>`<button class="star ${i<=rating?'active':''}" data-action="rate-task" data-id="${esc(t.id)}" data-rating="${i}" aria-label="熟悉度 ${i} 分" aria-pressed="${i===rating}">${i}</button>`).join('')}</div></div></article>`;}).join(''):`<div class="empty-state"><b>沒有排定的學習任務</b>${state.availability[dayIndex(key)]===0?'今天是休息日。':'你可以從讀書計畫新增任務。'}</div>`;
    $('#daily-note').value=state.dailyNotes[key]||'';$('#checkin-percent').textContent=`${ratio}%`;$('#checkin-progress').style.width=`${ratio}%`;$('#checkin-progress-caption').innerHTML=`<span>已完成 ${done} 項</span><span>共 ${items.length} 項</span>`;
  }
  function makeReview(){
    const today=todayKey(),endOfWeek=keyOf(addDays(parseKey(today),6));
    const overdue=Planner.buildReviewSuggestions({tasks:state.tasks,chapters:[],availability:state.availability,today}).map(suggestion=>({...suggestion,type:'overdue'}));
    const suggestions=[...overdue],reservations=state.tasks.filter(task=>task.date>=today&&task.date<=endOfWeek).map(task=>({...task}));
    overdue.forEach(suggestion=>{if(suggestion.to&&suggestion.to<=endOfWeek)reservations.push({date:suggestion.to,minutes:suggestion.minutes,id:`review-reservation-${suggestions.length}`});});
    const allocateNextWeek=minutes=>{
      for(let offset=0;offset<7;offset++){
        const date=keyOf(addDays(parseKey(today),offset));
        if(Planner.canFit(date,minutes,reservations,state.availability)){reservations.push({date,minutes,id:`review-reservation-${reservations.length}`});return date;}
      }
      return null;
    };
    const lowChapters=lowFamiliarityReadChapters();
    lowChapters.forEach(chapter=>{
      const scheduled=state.tasks.some(task=>task.chapterId===chapter.id&&!task.done&&task.date>=today&&task.date<=endOfWeek);
      const moved=overdue.some(suggestion=>suggestion.chapterId===chapter.id&&suggestion.to&&suggestion.to<=endOfWeek);
      if(scheduled||moved)return;
      suggestions.push({type:'review',chapterId:chapter.id,title:`${chapter.name}・複習`,subject:chapter.subject,minutes:45,to:allocateNextWeek(45),goalIds:[...(chapter.goalIds||[])],targetNames:(chapter.goalIds||[]).map(id=>targetById(id)).filter(Boolean).map(targetLabel)});
    });
    const progressByTarget=state.targets.map(target=>{
      const expected=expectedProgress(target),subjects=[...new Set(target.subjects||[])].map(subject=>{const progress=subjectReadProgress(target,subject);return {subject,weight:Number(target.subjectWeights?.[subject]||0),actual:progress.ratio,actualPercent:progress.percent,expected,expectedPercent:Math.round(expected*100),completedChapters:progress.read.length,chapters:progress.chapters.length};});
      return {target,actual:targetWeightedProgress(target),expected:Math.round(expected*100),subjects};
    });
    const behindGroups=new Map();
    state.targets.forEach(target=>{
      if(target.examDate<today)return;
      const expected=expectedProgress(target);
      [...new Set(target.subjects||[])].forEach(subject=>{
        const progress=subjectReadProgress(target,subject);
        if(progress.ratio>expected-.1+Number.EPSILON)return;
        const chapter=progress.chapters.find(item=>!chapterIsRead(item)),key=chapter?.id||`no-chapter::${subject}`;
        let group=behindGroups.get(key);
        if(!group){group={type:'behind',chapterId:chapter?.id||null,subject,title:`${subject}・進度補強`,minutes:60,to:null,goalIds:chapter?[...(chapter.goalIds||[])]:[target.id],targetIds:[],targetNames:[]};behindGroups.set(key,group);}
        if(!group.targetIds.includes(target.id)){group.targetIds.push(target.id);group.targetNames.push(targetLabel(target));if(!group.goalIds.includes(target.id))group.goalIds.push(target.id);}
      });
    });
    behindGroups.forEach(suggestion=>{suggestion.to=allocateNextWeek(suggestion.minutes);suggestions.push(suggestion);});
    return {suggestions,progressByTarget,lowChapters,lagging:[...behindGroups.values()]};
  }
  function renderReview(){
    try{
      $('#version-label').textContent=`v${state.planVersion}`;
      const today=todayKey(),weekStartDate=weekStart(parseKey(today)),week=Array.from({length:7},(_,i)=>keyOf(addDays(weekStartDate,i))),items=state.tasks.filter(t=>week.includes(t.date)),done=items.filter(t=>t.done).length,overdue=state.tasks.filter(t=>t.date<today&&!t.done).length,weak=lowFamiliarityReadChapters().length;
      $('#review-stats').innerHTML=`<div class="review-stat"><span>本週已完成</span><b>${done} / ${items.length}</b></div><div class="review-stat"><span>逾期待重新安排</span><b>${overdue} 項</b></div><div class="review-stat"><span>待加強章節 <small>已讀且熟悉度 1–2 分</small></span><b>${weak} 個</b></div>`;
      reviewPlan=makeReview();const changes=reviewPlan.suggestions,counts={overdue:changes.filter(item=>item.type==='overdue').length,review:changes.filter(item=>item.type==='review').length,behind:changes.filter(item=>item.type==='behind').length};
      const callout=$('#review-callout');callout.hidden=!changes.length;callout.innerHTML=changes.length?`<b>建議調整 ${changes.length} 項</b>逾期 ${counts.overdue} 項・複習 ${counts.review} 項・進度落後 ${counts.behind} 項。建議排程會遵守每日可讀時數與休息日。`:'';
      $('#review-refresh-meta').textContent=lastReviewRefresh?`最後計算：${fmtDate(lastReviewRefresh.at,{month:'numeric',day:'numeric'})} ${new Intl.DateTimeFormat('zh-TW',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).format(lastReviewRefresh.at)}・${lastReviewRefresh.changed===null?`共 ${lastReviewRefresh.count} 項建議`:lastReviewRefresh.changed?'建議內容有變化':'建議內容沒有變化'}`:'尚未手動重新計算建議';
      $('#review-changes').innerHTML=changes.length?changes.map(s=>{const isOverdue=s.type==='overdue',from=isOverdue?parseKey(s.from):null,to=s.to?parseKey(s.to):null,typeLabel=isOverdue?'逾期':s.type==='review'?'複習':'落後',context=(s.targetNames||[]).length?`${s.targetNames.map(esc).join('、')}・`:'';return `<div class="change-row"><div><div class="change-label"><span class="suggestion-kind ${s.type}">${typeLabel}</span>${isOverdue?'目前安排':'規則建議'}</div><div class="change-title">${context}${esc(s.subject)}・${esc(s.title)}</div><div class="change-meta">${from?`${fmtDate(from,{weekday:'short',month:'numeric',day:'numeric'})}・${s.minutes} 分鐘`:`新增任務・${s.minutes} 分鐘`}</div></div><div class="change-arrow">→</div><div><div class="change-label">建議安排</div><div class="change-title">${to?`${fmtDate(to,{weekday:'short',month:'numeric',day:'numeric'})}・${esc(s.title)}`:'未來 7 天沒有可用時段'}</div><div class="change-meta">${to?`${s.minutes} 分鐘・符合可讀時數`:'可調高時數或手動安排'}</div></div></div>`;}).join(''):reviewPlan.progressByTarget.length?`<div class="review-normal"><b>目前進度正常</b><p>各校實際與應有進度如下：</p>${reviewPlan.progressByTarget.map(item=>`<div class="school-progress-compare"><span>${esc(targetLabel(item.target))}</span><b>實際 ${item.actual}% <i>/</i> 應有 ${item.expected}%</b></div>`).join('')}<small class="progress-estimate-note">依開始規劃日至考試日平均推算</small></div>`:'<div class="empty-state"><b>尚未新增報考學校</b>新增學校並設定考科後，才能計算進度建議。</div>';
      const reasonsCard=$('#review-reasons-card'),ignoreButton=$('[data-action="ignore-review"]'),acceptButton=$('[data-action="accept-review"]');if(reasonsCard)reasonsCard.hidden=!changes.length;if(ignoreButton)ignoreButton.disabled=!changes.length;if(acceptButton)acceptButton.disabled=!changes.length;
      const reasons=[];if(overdue)reasons.push(['補回逾期未完成任務',`${overdue} 項任務已過安排日期且尚未完成，會優先重排到後續可讀時段。`]);if(weak)reasons.push(['安排已讀低熟悉度章節複習',`${weak} 個已讀章節的熟悉度為 1–2 分，將建議 45 分鐘複習。`]);if(reviewPlan.lagging.length)reasons.push(['補足進度落後考科',`${reviewPlan.lagging.length} 個考科低於依考期計算的應有進度 10 個百分點以上。`]);reasons.push(['遵守可讀時間', '建議時段遵守每日可讀上限與休息日。']);$('#review-reasons').innerHTML=reasons.map(r=>`<div class="reason-item"><b>${r[0]}</b><p>${r[1]}</p></div>`).join('');
    }catch(error){
      console.error('GradPath weekly review rendering failed',error);
      const callout=$('#review-callout'),changes=$('#review-changes'),reasons=$('#review-reasons');
      if(callout){callout.hidden=false;callout.innerHTML='<b>建議計算失敗</b>週回顧建議暫時無法顯示。';}
      if(changes)changes.innerHTML='';
      if(reasons)reasons.innerHTML='';
    }
  }
  function weeklySummaryPayload(){
    const today=parseKey(todayKey()),start=weekStart(today),weekDates=Array.from({length:7},(_,index)=>keyOf(addDays(start,index))),weekTasks=state.tasks.filter(task=>weekDates.includes(task.date)),review=makeReview();
    return {
      week:{completedTasks:weekTasks.filter(task=>task.done).length,totalTasks:weekTasks.length},
      subjectProgress:review.progressByTarget.flatMap(item=>item.subjects.map(subject=>({school:targetLabel(item.target),subject:subject.subject,weight:subject.weight,completedChapters:subject.completedChapters,totalChapters:subject.chapters,actualPercent:subject.actualPercent,expectedPercent:subject.expectedPercent}))),
      lowFamiliarityChapters:review.lowChapters.map(chapter=>({subject:chapter.subject,name:chapter.name,familiarity:Number(chapter.familiarity),schools:(chapter.goalIds||[]).map(id=>targetById(id)).filter(Boolean).map(targetLabel)})),
      laggingSubjects:review.progressByTarget.flatMap(item=>item.subjects.filter(subject=>item.target.examDate>=todayKey()&&subject.actual<=subject.expected-.1+Number.EPSILON).map(subject=>({school:targetLabel(item.target),subject:subject.subject,actualPercent:subject.actualPercent,expectedPercent:subject.expectedPercent})))
    };
  }
  async function generateWeeklySummary(){
    const button=$('[data-action="weekly-summary"]'),host=$('#weekly-summary-result');if(!button||button.disabled||!host)return;
    const label=button.textContent;button.disabled=true;button.textContent='正在產生…';host.hidden=false;host.textContent='正在根據本週資料整理總結…';
    let timeoutId;
    try{
      const result=await Promise.race([window.GradPathAI.summarizeWeek(weeklySummaryPayload()),new Promise((_,reject)=>{timeoutId=setTimeout(()=>reject(new Error('AI_TIMEOUT')),15000);})]);
      const summary=String(result?.summary||'').trim(),tips=Array.isArray(result?.suggestions)?result.suggestions.map(value=>String(value||'').trim()).filter(Boolean):[];
      if(!summary||[...summary].length>100||tips.length<2||tips.length>3)throw new Error('AI_WEEKLY_SUMMARY_INVALID');
      host.innerHTML=`<div class="weekly-summary-copy"><p>${esc(summary)}</p><b>下週建議</b><ul>${tips.map(tip=>`<li>${esc(tip)}</li>`).join('')}</ul></div>`;
    }catch(error){console.warn('GradPath weekly summary failed',error);host.hidden=true;host.textContent='';toast('AI 暫時無法使用');}
    finally{clearTimeout(timeoutId);button.disabled=false;button.textContent=label;}
  }
  function renderSettings(){
    const host=$('#availability-fields');host.innerHTML=weekdays.map((name,i)=>`<div class="availability-item"><label for="hours-${i}">${name.replace('星期','')}</label><input id="hours-${i}" type="number" min="0" max="12" step="0.5" value="${Number(state.availability[i]||0)}" aria-label="${name}可讀時數"></div>`).join('');
    $('#weekly-cap').textContent=`${state.availability.reduce((a,b)=>a+Number(b||0),0)} 小時`;
  }

  function openTargetDialog(targetId=null){
    const target=targetById(targetId);parsedChapters=[];parsedSource='basic';parsedScopeText=null;
    const subjectText=target?(target.subjects||[]).map(subject=>`${subject}, ${Number(target.subjectWeights?.[subject]||0)}`).join('\n'):'資料庫系統, 40\n統計學, 35\n管理資訊系統, 25';
    const presets=Array.isArray(window.GRADPATH_SCHOOLS)?window.GRADPATH_SCHOOLS:[];
    const presetValue=preset=>`${preset.school}｜${preset.department}`;
    const schoolOptions=presets.map(preset=>{const value=presetValue(preset),added=TargetUtils.isDuplicateTarget(state.targets,preset.school,preset.department),marker=added?'（已加入）':'';return `<option value="${esc(value)}"${marker?` label="${marker}"`:''}>${esc(`${value}${marker}`)}</option>`;}).join('');
    const targetFields=target?'':`<div class="form-field"><label for="target-school">學校</label><input id="target-school" name="school" list="school-presets" required autocomplete="off" placeholder="輸入或選擇學校與系所"><datalist id="school-presets">${schoolOptions}</datalist><p class="form-hint">可直接輸入學校，或從清單選擇「學校｜系所」。</p></div><div class="form-field"><label for="target-department">校系</label><input id="target-department" name="department" required value="資訊管理學系"></div><div class="form-field"><label for="target-exam">考試日期 <span id="school-estimated-badge" class="school-estimate-badge" hidden>預估</span></label><input id="target-exam" name="examDate" required type="date" min="${todayKey()}"></div><div id="school-preset-info" class="school-data-info" hidden></div>`;
    showDialog(`<h2 class="dialog-title">${target?'整理考試範圍':'新增報考學校'}</h2><p class="dialog-description">${target?'貼上該校章節範圍，也可編輯考科與配分；確認後才會儲存變更。':'直接輸入學校名稱，不必先選頂大或中字輩分類。相同章節可經確認後共用。'}</p><form id="target-form" data-kind="target" data-id="${esc(targetId||'')}"><div class="form-grid">${targetFields}<div class="form-field full"><label for="target-subjects">考科與配分（每行「科目名稱, 配分百分比」，合計 100）</label><textarea id="target-subjects" name="subjects" required placeholder="資料庫系統, 40\n統計學, 35\n管理資訊系統, 25">${esc(subjectText)}</textarea><p class="form-hint">可直接修改考科名稱與配分，新增科目請另起一行；配分總和須為 100%。</p></div><div class="form-field full"><label for="scope-text">考試範圍</label><textarea id="scope-text" name="scope" placeholder="每行輸入一個章節，也可在行首指定科目\n例如：資料庫系統：資料庫正規化與函數相依\n統計學: 抽樣分配與估計"></textarea>${target?'<button class="button compact" type="button" data-action="add-common-chapters">帶入常見章節</button>':''}</div></div><div id="parse-preview"></div><div class="dialog-actions"><button class="button" type="button" data-action="parse-scope">✦ 整理範圍</button><button class="button primary" type="submit">${target?'儲存考科並加入章節':'新增學校'}</button></div></form>`);
    $('#scope-text').addEventListener('input',event=>{if(event.target.value!==parsedScopeText){parsedChapters=[];parsedScopeText=null;renderParsedPreview();}});
    if(scopeParsing){scopeParseButton=$('[data-action="parse-scope"]');scopeParseButton.disabled=true;scopeParseButton.textContent='AI 整理中…';}
    if(!target){
      const schoolField=$('#target-school'),departmentField=$('#target-department'),examField=$('#target-exam'),weightsField=$('#target-subjects');
      schoolField.addEventListener('input',()=>{
        const preset=presets.find(item=>presetValue(item)===schoolField.value.trim());
        const badge=$('#school-estimated-badge'),info=$('#school-preset-info'),meta=window.GRADPATH_SCHOOLS_META||{};
        if(!preset){badge.hidden=true;info.hidden=true;info.innerHTML='';return;}
        departmentField.value=preset.department;
        examField.value=preset.examDate;
        weightsField.value=Object.entries(preset.weights||{}).map(([subject,weight])=>`${subject}, ${weight}`).join('\n');
        const estimated=preset.estimated===true||(preset.estimated==null&&meta.estimated===true);
        badge.hidden=!estimated;
        info.hidden=!estimated;
        if(estimated){
          info.innerHTML=`<p><b>招生資訊提醒</b> ${esc(meta.notice||'')}</p><p>${esc(preset.note||'')}</p>${preset.source?`<a href="${esc(preset.source)}" target="_blank" rel="noopener noreferrer">查看招生資訊</a>`:''}`;
        }else info.innerHTML='';
        fillPresetScope(Object.keys(preset.weights||{}));
      });
    }
  }
  function parseSubjectLines(text){
    return text.split(/[\n\r]+/).map(line=>line.trim()).filter(Boolean).map(line=>{const parts=line.split(/[,，:：\t]/).map(x=>x.trim()).filter(Boolean);const score=Number(parts[parts.length-1]);const name=Number.isFinite(score)?parts.slice(0,-1).join(' '):parts.join(' ');return {name,weight:Number.isFinite(score)?score:0};}).filter(x=>x.name);
  }
  function cleanChapterName(value){
    return String(value||'').replace(/^\s*(?:[-*•]\s*|第\s*\d+\s*[章節]\s*|(?:第\s*)?(?:\d+(?:\.\d+)*|[一二三四五六七八九十]+)\s*(?:章|節|單元|、|[.)．:：\-]|\s+))/,'').replace(/\s+/g,' ').trim();
  }
  const chapterNameKey=value=>String(value||'').normalize('NFKC').replace(/\s+/g,' ').trim().toLocaleLowerCase();
  function normalizeScopeChapters(chapters,subjects){
    if(!Array.isArray(chapters))throw new Error('Invalid Gemini chapters');
    const knownSubjects=[...new Set(subjects.map(subject=>String(subject).trim()).filter(Boolean))];
    const firstSubject=knownSubjects[0]||'未分類';
    const normalized=chapters.map(chapter=>{
      const requestedSubject=String(chapter?.subject||'').trim();
      const subject=knownSubjects.includes(requestedSubject)?requestedSubject:firstSubject;
      const name=cleanChapterName(chapter?.name);
      return {subject,name,selected:true};
    }).filter(chapter=>chapter.name.length>1);
    const unique=[...new Map(normalized.map(chapter=>[`${chapter.subject}\u0000${chapter.name.normalize('NFKC').replace(/\s+/g,' ').toLocaleLowerCase()}`,chapter])).values()];
    return unique.slice(0,80);
  }
  function parseScope(text,subjects){
    const knownSubjects=[...new Set(subjects.map(subject=>subject.trim()).filter(Boolean))];
    const lines=text.split(/[\n\r]+/).flatMap(line=>{
      const trimmed=line.trim();if(!trimmed)return [];
      const explicitSubject=knownSubjects.find(subject=>trimmed.startsWith(`${subject}:`)||trimmed.startsWith(`${subject}：`));
      return explicitSubject?[trimmed]:trimmed.split(/[,，;；、]+/).map(part=>part.trim()).filter(Boolean);
    }).map(line=>{
      const explicitSubject=knownSubjects.find(subject=>line.startsWith(`${subject}:`)||line.startsWith(`${subject}：`));
      const name=cleanChapterName(explicitSubject?line.slice(explicitSubject.length+1):line);
      const inferred=knownSubjects.slice().sort((a,b)=>b.length-a.length).find(subject=>name.toLocaleLowerCase().includes(subject.toLocaleLowerCase()));
      return {name,subject:explicitSubject||inferred||knownSubjects[0]||'未分類',selected:true};
    }).filter(chapter=>chapter.name.length>1);
    const unique=[...new Map(lines.map(chapter=>[`${chapter.subject}\u0000${chapterNameKey(chapter.name)}`,chapter])).values()];
    return unique.slice(0,80);
  }
  function commonChapterLines(subjects){
    const library=window.GRADPATH_SUBJECT_CHAPTERS||{},seen=new Set(),lines=[];
    subjects.forEach(subject=>(Array.isArray(library[subject])?library[subject]:[]).forEach(name=>{
      const key=`${subject}\u0000${chapterNameKey(name)}`;if(seen.has(key)||!String(name||'').trim())return;
      seen.add(key);lines.push(`${subject}：${String(name).trim()}`);
    }));
    return lines;
  }
  function showLocalScopePreview(text,subjects){
    parsedChapters=parseScope(text,subjects);parsedSource='basic';parsedScopeText=text;renderParsedPreview();
  }
  function fillPresetScope(subjects){
    const scopeField=$('#scope-text'),text=commonChapterLines(subjects).join('\n');if(!scopeField)return;
    scopeField.value=text;showLocalScopePreview(text,subjects);
    if(text)toast('章節為常見考試範圍，建議對照講義調整');
  }
  function addCommonChaptersToScope(){
    const form=$('#target-form'),target=targetById(form?.dataset.id),scopeField=$('#scope-text');if(!target||!scopeField)return;
    const subjects=parseSubjectLines(String($('#target-subjects')?.value||'')).map(row=>row.name),existingForTarget=new Set(state.chapters.filter(chapter=>(chapter.goalIds||[]).includes(target.id)).map(chapter=>`${chapter.subject}\u0000${chapterNameKey(chapter.name)}`)),current=parseScope(scopeField.value,subjects),currentKeys=new Set(current.map(chapter=>`${chapter.subject}\u0000${chapterNameKey(chapter.name)}`));
    const additions=commonChapterLines(subjects).filter(line=>{
      const chapter=parseScope(line,subjects)[0];if(!chapter)return false;
      const key=`${chapter.subject}\u0000${chapterNameKey(chapter.name)}`;
      return !existingForTarget.has(key)&&!currentKeys.has(key);
    });
    scopeField.value=[scopeField.value.trimEnd(),...additions].filter(Boolean).join('\n');
    showLocalScopePreview(scopeField.value,subjects);toast('章節為常見考試範圍，建議對照講義調整');
  }
  function renderParsedPreview(){
    const host=$('#parse-preview');if(!host)return;if(!parsedChapters.length){host.innerHTML='';return;}
    const subjects=[...new Set(parseSubjectLines(String($('#target-subjects')?.value||'')).map(x=>x.name))];
    const resultLabel=parsedSource==='gemini'?'Gemini 整理結果，請確認':'基本整理結果';
    host.innerHTML=`<div class="form-hint">${resultLabel}・確認後才會納入計畫。請核對章節所屬科目；可能共用的章節仍須由你確認。</div><div class="chapter-preview">${parsedChapters.map((c,i)=>{const match=state.chapters.find(x=>x.subject===c.subject&&chapterNameKey(x.name)===chapterNameKey(c.name));return `<div class="chapter-row"><label class="chapter-name"><input type="checkbox" data-chapter-index="${i}" ${c.selected?'checked':''}><span>${esc(c.name)}</span></label><select class="parse-subject-select" data-chapter-subject="${i}" aria-label="${esc(c.name)} 所屬科目">${subjects.map(s=>`<option ${s===c.subject?'selected':''}>${esc(s)}</option>`).join('')}</select><small>${match?'可能共用':''}</small></div>`;}).join('')}</div>`;
  }
  function submitTarget(form){
    if(scopeParsing){toast('AI 正在整理，請等預覽完成後再儲存');return;}
    const fd=new FormData(form),targetId=form.dataset.id,target=targetById(targetId);
    const schoolValue=String(fd.get('school')||'').trim(),preset=Array.isArray(window.GRADPATH_SCHOOLS)?window.GRADPATH_SCHOOLS.find(item=>`${item.school}｜${item.department}`===schoolValue):null,school=preset?.school||schoolValue,department=String(fd.get('department')||'').trim();
    if(!target&&TargetUtils.isDuplicateTarget(state.targets,school,department)){toast('這個校系已在你的報考清單中');return;}
    const subjectRows=parseSubjectLines(String(fd.get('subjects')||'')),total=subjectRows.reduce((sum,row)=>sum+row.weight,0),uniqueSubjects=new Set(subjectRows.map(row=>row.name));
    if(!subjectRows.length||uniqueSubjects.size!==subjectRows.length||subjectRows.some(row=>row.weight<=0)||total!==100){toast('請填寫不重複的考科，每科配分須大於 0 且合計 100%');return;}
    if(!target&&!school){toast('請輸入學校名稱');return;}
    const scopeText=String(fd.get('scope')||'');
    if(scopeText.trim()&&parsedScopeText!==scopeText){parseScopeFromDialog(true);return;}
    const subjects=subjectRows.map(row=>row.name),subjectWeights=Object.fromEntries(subjectRows.map(row=>[row.name,row.weight]));
    const selectedChapterCount=parsedChapters.filter(ch=>ch.selected).length;
    const noChaptersConfirmed=Boolean(target)||Boolean(scopeText.trim()&&parsedScopeText===scopeText);
    let goal=target;
    if(target){target.subjects=subjects;target.subjectWeights=subjectWeights;}
    else{goal={id:`goal-${Date.now()}`,name:school,school,department,examDate:String(fd.get('examDate')),subjects,subjectWeights,color:state.targets.length%2?'teal':'blue'};state.targets.push(goal);}
    if(parsedChapters.length){parsedChapters.forEach(ch=>{if(!ch.selected)return;let existing=state.chapters.find(c=>c.subject===ch.subject&&chapterNameKey(c.name)===chapterNameKey(ch.name));if(existing){if(!existing.goalIds.includes(goal.id))existing.goalIds.push(goal.id);}else state.chapters.push({id:`chapter-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,subject:ch.subject,name:ch.name,familiarity:0,goalIds:[goal.id],priority:2});});}
    save();closeDialog();render();toast(noChaptersConfirmed&&!selectedChapterCount?'考科已儲存，尚未加入章節':target?'考科與考試範圍已儲存':'考試目標已建立');if(!state.tasks.length&&state.chapters.length)go('plan');
  }
  function openTaskDialog(taskId=null){
    if(!state.targets.length){toast('請先新增報考學校');go('targets');return;}
    const existing=state.tasks.find(t=>t.id===taskId),existingChapter=chapterById(existing?.chapterId);
    const subjectMap=new Map();
    state.targets.forEach(target=>(target.subjects||[]).forEach(subject=>{if(!subjectMap.has(subject))subjectMap.set(subject,new Set());subjectMap.get(subject).add(target.id);}));
    if(existingChapter&&!subjectMap.has(existingChapter.subject))subjectMap.set(existingChapter.subject,new Set(existingChapter.goalIds||[]));
    if(!subjectMap.size){toast('請先為報考學校設定考科');return;}
    const selectedSubject=existingChapter?.subject||subjectMap.keys().next().value||'';
    const subjectOptions=[...subjectMap.keys()].map(subject=>`<option value="${esc(subject)}" ${subject===selectedSubject?'selected':''}>${esc(subject)}</option>`).join('');
    const today=todayKey(),date=existing?.date||(state.selectedDate>=today?state.selectedDate:today),dateMin=existing?.date<today?existing.date:today;
    showDialog(`<h2 class="dialog-title">${existing?'編輯任務':'新增讀書任務'}</h2><p class="dialog-description">任務時數不得超過該日可讀時間；已完成任務的回報紀錄會保留。</p><form id="task-form" data-kind="task" data-id="${esc(taskId||'')}"><div class="form-grid"><div class="form-field full"><label for="task-subject">考科</label><select id="task-subject" name="subject" required>${subjectOptions}</select></div><div class="form-field full"><label for="task-chapter">章節</label><select id="task-chapter" name="chapterId" required></select></div><div class="form-field full"><label for="task-title">任務內容</label><input id="task-title" name="title" required value="${esc(existing?.title||'') }" placeholder="例如：觀念複習與 15 題練習"></div><div class="form-field"><label for="task-date">日期</label><input id="task-date" name="date" type="date" min="${dateMin}" required value="${date}"></div><div class="form-field"><label for="task-minutes">預估時數（分鐘）</label><input id="task-minutes" name="minutes" type="number" min="15" max="720" step="15" required value="${existing?.minutes||60}"></div><div class="form-field full"><label for="task-description">任務說明（選填）</label><textarea id="task-description" name="description">${esc(existing?.description||'')}</textarea></div></div><p id="task-feedback" class="task-feedback" role="alert" hidden></p><div class="dialog-actions"><button class="button primary" type="submit">${existing?'儲存變更':'儲存任務'}</button></div></form>`);
    const form=$('#task-form'),feedback=$('#task-feedback');renderTaskChapterOptions(form,existingChapter?.id);
    const dateField=$('#task-date');dateField.addEventListener('change',()=>{if(dateField.value&&dateField.value<todayKey()&&(!existing||dateField.value!==existing.date))toast('不能把任務排在過去的日期');});
    form.addEventListener('invalid',event=>{if(event.target===dateField&&dateField.value&&dateField.value<todayKey()&&(!existing||dateField.value!==existing.date))toast('不能把任務排在過去的日期');},true);
    form.addEventListener('input',()=>{feedback.hidden=true;feedback.textContent='';});form.addEventListener('change',()=>{feedback.hidden=true;feedback.textContent='';});
  }
  function renderTaskChapterOptions(form,preferredId=''){
    const subject=String($('#task-subject',form)?.value||''),select=$('#task-chapter',form);if(!select)return;
    const chapters=state.chapters.filter(chapter=>chapter.subject===subject&&chapter.name!=='綜合複習');
    const options=chapters.map(chapter=>`<option value="${esc(chapter.id)}">${esc(chapter.name)}</option>`).join('')+'<option value="__comprehensive__">整科綜合複習</option>';
    select.innerHTML=options;
    if(preferredId&&chapters.some(chapter=>chapter.id===preferredId))select.value=preferredId;
    else if(preferredId&&state.chapters.some(chapter=>chapter.id===preferredId&&chapter.subject===subject&&chapter.name==='綜合複習'))select.value='__comprehensive__';
    else if(!chapters.length)select.value='__comprehensive__';
    else select.value=chapters[0].id;
  }
  function comprehensiveChapter(subject,create=false){
    const goalIds=state.targets.filter(target=>(target.subjects||[]).includes(subject)).map(target=>target.id);
    let chapter=state.chapters.find(item=>item.subject===subject&&item.name==='綜合複習');
    if(!chapter&&create){chapter={id:`chapter-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,subject,name:'綜合複習',familiarity:0,goalIds,priority:2};state.chapters.push(chapter);}
    if(chapter)chapter.goalIds=[...new Set([...(chapter.goalIds||[]),...goalIds])];
    return chapter||null;
  }
  function showTaskError(form,message){const feedback=$('#task-feedback',form);if(feedback){feedback.textContent=message;feedback.hidden=false;}toast(message);}
  function saveTask(form){
    const fd=new FormData(form),subject=String(fd.get('subject')||''),chapterChoice=String(fd.get('chapterId')||''),isComprehensive=chapterChoice==='__comprehensive__',chapter=chapterById(chapterChoice),date=String(fd.get('date')),minutes=Number(fd.get('minutes')),id=form.dataset.id;
    const existing=state.tasks.find(t=>t.id===id),scheduleChanged=!existing||date!==existing.date||minutes!==existing.minutes;
    if(date<todayKey()&&(!existing||date!==existing.date)){showTaskError(form,'不能把任務排在過去的日期');return;}
    const subjectTargets=state.targets.filter(target=>(target.subjects||[]).includes(subject));
    if(!subject){showTaskError(form,'請先選擇考科。');return;}
    if(isComprehensive&&!subjectTargets.length){showTaskError(form,'這個考科目前沒有報考學校。');return;}
    if(!isComprehensive&&(!chapter||chapter.subject!==subject)){showTaskError(form,'請選擇此考科的章節。');return;}
    if(scheduleChanged&&state.availability[dayIndex(date)]<=0){showTaskError(form,'這一天設為休息日。若要更動排程，請先到時間與偏好調整時數，或選擇其他日期。');return;}
    if(scheduleChanged&&!Planner.canFit(date,minutes,state.tasks,state.availability,id)){showTaskError(form,'這一天的可讀時數不足以容納此任務。請縮短任務時間或改選其他日期。');return;}
    const previous=existing?{...existing,goalIds:[...existing.goalIds]}:null,finalChapter=isComprehensive?comprehensiveChapter(subject,true):chapter,task={id:id||`task-${Date.now()}`,chapterId:finalChapter.id,subject:finalChapter.subject,title:String(fd.get('title')).trim(),description:String(fd.get('description')||'').trim(),date,minutes,goalIds:[...finalChapter.goalIds],done:existing?.done||false,familiarity:existing?.familiarity||finalChapter.familiarity,completedAt:existing?.completedAt||null,kind:'manual'};
    if(existing)Object.assign(existing,task);else state.tasks.push(task);state.selectedDate=date;
    try{save();}catch(error){if(existing)Object.assign(existing,previous);else state.tasks=state.tasks.filter(t=>t.id!==task.id);showTaskError(form,'瀏覽器沒有成功保存資料。請確認此瀏覽器允許 GradPath 儲存資料後重試。');return;}
    closeDialog();render();toast(existing?'任務已更新':'新任務已加入計畫');
  }
  function deleteTarget(id){const target=targetById(id);if(!target)return;if(!confirm(`確定移除「${targetLabel(target)}」？只屬於這所學校的章節與未完成任務會一併刪除，共用章節會保留。`))return;const wasDetail=currentScreen==='school'&&currentSchoolId===id;state.targets=state.targets.filter(t=>t.id!==id);cleanOrphanStudyData(`移除學校：${targetLabel(target)}`);save();if(wasDetail){history.replaceState(null,'','#targets');applyLocationRoute(false);}else render();toast('學校已移除');}
  function deleteChapterFromTarget(chapterId,targetId){
    const chapter=chapterById(chapterId),target=targetById(targetId);if(!chapter||!target||!(chapter.goalIds||[]).includes(targetId))return;
    const shared=(chapter.goalIds||[]).length>1,action=shared?'只會從這所學校移除章節關聯，共用學校與任務會保留。':'會刪除章節及其未完成任務，已完成任務會保留在歷史紀錄。';
    if(!confirm(`確定從「${targetLabel(target)}」刪除「${chapter.name}」？${action}`))return;
    if(shared){
      chapter.goalIds=chapter.goalIds.filter(id=>id!==targetId);
      const syncTaskGoals=task=>{if(task.chapterId!==chapterId)return;const next=(task.goalIds||[]).filter(id=>id!==targetId);task.goalIds=next.length?next:[...chapter.goalIds];};
      state.tasks.forEach(syncTaskGoals);state.history.forEach(entry=>(entry.tasks||[]).forEach(syncTaskGoals));
    }else{
      chapter.goalIds=[];cleanOrphanStudyData(`刪除章節：${chapter.name}`);
    }
    save();render();toast(shared?'已從此校移除章節關聯':'章節已刪除');
  }
  function toggleTask(id){const task=state.tasks.find(t=>t.id===id);if(!task)return;task.done=!task.done;task.completedAt=task.done?todayKey():null;save();render();toast(task.done?'已標記完成':'已取消完成狀態');}
  function rateTask(id,rating){const task=state.tasks.find(t=>t.id===id);if(!task)return;task.familiarity=Number(rating);const chapter=chapterById(task.chapterId);if(chapter)chapter.familiarity=Number(rating);save();renderOverview();renderTargets();renderCheckin();}
  function toggleManualChapter(chapterId,checked,rating){
    const chapter=chapterById(chapterId);if(!chapter)return;
    chapter.manualDone=Boolean(checked);chapter.doneAt=checked?todayKey():null;
    if(checked)chapter.familiarity=Math.max(1,Math.min(5,Number(rating)||3));
    save();renderOverview();renderTargets();renderSchoolDetail();
    toast(!checked&&chapterHasCompletedTask(chapter)?'任務仍標記完成，因此此章節仍計入已讀':'章節已讀狀態已更新');
  }
  function updateChapterFamiliarity(chapterId,rating){
    const chapter=chapterById(chapterId);if(!chapter)return;
    chapter.familiarity=Math.max(1,Math.min(5,Number(rating)||3));save();renderOverview();renderTargets();renderSchoolDetail();
  }
  function generatePlan(){
    if(!state.chapters.length){toast('請先新增學校並確認考試範圍');go('targets');return;}
    const start=parseKey(todayKey()),end=addDays(start,13),startKey=keyOf(start),endKey=keyOf(end);
    const replaceable=state.tasks.filter(t=>t.kind==='generated'&&!t.done&&t.date>=startKey&&t.date<=endKey);
    const retained=state.tasks.filter(t=>!replaceable.includes(t));
    const result=Planner.generateTasks({chapters:state.chapters,targets:state.targets,availability:state.availability,tasks:retained,startDate:startKey,today:todayKey(),days:14,minutes:60});
    if(result.tasks.length){state.history.push({version:state.planVersion,createdAt:new Date().toISOString(),tasks:state.tasks.map(t=>({...t,goalIds:[...t.goalIds]}))});state.tasks=[...retained,...result.tasks];state.planVersion++;save();render();toast(`已重新安排 ${result.tasks.length} 項任務${result.skipped?`，${result.skipped} 個章節尚無可用時段`:''}`);return;}
    const readGenerated=replaceable.filter(task=>{const chapter=chapterById(task.chapterId);return chapter&&chapterIsRead(chapter);});
    if(readGenerated.length){
      const snapshot=state.tasks.map(task=>({...task,goalIds:[...(task.goalIds||[])]})),dropIds=new Set();let changed=false;
      readGenerated.forEach(task=>{const chapter=chapterById(task.chapterId),familiarity=Number(chapter.familiarity??3);if(familiarity>=1&&familiarity<=2){const description=`章節「${chapter.name}」已讀完，熟悉度 ${familiarity} 分；安排複習並檢查仍不熟悉的部分。`;if(task.title!=='複習'||task.description!==description)changed=true;task.title='複習';task.description=description;}else{dropIds.add(task.id);changed=true;}});
      if(changed){state.history.push({version:state.planVersion,createdAt:new Date().toISOString(),tasks:snapshot});state.tasks=state.tasks.filter(task=>!dropIds.has(task.id));state.planVersion++;save();render();toast('已更新計畫：已讀章節改為複習或不再排入首輪');return;}
    }
    const needsSchedule=state.chapters.some(chapter=>!chapterIsRead(chapter)||(Number(chapter.familiarity??3)>=1&&Number(chapter.familiarity??3)<=2));
    toast(!needsSchedule?'已讀完章節目前沒有需要安排的任務。':`目前兩週內沒有可新增的時段${result.skipped?`，${result.skipped} 個章節待安排`:''}。請調高可讀時數，或檢查現有任務。`);
  }
  function refreshReview(){
    const signature=list=>JSON.stringify(list.map(s=>[s.type,s.taskId||'',s.chapterId||'',s.from||'',s.to||'',Number(s.minutes||0),s.title||'',(s.targetIds||[]).join(',')]));
    const previousSignature=lastReviewRefresh?.signature,next=makeReview(),nextSignature=signature(next.suggestions);
    const changed=previousSignature===undefined?null:previousSignature!==nextSignature;
    reviewPlan=next;lastReviewRefresh={at:new Date(),signature:nextSignature,changed,count:next.suggestions.length};renderReview();
    toast(changed===null?`已重新計算，共 ${next.suggestions.length} 項建議`:changed?'已重新計算，建議內容有變化':'已重新計算，建議內容沒有變化');
  }
  function applyReview(){
    const proposals=reviewPlan||makeReview();let changed=0;const snapshot=state.tasks.map(t=>({...t,goalIds:[...t.goalIds]}));
    proposals.suggestions.forEach(s=>{if(!s.to)return;if(s.type==='overdue'){const task=state.tasks.find(item=>item.id===s.taskId);if(task&&!task.done){task.date=s.to;changed++;}return;}let chapter=chapterById(s.chapterId);if(!chapter)chapter=comprehensiveChapter(s.subject,true);if(!chapter)return;const isReview=s.type==='review';state.tasks.push({id:`review-${Date.now()}-${changed}`,chapterId:chapter.id,subject:s.subject,title:s.title,description:isReview?'已讀章節熟悉度較低，安排 45 分鐘複習。':'依考期與目前章節進度，安排一項進度補強任務。',date:s.to,minutes:s.minutes,goalIds:[...(s.goalIds?.length?s.goalIds:chapter.goalIds)],done:false,familiarity:chapter.familiarity??null,completedAt:null,kind:isReview?'reinforcement':'review'});changed++;});
    if(changed){state.history.push({version:state.planVersion,createdAt:new Date().toISOString(),tasks:snapshot});state.planVersion++;save();render();toast('已採用整份調整，並建立新版本');}else toast('目前沒有可自動安排的建議，原計畫已保留');
  }
  function openHistoryDialog(){
    const entries=[...state.history].map((h,index)=>({h,index})).reverse();
    const list=entries.length?entries.map(({h,index})=>`<div class="history-row"><div><b>計畫版本 v${h.version}</b><span>${fmtDate(new Date(h.createdAt),{year:'numeric',month:'short',day:'numeric'})}・${h.tasks.length} 項任務</span></div><button class="button compact" data-action="restore-version" data-index="${index}">回復此版本</button></div>`).join(''):'<div class="empty-state"><b>尚無舊版本</b>採用每週調整建議後，這裡會保留原計畫供你查看及回復。</div>';
    const archived=state.archivedTasks.length?`<section class="archived-task-history"><h3>已封存完成任務</h3>${[...state.archivedTasks].reverse().map(task=>`<div class="history-row"><div><b>${esc(task.subject)}・${esc(task.chapterName||task.title)}</b><span>${esc(task.title)}・${esc(task.archivedReason||'已從計畫移除')}</span></div><span class="pill">已完成</span></div>`).join('')}</section>`:'';
    showDialog(`<h2 class="dialog-title">計畫版本紀錄</h2><p class="dialog-description">目前版本 v${state.planVersion}。回復舊版本會保留已完成任務與回報，並新增一個版本紀錄。</p><div class="history-row current"><div><b>目前計畫 v${state.planVersion}</b><span>${state.tasks.length} 項任務</span></div><span class="pill">使用中</span></div>${list}${archived}<div class="dialog-actions"><button class="button" data-action="close-dialog">關閉</button></div>`);
  }
  function restoreVersion(index){
    const entry=state.history[index];if(!entry)return;if(!confirm(`回復計畫版本 v${entry.version}？已完成的任務和回報會保留，並建立一個新版本。`))return;
    const before=state.tasks.map(t=>({...t,goalIds:[...t.goalIds]}));const currentById=new Map(state.tasks.map(t=>[t.id,t]));const archivedIds=new Set(state.archivedTasks.map(task=>task.id));const restored=entry.tasks.filter(old=>chapterById(old.chapterId)&&!archivedIds.has(old.id)).map(old=>{const current=currentById.get(old.id);return current?.done?current:({...old,goalIds:[...old.goalIds]});});
    const restoredIds=new Set(restored.map(t=>t.id));state.tasks.filter(t=>t.done&&!restoredIds.has(t.id)).forEach(t=>restored.push(t));
    state.history.push({version:state.planVersion,createdAt:new Date().toISOString(),tasks:before});state.tasks=restored;state.planVersion++;save();closeDialog();render();toast(`已回復版本 v${entry.version}，並建立新版本`);
  }
  function showNotifications(){const reminders=[];if(tasksOn(todayKey()).some(t=>!t.done))reminders.push('<div class="reminder"><span class="reminder-icon">✓</span><div><b>完成今日學習回報</b><span>更新任務狀態與熟悉度</span></div></div>');reminders.push('<div class="reminder"><span class="reminder-icon">↺</span><div><b>本週進度回顧</b><span>檢視未完成任務與下一週安排</span></div></div>');showDialog(`<h2 class="dialog-title">站內提醒</h2><p class="dialog-description">提醒只會顯示在 GradPath 網站內。</p><div class="reminder-list">${reminders.join('')}</div><div class="dialog-actions"><button class="button" data-action="close-dialog">完成</button></div>`);}
  async function parseScopeFromDialog(autoForSave=false){
    if(scopeParsing)return;
    const text=$('#scope-text')?.value||'',subjects=[...new Set(parseSubjectLines(String($('#target-subjects')?.value||'')).map(x=>x.name))];
    if(!text.trim()){toast('請先貼上或輸入考試範圍');return;}
    if([...text].length>4000){toast('考試範圍上限為 4000 字，請縮短後再整理');return;}
    if(!subjects.length){toast('請先設定至少一個考科');return;}
    const button=$('[data-action="parse-scope"]');if(!button)return;
    const originalLabel=button.textContent;scopeParsing=true;scopeParseButton=button;button.disabled=true;button.textContent='AI 整理中…';
    let timeoutId;
    try{
      const aiResult=await Promise.race([
        window.GradPathAI.organizeScope(text,subjects),
        new Promise((_,reject)=>{timeoutId=setTimeout(()=>reject(new Error('AI_TIMEOUT')),15000);})
      ]);
      if(!button.isConnected)return;
      const currentSubjects=[...new Set(parseSubjectLines(String($('#target-subjects')?.value||'')).map(row=>row.name))];
      parsedChapters=normalizeScopeChapters(aiResult?.chapters,currentSubjects);parsedSource='gemini';parsedScopeText=text;renderParsedPreview();toast(autoForSave?'已幫你整理範圍，請確認章節後再按儲存':`整理出 ${parsedChapters.length} 個待確認章節`);
    }catch(error){
      if(!button.isConnected)return;
      console.warn('GradPath Gemini scope organization failed; using basic parsing',error);
      const currentSubjects=[...new Set(parseSubjectLines(String($('#target-subjects')?.value||'')).map(row=>row.name))];
      parsedChapters=parseScope(text,currentSubjects.length?currentSubjects:subjects);parsedSource='basic';parsedScopeText=text;renderParsedPreview();toast('AI 暫時無法使用，已改用基本整理');if(autoForSave)setTimeout(()=>toast('已幫你整理範圍，請確認章節後再按儲存'),900);
    }finally{
      clearTimeout(timeoutId);scopeParsing=false;
      if(scopeParseButton?.isConnected){scopeParseButton.disabled=false;scopeParseButton.textContent=scopeParseButton===button?originalLabel:'✦ 整理範圍';}
      scopeParseButton=null;
    }
  }

  document.addEventListener('click',event=>{
    const nav=event.target.closest('[data-screen]');if(nav){event.preventDefault();go(nav.dataset.screen);return;}
    const action=event.target.closest('[data-action]');if(action){const a=action.dataset.action;switch(a){
      case'add-target':openTargetDialog();break;case'add-first-school':go('targets');openTargetDialog();break;case'add-scope':openTargetDialog(action.dataset.id);break;case'delete-target':deleteTarget(action.dataset.id);break;
      case'open-school':goSchool(action.dataset.id);break;case'return-to-targets':go('targets');break;case'delete-chapter':deleteChapterFromTarget(action.dataset.chapterId,action.dataset.targetId);break;
      case'toggle-task':toggleTask(action.dataset.id);break;case'rate-task':rateTask(action.dataset.id,action.dataset.rating);break;
      case'generate-plan':generatePlan();break;case'add-task':openTaskDialog();break;case'edit-task':openTaskDialog(action.dataset.id);break;
      case'previous-week':if(state.planView==='month')state.monthOffset=(state.monthOffset||0)-1;else{state.weekOffset--;state.selectedDate=keyOf(dateForDay(0));}save();render();break;case'next-week':if(state.planView==='month')state.monthOffset=(state.monthOffset||0)+1;else{state.weekOffset++;state.selectedDate=keyOf(dateForDay(0));}save();render();break;case'this-week':state.weekOffset=0;state.selectedDate=todayKey();save();render();break;
      case'select-date':state.selectedDate=action.dataset.date;if(state.planView==='month')state.planView='day';save();render();break;
      case'parse-scope':parseScopeFromDialog();break;case'save-checkin':state.dailyNotes[state.selectedDate||todayKey()]=$('#daily-note').value;save();toast('今日回報已儲存');break;
      case'add-common-chapters':addCommonChaptersToScope();break;
      case'accept-review':applyReview();break;case'ignore-review':toast('已忽略建議，原計畫保持不變');break;case'refresh-review':refreshReview();break;case'weekly-summary':generateWeeklySummary();break;case'save-settings':{const vals=weekdays.map((_,i)=>Math.max(0,Math.min(12,Number($(`#hours-${i}`).value||0))));state.availability=vals;save();render();toast('可讀時間已儲存');break;}
      case'reset-demo':if(confirm('重設會清除此帳戶所有學校、章節、任務與回報，變更會同步到其他裝置。確定繼續？')){const next=Store.storage.reset();Object.keys(state).forEach(k=>delete state[k]);Object.assign(state,next);save();render();toast('已清除此帳戶的計畫');}break;
      case'notifications':showNotifications();break;case'close-dialog':closeDialog();break;
      case'plan-history':openHistoryDialog();break;case'restore-version':restoreVersion(Number(action.dataset.index));break;
    }return;}
    const dateButton=event.target.closest('[data-date]:not([data-action])');if(dateButton){state.selectedDate=dateButton.dataset.date;state.planView='day';save();go('plan');}
    const schoolCard=event.target.closest('[data-school-card]');if(schoolCard&&!event.target.closest('button,a,input,select'))goSchool(schoolCard.dataset.id);
  });
  document.addEventListener('keydown',event=>{const card=event.target.closest('[data-school-card][tabindex]');if(!card||event.target.closest('button,a,input,select')||!['Enter',' '].includes(event.key))return;event.preventDefault();goSchool(card.dataset.id);});
  document.addEventListener('click',event=>{const view=event.target.closest('[data-view]');if(view){state.planView=view.dataset.view;save();renderPlan();}});
  document.addEventListener('change',event=>{
    if(event.target.matches('[data-chapter-index]')){const index=Number(event.target.dataset.chapterIndex);if(parsedChapters[index])parsedChapters[index].selected=event.target.checked;}
    if(event.target.matches('[data-chapter-subject]')){const index=Number(event.target.dataset.chapterSubject);if(parsedChapters[index])parsedChapters[index].subject=event.target.value;renderParsedPreview();}
    if(event.target.id==='target-subjects'){const subjects=[...new Set(parseSubjectLines(event.target.value).map(x=>x.name))];parsedChapters.forEach(chapter=>{if(!subjects.includes(chapter.subject))chapter.subject=subjects.find(subject=>chapter.name.toLocaleLowerCase().includes(subject.toLocaleLowerCase()))||subjects[0]||'未分類';});renderParsedPreview();}
    if(event.target.id==='task-subject'){renderTaskChapterOptions(event.target.form);}
    if(event.target.matches('[data-manual-chapter]')){const row=event.target.closest('.subject-chapter-row'),rating=Number(row?.querySelector('[data-chapter-familiarity]')?.value||3);toggleManualChapter(event.target.dataset.manualChapter,event.target.checked,rating);}
    if(event.target.matches('[data-chapter-familiarity]'))updateChapterFamiliarity(event.target.dataset.chapterFamiliarity,event.target.value);
    if(event.target.id==='goal-filter')renderPlan();
  });
  document.addEventListener('submit',event=>{const form=event.target;if(form.id==='target-form'){event.preventDefault();submitTarget(form);}if(form.id==='task-form'){event.preventDefault();saveTask(form);}});
  $('#app-dialog').addEventListener('click',event=>{if(event.target===$('#app-dialog'))closeDialog();});
  window.addEventListener('hashchange',()=>applyLocationRoute());
  applyLocationRoute(false);
})();
