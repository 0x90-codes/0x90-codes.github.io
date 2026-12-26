// BLS12-381 scalar field. This evaluator is only for public examples.
export const P=52435875175126190479447740508185965837690552500527637822603658699938581184513n;
export function compile(source,x,y,share=true){
  const scalar=s=>{
    if(!/^(0|[1-9][0-9]{0,76})$/.test(s)||BigInt(s)>=P) throw Error("Enter a canonical scalar from 0 to p − 1.");
    return BigInt(s);
  };
  const nodes=[x,y].map((s,i)=>({id:i,value:scalar(s),depth:0,op:'input',refs:[i]}));
  const wires=nodes.slice(), seen=new Map();
  for(const [i,raw] of source.split('\n').entries()){
    if(!raw.trim())continue;
    const tokens=raw.trim().split(/\s+/);
    const [op,a,b]=tokens;
    if(op==='const'){
      if(tokens.length!==2||!/^\d+$/.test(a)||BigInt(a)>4294967295n)
        throw Error('Expected an unsigned 32-bit constant.');
      if(wires.length>=258)throw Error('Limit reached. Use at most 256 gates.');
      const value=BigInt(a), key='const/'+value, id=wires.length;
      if(op==='bit' && (a!==b || left.value>1n)) throw Error('Expected a bit (0 or 1).');
    if(op==='eq' && left.value!==right.value) throw Error('Equality assertion failed.');
    let node=share&&seen.get(key);
      if(node) node.refs.push(id);
      else {
        node={op,value,id,depth:0,refs:[id]};
        seen.set(key,node);nodes.push(node);
      }
      wires.push(node);
      continue;
    }
    if(tokens.length!==3||!['mul','add','sub','bit','eq'].includes(op)||![a,b].every(v=>/^\d+$/.test(v)&& +v<wires.length))
      throw Error('Line '+(i+1)+' needs add, sub or mul and two earlier wire numbers.');
    if(wires.length>=258)throw Error('Limit reached. Use at most 256 gates.');
    const left=wires[+a],right=wires[+b],id=wires.length;
    const key=(['sub','eq'].includes(op)?[op,left.id,right.id]:[op,Math.min(left.id,right.id),Math.max(left.id,right.id)]).join('/');
    if(op==='bit' && (a!==b || left.value>1n)) throw Error('Expected a bit (0 or 1).');
    if(op==='eq' && left.value!==right.value) throw Error('Equality assertion failed.');
    let node=share&&seen.get(key);
    if(node)node.refs.push(id);
    else{
      const value=['bit','eq'].includes(op)?left.value:(op==='mul'?left.value*right.value:op==='sub'?left.value+P-right.value:left.value+right.value)%P;
      node={op,id,value,left,right,depth:1+Math.max(left.depth,right.depth),refs:[id]};
      seen.set(key,node);nodes.push(node);
    }
    wires.push(node);
  }
  if(wires.length===2)throw Error('Enter a gate, for example mul 0 1.');
  const extra=list=>list.filter(n=>n.op==='eq'||n.op==='bit').length;
  return {nodes,wires,output:wires.at(-1),constraints:nodes.length-1+extra(nodes),
    unshared:wires.length-1+extra(wires)};
}
