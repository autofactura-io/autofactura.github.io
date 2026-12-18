window.createAttendance=function({api,run,active,navigate}){
  const anchors={lugar:'#lugares',horario:'#horarios',asignacion:'#programacion',reloj:'#relojes',vinculo:'#vinculos'};
  const store=()=>xo.stores[anchors[view]];
  const sections={
    lugar:['Lugares de trabajo','Nuevo lugar','Define un polígono, un radio o un lugar «En campo». Asigna el lugar al turno en Programación.'],
    horario:['Horarios','Nuevo horario','Define la jornada y las tolerancias en minutos. Si la salida es anterior a la entrada, termina al día siguiente.'],
    asignacion:['Programación','Nueva asignación','Asigna lugares y horarios por vigencia y días de la semana. Las excepciones tienen preferencia sobre la programación y la jornada habitual.'],
    reloj:['Relojes','Nuevo reloj','Registra los equipos de cada sede. Esta configuración no descarga marcaciones.'],
    vinculo:['Vínculos','Nuevo vínculo','Vincula aquí el código del reloj físico. Para el checador móvil, registra en Contacto y domicilio el mismo correo de Autofactura del colaborador. Debe ser único en la organización.']
  };
  const scopes={empleado:'Colaborador',puesto:'Puesto',departamento:'Departamento'};
  const ranks=['Habitual','Programación','Excepción'];
  const modes={local:'Servicio local',push:'Envío del equipo',importacion:'Importación'};
  const days=['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'];
  const dayText=s=>[...s].map(n=>days[n-1]).join(' ');
  const date=s=>s?.split('-').reverse().join('/')||'';
  const span=r=>!r.desde&&!r.hasta?'Sin límite de vigencia':[date(r.desde),date(r.hasta)].join(' – ').replace(/^ – /,'Hasta ').replace(/ – $/,' en adelante');
  const attrs=node=>Object.fromEntries([...node.attributes].map(a=>[a.name,a.value]));
  const el=(tag,text='',attributes={})=>{
    const n=document.createElement(tag);n.textContent=text;
    for(const [k,v] of Object.entries(attributes))n.setAttribute(k,v);
    return n;
  };
  let view='lugar',directory,config,dialog,abort;
  const rows=type=>[...(['empleado','puesto','departamento'].includes(type)?directory:config).children]
    .filter(n=>n.localName===(type==='empleado'?'colaborador':type)).map(attrs);
  const name=r=>r.nombre||[r.Nombre,r.ApellidoPaterno,r.ApellidoMaterno].filter(Boolean).join(' ');
  const title=(type,id)=>name(rows(type).find(r=>r.id===id)||{})||'N.º '+id;
  function describe(r){
    switch(view){
      case 'lugar':return [r.nombre,span(r),[r.gps==='1'?(r.campo==='1'?'En campo':r.poligono?'Polígono':'Radio de ' +Number(r.radio)+' m')+' · Precisión ' +Number(r.precisionGPS)+' m':'',r.reloj==='1'?'Reloj':''].filter(Boolean).join(' / ')];
      case 'horario':return [r.nombre,dayText(r.dias),r.entrada.slice(0,5)+' – '+r.salida.slice(0,5)+' · Tolerancia de entrada '+r.toleranciaEntrada+' min · Salida '+r.toleranciaSalida+' min'];
      case 'asignacion':return [title(r.tipo,r.destino),scopes[r.tipo]+' · '+ranks[r.prioridad]+' · '+span(r),dayText(r.dias)+' · '+(r.descanso==='1'?'Descanso':title('lugar',r.lugar)+' / '+title('horario',r.horario))];
      case 'reloj':return [r.nombre,r.serie,title('lugar',r.lugar)+' · '+modes[r.modo]];
      case 'vinculo':return [title('empleado',r.empleado),'Código '+r.codigo,title('reloj',r.reloj)];
    }
  }
  function close(){abort?.abort();dialog?.close();dialog?.remove();dialog=null}
  function reset(){close();config=directory=null;view='lugar';for(const key of Object.values(anchors))xo.stores[key].clear()}
  const tabs=Object.keys(anchors);
  const tabFor=tag=>tabs.find(key=>anchors[key]===tag);
  async function load(tag){
    const next=tabFor(tag)||'lugar';
    const staff=await api('#personal',{});
    if(!active())return;
    const data=await api(anchors[next],{});
    if(data?.documentElement?.localName!=='asistencia'||staff?.documentElement?.localName!=='personal')throw Error('Configuración no disponible');
    if(active()){view=next;directory=staff.documentElement;config=data.documentElement}
  }
  async function show(message=''){
    if(!config||!active())return;
    const doc=xo.xml.createDocument(new XMLSerializer().serializeToString(config));
    const root=doc.documentElement;
    const append=(tag,values)=>{
      const n=doc.createElement(tag);
      for(const [key,val] of Object.entries(values))n.setAttribute(key,val??'');
      root.appendChild(n);
    };
    for(const [tipo,[nombre]] of Object.entries(sections))append('pestana',{tipo,nombre,store:anchors[tipo]});
    for(const [k,v] of Object.entries({vista:view,titulo:sections[view][0],alta:sections[view][1],ayuda:sections[view][2],aviso:message}))root.setAttribute(k,v);
    for(const row of rows(view)){
      const [nombre,sub,detalle]=describe(row);
      append('fila',{nombre,sub,detalle,ref:row.id,activo:row.activo});
    }
    if(xo.stores.active!==store()){
      document.querySelector('#ayuda-imcufidem')?.stop?.();
      document.querySelector('main > #contenido')?.remove();
    }
    store().document=doc;store().isActive=true;
    await store().render();
  }
  const placeActions=new Map([
    ['baja',['desactivar','Desactivar','desactivó','0']],
    ['reactivar',['reactivar','Reactivar','reactivó','1']],
    ['eliminar',['borrar','Eliminar','eliminó',null]]
  ]);
  async function changePlace(id,action){
    const [permission,label,result,expected]=placeActions.get(action);
    if(view!=='lugar'||!id||!active())return;
    const place=[...config.children].find(n=>n.localName==='lugar'&&n.getAttribute('id')===id);
    if(place?.getAttributeNS('https://autofactura.io/authorization',permission)!=='1'||!place.getAttribute('version'))return;
    const name=place.getAttribute('nombre');
    const detail=action==='eliminar'?' Dejará de aparecer en la lista. Se conservará el historial.':'';
    if(!confirm('¿'+label+' el lugar «'+name+'»?'+detail))return;
    const change=xo.xml.createDocument('<cambio entidad="lugar"/>').documentElement;
    change.setAttribute('accion',action);
    for(const key of ['id','version'])change.setAttribute(key,place.getAttribute(key));
    let data;
    try{
      data=await api('guardarAsistencia',{},new XMLSerializer().serializeToString(change),'application/xml; charset=utf-8');
      if(data?.documentElement?.localName!=='asistencia')throw Error();
      const updated=[...data.documentElement.children].find(n=>n.localName==='lugar'&&n.getAttribute('id')===id);
      if(expected===null?!!updated:updated?.getAttribute('activo')!==expected)throw Error();
    }catch(err){
      const code=Number(err.status||err.response?.status);
      if(code===401||code===403)throw err;
      if(code===409||code===404){
        await load('#lugares');
        return show('El lugar cambió, ya no existe o tiene registros vinculados activos. Se actualizó la lista.');
      }
      return show('No se pudo confirmar el cambio. Actualiza la lista antes de reintentar.');
    }
    if(!active())return;
    config=data.documentElement;
    await show('Se '+result+' el lugar «'+name+'».');
  }
  function edit(id){
    close();
    const r=id?rows(view).find(row=>row.id===id):{};
    if(!r)return;
    const locked=r.activo==='0';
    dialog=el('dialog','',{id:'as-ficha','aria-labelledby':'as-title'});
    abort=new AbortController();
    const form=el('form'),head=el('header'),grid=el('div','',{class:'as-fields'}),foot=el('footer'),msg=el('div','',{role:'alert'});
    head.append(el('h2',id?sections[view][0]+' · '+(locked?'Consulta':'Editar'):sections[view][1],{id:'as-title'}));
    dialog.append(form);form.append(head,grid,foot);foot.append(msg);
    const button=(label,fn,cls='')=>{const b=el('button',label,{type:'button',class:cls});b.onclick=fn;return b};
    const fields={};
    const add=(key,label,type='text',initial='',extra={})=>{
      const wrap=el('label',label);
      const f=type==='select'?el('select'):el('input','',{type});
      f.name=key;fields[key]=f;
      f.required=type!=='checkbox';f.disabled=locked;
      if(type==='checkbox')f.checked=String(r[key]??initial)==='1';
      else f.value=r[key]??initial;
      if(type==='text')f.maxLength=key==='nombre'?200:128;
      Object.assign(f,extra);
      wrap.append(f);grid.append(wrap);
      return f;
    };
    const showField=(f,on)=>{f.parentElement.hidden=!on;f.disabled=locked||!on};
    const num=(key,label,initial,min=0,max=1439)=>add(key,label,'number',initial,{min,max,step:1});
    const flag=(key,label,initial=0)=>add(key,label,'checkbox',initial);
    function options(f,values,initial=''){
      f.replaceChildren(new Option('Selecciona…',''));
      for(const [v,t] of Object.entries(values))f.add(new Option(t,v));
      f.value=String(initial);
    }
    const choice=(k,label,values,initial='')=>{const f=add(k,label,'select');options(f,values,r[k]??initial);return f};
    const list=(type,cur,filter=()=>true)=>Object.fromEntries(rows(type).filter(t=>t.id===cur||t.activo==='1'&&filter(t)).map(t=>[t.id,(type==='empleado'?t.id+' · ':'')+name(t)]));
    const period=required=>{
      const start=add('desde',required?'Desde':'Desde (opcional)','date','',{required}),end=add('hasta','Hasta (opcional)','date','',{required:false});
      for(const picker of [start,end]){
        const label=picker.parentElement,caption=label.firstChild.textContent;
        const wrap=el('span','',{class:'as-date'});
        const text=el('input','',{type:'text',placeholder:'DD/MM/AAAA',inputmode:'numeric',autocomplete:'off','aria-label':caption});
        text.disabled=locked;text.required=picker.required;text.value=date(picker.value);
        picker.tabIndex=-1;picker.setAttribute('aria-hidden','true');
        const calendar=button('▦',()=>picker.showPicker?picker.showPicker():picker.click(),'as-calendar');
        calendar.disabled=locked;calendar.setAttribute('aria-label','Abrir calendario · '+caption);
        label.replaceWith(wrap);label.append(text);wrap.append(label,picker,calendar);
        const validate=()=>{
          end.min=start.value;
          if(picker===end||end.value)end.parentElement.querySelector('input[type=text]').setCustomValidity(end.value&&end.value<start.value?'La fecha final debe ser igual o posterior a la inicial.':'');
        };
        picker.onchange=()=>{text.value=date(picker.value);text.setCustomValidity('');validate();text.focus()};
        text.oninput=()=>{
          const val=text.value.trim(),parts=/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(val)||/^(\d{2})(\d{2})(\d{4})$/.exec(val);
          picker.value=parts?parts[3]+'-'+parts[2].padStart(2,'0')+'-'+parts[1].padStart(2,'0'):'';
          validate();
          text.setCustomValidity(val&&!picker.value?'Escribe una fecha válida en formato DD/MM/AAAA.':picker.validity.rangeUnderflow?'Revisa la fecha final.':'');
        };
        text.onblur=()=>{if(picker.value)text.value=date(picker.value)};
      }
      end.min=start.value;
    };
    let checks,geometry;
    function weekdays(){
      const group=el('fieldset');group.append(el('legend','Días de la semana'));
      checks=days.map((d,i)=>{
        const l=el('label',d),f=el('input','',{type:'checkbox',value:i+1});
        f.checked=(r.dias||'12345').includes(f.value);f.disabled=locked;l.prepend(f);group.append(l);return f;
      });grid.append(group);
    }
    if(['lugar','horario','reloj'].includes(view))add('nombre','Nombre').parentElement.className='full';
    if(view==='lugar'){
      const gps=flag('gps','Checada por GPS',1);flag('reloj','Reloj físico');
      const campo=flag('campo','En campo · permite registrar desde cualquier ubicación');
      const lat=add('lat','Latitud','number','',{min:-90,max:90,step:'any'});
      const lng=add('lng','Longitud','number','',{min:-180,max:180,step:'any'});
      const radio=num('radio','Radio (m)',50,1,10000),accuracy=num('precisionGPS','Referencia de precisión GPS (m)',30,1,1000);
      const calibration=el('small','Si el punto cae dentro del área, superar esta referencia se registra para análisis y permite confirmar la sede.');
      accuracy.parentElement.append(calibration);
      if(!radio.value)radio.value='50';
      if(accuracy.value)accuracy.value=String(Number(accuracy.value));
      const status=el('p','',{class:'full as-summary'});
      const map=el('px-loteador','',{config:'/imcufidem/assets/mapa/asistencia.json?project='+crypto.randomUUID(),label:'Área de trabajo'});
      const frame=()=>map.shadowRoot?.querySelector('iframe')||map.querySelector('iframe');
      const post=(type,args)=>frame()?.contentWindow?.postMessage({type:'px-loteador:'+type,...args},location.origin);
      let polygon=!!r.poligono,drawing=false,ambiguous=false,count=0;
      const box=el('div','',{class:'full as-map'});box.append(map);
      let points=polygon?r.poligono.replace(/^POLYGON\s*\(\s*\(/i,'').replace(/\)\s*\)$/,'').split(',').slice(0,-1).map(v=>v.trim().split(/\s+/).map(Number).reverse()):[];
      const center=()=>lat.value&&lng.value?[[Number(lat.value),Number(lng.value)]]:[];
      const sync=()=>post('iniciar',{polygon,points:polygon?points:center(),radius:Number(radio.value)});
      const reflect=()=>{
        calibration.hidden=campo.checked;
        accuracy.parentElement.firstChild.textContent=campo.checked?'Precisión GPS máxima (m)':'Referencia de precisión GPS (m)';
        for(const f of [lat,lng,radio])showField(f,gps.checked&&!campo.checked&&!polygon);
        showField(campo,gps.checked);showField(accuracy,gps.checked);box.hidden=status.hidden=!gps.checked||campo.checked;
        status.textContent=drawing?'Finaliza el trazado antes de guardar.':ambiguous?'Selecciona un solo polígono para este lugar.':count>1?'Se guardará únicamente el polígono seleccionado.':polygon?'Área delimitada por '+points.length+' vértices. Guarda el lugar para conservar el polígono.':'Marca el centro en el mapa o escribe sus coordenadas.';
      };
      window.addEventListener('message',e=>{
        if(e.origin!==location.origin||e.source!==frame()?.contentWindow)return;
        if(e.data?.type==='px-loteador:listo')return sync();
        if(e.data?.type==='px-loteador:project-error'){
          status.textContent='No se pudo abrir el mapa. Cierra la ficha y vuelve a intentarlo.';return;
        }
        if(locked||campo.checked||e.data?.type!=='px-loteador:area'||!Array.isArray(e.data.points))return;
        ({polygon,points,drawing,ambiguous,count}=e.data);
        if(points.length||polygon||lat.disabled){
          lat.value=points[0]?.[0]??'';lng.value=points[0]?.[1]??'';
        }
        reflect();
      },{signal:abort.signal});
      period(false);grid.append(status,box);
      if(locked)map.inert=true;
      lat.onchange=lng.onchange=sync;radio.oninput=()=>post('radio',{radius:Number(radio.value)});
      gps.onchange=campo.onchange=()=>{reflect();if(!box.hidden)sync()};reflect();
      geometry=values=>{
        if(!gps.checked&&!fields.reloj.checked)throw Error('Selecciona GPS o reloj físico.');
        values.poligono='';
        if(gps.checked&&campo.checked){
          values.campo='1';values.lat=values.lng=values.radio='';return;
        }
        if(r.campo==='1')values.campo='0';else delete values.campo;
        if(!gps.checked){for(const k of ['lat','lng','radio','precisionGPS'])values[k]='';return}
        if(drawing||ambiguous)throw Error(status.textContent);
        if(!polygon)return;
        if(points.length<3||points.length>100)throw Error('Marca de 3 a 100 vértices para delimitar el área.');
        const coords=points.map(([y,x])=>x.toFixed(7)+' '+y.toFixed(7));
        if(new Set(coords).size!==coords.length)throw Error('Hay vértices repetidos. El cierre del polígono es automático.');
        // SQL geography interpreta el interior a la izquierda de cada lado.
        const area=points.reduce((sum,[y,x],i)=>{
          const [nextY,nextX]=points[(i+1)%points.length];
          return sum+x*nextY-nextX*y;
        },0);
        if(area<0)coords.reverse();
        values.poligono='POLYGON(('+[...coords,coords[0]].join(',')+'))';
        values.lat=values.lng=values.radio='';
      };
    }
    if(view==='horario'){
      add('entrada','Entrada','time','09:00');add('salida','Salida','time','18:00');
      num('toleranciaEntrada','Tolerancia de entrada (min)',10);num('limiteRetardo','Límite de retardo (min)',30);
      num('toleranciaSalida','Tolerancia de salida (min)',5);num('comida','Tiempo de comida (min)',60);
      flag('registrarComida','Registrar salida y regreso de comida');weekdays();
    }
    if(view==='asignacion'){
      const scope=choice('tipo','Asignar a',scopes,'empleado');
      const target=choice('destino','Destino',list(scope.value,r.destino));
      scope.onchange=()=>options(target,list(scope.value));
      choice('prioridad','Prioridad',ranks,'0');
      const rest=flag('descanso','Día de descanso');
      const site=choice('lugar','Lugar de trabajo',list('lugar',r.lugar));
      const shift=choice('horario','Horario',list('horario',r.horario));
      rest.onchange=()=>{showField(site,!rest.checked);showField(shift,!rest.checked)};rest.onchange();
      period(true);weekdays();
      shift.onchange=()=>{const s=rows('horario').find(t=>t.id===shift.value);if(s)checks.forEach(c=>c.checked=s.dias.includes(c.value))};
      grid.append(el('small','Para programar una jornada crea primero el lugar y el horario. Para indicar un descanso selecciona solo el destino y las fechas.',{class:'full'}));
    }
    if(view==='reloj'){
      add('serie','Número de serie');choice('modo','Conexión',modes,'local');
      choice('lugar','Lugar con reloj físico',list('lugar',r.lugar,t=>t.reloj==='1'));
    }
    if(view==='vinculo'){
      choice('reloj','Reloj',list('reloj',r.reloj));choice('empleado','Colaborador',list('empleado',r.empleado));add('codigo','Código en el reloj');
    }
    let saving=false;
    async function save(action){
      if(locked||saving)return;
      msg.textContent='';
      const payload={entidad:view,accion:action};
      if(id)Object.assign(payload,{id,version:r.version});
      if(action!=='baja'){
        for(const [k,f] of Object.entries(fields)){
          if(f.disabled)continue;
          payload[k]=f.type==='checkbox'?String(+f.checked):f.value.trim();
          if(f.required&&!payload[k]){msg.textContent='Completa los campos obligatorios.';f.focus();return}
        }
        if(checks){
          payload.dias=checks.filter(c=>c.checked).map(c=>c.value).join('');
          if(!payload.dias){msg.textContent='Selecciona al menos un día.';return}
        }
        if(view==='horario'&&(payload.entrada===payload.salida||+payload.toleranciaEntrada>+payload.limiteRetardo)){
          msg.textContent='Revisa el horario y el límite de retardo.';return;
        }
        try{geometry?.(payload)}catch(e){msg.textContent=e.message;return}
      }
      const xml=xo.xml.createDocument('<cambio/>');
      for(const [k,v] of Object.entries(payload))xml.documentElement.setAttribute(k,v);
      await run(async()=>{
        saving=true;form.inert=true;
        let data;
        try{
          data=await api('guardarAsistencia',{},new XMLSerializer().serializeToString(xml.documentElement),'application/xml; charset=utf-8');
          if(data?.documentElement?.localName!=='asistencia')throw Error();
        }catch(err){
          const code=Number(err.status||err.response?.status);
          if(code===401||code===403)throw err;
          msg.textContent=code===409?'Conflicto de versiones, vigencias o referencias. Actualiza la consulta y revisa la asignación.':
            code===400||code===422?'Revisa los datos, las fechas y los límites del área.':'No se pudo confirmar el guardado. Vuelve a consultar antes de reintentar.';
          return;
        }finally{saving=false;form.inert=false}
        if(!active())return;
        config=data.documentElement;close();await show('Configuración actualizada.');
      });
    }
    if(id&&!locked&&(view!=='lugar'||r['authorization:desactivar']==='1'))foot.append(button('Desactivar',()=>{if(confirm('¿Desactivar este registro de asistencia?'))save('baja')},'as-danger'));
    foot.append(button(locked?'Cerrar':'Cancelar',close));
    if(!locked)foot.append(el('button',view==='lugar'?'Guardar lugar':'Guardar',{type:'submit',class:'primary'}));
    form.onsubmit=e=>{e.preventDefault();save(id?'editar':'alta')};
    dialog.oncancel=e=>{e.preventDefault();if(!saving)close()};
    document.querySelector('#app').append(dialog);dialog.showModal();
  }
  document.addEventListener('click',e=>{
    const tab=e.target.closest('#asistencia [data-as-vista]');
    if(tab)return run(()=>{view=tab.dataset.asVista;navigate(anchors[view]);return show()});
    const action=e.target.closest('#asistencia [data-as]');
    if(placeActions.has(action?.dataset.as))return run(()=>changePlace(action.dataset.registro,action.dataset.as));
    if(action)edit(action.dataset.registro);
  });
  return {show,load,close,reset,tabFor};
};
