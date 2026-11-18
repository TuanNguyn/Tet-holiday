// Continuous axis remapping: retain built-up bands at full size and shorten
// only the space between them. The same mapping is applied to the ground,
// so geometry, collision surfaces and minimaps remain aligned.
export function compactCity(triangles, gapScale=.15){
  const bands=[[],[]];
  for(const {points:[a,b,c]} of triangles){
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2];
    const vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    const normal=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx);
    // Protect projections of walls, including the footprint between walls.
    if(normal===0||Math.abs(uz*vx-ux*vz)/normal>.15||Math.max(a[1],b[1],c[1])-Math.min(a[1],b[1],c[1])<.8)continue;
    for(const [i,axis] of [0,2].entries())bands[i].push([Math.min(a[axis],b[axis],c[axis])-4,Math.max(a[axis],b[axis],c[axis])+4]);
  }
  const mappings=bands.map(intervals=>{
    const merged=[];
    for(const interval of intervals.sort((a,b)=>a[0]-b[0])){
      const last=merged.at(-1);
      if(last&&interval[0]<=last[1])last[1]=Math.max(last[1],interval[1]);
      else merged.push([...interval]);
    }
    return value=>{
      let retained=0;
      for(const [lo,hi] of merged){if(value<=lo)break;retained+=Math.min(value,hi)-lo;}
      return value*gapScale+retained*(1-gapScale);
    };
  });
  for(const triangle of triangles)triangle.points=triangle.points.map(([x,y,z])=>[mappings[0](x),y,mappings[1](z)]);
}
