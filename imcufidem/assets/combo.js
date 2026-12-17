(() => {
  const enhance=window.enhanceComboSelect;
  window.mountPersonSearch=()=>{
    for(const el of document.querySelectorAll('#recibo-persona,#plaza,select[data-searchable]'))enhance(el);
  };
  const root=document.querySelector('#autofactura-app');
  const sync=new MutationObserver(records=>{
    for(const host of root.querySelectorAll('px-combobox.person-search')){
      if(!host.parentNode.querySelector(':scope > #recibo-persona,:scope > #plaza'))host.remove();
    }
    if(records.some(r=>[...r.addedNodes].some(n=>n.matches?.('#recibo-persona,#plaza')||n.querySelector?.('#recibo-persona,#plaza'))))window.mountPersonSearch();
  });
  sync.observe(root,{subtree:true,childList:true});
  customElements.whenDefined('px-combobox').then(window.mountPersonSearch);
})();