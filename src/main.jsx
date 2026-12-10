import React, {useEffect, useMemo, useRef, useState} from 'react';
import { createRoot } from 'react-dom/client';
import { createPortal } from 'react-dom';
import {
  Home, BookOpen, Layers3, MessageCircle, UserRound, Volume2, Mic, Heart,
  ChevronRight, ChevronLeft, Check, Flame, Search, Shuffle, BookText, Trophy,
  Sparkles, Brain, Lock, Gauge, AudioLines, Languages, Download, SkipForward,
  Square, Trash2, RefreshCw, ShieldCheck, X, Eye, BadgeCheck, Play, GripVertical,
  Headphones, Timer, Star, RotateCcw, Medal, Zap
} from 'lucide-react';
import vocabularyRaw from './vocabulary.json';
import sentencesRaw from './sentences.json';
import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import { createClient } from '@supabase/supabase-js';
import './styles.css';
import './kite-premium.css';
import './kite-arcade.css';
import {KiteScenery,KITE_WORLDS} from './KiteScenery.jsx';
import {KiteCinema} from './KiteCinema.jsx';
import './kite-cinematic.css';

// PWA/offline: registreer de service worker en laat hem na iedere online start
// de lokale afbeeldingen alvast downloaden. Dit is met name op iOS betrouwbaarder
// dan ervan uitgaan dat alle afbeeldingen tijdens de install-event zijn gecachet.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' });
      const registration = await navigator.serviceWorker.ready;
      const worker = registration.active || registration.waiting || registration.installing;
      if (navigator.onLine && worker) {
        worker.postMessage({ type: 'CACHE_OFFLINE_ASSETS' });
      }
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        const next = navigator.serviceWorker.controller;
        if (navigator.onLine && next) next.postMessage({ type: 'CACHE_OFFLINE_ASSETS' });
      }, { once: true });
    } catch (error) {
      console.warn('Offline service worker kon niet worden geregistreerd.', error);
    }
  });
}

const vocabHeaders=['id','dutch','english','category','spoken','latin','script','type','confidence','status','exampleNl','exampleSpoken','notes','source'];
const sentenceHeaders=['id','dutch','spoken','latin','status','grammar','notes','source'];
const CONTENT_CACHE_KEY='afghanFluentOneDriveContentV1', CONTENT_STATUS_KEY='afghanFluentOneDriveStatusV1';
const GAME_KEY='afghanFluentGameV2';
const SUPABASE_URL=import.meta.env.VITE_SUPABASE_URL||'https://sxuoipuoegfadgqqmpag.supabase.co';
const SUPABASE_PUBLISHABLE_KEY=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY||import.meta.env.VITE_SUPABASE_ANON_KEY||"sb_publishable_kRUyKgZpMpN0LYgYovWaYA_1PjQPzuh";
if(!SUPABASE_URL||!SUPABASE_PUBLISHABLE_KEY) throw new Error('Supabase configuratie ontbreekt in Vercel.');
const supabase=createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY);
const profileStorageKey=id=>`afghanFluentProgress:${id}`;
const gameStorageKey=id=>`afghanFluentGame:${id}`;

function readJsonStorage(k,f=null){try{return JSON.parse(localStorage.getItem(k)||'null')??f}catch{return f}}
const cachedContent=typeof window!=='undefined'?readJsonStorage(CONTENT_CACHE_KEY):null;
const vocabSource=cachedContent?.vocabulary?.length?cachedContent.vocabulary:vocabularyRaw;
const sentenceSource=cachedContent?.sentences?.length?cachedContent.sentences:sentencesRaw;
const allVocab=vocabSource.map(r=>Object.fromEntries(vocabHeaders.map((h,i)=>[h,r[i]??''])));
const allSentences=sentenceSource.map(r=>Object.fromEntries(sentenceHeaders.map((h,i)=>[h,r[i]??''])));

const vocab=allVocab.filter(x=>x.status!=='REJECTED');
const sentences=allSentences.filter(x=>x.status!=='REJECTED');
async function syncOneDriveContent(){
 const rows=[];
 for(let offset=0;;offset+=500){
  const {data,error}=await supabase.from('learning_content').select('item_type,item_id,payload,updated_at').order('item_type').order('item_id').range(offset,offset+499);
  if(error)throw error; rows.push(...data); if(data.length<500)break;
 }
 const vocabulary=rows.filter(r=>r.item_type==='word').map(r=>r.payload),sentences=rows.filter(r=>r.item_type==='sentence').map(r=>r.payload);
 if(vocabulary.length!==1000||sentences.length!==400)throw new Error('Onvolledige database; lokale reservekopie blijft actief.');
 const version=JSON.stringify(rows.map(r=>[r.item_type,r.item_id,r.updated_at]));
 const data={version,vocabulary,sentences,syncedAt:new Date().toISOString()};
 const changed=readJsonStorage(CONTENT_CACHE_KEY)?.version!==version;
 localStorage.setItem(CONTENT_CACHE_KEY,JSON.stringify(data));
 localStorage.setItem(CONTENT_STATUS_KEY,JSON.stringify({state:'ready',lastSync:data.syncedAt,version,vocabularyCount:vocabulary.length,sentenceCount:sentences.length,source:'Supabase'}));
 return {changed,data};
}
const COACH_IMAGES={welcome:'/images/coach/farangis-welcome.png',tip:'/images/coach/farangis-tip.png',fact:'/images/coach/farangis-fact.png',think:'/images/coach/farangis-think.png',listen:'/images/coach/farangis-listen.png',correct:'/images/coach/farangis-correct.png',good:'/images/coach/farangis-correct.png',almost:'/images/coach/farangis-almost.png',help:'/images/coach/farangis-help.png',explain:'/images/coach/farangis-explain.png',celebrate:'/images/coach/farangis-celebrate.png'};
function Coach({type='tip',text,compact=false,hero=false,placement='edge'}){const src=COACH_IMAGES[type]||COACH_IMAGES.tip;const fallback={welcome:'Salaam! Zullen we samen verder leren? 💛',tip:'Probeer het rustig hardop te zeggen.',good:'Super gedaan! ✨',correct:'Super gedaan! ✨',almost:'Bijna! Probeer het nog één keer.',help:'Zal ik je een handje helpen?',fact:'Wist je dat? Door hardop te oefenen onthoud je woorden beter.',think:'Denk rustig na. Je weet meer dan je denkt.',listen:'Luister goed naar het ritme en de klank.',explain:'Ik leg het stap voor stap uit.',celebrate:'Wauw! Heel goed gedaan! 🎉'};return <div className={`farangis-popout farangis-${type} ${compact?'compact':''} ${hero?'hero':''} placement-${placement}`}><img className="farangis-character" src={src} alt={`Farangis — ${type}`}/><div className="farangis-bubble"><small>FARANGIS</small><span>{text||fallback[type]||fallback.tip}</span></div></div>}

