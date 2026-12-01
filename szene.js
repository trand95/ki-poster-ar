import * as T from 'three';
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js';

const stage=document.getElementById('raum');
const arMode=location.hash==='#AR';
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const tell=data=>parent.postMessage(data,location.origin);
const failed=()=>tell({type:'failed'});
window.addEventListener('unhandledrejection',failed,{once:true});
let renderer,camera,space,root,tracker,anchor,ready=false,level=0,scene='A';
const robot=new T.Group(), head=new T.Group(), model=new T.Group(), assembly=new T.Group();
const material=(color,metalness=.1)=>new T.MeshStandardMaterial({color,metalness,roughness:.52});
const cream=material(0xffedc4),dark=material(0x153637),brass=material(0xe4a851,.35), joint=material(0x71948b,.36);
const gold=new T.MeshBasicMaterial({color:0xffcb70});
function mesh(parent,geometry,mat,x=0,y=0,z=0) {
  const shape=new T.Mesh(geometry,mat);
  shape.position.set(x,y,z);parent.add(shape);return shape;
}
function rounded(parent,w,h,d,r,mat,x,y,z) {
  return mesh(parent,new RoundedBoxGeometry(w,h,d,3,r),mat,x,y,z);
}
function ball(parent,r,mat,x,y,z) {return mesh(parent,new T.SphereGeometry(r,20,16),mat,x,y,z);}
function rod(parent,a,b,r,mat) {
  const start=new T.Vector3(...a),end=new T.Vector3(...b),delta=end.clone().sub(start);
  const piece=mesh(parent,new T.CylinderGeometry(r,r,delta.length(),12),mat);
  piece.position.copy(start).addScaledVector(delta,.5);
  piece.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());return piece;
}
// The antenna and two inset eyes repeat the robot's silhouette in the print.
robot.add(head);head.position.y=.125;
rounded(head,.43,.32,.27,.078,cream,0,0,0);
rounded(head,.34,.215,.035,.048,dark,0,.002,.138);
const eyes=[-.088,.088].map(x=>rounded(head,.043,.06,.016,.015,gold,x,.03,.164));
const mouth=rounded(head,.062,.009,.012,.004,gold,0,-.055,.165);
rod(head,[.065,.145,0],[.09,.242,0],.012,joint);
ball(head,.035,brass,.09,.257,0);
for(const x of [-.224,.224])ball(head,.043,joint,x,0,0);
rounded(robot,.29,.26,.23,.065,cream,0,-.154,0);
rounded(robot,.09,.073,.014,.017,joint,0,-.13,.124);
for(const x of [-.025,0,.025])rounded(robot,.008,.035,.009,.003,gold,x,-.13,.135);
for(const side of [-1,1]){
  const x=side*.178;
  ball(robot,.039,joint,x,-.105,0);
  const end=[side*.227,side===1?-.039:-.215,.03];
  rod(robot,[x,-.105,0],end,.029,cream);ball(robot,.037,brass,...end);
  rounded(robot,.094,.061,.14,.026,dark,side*.084,-.302,.02);
}
const nodes={};
const placement={a:[0,.248,.055], k:[-.285,-.177,.105], s:[.285,-.177,-.018]};
for(const [a,b] of [['a','k'],['k','s'],['s','a']])rod(model,placement[a],placement[b],.009,joint);
const colors={a:0xf3be64,k:0x9bd5c0,s:0xf49e7c};
const geometry={a:new T.SphereGeometry(.111,32,24), k:new RoundedBoxGeometry(.202,.202,.202,3,.019), s:new T.IcosahedronGeometry(.144,0)};
function label(text) {
  const board=document.createElement('canvas');board.width=128;board.height=128;
  const ctx=board.getContext('2d');ctx.fillStyle='#153637';ctx.beginPath();ctx.arc(64,64,48,0,2*Math.PI);ctx.fill();
  ctx.fillStyle='#fff3d4';ctx.font='bold 70px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,64,67);
  const map=new T.CanvasTexture(board);map.colorSpace=T.SRGBColorSpace;
  const sprite=new T.Sprite(new T.SpriteMaterial({map,depthTest:false,transparent:true}));
  sprite.renderOrder=2;sprite.scale.set(.108,.108,1);return sprite;
}
for(const [key,pos] of Object.entries(placement)){
  const group=new T.Group();group.position.set(...pos);model.add(group);
  const form=mesh(group,geometry[key],material(colors[key]));
  if(key==='k')form.rotation.set(.15,.26,-.1);
  const letter=label(key.toUpperCase());letter.position.set(0,0,.13);group.add(letter);
  const ring=mesh(group,new T.TorusGeometry(.164,.006,8,64),new T.MeshBasicMaterial({color:0xffedc0}));
  group.userData.key=key;nodes[key]={group,ring};
}
function state(msg) {
  scene=msg.scene;robot.visible=scene==='A';model.visible=!robot.visible;
  for(const [key,node] of Object.entries(nodes))node.ring.visible=key===msg.need;
}
function size(){
  if(!ready)return;
  if(arMode){tracker.resize();return;}
  const w=stage.clientWidth,h=stage.clientHeight;
  camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);
}
function turn(angle){(scene==='C'?model:robot).rotation.y+=angle;}
let down=null;
stage.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY,last:e.clientX,drag:false};stage.setPointerCapture(e.pointerId);});
stage.addEventListener('pointermove',e=>{
  if(!down)return;
  if(Math.hypot(e.clientX-down.x,e.clientY-down.y)>6)down.drag=true;
  if(down.drag)turn((e.clientX-down.last)*.012);
  down.last=e.clientX;
});
stage.addEventListener('pointercancel',()=>{down=null;});
stage.addEventListener('pointerup',e=>{
  const tap=down&&!down.drag;down=null;
  if(!tap||!ready||scene!=='C'||(arMode&&!anchor.visible))return;
  const rect=renderer.domElement.getBoundingClientRect();
  const ray=new T.Raycaster();
  ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),camera);
  const hits=ray.intersectObjects(Object.values(nodes).map(n=>n.group),true);
  if(hits.length)tell({type:'need',key:hits[0].object.parent.userData.key});
});
window.addEventListener('message',e=>{
  if(e.origin!==location.origin||e.source!==parent)return;
  if(e.data.type==='state')state(e.data);
  if(e.data.type==='turn')turn(e.data.angle);
  if(e.data.type==='voice')level=e.data.level;
});
function release(){
  ready=false;
  renderer?.setAnimationLoop(null);
  tracker?.controller?.stopProcessVideo();
  tracker?.video?.srcObject?.getTracks().forEach(track=>track.stop());
}
window.addEventListener('pagehide',release);
async function start(){
  if(arMode){
    const {MindARThree}=await import('./vendor/mindar-image-three.prod.js');
    tracker=new MindARThree({container:stage,imageTargetSrc:'./assets/werkstatt.mind',maxTrack:1,uiLoading:'no',uiScanning:'no',uiError:'no'});
    renderer=tracker.renderer;space=tracker.scene;camera=tracker.camera;
    anchor=tracker.addAnchor(0);root=anchor.group;
    anchor.onTargetFound=()=>tell({type:'tracking',found:true});
    anchor.onTargetLost=()=>tell({type:'tracking',found:false});
  }else{
    renderer=new T.WebGLRenderer({alpha:true,antialias:true});
    stage.append(renderer.domElement);
    space=new T.Scene();root=space;camera=new T.PerspectiveCamera(33,1,.01,20);
    camera.position.set(0,.02,1.56);camera.lookAt(0,.015,0);
    document.body.style.background='radial-gradient(ellipse at 38% 36%,#38635b,#183c3b 80%)';
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  assembly.add(robot,model);root.add(assembly);
  if(arMode)assembly.position.z=.19;
  const sky=new T.HemisphereLight(0xfff4da,0xa4c5c6,2.1);
  const sun=new T.DirectionalLight(0xffe6be,2.7);sun.position.set(-1.5,2.5,3);
  space.add(sky,sun);
  state({scene:'A',need:'a'});
  if(arMode)await tracker.start();
  ready=true;size();new ResizeObserver(size).observe(stage);
  renderer.setAnimationLoop(time=>{
    const t=time*.001;
    if(!reduce.matches){
      robot.position.y=.012*Math.sin(t*1.65);
      head.rotation.z=-.055+.043*Math.sin(t*1.2);
      head.rotation.y=.13*Math.sin(t*.87)+.04*level;
      const blink=(t%4.4)>4.21?.2:1;
      for(const eye of eyes)eye.scale.y=blink;
      mouth.scale.y=1+level*3.1;
      for(const node of Object.values(nodes))node.ring.rotation.y=.14*Math.sin(t*1.2);
    }
    renderer.render(space,camera);
  });
  tell({type:'ready'});
}
start().catch(failed);

