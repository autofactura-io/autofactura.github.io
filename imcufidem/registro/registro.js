(() => {
  'use strict';
  const current=()=>xo.stores['#registro'].document?.documentElement;
  const {syncFields}=window.createRegistroAutofactura({
    publicForm:true,current,active:()=>true,run:task=>task(),
    async save(body){
      const headers=new Headers({'Content-Type':'application/xml; charset=utf-8',Accept:'application/xml'});
      const reply=await xo.server.solicitar.call(xo.xml.createDocument('<peticion/>'),new URLSearchParams(),headers,
        result=>result,{body,method:'POST',credentials:'omit',cache:'no-store',redirect:'error'});
      const row=reply?.documentElement;
      if(row?.localName!=='solicitud'||!row.getAttribute('folio'))throw Error('Falta el folio');
      return row.getAttribute('folio');
    },
    async refresh(folio){
      const form=document.getElementById('registro-emisor');
      form.dataset.sent='true';
      const status=document.getElementById('registro-resultado');
      status.textContent='Solicitud recibida. Folio '+folio+'.';
      status.hidden=false;
      status.scrollIntoView({block:'nearest'});
      for(const group of form.querySelectorAll('fieldset'))group.disabled=true;
      if(xo.session.authorization)await sync();
    }
  });
  const keys=['rfc','nombre','regimen','cp'];
  const store=()=>xo.stores['#registros'];
  let generation=0;
  function reset(){
    generation++;
    document.getElementById('registro-guardados')?.replaceChildren();
    store().clear();
    const form=document.getElementById('registro-emisor');
    if(form){
      form.elements.autoriza.removeAttribute('checked');
      form.reset();
      form.elements.documento.dispatchEvent(new Event('change',{bubbles:true}));
      form.querySelector('#registro-lectura').textContent='Revisa los datos que se detecten y completa los que falten.';
      syncFields(form);
    }
  }
  async function sync(){
    const id=++generation;
    const account=xo.session.user_login;
    const headers=new Headers({Accept:'application/xml'});
    const xml=xo.xml.createDocument('<registro/>');
    const root=xml.documentElement;
    try{
      const response=await xo.server.registros.call(xo.xml.createDocument('<peticion/>'),new URLSearchParams(),headers,
        result=>result,{method:'GET',credentials:'omit',cache:'no-store',redirect:'error'});
      const data=response?.documentElement;
      if(data?.localName!=='registro')throw Error('Respuesta no válida');
      if(xo.session.authorization){
        root.setAttribute('autenticado','1');
        for(const row of data.children){
          if(!['solicitud','permitido'].includes(row.localName))continue;
          const item=xml.createElement(row.localName);
          for(const key of ['rfc','nombre','regimen','cp','estado','folio','id'])if(row.hasAttribute(key))item.setAttribute(key,row.getAttribute(key));
          root.appendChild(item);
        }
      }
    }catch(error){
      if(xo.session.authorization)root.setAttribute('error',[401,403].includes(Number(error?.status||error?.response?.status))?
        'La sesión no permite consultar registros.':'No se pudieron sincronizar los registros.');
    }
    if(id!==generation||account!==xo.session.user_login)return;
    store().document=xml;
    await store().render();
    if(document.getElementById('registro-emisor')?.dataset.sent){
      for(const button of document.querySelectorAll('#registro-guardados [data-recuperar]'))button.hidden=true;
    }
  }
  document.addEventListener('click',async event=>{
    const button=event.target.closest('#registro-guardados button');
    if(!button)return;
    if(button.hasAttribute('data-sincronizar')){
      const label=button.textContent;
      button.disabled=true;
      button.textContent='Sincronizando…';
      try{await sync()}finally{
        if(button.isConnected){button.disabled=false;button.textContent=label}
      }
      return;
    }
    const row=store().document.documentElement.children[Number(button.dataset.recuperar)-1];
    const form=document.getElementById('registro-emisor');
    if(!row||!form||form.dataset.sent||form.querySelector('[aria-busy=true]'))return;
    const fields=form.elements;
    const conflicts=keys.some(k=>fields[k]?.value&&fields[k].value!==row.getAttribute(k));
    if((conflicts||fields.documento.files.length)&&!confirm('¿Reemplazar los datos fiscales con este registro y quitar el PDF seleccionado?'))return;
    const cliente=fields.cliente.value,correo=fields.correo.value;
    form.reset();
    fields.cliente.value=cliente;
    fields.correo.value=correo;
    delete fields.cliente.dataset.sugerencia;
    fields.documento.dispatchEvent(new Event('change',{bubbles:true}));
    fields.documento.setCustomValidity('');
    for(const key of keys)if(fields[key])fields[key].value=row.getAttribute(key)||'';
    fields.autoriza.checked=false;
    form.querySelector('#registro-lectura').textContent='Datos recuperados. Revisa los campos antes de continuar.';
    syncFields(form);
    fields.rfc.focus();
  });
  xo.listener.on('xover-initialized',sync);
  xo.listener.on('logout',reset);
  window.addEventListener('pagehide',reset);
  window.addEventListener('pageshow',event=>{if(event.persisted)location.reload()});
})();
