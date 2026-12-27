// Offline frame renderer. It uses the same chart, player, camera, pose solver and DOM as the release.
import {app} from '../src/main.js';
import {frameAt} from '../src/chart.js';
import {setIcon} from '../src/common.js';
const {player,lesson,stage}=app;
window.renderTime=(seconds,first)=>{
  if(first){
    if(stage.offline)throw Error('Please render the preview on WebGL');
    player.options.alt=true;player.rebuild();setIcon('play','pause',29);
  }
  player.seekTarget=seconds;
  const frame=frameAt(player.line,seconds,{clock:seconds,still:false});
  lesson.draw(frame,seconds*1000,first);
  const animations=document.getAnimations();for(const a of animations)a.finish();
  return [frame.cue.action,document.querySelector('#heyPop').classList.contains('on')];
};
