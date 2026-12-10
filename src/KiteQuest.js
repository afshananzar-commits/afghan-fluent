export const QUEST_W=3072,QUEST_H=717,QUEST_TARGET=6;
export const QUEST_THEMES=[
 ['Thuis',['home','huis']],['Familie',['family','mensen']],['De bazaar',['food','eten']],['Eten & drinken',['eten','food']],['Samen praten',['basis','social']],['Dagelijks leven',['daily','home','huis']],['Het lichaam',['lichaam']],['Kleding',['kleding']],['Tijd & eigenschappen',['time','adjective']],['Herhaling',['home','huis','food','eten','family','mensen','basis','lichaam','kleding']]
];
export function questRandom(seed){let n=(seed+1)>>>0;return()=>{n=(1664525*n+1013904223)>>>0;return n/4294967296}}
export function questLayout(worldIndex,roundSeed){
 const rnd=questRandom(47+worldIndex*131+roundSeed*17);
 const platforms=[{id:'ground',x1:0,x2:QUEST_W,y:670,level:0}],ladders=[],kites=[],coins=[];
 for(let zone=0;zone<2;zone++){
  const ox=zone*1536,shift=worldIndex%3*12,midY=520-(worldIndex%3)*7,upY=350+(worldIndex%4)*5,topY=180+(worldIndex%2)*10;
  const local=[
   {id:'mL',x1:75+shift,x2:590,y:midY,level:1},{id:'mR',x1:660,x2:1460-shift,y:midY,level:1},
   {id:'uL',x1:165,x2:715,y:upY,level:2},{id:'uR',x1:790,x2:1470,y:upY,level:2},
   {id:'tL',x1:290,x2:845,y:topY,level:3},{id:'tR',x1:930,x2:1445,y:topY,level:3}].map(p=>({...p,id:zone+'-'+p.id,x1:p.x1+ox,x2:p.x2+ox}));
  platforms.push(...local);
  const links=zone===0?[[null,local[0],320],[local[0],local[2],500],[local[2],local[4],670]]:[[null,local[1],1160],[local[1],local[3],950],[local[3],local[5],1300]];
  links.forEach(([low,high,x],i)=>{const xx=ox+x+Math.floor((rnd()-.5)*24);ladders.push({id:'lad-'+zone+'-'+i,x:xx,top:high.y,bottom:low?.y||670,w:48,from:low?.id||'ground',to:high.id})});
  const targets=zone===0?[local[0],local[3],local[4]]:[local[1],local[2],local[5]];
  targets.forEach((p,i)=>{const mouths=ladders.filter(l=>l.to===p.id||l.from===p.id);const spots=[p.x1+95,(p.x1+p.x2)/2,p.x2-95];spots.sort((a,b)=>Math.min(...mouths.map(l=>Math.abs(b-l.x)),9999)-Math.min(...mouths.map(l=>Math.abs(a-l.x)),9999));kites.push({id:zone*3+i+1,x:spots[0],y:p.y-62,platform:p.id})});
  local.forEach((p,i)=>{for(let j=0;j<3;j++){const x=p.x1+48+(p.x2-p.x1-96)*(j+.5)/3;if(kites.every(k=>Math.hypot(k.x-x,k.y-(p.y-36))>76))coins.push({id:'c-'+zone+'-'+i+'-'+j,x,y:p.y-36})}});
  for(let j=0;j<7;j++)coins.push({id:'g-'+zone+'-'+j,x:ox+220+j*170,y:633});
 }
 return {platforms,ladders,kites,coins};
}
export function questWords(vocab,worldIndex,roundSeed){
 const rng=questRandom(213+worldIndex*257+roundSeed*31);
 const all=vocab.filter(w=>w.status==='VALIDATED'&&w.dutch&&w.spoken&&!String(w.spoken).includes('/')&&String(w.dutch).trim());
 const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 const theme=QUEST_THEMES[worldIndex]||QUEST_THEMES[0],pool=all.filter(w=>theme[1].includes(w.category)),unique=(a,key)=>[...new Map(a.map(x=>[String(x[key]).toLowerCase().trim(),x])).values()];
 const selected=[...new Map([...shuffle(all),...shuffle(pool)].map(x=>[String(x.dutch).toLowerCase().trim(),x])).values()];const preferred=shuffle(selected.filter(x=>theme[1].includes(x.category))),extra=shuffle(selected.filter(x=>!theme[1].includes(x.category)));const chosen=[...preferred,...extra].slice(0,QUEST_TARGET);
 return chosen.map((word,i)=>{const reverse=i%2===1,field=reverse?'spoken':'dutch',correct=word[field];const distract=unique([...shuffle(pool),...shuffle(all)],field).filter(w=>String(w[field]).toLowerCase().trim()!==String(correct).toLowerCase().trim()&&w.dutch!==word.dutch&&w.spoken!==word.spoken).slice(0,2);return {word,reverse,correct,options:shuffle([correct,...distract.map(w=>w[field])])}});
}
