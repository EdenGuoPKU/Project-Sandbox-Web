'use strict';
// 三翼、东向礼院与西侧中央椭圆厅。拱廊、色彩和尺寸是缩略画法。
function drawSlavkov(c){
  const roof=['#7b8787','#556467','#394549','#c5c6b1'];
  const tile=['#bd7149','#a45237','#763624','#f5b581'];
  const wing=(x,y,w,d,a,h,colors=roof)=>estateBlock(c,x,y,w,d,a,h,colors,true);
  poly(c,[-12,-10,12,-10,15,-7,15,13,-8,13,-12,10],'#442e1d61');
  c.fillStyle='#e4cf9e';c.fillRect(-12,-10,24,20);
  line(c,[-8,0,10,0],'#f9e3b4',2.7);
  for(const y of [-3.46,3.46]){
    c.fillStyle='#8b8a54';c.fillRect(-4,y-1.34,11,2.68);
    c.strokeStyle='#656637';c.lineWidth=.21;c.strokeRect(-4,y-1.34,11,2.68);
    for(const x of [-3,0,3,6])oval(c,x,y,.61,.57,'#566039');
  }
  oval(c,1,0,2.28,1.74,'#a88656');oval(c,1,0,1.96,1.5,'#f4e2bb');
  oval(c,1,0,1.56,1.19,'#7e9993');oval(c,1,0,.61,.5,'#f8e2b3');
  function corner(x,y){
    wing(x,y,5.4,4.6,0,3.44);
    poly(c,[x-2.1,y-1.22,x,y-2.49,x+2.1,y-1.22],'#f6e3bc','#745637',.11);
    oval(c,x,y-1.69,.35,.28,'#916844');
    for(const s of [-1,1])line(c,[x+s*1.83,y-1.2,x+s*1.83,y+2.22],'#fff0c9',.31);
  }

  // 北翼在后。拱廊覆盖通用翼楼的窗带，避免窗框出现在拱洞之间。
  wing(0,-8,23,4,0,2.68,tile);
  c.fillStyle='#efdfb7';c.fillRect(-6.35,-8.59,12.7,2.52);
  for(let x=-5;x<=5;x+=2){
    c.fillStyle='#715139';c.fillRect(x-.76,-7.25,1.52,1.28);oval(c,x,-7.25,.76,.79,'#715139');
  }
  // 西北角与西翼连成一体，交接面没有外露山墙。
  wing(-9,-8,5.4,4.6,0,3.44);corner(9,-8);

  // 西翼脊线接入两端角楼。圆厅从西翼屋面起，和 estateWing 一样按 (x,y-z) 投影。
  const eave=3.16;
  wing(-9,0,13.8,5.34,pi/2,eave,tile);
  const ring=(rx,ry,z)=>Array.from({length:16},(_,i)=>{
    const a=i*TAU/16;
    return [-9+rx*Math.cos(a),ry*Math.sin(a)-z];
  });
  const base=ring(3.7,4.2,eave),lip=ring(3.7,4.2,4.54),cap=ring(1.58,2.02,5.9);
  // 仅前半圈墙面可见，墙脚沿下层屋面收口。
  for(let i=0;i<8;i++){
    const a=lip[i],b=lip[i+1];
    poly(c,[...a,...b,...base[i+1],...base[i]],i<3?'#ccac79':'#efdcb4','#795636',.07);
    if(i>0&&i<7){
      const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;
      line(c,[x,y+.4,x,y+1.05],'#614231',.26);
    }
    line(c,[...a,...b],'#ffe7b7',.15);
  }
  // 斜屋面按坡向分色，折线从同一个檐口收向顶脊。
  for(let i=0;i<16;i++){
    const j=(i+1)%16,a=(i+.5)*TAU/16,light=-Math.cos(a)-Math.sin(a);
    const shade=light>.5?0:light<-.5?2:1;
    poly(c,[...lip[i],...lip[j],...cap[j],...cap[i]],roof[shade],'#393737',.07);
    line(c,[...lip[i],...cap[i]],'#e0d4ad99',.07);
  }
  for(let i=0;i<16;i++){
    const j=(i+1)%16;
    const ridge=k=>[-9,-6.34+1.04*Math.sin(k*TAU/16)];
    poly(c,[...cap[i],...cap[j],...ridge(j),...ridge(i)],i<4||i>=12?roof[1]:roof[0],'#49453e77',.05);
    line(c,[...cap[i],...cap[j]],'#dcc594',.084);
  }
  line(c,[-9,-7.38,-9,-5.3],roof[3],.13);

  wing(0,8,23,4,0,2.6,tile);
  corner(-9,8);corner(9,8);
  for(const s of [-1,1]){
    line(c,[11.3,s*5.7,11.3,s*1.45],'#594c35',.49);
    line(c,[11.1,s*5.7,11.1,s*1.45],'#f8dfa4',.23);
    oval(c,11.3,s*1.5,.56,.56,'#8c7146');oval(c,11.2,s*1.4,.43,.43,'#f8e3bc');
  }
}