const CATEGORY={home:{label:'Thuis',emoji:'🏡'},food:{label:'Eten & drinken',emoji:'🥣'},travel:{label:'Onderweg',emoji:'🚌'},daily:{label:'Dagelijks',emoji:'☀️'},verbs:{label:'Werkwoorden',emoji:'🏃'},family:{label:'Familie',emoji:'👨‍👩‍👧‍👦'},people:{label:'Mensen',emoji:'🧑'},body:{label:'Lichaam',emoji:'🫶'},clothes:{label:'Kleding',emoji:'🧥'},nature:{label:'Natuur',emoji:'🌿'},animals:{label:'Dieren',emoji:'🐾'},school:{label:'School',emoji:'🎒'},work:{label:'Werk',emoji:'💼'},shopping:{label:'Winkelen',emoji:'🛍️'},time:{label:'Tijd',emoji:'🕰️'},feelings:{label:'Gevoelens',emoji:'💛'},colors:{label:'Kleuren',emoji:'🎨'},numbers:{label:'Getallen',emoji:'🔢'},greetings:{label:'Kennismaking',emoji:'👋'},questions:{label:'Vragen',emoji:'❓'},other:{label:'Overig',emoji:'✨'}};
const iconFor=c=>(CATEGORY[c]||CATEGORY.other).emoji, labelFor=c=>CATEGORY_ALIASES[c]||CATEGORY[c]?.label||c||'Overig';
const CATEGORY_ALIASES={basis:'Basiswoorden',social:'Sociaal',aanvullend:'Aanvullend',mensen:'Mensen',adjective:'Bijvoeglijke naamwoorden',kleding:'Kleding',huis:'Huis & interieur',eten:'Voeding',lichaam:'Lichaam',tijd:'Kalender & tijd',plaats:'Plaatsen',vervoer:'Vervoer',natuur:'Natuur','school & werk':'School & werk',werkwoorden:'Werkwoorden',eigenschap:'Eigenschappen'};
const CATEGORY_PICTURES={home:33,food:10,travel:5,daily:6,verbs:8,family:24,people:102,body:251,clothes:299,nature:450,school:491,work:35,shopping:7,time:37,numbers:665,greetings:643,questions:62,basis:49,social:31,aanvullend:665,mensen:102,adjective:23,kleding:299,huis:146,eten:199,lichaam:251,tijd:344,plaats:374,vervoer:419,natuur:450,'school & werk':491,werkwoorden:556,eigenschap:598};
function CategoryPicture({label}){const word=vocab.find(w=>labelFor(w.category)===label);const id=CATEGORY_PICTURES[word?.category]||word?.id||49;return <img className="category-picture" src={'/images/words/'+String(id).padStart(3,'0')+'.png'} alt="" loading="lazy" decoding="async"/>}
function LessonPicture({lesson}){const id=CATEGORY_PICTURES[lesson?.category]||lesson?.words?.[0]?.id||49;return <img className="lesson-picture" src={'/images/words/'+String(id).padStart(3,'0')+'.png'} alt="" loading="lazy" decoding="async"/>}
const MISSION_TYPES=['picture','listen','sentence','speed'];
const MISSION_LABELS={picture:'Plaatjes',listen:'Luisteren',sentence:'Bouw de zin',speed:'Snelle ronde'};
const MISSION_CONFIG_KEY='afghanFluentEnabledGamesV1';
function readMissionConfig(){const cached=readJsonStorage(MISSION_CONFIG_KEY,null);const list=Array.isArray(cached)?cached:MISSION_TYPES;return MISSION_TYPES.filter(m=>list.includes(m))}
// Runtime config is the single source of truth while the app is open.
// localStorage is only an offline/startup cache; Supabase remains authoritative.
let runtimeMissionConfig=readMissionConfig();
function cacheMissionConfig(list){const clean=MISSION_TYPES.filter(m=>list.includes(m));runtimeMissionConfig=clean;try{localStorage.setItem(MISSION_CONFIG_KEY,JSON.stringify(clean))}catch{}return clean}
function activeMissionTypes(){return runtimeMissionConfig}
function normalizeMissionConfig(raw){
 if(Array.isArray(raw))return MISSION_TYPES.filter(m=>raw.includes(m));
 if(raw&&typeof raw==='object'){
  if(Array.isArray(raw.missions))return MISSION_TYPES.filter(m=>raw.missions.includes(m));
  const legacy={picture:raw.picture??raw.pictures,listen:raw.listen??raw.listening,sentence:raw.sentence,speed:raw.speed??raw.quick};
  if(Object.values(legacy).some(v=>typeof v==='boolean'))return MISSION_TYPES.filter(m=>legacy[m]!==false);
 }
 return MISSION_TYPES;
}
async function fetchMissionConfig(){
 // Centrale configuratie: exact het app_settings-schema dat in Supabase is aangemaakt.
 // id = 'game_settings', value = {pictures,listening,sentence,quick}
 const{data,error}=await supabase.from('app_settings').select('value').eq('id','game_settings').maybeSingle();
 if(error)throw error;
 if(!data){
  const defaults={pictures:true,listening:true,sentence:true,quick:true};
  const inserted=await supabase.from('app_settings').upsert({id:'game_settings',value:defaults},{onConflict:'id'}).select('value').single();
  if(inserted.error)throw inserted.error;
  return cacheMissionConfig(normalizeMissionConfig(inserted.data?.value));
 }
 return cacheMissionConfig(normalizeMissionConfig(data.value));
}
async function persistMissionConfig(list){
 const missions=MISSION_TYPES.filter(m=>list.includes(m));
 const value={pictures:missions.includes('picture'),listening:missions.includes('listen'),sentence:missions.includes('sentence'),quick:missions.includes('speed')};
 // Eén eenvoudige upsert op de rij die door de gedeelde SQL wordt aangemaakt.
 // We schrijven bewust alleen id + value, zodat deze code ook werkt als een oudere
 // app_settings-tabel geen updated_at-kolom heeft.
 const result=await supabase.from('app_settings').upsert({id:'game_settings',value},{onConflict:'id'}).select('value').single();
 if(result.error)throw result.error;
 const saved=normalizeMissionConfig(result.data?.value||value);
 cacheMissionConfig(saved);
 return saved;
}
const CURRICULUM_ORDER=['greetings','numbers','family','people','home','food','daily','questions','verbs','time','school','clothes','body','feelings','shopping','travel','work','nature','animals','colors','other'];
const LEVEL_TITLES=['Eerste woorden','Hallo & kennismaken','Tellen & kiezen','Mijn familie','Mensen om je heen','Thuis','Eten & drinken','Elke dag','Vragen stellen','Doen & bewegen','Tijd & plannen','School & leren','Kleding','Lichaam & gezondheid','Gevoelens','Winkelen','Onderweg','Werk & afspraken','Buiten & natuur','Dieren','Kleuren & beschrijven','Meer dagelijkse woorden','Korte antwoorden','Korte zinnen','Luisteren in context','Zinnen combineren','Vraag en antwoord','Dagelijkse gesprekken','Thuis praten','Samen eten','Op pad','Plannen maken','Vertellen wat je doet','Vertellen wat je wilt','Mensen beschrijven','Plaatsen beschrijven','Meer luisteren','Sneller herkennen','Langere zinnen','Gesprekken volgen','Zonder vertaling denken','Tempo maken','Combineren & reageren','Praktische gesprekken','Vrijer spreken','Natuurlijk luisteren','Snel reageren','Alles door elkaar','Eindmissie','Afghan Fluent'];
function buildCurriculum(){
 const rank=Object.fromEntries(CURRICULUM_ORDER.map((c,i)=>[c,i]));
 const grouped={};
 allVocab.forEach(w=>{const c=w.category||'other';(grouped[c]??=[]).push(w)});
 Object.values(grouped).forEach(list=>list.sort((a,b)=>Number(a.id)-Number(b.id)));
 const categories=Object.keys(grouped).sort((a,b)=>(rank[a]??999)-(rank[b]??999));

 // Verdeel de 50 levels over de echte categorieën. Een level bevat NOOIT
 // woorden uit twee verschillende categorieën.
 const targetLevels=50;
 const total=Math.max(1,allVocab.length);
 const allocation=Object.fromEntries(categories.map(c=>[c,1]));
 let remaining=Math.max(0,targetLevels-categories.length);
 const exact=categories.map(c=>({c,share:grouped[c].length/total*targetLevels}));
 while(remaining>0){
  const pick=[...exact].sort((a,b)=>(b.share-allocation[b.c])-(a.share-allocation[a.c]))[0];
  allocation[pick.c]++;remaining--;
 }

 const levels=[];
 const normalize=t=>(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]/g,' ');
 const sentenceMatchesWords=(sentence,words)=>{
  const hayNl=` ${normalize(sentence.dutch)} `;
  const haySp=` ${normalize(sentence.spoken||sentence.latin)} `;
  return words.some(w=>{
   const nl=normalize(w.dutch).trim(),sp=normalize(w.spoken||w.latin).trim();
   return (nl&&hayNl.includes(` ${nl} `))||(sp&&haySp.includes(` ${sp} `));
  });
 };

 categories.forEach(category=>{
  const words=grouped[category];
  const count=Math.min(allocation[category],words.length);
  for(let part=0;part<count;part++){
   const from=Math.floor(part*words.length/count),to=Math.floor((part+1)*words.length/count);
   const levelWords=words.slice(from,to).filter(w=>w.status!=='REJECTED');
   const related=sentences.filter(s=>sentenceMatchesWords(s,levelWords));
   const maxWords=levels.length<10?4:levels.length<25?6:levels.length<40?9:99;
   let levelSentences=related.filter(x=>{const n=(x.spoken||x.latin||'').trim().split(/\s+/).filter(Boolean).length;return n>=3&&n<=maxWords});
   if(levelSentences.length<4)levelSentences=related;
   levelSentences=levelSentences.slice(0,12);
   const number=levels.length+1;
   const categoryLabel=labelFor(category);
   const title=count>1?`${categoryLabel} ${part+1}`:categoryLabel;
   const phase=number<=10?'Herkennen & uitspreken':number<=20?'Korte zinnen begrijpen':number<=30?'Zelf zinnen maken':number<=40?'Gesprekken volgen':'Vrij reageren';
   const difficulty=number<=10?'Starter':number<=20?'Basis':number<=30?'Actief':number<=40?'Gesprek':'Vloeiender';
   levels.push({id:`level-${number}`,number,title,category,emoji:iconFor(category),words:levelWords,sentences:levelSentences,difficulty,phase});
  }
 });
 return levels.slice(0,targetLevels);
}
const CURRICULUM=buildCurriculum();
const seeded=n=>((Number(n||1)*9301+49297)%233280)/233280;
function dayKey(d=new Date()){return d.toISOString().slice(0,10)}
function loadProgress(userId){return readJsonStorage(userId?profileStorageKey(userId):'afghanFluentProgress',{})}
function saveProgress(userId,p){localStorage.setItem(userId?profileStorageKey(userId):'afghanFluentProgress',JSON.stringify(p))}
function useAppState(userId,cloudProgress,onCloudChange){
 const[progress,setProgress]=useState(()=>loadProgress(userId));
 useEffect(()=>{if(!userId)return;const local=loadProgress(userId);setProgress(cloudProgress&&Object.keys(cloudProgress).length?{...local,...cloudProgress}:local)},[userId,cloudProgress]);
 const update=fn=>setProgress(p=>{const n=typeof fn==='function'?fn(p):fn;saveProgress(userId,n);onCloudChange?.(n);return n});
 return{progress,update,knownIds:new Set(progress.known||[]),favorites:new Set(progress.favorites||[])};
}
function loadGame(userId){return readJsonStorage(userId?gameStorageKey(userId):GAME_KEY,{})}
function saveGame(userId,g){localStorage.setItem(userId?gameStorageKey(userId):GAME_KEY,JSON.stringify(g))}
function useGameState(userId,cloudGame,onCloudChange){
 const[game,setGame]=useState(()=>loadGame(userId));
 useEffect(()=>{if(!userId)return;const local=loadGame(userId);setGame(cloudGame&&Object.keys(cloudGame).length?{...local,...cloudGame}:local)},[userId,cloudGame]);
 const updateGame=fn=>setGame(g=>{const n=typeof fn==='function'?fn(g):fn;saveGame(userId,n);onCloudChange?.(n);return n});
 const xp=game.xp||0,completed=new Set(game.completedLevels||[]),level=Math.min(50,Math.max(1,completed.size+1));return{game,updateGame,xp,level,levelXp:game.levelPoints?.[level]||0,daily:game.daily?.date===dayKey()?(game.daily.xp||0):0,goal:game.dailyGoal||80,kiteTickets:game.kiteTickets||0};
}
function rewardFor(base,{hint=false,wrong=0,revealed=false}={}){let n=base;if(hint)n*=.75;if(wrong)n*=Math.max(.35,1-Math.min(3,wrong)*.15);if(revealed)n*=.5;return Math.max(1,Math.round(n))}
function awardXP(gs,n,reason,level=null){gs.updateGame(g=>{const d=g.daily?.date===dayKey()?g.daily:{date:dayKey(),xp:0},lp={...(g.levelPoints||{})},after=(g.xp||0)+n;if(level)lp[level]=(lp[level]||0)+n;return{...g,xp:after,levelPoints:lp,daily:{date:dayKey(),xp:(d.xp||0)+n},lastActivity:{date:new Date().toISOString(),reason,amount:n}}})}
function completeMission(gs,level,type){if(!level||!MISSION_TYPES.includes(type))return;gs.updateGame(g=>{const missions={...(g.levelMissions||{})},done=new Set(missions[level]||[]);done.add(type);missions[level]=[...done];const required=activeMissionTypes(),completed=new Set(g.completedLevels||[]);let tickets=g.kiteTickets||0;if(required.every(m=>done.has(m))&&!completed.has(level)){completed.add(level);tickets+=1}return{...g,levelMissions:missions,completedLevels:[...completed].sort((a,b)=>a-b),kiteTickets:tickets}})}
function saveMissionResult(gs,level,type,correct,total,minCorrect=0){const accuracy=total?Math.round(correct/total*100):0,passed=total>0&&correct>=minCorrect&&accuracy>80;gs.updateGame(g=>{const levelResult={...(g.levelResults?.[level]||{}),[type]:{correct,total,accuracy,passed,finishedAt:new Date().toISOString()}},levelResults={...(g.levelResults||{}),[level]:levelResult},missions={...(g.levelMissions||{})},done=new Set(missions[level]||[]);if(passed)done.add(type);else done.delete(type);missions[level]=[...done];const wordsDone=!!g.levelWordsCompleted?.[level],allPassed=activeMissionTypes().every(m=>levelResult[m]?.passed===true),completed=new Set(g.completedLevels||[]);let tickets=g.kiteTickets||0;if(wordsDone&&allPassed&&!completed.has(level)){completed.add(level);tickets+=1}return{...g,levelResults,levelMissions:missions,completedLevels:[...completed].sort((a,b)=>a-b),kiteTickets:tickets}});return{accuracy,passed}}
function markLevelWordSeen(gs,level,wordId,totalWordIds=[]){if(!level||!wordId)return;gs.updateGame(g=>{const seenMap={...(g.levelWordSeen||{})},seen=new Set(seenMap[level]||[]);seen.add(Number(wordId));seenMap[level]=[...seen];const required=[...new Set((totalWordIds||[]).map(Number).filter(Number.isFinite))],wordsDone=required.length>0&&required.every(id=>seen.has(id)),completedMap={...(g.levelWordsCompleted||{})};if(wordsDone)completedMap[level]=true;const results=g.levelResults?.[level]||{},allPassed=activeMissionTypes().every(m=>results[m]?.passed===true),completed=new Set(g.completedLevels||[]);let tickets=g.kiteTickets||0;if(wordsDone&&allPassed&&!completed.has(level)){completed.add(level);tickets+=1}return{...g,levelWordSeen:seenMap,levelWordsCompleted:completedMap,completedLevels:[...completed].sort((a,b)=>a-b),kiteTickets:tickets}})}
function levelWordsDone(game,level){return !!game.game.levelWordsCompleted?.[level]}
function remember(gs,k,v){gs.updateGame(g=>({...g,positions:{...(g.positions||{}),[k]:v}}))}
function practice(gs,k,ok){gs.updateGame(g=>{const p={...(g.practice||{})},o=p[k]||{right:0,wrong:0,priority:0,streak:0};const streak=ok?(o.streak||0)+1:0,days=ok?(streak>=4?14:streak>=3?7:streak>=2?3:1):0;p[k]={right:o.right+(ok?1:0),wrong:o.wrong+(ok?0:1),priority:Math.max(0,(o.priority||0)+(ok?-1:3)),streak,due:new Date(Date.now()+days*86400000).toISOString(),last:new Date().toISOString(),mastered:streak>=4};return{...g,practice:p}})}
function reviewItems(game,limit=20){const now=Date.now();return Object.entries(game.game.practice||{}).filter(([,v])=>!v.due||new Date(v.due).getTime()<=now||(v.priority||0)>0).sort((a,b)=>(b[1].priority||0)-(a[1].priority||0)).slice(0,limit)}
function masteryCount(game){return Object.values(game.game.practice||{}).filter(v=>v.mastered).length}
async function speak(text,rate=.86,itemType=null,itemId=null){
 // Hybride uitspraak: 1) opname van Farangis, 2) Dari/Afghanistan (fa-AF), 3) Perzisch/Iran (fa-IR).
 // Bewust geen Nederlandse/default stem als fallback.
 if(itemType&&itemId){
  try{
   const{data}=await supabase.from('audio_recordings').select('storage_path').eq('item_type',itemType).eq('item_id',Number(itemId)).eq('approved',true).maybeSingle();
   if(data?.storage_path){
    const{data:urlData}=supabase.storage.from('farangis-audio').getPublicUrl(data.storage_path);
    if(urlData?.publicUrl){
     const audio=new Audio(urlData.publicUrl);
     await audio.play();
     return;
    }
   }
  }catch(e){console.warn('Farangis-audio niet beschikbaar; TTS fallback wordt gebruikt.',e)}
 }
 if(!text||!('speechSynthesis'in window)||!('SpeechSynthesisUtterance'in window))return;
 const synth=window.speechSynthesis;
 const getVoices=()=>synth.getVoices?.()||[];
 let voices=getVoices();
 if(!voices.length){
  await new Promise(resolve=>{let done=false;const finish=()=>{if(done)return;done=true;resolve()};const timer=setTimeout(finish,350);synth.addEventListener?.('voiceschanged',()=>{clearTimeout(timer);finish()},{once:true})});
  voices=getVoices();
 }
 const lang=v=>(v?.lang||'').toLowerCase();
 const voice=voices.find(v=>lang(v)==='fa-af')||voices.find(v=>lang(v).startsWith('fa-af'))||voices.find(v=>lang(v)==='fa-ir')||voices.find(v=>lang(v).startsWith('fa-ir'));
 if(!voice){console.warn('Geen fa-AF of fa-IR stem beschikbaar op dit apparaat.');return}
 synth.cancel();
 const u=new SpeechSynthesisUtterance(text);
 u.voice=voice;
 u.lang=lang(voice).startsWith('fa-af')?'fa-AF':'fa-IR';
 u.rate=rate;
 u.pitch=1;
 synth.speak(u);
}
function shuffle(a){a=[...a];for(let i=a.length-1;i;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}


function LoginScreen({onReady}){
 const[email,setEmail]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const login=async e=>{e.preventDefault();setBusy(true);setError('');const raw=email.trim();const slug=raw.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'.').replace(/^\.+|\.+$/g,'');const loginEmail=raw.includes('@')?raw:`${slug}@users.afghan-fluent.local`;const{data,error}=await supabase.auth.signInWithPassword({email:loginEmail,password});setBusy(false);if(error)return setError('Inloggen lukt niet. Controleer je naam/e-mailadres en wachtwoord.');onReady?.(data.session)};
 return <div className="auth-shell"><div className="auth-card"><Brand/><div className="auth-coach"><img src={COACH_IMAGES.welcome} alt="Farangis"/></div><small>WELKOM TERUG</small><h1>Salaam 👋</h1><p>Log in om je eigen woorden, VP en voortgang te laden.</p><form onSubmit={login}><label>Naam of e-mailadres<input type="text" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} required/></label><label>Wachtwoord<input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required/></label>{error&&<div className="auth-error">{error}</div>}<button className="auth-primary" disabled={busy}>{busy?'Even laden…':'Inloggen'}</button></form></div></div>
}
async function loadCloudState(session){
 const headers={Authorization:`Bearer ${session.access_token}`};
 const [profileResponse,stateResponse]=await Promise.all([
  fetch('/api/profile',{headers,cache:'no-store'}),
  fetch(`/api/game-state?ts=${Date.now()}`,{headers,cache:'no-store'})
 ]);
 const profileData=await profileResponse.json().catch(()=>({}));
 if(!profileResponse.ok)throw new Error(profileData?.error||'Profiel kon niet worden geladen.');
 const stateData=await stateResponse.json().catch(()=>({}));
 if(!stateResponse.ok)console.error('Cloudvoortgang laden mislukt',stateData?.error||stateResponse.statusText);
 const cloud=stateResponse.ok?stateData?.state:null;
 return{
  ...profileData,
  progress:cloud?.progress&&Object.keys(cloud.progress).length?cloud.progress:profileData.progress,
  game:cloud?.game&&Object.keys(cloud.game).length?cloud.game:profileData.game,
  hasFullCloudState:!!cloud
 };
}
function AdminPanel({session,profile,enabledMissions=MISSION_TYPES,onMissionToggle,missionConfigStatus=''}){
 const[users,setUsers]=useState([]),[name,setName]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[msg,setMsg]=useState('');
 const[workspace,setWorkspace]=useState(false),[recordType,setRecordType]=useState('word'),[cursor,setCursor]=useState(0),[audioReady,setAudioReady]=useState(false),[recording,setRecording]=useState(false),[audioUrl,setAudioUrl]=useState(null);
 const[recordedMap,setRecordedMap]=useState({}),[currentAudio,setCurrentAudio]=useState(null),[searchAudio,setSearchAudio]=useState('');
 const mediaRef=useRef(null),chunksRef=useRef([]),streamRef=useRef(null),mounted=useRef(true),urlRef=useRef(null);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;const mr=mediaRef.current;if(mr?.state==='recording'){mr.onstop=null;mr.stop()}streamRef.current?.getTracks().forEach(t=>t.stop());if(urlRef.current)URL.revokeObjectURL(urlRef.current)}},[]);

 const refresh=async()=>{const r=await fetch('/api/admin-users',{headers:{Authorization:`Bearer ${session.access_token}`}});const j=await r.json();if(r.ok)setUsers(j.users||[])};
 const loadAudioState=async()=>{
  const map={};for(let offset=0;;offset+=500){const{data,error}=await supabase.from('audio_recordings').select('item_type,item_id,storage_path,updated_at').eq('approved',true).order('item_type').order('item_id').range(offset,offset+499);if(error){setMsg(error.message);return}for(const r of data||[])map[`${r.item_type}:${r.item_id}`]=r;if(!data||data.length<500)break;}setRecordedMap(map);setAudioReady(true);
 };
 useEffect(()=>{refresh();loadAudioState()},[]);

 const createUser=async e=>{e.preventDefault();setBusy(true);setMsg('');const r=await fetch('/api/admin-users',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${session.access_token}`},body:JSON.stringify({displayName:name,password})});const j=await r.json();setBusy(false);setMsg(r.ok?'Gebruiker aangemaakt.':j.error||'Aanmaken mislukt.');if(r.ok){setName('');setPassword('');refresh()}};
 const resetUser=async id=>{if(!confirm('Alle leerprogressie van deze gebruiker resetten?'))return;const r=await fetch('/api/admin-reset',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${session.access_token}`},body:JSON.stringify({userId:id})});setMsg(r.ok?'Voortgang gereset.':'Resetten mislukt.')};

 const [validationFilter,setValidationFilter]=useState('pending');
 const cursorKey=(type,filter)=>`afghanFluentValidationCursor:${session.user.id}:${type}:${filter}`;
 const remembered=(type,filter)=>Number(readJsonStorage(cursorKey(type,filter),0))||0;
 const filterKey=type=>`afghanFluentValidationFilter:${session.user.id}:${type}`;
 const openWorkspace=type=>{const f=readJsonStorage(filterKey(type),'pending');const filter=['pending','validated','audio','all'].includes(f)?f:'pending';setRecordType(type);setValidationFilter(filter);setCursor(remembered(type,filter));setSearchAudio('');setWorkspace(true);setMsg('')};
 const items=recordType==='word'?allVocab:allSentences;
 const filteredItems=items.filter(x=>(validationFilter==='all'||(validationFilter==='pending'&&x.status!=='VALIDATED')||(validationFilter==='validated'&&x.status==='VALIDATED')||(validationFilter==='audio'&&audioReady&&!recordedMap[recordType+':'+Number(x.id)]))&&`${x.id} ${x.dutch} ${x.spoken||x.latin}`.toLowerCase().includes(searchAudio.trim().toLowerCase()));
 const ordered=filteredItems.slice().sort((a,b)=>Number(a.id)-Number(b.id));
 const item=ordered.find(x=>Number(x.id)>=cursor)||ordered[0]||null;
 const recordIndex=item?ordered.indexOf(item):0;
 const validatedCount=items.filter(x=>x.status==='VALIDATED').length;
 const pendingCount=items.length-validatedCount;
 useEffect(()=>{if(workspace&&item&&!searchAudio&&(validationFilter!=='audio'||audioReady)){try{localStorage.setItem(cursorKey(recordType,validationFilter),JSON.stringify(Number(item.id)))}catch{}}},[workspace,recordType,validationFilter,item?.id,searchAudio,audioReady]);
 const [draft,setDraft]=useState(null);
 const headers=recordType==='word'?vocabHeaders:sentenceHeaders;
 useEffect(()=>{setDraft(item?{...item}:null)},[recordType,item?.id]);
 const writeValidation=async(status)=>{const next={...draft,status};const payload=headers.map(h=>next[h]??'');if(!String(next.dutch||'').trim()||!String(next.spoken||'').trim())throw new Error('Vul Nederlands en fonetisch in.');const {data,error}=await supabase.from('learning_content').update({payload}).eq('item_type',recordType).eq('item_id',Number(item.id)).select('item_id').single();if(error||!data)throw error||new Error('Geen schrijfrechten');Object.assign(item,next);setDraft(next);try{const cache=readJsonStorage(CONTENT_CACHE_KEY);const key=recordType==='word'?'vocabulary':'sentences';if(cache?.[key]){cache[key]=cache[key].map(row=>Number(row[0])===Number(item.id)?payload:row);localStorage.setItem(CONTENT_CACHE_KEY,JSON.stringify(cache));}}catch{} };
 const saveValidation=async(status,advance=true)=>{
  if(!draft||!item||busy||recording||audioUrl)return;
  setBusy(true);setMsg('');
  try{
   await writeValidation(status);setMsg('Validatie opgeslagen ✓');if(advance)goNext(validationFilter==='pending'&&status==='VALIDATED'||validationFilter==='validated'&&status!=='VALIDATED');
  }catch(e){setMsg(e.message||'Opslaan mislukt')}finally{setBusy(false)}
 };
 const importContent=async(file)=>{
 if(!file||busy||recording||audioUrl)return;
 setBusy(true);setMsg('');
 try{
 const wb=XLSX.read(await file.arrayBuffer());
 const rows=[];
 for(const [name,type,cols,source] of [['Woorden','word',vocabHeaders,allVocab],['Zinnen','sentence',sentenceHeaders,allSentences]]){
 if(!wb.Sheets[name])throw new Error('Werkblad ontbreekt: '+name);
 const [head,...body]=XLSX.utils.sheet_to_json(wb.Sheets[name],{header:1,defval:'',blankrows:false});
 if(JSON.stringify(head)!==JSON.stringify(cols))throw new Error('Gebruik het geëxporteerde Excel-formaat.');
 const ids=new Set(source.map(x=>Number(x.id)));
 if(body.length!==source.length)throw new Error('Onjuist aantal items in '+name);
 for(const row of body){const id=Number(row[0]);if(!ids.delete(id))throw new Error('Onbekend of dubbel ID: '+id);
 const payload=cols.map((h,i)=>i===0?id:String(row[i]??''));
 if(!payload[1].trim()||!payload[cols.indexOf('spoken')].trim())throw new Error('Vertaling ontbreekt bij '+id);
 rows.push({item_type:type,item_id:id,payload});}
 }
 if(!confirm('Alle 1400 items bijwerken vanuit Excel?'))return;
 const {error}=await supabase.rpc('import_learning_content',{items:rows});if(error)throw error;
 await syncOneDriveContent();location.reload();
 }catch(e){setMsg(e.message||'Import mislukt')}finally{setBusy(false)}
 };
 const exportContent=async()=>{
  setBusy(true);try{
   const {data}=await syncOneDriveContent();
   const wb=XLSX.utils.book_new();
   XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([vocabHeaders,...data.vocabulary]),'Woorden');
   XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([sentenceHeaders,...data.sentences]),'Zinnen');
   XLSX.writeFile(wb,'Afghan-Fluent-actueel.xlsx');setMsg('Excel geëxporteerd');
  }catch(e){setMsg(e.message)}finally{setBusy(false)}
 };
 const spoken=draft?.spoken||draft?.latin||item?.spoken||item?.latin;
 const audioKey=item?`${recordType}:${Number(item.id)}`:'';
 const existing=recordedMap[audioKey];
 const recordedCount=Object.keys(recordedMap).filter(k=>k.startsWith(`${recordType}:`)).length;
 const progressPct=items.length?Math.round(recordedCount/items.length*100):0;

 useEffect(()=>{
  if(urlRef.current)URL.revokeObjectURL(urlRef.current);urlRef.current=null;setAudioUrl(null);mediaRef.current=null;setCurrentAudio(null);
  if(!existing?.storage_path)return;
  const{data}=supabase.storage.from('farangis-audio').getPublicUrl(existing.storage_path);
  if(data?.publicUrl)setCurrentAudio(data.publicUrl);
 },[audioKey,existing?.storage_path]);

 const goNext=(removed=false)=>{if(!item)return;if(recordIndex<ordered.length-1)setCursor(Number(ordered[recordIndex+1].id));else if(removed)setCursor(Number(item.id)+1);else setCursor(Number(item.id))};
 const goPrev=()=>{if(recordIndex>0)setCursor(Number(ordered[recordIndex-1].id))};

 const startRecording=async()=>{
  try{
   setMsg('');
   if(!item||busy||recording||audioUrl)return;
   setRecording(true);
   const stream=await navigator.mediaDevices.getUserMedia({audio:true});if(!mounted.current){stream.getTracks().forEach(t=>t.stop());return}streamRef.current=stream;
   const mr=new MediaRecorder(stream);chunksRef.current=[];
   mr.ondataavailable=e=>{if(e.data?.size)chunksRef.current.push(e.data)};
   mr.onstop=()=>{const mime=mr.mimeType||'audio/webm';const blob=new Blob(chunksRef.current,{type:mime});if(!mounted.current){stream.getTracks().forEach(t=>t.stop());return}urlRef.current=URL.createObjectURL(blob);setAudioUrl(urlRef.current);mediaRef.current={blob,mime};stream.getTracks().forEach(t=>t.stop());setRecording(false)};
   mr.start();mediaRef.current=mr;setRecording(true);
  }catch(e){streamRef.current?.getTracks().forEach(t=>t.stop());setRecording(false);setMsg('Microfoon kon niet worden geopend. Controleer de toestemming in Safari.')}
 };
 const stopRecording=()=>{if(mediaRef.current?.state==='recording')mediaRef.current.stop()};
 const discardRecording=()=>{if(audioUrl)URL.revokeObjectURL(audioUrl);urlRef.current=null;setAudioUrl(null);mediaRef.current=null};

 const saveRecording=async(approve=false)=>{
  if(!mediaRef.current?.blob||!item||busy)return;
  if(!approve&&draft&&headers.some(h=>draft[h]!==item[h])){setMsg('Gebruik Opslaan + goedkeuren om ook je wijzigingen te bewaren.');return;}
  setBusy(true);setMsg('');
  try{
   const mime=mediaRef.current.mime||'audio/webm';
   const ext=mime.includes('mp4')?'m4a':mime.includes('mpeg')?'mp3':mime.includes('wav')?'wav':'webm';
   const stamp=new Date().toISOString().replace(/[:.]/g,'-');
   const path=`${recordType}s/${item.id}/${stamp}.${ext}`;

   const{error:upErr}=await supabase.storage.from('farangis-audio').upload(path,mediaRef.current.blob,{upsert:false,contentType:mime});
   if(upErr)throw upErr;

   if(existing?.storage_path){
    const{error:vErr}=await supabase.from('audio_recording_versions').insert({
     item_type:recordType,item_id:Number(item.id),storage_path:existing.storage_path,
     replaced_by:path,recorded_by:session.user.id
    });
    if(vErr)throw vErr;
   }

   const{error:dbErr}=await supabase.from('audio_recordings').upsert({
    item_type:recordType,item_id:Number(item.id),storage_path:path,
    recorded_by:session.user.id,approved:true,updated_at:new Date().toISOString()
   },{onConflict:'item_type,item_id'});
   if(dbErr)throw dbErr;

   setMsg(existing?'Nieuwe uitspraak opgeslagen ✓ Vorige opname is bewaard.':'Opname opgeslagen ✓');
   discardRecording();
   if(approve){try{await writeValidation('VALIDATED')}catch(e){setRecordedMap(m=>({...m,[audioKey]:{item_type:recordType,item_id:Number(item.id),storage_path:path}}));setMsg('Audio opgeslagen, maar validatie mislukt: '+(e.message||'onbekende fout'));return}}
   setRecordedMap(m=>({...m,[audioKey]:{item_type:recordType,item_id:Number(item.id),storage_path:path}}));setMsg(approve?'Opname en validatie opgeslagen ✓':'Opname opgeslagen ✓');goNext(validationFilter==='audio'||(approve&&validationFilter==='pending'));
  }catch(e){setMsg(e.message||'Opslaan mislukt.')}
  finally{setBusy(false)}
 };

 const restorePrevious=async()=>{
  if(!item)return;
  setBusy(true);setMsg('');
  try{
   const{data:version,error}=await supabase.from('audio_recording_versions')
    .select('id,storage_path').eq('item_type',recordType).eq('item_id',Number(item.id))
    .order('created_at',{ascending:false}).limit(1).maybeSingle();
   if(error)throw error;if(!version)throw new Error('Er is geen vorige opname om te herstellen.');
   const current=existing?.storage_path;
   const{error:uErr}=await supabase.from('audio_recordings').update({storage_path:version.storage_path,updated_at:new Date().toISOString()})
    .eq('item_type',recordType).eq('item_id',Number(item.id));
   if(uErr)throw uErr;
   await supabase.from('audio_recording_versions').delete().eq('id',version.id);
   if(current)await supabase.from('audio_recording_versions').insert({item_type:recordType,item_id:Number(item.id),storage_path:current,replaced_by:version.storage_path,recorded_by:session.user.id});
   setMsg('Vorige opname hersteld ✓');await loadAudioState();
  }catch(e){setMsg(e.message||'Herstellen mislukt.')}
  finally{setBusy(false)}
 };

 return <div className={`admin-screen ${workspace?'validation-workspace':''}`}>{!workspace?<><PageHead eyebrow="ADMIN" title="Beheer" sub="Gebruikers, voortgang en de stem van Farangis."/><section className="admin-card validation-entry"><h3>Valideren & audio opnemen</h3><button onClick={()=>openWorkspace('word')}><Mic/> <span><b>Woorden valideren</b><small>1000 woorden · opnemen en goedkeuren</small></span><ChevronRight/></button><button onClick={()=>openWorkspace('sentence')}><MessageCircle/> <span><b>Zinnen valideren</b><small>400 zinnen · aparte werkruimte</small></span><ChevronRight/></button></section>
  {msg&&<div className="admin-message">{msg}</div>}
  <section className="admin-card"><h3>Gebruikers</h3><div className="admin-users">{users.map(u=><div className="admin-user" key={u.id}><div className="admin-avatar">{(u.display_name||'?')[0]}</div><div><b>{u.display_name}</b><span>{u.role==='admin'?'Administrator':'Leerling'}</span></div>{u.role!=='admin'&&<button onClick={()=>resetUser(u.id)}><RefreshCw/> Reset</button>}</div>)}</div>
   <form className="admin-create" onSubmit={createUser}><h4>Nieuw account</h4><input placeholder="Naam, bijvoorbeeld Aeden" value={name} onChange={e=>setName(e.target.value)} required/><input placeholder="Tijdelijk wachtwoord" type="password" value={password} onChange={e=>setPassword(e.target.value)} minLength="6" required/><button disabled={busy}><UserRound/> Account aanmaken</button></form>
  </section>

  <section className="admin-card admin-games-card">
   {missionConfigStatus&&<div className={`admin-game-sync-status ${missionConfigStatus.startsWith('Niet opgeslagen')?'error':''}`}>{missionConfigStatus}</div>}
   <div className="admin-games-head"><div><small>SPELMODULES</small><h3>Spellen beschikbaar</h3><p>Zet modules tijdelijk uit als ze nog niet klaar zijn. Uitgeschakelde spellen verdwijnen voor leerlingen en tellen niet mee voor levelvoortgang of het Vlieger Avontuur.</p></div><span>{enabledMissions.length}/{MISSION_TYPES.length} actief</span></div>
   <div className="admin-game-toggles">{MISSION_TYPES.map(type=>{const enabled=enabledMissions.includes(type);const I=type==='picture'?Layers3:type==='listen'?Headphones:type==='sentence'?BookText:Zap;return <div className={`admin-game-toggle ${enabled?'enabled':'disabled'}`} key={type}><span><I/></span><div><b>{MISSION_LABELS[type]}</b><small>{enabled?'Beschikbaar voor leerlingen':'Tijdelijk verborgen · telt niet mee'}</small></div><button type="button" role="switch" aria-checked={enabled} className={`admin-switch ${enabled?'on':''}`} onClick={()=>onMissionToggle?.(type,!enabled)}><i/></button></div>})}</div>
  </section>

  </>:<><button className="validation-back" disabled={busy||recording||!!audioUrl} onClick={()=>{setWorkspace(false);setMsg('')}}><ChevronLeft/> Beheer</button>
  {msg&&<div className="admin-message" role="status">{msg}</div>}
  <section className="admin-card audio-admin">
   <div className="audio-admin-head"><div><small>STEM VAN FARANGIS</small><h3>{recordType==='word'?'Woorden valideren':'Zinnen valideren'}</h3><p>{validatedCount} goedgekeurd · {pendingCount} nog niet</p></div><div className="audio-progress-badge"><b>{recordedCount}/{items.length}</b><span>{progressPct}% opgenomen</span></div></div>
   <div className="audio-progress-track"><i style={{width:`${progressPct}%`}}/></div>
   
   <div className="validation-tools"><select aria-label="Filter lesmateriaal" value={validationFilter} disabled={recording||!!audioUrl||busy} onChange={e=>{setValidationFilter(e.target.value);setCursor(remembered(recordType,e.target.value));setSearchAudio('');try{localStorage.setItem(filterKey(recordType),JSON.stringify(e.target.value))}catch{}}}><option value="pending">Nog niet gevalideerd ({pendingCount})</option><option value="validated">Gevalideerd ({validatedCount})</option><option value="audio" disabled={!audioReady}>Audio ontbreekt ({audioReady?items.length-recordedCount:"laden…"})</option><option value="all">Alle {recordType==='word'?'woorden':'zinnen'}</option></select><button disabled={busy||recording||!!audioUrl} onClick={exportContent}>Excel exporteren</button><label>Excel importeren<input type="file" accept=".xlsx" disabled={busy||recording||!!audioUrl} onChange={e=>{const file=e.target.files?.[0];e.target.value="";importContent(file)}}/></label></div>
   <div className="audio-browser"><button onClick={goPrev} disabled={busy||recording||!!audioUrl||recordIndex===0}><ChevronLeft/></button><input disabled={busy||recording||!!audioUrl} value={searchAudio} onChange={e=>{setSearchAudio(e.target.value);setCursor(e.target.value?0:remembered(recordType,validationFilter))}} placeholder="Zoek nummer, Nederlands of fonetisch…"/><button onClick={goNext} disabled={busy||recording||!!audioUrl||recordIndex>=filteredItems.length-1}><ChevronRight/></button></div>
   {item?<>
    <div className="record-meta"><span>{recordType==='word'?'WOORD':'ZIN'} {item.id} · {recordIndex+1}/{ordered.length}</span><span className={existing?'done':'todo'}>{existing?'✓ Opgenomen':'Nog opnemen'}</span></div>
    <div className="record-prompt"><small>VALIDATIE · {draft?.status||'Onbekend'}</small>{draft&&<div className="validation-fields">{(recordType==='word'?['dutch','spoken','latin','category','notes']:['dutch','spoken','latin','grammar','notes']).map(h=><label key={h}>{({dutch:'Nederlands',spoken:'Fonetisch',latin:'Latijnse schrijfwijze',script:'Dari-schrift',category:'Categorie',grammar:'Grammatica',notes:'Notities'})[h]}{h==='category'?<select aria-label="Categorie" style={{width:'100%',font:'inherit',color:'inherit',background:'transparent',border:'1px solid #d8cbb6',borderRadius:12,padding:'12px'}} disabled={busy||recording||!!audioUrl} value={draft[h]||''} onChange={e=>setDraft(d=>({...d,[h]:e.target.value}))}><option value="" disabled>Kies een categorie</option>{[...new Set([...Object.keys(CATEGORY),...allVocab.map(w=>w.category),draft.category].filter(Boolean))].sort((a,b)=>labelFor(a).localeCompare(labelFor(b),'nl')).map(c=><option key={c} value={c}>{labelFor(c)}</option>)}</select>:<input disabled={busy||recording||!!audioUrl} value={draft[h]||''} onChange={e=>setDraft(d=>({...d,[h]:e.target.value}))}/>}</label>)}<div className="validation-tools"><button disabled={busy||recording||!!audioUrl} onClick={()=>saveValidation('REJECTED')}>Afkeuren</button><button disabled={busy||recording||!!audioUrl} onClick={()=>saveValidation('VALIDATED')}>Goedkeuren & volgende</button><button disabled={busy||recording||!!audioUrl} onClick={()=>saveValidation(draft.status,false)}>Wijzigingen opslaan</button></div></div>}</div>
    {currentAudio&&<div className="current-recording"><div><small>HUIDIGE OPNAME</small><b>Farangis</b></div><audio controls src={currentAudio}/>{existing&&<button className="restore-audio" onClick={restorePrevious} disabled={busy||recording||!!audioUrl}><RotateCcw/> Vorige herstellen</button>}</div>}
    <div className="record-actions">
     {!recording?<button className="record-button" disabled={busy||!!audioUrl||!audioReady} onClick={startRecording}><Mic/> {existing?'Opnieuw opnemen':'Opnemen'}</button>:<button className="record-button recording" onClick={stopRecording}><Square/> Stop</button>}
     {audioUrl&&<div className="new-recording"><small>NIEUWE OPNAME — LUISTER EERST TERUG</small><audio controls src={audioUrl}/><div><button className="discard-audio" onClick={discardRecording}><Trash2/> Opnieuw</button><button className="save-audio" onClick={()=>saveRecording(false)} disabled={busy}><Check/> Audio & volgende</button><button className="save-audio" onClick={()=>saveRecording(true)} disabled={busy}><Check/> Opslaan + goedkeuren & volgende</button></div></div>}
    </div>
   </>:<div className="audio-empty">{validationFilter==='audio'&&!audioReady?'Audio-overzicht wordt geladen…':'Geen woorden of zinnen meer in dit filter.'}</div>}
  </section></>}
 </div>
}

