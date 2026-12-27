// Pack the application's vector mark into a Windows icon with PNG entries.
const fs=require('fs'),sharp=require('sharp');
(async()=>{
  const logo=fs.readFileSync('src/assets/icon.svg','utf8')
    .replace('viewBox="0 0 48 48"','viewBox="-5 -5 56 56" width="256" height="256"')
    .replace('</defs>','</defs><rect x="-5" y="-5" width="56" height="56" rx="13" fill="#0c1e36"/>');
  const sizes=[16,24,32,48,64,128,256];
  const data=Buffer.alloc(6+sizes.length*16);
  data.writeUInt16LE(1,2);data.writeUInt16LE(sizes.length,4);
  let cursor=data.length;
  const chunks=[data];
  for(const [i,size] of sizes.entries()){
    const png=await sharp(Buffer.from(logo)).resize(size,size).png().toBuffer();
    const base=6+16*i;
    data[base]=data[base+1]=size%256;data.writeUInt16LE(1,base+4);
    data.writeUInt16LE(32,base+6);data.writeUInt32LE(png.length,base+8);
    data.writeUInt32LE(cursor,base+12);cursor+=png.length;chunks.push(png);
  }
  fs.writeFileSync("desktop/CallLeader.ico",Buffer.concat(chunks));
})();
