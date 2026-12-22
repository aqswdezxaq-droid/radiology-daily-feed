'use strict';
// Stable keys for personal variants. All examples are independent of the displayed study.
const reportLibrary=[
['head','CT','Mozek · nativně','Nativní CT hlavy od baze lební po vertex.','Bez známek akutního nitrolebního krvácení. Rozhraní šedé a bílé hmoty zachováno. Komorový systém bez dilatace, středové struktury bez posunu. Bazální cisterny volné. Bez patrné fraktury kalvy.','Bez průkazu akutní nitrolební hemoragie nebo expanzivního efektu.','Zkontroluj také zadní jámu, extraaxiální prostory a kostní okno.'],
['sdh','CT','Mozek · subdurální hematom','Nativní CT hlavy, multiplanární rekonstrukce.','Nad [lokalizace, strana] srpkovitá extraaxiální kolekce [denzita], maximální šíře […] mm. Přilehlé sulky […]. Komprese komory […]. Posun středové čáry [směr a mm]. Bazální cisterny […].','Subdurální hematom [strana a rozsah]. Expanzivní efekt […].','Doplň další krvácení, kostní poranění a vývoj oproti předchozímu CT.'],
['sinus','CT','Vedlejší nosní dutiny','Nativní CT vedlejších nosních dutin s rekonstrukcemi v kostním algoritmu.','Paranazální dutiny vzdušné, bez hladin tekutiny či výrazného ztluštění sliznic. Ostiomeatální jednotky průchodné oboustranně. Kostěné stěny bez destrukce.','Bez významných zánětlivých změn vedlejších nosních dutin.','Doplň stav septa, anatomické varianty a případný vztah k chrupu.'],
['cspine','CT','Krční páteř · trauma','Nativní CT od baze lební po přechod C/Th s MPR.','Kraniocervikální přechod v normálním postavení. Výše obratlových těl zachována. Bez patrné lomné linie či posunu obratlů. Facetové klouby kongruentní. Prevertebrální měkké tkáně bez rozšíření.','Bez CT známek akutního kostního poranění krční páteře.','Projdi dens, oblouky, výběžky i cervikotorakální přechod.'],
['chest','CT','Hrudník · s kontrastem','CT hrudníku po i.v. podání kontrastní látky [objem, fáze].','Plíce bez konsolidací a podezřelých ložisek. Centrální dýchací cesty volné. Bez pleurálního výpotku či pneumotoraxu. Mediastinální a hilové uzliny nezvětšeny. Perikard bez výpotku. Zobrazený skelet bez destrukce.','Bez ložiskových či infiltrativních změn plic a bez hrudní lymfadenopatie.','Doplň velké cévy, hrudní stěnu a zachycené horní břicho.'],
['pe','CT','Angiografie plicnice','CT angiografie plicních tepen [protokol]. Kvalita kontrastní náplně a artefakty […].','V hodnotitelných větvích plicnice do úrovně […] bez intraluminárních defektů náplně. Rozměry pravé a levé komory [PK/LK …]. Poloha mezikomorového septa […]. Plicní parenchym a pleura […].','Bez průkazu plicní embolie v hodnotitelném rozsahu [úroveň].','Při nedostatečné náplni přepiš závěr. Zohledni i jiné příčiny obtíží.'],
['abd','CT','Břicho a pánev','CT břicha a pánve po i.v. podání kontrastní látky v portovenózní fázi.','Játra bez ložisek, žlučové cesty nedilatované. Žlučník bez zesílení stěny. Pankreas, slezina a nadledviny bez patrných změn. Ledviny se sytí symetricky, bez městnání. Střevní kličky nedilatovány. Bez volného plynu, tekutiny či zvětšených uzlin. Pánevní orgány […].','Bez patrných akutních změn v břiše a pánvi.','Podle indikace doplň apendix, peritoneum, cévy, břišní stěnu, plicní baze a skelet.'],
['stone','CT','Močové cesty · ureterolitiáza','Nativní CT močových cest.','V [strana, úsek močovodu] konkrement velikosti […] mm. Šíře močovodu nad překážkou […] mm. Dutý systém ledviny […]. Okolní tuk […]. Další konkrementy […]. Kontralaterální ledvina a ureter […]. Močový měchýř […].','Ureterolitiáza [strana, úroveň]. Známky obstrukce […].','Ověř lokalizaci v průběhu ureteru na navazujících řezech.'],
['pa','RTG','Hrudník · PA a bočná','Snímek hrudníku vstoje v PA a bočné projekci.','Plicní pole bez patrné konsolidace. Hily nerozšířené. Srdeční stín nezvětšen. Brániční klenby hladké, kostofrenické úhly volné. Bez známek pneumotoraxu.','Bez patrného akutního kardiopulmonálního nálezu.','Zhodnoť nádech, rotaci, retrosternální a retrokardiální prostor.'],
['ap','RTG','Hrudník · AP vleže','Přenosný AP snímek vleže. Technické limity […].','Poloha zavedených pomůcek […]. Bez zřetelné ložiskové opacity plic. Bez patrného většího pleurálního výpotku či zjevného pneumotoraxu. Hodnocení velikosti srdečního stínu omezeno projekcí.','V mezích snímku vleže bez zřejmé konsolidace plic.','Srovnej s předchozím snímkem ve stejné projekci.'],
['fluid','RTG','Hrudník · pleurální výpotek','RTG hrudníku vstoje, PA a bočná projekce.','Bazálně [strana] homogenní zastření se setřením kostofrenického úhlu a konkávní horní hranicí, dosahuje k […]. Přilehlý plicní parenchym […]. Mediastinum […]. Druhá plíce a pleura […].','Pleurální výpotek [strana, rozsah].','Ověř stranu a změnu rozsahu v čase.'],
['wrist','RTG','Zápěstí · trauma','RTG [strana] zápěstí v PA a bočné projekci.','Kontury distálního radia a ulny neporušené. Bez zřetelné lomné linie karpálních kostí. Postavení v radiokarpálním kloubu zachováno, karpální oblouky plynulé.','Bez patrné fraktury či luxace v provedených projekcích.','Zaměř se na člunkovou kost a distální radioulnární kloub.'],
['radius','RTG','Distální radius · fraktura','RTG zápěstí [strana], PA a bočná projekce.','Lomná linie distálního radia v oblasti […]. Vztah ke kloubní ploše […]. Posun distálního fragmentu [směr, mm], angulace [směr, stupně]. Postavení v distálním radioulnárním kloubu […]. Processus styloideus ulnae […].','Fraktura distálního radia [strana, dislokace, vztah ke kloubu].','Při kontrole po repozici popiš změnu postavení.'],
['shoulder','RTG','Rameno','RTG ramene [strana], AP a transskapulární Y projekce.','Hlavice humeru centrována vůči glenoidu. Bez patrné fraktury proximálního humeru. Akromioklavikulární skloubení bez rozšíření.','Bez zjevného akutního kostního poranění či luxace ramene.','Zkontroluj tuberkula, okraj glenoidu a klíček.'],
['knee','RTG','Koleno · gonartróza','RTG kolena [strana], AP v zátěži a bočná projekce.','Zúžení kloubní štěrbiny v [kompartment], subchondrální skleróza a okrajové osteofyty [lokalizace]. Femoropatelární skloubení […]. Náplň suprapatelárního recesu […].','Gonartróza [strana] s převahou v […] kompartmentu.','Uveď zatížení a hodnoť každý zobrazený kompartment.'],
['ankle','RTG','Hlezno','RTG hlezna [strana], AP, vidlicová a bočná projekce.','Oba kotníky bez patrné lomné linie. Talus centrován ve vidlici, kloubní štěrbina symetrická. Bez zjevného rozšíření distální tibiofibulární syndesmózy.','Bez zjevné fraktury či luxace hlezna.','Prohlédni také zadní hranu tibie, klenbu talu a měkké tkáně.'],
['pelvis','RTG','Pánev','Přehledný AP snímek pánve.','Pánevní kruh bez zjevného přerušení. Symfýza a SI skloubení bez rozestupu. Hlavice femurů centrovány v acetabulech. Bez patrné lomné linie zobrazených proximálních femurů.','Bez zřejmého akutního kostního poranění v rozsahu snímku.','Zohledni rotaci pánve a přehlednost sakra.'],
['hip','RTG','Kyčel · kontrola TEP','RTG pánve AP a bočný snímek kyčle [strana]. Srovnání s […].','TEP kyčle [strana]. Hlavice centrována v jamce. Poloha acetabulární i femorální komponenty beze změny. Bez nové periprotetické projasněné linie či patrné fraktury.','Stacionární postavení TEP [strana] proti vyšetření ze dne […].','Bez starších snímků vynech hodnocení vývoje. Ověř zobrazení celého dříku.']
];
function openReports(n=0){
 if(page!=='reports')return show('reports');
 const [id,kind,title,tech,findings,impression,tip]=reportLibrary[n];
 const key='alfirus-report-'+id, defaults=['',tech,findings,impression], labels=['Indikace','Technika','Nález','Závěr'];
 let initial=defaults;
 try{
  const saved=JSON.parse(localStorage.getItem(key));
  if(Array.isArray(saved)&&saved.length===4&&saved.every(x=>typeof x==='string'))initial=saved;
 }catch{}
 main.innerHTML=`<section id="reportForm"><button id="backStudy">‹ Studium</button><h1>Vzory popisů</h1><button type="button" class="shortcut" id="writeFilm">${writingArea(id)?'Popsat snímek · '+kind+' '+writingArea(id):'Popsat náhodný snímek'} →<small>${writingArea(id)?'Trénink stejné oblasti s utajenou diagnózou.':'Pro tento vzor zatím chybí snímek. Procvič jinou oblast.'}</small></button>
 <div class="row"><select id="kind" aria-label="Modalita"><option>CT</option><option>RTG</option></select>
 <select id="reportName" aria-label="Vyšetření">${reportLibrary.map((r,i)=>r[1]===kind?'<option value="'+i+'">'+esc(r[2])+'</option>':'').join('')}</select></div>
 <p>Výukový vzor nezávislý na snímcích atlasu. Každou větu ověř podle snímků a doplň údaje v závorkách. Nevkládej údaje pacientů.</p>
 <p class="good">${esc(tip)}</p>
 ${labels.map((label,i)=>'<button class="copyPart" data-index="'+i+'" aria-label="Kopírovat '+label+'">Kopírovat</button><label>'+label+'<textarea id="part'+i+'" rows="'+[1,2,6,2][i]+'"></textarea></label>').join('')}
 <div class="row"><button id="copyReport">Kopírovat vše</button><button id="saveReport">Uložit vzor do zařízení</button><button id="exportReport">Stáhnout TXT</button><button id="resetReport">Vrátit původní</button></div>
 <p role="status" id="feedback"></p>
 ${['head','sdh'].includes(id)?'<button id="brainAtlas">CT atlas mozku ↗</button>':''}
 <p><small>Vlastní výukové texty bez odborné validace. Ke strukturovanému popisu viz ${link('https://pmc.ncbi.nlm.nih.gov/articles/PMC3259387/','ESR')} a ${link('https://www.rsna.org/practice-tools/data-tools-and-standards/radreport-reporting-templates','RSNA')}.${id==='pe'?' '+link('https://academic.oup.com/eurheartj/article/41/4/543/5556136','ESC 2019 · plicní embolie'):''}</small></p></section>`;
 const fields=labels.map((_,i)=>$('part'+i)),status=$('feedback');
 const values=()=>fields.map(f=>f.value);
 const output=()=>[kind+' '+title,...values().map((s,i)=>s.trim()?labels[i]+'\n'+s.trim():'').filter(Boolean)].join('\n\n');
 fields.forEach((f,i)=>{f.value=initial[i];f.oninput=()=>{status.textContent='Neuložené změny se při odchodu ztratí.'}});
 status.textContent=initial===defaults?'Původní vzor':'Tvůj uložený vzor';
 $('writeFilm').onclick=()=>startWriting(id);
 $('backStudy').onclick=()=>show('learn');
 $('kind').value=kind;$('reportName').value=n;
 $('kind').onchange=e=>openReports(reportLibrary.findIndex(r=>r[1]===e.target.value));
 $('reportName').onchange=e=>openReports(+e.target.value);
 $('saveReport').onclick=()=>{try{localStorage.setItem(key,JSON.stringify(values()));status.textContent='Uloženo v tomto prohlížeči.'}catch{status.textContent='Uložení selhalo. Stáhni TXT.'}};
 $('resetReport').onclick=()=>{
  if(!confirm('Smazat vlastní verzi tohoto vzoru a obnovit původní text?'))return;
  try{localStorage.removeItem(key);openReports(n)}catch{status.textContent='Obnovení selhalo.'}
 };
 const copy=async text=>{try{await navigator.clipboard.writeText(text);status.textContent='Zkopírováno.'}catch{
  const t=document.createElement('textarea');t.value=text;status.replaceChildren('Zkopíruj ručně.',t);t.focus();t.select()
 }};
 $('copyReport').onclick=()=>copy(output());
 main.querySelectorAll('.copyPart').forEach(b=>b.onclick=()=>copy(fields[b.dataset.index].value));
 $('exportReport').onclick=()=>download(new Blob([output()],{type:'text/plain;charset=utf-8'}),kind+'-'+id+'.txt');
 if($('brainAtlas'))$('brainAtlas').onclick=()=>{selected=Math.max(0,atlas.findIndex(a=>a.i===17));show('atlas')};
}
