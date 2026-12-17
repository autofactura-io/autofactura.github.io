// Registro común de Autofactura. La aplicación aporta el store y el transporte autenticado.
window.createRegistroAutofactura=function({current,active,run,save,refresh,publicForm=false}){
  const fiscales=['rfc','nombre','regimen','cp'];
  const keys=[...fiscales,'autoriza'];
  const rows=(root,tag)=>[...root.children].filter(child=>child.localName===tag);
  const allowed=(root,rfc)=>rows(root,'permitido').find(item=>item.getAttribute('rfc')===rfc)
    &&!rows(root,'emisor').some(item=>item.getAttribute('rfc')===rfc);
  function verify(doc){
    const root=doc?.documentElement;
    if(root?.localName!=='emisores')throw Error('Respuesta de emisores inválida');
    const form=rows(root,'formulario')[0];
    if(form){
      form.replaceChildren();
      for(const name of [...keys,'tipo','documento'])if(!form.hasAttribute(name))form.setAttribute(name,name==='autoriza'?'0':'');
    }
    return doc;
  }
  const reading=new WeakMap();
  function validateFile(input){
    const file=input.files[0];
    const message=!file?'Adjunta el documento fiscal.':
      !file.size||file.size>2097152?'Adjunta un PDF de hasta 2 MB.':
      !/\.pdf$/i.test(file.name)?'Selecciona un archivo PDF.':'';
    input.setCustomValidity(message);
    return !message;
  }
  function regimes(form,codes){
    const field=form.elements.regimen,box=form.querySelector('#registro-regimenes');
    box.replaceChildren();
    box.hidden=true;
    field.hidden=false;
    field.disabled=false;
    if(!codes.length)return;
    const hint=form.querySelector('#registro-opciones');
    const summary=codes.length>1?'Claves detectadas en el PDF: '+codes.join(', ')+'.':'Clave detectada en el PDF: '+codes[0]+'.';
    hint.textContent=summary+' Puedes escribir otra clave de tres dígitos.';
    if(field.value&&!codes.includes(field.value)){
      if(!field.validity.valid)return;
      codes=[...codes,field.value];
    }
    const select=document.createElement('select');
    select.id='regimen-detectado';
    select.required=true;
    select.setAttribute('aria-label','Clave del régimen fiscal');
    select.dataset.comboClass='fiscal-combo';
    select.dataset.customPattern='[0-9]{3}';
    select.dataset.customMessage='Elige una opción o escribe una clave de tres dígitos.';
    select.setAttribute('aria-describedby','registro-opciones');
    select.dataset.placeholder=codes.length>1?'Elige entre '+codes.join(', '):'Elige una clave';
    select.add(new Option('Elige una clave',''));
    const descriptions={
      '601':'General de ley personas morales',
      '603':'Personas morales con fines no lucrativos',
      '605':'Sueldos y salarios',
      '606':'Arrendamiento',
      '607':'Enajenación o adquisición de bienes',
      '608':'Demás ingresos',
      '609':'Consolidación',
      '610':'Residentes en el extranjero sin establecimiento permanente',
      '614':'Ingresos por intereses',
      '615':'Ingresos por obtención de premios',
      '616':'Sin obligaciones fiscales',
      '620':'Sociedades cooperativas de producción',
      '621':'Incorporación fiscal',
      '622':'Actividades agrícolas, ganaderas, silvícolas y pesqueras',
      '623':'Opcional para grupos de sociedades',
      '624':'Coordinados',
      '625':'Plataformas tecnológicas',
      '626':'Simplificado de confianza',
      '612':'Personas físicas con actividades empresariales y profesionales',
      '611':'Ingresos por dividendos (socios y accionistas)'
    };
    for(const code of codes)select.add(new Option(descriptions[code]?code+' · '+descriptions[code]:code,code));
    select.add(new Option('Escribir otra clave','manual'));
    select.value=field.value;
    select.addEventListener('change',()=>{
      if(select.value==='manual'){
        field.value='';
        regimes(form,[]);
        field.focus();
      }else field.value=field.dataset.sugerencia=select.value;
      field.dispatchEvent(new Event('change',{bubbles:true}));
      hint.textContent=summary;
    });
    field.hidden=field.disabled=true;
    box.hidden=false;
    box.append(select);
    customElements.whenDefined('px-combobox').then(()=>{
      if(!select.isConnected||!window.enhanceComboSelect)return;
      select.querySelector('option[value="manual"]').remove();
      window.enhanceComboSelect(select);
    });
  }
  function dropTarget(event){
    if(!active()||!Array.from(event.dataTransfer?.types||[]).includes('Files'))return;
    const input=document.getElementById('registro-pdf');
    if(!input||!input.getClientRects().length||input.disabled)return;
    event.preventDefault();
    return input;
  }
  function hideOverlay(){
    const overlay=document.getElementById('registro-soltar');
    if(overlay)overlay.hidden=true;
  }
  window.addEventListener('dragover',event=>{
    if(!dropTarget(event))return;
    event.dataTransfer.dropEffect='copy';
    document.getElementById('registro-soltar').hidden=false;
  });
  window.addEventListener('dragleave',event=>{if(!event.relatedTarget)hideOverlay()});
  window.addEventListener('dragend',hideOverlay);
  window.addEventListener('drop',event=>{
    hideOverlay();
    const input=dropTarget(event);
    if(!input)return;
    const files=event.dataTransfer.files;
    if(files.length!==1||!files[0].size||files[0].size>2097152||!/\.pdf$/i.test(files[0].name)){
      document.getElementById('registro-lectura').textContent='Suelta un solo PDF de hasta 2 MB.';
      return;
    }
    input.files=files;
    input.dispatchEvent(new Event('change',{bubbles:true}));
  });
  async function suggest(f){
    const fields=f.elements,input=fields.documento,file=input.files[0];
    const status=f.querySelector('#registro-lectura');
    const opciones=f.querySelector('#registro-opciones');
    f.querySelector('#registro-fichero').textContent=file?.name||'O arrastra el PDF a la página';
    fields.tipo.value='';
    const contacto=f.querySelector('#registro-contacto');
    const sugeridos=contacto?[...fiscales,'cliente']:fiscales;
    regimes(f,[]);
    opciones.textContent='';
    const key={};
    reading.set(f,key);
    for(const name of sugeridos){
      const field=fields[name];
      if(field.value===field.dataset.sugerencia)field.value='';
      delete field.dataset.sugerencia;
    }
    const valid=validateFile(input);
    if(!valid){reading.delete(f);status.textContent=input.validationMessage;return}
    status.textContent='Leyendo el documento…';
    try{
      const {readFiscalFields}=await import('/imcufidem/registro/leer-csf.js?v=2026121613');
      const data=await readFiscalFields(file);
      if(reading.get(f)!==key||!f.isConnected||!active())return;
      if(!fields.tipo.value)fields.tipo.value=data.tipo;
      const claves=[...new Set((data.regimenes||[]).filter(c=>/^6[0-9]{2}$/.test(c)))];
      const values=contacto?{...data,cliente:data.nombre}:{...data};
      if(!claves.length)opciones.textContent='Escribe la clave indicada en tu documento fiscal.';
      let count=0;
      for(const name of sugeridos){
        const field=fields[name];
        if(!field.value&&values[name]&&(!field.hasAttribute("maxlength")||values[name].length<=field.maxLength)){
          field.value=field.dataset.sugerencia=values[name];
          count++;
        }
      }
      regimes(f,claves);
      fields.autoriza.checked=false;
      status.textContent=count||claves.length?'Revisa los datos sugeridos y completa los que falten.':'Completa los datos fiscales de forma manual.';
    }catch{
      if(reading.get(f)===key)status.textContent='No se pudieron leer los datos. Puedes capturarlos manualmente.';
    }finally{
      if(reading.get(f)===key)reading.delete(f);
    }
  }
  async function attach(xml,file,type){
    const bytes=new Uint8Array(await file.arrayBuffer());
    if(String.fromCharCode(...bytes.subarray(0,5))!=='%PDF-')return false;
    let binary='';
    for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));
    const node=xml.createElement('documento');
    node.setAttribute('tipo',type);
    node.setAttribute('encoding','base64');
    node.textContent=btoa(binary);
    xml.documentElement.appendChild(node);
    return true;
  }
  const sending=new WeakSet();
  const attributes=publicForm?['cliente','correo',...keys]:keys;
  function model(){
    const root=current();
    return publicForm?root:root&&rows(root,'formulario')[0];
  }
  function syncFields(form){
    if(!form.isConnected)return false;
    const node=model();
    if(!node)return false;
    const fields=form.elements;
    let ready=true;
    for(const name of [...attributes,...(fields.documento?['tipo','documento']:[])]){
      const el=fields[name];
      if(!el)return false;
      const value=name==='autoriza'?(el.checked?'1':'0'):name==='documento'?(el.files[0]?.name||''):el.value;
      const slot=el.scope;
      if(slot?.ownerElement!==node||slot.name!==name){
        ready=false;
        continue;
      }
      if(node.getAttribute(name)!==value){
        // El editor ya muestra el valor. Evita recrear el PDF y el combo en cada pulsación.
        slot.inert=true;
        slot.set(value);
      }
      ready=ready&&!!value.trim()&&el.validity.valid&&node.getAttribute(name)===value;
    }
    const enabled=ready&&node.getAttribute('autoriza')==='1'&&!reading.has(form)&&!sending.has(form)
      &&!form.dataset.sent&&form.matches(':valid')&&(!fields.documento||!!fields.documento.files.length);
    form.querySelector('[type=submit]').disabled=!enabled;
    return enabled;
  }
  function change(event){
    const f=event.target.form;
    if(f?.id!=='registro-emisor'||!active())return;
    const fields=f.elements;
    if(!fields.autoriza||!event.target.hasAttribute('xo-slot')||!event.target.name)return;
    if(event.target!==fields.autoriza)fields.autoriza.checked=false;
    fields.autoriza.toggleAttribute('checked',fields.autoriza.checked);
    if(event.target===fields.autoriza&&event.type==='change')fields.autoriza.preventChangeEvent=true;
    f.querySelector('[role=alert]').textContent='';
    if(event.target===fields.documento){
      // El archivo se conserva en memoria y solo se serializa al enviar.
      event.stopImmediatePropagation();
      if(event.type==='change')void suggest(f).finally(()=>syncFields(f));
    }else if(event.type==='change'&&event.target===fields.rfc&&!fields.documento){
      const item=rows(current(),'permitido').find(n=>n.getAttribute('rfc')===fields.rfc.value);
      for(const key of ['nombre','regimen','cp'])fields[key].value=item?.getAttribute(key)||'';
    }
    syncFields(f);
  }
  document.addEventListener('input',change,true);
  document.addEventListener('change',change,true);
  document.addEventListener('submit',event=>{
    const f=event.target;
    if(f.id!=='registro-emisor')return;
    event.preventDefault();
    const root=current(),fields=f.elements,error=f.querySelector('[role=alert]');
    if(!active()||!root||sending.has(f)||f.dataset.sent)return;
    const registro=!!fields.documento;
    if(registro){
      if(reading.has(f)){error.textContent='Espera a que termine la lectura y revisa los datos.';return}
      if(!validateFile(fields.documento)){fields.documento.reportValidity();return}
      fields.rfc.value=fields.rfc.value.trim().toUpperCase();
      if(rows(root,'emisor').some(n=>n.getAttribute('rfc')===fields.rfc.value)){
        error.textContent='Ya existe una solicitud o un vínculo para este RFC.';return;
      }
    }
    if(!syncFields(f)||!f.reportValidity()){
      error.textContent='Revisa los campos obligatorios y la autorización antes de enviar.';
      return;
    }
    const node=model();
    if(!registro&&!allowed(root,node.getAttribute('rfc'))){
      error.textContent='Selecciona un RFC disponible.';return;
    }
    const xml=xo.xml.createDocument('<solicitud/>');
    for(const key of attributes)xml.documentElement.setAttribute(key,node.getAttribute(key).trim());
    sending.add(f);
    const submit=f.querySelector('[type=submit]');
    const label=submit.textContent;
    submit.disabled=true;
    f.setAttribute('aria-busy','true');
    submit.textContent='Enviando…';
    submit.setAttribute('aria-busy','true');
    const delay=setTimeout(()=>{
      if(f.isConnected&&!f.dataset.sent)error.textContent='Esperando confirmación del servidor. Evita enviar otra solicitud mientras se verifica el folio.';
    },15000);
    const editGroups=[...f.querySelectorAll('fieldset:not(:disabled)')];
    for(const group of editGroups)group.disabled=true;
    run(async()=>{
      error.textContent='';
      try{
        if(registro){
          const file=fields.documento.files[0],tipo=node.getAttribute('tipo');
          if(!await attach(xml,file,tipo)){
            error.textContent='El archivo no es un PDF válido.';return;
          }
          if(!active()||current()!==root||!f.isConnected||fields.documento.files[0]!==file||
            node.getAttribute('tipo')!==tipo||attributes.some(k=>xml.documentElement.getAttribute(k)!==node.getAttribute(k)?.trim())){
            error.textContent='La captura cambió antes del envío. Revisa los datos y vuelve a enviar.';
            return;
          }
        }
        const data=await save(new XMLSerializer().serializeToString(xml.documentElement),registro);
        if(!active()||current()!==root)return;
        error.textContent='';
        await refresh(publicForm?data:verify(data));
      }catch(e){
        const code=Number(e?.status||e?.response?.status);
        if(code===401&&!publicForm)throw e;
        error.textContent=code===401&&publicForm?'Inicia sesión en la institución y vuelve a enviar la solicitud.':
          code===429?'Se alcanzó el límite de solicitudes. Vuelve a intentarlo más tarde.':
          code===409?'No se pudo registrar el RFC por un conflicto. Revisa si ya tiene una solicitud o un vínculo antes de reintentar.':
          code===413?'El servidor rechazó el tamaño del envío. Elige un PDF más pequeño o informa al administrador.':
          code===401||code===403?'Tu sesión no permite enviar esta solicitud.':
          code===400||code===422?'Revisa los datos fiscales antes de enviar.':
          code===502||code===503||code===504?'El servidor no confirmó la solicitud. Espera unos minutos y revisa si ya hay un folio antes de reintentar.':
          publicForm&&xo.session.authorization?'No recibimos un folio. Pulsa «Sincronizar» en Registros guardados antes de volver a enviar.':
          'No recibimos un folio. Confirma el estado con Autofactura antes de volver a enviar.';
      }finally{
        clearTimeout(delay);
        if(!f.dataset.sent)for(const group of editGroups)group.disabled=false;
        sending.delete(f);
        f.removeAttribute('aria-busy');
        submit.removeAttribute('aria-busy');
        submit.textContent=f.dataset.sent?'Solicitud recibida':label;
        if(f.isConnected){
          syncFields(f);
          if(error.textContent)error.scrollIntoView({block:'nearest'});
        }
      }
    });
  });
  return {verify,syncFields};
};
