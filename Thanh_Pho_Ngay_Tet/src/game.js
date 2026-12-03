import {spawnPark,inParkLake,parkLoop} from './maps/spawn-park.js';
import {streets,coast,shoreX,dock,parks} from './maps/bay-layout.js';
import {Renderer,clamp,mix,color} from './core/engine.js';
import {createFleet,drive} from './vehicles.js';
import {CanvasRenderer} from './core/software.js';
import {jump,settle,stepVertical} from './core/motion.js';
import {loadColladaCity} from './maps/collada-city.js';
import {loadGeography,importGeography,buildGeographicCity,mapBounds,waterAt,drawGeography} from './maps/geography.js';
import {buildOutside,buildInside,avatar,positionAvatar,homes,landmarks} from './world.js';

const $=id=>document.getElementById(id);
const canvas=$('world');
const timeFormat=new Intl.NumberFormat('en',{minimumIntegerDigits:2,useGrouping:false});
const rainCanvas=$('rain-fx');
const rainContext=rainCanvas.getContext('2d');
const dialogs=[$('conversation'),$('city-map'),$('help')];
const touch=matchMedia('(pointer: coarse)');
const spawn={...spawnPark.spawn};
const outdoorView={yaw:.18,pitch:.38,distance:28};
const insideView={yaw:0,pitch:.72,distance:19};
const player={...spawn,phase:1.4,y:0,vy:0,grounded:true};
const camera={...outdoorView,x:spawn.x,z:spawn.z};
const keys=new Set();
const joystick={x:0,z:0,pointer:null};
const pointers=new Map();
const greetings=new Set(), visits=new Set(), finds=new Set();
const interiorScenes=new Map();
const weatherNames={sun:'Nắng nhẹ',cloud:'Nhiều mây',rain:'Mưa xuân'};
const movementKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight']);
let renderer, city, playerModel, characters;
let fleet=[], riding=null;
let scene, home=null, returnPoint=null, transition=null, dialogCallback=null, nearby=null, noticeTimer;
let gameMinute=510, weatherMode='auto', wet=0,lastFrame=0,visualTime=0,lastMinimap=0,animation;
let markersText='', projectedMarker=null;

function uiText(el,text) {
  if(el.textContent!==text)el.textContent=text;
}
function tell(text) {
  const el=$('notice');
  el.textContent=text;
  el.hidden=false;
  clearTimeout(noticeTimer);
  noticeTimer=setTimeout(()=>el.hidden=true,3000);
}
function setClimate(open) {
  $('climate-menu').hidden=!open;
  $('climate-button').setAttribute('aria-expanded',String(open));
}
function activeDialog(){return dialogs.find(dialog=>dialog.open);}
function resetInput(){
  keys.clear();
  joystick.x=joystick.z=0;
  joystick.pointer=null;
  $('stick').style.transform='';
  pointers.clear();
  canvas.classList.remove('dragging');
}
function openDialog(dialog){
  if(activeDialog()||transition)return;
  setClimate(false);
  resetInput();
  dialog.showModal();
}
function showDialogue(place,speaker,lines,label,callback){
  $('conversation-place').textContent=place;
  $('speaker').textContent=speaker;
  $('dialogue-lines').replaceChildren(...lines.map((line,i)=>{
    const p=document.createElement('p');
    if(lines.length>1&&i===0)p.className='player-line';
    p.textContent=line;
    return p;
  }));
  $('dialog-action').textContent=label;
  dialogCallback=callback;
  openDialog($('conversation'));
  $('dialog-action').focus();
}
function replaceDialogue(lines,label,callback){
  const container=$('dialogue-lines');
  container.replaceChildren(...lines.map((line,i)=>{
    const p=document.createElement('p');
    p.className=i===0?'player-line':'';
    p.textContent=line;
    return p;
  }));
  $('dialog-action').textContent=label;
  dialogCallback=callback;
}
function visit(target) {
  returnPoint={x:player.x,z:player.z,y:player.y,angle:player.angle,yaw:camera.yaw,pitch:camera.pitch,distance:camera.distance};
  startTransition(target.house,()=>{
    home=target;
    scene=interiorScenes.get(target.id);
    visits.add(target.id);
    Object.assign(player,{x:2.7,z:5.8,angle:0});
    settle(player,0);
    Object.assign(camera,insideView,{x:player.x,z:player.z,y:0});
    tell('Dạo quanh nhà và đến gần đồ vật để xem.');
  });
}
function leave(){
  startTransition(city.geography||city.modelCity?'Phan Rang–Tháp Chàm':'Phố Tết',()=>{
    home=null;
    scene=city;
    Object.assign(player,{x:returnPoint.x,z:returnPoint.z,angle:returnPoint.angle});
    settle(player,city.modelCity?(city.surface(player.x,player.z,returnPoint.y+.3)?.y??returnPoint.y):0);camera.y=player.y;
    Object.assign(camera,{x:player.x,z:player.z,yaw:returnPoint.yaw,pitch:returnPoint.pitch,distance:returnPoint.distance});
    tell('Bạn đã trở lại đường phố.');
  });
}
function startTransition(label,arrive){
  activeDialog()?.close();
  setClimate(false);
  resetInput();
  $('notice').hidden=true;
  $('loading-title').textContent='Đang đến '+label+'…';
  $('loading-progress').style.width='0%';
  $('loading').hidden=false;
  transition={elapsed:0,arrive};
}
function greet(target){
  const invitation=()=>visit(target);
  if(greetings.has(target.id)){
    showDialogue(target.house.toLocaleUpperCase('vi'),target.name,[target.welcome],'Vào nhà',invitation);
    return;
  }
  showDialogue(target.house.toLocaleUpperCase('vi'),target.name,['Chào con! Năm mới tới rồi, con ghé chúc Tết à?'],'Chúc Tết',()=>{
    greetings.add(target.id);
    replaceDialogue([target.greeting,target.welcome],'Vào nhà',invitation);
  });
}
function reveal(item){
  finds.add(home.id);
  showDialogue(home.house.toLocaleUpperCase('vi'),item.label,[home.discovered],'Xong',()=>$('conversation').close());
}

