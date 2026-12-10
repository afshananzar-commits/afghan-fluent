import React, {useMemo} from 'react';
export const KITE_WORLDS=[
 ['Kabul','Daken van de oude stad','#e5b982','#b86e4e','#517f78','#e6b36a'],
 ['Bamyan','Vallei van de bergen','#e3c9a3','#b58c69','#648b91','#dfac61'],
 ['Herat','De blauwe stad','#e0bf8a','#a46c4c','#3e8790','#dbba74'],
 ['Mazar','Tuin van de blauwe koepels','#e8c99e','#be8057','#367d89','#e9ad5b'],
 ['Panjshir','Langs de groene rivier','#c9d2a0','#849568','#527d76','#eed299'],
 ['Kandahar','De granaatappeltuinen','#e3b989','#ac5e4d','#61796d','#f2c56b'],
 ['Ghazni','De oude torens','#e1b794','#93654f','#658689','#e9c07b'],
 ['Badakhshan','Boven de wolken','#d2d7cd','#9b9d92','#536f81','#f5dba4'],
 ['Nuristan','Houten huizen in de bergen','#d3c09d','#95684b','#4a7768','#e6bc7e'],
 ['Band-e Amir','De turquoise meren','#e5cda9','#b18465','#428d9d','#f1c778']
];
export function KiteScenery({worldIndex,platforms,ladders,kites,found,player,worldWidth,camera,background,worldUnits=1536}){
 const [city,,sand,clay,teal,gold]=KITE_WORLDS[worldIndex]||KITE_WORLDS[0];
 const seed=(n)=>((n*7919+(worldIndex+1)*1013)%997)/997;
 const bands=Array.from({length:Math.ceil(worldUnits/77)+4},(_,i)=>({x:i*77-60,w:65+seed(i+2)*48,h:35+seed(i+6)*135}));
 const art=useMemo(()=>( <svg className="ka-landscape" viewBox={`0 0 ${worldUnits} 717`} preserveAspectRatio="none" aria-hidden="true">
 <defs>
 <linearGradient id="kaWall" x2="0" y2="1"><stop stopColor={sand}/><stop offset="1" stopColor={clay}/></linearGradient>
 <linearGradient id="kaShade" x2="1" y2="1"><stop stopColor="#f4d6aa"/><stop offset="1" stopColor="#86543c"/></linearGradient>
 <linearGradient id="kaRoof" x2="0" y2="1"><stop stopColor="#f6dbac"/><stop offset=".18" stopColor={gold}/><stop offset=".25" stopColor={clay}/><stop offset="1" stopColor="#674634"/></linearGradient>
 <linearGradient id="kaDoor" x2="0" y2="1"><stop stopColor="#243f3d"/><stop offset="1" stopColor={teal}/></linearGradient>
 <linearGradient id="kaGround" x2="0" y2="1"><stop stopColor="#d7bb88"/><stop offset="1" stopColor="#947454"/></linearGradient>
 <pattern id="kaBrick" width="38" height="19" patternUnits="userSpaceOnUse"><path d="M0 0H38M0 19H38M19 0v9.5M0 9.5H38M0 9.5V19M38 9.5V19" stroke="#67432f" strokeOpacity=".13" strokeWidth="1" fill="none"/></pattern>
 <pattern id="kaTile" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill={teal}/><path d="M10 1 19 10 10 19 1 10Z" fill="none" stroke="#f5dcb0" strokeOpacity=".8" strokeWidth="1.6"/><circle cx="10" cy="10" r="2" fill={gold}/></pattern>
 <radialGradient id="kaGlow"><stop stopColor="#ffe6a3" stopOpacity=".85"/><stop offset="1" stopColor="#ffe6a3" stopOpacity="0"/></radialGradient>
 </defs>
 <g opacity=".40" fill="#6d8680">{bands.map((b,i)=><g key={i}><rect x={b.x} y={650-b.h} width={b.w} height={b.h}/><path d={`M${b.x-5} ${650-b.h}h${b.w+10}v-5h-${b.w+10}z`} fill="#d0bd9b"/>{i%4===0&&<path d={`M${b.x+10} ${650-b.h}q${b.w/2-10} -65 ${b.w-20} 0z`} fill={teal}/>}</g>)}</g>

 <g opacity=".60">
 {worldIndex===0&&<g transform="translate(1060 310)"><path d="M-180 310v-170l45 -20v-52h25v52h62v-28h30v28h55v-65h24v65l44 15v175z" fill="#b49576" stroke="#876e58" strokeWidth="2"/><path d="M-180 140h285M-135 120h25M37 120h24" stroke="#e8d2a4" strokeWidth="5"/></g>}
 {worldIndex===1&&<g transform="translate(750 190)"><path d="M-320 430L-230 45 -150 0 30 55 170 20 330 430Z" fill="#b99978"/><path d="M-230 430V180q60 -115 120 0v250M10 430V145q65 -105 130 0v285" fill="#7d7466" opacity=".8"/><path d="M-290 235l530 -15M-260 135l440 -20" stroke="#d7bb93" strokeWidth="8" opacity=".6"/></g>}
 {(worldIndex===2||worldIndex===3)&&<g transform="translate(1050 420)"><rect x="-140" y="-25" width="280" height="210" rx="4" fill="#c6a674"/><path d="M-120 -25Q-120 -100 0 -160Q120 -100 120 -25Z" fill={teal} stroke="#e4d8ac" strokeWidth="4"/><path d="M0 -160V-25M-55 -115Q-85 -70 -55 -25M55 -115Q85 -70 55 -25" fill="none" stroke="#e3c989" strokeWidth="2"/><path d="M-155 180v-275h-26v275M155 180v-275h26v275" fill={teal} stroke="#bca475" strokeWidth="4"/><path d="M-192 -95l24 -40 24 40M144 -95l24 -40 24 40" fill="#d0b886"/><rect x="-50" y="12" width="100" height="140" fill="url(#kaTile)"/></g>}
 {worldIndex===4&&<g><path d="M-50 610Q280 390 560 600T1600 515" fill="none" stroke="#8ab6b0" strokeWidth="55"/><path d="M-50 604Q280 384 560 594T1600 509" fill="none" stroke="#d2e6cf" strokeWidth="5"/>{[250,515,800,1230].map(x=><g key={x} transform={`translate(${x} 480)`}><path d="M0 130V-20" stroke="#8b7559" strokeWidth="8"/><path d="M0 -70Q-55 10 -32 75Q0 110 32 75Q55 10 0 -70" fill="#70936d"/></g>)}</g>}
 {worldIndex===5&&<g>{[180,450,780,1130,1450].map((x,i)=><g key={x} transform={`translate(${x} 515)`}><path d="M0 110V-20" stroke="#7e6248" strokeWidth="8"/><ellipse cy="-20" rx="56" ry="49" fill="#73885c"/>{Array.from({length:7},(_,j)=><circle key={j} cx={(seed(i*9+j)-.5)*83} cy={-20+(seed(j+32)-.5)*55} r="5" fill="#b65d48"/>)}</g>)}</g>}
 {worldIndex===6&&<g>{[450,1160].map(x=><g key={x} transform={`translate(${x} 230)`}><path d="M-50 400 -31 40 -21 0 21 0 31 40 50 400Z" fill="#b98f68" stroke="#8d694a" strokeWidth="3"/>{Array.from({length:9},(_,i)=><path key={i} d={`M-28 ${45+i*34}h56`} stroke="#e5c398" strokeWidth="5"/>)}</g>)}</g>}
 {worldIndex===7&&<g><path d="M-50 415 185 40 310 210 530 0 785 400 1100 30 1600 435Z" fill="#87999e"/><path d="M100 175 185 40 310 210 242 155 190 190 160 148ZM420 135 530 0 625 150 545 112 506 160 480 105ZM985 180 1100 30 1260 220 1130 150 1088 175 1050 128Z" fill="#f3e8d2"/></g>}
 {worldIndex===8&&<g>{[140,440,970,1290].map((x,i)=><g key={x} transform={`translate(${x} ${410-i%2*65})`}><rect x="-74" y="0" width="148" height="160" fill="#987652"/><path d="M-94 5 0 -70 94 5Z" fill="#6d6150"/><path d="M-70 40H70M-70 85H70M-40 5V160M40 5V160" stroke="#d3b78a" strokeWidth="7"/></g>)}</g>}
 {worldIndex===9&&<g><path d="M-20 440Q360 400 600 455T1550 410V560Q1140 605 770 560T-20 565Z" fill="#58a7ae"/><path d="M-20 450Q360 410 600 465T1550 420M-20 540Q360 500 600 555T1550 510" fill="none" stroke="#e5e3b2" strokeWidth="5" opacity=".7"/></g>}
 </g>
 {platforms.filter(p=>p.level>0).slice().sort((a,b)=>a.level-b.level).map((p,i)=>{
 const w=p.x2-p.x1,x=p.x1,y=p.y,ht=p.level===3?116:132,columns=Math.max(2,Math.floor(w/105));
 return <g key={p.id} className="ka-building">
 <path d={`M${x+4} ${y+8}h${w-8}v${ht}l-20 12h-${w-28}z`} fill="#503e31" opacity=".23"/>
 <rect x={x+8} y={y+9} width={w-16} height={ht} rx="2" fill="url(#kaWall)" stroke="#936746" strokeWidth="1.3"/>
 <rect x={x+8} y={y+9} width={w-16} height={ht} fill="url(#kaBrick)"/>
 <rect x={x+w-21} y={y+9} width="13" height={ht} fill="#6c4735" opacity=".28"/>
 <rect x={x+10} y={y+27} width={w-20} height="7" fill="url(#kaTile)" opacity=".86"/>
 {Array.from({length:columns},(_,j)=>{const cx=x+(j+.5)*w/columns,wy=y+51;return <g key={j}><path d={`M${cx-25} ${wy+64}v-43q25 -42 50 0v43z`} fill="#845b40"/><path d={`M${cx-20} ${wy+61}v-40q20 -31 40 0v40z`} fill="url(#kaDoor)" stroke="#f6d8a1" strokeWidth="2"/><path d={`M${cx} ${wy+9}v51M${cx-18} ${wy+37}h36`} stroke="#bfa775" strokeWidth="2"/><path d={`M${cx-26} ${wy+64}h52v5h-52z`} fill="#e1bd89"/></g>})}
 <rect x={x} y={y-3} width={w} height="16" rx="3" fill="url(#kaRoof)" stroke="#8f603c" strokeWidth=".8"/>
 <path d={`M${x+4} ${y-2}h${w-8}`} stroke="#ffedc5" strokeWidth="3" strokeLinecap="round"/>
 <g fill="#e2bc8c" stroke="#936744" strokeWidth=".8">{Array.from({length:Math.floor(w/47)},(_,j)=><rect key={j} x={x+8+j*47} y={y+14} width="30" height="5" rx="1"/>)}</g>
 {i%2===0&&<g transform={`translate(${x+w-43} ${y-4})`}><path d="M-17 0h34l-5 -23h-24z" fill="#b46e4a"/><path d="M0 -22q-30 -18 -14 -40q18 4 14 40q20 -35 29 -15q-5 20 -29 15" fill="#5a8265" stroke="#416c52" strokeWidth="2"/></g>}
 </g>})}
 <rect x="0" y="669" width={worldUnits} height="48" fill="url(#kaGround)"/>
 <rect x="0" y="671" width={worldUnits} height="46" fill="url(#kaBrick)"/><path d={`M0 670H${worldUnits}`} stroke="#f8dfa9" strokeWidth="4"/>
 <g opacity=".84">{Array.from({length:Math.floor(worldUnits/380)},(_,i)=>95+i*380).map((x,i)=><g key={i} transform={`translate(${x} 669)`}><path d="M-10 0Q-5 -36 2 -76" stroke="#70513a" strokeWidth="7" fill="none"/><path d="M2 -58q-40 4 -48 -24q40 -22 48 24q-15 -54 8 -68q35 20 -8 68q26 -40 52 -22q-5 34 -52 22" fill={i%2?teal:'#67875a'} stroke="#456b50" strokeWidth="1.4"/></g>)}</g>
 {ladders.map(l=><g key={l.id} transform={`translate(${l.x} ${l.top})`}><path d={`M-20 0v${l.bottom-l.top}M20 0v${l.bottom-l.top}`} stroke="#503e2d" strokeWidth="9" strokeLinecap="round"/><path d={`M-20 0v${l.bottom-l.top}M20 0v${l.bottom-l.top}`} stroke="#d5aa6e" strokeWidth="5" strokeLinecap="round"/>{Array.from({length:Math.floor((l.bottom-l.top)/22)},(_,i)=><path key={i} d={`M-19 ${12+i*22}h38`} stroke="#b5804e" strokeWidth="6" strokeLinecap="round"/>)}</g>)}
 {kites.filter(k=>!found.has(k.id)).map((k,i)=><g key={k.id} transform={`translate(${k.x} ${k.y})`}><circle r="65" fill="url(#kaGlow)"/><g className="ka-floating" style={{animationDelay:`${i*.35}s`}}><path d="M0 32q-18 17 2 31t-5 31" fill="none" stroke="#f4d9a1" strokeWidth="3" strokeLinecap="round"/><path d="M0 -40 30 -9 0 35 -30 -9Z" fill={['#bd6047','#387f83','#d6a049'][i]} stroke="#fff0c9" strokeWidth="3"/><path d="M0 -40V35M-30 -9H30" stroke="#fff3d4" strokeWidth="2"/><path d="M0 -40 0 -9 30 -9Z" fill="#ffe2a0" opacity=".65"/><path d="M-30 -9 0 -9 0 35Z" fill="#493e3a" opacity=".2"/><path d="M-10 57 10 61 0 51Z M-12 77 9 83 0 71Z" fill={gold}/></g></g>)}
 </svg>),[worldIndex,platforms,ladders,kites,found.size,worldUnits]);
 return <>
 <div className="ka-sky" style={{backgroundImage:'linear-gradient(180deg,#f9dfad18,#bdd9d64d 65%,#f0ca9e70),url("'+background+'")',backgroundPosition:`calc(50% - ${camera*.12}px) center`}}/>
 <div className="ka-world" style={{width:worldWidth,transform:`translate3d(${-camera}px,0,0)`}}>
 {art}
 </div>
 <div className="ka-sunwash"/><div className="ka-wind" aria-hidden="true">{Array.from({length:9},(_,i)=><i key={i} style={{top:`${9+i*9}%`,left:`${seed(i+9)*100}%`,animationDelay:i+'s'}}/>)}</div>
 </>;
}
