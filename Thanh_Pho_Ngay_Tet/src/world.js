import {spawnPark,parkLoop} from './maps/spawn-park.js';
import {connectBuildings,nearAccess,districts} from './building-access.js';
import {buildTower,streetTree} from './skyline.js';
import {Mesh} from './core/engine.js';

import {streets,coast,shoreX,dock,parks} from './maps/bay-layout.js';
export const landmarks = [
  {name:'Khu dân cư An Bình',short:'AN BÌNH',x:-245,z:13},
  {name:'Trung tâm thương mại',short:'TTTM',x:-105,z:-176},
  {name:'Công viên Hoa Xuân',short:'VƯỜN HOA',x:-174,z:115},
  {name:'Quảng trường Xuân',short:'QUẢNG TRƯỜNG',x:0,z:9},
  {name:'Phố chợ Tết',short:'PHỐ CHỢ',x:-91,z:-22},
  {name:'Khu cao tầng',short:'CAO TẦNG',x:-94,z:-130},
  {name:'Bãi biển',short:'BÃI BIỂN',x:shoreX(85)-4,z:85},
  {name:'Bến cảng',short:'BẾN CẢNG',x:dock.x,z:dock.z}
];

export const homes = [
  {id:'mai',name:'Bà Mai',house:'Nhà Bà Mai',x:-20,z:9,coat:'d95758',trim:'faad64',wall:'fae5bb',roof:'cd665a',
    greeting:'Con chúc bà năm mới mạnh khỏe, vui vẻ và an khang ạ!',
    welcome:'Bà cảm ơn con! Vào nhà chơi, uống trà và ăn mứt với bà nhé.',
    inside:'Bà mới pha ấm trà sen. Con cứ đi xem nhà, rồi ghé bàn lấy một miếng mứt nhé!',
    object:'Khay mứt Tết', discovered:'Khay mứt có mứt gừng, dừa và hạt sen. Bà Mai gói thêm một phần để bạn mang về.'},
  {id:'phuc',name:'Ông Phúc',house:'Nhà Ông Phúc',x:-65,z:-6,coat:'397c89',trim:'e8bd73',wall:'f3d0aa',roof:'7fa3a5',
    greeting:'Con chúc ông năm mới dồi dào sức khỏe, vạn sự như ý ạ!',
    welcome:'Cảm ơn con! Ghé vào xem cành mai ông vừa trang trí nhé.',
    inside:'Cây mai này năm nào cũng nở đúng dịp Tết. Ông treo thêm vài bao lì xì cho vui nhà.',
    object:'Chậu mai ngày Tết', discovered:'Một cành mai vàng với những bao lì xì nhỏ. Ông Phúc tặng bạn một bao cầu may.'},
  {id:'lan',name:'Cô Lan',house:'Nhà Cô Lan',x:-147,z:85,coat:'9b6b9e',trim:'f7d78a',wall:'f5e6d0',roof:'b87aa0',
    greeting:'Ồ, con ghé thăm cô đúng lúc quá! Cô Lan mừng tuổi con nhé.',
    welcome:'Vào nhà uống chè trôi nước với cô đi, nóng hổi vừa nấu xong đó!',
    inside:'Cô vừa nấu nồi chè trôi nước thơm lừng. Ghé xem mâm ngũ quả cô bày đầu năm nhé.',
    object:'Mâm ngũ quả',discovered:'Mâm ngũ quả với bưởi, dưa hấu, mãng cầu, dừa và đu đủ. Cô Lan tặng bạn một phong bì đỏ nhỏ.'},
  {id:'tuan',name:'Chú Tuấn',house:'Nhà Chú Tuấn',x:-228,z:10,coat:'2d6e5e',trim:'f2c46d',wall:'eadcc2',roof:'5f8f85',
    greeting:'Chào cháu! Năm mới chúc cháu học giỏi, mạnh khỏe nha.',
    welcome:'Vô nhà đi cháu, chú Tuấn đang viết câu đối cho cả xóm đây.',
    inside:'Chú đang viết câu đối bằng mực đỏ. Mỗi năm chú tặng câu đối cho các gia đình trong xóm.',
    object:'Câu đối đỏ',discovered:'Đôi câu đối viết chữ Hán son đỏ: "Xuân Nhật Tường Hòa – Vạn Sự Hanh Thông". Chú Tuấn tặng bạn một tờ.'}
];

