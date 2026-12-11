/* Browser cache and Firestore-backed storage adapter for GradPath. */
(function(){
  const storageKey='gradpath-prototype-v1';
  const ownerKey='gradpath-local-owner-v1';
  const pendingKey='gradpath-pending-sync-v1';
  const pendingPrefix=`${pendingKey}:`;
  const revisionKey='gradpath-cloud-revision-v1';
  let tabId;
  try{
    tabId=sessionStorage.getItem('gradpath-tab-id-v1');
    if(!tabId){tabId=`tab-${Date.now()}-${Math.random().toString(36).slice(2)}`;sessionStorage.setItem('gradpath-tab-id-v1',tabId);}
  }catch{tabId=`tab-${Date.now()}-${Math.random().toString(36).slice(2)}`;}
  const tabPendingKey=`${pendingPrefix}${tabId}`;
  const mondayOf=(date)=>{const d=new Date(date);d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));return d;};
  const dateKey=(d)=>{const x=new Date(d);return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`;};
  const dateAt=(base,offset)=>{const d=new Date(base);d.setDate(d.getDate()+offset);return dateKey(d);};
  function createSeed(){
    const today=new Date();today.setHours(0,0,0,0);const monday=mondayOf(today);
    const examOne=new Date(today);examOne.setDate(examOne.getDate()+92);
    const examTwo=new Date(today);examTwo.setDate(examTwo.getDate()+127);
    const targets=[
      {id:'goal-top',name:'示範學校 A',school:'示範學校 A',department:'資訊管理學系',examDate:dateKey(examOne),color:'blue',subjects:['資料庫系統','統計學','管理資訊系統'],subjectWeights:{'資料庫系統':40,'統計學':35,'管理資訊系統':25}},
      {id:'goal-mid',name:'示範學校 B',school:'示範學校 B',department:'資訊管理學系',examDate:dateKey(examTwo),color:'teal',subjects:['資料庫系統','統計學','管理資訊系統'],subjectWeights:{'資料庫系統':35,'統計學':35,'管理資訊系統':30}}
    ];
    const chapters=[
      {id:'c-db-norm',subject:'資料庫系統',name:'正規化與函數相依',familiarity:3,goalIds:['goal-top','goal-mid'],priority:1},
      {id:'c-stat-desc',subject:'統計學',name:'描述統計與機率分配',familiarity:3,goalIds:['goal-top','goal-mid'],priority:2},
      {id:'c-mis-strategy',subject:'管理資訊系統',name:'資訊系統策略',familiarity:4,goalIds:['goal-top','goal-mid'],priority:3},
      {id:'c-stat-sampling',subject:'統計學',name:'抽樣分配與中央極限定理',familiarity:2,goalIds:['goal-top','goal-mid'],priority:1},
      {id:'c-db-transactions',subject:'資料庫系統',name:'交易處理與並行控制',familiarity:2,goalIds:['goal-top','goal-mid'],priority:1},
      {id:'c-stat-estimation',subject:'統計學',name:'估計與信賴區間',familiarity:3,goalIds:['goal-top','goal-mid'],priority:2},
      {id:'c-mis-past',subject:'管理資訊系統',name:'歷屆題與錯題整理',familiarity:2,goalIds:['goal-top','goal-mid'],priority:2},
      {id:'c-db-review',subject:'資料庫系統',name:'資料庫綜合題複習',familiarity:3,goalIds:['goal-top','goal-mid'],priority:3}
    ];
    const schedule=[
      [0,[['c-db-norm','觀念整理與題型練習',60],['c-stat-desc','觀念複習',45],['c-mis-strategy','本章架構整理',60]]],
      [1,[['c-db-transactions','交易處理概念',60],['c-stat-sampling','觀念與例題',75],['c-mis-past','歷屆題練習',45]]],
      [2,[['c-stat-estimation','估計量與信賴區間',60],['c-db-review','綜合題練習',60]]],
      [3,[['c-db-transactions','交易處理題型練習',75],['c-mis-strategy','歷屆申論題練習',60],['c-stat-sampling','錯題整理',45]]],
      [4,[['c-stat-sampling','抽樣分配綜合練習',75],['c-mis-past','章節回顧',45],['c-db-norm','易錯觀念回顧',45]]],
      [5,[['c-db-review','本週章節回顧',60],['c-stat-estimation','綜合題練習',60],['c-mis-strategy','重點摘要',45]]]
    ];
    const tasks=[];let n=0;
    schedule.forEach(([offset,entries])=>entries.forEach(([chapterId,title,minutes],j)=>{
      const day=offset===5?5:offset;
      const done=offset<3 || (offset===3&&j<2) || (offset===4&&j<2);
      const chapter=chapters.find(c=>c.id===chapterId);
      tasks.push({id:`seed-${++n}`,chapterId,subject:chapter.subject,title,description:offset===4&&j===0?'複習觀念並完成題目，整理錯題。':'完成本次重點複習與練習。',date:dateAt(monday,day),minutes,goalIds:[...chapter.goalIds],done,familiarity:chapter.familiarity,completedAt:done?dateAt(monday,day):null,kind:'study'});
    }));
    return {version:1,targets,chapters,tasks,availability:[3,3,3,3,3,3,3],dailyNotes:{},planVersion:1,history:[],selectedDate:dateKey(today),weekOffset:0,monthOffset:0,planView:'week'};
  }
  const storage={
    load(){try{const raw=localStorage.getItem(storageKey);if(!raw)return createSeed();return JSON.parse(raw);}catch(e){return createSeed();}},
    hasSavedData(){return localStorage.getItem(storageKey)!==null;},
    getOwner(){return localStorage.getItem(ownerKey);},
    setOwner(uid){localStorage.setItem(ownerKey,uid);},
    getRevision(uid){const revision=Number(localStorage.getItem(`${revisionKey}:${uid}`));return Number.isSafeInteger(revision)&&revision>=0?revision:0;},
    setRevision(uid,revision){if(Number.isSafeInteger(revision)&&revision>=0)localStorage.setItem(`${revisionKey}:${uid}`,String(revision));},
    hasPendingSync(){if(localStorage.getItem(pendingKey)==='1')return true;for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(key?.startsWith(pendingPrefix)&&localStorage.getItem(key)==='1')return true;}return false;},
    isPendingSyncKey(key){return key===pendingKey||Boolean(key?.startsWith(pendingPrefix));},
    markSynced(){localStorage.removeItem(tabPendingKey);localStorage.removeItem(pendingKey);},
    replace(value){localStorage.setItem(storageKey,JSON.stringify(value));},
    save(value){localStorage.setItem(storageKey,JSON.stringify(value));localStorage.setItem(tabPendingKey,'1');window.GradPathCloud?.queueWrite(value);},
    reset(){localStorage.removeItem(storageKey);return createSeed();}
  };
  window.GradPathStore={storage,createSeed,dateKey,dateAt,mondayOf};
})();
