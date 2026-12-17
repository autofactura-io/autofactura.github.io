import MarkdownIt from './markdown-it.js'

const parser=new MarkdownIt({html:false,linkify:false})
parser.renderer.rules.image=(tokens,i)=>parser.utils.escapeHtml(tokens[i].content)
parser.validateLink=url=>/^(?:https?:\/\/|#)/i.test(url)
const css=`
:host{all:initial;color:#1b3551;font:15px/1.6 "Segoe UI",sans-serif}
*{box-sizing:border-box}
dialog{color:inherit;padding:0;width:min(1050px,96vw);height:min(900px,92dvh);max-width:100%;max-height:100%;border:1px solid #cad8e6;border-radius:15px;box-shadow:0 20px 80px #10253c38}
dialog::backdrop{background:#112e4d70}
section{display:grid;grid-template-rows:auto auto 1fr;height:100%;background:white}
header{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:14px 20px;border-bottom:1px solid #dbe4ed}
header strong{flex:1;min-width:120px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:#116879}
button,select{font:600 14px "Segoe UI",sans-serif;border:1px solid #c7d7e8;background:#fff;color:#245794;border-radius:7px;cursor:pointer;padding:8px 12px}
button:hover{background:#edf5ff}button.open{background:#245794;color:white}
select{width:100%;max-width:280px;min-width:0}
[role=status]:not(:empty){padding:6px 20px;background:#fff3df;color:#774612}
main{overflow:auto;overscroll-behavior:contain;scroll-padding-top:20px}
article{max-width:780px;margin:auto;padding:24px 32px 60px;overflow-wrap:anywhere;font-size:16px}
h1,h2,h3{line-height:1.3;color:#16385c}h1{font-size:1.85em;margin:0 0 20px}h2{font-size:1.4em;margin-top:1.6em;border-top:1px solid #dce6ef;padding-top:20px}h3{font-size:1.15em;color:#116879}
p{margin:1em 0}p>strong:first-child{display:block;color:#1c5388}
a{color:#185b99}pre,code,th{background:#f0f5fa}pre{overflow:auto;padding:12px}table{border-collapse:collapse}td,th{padding:6px 10px;border:1px solid #ceddeb;text-align:left}blockquote{border-left:3px solid #168c99;padding-left:14px;margin-left:0}
@media(max-width:650px){header{padding:10px;gap:6px}select{order:4;max-width:none}article{padding:18px}h1{font-size:1.45em}button{padding:8px}}
`

export function openReader(host,source='',title='Markdown',{standalone=false}={}){
  const root=host.attachShadow({mode:'open'})
  const tag=standalone?'div':'dialog'
  root.innerHTML='<style>'+css+'</style><'+tag+' aria-label="Visor de Markdown" style="'+(standalone?'height:100dvh':'')+'"><section><header><strong></strong><select aria-label="Ir a sección"></select><input hidden type="file" accept=".md,.markdown,text/markdown"><button class="open">Abrir .md</button><button class="close">Cerrar</button></header><div role="status"></div><main tabindex="0"><article></article></main></section></'+tag+'>'
  const q=sel=>root.querySelector(sel),article=q('article'),file=q('input'),index=q('select'),status=q('[role=status]')
  const go=target=>{if(target){target.scrollIntoView({block:'start'});q('main').focus({preventScroll:true})}}
  let targets=new Map()
  function render(text,label){
    // Solo se reconocen anclas vacías con identificadores simples. El HTML se muestra como texto.
    const html=parser.render(text).replace(/<p>&lt;a id=&quot;([\w-]+)&quot;&gt;&lt;\/a&gt;<\/p>/g,'<span data-anchor="$1"></span>')
    const template=document.createElement('template')
    template.innerHTML=html
    const content=template.content
    targets=new Map()
    for(const link of content.querySelectorAll('a')){
      if(link.getAttribute('href')?.startsWith('#'))continue
      link.target='_blank';link.rel='noopener noreferrer';link.referrerPolicy='no-referrer'
    }
    index.replaceChildren(new Option('Ir a sección…',''))
    for(const heading of content.querySelectorAll('h1,h2,h3,h4,h5,h6')){
      const slug=heading.textContent.trim().toLowerCase().replace(/[^\p{L}\p{N}_ -]/gu,'').replace(/ +/g,'-')
      let key=slug||'titulo',suffix=0
      while(targets.has(key))key=slug+'-'+(++suffix)
      targets.set(key,heading)
      const anchor=heading.previousElementSibling?.dataset.anchor
      if(anchor)targets.set(anchor,heading)
      index.add(new Option(heading.textContent,key))
    }
    index.hidden=index.length<3
    article.replaceChildren(content)
    q('main').scrollTop=0;q('strong').textContent=label;status.textContent=''
  }
  root.addEventListener('click',e=>e.stopPropagation())
  article.onclick=e=>{
    const href=e.target.closest('a')?.getAttribute('href')
    if(!href?.startsWith('#'))return
    e.preventDefault()
    try{go(targets.get(decodeURIComponent(href.slice(1))))}catch{}
  }
  index.onchange=()=>{go(targets.get(index.value));index.value=''}
  q('.open').onclick=()=>file.click()
  file.onchange=async()=>{
    const current=file.files[0];if(!current)return
    file.value=''
    if(!/\.(md|markdown)$/i.test(current.name)||current.size>2*1024*1024){
      status.textContent='Elige un archivo .md o .markdown de hasta 2 MB.';return
    }
    try{render(await current.text(),current.name)}catch{status.textContent='No se pudo leer el archivo.'}
  }
  render(source,title)
  if(standalone){q('.close').hidden=true;return}
  const dialog=q('dialog')
  q('.close').onclick=()=>dialog.close()
  dialog.onclose=()=>host.remove()
  dialog.showModal()
}
