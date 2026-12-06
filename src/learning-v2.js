// Stable word IDs, not mutable categories. The original translations are untouched.
const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const spec=[
['Begroeten','Begroet iemand en neem afscheid',[[643,663]]],
['Ik en jij','Vertel over jezelf en spreek iemand aan',[[49,55],[125,132]]],
['Ja, nee en vragen','Stel een eenvoudige vraag en reageer',[[62,71],[983,992]]],
['Mijn familie','Benoem je directe familie',[[24,32],[102,124]]],
['Thuis','Benoem dingen in huis',[[1,4],[33,33],[146,164]]],
['Eten aan tafel','Vraag om eten of drinken',[[8,15],[199,207]]],
['Groente en fruit','Benoem boodschappen',[[208,225],[929,937]]],
['Tellen tot twintig','Tel en geef een aantal aan',[[664,684]]],
['Mijn dag','Vertel wanneer je iets doet',[[37,42],[365,372],[703,712]]],
['Basiswerkwoorden','Vertel wat je doet',[[549,564]]],
['Aanwijzen','Wijs een voorwerp of plek aan',[[56,61],[405,418]]],
['In de keuken','Vraag om keukengerei en ingrediënten',[[16,21],[226,237],[857,862]]],
['Mijn kamer','Beschrijf spullen in een kamer',[[165,180],[997,1000]]],
['Kleding','Vertel wat je draagt',[[299,324]]],
['Kleuren','Beschrijf kleuren en vormen',[[325,336]]],
['Gevoelens','Vertel hoe je je voelt',[[734,748],[752,755]]],
['Op school','Praat over school en leren',[[34,34],[491,510],[822,829]]],
['Spelen','Praat over spelen en je beurt',[[842,856]]],
['Boodschappen doen','Vraag naar producten en prijzen',[[7,7],[36,36],[760,778]]],
['In de stad','Vraag waar een plaats is',[[373,390]]],
['Onderweg','Praat over vervoer',[[5,5],[419,445]]],
['De weg vragen','Geef een eenvoudige route aan',[[952,964],[720,733]]],
['Mijn lichaam','Benoem lichaamsdelen',[[251,274]]],
['Gezondheid','Leg uit wat pijn doet',[[275,298],[779,796]]],
['Tijd en kalender','Maak een afspraak',[[337,364]]],
['Weer en seizoenen','Beschrijf het weer',[[450,468],[886,900]]],
['Dieren','Benoem dieren',[[477,490],[917,928]]],
['Buiten','Beschrijf de natuur',[[446,449],[469,476],[996,996]]],
['Meer hoeveelheden','Gebruik getallen en eenheden',[[685,702],[87,93]]],
['Meer vragen','Vraag om uitleg en verbind ideeën',[[72,86],[94,101],[713,719]]],
['Vrienden en mensen','Beschrijf mensen en beroepen',[[133,145],[749,751],[756,759]]],
['Familiebezoek','Praat over familie en feesten',[[873,885]]],
['Beschrijven','Gebruik eenvoudige eigenschappen',[[22,23],[43,48],[598,620]]],
['Meer beschrijven','Vergelijk dingen en situaties',[[621,642]]],
['Wat ik wil','Vertel wat je wilt en nodig hebt',[[565,580]]],
['Samen thuis','Vertel wat je thuis doet',[[181,197],[863,872]]],
['Eten maken','Praat over smaken en koken',[[198,198],[238,250],[938,951]]],
['Werk en afspraken','Praat over werk en taken',[[35,35],[511,532]]],
['Leren en uitleggen','Vertel wat makkelijk of moeilijk is',[[533,548],[830,841]]],
['Telefoon en contact','Praat over bellen en berichten',[[6,6],[798,810],[819,821]]],
['Techniek','Vraag hulp met apparatuur',[[811,818],[993,995]]],
['Op reis','Praat over verblijf en locaties',[[391,404]]],
['Bewegen','Beschrijf beweging en handelingen',[[965,979]]],
['Plannen en wensen','Vertel wat je gaat doen',[[581,597]]],
['Mensen ontmoeten','Praat over bezoek en aankomst',[[980,982]]],
['Meer over het lichaam','Beschrijf lichaamsdelen nauwkeuriger',[[901,916]]],
['Verhalen vertellen','Gebruik woorden uit eerdere lessen',[]],
['Vragen en antwoorden','Combineer eerder geleerde vragen',[]],
['Vrij reageren','Gebruik bekende woorden in situaties',[]],
['Mijn eerste gesprekken','Voer een gesprek met bekende taal',[]]
];
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
export function buildV2Curriculum(words,sentences){
 const lookup=new Map(words.map(w=>[Number(w.id),w])), used=new Set();
 const groups=spec.map(([title,goal,ranges])=>({title,goal,ids:ranges.flatMap(([a,b])=>range(a,b)).filter(id=>{if(used.has(id))return false;used.add(id);return true})}));
 const remaining=[...lookup.keys()].filter(id=>!used.has(id)).sort((a,b)=>a-b);
 remaining.forEach((id,i)=>groups[46+i%4].ids.push(id));
 const active=words.filter(w=>w.status!=='REJECTED');
 return groups.map((g,i)=>{
 const items=g.ids.map(id=>lookup.get(id)).filter(w=>w&&w.status!=='REJECTED');
 const revision=i>=46?active.filter(w=>[49,50,62,63,64,68,69,9,10,24,25,33,38,39,45,643,644,645,646,647].includes(Number(w.id))).slice(i-46,i-46+8):[];
 const levelWords=items.length?items:revision;
 const tokens=levelWords.map(w=>norm(w.dutch)).filter(Boolean);
 const related=sentences.filter(s=>s.status!=='REJECTED'&&tokens.some(t=>(' '+norm(s.dutch)+' ').includes(' '+t+' '))).sort((a,b)=>Number(b.status==='VALIDATED')-Number(a.status==='VALIDATED')||String(a.spoken||a.latin).split(/\s+/).length-String(b.spoken||b.latin).split(/\s+/).length);
 return {id:'v2-level-'+(i+1),number:i+1,title:g.title,goal:g.goal,category:levelWords[0]?.category||'basis',words:levelWords,sentences:related.slice(0,12),difficulty:i<10?'Starter':i<20?'Basis':i<35?'Actief':'Gesprek',phase:i<10?'Eerste gesprekken':i<20?'Dagelijks leven':i<35?'Zelf vertellen':'Samen praten'};
 });
}
export function localDay(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
export function trackWord(previous={},skill,ok,now=Date.now()){
 const old=previous[skill]||{},streak=ok?(old.streak||0)+1:0;
 return {...previous,[skill]:{right:(old.right||0)+(ok?1:0),wrong:(old.wrong||0)+(ok?0:1),streak,due:new Date(now+(ok?[1,3,7,14,30][Math.min(4,streak-1)]:0)*86400000).toISOString(),last:new Date(now).toISOString()}};
}
export function mastery(profile){return ['recognize','recall','listen','speak'].filter(s=>(profile?.[s]?.streak||0)>=3).length}
export function dueWords(words,profiles,known=[],now=Date.now()){const seen=new Set(known.map(Number));return words.filter(w=>w.status!=='REJECTED'&&(profiles[w.id]||seen.has(Number(w.id)))).map(w=>({w,p:profiles[w.id]||{}})).filter(({p})=>!Object.keys(p).length||Object.values(p).some(s=>Date.parse(s.due)<=now)).sort((a,b)=>Object.values(b.p).reduce((n,s)=>n+(s.wrong||0),0)-Object.values(a.p).reduce((n,s)=>n+(s.wrong||0),0)).map(x=>x.w)}
export function goalPercent(value,goal){return Math.max(0,Math.min(100,Math.round((Number(value)||0)/Math.max(1,Number(goal)||1)*100)))}

export function studyStreak(days={},now=new Date(),target=10){let d=new Date(now),count=0;if((days[localDay(d)]||0)<target)d.setDate(d.getDate()-1);while((days[localDay(d)]||0)>=target){count++;d.setDate(d.getDate()-1)}return count}
