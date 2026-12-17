'use strict';
// 教学示例。以米为单位的局部平面坐标，用于示意图，不对应真实门店。
const budget = 20000;
const radius = 500;
const sites = [
  {id:'A', name:'五道口站旁', rent:18000, x:980, y:1300, gate:320, metro:460},
  {id:'B', name:'成府路沿街', rent:16000, x:1990, y:840, gate:410, metro:730},
  {id:'C', name:'学院路西侧', rent:23000, x:2160, y:1820, gate:240, metro:650}
];
const cafes = [
  [740,1090],[1160,1020],[685,1430],[1230,1490],
  [1680,665],[1850,450],[2230,650],[1670,980],[2250,1140],[2390,890],
  [1930,1580],[2410,1640],[1810,1930]
];
const rules = [
  {key:'gate',label:'距校门',unit:'米',max:500},
  {key:'metro',label:'距地铁口',unit:'米',max:800},
  {key:'count',label:'周边咖啡店',unit:'家',max:5}
];
for(const s of sites){
  s.nearby = cafes.filter(([x,y])=>Math.hypot(x-s.x,y-s.y)<=radius);
  s.count=s.nearby.length;
  s.score=s.rent>budget ? null : rules.filter(r=>s[r.key]<=r.max).length;
}
const eligible=sites.filter(s=>s.score!==null);
const best=eligible.filter(s=>s.score===Math.max(...eligible.map(p=>p.score)));
const el=id=>document.getElementById(id);
const money=n=>n.toLocaleString('en-US');
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const score=s=>s.score===null?'超预算':s.score+' 分';
const loc=(x,y)=>'left:'+x+'px;top:'+y+'px';
let selected=sites[0], zoomed=false;

el('choices').innerHTML=sites.map(s=>`<button data-site="${s.id}">${s.id} 铺<small>${s.name}</small></button>`).join('');
el('markers').innerHTML=sites.map(s=>`<button data-site="${s.id}" aria-label="地图上的 ${s.id} 铺" class="pin" style="${loc(s.x,s.y)}"><span>${s.id}</span></button>`).join('');
document.querySelectorAll('[data-site]').forEach(button=>{
  button.addEventListener('click',()=>{
    selected=sites.find(s=>s.id===button.dataset.site);
    showSite();
  });
});
function fitMap(){
  const plane=el('plane'), box=plane.parentElement;
  const w=box.clientWidth,h=box.clientHeight;
  if(!w || !h)return;
  const scale=zoomed?Math.min(w,h)/1260:Math.min(w/2460,h/2000);
  const x=zoomed?selected.x:1570, y=zoomed?selected.y:1320;
  plane.style.transform=`translate(${w/2-x*scale}px,${h/2-y*scale}px) scale(${scale})`;
  plane.style.setProperty('--inv',1/scale);
  plane.style.setProperty('--marker',Math.min(1,scale*8.2)/scale);
  plane.style.setProperty('--edge',1.6/scale+'px');
}
function showSite(){
  const s=selected;
  document.querySelectorAll('[data-site]').forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.site===s.id));
  el('ring').style.cssText=loc(s.x-radius,s.y-radius)+';width:'+radius*2+'px;height:'+radius*2+'px';
  el('dots').innerHTML=cafes.map(p=>`<span class="dot ${s.nearby.includes(p)?'near':''}" style="${loc(...p)}">${icon('coffee')}</span>`).join('');
  el('detail').innerHTML=`<div class="panel-title"><h2>${s.id} 铺 <small>${s.name}</small></h2><strong class="${s.score===null?'warn':''}">${money(s.rent)} <small>元/月</small><button class="tag" data-api="01" aria-label="接口 01 铺位与租金">01</button></strong></div>
    <dl>${rules.map(r=>`<div><dt>${r.label}</dt><dd>${s[r.key]} ${r.unit}</dd></div>`).join('')}</dl>
    <div class="panel-score">选址评分<b class="${s.score===null?'warn':''}">${score(s)}</b></div>`;
  fitMap();
}
el('zoom').onclick=()=>{
  zoomed=!zoomed;
  el('zoom').textContent=zoomed?'查看全图':'放大选区';
  fitMap();
};
new ResizeObserver(fitMap).observe(el('plane').parentElement);

