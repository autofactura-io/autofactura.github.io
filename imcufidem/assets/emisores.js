// La plantilla de /imcufidem/registro/ se alimenta del catálogo autorizado por la API.
window.createIssuers=function({api,run,active}){
  const store=()=>xo.stores['#emisores'];
  const current=()=>store().document?.documentElement;
  let pending;
  const {verify}=window.createRegistroAutofactura({
    current,active,run,
    save:(body,registro)=>api(registro?'registrarEmisor':'guardarEmisor',{},body,'application/xml; charset=utf-8'),
    async refresh(doc){
      pending=doc;
      await show();
      const status=document.getElementById('em-aviso');
      if(status){status.textContent='Solicitud enviada para revisión.';status.scrollIntoView({block:'nearest'})}
    }
  });
  async function load(){
    const result=verify(await api('#emisores',{}));
    if(active())pending=result;
  }
  async function show(){
    if(!active()||!pending)return;
    store().document=pending;
    pending=null;
    store().isActive=true;
    await store().render();
  }
  function reset(){pending=null;store().clear()}
  return {load,show,reset};
};