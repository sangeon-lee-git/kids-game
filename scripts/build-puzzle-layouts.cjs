// Rebuild the reviewed layout candidates after changing puzzle art.
const fs = require('node:fs');
const sharp = require('sharp');
const dir = 'games/thinking/picture-pieces/';
const names = ["car","rainbow","butterfly","flower","house","bus","firetruck","train","giraffe","elephant","whale","penguin","trex","triceratops","stegosaurus","brachiosaurus","rocket","spaceship","rover","astronaut","excavator","bulldozer","crane","dumptruck"];
const labels = '자동차 무지개 나비 꽃 집 버스 소방차 기차 기린 코끼리 고래 펭귄 티라노사우루스 트리케라톱스 스테고사우루스 브라키오사우루스 로켓 우주선 달탐사차 우주인 굴착기 불도저 크레인 덤프트럭'.split(' ');
const patterns = [
  ['0','1','2','3'],
  ['01','23','02','13','03','12'],
  ['046','148','257','036','157','248','347','456','138','057'],
  ['4157','4078','1357','4326','4580','1468','0375','2573','0148','4562'],
];
function seams(pixels,n) {
  const w=384/n;
  const rows=Array.from({length:n*n},(_,i)=>i);
  const offsets=[-n,1,n,-1];
  function edge(i,side) {
    const line=[];
    for(let j=2;j<w-2;j+=2) {
      const x=(i%n)*w+[j,w-1,j,0][side];
      const y=Math.floor(i/n)*w+[0,j,w-1,j][side];
      const p=(y*384+x)*3;
      line.push(...pixels.subarray(p,p+3));
    }
    return line;
  }
  const edges=rows.map(i=>offsets.map((_,side)=>edge(i,side)));
  function difference(a,b) {
    return a.reduce((sum,v,i)=>sum+Math.abs(v-b[i]),0)/a.length;
  }
  // Each triple contains the target then two candidates. Only compare visible seams.
  return pattern=>{
    const order=Array.from(pattern,Number);
    let result='';
    for(const [step,key] of order.entries()) {
      const sides=[0,1,2,3].filter(s=>{
        const neighbor=key+offsets[s];
        return rows.includes(neighbor) && (s%2===0 || Math.floor(neighbor/n)===Math.floor(key/n))
          && !order.slice(step).includes(neighbor);
      });
      if(!sides.length) return '';
      function score(i) {
        return Math.max(...sides.map(s=>difference(edges[i][s],edges[key+offsets[s]][(s+2)%4])));
      }
      const threshold=score(key)+18;
      const choices=rows.filter(i=>!order.slice(0,step+1).includes(i) && score(i)>threshold);
      if(choices.length<2) return '';
      choices.sort((a,b)=>order.length===1?score(b)-score(a):score(a)-score(b));
      result+=String(key)+choices.slice(0,2).join('');
    }
    return result;
  };
}
(async()=>{
  const lines=[];
  for(const [slot,name] of names.entries()) {
    const image=slot<5 ? sharp(dir+'tiles.png').extract({left:slot%3*512,top:Math.floor(slot/3)*512,width:512,height:512})
      : sharp(dir+'art/'+name+'.webp');
    const pixels=await image.resize(384,384).removeAlpha().raw().toBuffer();
    const lists=patterns.map((group,index)=>{
      const encode=seams(pixels,index<2?2:3);
      const layouts=group.map(p=>encode(p)||encode([...p].reverse().join(''))).filter(Boolean);
      return layouts.join(' ');
    });
    console.log(name,...lists.map(s=>s.split(' ').filter(Boolean).length));
    lines.push('  '+JSON.stringify([name,labels[slot],...lists])+',');
  }
  const path=dir+'game.js';
  const source=fs.readFileSync(path,'utf8');
  fs.writeFileSync(path,source.replace(/const pictures = \[[\s\S]*?\];/,'const pictures = [\n'+lines.join('\n')+'\n];'));
})();
