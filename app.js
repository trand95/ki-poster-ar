'use strict';
window.stimmPegel = [0,0,7,32,43,28,95,100,95,16,31,100,100,26,3,7,84,100,96,60,18,1,0,0,0,0,0,34,92,70,31,71,77,43,53,12,3,67,83,60,17,15,40,67,83,83,32,49,25,19,43,100,87,80,25,3,15,100,100,100,89,98,92,91,70,5,42,89,85,15,33,33,98,84,46,93,92,61,27,54,32,11,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,5,65,93,80,34,44,47,25,45,100,99,98,38,8,36,24,0,36,100,100,83,73,44,15,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,45,66,25,7,3,39,100,100,100,100,100,52,79,100,100,22,3,20,83,83,56,23,1,0,0,0,0,1,62,79,14,45,65,25,14,3,16,86,67,84,99,99,100,46,20,17,1,13,42,82,86,46,34,15,0,17,64,28,12,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,38,70,23,12,0,17,41,100,100,94,16,58,100,100,61,37,52,99,80,9,6,12,60,64,54,20,6,0,0,0,0,0,74,100,68,23,44,94,50,52,14,6,96,53,46,34,91,88,15,30,56,32,5,12,57,29,58,68,45,70,51,54,8,13,32,86,80,40,17,22,4,20,30,56,39,6,9,84,100,81,19,1,42,49,20,6,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,67,100,100,64,35,100,40,73,100,88,54,7,66,82,92,95,93,100,92,47,86,98,97,100,44,3,1,15,15,72,100,40,3,4,7,58,81,47,100,100,39,27,63,95,44,7,38,42,35,100,82,54,4,6,45,70,36,61,8,21,19,83,96,41,54,54,36,85,23,15,18,78,100,100,85,48,51,10,87,94,53,49,53,11,0,5,1,0,0,0,0,1,33,42,11,3,65,100,82,50,90,60,54,25,27,3,17,93,64,58,17,57,85,39,16,21,7,3,8,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,28,92,100,88,7,12,15,66,100,85,12,24,100,23,27,97,83,92,67,85,88,88,79,56,85,58,9,53,93,68,45,43,16,69,58,46,25,22,2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,19,100,91,11,80,94,89,69,27,49,67,55,14,13,15,85,100,100,22,6,96,71,17,19,28,94,78,42,59,35,4,22,58,100,93,80,84,31,4,9,97,17,15,31,95,65,21,16,7,73,100,31,5,8,5,1,0,0,0,0,4,90,100,87,51,35,31,13,5,96,100,100,88,54,75,98,28,11,65,66,27,31,47,30,84,88,84,87,63,6,6,12,38,90,100,83,78,92,27,9,11,5,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0];
const byId = id => document.getElementById(id);
const needs = {
  a: ['Autonomie', 'Ich erlebe mein Handeln als selbst gewählt und kann dahinterstehen.', 'Mira lässt sich von einer KI drei Ideen für ihr Referat geben. Sie verwirft zwei und erklärt, warum die dritte zu ihrer Frage passt.', 'Welche Entscheidung bleibt bei Mira?'],
  k: ['Kompetenz', 'Ich erlebe, dass ich eine Herausforderung durch mein eigenes Handeln bewältigen kann.', 'Elias bittet um einen Hinweis zu einer Rechenaufgabe. Danach löst er eine ähnliche Aufgabe selbst und erklärt seinen Weg.', 'Woran könnte Elias seinen Fortschritt erkennen?'],
  s: ['Soziale Eingebundenheit', 'Ich fühle mich anderen Menschen verbunden und erlebe, dass wir füreinander wichtig sind.', 'Nach einem Streit probiert Sam mit einer KI einen ersten Satz aus. Dann sucht Sam das Gespräch mit der Freundin und hört ihre Sicht.', 'In welchem Moment wird die Beziehung wechselseitig?']
};
const audio = byId('audio');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let modeChosen = false;
let scene = 'A', need = 'a', mode = '2', frame = null, timer = null, frameReady = false, audioTick = 0;
const status = text => { byId('status').textContent = text; };
function inform(data) {
  if (frame && frameReady) frame.contentWindow.postMessage(data, location.origin);
}
function choice(id, value) { byId(id).setAttribute('aria-pressed',String(value)); }
function drawNeed(key) {
  if (!(key in needs)) return;
  need = key;
  const [name,meaning,example,question] = needs[key];
  const article = byId('needText');
  article.querySelector('h3').textContent=name;
  article.querySelector('.meaning').textContent=meaning;
  article.querySelector('.example').textContent=example;
  article.querySelector('.question').textContent=question;
  document.querySelectorAll('[data-need]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.need===key)));
  inform({type:'state',scene,need});
}
function setScene(next) {
  if (next !== scene) { audio.pause(); audio.currentTime=0; }
  scene=next;
  const isA=scene==='A';
  choice('sceneA',isA); choice('sceneC',!isA);
  byId('panelA').hidden=!isA; byId('panelC').hidden=isA;
  byId('robot').hidden=!isA; byId('flatNeeds').hidden=isA;
  byId('rotation').hidden=isA || mode==='2';
  inform({type:'state',scene,need});
}
function setMode(next, message) {
  clearTimeout(timer);
  if (frame) { frame.remove(); frame=null; }
  frameReady=false;
  if (next!=='2' && !['http:','https:'].includes(location.protocol)) {
    next='2'; message='Für 3D und AR die Webseite über HTTPS oder localhost öffnen. Hier kannst du beide Stationen in 2D erkunden.';
  }
  if (next==='AR' && (!isSecureContext || !navigator.mediaDevices?.getUserMedia)) {
    next='2'; message='Hier ist keine Kamera verfügbar. Für AR die Webseite im Handybrowser über HTTPS öffnen. Beide Stationen sind in 2D bereit.';
  }
  mode=next;
  ['2','3','AR'].forEach(m=>choice('mode'+m,m===mode));
  byId('modeAR').textContent=mode==='AR'?'Kamera beenden':'AR-Kamera starten';
  byId('rotation').hidden=mode==='2' || scene==='A';
  byId('flat').hidden=mode!=='2';
  if (mode==='2') { status(message || 'Die 2D-Ansicht funktioniert ohne Kamera.'); return; }
  status(mode==='AR'?'Kamera freigeben und das quadratische Werkstattbild anvisieren.':'3D-Ansicht wird geladen …');
  frame=document.createElement('iframe');
  frame.title=mode==='AR'?'AR mit lokal verarbeiteter Kamera':'Interaktives 3D-Modell';
  if (mode==='AR') frame.allow='camera';
  frame.src='szene.html#'+mode;
  byId('stage').append(frame);
  timer=setTimeout(()=>setMode('2','Die Ansicht konnte nicht starten. Du kannst sie erneut wählen oder in 2D fortfahren.'),60000);
}
function mouth(level) {
  byId('mouth').style.setProperty('--jaw',String(1+level*2.7));
  inform({type:'voice',level});
}
function tick() {
  const pos=Math.floor(audio.currentTime*25);
  const envelope=window.stimmPegel || [];
  mouth(motion.matches?0:(envelope[pos]||0)/100);
  if (!audio.paused && !audio.ended) audioTick=requestAnimationFrame(tick);
}
byId('voiceBtn').onclick=async () => {
  if (!audio.paused) { audio.pause(); audio.currentTime=0; return; }
  try { await audio.play(); }
  catch { byId('transcript').open=true; status('Die Audiowiedergabe ist hier nicht verfügbar. Der Monolog ist zum Mitlesen geöffnet.'); }
};
audio.addEventListener('play',()=>{byId('voiceBtn').textContent='■ Stimme stoppen'; cancelAnimationFrame(audioTick);tick();});
function silent() {cancelAnimationFrame(audioTick);mouth(0);byId('voiceBtn').textContent='▶ Stimme starten';}
audio.addEventListener('pause',silent);
audio.addEventListener('ended',silent);
byId('sceneA').onclick=()=>setScene('A');
byId('sceneC').onclick=()=>{
  setScene('C');
  if (!modeChosen && mode==='2' && ['http:','https:'].includes(location.protocol)) {
    modeChosen=true; setMode('3');
  }
};
byId('mode2').onclick=()=>{modeChosen=true;setMode('2');};
byId('mode3').onclick=()=>{modeChosen=true;setMode('3');};
byId('modeAR').onclick=()=>{modeChosen=true;setMode(mode==='AR'?'2':'AR');};
byId('turnL').onclick=()=>inform({type:'turn',angle:-0.35});
byId('turnR').onclick=()=>inform({type:'turn',angle:0.35});
document.querySelectorAll('[data-need]').forEach(b=>b.onclick=()=>drawNeed(b.dataset.need));
window.addEventListener('message',e=>{
  if (!frame || e.source!==frame.contentWindow || e.origin!==location.origin) return;
  const msg=e.data;
  if (msg.type==='ready') {
    frameReady=true; clearTimeout(timer); inform({type:'state',scene,need});
    status(mode==='3'?'3D ohne Kamera. Mit dem Finger oder der Maus drehen.':'Suche das ganze Werkstattbild bei gleichmäßigem Licht.');
  } else if (msg.type==='tracking') {
    status(msg.found?'Werkstattbild erkannt. Die Figur oder das Modell sitzt auf dem Bild.':'Bild aus dem Blick. Richte die Kamera wieder auf das Werkstattbild.');
  } else if (msg.type==='need') { drawNeed(msg.key); }
  else if (msg.type==='failed') {
    setMode('2',mode==='AR'?'AR konnte nicht starten. Prüfe die Kamerafreigabe im Browser. Beide Stationen sind in 2D bereit.':'3D ist auf diesem Gerät nicht verfügbar. Beide Stationen sind in 2D bereit.');
  }
});
function suspend() {
  if (mode==='AR') setMode('2','Die Kamera ist beendet.');
  audio.pause();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();});
window.addEventListener('pagehide',suspend);
drawNeed('a');

