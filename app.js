// ViralTube Lab — static site (GitHub Pages). Data: data.json (scanner roz banata hai).
const state = {special:'today', fmt:'All', min:0, cat:'All', size:0, q:'', sort:'growth', saved:false};
let ALL = [], META = {};

const FILTERS = [
  ['today','🔥','आज के Viral','24 घंटे में सबसे तेज़'],
  ['top10','🏅','आज का Top 10','share करने लायक list'],
  ['shorts','⚡','Shorts Viral','छोटी videos वाले'],
  ['long','🎬','Long Video Viral','बड़ी videos वाले'],
  ['growth10k','📈','+10 हज़ार Subs','एक दिन में'],
  ['growth1l','🚀','+1 लाख Subs','एक दिन में धमाका'],
  ['new','🌱','नए Channels','5 महीने से छोटे'],
  ['outliers','💥','Outlier Videos','subs से 5 गुना views'],
  ['thumbnails','🖼️','Viral Thumbnails','देखकर idea लो'],
  ['hashtags','🏷️','Viral Hashtags','अभी trend में चल रहे'],
  ['titles','🏆','Viral Titles','सबसे ज़्यादा views वाले'],
  ['descriptions','📝','Viral Descriptions','viral videos की description'],
];
const VIRAL_VIEWS = ['hashtags','titles','descriptions','outliers','thumbnails','top10'];
const WARN = `<div class="warn">⚠️ <b>ध्यान दो:</b> दूसरों का title/description शब्द-दर-शब्द copy मत करो — ` +
  `सिर्फ़ idea लो और अपने शब्दों में लिखो, वरना YouTube channel पर problem कर सकता है।</div>`;
const FMTS = [['All','सभी'],['Shorts','⚡ Shorts'],['Long','🎬 Long']];
const MINS = [[0,'Growth: कोई भी'],[10000,'+10 हज़ार/दिन'],[20000,'+20 हज़ार/दिन'],
              [40000,'+40 हज़ार/दिन'],[50000,'+50 हज़ार/दिन'],[100000,'+1 लाख/दिन'],
              [500000,'+5 लाख/दिन'],[1000000,'+10 लाख/दिन'],[2000000,'+20 लाख/दिन']];
const SIZES = [[0,'सभी size',0,Infinity],[1,'🌱 0–10 हज़ार',0,10000],
               [2,'🌱 10–50 हज़ार',10000,50000],[3,'50 हज़ार–1 लाख',50000,100000],
               [4,'1–10 लाख',100000,1000000],[5,'10 लाख+',1000000,Infinity]];
const COLORS = ['#e62117','#ff6b35','#2563eb','#0a8a3a','#7c3aed','#ff2e63','#f59e0b'];
const LS_KEY = 'viraltube_saved';

const fmtN = n => n == null ? '—'
  : n >= 1e7 ? (n/1e7).toFixed(2) + ' करोड़'
  : n >= 1e5 ? (n/1e5).toFixed(2) + ' लाख'
  : n >= 1e3 ? (n/1e3).toFixed(1) + ' हज़ार' : '' + n;