function random(seed) {
  return () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
const choose=(list,rng)=>list[Math.floor(rng()*list.length)];
const gold='efbd59', red='c95151', brick='cb7868', cream='fae9c8', pale='e8d8ba',
  shade='bfbb9f', soil='a27662', sun='fcd772', glass='76a9b7', lamp='547b80';

function patch(m,x,z,w,d,tint,y=.015,glow=0){
  m.quad([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],tint,glow);
}
function disc(m,x,z,r,tint,y=.024,sides=28){
  m.cylinder(x,y,z,r,r,.007,tint,sides);
}
const solid=(c,x,z,w,d,h=3)=>c.push({x,z,w,d,h});
function shadow(m,x,z,rx,rz,tint='c8c2aa',y=.05){
  for(let j=0;j<14;j++){
    const a=j/14*6.2832,b=(j+1)/14*6.2832;
    m.face([x,y,z],[x+Math.cos(b)*rx,y,z+Math.sin(b)*rz],[x+Math.cos(a)*rx,y,z+Math.sin(a)*rz],tint);
  }
}

function lantern(m,x,y,z,size=.28){
  m.sphere(x,y,z,size*1.13,size*.9,size,red,4,9,.36);
  m.cylinder(x,y+size*.81,z,size*.48,size*.48,size*.14,gold,8,.35);
  m.cylinder(x,y-size*.99,z,size*.40,size*.40,size*.18,gold,8,.35);
  m.box(x,y-size*1.7,z,size*.17,size*.72,size*.17,gold,.4);
}
function stringLights(m,x1,z1,x2,z2,height=5.2){
  const steps=Math.max(4,Math.round(Math.hypot(x1-x2,z1-z2)/1.27));
  const pt=i=>{
    const t=i/steps;
    return [x1+(x2-x1)*t,height-Math.sin(t*Math.PI)*.9,z1+(z2-z1)*t];
  };
  for(let i=0;i<steps;i++){
    const a=pt(i),b=pt(i+1);
    m.beam(a,b,.043,'976f60');
    if(i>0)lantern(m,a[0],a[1]-.22,a[2],.19);
  }
}
function lightpost(m,x,z){
  m.cylinder(x,0,z,.25,.2,.17,'adc0b7',9);
  m.cylinder(x,.14,z,.10,.055,4.2,lamp,8);
  m.beam([x,4.11,z],[x+.64,4.3,z],.10,lamp);
  m.box(x+.66,4.19,z,.65,.12,.32,'578489');
  m.box(x+.66,4.14,z,.49,.055,.25,'ffeeaf',.7);
}
function planter(m,x,z,size=1,flower='e48f87',y=0){
  m.cylinder(x,y,z,size*.49,size*.69,size*.64,'bf7865',12);
  m.cylinder(x,y+size*.54,z,size*.7,size*.7,size*.14,'da9982',12);
  m.cylinder(x,y+size*.68,z,size*.55,size*.55,.027,soil,10);
  for(let i=0;i<5;i++){
    const a=i*2.4, d=size*(.14+i*.055);
    m.sphere(x+Math.cos(a)*d,y+size*(.83+i*.055),z+Math.sin(a)*d,size*.29,size*.24,size*.29,'8aae76',3,6);
    m.sphere(x+Math.cos(a)*d,y+size*(1+i*.055),z+Math.sin(a)*d,size*.11,size*.09,size*.11,flower,3,6,.12);
  }
}
function blossom(m,x,z,s,rng,pink=false,y=0){
  const shades=pink?['eab9bc','f6ced0','e49aab','f3acbd']:['efb95c','f7ca70','fcd986','fce4a2','fac757'];
  m.cylinder(x,y,z,.26*s,.115*s,3.35*s,'8e6658',8);
  for(let i=0;i<7;i++){
    const angle=i*2.4, radius=s*(i===0 ? 0 : .68+rng()*.89);
    const a=x+Math.cos(angle)*radius,b=z+Math.sin(angle)*radius,h=y+(2.7+rng()*1.7)*s;
    m.beam([x,y+1.45*s,z],[a,h-.2*s,b],(.09+rng()*.07)*s,'8e6658');
    m.sphere(a,h,b,s*(.88+rng()*.40),s*(.65+rng()*.52),s*(.88+rng()*.36),choose(shades,rng),5,8,.12);
  }
  for(let i=0;i<12;i++){
    const a=rng()*6.28,d=(.9+rng()*2.2)*s;
    disc(m,x+Math.cos(a)*d,z+Math.sin(a)*d,.07+rng()*.08,choose(shades,rng),y+.026,5);
  }
}
function parkTree(m,x,z,s,rng){
  shadow(m,x+.8,z+.1,1.8*s,1.05*s,'a5bd9d',.047);
  m.cylinder(x,0,z,.23*s,.11*s,3*s,'9c816a',7);
  for(let i=0;i<5;i++){
    const a=i*2.4, r=i===0?0:s*(.55+rng()*.65);
    m.sphere(x+Math.cos(a)*r,s*(2.7+rng()*1.6),z+Math.sin(a)*r,1.18*s,1.2*s,1.13*s,
      choose(['87af91','a6c8a3','b5d2a6','87b89f','9ebf94'],rng),5,8);
  }
}
function palm(m,x,z,s,angle=0){
  const p=new Mesh([x,0,z],angle);
  p.beam([0,0,0],[.52*s,4.25*s,0],.22*s,'aa8669');
  p.sphere(.55*s,4.25*s,0,.37*s,.32*s,.36*s,'87ab85',4,7);
  for(let i=0;i<7;i++){
    const a=i*6.283/7, u=Math.cos(a)*s,v=Math.sin(a)*s;
    const points=[[.52*s,4.2*s,0],[.52*s+u*.8-v*.23,4.62*s,v*.8+u*.23],
      [.52*s+u*1.9,3.64*s,v*1.9],[.52*s+u*.8+v*.22,4.61*s,v*.8-u*.22]];
    p.quad(...points,i%2?'7caf96':'a4c7a1');
    p.beam(points[0],points[2],.05*s,'719782');
  }
  m.add(p);
}
function bench(m,x,z,angle=0){
  const p=new Mesh([x,0,z],angle);
  for(const a of [-.86,.86]){
    p.box(a,0,0,.13,.59,.50,'638686');
    p.box(a,.50,-.27,.09,.61,.09,'638686');
  }
  p.box(0,.52,0,2.35,.13,.58,'c99073');
  p.box(0,.79,-.26,2.35,.25,.095,'dbab85');
  m.add(p);
}
function parasol(m,x,z,tint){
  m.cylinder(x,0,z,.057,.057,2.7,'a27d6b',7);
  for(let i=0;i<10;i++){
    const a=i*6.283/10,b=(i+1)*6.283/10;
    m.face([x,2.98,z],[x+Math.cos(b)*1.46,2.45,z+Math.sin(b)*1.46],
      [x+Math.cos(a)*1.46,2.45,z+Math.sin(a)*1.46],i%2?tint:'f9eee0');
  }
  m.cylinder(x,2.94,z,.12,.08,.14,tint,7);
  shadow(m,x+.45,z+.3,1.53,1.02,'d7c5a6',.043);
  m.box(x+.48,.12,z+.76,.68,.12,1.57,'f5ede0');
  m.box(x+.48,.23,z+.76,.51,.06,1.34,tint);
}
function boat(m,x,z,angle,size=1,sails=true){
  const p=new Mesh([x,-.09,z],angle);
  const w=1.3*size,len=2.8*size;
  p.box(0,0,0,w*2,.46*size,len*1.5,'f0ecd9');
  p.face([-w,.46*size,len*.75],[w,.46*size,len*.75],[0,.52*size,len*1.35],'f0ecd9');
  p.face([0,.52*size,len*1.35],[w,.46*size,len*.75],[w,0,len*.75],'c77d6d');
  p.face([-w,0,len*.75],[-w,.46*size,len*.75],[0,.52*size,len*1.35],'d18170');
  p.box(0,.42*size,0,w*1.72,.13*size,len*1.36,'c5a58d');
  if(sails){
    p.cylinder(0,.46*size,0,.06*size,.06*size,4.5*size,'b07f68',7);
    const main=[[.05,.68*size,0],[.05,4.6*size,0],[.05,.8*size,2.4*size]];
    const jib=[[-.05,1.35*size,-.12],[-.05,3.9*size,-.12],[-.05,1.35*size,-1.75*size]];
    p.face(...main,'fff0cd');p.face(main[0],main[2],main[1],'fff0cd');
    p.face(...jib,'e99888');p.face(jib[0],jib[2],jib[1],'e99888');
  } else {
    p.box(0,.52*size,-.7*size,w*1.2,.94*size,2.05*size,'f6ead6');
    p.box(0,1.17*size,-.7*size,w*1.23,.24*size,2.1*size,'82aeba');
    p.box(0,1.5*size,-.7*size,w*1.30,.13*size,2.17*size,'edb9a6');
  }
  m.add(p);
}
function windowShutters(m,x,y,z,w,h){
  m.box(x,y,z,w+.18,h+.16,.14,'f4e9cd');
  m.box(x,y+.08,z+.078,w,h,.05,'7ba5a4');
  m.box(x,y+.08,z+.105,.075,h,.026,'e8e0b9');
  m.box(x,y+h/2+.05,z+.107,w,.076,.026,'e8e0b9');
  m.box(x-w/2-.16,y+.04,z+.068,.24,h+.09,.12,'72988d');
  m.box(x+w/2+.16,y+.04,z+.068,.24,h+.09,.12,'72988d');
}
function oldHouse(m,c,signs,{x,z,w=9,d=9,h=7.2,roof='cf8170',wall='f2d2b0',shop,sub}){
  shadow(m,x+.6,z+.5,w*.62,d*.60,'c9bea7');
  m.box(x,0,z,w+.36,.26,d+.36,'dbbfa0');
  m.box(x,.26,z,w,h,d,wall);
  m.box(x,.36,z,w+.09,.16,d+.09,'dba691');
  m.roof(x,h+.25,z,w+.92,d+1.06,1.65,roof);
  m.box(x,h+1.9,z,w+.95,.13,.22,roof);
  m.box(x,h+.19,z+d/2+.29,w+.98,.18,.38,roof);
  for(let j=1;j<Math.ceil(w/.64);j++){
    const a=x-w/2+j*.64;
    m.beam([a,h+.32,z+d/2+.49],[a,h+1.97,z],.056,'df9984');
  }
  const front=z+d/2;
  m.box(x,0,front+.51,2.45,.17,1.60,'d4b697');
  m.box(x,.22,front+.03,2,2.72,.16,'bc7763');
  m.box(x,.28,front+.127,1.59,2.49,.08,'7f7861');
  m.box(x+.38,1.3,front+.18,.1,.12,.06,gold,.42);
  for(const ii of [-1,1]){
    windowShutters(m,x+ii*w*.31,1.25,front+.035,Math.min(1.45,w*.17),1.34);
    m.box(x+ii*1.2,1.12,front+.10,.23,1.40,.06,red,.2);
    planter(m,x+ii*(w/2-.52),front+.59,.58,ii===1?'eaa477':gold);
    lantern(m,x+ii*(w/2-.62),h-.44,front+.57,.29);
  }
  // Deep porch, lintels and an upper balcony give the facade a human scale.
  m.box(x,.20,front+.93,3.25,.12,2.1,'d4c4af');
  m.box(x,3.05,front+.85,3.8,.18,2.0,wall);
  for(const side of [-1,1]){
    m.box(x+side*1.65,.31,front+1.55,.18,2.75,.18,'e6d8bf');
    m.box(x+side*(w/2-.12),.27,z,.18,h-.06,d+.05,'d9bea5');
    m.box(x+side*(w/2+.09),.33,z-d/2+.2,.08,h-.35,.08,'8e9e9b');
  }
  if(h>6.5){
    m.box(x,3.55,z,w+.14,.20,d+.14,'dfc6a9');
    m.box(x,3.72,front+.85,w*.74,.22,1.75,'e1c7a9');
    for(let xx=-w*.34;xx<=w*.35;xx+=.43)
      m.box(x+xx,3.94,front+1.60,.055,.95,.055,'6b8381');
    m.box(x,4.87,front+1.60,w*.75,.07,.08,'6b8381');
    for(const side of [-1,1])windowShutters(m,x+side*w*.24,4.42,front+.04,1.5,1.7);
    m.box(x,4.06,front+.06,1.55,2.33,.14,'f2dfbf');
    m.box(x,4.13,front+.15,1.29,2.10,.08,'6d979d');
    for(const side of [-1,1])for(const dz of [-d*.29,d*.18]){
      m.box(x+side*(w/2+.04),4.5,z+dz,.10,1.6,1.55,'eee1c9');
      m.box(x+side*(w/2+.10),4.59,z+dz,.04,1.4,1.35,'7b9d9b');
    }
  }
  for(const side of [-1,1])for(const dz of [-d*.29,d*.18]){
     m.box(x+side*(w/2+.03),1.14,z+dz,.10,1.25,1.31,'f9e7c5');
     m.box(x+side*(w/2+.09),1.23,z+dz,.05,1.08,1.13,'7a9a94');
  }
  if(shop){
    m.box(x,h-.92,front+.13,Math.min(w-.8,6.4),.79,.15,red);
    signs.push({x,y:h-.53,z:front+.22,w:Math.min(w-.85,6.35),h:.77,title:shop,sub,
      base:shop.includes('MAI')?'a83f46':'46817e'});
  }
  solid(c,x,z,w+.42,d+.40,h+1.85);
}
function marketStall(m,x,z,tint,angle=0){
  const p=new Mesh([x,0,z],angle);
  p.box(0,0,0,2.81,1.07,1.42,'c08e72');
  p.box(0,.94,0,3.12,.18,1.64,'ecd2a3');
  for(const xx of [-1.42,1.42])for(const zz of [-.71,.71]) p.box(xx,.08,zz,.10,2.77,.1,'aa7b6a');
  for(let col=0;col<8;col++){
    const xx=-1.61+col*.46;
    p.box(xx,2.67,0,.46,.13,2.11,col%2?'f8e9ce':tint);
    p.box(xx,2.53,1.025,.46,.20,.10,col%2?'f8e9ce':tint);
  }
  for(let j=0;j<5;j++){
    p.box(-.98+j*.49,1.12,.12,.41,.14,.52,j%2?'8ea685':'b77c62');
    for(let i=0;i<3;i++)p.sphere(-1.09+j*.49+i*.105,1.31,.15,.08,.09,.10,j%2?'f5c05d':'de865e',3,5);
  }
  lantern(p,-1.12,2.44,.82,.2);
  lantern(p,1.12,2.44,.82,.2);
  m.add(p);
}
function gate(m,c,signs,x,z){
  for(const side of [-1,1]){
    const a=x+side*6.65;
    m.box(a,0,z,2.03,.34,2.22,'d4a98b');
    m.box(a,.34,z,1.7,.49,1.87,'e9c3a3');
    m.box(a,.8,z,1.13,5.14,1.35,'c15a59');
    m.box(a,1.1,z+.70,.57,3.6,.07,'a54047');
    m.box(a,5.50,z,1.47,.39,1.68,'eca87b');
    m.box(a,5.85,z,1.66,.22,1.88,'ba5254');
    m.box(a,.53,z+.95,.9,.18,.05,'dca885');
    for(let i=0;i<6;i++)m.box(a,1.7+i*.46,z+.75,.16,.20,.035,'efbd71',.29);
    lantern(m,a+side*1.16,4.6,z+.27,.54);
    solid(c,a,z,1.93,2.0);
  }
  m.box(x,5.53,z,13.6,1.48,1.11,'ac474c');
  m.box(x,5.56,z+.57,13.65,.12,.09,'e9b56f');
  m.box(x,6.89,z+.57,13.65,.12,.09,'e9b56f');
  m.roof(x,7.06,z,15.85,3.85,1.79,'cb6b62');
  m.box(x,7.02,z,16.01,.17,4.15,'e39878');
  m.box(x,8.82,z,15.94,.13,.17,'e4a681');
  for(let i=0;i<25;i++){
    const a=x-7.7+i*.64;
    m.beam([a,7.16,z+2],[a,8.90,z],.07,'e69c7f');
  }
  for(const side of [-1,1]){
    m.beam([x+side*6.9,7.16,z+2],[x+side*8.2,7.61,z+2.09],.16,'d78b67');
    lantern(m,x+side*4.85,5.07,z+.42,.34);
    lantern(m,x+side*2.45,5.02,z+.42,.28);
  }
  signs.push({x,y:6.28,z:z+.574,w:9.8,h:1.21,title:'XUÂN AN KHANG',base:'a34147'});
}
function fountain(m,c,x,z){
  disc(m,x,z,4.82,'dbc8af',.041,48);
  m.cylinder(x,.04,z,4.22,4.22,.32,'eddbc1',36);
  m.cylinder(x,.36,z,4.12,4.12,.06,'ede4cc',36);
  m.cylinder(x,.425,z,3.89,3.89,.04,'8bc3c4',36,-1);
  for(let j=0;j<24;j++){
    const a=j*6.283/24, b=(j+1)*6.283/24;
    m.beam([x+4.05*Math.cos(a),.55,z+4.05*Math.sin(a)],[x+4.05*Math.cos(b),.55,z+4.05*Math.sin(b)],.23,'f5e9d0');
  }
  m.cylinder(x,.40,z,.72,.44,1.27,'e3bb98',12);
  m.cylinder(x,1.63,z,1.49,1.70,.23,'f5dfbb',16);
  m.cylinder(x,1.865,z,1.44,1.44,.03,'a5d7d2',16,-1);
  m.cylinder(x,1.89,z,.38,.23,.68,'ead2a4',12);
  m.sphere(x,2.73,z,.27,.28,.27,'f5cf77',4,8,.27);
  solid(c,x,z,7.15,7.15);
}
function pier(m,c,x,z){
  m.box(x,.01,z,42,.35,7.2,'bb937c');
  for(let xx=x-20;xx<x+21;xx+=1.16)m.box(xx,.365,z,.065,.023,7.22,'d3ae92');
  for(let xx=x-19;xx<x+21;xx+=2.8){
    for(const zz of [-3.3,3.3]){
      m.box(xx,.30,z+zz,.25,1.39,.25,'a57b69');
      m.box(xx,1.47,z+zz,2.78,.12,.16,'ab866d');
    }
    if((Math.round(xx)%3)===0)lightpost(m,xx,z+2.8);
  }
  solid(c,x,z-3.48,42,.24);solid(c,x,z+3.48,42,.24);solid(c,x+20.7,z,.4,7);
}

function buildSpawnPark(m,c,signs,rng){
  const {lake,paths,spawn}=spawnPark;
  const walk=(points,width,tint='e9dcc2')=>{
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[a,b]=points[i],len=Math.hypot(a-x,b-z);
      const dx=-(b-z)/len*width/2,dz=(a-x)/len*width/2;
      m.quad([x+dx,.09,z+dz],[a+dx,.09,b+dz],[a-dx,.09,b-dz],[x-dx,.09,z-dz],tint);
    }
  };
  const loop=parkLoop();
  walk(loop,3.8);
  for(const path of paths)walk(path,3.8);
  // A stone rim surrounds the lake. The blue water remains below the paths.
  const ellipse=(rx,rz,tint,y)=>{
    for(let i=0;i<64;i++){
      const a=i/64*Math.PI*2,b=(i+1)/64*Math.PI*2;
      m.face([lake.x,y,lake.z],[lake.x+rx*Math.cos(b),y,lake.z+rz*Math.sin(b)],
        [lake.x+rx*Math.cos(a),y,lake.z+rz*Math.sin(a)],tint,tint==='70bdc5'?-1:0);
    }
  };
  ellipse(16,11,'d4c8af',.05);ellipse(15,10,'70bdc5',.065);
  for(const [x,z] of [[-296,128],[-282,148],[-253,117],[-288,110],[-245,130]]){
    for(const side of [-1,1])m.box(x+side*.8,0,z,.24,.47,.45,'a7b0a8');
    m.box(x,.47,z,2.4,.16,.64,'c5ccc0');
    m.box(x,.85,z-.26,2.4,.47,.17,'b9c2b7');
    solid(c,x,z,2.4,.7,1.35);
  }
  // Refreshment kiosks have striped awnings, stools, cups and a visible menu.
  for(const [x,z,title] of [[-291,157,'NƯỚC MÍA'],[-300,150,'NƯỚC DỪA']]){
    marketStall(m,x,z,'7faa91');solid(c,x,z,3.3,2.2,3);
    for(let i=0;i<4;i++)m.cylinder(x-.7+i*.45,1.13,z+.3,.10,.11,.25,'f3ead3',6);
    signs.push({x,y:2.25,z:z+1.09,w:2.7,h:.5,title,base:'477b6a'});
    parasol(m,x+4,z,'e4b571');
    m.cylinder(x+4,0,z,.5,.5,.70,'c3af8e',10);
  }
  // Children can explore the playground on foot. Equipment is solid.
  patch(m,-249,145,17,16,'d4c5a5',.04);
  for(const x of [-255,-248]){
    m.beam([x-1.2,0,140],[x,3.3,142],.16,'719899');
    m.beam([x+1.2,0,144],[x,3.3,142],.16,'719899');
  }
  m.beam([-255,3.3,142],[-248,3.3,142],.18,'719899');
  for(const x of [-253,-250]){
    for(const side of [-1,1])m.beam([x+side*.37,3.2,142],[x+side*.37,.75,142],.028,'8f9b9b');
    m.box(x,.72,142,1,.12,.5,'d58d78');
    solid(c,x,142,1,.65,1);
  }
  m.box(-246,0,149,2,2.2,2,'cba17b');
  m.roof(-246,2.2,149,3,3,1,'cd7c70');
  m.quad([-246.8,1.8,150],[-245.2,1.8,150],[-245.2,.12,154],[-246.8,.12,154],'8ab4bd');
  solid(c,-246,151,2.3,6,3.2);
  m.beam([-254,.32,150],[-254,1.15,150],.5,'b7a584');
  m.box(-254,.85,150,4,.16,.48,'c98d72');solid(c,-254,150,4,.7,1.1);
  // Keep trees away from the lake, paths, equipment and the arrival plaza.
  for(let i=0;i<110;i++){
    const a=i*2.4,rad=28+rng()*10,x=spawnPark.x+Math.cos(a)*rad,z=spawnPark.z+Math.sin(a)*rad;
    const nearPath=[...paths,loop].some(points=>points.some(([px,pz])=>Math.hypot(x-px,z-pz)<4.5));
    if(nearPath||Math.hypot(x-spawn.x,z-spawn.z)<7||c.some(b=>Math.abs(x-b.x)<b.w/2+3&&Math.abs(z-b.z)<b.d/2+3))continue;
    parkTree(m,x,z,.85+rng()*.45,rng);solid(c,x,z,.5,.5,3);
    if(i%4===0)planter(m,x+1.6,z,.7,'dfad77');
    for(const side of [-1,1]){
      const gx=x+side*.8,gz=z+.6;
      m.face([gx-.2,.03,gz],[gx+.2,.03,gz],[gx,.48,gz],'83aa73');
      m.face([gx,.03,gz-.2],[gx,.03,gz+.2],[gx,.42,gz],'a4bf83');
    }
  }
  patch(m,spawn.x,spawn.z,9,7,'e9dcc2',.095);
  signs.push({x:-286,y:3.3,z:105,w:7,h:1,title:'CÔNG VIÊN HỒ XUÂN',base:'4f7e66'});
  for(const z of [110,146])lightpost(m,-258,z);
}

