// Adaptador del editor compartido. El mapa y las herramientas viven dentro del iframe.
const css=document.createElement('link');
css.rel='stylesheet';css.href=new URL('./leaflet/leaflet.css',import.meta.url);
document.head.append(css);
await import('./leaflet/leaflet.js');
window.createLeafletBackend=L=>{
  class LatLng {
    constructor(lat,lng){this.y=lat;this.x=lng}
    lat(){return this.y}
    lng(){return this.x}
    equals(other){return this.y===other?.lat()&&this.x===other?.lng()}
    toJSON(){return {lat:this.y,lng:this.x}}
  }
  const raw=p=>p instanceof LatLng?p.toJSON():p;
  const point=p=>p instanceof LatLng?p:new LatLng(p.lat,p.lng);
  const rad=Math.PI/180;
  const spherical={
    computeDistanceBetween:(a,b)=>L.latLng(raw(a)).distanceTo(raw(b)),
    computeHeading(a,b){
      const u=a.lat()*rad,v=b.lat()*rad,x=(b.lng()-a.lng())*rad;
      return Math.atan2(Math.sin(x)*Math.cos(v),Math.cos(u)*Math.sin(v)-Math.sin(u)*Math.cos(v)*Math.cos(x))/rad;
    },
    computeArea(path){
      const pts=path.getArray?.()||path;
      return Math.abs(pts.reduce((s,p,i)=>{
        const q=pts[(i+1)%pts.length];
        return s+(q.lng()-p.lng())*rad*(Math.sin(p.lat()*rad)+Math.sin(q.lat()*rad));
      },0))*6371000**2/2;
    }
  };
  class Events {
    listeners=new L.Evented();
    addListener(name,fn){
      this.listeners.on(name,fn,this);
      return {remove:()=>this.listeners.off(name,fn,this)};
    }
    emit(name,data){this.listeners.fire(name,data)}
    bind(layer,types,extra={}){
      for(const name of types.split(' '))layer.on(name,e=>{
        this.emit(name,{domEvent:e.originalEvent,latLng:e.latlng&&point(e.latlng),
          stop:()=>e.originalEvent&&L.DomEvent.stop(e.originalEvent),...extra});
      });
    }
  }
  class Bounds extends L.LatLngBounds {
    extend(p){super.extend(raw(p));return this}
    isEmpty(){return !this.isValid()}
  }
  class TileMap extends Events {
    constructor(el,opts){
      super();
      el.style.isolation='isolate';
      const m=this.m=L.map(el,{zoomControl:false,doubleClickZoom:false,maxZoom:21,minZoom:2});
      this.moveCamera(opts);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
        maxNativeZoom:19,maxZoom:21,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      }).addTo(m);
      this.bind(m,'click contextmenu');
      m.on('moveend',()=>this.emit('idle'));
      new ResizeObserver(()=>m.invalidateSize({pan:false})).observe(el);
    }
    moveCamera({center,zoom}){this.m.setView(raw(center||this.getCenter()),zoom??this.getZoom(),{animate:false})}
    getDiv(){return this.m.getContainer()}
    getCenter(){return point(this.m.getCenter())}
    getZoom(){return this.m.getZoom()}
    setZoom(zoom){this.moveCamera({zoom})}
    setCenter(center){this.moveCamera({center})}
    setOptions(o){this.getDiv().style.cursor=o.draggableCursor||''}
    fitBounds(b,{left=0,top=0,right=0,bottom=0}={}){
      this.m.fitBounds(b,{paddingTopLeft:[left,top],paddingBottomRight:[right,bottom],animate:false});
    }
    getProjection(){return {fromLatLngToPoint:p=>this.m.project(raw(p),0),fromPointToLatLng:p=>point(this.m.unproject(p,0))}}
  }
  class Path extends Events {
    constructor(points,update){super();this.points=points.map(point);this.update=update}
    getLength(){return this.points.length}
    getArray(){return this.points}
    getAt(i){return this.points[i]}
    forEach(fn){this.points.forEach(fn)}
    change(name,i){this.update();this.emit(name,{index:i})}
    setAt(i,p){this.points[i]=point(p);this.change('set_at',i)}
    push(p){this.points.push(point(p));this.change('insert_at',this.points.length-1)}
    removeAt(i){const [old]=this.points.splice(i,1);this.change('remove_at',i);return old}
  }
  const icon=(size,color)=>L.divIcon({className:'',iconSize:[size,size],
    html:'<div style="width:100%;height:100%;border:2px solid #164d80;border-radius:50%;background:'+color+'"></div>'});
  class Marker extends Events {
    static MAX_ZINDEX=1000;
    constructor(o){
      super();
      this.layer=L.marker(raw(o.position),{icon:icon(16,'#37ccdc'),interactive:o.clickable!==false,draggable:!!o.draggable});
      this.bind(this.layer,'click contextmenu dragend');
      this.layer.on('move',()=>this.emit('position_changed'));
      this.setMap(o.map);
    }
    setMap(map){this.map=map;this.layer.remove();if(map)this.layer.addTo(map.m)}
    getMap(){return this.map}
    setIcon(url){this.layer.setIcon(url?L.icon({iconUrl:url,iconSize:[24,32]}):icon(16,'#37ccdc'))}
    getPosition(){return point(this.layer.getLatLng())}
    setPosition(p){this.layer.setLatLng(raw(p))}
    setDraggable(on){this.layer.dragging?.[on?'enable':'disable']()}
    setLabel(label){
      this.layer.unbindTooltip();
      if(label){const span=document.createElement('span');span.textContent=label.text;this.layer.bindTooltip(span,{permanent:true})}
    }
  }
  class Polygon extends Events {
    constructor(o){
      super();
      this.handles=L.layerGroup();
      this.layer=L.polygon([],{bubblingMouseEvents:false});
      this.bind(this.layer,'click contextmenu dblclick mouseover mouseout');
      this.layer.on('mousedown',e=>this.startMove(e));
      this.setPath(o.paths);
      this.setOptions(o);
      this.setMap(o.map);
    }
    setPath(path){this.path=new Path(Array.isArray(path[0])?path[0]:path,()=>this.draw());this.draw()}
    getPath(){return this.path}
    getPaths(){return {getArray:()=>[this.path],forEach:fn=>fn(this.path,0)}}
    setMap(map){
      this.map=map;this.layer.remove();this.handles.remove();
      if(map){this.layer.addTo(map.m);this.handles.addTo(map.m)}
      this.draw();
    }
    getMap(){return this.map}
    getEditable(){return !!this.editable}
    setDraggable(on){this.draggable=on}
    setEditable(on){this.editable=on;this.draw()}
    setOptions(o){
      for(const [key,prop] of Object.entries({strokeColor:'color',strokeWeight:'weight',strokeOpacity:'opacity',fillColor:'fillColor',fillOpacity:'fillOpacity'}))
        if(key in o)this.layer.setStyle({[prop]:o[key]});
      if('draggable'in o)this.setDraggable(o.draggable);
      if('editable'in o)this.setEditable(o.editable);
    }
    startMove(e){
      if(!this.draggable||e.originalEvent.button!==0)return;
      const m=this.map.m,origin=e.layerPoint,vertices=this.path.points.map(p=>m.latLngToLayerPoint(raw(p)));
      let moving=false;
      m.dragging.disable();
      const move=ev=>{
        const delta=m.mouseEventToLayerPoint(ev).subtract(origin);
        if(!moving&&delta.distanceTo([0,0])<4)return;
        if(!moving){moving=true;this.emit('dragstart');this.handles.clearLayers()}
        this.path.points=vertices.map(p=>point(m.layerPointToLatLng(p.add(delta))));
        this.layer.setLatLngs(this.path.points.map(raw));
      };
      const end=()=>{
        document.removeEventListener('mousemove',move);window.removeEventListener('blur',end);
        document.removeEventListener('mouseup',end);m.dragging.enable();
        if(moving){this.draw();this.emit('dragend')}
      };
      document.addEventListener('mousemove',move);document.addEventListener('mouseup',end);window.addEventListener('blur',end);
    }
    draw(){
      const pts=this.path.points.map(raw);
      this.layer.setLatLngs(pts);this.handles.clearLayers();
      if(!this.map||!this.editable)return;
      const handle=(p,i,middle)=>{
        const pin=L.marker(p,{icon:icon(middle?10:14,middle?'#b8ddff':'white'),draggable:true,zIndexOffset:middle?0:100});
        this.bind(pin,'click contextmenu',middle?{edge:i}:{vertex:i});
        pin.on('dragstart',()=>{if(middle)this.path.points.splice(i+1,0,point(p))});
        pin.on('drag',()=>{
          this.path.points[i+Number(middle)]=point(pin.getLatLng());
          this.layer.setLatLngs(this.path.points.map(raw));
        });
        pin.on('dragend',()=>this.path.change(middle?'insert_at':'set_at',i+Number(middle)));
        this.handles.addLayer(pin);
      };
      pts.forEach((p,i)=>{
        handle(p,i,false);
        if(pts.length>2)handle(L.latLngBounds(p,pts[(i+1)%pts.length]).getCenter(),i,true);
      });
    }
  }
  class OverlayView {
    static preventMapHitsFrom(el){L.DomEvent.disableClickPropagation(el)}
    getPanes(){const pane=this.m.getPane('tooltipPane');return {overlayLayer:pane,overlayMouseTarget:pane}}
    getProjection(){return {fromLatLngToDivPixel:p=>this.m.latLngToLayerPoint(raw(p))}}
    setMap(map){
      if(this.m){this.m.off('zoom viewreset',this.draw);this.onRemove()}
      this.m=map?.m;
      if(this.m){this.onAdd();this.draw();this.m.on('zoom viewreset',this.draw)}
    }
  }
  return {mountArea,Map:TileMap,LatLng,LatLngBounds:Bounds,Point:L.Point,Marker,Polygon,OverlayView,
    event:{addListener:(obj,...args)=>obj.addListener(...args)},geometry:{spherical}};
};
const mountArea=({map,load,reset,state})=>{
  const m=map.m,L=window.L;
  document.querySelectorAll('[data-save-map],#navbarDropdown').forEach(el=>el.hidden=true);
  const radio=document.createElement('button');
  radio.type='button';radio.textContent='Centro y radio';radio.className='btn btn-sm btn-outline-primary me-2';
  document.querySelector('#project-draw').after(radio);
  const send=(type,data)=>parent.postMessage({type:'px-loteador:'+type,...data},location.origin);
  let circle,marker,radius=50,ready=false,previous='',mode='radius';
  function clearCircle(){circle?.remove();marker?.remove();circle=marker=null}
  function setCenter(coords){
    clearCircle();
    if(!coords)return;
    circle=L.circle(coords,{radius,interactive:false}).addTo(m);
    marker=L.marker(coords,{draggable:true,icon:L.divIcon({className:'',iconSize:[18,18],html:'<div style="border:3px solid white;background:#165bad;border-radius:50%;height:100%;box-shadow:0 1px 5px #123"></div>'})}).addTo(m);
    marker.on('drag',()=>circle.setLatLng(marker.getLatLng())).on('dragend',refresh);
  }
  function refresh(){
    if(!ready)return;
    const {points,drawing,count,ambiguous}=state();
    if(count||drawing)mode='polygon';
    if(mode==='polygon')clearCircle();
    radio.classList.toggle('active',mode==='radius');
    const center=marker?.getLatLng();
    const data={polygon:mode==='polygon',drawing,count,ambiguous,
      points:mode==='polygon'?points.map(p=>[p.lat,p.lng]):center?[[center.lat,center.lng]]:[]};
    const value=JSON.stringify(data);
    if(previous!==value){previous=value;send('area',data)}
  }
  radio.onclick=()=>{
    if(mode==='polygon'&&!confirm('¿Sustituir el trazado por un centro con radio?'))return;
    reset();mode='radius';setCenter(m.getCenter());refresh();
  };
  m.on('click',e=>{if(mode==='radius'&&!state().drawing){setCenter(e.latlng);refresh()}});
  window.addEventListener('message',e=>{
    if(e.origin!==location.origin||e.source!==parent)return;
    const data=e.data;
    if(!['px-loteador:iniciar','px-loteador:radio'].includes(data?.type))return;
    if(data.radius>0&&data.radius<=10000){radius=data.radius;circle?.setRadius(radius)}
    if(data.type==='px-loteador:radio')return;
    if(data.polygon){
      if(!ready&&data.points.length)load(data.points.map(([lat,lng])=>({lat,lng})));
      mode='polygon';
    }else{
      mode='radius';
      setCenter(data.points[0]);
      if(circle)m.fitBounds(circle.getBounds(),{padding:[24,24],maxZoom:19});
    }
    ready=true;refresh();
  });
  send('listo');
  return refresh;
};
