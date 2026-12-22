'use strict';
// Stable image IDs. Only these individual studies have paired Czech examples.
// Keep the radiograph available even when the rotating feed is offline.
const wristFilm={
 id:'d57eeb03686cebb66135',mode:'RTG',base:'media/',focus:0,
 images:[['d57eeb03686cebb66135-0.jpg','AP']],overlay:'d57eeb03686cebb66135-m.jpg',
 history:['','Úraz zápěstí.'],credit:'Nagy et al. · GRAZPEDWRI-DX v2 · d57eeb03686cebb66135 · CC BY 4.0 · převod do JPEG, zakrytí textu a doplnění rámečků',
 origin:'https://doi.org/10.6084/m9.figshare.14825193.v2',license:'https://creativecommons.org/licenses/by/4.0/'
};
const writingExamples=[
 ['5ba593c873cb2ae9e618','Mozek','Axiální řez',
 'V mozkovém parenchymu je patrné hyperdenzní ložisko krvácení. Hyperdenzní obsah vyplňuje i části obou postranních komor.',
 'Intracerebrální krvácení s propagací do komorového systému.','Odliš krvácení v parenchymu od krve v komorách.'],
 ['4cbbcf805291db949e4f','Hrudník','PA a bočná projekce',
 'Plicní pole bez zjevného ložiskového zastření. Srdeční stín nezvětšen. Kostofrenické úhly volné. Bez patrného pneumotoraxu.',
 'Bez patrných akutních změn na snímcích hrudníku.','Zkontroluj obě projekce včetně prostoru za srdcem.'],
 ['4a5163c6fd55f92f06d3','Břicho','Axiální řez',
 'Před tělem obratle je rozšířená břišní aorta. Kontrastem naplněné lumen je excentrické, podél stěny vaku je méně denzní nástěnný trombus.',
 'Aneuryzma břišní aorty s nástěnným trombem.','Rozliš průtočné lumen a celý vak. Bez kalibrace neuváděj průměr v milimetrech.'],
 ['905afdb0bd4f77ec0721','Hrudník','Čelní projekce',
 'Vpravo je patrná linie viscerální pleury. Periferně od ní chybí plicní cévní kresba. Pravá plíce je výrazně retrahovaná k hilu.',
 'Rozsáhlý pravostranný pneumotorax.','Uveď stranu, rozsah a přítomnost pleurální linie.'],
 ['ef3c8ec2bac0ad3caba7','Hrudník','Pět axiálních řezů',
 'V horní části pravého hemitoraxu je objemná zaoblená měkkotkáňová masa přiléhající dorzálně k hrudní stěně.',
 'Objemná expanze v horní části pravé plíce, suspektní z malignity.','V datasetu jde o karcinom plic. Z výřezu nelze stanovit stadium ani histologický typ.'],
 [wristFilm.id,'Zápěstí','AP projekce',
 'Na distálním radiu je patrná příčná změna kostní struktury s nepravidelností kortikalis. V distální ulně je patrná příčná projasněná linie.',
 'Známky zlomenin distálního radia a ulny.','Rámečky označují dvě oblasti zlomenin dle zdrojových anotací. Jedna projekce nestačí k úplnému posouzení dislokace.'],
 ['34d622d49e5eed600fc6','Mozek','Tři roviny',
 'Podél falx cerebri je v několika rovinách patrná hyperdenzní extraaxiální kolekce.',
 'Parafalcinní subdurální hematom.','Zdroj uvádí současně oboustranné subarachnoidální krvácení. V tomto zmenšeném výběru je jeho posouzení omezené.'],
 ['7c39295a1ddc4f5fa0b5','Hrudník','Snímek vestoje',
 'Mezi pravou brániční klenbou a stínem jater je patrné srpkovité projasnění odpovídající volnému plynu.',
 'Pneumoperitoneum.','Popiš polohu plynu. Zdroj úniku nelze ze snímku určit.'],
 ['b52ecc6becc532ca218c','Břicho','Axiální řez',
 'V pravém podbřišku je v okolí apendixu patrné zvýšení denzity tuku s pruhovitými změnami.',
 'Obraz svědčí pro akutní apendicitidu.','Průběh apendixu a případné komplikace vyžadují posouzení celé série.'],
 ['719ca6ea43e94bf1cf75','Břicho','Levá bočná poloha',
 'Výrazně plynem dilatovaná klička tračníku s přiloženými vnitřními stěnami vytváří obraz kávového zrna.',
 'Nález suspektní z volvulu sigmatu.','Srovnej tvar dilatované kličky s průběhem jejích přiložených stěn.'],
 ['41a3addb7b55bcae24d5','Mozek','Dva srovnávací obrazy',
 'Na obraze vlevo jsou oproti pravému referenčnímu obrazu výrazně rozšířené postranní komory včetně okcipitálních rohů.',
 'Dilatace komorového systému odpovídající hydrocefalu.','Vpravo je příklad normálního mozku. Nejde o doložený časový vývoj u téhož pacienta.'],
 ['c6f7b9a1a595149ec7ce','Hrudník','Pět axiálních řezů',
 'Dorzálně v pravé plíci je patrné nepravidelné měkkotkáňové ložisko v kontaktu s pleurou.',
 'Suspektní nádorová léze pravé plíce dorzálně.','Zdrojová maska vyznačuje karcinom plic. Samotný kontakt s pleurou nedokládá prorůstání.']
];
const writingDrafts=new Map();
function writingDeck(){
 return writingExamples.map(([id,area,tech,finding,conclusion,note])=>({
  film:id===wristFilm.id?wristFilm:byId.get(id),area,tech,finding,conclusion,note
 })).filter(x=>x.film);
}
function writingArea(template){
 const area={head:'Mozek',sdh:'Mozek',chest:'Hrudník',abd:'Břicho',pa:'Hrudník',ap:'Hrudník',fluid:'Hrudník',wrist:'Zápěstí',radius:'Zápěstí'}[template];
 return area;
}
function startWriting(template=''){
 const deck=writingDeck(),area=writingArea(template);
 const mode=reportLibrary.find(t=>t[0]===template)?.[1];
 const candidates=deck.filter(x=>!template||(x.area===area&&x.film.mode===mode));
 const pool=candidates.length?candidates:deck;
 const unseen=pool.filter(x=>!writingDrafts.get(x.film.id)?.seen);
 const options=unseen.length?unseen:pool;
 const pick=options[Math.floor(Math.random()*options.length)];
 show('dictation',deck.indexOf(pick));
}
function dictation(index=0){
 const deck=writingDeck();
 if(!deck.length){main.innerHTML='<p>Chybí obrazová data.</p>';return}
 const {film:f,area,tech,finding,conclusion,note}=deck[index]||deck[0];
 const draft=writingDrafts.get(f.id)||{finding:'',conclusion:'',seen:false};
 writingDrafts.set(f.id,draft);
 main.innerHTML=`<section id="dictate">
 <div class="row"><button id="leaveWriting">‹ Studium</button><select id="filmChoice" aria-label="Cvičný případ">${deck.map(({film,area},i)=>'<option value="'+i+'">'+(i+1)+' / '+deck.length+' · '+film.mode+' '+area+(writingDrafts.get(film.id)?.seen?' ✓':'')+'</option>').join('')}</select></div>
 <div class="workbench"><div><h2>${f.mode} · ${area}</h2><p>${esc(f.history[1])}</p>
 ${frame}<div class="row"><small>${tech}</small>${f.soft?.length?'<button id="windowSwitch">Měkké tkáně</button>':''}</div></div>
 <div><h2 id="writingTitle">Tvůj popis</h2><p class="sub">Popiš jen zobrazený rozsah. Text zůstane v této kartě do obnovení stránky. Nevkládej osobní údaje.</p>
 <form><label>Nález<textarea id="ownFinding" rows="5" required placeholder="Co vidíš a kde?"></textarea></label>
 <label>Závěr<textarea id="ownConclusion" rows="2" required placeholder="Jak nález interpretuješ?"></textarea></label>
 <button class="primary" id="compare">Porovnat se vzorem</button></form>
 <div id="comparison"></div></div></div></section>`;
 $('leaveWriting').onclick=()=>show('learn');
 $('filmChoice').value=index;
 $('filmChoice').onchange=e=>show('dictation',+e.target.value);
 let marked=false,soft=false;
 const view=viewer(f.images.length,f.focus,n=>[f.base+(marked&&n===f.focus?f.overlay:soft?f.soft[n]:f.images[n][0]),f.images.length===1?'1 / 1':f.images[n][1]]);
 if($('windowSwitch'))$('windowSwitch').onclick=()=>{
  soft=!soft;marked=false;$('windowSwitch').textContent=soft?'Plicní okno':'Měkké tkáně';
  if($('markFilm'))$('markFilm').textContent='Ukázat oblast';view.refresh()
 };
 const form=main.querySelector('form');
 for(const [field,key] of [[$('ownFinding'),'finding'],[$('ownConclusion'),'conclusion']]){
  field.value=draft[key];field.oninput=()=>{draft[key]=field.value;field.setCustomValidity(field.value.trim()?'':'Doplň vlastní text.')}
 }
 form.onsubmit=e=>{
  e.preventDefault();
  if(!draft.finding.trim()||!draft.conclusion.trim())return;
  draft.seen=true;form.hidden=true;$('writingTitle').textContent='Porovnání';
  const panel=$('comparison');
  panel.innerHTML=`<div class="compareGrid">${[['Nález',draft.finding,finding],['Závěr',draft.conclusion,conclusion]].map(([heading,own,example])=>'<div><small>Tvůj '+heading.toLowerCase()+'</small><p>'+esc(own)+'</p></div><div><small class="good">Vzorový '+heading.toLowerCase()+'</small><p>'+esc(example)+'</p></div>').join('')}</div>
  <p>${esc(note)}</p>${f.overlay?'<button id="markFilm">Ukázat oblast</button>':''}
  <p class="sub">Výukový popis vybraných obrazů. Nejde o původní klinickou zprávu ani automatické hodnocení.</p>
  <small>${link(f.origin,f.credit)}${f.license?' · '+link(f.license,'Licence'):''}</small>
  <div class="row"><button id="rewrite">Zkusit znovu</button><button class="primary" id="following">Další případ →</button></div>`;
  if(f.overlay)$('markFilm').onclick=()=>{
   marked=!marked;soft=false;if($('windowSwitch'))$('windowSwitch').textContent='Měkké tkáně';
   $('markFilm').textContent=marked?'Skrýt oblast':'Ukázat oblast';view.draw(f.focus);$('view').scrollIntoView({block:'center'})
  };
  $('rewrite').onclick=()=>{writingDrafts.delete(f.id);show('dictation',index)};
  $('following').onclick=()=>{
   let next=(index+1)%deck.length;
   for(let j=1;j<deck.length;j++){const k=(index+j)%deck.length;if(!writingDrafts.get(deck[k].film.id)?.seen){next=k;break}}
   show('dictation',next)
  };
  panel.scrollIntoView({block:'nearest'})
 };
}