const insideNpc={x:4.74,z:-3.35,y:2.88,type:'host'};
const exit={x:0,z:8.13,y:.79,label:'Ra đường',type:'exit'};
function currentPoints() {
  if(riding)return [riding];
  if(!home)return [...homes.map(h=>({...h,y:2.97,label:h.name,type:'greet'})),...fleet];
  const objectPos={
    mai:{x:-.52,z:2.65,y:1.72},
    lan:{x:-.52,z:2.65,y:1.72},
    phuc:{x:-8.45,z:4.8,y:3.47},
    tuan:{x:-8.45,z:4.8,y:3.47}
  };
  const object=objectPos[home.id]||{x:-.52,z:2.65,y:1.72};
  return [{...insideNpc,label:home.name},{...object,label:home.object,type:'item'},exit];
}
function nearestPoint() {
  let best=null, bestDist=Infinity;
  for(const item of currentPoints()){
    const distance=Math.hypot(item.x-player.x,item.z-player.z);
    if(distance<bestDist){best=item;bestDist=distance;}
  }
  return {best,bestDist};
}
function useVehicle(vehicle){
  if(!player.grounded)return;
  if(riding){
    // Try both doors, then the rear and front before giving up near a wall.
    const gap=vehicle.radius+.85;
    const angles=[0,Math.PI,Math.PI/2,-Math.PI/2];
    let landing;
    for(const offset of angles){
      const a=vehicle.angle+offset;
      const x=vehicle.x+Math.cos(a)*gap,z=vehicle.z-Math.sin(a)*gap;
      if(!blocked(x,z)){landing={x,z};break;}
    }
    if(!landing){tell('Chỗ này hẹp quá. Hãy đưa xe ra chỗ trống để xuống.');return;}
    Object.assign(player,landing);
    vehicle.velocity=0;
    riding=null;
  }else{
    riding=vehicle;
    Object.assign(player,{x:vehicle.x,z:vehicle.z,angle:vehicle.angle});
    tell(vehicle.name+' · Tiến/lùi và rẽ bằng WASD hoặc cần cảm ứng.');
  }
  uiText($('movement-label'),riding?'Lái xe':'Đi bộ');
  $('jump-button').hidden=!!riding;
  $('run-button').hidden=!!riding;
  updateAction();
}
function interact() {
  if(!nearby||activeDialog()||transition)return;
  const item=nearby;
  if(item.type==='vehicle')useVehicle(item);
  if(item.type==='greet')greet(item);
  if(item.type==='exit')leave();
  if(item.type==='item')reveal(item);
  if(item.type==='host'){
    showDialogue(home.house.toLocaleUpperCase('vi'),home.name,[home.inside],'Xong',()=>$('conversation').close());
  }
}
const itemName=label=>label[0].toLocaleLowerCase('vi')+label.slice(1);
function actionText(item){
  if(item.type==='vehicle')return (riding?'Xuống xe · ':'Lái ')+item.name;
  if(item.type==='greet')return (greetings.has(item.id)?'Ghé lại nhà ':'Chúc Tết ')+item.name;
  if(item.type==='host')return 'Trò chuyện với '+item.label;
  if(item.type==='item')return (finds.has(home.id)?'Xem lại ':'Xem ')+itemName(item.label);
  return 'Ra đường';
}

