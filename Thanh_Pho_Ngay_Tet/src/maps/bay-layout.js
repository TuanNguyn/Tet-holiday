// Shared control points are junctions. Interpolation passes through them exactly.
const plaza=[1,34], west=[-42,9], north=[-3,-22], east=[34,7];
const village=[-200,23], ridge=[-122,-109], market=[-91,-19], garden=[-158,92];
const marina=[42,-70], dunes=[48,83];
function street(name,width,knots,loop=false){
  const count=knots.length, points=[];
  const knot=i=>knots[loop?(i+count)%count:Math.max(0,Math.min(count-1,i))];
  for(let i=0;i<(loop?count:count-1);i++){
    const a=knot(i-1),b=knot(i),c=knot(i+1),d=knot(i+2);
    const steps=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/3);
    for(let j=0;j<steps;j++){
      const t=j/steps;
      points.push(b.map((v,k)=>.5*(2*v+(-a[k]+c[k])*t+
        (2*a[k]-5*v+4*c[k]-d[k])*t*t+(-a[k]+3*v-3*c[k]+d[k])*t*t*t)));
    }
  }
  points.push(loop?points[0]:knots[count-1]);
  return {name,width,points,loop};
}

export const streets=[
  street('quảng trường',9,[plaza,[-27,29],west,[-32,-13],north,[22,-14],east,[25,26]],true),
  street('phố chợ',8,[west,[-62,5],market,[-122,-30],[-159,-13],village]),
  street('xóm đồi',8,[village,[-247,7],[-281,-38],[-256,-84],[-199,-63],[-175,-74],ridge]),
  street('đại lộ',12,[north,[-26,-44],[-56,-88],ridge,[-157,-146],[-144,-190],[-99,-207],[-65,-169],[-30,-125],marina]),
  street('ven biển',10,[[25,-218],[38,-167],[26,-120],marina,[52,-34],east,[40,41],dunes,[33,127],[52,168]]),
  street('đường hoa',8,[village,[-226,55],[-217,96],garden,[-115,76],[-67,67],[-33,43],plaza]),
  street('ven vườn',7,[garden,[-148,133],[-99,146],[-48,118],[-8,90],dunes]),
  street('hẻm gốm',5,[market,[-103,7],[-130,19],[-141,47],[-115,76]]),
  street('nhánh dân cư',5,[[-247,7],[-263,38],[-289,50],[-301,73]]),
  street('cổng công viên',6,[[-301,73],[-303,94],[-290,105]]),
  street('cổng vườn đông',6,[[-217,96],[-221,108],[-231,116]]),
  street('phố văn phòng',7,[[-56,-88],[-60,-121],[-88,-149],[-144,-190]])
];

export const coast=[];
for(let z=-250;z<=190;z+=4)coast.push([69+8*Math.sin(z/30)+5*Math.sin(z/14),z]);
export function shoreX(z){
  const n=Math.max(0,Math.min(coast.length-1,(z+250)/4));
  const a=Math.floor(n), b=Math.ceil(n);
  return coast[a][0]+(coast[b][0]-coast[a][0])*(n-a);
}
export const dock={x:shoreX(-70)+11,z:-70};
export const parks=[[-271,132,41],[-174,115,24],[-65,91,16]];
