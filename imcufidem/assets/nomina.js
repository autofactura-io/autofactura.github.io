(() => {
'use strict';
const $ = sel => document.querySelector(sel);
const all = sel => [...document.querySelectorAll(sel)];
const payrollKeys=['#nomina','#plazas','#fump','#recibos','#organigrama'];
let payrollKey='#nomina';
const store = () => xo.stores[payrollKey];
const payroll = () => store().document?.documentElement;
const action = id => payroll().querySelector('pago[id="'+Number(id)+'"]');
const marked=new Set();
const quincena=window.createQuincena({api,run,payroll,load,navigate,active:()=>!!token});
const rh=window.createPersonnel({payroll,api,run,render,route,active:()=>!!token,notify:alertUser});
const attendance=window.createAttendance({api,run,navigate,active:()=>!!token});
const issuers=window.createIssuers({api,run,active:()=>!!token});
const jornadas=window.createJornadas({api,run,payroll,active:()=>!!token,notify:alertUser});
const catalogViews={jornadas,asistencia:attendance,emisores:issuers};
const isCatalog=view=>Object.hasOwn(catalogViews,view);
let token, timer, busy = false, accountLabel='',compact=false;
const validOrigin=location.origin==='https://autofactura.io'&&location.pathname.startsWith('/imcufidem/');
const maxSessionMs=600000;
function forgetSession(){
  clearTimeout(timer);
  token=null;
  pendingPage=null;
  accountLabel='';
  xo.session.authorization=undefined;
  xo.session.user_login=undefined;
  xo.session.status=undefined;
  xo.session.imcufidemExpiresAt=undefined;
}
function scheduleEnd(expiresAt){
  clearTimeout(timer);
  timer=setTimeout(()=>void window.renewAccess(),Math.max(0,expiresAt-Date.now()));
}
function keepSession(result){
  if(!/^[a-f0-9]{64}$/i.test(result?.token||''))throw Error('Sin sesión');
  const ttl=Number(result.expiresIn??600);
  if(!Number.isFinite(ttl)||ttl<=0)throw Error('Sesión vencida');
  const expiresAt=Date.now()+Math.min(ttl*1000,maxSessionMs);
  token=result.token;
  accountLabel=String(result.email||'').replace(/[$\x60{}]/g,'');
  xo.session.authorization='Bearer '+token;
  xo.session.user_login=accountLabel;
  xo.session.imcufidemExpiresAt=expiresAt;
  xo.session.status='authorized';
  scheduleEnd(expiresAt);
}
xo.listener.on('login',()=>{
  if(!token)return;
  token=xo.session.authorization.slice(7);
  scheduleEnd(xo.session.imcufidemExpiresAt);
});
async function resumeSession(){
  if(!validOrigin||token||busy)return;
  const expiresAt=xo.session.imcufidemExpiresAt;
  if(expiresAt==null&&xo.session.status!=='authorized')return;
  const remaining=expiresAt-Date.now();
  const saved=/^Bearer ([a-f0-9]{64})$/i.exec(xo.session.authorization||'');
  if(!saved||xo.session.status!=='authorized'||!Number.isFinite(expiresAt)||remaining<=0||remaining>maxSessionMs){
    forgetSession();return;
  }
  token=saved[1];accountLabel=xo.session.user_login||'';
  scheduleEnd(expiresAt);
  // Validar la sesión en el servidor antes de mostrar el shell.
  await run(async()=>{
    try{await openPage()}
    catch(error){
      const status=Number(error?.status||error?.response?.status);
      if(status===401||status===403){await quit();return}
      clearTimeout(timer);token=null;accountLabel='';
      $('#autofactura-app').hidden=true;
      $('#autofactura-access').hidden=false;
      alertUser('No se pudo comprobar la sesión. Recarga la página para reintentar.');
    }
  });
}
xo.listener.on('xover-initializing',()=>{
  history.replaceState({...history.state,active:'#login',seed:'#login'},'',location.href);
  if(validOrigin&&xo.session.imcufidemExpiresAt)$('#autofactura-access').style.visibility='hidden';
});
xo.listener.on('xover-initialized',async()=>{
  const requested=history.state?.destino;
  loginTarget(knownPage(requested)?requested:destination());
  try{await resumeSession()}finally{$('#autofactura-access').style.removeProperty('visibility')}
});
window.addEventListener('pageshow',event=>{
  if(event.persisted&&token&&!(xo.session.imcufidemExpiresAt>Date.now()))void window.renewAccess();
});
function refreshPayroll(){
  if(token && (rh.isRH(route())||isCatalog(route())))return run(()=>render());
  if(token && payroll()) return run(()=>load(payroll().getAttribute('periodo')));
}
xo.listener.on('nomina:actualizar',refreshPayroll);
function printView(event){
  if(!event.target.closest?.('#nomina-menu px-printer'))return;
  if(event.type==='keydown' && !['Enter',' '].includes(event.key))return;
  event.preventDefault();
  event.stopPropagation();
  window.print();
}
document.addEventListener('click',printView,true);
document.addEventListener('keydown',printView,true);
// El contexto lo determina el store que pintó el contenido, incluidas las pestañas.
document.addEventListener('px-tutorial:request',event=>{
  if(event.target.id!=='ayuda-imcufidem'||!token)return;
  const page=xo.stores.active;
  const ancla=page.tag;
  const title=$('#asistencia [aria-current="page"]')||$('#contenido h1');
  event.target.setAttribute('context',title?.textContent.trim()||'IMCUFIDEM');
  event.detail.provide(async signal=>{
    const xml=await api('#tutoriales',{ancla});
    if(signal.aborted||!token||page!==xo.stores.active)return;
    const root=xml?.documentElement;
    if(root?.localName!=='tutoriales'||root.getAttribute('ancla')!==ancla)throw Error('Contexto inesperado');
    const catalog=xo.stores['#tutoriales'];
    catalog.document=xml;
    return catalog.document;
  });
});
function syncTools(view){
  const account=$('#accountDropdown');
  if(account){
    for(const node of [...account.childNodes]) if(node.nodeType===3) node.remove();
    account.append(document.createTextNode(' '+accountLabel));
    account.setAttribute('aria-label','Cuenta de '+accountLabel);
  }
  const notices=$('#avisos-nomina');
  const pending=payroll()?.querySelectorAll('pago[estado="Pendiente"]').length;
  if(notices) notices.textContent=pending==null?'Consulta Nómina para ver los pagos pendientes.':pending ? pending+' pagos por revisar en esta quincena.':'Sin pagos pendientes de revisión.';
  const excel=$('#nomina-menu px-to-excel');
  if(excel){
    excel.hidden=!['nomina','plazas'].includes(view);
    excel.setAttribute('filename',view+'-IMCUFIDEM-'+(payroll()?.getAttribute('periodo')||''));
  }
  $('#contenido').classList.toggle('compacta',compact);
  $('[data-tool="compact"]')?.setAttribute('aria-pressed',String(compact));
}

function alertUser(text) {
  $('#aviso p').textContent=text;
  if (!$('#aviso').open) $('#aviso').showModal();
}
// El identificador público es el store. «vista» solo se usa al leer enlaces anteriores.
const aliases=new Map([['colaboradores','#personal'],['asistencia','#lugares']]);
function tagFor(view){return aliases.get(view)||'#'+view}
function viewFor(tag){
  if(attendance.tabFor(tag))return 'asistencia';
  if(tag==='#personal')return 'colaboradores';
  const view=tag.slice(1);
  return payrollKeys.includes(tag)||rh.isRH(view)||isCatalog(view)?view:'nomina';
}
function destination(){
  const url=new URL(location.href);
  const tag=knownPage(url.hash)?url.hash:tagFor(url.searchParams.get('vista')||'nomina');
  return attendance.tabFor(tag)?tag:tagFor(viewFor(tag));
}
function route(){return viewFor(destination())}
function navigate(tag,replace=false){
  const url=new URL(location.href);
  url.searchParams.delete('vista');
  url.hash=tag;
  const state={seed:tag,active:replace?tag:(history.state?.active||'#login'),hash:tag,destino:tag};
  if(replace||location.hash===tag)history.replaceState({...history.state,...state},'',url);
  else xo.site.pushState(state,url.href);
}
function loginTarget(tag){
  const url=new URL(location.href);
  url.searchParams.delete('vista');
  url.hash=tag;
  history.replaceState({...history.state,seed:'#login',active:'#login',hash:tag,destino:tag},'',url);
  xo.stores['#login'].hash=tag;
}
async function openPage(){
  const tag=destination(), view=viewFor(tag);
  history.replaceState({...history.state,active:'#login',seed:'#login'},'',location.href);
  if(rh.isRH(view)||isCatalog(view))return render(view);
  return load(payroll()?.getAttribute('periodo'));
}
function selectedPayment(view) {
  if(!['plazas','fump','recibos'].includes(view)) return '';
  const id=payroll()?.getAttribute('seleccion');
  return id && payroll() && action(id) ? id : payroll()?.querySelector('pago')?.getAttribute('id');
}
function setLabel(element,text) {
  if(element.textContent!==text) element.textContent=text;
}
function syncMarks() {
  const master=$('#todos');
  if(!master) return;
  const visible=all('tbody tr:not([hidden]) .marca');
  for(const box of visible) box.checked=marked.has(box.value);
  const count=visible.filter(box=>box.checked).length;
  setLabel($('#receipt-link'),count?'Ver recibos ('+count+')':'Ver recibos');
  master.disabled=!visible.length;
  master.checked=count>0 && count===visible.length;
  master.indeterminate=count>0 && count<visible.length;
  const states=visible.filter(box=>box.checked).map(box=>action(box.value)?.getAttribute('estado'));
  const pending=states.filter(state=>state==='Pendiente').length;
  setLabel($('#contador'),count+(count===1?' marcado':' marcados')+(pending?' · '+pending+' por revisar':''));
  for(const [key,state] of [['seleccionar','Revisado'],['retirar','Seleccionado']]){
    const button=$('[data-accion="'+key+'"]');
    const eligible=states.filter(s=>s===state).length;
    button.disabled=!eligible;
    setLabel(button,(key==='seleccionar'?'Incluir revisados':'Retirar selección')+(eligible?' ('+eligible+')':''));
  }
}
async function render(view=route(),id='',directory) {
  const root=payroll();
  if(!root&&!isCatalog(view)&&!rh.isRH(view))return;
  if(isCatalog(view)){
    try{if(view==='asistencia')await attendance.load(destination());else await catalogViews[view].load()}
    catch(error){
      if([401,403].includes(Number(error?.status||error?.response?.status)))throw error;
      const catalogLabel=view==='jornadas'?'las jornadas':view==='emisores'?'las razones sociales emisoras':'la configuración de asistencia';
      if(!root)throw error;
      view=root.getAttribute('vista')||'nomina';
      navigate(tagFor(view),true);
      alertUser('No se pudo consultar '+catalogLabel+' en SRVDELL. Intenta de nuevo.');
      id=selectedPayment(view);
    }
  }
  if(rh.isRH(view)&&!directory){
    try{directory=await rh.fetchList(view)}
    catch(error){
      const code=Number(error?.status||error?.response?.status);
      if(!root||code===401||code===403)throw error;
      view=root.getAttribute('vista')||'nomina';
      if(rh.isRH(view))view='nomina';
      navigate(tagFor(view),true);
      alertUser('No se pudo consultar personal en SRVDELL. Intenta actualizar el directorio.');
      id=selectedPayment(view);
    }
  }
  if(!token||root!==payroll())return;
  quincena.close();
  rh.close();
  attendance.close();
  jornadas.close();
  for(const host of all('#contenido .person-search'))host.remove();
  // Los stores comparten el destino del shell. Retirar la vista anterior al cambiar de store.
  for(const previous of all('main > #contenido'))previous.remove();
  $('#ayuda-imcufidem')?.stop?.();
  if(isCatalog(view))await catalogViews[view].show();
  else if(directory)await rh.show(view,directory);
  else{
    if(view!=='recibos'||!marked.size)root.removeAttribute('grupo');
    root.setAttribute('marcas',view==='recibos'?' '+[...marked].join(' ')+' ':'');
    root.setAttribute('vista',view);
    root.setAttribute('seleccion',id);
    if(payrollKey!=='#'+view){
      const copy=xo.xml.createDocument(new XMLSerializer().serializeToString(root));
      payrollKey='#'+view;
      store().document=copy;
    }
    store().isActive=true;
    await store().render();
  }
  navigate(view==='asistencia'?destination():tagFor(view),true);
  syncMarks();
  $('#autofactura-access').hidden=true;
  $('#autofactura-app').hidden=false;
  await $('#shell > footer #page_controls')?.render();
  await mountMenus(view);
  if(view==='nomina')void jornadas.annotate();
  if($('#buscar'))filterRows();
  window.mountOrgChart?.();
  window.mountPersonSearch?.();
  const list=$('#recibo-persona');
  if(list){
    list.value=id;
    for(const step of all('[data-step]')){
      const next=list.selectedIndex+Number(step.dataset.step);
      step.disabled=next<0 || next>=list.options.length;
    }
  }
}
async function mountMenus(view){
  if(!token || !$('#nomina-menu'))return;
  if(!$('#sitemap [data-vista]'))await xo.stores['#sitemap'].render();
  if(!$('#nomina-menu #accountDropdown'))await xo.stores['#menu'].render();
  if(!token)return;
  window.updateSidebarAvailability?.();
  syncTools(view);
  for(const button of all('#sitemap [data-vista]')) button.classList.toggle('active',view===button.dataset.vista);
}
// El shell puede volver a componerse al salir de pantalla completa.
const menuObserver=new MutationObserver(changes=>{
  // XOver puede volver a componer la barra después de renderizar la tabla.
  if(token && payroll() && $('#todos') && changes.some(change=>
    change.target.matches?.('#contador,#receipt-link,[data-accion]') ||
    [...change.addedNodes].some(node=>node.matches?.('#todos,#contador,.marca') || node.querySelector?.('#todos,#contador,.marca')))) syncMarks();
  if(!token || busy || !$('#shell') || !$('#nomina-menu'))return;
  if(!$('#accountDropdown') || !$('#sitemap [data-vista]'))run(()=>mountMenus(route()));
});
menuObserver.observe($('#autofactura-app'),{childList:true,subtree:true});
async function show(root) {
  if(root?.localName!=='nomina') throw Error('Respuesta inesperada');
  marked.clear();
  store().document=root.ownerDocument;
  await render(route(),['plazas','fump','recibos'].includes(route())?root.querySelector('pago')?.getAttribute('id'):'');
}
// El controlador autentica y prepara el XML antes de activar la plantilla.
// Evita que el render inicial de Xover reemplace ese XML con otra lectura sin sesión.
const authorizedQueries=new WeakSet();
window.addEventListener('beforeFetch',event=>{
  const {target,href}=event.detail||{};
  if(!href||authorizedQueries.has(target))return;
  if(!/\.asp(?:\?|$)/i.test(href))return;
  const base=new URL(href,document.baseURI);
  const endpoints=Object.values(xo.manifest.server||{});
  if(base.href!==xo.manifest.server.session&&endpoints.includes(base.origin+base.pathname))event.preventDefault();
});
async function api(name,params,body,type='application/xml') {
  // Solo se resuelven consultas declaradas en el manifiesto. Los comandos siguen siendo POST.
  const query=name.startsWith('#');
  if(query){
    const source=xo.manifest.sources[name];
    const request=Object.keys(source||{}).find(key=>key.startsWith('server:'));
    if(!request)throw Error('El store no tiene una consulta configurada.');
    name=request.slice(7);
    params={...source[request],...params};
  }
  const headers=new Headers({Accept:name==='login'?'application/json':'application/xml'});
  // El cierre borra la sesión antes de que XOver clone la petición.
  if(name==='salir')headers.set('Authorization',xo.session.authorization);
  if(body) headers.set('Content-Type',type);
  const context=xo.xml.createDocument('<peticion/>');
  authorizedQueries.add(context);
  let session; const data=await xo.server[name].call(context,new URLSearchParams(params),headers,(result,response)=>{if(name==='login') session=response.responseText;return result;},{cache:'no-store',credentials:'omit',redirect:'error',method:query?'GET':'POST',...(body?{body}:{})});
  return session || data;
}
async function quit() {
  $('#ayuda-imcufidem')?.stop?.();
  quincena.close();
  if($('#contenido'))xo.stores.active.isActive=false;
  xo.stores['#tutoriales'].clear();
  rh.reset();
  for(const catalog of Object.values(catalogViews))catalog.reset();
  clearTimeout(timer);
  window.google?.accounts?.id?.disableAutoSelect?.();
  const closing=token && api('salir').catch(()=>null);
  forgetSession();
  loginTarget(destination());
  $('#autofactura-app').hidden=true;
  $('#autofactura-app').replaceChildren();
  marked.clear();
  for(const key of payrollKeys)xo.stores[key].clear();
  payrollKey='#nomina';
  $('#autofactura-access').hidden=false;
  await closing;
}
async function load(periodo) {
  const data=await api(destination(),periodo?{periodo}:{});
  if(token) await show(data.documentElement);
}
async function save(accion,fields={}) {
  const ids=accion==='confirmar'?[payroll().getAttribute('seleccion')]:all('tbody tr:not([hidden]) .marca:checked').map(x=>x.value)
    .filter(id=>action(id)?.getAttribute('estado')===(accion==='seleccionar'?'Revisado':'Seleccionado'));
  if(!ids.length) return alertUser('Marca los pagos revisados que quieres incluir o retirar.');
  const xml=xo.xml.createDocument('<revision/>'), root=xml.documentElement;
  for(const [k,v] of Object.entries({accion,periodo:payroll().getAttribute('periodo'),...fields})) root.setAttribute(k,v);
  for(const id of ids) {
    const p=action(id);
    const row=xml.createElement('pago');
    row.setAttribute('id',id);
    row.setAttribute('token',p.getAttribute('token'));
    root.appendChild(row);
  }
  const data=await api('guardar',{},new XMLSerializer().serializeToString(root));
  if(token) await show(data.documentElement);
}
async function run(fn, access) {
  if(busy) return;
  busy=true;
  $('#app').inert=true;
  try{await fn()}catch(error){
    const code=Number(error?.status || error?.response?.status);
    if(access?.consulting) {
      const detail=code ? 'HTTP '+code+', ' : '';
      return alertUser('El acceso fue correcto, pero no se pudo cargar la nómina. Se cerró la sesión. ('+detail+new Date().toUTCString().slice(17,25)+' UTC)');
    }
    if(access && (code===401 || code===403)) {
      const reason=access.consulting
        ? 'La sesión se inició, pero SRVDELL rechazó la consulta de nómina.'
        : access.google
          ? 'SRVDELL rechazó el acceso con Google. Confirma que elegiste la cuenta autorizada de Autofactura.'
          : 'SRVDELL rechazó el acceso con usuario y contraseña. Verifica tus datos de Autofactura.';
      return alertUser(reason+' (HTTP '+code+', '+new Date().toUTCString().slice(17,25)+' UTC)');
    }
    if(code===401||code===403){
      await quit();
    }
    if(code===503) return alertUser('El servicio de nómina no está disponible. Intenta de nuevo en unos minutos.');
    if(payroll() && $('#periodo')) $('#periodo').value=payroll().getAttribute('periodo');
    alertUser(code===409?'El pago cambió. Vuelve a consultar la quincena.':code===401||code===403?'Acceso denegado o sesión vencida.':'No se pudo completar la operación. Revisa la conexión con Autofactura y consulta el periodo antes de reintentar.');
  }finally{
    busy=false;$('#app').inert=false;
    if(pendingPage&&token){navigate(pendingPage,true);pendingPage=null;void run(openPage)}
  }
}
window.iniciarSesionAutofactura = form => {
  const data={usuario:form.elements.UserName.value.trim().toLowerCase(),clave:form.elements.Password.value};
  form.elements.Password.value='';
  return signIn(data);
};
window.iniciarSesionGoogle = response => {
  if(!response?.credential) return alertUser('Google no devolvió una credencial.');
  return signIn({credential:response.credential});
};
function signIn(data) {
  if(token || payroll() || !validOrigin) return;
  const access={google:!!data.credential,consulting:false};
  return run(async()=>{
    const result=await api('login',{},new URLSearchParams(data).toString(),'application/x-www-form-urlencoded');
    keepSession(result);
    access.consulting=true;
    try {await openPage()} catch(error) {await quit();throw error}
  },access);
}
document.addEventListener('submit',e=>{
  const form=e.target;
  if(form.id!=='revision') return;
  e.preventDefault();
  const fields=Object.fromEntries(new FormData(form));
  fields.rfc=fields.rfc.trim().toUpperCase();
  fields.curp=fields.curp.trim().toUpperCase();
  return run(()=>save('confirmar',fields));
});
document.addEventListener('click',e=>{
  if(e.target.closest('px-combobox,#rh-dialog')||e.target.matches('input,select,label')||busy) return;
  const item=e.target.closest('button,[data-id],[data-vista]');
  if(!item || !item.closest('#shell')) return;
  if(item.matches('a')&&(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey))return;
  if(item.dataset.vista==='jornadas')jornadas.prepare(item.dataset.jpersona);
  if(item.dataset.vista){ e.preventDefault();window.toggleSidebar?.(false); }
  const row=item.closest('[data-id]');
  if(item.dataset.tool){
    const dropdown=item.closest('.dropstart').querySelector('[data-bs-toggle]');
    if(item.dataset.tool!=='clear') bootstrap.Dropdown.getOrCreateInstance(dropdown).hide();
    switch(item.dataset.tool){
      case 'exit-fullscreen':
        if(document.fullscreenElement)return document.exitFullscreen();
        if(document.webkitFullscreenElement)return document.webkitExitFullscreen();
        if(document.documentElement.hasAttribute('data-shell-main-only'))history.back();
        return;
      case 'refresh':return refreshPayroll();
      case 'print':return window.print();
      case 'compact':compact=!compact;return syncTools(route());
      case 'clear':
        if(!$('#buscar'))return;
        for(const f of all('#buscar,#area-panel,#estado-panel')) f.value='';
        return filterRows();
    }
    return;
  }
  if(item.dataset.step){
    const list=$('#recibo-persona');
    const next=list.options[list.selectedIndex+Number(item.dataset.step)];
    if(next)return run(()=>render('recibos',next.value));
    return;
  }
  if(item.id==='imprimir') return window.print();
  if(item.id==='salir') return run(quit);
  if(item.id==='cerrar') return run(()=>render());
  if(item.dataset.accion) return run(()=>save(item.dataset.accion));
  if(!row&&!item.dataset.vista) return;
  const view=item.dataset.vista || (route()==='organigrama'?'plazas':route());
  const tag=item.matches('a[data-vista]')?item.hash:tagFor(view);
  const returning=rh.isRH(route())||isCatalog(route());
  if(tag!==location.hash)navigate(tag);
  if(returning&&!rh.isRH(view)&&!isCatalog(view))return run(openPage);
  let id=row?.dataset.id || selectedPayment(view);
  if(view==='recibos'){
    const subset=item.dataset.group==='marked' && marked.size;
    payroll().setAttribute('grupo',subset?'marcados':'todos');
    if(subset)id=all('tbody .marca:checked')[0]?.value || [...marked][0];
  }
  run(()=>render(view,id));
});
// Al volver o escribir un hash, esperar el XML autenticado antes del render del store.
window.addEventListener('hashchange',event=>{
  if(knownPage(location.hash))event.stopImmediatePropagation();
},true);
function knownPage(hash){return !!hash&&(tagFor(viewFor(hash))===hash||!!attendance.tabFor(hash))}
window.addEventListener('popstate',event=>{
  if(location.hash&&!knownPage(location.hash))return;
  if(!token){loginTarget(destination());return}
  event.stopImmediatePropagation();
  if(busy){pendingPage=destination();return}
  run(openPage);
},true);
let pendingPage;

document.addEventListener('change',e=>{
  if(e.target.id==='recibo-persona')return run(()=>render('recibos',e.target.value));
  if(e.target.id==='plaza') return run(()=>render('fump',e.target.value));
  if(e.target.id==='periodo-panel') {
    bootstrap.Dropdown.getOrCreateInstance(e.target.closest('.dropstart').querySelector('[data-bs-toggle]')).hide();
    $('#periodo').value=e.target.value;
    return run(()=>load(e.target.value));
  }
  if(e.target.id==='periodo')return run(()=>load(e.target.value));
  if(['area-panel','estado-panel'].includes(e.target.id)) return filterRows();
  const master=e.target.id==='todos';
  if(!master && !e.target.matches('.marca')) return;
  for(const box of master?all('tbody tr:not([hidden]) .marca'):[e.target]){
    if(e.target.checked) marked.add(box.value);
    else marked.delete(box.value);
  }
  syncMarks();
});
document.addEventListener('input',e=>{
  if(e.target.id==='buscar')filterRows();
});
function filterRows(){
  const area=$('#area-panel')?.value,estado=$('#estado-panel')?.value,query=$('#buscar').value.trim();
  $('#filter-count').textContent=1+[area,estado,query].filter(Boolean).length;
  const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  for(const row of all('#contenido tbody tr[data-id]')){
    const payment=action(row.dataset.id);
    row.hidden=!!((area && area!==payment.getAttribute('area')?.trim()) || (estado && estado!==payment.getAttribute('estado')) || !norm(row.textContent+' '+row.dataset.num).includes(norm(query)));
    row.classList.toggle('non-printable',row.hidden);
    const box=row.querySelector('.marca');
    if(row.hidden && box){marked.delete(box.value);box.checked=false;}
  }
  $('#vacio').hidden=!!$('tbody tr:not([hidden])');
  syncMarks();
}
})();