function locationName(){
  if(home)return home.house;
  if(city.modelCity)return 'Phan Rang–Tháp Chàm · mô hình 3D';
  if(city.geography){
    const closest=city.landmarks.reduce((best,p)=>Math.hypot(p.x-player.x,p.z-player.z)<Math.hypot(best.x-player.x,best.z-player.z)?p:best,city.landmarks[0]);
    return Math.hypot(closest.x-player.x,closest.z-player.z)<25?closest.name:'Phan Rang–Tháp Chàm';
  }
  return (city.landmarks||landmarks).reduce((a,b)=>Math.hypot(player.x-a.x,player.z-a.z)<
    Math.hypot(player.x-b.x,player.z-b.z)?a:b).name;
}
const questChain = [
  {id:'first_greet',title:'Ghé nhà chúc Tết',requires:[],
    detail:'Dạo công viên rồi mở bản đồ M, tìm nhà Bà Mai ở Quảng trường Xuân.',
    done: ()=>visits.has('mai')},
  {id:'west_quarter',title:'Khám phá Phố Tết',requires:['first_greet'],
    detail:'Qua Phố Tết về phía tây để tìm nhà Ông Phúc.',
    done: ()=>visits.has('phuc')},
  {id:'park_visit',title:'Thăm Công viên Hoa Xuân',requires:['first_greet'],
    detail:'Tìm nhà Cô Lan gần Công viên Hoa Xuân.',
    done: ()=>visits.has('lan')},
  {id:'old_town',title:'Ghé nhà Chú Tuấn',requires:['west_quarter'],
    detail:'Tìm nhà Chú Tuấn ở khu phố cũ phía tây.',
    done: ()=>visits.has('tuan')},
  {id:'full_tour',title:'Một vòng chúc Tết',requires:['first_greet','west_quarter','park_visit','old_town'],
    detail:'Ghé thăm cả bốn nhà trong xóm.',
    done: ()=>visits.size>=homes.length},
];
function completedQuests(){return new Set(questChain.filter(q=>q.done()).map(q=>q.id));}
function activeQuest(){
  const done=completedQuests();
  return questChain.find(q=>!q.done()&&q.requires.every(r=>done.has(r)))||null;
}
function updateQuest() {
  uiText($('place').lastElementChild,locationName());
  uiText($('quest-count'),visits.size+' / '+homes.length);
  $('quest-fill').style.width=(visits.size/homes.length*100)+'%';
  if(home){
    uiText($('quest-title'),'Ghé '+home.house.replace('Nhà ','nhà '));
    uiText($('quest-detail'),finds.has(home.id)?'Ra cửa khi bạn muốn trở lại phố.':'Thử trò chuyện với '+home.name+' hoặc khám phá '+itemName(home.object)+'.');
    return;
  }
  const quest=activeQuest();
  if(!quest){
    uiText($('quest-title'),'Một vòng chúc Tết');
    uiText($('quest-detail'),'Bạn đã ghé cả bốn nhà. Hãy dạo bãi biển và bến cảng!');
  } else {
    uiText($('quest-title'),quest.title);
    uiText($('quest-detail'),quest.detail);
  }
}
function updateAction(){
  const {best,bestDist}=nearestPoint();
  const reach=home ? 2.85 : 3.5;
  nearby=bestDist<reach?best:null;
  $('action').hidden=!nearby||!!transition;
  if(nearby)uiText($('action-label'),actionText(nearby));
  const range=home?9.5:36;
  projectedMarker=!riding&&bestDist<range&&!transition?best:null;
}

function blocked(x,z,pad=.48){
  if(home&&(x< -10.66||x>10.66||z< -8.22||z>8.35))return true;
  if(!home){
    if(city.modelCity){
      const next=city.surface(x,z,player.y+.3);
      return !next||next.water||!next.walkable||city.wallAt(x,z,player.y);
    }
    if(city.geography){
      const [west,east,north,south]=mapBounds;
      if(x<west+1||x>east-1||z<north+1||z>south-1||waterAt(city.geography,x,z))return true;
    }else{
    if(inParkLake(x,z,pad))return true;
    if(x-pad< -322||z-pad< -238||z+pad>172)return true;
    const onPier=!riding && Math.abs(z-dock.z)<3.1 && x<dock.x+20;
    if(x+pad>shoreX(z)&&!onPier)return true;
    if(fleet.some(v=>v!==riding&&Math.hypot(x-v.x,z-v.z)<pad+v.radius))return true;
    if(riding&&homes.some(h=>Math.hypot(x-h.x,z-h.z)<pad+.42))return true;
    }
  }
  return scene.collisions.some(obstacle=>
    Math.abs(x-obstacle.x)<obstacle.w/2+pad&&Math.abs(z-obstacle.z)<obstacle.d/2+pad);
}
function move(dt){
  if(activeDialog()||transition)return false;
  let x=joystick.x,z=joystick.z;
  if(keys.has('KeyW')||keys.has('ArrowUp'))z-=1;
  if(keys.has('KeyS')||keys.has('ArrowDown'))z+=1;
  if(keys.has('KeyA')||keys.has('ArrowLeft'))x-=1;
  if(keys.has('KeyD')||keys.has('ArrowRight'))x+=1;
  if(riding){
    drive(riding,dt,-z,x,blocked);
    Object.assign(player,{x:riding.x,z:riding.z,angle:riding.angle});
    return false;
  }
  const vectorLength=Math.hypot(x,z);
  if(vectorLength<.05)return false;
  const dx=(Math.cos(camera.yaw)*x-Math.sin(camera.yaw)*z)/Math.max(vectorLength,1);
  const dz=(Math.sin(camera.yaw)*x+Math.cos(camera.yaw)*z)/Math.max(vectorLength,1);
  const running=keys.has('ShiftLeft')||keys.has('ShiftRight')||$('run-button').getAttribute('aria-pressed')==='true';
  const speed=running?8:4.5;
  const oldX=player.x,oldZ=player.z;
  const steps=Math.max(1,Math.ceil(speed*dt/.2)), stepSize=speed*dt/steps;
  for(let i=0;i<steps;i++){
    const nx=player.x+dx*stepSize,nz=player.z+dz*stepSize;
    if(!blocked(nx,player.z))player.x=nx;
    if(!blocked(player.x,nz))player.z=nz;
    if(!home&&city.modelCity&&player.grounded){const floor=city.surface(player.x,player.z,player.y+.3);if(floor&&Math.abs(floor.y-player.y)<=.3)player.y=floor.y;}
  }
  const aim=Math.atan2(-dx,-dz);
  player.angle+=Math.atan2(Math.sin(aim-player.angle),Math.cos(aim-player.angle))*Math.min(1,dt*16);
  return Math.hypot(player.x-oldX,player.z-oldZ)>.008;
}
function requestJump(){
  if(activeDialog()||transition||!$('climate-menu').hidden)return;
  if(!riding)jump(player);
}
function verticalMotion(dt){
  if(activeDialog()||transition)return;
  const steps=Math.max(1,Math.ceil(dt/.016));
  for(let i=0;i<steps;i++){
    const floor=!home&&city.modelCity?city.surface(player.x,player.z,player.y+.3)?.y:0;
    stepVertical(player,dt/steps,floor??null);
  }
}
function cameraPose(dt){
  const follow=1-Math.exp(-dt*7.5);
  camera.x=mix(camera.x,player.x,follow);
  camera.z=mix(camera.z,player.z,follow);
  const sin=Math.sin(camera.yaw),cos=Math.cos(camera.yaw),dist=camera.distance;
  const advance=home?2.2:Math.min(6.6,dist*.15);
  const height=home?1.1:2.05;
  const span=dist*Math.cos(camera.pitch);
  let target=[camera.x+sin*advance,height,camera.z-cos*advance];
  let eye=[target[0]-sin*span,height+dist*Math.sin(camera.pitch),target[2]+cos*span];
  if(!home){
    const pivot=[camera.x,1.76,camera.z];
    for(let t=.06;t<=1.01;t+=.032){
      const x=mix(pivot[0],eye[0],t),z=mix(pivot[2],eye[2],t),y=mix(pivot[1],eye[1],t);
      const obstructed=city.collisions.some(item=>y<item.h+.18&&Math.abs(x-item.x)<item.w/2+.22&&Math.abs(z-item.z)<item.d/2+.22);
      if(obstructed){
        const inset=Math.max(.025,t-.047);
        eye=eye.map((v,i)=>mix(pivot[i],v,inset));
        if(inset<.36)eye[1]=Math.max(eye[1],7.6+3.8*(.36-inset));
        target=[camera.x+sin*advance*inset,height,camera.z-cos*advance*inset];
        break;
      }
    }
  }
    camera.y=mix(camera.y??player.y,player.y,follow);
    eye[1]+=camera.y;target[1]+=camera.y;
    return {eye,target};
}

