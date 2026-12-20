// Cached, resolution-independent mountings. The centre stays dark for live text.
const mounts={
 '产出': ['M1 16 10 1H31L36 4H103L108 2H127L135 16 127 30H108L103 28H36L31 31H10Z',
 'M4 16 12 3H28L36 8M4 16 12 29H28L36 24M107 8 112 5H125L131 16 125 27H112L107 24',
 'M6 16 13 4H27L34 16 27 28H13ZM10 16 15 7H25L30 16 25 25H15Z',
 'M1 16 8 4 6 13ZM1 16 8 28 6 19ZM127 2 135 16 129 12ZM127 30 135 16 129 20Z'],
 '战力': ['M1 2H29L35 5H98L105 2H135L128 16 135 30H105L98 27H35L29 30H1L8 16Z',
 'M6 5H27L34 10M6 27H27L34 22M102 8 108 5H130L125 16 130 27H108L102 24M32 6 38 12M32 26 38 20',
 'M20 1 34 16 20 31 6 16ZM20 5 30 16 20 27 10 16Z',
 'M0 0 14 4 11 8ZM0 32 14 28 11 24ZM136 1 128 10 122 6ZM136 31 128 22 122 26ZM2 9 7 16 2 23 4 16Z'],
 '抽卡': ['M20 1Q27 1 34 4H104L119 2A14 14 0 0 1 119 30L104 28H34Q27 31 20 31A15 15 0 1 1 20 1Z',
 'M35 7Q24 -2 11 6M35 25Q24 34 11 26M105 10A13 13 0 1 1 105 22M108 11A11 11 0 0 1 123 6',
 'M20 3A13 13 0 1 0 20.1 3ZM3 23Q-4 17 18 10T37 9Q42 14 22 21T3 23Z',
 'M2 6 3 9 6 10 3 11 2 14 1 11 0 10 1 9ZM30 0 31 3 34 4 31 5 30 8 29 5 26 4 29 3ZM131 22 133 25 136 26 133 27 131 30 130 27 128 26 130 25Z'],
 '评分': ['M1 5H11L20 1 30 5H99L106 2H125L135 12V27H126L119 31 110 27H35L28 30H11L1 20Z',
 'M4 8V18L13 27H29M29 8H39M100 9 108 5H124L132 13V24H126M100 23 106 26M6 8H11',
 'M20 1 35 16 20 31 5 16ZM8 8H32V24H8ZM20 5 31 16 20 27 9 16Z',
 'M0 3 12 5 6 9ZM0 11 6 16 0 21ZM136 29 124 27 130 23ZM136 21 130 16 136 11ZM20 0 23 4 20 8 17 4Z']
};
export function mounting(t){
 const [shape,engraving,ring,facets]=t.frame || mounts[t.group], h='#'+t.hue, c='#'+t.tint;
 const tier=t.tier || [1,2,3,1,2,1,2,3,1,2,3][t.id];
 const gems=Array.from({length:tier},(_,i)=>{
   const x=70+6*(i-(tier-1)/2);
   return '<path d="M'+x+' 25l2.4 2-2.4 2-2.4-2Z"/>';
 }).join('');
 const crown=t.id===10?'<path d="M37 2L57 3L62 1L70 4L78 1L83 3L103 2L97 5H43Z M34 30L51 26L47 30ZM106 30L89 26L93 30Z" fill="url(#alloy)"/><circle cx="20" cy="16" r="12.5" stroke="#ffdfa3" fill="none"/>':'';
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="136" height="32" viewBox="0 0 136 32">
 <defs>
 <linearGradient id="alloy" x2=".95" y2=".32"><stop stop-color="${h}"/><stop offset=".13" stop-color="#fff"/><stop offset=".26" stop-color="${h}"/><stop offset=".44" stop-color="${c}"/><stop offset=".62" stop-color="${h}"/><stop offset=".73" stop-color="#fff"/><stop offset=".84" stop-color="${h}"/><stop offset="1" stop-color="${c}"/></linearGradient>
 <linearGradient id="enamel" x2="0" y2="1"><stop stop-color="${c}"/><stop offset=".19" stop-color="#16172a"/><stop offset=".52" stop-color="#060717"/><stop offset=".74" stop-color="#0c0c1a"/><stop offset="1" stop-color="${c}"/></linearGradient>
 <radialGradient id="well"><stop stop-color="${c}" stop-opacity=".37"/><stop offset="1" stop-color="#06071a" stop-opacity=".05"/></radialGradient></defs>
 <path d="${shape}" stroke="url(#alloy)" stroke-width="1" fill="url(#enamel)"/>
 <circle cx="118" cy="16" r="12" fill="url(#well)"/>
 <g fill="none" stroke="url(#alloy)" stroke-width=".8"><path d="${engraving}"/><path d="${ring}"/><path opacity=".8" d="M38 6.5H56L59 5H81L84 6.5H101M38 25.5H55L58 27H60M80 27H82L85 25.5H101"/></g>
 <path d="${facets}" fill="url(#alloy)"/><g fill="${h}">${gems}</g>${crown}${t.trim||''}</svg>`;
 return 'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")';
}
