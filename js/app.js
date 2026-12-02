// Основная логика интерфейса и расчётов.
const fmt=n=>new Intl.NumberFormat('ru-RU').format(Number(n)||0)+' ₽';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const vehicle={brand:'',model:'',trim:''};
const packageItems={
 1:['hood','lights','windshield','roof','handles'],
 2:['hood','lights','windshield','roof','handles','bumper','frontdoor'],
 3:['hood','lights','windshield','roof','handles','bumper','frontdoor','wings'],
 4:['hood','lights','windshield','roof','handles','bumper','frontdoor','wings','reardoor','mirrors','trunk']
};
const packageNames={1:'Базовый',2:'Расширенный',3:'Комплекс',4:'Максимальный'};
const packagePrices={1:50000,2:85000,3:110000,4:140000};
const serviceData=[
 {key:'hood',name:'Капот',price:24000},{key:'lights',name:'Оптика головная (за 2 фары)',price:7000},{key:'windshield',name:'Стойка переднего ветрового стекла (2 шт.)',price:6000},
 {key:'roof',name:'Полоса крыши (20 см)',price:5000},{key:'handles',name:'Чашки ручек дверей (за 4 шт.)',price:3000},{key:'bumper',name:'Бампер передний',price:24000},
 {key:'frontdoor',name:'Проёмы посадочных мест передние',price:5000},{key:'wings',name:'Крылья передние',price:24000},{key:'reardoor',name:'Проёмы посадочных мест задние',price:5000},
 {key:'mirrors',name:'Зеркала (2 шт.)',price:6000},{key:'trunk',name:'Погрузочная зона багажника',price:6000}
];
let selectedPackage=null;
let activeMode='manual';

const brandEl=document.getElementById('brand'),modelEl=document.getElementById('model'),trimEl=document.getElementById('trim');
function getModelOptions(){
 if(vehicle.brand==='EVOLUTE')return [{value:'i-space',label:'i-Space'},{value:'i-joy',label:'i-JOY New'}];
 if(vehicle.brand==='GAC')return [{value:'not-listed',label:'Модель не добавлена в каталог'}];
 return [];
}
function getTrimOptions(){
 if(vehicle.brand==='EVOLUTE'&&vehicle.model==='i-space')return [
  {value:'fwd-5',label:'5 мест · передний привод'},
  {value:'4x4-5',label:'5 мест · полный привод (4×4)'},
  {value:'fwd-7',label:'7 мест · передний привод'}
 ];
 if(vehicle.brand==='EVOLUTE'&&vehicle.model==='i-joy')return [{value:'new',label:'I-JOY New · комплектация из прайса'}];
 if(vehicle.brand==='GAC'&&vehicle.model==='not-listed')return [{value:'not-listed',label:'Комплектация не указана'}];
 return [];
}
function vehicleLabel(){
 const b=vehicle.brand==='EVOLUTE'?'EVOLUTE':vehicle.brand==='GAC'?'GAC':'';
 const m=vehicle.model==='i-space'?'i-Space':vehicle.model==='i-joy'?'i-JOY New':vehicle.model==='not-listed'?'модель не указана':'';
 const t=vehicle.trim==='not-listed'?'комплектация не указана':(getTrimOptions().find(x=>x.value===vehicle.trim)?.label||'');
 return [b,m,t].filter(Boolean).join(' · ');
}
function clearSelections(){
 selectedPackage=null;
 document.querySelectorAll('.extra-check,.auto-check,.tint-check,.universal-check,.equip-check').forEach(x=>x.checked=false);
 document.querySelectorAll('.price-edit').forEach(x=>{if(x.dataset.original!==undefined){x.value=x.dataset.original;const target=document.getElementById(x.dataset.for);if(target)target.dataset.price=x.dataset.original;}});
}
function resetAllForVehicleChange(){clearSelections();renderEquipment();renderTint();renderUniversal();renderFilm();updateAll();}
function fillModels(){
 vehicle.brand=brandEl.value;vehicle.model='';vehicle.trim='';
 modelEl.innerHTML='<option value="">Выберите модель</option>';
 getModelOptions().forEach(x=>modelEl.add(new Option(x.label,x.value)));
 modelEl.disabled=!getModelOptions().length;
 trimEl.innerHTML='<option value="">Сначала выберите модель</option>';trimEl.disabled=true;
 resetAllForVehicleChange();updateVehicleStatus();
}
function fillTrims(){
 vehicle.model=modelEl.value;vehicle.trim='';
 trimEl.innerHTML='<option value="">Выберите комплектацию</option>';
 getTrimOptions().forEach(x=>trimEl.add(new Option(x.label,x.value)));
 trimEl.disabled=!getTrimOptions().length;
 resetAllForVehicleChange();updateVehicleStatus();
}
function onTrimChange(){vehicle.trim=trimEl.value;resetAllForVehicleChange();updateVehicleStatus();}
function updateVehicleStatus(){
 const el=document.getElementById('vehicleStatus');
 if(vehicle.brand==='GAC')el.innerHTML='<strong>GAC:</strong> данные по моделям и оборудованию пока не добавлены. Можно использовать универсальные работы и разделы услуг.';
 else if(vehicle.trim)el.innerHTML='<strong>Выбрано:</strong> '+esc(vehicleLabel())+'. Каталог оборудования отфильтрован по этой комплектации.';
 else el.textContent='Выберите марку, модель и комплектацию, чтобы открыть подходящий каталог оборудования.';
}
brandEl.addEventListener('change',fillModels);modelEl.addEventListener('change',fillTrims);trimEl.addEventListener('change',onTrimChange);