function skyState(dt){
  const hour=gameMinute/60;
  const sunHeight=Math.sin((hour-6)/24*6.283185);
  const daylight=clamp((sunHeight+.15)*1.95,.025,1);
  const warm=clamp(1-Math.abs(sunHeight)*3.4,0,1)*clamp((sunHeight+.13)*6,0,1);
  let conditions=weatherMode;
  if(conditions==='auto')conditions=['sun','cloud','rain','sun','cloud','rain','sun','cloud'][Math.floor(((hour+1)%24)/3)];
  const wetTarget=conditions==='rain'?1:conditions==='cloud'?.46:0;
  wet=mix(wet,wetTarget,1-Math.exp(-dt*2.7));
  const weatherTone=wet*.73;
  const blend=(a,b,c,t,w)=>color(a).map((v,i)=>mix(mix(v,color(b)[i],t),color(c)[i],w));
  const zenith=blend('283963','9fd6eb','91a9bf',daylight,weatherTone);
  const horizon=blend('666b91','def4ed','ced9d8',daylight,weatherTone).map((v,i)=>mix(v,color('f2bb99')[i],warm*.76*(1-wet)));
  const fog=blend('556587','a9d2cf','a8b9be',daylight,weatherTone);
  const phase=hour<5?'Đêm khuya':hour<7?'Bình minh':hour<11?'Buổi sáng':hour<14?'Buổi trưa':hour<17?'Buổi chiều':hour<19?'Hoàng hôn':'Buổi tối';
  const timeString=timeFormat.format(Math.floor(hour))+':'+timeFormat.format(Math.floor(gameMinute%60));
  uiText($('time'),timeString);
  uiText($('phase'),phase);
  uiText($('weather-name'),weatherNames[conditions]);
  if(document.activeElement!==$('clock-slider'))$('clock-slider').value=Math.floor(gameMinute);
  const icon=conditions==='rain'?'rain':conditions==='cloud'?'cloud':daylight<.15?'moon':'sun';
  if($('weather-icon').getAttribute('href')!=='#'+icon)$('weather-icon').setAttribute('href','#'+icon);
  const rot=(hour-6)/24*6.283185, sunDirection=[-.72*Math.cos(rot),sunHeight,.53];
  const length=Math.hypot(...sunDirection);
  return {daylight:home?.94:daylight,wet:home?0:wet,clock:visualTime,indoor:home?1:0,zenith,horizon,fog,
    sunDirection:home?[-.45,.81,.37]:sunDirection.map(v=>v/length)};
}