function Quick({title,sub,icon,onClick}){return <button className="quick-card" onClick={onClick}><span className="quick-icon">{icon}</span><div><b>{title}</b><small>{sub}</small></div></button>}
function Today({app,game,go,displayName='Leerling'}){
  const reviewCount=reviewItems(game,30).length;
  const now=new Date();
  const startOfYear=new Date(now.getFullYear(),0,0);
  const dayOfYear=Math.floor((now-startOfYear)/86400000);
  const todayWord=vocab[(dayOfYear-1)%Math.max(1,vocab.length)]||vocab[0];
  const todayFact=AFGHAN_FACTS[(dayOfYear-1)%AFGHAN_FACTS.length];
  const dailyDone=Math.min(game.daily||0,game.goal||5);
  const dailyGoal=game.goal||5;
  return <div className="screen today-screen home-v14 home-v16">
    <section className="welcome home-welcome-v2"><div className="welcome-copy"><p className="kicker">GOEDE DAG</p><h1>Salaam, {displayName}! <span>👋</span></h1><p className="welcome-line">Vandaag is een mooie dag om te leren.</p></div><div className="home-coach-stage" aria-hidden="true"><img className="home-coach-character" src={COACH_IMAGES.welcome} alt=""/></div></section>
    <div className="continue-card" onClick={()=>go(game.game.lastTab&&game.game.lastTab!=='today'?game.game.lastTab:'path')}><div className="continue-copy"><small>GA VERDER WAAR JE WAS</small><h2>Verder leren</h2><div className="mini-progress"><i style={{width:`${Math.min(100,game.daily)}%`}}/></div></div><span className="continue-lesson-art"><LessonPicture lesson={CURRICULUM[game.level-1]}/></span><button aria-label="Verder leren"><ChevronRight/></button></div>
    <section className="today-dashboard"><div className="today-dashboard-head"><span>VANDAAG</span><b>Jouw ritme</b></div><div className="today-metrics"><div><span className="today-metric-icon"><Trophy/></span><p><small>DAGDOEL</small><b>{dailyDone}/{dailyGoal}</b></p></div><div><span className="today-metric-icon kite"><img src="/images/game/kite.png" alt=""/></span><p><small>VLIEGERS</small><b>{game.xp}</b></p></div><div><span className="today-metric-icon"><Flame/></span><p><small>STREAK</small><b>{app.progress.streak||1} dag</b></p></div></div><div className="today-goal-bar"><i style={{width:`${Math.min(100,dailyDone/dailyGoal*100)}%`}}/></div></section>
    <a className="bazaar-home-entry" href="/bazaar.html" aria-label="Speel de grote bazaar"><img src="/images/words/215.png" alt=""/><span><small>TAALAVONTUUR · VRIJ SPELEN</small><b>De grote bazaar</b><em>Winkel in het Dari</em></span><ChevronRight aria-hidden="true"/></a>
    <a className="bazaar-home-entry discovery-home-entry" href="/discovery-painted.html" aria-label="Speel Zoek en ontdek"><img src="/images/words/165.png" alt=""/><span><small>TAALAVONTUUR · VRIJ SPELEN</small><b>Zoek &amp; ontdek</b><em>20 thema’s · 8 zoekwerelden</em></span><ChevronRight aria-hidden="true"/></a>
    <a className="bazaar-home-entry" href="/afghan-memory.html" aria-label="Speel Afghan Memory"><img src="/images/words/163.png" alt=""/><span><small>TAALAVONTUUR · VRIJ SPELEN</small><b>Afghan Memory</b><em>Vind de juiste woordparen</em></span><ChevronRight aria-hidden="true"/></a>
    <section className="daily-discoveries">
      {todayWord&&<button className="word-of-day" onClick={()=>go('words')}><div className="wod-mark">Aa</div><div className="wod-copy"><small>WOORD VAN VANDAAG</small><b>{todayWord.spoken||todayWord.latin||'—'}</b><span>{todayWord.dutch}</span></div><span className="wod-sound" onClick={e=>{e.stopPropagation();speak(todayWord.spoken||todayWord.latin,.8)}}><Volume2/></span></button>}
      {todayFact&&<article className="fact-of-day"><div className="fod-mark"><Sparkles/></div><div className="fod-copy"><small>WEETJE VAN VANDAAG</small><b>{todayFact.title}</b><span>{todayFact.text}</span></div></article>}
    </section>
    <div className="review-banner home-review" onClick={()=>go('review')}><div className="seal"><Brain/></div><div><b>Nog oefenen</b><span>{reviewCount?`${reviewCount} ${reviewCount===1?'woord heeft':'woorden hebben'} wat extra aandacht nodig.`:'Alles is bijgewerkt. Lekker bezig.'}</span></div><ChevronRight/></div>
  </div>
}
function App(){
 const[session,setSession]=useState(null),[authReady,setAuthReady]=useState(false),[profile,setProfile]=useState(null),[cloudProgress,setCloudProgress]=useState({}),[cloudGame,setCloudGame]=useState({});
 const[tab,setTab]=useState('today'),[selectedLesson,setSelectedLesson]=useState(null),[enabledMissions,setEnabledMissions]=useState(()=>readMissionConfig()),[missionConfigError,setMissionConfigError]=useState('');
 const[contentStatus,setContentStatus]=useState(()=>readJsonStorage(CONTENT_STATUS_KEY,{state:cachedContent?'cached':'bundled',lastSync:cachedContent?.syncedAt||null,vocabularyCount:vocab.length,sentenceCount:sentences.length,source:cachedContent?'Supabase cache':'Ingebouwde reservekopie'}));
 const cloudSyncTimer=useRef(null),latestCloudState=useRef({progress:null,game:null}),cloudStateLoaded=useRef(false),missionSaveInFlight=useRef(false);
 useEffect(()=>{supabase.auth.getSession().then(({data})=>{setSession(data.session);setAuthReady(true)});const{data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>{setSession(s);setAuthReady(true)});return()=>subscription.unsubscribe()},[]);
 useEffect(()=>{
  if(!session?.user?.id)return;
  let cancelled=false;
  let refreshBusy=false;
  const refreshMissionConfig=async({quiet=false}={})=>{
   if(refreshBusy||missionSaveInFlight.current)return;
   refreshBusy=true;
   try{
    const list=await fetchMissionConfig();
    if(!cancelled){setEnabledMissions([...list]);setMissionConfigError('')}
   }catch(error){
    console.warn('Spelinstellingen konden niet uit Supabase worden geladen; lokale reserve wordt gebruikt.',error);
    if(!cancelled&&!quiet){const fallback=cacheMissionConfig(readMissionConfig());setEnabledMissions([...fallback]);setMissionConfigError('Cloudinstelling niet beschikbaar')}
   }finally{refreshBusy=false}
  };

  // Meteen bij aanmelden/starten de centrale instelling ophalen.
  refreshMissionConfig();

  // Als de app vanaf de achtergrond terugkomt, altijd opnieuw synchroniseren.
  const onVisibility=()=>{if(document.visibilityState==='visible')refreshMissionConfig({quiet:true})};
  const onFocus=()=>refreshMissionConfig({quiet:true});
  document.addEventListener('visibilitychange',onVisibility);
  window.addEventListener('focus',onFocus);

  // Realtime als app_settings in Supabase Realtime is gepubliceerd. We luisteren
  // naar iedere wijziging op deze kleine configtabel, zodat zowel het key- als
  // het oudere id-schema wordt ondersteund.
  let channel=null;
  try{
   channel=supabase.channel(`afghan-fluent-app-settings-${session.user.id}`)
    .on('postgres_changes',{event:'*',schema:'public',table:'app_settings'},()=>refreshMissionConfig({quiet:true}))
    .subscribe(status=>{if(status==='CHANNEL_ERROR')console.warn('Realtime game-config niet beschikbaar; polling blijft actief.')});
  }catch(error){console.warn('Realtime game-config kon niet starten; polling blijft actief.',error)}

  // Fallback voor installaties waar Realtime voor app_settings niet aanstaat.
  // Hierdoor ziet een reeds geopende telefoon de adminwijziging alsnog snel.
  const poll=setInterval(()=>{if(document.visibilityState==='visible')refreshMissionConfig({quiet:true})},5000);

  return()=>{
   cancelled=true;
   clearInterval(poll);
   document.removeEventListener('visibilitychange',onVisibility);
   window.removeEventListener('focus',onFocus);
   if(channel)supabase.removeChannel(channel);
  };
 },[session?.user?.id]);
 useEffect(()=>{
  if(!session?.user?.id){setProfile(null);return}
  let cancelled=false;
  cloudStateLoaded.current=false;
  loadCloudState(session).then(s=>{if(cancelled)return;setProfile(s.profile);setCloudProgress(s.progress||{});setCloudGame(s.game||{});latestCloudState.current={progress:s.progress||{},game:s.game||{}};cloudStateLoaded.current=true;
   // Migratie: als er nog geen volledige cloud-state bestaat, zet de lokale
   // voortgang van dit apparaat direct klaar om naar de cloud te schrijven.
   if(!s.hasFullCloudState){latestCloudState.current={progress:{...s.progress,...loadProgress(session.user.id)},game:{...s.game,...loadGame(session.user.id)}};clearTimeout(cloudSyncTimer.current);cloudSyncTimer.current=setTimeout(()=>saveFullCloudState(latestCloudState.current),250)}
  }).catch(error=>{
   console.error('Profiel laden mislukt',error);
   if(cancelled)return;
   const fallbackRole=session.user.app_metadata?.role==='admin'?'admin':'user';
   setProfile({id:session.user.id,display_name:session.user.user_metadata?.display_name||session.user.email?.split('@')[0]||'Leerling',role:fallbackRole,is_active:true,_loadError:error.message});
  });
  return()=>{cancelled=true};
 },[session?.user?.id]);
 const saveFullCloudState=async state=>{
  if(!session?.user?.id||!cloudStateLoaded.current)return;
  const payload={progress:state.progress||loadProgress(session.user.id),game:state.game||loadGame(session.user.id)};
  try{
   const response=await fetch('/api/game-state',{method:'PUT',headers:{'Content-Type':'application/json',Authorization:`Bearer ${session.access_token}`},body:JSON.stringify(payload)});
   const data=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(data?.error||'Cloud-sync mislukt.');
  }catch(error){console.error('Voortgang opslaan in cloud mislukt',error)}
 };
 const scheduleCloudSave=()=>{if(!session?.user?.id||!cloudStateLoaded.current)return;clearTimeout(cloudSyncTimer.current);cloudSyncTimer.current=setTimeout(()=>saveFullCloudState(latestCloudState.current),500)};
 const queueProgress=p=>{if(!session?.user?.id)return;latestCloudState.current={...latestCloudState.current,progress:p};scheduleCloudSave()};
 const queueGame=g=>{if(!session?.user?.id)return;latestCloudState.current={...latestCloudState.current,game:g};scheduleCloudSave()};
 const app=useAppState(session?.user?.id,cloudProgress,queueProgress),game=useGameState(session?.user?.id,cloudGame,queueGame);
 const changeMissionAvailability=async(type,enabled)=>{
  if(missionSaveInFlight.current)return;
  const previous=[...enabledMissions];
  const next=MISSION_TYPES.filter(m=>m!==type?enabledMissions.includes(m):enabled);
  // Direct visuele feedback: de schakelaar beweegt meteen. Tijdens de korte cloudwrite
  // blokkeren we alleen een tweede klik, niet de hele adminpagina.
  missionSaveInFlight.current=true;
  cacheMissionConfig(next);
  setEnabledMissions([...next]);
  setMissionConfigError('Opslaan voor alle apparaten…');
  try{
   const saved=await persistMissionConfig(next);
   setEnabledMissions([...saved]);
   setMissionConfigError('Opgeslagen voor alle apparaten');
   setTimeout(()=>setMissionConfigError(''),1800);
   game.updateGame(g=>{const completed=new Set(g.completedLevels||[]);let tickets=g.kiteTickets||0,changed=false;for(const l of CURRICULUM){if(completed.has(l.number))continue;const wordsDone=!!g.levelWordsCompleted?.[l.number],results=g.levelResults?.[l.number]||{};if(wordsDone&&saved.every(m=>results[m]?.passed===true)){completed.add(l.number);tickets+=1;changed=true}}return changed?{...g,completedLevels:[...completed].sort((a,b)=>a-b),kiteTickets:tickets}:g});
  }catch(error){
   console.error('Spelinstelling opslaan mislukt',error);
   cacheMissionConfig(previous);
   setEnabledMissions([...previous]);
   setMissionConfigError(`Niet opgeslagen in Supabase: ${error?.message||'onbekende fout'}`);
  }finally{
   missionSaveInFlight.current=false;
  }
 };
 const refreshContent=async()=>{setContentStatus(s=>({...s,state:'syncing',error:null}));try{const{changed,data}=await syncOneDriveContent();setContentStatus({state:'ready',lastSync:data.syncedAt,version:data.version,vocabularyCount:data.vocabulary.length,sentenceCount:data.sentences.length,source:'Supabase'});if(changed)setTimeout(()=>location.reload(),450)}catch(e){setContentStatus(s=>({...s,state:'error',error:e.message}))}};
 useEffect(()=>{if(session)refreshContent()},[session?.user?.id]);
 useEffect(()=>{if(!session)return;const t=dayKey();if(app.progress.lastOpen!==t){const y=new Date();y.setDate(y.getDate()-1);app.update(p=>({...p,lastOpen:t,streak:p.lastOpen===dayKey(y)?Math.max(1,(p.streak||0)+1):1}))}},[session?.user?.id]);
 const go=n=>{setTab(n);game.updateGame(g=>({...g,lastTab:n}));window.scrollTo({top:0,behavior:'smooth'})};
 if(!authReady)return <div className="auth-loading">Afghan Fluent laden…</div>;
 if(!session)return <LoginScreen onReady={setSession}/>;
 if(!profile)return <div className="auth-loading">Profiel laden…</div>;
 const displayName=profile.display_name||'Leerling';
 return <div className="app"><DesktopRail tab={tab} go={go} streak={app.progress.streak||0} isAdmin={profile.role==='admin'}/><div className="app-stage"><TopChrome/><main>
  {tab==='today'&&<Today app={app} game={game} go={go} displayName={displayName}/>}
  {tab==='path'&&<LearningPath app={app} game={game} isAdmin={profile.role==='admin'} openLesson={l=>{setSelectedLesson(l);go('games')}}/>}
  {tab==='games'&&<Games app={app} game={game} go={go} isAdmin={profile.role==='admin'} selectedLesson={selectedLesson} clearSelectedLesson={()=>setSelectedLesson(null)}/>}
  {tab==='words'&&<Words app={app} game={game} go={go} selectedLesson={selectedLesson} clearSelectedLesson={()=>setSelectedLesson(null)}/>} {tab==='review'&&<ReviewPractice game={game} go={go}/>} 
  {tab==='sentences'&&<Sentences/>}{tab==='grammar'&&<Grammar/>}{tab==='speak'&&<SpeakPractice/>}
  {tab==='profile'&&<Profile app={app} game={game} contentStatus={contentStatus} refreshContent={refreshContent} profile={profile} go={go} onLogout={()=>supabase.auth.signOut()}/>}
  {tab==='admin'&&profile.role==='admin'&&<AdminPanel session={session} profile={profile} enabledMissions={enabledMissions} onMissionToggle={changeMissionAvailability} missionConfigStatus={missionConfigError}/>}
 </main><BottomNav tab={tab} go={go}/></div></div>
}
function Brand(){return <div className="brand"><div className="brand-arch">A</div><div><strong>Afghan Fluent</strong><span>Leer Afghaans op jouw manier</span></div></div>}
function DesktopRail({tab,go,streak,isAdmin=false}){let items=[['today',Home,'Vandaag'],['path',BookOpen,'Leerpad'],['words',Layers3,'Woorden'],['sentences',MessageCircle,'Zinnen'],['grammar',BookText,'Grammatica'],['speak',Mic,'Uitspraak']];if(isAdmin)items.push(['admin',ShieldCheck,'Beheer']);return <aside className="desktop-rail"><Brand/><div className="rail-stats"><span><Flame/> {streak} dagen</span><span><Sparkles/> 1000 woorden</span></div><nav>{items.map(([id,I,l])=><button key={id} className={tab===id?'active':''} onClick={()=>go(id)}><I/><span>{l}</span></button>)}</nav><button className="profile-tile" onClick={()=>go('profile')}><div className="avatar">A</div><div><b>Jouw profiel</b><small>Afghan Fluent</small></div><ChevronRight/></button></aside>}
function TopChrome(){return <header className="top-chrome"><div className="mobile-brand"><div className="mini-arch">A</div><span>Afghan Fluent</span></div></header>}
function PageHead({eyebrow,title,sub,badge}){return <div className="page-head"><div><span>{eyebrow}</span><h1>{title}</h1>{sub&&<p>{sub}</p>}</div>{badge&&<div className="page-badge">{badge}</div>}</div>}
function SectionTitle({title}){return <div className="section-title"><h2>{title}</h2></div>}
function GameSummary({game}){const enabled=activeMissionTypes(),totalParts=1+enabled.length,pct=Math.min(100,Math.round(game.daily/game.goal*100)),results=game.game.levelResults?.[game.level]||{},missions=new Set(enabled.filter(m=>results[m]?.passed===true)),wordsDone=levelWordsDone(game,game.level),parts=(wordsDone?1:0)+missions.size;return <section className="game-summary"><div className="game-stat"><span><Trophy/></span><div><small>LEVEL</small><b>{game.level}/50</b></div></div><div className="game-xp"><div><b className="vp-amount"><img className="vp-kite-icon" src="/images/game/kite.png" alt=""/>{game.xp}</b><small>{parts}/{totalParts} onderdelen in level {game.level}</small></div><div className="game-bar"><i style={{width:`${totalParts?parts/totalParts*100:0}%`}}/></div></div><div className="game-stat"><span><Sparkles/></span><div><small>VLIEGERS</small><b>{game.kiteTickets}</b></div></div><div className="game-goal"><div className="game-bar"><i style={{width:`${pct}%`}}/></div><small>{game.daily}/{game.goal} vandaag</small></div></section>}
function LearningPath({app,game,isAdmin=false,openLesson}){const enabled=activeMissionTypes(),totalParts=1+enabled.length,completed=new Set(game.game.completedLevels||[]),current=Math.min(50,completed.size+1),adminOpen=isAdmin&&!!game.game.adminAllLevels;return <div className="screen curriculum-screen"><PageHead eyebrow="JOUW ROUTE" title="Van eerste woord tot gesprek" sub={`50 levels. Eerst leer je de nieuwe woorden; daarna pas je ze toe in ${enabled.length} actieve ${enabled.length===1?'spel':'spellen'}.`} badge={<><img className="vp-kite-icon" src="/images/game/kite.png" alt=""/>{game.xp}</>}/><div className="curriculum-intro"><div><small>DOEL</small><b>Na level 50 kun je veel dagelijkse Afghaanse gesprekken begrijpen en zelf voeren.</b></div><span>{completed.size}/50</span></div>{adminOpen&&<div className="admin-unlock-banner"><ShieldCheck/> Admin testmodus: alle 50 levels zijn speelbaar.</div>}<div className="path-list curriculum-path">{CURRICULUM.map(l=>{const done=completed.has(l.number),locked=!adminOpen&&l.number>current,results=game.game.levelResults?.[l.number]||{},missions=new Set(enabled.filter(m=>results[m]?.passed===true)),wordsDone=levelWordsDone(game,l.number),parts=(wordsDone?1:0)+missions.size;return <div className={`path-item curriculum-level ${done?'done':''} ${locked?'locked':''}`} key={l.id}><span className={`path-node ${done?'complete':''}`}>{done?<Check/>:locked?<Lock/>:l.number}</span><button className="lesson-row" disabled={locked} onClick={()=>openLesson(l)}><span className="lesson-art"><LessonPicture lesson={l}/></span><div className="lesson-main"><div className="level-title-row"><b>{l.number}. {l.title}</b><em>{l.difficulty}</em></div><small>{l.phase} · {l.words.length} woorden · {parts}/{totalParts} onderdelen voltooid</small><div className="level-five-dots"><i className={wordsDone?'done':''}/>{enabled.map(m=><i key={m} className={missions.has(m)?'done':''}/>)}</div><div className="tiny-bar"><i style={{width:`${done?100:(totalParts?parts/totalParts*100:0)}%`}}/></div></div>{!locked&&<ChevronRight/>}</button>{done&&<div className="kite-earned"><Sparkles/> Level voltooid · Vlieger vrijgespeeld</div>}</div>})}</div></div>}
function SentenceBuilder({game,level,lesson,onSolved}){
 const pool=useMemo(()=>{const base=lesson?.sentences?.length?lesson.sentences:sentences;return base.filter(s=>(s.spoken||s.latin||'').trim().split(/\s+/).length>=3)},[lesson?.id]),[idx,setIdx]=useState(0),s=pool[idx%Math.max(1,pool.length)];
 const[bank,setBank]=useState([]),[answer,setAnswer]=useState([]),[result,setResult]=useState(null),[dragging,setDragging]=useState(null),[dragPos,setDragPos]=useState(null),[hoverSlot,setHoverSlot]=useState(null),[coachMessage,setCoachMessage]=useState(null),[help,setHelp]=useState({hint:false,revealed:false,wrong:0}),[finished,setFinished]=useState(null); const drag=useRef(null),sessionStats=useRef({correct:0,total:0});

 useEffect(()=>{if(!s)return;const words=(s.spoken||s.latin).trim().split(/\s+/).map((word,i)=>({id:`${s.id}-${i}-${word}`,word,origin:i}));setBank(shuffle(words));setAnswer(Array(words.length).fill(null));setResult(null);setDragging(null);setDragPos(null);setHoverSlot(null);setCoachMessage(null);setHelp({hint:false,revealed:false,wrong:0})},[s?.id]);

 const reset=()=>{const all=[...bank,...answer.filter(Boolean)];setBank(shuffle(all));setAnswer(Array(all.length).fill(null));setResult(null);setDragging(null);setDragPos(null);setHoverSlot(null);setCoachMessage(null)};
 const showHint=()=>{setHelp(h=>({...h,hint:true}));const first=(s.spoken||s.latin).trim().split(/\s+/)[0];setCoachMessage({type:'tip',text:`Begin eens met ‘${first}’. Daarna valt de rest vaak vanzelf op zijn plek.`})};
 const revealAnswer=()=>{setHelp(h=>({...h,revealed:true}));const words=(s.spoken||s.latin).trim().split(/\s+/).map((word,i)=>({id:`${s.id}-${i}-${word}`,word,origin:i}));setAnswer(words);setBank([]);setResult(null);setCoachMessage({type:'help',text:'Ik heb de goede volgorde voor je klaargezet. Kijk er rustig naar.'})};

 const putInSlot=(tile,slot,source,sourceIndex)=>{setResult(null);setAnswer(a=>{const n=[...a],displaced=n[slot];n[slot]=tile;if(source==='slot'&&sourceIndex!==slot)n[sourceIndex]=displaced||null;else if(source==='bank'&&displaced)setBank(b=>[...b,displaced]);return n});if(source==='bank')setBank(b=>b.filter(x=>x.id!==tile.id))};
 const returnToBank=(slot)=>{const tile=answer[slot];if(!tile)return;setAnswer(a=>a.map((x,i)=>i===slot?null:x));setBank(b=>[...b,tile]);setResult(null)};
 const tapBank=tile=>{const slot=answer.findIndex(x=>!x);if(slot>=0)putInSlot(tile,slot,'bank',null)};
 const startDrag=(e,tile,source,sourceIndex)=>{if(result==='good')return;e.preventDefault();e.currentTarget.setPointerCapture?.(e.pointerId);drag.current={tile,source,sourceIndex,pointerId:e.pointerId};setDragging(tile.id);setDragPos({x:e.clientX,y:e.clientY,word:tile.word})};
 const moveDrag=e=>{if(!drag.current)return;e.preventDefault();setDragPos({x:e.clientX,y:e.clientY,word:drag.current.tile.word});const el=document.elementsFromPoint(e.clientX,e.clientY).find(n=>n?.dataset?.answerSlot!==undefined);setHoverSlot(el?Number(el.dataset.answerSlot):null)};
 const endDrag=e=>{if(!drag.current)return;const d=drag.current;const el=document.elementsFromPoint(e.clientX,e.clientY).find(n=>n?.dataset?.answerSlot!==undefined);const slot=el?Number(el.dataset.answerSlot):null;if(slot!==null)putInSlot(d.tile,slot,d.source,d.sourceIndex);drag.current=null;setDragging(null);setDragPos(null);setHoverSlot(null);try{e.currentTarget.releasePointerCapture?.(e.pointerId)}catch{}};

 const check=()=>{if(answer.some(x=>!x))return;const ok=answer.every((t,i)=>t?.origin===i);sessionStats.current.total+=1;if(ok)sessionStats.current.correct+=1;setResult(ok?'good':'bad');practice(game,`sentence:${s.id}`,ok);if(ok){const pts=rewardFor(20,help);awardXP(game,pts,'zin gebouwd',level);setCoachMessage({type:'correct',text:`Perfect! +${pts} vliegerpunten ✨`})}else{setHelp(h=>({...h,wrong:h.wrong+1}));setCoachMessage({type:'almost',text:'Bijna — probeer het nog eens. Bij een volgende poging zijn iets minder vliegerpunten te verdienen.'})}};
 const next=()=>{if((idx%pool.length)>=pool.length-1){const r=saveMissionResult(game,level,'sentence',sessionStats.current.correct,sessionStats.current.total);setFinished(r);if(r.passed)onSolved?.('sentence');return}const n=(idx+1)%pool.length;setIdx(n);remember(game,'builder',n)};
 const restartSession=()=>{sessionStats.current={correct:0,total:0};setFinished(null);setIdx(0);remember(game,'builder',0)};

 if(!s)return null;
 if(finished)return <section className="game-card mission-finish-card"><Trophy/><small>BOUW DE ZIN AFGEROND</small><h2>{finished.accuracy}% goed</h2><p>{finished.passed?'Missie gehaald. Deze telt mee voor het vrijspelen van het Vlieger Avontuur.':'Je hebt meer dan 80% nodig. Probeer de ronde nog een keer.'}</p><button className="primary-game" onClick={finished.passed?()=>onSolved?.('done'):restartSession}>{finished.passed?'Klaar':'Opnieuw proberen'}</button></section>;
 const coachType=coachMessage?.type||'think'; const coachSrc=COACH_IMAGES[coachType]||COACH_IMAGES.think;

 const sentenceWords=(s.spoken||s.latin||'').trim().split(/\s+/).filter(Boolean);
 const sentenceChars=sentenceWords.join('').length;
 const longestWord=Math.max(1,...sentenceWords.map(w=>w.length));
 const tileFontSize=sentenceChars<=16&&longestWord<=8?18:sentenceChars<=24&&longestWord<=10?16:sentenceChars<=34&&longestWord<=12?14:12;

 return <section className={`game-card sentence-builder-v2 sentence-builder-v29 ${answer.length>3?'has-many-words':'has-three-words'}`} style={{'--word-count':Math.max(1,answer.length),'--sentence-tile-font':`${tileFontSize}px`}}>
   <div className="builder-v29-head">
     <div className="builder-v29-title">
       <small>🧩 BOUW DE ZIN <span className="builder-xp-inline">max 20 VP</span></small>
       <h2>Zet de zin in goede volgorde</h2>
       <p>Sleep de woorden naar de juiste plek.</p>
       <p className="builder-progress">{(idx%pool.length)+1} van {pool.length}</p><div className="premium-question-progress"><i style={{width:`${((idx%pool.length)+1)/pool.length*100}%`}}/></div>
     </div>
     <div className="builder-v29-tools" aria-label="Hulpmiddelen">
       
       <button onClick={showHint} aria-label="Hint" title="Hint"><Sparkles/></button>
       <button onClick={()=>{speak(s.spoken||s.latin,.78,'sentence',s.id);setCoachMessage({type:'listen',text:'Luister goed naar het ritme en zeg de zin daarna rustig na.'})}} aria-label="Luister" title="Luister"><Headphones/></button>
       <button onClick={revealAnswer} aria-label="Antwoord" title="Antwoord"><Eye/></button>
     </div>
   </div>

   <div className="builder-v36-dutch-prompt" aria-label="Nederlandse voorbeeldzin">
     <span>{s.dutch}</span>
   </div>

   <div className={`answer-slots builder-v29-slots ${dragging?'is-dragging':''}`}>{answer.map((tile,i)=><div key={i} data-answer-slot={i} className={`answer-slot ${tile?'filled':''} ${hoverSlot===i?'hover':''} ${result==='good'?'correct-slot':''} ${result==='bad'&&tile?.origin!==i?'wrong-slot':''} ${result==='bad'&&tile?.origin===i?'right-slot':''}`}>{tile?<button className={`sentence-tile placed ${result==='bad'&&tile?.origin!==i?'is-wrong-position':''} ${result==='bad'&&tile?.origin===i?'is-right-position':''} ${dragging===tile.id?'is-held':''}`} onClick={()=>returnToBank(i)} onPointerDown={e=>startDrag(e,tile,'slot',i)} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag}><span>{tile.word}</span></button>:<span className="slot-number">{i+1}</span>}</div>)}</div>

   <div className="builder-divider builder-v29-divider"><span>WOORDEN</span></div>
   <div className="word-bank builder-v29-bank">{bank.map(tile=><button key={tile.id} className={`sentence-tile bank-tile ${dragging===tile.id?'is-held':''}`} onClick={()=>tapBank(tile)} onPointerDown={e=>startDrag(e,tile,'bank',null)} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag}><span>{tile.word}</span></button>)}</div>
   {dragPos&&<div className="floating-word-tile builder-v29-floating" style={{left:dragPos.x,top:dragPos.y}}>{dragPos.word}</div>}

   <div className="builder-v29-coach-zone">
     <div className="builder-v29-coach">
       <img src={coachSrc} alt="Farangis"/>
     </div>
     {<div className={`builder-v29-coach-note ${coachMessage?.type||''}`}><small>{coachMessage?.type==='tip'?'TIP VAN FARANGIS ✨':coachMessage?.type==='listen'?'LUISTER MET FARANGIS 🎧':coachMessage?.type==='correct'?'GOED GEDAAN ✨':coachMessage?.type==='almost'?'BIJNA!':coachMessage?.type==='help'?'HULP VAN FARANGIS':'FARANGIS'}</small><span>{coachMessage?.text||'Zet de woorden op de juiste plek.'}</span></div>}
     <div className="builder-v29-actions">
       <button className="ghost-game" onClick={reset}><RotateCcw/> Opnieuw</button>
       <button className="primary-game" disabled={answer.some(x=>!x)} onClick={result==='good'?next:check}>{result==='good'?((idx%pool.length)>=pool.length-1?'Afronden':'Volgende zin'):'Controleren'}</button>
     </div>
   </div>
 </section>
}


