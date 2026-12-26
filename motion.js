(() => {
  const hero = document.querySelector('header');
  const canvas = hero.querySelector('canvas');
  const button = document.querySelector('#motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const gl = canvas.getContext('webgl', {alpha:true, antialias:false});
  if (!gl) return;
  const program = gl.createProgram();
  function shader(type, source) {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return false;
    gl.attachShader(program, s);
    return true;
  }
  if (!shader(gl.VERTEX_SHADER, `
    attribute vec3 seed;
    uniform float time, ratio, density;
    uniform vec2 pointer;
    varying vec4 tint;
    void main(){
      float u=seed.x, depth=seed.y, jitter=seed.z;
      vec2 p;
      if(depth<1.0){
        float x=(u-.5)*2.8;
        float y=-1.04+depth*.31;
        y+=.06*sin(x*4.+depth*7.+time*.42)+.025*cos(x*10.-time*.75+depth*5.);
        y+=.009*sin(x*24.+depth*17.+time)+.004*jitter;
        p=vec2(x,y)+pointer*.025*(1.-depth);
        vec2 diff=p-pointer;
        diff.x*=ratio;
        p.y+=.07*exp(-dot(diff,diff)*19.);
        tint=vec4(.52,.79,1.,(.12+.47*jitter)*smoothstep(.0,.4,depth));
        gl_PointSize=density*(.9+jitter);
      }else{
        float t=fract(depth+time*(.009+.011*jitter));
        p=vec2(u*2.-1.+.035*sin(time*.28+depth*300.),t*2.-1.);
        p+=pointer*.04*jitter;
        tint=vec4(mix(vec3(.7,.88,1.),vec3(1.,.25,.12),smoothstep(.63,.85,u)),
          sin(t*3.14159)*(.18+.42*jitter));
        gl_PointSize=density*(1.+jitter*1.8);
      }
      gl_Position=vec4(p,0.,1.);
    }`) || !shader(gl.FRAGMENT_SHADER, `
    precision mediump float;
    varying vec4 tint;
    void main(){
      float r=length(gl_PointCoord-.5);
      gl_FragColor=vec4(tint.rgb,tint.a*(1.-smoothstep(.1,.5,r)));
    }`)) return;
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  const vertices=[];
  for(let z=0;z<44;z++) for(let x=0;x<310;x++)
    vertices.push(x/310,z/44,Math.random());
  for(let i=0;i<380;i++) vertices.push(Math.random(),1+Math.random(),Math.random());
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
  const seed=gl.getAttribLocation(program,'seed');
  gl.enableVertexAttribArray(seed);
  gl.vertexAttribPointer(seed,3,gl.FLOAT,false,0,0);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const uniform = name=>gl.getUniformLocation(program,name);
  const time=uniform('time'), pointer=uniform('pointer');
  let paused=reduced.matches, visible=true, request=0, previous=0, elapsed=0;
  let x=0,y=0,tx=0,ty=0;
  function draw(){
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(time,elapsed);
    gl.uniform2f(pointer,x,y);
    gl.drawArrays(gl.POINTS,0,vertices.length/3);
  }
  function resize(){
    const d=Math.min(devicePixelRatio,2);
    canvas.width=canvas.clientWidth*d;
    canvas.height=canvas.clientHeight*d;
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniform1f(uniform('ratio'),canvas.width/canvas.height);
    gl.uniform1f(uniform('density'),d);
    draw();
  }
  function tick(now){
    elapsed+=Math.min((now-previous)/1000,.04);
    previous=now;
    x+=(tx-x)*.06;
    y+=(ty-y)*.06;
    hero.style.setProperty('--x',(-x*6)+'px');
    hero.style.setProperty('--y',(y*6)+'px');
    draw();
    request=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(request);
    button.textContent=paused?'Play motion':'Pause motion';
    button.setAttribute('aria-pressed',String(!paused));
    if(visible && !paused && !document.hidden) request=requestAnimationFrame(tick);
  }
  hero.addEventListener('pointermove',e=>{
    const box=hero.getBoundingClientRect();
    tx=2*e.clientX/box.width-1;
    ty=1-2*(e.clientY-box.top)/box.height;
  });
  hero.addEventListener('pointerleave',()=>{tx=ty=0});
  button.hidden=false;
  button.onclick=()=>{paused=!paused;sync()};
  reduced.addEventListener('change',()=>{paused=reduced.matches;sync()});
  addEventListener('resize',resize);
  document.addEventListener('visibilitychange',sync);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(hero);
  resize();
  sync();
})();
