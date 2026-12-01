// ---------- new species ----------
const LW = () => (1.4 + olw * .55).toFixed(2);
const EGG = 'M28 66a32 42 0 1 0 64 0a32 42 0 1 0 -64 0Z';
Object.assign(SP, {
  robo:{name:'Robô', g:'m', c1:'#9aa8bd', c2:'#4ade80', d:'M30 36H90A16 16 0 0 1 106 52V92A16 16 0 0 1 90 108H30A16 16 0 0 1 14 92V52A16 16 0 0 1 30 36Z', top:36, hl:[30,50],
    back:k=>`<path d="M60 38V18" stroke="#2a2238" stroke-width="${k.outline?5+2*olw:0}" stroke-linecap="round"/><path d="M60 38V18" stroke="${k.shadeFill}" stroke-width="5" stroke-linecap="round"/><circle class="ol antball" cx="60" cy="15" r="6" fill="${k.sec}"/><rect class="ol" x="6" y="62" width="10" height="20" rx="4" fill="${k.shadeFill}"/><rect class="ol" x="104" y="62" width="10" height="20" rx="4" fill="${k.shadeFill}"/>`,
    inner:k=>`<rect x="40" y="88" width="40" height="12" rx="4" fill="${k.mixed(.35)}"/><circle cx="50" cy="94" r="3" fill="#ff6f6f"/><circle cx="60" cy="94" r="3" fill="#ffc83d"/><circle cx="70" cy="94" r="3" fill="${k.sec}"/>`,
    face:k=>`<rect class="ol" x="26" y="48" width="68" height="32" rx="11" fill="#1e1b2e"/>` + (k.g.eyes==='sleepy' ? `<path d="M38 62H50M70 62H82" stroke="${k.sec}" stroke-width="3" stroke-linecap="round"/>` : `<g class="blink"><rect x="38" y="55" width="12" height="12" rx="3" fill="${k.sec}"/><rect x="70" y="55" width="12" height="12" rx="3" fill="${k.sec}"/></g>`) + `<path d="M52 72Q60 76 68 72" fill="none" stroke="${k.sec}" stroke-width="2.5" stroke-linecap="round"/>`},
  coruja:{name:'Coruja', g:'f', c1:'#a47551', c2:'#ffb347', d:EGG, top:24, hl:[44,40],
    back:k=>`<path class="ol" d="M34 36L28 10L50 28Z" fill="${k.fill}"/><path class="ol" d="M86 36L92 10L70 28Z" fill="${k.fill}"/><ellipse class="ol" cx="26" cy="82" rx="10" ry="20" fill="${k.shadeFill}" transform="rotate(12 26 82)"/><ellipse class="ol" cx="94" cy="82" rx="10" ry="20" fill="${k.shadeFill}" transform="rotate(-12 94 82)"/>`,
    inner:k=>`<ellipse cx="57" cy="94" rx="22" ry="18" fill="${k.light}"/><path d="M46 88l4 4 4-4M58 94l4 4 4-4M46 102l4 4 4-4" fill="none" stroke="${k.shadeFill}" stroke-width="2"/>`,
    face:k=>`<circle class="ol" cx="45" cy="56" r="14" fill="${k.mixed(.6)}"/><circle class="ol" cx="75" cy="56" r="14" fill="${k.mixed(.6)}"/>` + k.eye(45,56,8) + k.eye(75,56,8) + `<path class="ol" d="M55 67L65 67L60 77Z" fill="${k.sec}"/>`},
  polvo:{name:'Polvo', g:'m', c1:'#b388ff', c2:'#7c4dff', d:'M18 76C18 42 36 22 60 22C84 22 102 42 102 76C102 84 92 88 60 88C28 88 18 84 18 76Z', top:22, hl:[40,40], noFeet:true,
    back:k=>{ let o=''; [[30,84,20,112],[46,86,40,116],[74,86,80,116],[90,84,100,112]].forEach(([x1,y1,x2,y2])=>{ const d=`M${x1} ${y1}Q${(x1+x2)/2+(x2>60?-10:10)} ${(y1+y2)/2} ${x2} ${y2}`; o+=`<path d="${d}" fill="none" stroke="#2a2238" stroke-width="${k.outline?10+2*olw:0}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${k.shadeFill}" stroke-width="10" stroke-linecap="round"/>`; }); return o; },
    inner:k=>`<circle cx="80" cy="42" r="4" fill="${k.sec}" opacity=".6"/><circle cx="88" cy="54" r="3" fill="${k.sec}" opacity=".6"/><circle cx="34" cy="58" r="3.5" fill="${k.sec}" opacity=".6"/>`,
    face:k=>k.eye(47,56,8)+k.eye(73,56,8)+`<path d="M53 70Q60 76 67 70" fill="none" stroke="#2a2238" stroke-width="${LW()}" stroke-linecap="round"/>`},
  dragao:{name:'Dragãozinho', g:'m', c1:'#4cc38a', c2:'#ffd23f', d:EGG, top:24, hl:[44,40],
    back:k=>`<g class="wingL"><path class="ol" d="M32 64C18 44 4 46 4 58C10 58 12 64 8 70C16 70 20 76 30 80Z" fill="${k.sec}"/></g><g class="wingR"><path class="ol" d="M88 64C102 44 116 46 116 58C110 58 108 64 112 70C104 70 100 76 90 80Z" fill="${k.sec}"/></g><path class="ol" d="M44 30Q38 12 46 6Q48 18 54 26Z" fill="#fff1d6"/><path class="ol" d="M76 30Q82 12 74 6Q72 18 66 26Z" fill="#fff1d6"/><path d="M88 104C108 108 116 92 110 84" fill="none" stroke="#2a2238" stroke-width="${k.outline?7+2*olw:0}" stroke-linecap="round"/><path class="tailw" d="M88 104C108 108 116 92 110 84" fill="none" stroke="${k.shadeFill}" stroke-width="7" stroke-linecap="round"/>`,
    inner:k=>`<ellipse cx="57" cy="94" rx="18" ry="16" fill="${k.mixed(.45)}"/><path d="M44 88H70M44 96H70M46 104H68" stroke="${k.mixed(.15)}" stroke-width="2"/>`,
    face:k=>k.eye(47,54,8.5)+k.eye(73,54,8.5)+`<circle cx="55" cy="67" r="1.8" fill="#2a2238"/><circle cx="65" cy="67" r="1.8" fill="#2a2238"/><path d="M50 73Q60 79 70 73" fill="none" stroke="#2a2238" stroke-width="${LW()}" stroke-linecap="round"/><path d="M53 75L55 80L57 76Z" fill="#fff" stroke="#2a2238" stroke-width="1.2"/>`},
  sapo:{name:'Perereca', g:'f', c1:'#6cc644', c2:'#ff8a3d', d:'M14 82a46 30 0 1 0 92 0a46 30 0 1 0 -92 0Z', top:42, hl:[30,70],
    back:k=>`<circle class="ol" cx="38" cy="56" r="15" fill="${k.fill}"/><circle class="ol" cx="82" cy="56" r="15" fill="${k.fill}"/>`,
    inner:k=>`<ellipse cx="58" cy="102" rx="28" ry="9" fill="${k.mixed(.45)}"/><circle cx="28" cy="86" r="3.5" fill="${k.sec}" opacity=".75"/><circle cx="90" cy="82" r="4" fill="${k.sec}" opacity=".75"/>`,
    face:k=>k.eye(38,55,8.5)+k.eye(82,55,8.5)+`<path d="M38 82Q60 96 82 82" fill="none" stroke="#2a2238" stroke-width="${LW()}" stroke-linecap="round"/>`},
});
SP.capivara.g='f'; SP.morcego.g='m'; SP.gato.g='m'; SP.axolote.g='m'; SP.pato.g='m';

