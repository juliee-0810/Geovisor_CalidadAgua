
'use strict';

// 1. Carga del GeoJSON. Las coordenadas ya están en WGS 84 (EPSG:4326).
async function iniciarGeovisor() {
  const status = document.getElementById('status');
  if (location.protocol === 'file:') {
    status.textContent = 'Abre este proyecto con Live Server o un servidor HTTP. El acceso directo al HTML no permite cargar el GeoJSON ni las teselas de forma fiable.';
    return;
  }
  try {
    const respuesta = await fetch('./datos/puntos.geojson');
    if (!respuesta.ok) throw new Error('HTTP ' + respuesta.status);
    const data = await respuesta.json();
    if (data.type !== 'FeatureCollection' || !data.features.length) throw new Error('GeoJSON vacío o inválido');
    const respuesta2 = await fetch('./datos/puntos_p2.geojson');
    if (!respuesta2.ok) throw new Error('P2: HTTP ' + respuesta2.status);
    const data2 = await respuesta2.json();
    if (data2.type !== 'FeatureCollection' || !data2.features.length) throw new Error('GeoJSON P2 vacío o inválido');
    configurarMapa(data, data2);
  } catch (error) {
    status.textContent = 'No se pudo cargar el geovisor: ' + error.message;
    console.error(error);
  }
}