function UnifiedGameTools({onHint,onListen,onAnswer}){
 return <div className="builder-v29-tools unified-game-tools" aria-label="Hulpmiddelen">
   
   <button onClick={onHint} aria-label="Hint" title="Hint"><Sparkles/></button>
   <button onClick={onListen} aria-label="Luister" title="Luister"><Headphones/></button>
   <button onClick={onAnswer} aria-label="Antwoord" title="Antwoord"><Eye/></button>
 </div>
}
function UnifiedCoachZone({message,type='think',onReset,onPrimary,primaryLabel='Volgende',primaryDisabled=false}){
 const coachType=message?.type||type||'think', coachSrc=COACH_IMAGES[coachType]||COACH_IMAGES.think;
 return <div className="builder-v29-coach-zone unified-game-coach-zone">
   <div className="builder-v29-coach"><img src={coachSrc} alt="Farangis"/></div>
   {<div className={`builder-v29-coach-note ${message?.type||''}`}>
     <small>{message?.type==='tip'?'TIP VAN FARANGIS ✨':message?.type==='listen'?'LUISTER MET FARANGIS 🎧':message?.type==='correct'?'GOED GEDAAN ✨':message?.type==='almost'?'BIJNA!':message?.type==='help'?'HULP VAN FARANGIS':message?.type==='celebrate'?'TOP! 🎉':'FARANGIS'}</small>
     <span>{message?.text||'Kies rustig je antwoord.'}</span>
   </div>}
   <div className="builder-v29-actions">
     <button className="ghost-game" onClick={onReset}><RotateCcw/> Opnieuw</button>
     <button className="primary-game" disabled={primaryDisabled} onClick={onPrimary}>{primaryLabel}</button>
   </div>
 </div>
}

