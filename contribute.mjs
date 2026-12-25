import {readFileSync,writeFileSync} from 'node:fs'
import './timing.js'
const data=new URL('./data/catalog.json',import.meta.url)
const book=new URL('./files/library.md',import.meta.url)
const read=f=>readFileSync(f,'utf8').replace(/^\uFEFF/,'')
const catalog=JSON.parse(read(data))
const arg=process.argv[2]
if(!arg)throw Error('用法  node contribute.mjs --check  或  node contribute.mjs candidate.json')
const additions=arg==='--check'?[]:[JSON.parse(read(arg))].flat()
for(const x of additions)if(typeof x?.body==='string')x.body=CutTiming.stamp(x.body)
const seen=new Set(),versions=new Map()
const keys='body date id origin project range series stage summary title type version'
const assert=(ok,msg)=>{if(!ok)throw Error(msg)}
for(const x of [...catalog,...additions]){
 assert(x&&Object.keys(x).sort().join(' ')===keys,'字段请对照 README')
 for(const k of keys.split(' ').slice(0,-1))assert(typeof x[k]==='string'&&(['range','summary'].includes(k)||x[k].trim()),'缺少字段 '+k)
 for(const k of [x.id,x.series])assert(/^[a-z0-9_-]+$/i.test(k)&&!Object.hasOwn(Object.prototype,k),'ID 或系列格式错误')
 assert(CutTiming.stamp(x.body)===x.body&&CutTiming.strip(x.body).trim(),'缺少现行配音规则或正文 '+x.id)
 assert(!CutTiming.check(x),x.id+' '+CutTiming.check(x))
 assert(!seen.has(x.id),'重复 ID '+x.id);seen.add(x.id)
 assert(['prompt','experience'].includes(x.type)&&['文案切片','音频朗读','视频剪辑','复盘归档'].includes(x.stage),'类型或阶段错误 '+x.id)
 assert(/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&Number.isFinite(Date.parse(x.date))&&new Date(x.date).toISOString().slice(0,10)===x.date,'日期错误 '+x.id)
 let series=versions.get(x.series)??{type:x.type,versions:new Set()}
 assert(series.type===x.type&&Number.isSafeInteger(x.version)&&x.version>0&&!series.versions.has(x.version),'版本冲突 '+x.id)
 if(additions.includes(x)){
  assert(x.version===Math.max(0,...series.versions)+1,'请顺次递增版本 '+x.id)
  assert(!catalog.some(y=>y.body.trim()===x.body.trim())&&!additions.some(y=>y!==x&&y.body.trim()===x.body.trim()),'重复正文 '+x.id)
 }
 series.versions.add(x.version);versions.set(x.series,series)
 const text=Object.values(x).join('\n')
 assert(!/(?:[a-z]:[\\/](?!\/)|\\\\[^\\\s]+\\|\/(?:Users|home)\/|github[_]pat_|gh[pousr]_[\w-]{15,}|sk-[\w-]{20,}|(?:token|password|api[_-]?key)\s*[:=]\s*\S{6,}|-----BEGIN .*PRIVATE KEY-----|\b1[3-9]\d{9}\b)/i.test(text),'疑似本机路径或隐私信息 '+x.id)
}
catalog.unshift(...additions.reverse())
if(arg!=='--check')catalog.sort((a,b)=>b.date.localeCompare(a.date)||b.version-a.version)
const md=catalog.map(x=>'# '+x.date+' '+x.project+' '+x.range+' · '+x.title+' v'+x.version+'\n\n'+x.body).join('\n\n---\n\n')
if(arg==='--check')assert(read(book).replaceAll('\r\n','\n')===md,'请同步合订本')
else{writeFileSync(book,md);writeFileSync(data,JSON.stringify(catalog,null,2))}
console.log('已校验',catalog.length,'条，新增',additions.length,'条。提交前仍需人工检查授权、隐私与事实。')
