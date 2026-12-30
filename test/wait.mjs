import { setTimeout as sleep } from 'node:timers/promises';

// Poll the resolved value from evaluate(), not the presence of a JSHandle
// or a Promise that may still resolve to false.
export async function untilTrue(read, description, timeout=5000) {
  const end=performance.now()+timeout;
  do {
    if(await read()===true)return;
    await sleep(75);
  } while(performance.now()<end);
  throw new Error('Timed out after '+timeout+' ms waiting for '+description);
}
