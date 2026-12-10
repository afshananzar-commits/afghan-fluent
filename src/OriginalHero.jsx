import React from 'react';

// Original, hand-illustrated game characters. The source PNGs are kept intact.
// Crop transparent padding uniformly; the climbing view additionally hides the
// painted scenery so the character can climb the actual game ladder.
const CLIMB={
 boy:{view:'0 43 255 477',anchor:'.86',path:'M0 0H182V92L192 112 209 108 220 102 232 101 241 106 244 112 238 120 231 127 220 132 212 144 205 156 199 168 192 181 190 194 210 197 221 193 232 195 241 194 247 198 249 207 246 217 238 226 222 229 214 240 207 251 197 259 186 267 187 282 200 300 205 318 202 343 194 365 188 384 195 396 200 410 197 422 184 430 170 434 153 438 137 431 125 441 117 458 110 477 109 491 101 503 84 508 66 503 48 520H0Z'},
 girl:{view:'0 43 278 477',anchor:'.87',path:'M0 0H208V78L220 85 235 77 247 69 259 69 267 74 271 80 267 89 260 104 253 118 244 132 234 147 224 160 215 174 205 191 197 208 188 225 185 244 187 263 206 268 226 281 236 298 238 321 232 348 221 370 221 384 230 397 231 410 216 423 195 430 175 428 158 420 150 435 144 454 139 472 138 489 128 502 116 511 96 517 75 512 54 520H0Z'}
};
export function OriginalHero({character,player,worldWidth,worldHeight=717}){
 const pose=['idle','run','jump','climb'].includes(player.pose)?player.pose:'idle';
 const char=character==='girl'?'girl':'boy',climb=pose==='climb',source='/images/game/'+char+'-'+pose+'.png';
 const shape=CLIMB[char],motion=Number.isFinite(player.motion)?player.motion:0;
 const sway=climb?Math.sin(motion*Math.PI*2)*1.5:pose==='run'?Math.sin(motion*Math.PI*2)*1.1:0;
 const pitch=climb?Math.sin(motion*Math.PI*2)*1.1:pose==='run'?Math.sin(motion*Math.PI*2)*2:0;
 const dir=climb?1:player.dir<0?-1:1,view=climb?shape.view:'0 42 360 478';
 const id='original-hero-clip-'+char;
 return <div className={'ko-hero '+(climb?'ko-climbing':'ko-'+pose)+(player.invuln>0?' ko-invulnerable':'')} style={{left:(player.x+36)/worldWidth*100+'%',top:player.y/worldHeight*100+'%',height:112/worldHeight*100+'%',aspectRatio:climb?(char==='girl'?'278 / 477':'255 / 477'):'360 / 478',transform:'translateX(-'+(climb?Number(shape.anchor)*100:50)+'%)', '--ko-dir':dir,'--ko-sway':sway+'px','--ko-pitch':pitch+'deg'}} aria-hidden="true">
 <svg viewBox={view} className="ko-hero-art" overflow="visible" preserveAspectRatio="xMidYMax meet">
 {climb&&<defs><clipPath id={id} clipPathUnits="userSpaceOnUse"><path d={shape.path}/></clipPath></defs>}
 <image href={source} x="0" y="0" width="360" height="520" clipPath={climb?'url(#'+id+')':undefined}/>
 </svg></div>
}
