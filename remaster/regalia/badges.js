// Art and labels are local; ownership always comes from the authenticated inventory.
const regalia = [
 ['星炉初鸣','产出','1 秭 / 秒','群星第一次听见了炉心的脉搏。','78efff','196aff','ignite'],
 ['恒序铸界','产出','1 穰 / 秒','你把恒星的余烬，铸成了世界的骨架。','ffdc91','945aff','forge'],
 ['无尽源潮','产出','1 沟 / 秒','潮水退去时，岸上留下了新的星系。','69fff6','774bff','tide'],
 ['星核裂界','战力','1 京','第一道裂痕，横贯了整片夜空。','ff7fbc','a632ff','rift'],
 ['引力终域','战力','1 垓','越过这条线，连光也只能下坠。','ffa276','fa2546','fall'],
 ['概率观测','抽卡','1,000 万次','无数次偶然，在镜中显出了轨迹。','69ffd8','008f88','orbit'],
 ['星海穷举','抽卡','1 亿次','每一颗星，都曾是一种可能。','ffaeeb','8349ff','spiral'],
 ['因果尽算','抽卡','10 亿次','亿万条分岔，终于指向同一个答案。','ffe6a9','e43d65','knot'],
 ['星渊解码','评分','2,500 分','你读懂了星空中第一行密文。','96cdff','4659ff','decode'],
 ['维度跃迁','评分','3,000 分','从更高处看，宇宙薄如一页纸。','bcfff9','ac62ff','prism'],
 ['奇点终见','评分','3,500 分','万物归于一点，而你仍在观测。','ffdfa3','d5903d','eclipse']
].map(([name,group,goal,lore,hue,tint,effect],id)=>({name,group,goal,lore,id,hue,tint,style:`rg-${id} rg-${effect}`}));
// Engraved finials stay legible at chat scale, without running idle animation.
const regaliaMarks=[
  "M10 1 L12.4 7.6 19 10 12.4 12.4 10 19 7.6 12.4 1 10 7.6 7.6Z M10 7.6 7.6 10 10 12.4 12.4 10Z",
  "M10 1.5 18 6 10 10.5 2 6Z M2 10.4 10 14.9 18 10.4 M2 14.4 10 18.9 18 14.4",
  "M1 6Q5 1 10 5T19 4 M1 11Q5 6 10 10T19 9 M1 16Q5 11 10 15T19 14",
  "M16 1 3 11H9L5 19 18 8.5H12Z",
  "M10 4a6 6 0 1 0 .01 0 M10 1V6M10 14V19 M1 10H6M14 10H19 M10 8a2 2 0 1 0 .01 0",
  "M1 10Q10 -2 19 10 10 22 1 10Z M10 6.5a3.5 3.5 0 1 0 .01 0",
  "M10 1 12.4 7.6 19 10 12.4 12.4 10 19 7.6 12.4 1 10 7.6 7.6Z M3 3 5 5 M15 15 17 17 M17 3 15 5 M5 15 3 17",
  "M3 2H17C17 9 3 11 3 18H17C17 11 3 9 3 2Z M7 5H13M7 15H13",
  "M7 2 2 6V14L7 18 M13 2 18 6V14L13 18 M10 6V14 M6 10H14",
  "M10 1 19 10 10 19 1 10Z M10 6 14 10 10 14 6 10Z",
  "M10 3.6a6.4 6.4 0 1 0 .01 0 M10 1V6 M10 14V19 M1 10H6 M14 10H19 M10 7 13 10 10 13 7 10Z M3 3 4 4 M16 16 17 17 M3 17 4 16 M16 4 17 3"
];
function regaliaBadge(t){
 return `<bdi class="rg-pin ${t.style}" title="${t.group} · ${t.goal}"><i aria-hidden="true"></i><strong>${t.name}</strong><svg width="16" height="16" viewBox="0 0 20 20" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path d="${regaliaMarks[t.id]}"/></svg></bdi>`;
}