function equipmentData(){
 if(vehicle.brand!=='EVOLUTE'||!vehicle.trim)return [];
 if(vehicle.model==='i-space')return DATA.space[vehicle.trim]||[];
 if(vehicle.model==='i-joy'&&vehicle.trim==='new')return DATA.joy||[];
 return [];
}
function renderEquipment(){
 const root=document.getElementById('equipmentCatalog');
 const data=equipmentData();
 if(!vehicle.trim){root.innerHTML='<div class="empty-state">Сначала выберите марку, модель и комплектацию автомобиля.</div>';}
 else if(!data.length){root.innerHTML='<div class="empty-state">Для выбранной модели пока нет внесённого прайса оборудования.</div>';}
 else{
  const groups=[...new Set(data.map(x=>x.category))];
  root.innerHTML=groups.map(cat=>'<h3 class="group-title">'+esc(cat)+'</h3><div class="catalog">'+data.filter(x=>x.category===cat).map((x,i)=>{
   const id='eq-'+cat.replace(/\W/g,'')+'-'+i;
   return '<div class="catalog-item"><input type="checkbox" class="equip-check" id="'+id+'" data-name="'+esc(x.name)+'" data-article="'+esc(x.article)+'" data-install="'+x.install+'" data-price="'+x.price+'" data-total="'+x.total+'"><label for="'+id+'">'+esc(x.name)+'<small>Артикул: '+esc(x.article||'не указан')+'</small></label><span class="catalog-price">'+fmt(x.total)+'<small>товар '+fmt(x.price)+' · установка '+fmt(x.install)+'</small></span></div>';
  }).join('')+'</div>').join('');
 }
 document.getElementById('equipmentTag').textContent=data.length+' позиций';
 root.querySelectorAll('.equip-check').forEach(x=>x.addEventListener('change',updateAll));
}
function renderTint(){
 const list=document.getElementById('tintList');
 list.innerHTML='<div class="service-row"><input type="checkbox" class="tint-check" id="tint-rear" data-name="Задняя полусфера" data-price="10000"><label for="tint-rear">Задняя полусфера</label><input class="price-edit" type="number" min="0" step="500" value="10000" data-original="10000" data-for="tint-rear" aria-label="Цена тонировки"></div>';
 list.querySelector('.price-edit').addEventListener('input',e=>{document.getElementById('tint-rear').dataset.price=String(Math.max(0,Number(e.target.value)||0));updateAll();});
 list.querySelector('.tint-check').addEventListener('change',updateAll);
 document.getElementById('tintTag').textContent='0 позиций';
}
function renderUniversal(){
 const list=document.getElementById('universalList');
 list.innerHTML=DATA.universal.map((x,i)=>'<div class="service-row"><input type="checkbox" class="universal-check" id="uni-'+i+'" data-name="'+esc(x.name)+'" data-price="'+x.price+'"><label for="uni-'+i+'">'+esc(x.name)+'</label><input class="price-edit" type="number" min="0" step="500" value="'+x.price+'" data-original="'+x.price+'" data-for="uni-'+i+'" aria-label="Цена: '+esc(x.name)+'"></div>').join('');
 list.querySelectorAll('.price-edit').forEach(inp=>inp.addEventListener('input',()=>{const c=document.getElementById(inp.dataset.for);c.dataset.price=String(Math.max(0,Number(inp.value)||0));updateAll();}));
 list.querySelectorAll('.universal-check').forEach(x=>x.addEventListener('change',updateAll));
}
function renderFilm(){
 const cards=document.getElementById('packages');
 cards.innerHTML=Object.keys(packageNames).map(id=>'<article class="package-card" data-package="'+id+'"><h3><span>Пакет '+id+' · '+packageNames[id]+'</span><span>'+fmt(packagePrices[id])+'</span></h3><ul>'+packageItems[id].map(key=>'<li>'+esc(serviceData.find(s=>s.key===key).name)+'</li>').join('')+'</ul><button class="btn select-package" data-package="'+id+'">Выбрать пакет</button></article>').join('');
 const extras=document.getElementById('filmExtras');
 extras.innerHTML=serviceData.map(s=>'<div class="service-row"><input type="checkbox" class="extra-check" id="film-extra-'+s.key+'" data-key="'+s.key+'" data-name="'+esc(s.name)+'" data-price="'+s.price+'"><label for="film-extra-'+s.key+'">'+esc(s.name)+'</label><input class="price-edit" type="number" min="0" step="500" value="'+s.price+'" data-original="'+s.price+'" data-for="film-extra-'+s.key+'" aria-label="Цена: '+esc(s.name)+'"></div>').join('');
 const auto=document.getElementById('autoServices');
 auto.innerHTML=serviceData.map(s=>'<div class="service-row"><input type="checkbox" class="auto-check" id="auto-'+s.key+'" data-key="'+s.key+'" data-name="'+esc(s.name)+'" data-price="'+s.price+'"><label for="auto-'+s.key+'">'+esc(s.name)+'</label><span class="catalog-price">'+fmt(s.price)+'</span></div>').join('');
 cards.querySelectorAll('.select-package').forEach(btn=>btn.addEventListener('click',()=>{selectedPackage=selectedPackage===Number(btn.dataset.package)?null:Number(btn.dataset.package);if(selectedPackage){document.querySelectorAll('.extra-check').forEach(c=>{if(packageItems[selectedPackage].includes(c.dataset.key))c.checked=false;});}updateAll();}));
 extras.querySelectorAll('.extra-check').forEach(c=>c.addEventListener('change',updateAll));
 extras.querySelectorAll('.price-edit').forEach(inp=>inp.addEventListener('input',()=>{const c=document.getElementById(inp.dataset.for);c.dataset.price=String(Math.max(0,Number(inp.value)||0));updateAll();}));
 auto.querySelectorAll('.auto-check').forEach(c=>c.addEventListener('change',updateAll));
}
function getFilmCalculation(){
 if(activeMode==='manual'){
  const extras=[...document.querySelectorAll('.extra-check:checked')].map(c=>({name:c.dataset.name,price:Number(c.dataset.price)||0,article:'',install:0,total:Number(c.dataset.price)||0,category:'Защитная плёнка'}));
  const pkg=selectedPackage?{name:'Пакет '+selectedPackage+' · '+packageNames[selectedPackage],price:packagePrices[selectedPackage],article:'',install:0,total:packagePrices[selectedPackage],category:'Защитная плёнка'}:null;
  return {rows:[...(pkg?[pkg]:[]),...extras],total:(pkg?pkg.total:0)+extras.reduce((s,x)=>s+x.total,0),pkg,extras};
 }
 const selected=serviceData.filter(s=>document.getElementById('auto-'+s.key)?.checked);
 const keys=new Set(selected.map(s=>s.key));
 const match=Object.entries(packageItems).map(([id,arr])=>({id:Number(id),keys:arr})).filter(p=>p.keys.every(k=>keys.has(k))).sort((a,b)=>b.keys.length-a.keys.length)[0]||null;
 const covered=new Set(match?match.keys:[]);
 const extras=selected.filter(s=>!covered.has(s.key)).map(s=>({name:s.name,price:s.price,article:'',install:0,total:s.price,category:'Защитная плёнка'}));
 const pkg=match?{name:'Пакет '+match.id+' · '+packageNames[match.id],price:packagePrices[match.id],article:'',install:0,total:packagePrices[match.id],category:'Защитная плёнка'}:null;
 return {rows:[...(pkg?[pkg]:[]),...(match?extras:selected.map(s=>({name:s.name,price:s.price,article:'',install:0,total:s.price,category:'Защитная плёнка'})))],total:(pkg?pkg.total:0)+(match?extras.reduce((s,x)=>s+x.total,0):selected.reduce((s,x)=>s+x.price,0)),pkg,extras:selected.length?extras:[]};
}
function getSelections(){
 const equipment=[...document.querySelectorAll('.equip-check:checked')].map(c=>({name:c.dataset.name,article:c.dataset.article,price:Number(c.dataset.price)||0,install:Number(c.dataset.install)||0,total:Number(c.dataset.total)||0,category:'Дополнительное оборудование'}));
 const tint=[...document.querySelectorAll('.tint-check:checked')].map(c=>({name:c.dataset.name,article:'',price:Number(c.dataset.price)||0,install:0,total:Number(c.dataset.price)||0,category:'Тонировка'}));
 const universal=[...document.querySelectorAll('.universal-check:checked')].map(c=>({name:c.dataset.name,article:'',price:Number(c.dataset.price)||0,install:0,total:Number(c.dataset.price)||0,category:'Универсальные работы'}));
 const film=getFilmCalculation().rows;
 return {equipment,tint,universal,film};
}
function updateAll(){
 const s=getSelections();
 const sum=a=>a.reduce((n,x)=>n+x.total,0);
 const equipment=sum(s.equipment),tint=sum(s.tint),universal=sum(s.universal),film=sum(s.film),total=equipment+tint+universal+film;
 const product=s.equipment.reduce((n,x)=>n+x.price,0),install=s.equipment.reduce((n,x)=>n+x.install,0);
 document.getElementById('equipmentTotal').textContent=fmt(equipment);document.getElementById('equipmentProductTotal').textContent=fmt(product);document.getElementById('equipmentInstallTotal').textContent=fmt(install);
 document.getElementById('equipmentTag').textContent=s.equipment.length+' позиций';document.getElementById('tintTag').textContent=s.tint.length+' позиций';document.getElementById('universalTag').textContent=s.universal.length+' позиций';document.getElementById('filmTag').textContent=s.film.length?'Выбрано: '+s.film.length:'Не выбрано';
 document.getElementById('sumEquipment').textContent=fmt(equipment);document.getElementById('sumTint').textContent=fmt(tint);document.getElementById('sumUniversal').textContent=fmt(universal);document.getElementById('sumFilm').textContent=fmt(film);document.getElementById('grandTotal').textContent=fmt(total);
 document.querySelectorAll('.package-card').forEach(card=>{const on=selectedPackage===Number(card.dataset.package)&&activeMode==='manual';card.classList.toggle('selected',on);const btn=card.querySelector('button');btn.textContent=on?'Пакет выбран':'Выбрать пакет';btn.classList.toggle('primary',on);});
 if(activeMode==='manual'&&selectedPackage){document.querySelectorAll('.extra-check').forEach(c=>{const row=c.closest('.service-row');row.classList.toggle('hidden',packageItems[selectedPackage].includes(c.dataset.key));});}else document.querySelectorAll('.extra-check').forEach(c=>c.closest('.service-row').classList.remove('hidden'));
 const autoResult=document.getElementById('autoResult');
 if(autoResult){
  const chosen=serviceData.filter(x=>document.getElementById('auto-'+x.key)?.checked);
  const calc=getFilmCalculation();
  if(!chosen.length)autoResult.textContent='Отметьте услуги — здесь появится найденный пакет и состав расчёта.';
  else if(calc.pkg){const extra=calc.rows.filter(x=>x!==calc.pkg);autoResult.innerHTML='<strong>Подходящий пакет: '+esc(calc.pkg.name)+' — '+fmt(calc.pkg.total)+'</strong>'+(extra.length?'<br>Дополнительные услуги: '+extra.map(x=>esc(x.name)+' ('+fmt(x.total)+')').join('; '):'<br>Все отмеченные услуги входят в пакет.')+'<br><strong>Итого по плёнке: '+fmt(calc.total)+'</strong>'; }
  else autoResult.innerHTML='<strong>Готовый пакет не подходит.</strong><br>'+chosen.map(x=>esc(x.name)+' — '+fmt(x.price)).join('<br>')+'<br><strong>Итого по плёнке: '+fmt(calc.total)+'</strong>';
 }
}

