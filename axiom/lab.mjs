import {evaluate} from './language.mjs';
const $ = id => document.getElementById(id);
const message = text => { $('verdict').textContent = text; };
let worker, key, proof, epoch = 0;

function stop() {
  epoch++;
  worker?.terminate();
  worker = null;
  $('cancel').hidden = true;
  $('verify').disabled = false;
  if ($('prove')) $('prove').disabled = false;
}
function clear() {
  stop();
  key = proof = undefined;
  $('exports').hidden = true;
  $('fingerprint').textContent = '';
  $('timing').textContent = '';
  $('vk').value = $('pi').value = $('claim').value = '';
  message('Generate a proof or load both files.');
}
function run(data, done) {
  stop();
  const id = epoch;
  try {
    worker = new Worker(new URL('./worker.mjs',import.meta.url), {type:'module'});
    $('cancel').hidden = false;
    $('verify').disabled = true;
    if ($('prove')) $('prove').disabled = true;
    worker.onerror = () => { if (id===epoch) {stop(); message('Worker unavailable. Check WebAssembly support and reload.');} };
    worker.onmessage = ({data}) => {
      if (id!==epoch) return;
      stop();
      if (data.error) message('Cannot complete operation · '+data.error);
      else done(data);
    };
    worker.postMessage(data);
  } catch (e) { stop(); message(String(e)); }
}
async function fingerprint(bytes) {
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  if (key === bytes) $('fingerprint').textContent = 'Key SHA-256 · '+Array.from(new Uint8Array(hash), b=>b.toString(16).padStart(2,'0')).join('');
}
if ($('prove')) {
  for (const id of ['source','x','y','example']) $(id).addEventListener('input',clear);
  $('prove').onclick = () => {
    clear();
    $('lab').scrollIntoView({block:'start'});
    try {
      const source = $('source').value, x = $('x').value, y = $('y').value;
      if (source.length>8192) throw Error('Limit the source to 8192 characters.');
      const output = String(evaluate(source,x,y,true).output.value);
      message('Running setup, proving and checking locally…');
      run({mode:'prove',source,x,y,output}, result => {
        key = result.key;
        proof = result.proof;
        $('claim').value = output;
        $('exports').hidden = false;
        $('timing').textContent = 'Setup + proving · '+result.elapsed.toFixed(1)+' ms';
        fingerprint(key);
        message('Proof generated and self-checked for '+output+'. Verify below or change the claim.');
      });
    } catch(e) { message(e.message); }
  };
}
$('cancel').onclick = () => {stop(); message('Cancelled.');};
$('claim').oninput = () => {stop(); message('Claim changed. Verify again.');};
for (const id of ['vk','pi']) $(id).onchange = async () => {
  stop();
  const current = epoch;
  key = proof = undefined;
  $('exports').hidden = true;
  $('timing').textContent = $('fingerprint').textContent = '';
  const a = $('vk').files[0], b = $('pi').files[0];
  if (!a || !b) return message('Select both a key and a proof.');
  if (a.size!==440 || b.size!==192) return message('Expected a 440-byte key and a 192-byte proof.');
  try {
    const [k,p] = await Promise.all([a.arrayBuffer(), b.arrayBuffer()]);
    if (current!==epoch) return;
    key = new Uint8Array(k);
    proof = new Uint8Array(p);
    fingerprint(key);
    message('Files loaded. Check the key fingerprint before verifying.');
  } catch { message('Could not read files.'); }
};
$('verify').onclick = () => {
  if (!key || !proof) return message('Generate a proof or select both files first.');
  const output = $('claim').value;
  message('Checking the proof…');
  run({mode:'verify',key,proof,output}, ({valid,elapsed}) => {
    $('timing').textContent = 'Verification · '+elapsed.toFixed(1)+' ms';
    message((valid?'Verified':'Rejected')+' · public result '+output);
  });
};
function download(bytes,name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([bytes]));
  a.download = name;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
$('saveKey').onclick = () => download(key,'axiom.vk');
$('saveProof').onclick = () => download(proof,'axiom.proof');
