(() => {
  let observer;
  window.mountOrgChart = function(){
    observer?.disconnect();
    const box=document.querySelector('.org-viewport');
    if(!box) return;
    const stage=box.querySelector('.org-stage'),chart=stage.firstElementChild;
    const controls=box.previousElementSibling;
    let scale=1, fitting=true, start, moved=false;
    function zoom(next,x=box.clientWidth/2,y=box.clientHeight/2){
      const w=chart.offsetWidth,h=chart.offsetHeight;
      if(!w||!h||!box.clientWidth) return;
      const rx=(x+box.getBoundingClientRect().left-stage.getBoundingClientRect().left)/scale;
      const ry=Math.min(h,(box.scrollTop+y)/scale);
      fitting=next==='fit';
      scale=fitting?Math.min(1,(box.clientWidth-2)/w,(box.clientHeight-2)/h):Math.max(.15,Math.min(3,next));
      stage.style.width=Math.ceil(w*scale)+'px';
      stage.style.height=Math.ceil(h*scale)+'px';
      chart.style.transform='scale('+scale+')';
      controls.querySelector('[data-zoom=reset]').textContent=Math.round(scale*100)+'%';
      box.scrollLeft=fitting?0:rx*scale-x;
      box.scrollTop=fitting||box.scrollTop===0&&y===box.clientHeight/2?0:ry*scale-y;
    }
    controls.onclick=e=>{
      const cmd=e.target.dataset.zoom;
      if(cmd) zoom(cmd==='fit'?'fit':cmd==='reset'?1:scale*(cmd==='in'?1.25:.8));
    };
    box.onwheel=e=>{
      if(!e.ctrlKey&&!e.metaKey)return;
      e.preventDefault();
      const r=box.getBoundingClientRect();
      zoom(scale*(e.deltaY<0?1.15:1/1.15),e.clientX-r.left,e.clientY-r.top);
    };
    box.ondblclick=e=>{if(!e.target.closest('button')) zoom(scale*1.25)};
    box.onpointerdown=e=>{
      moved=false;
      if(e.button||e.pointerType==='touch')return;
      start={x:e.clientX,y:e.clientY,left:box.scrollLeft,top:box.scrollTop};
    };
    box.onpointermove=e=>{
      if(!start||!e.buttons)return;
      const dx=start.x-e.clientX,dy=start.y-e.clientY;
      if(!moved&&Math.hypot(dx,dy)<5)return;
      moved=true;box.setPointerCapture(e.pointerId);box.classList.add('dragging');
      box.scrollLeft=start.left+dx;box.scrollTop=start.top+dy;
    };
    box.onpointerup=box.onpointercancel=()=>{start=null;box.classList.remove('dragging')};
    box.onclick=e=>{if(moved&&e.detail){e.stopPropagation();moved=false}};
    observer=new ResizeObserver(()=>{if(fitting)zoom('fit')});
    observer.observe(box);
    zoom('fit');
  };
})();