const drops=Array.from({length:128},(_,i)=>[Math.sin(i*112.83)*.5+.5,Math.cos(i*83.37)*.5+.5, .45+(i%13)*.039]);
function drawRain(){
  if(home||wet<.45){
    if(!rainCanvas.hidden)rainCanvas.hidden=true;
    return;
  }
  rainCanvas.hidden=false;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(rainCanvas.width!==w||rainCanvas.height!==h){rainCanvas.width=w;rainCanvas.height=h;}
  rainContext.clearRect(0,0,w,h);
  rainContext.strokeStyle='rgba(232,249,255,'+(clamp(wet-.45,0,.55)*.9)+')';
  rainContext.lineWidth=1.18;
  rainContext.beginPath();
  for(const [a,b,c] of drops){
    const x=((a+visualTime*.105*c)%1)*w,y=((b+visualTime*1.28*c)%1)*h;
    rainContext.moveTo(x,y);
    rainContext.lineTo(x-6*c,y-28*c);
  }
  rainContext.stroke();
}

function drawMap(surface,large){
  const ctx=surface.getContext('2d'),w=surface.width,h=surface.height;
  let bounds=city.modelCity?[...city.bounds]:city.geography?mapBounds:large?[-330,108,-245,180]:[player.x-90,player.x+90,player.z-70,player.z+70];
  if(city.modelCity){
    if(!large){const p=home||player;bounds=[p.x-140,p.x+140,p.z-105,p.z+105];}
    const cx=(bounds[0]+bounds[1])/2,cz=(bounds[2]+bounds[3])/2;
    const span=Math.max(bounds[1]-bounds[0],(bounds[3]-bounds[2])*w/h);
    bounds=[cx-span/2,cx+span/2,cz-span*h/w/2,cz+span*h/w/2];
  }
  const X=x=>(x-bounds[0])/(bounds[1]-bounds[0])*w;
  const Z=z=>(z-bounds[2])/(bounds[3]-bounds[2])*h;
  const rectangle=(x,z,wx,dz,tint)=>{
    ctx.fillStyle=tint;ctx.fillRect(X(x),Z(z),X(x+wx)-X(x),Z(z+dz)-Z(z));
  };
  const line=(x1,z1,x2,z2,tint,width)=>{
    ctx.beginPath();ctx.strokeStyle=tint;ctx.lineWidth=width;
    ctx.moveTo(X(x1),Z(z1));ctx.lineTo(X(x2),Z(z2));ctx.stroke();
  };
  if(city.modelCity){ctx.fillStyle='#b7d8df';ctx.fillRect(0,0,w,h);const b=city.bounds;if(large)ctx.drawImage(city.map,X(b[0]),Z(b[2]),X(b[1])-X(b[0]),Z(b[3])-Z(b[2]));else city.drawLocalMap(ctx,bounds);}else if(city.geography){drawGeography(ctx,city.geography,X,Z,large);}else{
  ctx.fillStyle='#a4d4dc';ctx.fillRect(0,0,w,h);
  function shoreline(offset,tint){
    ctx.fillStyle=tint;ctx.beginPath();ctx.moveTo(X(-330),Z(coast[0][1]));
    for(const [x,z] of coast)ctx.lineTo(X(x+offset),Z(z));
    ctx.lineTo(X(-330),Z(coast.at(-1)[1]));ctx.closePath();ctx.fill();
  }
  shoreline(0,'#efdbad');shoreline(-10,'#d9dfbe');
  for(const [x,z,r] of [...parks,[-2,8,26]]){
    ctx.fillStyle=x===-2?'#eddbbb':'#a9c99c';ctx.beginPath();
    ctx.ellipse(X(x),Z(z),X(x+r)-X(x),Z(z+r)-Z(z),0,0,Math.PI*2);ctx.fill();
  }
  ctx.lineJoin='round';ctx.lineCap='round';
  for(const {points,width} of streets){
    ctx.strokeStyle=width<7?'#c8ab93':'#9eafb0';ctx.lineWidth=X(width)-X(0);
    ctx.beginPath();ctx.moveTo(X(points[0][0]),Z(points[0][1]));
    for(const [x,z] of points.slice(1))ctx.lineTo(X(x),Z(z));
    ctx.stroke();
  }
  for(const points of city.accessPaths||[]){
    ctx.strokeStyle='#c3b9a7';ctx.lineWidth=X(6)-X(0);
    ctx.beginPath();ctx.moveTo(X(points[0][0]),Z(points[0][1]));
    for(const [x,z] of points.slice(1))ctx.lineTo(X(x),Z(z));
    ctx.stroke();
  }
  for(const points of [...spawnPark.paths,parkLoop()]){
    ctx.strokeStyle='#e9dcc2';ctx.lineWidth=X(3.8)-X(0);
    ctx.beginPath();ctx.moveTo(X(points[0][0]),Z(points[0][1]));
    for(const [x,z] of points.slice(1))ctx.lineTo(X(x),Z(z));
    ctx.stroke();
  }
  const lake=spawnPark.lake;
  ctx.fillStyle='#70bdc5';ctx.beginPath();
  ctx.ellipse(X(lake.x),Z(lake.z),X(lake.rx)-X(0),Z(lake.rz)-Z(0),0,0,2*Math.PI);ctx.fill();
  for(const b of city.collisions)rectangle(b.x-b.w/2,b.z-b.d/2,b.w,b.d,'#bfab98');
  rectangle(dock.x-21,dock.z-3.6,42,7.2,'#c1a188');
  }
  if(!visits.has('mai')&&!home){
    ctx.setLineDash(large?[6,6]:[4,3]);
    line(player.x,player.z,homes[0].x,homes[0].z,'#bd765b',large?2.5:1.4);
    ctx.setLineDash([]);
  }
  for(const l of city.landmarks||landmarks){
    const label=large?l.name:l.short;
    const x=X(l.x),z=Z(l.z-(large?4:2));
    if(city.geography&&!large)continue;
    ctx.font='800 '+(large?(city.geography?13:22):15)+'px Arial';
    ctx.textAlign='center';
    const width=ctx.measureText(label).width+(large?15:8);
    ctx.fillStyle='#fff4da';
    ctx.beginPath();ctx.roundRect(x-width/2,z-(large?24:15),width,large?32:21,large?6:4);ctx.fill();
    ctx.fillStyle='#34565b';ctx.fillText(label,x,z);
  }
  for(const h of homes){
    const visited=visits.has(h.id), x=X(h.x),z=Z(h.z);
    ctx.fillStyle=visited?'#588a72':'#b85349';
    ctx.strokeStyle='#ffefd2';ctx.lineWidth=large?3:2;
    const r=large?9:6;
    ctx.beginPath();ctx.moveTo(x,z-r);ctx.lineTo(x+r,z);ctx.lineTo(x,z+r);ctx.lineTo(x-r,z);ctx.closePath();ctx.fill();ctx.stroke();
    if(large){
      ctx.font='700 19px Arial';ctx.textAlign='center';
      ctx.fillStyle='#623c38';ctx.fillText(h.house,x,z+30);
    }
  }
  for(const v of fleet){
    ctx.fillStyle='#36597b';
    ctx.fillRect(X(v.x)-3,Z(v.z)-2,6,4);
  }
  const point=home||player;
  const px=clamp(X(point.x),11,w-11),pz=clamp(Z(point.z),11,h-11);
  ctx.save();
  ctx.translate(px,pz);ctx.rotate(-player.angle);
  const r=large?14:9;
  ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(r*.72,r*.66);ctx.lineTo(0,r*.38);ctx.lineTo(-r*.72,r*.66);ctx.closePath();
  ctx.fillStyle='#216875';ctx.strokeStyle='#fff8df';ctx.lineWidth=large?3:2;
  ctx.fill();ctx.stroke();
  ctx.restore();
  const cx=w-(large?31:24),cy=large?36:26;
  ctx.beginPath();ctx.arc(cx,cy,large?22:16,0,Math.PI*2);ctx.fillStyle='#f8f2dc';ctx.fill();
  ctx.textAlign='center';ctx.font='bold '+(large?20:14)+'px Arial';ctx.fillStyle='#49616a';ctx.fillText('B',cx,cy+5);
}
function drawMarker(){
  const marker=$('actor-marker');
  const item=projectedMarker;
  if(!item){marker.hidden=true;return;}
  const projected=renderer.project(item.x,item.y+(!home&&city.modelCity?(city.surface(item.x,item.z)?.y||0):0),item.z);
  if(!projected){marker.hidden=true;return;}
  const visited=visits.has(item.id)||item.type==='item'&&finds.has(home?.id);
  const key=item.label+visited;
  if(markersText!==key){
    const icon=visited?'check':item.type==='exit'?'door':'flower';
    marker.innerHTML='<svg><use href="#'+icon+'"/></svg><span></span>';
    marker.lastElementChild.textContent=item.label;
    markersText=key;
  }
  marker.style.left=projected[0]+'px';marker.style.top=projected[1]+'px';marker.hidden=false;
}
function actorFrames(moving){
  const result=riding&&!riding.bike?[]:positionAvatar(player,playerModel,visualTime,moving);
  if(riding?.bike){
    // Lift the torso onto the saddle and place the feet on either footrest.
    for(const part of result)part.y+=.47;
    result.slice(3).forEach((leg,i)=>{
      const side=i===0?-1:1;
      leg.x+=Math.cos(riding.angle)*side*.22;
      leg.z-=Math.sin(riding.angle)*side*.22;
    });
  }
  for(const part of result)part.y=(part.y||0)+player.y;
  if(home){
    result.push(...positionAvatar({...insideNpc,angle:2.7,phase:3},characters[home.id],visualTime,false));
  }else{
    for(const {mesh,x,z,angle} of fleet)result.push({mesh,x,z,angle});
    for(let i=0;i<homes.length;i++){
      const person=homes[i];
      if(Math.hypot(person.x-player.x,person.z-player.z)>160)continue;
      const near=Math.hypot(person.x-player.x,person.z-player.z)<5;
      const angle=near?Math.atan2(person.x-player.x,person.z-player.z):Math.PI-.17;
      const parts=positionAvatar({...person,angle,phase:i},characters[person.id],visualTime,false);
      const floor=city.modelCity?person.y||0:0;
      for(const part of parts)part.y=(part.y||0)+floor;
      result.push(...parts);
    }
  }
  return result;
}
function frame(now){
  const dt=clamp((now-(lastFrame||now-16))/1000,0,.34);
  lastFrame=now;visualTime+=dt;
  gameMinute=(gameMinute+dt*1.62)%1440;
  if(transition){
    transition.elapsed+=dt;
    $('loading-progress').style.width=(Math.min(1,transition.elapsed/.77)*100)+'%';
    if(transition.elapsed>=.93){
      transition.arrive();
      transition=null;
      $('loading').hidden=true;
    }
  }
  const moving=move(dt);
  verticalMotion(dt);
  const state=skyState(dt);
  const {eye,target}=cameraPose(dt);
  renderer.frame(eye,target,state,scene,actorFrames(moving));
  drawRain();
  updateAction();drawMarker();
  if(now-lastMinimap>95){
    drawMap($('mini-map'),false);
    if($('city-map').open)drawMap($('large-map'),true);
    updateQuest();
    lastMinimap=now;
  }
  animation=requestAnimationFrame(frame);
}

