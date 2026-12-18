import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,sanitize,dayKey,done,next,streak,shortcutURL,Detector,classify} from '../logic.js';
test('daily reset retains completed dates; local calendar',()=>{
 const s={day:'2026-12-17',sit:20,push:10,plank:60,completed:['2026-12-17']};
 const n=sanitize(s,'2026-12-18');assert.deepEqual([n.sit,n.push,n.plank],[0,0,0]);assert.deepEqual(n.completed,['2026-12-17']);assert.equal(dayKey(new Date(2026,11,18,0,1)),'2026-12-18');
});
test('completed state and series',()=>{
 let s=sanitize({day:'2026-12-18',sit:20,push:10,plank:60,completed:['2026-12-17']},'2026-12-18');assert.ok(done(s));assert.equal(next(s),null);assert.equal(streak(s.completed,new Date(2026,11,18)),2);assert.equal(streak(s.completed,new Date(2026,11,19)),2);assert.equal(streak(s.completed,new Date(2026,11,20)),0);
 assert.equal(next(fresh()),'sit');assert.equal(sanitize({...s,plank:49},s.day).plank,0);
});
test('repeat counting requires full cycle, not held pose',()=>{
 for(const [ex,a,b] of [['sit','down','up'],['push','up','down']]){
  const d=new Detector(ex);let t=0;const phase=p=>{let rep=0;for(let i=0;i<4;i++){rep+=d.update(p,t).rep;t+=100}return rep};
  assert.equal(phase(b),0);assert.equal(phase(a),0);assert.equal(phase(a),0);assert.equal(phase(b),0);assert.equal(phase(a),1);assert.equal(phase(a),0);
  phase(b);phase('invalid');assert.equal(phase(a),0);
 }
});
test('plank counts only continuous hold; invalid or camera gap resets',()=>{
 const d=new Detector('plank');let out;
 for(let t=0;t<=60000;t+=100)out=d.update('hold',t);
 assert.equal(out.seconds,60);assert.equal(d.update('invalid',60100).seconds,0);assert.equal(d.update('hold',60200).seconds,0);assert.equal(d.update('hold',60700).seconds,.5);assert.equal(d.update('hold',62000).seconds,0);
});
test('shortcut payload exact',()=>{assert.equal(shortcutURL('2026-12-18'),'shortcuts://run-shortcut?name=EYS%20Freigabe&input=text&text=2026-12-18')});
function pose(points){const p=Array.from({length:33},()=>({x:0,y:0,visibility:0}));[11,13,15,23,25,27].forEach((id,i)=>p[id]={x:points[i][0],y:points[i][1],visibility:1});return p}
test('synthetic valid pushup phases and plank',()=>{
 const up=pose([[.24,.40],[.24,.55],[.24,.70],[.50,.50],[.66,.56],[.83,.63]]);
 const down=pose([[.24,.57],[.11,.60],[.24,.70],[.50,.59],[.66,.61],[.83,.63]]);
 const plank=pose([[.24,.45],[.24,.65],[.40,.65],[.50,.48],[.66,.50],[.83,.52]]);
 assert.equal(classify(up,'push').phase,'up');assert.equal(classify(down,'push').phase,'down');assert.equal(classify(plank,'plank').phase,'hold');
 assert.equal(classify([], 'plank').phase,'invalid');
 const bent=pose([[.24,.45],[.24,.65],[.40,.65],[.50,.22],[.66,.5],[.83,.52]]);
 assert.equal(classify(bent,'plank').phase,'invalid');
});
test('synthetic sit-up down and up',()=>{
 const down=pose([[.17,.65],[.2,.6],[.26,.6],[.45,.65],[.62,.39],[.78,.65]]);
 const up=pose([[.40,.31],[.40,.4],[.4,.4],[.45,.65],[.62,.39],[.78,.65]]);
 assert.equal(classify(down,'sit').phase,'down');assert.equal(classify(up,'sit').phase,'up');
});
