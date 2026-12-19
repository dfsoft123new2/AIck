import {crestCSS} from './crests.mjs';
import {mounting} from './mounting.mjs';
import { readFile,writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const file = name=>new URL(name,import.meta.url);
export async function titleBadges(){
 const js=await readFile(file('badges.js'),'utf8')+'\n'+await readFile(file('grants.js'),'utf8');
 const list=Function(js+';return regalia;')();
 assert.equal(new Set(list.map(t=>t.name)).size,11);
 const sql=await readFile(file('../supabase/world.sql'),'utf8');
 for(const t of list) assert(sql.includes("('"+t.name+"',s."), 'Missing milestone: '+t.name);
 const images=await Promise.all(list.map(async t=>{
   const image=await readFile(file(t.id+'.webp'));
   return `.rg-${t.id}{--mount:${mounting(t)};--art:url(data:image/webp;base64,${image.toString('base64')});--hue:#${t.hue};--tint:#${t.tint}}`;
 }));
 const css=await crestCSS(Function(js+';return grantPlates;')())+'\n'+images.join('\n')+'\n'+await readFile(file('badges.css'),'utf8')+'\n'+await readFile(file('grants.css'),'utf8');
 return {css,js,integrate(source){
   const badge='function labTitleBadge(title, inline = false) {';
   const picker='ownTitleChoice.hidden = titleList.length < 2;';
   assert(source.includes(badge) && source.includes(picker),'Missing title picker integration');
   // A single unselected award must also be wearable without a gallery.
   return js+'\n'+source.replace(picker,'ownTitleChoice.hidden = titleList.length < 2 && !!worn;')
     .replace(/const TITLE_STYLES[\s\S]*?(?=const TITLE_MARKS)/,`const TITLE_STYLES={auto:'按称号自动匹配',...Object.fromEntries(Object.entries(grantPlates).map(([key,plate])=>[key,plate[1]]))};\n`)
     .replace(/const MILESTONE_CRESTS[\s\S]*?(?=const TITLE_MARK_LABELS)/,'')
     .replace(/function titleDesign[\s\S]*?(?=function labTitleBadge)/,'')
     .replace("$('#ownTitles').hidden = !titleList?.length;",`$('#ownTitles').hidden = !titleAccount;
       if (!titleList?.length) {
         ownTitleChoice.hidden=true;
         $('#ownTitleBadge').replaceChildren();
         if (!ownTitleStatus.textContent) ownTitleStatus.textContent='正在读取称号…';
       }`)
     .replace('const options = titleList.map',`const options = (worn?'':'<option value="" disabled>选择称号</option>') + titleList.map`)
     .replace('titleList = list;',`titleList = list;
       ownTitleStatus.textContent = list.length ? '' : '暂无称号 · 产出、战力、抽卡或评分达标后自动解锁。';`)
     .replace('if (seq === titleReadSeq && missingWorldRPC(error))',`if(seq===titleReadSeq && uid===cloud.uid) ownTitleStatus.textContent='称号读取失败，将自动重试。';
       if (seq === titleReadSeq && missingWorldRPC(error))`)
     .replace(/function labTitleBadge[\s\S]*?(?=async function readWornTitles)/,`function labTitleBadge(title){
       if(typeof title?.name!=='string') return '';
       const emblem=regalia.find(t=>t.name===title.name);
       return emblem?regaliaBadge(emblem):grantBadge(title);
     }\n`)
     .replace('<div class="title-appearance', '${grantPicker()}<div class="title-appearance')
     .replace('const updatePreview = () => {',`const picker=form.querySelector('.rg-choices');
      picker.addEventListener('click',e=>{
        const btn=e.target.closest('button');
        if(!btn||busy)return;
        const t=regalia[btn.dataset.milestone];
        if(t){
          setExisting(loaded,loaded?.find(item=>item.name===t.name)?.id||'');
          setAppearance({name:t.name,color:'#'+t.hue});
          return;
        }
        const key=btn.dataset.plate;
        if(regalia.some(t=>t.name===name.value.trim())){setExisting(loaded);name.value='';name.focus();}
        if(busy||!Object.hasOwn(grantPlates,key))return;
        style.value=key;
        color.value='#'+(grantPlates[key][3]||regalia[grantPlates[key][0]].hue);
        updatePreview();
      });
      const updatePreview = () => {
        const chosen=regalia.find(t=>t.name===name.value.trim());
        picker.querySelector('.rg-hint').hidden=!chosen;
        for(const btn of picker.querySelectorAll('button'))btn.setAttribute('aria-pressed',String(chosen?btn.dataset.milestone===String(chosen.id):btn.dataset.plate===style.value));`);
 }};
}

// Optional stand-alone art preview. Never included in the game bundle.
export async function titleGallery(){
 const badges=await titleBadges();
 const css=badges.css+'\n'+await readFile(file('titles.css'),'utf8');
 const js=badges.js+'\n'+await readFile(file('titles.js'),'utf8');
 await writeFile(file('../称号图鉴.html'),`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>算力祈愿 · 称号图鉴</title><style>body{background:#080d1e;display:grid;place-items:center;min-height:90vh}button{cursor:pointer}${css}</style><button id="rg-open">称号图鉴</button><script>${js}
mountRegalia(document.getElementById('rg-open'),true);</script></html>`);
}
