const faceSet=['👍','❤️','😂','😮','😭','🔥','🎉','🤝','👀','🐸','🍀','🚀'];
const faceNames=['赞','爱心','笑哭','震惊','大哭','火了','庆祝','握手','围观','青蛙','好运','起飞','滑稽','狗头','菜狗','吃瓜'];

function meme(body){return `<svg class="meme" viewBox="0 0 64 64" aria-hidden="true"><g stroke="#542d20" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`}
const goldFace='<circle cx="32" cy="32" r="30" fill="#ffb320"/><ellipse cx="32" cy="29" rx="28" ry="26" fill="#ffda45" stroke="none"/>';
const dogEyes='<path d="M13 28q5-5 11 0m13-3q5-6 11-2" fill="none"/><g fill="#30211c" stroke="none"><ellipse cx="20" cy="33" rx="3.5" ry="3"/><ellipse cx="44" cy="30" rx="3.5" ry="3"/><path d="M23 39q0-5 11-3 3 4-5 7z"/></g><path d="M29 42q-1 7-9 3m9-3q7 9 16-2" fill="none"/>';
faceSet.push(
 meme(goldFace+'<path d="M7 26Q15 13 30 23L29 28Q17 24 7 30ZM34 23Q49 13 57 26L57 30Q46 24 35 28Z" fill="white"/><path d="M12 15q5-6 14-2m12 0q8-3 14 2M8 34C14 62 50 62 56 34" fill="none" stroke-width="3"/><g fill="#542d20"><circle cx="13" cy="24" r="3"/><circle cx="39" cy="23" r="3"/></g><path stroke="#f48b44" stroke-width="4" d="M13 33h7m24 0h7"/>'),
 meme('<path fill="#eaa047" d="M7 29Q3-6 14 9L25 17Q32 14 39 15L50 4Q57 0 56 25Q72 54 38 59Q-3 63 7 29Z"/><path fill="#fff0cc" stroke="none" d="M7 39Q15 44 24 36Q30 30 41 36Q50 41 58 32Q64 53 37 58Q10 60 7 39M10 22L10 12L19 20M45 16L52 9L53 20"/>'+dogEyes),
 meme('<path fill="#5fbb46" stroke="#285432" d="M9 50Q-3 42 6 30Q-3 17 12 15Q8 1 26 9Q34-4 43 9Q60 3 55 19Q68 23 58 36Q67 49 50 54Q37 68 9 50Z"/><path fill="#d9f596" stroke="#437533" d="M12 31Q6 9 22 21Q30 17 39 19Q55 3 52 30Q60 42 46 52L33 60Q3 53 12 31Z"/><path fill="#ffffdf" stroke="none" d="M12 40Q20 45 24 36Q29 31 39 37Q46 42 53 34Q53 51 33 57Q14 52 12 40"/>'+dogEyes+'<path fill="#95dc58" stroke="#367438" d="M33 61Q10 61 4 40Q21 44 33 61Q41 46 60 39Q57 59 33 61Z"/>'),
 meme(goldFace+'<ellipse cx="22" cy="23" rx="6" ry="7" fill="white"/><ellipse cx="43" cy="23" rx="6" ry="7" fill="white"/><circle cx="25" cy="24" r="2"/><circle cx="46" cy="24" r="2"/><path fill="#52c776" d="M4 34Q31 30 60 34Q55 62 32 62Q9 62 4 34Z"/><path fill="#ff5c5a" stroke="#ffeac2" d="M7 35H57Q51 55 32 55Q13 55 7 35Z"/><path d="M20 39l1 2m12 4v2m10-8-1 2" stroke-width="3"/>'));
