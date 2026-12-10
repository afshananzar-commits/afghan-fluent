import React,{useEffect,useRef,useState} from 'react';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {KITE_WORLDS} from './KiteScenery.jsx';
import {createHero} from './KiteHero.jsx';

// Orthographic camera: gameplay stays pixel-aligned with the existing collision plane.
const H=717,W=1536,ANGLE=.22,COS=Math.cos(ANGLE),SIN=Math.sin(ANGLE);
const Y=y=>(H-y)/COS;
const palette=[
 ['#ebc195','#b47954','#427c78','#e6b66e','#ffe2b1'],['#e3c2a0','#a88a6e','#52818d','#d5a866','#f5e1b8'],
 ['#dcb88a','#aa7950','#32868c','#d6ae6e','#ffe0ab'],['#ead0a2','#bd8860','#258c9b','#e6b775','#ffe2b0'],
 ['#d6ceaa','#8d946a','#438178','#d9c17b','#f4e3b2'],['#e9b38b','#ad664e','#5b7968','#e7ac6e','#ffe0a6'],
 ['#dbb58c','#986b51','#5c858d','#dcb77b','#ffe2ac'],['#c6c7bb','#8e948d','#506f8a','#c8ae7e','#e7e8d1'],
 ['#d4b992','#896448','#507d6b','#d1a96b','#f3d9a1'],['#e5cda9','#b18465','#428d9d','#f1c778','#ffe6b1']
];
function random(seed){let n=seed>>>0;return()=>{n=(1664525*n+1013904223)>>>0;return n/4294967296}}
function texture(base,kind,seed){
 const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');const r=random(seed);
 ctx.fillStyle=base;ctx.fillRect(0,0,256,256);
 for(let i=0;i<6500;i++){const a=r();ctx.fillStyle=a>.5?'rgba(255,244,218,'+(r()*.10)+')':'rgba(46,27,19,'+(r()*.10)+')';ctx.fillRect(r()*256,r()*256,1+r()*4,1+r()*3)}
 if(kind==='stone'){for(let y=0;y<256;y+=32){ctx.strokeStyle='rgba(92,58,33,.19)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(256,y);ctx.stroke();for(let x=(y/32%2)*32;x<256;x+=64){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+32);ctx.stroke()}ctx.strokeStyle='rgba(255,241,199,.20)';ctx.beginPath();ctx.moveTo(0,y+2);ctx.lineTo(256,y+2);ctx.stroke()}}
 if(kind==='wood'){for(let i=0;i<80;i++){ctx.strokeStyle='rgba(66,39,19,'+(r()*.18)+')';ctx.beginPath();const y=r()*256;ctx.moveTo(0,y);ctx.bezierCurveTo(85,y+r()*8,160,y-r()*8,256,y);ctx.stroke()}}
 if(kind==='tile'){for(let y=0;y<256;y+=32)for(let x=0;x<256;x+=32){ctx.strokeStyle='#e7cf91';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x+16,y+2);ctx.lineTo(x+30,y+16);ctx.lineTo(x+16,y+30);ctx.lineTo(x+2,y+16);ctx.closePath();ctx.stroke();ctx.fillStyle='#edc67f';ctx.beginPath();ctx.arc(x+16,y+16,2.7,0,Math.PI*2);ctx.fill()}}
 const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.anisotropy=2;return tx;
}
function archShape(w,h){const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(-w/2,h*.66);s.quadraticCurveTo(-w*.5,h*.85,0,h);s.quadraticCurveTo(w*.5,h*.85,w*.5,h*.66);s.lineTo(w*.5,0);s.closePath();return s;}
function build(scene,world,platforms,ladders,kites,W){
 const r=random(71+world*271),[sand,clay,teal,gold,light]=palette[world];const group=new T.Group();scene.add(group);
 const make=(color,roughness=.85,map=null)=>new T.MeshStandardMaterial({color:map?'#ffffff':color,map,roughness,metalness:0});
 const plaster=make(sand,.95,texture(sand,'stone',world+1)),darkPlaster=make(clay,.93,texture(clay,'stone',world+6)),trim=make(gold,.84),edge=make(light,.8),wood=make('#9c6941',.84,texture('#9b6b43','wood',19)),tile=make(teal,.64,texture(teal,'tile',11)),recess=make('#243d3c',.97),bronze=make('#a97a3d',.5),green=make('#507c52',1),green2=make('#809562',1),terra=make('#b26e50',.9);
 const unit=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(1,9,7),cylinder=new T.CylinderGeometry(1,1,1,9),cone=new T.ConeGeometry(1,1,10);
 const meshes=[];
 function mesh(g,m,x,y,z,sx=1,sy=1,sz=1){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);group.add(o);meshes.push(o);return o}
 function box(x,y,z,w,h,d,m){return mesh(unit,m,x,y,z,w,h,d)}
 function beam(x1,y1,z1,x2,y2,z2,width,m){const a=new T.Vector3(x1,y1,z1),b=new T.Vector3(x2,y2,z2),delta=b.clone().sub(a);const o=mesh(cylinder,m,(x1+x2)/2,(y1+y2)/2,(z1+z2)/2,width,delta.length(),width);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());return o}
 const arch=new T.ShapeGeometry(archShape(46,81)),archInner=new T.ShapeGeometry(archShape(37,71));
 function windowAt(x,y,z){mesh(arch,edge,x,y,z);mesh(archInner,recess,x,y+3,z+.8);box(x,y+33,z+1.6,3,61,2,wood);box(x,y+32,z+1.6,36,3,2,wood);box(x,y-2,z+2,49,5,9,trim)}
 function plant(x,y,z,scale=1){mesh(new T.CylinderGeometry(15,10,19,10),terra,x,y+10*scale,z,scale,scale,scale);beam(x,y+17*scale,z,x+3*scale,y+46*scale,z,2*scale,wood);for(let j=0;j<5;j++){const a=j*Math.PI*2/5;const leaf=mesh(sphere,j%2?green:green2,x+Math.cos(a)*12*scale,y+(36+j%2*9)*scale,z+Math.sin(a)*10*scale,8*scale,18*scale,5*scale);leaf.rotation.z=Math.sin(a)*.9;leaf.rotation.y=a}}
 // Backdrop geometry creates layered silhouettes behind the playable architecture.
 const farMat=make('#b8a18a',1),farRoof=make('#c7ad88',1),farBlue=make(teal,.9);
 for(let i=0;i<Math.ceil(W/76)+3;i++){const x=i*76-35,w=55+r()*53,h=45+r()*120,z=-380-r()*130;box(x,Y(664)+h/2,z,w,h,85,farMat);box(x,Y(664)+h,z,w+7,7,92,farRoof);if(i%5===2)mesh(sphere,farBlue,x,Y(664)+h+13,z,w*.39,28,30);}
 // Playable rooftops: front edge is the exact collision plane, walls recessed into the scene.
 platforms.filter(p=>p.level>0).forEach((p,i)=>{
 const x=(p.x1+p.x2)/2,w=p.x2-p.x1,y=Y(p.y),height=p.level===3?112:126,z=-70;
 box(x,y-height/2-5,z,w-13,height,140,plaster);
 box(x+w/2-11,y-height/2-5,1,10,height,8,darkPlaster);
 box(x,y-5,-76,w,11,152,wood);box(x,y+1,-72,w,7,144,trim);
 box(x,y-3,1,w+2,8,7,edge);box(x,y-15,1,w-3,6,9,darkPlaster);box(x,y-25,1,w-20,8,3,tile);
 const n=Math.max(2,Math.floor(w/96));for(let j=0;j<n;j++){const cx=p.x1+(j+.5)*w/n;windowAt(cx,y-117,1.3);if(j<n-1)box(cx+w/n/2,y-69,2,3,77,3,trim)}
 // Low parapet at the back, roof tiles, ceramic plants and a woven canopy.
 box(x,y+15,-134,w-8,28,11,plaster);box(x,y+29,-134,w-8,5,15,edge);
 for(let j=0;j<Math.floor(w/47);j++)box(p.x1+24+j*47,y+35,-134,24,12,12,trim);
 if(i%2===0)plant(p.x2-42,y+5,-82,.85);else plant(p.x1+36,y+5,-81,.76);
 if(i%3===0){const cx=p.x1+75;box(cx,y+31,-90,57,51,55,wood);box(cx,y+58,-90,64,5,62,tile);}
 });
 const gy=Y(670);box(W/2,gy-25,-64,W,50,180,darkPlaster);box(W/2,gy-2,-63,W,5,178,trim);box(W/2,gy-5,16,W,9,5,edge);
 // Ground props and handcrafted timber ladders; no decorative collision surprises.
 Array.from({length:Math.floor(W/380)},(_,i)=>92+i*380).forEach(x=>plant(x,gy+4,-75,1.1));
 // Woven market canopies, suspended pennants and rooftop lanterns.
 for(let x=165;x<W-110;x+=310){const z=-100,y=gy+8;for(let dx of [-45,45])beam(x+dx,y,z,x+dx,y+70,z,3.8,wood);box(x,y+72,z,108,5,72,tile);for(let j=0;j<5;j++)box(x-43+j*22,y+72,z+39,19,10,5,j%2?edge:trim);}
 for(let x=160;x<W-220;x+=460){const z=-180,y=Y(420);beam(x,y,z,x+210,y-15,z,1.4,wood);for(let i=0;i<6;i++){const o=mesh(cone,i%2?tile:terra,x+15+i*35,y-12-i*2,z,7,17,1.5);o.rotation.z=Math.PI;}}
 ladders.forEach(l=>{const lo=Y(l.bottom),hi=Y(l.top),z=18;for(let side of [-19,19])beam(l.x+side,lo,z,l.x+side,hi,z,4.4,wood);for(let y=lo+12;y<hi-4;y+=24)beam(l.x-19,y,z,l.x+19,y,z,3.8,trim)});
 // Distinct regional motifs, rendered as actual geometry.
 if([2,3].includes(world)){const x=1160,z=-265,y=Y(540);box(x,y+80,z,180,160,100,farMat);mesh(sphere,tile,x,y+160,z,95,80,54);for(let dx of [-130,130]){mesh(cylinder,farBlue,x+dx,y+100,z,16,220,16);mesh(cone,trim,x+dx,y+225,z,23,35,23)}}
 if(world===6){for(let x of [430,1110]){mesh(new T.CylinderGeometry(25,41,300,9),farMat,x,Y(620)+150,-270);for(let y=Y(620)+30;y<Y(620)+290;y+=36)mesh(cylinder,trim,x,y,-270,33,5,33)}}
 if(world===8){for(let x of [210,780,1300]){box(x,Y(520)+50,-240,120,100,82,wood);const roof=mesh(cone,farRoof,x,Y(520)+130,-240,100,75,64);roof.rotation.y=Math.PI/4}}
 // Batch static architecture by material; this keeps the mobile GPU draw-call count low.
 const batches=new Map(),originals=new Set();
 for(const o of meshes){o.updateMatrix();let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrix);if(!batches.has(o.material))batches.set(o.material,[]);batches.get(o.material).push(g);originals.add(o.geometry);group.remove(o)}
 for(const [mat,geos] of batches){const merged=mergeGeometries(geos,false);if(merged){const o=new T.Mesh(merged,mat);o.castShadow=true;o.receiveShadow=true;group.add(o)}geos.forEach(g=>g.dispose())}
 originals.forEach(g=>g.dispose());
 // Collectibles are lit, animated, three-dimensional paper diamonds.
 const prizes=new Map();const colors=['#d65d4e','#2a8e97','#e5b53f'];
 kites.forEach((k,i)=>{const g=new T.Group();g.position.set(k.x,Y(k.y),35);group.add(g);const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute([0,44,0,-31,5,0,0,3,10,0,44,0,0,3,10,31,5,0,-31,5,0,0,-39,0,0,3,10,31,5,0,0,3,10,0,-39,0],3));geom.computeVertexNormals();const mat=new T.MeshStandardMaterial({color:colors[i%3],roughness:.72,side:T.DoubleSide,emissive:colors[i%3],emissiveIntensity:.13});const diamond=new T.Mesh(geom,mat);g.add(diamond);const ribs=new T.LineSegments(new T.EdgesGeometry(geom),new T.LineBasicMaterial({color:'#fff0c8'}));g.add(ribs);const tail=new T.Line(new T.BufferGeometry().setFromPoints(Array.from({length:16},(_,j)=>new T.Vector3(Math.sin(j*.55)*8,-39-j*4,-1))),new T.LineBasicMaterial({color:'#fce7b6'}));g.add(tail);prizes.set(k.id,g)});
 // Warm dust motes, drawn in one call.
 const dustGeo=new T.BufferGeometry(),pts=[];for(let j=0;j<100;j++)pts.push(r()*W,r()*H,-30+r()*170);dustGeo.setAttribute('position',new T.Float32BufferAttribute(pts,3));const dust=new T.Points(dustGeo,new T.PointsMaterial({color:'#ffdc95',size:2.1,transparent:true,opacity:.48,sizeAttenuation:false}));group.add(dust);
 return {group,prizes,dust};
}
export function KiteCinema({worldIndex,platforms,ladders,kites,found,worldWidth,camera,viewport,onReady,player,character,worldUnits=W}){
 const mount=useRef(null),engine=useRef(null),latest=useRef({camera,worldWidth,viewport,found,player});latest.current={camera,worldWidth,viewport,found,player};
 useEffect(()=>{const el=mount.current;if(!el)return;let renderer,scene,view,raf,alive=true,observer;
 const dispose=()=>{alive=false;cancelAnimationFrame(raf);observer?.disconnect();if(renderer){renderer.domElement.removeEventListener('webglcontextlost',lost);renderer.dispose();renderer.domElement.remove()}if(scene){const geometries=new Set(),materials=new Set(),textures=new Set();scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material){for(const m of Array.isArray(o.material)?o.material:[o.material]){materials.add(m);if(m.map)textures.add(m.map)}}});geometries.forEach(x=>x.dispose());materials.forEach(x=>x.dispose());textures.forEach(x=>x.dispose())}engine.current=null};
 const lost=e=>{e.preventDefault();alive=false;cancelAnimationFrame(raf);onReady(false)};
 try{renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});renderer.setClearColor(0x000000,0);renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;el.appendChild(renderer.domElement);renderer.domElement.addEventListener('webglcontextlost',lost);
 scene=new T.Scene();scene.add(new T.HemisphereLight('#fff0d3','#506c70',1.45));const sun=new T.DirectionalLight('#ffd29a',2.3);sun.position.set(100,1150,750);sun.target.position.set(worldUnits/2,300,0);sun.castShadow=true;sun.shadow.mapSize.set(2048,1024);Object.assign(sun.shadow.camera,{left:-worldUnits*.65,right:worldUnits*.65,top:850,bottom:-850,near:1,far:3000});sun.shadow.normalBias=1.4;sun.shadow.bias=-.0002;scene.add(sun,sun.target);const fill=new T.DirectionalLight('#a5d6e8',.8);fill.position.set(550,250,-500);scene.add(fill);
 view=new T.OrthographicCamera(-200,200,H/2,-H/2,1,3500);const art=build(scene,worldIndex,platforms,ladders,kites,worldUnits);const hero=createHero(character);scene.add(hero.root);engine.current={renderer,scene,view,art};let lastW=0,lastH=0,lastDraw=0;
 const draw=(time)=>{if(!alive)return;raf=requestAnimationFrame(draw);if(time-lastDraw<25)return;lastDraw=time;try{const p=latest.current,v=p.viewport;if(!v.w||!v.h)return;if(v.w!==lastW||v.h!==lastH){renderer.setSize(v.w,v.h,false);lastW=v.w;lastH=v.h}
 const visible=worldUnits*v.w/p.worldWidth,cx=worldUnits*(p.camera+v.w/2)/p.worldWidth,cy=H/(2*COS);view.left=-visible/2;view.right=visible/2;view.top=H/2;view.bottom=-H/2;view.position.set(cx,cy+SIN*1250,COS*1250);view.lookAt(cx,cy,0);view.updateProjectionMatrix();
 art.prizes.forEach((g,id)=>{g.visible=!p.found.has(id);const k=kites.find(v=>v.id===id);g.position.y=Y(k.y)+Math.sin(time*.002+id)*5;g.rotation.z=Math.sin(time*.0015+id)*.13;g.rotation.y=Math.sin(time*.001+id)*.23});art.dust.position.x=Math.sin(time*.0003)*22;if(p.player){const h=p.player,z=h.pose==='climb'?42:25;hero.root.position.set(h.x+36,Y(h.y+112)+z*Math.tan(ANGLE),z);hero.root.scale.setScalar(1/COS);hero.root.visible=!(h.invuln>0&&Math.floor(time/115)%2);hero.update(h)}renderer.render(scene,view)}catch(e){lost({preventDefault(){}})}};
 renderer.compile(scene,view);onReady(true);raf=requestAnimationFrame(draw);
 }catch(e){onReady(false);dispose()}
 return dispose;
 },[worldIndex,platforms,ladders,kites,character,worldUnits]);
 return <div ref={mount} className="kc-render" aria-hidden="true"/>;
}
