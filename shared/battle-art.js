'use strict';

// Original vector pictures: the same outline is used for objects and shadows.
const BattleArt = (() => {
  const shapes = {
    star: '<path fill="#ffd15c" d="m80 15 19 40 44 6-32 31 8 44-39-21-39 21 8-44-32-31 44-6z"/>',
    umbrella: '<path fill="#f591a7" d="M16 80a64 64 0 0 1 128 0q-16-18-32 0-16-18-32 0-16-18-32 0-16-18-32 0Z"/><path fill="none" d="M80 17v104q0 26-23 13M80 20Q49 45 48 80M80 20q31 25 32 60"/>',
    mushroom: '<path fill="#ffe6b9" d="m65 65-8 76h46l-8-76"/><path fill="#eb8695" d="M13 88C13 5 147 5 147 88Z"/><circle fill="#fff3d2" cx="57" cy="46" r="13"/><circle fill="#fff3d2" cx="108" cy="65" r="12"/>',
    tree: '<path fill="#b57d5b" d="M68 80h24v65H68z"/><path fill="#7dc5a4" d="M80 13 23 76h25l-34 36h132l-34-36h25Z"/>',
    key: '<path fill="#ffd15c" fill-rule="evenodd" d="M53 16a37 37 0 1 0 25 64l23 23-12 12 16 16 12-12 15 15 17-17-55-55A37 37 0 0 0 53 16ZM53 37a16 16 0 1 1 0 32 16 16 0 0 1 0-32Z"/>',
    fish: '<path fill="#79c7df" d="M28 80 8 48v64Zm0 0q51-88 119 0-68 88-119 0Z"/><circle fill="#243e49" cx="112" cy="73" r="5"/><path fill="none" d="M87 49q-18 31 0 62"/>',
    train: '<path fill="#83c8d1" d="M31 70h50V31h49v82H20V81h11z"/><path fill="#f6bf70" d="M19 47h25v23H19zM73 22h64v13H73zM95 45h23v29H95z"/><circle fill="#637491" cx="44" cy="124" r="17"/><circle fill="#637491" cx="112" cy="124" r="17"/><path fill="none" d="M5 145h150"/>',
    cup: '<path fill="#fff4d7" d="M112 52h16q35 3 17 40-9 15-33 10"/><path fill="#91cfde" d="M28 38h87v83q-42 31-87 0z"/><path fill="none" d="M16 142h112"/>',
    bag: '<path fill="none" d="M49 41V27q31-30 62 0v14"/><rect fill="#f3ac79" x="25" y="39" width="110" height="106" rx="22"/><rect fill="#ffd88a" x="44" y="83" width="72" height="43" rx="10"/><path fill="none" d="M45 65h70"/>',
    butterfly: '<path fill="#a9a0de" d="M76 68C24-24-17 46 42 92c-61 35 5 91 36 15M84 68c52-92 93-22 34 24 61 35-5 91-36 15"/><path fill="#ffd578" d="M80 55c-13 1-14 69 0 69s13-68 0-69Z"/><path fill="none" d="m77 55-15-24m21 24 15-24"/><circle fill="#f0b2c4" cx="38" cy="65" r="13"/><circle fill="#f0b2c4" cx="122" cy="65" r="13"/>',
    cap: '<path fill="#e9ae7c" d="M37 90V69c0-68 86-68 86 0v21"/><ellipse fill="#ffd77e" cx="80" cy="105" rx="70" ry="23"/><path fill="none" d="M37 80q43 20 86 0"/>',
    shoes: '<path fill="#e8a0ae" d="M25 32h41v53l43 15q23 10 12 35H18V88z"/><path fill="#91c5df" d="M84 22h35v50l26 12v37h-21q7-18-15-24L84 86Z"/><path fill="none" d="M19 122h102M65 88l-13 11m26-5-13 11"/>',
    rabbit: '<ellipse fill="#fff3dc" cx="55" cy="44" rx="17" ry="36"/><ellipse fill="#fff3dc" cx="105" cy="44" rx="17" ry="36"/><ellipse fill="#f7b4c2" cx="55" cy="43" rx="7" ry="24"/><ellipse fill="#f7b4c2" cx="105" cy="43" rx="7" ry="24"/><ellipse fill="#fff3dc" cx="80" cy="104" rx="55" ry="43"/><circle fill="#354351" cx="60" cy="97" r="5"/><circle fill="#354351" cx="100" cy="97" r="5"/><path fill="#e7a1b0" d="m73 113 7 8 7-8Z"/>',
    owl: '<path fill="#bd99c2" d="m30 37 2-23 29 17q20-7 39 0l28-17 2 23c41 113-139 146-100 0Z"/><circle fill="#fff1d8" cx="56" cy="71" r="27"/><circle fill="#fff1d8" cx="104" cy="71" r="27"/><circle fill="#354351" cx="57" cy="72" r="9"/><circle fill="#354351" cx="103" cy="72" r="9"/><path fill="#ffcb63" d="m71 94 9 13 9-13Z"/><path fill="none" d="m55 117 10 9 10-9m10 0 10 9 10-9"/>',
    apple: '<path fill="#f28f99" d="M80 48C10 7 2 112 55 142q23 8 25-2 6 10 29 2 53-30 45-135-29-94Z"/><path fill="none" d="M80 49q-8-24 2-38"/><path fill="#87c19c" d="M84 35q3-30 38-22-2 24-38 22Z"/>',
    grape: '<path fill="none" d="M80 25V9"/><path fill="#86c69b" d="M81 29q-12-29-46-13 6 25 46 13Z"/><g fill="#ad9ada"><circle cx="60" cy="53" r="23"/><circle cx="100" cy="53" r="23"/><circle cx="43" cy="88" r="23"/><circle cx="80" cy="88" r="23"/><circle cx="117" cy="88" r="23"/><circle cx="63" cy="119" r="23"/><circle cx="100" cy="119" r="23"/><circle cx="82" cy="141" r="15"/></g>',
    hippo: '<g fill="#aaa3d5"><circle cx="39" cy="41" r="18"/><circle cx="121" cy="41" r="18"/><rect x="27" y="36" width="106" height="94" rx="42"/><rect x="17" y="80" width="126" height="65" rx="30"/></g><circle fill="#344655" cx="52" cy="63" r="6"/><circle fill="#344655" cx="108" cy="63" r="6"/><circle fill="#736d94" cx="45" cy="108" r="8"/><circle fill="#736d94" cx="115" cy="108" r="8"/>',
    balloon: '<ellipse fill="#f39bad" cx="80" cy="62" rx="47" ry="52"/><path fill="#f39bad" d="m80 113-10 13h20Z"/><path fill="none" d="M80 126q-17 19 0 29M53 35q-11 10-11 23"/>',
    torch: '<path fill="#ffd176" d="m39 48 83 0-20 41v57H58V89Z"/><path fill="#8dcbd7" d="M39 26h83v25H39z"/><path fill="none" d="M71 99h18m-48-88-8-8m86 8 8-8M80 12V1"/>',
    scissors: '<path fill="#bfd8df" d="m46 105 64-94L83 100m28 5L46 11l30 91"/><circle fill="#f5bd77" cx="47" cy="121" r="25"/><circle fill="#e69eaf" cx="111" cy="121" r="25"/><circle fill="#fff8df" cx="47" cy="121" r="11"/><circle fill="#fff8df" cx="111" cy="121" r="11"/><circle fill="#55747f" cx="79" cy="86" r="6"/>',
    watering: '<path fill="none" stroke-width="12" d="M105 53c49-34 57 54 4 48"/><path fill="#95d2b5" d="M33 57h80v73H33zM33 89 7 59l-4-20 13-6 32 47"/><path fill="#95d2b5" d="M44 46h56v15H44z"/>',
    soap: '<rect fill="#f2a9bc" x="22" y="70" width="115" height="62" rx="24"/><ellipse fill="#fac9d4" cx="80" cy="91" rx="32" ry="11"/><g fill="#c7e9f1"><circle cx="54" cy="48" r="16"/><circle cx="91" cy="27" r="19"/><circle cx="121" cy="53" r="11"/></g>',
    comb: '<path fill="#d5b0dd" d="M22 28h116v29H22z"/><path fill="none" stroke-width="10" d="M28 57v65m18-65v65m18-65v65m18-65v65m18-65v65m18-65v65m18-65v65"/>',
    spoon: '<ellipse fill="#b5ced8" cx="80" cy="44" rx="29" ry="36"/><rect fill="#b5ced8" x="70" y="78" width="20" height="72" rx="10"/>',
    flower: '<path fill="none" stroke="#5d9a80" stroke-width="9" d="M80 72v80m0-21-28-22m28 6 25-25"/><g fill="#f4afc3"><circle cx="80" cy="27" r="23"/><circle cx="49" cy="52" r="23"/><circle cx="62" cy="85" r="23"/><circle cx="101" cy="84" r="23"/><circle cx="113" cy="48" r="23"/></g><circle fill="#ffd477" cx="81" cy="56" r="21"/>',
    paper: '<path fill="#fff8df" d="M35 14h66l29 30v103H35Z"/><path fill="#c9d9df" d="M101 14v30h29"/><path fill="none" d="M51 68h61M51 89h61M51 110h38"/>',
  };
  const drawing = (name) => {
    if (!Object.hasOwn(shapes, name)) throw new Error('없는 문제 그림: ' + name);
    return shapes[name];
  };
  function icon(name, shadow = false) {
    return '<svg class="object-art' + (shadow ? ' shadow-art' : '') + '" viewBox="0 0 160 160" aria-hidden="true"><g stroke="#3d5361" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">' + drawing(name) + '</g></svg>';
  }
  const place = (name, x, y, size = 80) => '<svg x="' + x + '" y="' + y + '" width="' + size + '" height="' + size + '" viewBox="0 0 160 160"><g stroke="#3d5361" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">' + drawing(name) + '</g></svg>';
  const sun = '<circle cx="204" cy="30" r="20" fill="#ffd677"/>';
  const rain = '<path d="m32 50-8 18m50-18-8 18m50-18-8 18m50-18-8 18m50-18-8 18" stroke="#72b4d5" stroke-width="6" stroke-linecap="round"/>';
  const hand = '<path d="M38 146v-24l-8-12q-5-9 3-11l15 12V78q0-12 9-10v35-37q10-10 16 1v36-28q8-9 15 0v30-20q10-7 16 5v34q-2 14-13 22" fill="#f5c69f" stroke="#765d53" stroke-width="4"/>';
  const scenes = {
    'balloon-before': place('balloon', 128, 45, 85) + '<circle cx="47" cy="79" r="33" fill="#f3c49c" stroke="#846b59" stroke-width="3"/><path d="M14 69q-7-43 39-30 18 3 24 23" fill="#635363"/><circle cx="59" cy="73" r="4" fill="#524652"/><circle cx="74" cy="88" r="5" fill="#a4776b"/><path d="M86 88h42m-8-9 10 9-10 9" stroke="#77afbf" stroke-width="4" fill="none"/><path d="M20 116h58v39H20Z" fill="#8bc5d4"/>',
    'balloon-after': place('balloon', 53, 6, 150),
    'seed-before': '<path d="M20 131h200" stroke="#ac8566" stroke-width="23"/><ellipse cx="118" cy="122" rx="12" ry="8" fill="#805e46"/>' + place('watering', 30, 17, 87) + '<path d="m90 75 20 28m-4-34 20 28" stroke="#73b4d2" stroke-width="5"/>',
    'seed-after': sun + '<path d="M20 133h200" stroke="#ac8566" stroke-width="22"/><path d="M119 132V72" stroke="#70a787" stroke-width="8"/><path d="M119 94Q53 98 73 58q40-6 46 36m0-12q0-46 48-40 16 41-48 40" fill="#91c698" stroke="#568e74" stroke-width="4"/>',
    'rain-before': '<path d="M35 42q-13-27 19-27 12-25 38-6 30-6 37 18 29 1 24 25H35Z" fill="#a4b8d7"/>' + rain,
    'rain-after': rain + '<ellipse cx="120" cy="120" rx="91" ry="23" fill="#91cce0" stroke="#548da8" stroke-width="4"/><path d="M63 120q47-16 92 0" fill="none" stroke="#ddf6fc" stroke-width="5"/>',
    'ice-before': sun + '<path d="m78 60 62-12 22 17v66l-62 13-22-18Z" fill="#b6e2ef" stroke="#608da5" stroke-width="5"/><path d="m78 60 22 17 62-12M100 77v67" fill="none" stroke="#608da5" stroke-width="4"/>',
    'ice-after': sun + '<ellipse cx="120" cy="129" rx="80" ry="20" fill="#a3dbe9"/><path d="m100 91 29-7 15 13v24l-30 7-14-12Z" fill="#c7e9f4" stroke="#6d9fb4" stroke-width="4"/>',
    'shirt-before': sun + '<path d="M12 47h216" stroke="#758991" stroke-width="5"/><path d="m95 49-35 20 13 29 19-12v54h58V86l19 12 13-29-35-20q-26 21-52 0Z" fill="#83aedd" stroke="#476a90" stroke-width="4"/><path d="m107 91-4 19m30-14-4 19m-30 31-3 9m37-9-3 9" stroke="#5b94ca" stroke-width="5"/>',
    'shirt-after': sun + '<path d="M12 47h216" stroke="#758991" stroke-width="5"/><path d="m95 49-35 20 13 29 19-12v54h58V86l19 12 13-29-35-20q-26 21-52 0Z" fill="#b1d7ee" stroke="#476a90" stroke-width="4"/><path d="m45 111 8-12m131 18 12-4" stroke="#e7bd5c" stroke-width="5"/>',
    'umbrella-before': rain + place('rabbit', 78, 70, 80),
    'umbrella-after': rain + place('rabbit', 78, 70, 80) + place('umbrella', 56, 13, 125),
    'torch-before': '<rect x="10" y="8" width="220" height="145" rx="18" fill="#364b65"/>' + place('rabbit', 70, 54, 92),
    'torch-after': '<rect x="10" y="8" width="220" height="145" rx="18" fill="#364b65"/><path d="m41 106 150-73v116Z" fill="#fff0b4"/>' + place('rabbit', 132, 55, 84) + place('torch', 12, 86, 64),
    'scissors-before': place('paper', 65, 15, 135) + '<path d="M138 48v90" stroke="#e78f94" stroke-width="3" stroke-dasharray="6 5"/>',
    'scissors-after': place('paper', 16, 22, 104) + place('scissors', 119, 46, 101) + '<path d="M123 23h25v71h-25Z" fill="#fff8df" stroke="#3d5361" stroke-width="4"/>',
    'watering-before': '<g transform="rotate(26 135 145)" opacity=".7">' + place('flower', 75, 24, 120) + '</g><path d="M65 145h127" stroke="#b19a79" stroke-width="16"/><path d="m87 138 10 10-8 10m60-20-8 8 8 12" stroke="#7d684d" stroke-width="3" fill="none"/>',
    'watering-after': place('flower', 98, 26, 124) + place('watering', 11, 19, 92) + '<path d="m84 82 21 27m-3-34 21 27" stroke="#6aafd1" stroke-width="5"/>',
    'soap-before': hand + '<g fill="#9b7c60"><circle cx="61" cy="119" r="8"/><circle cx="84" cy="133" r="5"/><circle cx="53" cy="92" r="4"/></g>',
    'soap-after': hand + place('soap', 113, 36, 104) + '<g fill="#c2e4ef" stroke="#6da6bd" stroke-width="2"><circle cx="64" cy="120" r="13"/><circle cx="91" cy="107" r="8"/><circle cx="103" cy="138" r="10"/></g>',
    'cup-empty': place('cup', 60, 18, 130),
    'tree': place('tree', 53, 8, 147),
  };
  function scene(key) {
    return '<svg class="scene-art" viewBox="0 0 240 160" aria-hidden="true"><rect x="2" y="2" width="236" height="156" rx="18" fill="#f2f8e9"/>' + (scenes[key] || place(key, 50, 8, 145)) + '</svg>';
  }
  const pictures = {
    rainbow: '<rect width="240" height="240" fill="#d1edf1"/><g fill="none" stroke-width="23"><path d="M17 217V124a103 103 0 0 1 206 0v93" stroke="#e69cae"/><path d="M43 217v-93a77 77 0 0 1 154 0v93" stroke="#f6cf76"/><path d="M69 217v-93a51 51 0 0 1 102 0v93" stroke="#8ac49c"/></g><path d="M0 199q17-29 36 0 29-15 43 12 26-4 33 29H0m240-26q-25-33-45-4-23-7-30 30h75" fill="#fffbed"/>',
    butterfly: '<rect width="240" height="240" fill="#e3eed4"/><g fill="#d3b1de" stroke="#605980" stroke-width="5"><path d="M113 115C38-44-48 57 66 128-30 240 87 284 115 143M127 115c75-159 161-58 47 13 96 112-21 156-49 15"/></g><path d="M120 66v125m-3-124-23-36m29 36 23-36" stroke="#6d637e" stroke-width="12" stroke-linecap="round"/><g fill="#f8ce7b"><ellipse cx="51" cy="78" rx="27" ry="36"/><ellipse cx="189" cy="78" rx="27" ry="36"/><circle cx="70" cy="184" r="21"/><circle cx="170" cy="184" r="21"/></g>',
    flower: '<rect width="240" height="240" fill="#d6edf0"/><path d="M128 112v128m0-37L59 169m69 51 65-33" stroke="#5a9879" stroke-width="13"/><path d="M112 199Q39 212 40 151q65 0 72 48m28 21q52 13 68-53-56-3-68 53" fill="#8fc297"/><g fill="#f0adc0" stroke="#af6986" stroke-width="4"><circle cx="122" cy="33" r="32"/><circle cx="71" cy="75" r="38"/><circle cx="100" cy="125" r="34"/><circle cx="159" cy="120" r="34"/><circle cx="174" cy="66" r="37"/></g><circle cx="124" cy="78" r="32" fill="#ffd777" stroke="#b29252" stroke-width="5"/>',
    car: '<rect width="240" height="240" fill="#e3eed4"/><path d="M0 220h240" stroke="#a6b2b0" stroke-width="24"/><path d="m18 134 37-70h103l37 70 31 10v57H14v-57Z" fill="#eaa0ae" stroke="#654e69" stroke-width="6"/><path d="m69 79-25 53h64V79Zm55 0v53h54l-26-53Z" fill="#bde2ed" stroke="#654e69" stroke-width="5"/><circle cx="59" cy="196" r="30" fill="#5c7186"/><circle cx="184" cy="196" r="30" fill="#5c7186"/><circle cx="59" cy="196" r="12" fill="#e5e9df"/><circle cx="184" cy="196" r="12" fill="#e5e9df"/><path d="M19 151h25m156 0h24" stroke="#ffd77b" stroke-width="12"/>',
    house: '<rect width="240" height="240" fill="#d3eaf0"/><path d="M30 102h181v138H30Z" fill="#f6d58f" stroke="#7d6a55" stroke-width="6"/><path d="M9 110 119 12l112 98Z" fill="#d79cac" stroke="#7d6a55" stroke-width="6"/><path d="M139 158h48v82h-48Z" fill="#9fc2c4" stroke="#7d6a55" stroke-width="5"/><path d="M53 128h55v55H53Z" fill="#d6edf3" stroke="#7d6a55" stroke-width="5"/><path d="M80 128v55m-27-27h55" stroke="#7d6a55" stroke-width="4"/><circle cx="178" cy="201" r="5" fill="#f6d58f"/>',
  };
  function puzzle(name, crop) {
    if (!Object.hasOwn(pictures, name)) throw new Error('없는 퍼즐 그림: ' + name);
    const x = crop === undefined ? 0 : (crop % 2) * 120;
    const y = crop === undefined ? 0 : Math.floor(crop / 2) * 120;
    const size = crop === undefined ? 240 : 120;
    return '<svg class="puzzle-art" viewBox="' + [x, y, size, size].join(' ') + '" aria-hidden="true">' + pictures[name] + '</svg>';
  }
  return { icon, scene, puzzle };
})();
