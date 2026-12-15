'use strict';
// 可复用的中欧初冬建筑绘制函数。原点位于建筑落地点，角度顺时针。
// 地图单位为 10 米；调用方可先用 Canvas scale 将地图单位换成输出像素。
function architectureSeed(seed) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296);
}

// Extrude the visible sides of the rotated footprint in screen space.
// Roof, eaves and windows all use the same projected corners.
function estateWing(c,w,h,a,z,colors,grand=false) {
  const cs=Math.cos(a),sn=Math.sin(a), ink='#533a2a';
  const point=(x,y,e=0)=>[x*cs-y*sn,x*sn+y*cs-e];
  const foot=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>point(u*w/2,v*h/2));
  const rise=grand?1:.58;
  const ridge=[-1,1].map(sign=>point(sign*(w/2-h*.29),0,z+rise));
  const faces=[];
  for(let i=0;i<4;i++){
    const [x,y]=foot[i],[u,v]=foot[(i+1)%4],dx=u-x,dy=v-y;
    if(dx<-.03){
      const wall=dy<0?'#c4ab81':'#efdfb7';
      poly(c,[x,y,u,v,u,v-z,x,y-z],wall,ink,.105);
      const count=Math.max(1,Math.round(-dx/(grand?1.48:1.64)));
      for(let j=0;j<count;j++){
        const t=(j+.5)/count,xx=x+dx*t,yy=y+dy*t;
        const door=!grand&&j===Math.floor(count/2);
        c.fillStyle='#584638';c.fillRect(xx-.19,yy-z*.76,.38,door?z*.76:z*.46);
        if(grand){
          line(c,[xx-.3,yy-z*.8,xx+.3,yy-z*.8],'#fff0ce',.14);
          line(c,[xx,yy-z*.76,xx,yy-z*.26],'#d6be91',.065);
        }
      }
    }
    const l=[x,y-z],r=[u,v-z],p=ridge[i===0||i===3?0:1],q=ridge[i<2?1:0];
    const light=(dx-dy)/Math.hypot(dx,dy);
    faces.push({l,r,p,q,shade:light>.34?0:light<-.34?2:1,order:y+v});
  }
  for(const {l,r,p,q,shade} of faces.sort((a,b)=>a.order-b.order)){
    poly(c,[...l,...r,...q,...p],colors[shade],ink,.09);
    const n=Math.round(Math.hypot(r[0]-l[0],r[1]-l[1])/.42);
    for(let j=1;j<n;j++){
      const t=j/n;
      line(c,[mix(l[0],r[0],t),mix(l[1],r[1],t),mix(p[0],q[0],t),mix(p[1],q[1],t)],
        j%3?'#41221242':'#ffdf9b50',.056);
    }
    line(c,[...l,...r],shade?'#422a1c':'#ffdaa0',.1);
  }
  line(c,[...ridge[0],...ridge[1]],colors[3],.16);
  if(!grand){
    const [x,y]=point(w*.22,0,z+rise);
    c.fillStyle='#e4c099';c.strokeStyle=ink;c.lineWidth=.08;
    c.fillRect(x-.2,y-.49,.4,.72);c.strokeRect(x-.2,y-.49,.4,.72);
    line(c,[x-.28,y-.49,x+.28,y-.49],ink,.17);
  }
}
function drawCottage(c,w,h,a,seed){
  const r=architectureSeed(seed)();
  const colors=r<.16?['#c6a86b','#a68249','#866535','#f9da95']:
    r<.32?['#8b8977','#737366','#565146','#cfc09f']:
    r<.7?['#cc8151','#ae5a37','#7f422e','#f3b67d']:['#ac6548','#924735','#733b2a','#eda87a'];
  c.save();c.translate(1.14,1.26);c.rotate(a);c.fillStyle='#37261160';
  c.fillRect(-w/2-.17,-h/2-.16,w+.4,h+.46);c.restore();
  estateWing(c,w,h,a,1.04,colors);
}

function drawChurch(c) {
  c.save();
  poly(c,[-7,2,4,2,5,-2,8,1,8,5,-2,5,-4,4],'#3b27195e');
  const roof=['#bc7450','#a4583d','#733a2e','#efb987'];
  estateWing(c,10.7,5.3,0,1.85,roof,true);
  poly(c,[-7,-4,-4,-4,-4,2.6,-7,2.6],'#f5e1b6','#594331',.14);
  poly(c,[-4,-4,-3,-5,-3,1.6,-4,2.6],'#bb986a','#594331',.13);
  poly(c,[-7.5,-4,-5.4,-9.4,-5.4,-3.7],'#769280','#3a4d45',.12);
  poly(c,[-5.4,-3.7,-5.4,-9.4,-3,-4],'#374f48','#304338',.15);
  line(c,[-5.4,-9.4,-5.4,-10.5],'#644a2a',.15);line(c,[-5.8,-10.12,-5,-10.12],'#644a2a',.12);
  oval(c,-5.5,-2.31,.76,.76,'#674632');oval(c,-5.5,-2.31,.61,.61,'#f5dda6');
  line(c,[-5.5,-2.8,-5.5,-2.3,-5.14,-2.04],'#44372b',.11);
  c.fillStyle='#594630';c.fillRect(-6.01,1,1,1.6);oval(c,-5.51,1,.5,.52,'#594630');
  line(c,[-7,-.8,-4,-.8],'#a78960',.16);
  c.restore();
}

function drawBridge(c, len = 11, width = 4, a = 0) {
  c.save();c.translate(.66,1.1);c.rotate(a);c.fillStyle='rgba(39,34,27,.24)';c.fillRect(-len/2,-width/2,len,width);c.restore();
  c.save();c.rotate(a);
  poly(c,[-len/2,-width/2,len/2,-width/2,len/2,width/2,-len/2,width/2],'#8a7b63','#554b3d',.17);
  poly(c,[-len/2+.4,-width/2+.3,len/2-.4,-width/2+.3,len/2-.4,width/2-.3,-len/2+.4,width/2-.3],'#d1c19e','#6d604d',.12);
  for(let x=-len/2+.62;x<len/2-.2;x+=.62)line(c,[x,-width/2+.36,x,width/2-.36],'rgba(81,68,51,.31)',.06);
  line(c,[-len/2+.35,0,len/2-.35,0],'rgba(120,96,65,.28)',.09);
  for(const y of [-width/2,width/2]){
    poly(c,[-len/2,y-.17,len/2,y-.17,len/2,y+.17,-len/2,y+.17],'#b8a986','#615746',.09);
    line(c,[-len/2,y-.13,len/2,y-.13],'#eee0bd',.09);
    for(let x=-len/2+.35;x<len/2;x+=2.15)poly(c,[x-.12,y-.23,x+.12,y-.23,x+.12,y+.23,x-.12,y+.23],'#c6b58f','#796b52',.07);
  }
  for(const x of [-len/2,len/2])poly(c,[x-.31,-width/2-.12,x+.31,-width/2-.12,x+.31,width/2+.12,x-.31,width/2+.12],'#a3916c','#594f40',.1);
  c.restore();
}
