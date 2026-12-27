// Offline index for BV1kHDXB1E5v. Title variants reflect common JP/TW/CN tags.
// A page match is independent of a recording match or a verified choreography.
const titles=[
 '迷星叫','名無声','音一会','潜在表明','影色舞','壱雫空','栞','焚音打','碧天伴走','歌いましょう鳴らしましょう',
 '春日影','詩超絆','迷路日々','無路矢','砂寸奏','回層浮','処救生','端程山','輪符雨','孤壊牢',
 '歩拾道','明弦音','霧周途','夜隠染','過惰幻','聿日箋秋','掌心正銘','往欄印','残痕字','静降想',
 'エガクミライ','証命讃歌','羅永線','素寄曲','騒混出','世点彩','迷況指漱','叶有灯','いじわる (TV Size)'
];
export const catalog=titles.map((title,i)=>({
  title,page:i+1,status:i===22?'占位':i>=34&&i<=37?'待校对':''
}));
export const guideUrl=p=>'https://www.bilibili.com/video/BV1kHDXB1E5v?p='+(catalog[p-1]?.page||20);
const fold={'声':'聲','无':'無','壹':'壱','鸣':'鳴','诗':'詩','绊':'絆','层':'層','處':'処','处':'処',
 '轮':'輪','坏':'壊','壞':'壊','步':'歩','雾':'霧','隱':'隠','隐':'隠','过':'過','笺':'箋','铭':'銘','栏':'欄',
 '殘':'残','靜':'静','证':'証','證':'証','讚':'讃','赞':'讃','贊':'讃','罗':'羅','线':'線','騷':'騒','骚':'騒',
 '點':'点','况':'況','燈':'灯'};
const key=t=>String(t||'').normalize('NFKC').toLowerCase()
  .replace(/[^\p{L}\p{N}々]/gu,'').replace(/./gu,k=>fold[k]||k);
const index=new Map(catalog.map(row=>[key(row.title),row]));
for(const [page,names] of [[10,['歌いましょう 鳴らしましょう！']],[11,['春日影 MyGO!!!!! ver.']],
   [13,['迷路日日']],[15,['砂寸奏']],[29,['残痕字']],[39,['いじわる','いじわる TV ver','いじわる TV size ver']]]){
  for(const alias of names)index.set(key(alias),catalog[page-1]);
}
export function matchGuide(title,filename=''){
  for(let input of [title,filename.replace(/\.[a-zA-Z0-9]+$/,'')]){
    input=String(input||'').normalize('NFKC').replace(/^SpotiMate\.io\s*[-–—]\s*/i,'')
      .replace(/^\s*(?:P?\d{1,3})[\s.、_-]+/i,'').replace(/(?:^|\s*[-–—]\s*)MyGO[!_]*\s*(?:[-–—]\s*|$)/ig,'')
      .replace(/[\s._-]*\((?:\d+|Explicit|Official Audio)\)\s*$/i,'').trim();
    const result=index.get(key(input))||index.get(key(input.replace(/\s*[（(【\[]?(?:live(?: ver\.?)?|instrumental|off vocal|original ver\.?|现场版|高音质|完整版|伴奏)[）)】\]]?\s*$/i,'')));
    if(result)return result;
  }
  return null;
}