const esc = s => (s || '').replace(/[&<>"']/g,
  c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// Raw YouTube topic category -> dostana naam
function friendlyCat(raw) {
  const c = (raw || 'General').toLowerCase();
  if (/kids|children|animation|cartoon/.test(c)) return '🧒 Kids';
  if (/comedy|humor|funny/.test(c)) return '😂 Comedy';
  if (/music|bhajan|song/.test(c)) return '🎵 Bhajan/Music';
  if (/game|gaming|video game/.test(c)) return '🎮 Gaming';
  if (/tech|computer|software|knowledge|education|science/.test(c)) return '💻 Tech/Education';
  if (/food|cooking|recipe|cuisine/.test(c)) return '🍳 Cooking/Food';
  if (/film|movie|cinema|trailer/.test(c)) return '🎬 Film';
  if (/sport|cricket/.test(c)) return '🏏 Sports';
  if (/news|politic/.test(c)) return '📰 News';
  if (/animal|pet/.test(c)) return '🐶 Animals';
  if (/dance/.test(c)) return '💃 Dance';
  if (/story|literature|book/.test(c)) return '📖 Story';
  if (/entertainment|tv|television|show/.test(c)) return '🎭 Entertainment';
  if (/society|people|vlog|lifestyle|health|fitness|beauty|fashion/.test(c)) return '🌟 Lifestyle';
  if (/vehicle|car|auto/.test(c)) return '🚗 Vehicles';
  if (/religion|spiritual/.test(c)) return '🙏 Bhajan/Music';
  return '✨ ' + (raw || 'General');
}
function categories() {
  const counts = {};
  ALL.forEach(c => { const k = friendlyCat(c.category); counts[k] = (counts[k] || 0) + 1; });
  return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 12);
}
const viralVideos = () => (META.viral_videos && META.viral_videos.length)
  ? META.viral_videos : (META.viral_titles || []);

function savedSet() {
  try { return new Set(JSON.parse(localStorage.getItem(LS_KEY) || '[]')); }
  catch (e) { return new Set(); }
}
function toggleSave(id, ev) {
  if (ev) ev.stopPropagation();
  const s = savedSet();
  s.has(id) ? s.delete(id) : s.add(id);
  localStorage.setItem(LS_KEY, JSON.stringify([...s]));
  render();
}
function setSpecial(k) { state.special = k; state.saved = false; render(); }
function toggleSaved() { state.saved = !state.saved; render(); }

function filtered() {
  const saved = savedSet();
  const size = SIZES[state.size] || SIZES[0];
  let list = ALL.filter(c => {
    if (state.saved && !saved.has(c.id)) return false;
    if (!state.saved && !state.q) {
      if (state.special === 'shorts' && !(c.format === 'Shorts' || c.format === 'Dono')) return false;
      if (state.special === 'long' && !(c.format === 'Long' || c.format === 'Dono')) return false;
      if (state.special === 'growth10k' && (c.growth_1d || 0) < 10000) return false;
      if (state.special === 'growth1l' && (c.growth_1d || 0) < 100000) return false;
      if (state.special === 'new' && !(c.age_days != null && c.age_days < 150)) return false;
    }
    if (state.fmt !== 'All' && !(c.format === state.fmt || c.format === 'Dono')) return false;
    if ((c.growth_1d || 0) < state.min) return false;
    if (state.cat !== 'All' && friendlyCat(c.category) !== state.cat) return false;
    if (!((c.subscribers || 0) >= size[2] && (c.subscribers || 0) < size[3])) return false;
    if (state.q) {
      const q = state.q.toLowerCase();
      if (!(c.name.toLowerCase().includes(q)
            || friendlyCat(c.category).toLowerCase().includes(q)
            || (c.category || '').toLowerCase().includes(q))) return false;
    }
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
  document.getElementById('catChips').innerHTML =
    `<button class="chip ${state.cat === 'All' ? 'active' : ''}" onclick="state.cat='All';render()">सभी (${ALL.length})</button>`
    + categories().map(([k, n]) =>
      `<button class="chip ${state.cat === k ? 'active' : ''}" data-cat="${esc(k)}"
        onclick="state.cat=this.dataset.cat;render()">${esc(k)} (${n})</button>`).join('');
  document.getElementById('sizeChips').innerHTML = SIZES.map(([k, t]) =>
    `<button class="chip ${state.size === k ? 'active' : ''}" onclick="state.size=${k};render()">${t}</button>`).join('');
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

function copyText(text, btn) {
  const done = () => { if (btn) { const old = btn.textContent; btn.textContent = '✅ Copy हो गया';
    btn.classList.add('done');
    setTimeout(() => { btn.textContent = old; btn.classList.remove('done'); }, 1800); } };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
  } else fallbackCopy(text, done);
}
function fallbackCopy(text, done) {
  const ta = document.createElement('textarea');
  ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); done(); } catch (e) {}
  document.body.removeChild(ta);
}
const fmtTag = f => f === 'Shorts' ? '<span class="tag shorts">Shorts</span>'
  : '<span class="tag long">Long</span>';
const chanTag = f => f === 'Shorts' ? '<span class="tag shorts">Shorts</span>'
  : f === 'Long' ? '<span class="tag long">Long</span>'
  : '<span class="tag dono">Shorts+Long</span>';
const ageText = c => c.age_days == null ? '' : c.age_days < 30 ? c.age_days + ' दिन पुराना'
  : Math.round(c.age_days / 30) + ' महीने पुराना';
const emptyViral = what => `<div class="empty">😕 अभी ${what} का data नहीं है।<br>
  Scanner अगली बार चलेगा (रोज़ सुबह automatic) तो यहाँ दिखेगा।<br>
  अगर अभी-अभी update किया है, तो GitHub पर <b>Actions → Run workflow</b> एक बार चला दो।</div>`;

function channelCard(c, i, rank) {
  const initial = esc((c.name || '?').replace(/^DEMO\s*/, '').trim().charAt(0).toUpperCase() || '?');
  const ava = c.thumbnail ? `<img src="${esc(c.thumbnail)}" alt="" loading="lazy">` : initial;
  const isSaved = savedSet().has(c.id);
  const age = ageText(c);
  const big = state.saved ? ' bigrowth' : '';
  return `<div class="chan" onclick="openDetail('${esc(c.id)}')" title="Channel की detail देखो">
    ${rank != null ? `<div class="rank">${rank}</div>` : ''}
    <div class="ava" style="background:${COLORS[i % COLORS.length]}">${ava}</div>
    <div><h3>${esc(c.name)} ${chanTag(c.format)}
      ${c.is_demo ? '<span class="tag demo">DEMO</span>' : ''}</h3>
    <div class="meta">👥 <b>${fmtN(c.subscribers)}</b> subscribers •
      <span class="growth${big}">▲ +${fmtN(c.growth_1d)} आज</span> •
      <span class="growth${big}">▲ +${fmtN(c.growth_7d)} 7 दिन</span><br>
      ▶️ ${fmtN(c.views)} views • ${esc(friendlyCat(c.category))} ${age ? '• 🌱 ' + age : ''}<br>
      <span style="color:#e62117;font-weight:700">👉 Detail देखने के लिए tap करो</span></div></div>
    <button class="save ${isSaved ? 'on' : ''}" onclick="toggleSave('${esc(c.id)}',event)">
      ${isSaved ? '⭐ Saved' : '☆ Save'}</button></div>`;
}

function top10List() {
  const withGrowth = ALL.filter(c => c.growth_1d != null);
  if (withGrowth.length >= 3) {
    return {list: [...withGrowth].sort((a, b) => b.growth_1d - a.growth_1d).slice(0, 10),
            byGrowth: true};
  }
  return {list: [...ALL].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 10),
          byGrowth: false};
}
function shareTop10(btn) {
  const {list, byGrowth} = top10List();
  const lines = list.map((c, i) => `${i + 1}. ${c.name} — ${fmtN(c.subscribers)} subs`
    + (byGrowth ? ` (▲ +${fmtN(c.growth_1d)} आज)` : ` (▶️ ${fmtN(c.views)} views)`));
  const text = `🔥 ViralTube Lab — आज का Top 10\n` + lines.join('\n')
    + `\nपूरी list: ${location.href.split('#')[0]}`;
  if (navigator.share) {
    navigator.share({title: 'ViralTube Lab — आज का Top 10', text}).catch(() => {});
  } else copyText(text, btn);
}

