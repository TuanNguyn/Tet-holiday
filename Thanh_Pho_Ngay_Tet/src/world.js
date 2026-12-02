import {Mesh} from './core/engine.js';

export const horizontalRoads = [-130,-90,-49,-12,35,75];
export const verticalRoads = [-103,-63,-31,25,40];
export const landmarks = [
  {name:'Khu dân cư An Bình', short:'KHU DÂN CƯ',x:-238,z:15,color:'#d39b82'},
  {name:'Trung tâm thương mại', short:'TRUNG TÂM',x:-210,z:-195,color:'#8aa8b8'},
  {name:'Công viên Hoa Xuân', short:'CÔNG VIÊN HOA',x:-235,z:140,color:'#79a986'},
  {name:'Quảng trường Xuân', short:'QUẢNG TRƯỜNG', x:4,z:13, color:'#da7358'},
  {name:'Phố Tết', short:'PHỐ TẾT', x:-48,z:10, color:'#ce7160'},
  {name:'Khu Cao Tầng', short:'KHU CAO TẦNG',x:1,z:-79,color:'#768abb'},
  {name:'Bãi Biển',short:'BÃI BIỂN',x:52,z:24,color:'#be9d59'},
  {name:'Bến Cảng',short:'BẾN CẢNG',x:54,z:-58,color:'#399a9e'},
  {name:'Công viên Sông Xanh',short:'CÔNG VIÊN',x:-55,z:55,color:'#73a782'}
];

