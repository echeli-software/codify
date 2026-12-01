let olw = 1.6;
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pick = (r, a) => a[Math.floor(r() * a.length)];
const hex2 = h => [1,3,5].map(i => parseInt(h.slice(i, i+2), 16));
const mix = (h, to, p) => { const a = hex2(h), b = hex2(to); return '#' + a.map((v,i) => Math.round(v + (b[i]-v)*p).toString(16).padStart(2,'0')).join(''); };

const COLORS = ['#8bd448','#4fb3ff','#ff6f6f','#9b6bff','#ffc83d','#3ddbb0','#ff8fcf','#ff9a3d','#7c8aa5','#5b7cff'];
const OPTS = {
  species: {label:'Espécie', v:{monstro:'Monstrinho (modular)', capivara:'Capivara', morcego:'Morcego', gato:'Gato', axolote:'Axolote', pato:'Pato de borracha'}},
  acc: {label:'Acessório', v:{none:'—', bandana:'Bandana BR', laranja:'Laranja na cabeça', bruxa:'Chapéu de bruxa', gorro:'Gorro de Natal', fone:'Fone gamer'}},
  body: {label:'Corpo', v:{round:'Redondo', egg:'Ovo', blob:'Bloco', pear:'Pera'}},
  eyes: {label:'Olhos', v:{two:'Dois', one:'Ciclope', three:'Três', sleepy:'Sonolento'}},
  mouth: {label:'Boca', v:{smile:'Sorriso', open:'Aberta', fang:'Dentinho', tongue:'Língua'}},
  ears: {label:'Topo', v:{none:'Nada', cat:'Orelha de gato', round:'Orelha redonda', antenna:'Antena', horns:'Chifrinhos'}},
  pattern: {label:'Padrão', v:{none:'Liso', belly:'Barriga', spots:'Pintas', stripes:'Listras', patch:'Mancha'}},
  rare: {label:'Peça rara', v:{none:'—', crystal:'Chifres de cristal', wings:'Asas', halo:'Auréola'}},
  material: {label:'Material', v:{none:'Cor normal', gold:'Dourado', galaxy:'Galáxia', holo:'Holográfico'}},
};
const BODIES = {
  round:{d:'M22 70a38 38 0 1 0 76 0a38 38 0 1 0 -76 0Z', top:32, eye:64},
  egg:{d:'M28 66a32 42 0 1 0 64 0a32 42 0 1 0 -64 0Z', top:24, eye:58},
  blob:{d:'M48 34H72A26 26 0 0 1 98 60V80A26 26 0 0 1 72 106H48A26 26 0 0 1 22 80V60A26 26 0 0 1 48 34Z', top:34, eye:62},
  pear:{d:'M60 26C84 26 94 52 96 76C98 98 82 108 60 108C38 108 22 98 24 76C26 52 36 26 60 26Z', top:26, eye:60},
};
let uid = 0;