function openMap(){
  drawMap($('large-map'),true);
  openDialog($('city-map'));
}
function bindControls(){
  for(const dialog of dialogs){
    for(const button of dialog.querySelectorAll('.close'))button.addEventListener('click',()=>dialog.close());
    dialog.addEventListener('close',resetInput);
    dialog.addEventListener('click',event=>{if(event.target===dialog){
      const box=dialog.getBoundingClientRect();
      if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)dialog.close();
    }});
  }
  $('dialog-action').addEventListener('click',()=>dialogCallback?.());
  $('action').addEventListener('click',interact);
  $('jump-button').addEventListener('click',requestJump);
  $('run-button').addEventListener('click',()=>{
    const button=$('run-button'),enabled=button.getAttribute('aria-pressed')!=='true';
    button.setAttribute('aria-pressed',String(enabled));
    button.textContent=enabled?'Chạy: Bật':'Chạy nhanh';
  });
  $('map-button').addEventListener('click',openMap);
  $('help-button').addEventListener('click',()=>openDialog($('help')));
  $('climate-button').addEventListener('click',()=>setClimate($('climate-menu').hidden));
  $('phase-buttons').addEventListener('click',event=>{
    if(event.target.dataset.hours)gameMinute=Number(event.target.dataset.hours)*60;
  });
  $('clock-slider').addEventListener('input',event=>gameMinute=Number(event.target.value));
  $('weather-buttons').addEventListener('click',event=>{
    if(!event.target.dataset.weather)return;
    weatherMode=event.target.dataset.weather;
    for(const button of $('weather-buttons').children)button.setAttribute('aria-pressed',String(button.dataset.weather===weatherMode));
  });
  addEventListener('keydown',event=>{
    if(event.altKey||event.ctrlKey||event.metaKey)return;
    const dialog=activeDialog();
    if(dialog){
      if(event.code==='KeyE'&&dialog===$('conversation')&&!event.repeat){
        event.preventDefault();dialogCallback?.();
      }
      if(event.code==='KeyM'&&dialog===$('city-map')&&!event.repeat)dialog.close();
      return;
    }
    if(transition)return;
    if(event.code==='Space'&&!event.target.closest('button,input,a,select,textarea')){event.preventDefault();if(!event.repeat)requestJump();return;}
    if(event.code==='Escape'&&!$('climate-menu').hidden){setClimate(false);$('climate-button').focus();}
    if(event.target===$('clock-slider')&&event.code.startsWith('Arrow'))return;
    if(movementKeys.has(event.code)||event.code.startsWith('Shift')){
      keys.add(event.code);
      event.preventDefault();
    }
    if(event.repeat)return;
    if(event.code==='KeyM')openMap();
    if(event.code==='KeyE'){event.preventDefault();if(!event.repeat)interact();}
  });
  addEventListener('keyup',event=>keys.delete(event.code));
  addEventListener('blur',resetInput);
  touch.addEventListener('change',()=>{$('joystick').hidden=!touch.matches;});
  $('joystick').hidden=!touch.matches;

  canvas.addEventListener('contextmenu',event=>event.preventDefault());
  canvas.addEventListener('pointerdown',event=>{
    if(event.button!==0&&event.button!==2)return;
    setClimate(false);
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    canvas.classList.add('dragging');
  });
  canvas.addEventListener('pointermove',event=>{
    const old=pointers.get(event.pointerId);
    if(!old)return;
    const point={x:event.clientX,y:event.clientY};
    if(pointers.size===1){
      // Touch and mouse must rotate in the same direction.
      camera.yaw+=(point.x-old.x)*.0061;
      camera.pitch=clamp(camera.pitch+(point.y-old.y)*.0051,home?.48:.11,home?1.16:1.29);
    }else if(pointers.size===2){
      const [other]=[...pointers.values()].filter(value=>value!==old);
      const before=Math.hypot(old.x-other.x,old.y-other.y);
      const after=Math.hypot(point.x-other.x,point.y-other.y);
      zoom((before-after)*.95);
    }
    pointers.set(event.pointerId,point);
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{
    pointers.delete(e.pointerId);
    if(pointers.size===0)canvas.classList.remove('dragging');
  });
  function zoom(delta){
    camera.distance=clamp(camera.distance*Math.exp(delta*.0025),home?9:4,home?29:city.modelCity?120:70);
  }
  canvas.addEventListener('wheel',event=>{
    event.preventDefault();
    zoom(event.deltaY*(event.deltaMode===1?15:1));
  },{passive:false});

  const control=$('joystick');
  const updateStick=event=>{
    const box=control.getBoundingClientRect(),x=event.clientX-box.left-box.width/2,z=event.clientY-box.top-box.height/2;
    const range=box.width*.34, scale=Math.max(range,Math.hypot(x,z));
    joystick.x=x/scale;joystick.z=z/scale;
    $('stick').style.transform='translate('+joystick.x*range+'px,'+joystick.z*range+'px)';
  };
  control.addEventListener('pointerdown',event=>{
    if(joystick.pointer!==null)return;
    event.preventDefault();
    joystick.pointer=event.pointerId;control.setPointerCapture(event.pointerId);
    updateStick(event);
  });
  control.addEventListener('pointermove',event=>{if(joystick.pointer===event.pointerId)updateStick(event);});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])control.addEventListener(event,e=>{
    if(joystick.pointer===e.pointerId){joystick.x=joystick.z=0;joystick.pointer=null;$('stick').style.transform='';}
  });
}
function showError(message){
  $('loading-title').textContent=message;
  $('loading-progress').parentElement.hidden=true;
  $('loading').hidden=false;
}