function ListeningQuiz({game,level,lesson,onSolved}){
 const pool=useMemo(()=>{const base=lesson?.sentences?.length?lesson.sentences:sentences;return base.filter(s=>(s.spoken||s.latin)&&s.dutch)},[lesson?.id]),[idx,setIdx]=useState(0),[choice,setChoice]=useState(null),[coachMessage,setCoachMessage]=useState(null),[help,setHelp]=useState({hint:false,revealed:false,wrong:0}),[finished,setFinished]=useState(null),stats=useRef({correct:0,total:0}),s=pool[idx];
 const opts=useMemo(()=>s?shuffle([s,...shuffle(pool.filter(x=>x.id!==s.id)).slice(0,3)]):[],[s?.id]);
 useEffect(()=>{setChoice(null);setCoachMessage(null);setHelp({hint:false,revealed:false,wrong:0})},[s?.id]);
 if(finished)return <section className="game-card mission-finish-card"><Trophy/><small>LUISTEREN AFGEROND</small><h2>{finished.accuracy}% goed</h2><p>{finished.passed?'Missie gehaald. Luisteren telt mee voor je level.':'Je hebt meer dan 80% nodig. Probeer de hele ronde nog een keer.'}</p><button className="primary-game" onClick={()=>{if(finished.passed){onSolved?.('done')}else{stats.current={correct:0,total:0};setIdx(0);setFinished(null)}}}>{finished.passed?'Klaar':'Opnieuw proberen'}</button></section>;
 if(!s)return null;
 const play=()=>{const rate=level<=10?.68:level<=20?.76:level<=30?.84:level<=40?.92:1;speak(s.spoken||s.latin,rate,'sentence',s.id);setCoachMessage({type:'listen',text:'Luister goed naar de klank en het ritme. Daarna kun je kiezen.'})};
 const hint=()=>{setHelp(h=>({...h,hint:true}));setCoachMessage({type:'tip',text:'Luister nog een keer. Denk aan de betekenis van wat je hoort.'})};
 const reveal=()=>{setHelp(h=>({...h,revealed:true}));setCoachMessage({type:'help',text:`Het juiste antwoord is: “${s.dutch}”.`})};
 const answer=o=>{if(choice)return;const ok=o.id===s.id;stats.current.total+=1;if(ok)stats.current.correct+=1;setChoice({id:o.id,ok});practice(game,`listen:${s.id}`,ok);if(ok){const pts=rewardFor(15,help);awardXP(game,pts,'luisterquiz',level);setCoachMessage({type:'correct',text:`Goed gehoord! +${pts} vliegerpunten ✨`})}else{setHelp(h=>({...h,wrong:h.wrong+1}));setCoachMessage({type:'almost',text:'Bijna. Probeer opnieuw; na fouten daalt de beloning iets.'})}};
 const reset=()=>{setChoice(null);setCoachMessage(null)};
 const next=()=>{if(idx>=pool.length-1){const r=saveMissionResult(game,level,'listen',stats.current.correct,stats.current.total);setFinished(r);if(r.passed)onSolved?.('listen');return}const n=idx+1;setIdx(n);setChoice(null);setCoachMessage(null);remember(game,'listen',n)};
 return <section className="game-card sentence-builder-v29 unified-game-card listening-unified"><div className="builder-v29-head unified-game-head"><div className="builder-v29-title"><small>🎧 LUISTERQUIZ <span className="builder-xp-inline">max 15 VP</span></small><h2>Luister en kies het juiste antwoord</h2><p>{idx+1} van {pool.length}</p><div className="premium-question-progress"><i style={{width:`${(idx+1)/pool.length*100}%`}}/></div></div><UnifiedGameTools onHint={hint} onListen={play} onAnswer={reveal}/></div><button className="unified-listen-main" onClick={play}><Headphones/> Luister</button><div className="quiz-options unified-choice-grid">{opts.map(o=><button key={o.id} onClick={()=>answer(o)} disabled={!!choice} className={choice?(o.id===s.id?'correct':choice.id===o.id?'wrong':'muted-answer'):''}>{o.id===s.id&&choice&&<Check/>}{choice?.id===o.id&&!choice.ok&&<X/>}{o.dutch}</button>)}</div><UnifiedCoachZone message={coachMessage} onReset={reset} onPrimary={choice?(choice.ok?next:reset):play} primaryLabel={choice?(choice.ok?(idx>=pool.length-1?'Afronden':'Volgende'):'Nog eens'):'Luisteren'}/></section>
}

function PictureQuiz({game,level,lesson,onSolved}){
 const pool=useMemo(()=>lesson?.words?.length?lesson.words:vocab.filter(w=>Number(w.id)>=1),[lesson?.id]),[idx,setIdx]=useState(0),[choice,setChoice]=useState(null),[coachMessage,setCoachMessage]=useState(null),[help,setHelp]=useState({hint:false,revealed:false,wrong:0}),[finished,setFinished]=useState(null),stats=useRef({correct:0,total:0}),w=pool[idx];
 const opts=useMemo(()=>w?shuffle([w,...shuffle(pool.filter(x=>x.id!==w.id)).slice(0,3)]):[],[w?.id]);
 useEffect(()=>{setChoice(null);setCoachMessage(null);setHelp({hint:false,revealed:false,wrong:0})},[w?.id]);
 if(finished)return <section className="game-card mission-finish-card"><Trophy/><small>PLAATJES AFGEROND</small><h2>{finished.accuracy}% goed</h2><p>{finished.passed?'Missie gehaald. Plaatjes telt mee voor je level.':'Je hebt meer dan 80% nodig. Probeer de hele ronde nog een keer.'}</p><button className="primary-game" onClick={()=>{if(finished.passed){onSolved?.('done')}else{stats.current={correct:0,total:0};setIdx(0);setFinished(null)}}}>{finished.passed?'Klaar':'Opnieuw proberen'}</button></section>;
 if(!w)return null; const spoken=w.spoken||w.latin;
 const hint=()=>{setHelp(h=>({...h,hint:true}));setCoachMessage({type:'tip',text:`Kijk goed naar de beelden en denk aan de betekenis van “${spoken}”.`})};
 const listen=()=>{speak(spoken,.78,'word',w.id);setCoachMessage({type:'listen',text:`Luister naar “${spoken}” en kijk daarna opnieuw naar de plaatjes.`})};
 const reveal=()=>{setHelp(h=>({...h,revealed:true}));setCoachMessage({type:'help',text:`“${spoken}” betekent “${w.dutch}”.`})};
 const answer=o=>{if(choice)return;const ok=o.id===w.id;stats.current.total+=1;if(ok)stats.current.correct+=1;setChoice({id:o.id,ok});practice(game,`picture:${w.id}`,ok);if(ok){const pts=rewardFor(10,help);awardXP(game,pts,'plaatjesquiz',level);setCoachMessage({type:'correct',text:`Precies! +${pts} vliegerpunten ✨`})}else{setHelp(h=>({...h,wrong:h.wrong+1}));setCoachMessage({type:'almost',text:'Bijna. Probeer opnieuw; na fouten daalt de beloning iets.'})}};
 const reset=()=>{setChoice(null);setCoachMessage(null)};
 const next=()=>{if(idx>=pool.length-1){const r=saveMissionResult(game,level,'picture',stats.current.correct,stats.current.total);setFinished(r);if(r.passed)onSolved?.('picture');return}const n=idx+1;setIdx(n);setChoice(null);setCoachMessage(null);remember(game,'picture',n)};
 return <section className="game-card sentence-builder-v29 unified-game-card picture-unified"><div className="builder-v29-head unified-game-head"><div className="builder-v29-title"><small>🖼️ PLAATJESQUIZ <span className="builder-xp-inline">max 10 VP</span></small><h2>Welke afbeelding hoort erbij?</h2><p>{idx+1} van {pool.length}</p><div className="premium-question-progress"><i style={{width:`${(idx+1)/pool.length*100}%`}}/></div></div><UnifiedGameTools onHint={hint} onListen={listen} onAnswer={reveal}/></div><div className="picture-word unified-picture-word">{spoken}</div><button className="premium-listen-word" onClick={listen}><Volume2/> Luister naar het woord</button><div className="picture-options unified-picture-grid">{opts.map(o=>{const correct=choice&&o.id===w.id,wrong=choice&&!choice.ok&&choice.id===o.id;return <button key={o.id} onClick={()=>answer(o)} disabled={!!choice} className={`${correct?'correct':''} ${wrong?'wrong':''} ${choice&&!correct&&!wrong?'muted-answer':''}`}><div className="picture-state">{correct?<Check/>:wrong?<X/>:null}</div><WordIllustration word={o}/>{choice&&<span>{o.dutch}</span>}</button>})}</div><UnifiedCoachZone message={coachMessage} onReset={reset} onPrimary={choice?(choice.ok?next:reset):listen} primaryLabel={choice?(choice.ok?(idx>=pool.length-1?'Afronden':'Volgende'):'Nog eens'):'Luisteren'}/></section>
}

function SpeedRound({game,level,lesson,onSolved}){
 const[running,setRunning]=useState(false),[seconds,setSeconds]=useState(60),[score,setScore]=useState(0),[q,setQ]=useState(null),[opts,setOpts]=useState([]),[feedback,setFeedback]=useState(null),[coachMessage,setCoachMessage]=useState(null),[assists,setAssists]=useState(0),[wrongs,setWrongs]=useState(0);const feedbackTimer=useRef(null);
 const speedPool=lesson?.words?.length?lesson.words:vocab; const newQ=()=>{const w=speedPool[Math.floor(Math.random()*speedPool.length)];setQ(w);setOpts(shuffle([w,...shuffle(speedPool.filter(x=>x.id!==w.id)).slice(0,3)]));setFeedback(null);setCoachMessage(null)};
 useEffect(()=>{if(!running)return;const t=setInterval(()=>setSeconds(s=>s-1),1000);return()=>clearInterval(t)},[running]);
 useEffect(()=>{if(running&&seconds<=0){setRunning(false);clearTimeout(feedbackTimer.current);const pts=rewardFor(score*5,{hint:assists>0,wrong:wrongs,revealed:assists>2});awardXP(game,pts,'snelle ronde',level);const r=saveMissionResult(game,level,'speed',score,score+wrongs,3);if(r.passed&&score>=3)onSolved?.('speed');setCoachMessage({type:r.passed?'celebrate':'almost',text:`Ronde klaar! ${score} goed · ${r.accuracy}% correct · +${pts} VP${r.passed?' ✨':' · meer dan 80% nodig'}`})}},[seconds]);
 useEffect(()=>()=>clearTimeout(feedbackTimer.current),[]);
 const start=()=>{setSeconds(60);setScore(0);setAssists(0);setWrongs(0);setRunning(true);newQ()};
 const answer=o=>{if(feedback||!running)return;const ok=o.id===q.id;if(ok)setScore(s=>s+1);else setWrongs(n=>n+1);practice(game,`speed:${q.id}`,ok);setFeedback({id:o.id,ok,correct:q.id,correctText:q.spoken||q.latin});setCoachMessage(ok?{type:'correct',text:'Goed! Snel én correct. ✨'}:{type:'almost',text:`Nog niet. Het juiste antwoord is “${q.spoken||q.latin}”.`});feedbackTimer.current=setTimeout(()=>{if(seconds>0)newQ()},ok?650:1050)};
 const hint=()=>{if(q){setAssists(n=>n+1);setCoachMessage({type:'tip',text:`Denk aan “${q.dutch}” en vergelijk de vier antwoorden.`})}};
 const listen=()=>{if(q){speak(q.spoken||q.latin,.78);setCoachMessage({type:'listen',text:'Luister naar het juiste Afghaanse woord.'})}};
 const reveal=()=>{if(q){setAssists(n=>n+2);setCoachMessage({type:'help',text:`“${q.dutch}” is “${q.spoken||q.latin}”.`})}};
 const reset=()=>{clearTimeout(feedbackTimer.current);setRunning(false);setSeconds(60);setScore(0);setQ(null);setOpts([]);setFeedback(null);setCoachMessage(null)};
 return <section className={`game-card sentence-builder-v29 unified-game-card speed-card speed-unified ${feedback?.ok?'speed-good':feedback&&!feedback.ok?'speed-bad':''}`}>
   <div className="builder-v29-head unified-game-head">
     <div className="builder-v29-title"><small>⚡ SNELLE RONDE <span className="builder-xp-inline">max 5 VP per goed</span></small><h2>Vertaal zo snel mogelijk</h2><p>{running?`${seconds} seconden over`:'60 seconden · zo veel mogelijk goed'}</p></div>
     <UnifiedGameTools onHint={hint} onListen={listen} onAnswer={reveal}/>
   </div>
   {!running&&seconds>0?<div className="unified-speed-start"><Zap/><p>Start de ronde en kies zo snel mogelijk het juiste antwoord.</p><button className="primary-game" onClick={start}>Start ronde</button></div>:running?<><div className="speed-prompt-card">
  <div className="speed-score-pill"><b>{score}</b><small>goed</small></div>
  <div className="speed-current-word"><small>VERTAAL</small><strong>{q?.dutch}</strong></div>
</div><div className="quiz-options unified-choice-grid speed-options">{opts.map(o=><button key={o.id} disabled={!!feedback} onClick={()=>answer(o)} className={feedback?(o.id===q.id?'correct':feedback.id===o.id?'wrong':'muted-answer'):''}>{feedback&&o.id===q.id&&<Check/>}{feedback&&!feedback.ok&&feedback.id===o.id&&<X/>}{o.spoken||o.latin}</button>)}</div></>:<div className="round-finish unified-round-finish"><Trophy/><h3>Ronde klaar!</h3><b>{score} goed · {score+wrongs?Math.round(score/(score+wrongs)*100):0}% correct</b></div>}
   <UnifiedCoachZone message={coachMessage} onReset={reset} onPrimary={running?()=>{}:start} primaryLabel={running?`${seconds}s`:'Nog een ronde'} primaryDisabled={running}/>
 </section>
}


const AFGHAN_FACTS=[
 {title:'Land van hoge bergen',text:'De Hindu Kush loopt dwars door Afghanistan. Sommige bergtoppen zijn hoger dan 7.000 meter.'},
 {title:'Vliegers horen erbij',text:'Vliegeren is al generaties lang geliefd in Afghanistan. Op heldere dagen zie je vaak kleurrijke vliegers in de lucht.'},
 {title:'Beroemde granaatappels',text:'Afghaanse granaatappels staan bekend om hun zoete smaak. Vooral Kandahar is er beroemd om.'},
 {title:'Een steen zo blauw als de lucht',text:'Lapis lazuli uit Badakhshan wordt al duizenden jaren gebruikt voor sieraden, verf en kunst.'},
 {title:'Nowruz = nieuw begin',text:'Nowruz markeert het begin van de lente. Families bezoeken elkaar, eten samen en vieren een nieuw begin.'},
 {title:'Meer dan twee talen',text:'Dari en Pashto zijn de officiële talen, maar in Afghanistan worden nog veel meer talen gesproken.'},
 {title:'Thee staat bijna altijd klaar',text:'Thee aanbieden aan bezoek is een belangrijk gebaar van gastvrijheid in veel Afghaanse gezinnen.'},
 {title:'Kabul ligt heel hoog',text:'Kabul ligt op ongeveer 1.800 meter boven zeeniveau. Dat is hoger dan veel bekende Europese steden.'},
 {title:'Bamiyan had reuzenbeelden',text:'In de rotswanden van Bamiyan stonden ooit twee enorme Boeddhabeelden, uitgehouwen in de 6e eeuw.'},
 {title:'Brood op de wand van de oven',text:'Afghaans naan wordt vaak in een hete tandoor gebakken en tegen de binnenwand van de oven geplakt.'},
 {title:'Rijst voor feestdagen',text:'Kabuli palaw is een beroemd rijstgerecht met onder andere wortel, rozijnen en vaak vlees.'},
 {title:'Mantu komt uit de stoompan',text:'Mantu zijn kleine gevulde deegpakketjes die worden gestoomd en vaak met saus en yoghurt worden gegeten.'},
 {title:'Bolani is lekker uit de pan',text:'Bolani is dun gevuld platbrood, bijvoorbeeld met aardappel, prei of pompoen.'},
 {title:'Een land vol fruit',text:'Afghanistan is bekend om druiven, meloenen, abrikozen, moerbeien, granaatappels en noten.'},
 {title:'Druiven worden ook gedroogd',text:'Rozijnen zijn al lange tijd een belangrijk Afghaans product. Druiven worden in sommige gebieden traditioneel in speciale drooghuizen gedroogd.'},
 {title:'Meloenen met reputatie',text:'Afghaanse meloenen zijn beroemd om hun zoete smaak en worden in de zomer veel gegeten.'},
 {title:'Saffraan uit Herat',text:'In de provincie Herat wordt saffraan verbouwd. De rode draadjes worden met de hand uit krokusbloemen gehaald.'},
 {title:'Buzkashi te paard',text:'Buzkashi is een traditionele ruitersport waarbij ruiters kracht, snelheid en controle over hun paard laten zien.'},
 {title:'Cricket groeide razendsnel',text:'Cricket werd in Afghanistan in korte tijd enorm populair en het nationale team speelt internationaal op hoog niveau.'},
 {title:'Voetbal is overal te vinden',text:'Ook voetbal is populair: kinderen spelen het op pleintjes, velden en soms gewoon op straat.'},
 {title:'Het eerste nationale park',text:'Band-e Amir werd in 2009 het eerste nationale park van Afghanistan.'},
 {title:'Meren tussen de bergen',text:'Band-e Amir bestaat uit felblauwe bergmeren die door natuurlijke dammen van mineraal gesteente van elkaar zijn gescheiden.'},
 {title:'Een oude handelsroute',text:'Afghanistan lag eeuwenlang op belangrijke routes tussen Centraal-Azië, Zuid-Azië, China en het Midden-Oosten.'},
 {title:'Alexander kwam er ook',text:'Alexander de Grote trok in de 4e eeuw voor Christus door gebieden die nu bij Afghanistan horen.'},
 {title:'Herat als kunststad',text:'Herat was eeuwenlang een belangrijk centrum voor poëzie, miniatuurschilderkunst, wetenschap en architectuur.'},
 {title:'De Blauwe Moskee',text:'In Mazar-e Sharif staat een beroemd heiligdom dat bekendstaat om zijn opvallende blauwe tegelwerk.'},
 {title:'Tegels vertellen een verhaal',text:'Veel historische Afghaanse gebouwen zijn versierd met geometrische patronen, kalligrafie en blauw-turquoise tegels.'},
 {title:'Tapijten met een eigen taal',text:'Afghaanse tapijten hebben vaak herkenbare patronen die per streek, stam of weeftraditie kunnen verschillen.'},
 {title:'Knoop voor knoop',text:'Traditionele tapijten worden knoop voor knoop gemaakt. Een groot exemplaar kan maanden werk kosten.'},
 {title:'Poëzie wordt onthouden',text:'Poëzie speelt een grote rol in de Afghaanse cultuur. Verzen worden vaak uit het hoofd geleerd en gedeeld.'},
 {title:'Rumi werd in Balkh geboren',text:'De beroemde dichter Rumi werd in 1207 geboren in Balkh, in het gebied van het huidige Afghanistan.'},
 {title:'Vrijdag is bijzonder',text:'Vrijdag is in Afghanistan traditioneel de belangrijkste wekelijkse rust- en gebedsdag.'},
 {title:'Samen eten',text:'Bij traditionele maaltijden zitten familie en gasten vaak dicht bij elkaar en worden gerechten gedeeld.'},
 {title:'De rechterhand aan tafel',text:'Bij eten zonder bestek wordt traditioneel vaak de rechterhand gebruikt.'},
 {title:'Yoghurt bij warme gerechten',text:'Yoghurt en yoghurtsauzen worden vaak gecombineerd met warme of kruidige Afghaanse gerechten.'},
 {title:'Doogh is hartig',text:'Doogh is een koude yoghurtdrank die vaak licht zout is en soms munt bevat.'},
 {title:'Naan hoort erbij',text:'Brood hoort bij veel Afghaanse maaltijden en wordt ook gebruikt om eten mee op te pakken.'},
 {title:'Winters kunnen ijskoud zijn',text:'Afghanistan heeft niet alleen hete zomers: in berggebieden kunnen winters zeer koud en sneeuwrijk zijn.'},
 {title:'Vier duidelijke seizoenen',text:'Veel delen van Afghanistan kennen lente, zomer, herfst en winter heel duidelijk.'},
 {title:'Een land zonder zee',text:'Afghanistan is volledig door land omringd en heeft dus geen eigen kustlijn.'},
 {title:'Zes buurlanden',text:'Afghanistan grenst aan Iran, Pakistan, Turkmenistan, Oezbekistan, Tadzjikistan en China.'},
 {title:'Een piepkleine grens met China',text:'De grens tussen Afghanistan en China ligt hoog in de Wakhan-corridor en is maar enkele tientallen kilometers lang.'},
 {title:'De Wakhan-corridor',text:'In het noordoosten loopt een lange smalle strook land tussen hoge bergketens: de Wakhan-corridor.'},
 {title:'Sneeuw wordt rivierwater',text:'Smeltwater uit de bergen is belangrijk voor rivieren, landbouw en drinkwater in Afghanistan.'},
 {title:'Kabul heeft eeuwen geschiedenis',text:'Kabul is al meer dan duizend jaar een belangrijke stad op handels- en reisroutes door de regio.'},
 {title:'Kandahar is zeer oud',text:'Kandahar behoort tot de oudste grote steden van de regio en speelde door de eeuwen heen een belangrijke politieke rol.'},
 {title:'Herat aan de zijderoutes',text:'Door zijn ligging was Herat een belangrijk knooppunt voor handel en cultuur langs oude zijderoutes.'},
 {title:'Op bezoek neem je de tijd',text:'Op bezoek gaan draait vaak niet om snel even langskomen: tijd maken voor praten, thee en eten hoort er echt bij.'},
 {title:'Noten als traktatie',text:'Amandelen, pistachenoten en walnoten worden veel gebruikt in zoete gerechten, rijst en als snack voor gasten.'},
 {title:'Zomerfruit voor de winter',text:'Gedroogde abrikozen, rozijnen, moerbeien en andere vruchten maken het mogelijk om zomers fruit ook later te eten.'}
];


