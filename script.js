// PAF Clicker - simple incremental game
'use strict';

// Game state (will be saved to localStorage)
const state = {
  score: 0,
  perClick: 1,
  items: {}, // key -> count
  lastTick: Date.now(),
  imageUrl: '',
  spinning: true
};

const SHOP_ITEMS = [
  { id: 'petit-ami', name: "Petit PAF", baseCost: 15, basePerSec: 0.1, desc: 'Un petit ami qui te fait des PAFs.' },
  { id: 'chaussette', name: "Chaussette magique", baseCost: 100, basePerSec: 1, desc: 'Une chaussette qui frotte et produit.' },
  { id: 'perroquet', name: "Perroquet", baseCost: 1100, basePerSec: 8, desc: 'Il cri PAF en boucle.' },
  { id: 'usine', name: "Mini-usine PAF", baseCost: 12000, basePerSec: 47, desc: 'Une usine minuscule mais efficace.' },
  { id: 'banque', name: "Banque de PAF", baseCost: 50000, basePerSec: 250, desc: 'Investit tes PAFs pour des intérêts.' },
  { id: 'branleur', name: "Branleur", baseCost: 300, basePerSec: 0, desc: 'Augmente ton PAF par clic.' },
  { id: 'paf-premium', name: "Paf Premium", baseCost: 20000, basePerSec: 0, desc: 'Augmente le multiplicateur global de PAF/s.' }
];

// Default image file placed in the project folder
const DEFAULT_IMAGE = '51Z5KRqcQDL._AC_SX466_-removebg-preview.png';

// Helpers
const $ = (sel) => document.querySelector(sel);
const fmt = (n) => {
  if (n >= 1e9) return (n/1e9).toFixed(2) + 'B';
  if (n >= 1e6) return (n/1e6).toFixed(2) + 'M';
  if (n >= 1e3) return (n/1e3).toFixed(1) + 'k';
  return Math.floor(n);
};

// Load/save
function load() {
  try {
    const raw = localStorage.getItem('pafclicker_v1');
    if (raw) {
      const obj = JSON.parse(raw);
      Object.assign(state, obj);
    }
  } catch (e) {
    console.warn('Load failed', e);
  }
}

function save() {
  try {
    state.lastTick = Date.now();
    localStorage.setItem('pafclicker_v1', JSON.stringify(state));
  } catch (e) {
    console.warn('Save failed', e);
  }
}

// Purchase cost formula (exponential growth)
function costFor(item, owned) {
  return Math.floor(item.baseCost * Math.pow(1.15, owned));
}

function totalCps() {
  // compute cps from items
  let cps = 0;
  for (const it of SHOP_ITEMS) {
    const owned = state.items[it.id] || 0;
    cps += owned * it.basePerSec;
  }
  // apply premium multiplier
  const premiumOwned = state.items['paf-premium'] || 0;
  const premiumMultiplier = 1 + premiumOwned * 0.05; // each premium adds +5% cps
  return cps * premiumMultiplier;
}

function renderShop() {
  const el = $('#items');
  el.innerHTML = '';
  for (const it of SHOP_ITEMS) {
    const owned = state.items[it.id] || 0;
    const cost = costFor(it, owned);

    const wrapper = document.createElement('div');
    wrapper.className = 'item';
    wrapper.innerHTML = `
      <div class="meta">
        <strong>${it.name}</strong>
        <div class="desc">${it.desc || ''}</div>
        <div class="count">Possédés: <span data-count="${it.id}">${owned}</span></div>
      </div>
      <div>
        <div style="text-align:right" class="price"> <span class="item-cost" data-cost="${it.id}">${fmt(cost)}</span> PAF</div>
        <button data-buy="${it.id}">Acheter</button>
      </div>
    `;

    el.appendChild(wrapper);
  }
  // update production area visuals
  renderProductionRows();
}

