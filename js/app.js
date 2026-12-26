'use strict';
const L = window.ReviewLogic;
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store = {
  get(k, d){ try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v){ localStorage.setItem(k, JSON.stringify(v)); }
};
let reviews = store.get('rrs_reviews', []);
let library = store.get('rrs_library', []);
let selectedId = null;
const settings = store.get('rrs_settings', {});
if (settings.theme) document.documentElement.dataset.theme = settings.theme;
if (settings.business) { $('bizName').value = settings.business; $('qBiz').value = settings.business; }
if (settings.contact) $('contactInfo').value = settings.contact;
$('rDate').value = new Date().toISOString().slice(0, 10);

function save(){ store.set('rrs_reviews', reviews); store.set('rrs_library', library); }
function stars(n){ return '★'.repeat(n) + '☆'.repeat(5 - n); }

async function copyText(text, btn){
  try { await navigator.clipboard.writeText(text); }
  catch { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
  if (btn) { const old = btn.textContent; btn.textContent = 'Copied ✓'; setTimeout(() => btn.textContent = old, 1500); }
}
function messageBox(text, label){
  const div = document.createElement('div'); div.className = 'reply-box';
  div.innerHTML = esc(text) + '<div class="row"></div>';
  const row = div.querySelector('.row');
  const c = document.createElement('button'); c.textContent = 'Copy'; c.onclick = () => copyText(text, c);
  const s = document.createElement('button'); s.textContent = 'Save to library';
  s.onclick = () => { library.unshift({ id: 'l' + Date.now(), label, text }); save(); renderLibrary(); s.textContent = 'Saved ✓'; };
  row.append(c, s); return div;
}

function renderDashboard(){
  const a = L.analytics(reviews);
  $('stats').innerHTML = [
    [a.total, 'total reviews'], [a.average ? a.average + ' ★' : '—', 'average rating'],
    [a.responseRate + '%', 'response rate'], [a.unanswered, 'unanswered'],
    [a.urgent, 'urgent 1–2★ unanswered'],
    [a.sentiment.positive + ' / ' + a.sentiment.negative, 'positive / negative']
  ].map(([v, l]) => `<div class="stat"><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('');
  $('distBars').innerHTML = [5,4,3,2,1].map(s => {
    const pct = a.total ? Math.round(a.distribution[s] / a.total * 100) : 0;
    return `<div class="bar-row"><span>${s}★</span><div class="bar" role="img" aria-label="${a.distribution[s]} ${s}-star reviews (${pct}%)"><i style="width:${pct}%"></i></div><span>${a.distribution[s]} (${pct}%)</span></div>`;
  }).join('');
  $('topicList').innerHTML = a.topTopics.length
    ? '<p><strong>Most-mentioned themes:</strong> ' + a.topTopics.map(t => `${esc(t.topic)} (${t.count})`).join(' · ') + '</p>' : '';
}

function renderReviews(){
  const f = $('filterSel').value, q = $('searchBox').value.toLowerCase();
  const list = reviews.filter(r => {
    const a = L.analyzeReview(r.text, r.stars);
    if (f === 'unanswered' && r.responded) return false;
    if (f === 'urgent' && !(r.stars <= 2 && !r.responded)) return false;
    if ((f === 'positive' || f === 'negative') && a.sentiment !== f) return false;
    return !q || (r.name + ' ' + r.text).toLowerCase().includes(q);
  });
  $('reviewList').innerHTML = list.length ? '' : '<li class="hint">No reviews yet — add one, import, or load sample data.</li>';
  list.forEach(r => {
    const a = L.analyzeReview(r.text, r.stars);
    const li = document.createElement('li');
    if (r.id === selectedId) li.className = 'selected';
    li.innerHTML = `<div><span class="stars" aria-label="${r.stars} stars">${stars(r.stars)}</span>
      <strong>${esc(r.name)}</strong><span class="badge ${a.sentiment}">${a.sentiment}</span>
      ${r.responded ? '<span class="badge">responded ✓</span>' : '<span class="badge">unanswered</span>'}</div>
      <p>${esc(r.text)}</p>
      <p class="meta">${esc(r.source)}${r.date ? ' · ' + esc(r.date) : ''}${a.topics.length ? ' · ' + a.topics.map(t => esc(t.topic)).join(', ') : ''}</p>
      <div class="row"></div>`;
    const row = li.querySelector('.row');
    const sel = document.createElement('button'); sel.textContent = 'Analyse & reply';
    sel.onclick = () => selectReview(r.id);
    const tog = document.createElement('button'); tog.textContent = r.responded ? 'Mark unanswered' : 'Mark responded';
    tog.onclick = () => { r.responded = !r.responded; save(); renderAll(); };
    const del = document.createElement('button'); del.textContent = 'Delete'; del.className = 'danger';
    del.onclick = () => { reviews = reviews.filter(x => x.id !== r.id); if (selectedId === r.id) selectedId = null; save(); renderAll(); };
    row.append(sel, tog, del);
    $('reviewList').appendChild(li);
  });
}

function selectReview(id){
  selectedId = id;
  const r = reviews.find(x => x.id === id); if (!r) return;
  const a = L.analyzeReview(r.text, r.stars);
  $('selectedInfo').innerHTML = `Selected: <strong>${esc(r.name)}</strong> · ${r.stars}★ · “${esc(r.text)}”`;
  $('analysisBox').innerHTML = `<p><strong>Sentiment:</strong> ${a.sentiment} (score ${a.score}) ·
    <strong>Urgency:</strong> ${a.urgency} · <strong>Suggested tone:</strong> ${a.suggestedTone}
    ${a.keywords.length ? '· <strong>Keywords:</strong> ' + a.keywords.map(esc).join(', ') : ''}
    ${a.topics.length ? '<br><strong>Themes:</strong> ' + a.topics.map(t => esc(t.topic)).join(', ') : ''}</p>`;
  $('toneSel').value = a.suggestedTone;
  $('playbookList').innerHTML = L.deescalationPlaybook(r.stars, a).map(s => `<li>${esc(s)}</li>`).join('');
  renderReviews();
  $('replyCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderLibrary(){
  $('libEmpty').style.display = library.length ? 'none' : '';
  $('libraryList').innerHTML = '';
  library.forEach(item => {
    const li = document.createElement('li');
    li.innerHTML = `<p class="meta">${esc(item.label)}</p><p>${esc(item.text)}</p><div class="row"></div>`;
    const row = li.querySelector('.row');
    const c = document.createElement('button'); c.textContent = 'Copy'; c.onclick = () => copyText(item.text, c);
    const d = document.createElement('button'); d.textContent = 'Delete'; d.className = 'danger';
    d.onclick = () => { library = library.filter(x => x.id !== item.id); save(); renderLibrary(); };
    row.append(c, d); $('libraryList').appendChild(li);
  });
}
function renderAll(){ renderDashboard(); renderReviews(); renderLibrary(); }

$('reviewForm').addEventListener('submit', e => {
  e.preventDefault();
  const r = { name: $('rName').value, stars: Number($('rStars').value), date: $('rDate').value,
    source: $('rSource').value, text: $('rText').value, responded: $('rResponded').checked };
  const errors = L.validateReview(r);
  $('formError').textContent = errors.join(' ');
  if (errors.length) return;
  reviews.unshift(L.normalize(r)); save(); renderAll();
  $('rText').value = ''; $('rName').value = '';
});
$('sampleBtn').onclick = () => { reviews = L.SAMPLE.map(L.normalize).concat(reviews); save(); renderAll(); };
$('importBtn').onclick = () => {
  const { reviews: imported, errors } = L.parseImport($('importText').value);
  reviews = imported.concat(reviews); save(); renderAll();
  $('importMsg').textContent = `Imported ${imported.length} review(s).` + (errors.length ? ' Issues: ' + errors.join(' ') : '');
  if (imported.length) $('importText').value = '';
};
$('filterSel').onchange = renderReviews;
$('searchBox').oninput = renderReviews;

$('genReplyBtn').onclick = () => {
  const r = reviews.find(x => x.id === selectedId);
  const out = $('replyOut'); out.innerHTML = '';
  if (!r) { out.innerHTML = '<p class="error">Select a review first (Analyse &amp; reply).</p>'; return; }
  const business = $('bizName').value.trim();
  store.set('rrs_settings', { ...store.get('rrs_settings', {}), business, contact: $('contactInfo').value.trim() });
  const replies = L.generateReplies({ business, customer: r.name, stars: r.stars, text: r.text,
    tone: $('toneSel').value, language: $('langSel').value, contact: $('contactInfo').value });
  replies.forEach((text, i) => out.appendChild(messageBox(text, `Reply option ${i + 1} · ${r.stars}★ · ${$('toneSel').value} · ${$('langSel').value}`)));
  const note = document.createElement('p'); note.className = 'hint';
  note.textContent = 'Personalise before posting — mention one specific detail from their visit. Never offer anything in exchange for changing a review.';
  out.appendChild(note);
};

$('genReqBtn').onclick = () => {
  const res = L.requestMessages({ business: $('qBiz').value, customer: $('qName').value,
    service: $('qService').value, link: $('qLink').value, channel: $('qChannel').value,
    language: $('qLang').value, timing: $('qTiming').value });
  $('qError').textContent = res.errors.join(' ');
  const out = $('reqOut'); out.innerHTML = '';
  if (res.errors.length) return;
  store.set('rrs_settings', { ...store.get('rrs_settings', {}), business: $('qBiz').value.trim() });
  const advice = document.createElement('p');
  advice.innerHTML = `<strong>Timing:</strong> ${esc(res.timingAdvice)}<br><strong>Ethics:</strong> ${esc(res.ethics)}`;
  out.appendChild(advice);
  res.messages.forEach((m, i) => out.appendChild(messageBox(m, `Review request ${i + 1} · ${$('qChannel').value} · ${$('qLang').value}`)));
  if ($('qChannel').value === 'whatsapp') {
    const p = document.createElement('p'); p.className = 'hint';
    p.textContent = 'Tip: paste into WhatsApp, or save the customer\'s number and send from WhatsApp Business with a quick-reply template.';
    out.appendChild(p);
  }
};

function download(name, content, type){
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type })); a.download = name; a.click();
  URL.revokeObjectURL(a.href);
}
$('exportJson').onclick = () => download('reviews.json', JSON.stringify(reviews, null, 2), 'application/json');
$('exportCsv').onclick = () => download('reviews.csv', L.toCSV(reviews), 'text/csv');
$('clearBtn').onclick = () => { if (confirm('Delete all reviews? Saved library stays.')) { reviews = []; selectedId = null; save(); renderAll(); } };

function syncThemeBtn(){
  const dark = document.documentElement.dataset.theme === 'dark';
  $('themeToggle').textContent = dark ? '☀️ Light' : '🌙 Dark';
  $('themeToggle').setAttribute('aria-pressed', String(dark));
}
$('themeToggle').onclick = () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  store.set('rrs_settings', { ...store.get('rrs_settings', {}), theme: next });
  syncThemeBtn();
};
$('playbookList').innerHTML = L.deescalationPlaybook(2, null).map(s => `<li>${esc(s)}</li>`).join('');
syncThemeBtn(); renderAll();
