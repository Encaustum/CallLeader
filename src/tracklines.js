// esbuild resolves this optional local file when it exists at build time.
let lines={};
try { lines=require('./lyrics.local.json') } catch {}
export function linesFor(p){
  return (lines[p]||[]).map(([at,text,reading='',translation=''])=>({at:+at.toFixed(4),text,reading,translation}));
}