// Map item ids to small icon (emoji or fallback text)
const ITEM_ICONS = {
  'petit-ami': '👤',
  'chaussette': '🧦',
  'perroquet': '🦜',
  'usine': '🏭',
  'banque': '🏦',
  'branleur': '🖐️',
  'paf-premium': '💎'
};

function renderProductionRows(){
  // for each row-inner with data-row attribute, populate icons equal to owned count (capped)
  document.querySelectorAll('.row-inner[data-row]').forEach(el => {
    const id = el.getAttribute('data-row');
    const owned = state.items[id] || 0;
    el.innerHTML = '';
    const cap = 24; // max icons to show
    const show = Math.min(owned, cap);
    for(let i=0;i<show;i++){
      const d = document.createElement('div');
      d.className = 'prod-icon';
      d.textContent = ITEM_ICONS[id] || id[0];
        el.appendChild(d);
        // small bob animation shortly after insert
        requestAnimationFrame(() => d.classList.add('bob'));
    }
    if (owned > cap){
      const more = document.createElement('div');
      more.className = 'prod-count';
      more.textContent = '+' + (owned - cap);
      el.appendChild(more);
    }
  });
}

// Visual feedback when buying an item
function animateBuy(id){
  const btn = document.querySelector(`[data-buy="${id}"]`);
  if (!btn) return;
  // small press effect
  btn.classList.add('btn-press');
  setTimeout(()=> btn.classList.remove('btn-press'), 260);
  const itemEl = btn.closest('.item');
  if (itemEl){
    itemEl.classList.add('glow');
    setTimeout(()=> itemEl.classList.remove('glow'), 800);
  }
  const rect = btn.getBoundingClientRect();
  spawnConfettiAt(rect);
}

function spawnConfettiAt(rect){
  const root = document.body;
  const colors = ['#f1c40f','#e74c3c','#9b59b6','#2ecc71','#3498db'];
  for(let i=0;i<12;i++){
    const el = document.createElement('div');
    el.className = 'confetti-piece';
    el.style.background = colors[Math.floor(Math.random()*colors.length)];
    const x = rect.left + rect.width/2 + (Math.random()*80-40);
    const y = rect.top + rect.height/2 + (Math.random()*20-10);
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    const dx = (Math.random()*200-100) + 'px';
    const dy = (200 + Math.random()*200) + 'px';
    el.style.setProperty('--dx', dx);
    el.style.setProperty('--dy', dy);
    root.appendChild(el);
    requestAnimationFrame(()=> el.classList.add('confetti-animate'));
    el.addEventListener('animationend', ()=> el.remove());
  }
}

function updateUI() {
  $('#score').textContent = Math.floor(state.score);
  $('#perClick').textContent = state.perClick;
  const cpsVal = totalCps();
  $('#cps').textContent = cpsVal.toFixed(1);
  // update tab title with cps
  try { document.title = `PAF/s: ${cpsVal.toFixed(1)} — PAF Clicker`; } catch(e){}

  // disable buy buttons when not afford
  document.querySelectorAll('[data-buy]').forEach(btn => {
    const id = btn.getAttribute('data-buy');
    const owned = state.items[id] || 0;
    const item = SHOP_ITEMS.find(x=>x.id===id);
    const cost = costFor(item, owned);
    btn.disabled = state.score < cost;
  });

  // update counts
  SHOP_ITEMS.forEach(it => {
    const span = document.querySelector(`[data-count="${it.id}"]`);
    if (span) span.textContent = state.items[it.id] || 0;
  });

  // update dynamic prices in shop without re-rendering
  SHOP_ITEMS.forEach(it => {
    const owned = state.items[it.id] || 0;
    const cost = costFor(it, owned);
    const costEl = document.querySelector(`.item-cost[data-cost="${it.id}"]`);
    if (costEl) costEl.textContent = fmt(cost);
  });
}

