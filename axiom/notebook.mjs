import {evaluate} from './language.mjs';
const el=id=>document.getElementById(id);
const source=el('source'),share=el('share'),save=el('save');
const examples=[source.value,'mul 0 0\nmul 2 0\nmul 1 1\nmul 4 1\nadd 3 5','add 0 1\nadd 1 0\nmul 2 3',
  'let delta = x - y\nreturn delta^2 + 3*x*y',
  'let t = x + 2*y\nreturn t^3 - 5*t + 7',
  'let a = x^2\nlet b = y^2\nreturn (a + b)^2 - 4*a*b',
  'let flag = bit(x)\nreturn select(flag, y^2, y + 1)',
  'let choice = xor(x, y)\nreturn assert_eq(choice, 1)',
  'return dot(x, 2, y, 3, x+y, 4)',
  'return product(x, y, sum(x, y, 1))'];
let selected=null;
const op=n=>({mul:'×',sub:'−',add:'+',eq:'=',bit:'bit'})[n.op];
const describe=n=>n.left?'w'+n.left.id+' '+op(n)+' w'+n.right.id:n.op==='const'?'constant':'input';
function draw(circuit,wire){
  const selectedNode=circuit.wires[wire];
  const path=new Set();
  function trace(n){
    if(path.has(n))return;
    path.add(n);
    if(n.left){trace(n.left);trace(n.right)}
  }
  trace(selectedNode);
  const levels=[];
  for(const n of circuit.nodes)(levels[n.depth]??=[]).push(n);
  const w=levels.length*138+30,h=Math.max(260,...levels.map(l=>l.length*115));
  levels.forEach((column,i)=>column.forEach((n,j)=>{
    n.x=84+i*138;
    n.y=h*(j+.5)/column.length;
  }));
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox',[0,0,w,h].join(' '));
  svg.setAttribute('aria-hidden','true');
  svg.style.minWidth=w*.74+'px';
  svg.style.minHeight=h*.74+'px';
  function add(tag,attrs,text=''){
    const item=document.createElementNS(svg.namespaceURI,tag);
    for(const [k,v] of Object.entries(attrs))item.setAttribute(k,v);
    item.textContent=text;svg.append(item);
  }
  for(const n of circuit.nodes.filter(n=>n.left)){
    [n.left,n.right].forEach((from,i)=>{
      const sign=i?1:-1;
      const offset=n.left===n.right?sign*31:0;
      add('path',{d:'M '+(from.x+23)+' '+from.y+' C '+(from.x+68)+' '+(from.y+offset)+' '+(n.x-65)+' '+(n.y+offset)+' '+(n.x-23)+' '+(n.y+sign*8),
        stroke:path.has(n)?'#ad331e':'#999c94',fill:'none','stroke-width':1.7});
    });
  }
  for(const n of circuit.nodes){
    const color=path.has(n)?'#ad331e':'#44493f';
    const text={'text-anchor':'middle',x:n.x,fill:color,'font-family':'monospace','font-size':14};
    add('circle',{cx:n.x,cy:n.y,r:25,stroke:color,fill:n===selectedNode?color:'#f5f2e8','stroke-width':2});
    add('text',{...text,y:n.y+8,fill:n===selectedNode?'white':color,'font-size':24},n.left?op(n):'w'+n.id);
    add('text',{...text,y:n.y-34},n===circuit.output?'output':'w'+n.id);
    const value=String(n.value);
    add('text',{...text,y:n.y+47},value.length>10?value.slice(0,8)+'…':value);
  }
  el('plot').replaceChildren(svg);
  el('status').textContent='Wire '+wire+' · '+describe(selectedNode)+(selectedNode.refs.length>1?' · shared by wires '+selectedNode.refs.join(', '):'');
  [...el('ledger').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===wire)));
}
function refresh(){
  for(const id of ['ledger','plot','count','answer','expanded','cost'])el(id).replaceChildren();
  try{
    const c=evaluate(source.value,el('x').value,el('y').value,share.checked);
    el('expanded').textContent=c.program.split('\n').map((line,i)=>'w'+(i+2)+'  '+line).join('\n');
    const raw=c.unshared;
    const domain=n=>2**Math.ceil(Math.log2(n+2));
    const saved=240*(c.wires.length-c.nodes.length)+48*(domain(raw)-domain(c.constraints));
    el('cost').textContent='Evaluation domain '+domain(raw)+' → '+domain(c.constraints)+' · predicted key savings '+saved+' B';
    c.wires.forEach((n,i)=>{
      const row=document.createElement('button');row.className='row';
      for(const [tag,value] of [['b','w'+i],['em',i===n.id?describe(n):'reuse w'+n.id],['strong',n.value]]){
        const child=document.createElement(tag);child.textContent=String(value);row.append(child);
      }
      row.onclick=()=>{selected=i;draw(c,i)};
      el('ledger').append(row);
    });
    el('answer').textContent=String(c.output.value);
    el('count').textContent=c.constraints+' constraints including output · '+(c.wires.length-c.nodes.length)+((c.wires.length-c.nodes.length)===1?' gate saved':' gates saved');
    draw(c,selected!==null&&selected<c.wires.length?selected:c.wires.length-1);
    save.disabled=false;
  }catch(error){el('status').textContent=error.message;save.disabled=true}
}
el('example').onchange=e=>{const i=e.target.selectedIndex;
  source.value=examples[i];
  [el('x').value,el('y').value]=i===6?['1','4']:i===7?['1','0']:['3','4'];
  selected=null;refresh()};
source.oninput=()=>{selected=null;refresh()};
for(const id of ['x','y','share'])el(id).oninput=refresh;
save.onclick=()=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([source.value+'\n'],{type:'text/plain'}));
  a.download='circuit.ax';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
};
refresh();