class KiteGameErrorBoundary extends React.Component{
 constructor(props){super(props);this.state={error:null}}
 static getDerivedStateFromError(error){return{error}}
 componentDidCatch(error,info){console.error('Vlieger Avontuur renderfout:',error,info)}
 render(){
  if(this.state.error){
   return <section className="kite-v8 kite-v8-error">
    <div className="v8-error-card">
     <small>SPEL KON NIET STARTEN</small>
     <h2>Vlieger Avontuur liep vast</h2>
     <p>{String(this.state.error?.message||this.state.error||'Onbekende fout')}</p>
     <button className="primary-game" onClick={this.props.onReset}>Terug naar Spelen</button>
    </div>
   </section>
  }
  return this.props.children
 }
}

function KiteAdventure({onExit,onComplete}){
 const WORLD_W=1536,WORLD_H=717; const [cinemaReady,setCinemaReady]=useState(false),[cinemaEnabled,setCinemaEnabled]=useState(true); const [flash,setFlash]=useState(0); const checkpointRef=useRef({x:150,y:558}),hitTimeoutRef=useRef(null); const [best,setBest]=useState(()=>{try{return JSON.parse(localStorage.getItem('afghanKiteJourneyV16')||'{}')||{}}catch{return {}}}); const [muted,setMuted]=useState(false); const stageRef=useRef(null),audioRef=useRef(null); const[viewport,setViewport]=useState({w:390,h:570});
 const muteRef=useRef(false); const chime=(kind)=>{if(muteRef.current)return;try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const ctx=audioRef.current||(audioRef.current=new C());if(ctx.state==='suspended')ctx.resume().catch(()=>{});const notes=kind==='win'?[523,659,784,1047]:kind==='hit'?[220,165]:kind==='kite'?[587,784,988]:[440];notes.forEach((hz,i)=>{const t=ctx.currentTime+i*.075,o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.value=hz;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.04,t+.018);g.gain.exponentialRampToValueAtTime(.0001,t+.19);o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+.2)})}catch{}};
 useEffect(()=>{const el=stageRef.current;if(!el)return;const measure=()=>{const r=el.getBoundingClientRect();if(r.width&&r.height)setViewport({w:r.width,h:r.height})};measure();const ro=typeof ResizeObserver!=='undefined'?new ResizeObserver(measure):null;ro?.observe(el);window.addEventListener('resize',measure);return()=>{ro?.disconnect();window.removeEventListener('resize',measure);audioRef.current?.close?.().catch(()=>{});if(hitTimeoutRef.current)clearTimeout(hitTimeoutRef.current)}},[]);
 const rafRef=useRef(null),lastRef=useRef(0),spawnRef=useRef(1.8),keysRef=useRef({left:false,right:false}),actionLatchRef=useRef(false);
 const playerRef=useRef({x:150,y:548,w:72,h:112,vx:0,vy:0,onGround:false,mode:'normal',climbTarget:null,dir:1,invuln:0});
 const melonsRef=useRef([]),collectedRef=useRef(new Set()),phaseRef=useRef('select'),secondsRef=useRef(60),factsRef=useRef([]),lastPaintRef=useRef(0);
 const[phase,setPhaseState]=useState('select'),[character,setCharacter]=useState('girl'),[difficulty,setDifficulty]=useState('easy'),[seconds,setSeconds]=useState(60),[collected,setCollected]=useState(0),[fact,setFact]=useState(null),[hitNote,setHitNote]=useState(false),[roundSeed,setRoundSeed]=useState(0),[runtimeError,setRuntimeError]=useState(''),[worldError,setWorldError]=useState(false),[worldIndex,setWorldIndex]=useState(()=>{try{const last=Number(window.localStorage.getItem('afghanFluentKiteLastWorld'));return Number.isFinite(last)&&last>=0&&last<10?Math.floor(last):0}catch{return 0}}),[frame,setFrame]=useState({player:{x:150,y:548,pose:'idle',dir:1},melons:[]});
 const setPhase=p=>{phaseRef.current=p;setPhaseState(p)};
 const worldFile=`/images/game/world-${String(worldIndex+1).padStart(2,'0')}.jpg`;
 const worldFallback='/images/game/afghan-city.jpg';
 const rememberWorld=i=>{try{window.localStorage.setItem('afghanFluentKiteLastWorld',String(i))}catch{}};
 useEffect(()=>{setWorldError(false);const img=new Image();img.src=worldFile;img.onerror=()=>setWorldError(true)},[worldFile]);

 // Stable platform geometry. Backgrounds are decorative; only these surfaces are physical.
 const platforms=useMemo(()=>[
  {id:'ground',x1:0,x2:1536,y:670,level:0},
  {id:'midL',x1:80,x2:590,y:520,level:1},
  {id:'midC',x1:650,x2:1080,y:520,level:1},
  {id:'midR',x1:1130,x2:1500,y:520,level:1},
  {id:'upL',x1:180,x2:700,y:355,level:2},
  {id:'upC',x1:720,x2:1190,y:345,level:2},
  {id:'upR',x1:1120,x2:1500,y:340,level:2},
  {id:'topL',x1:300,x2:850,y:185,level:3},
  {id:'topR',x1:900,x2:1450,y:175,level:3}
 ],[]);

 const seeded=seed=>{let s=((seed+1)*9301+49297)%233280;return()=>{s=(s*9301+49297)%233280;return s/233280}};
 const ladders=useMemo(()=>{
  const rnd=seeded(roundSeed+worldIndex*31+37),byId=Object.fromEntries(platforms.map(p=>[p.id,p]));
  const LADDER_W=48,MIN_EDGE_GAP=LADDER_W*2,MIN_CENTER_GAP=LADDER_W+MIN_EDGE_GAP,MARGIN=78;
  // Hard constraint: between two ladders there is always at least TWO full ladder widths of empty space.
  const transitionOptions=[
   [['ground','midL'],['ground','midC'],['ground','midR']],
   [['midL','upL'],['midC','upC'],['midR','upR'],['midC','upL'],['midR','upC']],
   [['upL','topL'],['upC','topL'],['upC','topR'],['upR','topR']]
  ];
  const placed=[];
  const legalX=(x)=>placed.every(l=>Math.abs(x-l.x)>=MIN_CENTER_GAP);
  const shuffled=a=>[...a].map(v=>({v,r:rnd()})).sort((a,b)=>a.r-b.r).map(o=>o.v);
  for(let tier=0;tier<transitionOptions.length;tier++){
   let chosen=null;
   for(const [from,to] of shuffled(transitionOptions[tier])){
    const low=byId[from],high=byId[to],lo=Math.max(low.x1,high.x1)+MARGIN,hi=Math.min(low.x2,high.x2)-MARGIN;
    if(hi<=lo)continue;
    const candidates=shuffled(Array.from({length:45},(_,n)=>lo+(hi-lo)*(n/44))).filter(legalX);
    if(candidates.length){chosen={id:`lad-${tier}`,x:candidates[0],top:high.y,bottom:low.y,w:LADDER_W,from,to};break}
   }
   if(chosen)placed.push(chosen);
  }
  return placed.length===3?placed:[{id:'lad-0',x:330,top:520,bottom:670,w:LADDER_W,from:'ground',to:'midL'},{id:'lad-1',x:800,top:345,bottom:520,w:LADDER_W,from:'midC',to:'upC'},{id:'lad-2',x:1260,top:175,bottom:340,w:LADDER_W,from:'upR',to:'topR'}];
 },[platforms,roundSeed,worldIndex]);

 const reachablePlatforms=useMemo(()=>{
  const adj={};platforms.forEach(p=>adj[p.id]=[]);
  // Ladders connect different heights.
  ladders.forEach(l=>{adj[l.from]?.push(l.to);adj[l.to]?.push(l.from)});
  // Short gaps on the same level are deliberately jumpable; these are also valid routes.
  const JUMPABLE_GAP=125;
  for(let i=0;i<platforms.length;i++)for(let j=i+1;j<platforms.length;j++){
   const a=platforms[i],b=platforms[j];if(a.level!==b.level)continue;
   const gap=Math.max(0,Math.max(a.x1,b.x1)-Math.min(a.x2,b.x2));
   if(gap<=JUMPABLE_GAP){adj[a.id].push(b.id);adj[b.id].push(a.id)}
  }
  const seen=new Set(['ground']),queue=['ground'];
  while(queue.length){const id=queue.shift();for(const n of adj[id]||[])if(!seen.has(n)){seen.add(n);queue.push(n)}}
  return seen;
 },[platforms,ladders]);

 const kites=useMemo(()=>{
  const rnd=seeded(roundSeed+worldIndex*43+101);
  const candidates=platforms.filter(p=>p.level>=2&&reachablePlatforms.has(p.id));
  const ranked=[...candidates].map(v=>({v,r:rnd()})).sort((a,b)=>a.r-b.r).map(o=>o.v);
  return ranked.slice(0,3).map((pl,i)=>{
   const mouths=ladders.filter(l=>l.to===pl.id||l.from===pl.id).map(l=>l.x),lo=pl.x1+105,hi=pl.x2-105;
   const spots=Array.from({length:21},(_,n)=>lo+Math.max(1,hi-lo)*(n/20));
   let best=spots[0],score=-1;for(const x of spots){const s=mouths.length?Math.min(...mouths.map(mx=>Math.abs(mx-x))):9999;if(s>score){best=x;score=s}}
   return{id:i+1,x:best,y:pl.y-62,platform:pl.id};
  });
 },[platforms,ladders,reachablePlatforms,roundSeed,worldIndex]);
 useEffect(()=>{if(kites.length<3)console.error('V13 route validation failed: fewer than 3 reachable kites',{roundSeed,ladders,kites})},[kites,ladders,roundSeed]);
 const facts=useMemo(()=>shuffle(AFGHAN_FACTS).slice(0,3),[roundSeed]);
 useEffect(()=>{factsRef.current=facts},[facts]);useEffect(()=>{secondsRef.current=seconds},[seconds]);useEffect(()=>{phaseRef.current=phase},[phase]);
 const sprite=pose=>`/images/game/${character}-${pose}.png`;
 const resetPlayer=()=>{playerRef.current={x:checkpointRef.current.x,y:checkpointRef.current.y,w:72,h:112,vx:0,vy:0,onGround:false,mode:'normal',climbTarget:null,dir:1,invuln:.8}};
 const resetRound=()=>{checkpointRef.current={x:150,y:558};collectedRef.current=new Set();melonsRef.current=[];spawnRef.current=difficulty==='hard'?1.2:difficulty==='easy'?2.4:999;keysRef.current={left:false,right:false};actionLatchRef.current=false;setCollected(0);const limit=difficulty==='hard'?60:90;setSeconds(limit);secondsRef.current=limit;setFact(null);setHitNote(false);setFlash(0);resetPlayer();setFrame({player:{x:150,y:548,pose:'idle',dir:1},melons:[]})};
 const startRound=()=>{chime('start');setRuntimeError('');rememberWorld(worldIndex);resetRound();setPhase('playing')};
 const restart=()=>{setRuntimeError('');const next=collectedRef.current.size===3?(worldIndex+1)%10:worldIndex;setWorldIndex(next);rememberWorld(next);setRoundSeed(v=>v+1);resetRound();setPhase('playing')};
 const finish=()=>{keysRef.current={left:false,right:false};setPhase('done');chime('win');if(collectedRef.current.size===3){setBest(prev=>{const next={...prev,[worldIndex]:Math.max(prev[worldIndex]||0,secondsRef.current+1)};try{localStorage.setItem('afghanKiteJourneyV16',JSON.stringify(next))}catch{}return next})}};
 useEffect(()=>{const pauseOnHide=()=>{if(document.hidden&&phaseRef.current==='playing'){keysRef.current={left:false,right:false};actionLatchRef.current=false;setPhase('paused')}};document.addEventListener('visibilitychange',pauseOnHide);return()=>document.removeEventListener('visibilitychange',pauseOnHide)},[]);
 const togglePause=()=>{keysRef.current={left:false,right:false};actionLatchRef.current=false;if(phaseRef.current==='playing')setPhase('paused');else if(phaseRef.current==='paused')setPhase('playing')};
 const playFact=f=>f&&speak(`${f.title}. ${f.text}`,.9);const continueFromFact=()=>{setFact(null);if(collectedRef.current.size>=3){finish()}else setPhase('playing')};
 useEffect(()=>{if(phase!=='playing'||difficulty==='none')return;const timer=setInterval(()=>{if(phaseRef.current!=='playing')return;const n=Math.max(0,secondsRef.current-1);secondsRef.current=n;setSeconds(n);if(n===0){keysRef.current={left:false,right:false};setPhase('done')}},1000);return()=>clearInterval(timer)},[phase,difficulty]);
 useEffect(()=>{const clear=()=>{keysRef.current.left=false;keysRef.current.right=false};window.addEventListener('blur',clear);return()=>{window.removeEventListener('blur',clear)}},[]);
 useEffect(()=>{const down=e=>{if(phaseRef.current!=='playing')return;if(['ArrowLeft','a','A'].includes(e.key))keysRef.current.left=true;if(['ArrowRight','d','D'].includes(e.key))keysRef.current.right=true;if(['ArrowUp',' ','w','W'].includes(e.key)){e.preventDefault();if(!e.repeat)actionLatchRef.current=true}};const up=e=>{if(['ArrowLeft','a','A'].includes(e.key))keysRef.current.left=false;if(['ArrowRight','d','D'].includes(e.key))keysRef.current.right=false};window.addEventListener('keydown',down);window.addEventListener('keyup',up);return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up)}},[]);
 useEffect(()=>{
  const supportAt=(cx,bottom,prevBottom)=>{let best=null;for(const pl of platforms){if(cx>=pl.x1-7&&cx<=pl.x2+7&&prevBottom<=pl.y+9&&bottom>=pl.y){if(best===null||pl.y<best)best=pl.y}}return best};
  const nearestLadder=p=>{const cx=p.x+p.w/2,feet=p.y+p.h;let best=null,bestScore=999;for(const l of ladders){const dx=Math.abs(cx-l.x),mouth=Math.min(Math.abs(feet-l.bottom),Math.abs(feet-l.top));const score=dx+mouth*1.4;if(dx<46&&mouth<30&&score<bestScore){best=l;bestScore=score}}return best};
  const startAction=()=>{if(phaseRef.current!=='playing')return;const p=playerRef.current;if(p.mode==='climb')return;const l=nearestLadder(p),feet=p.y+p.h;if(l){const fromBottom=Math.abs(feet-l.bottom)<Math.abs(feet-l.top);p.mode='climb';p.vx=0;p.vy=0;p.x=l.x-p.w/2;p.climbTarget=fromBottom?l.top-p.h:l.bottom-p.h;return}if(p.onGround||p.coyote>0){p.vy=-505;p.onGround=false;p.coyote=0;p.glideUsed=false;p.glide=0;chime('start')}else if(!p.glideUsed){p.glideUsed=true;p.glide=.75;p.vy=Math.min(p.vy,100)}};
  const updateMelons=(dt,elapsed)=>{
   if(difficulty==='none'){melonsRef.current=[];return}
   const hard=difficulty==='hard',spawnEvery=hard?Math.max(1.65,3.7-elapsed*.03):Math.max(3.9,6.4-elapsed*.02),speed=hard?145+elapsed*1.45:92+elapsed*.55,maxMelons=hard?7:3;
   spawnRef.current-=dt;
   if(spawnRef.current<=0&&melonsRef.current.length<maxMelons){
    const pool=hard?platforms.slice(1,8):platforms.filter(p=>p.level===1||p.id==='ground');
    const source=pool[Math.floor(Math.random()*pool.length)],dir=Math.random()>.5?1:-1,x=dir>0?source.x1+40:source.x2-40;
    melonsRef.current.push({id:`m${Date.now()}${Math.random()}`,x,y:source.y-28,r:28,vx:dir*speed,vy:0,rot:0});
    spawnRef.current=spawnEvery*(.9+Math.random()*.22)
   }
   melonsRef.current.forEach(m=>{const prevBottom=m.y+m.r;m.vy+=910*dt;m.x+=m.vx*dt;m.y+=m.vy*dt;m.rot+=m.vx*dt/m.r;let support=null;for(const pl of platforms){if(m.x>=pl.x1+m.r*.1&&m.x<=pl.x2-m.r*.1&&prevBottom<=pl.y+8&&m.y+m.r>=pl.y){if(support===null||pl.y<support)support=pl.y}}if(support!==null&&m.vy>=0){m.y=support-m.r;m.vy=0}if(m.x<15){m.x=15;m.vx=Math.abs(m.vx)}if(m.x>WORLD_W-15){m.x=WORLD_W-15;m.vx=-Math.abs(m.vx)}});
   melonsRef.current=melonsRef.current.filter(m=>m.y<WORLD_H+120)
  };
  const update=dt=>{if(phaseRef.current!=='playing')return;const p=playerRef.current,keys=keysRef.current,prevBottom=p.y+p.h;if(p.invuln>0)p.invuln-=dt;p.coyote=p.onGround?.10:Math.max(0,(p.coyote||0)-dt);if(actionLatchRef.current){actionLatchRef.current=false;startAction()}if(p.mode==='climb'){const target=p.climbTarget??p.y,delta=target-p.y,step=Math.sign(delta)*270*dt;if(Math.abs(delta)<=Math.abs(step)+2){p.y=target;p.mode='normal';p.climbTarget=null;p.vy=0;p.onGround=true}else p.y+=step}else{if(keys.left&&!keys.right){p.vx=Math.max(-345,p.vx-1800*dt);p.dir=-1}else if(keys.right&&!keys.left){p.vx=Math.min(345,p.vx+1800*dt);p.dir=1}else p.vx*=Math.pow(.00005,dt);if(p.glide>0){p.glide=Math.max(0,p.glide-dt);p.vy=Math.min(175,p.vy+250*dt)}else p.vy+=980*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;const bottom=p.y+p.h,support=supportAt(p.x+p.w/2,bottom,prevBottom);if(p.vy>=0&&support!==null){p.y=support-p.h;p.vy=0;p.onGround=true;p.glide=0;p.glideUsed=false}else p.onGround=false}p.x=Math.max(4,Math.min(WORLD_W-p.w-4,p.x));if(p.y>WORLD_H+90)resetPlayer();const elapsed=Math.max(0,(difficulty==='hard'?60:90)-secondsRef.current);updateMelons(dt,elapsed);const pcx=p.x+p.w/2,pcy=p.y+p.h/2;for(const m of melonsRef.current){if(p.invuln<=0&&Math.hypot(pcx-m.x,pcy-m.y)<m.r+28){chime('hit');setHitNote(true);if(hitTimeoutRef.current)clearTimeout(hitTimeoutRef.current);hitTimeoutRef.current=window.setTimeout(()=>setHitNote(false),1100);resetPlayer();return}}for(const k of kites){if(collectedRef.current.has(k.id))continue;if(Math.hypot(pcx-k.x,pcy-k.y)<62){chime('kite');setFlash(v=>v+1);const roof=platforms.find(x=>x.id===k.platform);if(roof)checkpointRef.current={x:k.x-p.w/2,y:roof.y-p.h};collectedRef.current.add(k.id);const n=collectedRef.current.size;setCollected(n);setFact(factsRef.current[n-1]||factsRef.current[0]);keysRef.current={left:false,right:false};setPhase('fact');break}}};
  const paint=time=>{try{const dt=Math.min(.03,(time-lastRef.current)/1000||.016);lastRef.current=time;update(dt);if(phaseRef.current==='playing'&&time-lastPaintRef.current>15){lastPaintRef.current=time;const p=playerRef.current;let pose='idle';if(p.mode==='climb')pose='climb';else if(!p.onGround)pose='jump';else if(Math.abs(p.vx)>35)pose='run';setFrame({player:{x:p.x,y:p.y,pose,dir:p.dir,canClimb:!!nearestLadder(p),invuln:p.invuln,grounded:p.onGround,gliding:p.glide>0,canGlide:!p.onGround&&!p.glideUsed&&p.mode!=='climb'},melons:melonsRef.current.map(m=>({...m}))})}rafRef.current=requestAnimationFrame(paint)}catch(err){console.error('Vlieger Avontuur runtimefout:',err);setRuntimeError(String(err?.message||err||'Onbekende runtimefout'));setPhase('error')}};rafRef.current=requestAnimationFrame(paint);return()=>cancelAnimationFrame(rafRef.current)
 },[platforms,ladders,kites,difficulty]);
 const press=key=>e=>{e.preventDefault();e.stopPropagation();try{e.currentTarget.setPointerCapture?.(e.pointerId)}catch{}keysRef.current[key]=true};
 const release=key=>e=>{e.preventDefault();e.stopPropagation();keysRef.current[key]=false};
 const action=e=>{e.preventDefault();e.stopPropagation();actionLatchRef.current=true};
 const worldWidth=Math.max(viewport.w,viewport.h*WORLD_W/WORLD_H),camera=Math.max(0,Math.min(worldWidth-viewport.w,(frame.player.x+playerRef.current.w/2)/WORLD_W*worldWidth-viewport.w/2)); const fmt=n=>String(n).padStart(2,'0'); const goalIcons=Array.from({length:3},(_,i)=><img key={i} className={i<collected?'found':''} src="/images/game/kite.png" alt=""/>);
 return createPortal(<section className={`kite-v11 kite-v12 kite-v15 kite-v16 kite-v17 ${cinemaReady&&cinemaEnabled?'kc-live':'kc-fallback'} phase-${phase}`} onContextMenu={e=>e.preventDefault()}>
  <header className="v11-header"><button onClick={onExit} aria-label="Terug naar leerpad"><X/></button><div><small>AFGHAN FLUENT · {KITE_WORLDS[worldIndex][0].toUpperCase()}</small><strong>De Vliegerreis</strong></div><button onClick={togglePause} aria-label={phase==='paused'?'Verder spelen':'Pauzeren'} disabled={!['playing','paused'].includes(phase)}>{phase==='paused'?<Play/>:<span style={{fontSize:21,fontWeight:700}}>Ⅱ</span>}</button></header>
  <div ref={stageRef} className="v11-stage v12-stage" onContextMenu={e=>e.preventDefault()}>
   <KiteScenery worldIndex={worldIndex} platforms={platforms} ladders={ladders} kites={kites} found={collectedRef.current} player={frame.player} worldWidth={worldWidth} camera={camera} background={worldError?worldFallback:worldFile}/>
   {cinemaEnabled&&<KiteCinema worldIndex={worldIndex} platforms={platforms} ladders={ladders} kites={kites} found={collectedRef.current} worldWidth={worldWidth} camera={camera} viewport={viewport} onReady={setCinemaReady}/>}
   <div className="v11-world ka-actors" style={{'--world-width':`${worldWidth}px`,'--camera-px':`${-camera}px`}}>
    {frame.melons.map(m=><img key={m.id} className="v11-melon" src="/images/game/watermelon.png" draggable="false" style={{left:`${(m.x-m.r)/WORLD_W*100}%`,top:`${(m.y-m.r)/WORLD_H*100}%`,width:`${m.r*2/WORLD_W*100}%`,transform:`rotate(${m.rot}rad)`}}/>)}
    {frame.player.gliding&&<div className="kc-glide" style={{left:`${(frame.player.x+36)/WORLD_W*100}%`,top:`${(frame.player.y+35)/WORLD_H*100}%`}}/>}
    <div className="ka-player-shadow" style={{left:`${(frame.player.x+36)/WORLD_W*100}%`,top:`${(frame.player.y+112)/WORLD_H*100}%`,opacity:frame.player.grounded===false?.25:.7}}/><img className={`v11-player pose-${frame.player.pose} ${frame.player.invuln>0?'ka-invulnerable':''}`} src={sprite(frame.player.pose)} draggable="false" style={{left:`${(frame.player.x+playerRef.current.w/2)/WORLD_W*100}%`,top:`${frame.player.y/WORLD_H*100}%`,height:`${playerRef.current.h/WORLD_H*100}%`,transform:`translateX(-50%) scaleX(${frame.player.dir<0?-1:1})`}}/>
   </div>
   <div className="kite15-hud"><div className="kite15-mission"><div><small>VLIEGERS</small><b>{collected} / 3</b></div><div className="kite15-kites">{goalIcons}</div></div><div className={`kite15-clock ${difficulty!=='none'&&seconds<=10?'urgent':''}`}><Timer/><div><small>{difficulty==='none'?'VRIJ SPELEN':'TIJD OVER'}</small><b>{difficulty==='none'?'∞':`${fmt(Math.floor(seconds/60))}:${fmt(seconds%60)}`}</b></div></div></div>
   {!!flash&&<div key={flash} className="kc-discovery-flash" aria-hidden="true"/>}
   {hitNote&&<div className="v11-hit">Oeps! Je gaat verder vanaf je laatste ontdekking.</div>}
   {phase==='select'&&<div className="v11-overlay"><div className="v11-panel v14-start-panel"><div className="ka-intro-kicker">HOOFDSTUK {fmt(worldIndex+1)} · {Object.keys(best).length}/10 ONTDEKT</div><small>DE VLIEGERREIS · CINEMATIC EDITION</small><h2>{KITE_WORLDS[worldIndex][0]}</h2><p>{KITE_WORLDS[worldIndex][1]} · Vind drie vliegers, klim, spring en zweef over de daken.</p><div className="v11-characters"><button className={character==='boy'?'selected':''} onClick={()=>setCharacter('boy')}><img src="/images/game/boy-idle.png" draggable="false"/><b>Aeden</b></button><button className={character==='girl'?'selected':''} onClick={()=>setCharacter('girl')}><img src="/images/game/girl-idle.png" draggable="false"/><b>Lena</b></button></div><div className="v14-difficulty"><small>KIES MOEILIJKHEID</small><button className={difficulty==='none'?'selected':''} onClick={()=>setDifficulty('none')}><span>1</span><div><b>Ontdekken</b><small>Geen tijdsdruk of watermeloenen.</small></div></button><button className={difficulty==='easy'?'selected':''} onClick={()=>setDifficulty('easy')}><span>2</span><div><b>Avontuur</b><small>90 seconden · rustige obstakels.</small></div></button><button className={difficulty==='hard'?'selected':''} onClick={()=>setDifficulty('hard')}><span>3</span><div><b>Uitdaging</b><small>60 seconden · snelle obstakels.</small></div></button></div><button className="primary-game" onClick={startRound}><Play/> Begin de reis</button></div></div>}
   {phase==='paused'&&<div className="v11-overlay"><div className="v11-panel v11-small"><small>PAUZE · {KITE_WORLDS[worldIndex][0].toUpperCase()}</small><h2>Even gestopt</h2><button className="ka-sound-toggle" aria-pressed={!muted} onClick={()=>{muteRef.current=!muteRef.current;setMuted(muteRef.current)}}><Volume2/> Geluid {muted?'uit':'aan'}</button><button className="ka-sound-toggle" aria-pressed={cinemaEnabled} onClick={()=>{setCinemaEnabled(v=>!v);setCinemaReady(false)}}>{cinemaEnabled?'3D-beeld aan':'2D-beeld aan'}{cinemaEnabled&&!cinemaReady?' · terugvalmodus':''}</button><button className="primary-game" onClick={togglePause}>Verder spelen</button></div></div>}
   {phase==='fact'&&fact&&<div className="v11-overlay"><div className="v11-panel v11-fact"><div className="ka-reward-rays" aria-hidden="true"/><div className="v11-ribbon">ONTDEKKING {collected} VAN 3</div><img className="v11-prize" src="/images/game/kite.png" draggable="false"/><small>VERHALEN UIT AFGHANISTAN</small><h2>{fact.title}</h2><p>{fact.text}</p><button className="v11-listen" onClick={()=>playFact(fact)}><Volume2/> Luister</button><button className="primary-game" onClick={continueFromFact}>Verder spelen <ChevronRight/></button></div></div>}
   {phase==='error'&&<div className="v11-overlay"><div className="v11-panel"><h2>Er ging iets mis</h2><p>{runtimeError}</p><button className="primary-game" onClick={onExit}>Terug naar Spelen</button></div></div>}
   {phase==='done'&&<div className="v11-overlay"><div className="v11-panel"><div className="v11-ribbon">{collected===3?'Missie voltooid':'Goed geprobeerd'}</div><img src={sprite('idle')} className="v11-finish-character" draggable="false"/><h2>{collected===3?'Afarin! Alle vliegers gevonden.':'Je avontuur is klaar'}</h2><div className="kite15-score">{goalIcons}</div><p>Je hebt <b>{collected}</b> {collected===1?'verhaal':'verhalen'} ontdekt.</p><div className="ka-chapters" aria-label="Ontdekte hoofdstukken">{KITE_WORLDS.map((w,i)=><span key={w[0]} className={best[i]?'complete':i===worldIndex?'current':''} title={w[0]}>{fmt(i+1)}</span>)}</div><button className="primary-game" onClick={restart}><Play/> {collected===3?'Volgend hoofdstuk':'Probeer opnieuw'}</button><button className="v11-secondary" onClick={()=>onComplete?onComplete(collectedRef.current.size):onExit()}>Terug naar Spelen</button></div></div>}
  </div>
  {phase==='playing'&&<div className="kite15-map"><div className="kite15-map-head"><span>ROUTEKAART</span><span>{KITE_WORLDS[worldIndex][0]} · {fmt(worldIndex+1)} / 10</span></div><svg viewBox="0 0 307 44" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Overzicht van je route en resterende vliegers">{platforms.map(pl=><line key={pl.id} x1={pl.x1/5} x2={pl.x2/5} y1={pl.y/16.3} y2={pl.y/16.3}/>)}{ladders.map(l=><line className="ladder" key={l.id} x1={l.x/5} x2={l.x/5} y1={l.top/16.3} y2={l.bottom/16.3}/>)}{kites.filter(x=>!collectedRef.current.has(x.id)).map(x=><circle className="goal" key={x.id} cx={x.x/5} cy={x.y/16.3} r="3"/>)}<circle className="me" cx={(frame.player.x+36)/5} cy={(frame.player.y+56)/16.3} r="3.5"/></svg></div>}
  {phase==='playing'&&<div className="v11-controls v12-controls" onContextMenu={e=>e.preventDefault()}><div className="v11-directions"><button aria-label="Links" onPointerDown={press('left')} onPointerUp={release('left')} onLostPointerCapture={release('left')} onPointerCancel={release('left')}><ChevronLeft/></button><button aria-label="Rechts" onPointerDown={press('right')} onPointerUp={release('right')} onLostPointerCapture={release('right')} onPointerCancel={release('right')}><ChevronRight/></button></div><button aria-label={frame.player.canClimb?'Klimmen':frame.player.canGlide?'Zweven':'Springen'} className={`v11-action ${frame.player.canClimb?'ready':''}`} onPointerDown={action}><span>↑</span><small>{frame.player.canClimb?'KLIM':frame.player.canGlide?'ZWEEF':'SPRING'}</small></button></div>}
 </section>,document.body)
}