// 2. Inicialización del mapa y mapas base.
function configurarMapa(data, data2) {
const map=L.map('map',{preferCanvas:false});
const osm=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',referrerPolicy:'strict-origin-when-cross-origin'});
const esri=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'Tiles &copy; Esri — Source: Esri, Maxar, Earthstar Geographics and the GIS User Community',referrerPolicy:'strict-origin-when-cross-origin'});
// 3. Controles y atributos disponibles.
const $=id=>document.getElementById(id);
const base=$('base'),status=$('status'),season=$('season'),visible=$('visible'),variable=$('variable');
const points=L.layerGroup().addTo(map);
const fields=[['pH','pH'],['Cd_ugL','Cd (µg/L)'],['Zn_ugL','Zn (µg/L)'],['Pb_ugL','Pb (µg/L)'],['Mn_ugL','Mn (µg/L)'],['Cu_ugL','Cu (µg/L)'],['NH4_mgL','NH₄ (mg/L)'],['Nivel_OChl','Nivel_OChl'],['Nivel_OPh','Nivel_OPh'],['Nivel_PAHs','Nivel_PAHs'],['X','X (UTM)'],['Y','Y (UTM)']];
const bounds=L.geoJSON(data).getBounds().extend(L.geoJSON(data2).getBounds());
const esc=v=>String(v??'Sin dato').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>new Intl.NumberFormat('es-MX',{maximumFractionDigits:6,useGrouping:false}).format(n);
const numeric=v=>typeof v==='number'&&Number.isFinite(v);
// 4. Simbología y clasificación temática (comparable entre temporadas).
const palette=['#eff3ff','#bdd7e7','#6baed6','#3182bd','#08519c'];
const categorical=['#66c2a5','#e6ab02','#7570b3'];
function scheme(key){
 if(key==='sites')return {legend:[['#c92f35','Sitio de muestreo']],color:()=> '#c92f35',method:'Ubicaciones de los registros seleccionados.'};
 const vals=data.features.map(f=>f.properties[key]).filter(numeric);
 if(key.startsWith('Nivel_')){const cats=[...new Set(vals)].sort((a,b)=>a-b);return {legend:cats.map((c,i)=>[categorical[i],`Nivel ${c}`]),color:v=>numeric(v)&&cats.includes(v)?categorical[cats.indexOf(v)]:'#9ca3af',method:'Códigos originales de la tabla. No se interpretan como categorías de riesgo.'};}
 const lo=Math.min(...vals),hi=Math.max(...vals);const n=lo===hi?1:5;
 const cuts=Array.from({length:n+1},(_,i)=>i===n?hi:lo+(hi-lo)*i/n);
 const labels=Array.from({length:n},(_,i)=>[palette[i],n===1?fmt(lo):`${i===0?'[':'('}${fmt(cuts[i])}, ${fmt(cuts[i+1])}]`]);
 return {legend:labels,color:v=>!numeric(v)?'#9ca3af':palette[Math.max(0,cuts.slice(1).findIndex(c=>v<=c))],method:'Cinco intervalos iguales (si hay variación), calculados con ambas temporadas. Los límites son descriptivos, no normas de calidad del agua. [ incluye el extremo; ( lo excluye.'};
}
// 5. Encuadre y representación de puntos.
function fit(){map.fitBounds(bounds,{padding:[35,35],maxZoom:13});}
function draw(){
 map.closePopup();points.clearLayers();const key=variable.value;const all=season.querySelector('option[value="all"]');all.disabled=key!=='sites';if(all.disabled&&season.value==='all')season.value='Dry';$('seasonhelp').textContent=all.disabled?'Selecciona una temporada para representar un valor por sitio.':'Todas permite consultar ambas temporadas.';
 const theme=scheme(key);const groups=new Map();const rows=data.features.filter(f=>season.value==='all'||f.properties.Season===season.value);for(const f of rows){const k=JSON.stringify([f.properties.Site,f.geometry.coordinates]);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(f);}
 const label=key==='sites'?'Ubicación de sitios':fields.find(f=>f[0]===key)[1];
 $('themelegend').innerHTML='<strong>'+esc(label)+'</strong>'+theme.legend.map(([c,t])=>'<div class="legend"><span class="dot" style="background:'+c+'"></span>'+esc(t)+'</div>').join('')+(key!=='sites'&&rows.some(f=>!numeric(f.properties[key]))?'<div class="legend"><span class="dot" style="background:#9ca3af"></span>Sin dato</div>':'');$('method').textContent=theme.method;
 for(const g of groups.values()){
  const p=g[0].properties;const [lon,lat]=g[0].geometry.coordinates;const labels=g.map(f=>f.properties.Season==='Dry'?'Seca':f.properties.Season==='Rainy'?'Lluviosa':f.properties.Season);
  const table='<div class="popup"><h3>Sitio '+esc(p.Site)+'</h3><table><thead><tr><th>Atributo</th>'+labels.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+fields.map(([k,l])=>'<tr'+(k===key?' class="selected"':'')+'><td>'+esc(l)+'</td>'+g.map(f=>'<td>'+esc(f.properties[k])+'</td>').join('')+'</tr>').join('')+'</tbody></table><p>Latitud: '+lat.toFixed(6)+' · Longitud: '+lon.toFixed(6)+'</p></div>';
  const tip=esc(p.Site)+(key==='sites'?'':' · '+esc(label)+': '+esc(p[key]));
  L.circleMarker([lat,lon],{radius:8,color:'#253747',weight:1.5,fillColor:theme.color(p[key]),fillOpacity:.95}).bindTooltip(tip).bindPopup(table,{maxWidth:310}).addTo(points);
 }
 $('sites').textContent=groups.size;$('records').textContent=rows.length;
}
// 5b. Segunda capa: categorías originales, controles independientes y símbolos romboidales.
const points2=L.layerGroup().addTo(map);
const visible2=$('visible2'), variable2=$('variable2'), zone2=$('zone2');
const zones=[...new Set(data2.features.map(f=>f.properties.Zona))].sort();
for(const zone of zones){const option=document.createElement('option');option.value=zone;option.textContent=zone;zone2.append(option);}
const p2Themes={
 Prioridad:[['Alta','#b45309'],['Media','#0f766e']],
 Riesgo_Salud:[['SI (Pb, Al, NO3)','#9d174d'],['No','#0f766e']],
 Zona:zones.map((z,i)=>[z,['#6d28d9','#0284c7','#b45309','#0f766e'][i]])
};
const p2Fields=[['Clave','Clave'],['Nombre','Nombre'],['Zona','Zona'],['Riesgo_Salud','Riesgo de salud registrado'],['Prioridad','Prioridad'],['X','X (UTM)'],['Y','Y (UTM)']];
function draw2(){
 points2.clearLayers();
 const key=variable2.value, rows=data2.features.filter(f=>zone2.value==='all'||f.properties.Zona===zone2.value);
 const theme=key==='sites'?[['Sitio P2','#7c3aed']]:p2Themes[key];
 const unknown=key!=='sites'&&rows.some(f=>!theme.some(([v])=>v===f.properties[key]));
 const legend=unknown?[...theme,['Sin dato / otra categoría','#9ca3af']]:theme;
 $('themelegend2').innerHTML=legend.map(([label,color])=>'<div class="legend"><span class="diamond" style="background:'+color+'"></span>'+esc(label)+'</div>').join('');
 for(const f of rows){
  const p=f.properties,[lon,lat]=f.geometry.coordinates;
  const color=key==='sites'?theme[0][1]:(theme.find(([v])=>v===p[key])||[null,'#9ca3af'])[1];
  const icon=L.divIcon({className:'p2-marker',html:'<span class="diamond" style="background:'+color+'"></span>',iconSize:[22,22],iconAnchor:[11,11],popupAnchor:[0,-13]});
  const table='<div class="popup"><h3>'+esc(p.Nombre)+'</h3><p>Capa 2 · '+esc(p.Clave)+'</p><table><tbody>'+p2Fields.map(([k,label])=>'<tr'+(k===key?' class="selected"':'')+'><td>'+esc(label)+'</td><td>'+esc(p[k])+'</td></tr>').join('')+'</tbody></table><p>Latitud: '+lat.toFixed(6)+' · Longitud: '+lon.toFixed(6)+'</p><p>Prioridad y riesgo: atributos originales de P2.</p></div>';
  L.marker([lat,lon],{icon,title:String(p.Clave??''),alt:String(p.Nombre??'Sitio P2')}).bindTooltip(esc(p.Clave)+' · '+esc(p.Nombre)).bindPopup(table,{maxWidth:360}).addTo(points2);
 }
 $('sites2').textContent=rows.length;
}
variable2.addEventListener('change',draw2);
zone2.addEventListener('change',draw2);
visible2.addEventListener('change',()=>visible2.checked?points2.addTo(map):map.removeLayer(points2));

