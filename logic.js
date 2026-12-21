export const GOALS={sit:20,push:10,plank:60};
export function dayKey(date=new Date()){
 return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}
export function fresh(day=dayKey()){return {day,sit:0,push:0,plank:0,completed:[]}}
export function sanitize(raw,day=dayKey()){
 const s=fresh(day);
 if(!raw||typeof raw!=='object')return s;
 s.completed=Array.isArray(raw.completed)?[...new Set(raw.completed.filter(x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&x<=day))]:[];
 if(raw.day===day)for(const k of Object.keys(GOALS))s[k]=Math.min(GOALS[k],Math.max(0,Math.floor(Number(raw[k])||0)));
 if(s.plank<60)s.plank=0; // partial continuous holds never restored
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
export function classify(landmarks,exercise,aspect=1){
 if(!landmarks?.length)return {phase:'invalid',message:'Kein Körper erkannt.'};
 if(exercise==='push')return classifyPush(landmarks,aspect);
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
 const straight=body>=155&&knee>=150&&slope(s,a)<=36&&Math.abs(h.y-a.y)<leg*.60;
 if(!straight)return {phase:'invalid',message:'Körper in einer geraden Linie halten.'};
 const supported=elbow>=55&&elbow<=125&&e.y>s.y&&Math.abs(e.x-s.x)<torso*.45&&Math.abs(w.y-e.y)<torso*.30&&slope(s,a)<=27;
 return supported?{phase:'hold',message:'Stabil bleiben!'}:{phase:'invalid',message:'Unterarme auflegen, Ellenbogen unter die Schultern.'};
}
export class Detector{
 constructor(exercise){this.exercise=exercise;this.reset()}
 reset(){this.armed=false;this.reached=false;this.candidate=null;this.since=0;this.last=null;this.holdStart=null;this.invalidSince=null}
 update(phase,t){
  if(this.last!==null&&(t-this.last>650||t<this.last))this.reset();
  this.last=t;
  if(this.exercise==='plank'){
   if(phase!=='hold'){this.holdStart=null;return {rep:0,seconds:0}}
   if(this.holdStart===null)this.holdStart=t;
   return {rep:0,seconds:Math.min(60,(t-this.holdStart)/1000)};
  }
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
