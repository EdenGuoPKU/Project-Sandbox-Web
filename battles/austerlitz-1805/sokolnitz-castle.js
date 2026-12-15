'use strict';
// 索科尔尼茨城堡的巴洛克围院示意，地图占地约 24 × 16 单位（每单位 10 米）。
// 表现四翼围院、南门和早期庄园式轮廓，不复原后世新哥特改建。
function drawSokolnitzCastle(c) {
  c.save();
  const roof=['#b65e3b','#9c442b','#783829','#fab580'];
  function wing(x,y,w,d,a,h){
    c.save();c.translate(x,y);estateWing(c,w,d,a,h,roof,true);c.restore();
  }
  poly(c,[11,-8,14.4,-5.4,14.4,10.7,-9.5,10.7,-12,8,11,8],'#412d1d61');
  c.fillStyle='#d9c9a0';c.fillRect(-11,-7,22,14);
  c.fillStyle='#6c593c56';c.fillRect(-9,-5,17,3.2);c.fillRect(-9,-4,3,9);
  for(const sign of [-1,1]){
    c.fillStyle='#83834f';c.fillRect(sign*4-1.96,-1.1,3.92,3.8);
    c.strokeStyle='#f5deac';c.lineWidth=.19;c.strokeRect(sign*4-1.65,-.8,3.3,3.2);
    oval(c,sign*4,.8,.72,.72,'#525c39');
  }
  oval(c,0,.6,1.2,1,'#786346');oval(c,0,.6,.98,.8,'#a2b6a4');oval(c,0,.6,.36,.36,'#ead8ad');
  wing(0,-5.9,23.8,4.4,0,2.1);
  wing(-9.9,.4,12.5,4,Math.PI/2,1.9);
  wing(9.9,.4,12.5,4,Math.PI/2,2.6);
  wing(0,6.5,23.8,3.7,0,2.15);
  wing(0,6,5.4,4.9,0,3.14);
  poly(c,[-2.87,5.29,0,3.46,2.87,5.29],'#f3deb2','#71583b',.13);
  oval(c,0,4.65,.52,.41,'#916844');
  for(const x of [-1.7,1.7]){
    line(c,[x,5.4,x,8.47],'#906e4a',.61);
    line(c,[x-.08,5.4,x-.08,8.47],'#fce6bf',.41);
  }
  c.fillStyle='#443125';c.fillRect(-1.13,6.78,2.26,1.7);oval(c,0,6.78,1.13,1.09,'#443125');
  line(c,[-.87,8.43,-.87,6.57],'#ab7646',.25);line(c,[.88,8.43,.88,6.57],'#96623f',.25);
  for(const y of [-9.1,2.9])for(const x of [-8,-5,5,8]){
    c.fillStyle='#e3bf8e';c.fillRect(x-.28,y-.7,.55,.91);
    line(c,[x-.36,y-.7,x+.36,y-.7],'#643520',.22);
  }
  c.restore();
}
