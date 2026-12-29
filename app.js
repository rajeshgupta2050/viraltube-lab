// ViralTube Lab — static site (GitHub Pages). Data: data.json (scanner roz banata hai).
const state = {special:'today', fmt:'All', min:0, cat:'All', size:0, age:0, dead:60, newborn:20, q:'', sort:'growth', saved:false};
let ALL = [], META = {};

const FILTERS = [
  ['fastgrow','🚀','नए + Fast Grow Channels','नए channel, सबसे तेज़ growth — एक tap में'],
  ['newborn','🌱','बिल्कुल नए धमाका','20 दिन के अंदर बने, धमाकेदार subscribers'],
  ['tools','🧰','Tools — सब एक जगह','Thumbnail download • Title • Tags • Description copy'],
  ['today','🔥','आज के Viral','24 घंटे में सबसे तेज़'],
  ['top10','🏅','आज का Top 10','share करने लायक list'],
  ['shorts','⚡','Shorts Viral','छोटी videos वाले'],
  ['long','🎬','Long Video Viral','बड़ी videos वाले'],
  ['growth10k','📈','+10 हज़ार Subs','एक दिन में'],
  ['growth1l','🚀','+1 लाख Subs','एक दिन में धमाका'],
  ['new','🌱','नए Channels','5 महीने से छोटे'],
  ['dead','💤','सोए हुए / Dead Channels','महीनों से upload बंद'],
  ['outliers','💥','Outlier Videos','subs से 5 गुना views'],
  ['thumbnails','🖼️','Viral Thumbnails','देखकर idea लो'],
  ['hashtags','🏷️','Viral Hashtags','अभी trend में चल रहे'],
  ['titles','🏆','Viral Titles','सबसे ज़्यादा views वाले'],
  ['descriptions','📝','Viral Descriptions','viral videos की description'],
];
const VIRAL_VIEWS = ['hashtags','titles','descriptions','outliers','thumbnails','top10','tools'];
const WARN = `<div class="warn">⚠️ <b>ध्यान दो:</b> दूसरों का title/description शब्द-दर-शब्द copy मत करो — ` +
  `सिर्फ़ idea लो और अपने शब्दों में लिखो, वरना YouTube channel पर problem कर सकता है।</div>`;
const FMTS = [['All','सभी'],['Shorts','⚡ Shorts'],['Long','🎬 Long']];
const MINS = [[0,'Growth: कोई भी'],[10000,'+10 हज़ार/दिन'],[20000,'+20 हज़ार/दिन'],
              [40000,'+40 हज़ार/दिन'],[50000,'+50 हज़ार/दिन'],[100000,'+1 लाख/दिन'],
              [500000,'+5 लाख/दिन'],[1000000,'+10 लाख/दिन'],[2000000,'+20 लाख/दिन']];
const SIZES = [[0,'सभी size',0,Infinity],[1,'🌱 0–10 हज़ार',0,10000],
               [2,'🌱 10–50 हज़ार',10000,50000],[3,'50 हज़ार–1 लाख',50000,100000],
               [4,'1–10 लाख',100000,1000000],[5,'10 लाख+',1000000,Infinity]];
const AGES = [[0,'सभी उम्र'],[7,'7 दिन के अंदर'],[10,'10 दिन के अंदर'],
              [20,'20 दिन के अंदर'],[30,'30 दिन के अंदर'],
              [90,'3 महीने से छोटे'],[150,'5 महीने से छोटे'],[365,'1 साल से छोटे']];
const NEWBORNS = [[7,'7 दिन के अंदर बने'],[10,'10 दिन के अंदर बने'],
                  [20,'20 दिन के अंदर बने'],[30,'30 दिन के अंदर बने']];
const subsPerDay = c => c.subs_per_day != null ? c.subs_per_day
  : (c.age_days == null ? null : Math.round((c.subscribers || 0) / Math.max(c.age_days, 1)));
