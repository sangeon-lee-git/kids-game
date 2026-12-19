'use strict';
const activity={
  deck:()=>Park.shuffled([['umbrella','우산','☂️','비를 안 맞으려면 무엇이 필요할까?'],['torch','손전등','🔦','어두운 곳을 비추려면 무엇이 필요할까?'],['scissors','가위','✂️','종이를 자르려면 무엇이 필요할까?'],['watering','물뿌리개','🌿','목마른 꽃에 물을 주려면?'],['soap','비누','🧼','더러운 손을 씻으려면 무엇이 필요할까?']].map(([id,label,icon,prompt])=>({id,label,icon,prompt,answer:id,voice:'tool-'+id}))),
  promptLines:(q,line)=>[line,['tool-walk','알맞은 도구를 찾아서 필요한 곳까지 가져가 보자.','battle']],
  show(q,ctx){const {board,el,picture,win,feedback}=ctx;
    const scene=picture(BattleArt.scene(q.id+'-before'),q.prompt,'scene-card');board.append(scene);
    const cells=Array.from({length:9},(_,i)=>({text:'·',label:'길 '+(i+1)}));
    const spots=Park.shuffled([0,2,8]);const correct=spots[0],goal=6;let carried=false;
    cells[correct]={art:BattleArt.icon(q.id),label:q.label};cells[spots[1]]={art:BattleArt.icon('spoon'),label:'숟가락'};cells[spots[2]]={art:BattleArt.icon('comb'),label:'빗'};cells[goal]={text:'🏁',label:'도구를 가져갈 곳',goal:true};
    const status=el('p','interaction-status','필요한 도구를 찾으세요.');board.append(status);
    Interaction.grid(ctx,{cells,columns:3,start:4,wrongMessage:'상황에 맞는 도구를 먼저 찾아 봐!',accept:index=>!(!carried&&(index===spots[1]||index===spots[2]||index===goal)),description:index=>index===correct||carried&&index===goal,onMove(index){if(index===correct&&!carried){carried=true;cells[index]={text:'·',label:'도구를 가져왔어요'};status.textContent=q.label+'를 찾았어요! 깃발까지 가요.';}return carried&&index===goal;},onFinish(){scene.innerHTML=BattleArt.scene(q.id+'-after');win();}});
    board.dataset.toolCell=correct;board.dataset.goalCell=goal;board.dataset.wrongCells=spots.slice(1).join(',');
  },
};