function petSVG(g, style){
  if (g.species && g.species !== 'monstro') return speciesSVG(g, style);
  const id = 'p' + (++uid), B = BODIES[g.body], r = rng(g.seed);
  const base = g.c1, shade = mix(g.c1,'#1b1030',.28), light = mix(g.c1,'#ffffff',.5), sec = g.c2;
  let defs = `<clipPath id="${id}c"><path d="${B.d}"/></clipPath>`;
  let fill = base, shadeFill = shade, cls = '';
  if (g.material === 'gold'){ defs += `<linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".45" stop-color="#ffd23f"/><stop offset="1" stop-color="#d98b00"/></linearGradient>`; fill = `url(#${id}m)`; shadeFill = '#b86e00'; }
  if (g.material === 'galaxy'){ defs += `<radialGradient id="${id}m" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#7c5cff"/><stop offset=".6" stop-color="#3b1d8f"/><stop offset="1" stop-color="#160b3d"/></radialGradient>`; fill = `url(#${id}m)`; shadeFill = '#120833'; }
  if (g.material === 'holo'){ defs += `<linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9ad5"/><stop offset=".35" stop-color="#9ad7ff"/><stop offset=".7" stop-color="#b6ffb0"/><stop offset="1" stop-color="#ffe39a"/></linearGradient>`; fill = `url(#${id}m)`; shadeFill = '#9b8cff'; cls = 'holo'; }
  const ol = 'class="ol"';
  let back = '', front = '', bodyIn = '';

  if (g.aura) back += `<circle class="aura" cx="60" cy="70" r="54" fill="url(#${id}a)"/>`, defs += `<radialGradient id="${id}a"><stop offset=".55" stop-color="${g.material==='gold'?'#ffd23f':'#b59bff'}" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`;
  if (g.rare === 'wings') back += `<g class="wingL"><path ${ol} d="M30 66C10 50 2 62 6 74C2 82 10 90 20 86C14 96 26 100 34 90Z" fill="#fff"/><path d="M24 70C16 66 12 72 14 76" fill="none" stroke="#dfe7ff" stroke-width="3"/></g><g class="wingR"><path ${ol} d="M90 66C110 50 118 62 114 74C118 82 110 90 100 86C106 96 94 100 86 90Z" fill="#fff"/><path d="M96 70C104 66 108 72 106 76" fill="none" stroke="#dfe7ff" stroke-width="3"/></g>`;
  // ears / horns behind body
  const T = B.top;
  if (g.ears === 'cat') back += `<path ${ol} d="M36 ${T+16}L30 ${T-12}L54 ${T+4}Z" fill="${fill}"/><path d="M37 ${T+8}L34 ${T-4}L46 ${T+4}Z" fill="${light}"/><path ${ol} d="M84 ${T+16}L90 ${T-12}L66 ${T+4}Z" fill="${fill}"/><path d="M83 ${T+8}L86 ${T-4}L74 ${T+4}Z" fill="${light}"/>`;
  if (g.ears === 'round') back += `<circle ${ol} cx="34" cy="${T+10}" r="13" fill="${fill}"/><circle cx="34" cy="${T+10}" r="6" fill="${light}"/><circle ${ol} cx="86" cy="${T+10}" r="13" fill="${fill}"/><circle cx="86" cy="${T+10}" r="6" fill="${light}"/>`;
  if (g.ears === 'horns') back += `<path ${ol} d="M42 ${T+8}Q34 ${T-10} 44 ${T-18}Q44 ${T-4} 52 ${T+4}Z" fill="#fff1d6"/><path ${ol} d="M78 ${T+8}Q86 ${T-10} 76 ${T-18}Q76 ${T-4} 68 ${T+4}Z" fill="#fff1d6"/>`;
  // feet + arms
  back += `<ellipse ${ol} cx="44" cy="108" rx="11" ry="7" fill="${shadeFill}"/><ellipse ${ol} cx="76" cy="108" rx="11" ry="7" fill="${shadeFill}"/>`;
  back += `<ellipse ${ol} cx="22" cy="84" rx="7" ry="11" transform="rotate(25 22 84)" fill="${fill}"/><ellipse ${ol} cx="98" cy="84" rx="7" ry="11" transform="rotate(-25 98 84)" fill="${fill}"/>`;

  // body with Kenney-like shading: shade fill, base offset copy, highlight
  bodyIn += `<path d="${B.d}" fill="${shadeFill}"/><g clip-path="url(#${id}c)"><path d="${B.d}" fill="${fill}" transform="translate(-6 -6)"/>`;
  if (g.pattern === 'belly') bodyIn += `<ellipse cx="57" cy="94" rx="24" ry="18" fill="${g.material==='none'?light:'#ffffff'}" opacity="${g.material==='none'?1:.35}"/>`;
  if (g.pattern === 'spots') for (let i=0;i<6;i++) bodyIn += `<circle cx="${30+r()*60}" cy="${T+14+r()*60}" r="${4+r()*6}" fill="${sec}"/>`;
  if (g.pattern === 'stripes') for (let i=0;i<4;i++) bodyIn += `<rect x="${18+i*24}" y="${T-10}" width="9" height="40" rx="4" fill="${sec}" transform="rotate(${12} 60 ${T})"/>`;
  if (g.pattern === 'patch') bodyIn += `<ellipse cx="${pick(r,[42,78])}" cy="${B.eye}" rx="18" ry="15" fill="${sec}"/>`;
  if (g.material === 'galaxy') for (let i=0;i<14;i++) bodyIn += `<circle cx="${24+r()*72}" cy="${T+6+r()*76}" r="${.8+r()*1.6}" fill="#fff" opacity="${.5+r()*.5}"/>`;
  bodyIn += `<ellipse cx="44" cy="${T+16}" rx="12" ry="7" fill="#fff" opacity=".45" transform="rotate(-25 44 ${T+16})"/><circle cx="34" cy="${T+28}" r="3" fill="#fff" opacity=".45"/></g>`;
  bodyIn += `<path ${ol} d="${B.d}" fill="none"/>`;

  // face
  const E = B.eye, eye = (x, y, rr) => `<g class="blink"><circle ${ol} cx="${x}" cy="${y}" r="${rr}" fill="#fff"/><circle cx="${x+rr*.15}" cy="${y+rr*.12}" r="${rr*.55}" fill="#2a2238"/><circle cx="${x+rr*.35}" cy="${y-rr*.2}" r="${rr*.2}" fill="#fff"/></g>`;
  let face = '';
  if (g.eyes === 'two') face += eye(46,E,9) + eye(74,E,9);
  if (g.eyes === 'one') face += eye(60,E,14);
  if (g.eyes === 'three') face += eye(44,E+2,8) + eye(76,E+2,8) + eye(60,E-12,7);
  if (g.eyes === 'sleepy') face += `<path d="M38 ${E}Q46 ${E+6} 54 ${E}" fill="none" stroke="#2a2238" stroke-width="${(1.4+olw*.55).toFixed(2)}" stroke-linecap="round"/><path d="M66 ${E}Q74 ${E+6} 82 ${E}" fill="none" stroke="#2a2238" stroke-width="${(1.4+olw*.55).toFixed(2)}" stroke-linecap="round"/>`;
  const M = E + 19;
  if (g.mouth === 'smile') face += `<path d="M50 ${M}Q60 ${M+9} 70 ${M}" fill="none" stroke="#2a2238" stroke-width="${(1.4+olw*.55).toFixed(2)}" stroke-linecap="round"/>`;
  if (g.mouth === 'open') face += `<path d="M48 ${M-2}Q60 ${M-2} 72 ${M-2}Q70 ${M+14} 60 ${M+14}Q50 ${M+14} 48 ${M-2}Z" fill="#2a2238"/><ellipse cx="60" cy="${M+10}" rx="6" ry="3.5" fill="#ff7a9a"/>`;
  if (g.mouth === 'fang') face += `<path d="M48 ${M}Q60 ${M+8} 72 ${M}" fill="none" stroke="#2a2238" stroke-width="${(1.4+olw*.55).toFixed(2)}" stroke-linecap="round"/><path d="M53 ${M+3}L56 ${M+10}L59 ${M+4.5}Z" fill="#fff" stroke="#2a2238" stroke-width="1.5"/>`;
  if (g.mouth === 'tongue') face += `<path d="M50 ${M}Q60 ${M+8} 70 ${M}" fill="none" stroke="#2a2238" stroke-width="${(1.4+olw*.55).toFixed(2)}" stroke-linecap="round"/><path d="M58 ${M+4}Q58 ${M+13} 64 ${M+12}Q68 ${M+10} 66 ${M+3}Z" fill="#ff7a9a"/>`;
  face += `<ellipse cx="${g.eyes==='one'?40:34}" cy="${E+10}" rx="6" ry="3.5" fill="#ff7a9a" opacity=".5"/><ellipse cx="${g.eyes==='one'?80:86}" cy="${E+10}" rx="6" ry="3.5" fill="#ff7a9a" opacity=".5"/>`;

  // front parts
  if (g.ears === 'antenna') front += `<g class="antball"><path d="M60 ${T+2}Q58 ${T-10} 62 ${T-18}" fill="none" stroke="${shadeFill}" stroke-width="4" stroke-linecap="round"/><circle ${ol} cx="62" cy="${T-20}" r="6" fill="${sec}"/></g>`;
  if (g.rare === 'crystal') { defs += `<linearGradient id="${id}x" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0fbff"/><stop offset="1" stop-color="#38bdf8"/></linearGradient>`; front += `<path ${ol} d="M40 ${T+10}L34 ${T-20}L50 ${T+4}Z" fill="url(#${id}x)"/><path d="M38 ${T+4}L35 ${T-12}L42 ${T+2}Z" fill="#fff" opacity=".7"/><path ${ol} d="M80 ${T+10}L86 ${T-20}L70 ${T+4}Z" fill="url(#${id}x)"/><path ${ol} d="M56 ${T+2}L60 ${T-14}L64 ${T+2}Z" fill="url(#${id}x)"/>`; }
  if (g.rare === 'halo') front += `<g class="halo"><ellipse cx="60" cy="${T-14}" rx="20" ry="6" fill="none" stroke="#ffd23f" stroke-width="5"/><ellipse cx="60" cy="${T-14}" rx="20" ry="6" fill="none" stroke="#fff6c2" stroke-width="1.5"/></g>`;
  if (g.aura || g.material !== 'none') for (let i=0;i<4;i++){ const x=10+r()*100, y=10+r()*80, s=3+r()*3; front += `<path class="spark" style="animation-delay:${(r()*1.8).toFixed(2)}s" d="M${x} ${y-s*2}L${x+s*.5} ${y-s*.5}L${x+s*2} ${y}L${x+s*.5} ${y+s*.5}L${x} ${y+s*2}L${x-s*.5} ${y+s*.5}L${x-s*2} ${y}L${x-s*.5} ${y-s*.5}Z" fill="#fff6c2"/>`; }

  if (g.acc && g.acc !== 'none' && ACC[g.acc]) front += ACC[g.acc]({ol:'class="ol"', top:T});
  return `<svg viewBox="-4 -8 128 128" class="${style==='outline'?'outline':''}" role="img" aria-label="pet"><defs>${defs}</defs><ellipse cx="60" cy="114" rx="34" ry="5" fill="#000" opacity=".1"/>${back}<g class="pet-body ${cls}">${bodyIn}${face}</g>${front}</svg>`;
}


