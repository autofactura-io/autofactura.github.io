window.createJornadas=function({api,run,active,payroll,notify}){

const rates=new Map();
const {importe,calculate,summarize,period,monday,iso,date,hm,jornada}=window.calculoJornada;
const $=s=>document.querySelector(s);
const attrs=n=>Object.fromEntries([...n.attributes].map(a=>[a.name,a.value]));
const node=(tag,text,props={})=>Object.assign(document.createElement(tag),{textContent:text??''},props);
const fmt=s=>s.split('-').reverse().join('/');
const clock=m=>m?(m.fecha?fmt(m.fecha).slice(0,5)+' ':'')+m.hora.slice(0,5):'—';
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Mexico_City'}).format(new Date());
const names={diario:'Jornadas',incidencias:'Incidencias',resumen:'Resumen por persona',extras:'Horas extra'};
const modes={sede:'En sede',campo:'En campo',remoto:'Remoto'};
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
let data=[],range,xml,mode='diario',filter='',status='',employee='',report=[],generation=0,notice='';
function close(){$('#jrevision')?.remove()}
function reset(){
  generation++;rates.clear();close();data=[];range=xml=null;mode='diario';employee=filter=status=notice='';report=[];
  xo.stores['#jornadas'].clear();
}
function payrollPeriod(p=payroll()){
  const start=p.getAttribute('periodo');
  const end=[...p.querySelectorAll('periodo')].find(n=>n.getAttribute('inicio')===start)?.getAttribute('fin');
  return end?[start,end]:period(start);
}
function prepare(id){
  const next=id!=null?payrollPeriod():period(today());
  if(range?.join()!==next.join())rates.clear();
  range=next;
  employee=id||'';filter=status='';mode='diario';
}
async function query([from,to]){
  const start=monday(from);
  if(date(to)<date(from)||date(to)-date(from)>30*86400000)throw Error('Rango inválido');
  const result=await api('#jornadas',{desde:start,hasta:to});
  if(result?.documentElement?.localName!=='jornadas')throw Error('Respuesta de asistencia inválida');
  const rows=[...result.documentElement.children].filter(n=>n.localName==='jornada').map(n=>({
    ...attrs(n),marcas:[...n.children].filter(m=>m.localName==='marca').map(attrs)
  }));
  return calculate(rows,from,to);
}
async function load(next=range||period(today())){
  const current=++generation;
  const rows=await query(next);
  if(current!==generation||!active())return;
  if(!range||next.join()!==range.join())rates.clear();
  range=next;data=rows;notice='';
  xml=xo.xml.createDocument('<jornadas/>');
  xml.documentElement.setAttribute('desde',range[0]);
  xml.documentElement.setAttribute('hasta',range[1]);
}
async function show(){
  if(!active()||!xml)return;
  const store=xo.stores['#jornadas'];
  store.document=xml;store.isActive=true;
  await store.render();
  if(!$('#jornadas'))return;
  $('#jbuscar').value=filter;$('#jestado').value=status;
  paint();
}
async function reload(next,message=''){
  try{await load(next)}
  catch(e){
    if([401,403].includes(Number(e.status||e.response?.status)))throw e;
    notify(message+' No se pudo actualizar la asistencia. Se conserva la última consulta.');return;
  }
  if(!active()||!$('#jornadas'))return;
  const form=$('#jrango');form.elements.desde.value=range[0];form.elements.hasta.value=range[1];
  notice=message;paint();
}
function paint(){
  const root=$('#jornadas');
  if(!root)return;
  const rows=data.filter(r=>(!employee||employee===r.empleado)&&(!status||status===r.status)&&
    norm([r.empleado,r.nombre,r.lugar,modes[r.modalidad]].join(' ')).includes(norm(filter))&&(mode!=='incidencias'||r.issues.length||r.motivo)&&
    (mode!=='extras'||r.extra||r.surplus));
  const groups=summarize(rows);
  const metrics=$('#jtotales');metrics.replaceChildren();
  const total=k=>groups.reduce((a,r)=>a+r[k],0);
  for(const [label,value] of [['Personas',groups.length],['Pendientes',total('pending')],['Tiempo efectivo',total('days')?hm(total('net')):'—'],['Extra reconocida',hm(total('extra'))],['Dobles / triples',hm(total('double'))+' / '+hm(total('triple'))]]){
    const card=node('div',label);card.append(node('b',value));metrics.append(card);
  }
  for(const b of root.querySelectorAll('nav button'))b.setAttribute('aria-pressed',b.dataset.j===mode);
  $('#jmensaje').textContent=[notice,employee?'Colaborador n.º '+employee+' · Usa Limpiar para ver a todos.':'',rows.length?'':data.length?'Sin coincidencias.':'Sin jornadas registradas en el periodo.'].filter(Boolean).join(' ');
  $('#jcaption').textContent=names[mode]+' · '+fmt(range[0])+' – '+fmt(range[1])+' · '+rows.length+' jornadas';
  const detail=mode==='diario'||mode==='incidencias';
  const header=detail?['Fecha','N.º','Colaborador','Modalidad','Lugar','Turno','Entrada','Salida','Pausa','Efectivo','Adicional','Reconocido','Estado','Incidencias']:
    mode==='resumen'?['N.º','Colaborador','Días calculados','Pendientes','Efectivo','Entrada tardía','Extra reconocida','Dobles','Triples']:
    ['N.º','Colaborador','Días dobles','Horas dobles','Días triples','Horas triples','Total extra','Hora ordinaria MXN','Dobles MXN','Triples MXN','Estimado MXN','Control'];
  const head=node('tr');for(const h of [...header,'Detalle'])head.append(node('th',h,{scope:'col'}));
  head.lastChild.className='jaccion';root.querySelector('thead').replaceChildren(head);
  const body=root.querySelector('tbody');body.replaceChildren();
  report=[detail?[...header,'Eventos','Tratamiento de pausa','Motivo','Revisor','Fecha de revisión']:header];
  for(const r of detail?rows:groups){
    const values=detail?[fmt(r.fecha),r.empleado,r.nombre,modes[r.modalidad]||'Sin definir',r.lugar||'—',r.descanso==='1'?'Descanso':r.entrada&&r.salida?r.entrada.slice(0,5)+' – '+r.salida.slice(0,5):'—',clock(r.first),clock(r.last),hm(r.breakMin),hm(r.net),hm(r.surplus),r.status==='Revisada'?hm(r.extra):'—',r.status,r.issues.join(' · ')||'—']:
      mode==='resumen'?[r.empleado,r.nombre,r.days,r.pending,r.days?hm(r.net):'—',hm(r.late),hm(r.extra),hm(r.double),hm(r.triple)]:
      [r.empleado,r.nombre,r.d2.size,hm(r.double),r.d3.size,hm(r.triple),hm(r.extra),rates.get(r.empleado)||'',...(importe(r,rates.get(r.empleado))||['—','—','—']),!r.extra?'Sin reconocer':r.open?'Semana pendiente':r.double%60||r.triple%60?'Revisar fracción':'Preliminar'];
    report.push(detail?[...values,r.marks.map(m=>[m.fecha,m.hora,m.tipo,m.origen,m.id].join(' ')).join(' | '),r.pausa,r.motivo,r.revisor,r.fechaRevision]:values);
    const tr=node('tr');
    for(const [idx,v] of values.entries()){
      const cell=node('td',v);
      if(header[idx]==='Estado')cell.dataset.estado=v;
      if(header[idx]==='Incidencias')cell.className='wrap';
      tr.append(cell);
    }
    if(mode==='extras'&&r.extra){
      const rate=node('input','',{type:'number',min:'0.01',max:'9999999.99',step:'0.01',placeholder:'Tarifa',value:values[7]});
      rate.style.width='8rem';
      rate.setAttribute('aria-label','Tarifa por hora de '+r.nombre);
      rate.oninput=()=>{
        const totals=importe(r,rate.value);
        if(totals)rates.set(r.empleado,rate.value);else rates.delete(r.empleado);
        values[7]=rates.get(r.empleado)||'';
        for(let i=0;i<3;i++)tr.cells[i+8].textContent=values[i+8]=totals?.[i]??'—';
      };
      tr.cells[7].replaceChildren(rate);
    }
    const btn=node('button',detail?'Revisar':'Ver días',{type:'button'});
    btn.onclick=()=>{if(detail)return review(r);employee=r.empleado;mode='diario';paint()};
    const td=node('td','',{className:'jaccion'});td.append(btn);tr.append(td);body.append(tr);
  }
  root.querySelector('[data-j=csv]').disabled=!rows.length;
  $('#jnota').textContent=(mode==='extras'?'Captura la tarifa ordinaria por persona para estimar el importe bruto en MXN. Solo se usa en esta consulta y en el reporte. ':'')+'Duraciones en horas y minutos. Los totales incluyen solo los días calculables del filtro. El tiempo adicional requiere revisión. Las horas dobles y triples son una estimación sobre minutos reconocidos por semana de lunes a domingo, antes de filtrar. Las semanas con incidencias abiertas son provisionales. No se modifican pagos.';
}
function download(){
  const csv=report.map(row=>row.map(v=>{
    const s=String(v??'');
    return '"'+(/^\s*[=+@\-\t\r]/.test(s)?"'":'')+s.replaceAll('"','""')+'"';
  }).join(',')).join('\r\n');
  const url=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
  const a=node('a','',{href:url,download:'IMCUFIDEM-'+mode+'-'+range.join('_')+'.csv'});
  a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
}
function review(r){
  close();
  const d=node('dialog','',{id:'jrevision'}),form=node('form');
  d.setAttribute('aria-labelledby','jtitulo');
  d.append(node('h2',fmt(r.fecha)+' · '+r.nombre,{id:'jtitulo'}),node('p',[r.lugar,r.entrada&&r.entrada+' – '+r.salida,r.issues.join(' · ')].filter(Boolean).join(' · ')));
  const table=node('table');
  for(const m of r.marks){
    const tr=node('tr');
    for(const v of [fmt(m.fecha),m.hora,m.tipo,m.origen,m.revision==='1'?'Revisar':''])tr.append(node('td',v));
    table.append(tr);
  }
  d.append(r.marks.length?table:node('p','Sin marcas de asistencia.'));
  if(r.motivo)d.append(node('p',[r.revisor,r.fechaRevision,r.motivo].filter(Boolean).join(' · ')));
  const line=node('div','',{className:'jt'});
  function select(label,options,value){
    const field=node('select','',{required:true});
    for(const [k,v] of Object.entries(options))field.add(new Option(v,k));
    field.value=value||'';
    const l=node('label',label);l.append(field);line.append(l);return field;
  }
  const modality=select('Modalidad',{'':'Selecciona',...modes},r.modalidad);
  const rule=select('Descanso',{'':'Selecciona',efectiva:'Cuenta como trabajo',libre:'Libre, se descuenta'},r.pausa);
  const estimate=node('p');
  const minutes=node('input','',{type:'number',min:'0',max:'1440',step:'1',required:true,value:r.minutosExtra??''});
  const reason=node('textarea','',{required:true,maxLength:240,rows:2,placeholder:'Justificación y referencia de la autorización'});
  const ml=node('label','Minutos extra reconocidos (0 si no procede)'),rl=node('label','Motivo de la revisión');
  ml.append(minutes);rl.append(reason);
  const actions=node('div','',{className:'jt'}),cancel=node('button','Cerrar',{type:'button'}),pending=node('button','Dejar pendiente',{type:'submit',value:'pendiente'}),save=node('button','Guardar revisión',{type:'submit',value:'revisada',className:'primary'});
  const error=node('span');error.setAttribute('role','alert');
  cancel.onclick=close;
  function recalc(){
    const v=jornada({...r,pausa:rule.value});
    estimate.textContent='Presencia '+hm(v.presence)+' · Efectivo '+hm(v.net)+' · Programado '+hm(v.expected)+' · Adicional '+hm(v.surplus);
    save.disabled=!r.version;
    pending.disabled=!r.version;
  }
  rule.onchange=recalc;recalc();
  actions.append(cancel,pending,save);form.append(line,estimate,ml,rl,node('small','Esta revisión se guarda en la bitácora. No altera las marcas ni genera pagos.'),error,actions);
  d.append(form);$('#app').append(d);d.showModal();
  d.oncancel=e=>{e.preventDefault();if(!form.inert)close()};
  form.onsubmit=e=>{
    e.preventDefault();
    const state=e.submitter?.value||'pendiente';
    const v=jornada({...r,pausa:rule.value});
    if(!reason.value.trim()){error.textContent='Indica el motivo.';return}
    if(state==='revisada'&&+minutes.value>0&&(v.net==null||+minutes.value>v.net)){
      error.textContent='Revisa las marcas y el tiempo efectivo antes de reconocer horas.';return;
    }
    const doc=xo.xml.createDocument('<revision/>');
    for(const [k,val] of Object.entries({empleado:r.empleado,fecha:r.fecha,version:r.version,estado:state,modalidad:modality.value,pausa:rule.value,minutosExtra:state==='pendiente'?0:Number(minutes.value),motivo:reason.value.trim()}))doc.documentElement.setAttribute(k,val);
    run(async()=>{
      form.inert=true;
      try{
        const updated=await api('guardarJornada',{},new XMLSerializer().serializeToString(doc.documentElement),'application/xml; charset=utf-8');
        if(updated?.documentElement?.localName!=='jornadas')throw Error('Respuesta inesperada');
      }catch(err){
        const code=Number(err.status||err.response?.status);
        if([401,403].includes(code))throw err;
        error.textContent=code===409?'Cambió la jornada. Cierra y vuelve a consultar antes de guardar.':'No se pudo confirmar la revisión. Actualiza la consulta antes de reintentar.';
        return;
      }finally{form.inert=false}
      if(!active())return;
      close();await reload(range,'Revisión guardada.');
    });
  };
}
document.addEventListener('submit',e=>{
  if(e.target.id!=='jrango')return;
  e.preventDefault();
  const {desde,hasta}=e.target.elements;
  const span=date(hasta.value)-date(desde.value);
  if(span<0||span>30*86400000)return notify('Selecciona de 1 a 31 días consecutivos.');
  run(()=>reload([desde.value,hasta.value]));
});
document.addEventListener('click',e=>{
  const b=e.target.closest('#jornadas [data-j]');
  if(!b)return;
  const key=b.dataset.j;
  if((key==='csv'||key==='imprimir')&&$('#jornadas td input:invalid'))return $('#jornadas td input:invalid').reportValidity();
  if(key==='csv')return download();
  if(key==='imprimir')return window.print();
  if(key==='actual')return run(()=>reload(period(today())));
  if(key==='periodo')return run(async()=>reload(payrollPeriod(payroll()||(await api('#nomina',{})).documentElement)));
  if(key==='limpiar'){employee=status=filter='';$('#jbuscar').value=$('#jestado').value=''}
  if(Object.hasOwn(names,key))mode=key;
  paint();
});
document.addEventListener('input',e=>{if(e.target.id==='jbuscar'){filter=e.target.value;paint()}});
document.addEventListener('change',e=>{if(e.target.id==='jestado'){status=e.target.value;paint()}});
async function annotate(){
  const root=payroll(),table=$('#todos')?.closest('table');
  if(!table||!root)return;
  const cells=[...table.querySelectorAll('[data-jpersona]')];
  if(!cells.length)return;
  try{
    const rows=await query(payrollPeriod());
    if(!active()||!table.isConnected||root!==payroll())return;
    const summary=new Map(summarize(rows).map(r=>[r.empleado,r]));
    for(const cell of cells){
      const s=summary.get(cell.dataset.jpersona);
      cell.textContent=!s?'Sin registros':s.pending?s.pending+(s.pending===1?' pendiente':' pendientes'):s.days+(s.days===1?' día':' días');
      if(s?.extra)cell.textContent+=' · '+hm(s.extra)+' extra';
    }
  }catch{
    for(const cell of cells)cell.textContent='Consultar';
  }
}
return {load,show,reset,close,prepare,annotate};
};
