function seededRandom(seed){
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}
const rand = seededRandom(42);

function genSeries(days, base, variance){
  const out = [];
  let v = base;
  for(let i=0;i<days;i++){
    v += (rand()-0.45) * variance;
    v = Math.max(v, base*0.4);
    out.push(Math.round(v));
  }
  return out;
}

const RANGES = { 7: genSeries(7, 3200, 300), 30: genSeries(30, 3200, 300), 90: genSeries(90, 3000, 350) };
const RANGES_RETURNING = { 7: genSeries(7, 1400, 150), 30: genSeries(30, 1400, 150), 90: genSeries(90, 1300, 180) };

const CHANNELS = [
  { name:'Organic search', value: 42, color:'var(--a1)' },
  { name:'Direct', value: 24, color:'var(--a2)' },
  { name:'Social', value: 18, color:'var(--a3)' },
  { name:'Referral', value: 16, color:'var(--a4)' },
];

const PRODUCTS = [
  { name:'Field Jacket', units: 214 },
  { name:'Wool Sweater', units: 356 },
  { name:'Leather Boots', units: 178 },
  { name:'Canvas Tote', units: 421 },
  { name:'Merino Beanie', units: 502 },
  { name:'Selvedge Denim', units: 265 },
];

const PAGES = [
  { page:'/home', views:'18,204', time:'2m 14s', bounce:'38%' },
  { page:'/shop/jackets', views:'9,842', time:'3m 02s', bounce:'29%' },
  { page:'/shop/boots', views:'7,110', time:'2m 46s', bounce:'33%' },
  { page:'/about', views:'4,532', time:'1m 18s', bounce:'52%' },
  { page:'/blog/care-guide', views:'3,987', time:'4m 05s', bounce:'22%' },
];

// ---------- KPIs ----------
const kpiData = [
  { label:'Sessions (30d)', value: RANGES[30].reduce((a,b)=>a+b,0).toLocaleString(), delta:'+8.4% vs prior', up:true },
  { label:'Conversion rate', value:'3.2%', delta:'+0.3pt vs prior', up:true },
  { label:'Avg. order value', value:'$86.40', delta:'-1.1% vs prior', up:false },
  { label:'Units sold', value: PRODUCTS.reduce((a,p)=>a+p.units,0).toLocaleString(), delta:'+12.6% vs prior', up:true },
];
document.getElementById('kpis').innerHTML = kpiData.map(k=>`
  <div class="kpi">
    <div class="label">${k.label}</div>
    <div class="value">${k.value}</div>
    <div class="delta ${k.up?'up':'down'}">${k.up?'▲':'▼'} ${k.delta}</div>
  </div>
`).join('');

// ---------- Tooltip helper ----------
const tooltip = document.getElementById('tooltip');
function showTooltip(evt, title, value){
  tooltip.innerHTML = `<div class="t-title">${title}</div><div class="t-value">${value}</div>`;
  tooltip.style.left = (evt.clientX + 14) + 'px';
  tooltip.style.top = (evt.clientY - 10) + 'px';
  tooltip.classList.add('show');
}
function hideTooltip(){ tooltip.classList.remove('show'); }

// ---------- Line chart ----------
const lineSvg = document.getElementById('lineChart');
const lineLegendEl = document.getElementById('lineLegend');
const lineSeries = [
  { key:'new', label:'New visitors', color:'#5eb1ba' },
  { key:'returning', label:'Returning visitors', color:'#e0a458' },
];
lineLegendEl.innerHTML = lineSeries.map(s=>`<span><span class="swatch" style="background:${s.color}"></span>${s.label}</span>`).join('');