function renderViral(kind) {
  const el = document.getElementById('list');
  if (kind === 'top10') {
    const {list, byGrowth} = top10List();
    el.innerHTML = `<h2 class="secttl">🏅 आज का Top 10</h2>`
      + (byGrowth ? '' : `<div class="warn">ℹ️ Growth के नंबर अभी बन रहे हैं (scanner को कुछ दिन चलना होगा),
          इसलिए आज की list सबसे ज़्यादा views वाले channels से बनी है।</div>`)
      + (list.length
        ? `<button class="sharebtn" onclick="shareTop10(this)">📤 Top 10 Share करो</button>`
          + list.map((c, i) => channelCard(c, i, i + 1)).join('')
        : emptyViral('Top 10'));
    return;
  }
  if (kind === 'outliers') {
    const outs = META.outlier_videos || [];
    el.innerHTML = `<h2 class="secttl">💥 Outlier Videos — subscribers से 5 गुना ज़्यादा views!</h2>`
      + `<div class="warn">💡 छोटा channel, बड़ा धमाका — यही videos देखकर समझो कि क्या चला।
         Title/thumbnail का idea लो, copy मत करो।</div>`
      + (outs.length ? outs.map(v =>
          `<div class="chan" style="cursor:default">
           ${v.thumbnail ? `<img class="vthumb" src="${esc(v.thumbnail)}" alt="" loading="lazy">` : ''}
           <div><h3><a href="${esc(v.url)}" target="_blank" rel="noopener">${esc(v.title)}</a>
            ${fmtTag(v.format)} ${v.is_demo ? '<span class="tag demo">DEMO</span>' : ''}</h3>
           <div class="meta">📺 ${esc(v.channel)} • 👥 ${fmtN(v.subscribers)} subs<br>
            ▶️ <b>${fmtN(v.views)}</b> views &nbsp;<span class="ratio">💥 ${v.ratio}x</span></div></div></div>`).join('')
        : emptyViral('outlier videos'));
    return;
  }
  if (kind === 'thumbnails') {
    const vids = viralVideos();
    el.innerHTML = `<h2 class="secttl">🖼️ Viral Thumbnails — देखकर idea लो</h2>`
      + (vids.length ? `<div class="thumbgrid">` + vids.map(v =>
          `<a class="thumb" href="${esc(v.url)}" target="_blank" rel="noopener">
           ${v.thumbnail ? `<img src="${esc(v.thumbnail)}" alt="" loading="lazy">`
                          : `<div class="noimg">▶️</div>`}
           <div class="tb"><h4>${esc(v.title)} ${v.is_demo ? '<span class="tag demo">DEMO</span>' : ''}</h4>
           <div class="meta">📺 ${esc(v.channel)}<br>▶️ <b>${fmtN(v.views)}</b> views ${fmtTag(v.format)}</div></div></a>`).join('')
        + `</div>` : emptyViral('viral thumbnails'));
    return;
  }
  if (kind === 'hashtags') {
    const tags = META.viral_hashtags || [];
    el.innerHTML = `<h2 class="secttl">🏷️ Viral Hashtags — अभी trend में</h2>` + WARN
      + (tags.length ? `<div class="hashgrid">` + tags.map((t, i) =>
          `<div class="hash"><b>${esc(t.tag)}</b> ${t.is_demo ? '<span class="tag demo">DEMO</span>' : ''}
           <div class="meta">${t.count} videos में • ▶️ ${fmtN(t.views)} views</div>
           <button class="copy" onclick="copyText(META.viral_hashtags[${i}].tag,this)">📋 Copy करो</button></div>`).join('')
        + `</div><p style="margin-top:14px"><button class="copy" onclick="copyText(META.viral_hashtags.slice(0,15).map(t=>t.tag).join(' '),this)">📋 Top 15 hashtags एक साथ copy करो</button></p>`
        : emptyViral('viral hashtags'));
    return;
  }
  if (kind === 'titles') {
    const titles = META.viral_titles || [];
    el.innerHTML = `<h2 class="secttl">🏆 Viral Titles — सबसे ज़्यादा views वाले</h2>` + WARN
      + (titles.length ? titles.map((t, i) =>
          `<div class="vitem"><h3><a href="${esc(t.url)}" target="_blank" rel="noopener">${esc(t.title)}</a>
           ${fmtTag(t.format)} ${t.is_demo ? '<span class="tag demo">DEMO</span>' : ''}</h3>
           <div class="meta">📺 ${esc(t.channel)} • ▶️ <b>${fmtN(t.views)}</b> views</div>
           <button class="copy" onclick="copyText(META.viral_titles[${i}].title,this)">📋 Title copy करो</button>
           ${(t.tags && t.tags.length)
             ? `<button class="copy" onclick="copyText((META.viral_titles[${i}].tags||[]).join(', '),this)">🏷️ Tags copy करो</button>` : ''}
           </div>`).join('')
        : emptyViral('viral titles'));
    return;
  }
  const descs = META.viral_descriptions || [];
  el.innerHTML = `<h2 class="secttl">📝 Viral Descriptions</h2>` + WARN
    + (descs.length ? descs.map((d, i) =>
        `<div class="vitem"><h3><a href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.title)}</a>
         ${fmtTag(d.format)} ${d.is_demo ? '<span class="tag demo">DEMO</span>' : ''}</h3>
         <div class="meta">📺 ${esc(d.channel)} • ▶️ <b>${fmtN(d.views)}</b> views</div>
         <div class="desc">${esc(d.description)}</div>
         <button class="copy" onclick="copyText(META.viral_descriptions[${i}].description,this)">📋 Copy करो</button></div>`).join('')
      : emptyViral('viral descriptions'));
}

