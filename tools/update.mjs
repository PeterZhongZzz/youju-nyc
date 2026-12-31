// 每天读取主办方公开的 Luma 日历订阅，更新 events.json。人工写过的介绍不会被覆盖。
import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
export const FEEDS=[['cal-sycgGqlqC6jvMIp','Table Unknown','饭局聚会'],['cal-xo8y07chQVnOipa','留白读书会','文化读书'],['cal-Sc85BAZzQ7GZiZE','重音社','文化读书'],['cal-sO1FL8RKD7F8Gcy','心声合唱团','音乐现场']];
const un=s=>s.replace(/\\n/gi,'\n').replace(/\\([,;\\])/g,'$1');
export function parse(ics){return ics.replace(/\r?\n[ \t]/g,'').split('BEGIN:VEVENT').slice(1).map(b=>{const g=k=>un(b.match(new RegExp('^'+k+'(?:;[^:\\n]*)?:(.*)$','m'))?.[1]?.trim()||'');return {start:g('DTSTART'),end:g('DTEND'),title:g('SUMMARY'),desc:g('DESCRIPTION'),loc:g('LOCATION'),status:g('STATUS')}})}
const ny=s=>{const m=s.match(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)(Z?)$/);if(!m)return null;if(!m[7])return [`${m[1]}-${m[2]}-${m[3]}`,`${m[4]}:${m[5]}`];return new Date(Date.UTC(+m[1],m[2]-1,+m[3],+m[4],+m[5])).toLocaleString('sv-SE',{timeZone:'America/New_York'}).slice(0,16).split(' ')};
const skip=/待定|to confirm|tbd|craftclass|masterclass|法拉盛|flushing|queens|皇后区|儿童|zoom|线上|online|女生专场|referral|推荐计划/i,cats=[[/单身|相亲|singles/i,'单身交友'],[/脱口秀|开放麦/,'脱口秀演出'],[/桌游|剧本杀|狼人杀|麻将/,'桌游剧本杀'],[/徒步|滑雪|羽毛球|篮球/,'运动户外'],[/观影|放映|电影/,'电影展览'],[/饭局|酒局|dinner|drink/i,'饭局聚会']];
export function merge(data,ics,[,host,cat],now){let added=0,changed=0;const today=now.toLocaleDateString('sv-SE',{timeZone:'America/New_York'}),stamp=today.replace(/(\d+)-0?(\d+)-0?(\d+)/,'$1年$2月$3日');
for(const v of parse(ics)){const url='https://luma.com/'+((v.desc+' '+v.loc).match(/https:\/\/(?:luma\.com|lu\.ma)\/(?!event\/|join)([\w-]+)/)?.[1]||''),s=ny(v.start),en=ny(v.end);if(url.length<20||!s||s[0]<today)continue;
const old=data.events.find(e=>e.url===url);if(v.status==='CANCELLED'){if(old){data.events=data.events.filter(e=>e!==old);changed++}continue}
if(old){if(old.date!==s[0]){old.date=s[0];old.start=s[1];old.end=en?.[1]||'';old.notes=[`改期到 ${+s[0].slice(5,7)} 月 ${+s[0].slice(8)} 日`,...old.notes];changed++}old.checked=stamp;continue}
const far=new Date(+now+45*864e5).toLocaleDateString('sv-SE',{timeZone:'America/New_York'});if(s[0]>far)continue;
if(!/\p{Script=Han}/u.test(v.title)||skip.test(v.title+' '+v.loc+' '+v.desc))continue;
data.events.push({id:'luma-'+url.split('/').pop(),title:v.title.replace(/\p{Extended_Pictographic}|\uFE0F/gu,'').trim(),date:s[0],start:s[1],end:en?.[1]||'',venue:/^https?:|^$/.test(v.loc)?'报名后公布地址':v.loc,area:'',city:/jersey city|hoboken/i.test(v.loc)?'Jersey City':/brooklyn/i.test(v.loc)?'Brooklyn':'New York',...(/jersey city|hoboken/i.test(v.loc)?{state:'NJ'}:{}),host,price:'',url,category:cats.find(c=>c[0].test(v.title))?.[1]||cat,blurb:`${host}的华语活动，介绍和报名方式见主办方页面。`,notes:[],featured:false,checked:stamp});added++}
data.events=data.events.filter(e=>e.date>=today);return {added,changed}}
if(import.meta.url===pathToFileURL(process.argv[1]).href){const file=new URL('../events.json',import.meta.url),data=JSON.parse(await readFile(file,'utf8'));let bad=0;
for(const f of FEEDS){try{const r=await fetch('https://api.luma.com/ics/get?entity=calendar&id='+f[0]);const t=await r.text();if(!r.ok||!t.includes('BEGIN:VCALENDAR'))throw new Error('HTTP '+r.status);const n=merge(data,t,f,new Date());console.log(`${f[1]}：新增 ${n.added}，改动 ${n.changed}`)}catch(e){bad++;console.error(`${f[1]}：没读到，保留原有活动。${e.message}`)}}
if(bad===FEEDS.length)process.exit(1);await writeFile(file,JSON.stringify(data,null,1))}