function Games({app,game,go,isAdmin=false,selectedLesson,clearSelectedLesson}){
 const[type,setType]=useState(null); const level=selectedLesson?.number||game.level; const lesson=selectedLesson||CURRICULUM[level-1]||CURRICULUM[0];
 const enabled=activeMissionTypes(),totalParts=1+enabled.length,results=game.game.levelResults?.[level]||{},missions=new Set(enabled.filter(m=>results[m]?.passed===true)),adminOpen=isAdmin&&!!game.game.adminAllLevels,locked=!adminOpen&&level>game.level,wordsDone=levelWordsDone(game,level),seenCount=game.game.levelWordSeen?.[level]?.length||0,parts=(wordsDone?1:0)+missions.size,allPassed=wordsDone&&enabled.every(m=>results[m]?.passed===true);
 const choose=t=>{if(locked)return;if(t==='words'){go('words');return}if(!enabled.includes(t)&&MISSION_TYPES.includes(t))return;if(!adminOpen&&!wordsDone&&enabled.includes(t))return;if(t==='kite'&&!adminOpen){if(!allPassed||(game.game.kiteTickets||0)<=0)return;game.updateGame(g=>({...g,kiteTickets:Math.max(0,(g.kiteTickets||0)-1)}))}setType(t);game.updateGame(g=>({...g,lastGame:t}))};
 const reset=()=>setType(null);
 if(type){const done=()=>reset();return <div className={`screen focus-screen games-focus ${type==='kite'?'kite-game-active':'premium-game-focus'}`}><button className="focus-exit" onClick={reset}><ChevronLeft/> Level {level}{type!=='kite'&&<span className="premium-game-name"> · {MISSION_LABELS[type]}</span>}</button>{type!=='kite'&&<PageHead eyebrow={`LEVEL ${level} · ${lesson.difficulty}`} title={type==='sentence'?'Bouw de zin':type==='listen'?'Luisteren':type==='picture'?'Plaatjes':'Snelle ronde'} sub={`${lesson.title} · hulp en fouten verlagen je vliegerpunten.`}/>}<ChallengeErrorBoundary key={`${type}-${level}`} onReset={reset}>{type==='sentence'?<SentenceBuilder game={game} level={level} lesson={lesson} onSolved={done}/>:type==='listen'?<ListeningQuiz game={game} level={level} lesson={lesson} onSolved={done}/>:type==='picture'?<PictureQuiz game={game} level={level} lesson={lesson} onSolved={done}/>:type==='speed'?<SpeedRound game={game} level={level} lesson={lesson} onSolved={done}/>:<KiteGameErrorBoundary onReset={reset}><KiteAdventure onExit={reset} onComplete={reset}/></KiteGameErrorBoundary>}</ChallengeErrorBoundary></div>}
 const tile=(m,Icon,title,accent,reward)=>{if(!enabled.includes(m))return null;const r=results[m],done=missions.has(m),blocked=!adminOpen&&!wordsDone;const chip={picture:{bg:'#DCEBDC',ink:'#225A40'},listen:{bg:'#F4D9D6',ink:'#A64941'},sentence:{bg:'#F1E2CD',ink:'#A86B20'},speed:{bg:'#F4DFA6',ink:'#A76812'}}[m];return <button key={m} className={`game-tile-v45 game-tile-v46 ${accent} ${done?'mission-done':''}`} disabled={blocked} onClick={()=>choose(m)}><span className="game-icon-chip game-icon-chip-v56" data-mission={m} style={{'--chip-bg':chip.bg,'--chip-ink':chip.ink}}>{blocked?<Lock/>:<Icon/>}</span><div className="game-tile-copy"><b>{title}</b><em>{blocked?'Eerst woorden leren':r?.total?`${r.accuracy}% goed`:reward}</em></div>{done&&<Check className="game-done-check"/>}</button>};
 return <div className="screen games-home-safe level-hub level-hub-v45 level-hub-v46 level-hub-v52 level-hub-v54 level-hub-v55">
  <button className="focus-exit" onClick={()=>{if(selectedLesson){clearSelectedLesson?.();go('path')}else go('today')}}><X/> Sluiten</button>
  <div className="level-hero-v52">
    <PageHead eyebrow={`LEVEL ${level} VAN 50 · ${lesson.difficulty}`} title={lesson.title} sub={`${lesson.words.length} nieuwe woorden · leer ze eerst, gebruik ze daarna in de spellen.`}/>
    <div className="level-coach-v52 level-coach-v53" aria-hidden="true"><img className="level-coach-character-v53" src={COACH_IMAGES.explain} alt=""/></div>
  </div>
  <div className="level-mission-strip level-mission-strip-v52"><div><small>LEVELVOORTGANG</small><b>{parts}/{totalParts} onderdelen</b></div><div className="mission-dots">{Array.from({length:totalParts},(_,i)=><i key={i} className={i<parts?'done':''}/>)}</div></div>
  <button className={`word-intro-choice word-intro-v45 word-intro-v46 ${wordsDone?'mission-done':''}`} onClick={()=>choose('words')}>
    <span className="lesson-intro-art"><LessonPicture lesson={lesson}/></span><div><b>{lesson.words.length} nieuwe woorden</b><small>{wordsDone?`${lesson.words.length}/${lesson.words.length} woorden bekeken`:`${seenCount}/${lesson.words.length} woorden bekeken`}</small></div>{wordsDone?<Check/>:<ChevronRight/>}
  </button>
  <div className="game-picker-label game-picker-label-v46"><span>KIES EEN SPEL</span></div>
  <div className={`games-safe-grid games-grid-v45 games-grid-v46 game-count-${enabled.length}`}>
    {tile('picture',Layers3,'Plaatjes','game-accent-clay','tot 10 🪁')}
    {tile('listen',Headphones,'Luisteren','game-accent-blue','tot 15 🪁')}
    {tile('sentence',BookText,'Bouw de zin','game-accent-sand','tot 20 🪁')}
    {tile('speed',Zap,'Snelle ronde','game-accent-sage','snelle test')}
  </div>
  <button className={`kite-choice kite-choice-v45 kite-choice-v46 ${adminOpen?'kite-admin-open':((!allPassed||(game.game.kiteTickets||0)<=0)?'kite-locked':'')}`} disabled={!adminOpen&&(!allPassed||(game.game.kiteTickets||0)<=0)} onClick={()=>choose('kite')}><span>{adminOpen?<ShieldCheck/>:(game.game.kiteTickets||0)>0&&allPassed?<Sparkles/>:<Lock/>}</span><div><b>Vlieger Avontuur</b><small>{adminOpen?'Admin testmodus · altijd speelbaar':allPassed&&(game.game.kiteTickets||0)>0?`${game.game.kiteTickets} verdiend · speel nu`:`Voltooi ${enabled.length===1?'het actieve spel':`de ${enabled.length} actieve spellen`} met 80%+`}</small></div><ChevronRight/></button>
  <div className="level-hub-summary level-hub-summary-v52 level-hub-summary-v53">
    <section className="level-summary-card-v53">
      <div className="level-summary-main-v53">
        <span className="level-summary-icon-v53"><Trophy/></span>
        <div className="level-summary-level-v53"><small>LEVEL</small><b>{level}/50</b></div>
        <div className="level-summary-vp-v53"><b><img className="vp-kite-icon" src="/images/game/kite.png" alt=""/>{game.xp}</b><div className="level-summary-track-v53"><i style={{width:`${totalParts?parts/totalParts*100:0}%`}}/></div></div>
        <small className="level-summary-parts-v53">{parts}/{totalParts} onderdelen<br/>in level {level}</small>
      </div>
      <div className="level-summary-divider-v53"/>
      <div className="level-summary-kites-v53"><span><Sparkles/></span><div><small>VLIEGERS</small><b>{game.kiteTickets||0}</b></div></div>
    </section>
  </div>
 </div>
}
class ChallengeErrorBoundary extends React.Component{
 constructor(props){super(props);this.state={error:null}}
 static getDerivedStateFromError(error){return{error}}
 componentDidCatch(error,info){console.error('GAME_CHALLENGE_RENDER_ERROR',error,info)}
 render(){
  if(this.state.error){return <div className="challenge-error-card"><small>DIT SPEL KON NIET OPENEN</small><h2>Er ging iets mis</h2><p>{String(this.state.error?.message||this.state.error||'Onbekende fout')}</p><button className="primary-game" onClick={this.props.onReset}>Terug naar Spellen</button></div>}
  return this.props.children
 }
}