Object.assign(ACC, {
  coroa:k=>`<path ${k.ol} d="M42 ${k.top+2}L44 ${k.top-14}L52 ${k.top-4}L60 ${k.top-18}L68 ${k.top-4}L76 ${k.top-14}L78 ${k.top+2}Z" fill="#ffd23f"/><circle cx="60" cy="${k.top-8}" r="2.5" fill="#ff6f6f"/>`,
  laco:k=>`<path ${k.ol} d="M76 ${k.top+6}L64 ${k.top-4}L64 ${k.top+16}Z" fill="#ff5fa2"/><path ${k.ol} d="M76 ${k.top+6}L88 ${k.top-4}L88 ${k.top+16}Z" fill="#ff5fa2"/><circle ${k.ol} cx="76" cy="${k.top+6}" r="4" fill="#ff8fcf"/>`,
  flor:k=>{ let o=''; for (let i=0;i<5;i++){ const a=i*Math.PI*2/5; o+=`<circle ${k.ol} cx="${(42+Math.cos(a)*6).toFixed(1)}" cy="${(k.top+6+Math.sin(a)*6).toFixed(1)}" r="4.5" fill="#fff"/>`; } return o+`<circle cx="42" cy="${k.top+6}" r="3.5" fill="#ffc83d"/>`; },
  estrela:k=>`<path ${k.ol} d="M78 ${k.top-6}L81 ${k.top+1}L88 ${k.top+1}L82.5 ${k.top+5.5}L84.5 ${k.top+12.5}L78 ${k.top+8.5}L71.5 ${k.top+12.5}L73.5 ${k.top+5.5}L68 ${k.top+1}L75 ${k.top+1}Z" fill="#ffd23f"/>`,
  cartola:k=>`<rect ${k.ol} x="44" y="${k.top-24}" width="32" height="24" rx="3" fill="#2a2238"/><rect x="45" y="${k.top-8}" width="30" height="5" fill="#ffd23f"/><ellipse ${k.ol} cx="60" cy="${k.top+1}" rx="26" ry="5" fill="#2a2238"/>`,
  carnaval:k=>`<path ${k.ol} d="M60 ${k.top+2}Q48 ${k.top-20} 44 ${k.top-26}Q58 ${k.top-18} 60 ${k.top+2}Z" fill="#22c55e"/><path ${k.ol} d="M60 ${k.top+2}Q58 ${k.top-26} 60 ${k.top-32}Q66 ${k.top-20} 60 ${k.top+2}Z" fill="#facc15"/><path ${k.ol} d="M60 ${k.top+2}Q72 ${k.top-20} 76 ${k.top-26}Q62 ${k.top-18} 60 ${k.top+2}Z" fill="#3b82f6"/><rect ${k.ol} x="40" y="${k.top-1}" width="40" height="6" rx="3" fill="#ff5fa2"/>`,
});