function setImage(url) {
  const img = $('#spinner');
  if (!url) {
    // default placeholder: a subtle circle gradient when no image
    img.style.background = '';
    // try to use the bundled default image if available
    img.src = state.imageUrl || DEFAULT_IMAGE;
    img.alt = 'Image par défaut';
    return;
  }
  img.style.background = '';
  img.src = url;
}

function toggleSpin() {
  state.spinning = !state.spinning;
  const img = $('#spinner');
  if (state.spinning) img.classList.add('spinning'); else img.classList.remove('spinning');
  save();
}

function buyItem(id) {
  const it = SHOP_ITEMS.find(x=>x.id===id);
  const owned = state.items[id] || 0;
  const cost = costFor(it, owned);
  if (state.score >= cost) {
    state.score -= cost;
    state.items[id] = owned + 1;
    // small perk: every 10 'petit-ami', increase perClick
    if (id === 'petit-ami' && state.items[id] % 10 === 0) {
      state.perClick += 1;
    }
    // branleur increases perClick directly
    if (id === 'branleur') {
      state.perClick += 1; // each branleur +1 per click
    }
    // Paf Premium applies via multiplier in totalCps
    updateUI();
    save();
    renderProductionRows();
  }
}

// PAF click handler
function doClick() {
  state.score += state.perClick;
  // visual feedback
  const img = $('#spinner');
  if (img) {
    img.animate([
      { transform: 'scale(1)' },
      { transform: 'scale(0.96)' },
      { transform: 'scale(1)' }
    ], { duration: 140, easing: 'ease-out' });
  }
  // spawn splash effect at click point (use event from listener)
  // if called without coords, will default to center
  // (listener supplies coords)
  // spawnSplash will be called by the click listener with event coords
  updateUI();
}

// Create splash particles at the click point (relative to image)
function spawnSplash(x, y) {
  const container = document.getElementById('splashContainer');
  const img = document.getElementById('spinner');
  if (!container || !img) return;

  const rect = img.getBoundingClientRect();
  const clickX = x || (rect.left + rect.width / 2);
  const clickY = y || (rect.top + rect.height / 2);
  const localX = clickX - rect.left;
  const localY = clickY - rect.top;

  const count = 6; // fewer but bigger splashes
  for (let i = 0; i < count; i++) {
    const p = document.createElement('div');
    p.className = 'splash-particle';

    // make particle elongated
    const w = 12 + Math.random() * 24;
    const h = 6 + Math.random() * 14;
    p.style.width = w + 'px';
    p.style.height = h + 'px';
    p.style.left = (localX - w/2) + 'px';
    p.style.top = (localY - h/2) + 'px';

    // random direction and rotation
    const angle = (Math.random() * Math.PI * 2);
    const dist = 50 + Math.random() * 90;
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist;
    const rot = (Math.random() * 360) + 'deg';
    p.style.setProperty('--dx', dx + 'px');
    p.style.setProperty('--dy', dy + 'px');
    p.style.setProperty('--rot', rot);

    container.appendChild(p);
    requestAnimationFrame(() => p.classList.add('splash-animate'));
    p.addEventListener('animationend', () => p.remove());
  }
}

// Passive tick (apply cps)
function tick() {
  const now = Date.now();
  const dt = (now - state.lastTick) / 1000; // seconds
  if (dt <= 0) { state.lastTick = now; return; }
  const cps = totalCps();
  state.score += cps * dt;
  state.lastTick = now;
  updateUI();
}

