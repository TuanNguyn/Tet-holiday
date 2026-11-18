export const gravity=14;
export const jumpSpeed=5.6;
export function jump(body){
  if(!body.grounded)return false;
  body.vy=jumpSpeed;body.grounded=false;return true;
}
export function settle(body,height){body.y=height;body.vy=0;body.grounded=true;}
export function stepVertical(body,dt,floor){
  const previous=body.y;
  body.y+=body.vy*dt-.5*gravity*dt*dt;
  body.vy-=gravity*dt;
  if(floor!==null&&body.vy<=0&&body.y<=floor&&previous>=floor-.3)settle(body,floor);
  else body.grounded=false;
}
