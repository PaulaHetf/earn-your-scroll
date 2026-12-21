import {GOALS,dayKey,fresh,sanitize,done,next,streak,shortcutURL,classify,Detector} from './logic.js?v=3';
const $=id=>document.getElementById(id);
const video=$('video'),canvas=$('canvas'),ctx=canvas.getContext('2d');
const KEY='earn-your-scroll-v1';
const META={
 sit:{name:'Sit-ups',target:'20 Wiederholungen',label:'SU',instruction:'Seitlich filmen: Rücken tief, Knie gebeugt. Aufrichten und wieder ablegen = 1 Wiederholung.'},
 push:{name:'Liegestütze',target:'10 Wiederholungen',label:'LS',instruction:'Seitlich filmen: Körper gerade, Arme strecken, kontrolliert absenken und wieder hochdrücken.'},
 plank:{name:'Plank',target:'60 Sekunden insgesamt',label:'PL',instruction:'Seitlich filmen: Unterarmstütz, Ellenbogen unter den Schultern, Körper gerade. Bei Unterbrechungen pausiert der Timer. Deine gezählten Sekunden bleiben erhalten.'}
};
let storageWarning=false,state=load(),active=next(state),detector=active?new Detector(active,state.plank):null;
let stream=null,model=null,loading=false,running=false,raf=0,generation=0,lastVideo=-1,lastDetect=0,liveSeconds=0,wake=null;
function load(){try{return sanitize(JSON.parse(localStorage.getItem(KEY)||'null'))}catch{storageWarning=true;return fresh()}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch{storageWarning=true}}
function checkDay(){
 const today=dayKey();
 if(state.day!==today){
  stopCamera();state=sanitize(state,today);active=next(state);detector=active?new Detector(active,state.plank):null;liveSeconds=0;save();render();return true;
 }return false;
}
function render(){
 const finished=done(state),completed=Object.keys(GOALS).filter(k=>state[k]>=GOALS[k]).length;
 const pct=Math.round((Math.min(1,state.sit/20)+Math.min(1,state.push/10)+Math.min(1,Math.max(state.plank,liveSeconds)/60))/3*100);
 $('date').textContent=new Intl.DateTimeFormat('de-DE',{weekday:'long',day:'numeric',month:'long'}).format(new Date());
 $('streak').textContent=streak(state.completed);
 $('status').textContent=finished?'Workout geschafft!':'Workout offen';
 $('statusDetail').textContent=finished?'Dein Training für heute ist erledigt.':active?('Als Nächstes: '+META[active].name):'';
 $('dot').classList.toggle('done',finished);$('percent').textContent=pct+'%';$('ring').style.setProperty('--progress',pct+'%');
 $('steps').textContent=completed+' von 3 erledigt';
 const items=$('exercises');
 if(!items.children.length){
  for(const [k,m] of Object.entries(META)){
   const el=document.createElement('article');el.className='exercise';el.id='exercise-'+k;
   el.innerHTML='<div class="ex-icon"></div><div><div class="ex-name"></div><div class="ex-target"></div><div class="bar" role="progressbar" aria-valuemin="0"><span></span></div></div><div class="counter"></div>';
   el.querySelector('.ex-name').textContent=m.name;el.querySelector('.ex-target').textContent=m.target;items.append(el);
  }
 }
 for(const [k,m] of Object.entries(META)){
  const el=$('exercise-'+k),v=k==='plank'?Math.floor(Math.max(state[k],liveSeconds)):state[k],complete=state[k]>=GOALS[k];
  el.classList.toggle('active',active===k);el.classList.toggle('complete',complete);
  el.querySelector('.ex-icon').textContent=complete?'✓':m.label;el.querySelector('.counter').textContent=v+' / '+GOALS[k]+(k==='plank'?' s':'');
  el.querySelector('.bar span').style.width=Math.min(100,v/GOALS[k]*100)+'%';
  el.querySelector('.bar').setAttribute('aria-valuemax',GOALS[k]);el.querySelector('.bar').setAttribute('aria-valuenow',v);el.querySelector('.bar').setAttribute('aria-label',m.name);
 }
 $('cameraTitle').textContent=active?META[active].name:'Challenge abgeschlossen';
 $('instruction').textContent=active?META[active].instruction:'Stark, Paula! Jetzt kannst du deinen Status übertragen.';
 $('start').hidden=running||finished;$('start').disabled=loading;$('start').textContent=loading?'Modell wird geladen …':'Kamera & Workout starten';
 $('stop').hidden=!(running||loading);$('liveBadge').hidden=!running;
 $('lockText').textContent=finished?'Freigabe bereit':'Workout offen';
 $('transfer').hidden=!finished;
 if(finished)$('transfer').href=shortcutURL(state.day);else $('transfer').removeAttribute('href');
 $('unlockInfo').textContent=finished?'Tippe auf „Heute freigeben“, um das heutige Datum an deinen iPhone-Kurzbefehl zu senden.':'Nach dem Workout kannst du die Freigabe an deinen iPhone-Kurzbefehl übertragen.';
 if(storageWarning)$('statusDetail').textContent+=' Lokaler Speicher nicht verfügbar.';
}
function feedback(msg){if($('feedback').textContent!==msg)$('feedback').textContent=msg}
async function loadModel(){
 if(model)return model;
 const version='0.10.14',base='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@'+version;
 const {FilesetResolver,PoseLandmarker}=await import(base+'/vision_bundle.mjs');
 const files=await FilesetResolver.forVisionTasks(base+'/wasm');
 const opts={baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',delegate:'CPU'},runningMode:'VIDEO',numPoses:1,minPoseDetectionConfidence:.6,minPosePresenceConfidence:.6,minTrackingConfidence:.6};
 model=await PoseLandmarker.createFromOptions(files,opts);return model;
}
async function startCamera(){
 checkDay();if(!active||running||loading)return;
 if(!navigator.mediaDevices?.getUserMedia){feedback('Kamera nicht verfügbar. Öffne die HTTPS-Adresse in Safari oder Chrome.');return}
 const gen=++generation;loading=true;render();feedback('Kamerazugriff erlauben …');
 try{
  const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'user'},width:{ideal:640},height:{ideal:480}},audio:false});
  if(gen!==generation){s.getTracks().forEach(t=>t.stop());return}
  stream=s;video.srcObject=s;await video.play();
  if(gen!==generation)return;
  $('camera').classList.add('running');$('placeholder').hidden=true;
  feedback('MediaPipe wird geladen – beim ersten Start ist Internet nötig.');
  await loadModel();if(gen!==generation)return;
  running=true;loading=false;detector=new Detector(active,state.plank);lastVideo=-1;lastDetect=0;render();
  try{const lock=await navigator.wakeLock?.request('screen');if(gen!==generation)lock?.release();else wake=lock}catch{}
  if(gen!==generation)return;
  feedback('Position einnehmen.');raf=requestAnimationFrame(loop);
 }catch(e){if(gen!==generation)return;stopCamera();feedback(e.name==='NotAllowedError'?'Kamerazugriff verweigert. Erlaube ihn in den Website-Einstellungen.':'Kamera oder Modell konnte nicht gestartet werden. Prüfe Internet und Kamerazugriff und versuche es erneut.');console.error(e)}
}
function stopCamera(){
 generation++;cancelAnimationFrame(raf);running=false;loading=false;
 stream?.getTracks().forEach(t=>t.stop());stream=null;video.pause();video.srcObject=null;
 if(wake){wake.release().catch(()=>{});wake=null}
 $('camera').classList.remove('running');$('placeholder').hidden=false;ctx.clearRect(0,0,canvas.width,canvas.height);
 if(active==='plank')save();
 detector?.pause();liveSeconds=0;render();
}
const EDGES=[[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28]];
function draw(points){
 if(canvas.width!==video.videoWidth||canvas.height!==video.videoHeight){canvas.width=video.videoWidth;canvas.height=video.videoHeight}
 ctx.clearRect(0,0,canvas.width,canvas.height);if(!points)return;
 ctx.lineWidth=3;ctx.strokeStyle='#ffa8d0';ctx.fillStyle='#fff';
 for(const [i,j] of EDGES){const a=points[i],b=points[j];if((a?.visibility??0)<.6||(b?.visibility??0)<.6)continue;ctx.beginPath();ctx.moveTo(a.x*canvas.width,a.y*canvas.height);ctx.lineTo(b.x*canvas.width,b.y*canvas.height);ctx.stroke()}
 for(const i of new Set(EDGES.flat())){const p=points[i];if((p?.visibility??0)<.6)continue;ctx.beginPath();ctx.arc(p.x*canvas.width,p.y*canvas.height,3,0,Math.PI*2);ctx.fill()}
}
function loop(t){
 if(!running||checkDay())return;
 try{
  if(video.readyState>=2&&video.currentTime!==lastVideo&&t-lastDetect>=90){
   lastVideo=video.currentTime;lastDetect=t;
   const result=model.detectForVideo(video,t),points=result.landmarks?.[0];
   draw(points);
   const p=classify(points,active,video.videoWidth/video.videoHeight),out=detector.update(p.phase,t);
   if(active==='plank'){
    const previous=Math.floor(state.plank);
    liveSeconds=out.seconds;state.plank=liveSeconds;
    if(Math.floor(liveSeconds)>previous)save();
    if(liveSeconds>=60){state.plank=60;save();advance()}
    else{feedback(p.phase==='hold'?'Halten: '+Math.floor(liveSeconds)+' / 60 s':p.message+' Timer pausiert bei '+Math.floor(liveSeconds)+' / 60 s.');render()}
   }
   else{if(out.rep){state[active]++;save();render();if(state[active]>=GOALS[active])advance();else feedback('Gezählt! '+state[active]+' / '+GOALS[active])}else feedback(p.message)}
  }else if(active==='plank'&&lastDetect&&t-lastDetect>650){detector.pause();render();feedback('Kamerabild unterbrochen. Timer pausiert bei '+Math.floor(state.plank)+' / 60 s.')}
 }catch(e){console.error(e);stopCamera();feedback('Erkennung unterbrochen. Bitte neu starten.');return}
 if(running)raf=requestAnimationFrame(loop);
}
function advance(){
 active=next(state);liveSeconds=0;
 if(!active){if(!state.completed.includes(state.day))state.completed.push(state.day);save();stopCamera();feedback('Alle Übungen abgeschlossen!');$('unlock').scrollIntoView({behavior:'smooth',block:'center'});return}
 detector=new Detector(active,state.plank);feedback('Geschafft! Nächste Übung: '+META[active].name);render();
}
$('start').addEventListener('click',startCamera);
$('stop').addEventListener('click',()=>{stopCamera();feedback('Kamera gestoppt. Wiederholungen und Plank-Zeit bleiben gespeichert.')});
$('transfer').addEventListener('click',e=>{checkDay();if(!done(state)){e.preventDefault();return}if(!/iPhone|iPad|iPod/.test(navigator.userAgent)&&!(/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1)){e.preventDefault();feedback('Die Kurzbefehle-Freigabe funktioniert auf deinem iPhone.');$('unlockInfo').textContent='Öffne diese App auf deinem iPhone, um den Kurzbefehl auszuführen.'}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(running||loading)){stopCamera();feedback('Kamera pausiert. Bitte erneut starten.')}else if(!document.hidden){checkDay();render()}});
window.addEventListener('pagehide',()=>{if(running||loading)stopCamera()});
window.addEventListener('focus',()=>{checkDay();render()});
setInterval(checkDay,1000);render();
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(console.warn);
