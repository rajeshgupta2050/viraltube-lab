// ViralTube Lab — static site (GitHub Pages). Data: data.json (scanner roz banata hai).
const state = {special:'today', fmt:'All', min:0, q:'', sort:'growth', saved:false};
let ALL = [], META = {};

const FILTERS = [
  ['today','🔥','आज के Viral','24 घंटे में सबसे तेज़'],
  ['shorts','⚡','Shorts Viral','छोटी videos वाले'],
  ['long','🎬','Long Video Viral','बड़ी videos वाले'],
  ['growth10k','📈','+10 हज़ार Subs','एक दिन में'],
  ['growth1l','🚀','+1 लाख Subs','एक दिन में धमाका'],
  ['new','🌱','नए Channels','5 महीने से छोटे'],
];
const FMTS = [['All','सभी'],['Shorts','⚡ Shorts'],['Long','🎬 Long']];
const MINS = [[0,'Growth: कोई भी'],[10000,'+10 हज़ार/दिन'],[50000,'+50 हज़ार/दिन'],
              [100000,'+1 लाख/दिन'],[1000000,'+10 लाख/दिन']];
const COLORS = ['#e62117','#ff6b35','#2563eb','#0a8a3a','#7c3aed','#ff2e63','#f59e0b'];
const LS_KEY = 'viraltube_saved';

const fmtN = n => n == null ? '—'
  : n >= 1e7 ? (n/1e7).toFixed(2) + ' करोड़'
  : n >= 1e5 ? (n/1e5).toFixed(2) + ' लाख'
  : n >= 1e3 ? (n/1e3).toFixed(1) + ' हज़ार' : '' + n;