function drawLineChart(range){
  const data1 = RANGES[range];
  const data2 = RANGES_RETURNING[range];
  const W = 680, H = 240, padL = 34, padB = 20, padT = 10;
  const maxV = Math.max(...data1, ...data2) * 1.1;
  const n = data1.length;
  const xStep = (W - padL) / (n - 1);

  const toPoints = (data) => data.map((v,i) => {
    const x = padL + i * xStep;
    const y = padT + (1 - v/maxV) * (H - padT - padB);
    return [x,y,v];
  });
  const pts1 = toPoints(data1);
  const pts2 = toPoints(data2);

  const pathFrom = pts => 'M ' + pts.map(p=>`${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' L ');
  const areaFrom = pts => pathFrom(pts) + ` L ${pts[pts.length-1][0]},${H-padB} L ${pts[0][0]},${H-padB} Z`;

  let gridlines = '';
  for(let i=0;i<=4;i++){
    const y = padT + i*(H-padT-padB)/4;
    const val = Math.round(maxV * (1 - i/4));
    gridlines += `<line class="gridline" x1="${padL}" y1="${y}" x2="${W}" y2="${y}"></line>`;
    gridlines += `<text class="axis-label" x="0" y="${y+3}">${val}</text>`;
  }

  const dotsFor = (pts, color, label) => pts.map((p,i)=>`
    <circle class="dot" cx="${p[0]}" cy="${p[1]}" r="3" fill="${color}"
      data-title="Day ${i+1} · ${label}" data-value="${p[2].toLocaleString()} sessions"></circle>
  `).join('');

  lineSvg.innerHTML = `
    ${gridlines}
    <path class="area-fill" d="${areaFrom(pts1)}" fill="${lineSeries[0].color}"></path>
    <path class="line-path" d="${pathFrom(pts1)}" stroke="${lineSeries[0].color}"></path>
    <path class="line-path" d="${pathFrom(pts2)}" stroke="${lineSeries[1].color}"></path>
    ${dotsFor(pts1, lineSeries[0].color, 'New')}
    ${dotsFor(pts2, lineSeries[1].color, 'Returning')}
  `;

  lineSvg.querySelectorAll('.dot').forEach(dot=>{
    dot.addEventListener('mousemove', e => showTooltip(e, dot.dataset.title, dot.dataset.value));
    dot.addEventListener('mouseleave', hideTooltip);
  });
}
drawLineChart(30);

document.getElementById('rangeToggle').addEventListener('click', e=>{
  if(e.target.tagName !== 'BUTTON') return;
  document.querySelectorAll('#rangeToggle button').forEach(b=>b.classList.remove('active'));
  e.target.classList.add('active');
  drawLineChart(Number(e.target.dataset.range));
});

// ---------- Pie chart ----------
const pieSvg = document.getElementById('pieChart');
const pieLegendEl = document.getElementById('pieLegend');
function drawPieChart(){
  const total = CHANNELS.reduce((a,c)=>a+c.value,0);
  const cx=100, cy=100, r=80;
  let angle = -90;
  let paths = '';
  CHANNELS.forEach(c=>{
    const slice = (c.value/total) * 360;
    const start = angle;
    const end = angle + slice;
    const x1 = cx + r*Math.cos(start*Math.PI/180);
    const y1 = cy + r*Math.sin(start*Math.PI/180);
    const x2 = cx + r*Math.cos(end*Math.PI/180);
    const y2 = cy + r*Math.sin(end*Math.PI/180);
    const largeArc = slice > 180 ? 1 : 0;
    const color = getComputedColor(c.color);
    paths += `<path class="bar" d="M ${cx},${cy} L ${x1.toFixed(2)},${y1.toFixed(2)} A ${r},${r} 0 ${largeArc} 1 ${x2.toFixed(2)},${y2.toFixed(2)} Z"
      fill="${color}" data-title="${c.name}" data-value="${c.value}% of traffic" stroke="#1c2028" stroke-width="2"></path>`;
    angle = end;
  });
  pieSvg.innerHTML = paths;
  pieSvg.querySelectorAll('path').forEach(p=>{
    p.addEventListener('mousemove', e => showTooltip(e, p.dataset.title, p.dataset.value));
    p.addEventListener('mouseleave', hideTooltip);
  });
  pieLegendEl.innerHTML = CHANNELS.map(c=>`<span><span class="swatch" style="background:${getComputedColor(c.color)}"></span>${c.name} (${c.value}%)</span>`).join('');
}
function getComputedColor(varStr){
  // varStr like 'var(--a1)'
  const name = varStr.match(/--[a-z0-9]+/)[0];
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}
drawPieChart();

// ---------- Bar chart ----------
const barSvg = document.getElementById('barChart');
function drawBarChart(){
  const W=900, H=220, padL=30, padB=26, padT=10;
  const maxV = Math.max(...PRODUCTS.map(p=>p.units)) * 1.15;
  const gap = 24;
  const barW = (W - padL - gap*(PRODUCTS.length-1)) / PRODUCTS.length;
  const color = getComputedColor('var(--a1)');

  let gridlines = '';
  for(let i=0;i<=4;i++){
    const y = padT + i*(H-padT-padB)/4;
    const val = Math.round(maxV*(1-i/4));
    gridlines += `<line class="gridline" x1="${padL}" y1="${y}" x2="${W}" y2="${y}"></line>`;
    gridlines += `<text class="axis-label" x="0" y="${y+3}">${val}</text>`;
  }

  let bars = '';
  PRODUCTS.forEach((p,i)=>{
    const x = padL + i*(barW+gap);
    const h = (p.units/maxV) * (H-padT-padB);
    const y = H - padB - h;
    bars += `<rect class="bar" x="${x}" y="${y}" width="${barW}" height="${h}" fill="${color}"
      data-title="${p.name}" data-value="${p.units} units sold"></rect>`;
    bars += `<text class="axis-label" x="${x + barW/2}" y="${H-8}" text-anchor="middle">${p.name.split(' ')[0]}</text>`;
  });

  barSvg.innerHTML = gridlines + bars;
  barSvg.querySelectorAll('.bar').forEach(b=>{
    b.addEventListener('mousemove', e => showTooltip(e, b.dataset.title, b.dataset.value));
    b.addEventListener('mouseleave', hideTooltip);
  });
}
drawBarChart();

// ---------- Table ----------
document.getElementById('tableBody').innerHTML = PAGES.map((p,i)=>`
  <tr>
    <td><span class="pill" style="background:${['#5eb1ba','#e0a458','#c86b85','#7c9cde','#5db38a'][i%5]}"></span>${p.page}</td>
    <td>${p.views}</td>
    <td>${p.time}</td>
    <td>${p.bounce}</td>
  </tr>
`).join('');
