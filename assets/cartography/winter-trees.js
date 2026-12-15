'use strict';
// Ground anchor at 50%, 50%. Each stamp includes the eastward shadow.
function winterTrees() {
  return Array.from({length:32},(_,i)=>{
    const s=document.createElement('canvas');
    s.width=s.height=128;
    const c=s.getContext('2d'),rand=architectureSeed((i+1)*78583);
    c.translate(64,64);c.scale(30,30);
    c.lineCap='round';
    const bare=i%4===0;
    const colors=[
      ['#3a4233','#63694e','#8e946b','#bbba85'],
      ['#584a32','#837044','#a28a50','#dbc182'],
      ['#45432f','#757041','#99905c','#d3bf83'],
      ['#3d473e','#586554','#7c886a','#a6ab80'],
      ['#493e30','#79573a','#9f7445','#c39961']
    ][i%5];
    let g=c.createRadialGradient(.53,.66,0,.53,.66,1.5);
    g.addColorStop(0,'#291e16aa');g.addColorStop(.62,'#3328184a');g.addColorStop(1,'#362b1600');
    c.fillStyle=g;c.fillRect(-1.1,-1.1,3.3,3.3);
    const dots=[],arms=[];
    for(let j=0;j<10;j++){
      let a=j*.628+rand()*.48;
      const branch=(x,y,t,l,level)=>{
        const u=x+Math.cos(t)*l,v=y+Math.sin(t)*l;
        arms.push([x,y,u,v,level]);
        if(level>1) {
          branch(u,v,t+rand()*.94,l*.69,level-1);
          branch(u,v,t-rand()*.94,l*.65,level-1);
        }else dots.push([u,v,rand()*.17+.1]);
      };
      branch(0,-.17,a,.26+rand()*.2,3);
    }
    if(!bare){
      oval(c,0,-.19,.78,.76,colors[0]);
      dots.sort((a,b)=>b[0]+b[1]-a[0]-a[1]);
      for(const [x,y,r] of dots){
        const k=x+y>-0.04?1:2;
        oval(c,x,y,r*1.28,r,colors[0]);
        oval(c,x-.025,y-.04,r*1.2,r*.96,colors[k]);
        oval(c,x-.064,y-.099,r*.84,r*.6,colors[k+1]);
      }
    }
    for(const [x,y,u,v,l] of arms){
      line(c,[x,y,u,v],bare?'#382d22df':'#372b2077',l*(bare?.025:.016));
      if(bare)line(c,[x-.028,y-.028,u-.018,v-.018],'#e7c99b99',l*.009);
    }
    for(let j=0;j<(bare?24:144);j++){
      const [x,y]=dots[j%dots.length];
      oval(c,x+rand()*.36-.18,y+rand()*.36-.18,rand()*.082+.016,.036,
        rand()<.44?'#f9d898a1':'#392d2084');
    }
    return s;
  })
}