const esc = s => (s || '').replace(/[&<>"']/g,
  c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function savedSet() {
  try { return new Set(JSON.parse(localStorage.getItem(LS_KEY) || '[]')); }
  catch (e) { return new Set(); }
}
function toggleSave(id) {
  const s = savedSet();
  s.has(id) ? s.delete(id) : s.add(id);
  localStorage.setItem(LS_KEY, JSON.stringify([...s]));
  render();
}
function setSpecial(k) { state.special = k; state.saved = false; render(); }
function toggleSaved() { state.saved = !state.saved; render(); }

function filtered() {
  const saved = savedSet();
  let list = ALL.filter(c => {
    if (state.saved && !saved.has(c.id)) return false;
    if (!state.saved) {
      if (state.special === 'shorts' && !(c.format === 'Shorts' || c.format === 'Dono')) return false;
      if (state.special === 'long' && !(c.format === 'Long' || c.format === 'Dono')) return false;
      if (state.special === 'growth10k' && (c.growth_1d || 0) < 10000) return false;
      if (state.special === 'growth1l' && (c.growth_1d || 0) < 100000) return false;
      if (state.special === 'new' && !(c.age_days != null && c.age_days < 150)) return false;
    }
    if (state.fmt !== 'All' && !(c.format === state.fmt || c.format === 'Dono')) return false;
    if ((c.growth_1d || 0) < state.min) return false;
    if (state.q && !c.name.toLowerCase().includes(state.q.toLowerCase())) return false;
    return true;
  });
  const key = {growth:'growth_1d', growth7:'growth_7d', views:'views', subs:'subscribers'}[state.sort];
  list.sort((a, b) => (b[key] || 0) - (a[key] || 0));
  return list;
}

function renderControls() {
  document.getElementById('cards').innerHTML =
    FILTERS.map(([k, ic, t, d]) =>
      `<div class="card ${state.special === k && !state.saved ? 'active' : ''}" onclick="setSpecial('${k}')">
       <div class="ic">${ic}</div><h3>${t}</h3><p>${d}</p></div>`).join('')
    + `<div class="card ${state.saved ? 'active' : ''}" onclick="toggleSaved()">
       <div class="ic">⭐</div><h3>Saved Channels</h3><p>मेरी watchlist</p></div>`;
  document.getElementById('fmtChips').innerHTML = FMTS.map(([k, t]) =>
    `<button class="chip ${state.fmt === k ? 'active' : ''}" onclick="state.fmt='${k}';render()">${t}</button>`).join('');
  document.getElementById('growthChips').innerHTML = MINS.map(([k, t]) =>
    `<button class="chip ${state.min === k ? 'active' : ''}" onclick="state.min=${k};render()">${t}</button>`).join('');
}

function renderStats() {
  const viral = ALL.filter(c => (c.growth_1d || 0) >= 10000).length;
  const demo = ALL.filter(c => c.is_demo).length;
  const last = (META.generated_at || '').slice(0, 10) || '—';
  document.getElementById('stats').innerHTML =
    `<div class="stat"><b>${ALL.length}</b><span>Channels save</span></div>
     <div class="stat"><b>${viral}</b><span>आज Viral (10K+/दिन)</span></div>
     <div class="stat"><b>${savedSet().size}</b><span>⭐ Saved</span></div>
     <div class="stat"><b>${last}</b><span>आखिरी scan</span></div>`
    + (demo ? `<div class="stat"><b>DEMO</b><span>${demo} demo channels (नमूना data)</span></div>` : '');
}

function render() {
  renderControls();
  renderStats();
  const chans = filtered();
  const el = document.getElementById('list');
  if (!ALL.length) {
    el.innerHTML = `<div class="empty">😕 अभी कोई data नहीं है।<br>
      Scanner पहली बार चलेगा तो viral channels यहाँ दिखेंगे।<br>
      Growth के नंबर 2–7 दिन scanner चलने के बाद सही दिखेंगे।</div>`;
    return;
  }
  if (!chans.length) {
    el.innerHTML = `<div class="empty">😕 इस filter में अभी कोई channel नहीं मिला।<br>
      दूसरा filter चुनकर देखो।</div>`;
    return;
  }
  const saved = savedSet();
  el.innerHTML = chans.map((c, i) => {
    const initial = esc((c.name || '?').replace(/^DEMO\s*/, '').trim().charAt(0).toUpperCase() || '?');
    const ava = c.thumbnail ? `<img src="${esc(c.thumbnail)}" alt="" loading="lazy">` : initial;
    const age = c.age_days == null ? '' : c.age_days < 30 ? c.age_days + ' दिन पुराना'
      : Math.round(c.age_days / 30) + ' महीने पुराना';
    const tag = c.format === 'Shorts' ? '<span class="tag shorts">Shorts</span>'
      : c.format === 'Long' ? '<span class="tag long">Long</span>'
      : '<span class="tag dono">Shorts+Long</span>';
    const isSaved = saved.has(c.id);
    return `<div class="chan">
      <div class="ava" style="background:${COLORS[i % COLORS.length]}">${ava}</div>
      <div><h3><a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.name)}</a>
        ${tag} ${c.is_demo ? '<span class="tag demo">DEMO</span>' : ''}</h3>
      <div class="meta">👥 <b>${fmtN(c.subscribers)}</b> subscribers •
        <span class="growth">▲ +${fmtN(c.growth_1d)} आज</span> •
        <span class="growth">▲ +${fmtN(c.growth_7d)} 7 दिन</span><br>
        ▶️ ${fmtN(c.views)} views • ${esc(c.category || '')} ${age ? '• 🌱 ' + age : ''}</div></div>
      <button class="save ${isSaved ? 'on' : ''}" onclick="toggleSave('${esc(c.id)}')">
        ${isSaved ? '⭐ Saved' : '☆ Save'}</button></div>`;
  }).join('');
}

document.getElementById('q').addEventListener('input', e => { state.q = e.target.value; render(); });
document.getElementById('sort').addEventListener('change', e => { state.sort = e.target.value; render(); });

fetch('data.json', {cache: 'no-store'})
  .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .then(data => { META = data || {}; ALL = data.channels || []; render(); })
  .catch(() => { ALL = []; META = {}; render(); });
