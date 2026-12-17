// El select nativo conserva la clave y el orden aunque Widgets filtre u ofrezca borrar.
(() => {
  const adapters=new WeakMap();
  function enhance(select){
    if(!select.isConnected)return;
    const key=select.id||select.name;
    for(const old of select.parentNode.querySelectorAll(':scope > .person-search')){
      if(old!==adapters.get(select)||old.dataset.for!==key)old.remove();
    }
    if(adapters.get(select)?.isConnected||!customElements.get('px-combobox')||!select.options.length)return;
    const host=document.createElement('px-combobox');
    host.dataset.for=key;
    host.className=select.dataset.comboClass||'person-search';
    host.setAttribute('value',select.value);
    const label=select.getAttribute('aria-label')||(key==='plaza'?'Plaza y servidor público':'Persona y plaza');
    const custom=select.dataset.customPattern?new RegExp('^(?:'+select.dataset.customPattern+')$'):null;
    let input,menu,list,draft;
    function updateDraft(){
      draft=input.value.trim();
      list.querySelector('[data-draft]')?.remove();
      if(!custom.test(draft)||[...select.options].some(o=>o.value===draft))return;
      const option=new Option('Usar '+draft,draft);
      option.dataset.draft='';
      list.add(option);
    }
    function finish(){
      if(draft===undefined)return restore();
      if(custom.test(draft))return choose(draft);
      input.value=draft;
      input.setCustomValidity(select.dataset.customMessage);
      menu.classList.remove('show');
    }
    const ready=new WeakSet();
    function restore(){
      if(!list)return;
      draft=undefined;
      list.querySelector('[data-draft]')?.remove();
      host.value=select.value;
      input.value=select.value?select.selectedOptions[0]?.text||'':'';
      input.placeholder= input.value || select.dataset.placeholder || 'Escribe para buscar';
      input.searchText='';
      list.value=select.value;
      menu.classList.remove('show');
      const toggle=host.querySelector('[part=toggler]');
      toggle?.classList.remove('show');
      toggle?.setAttribute('aria-expanded','false');
      input.setCustomValidity('');
    }
    function choose(value){
      if(!select.isConnected)return;
      if(value==='__clear__')value='';
      if(!value && (select.required || select.id==='recibo-persona'||select.id==='plaza'))return restore();
      if(![...select.options].some(o=>o.value===value)){
        if(!custom?.test(value))return restore();
        select.add(new Option(value,value));
        list.add(new Option(value,value));
      }
      const changed=select.value!==value;
      select.value=value;
      restore();
      if(changed)select.dispatchEvent(new Event('change',{bubbles:true}));
    }
    function setup(){
      const root=host.shadowRoot||host;
      input=root.querySelector('[part=search]');
      list=root.querySelector('[part=select]');
      menu=root.querySelector('[part=dropdown]');
      if(!input||!menu||!list)return;
      if(ready.has(input) && list.options.length){
        select.hidden=true;
        host.hidden=false;
        return;
      }
      ready.add(input);
      list.replaceChildren(...[...select.options].filter(o=>o.value).map(o=>o.cloneNode(true)));
      if(select.dataset.placeholder) {
        if(select.hasAttribute('aria-describedby'))input.setAttribute('aria-describedby',select.getAttribute('aria-describedby'));
        input.addEventListener('blur',()=>{if(!select.value)input.placeholder=select.dataset.placeholder});
      }
      input.removeAttribute('maxlength');
      input.removeAttribute('onfocus');
      input.setAttribute('aria-label',label);
      input.setAttribute('role','combobox');
      input.setAttribute('aria-autocomplete','list');
      list.setAttribute('aria-label','Opciones de '+label);
      select.hidden=true;
      host.hidden=false;
      restore();
      input.addEventListener('focus',()=>input.select());
      input.addEventListener('input',()=>{
        input.setCustomValidity('');
        if(custom)updateDraft();
        list.selectedIndex=-1;
      });
      input.addEventListener('keydown',e=>{
        if(e.key==='Escape'&&(menu.classList.contains('show')||draft!==undefined)){
          e.stopImmediatePropagation();e.preventDefault();restore();return;
        }
        if(!['Enter','Tab'].includes(e.key))return;
        if(draft!==undefined&&custom.test(draft)){
          e.stopImmediatePropagation();
          if(e.key==='Enter')e.preventDefault();
          return choose(draft);
        }
        if(!menu.classList.contains('show'))return;
        e.stopImmediatePropagation();
        const visible=[...list.options].filter(o=>!o.disabled&&!o.classList.contains('hidden')&&!o.classList.contains('clear-option'));
        const item=visible.find(o=>o.selected||o.classList.contains('active'))||visible[0];
        if(e.key==='Enter')e.preventDefault();
        if(custom&&draft!==undefined&&(!item||!draft||(/^\d+$/.test(draft)&&!item.selected&&!item.classList.contains('active')))){
          e.preventDefault();finish();input.reportValidity();return;
        }
        if(item)choose(item.value);
        else if(!input.value)choose('');
        else {e.preventDefault();input.setCustomValidity('Elige una opción de la lista.');input.reportValidity()}
      },true);
      list.addEventListener('change',()=>choose(list.value),true);
      list.addEventListener('click',e=>{if(e.target.tagName==='OPTION')choose(e.target.value)});
      host.addEventListener('focusout',e=>{if(!host.contains(e.relatedTarget))queueMicrotask(()=>{if(!host.contains(document.activeElement))finish()})});
      select.addEventListener('change',restore);
      select.addEventListener('invalid',e=>{e.preventDefault();input.setCustomValidity('Selecciona '+label);input.reportValidity()});
    }
    adapters.set(select,host);
    const observer=new MutationObserver(setup);
    observer.observe(host,{childList:true,subtree:true});
    host.hidden=true;
    if(!host.isConnected)select.after(host);
    setup();
  }
  window.enhanceComboSelect=enhance;
})();