function openDetail(id) {
  const c = ALL.find(x => x.id === id);
  if (!c) return;
  const top = (META.channel_top_videos || {})[id]
    || viralVideos().filter(v => v.channel_id === id).slice(0, 3);
  const isSaved = savedSet().has(c.id);
  const age = ageText(c);
  document.getElementById('detail').innerHTML = `<div class="sheet">
    <button class="backbtn" onclick="closeDetail()">⬅️ वापस</button>
    <h2>${esc(c.name)} ${chanTag(c.format)} ${c.is_demo ? '<span class="tag demo">DEMO</span>' : ''}</h2>
    <div class="meta">${esc(friendlyCat(c.category))}${age ? ' • 🌱 ' + age : ''}</div>
    <div class="detailgrid">
      <div class="dstat"><b>${fmtN(c.subscribers)}</b><span>Subscribers</span></div>
      <div class="dstat"><b>${fmtN(c.views)}</b><span>कुल Views</span></div>
      <div class="dstat"><b class="growth">▲ +${fmtN(c.growth_1d)}</b><span>आज की growth</span></div>
      <div class="dstat"><b class="growth">▲ +${fmtN(c.growth_7d)}</b><span>7 दिन की growth</span></div>
      <div class="dstat"><b>${fmtN(c.video_count)}</b><span>Videos डाली हैं</span></div>
      <div class="dstat"><b>${esc(c.format)}</b><span>Shorts / Long</span></div>
    </div>
    <p>
      <button class="save ${isSaved ? 'on' : ''}" onclick="toggleSave('${esc(c.id)}',event);openDetail('${esc(c.id)}')">
        ${isSaved ? '⭐ Saved है' : '☆ Save करो'}</button>
      <a href="${esc(c.url)}" target="_blank" rel="noopener"><button class="copy">▶️ YouTube पर खोलो</button></a>
    </p>
    <h3 class="secttl">🏆 इस channel की top viral videos</h3>
    ${top && top.length ? top.map(v =>
      `<div class="chan" style="cursor:default">
       ${v.thumbnail ? `<img class="vthumb" src="${esc(v.thumbnail)}" alt="" loading="lazy">` : ''}
       <div><h3><a href="${esc(v.url)}" target="_blank" rel="noopener">${esc(v.title)}</a> ${fmtTag(v.format)}</h3>
       <div class="meta">▶️ <b>${fmtN(v.views)}</b> views</div></div></div>`).join('')
      : `<div class="empty">इस channel की videos अभी scanner के पास नहीं हैं।<br>
         Scanner रोज़ नई videos लाता है, कल फिर देखना।</div>`}
  </div>`;
  document.getElementById('detail').classList.add('open');
  window.scrollTo(0, 0);
}
function closeDetail() {
  document.getElementById('detail').classList.remove('open');
  document.getElementById('detail').innerHTML = '';
}