function Words({app,game,go,selectedLesson,clearSelectedLesson}){
 const[libraryFilter,setLibraryFilter]=useState(null),[query,setQuery]=useState(''),[idx,setIdx]=useState(0),[revealed,setRevealed]=useState(false),[dragX,setDragX]=useState(0),[dragging,setDragging]=useState(false),start=useRef(null),[exit,setExit]=useState(null),[levelFinished,setLevelFinished]=useState(false);
 const isLevel=!!selectedLesson,level=selectedLesson?.number||null,levelIds=useMemo(()=>new Set((selectedLesson?.words||[]).map(x=>Number(x.id))),[selectedLesson]);
 const completedLevels=new Set(game.game.completedLevels||[]),seenMap=game.game.levelWordSeen||{};
 const discoveredIds=useMemo(()=>{const ids=new Set((app.progress.known||[]).map(Number));completedLevels.forEach(n=>(CURRICULUM[n-1]?.words||[]).forEach(w=>ids.add(Number(w.id))));Object.values(seenMap).flat().forEach(id=>ids.add(Number(id)));return ids},[app.progress.known,game.game.completedLevels,game.game.levelWordSeen]);
 const discovered=vocab.filter(v=>discoveredIds.has(Number(v.id)));
 const cats=useMemo(()=>{const map={};discovered.forEach(w=>{const c=labelFor(w.category)||'Overig';map[c]=(map[c]||0)+1});return Object.entries(map).sort((a,b)=>b[1]-a[1])},[discovered.length,game.game.levelWordSeen,app.progress.known]);
 const source=useMemo(()=>{if(isLevel)return vocab.filter(v=>levelIds.has(Number(v.id)));if(libraryFilter==='review'){const reviewIds=new Set(reviewItems(game,100).map(([k])=>Number(k.split(':').pop())));return discovered.filter(v=>reviewIds.has(Number(v.id)))}if(libraryFilter==='mastered')return discovered.filter(v=>game.game.practice?.[`word:${v.id}`]?.mastered);if(libraryFilter&&libraryFilter!=='all')return discovered.filter(v=>labelFor(v.category)===libraryFilter);return discovered},[isLevel,selectedLesson,libraryFilter,discovered.length,game.game.practice]);
 const filtered=useMemo(()=>source.filter(v=>!query||`${v.dutch} ${v.spoken} ${v.latin}`.toLowerCase().includes(query.toLowerCase())),[source,query]);
 const w=filtered[idx%Math.max(1,filtered.length)]||source[0]||vocab[0],nextW=filtered[(idx+1)%Math.max(1,filtered.length)]||w;
 useEffect(()=>{setIdx(0);setRevealed(false);setLevelFinished(false)},[selectedLesson?.number,libraryFilter]);
 const requiredIds=(selectedLesson?.words||[]).map(x=>Number(x.id));
 const finish=right=>{if(exit||!filtered.length)return;app.update(p=>{const set=new Set(p.known||[]);right?set.add(w.id):set.delete(w.id);return{...p,known:[...set]}});practice(game,`word:${w.id}`,right);if(isLevel)markLevelWordSeen(game,level,w.id,requiredIds);setExit(right?'right':'left');setDragX((right?1:-1)*Math.max(window.innerWidth*1.35,700));setTimeout(()=>{if(isLevel){const before=new Set(game.game.levelWordSeen?.[level]||[]);before.add(Number(w.id));const nowDone=requiredIds.length>0&&requiredIds.every(id=>before.has(id));if(nowDone){setLevelFinished(true);setExit(null);setDragX(0);setRevealed(false);return}}const n=(idx+1)%filtered.length;setIdx(n);if(!isLevel)remember(game,'words',n);setRevealed(false);setDragging(false);setDragX(0);setExit(null)},300)};
 const cardStyle={transform:`translateX(${dragX}px) rotate(${dragX/24}deg)`,opacity:exit?.12:1,transition:dragging?'none':'transform .30s cubic-bezier(.2,.8,.2,1), opacity .25s ease'};
 const revealProgress=Math.min(1,Math.max(0,(Math.abs(dragX)-10)/105));
 const underStyle={opacity:revealProgress,transform:`translateY(${9-revealProgress*9}px) scale(${.972+revealProgress*.028})`,transition:dragging?'none':'opacity .18s ease, transform .22s ease'};
 const cardContent=(word,showTranslation=false)=><><div className="card-top"><span>{labelFor(word.category)}</span></div><WordIllustration word={word}/><div className="word-copy"><small>NEDERLANDS</small><h2>{word.dutch}</h2><div className="translation-reserved">{showTranslation?<><small>ZO ZEG JE HET</small><h3>{word.spoken||word.latin}</h3><button className="sound-btn" onClick={e=>{e.stopPropagation();speak(word.spoken||word.latin,.88,'word',word.id)}}><Volume2/> Luister</button></>:<div className="reveal-hint"><Eye/> Tik voor vertaling</div>}</div></div></>;
 if(!isLevel&&!libraryFilter)return <div className="screen words-library"><PageHead eyebrow="JOUW WOORDEN" title="Woorden" sub="Hier herhaal je woorden die je al in het leerpad hebt ontdekt." badge={<>{discovered.length} / 1000</>}/><div className="words-library-hero"><div><small>ONTDEKT</small><b>{discovered.length}</b><span>woorden</span></div><div className="words-library-progress"><i style={{width:`${Math.min(100,discovered.length/10)}%`}}/></div><p>Nieuwe woorden leer je per level. Hier kun je ze daarna vrij herhalen.</p></div><div className="word-library-actions"><button onClick={()=>setLibraryFilter('review')}><Brain/><b>Nog oefenen</b><small>Moeilijke en bijna vergeten woorden</small></button><button onClick={()=>setLibraryFilter('mastered')}><Check/><b>Beheerst</b><small>Woorden die meerdere keren goed gingen</small></button><button onClick={()=>setLibraryFilter('all')}><Layers3/><b>Alle ontdekte woorden</b><small>{discovered.length} beschikbaar</small></button></div><SectionTitle title="Categorieën"/><div className="word-category-grid">{cats.map(([c,n])=><button key={c} onClick={()=>setLibraryFilter(c)}><div className="category-copy"><b>{c}</b><small>{n} {n===1?'woord':'woorden'}</small></div><CategoryPicture label={c}/></button>)}</div></div>;
 if(levelFinished)return <div className="screen focus-screen words-focus level-words-finished"><PageHead eyebrow={`LEVEL ${level} · NIEUWE WOORDEN`} title="Alle woorden bekeken" sub="Je hebt de woorden van dit level gezien. Nu ga je ze herkennen, horen en gebruiken." badge={<Check/>}/><div className="word-finish-card"><span className="lesson-finish-art"><LessonPicture lesson={selectedLesson}/></span><h2>{selectedLesson.title}</h2><b>{requiredIds.length}/{requiredIds.length} woorden</b><p>Hier kreeg je bewust geen VP voor. De vier spellen hierna bepalen hoe goed je de woorden beheerst.</p><button className="primary-game" onClick={()=>go('games')}>Ga verder met de spellen <ChevronRight/></button></div></div>;
 return <div className="screen focus-screen words-focus"><button className="focus-exit" onClick={()=>{if(isLevel)go('games');else if(libraryFilter)setLibraryFilter(null);else go('today')}}><X/> {isLevel?'Level':'Sluiten'}</button><PageHead eyebrow={isLevel?`LEVEL ${level} · NIEUWE WOORDEN`:'WOORDEN HERHALEN'} title={isLevel?selectedLesson.title:'Woorden'} sub={isLevel?'Bekijk alle woorden van dit level. Swipe links of rechts; beide tellen als bekeken en geven geen VP.':'Herhaal alleen woorden die je al hebt ontdekt.'} badge={<>{idx+1} / {filtered.length}</>}/>{!isLevel&&<div className="word-toolbar"><label><Search/><input value={query} onChange={e=>{setQuery(e.target.value);setIdx(0);setRevealed(false)}} placeholder="Zoek Nederlands of fonetisch…"/></label></div>}{isLevel&&<div className="level-word-progress"><span>{game.game.levelWordSeen?.[level]?.length||0}/{requiredIds.length} bekeken</span><i><b style={{width:`${Math.min(100,((game.game.levelWordSeen?.[level]?.length||0)/Math.max(1,requiredIds.length))*100)}%`}}/></i></div>}<div className={`swipe-stage ${exit?'card-is-exiting':''}`}><article className="premium-flashcard swipe-card swipe-card-under" style={underStyle} aria-hidden="true">{cardContent(nextW,false)}</article><article key={`${w.id}-${idx}`} className="premium-flashcard swipe-card swipe-card-top" style={cardStyle} onPointerDown={e=>{if(exit)return;start.current=e.clientX;setDragging(true)}} onPointerMove={e=>{if(start.current!==null&&!exit)setDragX(Math.max(-240,Math.min(240,e.clientX-start.current)))}} onPointerUp={()=>{setDragging(false);start.current=null;if(Math.abs(dragX)>85)finish(dragX>0);else setDragX(0)}} onPointerCancel={()=>{setDragging(false);start.current=null;setDragX(0)}} onClick={()=>Math.abs(dragX)<8&&!exit&&setRevealed(r=>!r)}><div className={`swipe-stamp learn ${dragX<-25?'show':''}`}>NOG OEFENEN</div><div className={`swipe-stamp know ${dragX>25?'show':''}`}>KEN IK</div>{cardContent(w,revealed)}</article></div><div className="card-nav swipe-actions-row"><button className="swipe-action practice-again" onClick={()=>finish(false)}><ChevronLeft/><span>Nog oefenen</span></button><button className="swipe-action know-it" onClick={()=>finish(true)}><span>Ken ik</span><ChevronRight/></button></div></div>
}
function WordIllustration({word}){const n=Number(word?.id),file=Number.isFinite(n)&&n>=1?String(n).padStart(3,'0'):null,[failed,setFailed]=useState(false);useEffect(()=>setFailed(false),[n]);if(file&&!failed){const url=`/images/words/${file}.png`;return <div className="word-illustration word-illustration-image"><img src={url} alt={word?.dutch||''} draggable="false" onError={()=>setFailed(true)}/></div>}return <div className="word-illustration word-illustration-fallback"><span>{iconFor(word?.category)}</span></div>}
function ReviewPractice({game,go}){const items=reviewItems(game,30),ids=items.map(([k])=>Number(k.split(':').pop())).filter(Number.isFinite),pool=[...new Map(ids.map(id=>[id,vocab.find(w=>Number(w.id)===id)]).filter(x=>x[1])).values()],data=pool.length?pool:vocab.filter(w=>!game.game.practice?.[`word:${w.id}`]?.mastered).slice(0,20),[idx,setIdx]=useState(0),[show,setShow]=useState(false),w=data[idx];if(!w)return <div className="screen"><PageHead eyebrow="HERHALEN" title="Alles is bijgewerkt"/><button className="primary-game" onClick={()=>go('today')}>Terug</button></div>;const grade=ok=>{practice(game,`word:${w.id}`,ok);setShow(false);setIdx(i=>i+1>=data.length?0:i+1)};return <div className="screen review-screen"><button className="focus-exit" onClick={()=>go('today')}><X/> Sluiten</button><PageHead eyebrow="SLIM HERHALEN" title="Nog oefenen" sub="De app kiest automatisch wat je bijna vergeet." badge={<>{idx+1}/{data.length}</>}/><section className="review-smart-card"><small>{labelFor(w.category)}</small><h2>{w.dutch}</h2><WordIllustration word={w}/>{show?<><p className="review-answer">{w.spoken||w.latin}</p><button onClick={()=>speak(w.spoken||w.latin,.8)}><Volume2/> Luister</button></>:<button onClick={()=>setShow(true)}><Eye/> Toon antwoord</button>}<div className="review-grade"><button disabled={!show} onClick={()=>grade(false)}>Nog oefenen</button><button disabled={!show} onClick={()=>grade(true)}>Wist ik</button></div></section></div>}
function Sentences(){const[q,setQ]=useState('');const data=sentences.filter(s=>!q||`${s.dutch} ${s.spoken}`.toLowerCase().includes(q.toLowerCase()));return <div className="screen"><PageHead eyebrow="400+ ZINNEN" title="Zinnen" sub="Leer complete zinnen."/><div className="word-toolbar"><label><Search/><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Zoek in zinnen…"/></label></div><Coach compact placement="section" type="tip" text="Tip: leer zinnen als één geheel. Zo klinkt je Afghaans sneller natuurlijk."/><div className="sentence-list">{data.slice(0,80).map((s,i)=><article className="sentence-card" key={s.id}><div className="sentence-num">{String(i+1).padStart(2,'0')}</div><div className="sentence-copy"><h3>{s.dutch}</h3><p>{s.spoken||s.latin}</p></div><button onClick={()=>speak(s.spoken||s.latin,.82)}><Volume2/></button></article>)}</div></div>}
function Grammar(){return <div className="screen"><PageHead eyebrow="PRAKTISCH" title="Grammatica" sub="Spreken vóór regels uit het hoofd leren."/><Coach compact placement="section" type="explain" text="Ik help je met de logica achter de taal. Geen lange regels — vooral voorbeelden die je meteen kunt gebruiken."/><div className="grammar-hero"><div className="grammar-mark">Aa</div><div><h2>Leer de logica door te spreken</h2><p>Korte patronen en voorbeelden uit je eigen woordenlijst.</p></div></div></div>}

function SpeakPractice(){
 const pool=useMemo(()=>sentences.filter(x=>x.spoken&&x.dutch).slice(0,120),[]);
 const [idx,setIdx]=useState(0),[mode,setMode]=useState('repeat'),[listening,setListening]=useState(false),[heard,setHeard]=useState(''),[score,setScore]=useState(null),[revealed,setRevealed]=useState(false);
 const s=pool[idx]||sentences[0], next=pool[(idx+1)%Math.max(1,pool.length)]||s;
 const reset=()=>{setHeard('');setScore(null);setRevealed(false);setListening(false)};
 const move=dir=>{setIdx(i=>(i+dir+pool.length)%pool.length);reset()};
 const normalize=t=>(t||'').toLowerCase().replace(/[^a-zA-ZÀ-ž\s]/g,' ').split(/\s+/).filter(Boolean);
 const record=(target=s.spoken)=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){setHeard('Spraakherkenning is op dit apparaat niet beschikbaar. Zeg de zin hardop en vergelijk hem daarna met Farangis.');setScore(null);return}const r=new SR();r.lang='fa-AF';r.interimResults=false;r.maxAlternatives=1;setListening(true);setHeard('');setScore(null);r.onresult=e=>{const t=e.results?.[0]?.[0]?.transcript||'';setHeard(t);const a=normalize(target),b=normalize(t);const match=a.filter(x=>b.some(y=>y===x||y.includes(x.slice(0,Math.max(2,x.length-1)))||x.includes(y.slice(0,Math.max(2,y.length-1))))).length;setScore(Math.min(100,Math.round(match/Math.max(1,a.length)*100)))};r.onerror=()=>{setHeard('Ik kon je stem niet goed verstaan. Probeer het rustig nog eens.');setScore(null)};r.onend=()=>setListening(false);r.start()};
 const feedback=score===null?'':score>=80?'Heel goed — dit klonk dicht bij het voorbeeld.':score>=55?'Goed op weg. Luister nog eens naar ritme en klank.':'Luister nog één keer en probeer daarna opnieuw.';
 return <div className="screen speak-screen speak-v3"><PageHead eyebrow="LUISTER & SPREEK" title="Uitspraak" sub="Van nadoen naar zelfstandig spreken." badge={<>{idx+1} / {pool.length}</>}/><div className="pronunciation-modes" role="tablist" aria-label="Uitspraak oefening"><button className={mode==='repeat'?'active':''} onClick={()=>{setMode('repeat');reset()}}><Headphones/><span>Luister & herhaal</span></button><button className={mode==='speak'?'active':''} onClick={()=>{setMode('speak');reset()}}><Mic/><span>Zeg het zelf</span></button><button className={mode==='dialogue'?'active':''} onClick={()=>{setMode('dialogue');reset()}}><MessageCircle/><span>Gesprek</span></button></div>
 {mode==='repeat'&&<section className="speak-practice-card pronunciation-card repeat-mode"><Coach hero placement="speak" type="listen" text="Luister eerst goed. Daarna doen we hem samen."/><div className="sound-orbit"><button onClick={()=>speak(s.spoken,.72)} aria-label="Luister naar de zin"><Volume2/></button></div><span className="pronunciation-label">LUISTER EN SPREEK NA</span><h2>{s.spoken}</h2><p className="pronunciation-meaning">{s.dutch}</p><button className="record-main" onClick={()=>speak(s.spoken,.72)}><Headphones/> Luister opnieuw</button><div className="speak-actions"><button onClick={()=>move(-1)} aria-label="Vorige"><ChevronLeft/></button><button onClick={()=>move(1)}>Volgende <ChevronRight/></button></div></section>}
 {mode==='speak'&&<section className="speak-practice-card pronunciation-card self-mode"><Coach hero placement="speak" type="think" text="Kijk alleen naar het Nederlands. Zeg de Afghaanse zin eerst zelf hardop."/><span className="pronunciation-label">ZEG DIT IN HET AFGHAANS</span><h2 className="self-dutch">{s.dutch}</h2><div className="self-speech-actions"><button className={`record-main ${listening?'recording':''}`} onClick={()=>record(s.spoken)}><Mic/>{listening?'Ik luister…':'Spreek nu'}</button><button className="reveal-answer" onClick={()=>setRevealed(true)}><Eye/> Toon antwoord</button></div>{heard&&<div className="pronunciation-feedback"><small>IK HOORDE</small><b>{heard}</b>{score!==null&&<><span className={score>=80?'good':score>=55?'almost':'retry'}>{score}% overeenkomst</span><p>{feedback}</p></>}</div>}{revealed&&<div className="pronunciation-solution"><small>ZO ZEG JE HET</small><h3>{s.spoken}</h3><button onClick={()=>speak(s.spoken,.72)}><Volume2/> Luister naar Farangis</button></div>}<div className="speak-actions"><button onClick={()=>move(-1)}><ChevronLeft/></button><button onClick={()=>move(1)}>Volgende <ChevronRight/></button></div></section>}
 {mode==='dialogue'&&<section className="speak-practice-card pronunciation-card dialogue-mode"><Coach hero placement="speak" type="welcome" text="We oefenen een korte gespreksronde. Luister naar mij en antwoord daarna zelf hardop."/><div className="dialogue-bubble farangis-turn"><small>FARANGIS</small><div><b>{s.spoken}</b><span>{s.dutch}</span></div><button onClick={()=>speak(s.spoken,.78)}><Volume2/></button></div><div className="dialogue-bubble learner-turn"><small>JIJ</small><div>{revealed?<><b>{next.spoken}</b><span>{next.dutch}</span></>:<><b>{next.dutch}</b><span>Zeg deze reactie in het Afghaans.</span></>}</div>{revealed?<button onClick={()=>speak(next.spoken,.76)}><Volume2/></button>:<button className="dialogue-mic" onClick={()=>record(next.spoken)}><Mic/></button>}</div>{heard&&<div className="pronunciation-feedback compact-feedback"><small>IK HOORDE</small><b>{heard}</b>{score!==null&&<span className={score>=80?'good':score>=55?'almost':'retry'}>{score}% overeenkomst</span>}</div>}<div className="dialogue-actions"><button className="reveal-answer" onClick={()=>setRevealed(true)}><Eye/> Voorbeeldantwoord</button><button className="primary-game" onClick={()=>move(2)}>Volgende ronde <ChevronRight/></button></div><p className="dialogue-note">De gespreksronde gebruikt je gevalideerde zinnen als spreektraining. Er worden geen nieuwe vertalingen bedacht.</p></section>}
 </div>
}
function StatCard({icon,value,label}){return <div className="stat-card"><span>{icon}</span><b>{value}</b><small>{label}</small></div>}
function Profile({app,game,contentStatus,refreshContent,profile,go,onLogout}){return <div className="screen"><PageHead eyebrow="JOUW VOORTGANG" title="Profiel"/><div className="profile-hero"><div className="big-avatar">{(profile?.display_name||"A")[0]}</div><div><h2>{profile?.display_name||"Leerling"}</h2><p>{profile?.role==="admin"?"Administrator":"Afghan Fluent learner"}</p><span><Flame/> {app.progress.streak||1} dagen streak</span></div></div><GameSummary game={game}/><div className="profile-stats"><StatCard icon={<Layers3/>} value={app.knownIds.size} label="Woorden beheerst"/><StatCard icon={<img className="vp-kite-icon stat-kite" src="/images/game/kite.png" alt=""/>} value={game.xp} label="VP"/><StatCard icon={<MessageCircle/>} value={contentStatus?.sentenceCount||sentences.length} label="Zinnen"/><StatCard icon={<Star/>} value={masteryCount(game)} label="Langdurig beheerst"/></div><SectionTitle title="Leerinstellingen"/>{profile?.role==="admin"&&<div className="settings-card admin-entry" onClick={()=>go("admin")}><div><div className="setting-icon"><ShieldCheck/></div><div><b>Gebruikersbeheer</b><span>Accounts aanmaken en voortgang beheren.</span></div></div><ChevronRight/></div>}{profile?.role==="admin"&&<div className="settings-card admin-level-toggle"><div><div className="setting-icon"><Lock/></div><div><b>Alle levels testen</b><span>Alleen voor admin. Zet tijdelijk level 1 t/m 50 open.</span></div></div><div className="segmented admin-toggle"><button className={!game.game.adminAllLevels?'active':''} onClick={()=>game.updateGame(g=>({...g,adminAllLevels:false}))}>Uit</button><button className={game.game.adminAllLevels?'active':''} onClick={()=>game.updateGame(g=>({...g,adminAllLevels:true}))}>Aan</button></div></div>}<div className="settings-card"><div><div className="setting-icon"><RefreshCw/></div><div><b>OneDrive Excel</b><span>{contentStatus?.vocabularyCount||vocab.length} woorden · {contentStatus?.sentenceCount||sentences.length} zinnen</span></div></div><button className="sync-now" onClick={refreshContent}>Nu synchroniseren</button></div><div className="sync-note"><ShieldCheck/> OneDrive blijft de masterbron voor je woorden en zinnen.</div><button className="logout-button" onClick={onLogout}>Uitloggen</button></div>}
function BottomNav({tab,go}){const x=[['today',Home,'Vandaag'],['path',BookOpen,'Leerpad'],['words',Layers3,'Woorden'],['sentences',MessageCircle,'Zinnen'],['profile',UserRound,'Profiel']];return <nav className="bottom-nav">{x.map(([id,I,l])=><button key={id} className={tab===id?'active':''} onClick={()=>go(id)}><I/><span>{l}</span></button>)}</nav>}
class AppCrashBoundary extends React.Component{constructor(props){super(props);this.state={error:null}}static getDerivedStateFromError(error){return{error}}componentDidCatch(error,info){console.error('APP_RENDER_ERROR',error,info)}render(){if(this.state.error)return <div className="app-crash-screen"><div><small>AFGHAN FLUENT</small><h1>De app kon niet starten</h1><p>{String(this.state.error?.message||this.state.error)}</p><button onClick={()=>location.reload()}>Opnieuw laden</button></div></div>;return this.props.children}}
const kiteDemo=new URLSearchParams(location.search).get('kite-preview')==='1';
createRoot(document.getElementById('root')).render(<AppCrashBoundary>{kiteDemo?<KiteGameErrorBoundary onReset={()=>location.href='/'}><KiteAdventure onExit={()=>location.href='/'} onComplete={()=>location.href='/'}/></KiteGameErrorBoundary>:<App/>}</AppCrashBoundary>);
