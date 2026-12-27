import assert from 'node:assert/strict';
import fs from 'node:fs';
import {autoGuide,templateFor,translateChart,localTiming} from '../src/templates.js';
import {catalog,matchGuide,guideUrl} from '../src/catalog.js';
import {buildTimeline,chartData,unpackChart,validate} from '../src/chart.js';
const lengths=[209,318,307,261,239,200,296,280,220,184,296,241,230,228,286,265,218,274,209,220,263,258,223,205,237,236,205,313,269,277,234,207,252,237,226,213,259,246,91];
const rows=[];
for(const {title,page,status} of catalog){
  for(const name of [title,'MyGO!!!!! - '+title,'SpotiMate.io - '+title+' - MyGO_____','01. '+title]){
    assert.equal(matchGuide('',name+'.mp3')?.page,page,name);
  }
  for(const bpm of [175,60,123.4,204,310]){
    const track={title,page,origin:'auto',duration:lengths[page-1],bpm,offset:.4321,lyrics:[{at:1,text:'a'}],cues:[{at:0,action:'ready'}]};
    const song=autoGuide(track);
    if(page===23){assert.equal(song,track);continue}
    assert.equal(song.origin,'guide','P'+page);
    validate(song);
    const ref=templateFor(track,page);
    for(const delta of [-8.12,-.074,0,.2,6.6]){
      const moved=translateChart(ref,delta);
      assert.equal(moved.lyrics,track.lyrics);
      const reloaded=unpackChart(track,chartData(moved));
      for(const alt of [true,false]){
        const line=buildTimeline(reloaded,alt);
        assert(line.beats[0].at>=-.00001);
        assert(line.targets.every(t=>t.at>=-.00001&&t.at<moved.duration+.00001));
        assert(line.targets.every((t,i)=>!i||line.targets[i-1].at<t.at));
        for(const c of ref.cues.slice(1)){
          if(c.at+delta>.03&&c.at+delta<moved.duration-.03){
            assert(line.cues.some(s=>Math.abs(s.at-c.at-delta)<.0001));
          }
        }
      }
    }
    if(bpm===175){
      const line=buildTimeline(song);
      if(page===6)assert.deepEqual(line.cues.filter(c=>c.section.includes('×8')).map(c=>c.times.length),[8,8,8,8]);
      if(page===9)assert.equal(line.cues.flatMap(c=>c.hits).length,10);
      rows.push({page,title,count:ref.cues.length,local:localTiming(page),status});
    }
    assert.equal(autoGuide({...track,duration:20}).origin,'auto');
    assert.equal(autoGuide({...track,origin:'edited'}).origin,'edited');
  }
}
assert.equal(rows.length,38);assert.equal(rows.filter(c=>c.local).length,11);
assert.equal(matchGuide('証命讚歌').page,32);
assert.equal(matchGuide('步拾道').page,21);
assert.equal(matchGuide('栞的歌'),null);
fs.mkdirSync('qa',{recursive:true});
fs.writeFileSync('qa/guide-matrix.json',JSON.stringify(rows,null,2));
const report=['# 离线 Call 本曲目表','','点分 P 号可打开应援指南。曲库随附 6 首音频，其余需导入本地歌曲。','',
'按本地录音编排的 11 首可识别对应文件。其他版本请用「编辑 Call 本 → 对齐开头」核对时间。视频编排保留动作切换顺序和相对时间，连续动作的内部分界为估计值。','',
'| 分 P | 曲名 | 编排依据 | 音频 | 备注 |','|---|---|---|---|---|',
...catalog.map(({page,title,status})=>`| [P${page}](${guideUrl(page)}) | ${title} | ${page===23?'无编排':localTiming(page)?'本地录音':'视频时间'} | ${[10,20,22,27,28,33].includes(page)?'随附':'自行导入'} | ${page===23?'视频占位，仅生成节拍草稿':page===39?'仅 TV Size':status||'—'} |`)];
fs.writeFileSync('Call本曲目表.md',report.join('\n')+'\n');
console.log('PASS',rows.length,'guides, 11 locally timed, 5 tempos, 5 translations, main and alternate');
