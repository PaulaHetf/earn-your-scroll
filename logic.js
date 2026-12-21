export const GOALS={sit:20,push:10,plank:60};
export function dayKey(date=new Date()){
 return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}
export function fresh(day=dayKey()){return {day,sit:0,push:0,plank:0,completed:[]}}
export function sanitize(raw,day=dayKey()){
 const s=fresh(day);
 if(!raw||typeof raw!=='object')return s;
 s.completed=Array.isArray(raw.completed)?[...new Set(raw.completed.filter(x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&x<=day))]:[];
 if(raw.day===day)for(const k of Object.keys(GOALS)){
  const value=Number(raw[k]);
  s[k]=Number.isFinite(value)?Math.min(GOALS[k],Math.max(0,k==='plank'?value:Math.floor(value))):0;
 }
 if(done(s)&&!s.completed.includes(day))s.completed.push(day);
 return s;
}
export function done(s){return Object.keys(GOALS).every(k=>s[k]>=GOALS[k])}
export function next(s){return Object.keys(GOALS).find(k=>s[k]<GOALS[k])||null}
export function streak(completed,now=new Date()){
 const days=new Set(completed), d=new Date(now.getFullYear(),now.getMonth(),now.getDate(),12);
 if(!days.has(dayKey(d)))d.setDate(d.getDate()-1);
 let n=0;while(days.has(dayKey(d))){n++;d.setDate(d.getDate()-1)}return n;
}
export function shortcutURL(day){return 'shortcuts://run-shortcut?name='+encodeURIComponent('EYS Freigabe')+'&input=text&text='+encodeURIComponent(day)}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function angle(a,b,c){
 const ux=a.x-b.x,uy=a.y-b.y,vx=c.x-b.x,vy=c.y-b.y,l=Math.hypot(ux,uy)*Math.hypot(vx,vy);
 if(l<1e-8)return 0;return Math.acos(Math.max(-1,Math.min(1,(ux*vx+uy*vy)/l)))*180/Math.PI;
}
const slope=(a,b)=>Math.atan2(Math.abs(a.y-b.y),Math.abs(a.x-b.x))*180/Math.PI;
const SIDES=[[11,13,15,23,25,27],[12,14,16,24,26,28]];
// EYS v1.1: separate calculation of push-ups, including kneeling.
function classifyPush(landmarks,aspect){
 const visible=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.visibility>=.45&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1;
 const sides=SIDES.map(ids=>({p:ids.map(i=>landmarks[i]),score:Math.min(...ids.slice(0,5).map(i=>landmarks[i]?.visibility??0))})).sort((a,b)=>b.score-a.score);
 let reason='Schultern, Ellenbogen, Hände, Hüfte und Knie seitlich zeigen.';
 let middle=null;
 for(const side of sides){
  if(!side.p.slice(0,5).every(visible))continue;
  const [s,e,w,h,k,a]=side.p.map(p=>({x:(p?.x??0)*aspect,y:p?.y??0}));
  const torso=dist(s,h),thigh=dist(h,k),upper=dist(s,e),fore=dist(e,w);
  if(torso<.045||thigh<.035||upper<.025||fore<.025){reason='Kamera etwas näher aufstellen.';continue;}
  const hip=angle(s,h,k),elbow=angle(s,e,w);
  // Upper-body alignment, not straight knees: knee push-ups work with feet raised or out of frame.
  const upperAligned=hip>=130&&slope(s,k)<=55&&slope(s,h)<=55;
  const full=visible(side.p[5])&&angle(s,h,a)>=140&&angle(h,k,a)>=135&&slope(s,a)<=45;
  if(!full&&!upperAligned){reason='Rücken und Oberschenkel in einer Linie halten (auch auf den Knien).';continue;}
  // Keep the hand near the shoulder region; allow horizontal travel in the lower position.
  if(w.y<s.y-torso*.08||Math.abs(w.x-s.x)>torso*1.25){reason='Hände aufstützen; seitliche Ansicht prüfen.';continue;}
  const mode=full?'Liegestütz':'Knie-Liegestütz';
  if(elbow>=145)return {phase:'up',message:mode+': kontrolliert absenken.'};
  if(elbow<=115)return {phase:'down',message:mode+': wieder hochdrücken.'};
  middle={phase:'middle',message:mode+': Ellenbogen weiter beugen oder strecken.'};
 }
 return middle||{phase:'invalid',message:reason};
}
// Plank: tolerate imperfect side views, modest hip/knee bends and arm placement.
function classifyPlank(landmarks,aspect){
 const visible=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.visibility>=.40&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1;
 let reason='Bitte seitlich ins Bild: Schultern, Arme, Hüfte, Knie und Füße zeigen.';
 for(const ids of SIDES){
  const p=ids.map(i=>landmarks[i]);
  if(!p.every(visible))continue;
  const [s,e,w,h,k,a]=p.map(p=>({x:p.x*aspect,y:p.y}));
  const torso=dist(s,h),leg=dist(h,a);
  if(torso<.045||leg<.055||dist(s,e)<.02||dist(e,w)<.02)continue;
  if(angle(s,h,a)<140||angle(h,k,a)<135||slope(s,a)>35||slope(s,h)>40||slope(h,a)>40){
   reason='Körper möglichst gerade und waagerecht halten.';continue;
  }
  if(angle(s,e,w)<40||angle(s,e,w)>150||e.y-s.y<torso*.10||Math.abs(e.x-s.x)>torso*.75||Math.abs(w.y-e.y)>torso*.55){
   reason='Unterarme auflegen und Schultern über den Armen halten.';continue;
  }
  return {phase:'hold',message:'Stabil bleiben!'};
 }
 return {phase:'invalid',message:reason};
}
export function classify(landmarks,exercise,aspect=1){
 if(!landmarks?.length)return {phase:'invalid',message:'Kein Körper erkannt.'};
 if(exercise==='push')return classifyPush(landmarks,aspect);
 if(exercise==='plank')return classifyPlank(landmarks,aspect);
 const needed=exercise==='sit'?[0,3,4,5]:[0,1,2,3,4,5];
 const sides=SIDES.map(ids=>({p:ids.map(i=>landmarks[i]),score:Math.min(...needed.map(i=>landmarks[ids[i]]?.visibility??0))})).sort((a,b)=>b.score-a.score);
 const best=sides[0];
 if(best.score<.60||needed.some(i=>{const p=best.p[i];return !p||p.x<.015||p.x>.985||p.y<.015||p.y>.985}))return {phase:'invalid',message:'Bitte vollständig und seitlich ins Bild.'};
 const [s,e,w,h,k,a]=best.p.map(p=>({x:(p?.x??0)*aspect,y:p?.y??0}));
 const torso=dist(s,h),leg=dist(h,a);
 if(torso<.07||leg<.07)return {phase:'invalid',message:'Kamera etwas näher oder seitlicher aufstellen.'};
 const hip=angle(s,h,k),knee=angle(h,k,a),body=angle(s,h,a),elbow=angle(s,e,w);
 if(exercise==='sit'){
  if(knee>145||knee<35||k.y>h.y+torso*.15)return {phase:'invalid',message:'Knie beugen und Füße auf dem Boden lassen.'};
  const tilt=slope(s,h);
  if(hip>=105&&tilt<=34&&Math.abs(s.y-h.y)<torso*.6)return {phase:'down',message:'Jetzt aufrichten.'};
  if(hip<=85&&tilt>=48&&s.y<h.y)return {phase:'up',message:'Kontrolliert zurück.'};
  return {phase:'middle',message:'Bewegung fortsetzen.'};
 }
 return {phase:'invalid',message:'Unbekannte Übung.'};
}
export class Detector{
 constructor(exercise,initialSeconds=0){this.exercise=exercise;this.reset();if(exercise==='plank')this.holdMs=Math.min(60000,Math.max(0,Number(initialSeconds)||0)*1000)}
 reset(){this.armed=false;this.reached=false;this.candidate=null;this.since=0;this.last=null;this.holdMs=0;this.previousHold=false;this.invalidSince=null}
 pause(){if(this.exercise==='plank'){this.last=null;this.previousHold=false}else this.reset()}
 update(phase,t){
  if(this.exercise==='plank'){
   const dt=this.last===null?0:t-this.last;
   if(phase==='hold'&&this.previousHold&&dt>0&&dt<=650)this.holdMs=Math.min(60000,this.holdMs+dt);
   this.last=t;this.previousHold=phase==='hold';
   return {rep:0,seconds:this.holdMs/1000};
  }
  if(this.last!==null&&(t-this.last>650||t<this.last))this.reset();
  this.last=t;
  if(phase==='invalid'){
   if(this.exercise==='push'){
    if(this.invalidSince===null)this.invalidSince=t;
    if(t-this.invalidSince>=350){this.armed=false;this.reached=false}
   }else{this.armed=false;this.reached=false}
   this.candidate=null;return {rep:0,seconds:0}
  }
  if(this.exercise==='push'&&this.invalidSince!==null&&t-this.invalidSince>=350){this.armed=false;this.reached=false}
  this.invalidSince=null;
  if(phase!==this.candidate){this.candidate=phase;this.since=t}
  if(t-this.since<120)return {rep:0,seconds:0};
  const start=this.exercise==='sit'?'down':'up', opposite=this.exercise==='sit'?'up':'down';
  if(phase===start){
   if(this.armed&&this.reached){this.reached=false;return {rep:1,seconds:0}}
   this.armed=true;
  }else if(phase===opposite&&this.armed)this.reached=true;
  return {rep:0,seconds:0};
 }
}