const newbornCount = () => ALL.filter(c => c.age_days != null && c.age_days <= 20).length;
const DEADS = [[60,'2 महीने+ से upload नहीं'],[120,'4 महीने+ से upload नहीं'],
               [180,'6 महीने+ से upload नहीं'],[365,'1 साल+ से upload नहीं']];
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
function setSpecial(k) {
  state.special = k; state.saved = false;
  if (k === 'fastgrow') { state.age = 150; state.sort = 'growth'; }
  else if (k === 'newborn') { state.age = 0; state.sort = 'growth'; }
  else if (k === 'new') state.age = 150;
  else state.age = 0;  // doosre views me purana age filter na atke (Dead khaali ho jayega)
  if (k === 'dead') state.sort = 'subs';  // bade soye channel pehle
  render();
}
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
      if (state.special === 'new' && !(c.age_days != null && c.age_days <= (state.age || 150))) return false;
      if (state.special === 'fastgrow' && !(c.age_days != null && c.age_days <= (state.age || 150))) return false;
      if (state.special === 'newborn' && !(c.age_days != null && c.age_days <= state.newborn)) return false;
      if (state.special === 'dead'
          && !(c.days_since_upload != null && c.days_since_upload >= state.dead)) return false;
    }
    if (state.age && !(c.age_days != null && c.age_days <= state.age)) return false;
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
  if (!state.saved && !state.q && state.special === 'newborn' && state.sort === 'growth') {
    // Bilkul naye: roz ke average subscribers (velocity) sabse zyada pehle
    list.sort((a, b) => ((subsPerDay(b) ?? -Infinity) - (subsPerDay(a) ?? -Infinity))
      || ((b.subscribers || 0) - (a.subscribers || 0)));
    return list;
  }
  if (!state.saved && !state.q && state.special === 'fastgrow' && state.sort === 'growth') {
    // Fast Grow: growth_1d, phir growth_7d, phir views/subs (growth kal se aayegi)
    const ratio = c => (c.views || 0) / Math.max(c.subscribers || 0, 1);
    list.sort((a, b) =>
      ((b.growth_1d ?? -Infinity) - (a.growth_1d ?? -Infinity))
      || ((b.growth_7d ?? -Infinity) - (a.growth_7d ?? -Infinity))
      || (ratio(b) - ratio(a)) || ((b.views || 0) - (a.views || 0)));
    return list;
  }
  const key = {growth:'growth_1d', growth7:'growth_7d', views:'views', subs:'subscribers'}[state.sort];
  list.sort((a, b) => (b[key] || 0) - (a[key] || 0));
  return list;
}

