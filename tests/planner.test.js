const assert = require('node:assert/strict');
const Planner = require('../planner.js');

const availability=[1,1,0,1,0,0,0];
const targets=[
  {id:'soon',examDate:'2027-01-15',subjectWeights:{'資料庫系統':80,'管理資訊系統':20}},
  {id:'later',examDate:'2027-03-01',subjectWeights:{'資料庫系統':65,'管理資訊系統':35}}
];
const chapters=[
  {id:'db',subject:'資料庫系統',name:'交易處理',familiarity:1,goalIds:['soon','later']},
  {id:'mis',subject:'管理資訊系統',name:'資訊策略',familiarity:4,goalIds:['soon']}
];

function test(name,fn){try{fn();console.log(`PASS ${name}`);}catch(error){console.error(`FAIL ${name}\n${error.stack}`);process.exitCode=1;}}

test('priority favors nearer, higher-weight and less-familiar shared chapters',()=>{
  assert.ok(Planner.chapterScore(chapters[0],targets,'2026-12-04')>Planner.chapterScore(chapters[1],targets,'2026-12-04'));
});

test('generated plan respects daily limits and never schedules on rest days',()=>{
  const result=Planner.generateTasks({chapters,targets,availability,tasks:[],startDate:'2026-12-07',today:'2026-12-04',days:14,minutes:60});
  assert.equal(result.tasks.length,2);
  for(const task of result.tasks){assert.notEqual(availability[Planner.weekdayIndex(task.date)],0);assert.ok(Planner.canFit(task.date,task.minutes,result.tasks.filter(t=>t.id!==task.id),availability));}
  assert.ok(result.tasks.some(t=>t.chapterId==='db'));
});

test('manual placement rejects rest days and over-capacity additions',()=>{
  const existing=[{id:'busy',date:'2026-12-07',minutes:45}];
  assert.equal(Planner.canFit('2026-12-07',30,existing,availability),false);
  assert.equal(Planner.canFit('2026-12-09',15,[],availability),false);
  assert.equal(Planner.canFit('2026-12-10',60,[],availability),true);
});

test('weekly review preserves completed tasks and assigns pending work only into available time',()=>{
  const tasks=[
    {id:'done',chapterId:'mis',subject:'管理資訊系統',title:'完成項',date:'2026-12-01',minutes:60,done:true},
    {id:'late-a',chapterId:'db',subject:'資料庫系統',title:'未完成 A',date:'2026-12-05',minutes:60,done:false},
    {id:'late-b',chapterId:'mis',subject:'管理資訊系統',title:'未完成 B',date:'2026-12-06',minutes:60,done:false}
  ];
  const suggestions=Planner.buildReviewSuggestions({weekDates:['2026-11-30','2026-12-01','2026-12-02','2026-12-03','2026-12-04','2026-12-05','2026-12-06'],tasks,chapters,availability});
  assert.equal(suggestions.some(s=>s.taskId==='done'),false);
  const moved=suggestions.filter(s=>s.type==='move');
  assert.equal(moved.length,2);
  for(const suggestion of moved){assert.ok(suggestion.to);assert.notEqual(availability[Planner.weekdayIndex(suggestion.to)],0);}
  const proposalLoads={};
  tasks.forEach(t=>{if(t.date>='2026-12-07'&&t.date<='2026-12-20')proposalLoads[t.date]=(proposalLoads[t.date]||0)+t.minutes;});
  moved.forEach(s=>proposalLoads[s.to]=(proposalLoads[s.to]||0)+s.minutes);
  for(const [date,minutes] of Object.entries(proposalLoads))assert.ok(minutes<=availability[Planner.weekdayIndex(date)]*60);
});

test('weekly review returns no suggestions without throwing when there are no overdue tasks',()=>{
  const suggestions=Planner.buildReviewSuggestions({tasks:[],chapters:[],availability,today:'2026-12-07'});
  assert.ok(Array.isArray(suggestions));
  assert.deepEqual(suggestions,[]);
});