document.querySelectorAll('.modebtn').forEach(btn=>btn.addEventListener('click',()=>{
 if(activeMode!==btn.dataset.mode){document.querySelectorAll('.extra-check,.auto-check').forEach(c=>c.checked=false);selectedPackage=null;activeMode=btn.dataset.mode;}
 document.querySelectorAll('.modebtn').forEach(b=>b.classList.toggle('active',b.dataset.mode===activeMode));document.querySelectorAll('.modepanel').forEach(p=>p.classList.toggle('active',p.id===activeMode));updateAll();
}));

document.getElementById('clearAll').addEventListener('click',()=>{clearSelections();updateAll();});
function saveOffer(){
 const s=getSelections();const rows=[...s.equipment,...s.tint,...s.universal,...s.film];
 if(!vehicle.brand||!vehicle.model||!vehicle.trim){alert('Сначала выберите марку, модель и комплектацию автомобиля.');return;}
 if(!rows.length){alert('Сначала выберите хотя бы одну позицию для расчёта.');return;}
 const surname=prompt('Введите фамилию клиента для названия файла:','');if(surname===null)return;
 const safe=(surname.trim().replace(/[^а-яА-ЯёЁa-zA-Z0-9_-]+/g,'_')||'Клиент');
 const total=rows.reduce((n,x)=>n+x.total,0);
 const body=rows.map(r=>'<tr><td>'+esc(r.category)+'</td><td>'+esc(r.name)+(r.article?'<small>Артикул: '+esc(r.article)+'</small>':'')+'</td><td>'+fmt(r.price)+'</td><td>'+fmt(r.install)+'</td><td>'+fmt(r.total)+'</td></tr>').join('');
 const out='<!DOCTYPE html><html lang="ru"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width"><title>Предложение клиенту</title><style>body{font:15px/1.5 Arial,sans-serif;background:#f3f6f9;color:#17212b;padding:24px;max-width:1100px;margin:auto}section{background:white;border-radius:12px;padding:24px;box-shadow:0 4px 18px #0001}h1{margin-top:0}table{width:100%;border-collapse:collapse}th,td{padding:11px;border-bottom:1px solid #ddd;text-align:left}th:nth-child(n+3),td:nth-child(n+3){text-align:right;white-space:nowrap}small{display:block;color:#667482;font-size:12px}.total{text-align:right;font-size:23px;font-weight:bold;color:#167b51;margin-top:20px}@media(max-width:650px){body{padding:8px}section{padding:12px}th,td{padding:7px;font-size:12px}}</style></head><body><section><h1>Предложение по автомобилю</h1><p><strong>Автомобиль:</strong> '+esc(vehicleLabel())+'</p><table><thead><tr><th>Раздел</th><th>Наименование / артикул</th><th>Товар / услуга</th><th>Установка</th><th>Итого</th></tr></thead><tbody>'+body+'</tbody></table><div class="total">Итого: '+fmt(total)+'</div><p style="color:#667482;font-size:12px">Расчёт сформирован локально. Стоимость указана по выбранным позициям.</p></section></body></html>';
 const blob=new Blob([out],{type:'text/html;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Предложение_'+safe+'.html';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
document.getElementById('saveOffer').addEventListener('click',saveOffer);

// Initial render; nothing is selected until the vehicle and its configuration are chosen.
renderTint();renderUniversal();renderFilm();updateAll();
