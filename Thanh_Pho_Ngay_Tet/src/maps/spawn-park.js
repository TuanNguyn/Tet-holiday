export const spawnPark={
  x:-271,z:132,radius:41,name:'Công viên Hồ Xuân',short:'HỒ XUÂN',
  spawn:{x:-270,z:156,angle:0},
  lake:{x:-277,z:128,rx:15,rz:10},
  paths:[
    [[-290,105],[-283,108],[-277,110]],
    [[-277,145],[-277,151],[-270,156]],
    [[-255,128],[-245,128],[-239,119],[-231,116]],
    [[-277,151],[-290,151],[-295,158]],
    [[-270,156],[-252,156],[-249,151]]
  ]
};
export function inParkLake(x,z,pad=0){
  const l=spawnPark.lake;
  return ((x-l.x)/(l.rx+pad))**2+((z-l.z)/(l.rz+pad))**2<1;
}
export function parkLoop(){
  const points=[];
  for(let i=0;i<=64;i++){
    const angle=i/64*Math.PI*2;
    points.push([spawnPark.lake.x+22*Math.cos(angle),spawnPark.lake.z+17*Math.sin(angle)]);
  }
  return points;
}