export function buildOutside(renderer){
  const m=new Mesh(), c=[], signs=[], buildings=[], rng=random(289393);
  patch(m,0,-32,920,480,'77c5ce',-.14,-1);
  for(let i=1;i<coast.length;i++){
    const [a,z]=coast[i-1],[b,t]=coast[i];
    m.quad([-330,0,t],[b-10,0,t],[a-10,0,z],[-330,0,z],'cbd7b5');
    m.quad([b-10,0,t],[b,0,t],[a,0,z],[a-10,0,z],'f2ddaf');
  }
  for(const [x,z,r] of parks){
    disc(m,x,z,r,'a9c99c',.02,40);
    if(x===spawnPark.x)continue;
    for(let i=0;i<13;i++){
      const angle=i*2.4, radius=r*(.36+.55*rng());
      parkTree(m,x+Math.cos(angle)*radius,z+Math.sin(angle)*radius,.7+rng()*.45,rng);
    }
    bench(m,x,z);blossom(m,x+3,z+1,.9,rng,true);
  }
  disc(m,-2,8,26,'eddbbb',.015,56);
  fountain(m,c,1,5);gate(m,c,signs,3,-9);
  stringLights(m,-11,19,13,19,5.9);
  for(const x of [-11,13])m.cylinder(x,0,19,.12,.1,6,'a88767',8);
  for(const [x,z] of [[-19,17],[17,15],[-12,-4]]){
    blossom(m,x,z,.95,rng,true);bench(m,x+2,z+2);
  }
  for(const road of streets){
    const {points,width,loop}=road;
    const edges=points.map(([x,z],i)=>{
      const a=points[i-1]||(loop?points.at(-2):points[0]);
      const b=points[i+1]||(loop?points[1]:points.at(-1));
      const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
      return (offset,y)=>[x-dz/len*offset,y,z+dx/len*offset];
    });
    for(let i=1;i<edges.length;i++){
      const a=edges[i-1],b=edges[i];
      const strip=(half,y,color)=>m.quad(a(half,y),b(half,y),b(-half,y),a(-half,y),color);
      strip(width/2+1.35,.038,'e1d8bd');strip(width/2,.055,width<7?'c8ab93':'9eafb0');
      if(width>=8&&i%4===0)strip(.10,.065,'f2e2bf');
    }
  }
  const reserved=homes.map(h=>[h.x,h.z,3]);
  reserved.push([2,22,3],[-2,8,18],[4,36.5,18]);
  const distanceToRoad=(x,z)=>Math.min(...streets.map(r=>
    Math.min(...r.points.map(p=>Math.hypot(x-p[0],z-p[1])))-r.width/2));
  function available(x,z,r){
    return x+r<shoreX(z)-8 && distanceToRoad(x,z)>r+.8 &&
      reserved.every(([a,b,d])=>Math.hypot(x-a,z-b)>r+d) &&
      parks.every(([a,b,d])=>Math.hypot(x-a,z-b)>r+d);
  }
  for(const h of homes){
    const z=h.z-6.8;
    oldHouse(m,c,signs,{x:h.x,z,w:10,d:9,h:7.2,roof:h.roof,wall:h.wall,shop:h.house.toLocaleUpperCase('vi')});
    reserved.push([h.x,z,9]);blossom(m,h.x-5.3,z+2,.65,rng);
  }
  const mall={x:-105,z:-184};
  m.box(mall.x,0,mall.z,25,8,15,'e4c8a6');
  m.box(mall.x,8,mall.z,26,.5,16,'b3c7c6');
  m.box(mall.x,1,mall.z+7.55,23,5,.15,'87acb4');
  signs.push({x:mall.x,y:7,z:mall.z+7.7,w:18,h:1.3,title:'TRUNG TÂM THƯƠNG MẠI',base:'ac5c51'});
  solid(c,mall.x,mall.z,25,15,8.5);reserved.push([mall.x,mall.z,17]);
  const skylineRng=random(81081);
  const styles=['terrace','lens','prism'];
  function placeTower(x,z,r,h,style){
    // The helipad extends beyond the body of the lotus tower.
    const clearance=r*Math.SQRT2+5;
    if(!available(x,z,clearance))return false;
    reserved.push([x,z,clearance+1]);
    buildTower(m,x,z,r,h,style,Math.floor(skylineRng()*4));
    solid(c,x,z,r*2,r*2,h+1);
    buildings.push({...c.at(-1),style});
    return true;
  }
  // Place the signatures first so a row of smaller offices cannot crowd them out.
  for(const [cx,cz,r,h,style] of [
    [-27,-67,7,63,'lotus'],[-82,-102,8,99,'bundle'],
    [-42,-137,8,85,'twist'],[-129,-156,8,107,'needle']
  ]){
    for(let i=0;i<200;i++){
      const a=i*2.4,d=Math.sqrt(i)*2.2;
      if(placeTower(cx+d*Math.cos(a),cz+d*Math.sin(a),r,h,style))break;
    }
  }
  // Lots follow the street frontage. Facing the road also breaks up roof lines.
  for(const road of streets.slice(1)){
    let travel=0, next=10, side=1;
    for(let i=1;i<road.points.length;i++){
      const [ax,az]=road.points[i-1],[bx,bz]=road.points[i];
      const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz);
      travel+=len;if(travel<next)continue;
      next=travel+14+rng()*7;side*=-1;
      const tall=road.name==='đại lộ'||road.name==='phố văn phòng';
      const offset=road.width/2+(tall?14:10)+rng()*3;
      const x=bx-side*dz/len*offset,z=bz+side*dx/len*offset;
      const radius=tall?17:10;
      if(!available(x,z,radius))continue;
      reserved.push([x,z,radius]);
      const angle=Math.atan2(bx-x,bz-z),lot=new Mesh([x,0,z],angle);
      const boxes=[], labels=[];
      if(tall){
        const r=5+2*rng(),height=22+32*rng();
        buildTower(lot,0,0,r,height,choose(styles,rng),Math.floor(rng()*4));
        solid(boxes,0,0,2*r,2*r,height+1);
      }else{
        oldHouse(lot,boxes,labels,{x:0,z:0,w:8+rng()*2,d:9,h:6.8+rng()*1.0,
          wall:choose(['efddbb','f2cdbb','d4e1d0','ddcfdf'],rng),
          roof:choose(['cf8776','a1a4bd','7eaaa8','c38591'],rng)});
      }
      m.add(lot);
      const box=boxes[0],cos=Math.abs(Math.cos(angle)),sin=Math.abs(Math.sin(angle));
      solid(c,x,z,box.w*cos+box.d*sin,box.w*sin+box.d*cos,box.h);
      if(tall)buildings.push(c.at(-1));
      if(i%3===0)lightpost(m,(bx+x)/2,(bz+z)/2);
    }
  }
  // Fill the urban core in irregular clusters, leaving street and park buffers.
  let infill=0;
  for(let i=0;i<3200 && infill<48;i++){
    const x=-185+skylineRng()*220,z=-225+skylineRng()*186;
    const radius=3.1+skylineRng()*2.0;
    if(placeTower(x,z,radius,18+skylineRng()*33,styles[infill%3]))infill++;
  }
  for(const [x,z] of [[-76,-20],[-86,-28],[-102,-33]]){
    marketStall(m,x,z,'ce8070');solid(c,x,z,3,1.8);
  }
  buildSpawnPark(m,c,signs,rng);
  const accessPaths=connectBuildings(m,buildings,[...c,...homes.map(h=>({x:h.x,z:h.z,w:.9,d:.9}))]);
  for(const road of streets){
    for(let i=4;i<road.points.length;i+=4){
      const [x,z]=road.points[i],[ax,az]=road.points[i-1];
      const len=Math.hypot(x-ax,z-az);
      for(const side of [-1,1]){
        const offset=side*(road.width/2+3.1);
        const tx=x-offset*(z-az)/len,tz=z+offset*(x-ax)/len;
        if(!available(tx,tz,1.65)||nearAccess(tx,tz,accessPaths))continue;
        const size=.82+skylineRng()*.35;
        streetTree(m,tx,tz,size,choose(['739f81','83ab87','72a798'],skylineRng));
        solid(c,tx,tz,.35*size,.35*size,2.65*size);
        reserved.push([tx,tz,1.65]);
      }
    }
  }
  pier(m,c,dock.x,dock.z);
  for(let z=-202;z<170;z+=14){
    const x=shoreX(z);palm(m,x-7,z,1+rng()*.3,rng()*6);
    if(z%3===0)parasol(m,x-3,z,'df9982');
  }
  for(const z of [-106,-57,15,64])boat(m,shoreX(z)+15,z,.7+rng(),1.4);
  return {mesh:renderer.mesh(m),signs:signs.map(s=>renderer.sign(s)),collisions:c,buildings,accessPaths,spawn:spawnPark.spawn,landmarks:[spawnPark,...landmarks.filter(l=>l.short!=='CAO TẦNG'),...districts]};
}