const SP = {
  capivara:{name:'Capivara', c1:'#b5835a', c2:'#7a5233', d:'M30 40H90A22 22 0 0 1 112 62V88A22 22 0 0 1 90 110H30A22 22 0 0 1 8 88V62A22 22 0 0 1 30 40Z', top:40, hl:[34,54],
    back:k=>`<circle ${k.ol} cx="24" cy="44" r="9" fill="${k.shadeFill}"/><circle ${k.ol} cx="96" cy="44" r="9" fill="${k.shadeFill}"/>`,
    inner:k=>'',
    face:k=>`<rect ${k.ol} x="34" y="70" width="52" height="32" rx="15" fill="${k.mixed(.22)}"/><ellipse cx="51" cy="80" rx="3.2" ry="2.2" fill="#2a2238"/><ellipse cx="69" cy="80" rx="3.2" ry="2.2" fill="#2a2238"/><path d="M53 92Q60 97 67 92" fill="none" stroke="#2a2238" stroke-width="${(1.3+olw*.5).toFixed(2)}" stroke-linecap="round"/>`+k.eye(40,60,5.5)+k.eye(80,60,5.5)},
  morcego:{name:'Morcego', c1:'#6b5aa6', c2:'#ffb347', d:'M28 66a32 42 0 1 0 64 0a32 42 0 1 0 -64 0Z', top:24, hl:[44,40],
    back:k=>`<g class="wingL"><path ${k.ol} d="M32 62C16 46 0 48 -4 56C4 58 6 64 2 70C10 70 12 76 10 82C18 80 24 84 28 90Z" fill="${k.shadeFill}"/></g><g class="wingR"><path ${k.ol} d="M88 62C104 46 120 48 124 56C116 58 114 64 118 70C110 70 108 76 110 82C102 80 96 84 92 90Z" fill="${k.shadeFill}"/></g><path ${k.ol} d="M38 34L30 2L56 26Z" fill="${k.fill}"/><path d="M39 26L35 10L48 24Z" fill="${k.light}"/><path ${k.ol} d="M82 34L90 2L64 26Z" fill="${k.fill}"/><path d="M81 26L85 10L72 24Z" fill="${k.light}"/>`,
    inner:k=>`<ellipse cx="57" cy="92" rx="20" ry="16" fill="${k.light}"/>`,
    face:k=>k.eye(47,56,8.5)+k.eye(73,56,8.5)+`<path d="M50 74Q60 80 70 74" fill="none" stroke="#2a2238" stroke-width="${(1.4+olw*.55).toFixed(2)}" stroke-linecap="round"/><path d="M53 76L55 82L58 77Z M62 77L65 82L67 76Z" fill="#fff" stroke="#2a2238" stroke-width="1.5"/>`},
  gato:{name:'Gato', c1:'#ffb347', c2:'#e07b1a', d:'M28 66a32 42 0 1 0 64 0a32 42 0 1 0 -64 0Z', top:24, hl:[44,40],
    back:k=>`<path d="M88 100C112 100 118 74 104 66" fill="none" stroke="#2a2238" stroke-width="${k.outline?7+2*olw:0}" stroke-linecap="round"/><path class="tailw" d="M88 100C112 100 118 74 104 66" fill="none" stroke="${k.shadeFill}" stroke-width="7" stroke-linecap="round"/><path ${k.ol} d="M36 40L30 8L54 28Z" fill="${k.fill}"/><path d="M37 32L34 16L46 28Z" fill="#ff9ab5"/><path ${k.ol} d="M84 40L90 8L66 28Z" fill="${k.fill}"/><path d="M83 32L86 16L74 28Z" fill="#ff9ab5"/>`,
    inner:k=>`<rect x="40" y="20" width="7" height="22" rx="3.5" fill="${k.sec}"/><rect x="56" y="16" width="7" height="22" rx="3.5" fill="${k.sec}"/><rect x="72" y="20" width="7" height="22" rx="3.5" fill="${k.sec}"/><ellipse cx="57" cy="94" rx="18" ry="14" fill="${k.light}"/>`,
    face:k=>k.eye(46,58,8.5)+k.eye(74,58,8.5)+`<path d="M57 70L63 70L60 74Z" fill="#ff7a9a"/><path d="M52 76Q56 80 60 76Q64 80 68 76" fill="none" stroke="#2a2238" stroke-width="${(1.3+olw*.5).toFixed(2)}" stroke-linecap="round"/><path d="M30 70H14M30 76L15 80M90 70H106M90 76L105 80" stroke="#2a2238" stroke-width="2" stroke-linecap="round"/>`},
  axolote:{name:'Axolote', c1:'#ff9ecf', c2:'#ff4f9a', d:'M12 70a48 36 0 1 0 96 0a48 36 0 1 0 -96 0Z', top:34, hl:[34,48],
    back:k=>{ let o=''; [[22,52,-2,36],[18,64,-6,60],[22,78,0,86]].forEach(([x1,y1,x2,y2])=>{ for (const m of [1,-1]){ const a=m>0?x1:120-x1, b=m>0?x2:120-x2; o+=`<path d="M${a} ${y1}L${b} ${y2}" stroke="#2a2238" stroke-width="${k.outline?7+2*olw:0}" stroke-linecap="round"/><path d="M${a} ${y1}L${b} ${y2}" stroke="${k.sec}" stroke-width="7" stroke-linecap="round"/><circle cx="${(a+b)/2+(m>0?-2:2)}" cy="${(y1+y2)/2-3}" r="3" fill="${k.sec}"/>`; } }); return o; },
    inner:k=>`<ellipse cx="58" cy="94" rx="26" ry="10" fill="${k.light}"/>`,
    face:k=>k.eye(36,66,5.5)+k.eye(84,66,5.5)+`<path d="M44 80Q60 92 76 80" fill="none" stroke="#2a2238" stroke-width="${(1.4+olw*.55).toFixed(2)}" stroke-linecap="round"/>`},
  pato:{name:'Pato de borracha', c1:'#ffd23f', c2:'#ff8a1f', d:'M24 74a36 36 0 1 0 72 0a36 36 0 1 0 -72 0Z', top:38, hl:[42,50],
    back:k=>`<path ${k.ol} d="M56 40Q52 28 60 26Q58 34 64 30Q64 38 60 40Z" fill="${k.fill}"/>`,
    inner:k=>`<ellipse cx="90" cy="86" rx="12" ry="8" fill="${k.mixed(-.12)}" transform="rotate(-20 90 86)"/>`,
    face:k=>k.eye(46,64,7.5)+k.eye(74,64,7.5)+`<path ${k.ol} d="M44 80Q60 70 76 80Q60 94 44 80Z" fill="${k.sec}"/><path d="M48 80Q60 84 72 80" fill="none" stroke="#2a2238" stroke-width="2" stroke-linecap="round"/>`},
};
const ACC = {
  none:'', 
  bandana:k=>`<path ${k.ol} d="M22 100Q60 114 98 100L98 108Q60 122 22 108Z" fill="#16a34a"/><path d="M28 104L34 110L40 104L46 110L52 104L58 110L64 104L70 110L76 104L82 110L88 104L94 110" fill="none" stroke="#facc15" stroke-width="2.5"/>`,
  laranja:k=>`<circle ${k.ol} cx="60" cy="${k.top-8}" r="11" fill="#ff9a1f"/><path d="M60 ${k.top-19}Q66 ${k.top-28} 72 ${k.top-22}Q66 ${k.top-18} 60 ${k.top-19}Z" fill="#22c55e" ${k.ol}/>`,
  bruxa:k=>`<ellipse ${k.ol} cx="60" cy="${k.top+4}" rx="34" ry="7" fill="#2a2238"/><path ${k.ol} d="M42 ${k.top+2}Q50 ${k.top-20} 62 ${k.top-34}Q64 ${k.top-14} 78 ${k.top+2}Z" fill="#3b2a5a"/><rect x="46" y="${k.top-4}" width="30" height="5" fill="#ffb347"/>`,
  gorro:k=>`<path ${k.ol} d="M30 ${k.top+14}Q32 ${k.top-14} 60 ${k.top-16}Q88 ${k.top-14} 90 ${k.top+14}Z" fill="#ef4444"/><rect ${k.ol} x="28" y="${k.top+8}" width="64" height="10" rx="5" fill="#fff"/><circle ${k.ol} cx="60" cy="${k.top-18}" r="7" fill="#fff"/>`,
  fone:k=>`<path d="M22 ${k.top+30}Q22 ${k.top-14} 60 ${k.top-14}Q98 ${k.top-14} 98 ${k.top+30}" fill="none" stroke="#2a2238" stroke-width="6"/><rect ${k.ol} x="12" y="${k.top+22}" width="14" height="22" rx="6" fill="#22c55e"/><rect ${k.ol} x="94" y="${k.top+22}" width="14" height="22" rx="6" fill="#22c55e"/>`,
};
function speciesSVG(g, style){
  const S = SP[g.species], id = 's' + (++uid), r = rng(g.seed);
  const outline = style === 'outline';
  let defs = `<clipPath id="${id}c"><path d="${S.d}"/></clipPath>`, fill = g.c1, shadeFill = mix(g.c1,'#1b1030',.28), cls = '';
  if (g.material === 'gold'){ defs += `<linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".45" stop-color="#ffd23f"/><stop offset="1" stop-color="#d98b00"/></linearGradient>`; fill = `url(#${id}m)`; shadeFill = '#b86e00'; }
  if (g.material === 'galaxy'){ defs += `<radialGradient id="${id}m" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#7c5cff"/><stop offset=".6" stop-color="#3b1d8f"/><stop offset="1" stop-color="#160b3d"/></radialGradient>`; fill = `url(#${id}m)`; shadeFill = '#120833'; }
  if (g.material === 'holo'){ defs += `<linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9ad5"/><stop offset=".35" stop-color="#9ad7ff"/><stop offset=".7" stop-color="#b6ffb0"/><stop offset="1" stop-color="#ffe39a"/></linearGradient>`; fill = `url(#${id}m)`; shadeFill = '#9b8cff'; cls = 'holo'; }
  const k = { g, ol:'class="ol"', outline, fill, shadeFill, sec:g.c2, top:S.top, light: g.material==='none'?mix(g.c1,'#ffffff',.5):'rgba(255,255,255,.35)', mixed:p=>p>0?mix(g.c1,'#ffffff',p):mix(g.c1,'#1b1030',-p),
    eye:(x,y,rr)=> g.eyes==='sleepy' ? `<path d="M${x-rr} ${y}Q${x} ${y+rr*.7} ${x+rr} ${y}" fill="none" stroke="#2a2238" stroke-width="${(1.3+olw*.55).toFixed(2)}" stroke-linecap="round"/>` : `<g class="blink"><circle class="ol" cx="${x}" cy="${y}" r="${rr}" fill="#fff"/><circle cx="${x+rr*.15}" cy="${y+rr*.12}" r="${rr*.58}" fill="#2a2238"/><circle cx="${x+rr*.35}" cy="${y-rr*.22}" r="${Math.max(1.2,rr*.22)}" fill="#fff"/></g>` };
  let back = '', front = '';
  if (g.aura) { defs += `<radialGradient id="${id}a"><stop offset=".55" stop-color="${g.material==='gold'?'#ffd23f':'#b59bff'}" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`; back += `<circle class="aura" cx="60" cy="70" r="56" fill="url(#${id}a)"/>`; }
  if (g.rare === 'wings' && g.species !== 'morcego') back += `<g class="wingL"><path class="ol" d="M30 66C10 50 2 62 6 74C2 82 10 90 20 86C14 96 26 100 34 90Z" fill="#fff"/></g><g class="wingR"><path class="ol" d="M90 66C110 50 118 62 114 74C118 82 110 90 100 86C106 96 94 100 86 90Z" fill="#fff"/></g>`;
  back += S.back(k);
  if (!S.noFeet) back += `<ellipse class="ol" cx="42" cy="110" rx="11" ry="6.5" fill="${shadeFill}"/><ellipse class="ol" cx="78" cy="110" rx="11" ry="6.5" fill="${shadeFill}"/>`;
  let body = `<path d="${S.d}" fill="${shadeFill}"/><g clip-path="url(#${id}c)"><path d="${S.d}" fill="${fill}" transform="translate(-6 -6)"/>${S.inner(k)}`;
  if (g.material === 'galaxy') for (let i=0;i<16;i++) body += `<circle cx="${14+r()*92}" cy="${S.top+4+r()*70}" r="${.8+r()*1.6}" fill="#fff" opacity="${.5+r()*.5}"/>`;
  body += `<ellipse cx="${S.hl[0]}" cy="${S.hl[1]}" rx="11" ry="6" fill="#fff" opacity=".45" transform="rotate(-25 ${S.hl[0]} ${S.hl[1]})"/></g><path class="ol" d="${S.d}" fill="none"/>`;
  const face = S.face(k);
  if (g.acc && ACC[g.acc]) front += ACC[g.acc](k);
  if (g.rare === 'halo') front += `<g class="halo"><ellipse cx="60" cy="${S.top-16}" rx="20" ry="6" fill="none" stroke="#ffd23f" stroke-width="5"/></g>`;
  if (g.rare === 'crystal') { defs += `<linearGradient id="${id}x" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0fbff"/><stop offset="1" stop-color="#38bdf8"/></linearGradient>`; front += `<path class="ol" d="M44 ${S.top+8}L40 ${S.top-18}L54 ${S.top+4}Z" fill="url(#${id}x)"/><path class="ol" d="M76 ${S.top+8}L80 ${S.top-18}L66 ${S.top+4}Z" fill="url(#${id}x)"/>`; }
  if (g.aura || g.material !== 'none') for (let i=0;i<4;i++){ const x=10+r()*100, y=10+r()*80, s=3+r()*3; front += `<path class="spark" style="animation-delay:${(r()*1.8).toFixed(2)}s" d="M${x} ${y-s*2}L${x+s*.5} ${y-s*.5}L${x+s*2} ${y}L${x+s*.5} ${y+s*.5}L${x} ${y+s*2}L${x-s*.5} ${y+s*.5}L${x-s*2} ${y}L${x-s*.5} ${y-s*.5}Z" fill="#fff6c2"/>`; }
  return `<svg viewBox="-8 -12 136 136" class="${outline?'outline':''}" role="img" aria-label="${S.name}"><defs>${defs}</defs><ellipse cx="60" cy="116" rx="38" ry="5" fill="#000" opacity=".1"/>${back}<g class="pet-body ${cls}">${body}${face}</g>${front}</svg>`;
}
const SHOWCASE = [
  {species:'capivara', label:'Capivara', note:'incomum'},
  {species:'capivara', acc:'laranja', label:'Capivara com laranja', note:'raro'},
  {species:'capivara', acc:'bandana', label:'Capivara junina', note:'evento junino'},
  {species:'capivara', c1:'#f3e6d6', c2:'#cbb79e', eyes:'sleepy', label:'Capivara albina', note:'rara'},
  {species:'morcego', label:'Morcego', note:'incomum'},
  {species:'morcego', acc:'bruxa', label:'Morcego bruxinho', note:'evento Halloween'},
  {species:'morcego', material:'galaxy', aura:true, label:'Morcego galáctico', note:'lendário'},
  {species:'gato', label:'Gato listrado', note:'comum'},
  {species:'gato', c1:'#3a3550', c2:'#26223a', acc:'gorro', label:'Gato de gorro', note:'evento Natal'},
  {species:'axolote', label:'Axolote', note:'raro'},
  {species:'axolote', material:'gold', rare:'halo', label:'Axolote dourado', note:'lendário'},
  {species:'pato', acc:'fone', label:'Pato de borracha dev', note:'comum'},
];

