const Games=(()=>{
  let raf=null,timer=null,off=[];
  const on=(t,f,o)=>{addEventListener(t,f,o);off.push(()=>removeEventListener(t,f,o));};
  function stop(){cancelAnimationFrame(raf);clearInterval(timer);off.forEach(f=>f());off=[];}
  function start(n,cv,setScore){stop();const c=cv.getContext('2d');({snake,breakout,flappy,g2048}[n])(cv,c,setScore);setScore(0);}
  const W=480;

  function snake(cv,c,sc){
    const N=20,S=W/N;let d={x:1,y:0},nd=d,s=[{x:10,y:10}],f={x:5,y:5},pts=0,dead=false;
    const place=()=>{do f={x:Math.random()*N|0,y:Math.random()*N|0};while(s.some(p=>p.x==f.x&&p.y==f.y));};
    on('keydown',e=>{const k={ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1],ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0]}[e.key];
      if(k){e.preventDefault();if(k[0]!==-d.x||k[1]!==-d.y)nd={x:k[0],y:k[1]};}});
    timer=setInterval(()=>{if(dead)return;d=nd;const h={x:s[0].x+d.x,y:s[0].y+d.y};
      if(h.x<0||h.y<0||h.x>=N||h.y>=N||s.some(p=>p.x==h.x&&p.y==h.y))dead=true;
      else{s.unshift(h);if(h.x==f.x&&h.y==f.y){sc(++pts);place();}else s.pop();}
      c.fillStyle='#000';c.fillRect(0,0,W,W);c.fillStyle='#e5484d';c.fillRect(f.x*S,f.y*S,S-2,S-2);
      c.fillStyle='#46c46a';s.forEach(p=>c.fillRect(p.x*S,p.y*S,S-2,S-2));
      if(dead){c.fillStyle='#fff';c.font='28px sans-serif';c.textAlign='center';c.fillText('Game over',W/2,W/2);}
    },100);
  }

  function breakout(cv,c,sc){
    let px=200,pw=80,b={x:240,y:380,vx:3,vy:-4},pts=0,keys={},bricks=[];
    for(let r=0;r<5;r++)for(let i=0;i<10;i++)bricks.push({x:i*48+4,y:r*22+40,w:42,h:16,a:1,col:`hsl(${r*50},70%,55%)`});
    on('keydown',e=>keys[e.key]=1);on('keyup',e=>keys[e.key]=0);
    on('mousemove',e=>{const r=cv.getBoundingClientRect();px=(e.clientX-r.left)*W/r.width-pw/2;});
    (function loop(){
      if(keys.ArrowLeft)px-=7;if(keys.ArrowRight)px+=7;px=Math.max(0,Math.min(W-pw,px));
      b.x+=b.vx;b.y+=b.vy;
      if(b.x<5||b.x>W-5)b.vx*=-1;if(b.y<5)b.vy*=-1;
      if(b.y>W)return end();
      if(b.y>440&&b.y<456&&b.x>px&&b.x<px+pw&&b.vy>0){b.vy*=-1;b.vx=((b.x-px)/pw-.5)*9;}
      for(const k of bricks)if(k.a&&b.x>k.x&&b.x<k.x+k.w&&b.y>k.y&&b.y<k.y+k.h){k.a=0;b.vy*=-1;sc(++pts);break;}
      c.fillStyle='#000';c.fillRect(0,0,W,W);
      bricks.forEach(k=>{if(k.a){c.fillStyle=k.col;c.fillRect(k.x,k.y,k.w,k.h);}});
      c.fillStyle='#fff';c.fillRect(px,450,pw,10);c.beginPath();c.arc(b.x,b.y,5,0,7);c.fill();
      if(pts==bricks.length)return end('You win');
      raf=requestAnimationFrame(loop);
    })();
    function end(t='Game over'){c.fillStyle='#fff';c.font='28px sans-serif';c.textAlign='center';c.fillText(t,W/2,W/2);}
  }

  function flappy(cv,c,sc){
    let y=240,v=0,pipes=[{x:480,g:200}],pts=0,t=0,dead=false;
    const flap=()=>{v=-6.5;};
    on('keydown',e=>{if(e.code=='Space'){e.preventDefault();flap();}});on('mousedown',e=>{if(e.target===cv)flap();});
    (function loop(){
      if(!dead){v+=.4;y+=v;t++;if(t%90==0)pipes.push({x:480,g:80+Math.random()*260});
        pipes.forEach(p=>p.x-=2.5);
        if(pipes[0].x<-50){pipes.shift();}
        pipes.forEach(p=>{if(!p.s&&p.x<60){p.s=1;sc(++pts);}
          if(80>p.x&&30<p.x+50&&(y<p.g||y>p.g+130))dead=true;});
        if(y<0||y>W)dead=true;}
      c.fillStyle='#4aa3df';c.fillRect(0,0,W,W);c.fillStyle='#2e8b3d';
      pipes.forEach(p=>{c.fillRect(p.x,0,50,p.g);c.fillRect(p.x,p.g+130,50,W);});
      c.fillStyle='#ffd23f';c.beginPath();c.arc(55,y,12,0,7);c.fill();
      if(dead){c.fillStyle='#fff';c.font='28px sans-serif';c.textAlign='center';c.fillText('Game over',W/2,W/2);}
      else raf=requestAnimationFrame(loop);
    })();
  }

  function g2048(cv,c,sc){
    let g=Array.from({length:4},()=>[0,0,0,0]),pts=0;
    const add=()=>{const e=[];g.forEach((r,i)=>r.forEach((v,j)=>v||e.push([i,j])));if(!e.length)return;const [i,j]=e[Math.random()*e.length|0];g[i][j]=Math.random()<.9?2:4;};
    const row=r=>{r=r.filter(Boolean);for(let i=0;i<r.length-1;i++)if(r[i]==r[i+1]){r[i]*=2;pts+=r[i];r.splice(i+1,1);}while(r.length<4)r.push(0);return r;};
    const rot=m=>m[0].map((_,i)=>m.map(r=>r[i]).reverse());
    function move(dir){let m=g;for(let i=0;i<dir;i++)m=rot(m);const n=m.map(row);let r=n;for(let i=0;i<(4-dir)%4;i++)r=rot(r);
      if(JSON.stringify(r)!==JSON.stringify(g)){g=r;add();sc(pts);}draw();}
    function draw(){c.fillStyle='#bbada0';c.fillRect(0,0,W,W);c.textAlign='center';c.font='bold 36px sans-serif';
      g.forEach((r,i)=>r.forEach((v,j)=>{c.fillStyle=v?`hsl(${40-Math.log2(v)*3},80%,${80-Math.log2(v)*4}%)`:'#cdc1b4';c.fillRect(j*120+8,i*120+8,104,104);
        if(v){c.fillStyle=v<8?'#776e65':'#fff';c.fillText(v,j*120+60,i*120+72);}}));}
    // dir = clockwise rotations before a left-slide: 0=left 3=up 2=right 1=down
    on('keydown',e=>{const d={ArrowLeft:0,ArrowUp:3,ArrowRight:2,ArrowDown:1}[e.key];if(d!=null){e.preventDefault();move(d);}});
    add();add();draw();
  }
  return{start,stop};
})();
