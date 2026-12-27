// Exercise the real import path without shipping or fetching music.
const assert=require('node:assert/strict');
const fs=require('node:fs');
function silence(name,seconds){
  const b=Buffer.alloc(44+Math.round(seconds*8000)*2);
  b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);
  b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(8000,24);b.writeUInt32LE(16000,28);
  b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(b.length-44,40);
  return {name:name+'.wav',mimeType:'audio/wav',buffer:b};
}
module.exports=async function importTestTrack(p,all=false){
  const tracks=[['孤壊牢',215.574],['歌いましょう鳴らしましょう',176.495],['明弦音',243.926],
    ['掌心正銘',221.472],['往欄印',298.167],['羅永線',233.662]];
  await p.waitForSelector('#startImport');
  assert.equal(await p.locator('audio').getAttribute('src'),null);
  const files=(all?tracks.slice().reverse():tracks.slice(0,1)).map(t=>silence(...t));
  await p.locator('#files').setInputFiles(files);
  await p.waitForSelector('#arrangeImport',{timeout:35000});
  await p.click('#dismiss');
  await p.waitForFunction(()=>document.getElementById('audio').readyState>=2);
};
module.exports.silence=silence;
if(require.main===module){
  fs.mkdirSync('.work',{recursive:true});
  fs.writeFileSync('.work/silence.wav',silence('silence',45).buffer);
}