function searchExtras() {
  if (!state.q) return '';
  const q = state.q.toLowerCase().replace(/^#/, '');
  const vids = viralVideos().filter(v =>
    (v.title || '').toLowerCase().includes(q)
    || (v.channel || '').toLowerCase().includes(q)
    || (v.tags || []).join(' ').toLowerCase().includes(q)).slice(0, 20);
  const tags = (META.viral_hashtags || []).filter(t =>
    t.tag.toLowerCase().includes(q)).slice(0, 15);
  let html = '';
  if (tags.length) {
    html += `<h2 class="secttl">🏷️ मिलते-जुलते Hashtags</h2><div class="hashgrid">`
      + tags.map(t => `<div class="hash"><b>${esc(t.tag)}</b>
          <div class="meta">▶️ ${fmtN(t.views)} views</div></div>`).join('') + `</div><br>`;
  }
  if (vids.length) {
    html += `<h2 class="secttl">🎬 मिलती-जुलती Viral Videos</h2>`
      + vids.map(v => `<div class="chan" style="cursor:default">
          ${v.thumbnail ? `<img class="vthumb" src="${esc(v.thumbnail)}" alt="" loading="lazy">` : ''}
          <div><h3><a href="${esc(v.url)}" target="_blank" rel="noopener">${esc(v.title)}</a>
           ${fmtTag(v.format)} ${v.is_demo ? '<span class="tag demo">DEMO</span>' : ''}</h3>
          <div class="meta">📺 ${esc(v.channel)} • ▶️ <b>${fmtN(v.views)}</b> views</div></div></div>`).join('');
  }
  return html;
}

function render() {
  renderControls();
  renderStats();
  const el = document.getElementById('list');
  if (!state.saved && !state.q && VIRAL_VIEWS.includes(state.special)) {
    renderViral(state.special); return;
  }
  if (!ALL.length) {
    el.innerHTML = `<div class="empty">😕 अभी कोई data नहीं है।<br>
      Scanner पहली बार चलेगा तो viral channels यहाँ दिखेंगे।<br>
      Growth के नंबर 2–7 दिन scanner चलने के बाद सही दिखेंगे।</div>`;
    return;
  }
  const chans = filtered();
  let html = '';
  if (state.saved) {
    const savedChans = ALL.filter(c => savedSet().has(c.id));
    const g1 = savedChans.reduce((s, c) => s + (c.growth_1d || 0), 0);
    const g7 = savedChans.reduce((s, c) => s + (c.growth_7d || 0), 0);
    html += `<h2 class="secttl">⭐ मेरे Saved Channels</h2>`;
    if (savedChans.length) {
      html += `<div class="savedsum">⭐ <b>${savedChans.length}</b> channels save हैं<br>
        📈 आज कुल growth: <b class="growth">▲ +${fmtN(g1)}</b> subscribers<br>
        📈 7 दिन में कुल: <b class="growth">▲ +${fmtN(g7)}</b> subscribers</div>`;
    }
  }
  if (state.q) html += `<h2 class="secttl">🔍 "${esc(state.q)}" के channels</h2>`;
  html += chans.length
    ? chans.map((c, i) => channelCard(c, i)).join('')
    : `<div class="empty">😕 इस filter में अभी कोई channel नहीं मिला।<br>
       दूसरा filter चुनकर देखो।</div>`;
  html += searchExtras();
  el.innerHTML = html;
}

document.getElementById('q').addEventListener('input', e => { state.q = e.target.value.trim(); render(); });
document.getElementById('sort').addEventListener('change', e => { state.sort = e.target.value; render(); });

fetch('data.json', {cache: 'no-store'})
  .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .then(data => { META = data || {}; ALL = data.channels || []; render(); })
  .catch(() => { ALL = []; META = {}; render(); });
