import init, {prove, verify} from './pkg/axiom.js';

self.onmessage = async ({data}) => {
  try {
    await init();
    const start = performance.now();
    if (data.mode === 'prove') {
      const bytes = prove(data.source, data.x, data.y, data.output);
      const elapsed = performance.now() - start;
      const key = bytes.slice(0, 440);
      const proof = bytes.slice(440);
      if (!verify(key, proof, data.output)) throw Error('Self-check failed.');
      postMessage({key, proof, elapsed});
    } else {
      const valid = verify(data.key, data.proof, data.output);
      postMessage({valid, elapsed: performance.now() - start});
    }
  } catch (error) {
    postMessage({error: String(error)});
  }
};
