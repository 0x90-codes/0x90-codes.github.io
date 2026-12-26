import init, {lower} from './pkg/axiom.js';
import {compile} from './engine.mjs';
await init();
export function evaluate(source,x,y,share=true){
  try {
    const program=lower(source);
    return {...compile(program,x,y,share),program};
  } catch (err) {throw Error(err.message || String(err));}
}
