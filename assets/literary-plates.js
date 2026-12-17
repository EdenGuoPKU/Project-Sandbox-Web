'use strict';

// 仅作本书装饰。各纹样均在同一方形版心内绘制，不冒充历史国玺。
const literaryPlates = (() => {
  const repeat = (n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const mirror = svg=>svg+'<g transform="scale(-1 1)">'+svg+'</g>';
  const path = d=>'<path d="'+d+'"/>';
  const lines = (d,w=1)=>'<path d="'+d+'" stroke-width="'+w+'" fill="none" stroke="currentColor"/>';
  const group = (transform,str)=>'<g transform="'+transform+'">'+str+'</g>';
  const svg = (body,box='-120 -120 240 240')=>'<svg aria-hidden="true" viewBox="'+box+'" fill="currentColor">'+body+'</svg>';
  const stars = repeat(13,i=>group('rotate('+(-66+i*11)+') translate(0 -102) scale(.84)',path('M0 -5L1 -1 5 -1 2 1 3 5 0 2 -3 5 -2 1 -5 -1 -1 -1Z')));
  const circle = (r,w=1)=>'<circle r="'+r+'" fill="none" stroke="currentColor" stroke-width="'+w+'"/>';
  const leaf = path('M0 0Q-8 -3 -6 -17Q2 -10 0 0M1 -1Q3 -12 12 -14Q10 -5 1 -1');
  const laurel = mirror(path('M8 105Q-87 93 -104 -6Q-80 91 9 102Z')+
    repeat(15,i=>group('rotate('+(-9-i*5.9)+') translate(0 99) rotate(-79) scale(.88)',leaf))+
    path('M-100 -5Q-113 -16 -106 -35Q-96 -22 -100 -5M-96 1Q-98 -18 -89 -25Q-85 -10 -96 1'));
  const crown = mirror(path('M0 -10H-17L-23 -26L-12 -19L-9 -30L-5 -19L0 -29ZM0 -8H-17V-5H0Z')+
    lines('M-16 -13C-35 -33 -11 -39 0 -36M-10 -13Q-20 -32 0 -36',1.7))+
    lines('M0 -32V-46M-4 -42H4',2);
  const head = path('M-3 -13Q-24 -20 -23 -38L-32 -36Q-29 -44 -39 -42L-48 -39Q-50 -46 -43 -48L-39 -51Q-33 -55 -20 -50L-10 -52L-16 -46L-9 -45L-14 -42Q-14 -36 -4 -28L-9 -29L-1 -20L-10 -24Z M-38 -48L-31 -46L-29 -49Z')+
    lines('M-45 -40Q-39 -37 -33 -41M-43 -38Q-50 -32 -53 -39',1.6);
  const plume = (i,r)=>group('rotate('+r+') scale('+(1-i*.045)+' 1)',
    path('M-7 1Q-29 -6 -64 -7Q-75 -7 -90 -16Q-86 -6 -72 -3Q-50 2 -7 1M-22 -2Q-57 -3 -81 -9Q-66 -4 -22 -2'));
  function wing(angle) {
    return group('translate(-12 -7) rotate('+angle+')',
      repeat(10,i=>plume(i,14-i*9))+
      path('M0 -1Q-12 -23 -45 -11L-65 -10Q-42 4 -30 3L-49 5Q-40 13 -22 9L-35 17Q-29 21 -14 17L-20 30Q-3 22 0 -1')+
      repeat(4,i=>group('rotate('+(-i*14)+') translate(-30 9) scale(.6)',path('M0 -9L-32 -5Q-21 4 0 -3Z'))));
  }
  const tail = repeat(7,i=>group('rotate('+(-39+i*13)+')',path('M0 30Q-10 60 -3 74L0 79L3 74Q10 60 0 30M0 51L1 71L0 74L-1 71Z')));
  const shield = lines('M0 -17Q13 -17 24 -12L22 16Q22 33 0 43Q-22 33 -22 16L-24 -12Q-13 -17 0 -17Z',3)+
    lines('M0 -12Q11 -12 19 -9L17 15Q17 29 0 37Q-17 29 -17 15L-19 -9Q-11 -12 0 -12Z');
  const flash = mirror(path('M-18 34L-37 48 -39 39 -64 62 -46 53 -48 62Z')+
    lines('M-13 34L-31 46L-24 55M-35 44L-27 56M-39 47L-31 58',2.4));
  const arms = {
    fr:stars+laurel+mirror(wing(31))+tail+flash+group('translate(4 -1) scale(.89)',head)+
       group('translate(0 -49) scale(.84)',crown)+shield+
       path('M-14 -4H-5L8 14V-2L4 -4H15L11 -2V26H8L-9 3V23L-5 25H-16L-12 23V-2Z'),
    ru:stars+laurel+mirror(wing(9)+head+group('translate(-31 -54) scale(.45)',crown))+
       tail+flash+group('translate(0 -55) scale(.8)',crown)+shield+
       path('M0 -4L3 7 13 3 6 12 14 19 3 16 0 29 -3 16 -14 19 -6 12 -13 3 -3 7Z'),
    at:laurel+mirror(wing(19)+head)+tail+group('translate(0 -43) scale(1.3)',crown)+shield+
       path('M-16 -8Q0 -14 16 -8L15 3H-15ZM-15 16H15Q14 28 0 35Q-14 28 -15 16')+
       mirror(lines('M-22 28Q-74 48 0 56',1.5)+repeat(6,i=>group('rotate('+(-17-i*7)+') translate(0 54)',path('M0 -4L3 0 0 4 -3 0Z')))),
    civil:laurel+mirror(group('rotate(-22)',lines('M0 95Q-34 20 -9 -68',2)+
       repeat(8,i=>group('translate('+(-9-i*1.5)+' '+(-63+i*11)+') scale(1.25)',leaf))+
       path('M-8 -66Q-16 -75 -4 -91Q1 -75 -8 -66')))+
       repeat(8,i=>group('rotate('+(i*45)+')',path('M0 -11Q-17 -22 0 -43Q17 -22 0 -11M0 -14L2 -26L0 -35L-2 -26Z')))+circle(8,2)+
       mirror(path('M0 56Q-49 31 -36 56Q-34 64 -8 59L-34 78L-18 75L-15 82L0 61M-6 56Q-44 39 -32 54Z'))
  };
  const rose = [110,106,94,90,69,42].map(r=>circle(r)).join('')+
    repeat(120,i=>group('rotate('+i*3+')',lines('M0 -106V-'+(i%5?101:94))))+
    repeat(16,i=>group('rotate('+i*22.5+') scale('+(i%2?.5:i%4?.78:1)+')',
      lines('M0 -104L-11 -24 0 0 11 -24Z')+path('M0 -104L11 -24 0 0Z')))+circle(9,2);
  const flourish = svg(mirror(lines('M0 1Q-10 -9 -23 0T-37 -1Q-32 -5 -33 0M-39 0H-92')+
    path('M-10 0Q-33 -16 -37 -6Q-26 -8 -10 0M-10 0Q-15 8 -26 7L-16 2Z'))+
    path('M0 -8Q-1 -3 -6 0Q-1 3 0 8Q1 3 6 0Q1 -3 0 -8'),'-94 -11 188 22');
  return { stamp:id=>svg(id==='rose'?rose:arms[id]), flourish };
})();
