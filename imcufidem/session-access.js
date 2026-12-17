(()=>{
  'use strict';
  const access=document.getElementById('autofactura-access');
  const original=access.parentNode;
  const dialog=document.createElement('dialog');
  dialog.style.cssText='border:none;padding:0;width:100%;max-width:none;max-height:100dvh;background:#eef3f8';
  dialog.addEventListener('cancel',event=>event.preventDefault());
  const passwordLogin=window.iniciarSesionAutofactura,googleLogin=window.iniciarSesionGoogle;
  let waiting=false, account, initialized=false;
  xo.listener.on('xover-initialized',()=>{
    initialized=true;
    const logo=document.querySelector('body > header > img');
    if(logo)logo.alt=xo.manifest.site?.app||'';
  });
  function open(){
    if(dialog.open)return;
    // Preserve the mounted form while XOver suspends the original request.
    account=initialized?xo.session.user_login:null;
    xo.session.status=undefined;
    document.body.append(dialog);
    dialog.append(access);
    access.hidden=false;
    access.style.removeProperty('visibility');
    dialog.showModal();
  }
  window.renewAccess=()=>{
    open();
    return xo.stores['#login'].render();
  };
  xo.listener.on('Response:failure?status=401',({request})=>{
    if(request.settings.authentication==='#login'&&request.settings.resumable!==false
       &&request.url.origin===xo.URL(xo.manifest.server.login).origin)open();
  });
  async function authenticate(data){
    if(waiting||!dialog.open)return;
    waiting=true;
    access.inert=true;
    try{
      let login;
      await xo.server.login.call(xo.xml.createDocument('<peticion/>'),new URLSearchParams(),
        new Headers({'Content-Type':'application/x-www-form-urlencoded',Accept:'application/json'}),
        (result,response,request)=>{login={request,response,result:response.responseText};return result},
        {body:new URLSearchParams(data).toString(),method:'POST',credentials:'omit',cache:'no-store',redirect:'error'});
      const result=login.result;
      if(!/^[a-f0-9]{64}$/i.test(result?.token||''))throw Error();
      const ttl=Math.min(600,Number(result.expiresIn??600));
      if(!(ttl>0))throw Error();
      const user=String(result.email||'').trim().toLowerCase();
      if(!user||account&&user!==account.toLowerCase()){
        alert('Usa la misma cuenta para continuar. Para cambiar de cuenta, vuelve a abrir la página.');
        return;
      }
      xo.session.user_login=user;
      xo.session.authorization='Bearer '+result.token;
      xo.session.imcufidemExpiresAt=Date.now()+ttl*1000;
      xo.session.status='authorized';
      dialog.close();
      access.hidden=true;
      original.prepend(access);
      dialog.remove();
      window.dispatchEvent(new xo.listener.Event('login',{request:login.request,response:login.response},window));
    }catch{alert('No se pudo iniciar sesión. Revisa tus datos e inténtalo de nuevo.')}
    finally{access.inert=false;waiting=false}
  }
  window.iniciarSesionAutofactura=form=>{
    if(!dialog.open)return passwordLogin?.(form);
    const data={usuario:form.elements.UserName.value.trim().toLowerCase(),clave:form.elements.Password.value};
    form.elements.Password.value='';
    return authenticate(data);
  };
  window.iniciarSesionGoogle=response=>dialog.open?authenticate({credential:response.credential}):googleLogin?.(response);
})();