export function buildInside(renderer,home){
  const m=new Mesh(), c=[], signs=[], rng=random(6521);
  m.box(0,-.38,0,23.6,.38,18.8,'a67e68');
  patch(m,0,0,22.9,18.1,'e3bc8f',.018);
  for(let z=-8.8;z<9;z+=.65){
    patch(m,0,z,22.9,.036,'c49a76',.022);
    for(let x=-10;x<11;x+=3.8)patch(m,x+(Math.round(z/.65)%2)*.75,z-.3,.030,.56,'cda583',.022);
  }
  m.box(0,0,-8.9,23,4.28,.44,'f0d6ac');
  m.box(-11.25,0,-4.1,.40,3.92,9.75,'edd2a9');
  m.box(11.25,0,-4.1,.40,3.92,9.75,'edd2a9');
  m.box(-11.25,0,4.76,.40,1.03,7.95,'efd1a8');
  m.box(11.25,0,4.76,.40,1.03,7.95,'efd1a8');
  m.box(-7.35,0,8.82,7.9,.92,.36,'e7c49c');
  m.box(7.35,0,8.82,7.9,.92,.36,'e7c49c');
  for(const x of [-11,-7.6,-3.4,3.4,7.6,11]){
    m.box(x,0,-8.6,.19,4.25,.16,'be896b');
  }
  for(const x of [-7.6,7.6]){
    m.box(x,1.35,-8.65,4.06,2.12,.16,'ad846b');
    m.box(x,1.49,-8.55,3.79,1.85,.075,'a2c5c0',.21);
    for(const side of [-1,1]){
      m.box(x+side*1.2,1.45,-8.44,.16,1.94,.08,'ddd0ae');
      m.box(x+side*1.58,1.30,-8.38,.11,2.26,.15,'df9a8b');
    }
    m.box(x,2.48,-8.48,4.02,.11,.10,'ddd0ae');
  }
  m.box(0,0,-8.57,23,.17,.13,'bc8e71');
  m.box(0,4.16,-8.82,23.4,.16,.6,'c39575');
  m.box(-11.24,3.78,-4.16,.55,.17,9.53,'c39575');
  m.box(11.24,3.78,-4.16,.55,.17,9.53,'c39575');
  m.box(0,2.57,-8.57,3.38,1.04,.09,'9c6259');
  signs.push({x:0,y:3.09,z:-8.5,w:3.34,h:1.01,title:'VẠN SỰ NHƯ Ý',base:'ac534f'});
  for(const x of [-7.4,0,7.4])lantern(m,x,3.64,-6.1,.39);
  patch(m,0,2.3,12.6,8.9,'bb756c',.030);
  patch(m,0,2.3,12.1,8.4,'d69582',.032);
  patch(m,0,2.3,11.22,7.56,'e0a58c',.034);
  for(let i=0;i<15;i++){
    const x=-5.6+.8*i;
    for(const z of [-1.58,6.18]) disc(m,x,z,.135,'f1c591',.039,4);
  }
  for(const x of [-4.75,4.75])for(const z of [-.64,5.18]){
    disc(m,x,z,.48,'f2c396',.044,4);
    disc(m,x,z,.35,'bd796f',.053,4);
  }
  m.box(0,.12,1.4,4.9,.19,2.70,'af7860');
  m.box(0,.36,1.4,4.65,.64,2.32,'9f6d58');
  m.box(0,.96,1.4,5.00,.23,2.67,'c8956d');
  solid(c,0,1.4,5,2.7);
  m.cylinder(-.52,1.19,1.68,.74,.82,.105,'b0645d',15);
  m.cylinder(-.52,1.293,1.68,.72,.72,.032,'e9bd82',15);
  for(let i=0;i<6;i++){
    const a=i*1.05, x=-.52+Math.cos(a)*.43, z=1.68+Math.sin(a)*.43;
    m.sphere(x,1.42,z,.18,.115,.17,i%2?'f2d490':'d79a72',4,7);
  }
  m.sphere(1.42,1.43,.88,.34,.26,.28,'83a599',5,9);
  m.beam([1.56,1.42,.85],[1.91,1.62,.80],.10,'83a599');
  m.cylinder(1.42,1.62,.88,.13,.11,.11,'83a599',8);
  for(const [x,z] of [[1.07,2.16],[1.77,1.97]]){
    m.cylinder(x,1.19,z,.145,.18,.125,'e7e5b8',9);
    m.cylinder(x,1.315,z,.129,.129,.014,'bc9664',9);
  }
  for(const x of [-4.15,4.15]){
    m.box(x,0,1.12,2.06,.48,4.27,'98715f');
    m.box(x,.46,1.12,2.13,.21,4.3,home.id==='mai'?'b97772':home.id==='lan'?'b87aa0':home.id==='tuan'?'5f8f85':'8ca7a0');
    m.box(x+Math.sign(x)*.91,.66,1.12,.36,.67,4.28,'bd8c72');
    for(const z of [-.04,2.18]){
      m.box(x+Math.sign(x)*.44,.66,z,.73,.25,.96,'e3b38b');
    }
    solid(c,x,1.12,2.15,4.25);
  }
  for(const x of [-8.6,8.6]){
    m.box(x,0,-6.5,2.52,.75,1.96,'a4715d');
    m.box(x,.71,-6.5,2.69,.15,2.08,'c9966e');
    for(let i=-1;i<2;i++)m.box(x+i*.78,.35,-5.493,.25,.067,.05,'dcb179',.19);
    solid(c,x,-6.5,2.69,2.08);
  }
  m.cylinder(-8.45,0,4.8,.71,.96,.75,'bb7968',12);
  m.cylinder(-8.45,.68,4.8,1.00,1.00,.18,'c68c6c',12);
  m.cylinder(-8.45,.86,4.8,.83,.83,.035,'a4816d',12);
  blossom(m,-8.45,4.8,.75,rng,false,.89);
  for(const [x,z,y] of [[-8.78,4.96,2.79],[-7.69,4.84,3.2],[-9.11,4.91,3.05]])m.box(x,y,z,.15,.34,.08,'bd4c50',.25);
  solid(c,-8.45,4.8,1.85,1.85);
  planter(m,8.6,-6.50,.69,'e8a067',.87);
  planter(m,-8.6,-6.50,.68,'e6a28c',.87);
  patch(m,0,8.0,3.6,1.37,'c78072',.030);
  patch(m,0,8.0,3.32,1.12,'e2ae8e',.034);
  signs.push({x:0,y:1.18,z:8.82,w:2.03,h:.48,title:'LỐI RA',base:'7e8d77'});
  return {mesh:renderer.mesh(m),signs:signs.map(s=>renderer.sign(s)),collisions:c};
}