// 6. Selector de mapas base y aviso de errores de teselas.
let tileFailed=false;
function setBase(){for(const layer of [osm,esri])if(map.hasLayer(layer))map.removeLayer(layer);tileFailed=false;status.textContent='';if(base.value==='none'){status.textContent='Los datos de muestreo no dependen del mapa base.';return;}(base.value==='osm'?osm:esri).addTo(map);status.textContent='Cargando mapa base…';}
for(const [layer,name] of [[osm,'osm'],[esri,'esri']]){layer.on('tileerror',()=>{if(base.value===name){tileFailed=true;status.textContent='No se pudo cargar alguna tesela. Prueba otro mapa base o revisa tu conexión.';}});layer.on('load',()=>{if(base.value===name&&!tileFailed)status.textContent='Mapa base cargado.';});layer.on('loading',()=>{if(base.value===name){tileFailed=false;status.textContent='Cargando mapa base…';}});}
// 7. Eventos de los controles y arranque.
base.addEventListener('change', setBase);
season.addEventListener('change', draw);
variable.addEventListener('change', draw);
visible.addEventListener('change', () => visible.checked ? points.addTo(map) : map.removeLayer(points));
$('fit').addEventListener('click', fit);
L.control.scale({imperial:false}).addTo(map);
draw();
draw2();
fit();
setBase();
window.addEventListener('resize', () => map.invalidateSize());
}

iniciarGeovisor();
