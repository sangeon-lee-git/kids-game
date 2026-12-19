'use strict';
const activity=Interaction.memory({deck:()=>Park.shuffled([['umbrella','우산'],['key','열쇠'],['fish','물고기'],['star','별'],['train','기차'],['cup','컵']].map(([id,label])=>({id,label,answer:id,prompt:'그림과 그림자의 짝을 찾아 줘!',voice:'memory-match'})))},'shadow');