// Stored ids are append-only; categories only change display order.
for(const entry of ["🐵猴子", "🙈捂眼猴", "🙉捂耳猴", "🙊捂嘴猴", "🐒小猴子", "🦍大猩猩", "🦧红毛猩猩", "🐶狗狗", "🐱猫猫", "🐭老鼠", "🐹仓鼠", "🐰兔子", "🦊狐狸", "🐻熊", "🐼熊猫", "🐨考拉", "🐯老虎", "🦁狮子", "🐮牛", "🐷猪", "🐽猪鼻子", "🐔鸡", "🐧企鹅", "🐦小鸟", "🐤小鸡", "🐣破壳", "🐥鸡仔", "🦆鸭子", "🦅老鹰", "🦉猫头鹰", "🦇蝙蝠", "🐺狼", "🐗野猪", "🐴马", "🦄独角兽", "🐝蜜蜂", "🐛毛毛虫", "🦋蝴蝶", "🐌蜗牛", "🐞瓢虫", "🐜蚂蚁", "🦟蚊子", "🦗蟋蟀", "🕷蜘蛛", "🦂蝎子", "🐢乌龟", "🐍蛇", "🦎蜥蜴", "🦖霸王龙", "🦕恐龙", "🐙章鱼", "🦑鱿鱼", "🦐虾", "🦞龙虾", "🦀螃蟹", "🐡河豚", "🐠热带鱼", "🐟鱼", "🐬海豚", "🐳鲸鱼", "🦈鲨鱼", "🐊鳄鱼", "🐅虎", "🐆豹子", "🦓斑马", "🐘大象", "🦏犀牛", "🦛河马", "🐪骆驼", "🦙羊驼", "🦒长颈鹿", "🐃水牛", "🐂公牛", "🐄奶牛", "🐎赛马", "🐖小猪", "🐏公羊", "🐑绵羊", "🐐山羊", "🦌鹿", "🐕小狗", "🐩贵宾犬", "🐈小猫", "🐓公鸡", "🦃火鸡", "🦚孔雀", "🦜鹦鹉", "🦢天鹅", "🦩火烈鸟", "🕊鸽子", "🐇白兔", "🦝浣熊", "🦨臭鼬", "🦡獾", "🦦水獭", "🦥树懒", "🐁白鼠", "🐀大鼠", "🐿松鼠", "🦔刺猬", "🐾脚印", "🐉龙", "🐲龙头", "🦘袋鼠", "🦭海豹", "🦬野牛", "🦣猛犸象", "🦫海狸", "🦤渡渡鸟", "🪿鹅", "🫏驴", "🫎驼鹿", "🪼水母", "😀开心", "😃笑脸", "😄大笑", "😁嘿嘿", "😆笑死", "😅汗颜", "🤣笑翻", "🥲含泪微笑", "😊害羞", "😇天使", "🙂微笑", "🙃倒脸", "😉眨眼", "😌欣慰", "😍花痴", "🥰喜欢", "😘飞吻", "😗亲亲", "😋馋了", "😛吐舌", "😜调皮", "🤪发疯", "😝鬼脸", "🤑发财", "🤗抱抱", "🤭偷笑", "🤫嘘", "🤔思考", "🤐闭嘴", "🤨怀疑", "😐无语", "😑麻了", "😶沉默", "😏坏笑", "😒嫌弃", "🙄白眼", "😬尴尬", "🤥说谎", "😴睡觉", "🤤流口水", "😪困了", "😷口罩", "🤒发烧", "🤕受伤", "🤢恶心", "🤮吐了", "🤧喷嚏", "🥵热", "🥶冷", "🥴晕了", "😵晕倒", "🤯炸裂", "🤠牛仔", "🥳派对", "😎墨镜", "🤓学霸", "🧐观察", "😕困惑", "😟担心", "🙁不开心", "😯惊讶", "😲震惊", "😳脸红", "🥺可怜", "😦失望", "😨害怕", "😰冷汗", "😢流泪", "😱尖叫", "😖纠结", "😣难受", "😞失落", "😓冒汗", "😩累了", "😫崩溃", "🥱哈欠", "😤哼", "😡生气", "🤬怒骂", "😈恶魔", "💀骷髅", "💩便便", "🤡小丑", "👻幽灵", "👽外星人", "🤖机器人", "😺开心猫", "😸笑猫", "😹笑哭猫", "😻爱心猫", "😼坏笑猫", "😽亲亲猫", "🙀惊恐猫", "😿哭猫", "😾生气猫", "🫠融化", "🫡敬礼", "🫣偷看", "👋挥手", "👌好的", "👎踩", "👏鼓掌", "🙌举手", "👐摊手", "🙏拜托", "💪加油", "👊出拳", "✊拳头", "🤞许愿", "🤟爱你", "🤘摇滚", "🤙打电话", "👈指左", "👉指右", "👆向上", "👇向下", "✋暂停", "🤚举手背", "🖐五指", "🖖长寿", "🫶比心", "🫰手指心", "🫵就是你", "🧠大脑", "👑皇冠", "💋吻", "💔心碎", "💕爱心", "💖闪亮心", "💗心动", "💘一箭穿心", "💝礼物心", "💞旋转心", "💟心形", "💜紫心", "🧡橙心", "💛黄心", "💚绿心", "💙蓝心", "🖤黑心", "🤍白心", "🤎棕心", "💯满分", "💢怒气", "💥爆炸", "💫头晕", "💦汗水", "💨开溜", "💤睡眠", "💬聊天", "💭想法", "❓问号", "❗感叹号", "✅正确", "❌错误", "🚫禁止", "⚠警告", "🍎苹果", "🍐梨", "🍊橘子", "🍋柠檬", "🍌香蕉", "🍉西瓜", "🍇葡萄", "🍓草莓", "🍈甜瓜", "🍒樱桃", "🍑桃子", "🥭芒果", "🍍菠萝", "🥥椰子", "🥝猕猴桃", "🍅番茄", "🥑牛油果", "🍆茄子", "🥕胡萝卜", "🌽玉米", "🌶辣椒", "🥒黄瓜", "🥬青菜", "🥦西兰花", "🍄蘑菇", "🥔土豆", "🍞面包", "🧀芝士", "🍗鸡腿", "🍔汉堡", "🍟薯条", "🍕披萨", "🌭热狗", "🍜拉面", "🍚米饭", "🍣寿司", "🥟饺子", "🍢串串", "🍿爆米花", "🍦冰淇淋", "🍩甜甜圈", "🍪饼干", "🎂生日蛋糕", "🍰蛋糕", "🍫巧克力", "🍬糖果", "🍭棒棒糖", "🧋奶茶", "☕咖啡", "🍵茶", "🍺啤酒", "🍻干杯", "🥂庆祝", "🎮游戏", "🎲骰子", "🎯命中", "🏆冠军", "🥇金牌", "🥈银牌", "🥉铜牌", "🎁礼物", "🧧红包", "💎钻石", "💰钱袋", "💸钞票", "📈上涨", "📉下跌", "📊数据", "🧪实验", "🧬基因", "💻电脑", "🖥显示器", "📱手机", "💡灵感", "🔋电量", "⏳等待", "⏰闹钟", "🔔提醒", "🎺喇叭", "🎵音乐", "🎧耳机", "🎤麦克风", "🎈气球", "🎊礼花", "🎆烟花", "🎇烟火", "✨闪耀", "⭐星星", "🌟金星", "🌠流星", "🌙月亮", "🌚黑脸", "🌝月亮脸", "🌞太阳", "🌈彩虹", "⚡闪电", "❄雪花", "🌊海浪", "🌍地球", "🪐星球", "🌌银河", "🌹玫瑰", "🥀枯萎", "🌻向日葵", "🌸樱花", "🌱幼苗", "🌵仙人掌", "🌲松树", "🍁枫叶", "🗿石像", "🛸飞碟", "🏅勋章", "🔮水晶球", "🧿守护", "🧨鞭炮", "🛡盾牌", "🧲磁铁", "⚙齿轮", "🔑钥匙", "💣炸弹", "🧸玩偶", "🪄魔法"]){const [icon,...name]=Array.from(entry);faceSet.push(icon);faceNames.push(name.join(''))}
const faceGroups={"常用": [13, 14, 15, 16, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], "动物": [17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 10, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127, 128, 129], "心情": [130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140, 141, 142, 143, 144, 145, 146, 147, 148, 149, 150, 151, 152, 153, 154, 155, 156, 157, 158, 159, 160, 161, 162, 163, 164, 165, 166, 167, 168, 169, 170, 171, 172, 173, 174, 175, 176, 177, 178, 179, 180, 181, 182, 183, 184, 185, 186, 187, 188, 189, 190, 191, 192, 193, 194, 195, 196, 197, 198, 199, 200, 201, 202, 203, 204, 205, 206, 207, 208, 209, 210, 211, 212, 213, 214, 215, 216, 217, 218, 219, 220, 221, 222, 223, 224, 225, 226, 227], "互动": [228, 229, 230, 231, 232, 233, 234, 235, 236, 237, 238, 239, 240, 241, 242, 243, 244, 245, 246, 247, 248, 249, 250, 251, 252, 253, 254, 255, 256, 257, 258, 259, 260, 261, 262, 263, 264, 265, 266, 267, 268, 269, 270, 271, 272, 273, 274, 275, 276, 277, 278, 279, 280, 281, 282, 283, 284, 285, 286], "美食": [287, 288, 289, 290, 291, 292, 293, 294, 295, 296, 297, 298, 299, 300, 301, 302, 303, 304, 305, 306, 307, 308, 309, 310, 311, 312, 313, 314, 315, 316, 317, 318, 319, 320, 321, 322, 323, 324, 325, 326, 327, 328, 329, 330, 331, 332, 333, 334, 335, 336, 337, 338, 339], "趣物": [340, 341, 342, 343, 344, 345, 346, 347, 348, 349, 350, 351, 352, 353, 354, 355, 356, 357, 358, 359, 360, 361, 362, 363, 364, 365, 366, 367, 368, 369, 370, 371, 372, 373, 374, 375, 376, 377, 378, 379, 380, 381, 382, 383, 384, 385, 386, 387, 388, 389, 390, 391, 392, 393, 394, 395, 396, 397, 398, 399, 400, 401, 402, 403, 404, 405, 406, 407, 408]};
function faceStrip(m,mine,dm=false){
 const chips=(m.faces||[]).map(([i,n,on])=>`<button type="button" title="${faceNames[i-1]}" data-face="${i}" aria-pressed="${!!on}">${faceSet[i-1]} <b>${Number(n)}</b></button>`).join('');
 return `<span class="face-strip" data-own="${+!!mine}" data-mid="${esc(m.id)}" data-dm="${+dm}">${chips}<button type="button" data-face="pick" aria-label="贴表情" title="贴表情">☺＋</button>${mine&&chips?'<button type="button" data-face="people">谁贴的</button>':''}</span>`;
}
const facePicker=document.createElement('dialog');facePicker.className='face-picker';facePicker.setAttribute('aria-label','贴表情');document.body.append(facePicker);
facePicker.onclick=e=>{if(e.target===facePicker)facePicker.close()};
let faceBusy=false;
async function faceClick(e){
 const btn=e.target.closest('[data-face]');if(!btn||btn.disabled||faceBusy)return;
 const strip=btn.closest('.face-strip'),id=strip.dataset.mid,dm=strip.dataset.dm==='1',uid=cloud.uid,seq=dmSeq;
 const selected=new Set(Array.from(strip.querySelectorAll('[aria-pressed=true]'),b=>b.dataset.face));
 const apply=async i=>{
  facePicker.close();if(faceBusy||cloud.uid!==uid||!chatActive()||(dm&&seq!==dmSeq))return;
  faceBusy=true;
  try{
   const faces=unwrap(await communityClient().rpc('frontier_react',{p_id:id,p_dm:dm,p_face:selected.has(i)?-Number(i):Number(i)}));
   if(uid!==cloud.uid||!chatActive()||(dm&&seq!==dmSeq))return;
   const host=dm?dmBox:chatList;
   for(const el of host.querySelectorAll('.face-strip'))if(el.dataset.mid===id)el.outerHTML=faceStrip({id,faces},el.dataset.own==='1',dm);
   if(dm)void dmRefresh?.();else void pollChat();
  }catch(err){if(uid===cloud.uid&&(!dm||seq===dmSeq))(dm?dmBox.querySelector('[role=status]'):chatStatus).textContent=err.message==='MUTED'?'禁言期间无法贴表情。':err.message==='FACE_TARGET'?'这条消息已无法互动。':'贴表情失败，请稍后重试。'}finally{faceBusy=false}
 };
 if(btn.dataset.face==='people'){
  facePicker.setAttribute('aria-label','谁贴的');
  facePicker.innerHTML='<form method="dialog"><strong>谁贴的</strong><button aria-label="关闭">×</button></form><div class="face-people">正在读取…</div>';
  const list=facePicker.lastElementChild;facePicker.showModal();
  try{
   const rows=unwrap(await communityClient().rpc('frontier_face_people',{p_id:id,p_dm:dm}));
   if(!facePicker.open||!list.isConnected||uid!==cloud.uid||!chatActive()||(dm&&seq!==dmSeq))return;
   list.innerHTML=rows.map(([name,icons])=>`<div><strong>${esc(name)}</strong><div>${icons.map(i=>faceSet[i-1]).join(' ')}</div></div>`).join('')||'暂无表情';
  }catch{list.textContent='暂时无法查看，请稍后重试。'}return;
 }
 if(btn.dataset.face!=='pick')return apply(btn.dataset.face);
 openFaces('贴表情',selected,apply);
}
function faceText(text){return esc(text).replace(/\[(滑稽|狗头|菜狗|吃瓜)\]/g,(_,name)=>faceSet[faceNames.indexOf(name)])}
function composeFaces(field){
 if(!field||field.disabled||field.readOnly)return;
 const start=field.selectionStart,end=field.selectionEnd;
 openFaces('发送表情',new Set(),key=>{
  facePicker.close();if(!field.isConnected||field.disabled||field.readOnly)return;
  const i=Number(key)-1,text=i>=12&&i<=15?'['+faceNames[i]+']':faceSet[i];
  if(field===chatText)return insertChatText(text,start,end);
  if(field.value.length-end+start+text.length>field.maxLength){dmBox.querySelector('[role=status]').textContent='消息已达长度上限。';return}
  field.setRangeText(text,start,end,'end');field.dispatchEvent(new Event('input',{bubbles:true}));field.focus();
 });
}
chatEmojiButton.onclick=()=>{showChatPicker(null);composeFaces(chatText)};
function openFaces(title,selected,apply){
 facePicker.setAttribute('aria-label',title);
 facePicker.innerHTML=`<form method="dialog"><strong>${title}</strong><button aria-label="关闭">×</button></form><input type="search" placeholder="搜表情，例如：猴、狗头、笑" aria-label="搜索表情"><nav>${Object.keys(faceGroups).map(k=>`<button type="button">${k}</button>`).join('')}</nav><section></section>`;
 const input=facePicker.querySelector('input'),grid=facePicker.querySelector('section'),tabs=facePicker.querySelectorAll('nav button');
 let category='常用';
 function render(){
  const q=input.value.trim();
  const ids=q?faceSet.map((_,j)=>j+1).filter(i=>faceNames[i-1].includes(q)||faceSet[i-1]===q):faceGroups[category];
  tabs.forEach(t=>t.setAttribute('aria-pressed',String(!q&&t.textContent===category)));
  grid.innerHTML=ids.map(i=>`<button type="button" data-choice="${i}" aria-label="${faceNames[i-1]}" aria-pressed="${selected.has(String(i))}">${faceSet[i-1]}<small>${faceNames[i-1]}</small></button>`).join('')||'<p>没有找到，换个词试试</p>';
  grid.scrollTop=0;
 }
 tabs.forEach(t=>t.onclick=()=>{category=t.textContent;input.value='';render()});input.oninput=render;
 grid.onclick=event=>{const choice=event.target.closest('[data-choice]');if(choice)apply(choice.dataset.choice)};
 render();facePicker.showModal();
}
chatList.addEventListener('click',faceClick);dmBox.addEventListener('click',faceClick);