// 仅展示接口方案，不发送请求。下载按钮与接口说明按钮相互独立。
const apiNotes={
  '01':['铺位与租金','GET /api/stores','按商圈查询在租铺位，返回位置、月租和更新时间。当前展示三处模拟铺位。'],
  '02':['周边门店查询','GET /api/nearby','传入铺位坐标和 500 米半径，查询咖啡店位置和数量。当前由浏览器根据模拟点位计算。'],
  '03':['个性化报告','POST /api/report','提交铺位编号和预算，由服务端生成本次对比报告。当前下载的是固定 PDF 样例。']
};
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-api]');
  if(!button)return;
  const [title,endpoint,text]=apiNotes[button.dataset.api];
  el('apiTitle').textContent=button.dataset.api+'　'+title;
  el('endpoint').textContent=endpoint;
  el('apiText').textContent=text;
  el('api').showModal();
});
function showResults(){
  const cheaper=eligible.find(s=>best.length===1 && s.rent<best[0].rent && s.count>rules[2].max);
  el('insight').hidden=!cheaper;
  if(cheaper)el('insight').textContent=`${cheaper.id} 铺比 ${best[0].id} 铺每月便宜 ${money(best[0].rent-cheaper.rent)} 元，但周边有 ${cheaper.count} 家咖啡店，超过 ${rules[2].max} 家的筛选上限。`;
  el('comparison').innerHTML=`<table aria-label="三处铺位租金及评分">
    <thead><tr><th>铺位</th><th>月租（元）</th><th>得分</th></tr></thead>
    <tbody>${sites.map(s=>`<tr class="${best.includes(s)?'winner':''}"><th>${s.id} 铺</th><td>${money(s.rent)}</td><td class="${s.score===null?'warn':''}">${score(s)}</td></tr>`).join('')}</tbody></table>`;
  el('recommendation').innerHTML=best.length?best.map(s=>`<h2>推荐先看 ${s.id} 铺${icon('tick')}</h2><ul>${rules.map(r=>`<li>${s[r.key]<=r.max?icon('tick'):'<b>−</b>'}${r.key==='count'?'500 米内有 '+s.count+' 家咖啡店':r.label+' '+s[r.key]+' 米'}</li>`).join('')}</ul>`).join(''):'<h2>暂无预算内铺位</h2>';
  el('breakdown').innerHTML=`<p>月租超过 ${money(budget)} 元的铺位不参与排名。其余铺位每满足一项得 1 分，满分 3 分，最高分并列时同时推荐。</p>
  <table aria-label="各项条件对照"><thead><tr><th>评分条件</th>${sites.map(s=>'<th>'+s.id+' 铺</th>').join('')}</tr></thead>
  <tbody>${rules.map(r=>`<tr><th>${r.label} ≤ ${r.max} ${r.unit}</th>${sites.map(s=>`<td>${s[r.key]} ${r.unit}</td>`).join('')}</tr>`).join('')}</tbody></table>
  <p>距离按直线计算，周边咖啡店按半径 500 米统计。评分仅反映本次选址偏好，不代表实际经营收益。</p>`;
}
function route(){
  if(el('api').open)el('api').close();
  const id=['map','result'].includes(location.hash.slice(1))?location.hash.slice(1):'home';
  document.querySelectorAll('main > section').forEach(s=>s.hidden=s.id!==id);
  document.querySelectorAll('nav a').forEach(a=>{
    if(a.hash===(id==='home'?'#home':'#map'))a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  document.title='商址智选 · '+({home:'五道口咖啡店选址',map:'选址地图',result:'铺位对比'})[id];
  if(id==='map')showSite();
  if(id==='result')showResults();
  el('main').focus({preventScroll:true});
  window.scrollTo(0,0);
}
window.addEventListener('hashchange',route);
window.addEventListener('load',()=>window.scrollTo(0,0));
document.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{
  if(location.hash===a.hash){e.preventDefault();route();}
}));
route();
