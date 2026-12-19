import {mounting} from './mounting.mjs';
import {readFile} from 'node:fs/promises';
const cuts=[
 ['M39 4H30L21 1 15 8 1 2 5 12 2 11 10 21 7 20 21 31 30 28H39','M1 2 18 12 12 14 5 11ZM6 13 17 18 14 21ZM10 21 22 26 21 30ZM23 2 30 7 36 5Z'],
 ['M39 3 30 6 23 0 15 6 6 4 9 12 1 16 9 20 6 28 15 26 23 32 30 26 39 29','M23 1 27 7 19 7ZM1 16 11 13 11 19ZM23 31 27 25 19 25ZM7 5 14 7 10 11ZM7 27 14 25 10 21Z'],
 ['M39 5H31L27 1H12L2 12V20L12 31H27L31 27H39','M2 13 13 2H18L2 18ZM4 21 11 14V21L7 24ZM9 26 13 30H25L20 26ZM29 4 34 7 28 8Z'],
 ['M39 5Q28 7 26 1Q12 2 6 12L1 16 6 20Q12 30 26 31Q28 25 39 27','M26 1Q10 14 26 31Q-5 16 26 1ZM3 16 8 13 8 19ZM32 8 37 6 33 10Z'],
 ['M39 5 32 4 27 0 24 6 12 1 14 9 2 7 7 16 2 25 14 23 12 31 24 26 27 32 32 28 39 27','M3 8 16 13 8 16ZM3 24 16 19 8 16ZM13 2 23 9 15 10ZM13 30 23 23 15 22ZM27 1 30 6 25 7Z'],
 ['M39 4H31L26 1 12 4 6 10 8 13 1 16 8 19 6 22 12 28 26 31 31 28H39','M1 16 12 13 12 19ZM8 10 13 5 24 3 16 9ZM8 22 13 27 24 29 16 23ZM29 4 37 5 32 8Z']
];
export async function crestCSS(plates){
 const rules=await Promise.all(Object.entries(plates).filter(([,v])=>v[3]).map(async ([key,[,,,hue,tint,f]],i)=>{
   const [edge,facets]=cuts[f];
   const tier=i%4+1;
   const cap=`<path d="${edge}" fill="url(#enamel)" stroke="url(#alloy)" stroke-width="1.15"/>
   <path d="${facets}" fill="url(#alloy)" stroke="#${hue}" stroke-width=".45"/>
   <circle cx="20" cy="16" r="10.2" fill="#060717"/><circle cx="20" cy="16" r="10" fill="url(#well)"/><g fill="none" stroke="url(#alloy)"><circle cx="20" cy="16" r="12" stroke-width=".75" stroke-dasharray="${tier*4} 1.7"/><circle cx="20" cy="16" r="10.3" stroke-width=".55"/>
   <path d="M29 7L34 11L38 7M29 25L34 21L38 25" stroke-width=".8"/></g>
   <path d="M34 12L36 16L34 20L32 16Z" fill="#${hue}"/><path d="M34 12V20L32 16Z" fill="white"/>`;
   const trim=cap+`<g transform="translate(136 0) scale(-1 1)">${cap}</g>
     <path fill="url(#alloy)" d="M38 4L54 2L61 4L68 ${4-tier}L75 4L82 2L98 4L76 5H60Z M38 28L55 27L47 30ZM98 28L81 27L89 30Z"/>`;
   const frame=['M34 4H102V28H34Z','M39 6H50M86 6H97','M40 26H52M84 26H96','M65 4L68 2L71 4Z'];
   const image=await readFile(new URL(`crests/${key}.webp`,import.meta.url));
   return `.rg-x-${key}{--hue:#${hue};--tint:#${tint};--mount:${mounting({hue,tint,tier,trim,frame})};--art:url(data:image/webp;base64,${image.toString('base64')})}`;
 }));
 return rules.join('\n');
}
