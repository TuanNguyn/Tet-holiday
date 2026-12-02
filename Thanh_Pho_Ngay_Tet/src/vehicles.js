import {Mesh, clamp} from './core/engine.js';

// Local -Z is the nose of each vehicle. The bays face away from the plaza.
const models = [
  {name:'Honda Air Blade', style:'sport', paint:'b74748', speed:27, x:-9},
  {name:'Honda SH', style:'scooter', paint:'e8dfce', speed:29, x:-4},
  {name:'Honda Future', style:'underbone', paint:'395771', speed:25, x:1},
  {name:'Lexus RX', style:'suv', paint:'607c78', speed:32, x:8},
  {name:'Audi A4', style:'sedan', paint:'8498b5', speed:35, x:17}
];

function wheel(m,x,z,r,width){
  m.sphere(x,r,z,width,r,r,'30363d',8,12);
  for(const side of [-1,1]){
    m.sphere(x+side*width*.8,r,z,width*.23,r*.56,r*.56,'b6bdba',6,10);
  }
}

function motorcycle(m,{style,paint}){
  const tall=style==='scooter', slim=style==='underbone';
  const radius=tall?.39:.34;
  for(const z of [-.88,.84])wheel(m,0,z,radius,.13);
  m.beam([0,radius,.84],[0,.65,-.35],.18,'54616a');
  m.beam([0,radius,-.88],[0,1.27,-.54],.12,'9ca6aa');
  m.sphere(0,.69,.36,slim?.24:.36,.36,.69,paint);
  m.box(0,.49,-.26,slim?.24:.49,slim?.29:.12,.57,paint);
  m.sphere(0,tall?1.02:.91,-.65,slim?.23:.35,tall?.48:.31,.27,paint);
  m.sphere(0,1.01,.35,.31,.115,.55,'473e40');
  m.box(0,1.27,-.62,.45,.14,.15,'fff1be',.6);
  m.beam([-.43,1.34,-.53],[.43,1.34,-.53],.085,'485660');
  for(const side of [-1,1]){
    m.beam([side*.34,1.34,-.53],[side*.48,1.57,-.59],.035,'707f86');
    m.sphere(side*.48,1.58,-.59,.105,.065,.04,'9ab9c6');
  }
  m.box(0,.79,.99,.35,.1,.08,'d7584e',.4);
}

function car(m,{style,paint}){
  const suv=style==='suv', roof=suv?1.79:1.48;
  for(const x of [-.9,.9])for(const z of [-1.38,1.38])wheel(m,x,z,.4,.18);
  m.box(0,.40,0,1.93,.55,4.55,paint);
  m.box(0,.95,-1.57,1.86,.10,1.32,paint);
  // Sloped windscreen, side glass and rear window share a roof line.
  const base=.94, front=-1.02, back=suv?1.95:1.45, glass='597b8b';
  for(const s of [-1,1]){
    m.quad([s*.92,base,front],[s*.92,base,back],[s*.77,roof,back-.27],[s*.77,roof,front+.48],glass);
    m.beam([s*.91,base,.38],[s*.77,roof,.38],.085,paint);
    m.box(s*.99,.99,-.63,.24,.13,.30,paint);
    m.box(s*.62,.65,-2.29,.52,.17,.05,'fff3cb',.7);
    m.box(s*.65,.68,2.29,.44,.12,.05,'cb534a',.5);
    if(suv)m.beam([s*.65,roof+.12,-.27],[s*.65,roof+.12,1.54],.08,'48575a');
  }
  m.quad([-.91,base,front],[.91,base,front],[.77,roof,front+.48],[-.77,roof,front+.48],glass);
  m.quad([.91,base,back],[-.91,base,back],[-.77,roof,back-.27],[.77,roof,back-.27],glass);
  m.box(0,roof,(front+.48+back-.27)/2,1.55,.075,back-front-.75,paint);
  m.box(0,.48,-2.29,suv?.88:1.04,.23,.07,'39454a');
}

export function createFleet(renderer){
  return models.map(spec=>{
    const m=new Mesh(), bike=['sport','scooter','underbone'].includes(spec.style);
    if(bike)motorcycle(m,spec);else car(m,spec);
    return {...spec,bike,mesh:renderer.mesh(m),type:'vehicle',label:spec.name,
      z:36.5,y:2,angle:Math.PI,velocity:0,radius:bike?1.3:2.55};
  });
}

export function drive(v,dt,throttle,steer,blocked){
  throttle=clamp(throttle,-1,1);
  const target=throttle*(throttle<0?7:v.speed);
  const braking=target*v.velocity<0 || Math.abs(target)<Math.abs(v.velocity);
  const step=(braking?21:v.bike?13:10)*dt;
  v.velocity+=clamp(target-v.velocity,-step,step);
  const distance=v.velocity*dt;
  const steps=Math.max(1,Math.ceil(Math.abs(distance)/.2));
  for(let i=0;i<steps;i++){
    const turn=clamp(steer,-1,1)*Math.sign(v.velocity)*Math.min(Math.abs(v.velocity)/4,1);
    const angle=v.angle-turn*(v.bike?1.95:1.45)*dt/steps;
    const x=v.x-Math.sin(angle)*distance/steps,z=v.z-Math.cos(angle)*distance/steps;
    if(blocked(x,z,v.radius)){v.velocity=0;break;}
    Object.assign(v,{x,z,angle});
  }
}
