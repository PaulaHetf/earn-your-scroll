import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,sanitize,dayKey,done,next,streak,shortcutURL,Detector,classify} from '../logic.js';
test('daily reset retains completed dates; local calendar',()=>{
 const s={day:'2026-12-17',sit:20,push:10,plank:60,completed:['2026-12-17']};
 const n=sanitize(s,'2026-12-18');assert.deepEqual([n.sit,n.push,n.plank],[0,0,0]);assert.deepEqual(n.completed,['2026-12-17']);assert.equal(dayKey(new Date(2026,11,18,0,1)),'2026-12-18');
});
test('completed state and series',()=>{
 let s=sanitize({day:'2026-12-18',sit:20,push:10,plank:60,completed:['2026-12-17']},'2026-12-18');assert.ok(done(s));assert.equal(next(s),null);assert.equal(streak(s.completed,new Date(2026,11,18)),2);assert.equal(streak(s.completed,new Date(2026,11,19)),2);assert.equal(streak(s.completed,new Date(2026,11,20)),0);
 assert.equal(next(fresh()),'sit');assert.equal(sanitize({...s,plank:49},s.day).plank,49);
});
test('repeat counting requires full cycle, not held pose',()=>{
 for(const [ex,a,b] of [['sit','down','up'],['push','up','down']]){
  const d=new Detector(ex);let t=0;const phase=p=>{let rep=0;for(let i=0;i<4;i++){rep+=d.update(p,t).rep;t+=100}return rep};
  assert.equal(phase(b),0);assert.equal(phase(a),0);assert.equal(phase(a),0);assert.equal(phase(b),0);assert.equal(phase(a),1);assert.equal(phase(a),0);
  phase(b);phase('invalid');assert.equal(phase(a),0);
 }
});
test('plank accumulates valid holds; pauses for invalid frames and camera gaps',()=>{
 const d=new Detector('plank');
 for(let t=0;t<=15000;t+=100)d.update('hold',t);
 assert.equal(d.update('invalid',15100).seconds,15);
 assert.equal(d.update('invalid',25000).seconds,15);
 assert.equal(d.update('hold',25100).seconds,15);
 assert.equal(d.update('hold',25600).seconds,15.5);
 assert.equal(d.update('hold',28000).seconds,15.5);
 d.pause();
 assert.equal(d.update('hold',40000).seconds,15.5);
 for(let t=40100;t<=90000;t+=100)d.update('hold',t);
 assert.equal(d.update('hold',90100).seconds,60);
});
test('plank resumes saved seconds and resets on next calendar day',()=>{
 const state=sanitize({day:'2026-12-18',sit:20,push:10,plank:23.5},'2026-12-18');
 assert.equal(state.plank,23.5);assert.equal(next(state),'plank');assert.equal(done(state),false);
 const d=new Detector('plank',state.plank);
 assert.equal(d.update('hold',100).seconds,23.5);
 assert.equal(d.update('hold',600).seconds,24);
 assert.equal(sanitize(state,'2026-12-19').plank,0);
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
test('knee pushups count with bent knees and partially occluded feet',()=>{
 const up=pose([[.20,.32],[.20,.48],[.20,.64],[.43,.47],[.66,.62],[.78,.44]]);
 const down=pose([[.20,.51],[.08,.56],[.20,.64],[.43,.55],[.66,.62],[.78,.44]]);
 for(const p of [up,down])p[27].visibility=.1;
 assert.equal(classify(up,'push').phase,'up');
 assert.equal(classify(down,'push').phase,'down');
 const d=new Detector('push');let n=0;
 for(let t=0;t<1200;t+=100)n+=d.update(classify(t<400||t>=800?up:down,'push').phase,t).rep;
 assert.equal(n,1);
});
test('pushup accepts moderate elbow bend and tolerates a brief tracking dropout',()=>{
 const d=new Detector('push');
 for(let t=0;t<400;t+=100)d.update('up',t);
 d.update('invalid',400);d.update('down',500);d.update('down',650);d.update('up',750);
 assert.equal(d.update('up',900).rep,1);
});
test('pushups reject vertical standing posture and missing arm joints',()=>{
 const stand=pose([[.5,.20],[.5,.35],[.5,.50],[.5,.45],[.5,.65],[.5,.90]]);
 assert.equal(classify(stand,'push').phase,'invalid');
 const bad=pose([[.24,.4],[.24,.55],[.24,.7],[.50,.5],[.66,.56],[.83,.63]]);
 bad[13].visibility=.1;assert.equal(classify(bad,'push').phase,'invalid');
});

test('plank tolerates moderately bent hips, lower visibility and forearm angle',()=>{
 const p=pose([[.24,.45],[.28,.65],[.42,.70],[.50,.40],[.66,.47],[.83,.52]]);
 for(const i of [11,13,15,23,25,27])p[i].visibility=.47;
 assert.equal(classify(p,'plank').phase,'hold');
 const stand=pose([[.5,.20],[.5,.35],[.5,.50],[.5,.45],[.5,.65],[.5,.90]]);
 assert.equal(classify(stand,'plank').phase,'invalid');
 const noLeg=pose([[.24,.45],[.24,.65],[.40,.65],[.50,.48],[.66,.50],[.83,.52]]);
 noLeg[27].visibility=.1;assert.equal(classify(noLeg,'plank').phase,'invalid');
});
