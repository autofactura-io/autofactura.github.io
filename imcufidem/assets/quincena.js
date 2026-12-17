// Preparación de quincena. Ninguna acción de este asistente emite recibos.
window.createQuincena=function({api,run,payroll,active,load,navigate}){
  const money=new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN'});
  const cash=c=>money.format(c/100);
  const cents=s=>Math.round(Number(s)*100);
  const buttons=(title,handle,primary=false)=>{
    const b=el('button',title,{type:'button',class:primary?'primary':''});
    b.onclick=handle;
    return b;
  };
  function el(tag,text,attrs={}){
    const e=document.createElement(tag);
    if(text!=null)e.textContent=text;
    for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);
    return e;
  }
  const pad=n=>String(n).padStart(2,'0');
  const date=new Date();
  let month=date.getFullYear()+'-'+pad(date.getMonth()+1),half=date.getDate()>15?2:1;
  function dates(){
    const [year,m]=month.split('-').map(Number);
    return {start:month+(half===1?'-01':'-16'),end:month+'-'+(half===1?'15':new Date(year,m,0).getDate())};
  }
  let modal,body,foot,title,staff,rows=[],source='',payday='',dirty=false,selectedPeriod='';
  const get=(e,k)=>e?.getAttribute(k)||'';
  const lookup=(tag,id)=>get(staff.querySelector(tag+'[id="'+Number(id)+'"]'),'nombre');
  const normalize=v=>v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const periods=()=>[...payroll().querySelectorAll('periodo')];
  let dismissStep=null;
  function close(){
    dismissStep=null;
    modal?.close();modal?.remove();
    modal=body=foot=title=staff=null;
    rows=[];source=payday=selectedPeriod='';dirty=false;
  }
  function cancel(){
    if(dismissStep)return dismissStep();
    if(!dirty)return close();
    confirmDiscard('¿Descartar todo el borrador de nómina sin guardar?','Descartar borrador',close);
  }
  function confirmDiscard(question,label,discard){
    if(foot.querySelector('[data-confirm-discard]'))return;
    const old=[...foot.childNodes];
    const back=buttons('Seguir editando',()=>foot.replaceChildren(...old));
    foot.replaceChildren(el('span',question,{'data-confirm-discard':'',role:'alert'}),back,buttons(label,discard));
    back.focus();
  }
  function step(label,onDismiss=null){
    dismissStep=onDismiss;
    title.textContent=label;body.replaceChildren();foot.replaceChildren();body.scrollTop=0;
  }
  function field(name,node){
    const label=el('label',name);label.append(node);node.setAttribute('aria-label',name);return label;
  }
  function note(text,warn=false){return el('p',text,{class:warn?'q-explain q-warning':'q-explain'})}
  async function open(){
    if(modal)return;
    const xml=await api('#personal',{});
    if(!active())return;
    staff=xml.documentElement;
    if(staff.localName!=='personal')throw Error('Personal no disponible');
    modal=el('dialog',null,{id:'quincena','aria-labelledby':'q-title'});
    const head=el('div',null,{class:'q-head'}),caption=el('div');
    title=el('h2','',{id:'q-title'});
    caption.append(el('small','IMCUFIDEM / Nómina ordinaria'),title);
    head.append(caption,buttons('Cerrar',cancel));
    body=el('div',null,{class:'q-body'});foot=el('div',null,{class:'q-foot'});
    modal.append(head,body,foot);
    modal.oncancel=e=>{e.preventDefault();cancel()};
    document.querySelector('#app').append(modal);
    periodStep();modal.showModal();
  }
  const displayDate=iso=>iso.split('-').reverse().join('/');
  function paymentDate(initial){
    const label='Fecha de pago propuesta';
    const box=el('div',null,{class:'q-payment'});
    const wrap=el('div',null,{class:'q-date'});
    const text=el('input',null,{id:'q-pago',type:'text','aria-label':label,placeholder:'DD/MM/AAAA',required:'',autocomplete:'off',inputmode:'numeric'});
    const picker=el('input',null,{type:'date',tabindex:'-1','aria-hidden':'true'});
    const calendar=buttons('',()=>{
      if(picker.showPicker)picker.showPicker();
      else picker.click();
    });
    calendar.className='q-calendar';
    calendar.title='Abrir calendario de pago';
    calendar.setAttribute('aria-label',calendar.title);
    wrap.append(text,picker,calendar);
    box.append(el('label',label,{for:text.id}),wrap);
    function set(iso){
      picker.value=iso;
      text.value=displayDate(picker.value);
      text.setCustomValidity('');
    }
    picker.onchange=()=>{set(picker.value);text.focus()};
    text.oninput=()=>{
      text.setCustomValidity('');
      const raw=text.value.trim();
      const parts=/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(raw)||/^(\d{2})(\d{2})(\d{4})$/.exec(raw);
      // El control nativo rechaza las fechas inexistentes sin normalizarlas a otro mes.
      picker.value=parts?parts[3]+'-'+pad(parts[2])+'-'+pad(parts[1]):'';
      if(raw&&!picker.value)text.setCustomValidity('Escribe una fecha válida en formato DD/MM/AAAA.');
      if(/^\d{8}$/.test(raw)&&picker.value)text.value=displayDate(picker.value);
    };
    text.onblur=()=>{if(picker.value)text.value=displayDate(picker.value)};
    set(initial);
    return {box,set,read:()=>text.reportValidity()?picker.value:''};
  }
  function periodStep(){
    step('1. Elegir quincena');
    const form=el('div',null,{class:'q-options'});
    const m=el('input',null,{type:'month',id:'q-mes',min:'2000-01',max:'2099-12',required:''});
    m.value=month;
    const part=el('select',null,{name:'quincena'});part.add(new Option('Primera · 1 al 15',1));part.add(new Option('Segunda · 16 al cierre',2));part.value=half;
    const paid=paymentDate(payday||dates().end);
    form.append(field('Mes y año',m),field('Quincena',part),paid.box);
    const info=el('div');
    function update(){
      info.replaceChildren();foot.replaceChildren();
      if(!m.value||!m.validity.valid){info.append(note('Selecciona un mes y año válidos.',true));return}
      const change=month!==m.value||half!==Number(part.value);
      month=m.value;half=Number(part.value);
      const {start,end}=dates();
      if(change)paid.set(end);
      const existing=periods().find(e=>get(e,'inicio')<=end&&get(e,'fin')>=start);
      info.append(el('p','Periodo del '+displayDate(start)+' al '+displayDate(end)));
      if(existing){
        info.append(note('Ya hay una nómina registrada con '+get(existing,'pagos')+' pagos para este periodo. Puedes consultarla sin duplicarla.',true));
        foot.append(el('span','Periodo registrado'),buttons('Consultar nómina',()=>run(async()=>{
          const period=get(existing,'inicio');
          close();navigate('#nomina');await load(period);
        }),true));
        return;
      }
      info.append(note('Se incluirá al personal con relación laboral vigente durante la quincena. Las altas y bajas dentro del periodo se marcarán para revisar los días. Se consideran todos los departamentos, sin aplicar los filtros del directorio.'));
      foot.append(el('span','La preparación no crea pagos ni timbra recibos.'),buttons('Revisar colaboradores',()=>{
        payday=paid.read();
        if(!payday)return;
        if(start!==selectedPeriod){
          rows=[];selectedPeriod=start;
          for(const p of staff.querySelectorAll('colaborador')){
            const hire=get(p,'FechaContratacion'),exit=get(p,'FechaSalida');
            if(hire>end||exit&&exit<start||!exit&&get(p,'activo')==='0')continue;
            const partial=hire>start||!!exit&&exit<=end;
            rows.push({id:get(p,'id'),name:['Nombre','ApellidoPaterno','ApellidoMaterno'].map(k=>get(p,k)).filter(Boolean).join(' '),
              job:lookup('puesto',get(p,'Cargo')),area:lookup('departamento',get(p,'Departamento')),hire,exit,partial,include:true,lines:[]});
          }
        }
        peopleStep();
      },true));
    }
    m.onchange=part.onchange=update;
    body.append(form,info);update();
  }
  function table(headers){
    const box=el('div',null,{class:'grid'}),t=el('table'),head=t.createTHead().insertRow(),list=t.createTBody();
    for(const h of headers){const cell=el('th');if(typeof h==='string')cell.textContent=h;else cell.append(h);head.append(cell)}
    box.append(t);body.append(box);return list;
  }
  const included=()=>rows.filter(r=>r.include);
  function peopleStep(){
    step('2. Revisar colaboradores');
    const {start,end}=dates();
    const options=el('div',null,{class:'q-options'});
    const find=el('input',null,{type:'search',placeholder:'Nombre, número, puesto o departamento','aria-label':'Buscar colaborador'});
    const count=el('b');
    options.append(find,count);
    body.append(el('p',displayDate(start)+' — '+displayDate(end)+' · Pago propuesto '+displayDate(payday)),options);
    const all=el('input',null,{type:'checkbox','aria-label':'Marcar todos los visibles'});
    const list=table([all,'Colaborador','Puesto','Departamento','Vigencia']);
    const next=buttons('Preparar borrador',()=>run(prepare),true);
    const checks=[];
    const refresh=()=>{
      const visible=checks.filter(item=>!item.tr.hidden);
      all.checked=!!visible.length&&visible.every(item=>item.r.include);
      all.indeterminate=!all.checked&&visible.some(item=>item.r.include);
      all.disabled=!visible.length;
      const total=included().length;
      count.textContent=total+' de '+rows.length+' incluidos';next.disabled=!total;
    };
    for(const r of rows){
      const tr=list.insertRow(),check=el('input',null,{type:'checkbox','aria-label':'Incluir número '+r.id});
      check.checked=r.include;
      check.onchange=()=>{r.include=check.checked;refresh()};
      tr.insertCell().append(check);
      tr.insertCell().append(el('b',r.name),el('small','N.º '+r.id));
      tr.insertCell().textContent=r.job||'Sin puesto';tr.insertCell().textContent=r.area||'Sin departamento';
      const text=[r.hire>start?'Alta '+r.hire:'',r.exit&&r.exit<=end?'Baja '+r.exit:''].filter(Boolean).join(' · ');
      tr.insertCell().append(el('span',text||'Periodo completo',{class:text?'tag':''}));
      checks.push({tr,r,check});
    }
    all.onchange=()=>{for(const item of checks)if(!item.tr.hidden)item.r.include=item.check.checked=all.checked;refresh()};
    find.oninput=()=>{const needle=normalize(find.value.trim());for(const item of checks)item.tr.hidden=!normalize(item.tr.innerText||item.tr.textContent).includes(needle);refresh()};
    refresh();
    const refs=periods().filter(p=>get(p,'fin')<start).sort((a,b)=>get(b,'inicio').localeCompare(get(a,'inicio')));
    const ref=el('select');
    ref.add(new Option('Buscar la última sin extraordinarios','auto'));
    ref.add(new Option('Capturar desde cero',''));
    for(const p of refs)ref.add(new Option(get(p,'inicio')+' — '+get(p,'fin'),get(p,'inicio')));
    ref.value=source||'auto';
    const refBox=field('Referencia para el borrador',ref);
    refBox.style.marginBlock='12px';
    body.append(refBox);
    next.onclick=()=>run(()=>prepare(ref.value));
    body.append(note('La búsqueda automática revisa hasta cuatro quincenas anteriores y descarta las que incluyen gratificación, aguinaldo, prima vacacional o percepciones extraordinarias. Los importes serán referencias para revisión. No se trasladan pagos extraordinarios, préstamos ni otras deducciones.'));
    foot.append(el('span','Revisa las vigencias parciales antes de calcular.'),buttons('Periodo',()=>{if(dirty){const old=[...foot.childNodes];foot.replaceChildren(el('span','Cambiar de periodo reinicia los importes.'),buttons('Volver',()=>foot.replaceChildren(...old)),buttons('Reiniciar',()=>{dirty=false;rows=[];selectedPeriod=source='';periodStep()}))}else periodStep()}),next);
  }
  const ordinary=['Sueldo base','Sueldo eventual','Dietas','Compensación','Gratificación','ISR','Seguridad social'];
  async function prepare(choice){
    const current=modal;
    let base=null;
    const candidates=periods().map(e=>get(e,'inicio')).filter(s=>s<dates().start).sort().reverse();
    const oldSource=source;
    source='';
    for(const key of choice==='auto'?candidates.slice(0,4):choice?[choice]:[]){
      const xml=(await api('#nomina',{periodo:key})).documentElement;
      if(!active()||current!==modal)return;
      if(xml.localName!=='nomina'||get(xml,'periodo')!==key)throw Error('Periodo de referencia incorrecto');
      if([...xml.querySelectorAll('percepcion')].some(c=>/aguinaldo|prima vacacional|extraordinaria|gratificaci/i.test(get(c,'concepto')))){
        if(choice!=='auto'){
          body.querySelector('.q-warning')?.remove();
          body.append(note('La referencia incluye conceptos extraordinarios. Elige una quincena ordinaria o captura desde cero.',true));body.scrollTop=body.scrollHeight;return;
        }
        continue;
      }
      source=key;base=xml;break;
    }
    if(oldSource!==source)for(const row of rows)if(!row.manual){row.prepared=false;row.lines=[]}
    if(!active()||!current||current!==modal)return;
    for(const row of included()){
      if(row.prepared)continue;
      row.prepared=true;
      const matches=base?[...base.querySelectorAll('pago')].filter(p=>get(p,'numero')===row.id):[];
      const last=matches[0];
      row.reason=row.partial?'Vigencia parcial':!source?'Captura manual':matches.length!==1?'Sin referencia única':!row.job||!row.area?'Falta asignación':get(last,'puesto')!==row.job?'Cambio de puesto':'';
      if(row.reason)continue;
      const concepts=[...last.querySelectorAll('percepcion,deduccion')];
      row.lines=concepts.filter(c=>ordinary.includes(get(c,'concepto'))).map(c=>({name:get(c,'concepto'),type:c.localName,value:cents(get(c,'importe'))}));
      if(!row.lines.some(c=>c.type==='percepcion')){row.reason='Sin desglose ordinario';row.lines=[]}
      else if(concepts.length>row.lines.length)row.reason='Conceptos omitidos';
    }
    dirty=true;review();
  }
  const totals=list=>list.reduce((a,r)=>{
    for(const c of r.lines)a[c.type]+=c.value;
    return a;
  },{percepcion:0,deduccion:0});
  function review(returnTo){
    step('3. Revisar borrador');
    const {start,end}=dates(),items=included(),sum=totals(items);
    body.append(el('p',displayDate(start)+' — '+displayDate(end)+' · Pago propuesto '+displayDate(payday)+(source?' · Referencia '+source:' · Captura manual')));
    const cards=el('div',null,{class:'q-totals'});
    for(const [title,value] of [['Colaboradores',items.length],['Percepciones',cash(sum.percepcion)],['Deducciones',cash(sum.deduccion)],['Neto provisional',cash(sum.percepcion-sum.deduccion)]]){
      const card=el('div');card.append(el('small',title),el('b',value));cards.append(card);
    }
    body.append(cards,note('Borrador de trabajo. No calcula ISR, seguridad social ni días proporcionales. Revisa los conceptos y las incidencias de cada persona antes de autorizar una nómina.',true));
    const list=table(['Colaborador','Percepciones','Deducciones','Neto provisional','Revisión','']);
    for(const r of items){
      const t=totals([r]),tr=list.insertRow();
      tr.insertCell().append(el('b',r.name),el('small','N.º '+r.id+' · '+r.job));
      for(const amount of [t.percepcion,t.deduccion,t.percepcion-t.deduccion]){
        const c=tr.insertCell();c.className='num';c.textContent=r.lines.length?cash(amount):'—';
      }
      tr.insertCell().textContent=r.manual?'Ajustado · Revisar':r.reason||'Por revisar';
      const concepts=buttons('Conceptos',()=>edit(r));
      tr.insertCell().append(concepts);
      if(r===returnTo)concepts.focus();
    }
    foot.append(el('span',items.filter(r=>!r.lines.length).length+' sin importes · Solo en esta sesión'),buttons('Colaboradores',peopleStep),buttons('Descargar borrador',download,true));
  }
  function edit(row){
    const inputs=[];
    const leave=()=>review(row);
    step('Conceptos de la quincena',()=>{
      if(!inputs.some(({input})=>input.validity.badInput||input.value!==input.defaultValue))return leave();
      confirmDiscard('¿Descartar solo los cambios de este colaborador?','Descartar',leave);
    });
    body.append(el('b','N.º '+row.id+' · '+row.name),el('p',row.job+' · '+row.area));
    if(row.reason)body.append(note(row.reason,true));
    for(const [type,label,names] of [['percepcion','Percepciones',['Sueldo base','Sueldo eventual','Dietas','Compensación','Gratificación','Otras percepciones']],['deduccion','Deducciones',['ISR','Seguridad social','Préstamos','Otras deducciones']]]){
      body.append(el('b',label));
      const grid=el('div',null,{class:'q-line'});
      for(const name of names){
        const input=el('input',null,{type:'number',step:'0.01',max:'999999999',min:'-999999999',placeholder:'0.00'});
        const value=row.lines.filter(c=>c.name===name&&c.type===type).reduce((n,c)=>n+c.value,0);
        if(value)input.defaultValue=(value/100).toFixed(2);
        inputs.push({name,type,input});grid.append(field(name,input));
      }
      body.append(grid);
    }
    const msg=el('span','',{role:'alert'});
    foot.append(msg,buttons('Descartar cambios',leave),buttons('Aplicar al borrador',()=>{
      if(inputs.some(c=>!c.input.reportValidity()))return;
      const lines=inputs.map(({name,type,input})=>({name,type,value:cents(input.value)})).filter(c=>c.value);
      const t=totals([{lines}]);
      if(t.percepcion<t.deduccion){msg.textContent='Revisa el neto negativo.';return}
      row.lines=lines;row.manual=true;dirty=true;leave();
    },true));
  }
  function download(){
    const {start,end}=dates();
    const root=xo.xml.createDocument('<borrador/>').documentElement;
    function attrs(node,obj){for(const [k,v] of Object.entries(obj))node.setAttribute(k,v);return node}
    attrs(root,{inicio:start,fin:end,fechaPago:payday,referencia:source,estado:'Por revisar'});
    for(const r of included()){
      const t=totals([r]),fmt=n=>(n/100).toFixed(2);
      const item=attrs(root.ownerDocument.createElement('colaborador'),{numero:r.id,nombre:r.name,puesto:r.job,departamento:r.area,revision:r.reason,origen:r.manual?'captura':r.lines.length?'referencia':'pendiente'});
      if(r.lines.length)attrs(item,{percepciones:fmt(t.percepcion),deducciones:fmt(t.deduccion),neto:fmt(t.percepcion-t.deduccion)});
      for(const c of r.lines)item.appendChild(attrs(root.ownerDocument.createElement(c.type),{concepto:c.name,importe:fmt(c.value)}));
      root.appendChild(item);
    }
    const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(root)],{type:'application/xml'}));
    const a=el('a',null,{href:url,download:'IMCUFIDEM-borrador-'+start+'.xml'});
    a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
  }
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-quincena]'))run(open);
  });
  return {close};
};
