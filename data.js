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
    const today=new Date();today.setHours(0,0,0,0);
    return {version:1,targets:[],chapters:[],tasks:[],availability:[3,3,3,3,3,3,3],dailyNotes:{},planVersion:1,history:[],archivedTasks:[],studyStartDate:dateKey(today),selectedDate:dateKey(today),weekOffset:0,monthOffset:0,planView:'week'};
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
