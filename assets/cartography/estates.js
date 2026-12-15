'use strict';
// 与 B1 共用屋面、透视和投影方向。院门、磨轮等按读图需要放大。
function estateBlock(c,x,y,w,d,a,h,roof,grand=false){
  c.save();c.translate(x,y);estateWing(c,w,d,a,h,roof,grand);c.restore();
}

function drawPostHouse(c){
  const tile=['#bd734a','#a14f32','#773825','#f9b179'];
  const shingle=['#928574','#726659','#5c4c40','#d5ba8c'];
  poly(c,[-10,-6,10,-6,12,-4,12,7,-6,7,-10,5],'#452e1b54');
  c.fillStyle='#dcc396';c.fillRect(-10,-6,20,11);
  estateBlock(c,0,-4,19,3.9,0,1.31,shingle);
  for(const s of [-1,1]){
    estateBlock(c,8.4*s,0,8.8,3.2,pi/2,1.38,tile);
    line(c,[s*6.4,-1.6,s*6.4,2.2],'#724c30',.29);
    for(const y of [-1.6,.3,2.2])oval(c,s*6.4,y,.28,.28,'#62402a');
  }
  oval(c,3,0,1.16,.89,'#74583d');oval(c,3,0,.86,.61,'#8c9b8e');
  estateBlock(c,0,4.3,20,4,0,1.96,tile,true);
  estateBlock(c,0,3.9,4.8,4.8,0,2.67,tile,true);
  c.fillStyle='#4b3225';c.fillRect(-1,4.83,2,1.55);oval(c,0,4.83,1,.9,'#4b3225');
  for(const x of [-1.44,1.44])line(c,[x,3.8,x,6.3],'#eedab0',.48);
  // 柱旁的黑金邮号招牌
  line(c,[2.1,6.6,2.1,3.7,3.5,3.7],'#4b3627',.18);
  c.fillStyle='#3c3327';c.fillRect(2.3,3.8,1.2,1.16);
  oval(c,2.9,4.4,.42,.36,'#eec261');oval(c,2.9,4.4,.24,.2,'#3c3327');
}

// 仅随水系显示的引水槽，向西接回堤下水道。
function drawMillFlume(c){
  const path=[-7.2,-3.6,-5.38,-1.3,-5.56,1.68,-10.8,3.06];
  line(c,path,'#705333',1.69);line(c,path,'#bda477',1.33);
  line(c,path,'#5d8083',1.02);line(c,path,'#b7c7b5',.22);
}

function drawWatermill(c){
  const roof=['#bd754a','#9d5532','#733f28','#fdc085'];
  poly(c,[-4,-2,4,-2,6,0,6,4,-2,4,-4,2],'#43311d61');
  estateBlock(c,5,1.5,5,3,pi/2,1.1,['#a78b67','#847054','#65523b','#f4d69a']);
  estateBlock(c,0,0,8,4.8,0,2.08,roof);
  c.fillStyle='#523822';c.fillRect(-.46,1,.92,1.42);
  line(c,[-4.2,1,-6.4,1],'#523522',.56);
  c.save();c.translate(-5.1,.83);c.scale(.51,1);
  for(const x of [-.54,.54]){
    c.beginPath();c.arc(x,0,2.34,0,TAU);c.strokeStyle='#553823';c.lineWidth=.46;c.stroke();
    for(let i=0;i<10;i++){
      const a=i*TAU/10,u=2.34*Math.cos(a),v=2.34*Math.sin(a);
      line(c,[x,0,x+u,v],'#6b472e',.19);
      if(x>0)line(c,[u-.7,v,u+.7,v],'#cf985b',.33);
    }
  }
  oval(c,.54,0,.52,.4,'#483322');c.restore();
}
