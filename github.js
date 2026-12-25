'use strict'
const github=(()=>{
 const api='https://api.github.com/repos/Deeps-Touch/cutbook'
 const online=location.origin==='https://deeps-touch.github.io'&&location.pathname.startsWith('/cutbook/')&&window.top===window
 let token='',busy=false
 const keys='body date id origin project range series stage summary title type version'.split(' ')
 const projectLink='https://github.com/Deeps-Touch/cutbook'
 const book=rows=>rows.map(x=>'# '+x.date+' '+x.project+' '+x.range+' · '+x.title+' v'+x.version+'\n\n'+x.body).join('\n\n---\n\n')
 const latest=(rows,s)=>rows.filter(x=>x.series===s).sort((a,b)=>b.version-a.version)[0]
 const version=(rows,s)=>(latest(rows,s)?.version||0)+1
 const safety=/(?:[a-z]:[\\/](?!\/)|\\\\[^\\\s]+\\|\/(?:Users|home|mnt)\/|github[_]pat_|gh[pousr]_[\w-]{15,}|sk-[\w-]{20,}|(?:token|password|api[_-]?key)\s*[:=]\s*\S{6,}|-----BEGIN .*PRIVATE KEY-----|\b1[3-9]\d{9}\b|(?:192\.168|10\.\d{1,3})\.\d{1,3}\.\d{1,3})/i
 const validate=(item,rows)=>{
  if(keys.some(k=>k!=='version'&&(typeof item[k]!=='string'||(!item[k].trim()&&!['range','summary'].includes(k))))||![item.series,item.id].every(k=>/^[a-z0-9_-]+$/i.test(k)&&!Object.hasOwn(Object.prototype,k)))return '请检查标题、项目、正文和系列 ID。'
  if(!['prompt','experience'].includes(item.type)||!stages.includes(item.stage)||!/^\d{4}-\d\d-\d\d$/.test(item.date)||!Number.isFinite(Date.parse(item.date))||new Date(item.date).toISOString().slice(0,10)!==item.date)return '日期、阶段或类型无效。'
  if(CutTiming.check(item))return CutTiming.check(item)
  if(safety.test(Object.values(item).join('\n')))return '含有疑似本机路径、个人信息或密钥，请删除或换成 {{脚本目录}} 等占位符。'
  if(rows.some(y=>y.id===item.id))return '该 ID 已发布，请刷新后查看公共版本。'
  if(rows.some(y=>y.series===item.series&&y.type!==item.type))return '同一系列不能更改条目类型。'
  if(version(rows,item.series)!==item.version)return '同事已发布新版本。请刷新并核对最新版，再重新发布。你的本机草稿仍然保留。'
  if(rows.some(y=>CutTiming.strip(y.body).trim()===CutTiming.strip(item.body).trim()))return '公开库已有相同正文。请先修改正文，快速填参和本机备注不会公开。'
  return ''
 }
 function logout(){
  token=''
  const el=$('disconnect')
  if(el)el.hidden=true
 }
 function remember(key){
  token=key
  $('disconnect').hidden=!key
 }
 window.addEventListener('pagehide',logout)
 document.addEventListener('DOMContentLoaded',()=>{
  $('disconnect').onclick=()=>{logout();toast('已清除本页授权')}
  $('modal').addEventListener('cancel',e=>{if(busy)e.preventDefault()})
  $('modal').addEventListener('close',()=>{if(!$('modal').open&&$('access'))$('access').value=''})
 })
 async function request(path,key='',body,method=body?'POST':'GET',raw=false){
  const headers={Accept:raw?'application/vnd.github.raw+json':'application/vnd.github+json'}
  if(key)headers.Authorization='Bearer '+key
  if(body)headers['Content-Type']='application/json'
  const res=await fetch(api+path,{method,headers,body:body?JSON.stringify(body):undefined,redirect:'error',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(key?22000:2800)})
  if(!res.ok){
   const err=new Error('GitHub 请求未完成')
   err.status=res.status
   throw err
  }
  return res.json()
 }
 async function load(){
  if(window.offlineData)return window.offlineData
  const cached=fetch('data/catalog.json',{cache:'no-cache'}).then(r=>r.json()).catch(()=>null)
  if(online)try{
   const rows=await request('/contents/data/catalog.json?ref=main','',null,'GET',true)
   if(Array.isArray(rows)&&rows.length)return rows
  }catch{}
  const fallback=await cached
  if(!Array.isArray(fallback))throw Error('catalog')
  return fallback
 }
 function open(x){
  if(!online)return dialog('保存到 GitHub','<p>请在 Cutbook 正式站点中发布。离线版可通过“投稿”下载 JSON，再到网站导入。</p><a class="btn" href="'+baseURL+'" target="_blank" rel="noopener">打开正式站点 ↗</a>')
  if(busy)return
  const local=custom.includes(x),prev=latest(db,x.series),next=version(db,x.series)
  const d=getDraft(x)
  const item=Object.fromEntries(keys.map(k=>[k,x[k]]))
  Object.assign(item,{id:local?x.id:'entry-'+crypto.randomUUID(),body:CutTiming.stamp(d.body),version:next,date:local?x.date:date(),summary:local?x.summary:'',origin:local&&x.origin!=='本地创建'?x.origin:'网页编辑'})
  const isOld=prev&&(!local?prev.id!==x.id:x.version<=prev.version)
  const caption=prev?'公开 v'+prev.version+' → 新增 v'+next:'新建公开条目 · v1'
  dialog('保存到 GitHub',
   '<form id="publishForm"><div class="remote"><strong>'+esc(name(item))+'</strong><span>'+esc(caption)+' · '+esc(item.stage)+'</span></div>'+
   (isOld?'<p class="warning">当前内容基于较早版本。请先查看最新版并合并修改。</p>':'')+
   '<label>公开正文预览<textarea id="publicBody" readonly>'+esc(item.body)+'</textarea></label>'+
   '<div class="vars"><label>制作日期<input name="day" required type="date" value="'+esc(item.date)+'"></label><label>版本说明<input name="summary" maxlength="160" value="'+esc(item.summary)+'" placeholder="本次修改了什么"></label></div>'+
   '<p>保存后所有人可见，原版本保留。快速填参和临时备注不会上传。请确认正文和项目信息可公开。</p>'+
   (token?'<div class="row"><strong>已连接本页授权</strong>'+b('logout','X','断开连接','plain')+'</div>':
   '<label>GitHub 精细授权令牌<input type="password" id="access" autocomplete="off" spellcheck="false" required placeholder="仅发往 api.github.com"></label><p><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">创建令牌 ↗</a>　仅选 Deeps-Touch/cutbook，Contents 设为读写。请使用自己的新令牌。</p><label class="consent"><input type="checkbox" id="remember">本标签页内保持连接，刷新后清除</label>')+
   '<p role="status" id="pubStatus" aria-live="polite"></p><div class="row"><button type="button" id="back">返回编辑</button><button type="submit" id="release" class="primary">'+I('Upload')+'确认公开保存</button></div></form>')
  const form=$('publishForm'),status=$('pubStatus'),release=$('release')
  $('modal').scrollTop=0
  $('back').onclick=()=>$('modal').close()
  const disconnect=form.querySelector('[data-act=logout]')
  if(disconnect)disconnect.onclick=e=>{e.stopPropagation();e.preventDefault();logout();open(x)}
  function validateForm(){
   item.date=form.elements.day.value
   item.summary=form.elements.summary.value.trim()
   status.textContent=isOld?'请从最新版继续编辑。':validate(item,db)
   release.disabled=!!status.textContent
  }
  validateForm()
  form.oninput=validateForm
  form.onsubmit=async e=>{
   e.preventDefault()
   if(busy)return
   validateForm()
   if(release.disabled)return
   let key=token||$('access').value.trim()
   if(!/^github[_]pat_[A-Za-z0-9_]{20,}$/.test(key)){status.textContent='请输入有效的精细授权令牌。';return}
   const keep=token||$('remember')?.checked
   const lock=locked=>{busy=locked;$('modal').querySelectorAll('button,input').forEach(el=>el.disabled=locked)}
   lock(true)
   if($('access'))$('access').value=''
   status.textContent='正在核对 GitHub 最新版本…'
   try{
    const ref=await request('/git/ref/heads/main',key)
    const head=ref.object.sha
    const [commit,remote]=await Promise.all([request('/git/commits/'+head,key),request('/contents/data/catalog.json?ref='+head,key,null,'GET',true)])
    if(!Array.isArray(remote)||!remote.length)throw Error('catalog')
    const problem=validate(item,remote)
    if(problem){status.textContent=problem;return}
    if(prev&&latest(remote,x.series)?.id!==prev.id){status.textContent='公共版本有变动，请刷新后核对。';return}
    const rows=[item,...remote].sort((a,b)=>b.date.localeCompare(a.date)||b.version-a.version)
    status.textContent='正在保存新版和合订本…'
    const tree=await request('/git/trees',key,{base_tree:commit.tree.sha,tree:[{path:'data/catalog.json',content:JSON.stringify(rows,null,2)},{path:'files/library.md',content:book(rows)}].map(file=>({...file,mode:'100644',type:'blob'}))})
    const update=await request('/git/commits',key,{parents:[head],tree:tree.sha,message:'新增 '+item.project+' · '+item.title+' v'+next})
    await request('/git/refs/heads/main',key,{sha:update.sha,force:false},'PATCH')
    if(keep)remember(key)
    db=rows
    if(local)custom=custom.filter(y=>y.id!==x.id)
    delete drafts[x.id]
    if(d.note||Object.keys(d.vars).length)drafts[item.id]={...d,body:item.body}
    persist()
    history.replaceState(null,'','#'+item.type+'/'+item.id)
    route()
    lock(false)
    dialog('已保存到 GitHub','<p>'+esc(name(item))+' · v'+next+' 已公开保存。重新打开网站可读取新版本，静态附件稍后随 Pages 更新。</p><div class="tools">'+b('share','Link2','复制公开链接','primary')+'<a href="'+projectLink+'/commit/'+encodeURIComponent(update.sha)+'" target="_blank" rel="noopener">查看提交 ↗</a>'+b('close','Check','完成')+'</div>')
   }catch(err){
    const s=err.status
    if(s===401||s===403||s===404){
     logout();lock(false);open(x)
     $('pubStatus').textContent=s===401?'令牌无效或已过期，请更换。':'请检查仓库写入权限、分支规则及 GitHub 请求额度。'
    }else status.textContent=[409,422].includes(s)?'仓库有更新或提交被拒绝。请刷新并核对最新版本，草稿已保留。':'未能确认保存结果，请先刷新检查是否已发布。草稿仍在本机。'
   }finally{key='';lock(false)}
  }
 }
 return {open,load}
})()