$('retry-map').addEventListener('click',()=>location.reload());
$('import-map').addEventListener('change',async event=>{
  const file=event.target.files[0];
  if(!file)return;
  try{
    importGeography(await file.text());
    const url=new URL(location.href);url.searchParams.delete('demo');url.searchParams.set('source','osm');location.replace(url.href);
  }catch(error){$('import-map-error').textContent=error.message;event.target.value='';}
});

try{
  $('loading').hidden=false;
  $('loading-title').textContent='Đang dựng thành phố…';
  $('loading-progress').style.width='20%';
  const demo=new URLSearchParams(location.search).get('source')!=='dae';
  const useOsm=new URLSearchParams(location.search).get('source')==='osm';
  const geography=useOsm?await loadGeography():null;
  if(!geography&&useOsm){
    $('map-load-actions').hidden=false;
    throw new Error('Chưa có dữ liệu Phan Rang–Tháp Chàm. Thử tải lại hoặc nhập tệp bản đồ OSM.');
  }
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer=gl?new Renderer(canvas,gl):new CanvasRenderer(canvas);
  city=useOsm?buildGeographicCity(renderer,geography,homes):!demo?await loadColladaCity(renderer,homes):buildOutside(renderer);
  if(geography||city.modelCity){
    Object.assign(player,city.spawn);Object.assign(camera,{x:player.x,z:player.z});
    $('map-title').textContent='Phan Rang–Tháp Chàm';
    $('map-data-status').textContent='Đường, sông và bờ biển: OpenStreetMap. Tỷ lệ 1 đơn vị = 20 m; nhà chúc Tết và công trình trang trí là hư cấu.';
    $('map-source').hidden=false;
    if(city.modelCity){
      Object.assign(outdoorView,{distance:12,pitch:.38});Object.assign(camera,outdoorView,{y:player.y});
      settle(player,city.spawn.y);
      $('map-data-status').textContent='Mô hình Phan Rang–Tháp Chàm do bạn cung cấp · '+city.triangleCount.toLocaleString('vi')+' tam giác. Công trình theo mô hình tác giả; điểm chúc Tết là hư cấu.';
      $('map-source').replaceChildren();
      const source=document.createElement('a');source.href='https://3dwarehouse.sketchup.com/model/35598de9-1ff4-4f83-a6ce-90f6f06a67da';source.textContent='Nguồn: Saigon 3D City / 3D Warehouse';source.target='_blank';source.rel='noopener noreferrer';$('map-source').append(source);
    }
    $('quest-detail').textContent='Tìm Bà Mai tại điểm chúc Tết gần vị trí xuất phát.';
    questChain[0].detail='Tìm Bà Mai tại điểm chúc Tết gần vị trí xuất phát.';
    questChain[1].detail='Mở bản đồ và tìm điểm chúc Tết của Ông Phúc.';
    questChain[2].title='Ghé thăm Cô Lan';questChain[2].detail='Mở bản đồ và tìm điểm chúc Tết của Cô Lan.';
    questChain[3].detail='Mở bản đồ và tìm điểm chúc Tết của Chú Tuấn.';
  }else{
    fleet=createFleet(renderer);
    tell('Chào mừng đến Công viên Hồ Xuân. Nhấn M để xem đường ra phố.');
    $('map-data-status').textContent='Thành phố hư cấu tự dựng với khu dân cư, trung tâm, công viên và bãi biển.';
    $('place').lastElementChild.textContent=spawnPark.name;
  }
  scene=city;
  for(const house of homes)interiorScenes.set(house.id,buildInside(renderer,house));
  playerModel=avatar(renderer,'d36d5a','f3ca79');
  characters=Object.fromEntries(homes.map(h=>[h.id,avatar(renderer,h.coat,h.trim,true)]));
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();cancelAnimationFrame(animation);
    showError('Đồ họa 3D bị gián đoạn. Hãy tải lại trang để chơi tiếp.');
  });
  bindControls();
  $('loading').hidden=true;
  animation=requestAnimationFrame(frame);
}catch(error){
  console.error(error);
  $('map-load-actions').hidden=false;
  showError(error.message||'Không mở được bản đồ. Hãy tải lại trang để thử lại.');
}