export const homes = [
  {id:'mai',name:'Bà Mai',house:'Nhà Bà Mai',x:-18,z:20,coat:'d95758',trim:'faad64',wall:'fae5bb',roof:'cd665a',
    greeting:'Con chúc bà năm mới mạnh khỏe, vui vẻ và an khang ạ!',
    welcome:'Bà cảm ơn con! Vào nhà chơi, uống trà và ăn mứt với bà nhé.',
    inside:'Bà mới pha ấm trà sen. Con cứ đi xem nhà, rồi ghé bàn lấy một miếng mứt nhé!',
    object:'Khay mứt Tết', discovered:'Khay mứt có mứt gừng, dừa và hạt sen. Bà Mai gói thêm một phần để bạn mang về.'},
  {id:'phuc',name:'Ông Phúc',house:'Nhà Ông Phúc',x:-47,z:21,coat:'397c89',trim:'e8bd73',wall:'f3d0aa',roof:'7fa3a5',
    greeting:'Con chúc ông năm mới dồi dào sức khỏe, vạn sự như ý ạ!',
    welcome:'Cảm ơn con! Ghé vào xem cành mai ông vừa trang trí nhé.',
    inside:'Cây mai này năm nào cũng nở đúng dịp Tết. Ông treo thêm vài bao lì xì cho vui nhà.',
    object:'Chậu mai ngày Tết', discovered:'Một cành mai vàng với những bao lì xì nhỏ. Ông Phúc tặng bạn một bao cầu may.'},
  {id:'lan',name:'Cô Lan',house:'Nhà Cô Lan',x:15,z:56,coat:'9b6b9e',trim:'f7d78a',wall:'f5e6d0',roof:'b87aa0',
    greeting:'Ồ, con ghé thăm cô đúng lúc quá! Cô Lan mừng tuổi con nhé.',
    welcome:'Vào nhà uống chè trôi nước với cô đi, nóng hổi vừa nấu xong đó!',
    inside:'Cô vừa nấu nồi chè trôi nước thơm lừng. Ghé xem mâm ngũ quả cô bày đầu năm nhé.',
    object:'Mâm ngũ quả',discovered:'Mâm ngũ quả với bưởi, dưa hấu, mãng cầu, dừa và đu đủ. Cô Lan tặng bạn một phong bì đỏ nhỏ.'},
  {id:'tuan',name:'Chú Tuấn',house:'Nhà Chú Tuấn',x:-80,z:-9,coat:'2d6e5e',trim:'f2c46d',wall:'eadcc2',roof:'5f8f85',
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
function oldHouse(m,c,signs,{x,z,w=9,d=8,h=4.6,roof='cf8170',wall='f2d2b0',shop,sub}){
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
  for(const side of [-1,1])for(const dz of [-1.8,1.1]){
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
function tower(m,c,x,z,w,d,h,palette,rng){
  const [tint,top,windows]=palette;
  shadow(m,x+2,z+1,w*.72,d*.72,'bcc6bd');
  m.box(x,0,z,w+2,.41,d+2,'d5d4c5');
  m.box(x,0,z,w,h,d,tint,0,top);
  m.box(x,h-.42,z,w+.55,.44,d+.55,top);
  m.box(x-w*.16,h,z-d*.12,w*.43,1.35,d*.55,tint,0,top);
  if(rng()>.43){
    m.cylinder(x+w*.18,h,z,.064,.06,2.9,'829cad',7);
    m.sphere(x+w*.18,h+2.9,z,.1,.12,.1,'ffd488',4,6,.6);
  }
  for(let floor=2.1;floor<h-.95;floor+=2.05){
    m.box(x,floor-.19,z,w+.12,.125,d+.12,top);
    for(let xx=-w/2+.77;xx<w/2-.40;xx+=1.26){
      const window= rng()>.93?'f2d394':windows;
      for(const side of [-1,1]){
        const a=x+xx-.365,b=x+xx+.365,end=z+side*(d/2+.028);
        m.quad([side===1?a:b,floor,end],[side===1?b:a,floor,end],[side===1?b:a,floor+1,end],[side===1?a:b,floor+1,end],window,window==='f2d394'?.37:.03);
      }
    }
    for(let zz=-d/2+.8;zz<d/2-.4;zz+=1.34)for(const side of [-1,1]){
      const a=z+zz-.37,b=z+zz+.37,end=x+side*(w/2+.028);
      m.quad([end,floor,side===1?b:a],[end,floor,side===1?a:b],[end,floor+.98,side===1?a:b],[end,floor+.98,side===1?b:a],windows,.025);
    }
  }
  m.box(x,.38,z+d/2+.065,w*.32,1.56,.16,'7099a5');
  solid(c,x,z,w+1,d+1,h+1.35);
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
function pavement(m){
  patch(m,-44,-33,208,275,'d2d9bf',0);
  patch(m,130,-46,150,320,'76c3ce',-.12,-1);
  patch(m,238,-45,67,345,'82c4d1',-.13,-1);
  patch(m,51,-34,14,269,'f0ddb4',.005);
  patch(m,56.8,-32,3.6,267,'f5e5c5',-.002);
  patch(m,59.5,-28,2.3,255,'a4d4d3',-.045,-1);
  for(const x of verticalRoads){
    patch(m,x,-29,10,243,'dee0cb',.016);
    patch(m,x,-29,7.3,243,'a7babc',.022);
    for(let z=-148;z<95;z+=4.5)if(horizontalRoads.every(r=>Math.abs(z-r)>5))
      patch(m,x,z,.11,2.25,'e7e9d4',.032);
  }
  for(const z of horizontalRoads){
    patch(m,-47,z,184,10,'e5e2cc',.017);
    patch(m,-47,z,184,7.3,'a8babb',.023);
    for(let x=-137;x<44;x+=4.15)if(verticalRoads.every(r=>Math.abs(x-r)>5))
      patch(m,x,z,2,.11,'e9e8d5',.032);
    for(const x of verticalRoads)for(let j=-2;j<=2;j++){
      patch(m,x+j*1.01,z+2.75,.53,1.45,'e6e8d5',.033);
      patch(m,x+j*1.01,z-2.75,.53,1.45,'e6e8d5',.033);
    }
  }
  patch(m,44.67,-29,1.5,241,'e8c9ad',.023);
  patch(m,45.5,-29,.3,241,'f8e6c1',.028);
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

export function buildOutside(renderer){
  const m=new Mesh(), c=[], signs=[], rng=random(289393);
  // Khu mở rộng nối trực tiếp với thành phố gốc, giữ nguyên vị trí các NPC.
  patch(m,-186,-40,280,404,'d2d9bf',-.006);
  patch(m,-44,-199,208,90,'d2d9bf',-.006);
  patch(m,-44,135,208,90,'d2d9bf',-.006);
  pavement(m);
  // Đại lộ xuyên khu, kết nối với các con đường sẵn có.
  for(const x of [-280,-220,-160]){
    patch(m,x,-40,11,400,'e5e2cc',.017);
    patch(m,x,-40,8,400,'a8babb',.023);
    for(let z=-235;z<155;z+=8)patch(m,x,z,.14,3.8,'e9e8d5',.032);
  }
  for(const z of [-210,-170,-130,-90,-49,-12,35,75,115,155]){
    patch(m,-193,z,266,11,'e5e2cc',.017);
    patch(m,-193,z,266,8,'a8babb',.023);
    for(let x=-320;x<-65;x+=8)patch(m,x,z,3.8,.14,'e9e8d5',.032);
  }
  for(const x of [-103,-63,-31,25,40]){
    patch(m,x,-200,10,100,'e5e2cc',.017);patch(m,x,-200,7.3,100,'a8babb',.022);
    patch(m,x,135,10,80,'e5e2cc',.017);patch(m,x,135,7.3,80,'a8babb',.022);
  }
  patch(m,1.8,11.9,42.1,35.5,'ecdbc1',.033);
  patch(m,1.8,11.9,40.4,33.8,'f2e2c6',.035);
  for(let x=-17.9;x<22;x+=2.05)patch(m,x,11.9,.042,33.6,'dfc9af',.038);
  for(let z=-4.7;z<28.8;z+=2.05)patch(m,1.8,z,40.2,.042,'dfc9af',.038);
  for(const [xx,zz] of [[-17,-1.4],[20.5,-1.4],[-22.25,26.0],[20.5,25.1]]){
    disc(m,xx,zz,2.97,'e2c5aa',.042);
    disc(m,xx,zz,2.56,'d1c5a5',.052);
    blossom(m,xx,zz,1.35,rng,zz<0);
    bench(m,xx+(xx<0?2.1:-2.1),zz+1.62,xx<0?Math.PI/2:-Math.PI/2);
  }
  for(let z=-5;z<28;z+=5.15){
    patch(m,-9.8,z,.30,2.82,'deb49b',.041);
    patch(m,13.9,z,.30,2.82,'deb49b',.041);
  }
  gate(m,c,signs,4,-3.5);
  fountain(m,c,6.4,12.5);
  for(const [x,z] of [[-8,1],[16,1],[-8,25],[16,25]]){
    planter(m,x,z,1.2,'e49388');
    lightpost(m,x+(x<0?-1.9:1.9),z);
  }
  for(const x of [-13,21])m.cylinder(x,0,3,.12,.09,5.9,'9b7b69',8);
  stringLights(m,-13,3,21,3,5.7);
  for(const x of [-15,19])m.cylinder(x,0,25,.10,.075,6.4,'9b7b69',8);
  stringLights(m,-15,25,19,25,6.18);
  for(let i=0;i<5;i++){
    const x=-9.8+i*4.7;
    if(i!==3){marketStall(m,x,31.2,['c97a72','83adb4','e7ad78','d98979','8fb69f'][i],Math.PI);
      solid(c,x,31.2,2.76,1.50);}
  }
  for(const h of homes.slice(0,2)){
    oldHouse(m,c,signs,{x:h.x,z:11.2,w:11,d:9.3,h:4.95,wall:h.wall,roof:h.roof,shop:h.house.toLocaleUpperCase('vi')});
    for(const delta of [-4.7,4.7])blossom(m,h.x+delta,17.9,.69,rng,delta<0);
    bench(m,h.x-3.15,18.95);
  }
  // Nhà Cô Lan - gần Công Viên Sông Xanh (x=15, z=50)
  oldHouse(m,c,signs,{x:15,z:50,w:9.5,d:7.5,h:4.3,wall:'f5e6d0',roof:'b87aa0',shop:'NHÀ CÔ LAN'});
  blossom(m,10,50,.8,rng,true);
  blossom(m,20,50,.8,rng,false);
  bench(m,13,56);
  // Nhà Chú Tuấn - khu phố cũ phía tây (x=-80, z=-15)
  oldHouse(m,c,signs,{x:-80,z:-15,w:9,d:7.5,h:4.1,wall:'eadcc2',roof:'5f8f85',shop:'NHÀ CHÚ TUẤN'});
  blossom(m,-85,-15,.7,rng,false);
  bench(m,-78,-9);
  for(const [x,z,roof,wall,shop] of [
    [-45,-1,'d08075','f1d4b2','TIỆM TRÀ XUÂN'],[-55,10,'749da4','ead9be','MỨT TẾT'],
    [-50,31,'bc8aa0','f2dbb6','HOA XUÂN'],[-40,30,'c77567','eec3b5','BÁNH CHƯNG'],
    [-11,-24,'7b9d9d','f3e2bd','BƯU ĐIỆN'],[15,-24,'d47d72','f2d3b4','TIỆM HOA']]){
    oldHouse(m,c,signs,{x,z,w:8.6,d:7,h:4.4,roof,wall,shop});
  }
  for(let n=0;n<3;n++){
    const z=4+n*7.1;
    marketStall(m,-36.8,z,['e3ab73','8eb1b1','d07a75'][n],-Math.PI/2);
    solid(c,-36.8,z,1.42,2.8);
    lightpost(m,-35.4,z-2.4);
    if(n<2)stringLights(m,-38.9,z,-38.9,z+7.1,4.65);
  }
  const palettes=[
    ['a6c5ca','d6e4db','80adbc'],['c9babf','e6d7ce','8fb1c4'],['93b9cd','bad4dd','73a3b5'],
    ['ddc5ae','f0dbbd','96afb6'],['adbad3','d8d9e4','84a4bb'],['a5c7bb','d8ded1','83acaa']
  ];
  for(let iz=0;iz<4;iz++)for(let ix=0;ix<6;ix++){
    if((iz===3&&ix===5)||(iz===1&&ix===4))continue;
    const z=[-34,-69,-111,-143][iz]+(rng()-.5)*3,x=-83+ix*20.1+(rng()-.5)*3.8;
    if(Math.abs(x+63)<4||Math.abs(x+31)<4||Math.abs(x-25)<4)continue;
    tower(m,c,x,z,8+rng()*3.1,7+rng()*3,10+iz*3.8+rng()*(iz===0?9:13)+((ix===4&&iz>0)?8:0),choose(palettes,rng),rng);
    parkTree(m,x-6.4,z+5.6,.72,rng);
  }
  for(let iz=0;iz<5;iz++)for(let ix=0;ix<5;ix++){
    const x=-91-ix*11.7,z=-24+iz*20.5;
    if(ix===1||horizontalRoads.some(r=>Math.abs(z-r)<7))continue;
    oldHouse(m,c,signs,{x,z,w:6.8+rng()*1.4,d:7,h:3.6+rng()*1.4,
      wall:choose(['efddbb','dbdcbf','f2cdbb','d4e1d0','ddcfdf'],rng),
      roof:choose(['cf8776','a1a4bd','7eaaa8','c38591'],rng)});
  }
  patch(m,-54,55,36.2,29.5,'bdd2ad',.024);
  patch(m,-54,55,34,2.45,'e3d7b6',.028);
  patch(m,-54,55,2.45,28.5,'e3d7b6',.028);
  for(let i=0;i<19;i++){
    const x=-69+rng()*30,z=42+rng()*25;
    if(Math.abs(x+54)>3&&Math.abs(z-55)>3)parkTree(m,x,z,.66+rng()*.5,rng);
  }
  patch(m,3,54.5,34.4,23.5,'c4d6b1',.023);
  patch(m,3,54.5,31.8,2.3,'e8d7b8',.026);
  patch(m,3,54.5,2.3,21.5,'e8d7b8',.026);
  disc(m,3,54.5,4.9,'e8d6b7',.035);
  disc(m,3,54.5,3.72,'d7cba9',.042);
  blossom(m,3,54.5,1.24,rng,true);
  for(const [x,z] of [[-9,49],[15,49],[-10,61],[14,61]]){
    parkTree(m,x,z,.91,rng);
    planter(m,x+1.8,z,.69,'de9f8b');
    bench(m,x,z+(z<55?2.1:-2.1),z<55?0:Math.PI);
  }
  oldHouse(m,c,signs,{x:12.5,z:85.3,w:10.5,d:8,h:4.05,roof:'7a9faa',wall:'f2d9bc',shop:'CÀ PHÊ BIỂN'});
  oldHouse(m,c,signs,{x:-8.1,z:88.5,w:9.5,d:6.5,h:4.19,roof:'ce8677',wall:'e8dac1'});
  for(const x of [4.3,14.5,19.3])lightpost(m,x,69.1);
  for(const z of [-146,-112,-73,-29,2,52,71,86])for(const x of [-113,-71,30,37.3]){
    if(Math.abs(x-30)<6)lightpost(m,x,z);
    else parkTree(m,x,z,.77+rng()*.44,rng);
  }
  for(let z=-112;z<83;z+=8.9){
    const x=47.8+(rng()-.5)*2.2;
    if(z<-71||z>-44)palm(m,x,z,1.0+rng()*.48,rng()*6.28);
    if(Math.round(z)%3!==0 && (z<-72||z>-38))bench(m,45.6,z,Math.PI/2);
  }
  for(const [x,z,col] of [[52,10,'e88e89'],[53.2,18,'88b3c3'],[50.9,29,'e7aa74'],[53,44,'8cb4a7'],[50.5,-4,'f4ac93']]){
    parasol(m,x,z,col);
  }
  const kiosk=new Mesh([47.5,0,-12.7],Math.PI/2);
  kiosk.box(0,0,0,4.1,2.8,3.1,'e7c1a8');
  kiosk.roof(0,2.8,0,4.65,3.9,1.1,'77a7a5'); m.add(kiosk);
  signs.push({x:49.08,y:2.46,z:-12.7,w:3.45,h:.56,title:'BÃI BIỂN',base:'4c8686',angle:Math.PI/2});
  solid(c,47.5,-12.7,3.1,4.1);
  pier(m,c,64.5,-57.6);
  pier(m,c,60.5,-70.6);
  signs.push({x:50.1,y:2.75,z:-54.3,w:4.95,h:.63,title:'BẾN CẢNG',base:'4e848b'});
  m.box(50.1,2.40,-54.5,4.96,.69,.27,'59878b');
  for(const x of [48,52.2])m.box(x,0,-54.6,.18,2.51,.21,'8a8880');
  boat(m,79,-51,Math.PI/2,1.65,false);
  boat(m,62,-65,.24,1.25);
  boat(m,75,-77,.64,1.45);
  boat(m,84,-24,1.7,1.34);
  boat(m,75,10,1.3,1.12);
  boat(m,89,26,.65,1.26);
  boat(m,105,-6,1.4,1.82);
  // Dãy nhà dân và cửa tiệm có vỉa hè, xen cây xanh.
  for(const z of [-5,22,50,88])for(const x of [-305,-290,-267,-250,-235,-205,-190,-175]){
    oldHouse(m,c,signs,{x,z,w:8.4,d:8,h:4+rng()*1.5,
      wall:choose(['efddbb','f2cdbb','d4e1d0','ddcfdf'],rng),
      roof:choose(['cf8776','a1a4bd','7eaaa8','c38591'],rng)});
    if(rng()>.45)blossom(m,x+5.5,z+5,.52,rng,rng()>.5);
  }
  // Trung tâm đô thị: chung cư và cao ốc, có đường đi giữa các khối.
  for(const z of [-226,-193,-150,-110,-70])for(const x of [-300,-265,-235,-200,-175]){
    tower(m,c,x,z,12,11,18+rng()*20,choose(palettes,rng),rng);
    parkTree(m,x+8,z+7,.7,rng);
  }
  // Trung tâm thương mại với mặt tiền, quảng trường và lối đi.
  m.box(-122,0,-202,28,9,18,'e5d4c2');
  m.box(-122,9,-202,29,.5,19,'b6cbd0');
  m.box(-122,2,-192.9,24,5,.15,'87b1bc');
  m.box(-122,7.3,-192.75,24,1.1,.18,'ca7467');
  signs.push({x:-122,y:7.8,z:-192.6,w:20,h:.8,title:'TRUNG TÂM THƯƠNG MẠI',base:'b65e59'});
  solid(c,-122,-202,28,18,9.5);
  patch(m,-122,-187,38,10,'ead9bd',.035);
  for(const x of [-137,-107]){blossom(m,x,-187,.8,rng,true);bench(m,x,-183);}
  // Công viên phía nam với đường dạo, ghế và cây mai.
  patch(m,-240,135,65,39,'b8d2ae',.024);
  patch(m,-240,135,60,3,'e8d7b8',.028);
  patch(m,-240,135,3,36,'e8d7b8',.028);
  disc(m,-240,135,5,'e8d6b7',.035);blossom(m,-240,135,1.2,rng,true);
  for(const x of [-266,-254,-226,-214])for(const z of [123,147]){
    parkTree(m,x,z,.9,rng);bench(m,x,z+(z<135?3:-3));
  }
  for(const z of [-210,-170,-130,-90,-49,-12,35,75,115,155]){
    lightpost(m,-154,z+6);lightpost(m,-214,z+6);
  }
  for(let i=0;i<42;i++){
    const a=rng()*6.283,d=196+rng()*77,x=Math.cos(a)*d,z=Math.sin(a)*d;
    if(x<43) m.sphere(x,-5,z,8+rng()*25,4+rng()*20,13+rng()*25,'a4c3ba',4,7);
  }
  return {mesh:renderer.mesh(m),signs:signs.map(s=>renderer.sign(s)),collisions:c};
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
  })];
}