export function avatar(renderer,coat,trim,npc=false){
  const body=new Mesh(), arms=[new Mesh(),new Mesh()], legs=[new Mesh(),new Mesh()];
  const skin=npc?'e0ac87':'efbe99', hair=npc?'c1b5a6':'4f4a50';
  body.sphere(0,1.24,.02,.43,.53,.30,coat,5,10);
  body.box(0,.6,.03,.61,.75,.47,coat);
  body.box(0,.59,.032,.64,.10,.50,trim);
  body.cylinder(0,1.65,.01,.125,.13,.17,skin,8);
  body.sphere(0,2,.021,.343,.373,.312,skin,7,12);
  body.sphere(0,2.188,.08,.352,.265,.33,hair,6,12);
  body.sphere(0,2.08,.209,.323,.25,.153,hair,5,10);
  if(npc)body.sphere(0,2.24,.295,.19,.16,.16,hair,5,9);
  else {
    body.sphere(0,2.287,.039,.40,.18,.366,'466f82',5,11);
    body.sphere(0,2.25,-.216,.33,.043,.26,'547f91',4,10);
  }
  for(const side of [-1,1]){
    body.sphere(side*.329,1.97,.017,.064,.082,.054,skin,4,7);
    body.sphere(side*.115,2.013,-.27,.028,.035,.025,'4e4c53',4,6);
    body.sphere(side*.164,1.93,-.255,.058,.029,.025,'d9907f',4,6);
    body.beam([0,1.64,-.273],[side*.165,1.48,-.278],.041,trim);
  }
  for(let i=0;i<3;i++)body.sphere(0,1.35-i*.14,-.285,.027,.027,.026,trim,4,6);
  if(!npc){
    body.box(.22,.86,.291,.46,.49,.25,'b98561');
    body.box(.22,1.19,.31,.45,.14,.26,'dfac74');
    body.beam([-.29,1.53,-.252],[.31,.95,-.268],.069,'a97960');
  }
  arms.forEach((part,i)=>{
    const side=i===0?-1:1, x=side*.41;
    part.sphere(x,-.20,0,.14,.28,.146,coat,5,8);
    part.sphere(x,-.46,0,.117,.117,.120,skin,4,8);
  });
  legs.forEach((part,i)=>{
    const side=i===0?-1:1,x=side*.16;
    part.box(x,-.47,0,.214,.54,.264,npc?'756461':'546579');
    part.box(x,-.58,-.046,.23,.16,.356,npc?'826f60':'eac4a0',0,trim);
  });
  for(const mesh of [body,...arms,...legs]){
    for(let i=0;i<mesh.data.length;i+=10){
      mesh.data[i]*=.74;mesh.data[i+1]*=.74;mesh.data[i+2]*=.74;
    }
  }
  return {body:renderer.mesh(body),arms:arms.map(p=>renderer.mesh(p)),legs:legs.map(p=>renderer.mesh(p))};
}

export function positionAvatar(p,model,clock,moving) {
  const look=p.angle||0, step=moving?Math.sin(clock*12.7)*.20:0;
  const base=(moving?Math.abs(step)*.47:0)+Math.sin(clock*3.7+(p.phase||0))*.024;
  const s=Math.sin(look),c=Math.cos(look);
  return [{mesh:model.body,x:p.x,y:base,z:p.z,angle:look},...model.arms.map((mesh,i)=>{
    const d=step*(i===0?1:-1);
    return {mesh,x:p.x+s*d,y:1.61+base+Math.abs(d)*.13,z:p.z+c*d,angle:look};
  }),...model.legs.map((mesh,i)=>{
    const d=step*(i===0?-1:1);
    return {mesh,x:p.x+s*d,y:.59+base+Math.max(0,d)*.23,z:p.z+c*d,angle:look};
  })].map(part=>({...part,x:p.x+(part.x-p.x)*.74,y:part.y*.74,z:p.z+(part.z-p.z)*.74}));
}
