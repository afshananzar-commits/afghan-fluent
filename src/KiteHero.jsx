import React from 'react';
import * as T from 'three';
// Articulated child adventurers. All motion is driven by actual travelled distance,
// not by swapping between static pose images. The climb cycle is rung-aligned.
export function heroPose(p){
 const phase=p.motion||0,run=p.pose==='run',climb=p.pose==='climb',jump=p.pose==='jump',glide=p.gliding;
 const t=phase*Math.PI*2;
 const bob=run?Math.abs(Math.sin(t))*3:climb?Math.sin(t*2)*.7:0;
 const a=climb?Math.sin(t):run?Math.sin(t):0;
 const b=climb?Math.sin(t+Math.PI):run?Math.sin(t+Math.PI):0;
 const side=(sign,w)=>{
  if(climb){const f=((phase+(sign===1?.5:0))%1+1)%1,g=(f+.5)%1;const rung=t=>t<.5?-48*t:-24+48*(t-.5);const handY=95+rung(f),footY=26+rung(g);return {shoulder:[sign*15,66+bob,0],elbow:[sign*24,(66+handY)/2,10],hand:[sign*19,handY,24],hip:[sign*8,42+bob,0],knee:[sign*15,(42+footY)/2,14],foot:[sign*13,footY,24]};}
  if(glide)return {shoulder:[sign*15,66,0],elbow:[sign*32,71,0],hand:[sign*46,76,0],hip:[sign*8,42,0],knee:[sign*12,22,10],foot:[sign*13,5,-4]};
  if(jump)return {shoulder:[sign*15,66,0],elbow:[sign*24,78,4],hand:[sign*25,92,9],hip:[sign*8,42,0],knee:[sign*12,25,sign*10],foot:[sign*12,8,sign*6]};
  return {shoulder:[sign*15,66+bob,0],elbow:[sign*20,50+bob,-w*12],hand:[sign*19,36+bob,-w*22],hip:[sign*8,42+bob,0],knee:[sign*9,24+bob,w*16],foot:[sign*10,5+Math.max(0,-w)*9,w*27]};
 };
 return {bob,left:side(-1,a),right:side(1,b),yaw:climb?Math.PI:p.pose==='idle'?p.dir*.18:p.dir*.85};
}
export function createHero(character){
 const girl=character==='girl',root=new T.Group(),body=new T.Group();root.add(body);
 const mat=(color)=>new T.MeshStandardMaterial({color,roughness:.72});
 const skin=mat('#d7a47c'),hair=mat('#3c2b28'),shirt=mat(girl?'#b86174':'#3e8293'),trim=mat(girl?'#efd1a1':'#d9b786'),pants=mat(girl?'#47586b':'#354c57'),shoe=mat('#694e3d'),white=mat('#fff9ec'),dark=mat('#332e2e'),bag=mat('#a76d49');
 const ball=new T.SphereGeometry(1,16,12),capsule=new T.CapsuleGeometry(1,1,5,10),box=new T.BoxGeometry(1,1,1);
 function ell(m,x,y,z,sx,sy,sz){const o=new T.Mesh(ball,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);body.add(o);return o}
 function rounded(m,x,y,z,sx,sy,sz){const o=new T.Mesh(box,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);body.add(o);return o}
 const torso=ell(shirt,0,56,0,19,21,11),hem=ell(trim,0,43,0,18,4,11);
 const neck=ell(skin,0,77,0,6,6,6),head=ell(skin,0,91,0,19,20,17);
 const cap=ell(hair,0,102,-3,20,12,17);ell(hair,-14,96,-4,7,12,13);ell(hair,14,96,-4,7,12,13);
 if(girl){ell(hair,-12,84,-10,8,18,8);ell(hair,12,84,-10,8,18,8);ell(trim,-13,70,-10,5,3,5);ell(trim,13,70,-10,5,3,5)}
 else {ell(hair,-7,106,7,13,6,10);ell(hair,8,105,6,9,5,9)}
 ell(skin,-19,91,0,4,6,5);ell(skin,19,91,0,4,6,5);
 for(let sign of [-1,1]){ell(white,sign*7,93,15,4,4.7,2);ell(dark,sign*7,93,17,2,3,1)}
 ell(skin,0,88,17,3.8,3,3);ell(mat('#915650'),0,83,15.8,4,1.1,1);
 const pack=ell(bag,0,56,-12,13,17,6);ell(trim,0,61,-17,9,4,1.7);
 for(let sign of [-1,1])rounded(bag,sign*12,58,9,3,27,2);
 const limbs=[];
 for(let sign of [-1,1]){
  const upper=new T.Mesh(capsule,shirt),lower=new T.Mesh(capsule,skin),thigh=new T.Mesh(capsule,pants),shin=new T.Mesh(capsule,pants);
  for(const o of [upper,lower,thigh,shin])body.add(o);
  const hand=ell(skin,0,0,0,5,5,4.5),foot=ell(shoe,0,0,0,7,4.5,10);
  limbs.push({upper,lower,thigh,shin,hand,foot});
 }
 const up=new T.Vector3(0,1,0),a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3();
 function segment(o,from,to,r){a.fromArray(from);b.fromArray(to);d.subVectors(b,a);o.position.copy(a).add(b).multiplyScalar(.5);o.scale.set(r,Math.max(1,d.length()/3),r);o.quaternion.setFromUnitVectors(up,d.normalize())}
 function update(p){
  const pose=heroPose(p);const delta=Math.atan2(Math.sin(pose.yaw-body.rotation.y),Math.cos(pose.yaw-body.rotation.y));body.rotation.y+=delta*.38;const dy=pose.bob;
  // Head and backpack keep a stable silhouette.
  torso.position.y=56+dy;hem.position.y=43+dy;
  [pose.left,pose.right].forEach((v,i)=>{const l=limbs[i];segment(l.upper,v.shoulder,v.elbow,5.5);segment(l.lower,v.elbow,v.hand,4.1);segment(l.thigh,v.hip,v.knee,6.2);segment(l.shin,v.knee,v.foot,5.2);l.hand.position.fromArray(v.hand);l.foot.position.fromArray(v.foot);});
 }
 update({pose:'idle',dir:1});return {root,update};
}
// Accessible fallback: rear-facing, alternating arm/leg positions on the ladder.
export function ClimbingHero({character,player,style}){
 const pose=heroPose(player),girl=character==='girl',coat=girl?'#bc7583':'#538d9e';
 const xy=v=>[50+v[0],112-v[1]];const line=(a,b,c,w)=>{const p=xy(a),q=xy(b);return <line x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={c} strokeWidth={w} strokeLinecap="round"/>};
 return <svg className="kq-climbing-hero" viewBox="0 0 100 116" style={style} aria-hidden="true">
 { [pose.left,pose.right].map((v,i)=><g key={i}>{line(v.hip,v.knee,'#425361',12)}{line(v.knee,v.foot,'#425361',10)}<ellipse cx={xy(v.foot)[0]} cy={xy(v.foot)[1]} rx="7" ry="5" fill="#70513e"/>{line(v.shoulder,v.elbow,coat,12)}{line(v.elbow,v.hand,'#d7a47c',8)}<circle cx={xy(v.hand)[0]} cy={xy(v.hand)[1]} r="5" fill="#e2af85"/></g>)}
 <ellipse cx="50" cy="56" rx="19" ry="23" fill={coat}/><rect x="37" y="46" width="26" height="32" rx="8" fill="#a76d49" stroke="#e2b581" strokeWidth="2"/><path d="M40 56h20" stroke="#f0c992" strokeWidth="3"/>
 <ellipse cx="50" cy="21" rx="20" ry="20" fill="#4a322d"/>{girl&&<><ellipse cx="35" cy="39" rx="7" ry="15" fill="#4a322d"/><ellipse cx="65" cy="39" rx="7" ry="15" fill="#4a322d"/></>}
 </svg>
}