// ---------- catalog generation ----------
// ---------- i18n (English source, pt-BR translation) ----------
const SCARF = (a,b,c) => k => `<path ${k.ol} d="M22 100Q60 114 98 100L98 108Q60 122 22 108Z" fill="${a}"/><path d="M28 104L34 110L40 104L46 110L52 104L58 110L64 104L70 110L76 104L82 110L88 104L94 110" fill="none" stroke="${b}" stroke-width="2.5"/>${c?`<circle cx="60" cy="108" r="3.5" fill="${c}"/>`:''}`;
Object.assign(ACC, {
  folhas:k=>`<path ${k.ol} d="M34 ${k.top+8}Q38 ${k.top-6} 50 ${k.top-2}Q44 ${k.top+8} 34 ${k.top+8}Z" fill="#4ade80"/><path ${k.ol} d="M86 ${k.top+8}Q82 ${k.top-6} 70 ${k.top-2}Q76 ${k.top+8} 86 ${k.top+8}Z" fill="#4ade80"/><path ${k.ol} d="M52 ${k.top}Q60 ${k.top-16} 68 ${k.top}Q60 ${k.top+4} 52 ${k.top}Z" fill="#22c55e"/>`,
  // Brazil: football at its feet
  c_br:k=>`<g class="ball"><circle ${k.ol} cx="102" cy="104" r="11" fill="#fff"/><path d="M102 98L107 101.5L105 107H99L97 101.5Z" fill="#2a2238"/><path d="M102 93V98M107 101.5L112 99M105 107L108 112M99 107L96 112M97 101.5L92 99" stroke="#2a2238" stroke-width="1.4"/></g>`,
  // Mexico: cempasúchil (marigold) flower crown
  c_mx:k=>{ let o=''; [[36,10],[46,3],[60,0],[74,3],[84,10]].forEach(([x,dy])=>{ const y=k.top+6-dy; for (let i=0;i<6;i++){ const a=i*Math.PI/3; o+=`<circle cx="${(x+Math.cos(a)*4).toFixed(1)}" cy="${(y+Math.sin(a)*4).toFixed(1)}" r="3.6" fill="#ff9a1f" ${k.ol}/>`; } o+=`<circle cx="${x}" cy="${y}" r="3" fill="#e8590c"/>`; }); return o; },
  // Japan: maneki-neko red collar with a golden bell
  c_jp:k=>`<path ${k.ol} d="M32 90Q60 102 88 90L88 97Q60 109 32 97Z" fill="#dc2626"/><circle ${k.ol} cx="60" cy="104" r="6" fill="#ffd23f"/><path d="M57 105H63M60 105V109" stroke="#2a2238" stroke-width="1.3"/>`,
  // Greece: olive wreath
  c_gr:k=>{ let o=`<path d="M34 ${k.top+12}Q40 ${k.top-6} 60 ${k.top-6}Q80 ${k.top-6} 86 ${k.top+12}" fill="none" stroke="#6b7f2a" stroke-width="2"/>`; for (let i=0;i<6;i++){ const t=i/5, xl=34+t*24, yl=k.top+12-Math.sin(t*Math.PI/2)*16; o+=`<ellipse ${k.ol} cx="${xl.toFixed(1)}" cy="${yl.toFixed(1)}" rx="5" ry="2.6" fill="#84a33a" transform="rotate(${(-60+t*55).toFixed(0)} ${xl.toFixed(1)} ${yl.toFixed(1)})"/><ellipse ${k.ol} cx="${(120-xl).toFixed(1)}" cy="${yl.toFixed(1)}" rx="5" ry="2.6" fill="#84a33a" transform="rotate(${(60-t*55).toFixed(0)} ${(120-xl).toFixed(1)} ${yl.toFixed(1)})"/>`; } return o + `<circle cx="60" cy="${k.top-6}" r="3" fill="#4b5320"/>`; },
  // China: red paper lantern
  c_cn:k=>`<g class="lantern"><path d="M104 64V76" stroke="#2a2238" stroke-width="1.6"/><rect ${k.ol} x="98" y="74" width="12" height="4" rx="1.5" fill="#ffd23f"/><ellipse ${k.ol} cx="104" cy="88" rx="11" ry="12" fill="#e11d48"/><path d="M98 80Q96 88 98 96M110 80Q112 88 110 96M104 76V100" fill="none" stroke="#9f1239" stroke-width="1.3"/><rect ${k.ol} x="98" y="98" width="12" height="4" rx="1.5" fill="#ffd23f"/><path d="M104 102V110" stroke="#ffd23f" stroke-width="2.5" stroke-linecap="round"/></g>`,
  // Costa Rica: a cup of Costa Rican coffee
  c_cr:k=>`<path d="M14 84Q11 80 14 76M20 84Q17 80 20 76" fill="none" stroke="#c9c2d8" stroke-width="2" stroke-linecap="round"/><path ${k.ol} d="M8 88H26L24 104Q17 108 10 104Z" fill="#fff"/><path ${k.ol} d="M26 92Q32 92 31 97Q30 101 25 100" fill="none"/><ellipse cx="17" cy="89" rx="8" ry="1.8" fill="#6f3b1f"/><path d="M11 96H23" stroke="#e11d48" stroke-width="2.5"/>`,
});
const T = {
  en:{ species:{capivara:'Capybara', sapo:'Tree Frog', morcego:'Bat', coruja:'Owl', pato:'Rubber Duck', robo:'Robot', axolote:'Axolotl', polvo:'Octopus', gato:'Cat', dragao:'Little Dragon'},
    color:{Neve:'Snow', Caramelo:'Caramel', Noite:'Night', Menta:'Mint', Céu:'Sky', Coral:'Coral', Uva:'Grape', Sol:'Sunny', Rosa:'Pink', Lima:'Lime', Ardósia:'Slate', Laranja:'Orange', Azul:'Blue'},
    acc:{laco:'Bow', flor:'Flower', estrela:'Starry', coroa:'Royal', laranja:'Orange-Hat'},
    adj:{gold:'Golden', galaxy:'Galactic', holo:'Holographic', wings:'Winged', halo:'Angelic', crystal:'Crystal'},
    event:{bruxa:'Witchy', gorro:'Holiday', cartola:'New Year', carnaval:'Carnival', fone:'Dev', folhas:'Earth Day'},
    eventName:{bruxa:'Halloween', gorro:'Winter Holidays', cartola:'New Year', carnaval:'Carnival', fone:"Programmers' Day", folhas:'Earth Day'},
    country:{c_br:'Brazilian', c_mx:'Mexican', c_jp:'Japanese', c_gr:'Greek', c_cn:'Chinese', c_cr:'Costa Rican'},
    legend:'Legendary',
    name:(n, p) => p.kind==='base' ? n : `${p.word} ${n}`,
    fam:{jungle:'Jungle', night:'Night Owls', dev:'Dev', water:'Ocean', home:'Home', fantasy:'Fantasy', world:'Around the World', fire:'Fire', aqua:'Water', forest:'Forest', sweets:'Sweets', shadow:'Shadow', cosmic:'Cosmic', events:'Events'},
    rar:{comum:'COMMON', incomum:'UNCOMMON', raro:'RARE ✦', lendario:'LEGENDARY ★', evento:'EVENT'},
    hint:{comum:'found in nests', incomum:'found in nests', raro:'rare in nests', lendario:'shiny treat only ✨', evento:'event'},
    ui:{entries:'entries', unique:'unique visuals', sp:'species variants (10 species)', mon:'monsters', comum:'common', incomum:'uncommon', raro:'rare', lendario:'legendary', evento:'event', found:'found', pets:'pets', student:'Student view (37 found)'} },
  'pt-BR':{ species:{capivara:'Capivara', sapo:'Perereca', morcego:'Morcego', coruja:'Coruja', pato:'Pato de borracha', robo:'Robô', axolote:'Axolote', polvo:'Polvo', gato:'Gato', dragao:'Dragãozinho'},
    color:{Neve:'Neve', Caramelo:'Caramelo', Noite:'Noite', Menta:'Menta', Céu:'Céu', Coral:'Coral', Uva:'Uva', Sol:'Sol', Rosa:'Rosa', Lima:'Lima', Ardósia:'Ardósia', Laranja:'Laranja', Azul:'Azul'},
    acc:{laco:['de Laço','de Laço'], flor:['Florido','Florida'], estrela:['Estrelado','Estrelada'], coroa:['Real','Real'], laranja:['com Laranja','com Laranja']},
    adj:{gold:['Dourado','Dourada'], galaxy:['Galáctico','Galáctica'], holo:['Holográfico','Holográfica'], wings:['Alado','Alada'], halo:['Angelical','Angelical'], crystal:['de Cristal','de Cristal']},
    event:{bruxa:['Bruxinho','Bruxinha'], gorro:['Natalino','Natalina'], cartola:['de Ano-Novo','de Ano-Novo'], carnaval:['Folião','Foliã'], fone:['Dev','Dev'], folhas:['do Dia da Terra','do Dia da Terra']},
    eventName:{bruxa:'Halloween', gorro:'Festas de fim de ano', cartola:'Ano-Novo', carnaval:'Carnaval', fone:'Dia do Programador', folhas:'Dia da Terra'},
    country:{c_br:['Brasileiro','Brasileira'], c_mx:['Mexicano','Mexicana'], c_jp:['Japonês','Japonesa'], c_gr:['Grego','Grega'], c_cn:['Chinês','Chinesa'], c_cr:['Costa-riquenho','Costa-riquenha']},
    legend:['Lendário','Lendária'],
    name:(n, p) => p.kind==='base' ? n : `${n} ${p.word}`,
    fam:{jungle:'Selva', night:'Noturnos', dev:'Dev', water:'Oceano', home:'Lar', fantasy:'Fantasia', world:'Ao redor do mundo', fire:'Fogo', aqua:'Água', forest:'Floresta', sweets:'Doces', shadow:'Sombra', cosmic:'Cósmicos', events:'Eventos'},
    rar:{comum:'COMUM', incomum:'INCOMUM', raro:'RARO ✦', lendario:'LENDÁRIO ★', evento:'EVENTO'},
    hint:{comum:'aparece em ninhos', incomum:'aparece em ninhos', raro:'raro nos ninhos', lendario:'só com petisco ✨', evento:'evento'},
    ui:{entries:'entradas', unique:'visuais únicos', sp:'variações de espécies (10 espécies)', mon:'monstrinhos', comum:'comuns', incomum:'incomuns', raro:'raros', lendario:'lendários', evento:'de evento', found:'descobertos', pets:'pets', student:'Visão do aluno (37 descobertos)'} },
};
const NAMED = {Neve:'#f3e6d6', Caramelo:'#c98a4b', Noite:'#3a3550', Menta:'#3ddbb0', Céu:'#4fb3ff', Coral:'#ff6f6f', Uva:'#9b6bff', Sol:'#ffc83d', Rosa:'#ff8fcf', Lima:'#8bd448', Ardósia:'#7c8aa5', Laranja:'#ff9a3d', Azul:'#5b7cff'};
const pickWord = (v, f) => Array.isArray(v) ? v[f] : v;
function entryName(e, loc){
  const L = T[loc];
  if (e.species === 'monstro') return e.mname;
  const f = SP[e.species].g === 'f' ? 1 : 0, n = L.species[e.species], p = e.nm;
  const word = p.kind==='color' ? L.color[p.key] : p.kind==='acc' ? pickWord(L.acc[p.key], f) : p.kind==='adj' ? pickWord(L.adj[p.key], f) : p.kind==='event' ? pickWord(L.event[p.key], f) : p.kind==='country' ? pickWord(L.country[p.key], f) : p.kind==='legend' ? pickWord(L.legend, f) : '';
  return L.name(n, {kind:p.kind, word});
}
const SPECIES_FAMILY = {capivara:'jungle', sapo:'jungle', morcego:'night', coruja:'night', pato:'dev', robo:'dev', axolote:'water', polvo:'water', gato:'home', dragao:'fantasy'};
const SPECIES_PLAN = {
  capivara:{a:'Neve', b:'Caramelo', accA:'laranja', world:'c_br', mat:'gold', rare:'halo', ev:'folhas'},
  sapo:{a:'Céu', b:'Sol', accA:'flor', world:'c_cr', mat:'holo', rare:'halo', ev:'carnaval'},
  morcego:{a:'Noite', b:'Rosa', accA:'laco', accB:'estrela', mat:'galaxy', rare:'crystal', ev:'bruxa'},
  coruja:{a:'Neve', b:'Ardósia', accA:'flor', world:'c_gr', mat:'gold', rare:'crystal', leg:{material:'galaxy', rare:'halo'}},
  pato:{a:'Rosa', b:'Menta', accA:'estrela', accB:'laco', mat:'gold', rare:'wings', ev:'fone'},
  robo:{a:'Sol', b:'Ardósia', accA:'estrela', accB:'coroa', mat:'gold', rare:'halo', leg:{material:'holo', rare:'crystal'}},
  axolote:{a:'Uva', b:'Sol', accA:'laco', world:'c_mx', mat:'holo', rare:'wings', leg:{material:'gold', rare:'halo'}},
  polvo:{a:'Coral', b:'Menta', accA:'flor', accB:'estrela', mat:'galaxy', rare:'crystal', ev:'cartola'},
  gato:{a:'Noite', b:'Neve', accA:'laco', world:'c_jp', mat:'holo', rare:'wings', ev:'gorro'},
  dragao:{a:'Coral', b:'Uva', accA:'estrela', world:'c_cn', mat:'galaxy', rare:'halo', leg:{material:'gold', rare:'crystal'}},
};
const BASE = {body:'round', eyes:'two', mouth:'smile', ears:'none', pattern:'none', rare:'none', material:'none', aura:false, acc:'none'};
function speciesEntries(){
  const out = [];
  for (const [sp, p] of Object.entries(SPECIES_PLAN)){
    const S = SP[sp], fam = SPECIES_FAMILY[sp];
    const e = (nm, rarity, x) => out.push(Object.assign({}, BASE, {species:sp, c1:S.c1, c2:S.c2, nm, rarity, family:fam}, x));
    e({kind:'base'}, 'comum', {});
    e({kind:'color', key:p.a}, 'comum', {c1:NAMED[p.a]});
    e({kind:'color', key:p.b}, 'incomum', {c1:NAMED[p.b]});
    e({kind:'acc', key:p.accA}, 'incomum', {acc:p.accA});
    if (p.world) e({kind:'country', key:p.world}, 'incomum', {acc:p.world, family:'world'});
    else e({kind:'acc', key:p.accB}, 'incomum', {acc:p.accB, c1:NAMED[p.a], eyes:'sleepy'});
    e({kind:'adj', key:p.mat}, 'raro', {material:p.mat});
    e({kind:'adj', key:p.rare}, 'raro', {rare:p.rare, c1:NAMED[p.b]});
    if (p.ev) e({kind:'event', key:p.ev}, 'evento', {acc:p.ev, event:p.ev});
    else e({kind:'legend'}, 'lendario', {material:p.leg.material, rare:p.leg.rare, aura:true});
  }
  return out;
}
const MONSTER_FAMILY = c => ({'#ff6f6f':'fire','#ff9a3d':'fire','#ffc83d':'fire','#4fb3ff':'aqua','#5b7cff':'aqua','#3ddbb0':'aqua','#8bd448':'forest','#9b6bff':'sweets','#ff8fcf':'sweets','#7c8aa5':'shadow'})[c] || 'shadow';
const BANNED = new Set(['pato','gato','bobo','pipi','popo','cuca','bunda','bicha','mimi','pica','piru','toba','xixi','memi','kaka','kaki','dado','tatu','bebe','bibi','moto','bolo','lulu','nunu','meme','papa','mama','titi','nene','poop','pipo','kiki','fufu','dumb']);
const SYL = ['bo','lu','zi','pi','ka','mo','nu','fi','gu','te','ri','xu','po','bi','da','me','to','vi','ju','ne','ba','lo','zu','pa','fu','ki','mi','no','ta'];
const EVENT_KEYS = ['bruxa','gorro','cartola','carnaval','fone','folhas'];
function monsterEntries(seen){
  const r = rng(424242), out = [], names = new Set();
  const name = () => { for (;;) { const n = pick(r,SYL) + pick(r,SYL) + (r() < .3 ? pick(r,['x','ck','m','li','po']) : ''); const N = n[0].toUpperCase() + n.slice(1); if (!names.has(N) && !BANNED.has(n)) { names.add(N); return N; } } };
  const want = {comum:60, incomum:30, raro:16, lendario:8, evento:6};
  for (const [rar, n] of Object.entries(want)){
    let made = 0, guard = 0;
    while (made < n && guard++ < 5000){
      const c1 = pick(r, COLORS); let c2 = pick(r, COLORS); if (c2 === c1) c2 = mix(c1,'#1b1030',.35);
      const g = Object.assign({}, BASE, {species:'monstro', body:pick(r,Object.keys(BODIES)), eyes:pick(r,['two','two','one','three','sleepy']), mouth:pick(r,['smile','open','fang','tongue']), ears:pick(r,['none','cat','round','antenna','horns']), c1, c2, rarity:rar});
      if (rar === 'incomum'){ if (r() < .65) g.pattern = pick(r,['belly','spots','stripes','patch']); else g.acc = pick(r,['laco','flor','estrela']); }
      if (rar === 'raro'){ if (r() < .5) g.rare = pick(r,['crystal','wings','halo']); else g.material = pick(r,['gold','galaxy','holo']); if (r() < .4) g.pattern = pick(r,['belly','spots','patch']); }
      if (rar === 'lendario'){ g.material = pick(r,['gold','galaxy','holo']); g.rare = pick(r,['crystal','wings','halo']); g.aura = true; if (g.rare === 'crystal' && g.ears === 'horns') g.ears = 'none'; }
      if (rar === 'evento'){ g.acc = EVENT_KEYS[made]; g.event = g.acc; if (g.ears !== 'none') g.ears = 'round'; }
      const sig = sigOf(g); if (seen.has(sig)) continue; seen.add(sig);
      g.mname = name();
      g.family = rar === 'lendario' ? 'cosmic' : rar === 'evento' ? 'events' : MONSTER_FAMILY(c1);
      out.push(g); made++;
    }
  }
  return out;
}
const sigOf = g => JSON.stringify([g.species,g.body,g.eyes,g.mouth,g.ears,g.pattern,g.rare,g.material,g.aura,g.acc,g.c1,g.pattern==='none'?'':g.c2]);
function buildCatalog(){
  const seen = new Set(), sp = speciesEntries(); sp.forEach(e => seen.add(sigOf(e)));
  const all = sp.concat(monsterEntries(seen));
  const famOrder = ['world','jungle','night','dev','water','home','fantasy','fire','aqua','forest','sweets','shadow','cosmic','events'];
  const rOrder = {comum:0, incomum:1, raro:2, lendario:3, evento:4};
  all.sort((a,b) => famOrder.indexOf(a.family) - famOrder.indexOf(b.family) || (a.species==='monstro') - (b.species==='monstro') || rOrder[a.rarity] - rOrder[b.rarity] || entryName(a,'en').localeCompare(entryName(b,'en')));
  all.forEach((e,i) => { e.no = i + 1; e.seed = 9000 + i; });
  return {all, unique: new Set(all.map(sigOf)).size, famOrder};
}
