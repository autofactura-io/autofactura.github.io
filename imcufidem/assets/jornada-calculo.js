// Fechas civiles de la sede, independientes de la zona del navegador.
(function(global){
'use strict';
const day=86400000;
function iso(ms){const d=new Date(ms);return [d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate()].map(n=>String(n).padStart(2,'0')).join('-')}
function date(s){
  const t=Date.parse(s+'T00:00:00Z');
  if(!Number.isFinite(t)||iso(t)!==s)throw Error('Fecha inválida');
  return t;
}
function monday(s){const t=date(s);return iso(t-((new Date(t).getUTCDay()+6)%7)*day)}
function period(s){
  const start=s.slice(0,8);
  return s.slice(-2)<='15'?[start+'01',start+'15']:[start+'16',iso(Date.UTC(+s.slice(0,4),+s.slice(5,7),0))];
}
function hm(m){return m==null?'—':Math.floor(m/60)+':'+String(m%60).padStart(2,'0')}
function seconds(s){
  if(!/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?$/.test(s||''))return NaN;
  const [h,m,t=0]=s.split(':').map(Number);
  return h*3600+m*60+t;
}
function jornada(r){
  const issues=[], marks=[],ids=new Map();
  const base=date(r.fecha);
  let corrupt=false;
  for(const a of r.marcas){
    if(a.tipo==='posicion')continue;
    const key=a.id && (a.origen||'')+'/'+a.id;
    const time=(date(a.fecha)-base)/1000+seconds(a.hora);
    if(!Number.isFinite(time)){corrupt=true;continue}
    if(key&&ids.has(key)){
      const other=ids.get(key);
      if(other.tipo!==a.tipo||other.time!==time)corrupt=true;
      continue;
    }
    const mark={...a,time};
    if(key)ids.set(key,mark);
    marks.push(mark);
  }
  marks.sort((a,b)=>a.time-b.time);
  const first=marks[0],last=marks.at(-1);
  const start=seconds(r.entrada),end=seconds(r.salida);
  const scheduled=r.descanso!=='1'&&Number.isFinite(start+end)&&start!==end;
  const shift=scheduled?((end-start+86400)%86400)/60:null;
  let pause=0;
  if(r.descanso==='1'&&marks.length)issues.push('Trabajo en descanso');
  if(!scheduled&&r.descanso!=='1')issues.push('Sin turno');
  if(marks.some(m=>m.revision==='1'))issues.push('Marca por verificar');
  if(r.estado==='pendiente'&&r.motivo)issues.push('Revisión abierta');
  if(!marks.length&&r.descanso!=='1')issues.push('Sin marcas');
  if(marks.length){
    if(first.tipo!=='entrada'||last.tipo!=='salida'||last.time<=first.time||last.time-first.time>86400)corrupt=true;
    for(let i=1;i<marks.length-1;i+=2){
      const a=marks[i],b=marks[i+1];
      if(a.tipo!=='comida'||b.tipo!=='regreso'||b.time<=a.time)corrupt=true;
      else pause+=b.time-a.time;
    }
  }
  if(corrupt)issues.push('Secuencia incompleta o inconsistente');
  const present=marks.length&&!corrupt?last.time-first.time:null;
  if(present!=null&&r.registrarComida==='1'&&!pause)issues.push('Falta registrar pausa');
  if(present!=null&&scheduled&&pause<Number(r.comida||0)*60)issues.push('Pausa menor a la programada');
  const rule=['efectiva','libre'].includes(r.pausa);
  if(present!=null&&(pause||Number(r.comida))&&!rule)issues.push('Definir descanso');
  const late=scheduled&&first?.tipo==='entrada'?Math.max(0,Math.floor((first.time-start)/60)):null;
  if(late>Number(r.toleranciaEntrada||0))issues.push('Entrada posterior al horario');
  if(scheduled&&last?.tipo==='salida'&&last.time<start+shift*60-Number(r.toleranciaSalida||0)*60)issues.push('Salida anticipada');
  const net=present==null||(!rule&&pause)||(!pause&&r.registrarComida==='1')?null:Math.floor((present-(r.pausa==='libre'?pause:0))/60);
  const expected=scheduled&&(!Number(r.comida)||rule)?shift-(r.pausa==='libre'?Number(r.comida||0):0):null;
  const surplus=net!=null&&expected>0?Math.max(0,net-expected):null;
  if(surplus)issues.push('Tiempo adicional');
  const reviewed=r.estado==='revisada'&&Number.isInteger(+r.minutosExtra)&&+r.minutosExtra>=0;
  const extra=reviewed?+r.minutosExtra:0;
  if(Math.max(extra,surplus||0)>180)issues.push('Más de 3 h adicionales');
  if(r.descanso==='1'&&!marks.length&&!corrupt&&!reviewed&&r.estado!=='pendiente')return {...r,marks,issues,status:'Descanso',extra:0};
  return {...r,marks,issues,late,expected,net,surplus,extra,first:first?.tipo==='entrada'?first:null,last:last?.tipo==='salida'?last:null,
    presence:present==null?null:Math.floor(present/60),breakMin:present==null?null:Math.floor(pause/60),
    status:reviewed?'Revisada':issues.length||r.estado==='pendiente'?'Pendiente':'Completa'};
}
function calculate(rows,desde,hasta){
  const weeks=new Map();
  const days=rows.map(jornada).sort((a,b)=>a.fecha.localeCompare(b.fecha)||a.empleado.localeCompare(b.empleado));
  for(const r of days){
    const k=r.empleado+'|'+monday(r.fecha);
    if(!weeks.has(k))weeks.set(k,{minutes:0,streak:0,last:null,open:false});
    const w=weeks.get(k);
    r.double=Math.min(r.extra,Math.max(0,540-w.minutes));
    r.triple=r.extra-r.double;
    w.minutes+=r.extra;
    if(r.status==='Pendiente'||r.estado==='pendiente')w.open=true;
    if(r.extra){
      if(w.last!==r.fecha)w.streak=w.last&&date(r.fecha)-date(w.last)===day?w.streak+1:1;
      w.last=r.fecha;
      if(w.streak>3)r.issues.push('Más de 3 días consecutivos');
      if(r.triple)r.issues.push('Excede 9 h semanales');
      if(r.extra%60)r.issues.push('Fracción de hora');
    }
    r.week=w;
  }
  return days.filter(r=>r.fecha>=desde&&r.fecha<=hasta);
}
function summarize(days){
  const groups=new Map();
  for(const r of days){
    if(!groups.has(r.empleado))groups.set(r.empleado,{empleado:r.empleado,nombre:r.nombre,days:0,pending:0,net:0,extra:0,double:0,triple:0,late:0,open:false,d2:new Set(),d3:new Set()});
    const s=groups.get(r.empleado);
    if(r.net!=null)s.days++;
    if(r.status==='Pendiente')s.pending++;
    for(const key of ['net','extra','double','triple','late'])s[key]+=r[key]||0;
    if(r.double)s.d2.add(r.fecha);
    if(r.triple)s.d3.add(r.fecha);
    if(r.week.open)s.open=true;
  }
  return [...groups.values()];
}
// Centavos por hora. Redondeo por tipo al cierre del periodo consultado.
function importe(group,rate){
  if(!/^\d{1,7}(?:\.\d{1,2})?$/.test(String(rate))||+rate<=0)return null;
  const cents=Math.round(Number(rate)*100);
  const doble=Math.round(group.double*2*cents/60),triple=Math.round(group.triple*3*cents/60);
  return [doble,triple,doble+triple].map(n=>(n/100).toFixed(2));
}
global.calculoJornada={importe,jornada,calculate,summarize,hm,period,monday,date,iso};
})(typeof window==='undefined'?module.exports:window);
