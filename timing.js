'use strict'
// One rule for the browser, exported text and the repository importer.
globalThis.CutTiming=(()=>{
 const note='【现行配音与字幕规则】仅在生成 TTS 时设置 1.3×。已生成的配音在 ChatCut 按 1.0× 播放，不再变速。字幕保持原始比例，不缩放、不整体拉伸或压缩时间码，逐句按最终音频的实际起止对齐。超时先核对空档，完整口播仍超限就标记待处理。'
 const strip=text=>String(text??'').replaceAll(note,'').trimEnd()
 function stamp(text){
  const body=strip(text)
  return body.trim()?body+'\n\n'+note:''
 }
 function issue(text){
  const clean=strip(text).normalize('NFKC').toLowerCase().replace(/[ \t*]/g,'')
  const clauses=clean.split(/[，。；！!;,\n]/)
  for(let part of clauses){
   const original=part
   part=part.replace(/tts(?:生成|制作|朗读|时|端|语速|设置|为|已|按|以|设为|倍速|阶段|的|速度|[:=])*1\.30*(?:倍速|倍|x|×)(?!\d)/g,'')
   part=part.replace(/(?:不要|不得|严禁|禁止|无需|不准|不再|不用|避免|不可|不能|请勿|不做|不)[^、，。；\n]{0,16}?(?:缩放|缩小|放大|拉伸|变速|提速|加速|减速|调速|压缩|倍速|加快|放慢|改速)(?:到|至|为|按)?(?:\d+(?:\.\d+)?(?:倍速|倍|x|×|%))?/g,'')
   part=part.replace(/\d+(?:\.\d+)?倍行距/g,'').replace(/(?:画面|构图|镜头|图片|视频画幅)(?:裁切)?(?:等比)?(?:缩放|放大|缩小)(?:至|到|为|约)?\d+(?:\.\d+)?(?:倍|x|×|%)/g,'')
   if(/^(?:tts)?(?:语速|tts生成语速)(?:固定为|为|设置为|设为)?1\.30*(?:x|×|倍速|倍)?$/.test(part))continue
   const voice=/配音|音频|人声|旁白|口播|原音|语音|录音|补录|声音|朗读|语速|音轨|同期声/.test(part)
   const sub=/字幕|时间码|srt/.test(part)
   const tts=/tts|合成语音|生成配音|生成阶段|朗读阶段/.test(part)&&!/chatcut|导入后|剪辑端|时间线/.test(part)
   let bad=false
   if(/(?:字幕|时间码|srt).{0,10}(?:缩放|缩小|放大|拉伸|压缩|倍速|提速|加速|变速|等比调整)|(?:缩放|拉伸|压缩|加速|提速|变速)(?:全部|所有|整条)?(?:字幕|时间码|srt)/.test(part)&&!/(?:缩放|倍速)(?:设为|保持|为)?(?:100%|1(?:\.0+)?(?:倍|x|×))/.test(part))bad=true
   if(!tts&&!/已(?:经)?(?:在tts)?(?:加速|提速|变速)/.test(part)&&/(?:加速|减速|调速|变速|提速|加快|放慢|倍速|改速|压缩时长|时间线压缩|压缩整条时间线|同步加快)/.test(part)&&(voice||sub||/整片|成片|全片|时间线|chatcut|超时/.test(part))&&!/充电演示|充电过程|纯画面/.test(part))bad=true
   if(/字幕.{0,12}(?:乘以|除以|[*/])\d|(?:按|用)原时长.{0,12}计算倍率|\{\{(?:语速|配音倍速|音频倍率|字幕缩放)\}\}/.test(part))bad=true
   const speed=/chatcut|剪辑端|剪辑时|播放速度|倍率|语速|速度设|时间线|整体|倍速|倍数/.test(part)
   if(voice||sub||tts||speed||/^\d+(?:\.\d+)?(?:倍|x|×)/.test(part)){
    const numbers=[...part.matchAll(/(?:^|[^\d.])(\d+(?:\.\d+)?)(倍|x(?![a-z0-9])|×(?!\d)|%(?!\d))/g)]
    const bare=part.match(/(?:配音|音频|字幕|时间码|速度|语速|倍率|倍速|倍数|缩放|加速|提速|速率)(?:按|设为|约|为|到|至|[:=])?([01]\.\d+)(?:左右|调整|播放|导入|处理|同步|$)/)
    if(bare)numbers.push(bare)
    for(const [,n,unit] of numbers){
     if(unit==='%'&&!/倍率|速度|语速|缩放|速率|播放|拉伸|变速|加速|提速/.test(part))continue
     if(Number(n)/(unit==='%'?100:1)!==(tts?1.3:1))bad=true
    }
   }
   if(bad)return '请核对“'+original.slice(0,38)+'”。TTS 只在生成时用 1.3×，ChatCut 配音用 1.0×，字幕不缩放。'
  }
  return ''
 }
 const check=x=>issue([x.title,x.summary,x.body].join('\n'))
 return {note,strip,stamp,issue,check}
})()
