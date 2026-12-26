// Keep the landscape interactive on devices without a working WebGL context.
(() => {
  const button=document.querySelector('#motion');
  if(!button.hidden) return;
  const hero=document.querySelector('header');
  const canvas=document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  hero.querySelector('canvas').replaceWith(canvas);
  const ctx=canvas.getContext('2d');
  if(!ctx) return;
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const stars=Array.from({length:230},()=>[Math.random(),Math.random(),Math.random()]);
  let paused=media.matches, visible=true, frame, last=0, time=0;
  let w,h,px=.5,py=.5,x=.5,y=.5;
  function resize(){
    const d=Math.min(devicePixelRatio,1.5);
    w=canvas.clientWidth; h=canvas.clientHeight;
    canvas.width=w*d; canvas.height=h*d;
    ctx.setTransform(d,0,0,d,0,0);
    draw();
  }
  function draw(){
    ctx.clearRect(0,0,w,h);
    for(const [u,v,s] of stars){
      const t=(v+time*(.009+.011*s))%1;
      ctx.fillStyle=u>.65?'#ff7059':'#c0dfff';
      ctx.globalAlpha=Math.sin(Math.PI*t)*(.14+.52*s);
      ctx.fillRect(w*u+8*Math.sin(time*.5+v*60)+x*10,h*(1-t)+y*9,1+s,1+s);
    }
    ctx.fillStyle='#95cbff';
    for(let row=0;row<24;row++){
      ctx.globalAlpha=.38-row*.012;
      for(let col=0;col<w;col+=5){
        const u=col/w, a=u*10+row*.21;
        const ripple=Math.exp(-50*(u-x)**2-40*(y-.9)**2);
        const wave=.021*Math.sin(a+time*.35)+.008*Math.sin(u*27-row*.18-time*.58);
        ctx.fillRect(col,h*(.88+row*.006+wave-.045*ripple),1.35,1.35);
      }
    }
  }
  function animate(now){
    if(now-last>=32){
      time+=Math.min(.06,(now-last)/1000);last=now;
      x+=(px-x)*.12;y+=(py-y)*.12;
      hero.style.setProperty('--x',(0.5-x)*12+'px');
      hero.style.setProperty('--y',(0.5-y)*12+'px');
      draw();
    }
    frame=requestAnimationFrame(animate);
  }
  function update(){
    cancelAnimationFrame(frame);
    button.textContent=paused?'Play motion':'Pause motion';
    button.setAttribute('aria-pressed',String(!paused));
    if(!paused&&visible&&!document.hidden)frame=requestAnimationFrame(animate);
  }
  button.hidden=false;
  button.onclick=()=>{paused=!paused;update()};
  hero.addEventListener('pointermove',e=>{
    px=e.clientX/w;py=(e.clientY-hero.getBoundingClientRect().top)/h;
  });
  hero.addEventListener('pointerleave',()=>{px=py=.5});
  media.addEventListener('change',()=>{paused=media.matches;update()});
  document.addEventListener('visibilitychange',update);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update()}).observe(hero);
  addEventListener('resize',resize);
  resize();update();
})();
