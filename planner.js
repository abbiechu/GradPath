/* Scheduling rules kept separate from the screen rendering layer. */
(function(root){
  const parseDate=key=>{const [y,m,d]=String(key).split('-').map(Number);return new Date(y,m-1,d);};
  const dateKey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const addDays=(date,n)=>{const x=new Date(date);x.setDate(x.getDate()+n);return x;};
  const weekdayIndex=date=>{const d=typeof date==='string'?parseDate(date):date;return (d.getDay()+6)%7;};
  const daysBetween=(a,b)=>Math.floor((parseDate(a)-parseDate(b))/86400000);

  function chapterScore(chapter,targets,today){
    const linked=(chapter.goalIds||[]).map(id=>targets.find(t=>t.id===id)).filter(Boolean);
    const examDays=linked.map(t=>Math.max(1,daysBetween(t.examDate,today)));
    const urgency=1-Math.min(examDays.length?Math.min(...examDays):180,180)/180;
    const weights=linked.map(t=>{
      const total=Object.values(t.subjectWeights||{}).reduce((sum,n)=>sum+Number(n||0),0)||100;
      return Number(t.subjectWeights?.[chapter.subject]||0)/total;
    });
    const subjectWeight=Math.min(1,weights.length?Math.max(...weights):0);
    const familiarity=chapter.familiarity==null?3:Number(chapter.familiarity);
    const reinforcement=(5-familiarity)/4;
    const sharedBenefit=Math.min(Math.max(0,(chapter.goalIds||[]).length-1)/2,1);
    return .35*urgency+.30*subjectWeight+.25*reinforcement+.10*sharedBenefit;
  }

  function canFit(date,minutes,tasks,availability,excludingId=null){
    const day=weekdayIndex(date),limit=Number(availability[day]||0)*60;
    if(limit<=0)return false;
    const used=tasks.filter(t=>t.date===date&&t.id!==excludingId).reduce((sum,t)=>sum+Number(t.minutes||0),0);
    return used+Number(minutes)<=limit;
  }

  function generateTasks({chapters,targets,availability,tasks,startDate,today,days=14,minutes=60}){
    const start=parseDate(startDate),loads=Array(days).fill(0),planned=new Set();
    tasks.forEach(t=>{
      const offset=Math.round((parseDate(t.date)-start)/86400000);
      if(offset>=0&&offset<days)loads[offset]+=Number(t.minutes||0);
      planned.add(`${t.chapterId}:${t.date}`);
    });
    const completedChapterIds=new Set(tasks.filter(task=>task.done).map(task=>task.chapterId));
    const reviewChapterIds=new Set();
    const ordered=chapters.filter(chapter=>{
      const read=Boolean(chapter.manualDone)||completedChapterIds.has(chapter.id);
      const familiarity=Number(chapter.familiarity??3),needsReview=read&&familiarity>=1&&familiarity<=2;
      if(needsReview)reviewChapterIds.add(chapter.id);
      return !read||needsReview;
    }).sort((a,b)=>chapterScore(b,targets,today)-chapterScore(a,targets,today)||a.priority-b.priority);
    const generated=[];let skipped=0;
    for(const chapter of ordered){
      let placed=false;
      for(let offset=0;offset<days;offset++){
        const date=dateKey(addDays(start,offset)),weekday=weekdayIndex(date);
        if(Number(availability[weekday]||0)===0||planned.has(`${chapter.id}:${date}`)||loads[offset]+minutes>Number(availability[weekday]||0)*60)continue;
        const review=reviewChapterIds.has(chapter.id);
        generated.push({id:`generated-${Date.now()}-${generated.length}`,chapterId:chapter.id,subject:chapter.subject,title:review?'複習':'觀念複習與練習',description:review?`章節「${chapter.name}」已讀完，熟悉度 ${chapter.familiarity} 分；安排複習並檢查仍不熟悉的部分。`:`依考試範圍複習「${chapter.name}」，完成練習並整理錯題。`,date,minutes,goalIds:[...chapter.goalIds],done:false,familiarity:chapter.familiarity??null,completedAt:null,kind:'generated'});
        loads[offset]+=minutes;planned.add(`${chapter.id}:${date}`);placed=true;break;
      }
      if(!placed)skipped++;
    }
    return {tasks:generated,skipped};
  }

  function buildReviewSuggestions({tasks,chapters,availability,today=dateKey(new Date())}){
    const overdue=tasks.filter(t=>t.date<today&&!t.done),start=parseDate(today),days=14,loads=Array(days).fill(0),suggestions=[];
    tasks.forEach(t=>{const offset=Math.round((parseDate(t.date)-start)/86400000);if(offset>=0&&offset<days)loads[offset]+=Number(t.minutes||0);});
    let cursor=0;
    const allocate=minutes=>{for(let offset=cursor;offset<days;offset++){const date=dateKey(addDays(start,offset)),weekday=weekdayIndex(date);if(Number(availability[weekday]||0)*60-loads[offset]>=minutes){loads[offset]+=minutes;cursor=offset;return date;}}return null;};
    overdue.forEach(task=>suggestions.push({type:'move',taskId:task.id,from:task.date,to:allocate(Number(task.minutes)),title:task.title,subject:task.subject,minutes:Number(task.minutes),chapterId:task.chapterId}));
    chapters.filter(c=>c.familiarity!=null&&Number(c.familiarity)>0&&Number(c.familiarity)<3).forEach(chapter=>{
      const alreadyScheduled=tasks.some(t=>t.chapterId===chapter.id&&t.date>=today&&!t.done);
      if(alreadyScheduled||overdue.some(t=>t.chapterId===chapter.id))return;
      suggestions.push({type:'reinforce',chapterId:chapter.id,title:`${chapter.name}・加強練習`,subject:chapter.subject,minutes:30,to:allocate(30)});
    });
    return suggestions;
  }

  const api={chapterScore,canFit,generateTasks,buildReviewSuggestions,weekdayIndex,dateKey};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.GradPathPlanner=api;
})(typeof window!=='undefined'?window:globalThis);
