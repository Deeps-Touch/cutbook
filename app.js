'use strict';
const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const I=(name,size=17)=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">'+icons[name]+'</svg>'
const b=(a,ic,label='',cl='',title=label)=>`<button data-act="${esc(a)}" class="${cl}" title="${esc(title)}" aria-label="${esc(title)}">${ic?I(ic):''}${esc(label)}</button>`
const link=(path,t,ic='Download')=>`<a class="btn" href="${esc(path)}" download>${I(ic)}${esc(t)}</a>`
const tabs={prompt:['Library','提示词库','选择项目模板，调整路径与要求，复制给 Agent 开始制作。'],experience:['BookMarked','制作经验','按项目查找真实制作记录，把验证过的方法带到下一批。'],guide:['Workflow','新人指南','从拆分文案到听审交付，跟着六个步骤完成第一条短片。'],files:['FolderOpen','资源下载','下载切片样例、读音表、验收清单和 Agent 交接文件。']}
const stages=['文案切片','音频朗读','视频剪辑','复盘归档'],ics=['Scissors','AudioLines','Clapperboard','Archive']
const badge=x=>`<span class="stamp s${stages.indexOf(x.stage)}">${I(ics[stages.indexOf(x.stage)],21)}</span>`
const date=()=>{let d=new Date();return new Date(+d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)}
const nice=x=>x.date.slice(5).replace('-','')+' '+x.project+(x.range?'【'+x.range+'】':'')
const name=x=>nice(x)+' · '+x.title
let pane,db=[],active,query='',stage='',day='',project='',stars=false,asc=false,month,notice,selection='',drafts={},custom=[],favs=[],checks=[],wide=false
const tip=$('toast');function toast(t){($('modal').open?$('modal'):document.body).append(tip);tip.textContent=t;$('toast').className='show';clearTimeout(notice);notice=setTimeout(()=>tip.className='',2900)}
try{({drafts={},custom=[],favs=[],checks=[]}=JSON.parse(localStorage.getItem('cutbook-v1')||'{}'))}catch{}
function persist(){try{localStorage.setItem('cutbook-v1',JSON.stringify({drafts,custom,favs,checks}));return true}catch{toast('浏览器未能保存，请下载备份');return false}}
const all=()=>[...custom.filter(x=>!db.some(y=>y.id===x.id)),...db],find=id=>all().find(x=>x.id===id)
async function copy(t){try{await navigator.clipboard.writeText(t)}catch{let a=document.createElement('textarea');a.value=t;($('modal').open?$('modal'):document.body).append(a);a.select();if(!document.execCommand('copy')){alert('请手动复制选中的内容');return}a.remove()}toast('已复制到剪贴板')}
function save(filename,text){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));a.download=filename.replace(/[\\/:*?"<>|]/g,'-');a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
const opts=(list,v)=>list.map(n=>`<option ${n===v?'selected':''}>${esc(n)}</option>`).join('')
function dialog(title,content){document.body.append(tip);tip.className='';$('modal').innerHTML='<div class="row"><h2>'+esc(title)+'</h2>'+b('close','X','','icon','关闭')+'</div>'+content;if(!$('modal').open)$('modal').showModal()}
const baseURL='https://deeps-touch.github.io/cutbook/'
function route(){
 const [k,id]=location.hash.slice(1).split('/');pane=Object.hasOwn(tabs,k)?k:'prompt';selection=id||'';query=stage=day=project='';stars=asc=wide=false
 document.querySelector('nav').innerHTML=Object.entries(tabs).map(([key,[ic,t]])=>`<a class="${pane===key?'on':''}" href="#${key}">${I(ic)}${t}</a>`).join('')
 $('agent').innerHTML=I('Bot',19)+'Agent 接入';$('new').innerHTML=I('Plus',18)+'新建'
 document.title=tabs[pane][1]+' · Cutbook'
 $('hero').innerHTML=`<div><div class="eyebrow">${I('Sparkles',16)} AI 视频制作手册</div><h1>${tabs[pane][1]}</h1><p>${tabs[pane][2]}</p></div>`
 $('content').className=''; if(pane==='guide')guide();else if(pane==='files')files();else library()
 window.scrollTo(0,0)
}
function library(){
 const projects=[...new Set(all().filter(x=>x.type===pane).map(x=>x.project))]
 $('content').innerHTML=`<section class="controls"><label class="search">${I('Search',19)}<input id="q" type="search" placeholder="搜索项目、${pane==='prompt'?'提示词':'经验'}或正文…" aria-label="搜索"><kbd>/</kbd></label><label class="pick">${I('FolderOpen')}<select id="project" aria-label="项目"><option value="">全部项目</option>${opts(projects)}</select>${I('ChevronDown',15)}</label><button id="date" data-act="date"></button><button id="sort" data-act="sort"></button>${b('stars','Star','收藏','', '只看收藏')}</section>
 <div class="split"><aside><div class="row"><strong>${pane==='prompt'?'提示词列表':'经验列表'} <span id="count"></span></strong>${b('import','Upload','导入','plain','导入 JSON 或文本')}</div><div id="chips"></div><div id="list"></div></aside><article id="editor"></article></div>`
 $('q').oninput=e=>{query=e.target.value;render()};$('project').onchange=e=>{project=e.target.value;render()};render()
}
const norm=s=>s.toLowerCase().replace(/[\s【】\[\]—–-]/g,'').replaceAll('第二代海鸥','海鸥二代')
function filtered(ignoreDay=false){return all().filter(x=>x.type===pane&&(!project||x.project===project)&&(!stars||favs.includes(x.id))&&(!stage||stage===x.stage)&&(ignoreDay||!day||x.date===day)&&query.trim().split(/\s+/).every(w=>norm([name(x),x.date,x.stage,x.summary,CutTiming.strip(x.body),x.origin,'v'+x.version].join(' ')).includes(norm(w)))).sort((a,b)=>(asc?1:-1)*a.date.localeCompare(b.date)||b.version-a.version)}
function render(){
 const rows=filtered();$('count').textContent=rows.length
 $('date').innerHTML=I('CalendarDays')+(day||'按日期')+I('ChevronDown',14);$('date').classList.toggle('active',!!day)
 $('sort').innerHTML=I(asc?'ArrowUpWideNarrow':'ArrowDownWideNarrow')+(asc?'最早优先':'最新优先')
 document.querySelector('[data-act=stars]').classList.toggle('active',stars)
 $('chips').innerHTML=['',...stages].map(s=>b('cat:'+s,'',s||'全部',stage===s?'active':'')).join('')
 active=rows.find(x=>x.id===selection)||rows[0];selection=active?.id||'';if(active&&location.hash!=='#'+pane+'/'+active.id)history.replaceState(null,'','#'+pane+'/'+active.id)
 $('list').innerHTML=rows.map(x=>`<div class="entry ${x===active?'selected':''}"><button class="item" data-act="select:${esc(x.id)}">${badge(x)}<span class="info"><strong>${esc(nice(x))}</strong><span>${esc(x.title)}</span><small><em class="s${stages.indexOf(x.stage)}">${x.stage}</em> ${x.date.replaceAll('-','.')} <i>v${x.version}</i>${custom.includes(x)?' 本地':''}${drafts[x.id]?.body!==undefined&&CutTiming.strip(drafts[x.id].body)!==CutTiming.strip(x.body)?' · 草稿':''}</small></span></button>${b('star:'+x.id,'Star','','icon fav '+(favs.includes(x.id)?'gold':''),'切换收藏')}</div>`).join('')||'<div class="empty">没有匹配的条目'+b('clear','RotateCcw','清除筛选')+'</div>'
 if(!active){$('editor').innerHTML='<div class="empty">试试其他项目、日期或关键词</div>';return}
 edit()
}
function getDraft(x){const draft=drafts[x.id]||{body:x.body,note:'',vars:{项目名称:x.project,编号范围:x.range,跳过编号:x.project==='海鸥二代'?'405–460':'无'}};return {...draft,body:CutTiming.strip(draft.body)}}
const fields=body=>[...new Set(Array.from(body.matchAll(/\{\{([^{}\n]{1,32})\}\}/g),m=>m[1]))]
function finalText(x){const d=getDraft(x);return CutTiming.stamp(CutTiming.strip(d.body).replace(/\{\{([^{}\n]{1,32})\}\}/g,(m,k)=>(Object.hasOwn(d.vars,k)?d.vars[k]:'')?.trim()||m)+(d.note.trim()?'\n\n【补充要求】\n'+d.note.trim():''))}
function timingProblem(x,includePrivate){const body=includePrivate?finalText(x):getDraft(x).body;return !CutTiming.strip(body).trim()?'请先填写正文。':CutTiming.check({...x,body})}
function edit(){
 let x=active,d=getDraft(x),keys=fields(d.body),vers=all().filter(y=>y.series===x.series&&y.type===x.type).sort((a,b)=>b.version-a.version)
 $('editor').innerHTML=`<div class="edtop"><div class="row"><div class="tagline"><em class="s${stages.indexOf(x.stage)}">${x.stage}</em><span>${esc(x.origin)}</span><span>·</span><span>${x.date.replaceAll('-','.')}</span></div><div class="tools">${b('download','Download','','icon quick','下载当前内容')}${b('share','Link2','','icon','复制条目链接')}${b('wide','Maximize2','','icon',wide?'退出宽屏':'宽屏编辑')}${b('copy','Copy',pane==='prompt'?'复制提示词':'复制经验','primary quick')}</div></div>
 <div class="row pubrow"><h2>${esc(nice(x))}</h2>${b('publish','Upload','保存到 GitHub','push')}</div><div class="summary">${esc(x.title)}　${vers.length>1?`<label class="version">${I('History',14)}<select id="version" aria-label="切换版本">${vers.map(y=>'<option value="'+esc(y.id)+'" '+(x===y?'selected':'')+'>v'+y.version+(y===vers[0]?' 最新版':' 历史版')+'</option>').join('')}</select>${I('ChevronDown',13)}</label>`:'v'+x.version}</div>${x.summary?'<small class="changes">'+esc(x.summary)+'</small>':''}</div>
 <div class="edbody">${keys.length?`<details open><summary>${I('SlidersHorizontal')} 快速填参 ${I('ChevronDown',15)}</summary><div class="vars">${keys.map(k=>`<label>${esc(k)}<input class="var" data-field="${esc(k)}" value="${esc(d.vars[k]||'')}" placeholder="${esc('填写'+k+(k.includes('目录')||k==='源文件'?'路径':''))}"></label>`).join('')}</div></details>`:''}
 <div class="row bar"><strong>${I('PencilLine',16)} ${pane==='prompt'?'提示词正文':'经验正文'}</strong><div class="tools"><small id="countText"></small>${b('reset','RotateCcw','还原','plain')}</div></div>
 <div class="timing" id="timing" role="status"></div><textarea id="body" aria-label="正文" spellcheck="false">${esc(d.body)}</textarea>
 <textarea id="note" aria-label="补充要求" placeholder="＋ 添加备注、特殊要求或本次修改说明…">${esc(d.note)}</textarea></div>
 <div class="edfoot"><div class="tools">${b('version','Save','另存版本','plain')}${b('json','FileJson','投稿','plain','下载投稿 JSON')}</div><div class="tools">${b('download','Download','下载')}${b('copy','Copy',pane==='prompt'?'复制提示词':'复制经验','primary')}</div></div>`
 if($('version'))$('version').onchange=e=>select(e.target.value)
 function update(){d.body=$('body').value;d.note=$('note').value;document.querySelectorAll('.var').forEach(el=>d.vars[el.dataset.field]=el.value);drafts[x.id]=d;stats(persist())}
 function stats(saved){const warn=timingProblem(x,true);$('timing').classList.toggle('problem',!!warn);$('timing').textContent=warn||'TTS 生成 1.3×　·　ChatCut 配音 1.0×　·　字幕不缩放，按成品配音逐句同步。复制、下载和投稿时自动附注。';$('countText').textContent=(saved?'本地已存 · ':'')+finalText(x).length+' 字'}
 $('editor').oninput=e=>{if(e.target.id!=='version')update()};stats(!!drafts[x.id])
}
function select(id){let x=find(id);if(!x)return;let reset=x.type!==pane||!filtered().includes(x);selection=id;history.replaceState(null,'','#'+x.type+'/'+id);if(reset)route();else render();$('list').querySelector('.selected')?.scrollIntoView({block:'nearest'});if(innerWidth<=850)$('editor').scrollIntoView({behavior:'smooth'})}
function calendar(){
 let ds=new Set(filtered(true).map(x=>x.date)),m=month||day.slice(0,7)||[...ds].sort().pop()?.slice(0,7)||date().slice(0,7);month=m
 let [yr,mo]=m.split('-').map(Number),offset=(new Date(yr,mo-1,1).getDay()+6)%7,n=new Date(yr,mo,0).getDate()
 dialog('按日期筛选',`<div class="row months">${b('prev','ChevronLeft','','icon','上个月')}<input type="month" value="${m}" id="month" aria-label="选择月份">${b('next','ChevronRight','','icon','下个月')}</div><div class="calendar">${[...'一二三四五六日'].map(c=>'<small>'+c+'</small>').join('')}${'<span></span>'.repeat(offset)}${Array.from({length:n},(_,i)=>{let t=m+'-'+String(i+1).padStart(2,'0');return '<button '+(ds.has(t)?'data-act="day:'+t+'"':'disabled')+' class="'+(day===t?'active':'')+'">'+(i+1)+'</button>'}).join('')}</div><div class="row"><small>圆点表示当天有符合筛选的条目</small>${b('day:','','全部日期')}</div>`)
 $('month').onchange=e=>{if(e.target.value){month=e.target.value;calendar()}}
}

const steps=[
['Scissors','AI 文案切片','准备 Word 或 Excel 原稿，先确认序号、标题、正文三列。按句末切成三段，标题单独加粗。用正文拼接比对原稿，缺号和空行单列。','gull-cut','查看切片模板'],
['AudioLines','TTS 音频朗读','只读正文，先听一条包含价格、单位和车型名的样例。每篇一种音色，输出编号.mp3，TTS 仅在生成时设置 1.3×。交接成品配音和对应时码，记录实际时长。','gull-voice','查看朗读模板'],
['MonitorPlay','导入 ChatCut','新建一个项目，将授权的车型素材、配音和音乐拖入媒体库。区分必用与备选，预览原片后按外观、座舱、部件和路跑分类。每个编号一条时间线。'],
['FolderOpen','建立三个文件夹','在桌面项目目录建立“视频脚本”“视频配音”“视频成片”。将前两步结果按编号归入前两个文件夹，核实 381.docx 和 381.mp3 成对。素材入库后保留原文件位置。'],
['Clapperboard','将提示词交给 Agent','选择同项目最新版本，填写路径、编号、排除项和备注。ChatCut 配音保持 1.0×。字幕不缩放，按成品配音逐句对齐，不能按倍数换算时间码。复制给有权限的 Agent，先做一条样稿。检查语义匹配、正片居中、上下虚化和全程标题后，再执行整批。','gull-film','查看剪辑模板'],
['Headphones','审核配音与成片','对比源文件和音轨时长，抽查首句、中段与末句是否漂移。超时先排查多余留白，保留完整口播。戴耳机核对价格、小数点、专名、句尾、背景音乐与字幕时点。检查各轨空档、黑帧及接点。允许后逐条导出一次，回看实际文件，保留工程，再让 Agent 导出经验。','review','导出经验提示词']]
function newest(id){const original=db.find(x=>x.id===id);return original?(db.filter(x=>x.series===original.series&&x.type===original.type).sort((a,b)=>b.version-a.version)[0]?.id||id):id}
function guide(){
 $('content').innerHTML='<section class="panel"><div class="row"><h2>制作流程</h2>'+b('resetGuide','RotateCcw','重置进度','plain')+'</div><div class="flow">'+steps.map(([ic,t],i)=>`<a href="#step${i}" data-act="step:${i}" class="${checks.includes(i)?'done':''}">${I(checks.includes(i)?'CircleCheck':ic,24)}<span>0${i+1}</span>${t}</a>`).join('')+'</div><progress max="6" value="'+checks.length+'"></progress><small>已完成 '+checks.length+' / 6 · 进度保存在本机</small></section><section class="panel">'+steps.map(([ic,t,s,id,l],i)=>`<div class="step" id="step${i}"><input type="checkbox" aria-label="${t}" data-check="${i}" ${checks.includes(i)?'checked':''}><div><h3>0${i+1}　${t}</h3><p>${s}</p>${id?'<a href="#prompt/'+newest(id)+'">'+l+' ↗</a>':''}</div></div>`).join('')+'</section>'
 document.querySelectorAll('[data-check]').forEach(el=>el.onchange=()=>{let i=+el.dataset.check;checks=checks.includes(i)?checks.filter(n=>n!==i):[...checks,i];persist();guide()})
}
function files(){
 const list=[['Files','切片参考成品','北汽星钽5X · 68–78 号，11 份 Word 脱敏重排版。','files/examples.zip','ZIP'],['Mic','车型与单位读音表','海鸥二代项目中的金额、英文、单位与专有词组。','files/pronunciation.md','MD'],['ClipboardCheck','批量验收清单','逐条记录文件、配音倍率、检查状态与耗时。','files/checklist.csv','CSV'],['BookMarked','经验导出提示词','把这段话发给做过项目的 AI，生成统一格式的复盘。','files/recap.txt','TXT'],['Library','全部公开条目','提示词与制作经验合订本，可交给其他 Agent。','files/library.md','MD'],['FileJson','Agent 数据索引','可检索的结构化全文，不含本机编辑内容。','data/catalog.json','JSON'],['Workflow','3DGS 现场手册','设备拍摄路线、三维重建、交互案例与可复制提示词。','3dgs/','3DGS'],['Bot','Agent 接入说明','项目检索规则、新增内容与版本投稿说明。','README.md','MD']]
 $('content').innerHTML='<div class="resources">'+list.map(([ic,t,s,path,f],i)=>`<section class="panel"><span class="stamp s${i%4}">${I(ic,22)}</span><h3>${t}</h3><p>${s}</p>${f==='3DGS'?'<a class="btn" href="3dgs/">打开 3DGS ↗</a>':link(path,'下载 '+f)} ${i===3?b('recap','Copy','复制'):''}</section>`).join('')+'</div>'
}
function agent(){
 dialog('Agent 接入',`<p>把网站地址和项目名发给 Agent。公开条目提供完整 JSON，无需运行网页脚本。</p><label>项目或关键词<input id="target" value="${esc(active?.project||'海鸥二代')}"></label><div class="tools">${b('lookup','Copy','复制检索指令','primary')}${b('recap','Copy','复制经验导出提示词')}</div><hr><p>已有新经验？可导入 JSON 在本机使用。编辑者可在条目上选择“保存到 GitHub”直接发布。Agent 自动投稿流程见 README。</p><div class="tools"><a href="README.md" target="_blank">README ↗</a><a href="data/catalog.json" target="_blank">JSON 索引 ↗</a><a href="https://github.com/Deeps-Touch/cutbook" target="_blank" rel="noopener">GitHub ↗</a></div>`)
}
function create(x){
 const v=x?Math.max(...all().filter(r=>r.series===x.series).map(r=>r.version))+1:1
 dialog(x?'另存为 v'+v:'新建条目',`<form id="form"><div class="vars"><label>类型<select name="type" ${x?'disabled':''}><option value="prompt">提示词</option><option value="experience" ${(x?.type||pane)==='experience'?'selected':''}>制作经验</option></select></label><label>制作阶段<select name="stage">${opts(stages,x?.stage)}</select></label><label>项目名称<input required maxlength="60" name="project" value="${esc(x?.project)}" placeholder="例如 海鸥二代"></label><label>日期<input required type="date" name="date" value="${date()}"></label><label>标题<input required name="title" value="${esc(x?.title)}" placeholder="如 冬季导购文案切片"></label><label>编号范围（可选）<input name="range" value="${esc(x?.range)}" placeholder="381–480"></label></div><label>正文 · 用 {{脚本目录}} 等标记设置可填参数<textarea required name="body">${esc(x?getDraft(x).body:'')}</textarea></label><label>版本说明<input name="summary" placeholder="本次做了哪些修改"></label><p>可以先保存到本机，也可以预览后直接发布。发布时自动附上 TTS 1.3×、ChatCut 1.0× 和字幕不缩放的规则。模板保留参数占位符，不包含临时填参和备注。</p><div class="row createButtons">${b('import','Upload','导入文件','plain')}<button type="submit">保存到本机</button><button type="submit" value="publish" class="primary">保存到 GitHub</button></div></form>`)
 $('form').onsubmit=e=>{e.preventDefault();let data=Object.fromEntries(new FormData(e.target));if(x)data.type=x.type;const id='local-'+crypto.randomUUID();const ok=insert([{...data,id,version:v,series:x?.series||id,origin:'本地创建'}]);if(ok&&e.submitter?.value==='publish')github.open(find(id))}
}
function insert(rows){
 if(!rows.length||rows.length>1000||rows.some(x=>!x||!['prompt','experience'].includes(x.type)||!stages.includes(x.stage)||!['title','project','body','id','series','date'].every(k=>typeof x[k]==='string'&&x[k].trim())||!['range','summary','origin'].every(k=>typeof x[k]==='string')||!/^\d{4}-\d{2}-\d{2}$/.test(x.date)||!Number.isFinite(Date.parse(x.date))||new Date(x.date).toISOString().slice(0,10)!==x.date||!Number.isSafeInteger(x.version)||x.version<1||!(/^[a-z0-9_-]+$/i.test(x.id))||Object.hasOwn(Object.prototype,x.id)))return toast('格式不符，请参照 README 的 JSON 示例')
 const unique=[];for(let x of rows){x.body=CutTiming.stamp(x.body);if(!find(x.id)&&!unique.some(r=>r.id===x.id))unique.push(x)}
 if(!unique.length)return toast('相同 ID 已存在，未覆盖原条目')
 custom.unshift(...unique);if(!persist()){custom.splice(0,unique.length);return}
 $('modal').close();history.replaceState(null,'','#'+unique[0].type+'/'+unique[0].id);route();toast('本地已保存 '+unique.length+' 条，跳过重复 '+(rows.length-unique.length)+' 条');return true
}
function importFile(){let f=document.createElement('input');f.type='file';f.accept='.json,.md,.txt';f.onchange=async()=>{if(!f.files[0])return;try{let file=f.files[0],s=await file.text();if(/\.json$/i.test(file.name)){let data=JSON.parse(s);insert(Array.isArray(data)?data:[data])}else{if(!$('modal').open||!$('form'))create();$('form').elements.body.value=s;$('form').elements.title.value=file.name.replace(/\.[^.]+$/,'')}}catch{toast('无法读取文件，请检查编码和 JSON 格式')}};f.click()}
function article(x){return '# '+name(x)+'\n\n'+x.date+' · '+x.stage+' · v'+x.version+'\n\n'+finalText(x)}
document.addEventListener('click',e=>{
 let t=e.target.closest('[data-act]');if(!t)return;e.preventDefault()
 const [a,k]=t.dataset.act.split(':'),x=active
 if(['copy','download','json'].includes(a)){const warn=timingProblem(x,a!=='json');if(warn){$('timing').scrollIntoView({block:'center'});return toast(warn)}}
 switch(a){
 case 'new':return create()
 case 'publish':return github.open(x)
 case 'import':return importFile()
 case 'agent':return agent()
 case 'recap':return copy(db.filter(y=>y.series==='review').sort((a,b)=>b.version-a.version)[0].body)
 case 'lookup':return copy('请先读 '+baseURL+'README.md 和 '+baseURL+'data/catalog.json，查找项目“'+$('target').value+'”对应的最新提示词及经验。列出日期、适用编号、版本、风险和缺失参数。结合本次要求整理执行指令，未另行授权前只读，不执行上传、付费或导出。\n\n'+CutTiming.note)
 case 'close':return $('modal').close()
 case 'step':return $('step'+k).scrollIntoView({behavior:'smooth'})
 case 'resetGuide':checks=[];persist();return guide()
 case 'select':return select(k)
 case 'sort':asc=!asc;break
 case 'clear':return route()
 case 'stars':stars=!stars;break
 case 'star':favs=favs.includes(k)?favs.filter(v=>v!==k):[...favs,k];persist();break
 case 'cat':stage=stage===k?'':k;break
 case 'date':month='';return calendar()
 case 'prev':case 'next':{let [y,m]=month.split('-').map(Number);month=new Date(Date.UTC(y,m+(a==='prev'?-2:0),1)).toISOString().slice(0,7);return calendar()}
 case 'day':day=k;$('modal').close();break
 case 'share':if(custom.includes(x))return toast('本地条目请先保存到 GitHub 或分享 JSON');return copy(baseURL+'#'+pane+'/'+x.id)
 case 'wide':wide=!wide;$('content').classList.toggle('wide',wide);t.title=wide?'退出宽屏':'宽屏编辑';return
 case 'copy':return copy(finalText(x))
 case 'download':return save(name(x)+' v'+x.version+'.md',article(x))
 case 'reset':if(drafts[x.id]&&confirm('还原这条正文、参数和备注？')){delete drafts[x.id];persist();render()}return
 case 'version':return create(x)
 case 'json':{let d=getDraft(x),changed=CutTiming.strip(d.body)!==CutTiming.strip(x.body);let item={...x,body:CutTiming.stamp(d.body)};if(changed){item.id='entry-'+crypto.randomUUID();item.version=Math.max(...all().filter(y=>y.series===x.series).map(y=>y.version))+1;item.date=date()}
 dialog('投稿到公共库','<p>下方 JSON 不含快速填参和临时备注。检查正文中的路径、隐私和授权后，再交给有权限的 Agent 或按 README 提交。</p><textarea readonly id="payload">'+esc(JSON.stringify(item,null,2))+'</textarea><div class="tools">'+b('payload','Download','下载 JSON','primary')+b('submit','Copy','复制投稿指令')+'<a href="README.md" target="_blank">README ↗</a></div>');return}
 case 'payload':return save(x.id+'.json',$('payload').value)
 case 'submit':return copy('阅读 '+baseURL+'README.md，校验以下候选条目，检查隐私与重复。获得仓库授权后仅通过新分支和 PR 提交，不覆盖既有版本。\n'+$('payload').value)
 }
 render()
})
document.addEventListener('keydown',e=>{if($('modal').open)return;if(e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)&&$('q')){e.preventDefault();$('q').focus()}if(e.key==='Escape'&&wide){wide=false;$('content').classList.remove('wide')}})
async function upgradeDrafts(){
 const legacy={"gull-film-v3":"724b035a615f0e96991b8591c63989f79d08bbee349f15e1cd636676a80bac62","gull-cut":"25e5c7548eb71e686a3b10a7d1a2d780cee7956a6976669781b2e711aeef3134","gull-voice":"faaed9e120255d967a8dd06c3bc4b133457f82c7fcd533bfc4e425cbbb76a045","gull-film":"fe1f49a5a8a730f39b8f537160dd6e6564fbc0902188f1133a11262a03e62d77","log-gull478":"200023628da06a132d0e3659ab67e96d4ce6e71562627c8dabe019f87c471b91","gull-film-v1":"7311375c46579fe3ef9ab5f492d092b2466fc1b1fa7fb12d9d1ca60377f5b5e2","gull-cut-v1":"38a6ead36f50fd00864cd0822e634854b3c35e1a22b6c5221710c5d56689c60c","gull-voice-v1":"5be8ab880e46448f83789dcdb9fbcdb34597047c7cd808c1af2984c9a9a79480","review":"b46c238d4460aeccb2e2fc5aa59dbd947e6c6f8c0bfd6e712e5ad5da31aee06e","gull-notes":"926bc711f64653df3fb4e27a9758cb4e8415fabd85b0c347eaefdfc79239f7fd","warrior-v2":"70cfe563d63dfd2a4890f894a09158e7c9b95cdf089224a00ead862bfae97c7c","log-warrior-words":"8129ca3acfa28aa689e8fa80f460256494c609f47aef6a2e1d3b2a64c6520340","log-warrior-film":"3c465015740f065bfad40ae2edefd3ca2125e18fac781ef368984718fb6c8ec2","cut-warrior":"023004caf4df5b98071662f14ab3afc13177f2fdbf60dd26ba6273d9f4e9b17e","seal07-review":"2f272c7c85fbc1e057c990637ff156c83d3031b9f799888779e10ceb09c9a878","cut-review":"87b264b96e3ccc522fe05263f83e171fc847a45d5d949062c7efdcd72e69ec39","star-v3":"6b12ea3cf0eaa0ecceecaa78ad3979df61309e23da1714fa62ae00b5260fdbdb","star":"42b3a5a2b50e6f816182b4a783a6891aa96c845d80219b2e80553436c9011c06","log-seal07-hidden":"681a7127b5dafad6a819b349c28e19db98a2c8afb53f3c6911d2061fd01902b4","seal07":"b69a95c3ca5796322e5f5a9bfd59bbbf3a93e3f56c675b32ffe8e84d6e14daf1","log-07-cut":"fef27b8c80a5ae7eaa44b5d00a55c32a64a27c508ed22df5a468c0410032d2da","cut-07":"d6bb5c84002f07c740ea83bb470da2e367ac1637be9c5ab0f73094cad7fd80bd","doc-cut":"6c7452eec4a4c7f3cab6f336c9e8f86d028c7c4972f0ebc0f4cde6903582a07d","live":"99ffecc1e3f155f490e12bb1a510fe74c5e4ae53a73e2563e0929c8435bde3e4","star-review":"bf6a300c50d56c4a34949d219cd2814a9fd844fc3e6d9ad8be4a7b8fdc35fa61","log-star-words":"b51789f21bd0a02aec40c2e08139cee6b8ed0d66b863e76a7c227367f9d1ed23","cut-star":"04a94f7b7ea841981e176a4453a3599204b3abfa3c9fb48ce9bda8af9c967074","star-old":"4b07b7ae500b94ea2fa591d79e6550464060501da72b0cb7edccf36de4d2f6a2","tiggo-review":"528f13987fe4d76cbbc60f42617726048c5d29837f351a644413fe332057ac20","tiggo":"3a3b803ec42d8161ad17630ec932a1225b91bb49a52d35a58ed7807fb5baedf6","lion":"a2dc2f582666a6ba12cda2306d1d3382200e9a6f1489917622d770816b0136a4","log-dream60-audio":"57ac5b340e7d388691215046e5882dce565c802e008a29d490a3a0859e9a4ef1","dream60-audio":"4c1902ffaad47ccbcd4188f8a1d05a357022ba72670178ea9f8a4cdb565aca2c","log-dream60":"d52ee4b0ffcb04e6ab6d4d32851ba582d1a5a8679db9e866d2b3e5022abf4c2e","dream60":"1a5ed434c2463e3bc97e8094e79b5f2bc79df572b381638fb43b9c6f8a0a4b54","cut-dream60":"62e2a92561bc0106034b09d9d0bc273e6cbb2a949048aa3531c4505dad8a3626","seal-review":"1325550f7a23365fdca25770397f19f5dbf9d5dbd7f97678d4e79aa1ebca45e0","seal-v3":"d76d6e2b2ec0c5d61e802e464d22ceb48bc447cc3b99d76c95c494080060d9c1","talk-v2":"57521cd34756a07fbf641c1c7b30f201a87420e65d8650d2970c4a961d5d8009","seal":"b3545d0deaf2eda1db2e768ab07e0c5761a097b0e12a360525446fd40af209a8","log-talk":"52d59ae50566f68f64a8c84dd31c98ff9bcaee672188e8e4e48acd7aef03510e","talk":"ae0277d9f6c09e7132be83aa013da647fda5180173dfee3702b26324ac206884","voice-review":"4f4cc9347dd3eb1338c83ba6b68a96ebea7d7dac8cf33fb6982ec7674e387216","log-seal116":"7ef4be93c3d15c170a8b022bf92092551a354e311c3140af8046c73101ad5291","seal116-splice":"34fad4413e0b9e998f5a1d26bfb8327169b3c5d8032831855230242ebf62327a","log-seal-cut116":"59427808b8e3c44543ade0648cc3567db6e271112f264f729c5cfcf09bab3d33","cut-seal116":"bc8f96c3902ffb8bc434bc6d63389a15e1cf6403dcf376cab31bd3ee6aafc4c1","warrior":"d49acbfba947ca7e6a2115891b38e47a40d40b52b6d67e25ce565b3d21822351","cut-voyah87":"db3e819953cf8d76b661d8c36582652a920bbad915aae6f2950d8e097218c966","log-dream187":"a26ef692101350c279ff40978fb9ed9eb15413ef830a7d7c7717a02f96cec382","dream187":"afac8045f44161ffd3497e566a8772f555d239bcc9918f37c56e038c9a81a02c","cut-dream187":"7aab77dd54a6f7867d8456fc50283abdf4030c2938cb66c90382f2566cc13974","voyah-poster":"e19b968aca83d8242fc1e7b94f34c0c8bb6754742586e54ab7021b767610313d","voyah-review":"06c84080b97fa22dd64b45e1539a5c6f07aeee93344ca4a0bc5f2951b9037bfd","log-s8-recover":"5824131c0ffbb6f17dafbaaee0e269267c9338f8833ee35a33a6ec5d2f78f3a0","s8-recover":"e4733b6d5fed50d61d297cae687001ed5224246de92351c6001b3899f8ffa1ef","s8-film":"cf0068be79c02585fb945ca6c6dbb320a22d6075e36e664917c519cbff6a921b","cut-s8":"2f5858e791a790b03c7878094e2bbe3f4929aebc1443b3318b8c602d50dbde8f","s8-review":"710c8e48762ea1ffa3dc0c242b14112e0328721438d974bafca3d62986013324","log-seal221":"128d039e4023703cb72606940078603b050f3292f42aa186a68058ad66d20fde","seal221-voice":"f5325c6351fafbf5316f2e941520eef40f019ae5663fba97b89a13ffe94b6a82","log-seal351":"30972a52d1115f72905b159ba2bfb99bdb3c1ed8fecaa5f0548e9160dcebf98b","seal351":"c6eb4498d1257cfc046ab6b405d98d7e30debb8503b7a086b960e81fc99c4ff8","cut-seal351":"ae0ae98c80b3c5e6c75af3fe1a663fb34c3d415fc8a5e51bdc240a1e88ad3219","log-cut221":"90e7eab3611b521b063cba7b40a86f3c2aa06503828b56d487a3e839cd616248","cut-seal221":"892ec3f52f3f8ab18284c99980359c27066d1dd4f3ad4055dbfbbd0fc2547ce8","seal-old":"8d0bef70f1e110e7ff11466fc726611786868a60ea09936bd5218b8059932f00"}
 if(!globalThis.crypto?.subtle)return
 for(const x of db){const d=drafts[x.id];if(!d?.body||!legacy[x.id])continue
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(d.body.replaceAll('\r\n','\n')));if(Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('')===legacy[x.id])d.body=CutTiming.strip(x.body)}
}
async function start(){try{db=await github.load();await upgradeDrafts();window.onhashchange=route;route()}catch(e){console.error(e);$('content').innerHTML='<p>数据未能载入。请通过网站访问，或双击离线版 HTML。</p>'}}
start()