function renderControls() {
  document.getElementById('cards').innerHTML =
    FILTERS.map(([k, ic, t, d]) =>
      `<div class="card ${(k === 'fastgrow' || k === 'newborn' || k === 'tools') ? 'big ' : ''}${state.special === k && !state.saved ? 'active' : ''}" onclick="setSpecial('${k}')">
       <div class="ic">${ic}</div><h3>${t}</h3><p>${k === 'newborn'
         ? `20 दिन के अंदर बने • अभी ${newbornCount()} channels मिले` : d}</p></div>`).join('')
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
  document.getElementById('ageChips').innerHTML = AGES.map(([k, t]) =>
    `<button class="chip ${state.age === k ? 'active' : ''}" onclick="state.age=${k};render()">${t}</button>`).join('');
  document.getElementById('newbornChips').innerHTML = NEWBORNS.map(([k, t]) =>
    `<button class="chip ${state.newborn === k && state.special === 'newborn' && !state.saved ? 'active' : ''}"
      onclick="state.newborn=${k};setSpecial('newborn')">${t}</button>`).join('');
  document.getElementById('deadChips').innerHTML = DEADS.map(([k, t]) =>
    `<button class="chip ${state.dead === k && state.special === 'dead' && !state.saved ? 'active' : ''}"
      onclick="state.dead=${k};setSpecial('dead')">${t}</button>`).join('');
  document.getElementById('sort').value = state.sort;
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
const ageText = c => c.age_days == null ? '' : c.age_days <= 30 ? c.age_days + ' दिन पुराना'
  : Math.round(c.age_days / 30) + ' महीने पुराना';
const bandText = d => d == null ? '' : d < 30 ? d + ' दिन से बंद'
  : d < 365 ? Math.round(d / 30) + ' महीने से बंद'
  : (Math.floor(d / 365) + ' साल' + (Math.round((d % 365) / 30) ? ' ' + Math.round((d % 365) / 30) + ' महीने' : '') + ' से बंद');
const lastUploadLine = c => c.days_since_upload == null ? ''
  : `<br><span class="deadline">💤 आखिरी upload: ${esc(c.last_upload || '')} • ${bandText(c.days_since_upload)}</span>`;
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
      ${c.age_days != null && c.age_days <= 30 && subsPerDay(c) != null
        ? `<span class="ratio">🔥 ~${fmtN(subsPerDay(c))} subs/दिन</span> •` : ''}
      <span class="growth${big}">▲ +${fmtN(c.growth_1d)} आज</span> •
      <span class="growth${big}">▲ +${fmtN(c.growth_7d)} 7 दिन</span><br>
      ▶️ ${fmtN(c.views)} views • ${esc(friendlyCat(c.category))} ${age ? '• 🌱 ' + age : ''}${lastUploadLine(c)}<br>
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

// ---------- 🧰 Tools: thumbnail download, title/tags/description extract ----------
const TOOL = {input:'', videoId:null, channelId:null, handle:null, title:'', author:'',
              error:'', loading:false, scanner:null};
const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const CHANNEL_ID_RE = /^UC[A-Za-z0-9_-]{22}$/;

function parseToolUrl(input) {
  let s = (input || '').trim();
  if (!s) return null;
  if (VIDEO_ID_RE.test(s)) return {videoId: s};
  if (CHANNEL_ID_RE.test(s)) return {channelId: s};
  if (/^@[A-Za-z0-9._-]{3,}$/.test(s)) return {handle: s.slice(1)};
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
  let u;
  try { u = new URL(s); } catch (e) { return null; }
  const host = u.hostname.toLowerCase().replace(/^(www\.|m\.|music\.)/, '');
  const parts = u.pathname.split('/').filter(Boolean);
  if (host === 'youtu.be') {
    return VIDEO_ID_RE.test(parts[0] || '') ? {videoId: parts[0]} : null;
  }
  if (host !== 'youtube.com' && host !== 'youtube-nocookie.com') return null;
  if (parts[0] === 'watch') {
    const v = u.searchParams.get('v') || '';
    return VIDEO_ID_RE.test(v) ? {videoId: v} : null;
  }
  if (['shorts','live','embed','v'].includes(parts[0])) {
    return VIDEO_ID_RE.test(parts[1] || '') ? {videoId: parts[1]} : null;
  }
  if (parts[0] === 'channel') {
    return CHANNEL_ID_RE.test(parts[1] || '') ? {channelId: parts[1]} : null;
  }
  if ((parts[0] || '').startsWith('@') && parts[0].length > 3) {
    return {handle: parts[0].slice(1)};
  }
  if (['c','user'].includes(parts[0]) && parts[1]) return {handle: parts[1]};
  return null;
}
const extractVideoId = input => (parseToolUrl(input) || {}).videoId || null;
const extractChannelId = input => (parseToolUrl(input) || {}).channelId || null;

function thumbnailUrls(id) {
  const base = `https://i.ytimg.com/vi/${id}/`;
  return [
    {key:'maxresdefault', label:'🖼️ HD Download (1280×720)', url: base + 'maxresdefault.jpg'},
    {key:'sddefault', label:'SD Download (640×480)', url: base + 'sddefault.jpg'},
    {key:'hqdefault', label:'HQ Download (480×360)', url: base + 'hqdefault.jpg'},
    {key:'mqdefault', label:'MQ Download (320×180)', url: base + 'mqdefault.jpg'},
  ];
}
function thumbFallback(img) {
  // maxres na ho to YouTube chhoti placeholder image deta hai — agla size try karo
  const sizes = thumbnailUrls(img.dataset.vid);
  let i = parseInt(img.dataset.idx || '0', 10);
  const next = () => {
    i += 1;
    if (i >= sizes.length) { img.onerror = null; img.onload = null; return; }
    img.dataset.idx = String(i);
    img.src = sizes[i].url;
  };
  img.onerror = next;
  img.onload = () => { if (img.naturalWidth && img.naturalWidth <= 120 && i < sizes.length - 1) next(); };
  next();
}
const oembedUrl = id => 'https://www.youtube.com/oembed?url='
  + encodeURIComponent('https://www.youtube.com/watch?v=' + id) + '&format=json';
const hashtagsFromText = text => [...new Set(
  ((text || '').match(/#[^\s#.,!?;:()\[\]{}<>"']+/g) || [])
    .map(t => t.toLowerCase()))];

function findScannerVideo(id) {
  const pools = [META.viral_videos, META.viral_titles,
                 META.viral_descriptions, META.outlier_videos];
  let found = null;
  pools.forEach(pool => (pool || []).forEach(v => {
    if (extractVideoId(v.url || '') !== id) return;
    found = found || {title:'', channel:'', views:null, format:'', tags:[], description:''};
    if (v.title && !found.title) found.title = v.title;
    if (v.channel && !found.channel) found.channel = v.channel;
    if (v.views != null && found.views == null) found.views = v.views;
    if (v.format && !found.format) found.format = v.format;
    if (v.tags && v.tags.length && !found.tags.length) found.tags = v.tags;
    if (v.description && !found.description) found.description = v.description;
  }));
  if (found) found.hashtags = hashtagsFromText(found.title + '\n' + found.description);
  return found;
}

// ---------- 💰 Monetization check (public nishaniyon par based) ----------
function monetizationVerdict(c) {
  if (c.monetization && c.monetization.status) return c.monetization;
  const subs = c.subscribers || 0, views = c.views || 0;
  const days = c.days_since_upload;
  const recent = days != null && days <= 90;
  const signals = {subs_1000: subs >= 1000, subs_500: subs >= 500,
                   recent_upload: recent, strong_views: views >= 100000};
  if (subs < 1000) return {status:'not', label:'❌ Not Monetized', signals,
    reason:'1000 subscribers से कम हैं — ads वाला monetization अभी eligible नहीं है.'
      + (subs >= 500 ? ' 500+ होने से fan funding (Super Thanks/membership) मिल सकता है.'
                     : ' 500 subscribers पर fan funding का पहला step खुलता है.')};
  if (days != null && days > 90) return {status:'possibly', label:'⚠️ Possibly Monetized', signals,
    reason:'Subscribers बड़े हैं, पर channel पर लंबे समय से upload बंद है — पहले monetized रहा होगा, अब बंद हो सकता है.'};
  if (recent && views >= 100000) return {status:'likely', label:'✅ Likely Monetized', signals,
    reason:'1000+ subscribers, हाल में upload और मज़बूत views — monetization की सारी बड़ी निशानियाँ मिलती हैं.'};
  return {status:'possibly', label:'⚠️ Possibly Monetized', signals,
    reason:'Subscribers 1000+ हैं, पर बाकी निशानियाँ (recent upload / views) अभी पूरी पक्की नहीं हैं.'};
}
const normName = s => (s || '').toLowerCase().replace(/^@/, '').replace(/[^a-z0-9\u0900-\u097f]/g, '');
function findChannelInPool(parsed) {
  if (!parsed) return null;
  if (parsed.channelId) return ALL.find(c => c.id === parsed.channelId) || null;
  if (parsed.handle) {
    const h = normName(parsed.handle);
    return ALL.find(c => normName(c.name) === h)
        || ALL.find(c => normName(c.name).includes(h) || h.includes(normName(c.name))) || null;
  }
  if (parsed.videoId) {
    const sc = findScannerVideo(parsed.videoId);
    // scanner video se channel_id mile to wahi channel
    const pools = [META.viral_videos, META.viral_titles, META.outlier_videos];
    for (const pool of pools) {
      const v = (pool || []).find(x => extractVideoId(x.url || '') === parsed.videoId);
      if (v && v.channel_id) {
        const c = ALL.find(x => x.id === v.channel_id);
        if (c) return c;
      }
      if (v && v.channel) {
        const c = ALL.find(x => normName(x.name) === normName(v.channel));
        if (c) return c;
      }
    }
    if (sc && sc.channel) {
      return ALL.find(x => normName(x.name) === normName(sc.channel)) || null;
    }
  }
  return null;
}
function monetizationHtml(c) {
  const manual = `<div class="toolhint">👀 खुद भी देखो: channel पर <b>Join</b> (membership) या
    <b>Super Thanks</b> button, और लंबी video पर <b>ads</b> — ये monetization की मज़बूत निशानी हैं।
    (Ads अकेले पक्का सबूत नहीं, YouTube कभी-कभी non-monetized video पर भी ads चला देता है।)</div>`;
  if (!c) {
    return `<h3 class="secttl" style="margin-top:18px">💰 Monetization Check</h3>
      <div class="empty">ℹ️ ये channel अभी हमारी scanner list में नहीं है, इसलिए इसका result
        हम नहीं बनाएँगे — अंदाज़े से गलत बताने से अच्छा है सच बताना।<br>
        Scanner रोज़ नए channels जोड़ता है, कुछ दिन में ये भी आ सकता है।<br>
        तब तक निशानियाँ खुद देखो: <b>1000+ subscribers</b>, हाल में upload,
        <b>Join / Super Thanks</b> button, video पर ads।</div>` + manual;
  }
  const v = monetizationVerdict(c);
  const tick = ok => ok ? '✅' : '❌';
  const s = v.signals || {};
  return `<h3 class="secttl" style="margin-top:18px">💰 Monetization Check — ${esc(c.name)}</h3>
    <div class="tooltitle" style="font-size:19px">${esc(v.label)}</div>
    <div class="meta" style="margin-top:6px">${esc(v.reason)}</div>
    <div class="desc">${tick(s.subs_1000)} 1000+ subscribers (ads के लिए) — अभी <b>${fmtN(c.subscribers)}</b>
${tick(s.subs_500)} 500+ subscribers (fan funding के लिए)
${tick(s.recent_upload)} पिछले 90 दिन में upload${c.last_upload ? ` — आखिरी: ${esc(c.last_upload)}` : ' — अभी पता नहीं'}
${tick(s.strong_views)} मज़बूत कुल views — <b>${fmtN(c.views)}</b> views, ${fmtN(c.video_count)} videos</div>
    <div class="toolhint">ये result public निशानियों पर based है, जैसे बाकी checker sites बताती हैं।
      100% पक्का status सिर्फ़ channel मालिक को अपने YouTube Studio में दिखता है।</div>` + manual;
}

async function downloadThumb(url, filename, btn) {
  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error(r.status);
    const blob = await r.blob();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    if (btn) { const old = btn.textContent; btn.textContent = '✅ Download हो गया';
      setTimeout(() => { btn.textContent = old; }, 1800); }
  } catch (e) {
    // Browser download rok de to image naye tab me kholo — long-press karke save hoga
    window.open(url, '_blank');
  }
}

function toolResultHtml() {
  if (TOOL.error) return `<div class="empty">😕 ${esc(TOOL.error)}</div>`;
  if (TOOL.channelId) {
    return `<h3 class="secttl">📺 Channel मिल गया</h3>
      <div class="tooltitle">Channel ID: ${esc(TOOL.channelId)}</div>
      <button class="copy" onclick="copyText(TOOL.channelId,this)">📋 Channel ID copy करो</button>
      <a href="https://www.youtube.com/channel/${esc(TOOL.channelId)}" target="_blank" rel="noopener">
        <button class="copy">▶️ Channel खोलो</button></a>
      <div class="toolhint">Video का thumbnail/title निकालना हो तो उस video का link paste करो।</div>`
      + monetizationHtml(findChannelInPool({channelId: TOOL.channelId}));
  }
  if (TOOL.handle) {
    const c = findChannelInPool({handle: TOOL.handle});
    return `<h3 class="secttl">📺 Channel: @${esc(TOOL.handle)}</h3>
      <button class="copy" onclick="copyText('@'+TOOL.handle,this)">📋 Handle copy करो</button>
      <a href="https://www.youtube.com/@${esc(TOOL.handle)}" target="_blank" rel="noopener">
        <button class="copy">▶️ Channel खोलो</button></a>`
      + monetizationHtml(c);
  }
  if (!TOOL.videoId) return '';
  const sizes = thumbnailUrls(TOOL.videoId);
  const sc = TOOL.scanner;
  let html = `<h3 class="secttl">🖼️ Thumbnail Download</h3>
    <img class="toolthumb" data-vid="${esc(TOOL.videoId)}" data-idx="0"
      src="${esc(sizes[0].url)}" alt="Video thumbnail" onerror="thumbFallback(this)"
      onload="if(this.naturalWidth&&this.naturalWidth<=120)thumbFallback(this)">
    <div class="thumbsizes">${sizes.map(s =>
      `<button class="copy" onclick="downloadThumb('${s.url}','thumbnail-${TOOL.videoId}-${s.key}.jpg',this)">${s.label}</button>`).join('')}
    </div>
    <div class="toolhint">Download न हो तो image नए tab में खुलेगी — उस पर देर तक दबाकर (long-press) Save कर लो।
      कुछ videos में HD thumbnail होता ही नहीं, तब छोटा size काम करेगा।</div>
    <h3 class="secttl" style="margin-top:18px">🏷️ Title Extract</h3>`;
  if (TOOL.loading) html += `<div class="empty">⏳ Title निकाल रहे हैं…</div>`;
  else if (TOOL.title) {
    html += `<div class="tooltitle">${esc(TOOL.title)}</div>
      ${TOOL.author ? `<div class="meta" style="margin-top:6px">📺 Channel: <b>${esc(TOOL.author)}</b></div>` : ''}
      <button class="copy" onclick="copyText(TOOL.title,this)">📋 Title copy करो</button>`;
  } else {
    html += `<div class="empty">😕 Title नहीं निकल पाया — video private, age-restricted या
      हटाया गया हो सकता है। Thumbnail ऊपर से फिर भी download कर सकते हो।</div>`;
  }
  html += `<h3 class="secttl" style="margin-top:18px">🏷️ Tags • 📝 Description • # Hashtags</h3>`;
  if (sc && (sc.tags.length || sc.description || sc.hashtags.length)) {
    html += `<div class="warn">✅ ये video हमारे scanner की list में मिला — नीचे वाला data वहीं से है।</div>`;
    if (sc.tags.length) {
      html += `<div class="desc">${esc(sc.tags.join(', '))}</div>
        <button class="copy" onclick="copyText((TOOL.scanner.tags||[]).join(', '),this)">🏷️ Tags copy करो</button>`;
    }
    if (sc.hashtags.length) {
      html += `<div class="desc">${esc(sc.hashtags.join(' '))}</div>
        <button class="copy" onclick="copyText((TOOL.scanner.hashtags||[]).join(' '),this)"># Hashtags copy करो</button>`;
    }
    if (sc.description) {
      html += `<div class="desc">${esc(sc.description)}</div>
        <button class="copy" onclick="copyText(TOOL.scanner.description,this)">📝 Description copy करो</button>`;
    }
  } else {
    html += `<div class="empty">ℹ️ इस video के tags/description हमारे scanner के पास नहीं हैं।<br>
      Tags और description सिर्फ़ scanner वाली viral videos के मिलते हैं — YouTube ये जानकारी
      बाहर सबको नहीं देता, इसलिए हम अंदाज़ा नहीं लगाएँगे।<br>
      नीचे <b>Viral Hashtags / Titles / Descriptions</b> वाले buttons से तैयार copy मिलेगी।</div>`;
  }
  html += monetizationHtml(findChannelInPool({videoId: TOOL.videoId})
    || (TOOL.author ? ALL.find(x => normName(x.name) === normName(TOOL.author)) : null));
  return html;
}

async function runTool() {
  const input = document.getElementById('toolUrl');
  TOOL.input = input ? input.value.trim() : TOOL.input;
  const parsed = parseToolUrl(TOOL.input);
  TOOL.title = ''; TOOL.author = ''; TOOL.error = ''; TOOL.scanner = null;
  TOOL.videoId = null; TOOL.channelId = null; TOOL.handle = null; TOOL.loading = false;
  if (!parsed) {
    TOOL.error = 'ये YouTube video/channel का link नहीं लग रहा। Video खोलकर Share → Copy link करके यहाँ paste करो।';
    renderToolsResult(); return;
  }
  if (parsed.channelId) { TOOL.channelId = parsed.channelId; renderToolsResult(); return; }
  if (parsed.handle) { TOOL.handle = parsed.handle; renderToolsResult(); return; }
  TOOL.videoId = parsed.videoId;
  TOOL.scanner = findScannerVideo(TOOL.videoId);
  if (TOOL.scanner && TOOL.scanner.title) {
    TOOL.title = TOOL.scanner.title; TOOL.author = TOOL.scanner.channel || '';
  }
  TOOL.loading = true;
  renderToolsResult();
  try {
    const r = await fetch(oembedUrl(TOOL.videoId));
    if (!r.ok) throw new Error(r.status);
    const data = await r.json();
    if (data.title) TOOL.title = data.title;
    if (data.author_name) TOOL.author = data.author_name;
  } catch (e) {
    // Title na mile to bhi thumbnail + scanner data chalta rahega
  }
  TOOL.loading = false;
  renderToolsResult();
}
function renderToolsResult() {
  const el = document.getElementById('toolResult');
  if (el) el.innerHTML = toolResultHtml();
}

function renderTools() {
  const el = document.getElementById('list');
  el.innerHTML = `<h2 class="secttl">🧰 Tools — सब कुछ एक ही जगह</h2>
    <div class="toolsbox">
      <label for="toolUrl">🔗 YouTube video / channel का link paste करो</label>
      <div class="toolrow">
        <input type="url" id="toolUrl" placeholder="Video link, channel link या @handle paste करो"
          value="${esc(TOOL.input)}" onkeydown="if(event.key==='Enter')runTool()">
        <button class="toolbtn" onclick="runTool()">🔍 निकालो</button>
      </div>
      <div class="toolhint">Watch, Shorts, Live, youtu.be — सब तरह के link चलेंगे।
        Video link से thumbnail download + title मिलेगा। Channel link/@handle से
        💰 Monetization Check होगा (channel हमारी scanner list में हो तो)।</div>
      <div class="toolresult" id="toolResult">${toolResultHtml()}</div>
    </div>
    <h3 class="secttl">⚡ तैयार Viral Copy — एक tap में</h3>
    <div class="toolgrid">
      <div class="toolquick" onclick="setSpecial('hashtags')"><span>🏷️</span>Viral Hashtags<small>trend वाले, copy button के साथ</small></div>
      <div class="toolquick" onclick="setSpecial('titles')"><span>🏆</span>Viral Titles + Tags<small>title और tags दोनों copy</small></div>
      <div class="toolquick" onclick="setSpecial('descriptions')"><span>📝</span>Viral Descriptions<small>description copy करो</small></div>
      <div class="toolquick" onclick="setSpecial('thumbnails')"><span>🖼️</span>Viral Thumbnails<small>देखकर idea लो</small></div>
    </div>` + WARN + `
    <div class="warn">💰 <b>Monetization Check कैसे काम करता है:</b><br>
      ऊपर channel/video का link paste करो — अगर channel हमारी scanner list में है,
      तो subscribers, recent upload और views जैसी <b>public निशानियों</b> से
      ✅ Likely Monetized / ❌ Not Monetized / ⚠️ Possibly का result मिलेगा,
      बिल्कुल बाकी checker sites की तरह।<br>
      बस इतना याद रखो: 100% पक्का status सिर्फ़ channel मालिक को अपने
      YouTube Studio में दिखता है, इसलिए result को मज़बूत अंदाज़ा समझो।</div>`;
}

function renderViral(kind) {
  if (kind === 'tools') { renderTools(); return; }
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
      <div class="dstat"><b>🔥 ~${fmtN(subsPerDay(c))}</b><span>subs/दिन (औसत रफ़्तार)</span></div>
      <div class="dstat"><b>${esc(c.format)}</b><span>Shorts / Long</span></div>
      <div class="dstat"><b>${c.last_upload ? esc(c.last_upload) : 'अभी पता नहीं'}</b><span>💤 आखिरी upload</span></div>
      <div class="dstat"><b>${c.days_since_upload != null ? bandText(c.days_since_upload) : 'scanner check करेगा'}</b><span>upload बंद हुए</span></div>
    </div>
    <p>
      <button class="save ${isSaved ? 'on' : ''}" onclick="toggleSave('${esc(c.id)}',event);openDetail('${esc(c.id)}')">
        ${isSaved ? '⭐ Saved है' : '☆ Save करो'}</button>
      <a href="${esc(c.url)}" target="_blank" rel="noopener"><button class="copy">▶️ YouTube पर खोलो</button></a>
    </p>
    ${monetizationHtml(c)}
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
  if (!state.saved && !state.q && state.special === 'fastgrow') {
    html += `<h2 class="secttl">🚀 नए + Fast Grow Channels</h2>`;
    if (!ALL.some(c => c.growth_1d != null)) {
      html += `<div class="warn">ℹ️ Growth के नंबर कल से आएँगे (scanner को रोज़ चलना होगा)।
        अभी नए channels views के हिसाब से लगे हैं — कल से सबसे तेज़ बढ़ने वाले सबसे ऊपर होंगे।</div>`;
    }
  }
  if (!state.saved && !state.q && state.special === 'newborn') {
    html += `<h2 class="secttl">🌱 बिल्कुल नए धमाका — ${state.newborn} दिन के अंदर बने channels</h2>
      <div class="warn">💡 ये channel अभी-अभी बने हैं और पहले से धमाकेदार subscribers ले चुके हैं।
        सबसे ऊपर वो, जिनकी <b>रोज़ की औसत रफ़्तार (subs/दिन)</b> सबसे ज़्यादा है।
        Scanner रोज़ नए channels जोड़ता रहेगा।</div>`;
  }
  if (!state.saved && !state.q && state.special === 'dead') {
    html += `<h2 class="secttl">💤 सोए हुए / Dead Channels</h2>
      <div class="warn">ℹ️ ये वो channels हैं जिन पर महीनों से कोई video upload नहीं हुई।
        <b>Demonetize है या नहीं, ये YouTube बाहर नहीं बताता</b> — यहाँ सिर्फ़ upload बंद होना दिखता है।
        बड़े channels पहले दिख रहे हैं।</div>`;
  }
  html += chans.length
    ? chans.map((c, i) => channelCard(c, i)).join('')
    : (!state.saved && !state.q && state.special === 'newborn')
      ? `<div class="empty">🌱 अभी ${state.newborn} दिन के अंदर बना कोई channel नहीं मिला।<br>
         Scanner रोज़ सुबह नए channels ढूँढता है — कल फिर देखना, या ऊपर 30 दिन वाला option चुनो।</div>`
    : (!state.saved && !state.q && state.special === 'dead')
      ? `<div class="empty">💤 अभी सोए हुए channels का data नहीं है।<br>
         Scanner चलेगा तो हर channel की आखिरी upload date check करके यहाँ दिखाएगा।<br>
         अगर अभी-अभी update किया है, तो GitHub पर <b>Actions → Run workflow</b> एक बार चला दो।</div>`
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
