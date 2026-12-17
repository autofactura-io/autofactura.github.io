// Directorio de personal. La sesión permanece en el controlador de nómina.
window.createPersonnel=function({api,run,render,route,active,notify,payroll}){
  const entities={colaboradores:'colaborador',puestos:'puesto',departamentos:'departamento',catalogos:'opcion'};
  const catalogs={IdLugarNacimiento:'Lugares de nacimiento',IdMotivoBaja:'Motivos de baja',IdTipoEmpleado:'Tipos de empleado',IdGradoEstudios:'Escolaridad',IdSexo:'Sexo',IdPais:'Países',TipoContrato:'Contratos',TipoRegimen:'Regímenes',TipoJornada:'Jornadas',RiesgoPuesto:'Riesgos de puesto',FrecuenciaPago:'Frecuencias de pago'};
  const editable=new Set(['IdLugarNacimiento','IdMotivoBaja']);
  const names={colaborador:'colaborador',puesto:'puesto',departamento:'departamento',IdLugarNacimiento:'lugar de nacimiento',IdMotivoBaja:'motivo de baja'};
  const fields=[
    ['Identidad','Nombre*|Nombre(s)','ApellidoPaterno*|Apellido paterno','ApellidoMaterno|Apellido materno','RFC*|RFC|13','CURP*|CURP|18','IdSexo*|Sexo|select','IdPais+|País|select','IdLugarNacimiento+|Lugar de nacimiento|select','IdGradoEstudios+|Escolaridad|select'],
    ['Relación laboral','FechaContratacion*|Fecha de contratación|date','Departamento|Departamento|select','Cargo|Puesto|select','JefeInmediato|Jefe inmediato|select','IdTipoEmpleado+|Tipo de empleado|select','TipoContrato+|Contrato|select','TipoRegimen+|Régimen|select','TipoJornada+|Jornada|select','RiesgoPuesto+|Riesgo del puesto|select','FrecuenciaPago*|Frecuencia de pago|select','Sindicalizado|Sindicalizado|bit','NSS|Número de seguridad social|100','NoISSEMYN|ISSEMYM'],
    ['Contacto y domicilio','Correo|Correo electrónico|email','Celular|Celular|tel','TelefonoFijo|Teléfono fijo|tel','Calle|Calle','NoExterior|Número exterior|50','NoInterior|Número interior|50','Colonia|Colonia','Municipio|Municipio','CodigoPostal|Código postal|5','Pais|País del domicilio|select']
  ];
  const $=s=>document.querySelector(s);
  const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const el=(tag,text,attr={})=>{
    const node=document.createElement(tag);
    if(text!=null)node.textContent=text;
    for(const [key,val] of Object.entries(attr))node.setAttribute(key,val);
    return node;
  };
  const anchor=view=>view==='colaboradores'?'#personal':'#'+view;
  let staffKey='#personal';
  const staff=()=>xo.stores[staffKey];
  const directory=()=>staff().document?.documentElement;
  const isRH=view=>Object.hasOwn(entities,view);
  let dialog,field='IdLugarNacimiento',message='',dirty=false;
  function close(){
    clearTimeout(timer);
    if(dialog){dialog.close();dialog.remove();dialog=null}
    dirty=false;
  }
  function reset(){close();for(const view of Object.keys(entities))xo.stores[anchor(view)].clear();staffKey='#personal';message='';field='IdLugarNacimiento'}
  function cancel(){
    if(!dirty)return close();
    const status=dialog.querySelector('[role=alert]');
    const discard=el('button','Descartar cambios',{type:'button',class:'rh-danger'});
    const keep=el('button','Seguir editando',{type:'button'});
    discard.onclick=close;
    keep.onclick=()=>status.replaceChildren();
    status.replaceChildren(el('div','¿Cerrar sin guardar?'),keep,discard);
    keep.focus();
  }
  async function fetchList(view){
    message='';
    const xml=await api(anchor(view),{});
    if(xml?.documentElement?.localName!=='personal')throw Error('Directorio no disponible');
    return xml.documentElement;
  }
  function options(key){
    const tag=key==='Cargo'?'puesto':key==='Departamento'?'departamento':'opcion';
    const filter=tag==='opcion'?'[campo="'+(key==='Pais'?'IdPais':key)+'"]':'';
    return [...directory().querySelectorAll(tag+filter)].map(o=>Object.fromEntries([...o.attributes].map(a=>[a.name,a.value]))).sort((a,b)=>a.nombre.localeCompare(b.nombre,'es'));
  }
  let timer;
  async function show(view,xml){
    staffKey=anchor(view);
    const doc=xo.xml.createDocument(new XMLSerializer().serializeToString(xml));
    const root=doc.documentElement;
    root.setAttribute('vista',view);
    const controls=doc.createElement('controles');
    root.appendChild(controls);
    controls.setAttribute('tamano','10');
    if(view==='catalogos')for(const [key,label] of Object.entries(catalogs)){
      const option=doc.createElement('catalogo');
      option.setAttribute('campo',key);
      option.setAttribute('nombre',label);
      controls.appendChild(option);
    }
    await update(root,{pagina:1,busqueda:'',estado:'',departamento:'',catalogo:field});
  }
  function searchIndex(root,rows){
    const labels=tag=>new Map([...root.querySelectorAll(tag)].map(r=>[r.getAttribute('id'),r.getAttribute('nombre')]));
    const jobs=labels('puesto'),areas=labels('departamento');
    const name=r=>['Nombre','ApellidoPaterno','ApellidoMaterno'].map(k=>r.getAttribute(k)).join(' ');
    const people=new Map([...root.querySelectorAll('colaborador')].map(r=>[r.getAttribute('id'),name(r)]));
    const words=normalize(root.querySelector('controles').getAttribute('busqueda')).split(/\s+/);
    for(const row of rows){
      const value=k=>row.getAttribute(k);
      const inactive=value('activo')==='0'||!!value('FechaSalida')||value('nombre')==='BAJA';
      const cells=[value('id'),value('nombre'),inactive?'Baja':'Activo',value('FechaSalida')];
      if(row.localName==='colaborador')cells.push(name(row),jobs.get(value('Cargo'))||'Sin asignar',areas.get(value('Departamento')),
        value('SinJefe')==='1'?'Titular Sin jefe':people.get(value('JefeInmediato'))||'Sin registrar');
      const text=normalize(cells.join(' '));
      row.setAttribute('vigente',inactive?'0':'1');
      row.setAttribute('coincide',words.every(w=>text.includes(w))?'1':'0');
    }
  }
  async function update(root,changes){
    const view=root.getAttribute('vista'),controls=root.querySelector('controles');
    for(const [key,value] of Object.entries(changes))controls.setAttribute(key,value);
    const get=k=>controls.getAttribute(k);
    const canEdit=view!=='catalogos'||editable.has(get('catalogo'));
    controls.setAttribute('editable',canEdit?'1':'0');
    controls.setAttribute('mensaje',message||(canEdit?'':'Catálogo de consulta.'));
    if('busqueda' in changes||'estado' in changes||'departamento' in changes){
      const rows=[...root.querySelectorAll(entities[view])].filter(r=>view!=='catalogos'||r.getAttribute('campo')===get('catalogo'));
      searchIndex(root,rows);
      let count=0;
      for(const row of rows){
        const match=row.getAttribute('coincide')==='1'&&(!get('estado')||get('estado')===row.getAttribute('vigente'))&&
          (!get('departamento')||get('departamento')===row.getAttribute('Departamento'));
        row.setAttribute('visible',match?'1':'0');
        if(match)count++;
      }
      controls.setAttribute('total',rows.length);
      controls.setAttribute('resultados',count);
      controls.setAttribute('paginas',Math.max(1,Math.ceil(count/Number(get('tamano')))));
    }
    controls.setAttribute('pagina',Math.max(1,Math.min(Number(get('pagina')),Number(get('paginas')))));
    const input=document.activeElement;
    const cursor=input?.id==='rh-buscar'?[input.selectionStart,input.selectionEnd]:null;
    if(root!==directory())staff().document=root.ownerDocument;
    staff().isActive=true;
    await staff().render();
    if(cursor&&$('#rh-buscar')&&[input,document.body].includes(document.activeElement)){
      $('#rh-buscar').focus({preventScroll:true});
      $('#rh-buscar').setSelectionRange(...cursor);
    }
    if($('#directorio .grid'))$('#directorio .grid').scrollTop=0;
  }
  function changeFilters(changes){
    clearTimeout(timer);
    if(!active()||!$('#directorio')||!isRH(route()))return;
    const root=directory();
    if($('#rh-buscar').value!==root.querySelector('controles').getAttribute('busqueda')){
      changes={busqueda:$('#rh-buscar').value,...changes,pagina:1};
    }
    update(root,{pagina:1,...changes}).catch(report);
  }
  document.addEventListener('input',e=>{
    if(e.target.id!=='rh-buscar')return;
    clearTimeout(timer);
    timer=setTimeout(()=>changeFilters({busqueda:e.target.value}),160);
  });
  document.addEventListener('change',e=>{
    if(e.target.id==='rh-catalogo'){
      message='';field=e.target.value;
      changeFilters({catalogo:field,busqueda:'',estado:''});
    }else if(e.target.id==='rh-estado')changeFilters({estado:e.target.value});
    else if(e.target.id==='rh-depto')changeFilters({departamento:e.target.value});
  });
  document.addEventListener('click',e=>{
    const button=e.target.closest('#rh-pages [data-pagina]');
    if(button&&!button.disabled)changeFilters({pagina:button.dataset.pagina});
  });
  // Se excluyen el propio colaborador y todas las personas que dependen de él.
  function managerOptions(data){
    const people=[...directory().querySelectorAll('colaborador')];
    const byId=new Map(people.map(e=>[e.getAttribute('id'),e]));
    const jobs=new Map(options('Cargo').map(c=>[c.id,c.nombre]));
    function eligible(person){
      if(person.getAttribute('activo')!=='1')return false;
      const seen=new Set();
      while(person){
        const id=person.getAttribute('id');
        if(id===data.id||seen.has(id))return false;
        seen.add(id);
        person=byId.get(person.getAttribute('JefeInmediato'));
      }
      return true;
    }
    return people.filter(eligible).map(person=>{
      const id=person.getAttribute('id');
      const name=['Nombre','ApellidoPaterno','ApellidoMaterno'].map(k=>person.getAttribute(k)).filter(Boolean).join(' ');
      const job=jobs.get(person.getAttribute('Cargo'));
      return {id,nombre:id+' · '+name+(job?' — '+job:'')};
    }).sort((a,b)=>a.nombre.split(' · ')[1].localeCompare(b.nombre.split(' · ')[1],'es'));
  }
  function setupManager(form,data,creating){
    const manager=form.elements.JefeInmediato,job=form.elements.Cargo;
    const holder=el('label',null,{class:'rh-holder'});
    const flag=el('input',null,{type:'checkbox'});
    flag.checked=data.SinJefe==='1';
    holder.append(flag,'Sin jefe · Titular');
    const hint=el('small');
    const wrap=manager.closest('label');
    wrap.classList.add('rh-manager');
    wrap.after(holder,hint);
    const taken=[...directory().querySelectorAll('colaborador[activo="1"][SinJefe="1"]')].some(p=>p.getAttribute('id')!==data.id);
    function sync(){
      const top=job.value==='852';
      holder.hidden=!top||taken;
      if(holder.hidden)flag.checked=false;
      manager.disabled=flag.checked;
      manager.required=!flag.checked&&(creating||!!data.JefeInmediato||data.SinJefe==='1');
      wrap.hidden=flag.checked;
      hint.textContent=flag.checked?'El titular no tiene superior jerárquico.':top&&taken?'Ya hay un titular activo.':'Busca por nombre, número o puesto.';
      hint.className='rh-manager-note';
      wrap.firstChild.textContent='Jefe inmediato'+(manager.required?' *':'');
    }
    flag.addEventListener('change',sync);
    job.addEventListener('change',sync);
    sync();
    return flag;
  }
  function inputFor(spec,data,ordinary,readonly){
    let [code,label,kind]=spec.split('|');
    const key=code.replace(/[+*]/g,''),value=data[key]??'';
    const required=code.endsWith('*')||ordinary&&code.endsWith('+');
    const wrap=el('label',label+(required?' *':''));
    const choice=['select','bit'].includes(kind);
    const input=el(choice?'select':'input',null,{name:key,'aria-label':label});
    input.required=required;
    input.disabled=readonly;
    if(choice){
      const rows=key==='JefeInmediato'?managerOptions(data):kind==='bit'?[{nombre:'Sí',id:'1'},{nombre:'No',id:'0'}]:options(key);
      input.add(new Option('Sin especificar',''));
      for(const row of rows)if(row.id===value||row.activo!=='0'&&row.nombre!=='BAJA')input.add(new Option(row.nombre,row.id));
      if(value&&![...input.options].some(o=>o.value===value))input.add(new Option('Referencia '+value,value));
      if(!readonly&&input.options.length>1&&['JefeInmediato','Departamento','Cargo','IdLugarNacimiento','TipoRegimen','TipoContrato'].includes(key))input.dataset.searchable='';
    }else{
      input.type=['email','date','tel'].includes(kind)?kind:'text';
      if(kind!=='date')input.maxLength=Number(kind)||200;
      if(key==='CodigoPostal'){input.inputMode='numeric';input.pattern='[0-9]{5}'}
      if(key==='RFC'||key==='CURP'){
        input.style.textTransform='uppercase';
        input.minLength=Number(kind);
      }
    }
    input.value=value;
    wrap.append(input);
    if(choice&&input.options.length===1&&!readonly){
      const tip=el('small','Sin opciones disponibles.');
      wrap.append(tip);
      if(editable.has(key)){
        const add=el('button','Agregar '+names[key],{type:'button',class:'rh-add'});
        add.onclick=()=>addOption(key,input,tip,add);
        wrap.append(add);
      }
    }
    return wrap;
  }
  async function send(entity,action,data,values){
    const change=xo.xml.createDocument('<cambio/>').documentElement;
    const existing=action!=='alta'||entity==='prueba';
    if(existing&&(!data.id||!data.version))throw Error('Falta versión');
    const attrs={entidad:entity,accion:action,...(existing?{id:data.id,version:data.version}:{}),...values};
    for(const [k,v] of Object.entries(attrs))change.setAttribute(k,v);
    const result=await api('guardarPersonal',{},new XMLSerializer().serializeToString(change),'application/xml; charset=utf-8');
    if(result?.documentElement?.localName!=='personal')throw Error('Respuesta no válida');
    return result.documentElement;
  }
  function report(err){
    const code=Number(err?.status||err?.response?.status);
    if(code===401||code===403)throw err;
    if(!dialog)return;
    dialog.querySelector('[role=alert]').textContent=code===409?'Hay un conflicto. Comprueba si el nombre ya existe, si hay asignaciones vigentes o si cambió el registro. Actualiza antes de reintentar.':
      [400,422].includes(code)?'Revisa los datos obligatorios, identificadores, fechas y referencias del catálogo.':
      'No se pudo confirmar el cambio. Consulta el directorio antes de volver a enviarlo.';
  }
  function addOption(key,input,tip,add){
    const editor=el('div',null,{class:'rh-quick'});
    const label='Nuevo '+names[key];
    const text=el('input',null,{placeholder:label,'aria-label':label,maxlength:'200'});
    const save=el('button','Guardar en catálogo',{type:'button',class:'primary'});
    const back=el('button','Volver',{type:'button'});
    editor.append(text,save,back);
    add.hidden=true;
    add.parentElement.after(editor);
    text.focus();
    back.onclick=()=>{editor.remove();add.hidden=false};
    text.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();save.click()}};
    save.onclick=()=>{
      const nombre=text.value.trim();
      if(!nombre){text.focus();return}
      save.disabled=true;
      saveOption(key,input,tip,add,nombre,editor,save);
    };
  }
  function saveOption(key,input,tip,add,nombre,editor,save){
    run(async()=>{
      const current=dialog;
      try{
        const xml=await send(key,'alta',{}, {nombre});
        if(!active()||!current||current!==dialog)return;
        const rows=[...xml.querySelectorAll('opcion[campo="'+key+'"]')].filter(r=>r.getAttribute('activo')!=='0');
        for(const row of rows){
          const label=row.getAttribute('nombre');
          input.add(new Option(label,row.getAttribute('id'),false,normalize(label)===normalize(nombre)));
        }
        if(rows.length){tip.remove();add.remove();editor.remove();dirty=true;current.querySelector('[role=alert]').textContent='Opción guardada en el catálogo.'}
      }catch(error){report(error)}finally{save.disabled=false}
    });
  }
  // Estructura de CAEM/app/expediente_digital.htm. Reutiliza los controles de personal.
  function expediente(body,data,creating,readonly){
    const root=payroll?.()
    const matches=data.id?[...(root?.querySelectorAll('pago')||[])].filter(p=>p.getAttribute('numero')===data.id):[]
    const payment=matches.length===1?matches[0]:null
    const period=root?.getAttribute('periodo')
    const controls=new Map(fields.flatMap(([, ...specs])=>specs.map(s=>[s.split(/[|*+]/)[0],s])))
    const sheet=el('div',null,{class:'rh-sheet'})
    const group=(title,kind)=>{
      const section=el('fieldset',null,{class:'file-'+kind})
      section.append(el('legend',title))
      sheet.append(section)
      return section
    }
    function field(parent,key,span=1,caption){
      const parts=controls.get(key).split('|')
      if(caption)parts[1]=caption
      const label=inputFor(parts.join('|'),data,creating||data.IngresoHistorico==='0',readonly)
      label.classList.add('file-line','span-'+span)
      parent.append(label)
      controls.delete(key)
    }
    function info(parent,label,value,span=1){
      const line=el('div',label,{class:'file-line span-'+span})
      const text=value==null||String(value).trim()===''?'—':String(value)
      line.append(el('span',text,{title:text==='—'?'Sin dato disponible':text}))
      parent.append(line)
    }
    const general=group('Datos generales','general')
    const photo=el('div','Foto',{class:'file-photo'})
    if(/^data:image\/(?:jpeg|png|webp);base64,[a-zA-Z0-9+/=]+$/.test(data.Foto||'')){
      const img=el('img',null,{alt:'Fotografía del colaborador',src:data.Foto})
      img.onerror=()=>photo.replaceChildren('Foto')
      photo.replaceChildren(img)
    }
    general.append(photo)
    info(general,'N.º de empleado',data.id||(creating?'Se asigna al guardar':''),2)
    field(general,'ApellidoPaterno',2)
    field(general,'ApellidoMaterno',2)
    field(general,'Nombre',2)
    field(general,'Departamento',2,'Adscripción')
    field(general,'Cargo',2,'Cargo')
    field(general,'RFC')
    field(general,'CURP')
    field(general,'FechaContratacion',2)
    field(general,'IdTipoEmpleado',2)
    field(general,'IdGradoEstudios',2,'Grado de estudios')
    info(general,'Vínculo político',data.VinculoPolitico)
    const contact=group('Contacto del empleado','contact')
    field(contact,'Calle',4)
    field(contact,'NoExterior',2,'N.º exterior')
    field(contact,'Colonia',3)
    field(contact,'Municipio',3,'Delegación o municipio')
    field(contact,'CodigoPostal',2,'C.P.')
    field(contact,'TelefonoFijo',2,'Tel. local')
    field(contact,'Celular',2)
    field(contact,'Correo',4,'Email')
    field(contact,'NoInterior',2,'N.º interior')
    const pay=group('Sueldo del empleado','pay')
    const money=new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN'})
    const amount=(key,attr)=>{
      const raw=payment?.getAttribute(attr)??data[key]
      return raw!=null&&String(raw).trim()&&Number.isFinite(Number(raw))?money.format(Number(raw)):null
    }
    info(pay,'Sueldo base',amount('SueldoBase','base'))
    info(pay,'Compensación',amount('Compensacion','compensacion'))
    info(pay,'Gratificación',amount('Gratificacion','gratificacion'))
    info(pay,'Otras prestaciones',amount('OtrasPrestaciones','otrasPrestaciones'))
    info(pay,'Sueldo neto',amount('SueldoNeto','neto'))
    if(payment&&period)pay.append(el('small','Quincena del '+period.split('-').reverse().join('/')))
    const health=group('Salud del empleado','health')
    field(health,'NoISSEMYN',1,'N.º de ISSEMYM')
    const condition=data.PadeceEnfermedad??payment?.getAttribute('salud')
    info(health,'Padece enfermedad o discapacidad',({1:'Sí',0:'No',true:'Sí',false:'No'})[condition]??condition)
    info(health,'Especifique',data.Enfermedad??payment?.getAttribute('detalle'))
    sheet.append(el('div',data.Banner||'IMCUFIDEM',{class:'file-banner'}))
    const extra=el('details',null,{class:'file-extra'})
    extra.open=!readonly
    extra.append(el('summary','Datos laborales y complementarios'))
    const more=el('div')
    for(const key of controls.keys())field(more,key)
    extra.append(more)
    body.append(sheet,extra)
  }
  function selectOnFocus(form){
    let first
    form.addEventListener('pointerdown',e=>{first=e.target!==document.activeElement?e.target:null})
    function select(input){
      if(input.matches('input:is([type=text],[type=email],[type=tel],[type=search],:not([type]))')&&input.value)input.select()
    }
    form.addEventListener('focusin',e=>select(e.target))
    form.addEventListener('click',e=>{
      if(first===e.target&&document.activeElement===first)select(first)
      first=null
    })
  }

  function previewFump(form,data){
    const table=$('#rh-fump-base table').cloneNode(true);
    table.id='Format_FUMP_3899';
    const val=k=>form.elements.namedItem(k)?.value??data[k]??'';
    const text=k=>options(k).find(o=>o.id===val(k))?.nombre||'';
    const changed=val('Cargo')!==(data.Cargo||'');
    const fields={
      NombreEmpleado:['Nombre','ApellidoPaterno','ApellidoMaterno'].map(val).filter(Boolean).join(' '),
      Departamento:text('Departamento'),PuestoActual:text('Cargo'),
      PuestoAnterior:changed?options('Cargo').find(o=>o.id===data.Cargo)?.nombre:'',
      RFCEmpleado:val('RFC'),CURPEmpleado:val('CURP'),CURP:val('CURP'),
      DomicilioEmpleado:[val('Calle'),val('NoExterior'),val('NoInterior')].filter(Boolean).join(' '),
      MunicipioEmpleado:val('Municipio'),ColoniaEmpleado:val('Colonia'),
      GradoEstudios:text('IdGradoEstudios'),RelacionLaboral:text('IdTipoEmpleado'),
      FechaIngreso:val('FechaContratacion'),FechaBaja:data.FechaSalida,FechaEgreso:data.FechaSalida,
      ClaveISSEMYM:val('NoISSEMYN')
    };
    for(const [key,value] of Object.entries(fields)){
      const cell=table.querySelector('[data-fump-field="'+key+'"]');
      if(cell)cell.textContent=value||'';
    }
    const panel=el('section',null,{class:'rh-paper'});
    const bar=el('div',null,{class:'rh-head'});
    const back=el('button','Volver a la ficha',{type:'button'});
    const print=el('button','Imprimir FUMP',{type:'button'});
    bar.append(back,el('b',dirty?'FUMP · Borrador sin guardar':'FUMP · Vista previa'),print);
    const frame=el('div',null,{class:'rh-sheet'});
    frame.append(table);
    panel.append(bar,frame);
    back.onclick=()=>{panel.remove();form.hidden=false;form.querySelector('[data-preview]').focus()};
    print.onclick=()=>window.print();
    form.hidden=true;
    dialog.append(panel);
    back.focus();
  }
  function editionActions(form,button,person,readonly,data,row,status){
    const actions=el('div',null,{class:'rh-moves'});
    if(person){
      const preview=el('button','Abrir FUMP',{type:'button','data-preview':''});
      preview.onclick=()=>previewFump(form,data);
      actions.append(preview);
      if(!readonly){
        const move=el('button','Cambiar puesto',{type:'button'});
        move.onclick=()=>{
          const select=form.elements.Cargo;
          const field=select.closest('label');
          field.scrollIntoView({block:'center'});
          (field.querySelector('[part=search]')||select).focus();
          status.textContent='Elige el nuevo puesto y revisa el departamento y el jefe inmediato antes de guardar.';
        };
        actions.append(move);
      }
    }
    if(!readonly){
      const leave=el('button','Dar de baja',{type:'button',class:'rh-leave'});
      leave.onclick=()=>{
        if(dirty){status.textContent='Guarda o descarta los cambios antes de iniciar la baja.';return}
        if(Number(row.querySelector('.rh-count')?.textContent)>0){
          status.textContent='Reasigna a los colaboradores activos antes de dar de baja este registro.';return;
        }
        if(person&&[...directory().querySelectorAll('colaborador[activo="1"]')].some(p=>p.getAttribute('JefeInmediato')===data.id)){
          status.textContent='Reasigna al personal a cargo antes de registrar la baja.';return;
        }
        run(()=>open(button,'baja'));
      };
      actions.append(leave);
    }
    if(actions.children.length)form.querySelector('.rh-head').after(actions);
  }

  function openPrivate(){
    if(!active()||route()!=='colaboradores')return;
    const record=directory()?.querySelector('prueba[id][version]');
    if(!record||!['0','1'].includes(record.getAttribute('activo')))return;
    const data={id:record.getAttribute('id'),version:record.getAttribute('version')};
    const leaving=record.getAttribute('activo')==='1';
    close();
    const modal=dialog=el('dialog',null,{id:'rh-dialog',class:'rh-private','aria-labelledby':'rh-title'});
    const form=el('form'),header=el('div',null,{class:'rh-head'}),body=el('div',null,{class:'rh-body'}),footer=el('div',null,{class:'rh-footer'});
    const back=el('button','Cerrar',{type:'button'}),status=el('span','',{role:'alert'});
    const change=el('button',leaving?'Dar de baja':'Dar de alta',{type:'button',class:leaving?'rh-danger':'primary'});
    header.append(el('h2','Mi ficha de prueba',{id:'rh-title'}));
    body.append(el('small','IMCUFIDEM · Registro privado '+data.id),el('b',record.getAttribute('nombre')),
      el('p',leaving?'Activo · El checador está vinculado a este expediente.':'Baja · El registro en el checador está deshabilitado.'),
      el('small','Solo tú puedes ver esta ficha. Se conserva el historial y se excluye de la nómina.'));
    back.onclick=close;
    modal.oncancel=e=>{e.preventDefault();close()};
    change.onclick=()=>{
      status.textContent=leaving?'¿Desactivar tu registro de prueba en el checador?':'¿Reactivar tu registro de prueba en el checador?';
      change.textContent=leaving?'Confirmar baja':'Confirmar alta';
      back.textContent='Cancelar';
      back.focus();
      change.onclick=()=>run(async()=>{
        if(dialog!==modal||!active()||route()!=='colaboradores')return;
        let result;
        try{result=await send('prueba',leaving?'baja':'alta',data,{})}
        catch(error){return report(error)}
        if(!active())return;
        close();
        message=leaving?'Baja de prueba registrada.':'Alta de prueba registrada.';
        await render('colaboradores','',result);
      });
    };
    footer.append(status,back,change);form.append(header,body,footer);modal.append(form);
    $('#app').append(modal);modal.showModal();back.focus();
  }
  async function open(button,action=button.dataset.rh){
    if(action==='prueba')return openPrivate();
    const row=button.closest('tr');
    const view=route(),entity=view==='catalogos'?field:entities[view];
    const person=entity==='colaborador',creating=action==='alta',leaving=action==='baja';
    const readonly=row?.dataset.activo==='0'||view==='catalogos'&&!editable.has(entity);
    let record;
    if(row){
      const id=Number(row.dataset.registro);
      if(person){
        const xml=await api(staffKey,{id});
        if(!active()||route()!==view)return;
        record=xml.documentElement.querySelector('colaborador[id="'+id+'"]');
      }else record=directory().querySelector(entities[view]+'[id="'+id+'"]'+(view==='catalogos'?'[campo="'+field+'"]':''));
      if(!record)throw Error('Registro no disponible');
    }
    const data=record?Object.fromEntries([...record.attributes].map(a=>[a.name,a.value])):{};
    const title=(readonly?'Consultar ':creating?'Alta de ':leaving?'Baja de ':'Editar ')+(names[entity]||'registro');
    const subtitle=person?[data.Nombre,data.ApellidoPaterno,data.ApellidoMaterno].filter(Boolean).join(' '):data.nombre;
    close();
    dialog=el('dialog',null,{id:'rh-dialog','aria-labelledby':'rh-title'});
    dialog.classList.toggle('wide',person&&!leaving);
    const form=el('form',null,{autocomplete:'off'});
    const header=el('div',null,{class:'rh-head'});
    const h=el('div');
    h.append(el('small',creating?'IMCUFIDEM / Recursos humanos':'N.º '+data.id+' · '+subtitle),el('h2',title,{id:'rh-title'}));
    const x=el('button','×',{type:'button','aria-label':'Cerrar ficha'});
    x.onclick=cancel;
    header.append(h,x);
    const body=el('div',null,{class:'rh-body'});
    const groups=person?[]:leaving?[]:[['Datos del catálogo','nombre*|Nombre|'+(entity==='departamento'?500:200)]];
    if(person&&(leaving||data.FechaSalida))groups.push(['Baja','FechaSalida*|Fecha de baja|date','IdMotivoBaja*|Motivo de baja|select']);
    if(leaving)body.append(el('p',person?'Se registrará la baja del colaborador. Se conservarán sus nóminas anteriores.':'El registro dejará de estar disponible para nuevas asignaciones. Se conservará su historial.'));
    if(person&&!leaving){
      h.querySelector('small').textContent=title+(readonly?'':' · * Campo obligatorio')
      h.querySelector('h2').textContent='EXPEDIENTE PERSONAL DIGITAL'
      expediente(body,data,creating,readonly)
    }else if(!readonly&&groups.length)body.append(el('small','* Campo obligatorio'));
    selectOnFocus(form)
    for(const [name,...items] of groups){
      const section=el('fieldset');
      section.append(el('legend',name));
      for(const item of items)section.append(inputFor(item,data,creating||data.IngresoHistorico==='0',readonly));
      body.append(section);
    }
    const footer=el('div',null,{class:'rh-footer'});
    const status=el('div','',{role:'alert'});
    const dismiss=el('button',readonly?'Cerrar':'Cancelar',{type:'button'});
    dismiss.onclick=leaving&&!dirty?()=>{if(dirty)cancel();else run(()=>open(button))}:cancel;
    footer.append(status,dismiss);
    if(!readonly)footer.append(el('button',leaving?'Confirmar baja':creating?'Guardar alta':'Guardar cambios',{type:'submit',class:leaving?'rh-danger':'primary'}));
    form.append(header,body,footer);
    if(!creating&&!leaving)editionActions(form,button,person,readonly,data,row,status);
    dialog.append(form);
    document.querySelector('#app').append(dialog);
    const holder=person&&!leaving&&!readonly?setupManager(form,data,creating):null;
    if(leaving&&person)form.elements.FechaSalida.min=data.FechaContratacion||'';
    dialog.addEventListener('cancel',event=>{event.preventDefault();const back=dialog.querySelector('.rh-paper button');if(back)back.click();else cancel()});
    form.oninput=form.onchange=()=>{dirty=true;status.textContent=''};
    form.onsubmit=event=>{
      event.preventDefault();
      if(readonly)return;
      if(form.querySelector('.rh-quick')){status.textContent='Guarda la opción del catálogo o pulsa Volver.';return}
      const values={};
      for(const [key,raw] of new FormData(form)){
        if(!key)continue;
        const value=['CURP','RFC'].includes(key)?raw.trim().toUpperCase():raw.trim();
        if((creating&&!value)||(action==='editar'&&value===(data[key]??'')))continue;
        values[key]=value;
      }
      if(holder){
        if(holder.checked){
          delete values.JefeInmediato;
          if(data.SinJefe!=='1')values.SinJefe='1';
        }else if(data.SinJefe==='1')values.SinJefe='0';
      }
      if(person&&!leaving&&['Pais','NoExterior','NoInterior','Colonia','Municipio','CodigoPostal','TelefonoFijo','Celular','Correo'].some(k=>values[k])&&!form.elements.Calle.value.trim()){
        status.textContent='Indica la calle para guardar los datos de contacto.';form.elements.Calle.focus();return;
      }
      if(!creating&&!leaving&&!Object.keys(values).length){status.textContent='No hay cambios para guardar.';return}
      run(async()=>{
        let result;
        try{result=await send(entity,action,data,values)}
        catch(error){return report(error)}
        if(!active())return;
        close();
        message=leaving?'Baja registrada.':creating?'Alta guardada.':'Cambios guardados.';
        await render(view,'',result);
      });
    };
    dialog.showModal();
    window.mountPersonSearch();
    form.querySelector('input:not(:disabled),select:not(:disabled)')?.focus();
  }
  document.addEventListener('click',event=>{
    const button=event.target.closest('#directorio [data-rh], #page_controls [data-rh=alta]');
    if(!button)return;
    run(()=>open(button));
  });
  return {isRH,fetchList,show,reset,close};
};
