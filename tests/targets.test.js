const assert=require('node:assert/strict');
const {isDuplicateTarget}=require('../target-utils');

function test(name,fn){try{fn();console.log(`PASS ${name}`);}catch(error){console.error(`FAIL ${name}\n${error.stack}`);process.exitCode=1;}}

test('rejects a normalized duplicate school-department pair and permits another group',()=>{
  const targets=[{school:'國立成功大學',department:'資訊管理研究所 A 組'}];
  assert.equal(isDuplicateTarget(targets,'　國立成功大學　','資訊管理研究所　A 組'),true);
  assert.equal(isDuplicateTarget(targets,'國立成功大學','資訊管理研究所 B 組'),false);
});
