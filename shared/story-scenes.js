'use strict';
// Scene construction is separate from progression and narration. Only the controller advances it.
const StoryScenes = (() => {
  const colors = ['#ec9b86', '#f4ce75', '#8fc9b3', '#95bfdf', '#b8a1d6'];
  const text = (x, y, value, size = 24) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" fill="#514960">${value}</text>`;
  const icon = (x, y, value, size = 40) => text(x, y, value, size);
  const part = (n, content, extra = '') => `<g class="scene-part ${extra}" data-reveal="${n}">${content}</g>`;
  const animal = (x, y, color = '#f5d6bd', ears = false) => `<g transform="translate(${x} ${y})"><ellipse cy="25" rx="20" ry="25" fill="${color}"/><ellipse cx="-13" cy="-18" rx="9" ry="${ears ? 26 : 10}" fill="${color}"/><ellipse cx="13" cy="-18" rx="9" ry="${ears ? 26 : 10}" fill="${color}"/><circle r="24" fill="${color}"/><circle cx="-8" cy="-2" r="3" fill="#514960"/><circle cx="8" cy="-2" r="3" fill="#514960"/><path d="M-7 10q7 8 14 0" stroke="#875d65" fill="none" stroke-width="2"/><circle cx="-15" cy="6" r="4" fill="#eeaaa7"/><circle cx="15" cy="6" r="4" fill="#eeaaa7"/></g>`;
  const flower = (x, y, color) => `<g transform="translate(${x} ${y})"><path d="M0 0v27m0-8-13-8m13 15 12-9" stroke="#65a17e" stroke-width="4"/><g fill="${color}"><circle cx="-8" r="10"/><circle cx="8" r="10"/><circle cy="-8" r="10"/><circle cy="8" r="10"/></g><circle r="6" fill="#ffe9a6"/></g>`;
  const butterfly = (x,y) => `<g transform="translate(${x} ${y})"><ellipse cx="-9" rx="10" ry="15" fill="#c5a2dc"/><ellipse cx="9" rx="10" ry="15" fill="#f1a5ab"/><path d="M0-12v25" stroke="#64516d" stroke-width="3"/></g>`;
  const hill = '<path d="M0 170Q140 110 290 167T600 156V220H0Z" fill="#b7d59b"/>';
  const clouds = '<g fill="#fff" opacity=".8"><ellipse cx="90" cy="45" rx="53" ry="15"/><circle cx="80" cy="32" r="21"/><ellipse cx="470" cy="40" rx="65" ry="16"/><circle cx="450" cy="28" r="25"/></g>';
  const heroImage = (hero,x,y,w=50) => `<image href="${hero.image}" x="${x}" y="${y}" width="${w}" height="${w*1.3}"/>`;
  function forest() {
    return '<rect width="600" height="220" fill="#596675"/>' + [0,1,2,3,4].map((i)=>{
      const x=60+i*120;
      return `<path d="M${x} 60v130" stroke="#736956" stroke-width="14"/><circle cx="${x}" cy="60" r="55" fill="#657b70"/>`+part(i+1,`<rect x="${i*120}" width="120" height="220" fill="#d4eacd"/><circle cx="${x}" cy="60" r="53" fill="#83b589"/><path d="M${x} 68v130" stroke="#9c8060" stroke-width="12"/>${flower(x-25,182,colors[i])}${animal(x+15,153,colors[i],i%2===0)}`);
    }).join('')+part(5,'<g class="final-dance">'+'<circle cx="300" cy="30" r="20" fill="#ffe393"/>'+'</g>');
  }
  function book() {
    return '<rect x="30" y="20" width="540" height="184" rx="12" fill="#a481ac"/><path d="M300 28Q175 5 42 30V190Q175 166 300 195Q425 166 558 190V30Q425 5 300 28Z" fill="#fff8e5" stroke="#bdad99" stroke-width="3"/><path d="M300 30v163" stroke="#cdbda5" stroke-width="3"/>'+[0,1,2,3,4].map(i=>{
      const x=i<3?87+i*80:379+(i-3)*92;
      return part(i+1,`<g class="book-picture"><rect x="${x-34}" y="55" width="68" height="100" rx="12" fill="${colors[i]}" opacity=".4"/><text x="${x}" y="103" text-anchor="middle" font-size="32" data-detail-icon="${i}">🌷</text><text x="${x}" y="135" text-anchor="middle" font-size="17" fill="#514960" data-detail-label="${i}"></text></g>`);
    }).join('');
  }
  function friends(total) {
    return hill+clouds+Array.from({length:total},(_,i)=>{
      const x=300+(i-(total-1)/2)*(total===2?225:175);
      return `<path d="M${x-65} 194h130" stroke="#efdfa4" stroke-width="8" stroke-linecap="round"/><g data-pair="${i+1}"><g class="friend-left">${animal(x-55,137,colors[i],i===0)}</g><g class="friend-right">${animal(x+55,137,colors[i],i===0)}</g><g class="pair-heart">${icon(x,110,'♥',22)}</g></g>`;
    }).join('');
  }
  function balloon(hero) {
    return clouds+hill+'<g transform="translate(495 160)"><ellipse rx="83" ry="20" fill="#91c5a3"/><path d="M-70 12 0 55 70 12" fill="#b2a991"/>'+icon(0,-8,'🏡',38)+'</g><g class="balloon-traveller"><path d="M-26-25-17 22m43-47-9 47" stroke="#9d7b61" stroke-width="3"/><g class="balloon-envelope"><ellipse cy="-60" rx="43" ry="50" fill="#efac9e"/><ellipse cy="-60" rx="21" ry="50" fill="#f7d389"/></g>'+heroImage(hero,-19,-20,38)+'<path d="M-25 5h50l-6 30h-38Z" fill="#bc926c" stroke="#8b6b58" stroke-width="3"/></g>';
  }
  function spaceship() {
    return '<rect width="600" height="220" fill="#343d64"/>'+[0,1,2,3,4,5,6,7].map(i=>`<circle cx="${30+i*76}" cy="${25+(i%3)*55}" r="2" fill="#fff4b7"/>`).join('')+'<g class="spaceship-launch">'+part(1,'<path d="M250 113 300 52 350 113 330 160H270Z" fill="#d8e7e5" stroke="#7187ac" stroke-width="3"/><ellipse cx="300" cy="104" rx="23" ry="31" fill="#89cddd"/>')+part(2,'<path d="M250 113 190 135 212 170 275 158" fill="#edb58c"/><path d="M350 113 410 135 388 170 325 158" fill="#edb58c"/>')+part(3,'<path d="M240 133 153 125 191 181 270 160M360 133 447 125 409 181 330 160" fill="#a8c3df" stroke="#7187ac" stroke-width="3"/>')+part(4,'<rect x="274" y="157" width="52" height="20" rx="5" fill="#e1a271"/>')+part(5,'<path d="M281 175 300 212 319 175" fill="#ffde8d"/>')+'</g>';
  }
  function rocket() {
    return clouds+'<rect y="192" width="600" height="28" fill="#adbdab"/><path d="M170 193V50h75m-75 30h65m-65 35h65m-65 35h65" fill="none" stroke="#95a9ad" stroke-width="8"/><g class="rocket-launch">'+part(1,'<path d="M274 173V89Q274 48 300 27Q326 48 326 89V173Z" fill="#fff9e7" stroke="#7d92a2" stroke-width="3"/><path d="M274 132 252 180 274 173M326 132 348 180 326 173" fill="#e98d85"/>')+part(2,'<rect x="283" y="122" width="34" height="39" rx="5" fill="#9ac6ab"/>')+part(3,'<circle cx="300" cy="91" r="17" fill="#88c7df" stroke="#7d92a2" stroke-width="4"/>')+part(5,'<path d="M282 175 300 214 318 175" fill="#efb369"/>')+'</g>'+part(4,'<rect x="398" y="110" width="80" height="80" rx="10" fill="#7896a0"/><circle cx="438" cy="133" r="12" fill="#bce29c"/>'+text(438,174,'GO',22))+part(5,[3,2,1].map((n,i)=>'<g class="launch-count count-'+i+'">'+text(300,115,n,42)+'</g>').join(''));
  }
  function theater() {
    return '<rect x="24" y="12" width="552" height="198" rx="16" fill="#514665"/><rect x="55" y="27" width="490" height="151" fill="#eee2be"/><rect x="40" y="177" width="520" height="26" rx="5" fill="#be987c"/>'+[0,1,2].map(i=>part(i+1,animal(180+i*120,125,colors[i],i===0),'theater-actor')).join('')+part(4,'<path d="M80 27 200 177H80M520 27 400 177H520" fill="#fff6c7" opacity=".3"/>')+'<g class="curtain-left"><path d="M40 18H175V175L40 191Z" fill="#b16e8a"/></g><g class="curtain-right"><path d="M425 18H560V191L425 175Z" fill="#b16e8a"/></g>'+part(5,icon(300,49,'♫',28));
  }
  function animation() {
    return '<rect x="16" y="18" width="568" height="183" rx="12" fill="#514960"/>'+[0,1,2,3,4].map(i=>`<rect x="${29+i*112}" y="35" width="103" height="145" rx="5" fill="#a2adad"/>`+part(i+1,`<g class="movie-frame frame-${i+1}"><rect x="${29+i*112}" y="35" width="103" height="145" rx="5" fill="#f9edcd"/><path d="M${29+i*112} 154h103" stroke="#9bb47e" stroke-width="28"/>${i===0?icon(80,145,'🌰',34):i===1?icon(192,105,'💧',40)+icon(192,148,'🌰',24):i===2?icon(304,137,'🌱',52):flower(80+i*112,119,colors[i])}${i===4?butterfly(540,70):''}${text(80+i*112,65,i+1,16)}</g>`)).join('');
  }
  function garden() {
    return hill+clouds+'<path d="M28 205Q100 142 210 182T560 139" fill="none" stroke="#f3dfa7" stroke-width="24"/>'+[0,1,2,3,4].map(i=>part(i+1,flower(65+i*112,145-(i%2)*30,colors[i])+flower(100+i*104,175-(i%2)*12,colors[(i+1)%5]))).join('')+part(5,'<g class="garden-butterflies">'+butterfly(180,60)+butterfly(350,78)+butterfly(490,40)+'</g>');
  }
  function safari(hero) {
    return '<rect x="24" y="15" width="552" height="190" rx="15" fill="#e9dfb7" stroke="#baac83" stroke-width="3"/><path d="M70 155Q90 45 205 110T380 100T535 145" fill="none" stroke="#c7ad79" stroke-width="8" stroke-dasharray="8 8"/><path d="M360 20q-60 90 0 180" fill="none" stroke="#a1cdda" stroke-width="20"/>'+[0,1,2,3,4].map(i=>part(i+1,`<g class="map-animal animal-${i}"><circle cx="${85+i*107}" cy="${i%2?89:137}" r="32" fill="#fff6dc"/><text x="${85+i*107}" y="${i%2?101:149}" text-anchor="middle" font-size="39" data-detail-icon="${i}">🐾</text></g>`)).join('')+part(5,'<rect x="35" y="27" width="530" height="167" rx="6" fill="none" stroke="#fffdf1" stroke-width="10"/>'+heroImage(hero,268,115,57)+icon(520,60,'📷',28));
  }
  function repair() {
    return hill+clouds+part(1,'<ellipse cx="300" cy="192" rx="174" ry="16" fill="#dfac7d" stroke="#ae845f" stroke-width="3"/>')+part(2,'<rect x="289" y="40" width="22" height="150" rx="6" fill="#dfb879"/>')+part(3,'<g class="carousel-horses">'+[0,1,2].map(i=>`<path d="M${192+i*108} 70v105" stroke="#d1b78e" stroke-width="5"/>`+icon(192+i*108,159,'🎠',55)).join('')+'</g>')+part(4,'<path d="M120 75 300 13 480 75Z" fill="#db8f9b"/><path d="M190 75 300 13 410 75Z" fill="#f5d88f"/><path d="M260 75 300 13 340 75Z" fill="#94bdae"/><path d="M120 77h360" stroke="#997f91" stroke-width="9" stroke-linecap="round"/>')+part(5,icon(115,123,'♫',32)+icon(490,118,'♪',32));
  }
  function picnic(hero) {
    const items = Array.from({length:5}, (_, i) => {
      const x = 130 + i * 85;
      return part(i + 1, `<rect x="${x - 28}" y="16" width="56" height="56" rx="14" fill="#fff8e5"/><text x="${x}" y="55" text-anchor="middle" font-size="33" data-detail-icon="${i}">🧺</text>`);
    }).join('');
    return hill+clouds+part(1,'<path d="M170 150H430L490 208H110Z" fill="#efb2aa"/><path d="M155 169H449m-317 20h337m-254-39-12 58m95-58v58m90-58 12 58" stroke="#fff1d8" stroke-width="5"/>')+part(2,icon(251,183,'🥪',38))+part(3,icon(342,186,'🧺',45)+icon(343,157,'🍎',24))+part(4,icon(390,180,'🧃',38))+part(5,heroImage(hero,138,86,65)+animal(452,136,'#f7e6c6',true)+icon(290,140,'♫',26))+items;
  }
  function dinoHatch() {
    const egg = '<ellipse cx="300" cy="119" rx="58" ry="72" fill="#ffefd0" stroke="#c4a77f" stroke-width="4"/><ellipse cx="275" cy="93" rx="12" ry="15" fill="#dbb3aa"/><ellipse cx="323" cy="138" rx="15" ry="12" fill="#dbb3aa"/>';
    const dino = '<path d="M247 160q-30-2-44-22 7 37 49 42" fill="#7bbf91"/><ellipse cx="298" cy="154" rx="60" ry="44" fill="#92cfa2"/><path d="M293 120 305 72q7-23 31-23l28 5q22 9 15 29-8 18-36 14l-8 45" fill="#92cfa2"/><ellipse cx="344" cy="66" rx="5" ry="6" fill="#405b4a"/><circle cx="365" cy="78" r="3" fill="#405b4a"/><path d="M345 87q12 5 24-1" fill="none" stroke="#405b4a" stroke-width="3"/><ellipse cx="267" cy="193" rx="20" ry="10" fill="#659f7e"/><ellipse cx="329" cy="193" rx="20" ry="10" fill="#659f7e"/><path d="m246 117-8-18 25 9m12-13 2-19 14 19" fill="#f0b781"/>';
    return hill+clouds+'<ellipse cx="300" cy="187" rx="115" ry="18" fill="#d9b485"/><g class="dino-egg">'+egg+part(2,'<path d="M260 69 285 90 275 105 310 122" stroke="#886b5b" stroke-width="4" fill="none"/>')+part(3,'<path d="M310 122l22-22 15 15 13-21M310 122l-10 24 35 14" stroke="#886b5b" stroke-width="4" fill="none"/>')+'</g>'+part(4,'<g class="dino-peek"><ellipse cx="300" cy="91" rx="39" ry="35" fill="#92cfa2"/><circle cx="289" cy="79" r="4" fill="#405b4a"/><circle cx="316" cy="79" r="4" fill="#405b4a"/><path d="M290 99q12 7 26 0" stroke="#405b4a" stroke-width="3" fill="none"/></g>')+part(5,`<g class="dino-born">${dino}<path d="M218 180l22-11 21 19m78-8 22-15 24 14" stroke="#fff0d5" stroke-width="9" fill="none"/></g>`);
  }
  function zoo(hero) {
    const enclosures=Array.from({length:5},(_,i)=>{
      const x=72+i*114;
      return `<rect x="${x-48}" y="80" width="96" height="112" rx="15" fill="#f6e7b2" stroke="#b89b75" stroke-width="3"/>`+part(i+1,`<text data-detail-icon="${i}" x="${x}" y="139" text-anchor="middle" font-size="46">🐾</text><text data-detail-label="${i}" x="${x}" y="168" text-anchor="middle" font-size="15" fill="#514960"></text>`);
    }).join('');
    return hill+clouds+'<path d="M28 65 55 22H545L572 65Z" fill="#e5a9a2"/><rect x="35" y="55" width="530" height="12" fill="#ac987a"/>'+text(300,52,'ZOO',24)+enclosures+part(5,`<g class="zoo-finale">${heroImage(hero,270,140,46)}${icon(551,43,'♫',24)}</g>`);
  }
  function rainbow() {
    const colors=['#e96a66','#eea961','#f5d875','#72b98a','#6ba0da','#ae89ce','#9673c9'];
    const arcs=colors.map((color,i)=>part(Math.min(i+1,5),`<path d="M${150+i*18} 179a${150-i*18} ${150-i*18} 0 0 1 ${300-i*36} 0" fill="none" stroke="${color}" stroke-width="17"/>`)).join('');
    return hill+clouds+arcs+part(5,'<g class="rainbow-bird">'+icon(510,76,'🐦',42)+'</g>');
  }
  function airplane(hero) {
    return hill+clouds+'<g class="airplane-flight">'+part(1,'<path d="M110 138Q128 107 190 106H451Q484 110 489 138Q475 159 435 159H174Q124 159 110 138Z" fill="#fff1d7" stroke="#8a9ab0" stroke-width="4"/>')+part(2,'<path d="M260 128 365 71 387 85 324 139 393 194 365 202 248 153Z" fill="#87badb" stroke="#6c98b7" stroke-width="3"/>')+part(3,'<path d="M416 105 447 51 469 56 484 126" fill="#e9a1a0" stroke="#b87f86" stroke-width="3"/>')+part(4,'<path d="M138 137q8-20 42-20h21v20Z" fill="#8ed1df"/>'+[240,279,318,357].map(x=>`<circle cx="${x}" cy="129" r="8" fill="#90cbda"/>`).join('')+'<rect x="308" y="153" width="76" height="23" rx="11" fill="#e5ac7b" stroke="#b89270" stroke-width="3"/>')+part(5,heroImage(hero,153,101,30))+'</g>'+part(5,'<path d="M478 152q35 6 91-4m-71 20 51 6" stroke="#fff" stroke-width="7" stroke-linecap="round"/>');
  }
  const scenes = {forest,book,friends,balloon,spaceship,rocket,theater,animation,garden,safari,repair,picnic,'dino-hatch':dinoHatch,zoo,rainbow,airplane};
  function render(kind,hero,total) {
    const content = kind==='friends'?friends(total):scenes[kind](hero);
    return `<svg viewBox="0 0 600 220" aria-hidden="true" focusable="false"><rect width="600" height="220" rx="20" fill="#cceaf0"/>${content}</svg>`;
  }
  function update(root,stage,completed,details) {
    root.querySelectorAll('[data-reveal]').forEach(el=>el.classList.toggle('revealed',Number(el.dataset.reveal)<=stage));
    root.querySelectorAll('[data-pair]').forEach(el=>el.classList.toggle('met',Number(el.dataset.pair)<=completed));
    root.querySelectorAll('[data-detail-label]').forEach(el=>el.textContent=details[el.dataset.detailLabel]?.label || '');
    root.querySelectorAll('[data-detail-icon]').forEach(el=>{ const d=details[el.dataset.detailIcon]; if(d?.icon) el.textContent=d.icon; });
    root.querySelectorAll('[data-detail-key]').forEach(el => {
      el.dataset.item = details[el.dataset.detailKey]?.id || '';
      if (!el.dataset.item) el.classList.remove('revealed');
    });
    root.style.setProperty('--balloon-x',[95,95,180,285,385,490][stage]+'px');
    root.style.setProperty('--balloon-y',[179,179,167,150,135,120][stage]+'px');
  }
  return {render,update,has:kind=>Object.hasOwn(scenes,kind)};
})();