// Setup UI events
function setup() {
  load();

  // initialize items
  for (const it of SHOP_ITEMS) {
    if (!state.items[it.id]) state.items[it.id] = 0;
  }

  renderShop();
  updateUI();

  // check login status and enforce login
  const overlay = document.getElementById('loginOverlay');
  const overlayLoginBtn = document.getElementById('overlayLoginBtn');
  fetch('/api/me').then(r=>r.json()).then(info=>{
    const userLabel = document.getElementById('userLabel');
    const loginBtn = document.getElementById('loginBtn');
    const logoutBtn = document.getElementById('logoutBtn');
    if (info.logged) {
      // user is logged: show name, enable admin controls if allowed
      hideOverlay();
      userLabel.textContent = info.user.username + (info.isAdmin? ' (admin)':'');
      loginBtn.style.display = 'none';
      logoutBtn.style.display = 'inline-block';
      if (info.isAdmin) showAdminControls();
    } else {
      // NOT logged: do not block the UI. show login button so user can choose to login.
      userLabel.textContent = '';
      loginBtn.style.display = 'inline-block';
      logoutBtn.style.display = 'none';
      // ensure overlay is hidden (in case it was visible)
      hideOverlay();
    }
    loginBtn.addEventListener('click', ()=>{ location.href = '/login'; });
    logoutBtn.addEventListener('click', ()=>{ location.href = '/logout'; });
  }).catch(()=>{
    // login server is unreachable -> allow gameplay but inform user
    const userLabel = document.getElementById('userLabel');
    if (userLabel) userLabel.textContent = 'Login indisponible (serveur)';
    const loginBtn = document.getElementById('loginBtn');
    if (loginBtn) loginBtn.style.display = 'inline-block';
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) logoutBtn.style.display = 'none';
    hideOverlay();
  });
  if (overlayLoginBtn) overlayLoginBtn.addEventListener('click', ()=>{ location.href = '/login'; });

  // restore image if present
  setImage(state.imageUrl);
  if (state.spinning) $('#spinner').classList.add('spinning');

  // clicking the image performs click
  const spinnerEl = $('#spinner');
  if (spinnerEl) {
    spinnerEl.addEventListener('click', () => { doClick(); });
    // double-click toggles spinning
    spinnerEl.addEventListener('dblclick', () => { toggleSpin(); });
  }
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Space') { e.preventDefault(); doClick(); }
  });

  $('#items').addEventListener('click', (e) => {
    const b = e.target.closest('[data-buy]');
    if (b) buyItem(b.getAttribute('data-buy'));
  });

  $('#saveBtn').addEventListener('click', save);
  $('#resetBtn').addEventListener('click', () => {
    if (!confirm('Réinitialiser la sauvegarde ?')) return;
    localStorage.removeItem('pafclicker_v1');
    location.reload();
  });

  // auto save every 10s
  setInterval(save, 10000);
  // game tick 10 times per second
  setInterval(tick, 100);
}

function showOverlay(msg){
  const o = document.getElementById('loginOverlay');
  if (!o) return;
  o.style.display = 'flex';
  const m = document.getElementById('overlayMsg');
  if (m) m.textContent = msg || '';
}

function hideOverlay(){
  const o = document.getElementById('loginOverlay');
  if (!o) return;
  o.style.display = 'none';
}

function showAdminControls(){
  // add a small grant UI to top controls
  const container = document.querySelector('.top-controls');
  if (!container) return;
  if (document.getElementById('adminGrant')) return;
  const div = document.createElement('div');
  div.id = 'adminGrant';
  div.innerHTML = `<input id="grantAmount" type="number" value="1000" style="width:90px;padding:6px;margin-left:8px;border-radius:6px;border:1px solid rgba(255,255,255,0.06)"><button id="grantBtn" style="margin-left:6px;padding:6px 8px;border-radius:6px;border:none;background:#f97316;color:#001">Giver PAF</button>`;
  container.appendChild(div);
  document.getElementById('grantBtn').addEventListener('click', ()=>{
    const amt = Number(document.getElementById('grantAmount').value) || 0;
    fetch('/api/admin/grant', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({amount:amt})}).then(r=>r.json()).then(res=>{
      if (res.ok) {
        state.score += Number(res.amount) || 0;
        updateUI(); save();
      } else alert('Erreur: ' + (res.error || ''));
    }).catch(e=>alert('Erreur réseau'));
  });
}

// Run
document.addEventListener('DOMContentLoaded', setup);
