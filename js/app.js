(function () {
  const MF = window.MF;
  const { mid, clamp } = MF.util;
  let S = MF.store.load();
  let photoURLs = [];
  let foodQuery = '';
  let editReturnTab = null;

  const $ = s => document.querySelector(s);
  const ask = (msg, opts) => MF.ui.confirm(msg, opts); // caixa própria (dialog.js), em vez de confirm()
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const t = (k, v) => MF.t(S.lang, k, v);
  const fname = f => (f ? (S.lang === 'en' ? f.en || f.pt : f.pt) : '?');
  const allFoods = () => MF.FOODS.concat(S.customFoods, S.sharedFoods || []);
  const fmap = () => Object.fromEntries(allFoods().map(f => [f.id, f]));
  const available = () => allFoods().filter(f => S.foods[f.id]?.like && S.foods[f.id]?.buy);
  const targets = () => MF.computeTargets(S.profile);
  const save = () => MF.store.save(S);
  const n = (x, d = 0) => Number(x).toLocaleString(S.lang === 'en' ? 'en-GB' : 'pt-PT', { maximumFractionDigits: d, minimumFractionDigits: d });
  const today = () => MF.diary.localDate(); // data local: em Portugal, depois da meia-noite já é o dia seguinte
  const dayNum = d => Math.floor(new Date(d + 'T12:00:00').getTime() / 86400000);
  const sel = c => (c ? 'selected' : '');
  const chk = c => (c ? 'checked' : '');
  const IMG = { cat: c => `img/cat-${c}.jpg`, goal: g => `img/goal-${g}.jpg`,
    meal: name => `img/meal-${({ morningSnack: 'snack', afternoonSnack: 'snack' })[name] || name}.jpg` };
  const tkey = T => [T.kcal, T.p, T.c, T.f].map(Math.round).join('|');
  const akey = () => available().map(f => f.id).sort().join(',');
  const hasManual = plan => plan.days.some(d => d.meals.some(m => m.items.some(i => i.locked)));

  const ICON = {
    lock: '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5zm-3 8V7a3 3 0 1 1 6 0v3z"/></svg>',
    unlock: '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M12 2a5 5 0 0 0-5 5h2a3 3 0 1 1 6 0v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5z"/></svg>',
    x: '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M18.3 5.7 12 12l6.3 6.3-1.4 1.4L10.6 13.4 4.3 19.7 2.9 18.3 9.2 12 2.9 5.7 4.3 4.3l6.3 6.3 6.3-6.3z"/></svg>',
    sun: '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="18" height="18"><path fill="currentColor" d="M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0-5h0v3m0 14v3M4.2 4.2l2.1 2.1m11.4 11.4 2.1 2.1M2 12h3m14 0h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" stroke="currentColor" stroke-width="2"/></svg>',
  };

  // ---------------- Shell ----------------
  const TABS = ['goals', 'foods', 'gi', 'supplements', 'plan', 'diary', 'shop', 'progress'];
  const TAB_KEY = { goals: 'tabGoals', foods: 'tabFoods', gi: 'tabGI', supplements: 'tabSupplements', plan: 'tabPlan', diary: 'tabDiary', shop: 'tabShop', progress: 'tabProgress' };
  const TAB_ICON = {
    goals: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 4a6 6 0 1 1 0 12 6 6 0 0 1 0-12zm0 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
    foods: 'M7 2v9a3 3 0 0 0 2 2.8V22h2v-8.2A3 3 0 0 0 13 11V2h-2v7h-1V2H9v7H8V2zm9 0c-1.7 0-3 2.2-3 5v6h2v9h2V2z',
    gi: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1 15H9v-2h2zm0-4H9V7h2zm5 4h-2V9h2z',
    supplements: 'M8 3a5 5 0 0 0-5 5v8a5 5 0 0 0 5 5h8a5 5 0 0 0 5-5V8a5 5 0 0 0-5-5zm0 2h8a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3zm0 6v2h8v-2z',
    plan: 'M4 4h16v2H4zm0 5h16v2H4zm0 5h10v2H4zm0 5h10v2H4z',
    diary: 'M6 2h11a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm1 4v2h8V6zm0 4v2h8v-2zm0 4v2h5v-2z',
    shop: 'M7 18a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm10 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM3 2h3l2.7 11.4a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 2-1.5L22 6H7.2L6.6 3.6A2 2 0 0 0 4.7 2z',
    progress: 'M3 20h18v2H3zM5 17l4-6 4 3 6-9 1.6 1.2-7.1 10.6-4-3-2.9 4.4z',
  };

  function shell() {
    const nav = TABS.map(k => `<button class="tab ${S.tab === k ? 'on' : ''}" data-act="tab" data-v="${k}" aria-label="${esc(t(k === 'gi' ? 'tabGILong' : TAB_KEY[k]))}"${S.tab === k ? ' aria-current="page"' : ''}>
      <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="20" height="20"><path fill="currentColor" d="${TAB_ICON[k]}"/></svg><span>${t(TAB_KEY[k])}</span></button>`).join('');
    return `<header class="top">
      <div class="brand"><div class="logo">M</div><div><h1>MacroForge</h1><p>${t('tagline')}</p></div></div>
      <div class="tools">
        <div class="seg"><button class="${S.lang === 'pt' ? 'on' : ''}" data-act="lang" data-v="pt" aria-pressed="${S.lang === 'pt'}" lang="pt" aria-label="Português">PT</button><button class="${S.lang === 'en' ? 'on' : ''}" data-act="lang" data-v="en" aria-pressed="${S.lang === 'en'}" lang="en" aria-label="English">EN</button></div>
        <span class="sync-slot">${syncPill()}</span>
        <a class="icon help-btn" href="ajuda.html" title="${esc(t('help'))}" aria-label="${esc(t('help'))}">?</a>
        <button class="icon" data-act="theme" title="${esc(t('theme'))}" aria-label="${esc(t('theme'))}">${ICON.sun}</button>
      </div>
    </header>
    <nav class="tabs">${nav}</nav>
    <main id="view"></main>
    <div id="toast" role="status" aria-live="polite"></div>`;
  }

  function render() {
    document.documentElement.lang = S.lang;
    document.documentElement.dataset.theme = S.theme;
    const gate = gateState();
    if (gate !== 'app') { $('#app').innerHTML = gateHTML(gate); return; }
    $('#app').innerHTML = shell();
    $('#view').innerHTML = VIEWS[S.tab]();
    AFTER[S.tab]?.();
  }
  // Com o ecrã de entrada à vista (sessão terminada) não há #view: redesenha o ecrã certo
  function rerenderView() { if (!$('#view') || gateState() !== 'app') return render(); $('#view').innerHTML = VIEWS[S.tab](); AFTER[S.tab]?.(); }
  function toast(msg) {
    const el = $('#toast'); if (!el) return;
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('show'), 2200);
  }


  // ---------------- Conta e sincronização ----------------
  const SY = () => MF.sync && MF.sync.available ? MF.sync : null;
  function syncPill() {
    const sy = SY(); if (!sy) return '';
    const st = sy.user ? sy.status : 'off';
    return `<button class="sync-pill s-${st}" data-act="account" title="${esc(sy.error || '')}">${st === 'syncing' ? '<span class="spinner"></span>' : '<span class="dot"></span>'}<span>${t('sync_' + st)}</span></button>`;
  }
  function accountCard() {
    const sy = SY(); if (!sy) return '';
    if (sy.recovering) return `<section class="card account" id="account"><h2>${t('accNewPw')}</h2>
      <form id="newPwForm" class="form cols3"><label>${t('password')}<input name="password" type="password" minlength="8" required autocomplete="new-password"></label>
      <div><button class="btn" type="submit">${t('save')}</button></div></form><div id="authMsg"></div></section>`;
    if (!sy.user) return `<section class="card account" id="account">
      <h2>${t('accTitle')}</h2><p class="muted small">${t('accHelp')}</p>
      <form id="authForm" class="form cols3">
        <label>Email<input name="email" type="email" required autocomplete="email"></label>
        <label>${t('password')}<input name="password" type="password" minlength="8" required autocomplete="current-password"></label>
        <div class="row gap"><button class="btn" type="submit" value="in">${t('signIn')}</button><button class="btn ghost" type="submit" value="up">${t('signUp')}</button></div>
        <label class="inline consent span4"><input type="checkbox" name="consent"> <span>${t('consent')} <a href="privacy.html" target="_blank" rel="noopener">${t('privacyLink')}</a></span></label>
      </form>
      <button class="linkbtn" data-act="forgot">${t('forgot')}</button>
      <div id="authMsg"></div></section>`;
    const last = sy.lastSync ? new Date(sy.lastSync).toLocaleString(S.lang === 'en' ? 'en-GB' : 'pt-PT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—';
    return `<section class="card account" id="account">
      <div class="row between wrap gap"><div><h2>${t('accTitle')}</h2>
        <p class="muted small">${t('accSignedIn', { email: esc(sy.user.email) })} · ${t('accLast', { t: last })}</p>
        ${sy.error ? `<p class="small" style="color:var(--warn)">${esc(sy.error)}</p>` : ''}</div>
        <div class="row gap">${syncPill()}<button class="btn small" data-act="syncNow">${t('syncNow')}</button><button class="btn small ghost" data-act="signOut">${t('signOut')}</button></div></div>
      <p class="muted small">${t('accHow')} <a href="privacy.html" target="_blank" rel="noopener">${t('privacyLink')}</a></p>
      <details class="danger"><summary>${t('deleteAccount')}</summary>
        <p class="small">${t('deleteWarn')}</p>
        <button class="btn small danger-btn" data-act="deleteAccount">${t('deleteAccountBtn')}</button></details></section>`;
  }
  async function hasLocalData() {
    if ((S.weights || []).length || (S.customFoods || []).length || S.plan || Object.keys(S.foods || {}).length) return true;
    return (await MF.photos.all().catch(() => [])).length > 0;
  }
  // Limpa os dados DESTE aparelho (a conta na nuvem não é tocada)
  async function wipeLocal() {
    const keep = { lang: S.lang, theme: S.theme, tab: S.tab };
    S = MF.store.replace(keep);
    MF.store.adopt(S, 0);
    await MF.photos.clear().catch(() => {});
    render();
  }
  function authMsg(msg, ok) { const el = $('#authMsg'); if (el) el.innerHTML = `<div class="note ${ok ? 'ok' : 'warn'}">${esc(msg)}</div>`; }
  function refreshSyncUI() {
    const pill = $('.tools .sync-slot'); if (pill) pill.innerHTML = syncPill();
    const acc = $('#account'); if (acc) acc.outerHTML = accountCard();
  }
  if (SY()) {
    MF.sync.attach(() => S);
    MF.sync.onRemote = async (state, ts) => {
      const keep = { ui: S.ui, tab: S.tab, dayIdx: S.dayIdx, ownerId: S.ownerId, lang: S.lang, theme: S.theme, sharedFoods: S.sharedFoods };
      const remote = sanitizeState(state);
      const dead = { ...(S.photoDeleted || {}), ...(remote.photoDeleted || {}) };
      const metaIds = new Set(remote.photoMeta.map(p => p.id));
      remote.photoMeta = remote.photoMeta.concat((S.photoMeta || []).filter(p => !metaIds.has(p.id))).filter(p => !dead[p.id]);
      remote.photoDeleted = dead;
      S = MF.store.replace({ ...remote, ...keep });
      MF.store.adopt(S, ts);
      render(); toast(t('syncPulled'));
    };
    MF.sync.onPhotos = () => { if (S.tab === 'progress') renderPhotos(); };
    // Aparelho partilhado: dados de outra conta nunca passam para esta.
    MF.sync.onShared = setShared;
    MF.sync.onSignedOut = async ({ pending }) => { if (!pending) { S.ownerId = null; await wipeLocal(); } };
    MF.sync.onUser = async user => {
      if (S.ownerId && S.ownerId !== user.id) await wipeLocal();          // dados de outra conta: nunca passam
      else if (!S.ownerId && await hasLocalData() && !(await ask(t('adoptLocal'), { ok: t('adoptOk'), cancel: t('adoptNo'), dismiss: false }))) await wipeLocal(); // sem dono: só com o teu sim
      S.ownerId = user.id;
      // Um aparelho sem dados nunca pode passar por "mais recente" do que a nuvem.
      if (!(await hasLocalData())) MF.store.adopt(S, 0); else MF.store.save(S);
    };
    let lastGate = null;
    MF.sync.on(() => {
      const g = gateState();
      if (g !== lastGate) { lastGate = g; render(); } else if (g === 'app') refreshSyncUI();
    });
  }


  // ---------------- Entrada obrigatória ----------------
  function gateState() {
    const sy = SY();
    if (!sy) return 'app';                 // sem configuração da nuvem (versão só local): sem login
    if (!sy.authReady) return 'loading';
    if (sy.recovering) return 'recover';
    if (!sy.user) return 'login';
    if (sy.approval === null) return 'loading';
    if (sy.approval === 'rejected') return 'rejected';
    return sy.approval === 'approved' ? 'app' : 'pending';
  }
  function gateHTML(state) {
    const langs = `<div class="seg"><button class="${S.lang === 'pt' ? 'on' : ''}" data-act="lang" data-v="pt" aria-pressed="${S.lang === 'pt'}" lang="pt" aria-label="Português">PT</button><button class="${S.lang === 'en' ? 'on' : ''}" data-act="lang" data-v="en" aria-pressed="${S.lang === 'en'}" lang="en" aria-label="English">EN</button></div>`;
    let body;
    if (state === 'loading') body = `<div class="gate-loading" role="status" aria-label="${esc(t('loading'))}"><span class="spinner"></span></div>`;
    else if (state === 'pending') body = `<h2>${t('pendingTitle')}</h2><p class="muted">${t('pendingText', { email: esc(MF.sync.user.email) })}</p>
      <button class="btn big-btn" data-act="recheck">${t('pendingCheck')}</button>
      <button class="btn ghost" data-act="gateSignOut" style="margin-top:8px">${t('signOut')}</button><div id="authMsg"></div>`;
    else if (state === 'rejected') body = `<h2>${t('rejectedTitle')}</h2><p class="muted">${t('rejectedText')}</p>
      <button class="btn ghost" data-act="gateSignOut">${t('signOut')}</button>`;
    else if (state === 'recover') body = `<h2>${t('accNewPw')}</h2>
      <form id="newPwForm" class="form"><label>${t('password')}<input name="password" type="password" minlength="8" required autocomplete="new-password"></label>
      <button class="btn" type="submit">${t('save')}</button></form><div id="authMsg"></div>`;
    else body = `<h2>${t('gateTitle')}</h2><p class="muted small">${t('gateHelp')}</p>
      <form id="authForm" class="form">
        <label>Email<input name="email" type="email" required autocomplete="email"></label>
        <label>${t('password')}<input name="password" type="password" minlength="8" required autocomplete="current-password"></label>
        <small class="muted">${t('pwRules')}</small>
        <button class="btn big-btn" type="submit" value="in">${t('signIn')}</button>
        <div class="gate-sep"><span>${t('gateNew')}</span></div>
        <label class="inline consent"><input type="checkbox" name="consent"> <span>${t('consent')} <a href="privacy.html" target="_blank" rel="noopener">${t('privacyLink')}</a></span></label>
        <button class="btn ghost" type="submit" value="up">${t('signUp')}</button>
      </form>
      <button class="linkbtn" data-act="forgot">${t('forgot')}</button>
      <a class="linkbtn help-link" href="ajuda.html">${t('helpLink')}</a>
      <div id="authMsg"></div>`;
    return `<div class="gate" style="background-image:linear-gradient(rgba(10,14,12,.55),rgba(10,14,12,.85)),url(img/hero.jpg)">
      <div class="gate-card">
        <div class="row between"><div class="brand"><div class="logo">M</div><div><h1>MacroForge</h1><p>${t('tagline')}</p></div></div>${langs}</div>
        ${body}
      </div>
      <div id="toast" role="status" aria-live="polite"></div>
    </div>`;
  }

  // ---------------- Metas ----------------
  function viewGoals() {
    const p = S.profile, g = MF.GOALS[p.goal];
    const num = (k, v, step = 1, extra = '') => `<input type="number" inputmode="decimal" data-bind="${k}" value="${v ?? ''}" step="${step}" ${extra}>`;
    const goalCards = MF.GOAL_ORDER.map(k => {
      const G = MF.GOALS[k];
      return `<button class="goal ${p.goal === k ? 'on' : ''} g-${k}" data-act="goal" data-v="${k}" title="${esc(t('gd_' + k))}" style="background-image:url(${IMG.goal(k)})">
        <span class="goal-txt"><b>${t('g_' + k)}</b><small>×${G.kcal[0]}–${G.kcal[1]} kcal/kg · ${n(MF.util.mid(G.kcal) * p.weight)} kcal</small></span></button>`;
    }).join('');
    const macroIn = (key, label, r) => `<label>${label}
        ${num(key, (p[key] ?? mid(r)).toFixed(2), 0.05, 'min="0" max="10"')}<small class="muted">${t('range', { a: r[0], b: r[1] })}</small></label>`;
    return `<section class="hero" id="hero">${heroHTML()}</section>
    <section class="card"><h2>${t('goal')}</h2><div class="goals">${goalCards}</div></section>
    <div class="grid2">
      <section class="card">
        <h2>${t('profile')}</h2>
        <div class="form cols2">
          <label>${t('sex')}<select data-bind="sex"><option value="M" ${sel(p.sex === 'M')}>${t('male')}</option><option value="F" ${sel(p.sex === 'F')}>${t('female')}</option></select></label>
          <label>${t('age')}${num('age', p.age, 1, 'min="14" max="90"')}</label>
          <label>${t('height')}${num('height', p.height, 1, 'min="120" max="230"')}</label>
          <label>${t('weight')}${num('weight', p.weight, 0.1, 'min="35" max="250"')}</label>
          <label>${t('bodyfat')}${num('bodyfat', p.bodyfat, 0.5, 'min="3" max="60"')}</label>
          <label>${t('activity')}<select data-bind="activity">${MF.ACTIVITY.map((a, i) => `<option value="${a}" ${sel(p.activity === a)}>${t('act' + i)}</option>`).join('')}</select></label>
        </div>
      </section>
      <section class="card">
        <h2>${t('adjust')}</h2>
        ${p.mode === 'kcal' ? `<label class="slider">${t('kcalPos')} <b id="multv">×${MF.util.lerp(g.kcal, p.kcalPos).toFixed(1)}</b>
          <input type="range" min="0" max="1" step="0.05" value="${p.kcalPos}" data-bind="kcalPos">
          <span class="ticks"><span>${t('low')} ×${g.kcal[0]}</span><span>${t('middle')}</span><span>${t('high')} ×${g.kcal[1]}</span></span></label>` : ''}
        <div class="seg wide" title="${esc(t('modeHelp'))}">
          <button class="${p.mode === 'kcal' ? 'on' : ''}" data-act="mode" data-v="kcal">${t('modeKcal')}</button>
          <button class="${p.mode === 'macros' ? 'on' : ''}" data-act="mode" data-v="macros">${t('modeMacros')}</button>
        </div>
        <p class="muted small">${t('modeHelp')}</p>
        <div class="form cols3">
          ${macroIn('protein', t('proteinGkg'), g.p)}
          ${macroIn('fat', t('fatGkg'), g.f)}
          ${p.mode === 'macros' ? macroIn('carbs', t('carbsGkg'), g.c) : ''}
        </div>
        <button class="btn ghost" data-act="resetMid">${t('resetMid')}</button>
      </section>
    </div>
    <section class="card results" id="results">${results()}</section>`;
  }

  function macroTile(label, g, gkg, kcalShare, cls) {
    return `<div class="tile ${cls}"><span>${label}</span><b>${n(g)} g</b><small>${n(gkg, 2)} ${t('perKg')} · ${n(kcalShare)}% ${t('ofKcal')}</small></div>`;
  }
  function heroHTML() {
    const T = targets(), p = S.profile;
    const chip = (cls, label, g) => `<span class="hchip ${cls}"><b>${n(g)} g</b>${label}</span>`;
    return `<div class="hero-img" style="background-image:url(img/hero.jpg)"></div>
      <div class="hero-in">
        <span class="eyebrow">${t('heroEyebrow')} · ${t('g_' + p.goal)}</span>
        <div class="hero-kcal">${n(T.kcal)}<small> kcal ${t('perDay')}</small></div>
        <div class="hero-chips">${chip('p', t('protein'), T.p)}${chip('c', t('carbs'), T.c)}${chip('f', t('fat'), T.f)}</div>
        <div class="hero-actions"><button class="btn" data-act="tab" data-v="plan">${t('heroCta')}</button></div>
      </div>`;
  }
  function results() {
    const p = S.profile, T = targets();
    const reco = MF.recommendMeals(T, p.weight);
    const nm = p.meals || reco.ideal;
    const diff = T.kcal - T.maintOld;
    const mf = T.mifflin;
    return `<div class="res-head">
        <div><span class="muted">${t('dailyTarget')}</span><div class="big">${n(T.kcal)} <small>kcal</small></div>
          <span class="muted">${t('multiplier')} ×${n(T.kcalMult, 1)} · ${diff < 0 ? t('deficit') : t('surplus')} ${n(Math.abs(diff))} kcal ${t('vsMaint')}</span></div>
        <div class="tiles">
          ${macroTile(t('protein'), T.p, T.pKg, T.p * 400 / T.kcal, 'p')}
          ${macroTile(t('carbs'), T.c, T.cKg, T.c * 400 / T.kcal, 'c')}
          ${macroTile(t('fat'), T.f, T.fKg, T.f * 900 / T.kcal, 'f')}
          <div class="tile fb"><span>${t('fiber')}</span><b>${n(T.fiber)} g</b><small>14 g / 1000 kcal</small></div>
        </div>
      </div>
      <div class="compare-row">
        <div><span class="muted">${t('maintOld')}</span><b>${n(T.maintOld)} kcal</b></div>
        ${mf ? `<div><span class="muted">${t('mifflinT')}</span><b>${n(mf.tdee)} kcal</b><small class="muted">BMR ${n(mf.bmr)}</small></div>` : ''}
        <div><span class="muted">${t('mealsTitle')}</span><b>${nm}</b></div>
      </div>
      ${p.kcalOverride && p.mode === 'kcal' ? `<div class="note info">${t('overrideOn', { k: n(p.kcalOverride) })} <button class="btn small ghost" data-act="clearOverride">${t('clearOverride')}</button></div>` : ''}
      ${T.warnings.map(w => `<div class="note warn">${t(w.k, w.v)}</div>`).join('')}
      <p class="muted small">${t('mealsReco', { n: nm, min: reco.min, max: reco.max, per: n(T.p / nm), lo: n(reco.low), hi: n(reco.high) })} ${t('mealsNote')}</p>
      <p class="muted small">${t('tipMid')}</p>`;
  }

  // ---------------- Alimentos ----------------
  function viewFoods() {
    const av = available().length;
    const cat = S.ui.cat;
    const chips = ['all', ...MF.CATS].map(c => `<button class="chip ${cat === c ? 'on' : ''}" data-act="cat" data-v="${c}">${c === 'all' ? t('all') : t('cat_' + c)}</button>`).join('');
    return `<section class="card label-card">
      <div class="row between wrap gap"><div><h2>${t('labelTitle')}</h2><p class="muted small">${t('labelHelp')}</p></div>
        <label class="btn big-btn">${t('labelBtn')}<input type="file" accept="image/*" capture="environment" class="vh" data-act="labelPhoto"></label></div>
      <div id="labelBox">${labelBox()}</div>
    </section>
    <section class="card">
      <div class="row between wrap"><div><h2>${t('foodsTitle')}</h2><p class="muted">${t('foodsHelp')} ${t('foodWeightNote')}</p></div>
        <div class="pill big-pill">${t('availableCount', { n: av })}</div></div>
      <div class="row wrap gap">
        <input class="search" type="search" placeholder="${esc(t('search'))}" aria-label="${esc(t('search'))}" value="${esc(foodQuery)}" data-act="search">
        <button class="btn" data-act="basics">${t('quickBasics')}</button>
        <button class="btn ghost" data-act="allBuy">${t('allBuy')}</button>
        <button class="btn ghost" data-act="clearSel">${t('clearSel')}</button>
      </div>
      <div class="chips">${chips}</div>
      <div id="foodlist">${foodList()}</div>
    </section>
    <section class="card">
      <details><summary><h2 class="inline">${t('customTitle')}</h2></summary>
      ${foodForm('customForm')}
</details>
    </section>`;
  }

  // ---------------- Índice glicémico ----------------
  let giQuery = '', giSort = 'asc';
  const giNormalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  function addFoodToGI(food) {
    if (!food) return;
    S.giFoods = Array.isArray(S.giFoods) ? S.giFoods : [];
    if (food.cat !== 'carb') {
      const remaining = S.giFoods.filter(row => (row.foodId || row.id) !== food.id);
      if (remaining.length !== S.giFoods.length) { S.giFoods = remaining; save(); }
      return;
    }
    const normalized = giNormalize(S.lang === 'en' ? food.en || food.pt : food.pt);
    const keys = new Set([normalized]);
    const matches = (MF.GLYCEMIC_INDEX || []).filter(row => (row.aliases || []).some(alias => keys.has(giNormalize(alias))));
    const entries = matches.length ? matches.map(row => ({
      id: matches.length > 1 ? `${food.id}-${row.id}` : food.id, foodId: food.id,
      pt: (matches.length > 1 ? `${food.pt} — ${row.pt}` : food.pt).slice(0, 120),
      en: (matches.length > 1 ? `${food.en || food.pt} — ${row.en}` : food.en || food.pt).slice(0, 120),
      gi: row.gi, detail: row.detail, source: 'https://glycemicindex.com/gi-search/'
    })) : [{ id: food.id, foodId: food.id, pt: food.pt, en: food.en || food.pt, gi: null,
      detail: t('giNoVerifiedValue'), source: 'https://glycemicindex.com/gi-search/' }];
    S.giFoods = S.giFoods.filter(row => (row.foodId || row.id) !== food.id).concat(entries);
    save();
    toast(matches.length ? t('giAddedFound') : t('giAddedUnknown'));
  }
  function giListHTML() {
    const q = giQuery.trim().toLocaleLowerCase(S.lang === 'en' ? 'en-GB' : 'pt-PT');
    const customRows = (S.giFoods || []).map(row => ({ ...row, detail: row.detail || t('giNoVerifiedValue') }));
    const customIds = new Set(customRows.map(row => row.foodId || row.id));
    const rows = [...(MF.GLYCEMIC_INDEX || []).filter(row => !customIds.has(row.id)), ...customRows].filter(row => {
      const name = S.lang === 'en' ? row.en : row.pt;
      return !q || `${name} ${row.detail}`.toLocaleLowerCase().includes(q);
    }).sort((a, b) => {
      if (a.gi == null || b.gi == null) return a.gi == null ? (b.gi == null ? 0 : 1) : -1;
      return giSort === 'asc' ? a.gi - b.gi : b.gi - a.gi;
    });
    const items = rows.map(row => {
      if (row.gi == null) return `<article class="gi-card"><div class="gi-copy"><h3>${esc(S.lang === 'en' ? row.en : row.pt)}</h3><p class="muted small">${esc(row.detail)} <a href="${esc(row.source || 'https://glycemicindex.com/gi-search/')}" target="_blank" rel="noopener">${t('giSearchSource')}</a></p></div>
        <div class="gi-score"><span class="gi-tag">${t('giUnknown')}</span></div></article>`;
      const level = row.gi <= 55 ? 'low' : row.gi <= 69 ? 'medium' : 'high';
      const label = t(`gi${level[0].toUpperCase()}${level.slice(1)}`);
      return `<article class="gi-card"><div class="gi-copy"><h3>${esc(S.lang === 'en' ? row.en : row.pt)}</h3><p class="muted small">${esc(row.detail)}</p></div>
        <div class="gi-score"><b>${row.gi}</b><span class="gi-tag ${level}">${label}</span></div></article>`;
    }).join('');
    return items || `<p class="muted">${t('giNoResults')}</p>`;
  }
  function viewGI() {
    return `<section class="card"><div class="row between wrap gap"><div><h2>${t('giTitle')}</h2><p class="muted small">${t('giHelp')}</p></div>
      <div class="row wrap gap"><button class="btn small ${giSort === 'asc' ? '' : 'ghost'}" data-act="gi-sort" data-v="asc" aria-pressed="${giSort === 'asc'}">${t('giSortAsc')}</button><button class="btn small ${giSort === 'desc' ? '' : 'ghost'}" data-act="gi-sort" data-v="desc" aria-pressed="${giSort === 'desc'}">${t('giSortDesc')}</button><input class="search" type="search" placeholder="${esc(t('giSearch'))}" aria-label="${esc(t('giSearch'))}" value="${esc(giQuery)}" data-act="gi-search"></div>
      <div class="gi-legend"><span><i class="gi-tag low">≤55</i> ${t('giLow')}</span><span><i class="gi-tag medium">56–69</i> ${t('giMedium')}</span><span><i class="gi-tag high">≥70</i> ${t('giHigh')}</span></div>
      <div class="gi-list">${giListHTML()}</div>
      <p class="muted small gi-source">${t('giSource')} <a href="https://glycemicindex.com/gi-search/" target="_blank" rel="noopener">${S.lang === 'en' ? 'Open GI database' : 'Abrir base de dados GI'}</a></p>
      <p class="muted small">${t('giCaveat')}</p></section>`;
  }

  // ---------------- Suplementos ----------------
  const SUPP_UNITS = ['mg', 'mcg', 'g', 'ml', 'capsule', 'tablet', 'scoop'];
  const SUPP_MEALS = ['breakfast', 'morningSnack', 'lunch', 'afternoonSnack', 'dinner', 'supper'];
  const suppLogKey = (s, slot) => `${today()}/${s.id}/${slot.id}`;
  const suppUnitLabel = unit => ({ mg: t('suppMg'), mcg: t('suppMcg'), g: t('suppG'), ml: t('suppMl'), capsule: t('suppCapsule'), tablet: t('suppTablet'), scoop: t('suppScoop') }[unit] || unit);
  function viewSupplements() {
    const slots = (s, slot) => `<div class="supp-slot">
      <label>${t('suppDose')}<input type="number" inputmode="decimal" min="0.01" step="any" value="${slot.dose ?? ''}" data-act="suppDose" data-id="${esc(s.id)}" data-slot="${esc(slot.id)}" aria-label="${esc(t('suppDose'))}"></label>
      <label>${t('suppUnit')}<select data-act="suppUnit" data-id="${esc(s.id)}" data-slot="${esc(slot.id)}">${SUPP_UNITS.map(u => `<option value="${u}" ${slot.unit === u ? 'selected' : ''}>${suppUnitLabel(u)}</option>`).join('')}</select></label>
      <label>${t('suppMeal')}<select data-act="suppMeal" data-id="${esc(s.id)}" data-slot="${esc(slot.id)}">${SUPP_MEALS.map(m => `<option value="${m}" ${slot.meal === m ? 'selected' : ''}>${t(m)}</option>`).join('')}</select></label>
      <label>${t('suppTime')}<input type="time" value="${esc(slot.time || '')}" data-act="suppTime" data-id="${esc(s.id)}" data-slot="${esc(slot.id)}"></label>
      <label class="supp-taken"><input type="checkbox" data-act="suppTaken" data-id="${esc(s.id)}" data-slot="${esc(slot.id)}" ${S.supplementLog[suppLogKey(s, slot)] ? 'checked' : ''}> ${t('suppTaken')}</label>
      <button class="btn small ghost" data-act="suppDeleteSlot" data-id="${esc(s.id)}" data-slot="${esc(slot.id)}" aria-label="${esc(t('suppDeleteSlot'))}">${ICON.x}</button>
    </div>`;
    const cards = (S.supplements || []).map(s => `<article class="card supp-card">
      <div class="row between wrap gap"><div><h3>${esc(s.name)}${s.brand ? ` <span class="muted">· ${esc(s.brand)}</span>` : ''}</h3>
        ${s.labelServing ? `<p class="muted small"><b>${t('suppLabelServing')}:</b> ${esc(s.labelServing)}</p>` : ''}
        ${s.directions ? `<p class="muted small"><b>${t('suppDirections')}:</b> ${esc(s.directions)}</p>` : ''}
        ${s.activeIngredients?.length ? `<p class="muted small"><b>${t('suppIngredients')}:</b> ${esc(s.activeIngredients.join(', '))}</p>` : ''}</div>
        <button class="btn small ghost" data-act="suppDelete" data-id="${esc(s.id)}">${t('suppDelete')}</button></div>
      ${s.slots.length ? s.slots.map(slot => slots(s, slot)).join('') : `<p class="muted small">${t('suppNoDose')}</p>`}
      <button class="btn small ghost" data-act="suppAddSlot" data-id="${esc(s.id)}">${t('suppAddSlot')}</button>
    </article>`).join('');
    return `<section class="card"><h2>${t('suppTitle')}</h2><p class="muted small">${t('suppHelp')}</p>
      <form id="supplementManualForm" class="row wrap gap supp-add-form">
        <label>${t('suppName')}<input name="name" required maxlength="80"></label>
        <label>${t('suppBrand')}<input name="brand" maxlength="60"></label>
        <button class="btn" type="submit">${t('suppAdd')}</button>
        <label class="btn ghost supp-photo">${t('suppPhoto')}<input type="file" accept="image/*" capture="environment" class="vh" data-act="supplementPhoto"></label>
      </form><p class="muted small">${t('suppHelp')}</p></section>
      <section>${cards || `<div class="card"><p class="muted">${t('suppEmpty')}</p></div>`}</section>`;
  }

  function readSupplementPhoto(file) {
    (async () => {
      if (!SY() || !MF.sync.user) { toast(t('suppNeedLogin')); return; }
      toast(t('suppPhotoProcessing'));
      try {
        const blob = await MF.photos.compress(file, 1600);
        const dataUrl = await new Promise((resolve, reject) => { const fr = new FileReader(); fr.onload = () => resolve(fr.result); fr.onerror = () => reject(fr.error); fr.readAsDataURL(blob); });
        const res = await MF.sync.readSupplementLabel(dataUrl);
        if (!res?.ok) { toast(res?.error === 'notApproved' ? t('suppNeedLogin') : res?.error === 'userLimit' ? t('suppPhotoQuota') : res?.error === 'noProduct' ? t('suppNoProduct') : t('suppPhotoFailed')); return; }
        const item = res.supplement || (res.food?.name ? { name: res.food.name, brand: '', servingSize: res.food.serving ? `${res.food.serving} g` : '', directions: '', activeIngredients: [] } : null);
        if (!item?.name) { toast(t('suppPhotoFailed')); return; }
        const key = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
        const existing = S.supplements.find(s => key(s.name) === key(item.name) && (!s.brand || !item.brand || key(s.brand) === key(item.brand)));
        const record = { id: existing?.id || `s_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
          name: item.name, brand: item.brand || existing?.brand || '', labelServing: item.servingSize || '', directions: item.directions || '',
          activeIngredients: Array.isArray(item.activeIngredients) ? item.activeIngredients.slice(0, 20) : [], slots: existing?.slots || [] };
        if (existing) S.supplements = S.supplements.map(s => s.id === existing.id ? record : s); else S.supplements.push(record);
        save(); rerenderView(); toast(t('suppPhotoAdded'));
      } catch (err) { toast(err?.message?.includes('not found') ? t('suppPhotoFailed') : t('suppPhotoFailed')); }
    })();
  }
  // Formulário de alimento (usado no "adicionar à mão" e na revisão da leitura por foto)
  function foodForm(id, v = {}, miss = []) {
    const val = x => (x === undefined || x === null ? '' : esc(x));
    const ms = Object.fromEntries((v.meas || []).map(([k, g]) => [k, g]));
    const m = v.m || 'BM';
    const req = k => (miss.includes(k) ? 'class="miss"' : '');
    const mv = (k, x) => (miss.includes(k) ? '' : val(x));
    return `<form class="form cols4" id="${id}">
        ${v.editId ? `<input type="hidden" name="editId" value="${esc(v.editId)}">` : ''}
        <label class="span2">${t('name')}<input name="name" required maxlength="60" value="${val(v.name)}"></label>
        <label>${t('category')}<select name="cat">${MF.CATS.map(c => `<option value="${c}" ${sel(v.cat === c)}>${t('cat_' + c)}</option>`).join('')}</select></label>
        <label>${t('kcalAuto')}<input name="k" type="number" step="1" min="0" value="${val(v.k)}"></label>
        <label ${req('protein')}>${t('protein')} (g)<input name="p" type="number" step="0.1" min="0" required value="${mv('protein', v.p)}"></label>
        <label ${req('carbs')}>${t('carbs')} (g)<input name="c" type="number" step="0.1" min="0" required value="${mv('carbs', v.c)}"></label>
        <label ${req('fat')}>${t('fat')} (g)<input name="f" type="number" step="0.1" min="0" required value="${mv('fat', v.f)}"></label>
        <label>${t('fiberG')}<input name="fb" type="number" step="0.1" min="0" value="${val(v.fb)}"></label>
        <fieldset class="span2"><legend>${t('mealsFor')}</legend>
          <label class="inline"><input type="checkbox" name="mB" ${chk(m.includes('B'))}> ${t('mB')}</label>
          <label class="inline"><input type="checkbox" name="mM" ${chk(m.includes('M'))}> ${t('mM')}</label>
          <label class="inline"><input type="checkbox" name="mS" ${chk(m.includes('S'))}> ${t('mS')}</label></fieldset>
        <label>${t('unitG')}<input name="ug" type="number" step="1" min="1" value="${val(v.unit && v.unit.g)}"></label>
        <label>${t('unitName')}<input name="un" maxlength="20" value="${val(v.unit && (S.lang === 'en' ? v.unit.en : v.unit.pt))}"></label>
        <label>${t('gTbsp')}<input name="gcs" type="number" step="0.5" min="1" value="${val(ms.csopa)}"></label>
        <label>${t('gTsp')}<input name="gcc" type="number" step="0.5" min="0.5" value="${val(ms.ccha)}"></label>
        <input type="hidden" name="por" value="${val(v.serving)}">
        <p class="muted small span4">${t('per100')}</p>
        <button class="btn" type="submit">${id === 'labelForm' ? t('labelSave') : t('add')}</button>
      </form>`;
  }

  // ---------------- Leitura do rótulo por foto ----------------
  let LS = { status: 'idle' }; // estado da leitura (não é guardado)
  const macroLine = f => `${n(f.k)} kcal · ${t('pS')} ${n(f.p, 1)} · ${t('cS')} ${n(f.c, 1)} · ${t('fS')} ${n(f.f, 1)} <span class="dim">/ 100 g</span>`;
  function openCustomFoodEditor(id) {
    const f = fmap()[id], form = $('#customForm');
    if (!f || (!f.custom && !(f.shared && f.mine)) || !form) return false;
    const details = form.closest('details');
    if (details) details.open = true;
    form.outerHTML = foodForm('customForm', { editId: f.id, name: f.pt, cat: f.cat, k: f.k, p: f.p, c: f.c, f: f.f, fb: f.fb, m: f.m,
      unit: f.unit, meas: f.meas, serving: f.por });
    const edited = $('#customForm');
    edited?.querySelector('[name=name]')?.focus();
    edited?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return true;
  }

  function labelBox() {
    if (LS.status === 'reading') return `<div class="note info"><span><span class="spinner"></span> ${t('labelReading')}</span></div>`;
    if (LS.status === 'error') return `<div class="note warn"><span>${t('lerr_' + LS.error)}</span> <button class="btn small ghost" data-act="labelManual">${t('manual')}</button></div>
      ${LS.tried && LS.tried.length ? `<p class="muted small">${esc(LS.tried.join(' · '))}</p>` : ''}`;
    if (LS.status === 'done') {
      const f = fmap()[LS.savedId]; if (!f) return '';
      return `<div class="note ok"><span><b>${t('labelAdded', { name: esc(fname(f)) })}</b><br><small>${esc(t('cat_' + f.cat))} · ${macroLine(f)}${LS.food && LS.food.liquid ? ' · ' + t('liquidNote') : ''}</small></span>
        <span class="row gap"><button class="btn small ghost" data-act="labelEdit">${t('labelEdit')}</button><button class="btn small ghost" data-act="labelUndo">${t('labelUndo')}</button></span></div>`;
    }
    if (LS.status === 'review') {
      const miss = (LS.food && LS.food.missing) || [];
      const msgs = (LS.flags || []).map(fl => (fl === 'missing' ? t('lf_missing', { list: miss.map(x => t(x)).join(', ') }) : t('lf_' + fl)));
      return `${msgs.length ? `<div class="note warn"><span>${t('labelReview')}<br>${msgs.map(x => '· ' + x).join('<br>')}</span></div>` : ''}
        ${foodForm('labelForm', LS.food || {}, miss)}`;
    }
    return '';
  }
  const setLabel = st => { LS = st; const box = $('#labelBox'); if (box) box.innerHTML = labelBox(); };

  function foodFromForm(fd) {
    const g = k => fd.get(k);
    const p = +g('p') || 0, c = +g('c') || 0, f = +g('f') || 0;
    const m = (g('mB') ? 'B' : '') + (g('mM') ? 'M' : '') + (g('mS') ? 'S' : '') || 'BMS';
    const name = (g('name') || '').trim();
    const food = {
      id: g('editId') || 'c_' + Date.now().toString(36), pt: name, en: name, cat: g('cat'),
      k: +g('k') || Math.round(p * 4 + c * 4 + f * 9), p, c, f, fb: +g('fb') || 0, m, custom: true,
    };
    if (+g('ug') > 0) food.unit = { g: +g('ug'), pt: g('un') || 'un', en: g('un') || 'unit' };
    const meas = []; if (+g('gcs') > 0) meas.push(['csopa', +g('gcs')]); if (+g('gcc') > 0) meas.push(['ccha', +g('gcc')]);
    if (meas.length) food.meas = meas;
    food.por = food.unit ? food.unit.g : (+g('por') || ({ veg: 150, fruit: 120, fat: 15 }[food.cat] || 100));
    return food;
  }
  // Converte a leitura do servidor num alimento da app
  function foodFromLabel(L) {
    const food = { id: 'c_' + Date.now().toString(36), pt: String(L.name || '').slice(0, 60), en: String(L.name || '').slice(0, 60), cat: MF.CATS.includes(L.cat) ? L.cat : 'carb',
      k: +L.k || 0, p: +L.p || 0, c: +L.c || 0, f: +L.f || 0, fb: +L.fb || 0, m: /^[BMS]{1,3}$/.test(L.m || '') ? L.m : 'BMS', custom: true, fromPhoto: true };
    if (L.unit && +L.unit.g > 0) food.unit = { g: +L.unit.g, pt: cleanText(L.unit.pt) || 'un', en: cleanText(L.unit.en) || 'unit' };
    if (L.meas) food.meas = L.meas;
    food.por = food.unit ? food.unit.g : (L.serving || ({ veg: 150, fruit: 120, fat: 15 }[food.cat] || 100));
    return food;
  }

  // Limpa um estado vindo de fora (ficheiro importado, nuvem, armazenamento antigo): só passam formas esperadas.
  const DATE = /^\d{4}-\d{2}-\d{2}$/, SAFE_ID = /^[\w.\-]{1,80}$/, POSES = ['front', 'side', 'back'];
  const MEAL_NAMES_OK = ['breakfast', 'morningSnack', 'lunch', 'afternoonSnack', 'dinner', 'supper'];
  function sanitizeState(st) {
    const s = st && typeof st === 'object' ? st : {};
    const num = (x, a, b) => { const v = +x; return Number.isFinite(v) && v >= a && v <= b ? v : null; };
    s.weights = (Array.isArray(s.weights) ? s.weights : []).filter(w => w && DATE.test(w.date) && num(w.kg, 20, 400) !== null)
      .map(w => ({ date: w.date, kg: +w.kg, ...(num(w.waist, 20, 300) !== null ? { waist: +w.waist } : {}), ...(num(w.kcal, 0, 20000) !== null ? { kcal: +w.kcal } : {}) }));
    s.customFoods = (Array.isArray(s.customFoods) ? s.customFoods : []).filter(f => f && SAFE_ID.test(f.id) && MF.CATS.includes(f.cat)
      && typeof f.pt === 'string' && [f.k, f.p, f.c, f.f].every(x => num(x, 0, 1000) !== null)).map(f => {
        const o = { ...f, pt: f.pt.slice(0, 60), en: String(f.en || f.pt).slice(0, 60), m: /^[BMS]{1,3}$/.test(f.m || '') ? f.m : 'BMS', custom: true };
        if (o.unit) o.unit = num(o.unit.g, 0.5, 2000) ? { g: +o.unit.g, pt: cleanText(o.unit.pt) || 'un', en: cleanText(o.unit.en) || 'unit' } : undefined;
        if (o.meas) o.meas = (Array.isArray(o.meas) ? o.meas : []).filter(e => Array.isArray(e) && MEAS_KEYS.includes(e[0]) && num(e[1], 0.5, 500)).map(e => [e[0], +e[1]]);
        return o;
      });
    s.giFoods = (Array.isArray(s.giFoods) ? s.giFoods : []).filter(f => f && SAFE_ID.test(f.id) && typeof f.pt === 'string' && f.pt.length <= 120)
      .map(f => ({ id: f.id, foodId: f.foodId && SAFE_ID.test(f.foodId) ? f.foodId : f.id, pt: f.pt.slice(0, 120), en: String(f.en || f.pt).slice(0, 120), gi: Number.isInteger(f.gi) && f.gi >= 0 && f.gi <= 150 ? f.gi : null,
        detail: String(f.detail || '').slice(0, 300), source: 'https://glycemicindex.com/gi-search/' }));
    const suppMeals = ['breakfast', 'morningSnack', 'lunch', 'afternoonSnack', 'dinner', 'supper'];
    const suppUnits = ['mg', 'mcg', 'g', 'ml', 'capsule', 'tablet', 'scoop'];
    s.supplements = (Array.isArray(s.supplements) ? s.supplements : []).filter(x => x && SAFE_ID.test(x.id) && typeof x.name === 'string' && x.name.trim()).slice(0, 300).map(x => ({
      id: x.id, name: x.name.trim().slice(0, 80), brand: String(x.brand || '').slice(0, 60),
      labelServing: String(x.labelServing || '').slice(0, 120), directions: String(x.directions || '').slice(0, 500),
      activeIngredients: (Array.isArray(x.activeIngredients) ? x.activeIngredients : []).filter(v => typeof v === 'string').slice(0, 20).map(v => v.slice(0, 120)),
      slots: (Array.isArray(x.slots) ? x.slots : []).filter(q => q && SAFE_ID.test(q.id) && suppMeals.includes(q.meal)).slice(0, 12).map(q => ({
        id: q.id, dose: num(q.dose, 0.01, 100000), unit: suppUnits.includes(q.unit) ? q.unit : 'mg', meal: q.meal,
        time: typeof q.time === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(q.time) ? q.time : ''
      }))
    }));
    const suppLog = {};
    for (const [k, v] of Object.entries(s.supplementLog || {})) if (v === true && /^\d{4}-\d{2}-\d{2}\/[\w.\-]{1,80}\/[\w.\-]{1,80}$/.test(k)) suppLog[k] = true;
    s.supplementLog = suppLog;
    const foods = {}; for (const [k, v] of Object.entries(s.foods || {})) if (SAFE_ID.test(k)) foods[k] = { like: !!(v && v.like), buy: !!(v && v.buy) };
    s.foods = foods;
    s.photoMeta = (Array.isArray(s.photoMeta) ? s.photoMeta : []).filter(p => p && SAFE_ID.test(p.id) && DATE.test(p.date) && POSES.includes(p.pose));
    const pd = {}; for (const [k, v] of Object.entries(s.photoDeleted || {})) if (SAFE_ID.test(k) && num(v, 0, 9e15)) pd[k] = +v;
    s.photoDeleted = pd;
    const ck = {}; for (const [k, v] of Object.entries(s.clock && typeof s.clock === 'object' ? s.clock : {})) if (k.length <= 120 && num(v, 0, 9e15) !== null) ck[k] = +v;
    s.clock = ck; // horas de alteração por registo (merge.js)
    s.diary = MF.diary.sanitize(s.diary);
    if (s.plan && Array.isArray(s.plan.days)) {
      s.plan.days = s.plan.days.filter(d => d && Array.isArray(d.meals)).map(d => ({ meals: d.meals.filter(m => m && MEAL_NAMES_OK.includes(m.name) && ['B', 'M', 'S'].includes(m.type))
        .map(m => ({ type: m.type, name: m.name, items: (Array.isArray(m.items) ? m.items : []).filter(i => i && SAFE_ID.test(i.id) && num(i.g, 0, 5000) !== null)
          .map(i => ({ id: i.id, g: +i.g, ...(i.locked ? { locked: true } : {}), ...(MEAS_KEYS.concat(['unit']).includes(i.u) ? { u: i.u } : {}) })) })) }));
    } else s.plan = null;
    if (s.profile) for (const k of ['age', 'height', 'weight', 'bodyfat', 'protein', 'fat', 'carbs', 'kcalPos', 'activity', 'kcalOverride', 'meals', 'days'])
      if (s.profile[k] !== null && s.profile[k] !== undefined && num(s.profile[k], 0, 100000) === null) s.profile[k] = null;
    if (s.profile && !MF.GOALS[s.profile.goal]) s.profile.goal = 'cut';
    return s;
  }

  const SHARED_PREFIX = 'sh_';
  // Dados de outras pessoas: só passa o que tem a forma esperada (a base de dados também o garante).
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const MEAS_KEYS = ['csopa', 'ccha', 'chav', 'copo', 'punhado', 'clara', 'media', 'metade', 'fatia', 'quadrado'];
  const fin = (x, a, b) => { const v = +x; return Number.isFinite(v) && v >= a && v <= b ? v : null; };
  const cleanText = s => (typeof s === 'string' ? s.replace(/[^\p{L}\s.\-]/gu, '').slice(0, 20) : '');
  function sharedToFood(r) {
    if (!r || !UUID.test(r.id) || !MF.CATS.includes(r.cat) || typeof r.name !== 'string') return null;
    const k = fin(r.k, 0, 950), p = fin(r.p, 0, 100), c = fin(r.c, 0, 100), f = fin(r.f, 0, 100);
    if ([k, p, c, f].includes(null)) return null;
    const food = { id: SHARED_PREFIX + r.id, sid: r.id, pt: r.name.slice(0, 60), en: r.name.slice(0, 60), cat: r.cat, k, p, c, f,
      fb: fin(r.fb, 0, 100) || 0, m: /^[BMS]{1,3}$/.test(r.m || '') ? r.m : 'BMS', shared: true, mine: !!r.mine,
      source: r.source === 'label' ? 'label' : 'manual' };
    const ug = r.unit && fin(r.unit.g, 0.5, 2000);
    if (ug) food.unit = { g: ug, pt: cleanText(r.unit.pt) || 'un', en: cleanText(r.unit.en) || 'unit' };
    if (Array.isArray(r.meas)) {
      const meas = r.meas.filter(e => Array.isArray(e) && MEAS_KEYS.includes(e[0]) && fin(e[1], 0.5, 500)).map(e => [e[0], +e[1]]).slice(0, 6);
      if (meas.length) food.meas = meas;
    }
    const por = fin(r.por, 1, 2000); if (por) food.por = por;
    return food;
  }
  const foodToRow = (f, source) => {
    const row = { name: f.pt.trim(), cat: f.cat, k: Math.round(f.k), p: +f.p, c: +f.c, f: +f.f, fb: +f.fb || 0, m: f.m || 'BMS', source };
    if (f.unit) row.unit = f.unit; if (f.meas) row.meas = f.meas; if (f.por) row.por = f.por;
    return row;
  };
  function setShared(rows) {
    S.sharedFoods = (rows || []).map(sharedToFood).filter(Boolean);
    save(); if (S.tab === 'foods') { const fl = $('#foodlist'); if (fl) fl.innerHTML = foodList(); }
  }
  // Guardar um alimento: com sessão vai para o catálogo da comunidade; sem sessão (ou se falhar) fica só teu.
  async function saveFood(food, source, keepLocalOnDuplicate = false) {
    const sy = MF.sync;
    if (sy && sy.available && sy.user && navigator.onLine) {
      try {
        let res;
        if (food.sid) res = { row: await sy.updateShared(food.sid, foodToRow(food, source)), created: false, updated: true };
        else res = await sy.publishFood(foodToRow(food, source));
        if (res.conflict) { upsertCustom(food); toast(t('sharedConflict')); return food; }
        if (keepLocalOnDuplicate && !res.created && !res.updated) { upsertCustom(food); return food; }
        const sf = sharedToFood(res.row);
        if (!sf) throw new Error('invalid');
        S.sharedFoods = (S.sharedFoods || []).filter(x => x.id !== sf.id).concat(sf);
        S.customFoods = S.customFoods.filter(x => x.id !== food.id); // se era privado, passa a ser da comunidade
        if (!S.foods[sf.id]) S.pendingNew = (S.pendingNew || 0) + 1;
        S.foods[sf.id] = { like: true, buy: true };
        save();
        if (!res.created && !res.updated) toast(t('sharedExisted'));
        return sf;
      } catch (e) { toast(t('sharedFailed')); }
    }
    upsertCustom(food);
    return food;
  }
  function upsertCustom(food) {
    const i = S.customFoods.findIndex(x => x.id === food.id);
    if (i >= 0) S.customFoods[i] = food;
    else { S.customFoods.push(food); S.pendingNew = (S.pendingNew || 0) + 1; }
    S.foods[food.id] = { like: true, buy: true };
    save();
  }
  async function readLabel(file) {
    setLabel({ status: 'reading' });
    let res;
    try {
      const blob = await MF.photos.compress(file, 1600);
      const dataUrl = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); });
      const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
      if (SY() && MF.sync.user) res = await MF.sync.readLabel(dataUrl);
      else if (!isLocal) return setLabel({ status: 'error', error: 'needLogin' });
      else {
        const resp = await fetch('api/label', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image: dataUrl }) });
        if (!resp.ok) return setLabel({ status: 'error', error: resp.status === 413 ? 'tooBig' : 'noServer' });
        res = await resp.json();
      }
    } catch (e) { return setLabel({ status: 'error', error: location.protocol === 'file:' ? 'noServer' : 'net' }); }
    if (!res.ok) return setLabel({ status: 'error', error: res.error || 'allFailed', tried: res.tried });
    // Leitura limpa (todos os macros, kcal coerentes com os macros, nome lido): guarda logo. Senão, revisão.
    const clean = (res.flags || []).every(fl => fl === 'fromServing');
    if (clean) {
      const food = await saveFood(foodFromLabel(res.food), 'label');
      setLabel({ status: 'done', savedId: food.id, food: res.food });
      updateAvail(); const fl = $('#foodlist'); if (fl) fl.innerHTML = foodList();
    } else setLabel({ status: 'review', food: res.food, flags: res.flags });
  }

  function foodList() {
    const q = foodQuery.trim().toLowerCase();
    const cat = S.ui.cat;
    const list = allFoods().filter(f => (cat === 'all' || f.cat === cat) && (!q || f.pt.toLowerCase().includes(q) || (f.en || '').toLowerCase().includes(q)));
    const groups = MF.CATS.map(c => [c, list.filter(f => f.cat === c)]).filter(([, l]) => l.length);
    return groups.map(([c, l]) => `<h3 class="cat-h c-${c}"><img class="cat-img" src="${IMG.cat(c)}" alt="" loading="lazy">${t('cat_' + c)}<small class="muted">${l.length}</small></h3><div class="foods">${l.map(f => {
      const st = S.foods[f.id] || {};
      return `<div class="food ${st.like && st.buy ? 'avail' : ''}">
        <span class="fthumb" style="background-image:url(${IMG.cat(f.cat)})"></span>
        <div class="fmain"><b>${esc(fname(f))}</b>${f.custom ? ` <span class="tag">${t('custom')}</span>` : ''}${f.shared ? ` <span class="tag shared">${f.mine ? t('sharedMine') : t('sharedTag')}</span>` : ''}
          <small class="muted">${n(f.k)} kcal · ${t('pS')} ${n(f.p, 1)} · ${t('cS')} ${n(f.c, 1)} · ${t('fS')} ${n(f.f, 1)} <span class="dim">/ 100 g</span></small></div>
        <div class="ftog">
          <button class="tog like ${st.like ? 'on' : ''}" data-act="like" data-id="${f.id}" aria-pressed="${!!st.like}" aria-label="${esc(t('like') + ': ' + fname(f))}">${t('like')}</button>
          <button class="tog buy ${st.buy ? 'on' : ''}" data-act="buy" data-id="${f.id}" aria-pressed="${!!st.buy}" aria-label="${esc(t('buy') + ': ' + fname(f))}">${t('buy')}</button>
          ${f.custom || (f.shared && f.mine) ? `<button class="btn small ghost" data-act="editCustom" data-id="${f.id}">${t('editFood')}</button>` : ''}
          ${f.custom ? `<button class="icon small" data-act="delCustom" data-id="${f.id}" title="${t('del')}" aria-label="${esc(t('del') + ': ' + fname(f))}">${ICON.x}</button>` : ''}
          ${f.shared && f.mine ? `<button class="icon small" data-act="delShared" data-id="${f.id}" title="${t('del')}" aria-label="${esc(t('del') + ': ' + fname(f))}">${ICON.x}</button>` : ''}
        </div></div>`;
    }).join('')}</div>`).join('');
  }

  // ---------------- Dieta ----------------
  function viewPlan() {
    const av = available();
    if (!av.length) return `<section class="card empty with-img" style="background-image:linear-gradient(rgba(10,14,12,.78),rgba(10,14,12,.9)),url(img/cat-carb.jpg)"><p>${t('noFoods')}</p><button class="btn" data-act="tab" data-v="foods">${t('goFoods')}</button></section>`;
    const T = targets(), p = S.profile;
    const reco = MF.recommendMeals(T, p.weight);
    const nm = p.meals || reco.ideal;
    // Os alimentos mudaram desde que a dieta foi gerada: gera de novo sozinho,
    // exceto se houver quantidades fixadas à mão (aí só avisa, para não as perder).
    let foodsChanged = false;
    if (S.plan && S.plan.akey !== akey()) {
      if (!hasManual(S.plan)) { generate(true); setTimeout(() => toast(t('autoRegen')), 50); }
      else foodsChanged = true;
    }
    const plan = S.plan;
    const controls = `<section class="card">
      <div class="row wrap between gap">
        <div><span class="lbl">${t('mealsTitle')}</span><div class="seg">${[3, 4, 5, 6].map(k => `<button class="${nm === k ? 'on' : ''} ${reco.ideal === k ? 'reco' : ''}" data-act="meals" data-v="${k}">${k}</button>`).join('')}</div></div>
        <div><span class="lbl">${t('daysVariants')}</span><div class="seg">${[1, 2, 3, 7].map(k => `<button class="${p.days === k ? 'on' : ''}" data-act="days" data-v="${k}">${k}</button>`).join('')}</div></div>
        <div class="row gap wrap"><button class="btn" data-act="generate">${t('generate')}</button>${plan ? `<button class="btn ghost" data-act="readjust">${t('readjust')}</button><button class="btn ghost" data-act="downloadPlanPdf">${t('downloadDietPdf')}</button>` : ''}</div>
      </div>
      <p class="muted small">${t('mealsReco', { n: nm, min: reco.min, max: reco.max, per: n(T.p / nm), lo: n(reco.low), hi: n(reco.high) })}
        ${plan ? `<br>${t('generatedAt', { t: new Date(plan.createdAt).toLocaleString(S.lang === 'en' ? 'en-GB' : 'pt-PT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) })}` : ''}</p>
    </section>` + (foodsChanged ? `<div class="note warn">${t('foodsChanged')} <button class="btn small" data-act="generate">${t('generate')}</button></div>` : '');
    if (!plan) return controls + `<section class="card empty with-img" style="background-image:linear-gradient(rgba(10,14,12,.78),rgba(10,14,12,.9)),url(img/hero.jpg)"><p>${t('noPlan')}</p><button class="btn" data-act="generate">${t('generate')}</button></section>` + suggestCard(av, T, fmap());
    const fm = fmap();
    const di = clamp(S.dayIdx, 0, plan.days.length - 1);
    const day = plan.days[di];
    const tot = MF.dayTotals(day, fm);
    const stale = plan.tkey !== tkey(T);
    const bar = (label, v, tg, unit, cls) => {
      const pct = tg ? v / tg : 0, ok = Math.abs(pct - 1) <= 0.07;
      return `<div class="bar ${cls}"><div class="bl"><span>${label}</span><b class="${ok ? 'ok' : 'off'}">${n(v)}<small> / ${n(tg)} ${unit}</small></b></div>
        <div class="track"><div style="width:${Math.min(100, pct * 100)}%"></div></div></div>`;
    };
    const dayTabs = plan.days.length > 1 ? `<div class="chips">${plan.days.map((_, i) => `<button class="chip ${i === di ? 'on' : ''}" data-act="day" data-v="${i}">${t('day', { n: i + 1 })}</button>`).join('')}</div>` : '';
    return controls +
      (stale ? `<div class="note warn">${t('planStale')} <button class="btn small" data-act="readjust">${t('readjust')}</button></div>` : '') +
      `<section class="card sticky-totals">${dayTabs}
        <div class="bars">${bar('kcal', tot.k, T.kcal, '', 'k')}${bar(t('protein'), tot.p, T.p, 'g', 'p')}${bar(t('carbs'), tot.c, T.c, 'g', 'c')}${bar(t('fat'), tot.f, T.f, 'g', 'f')}</div>
        <p class="muted small">${t('editHint')}</p></section>
      <div class="meals">${day.meals.map((m, mi) => mealCard(m, mi, fm, av)).join('')}</div>
      ${suggestCard(av, T, fm)}
      ${analysisCard(plan, T, av, fm)}`;
  }

  function downloadPlanPdf() {
    if (!S.plan || !S.plan.days.length) return;
    const di = clamp(S.dayIdx, 0, S.plan.days.length - 1);
    const day = S.plan.days[di], fm = fmap(), tot = MF.dayTotals(day, fm);
    const title = `MacroForge - ${t('day', { n: di + 1 })}`;
    const lines = [
      { text: 'MacroForge', size: 23, bold: true, gap: 0 },
      { text: title, size: 12, gap: 3 },
      { text: `${n(tot.k)} kcal  |  ${t('pS')} ${n(tot.p)} g  |  ${t('cS')} ${n(tot.c)} g  |  ${t('fS')} ${n(tot.f)} g`, size: 10, gap: 10 },
    ];
    for (const meal of day.meals) {
      lines.push({ text: t(meal.name), size: 16, bold: true, gap: 14 });
      for (const it of meal.items) {
        const f = fm[it.id];
        if (f && it.g > 0) lines.push({ text: `${fname(f)}  -  ${n(it.g)} g`, size: 11, gap: 2 });
      }
      lines.push({ text: '', size: 5, gap: 3 });
    }
    lines.push({ text: t('pdfShareHint'), size: 9, gap: 10 });
    const winAnsi = new Map([[0x20ac, 0x80], [0x201a, 0x82], [0x0192, 0x83], [0x201e, 0x84], [0x2026, 0x85], [0x2020, 0x86], [0x2021, 0x87], [0x02c6, 0x88], [0x2030, 0x89], [0x0160, 0x8a], [0x2039, 0x8b], [0x0152, 0x8c], [0x017d, 0x8e], [0x2018, 0x91], [0x2019, 0x92], [0x201c, 0x93], [0x201d, 0x94], [0x2022, 0x95], [0x2013, 0x96], [0x2014, 0x97], [0x02dc, 0x98], [0x2122, 0x99], [0x0161, 0x9a], [0x203a, 0x9b], [0x0153, 0x9c], [0x017e, 0x9e], [0x0178, 0x9f]]);
    const pdfLiteral = value => {
      let out = '';
      for (const ch of String(value)) {
        let cp = ch.codePointAt(0);
        if (winAnsi.has(cp)) cp = winAnsi.get(cp);
        else if (cp > 255 || (cp >= 0x80 && cp < 0xa0)) cp = 0x3f;
        if (cp === 0x28 || cp === 0x29 || cp === 0x5c) out += '\\';
        out += String.fromCharCode(cp);
      }
      return `(${out})`;
    };
    const byteString = value => Uint8Array.from(value, ch => ch.charCodeAt(0) & 255);
    const pages = [[]];
    let y = 790;
    for (const line of lines) {
      y -= line.gap;
      const max = line.size >= 16 ? 48 : 76;
      const words = line.text ? line.text.split(/\s+/) : [''];
      const wrapped = [];
      let current = '';
      for (const word of words) {
        const next = current ? `${current} ${word}` : word;
        if (next.length > max && current) { wrapped.push(current); current = word; }
        else current = next;
      }
      if (current || !wrapped.length) wrapped.push(current);
      for (const text of wrapped) {
        if (y < 48) { pages.push([]); y = 790; }
        pages[pages.length - 1].push(`BT /${line.bold ? 'F2' : 'F1'} ${line.size} Tf 50 ${y} Td ${pdfLiteral(text)} Tj ET`);
        y -= line.size + 7;
      }
    }
    const objects = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      `<< /Type /Pages /Kids [${pages.map((_, i) => `${5 + i * 2} 0 R`).join(' ')}] /Count ${pages.length} >>`,
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    ];
    pages.forEach((commands, i) => {
      const content = commands.join('\n');
      objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${6 + i * 2} 0 R >>`);
      objects.push(`<< /Length ${byteString(content).length} >>\nstream\n${content}\nendstream`);
    });
    const chunks = [byteString('%PDF-1.4\n')], offsets = [0];
    let length = chunks[0].length;
    objects.forEach((object, i) => {
      offsets.push(length);
      const chunk = byteString(`${i + 1} 0 obj\n${object}\nendobj\n`);
      chunks.push(chunk); length += chunk.length;
    });
    const xrefAt = length;
    let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i < offsets.length; i++) xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    xref += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF`;
    chunks.push(byteString(xref));
    const pdf = new Uint8Array(chunks.reduce((sum, chunk) => sum + chunk.length, 0));
    let offset = 0;
    for (const chunk of chunks) { pdf.set(chunk, offset); offset += chunk.length; }
    const filename = `MacroForge-dia-${di + 1}.pdf`;
    const file = new File([pdf], filename, { type: 'application/pdf' });
    const shareData = { title, files: [file] };
    if (navigator.share && navigator.canShare?.(shareData)) {
      navigator.share(shareData).catch(error => { if (error.name !== 'AbortError') savePdfFile(file, filename); });
      return;
    }
    savePdfFile(file, filename);
  }
  function savePdfFile(file, filename) {
    const url = URL.createObjectURL(file), link = document.createElement('a');
    link.href = url; link.download = filename; document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // Nome de uma medida, no singular ou plural ("1 colher de sopa", "2 colheres de sopa")
  function measName(f, key, count) {
    if (key === 'g') return 'g';
    if (key === 'unit') { const u = S.lang === 'en' ? f.unit.en : f.unit.pt; return esc(u) + (count > 1.01 ? 's' : ''); }
    return MEAS_KEYS.includes(key) ? t((count > 1.01 ? 'mp_' : 'ms_') + key) : '';
  }
  const fmtCount = c => { const i = Math.floor(c), h = c - i >= 0.5; return i === 0 && h ? '½' : `${i}${h ? '½' : ''}`; };
  function unitText(f, g) {
    const parts = [];
    if (f.unit) { const k = g / f.unit.g; parts.push(`${n(k, k % 1 ? 1 : 0)} ${measName(f, 'unit', k)}`); }
    const hh = MF.household(f, g);
    if (hh) parts.push(hh.map(([k, c]) => `${fmtCount(c)} ${measName(f, k, c)}`).join(' + '));
    return parts.length ? '≈ ' + parts.join(' · ') : '';
  }
  // Campo de quantidade com seletor de unidade (g, unidade, colheres...). O plano guarda sempre gramas.
  function qtyField(f, it, mi, ii) {
    const units = MF.unitsOf(f);
    const cur = units.find(u => u[0] === it.u) || units[0];
    const val = cur[0] === 'g' ? Math.round(it.g * 10) / 10 : Math.round(it.g / cur[1] * 10) / 10;
    const step = cur[0] === 'g' ? (MF.stepOf(f) >= 10 ? 5 : 1) : 0.5;
    const sel = units.length > 1
      ? `<select data-act="qtyUnit" data-m="${mi}" data-i="${ii}" aria-label="${esc(t('unitOf', { f: fname(f) }))}">${units.map(([k]) => `<option value="${esc(k)}" ${k === cur[0] ? 'selected' : ''}>${esc(measName(f, k, 2))}</option>`).join('')}</select>`
      : (f.custom || f.shared)
        ? `<button type="button" class="unit-edit" data-act="editCustom" data-id="${f.id}" title="${esc(t('addUnitOf', { f: fname(f) }))}" aria-label="${esc(t('addUnitOf', { f: fname(f) }))}">g +</button>`
        : '<span>g</span>';
    return `<div class="iqty"><input type="number" inputmode="decimal" min="0" step="${step}" value="${val}" data-act="qty" data-m="${mi}" data-i="${ii}" aria-label="${esc(t('qtyOf', { f: fname(f) }))}">${sel}</div>`;
  }
  function mealCard(m, mi, fm, av) {
    const tot = MF.totals(m.items, fm);
    const rows = m.items.map((it, ii) => {
      const f = fm[it.id]; if (!f) return '';
      const q = it.g / 100;
      const alts = av.filter(a => MF.role(a) === MF.role(f) && a.id !== f.id);
      return `<div class="item ${it.locked ? 'locked' : ''}">
        <div class="iname"><b>${esc(fname(f))}</b><small class="muted">${unitText(f, it.g)}</small></div>
        ${qtyField(f, it, mi, ii)}
        <div class="imac muted">${n(f.k * q)} kcal · ${t('pS')} ${n(f.p * q)} · ${t('cS')} ${n(f.c * q)} · ${t('fS')} ${n(f.f * q)}</div>
        <div class="iact">
          <select data-act="swap" data-m="${mi}" data-i="${ii}" ${alts.length ? '' : 'disabled'} title="${t('swap')}" aria-label="${esc(t('swap') + ' ' + fname(f))}"><option value="">⇄</option>${alts.map(a => `<option value="${a.id}">${esc(fname(a))}</option>`).join('')}</select>
          <button class="icon small ${it.locked ? 'on' : ''}" data-act="lock" data-m="${mi}" data-i="${ii}" title="${t('lock')}" aria-label="${esc(t('lock') + ': ' + fname(f))}" aria-pressed="${!!it.locked}">${it.locked ? ICON.lock : ICON.unlock}</button>
          <button class="icon small" data-act="remove" data-m="${mi}" data-i="${ii}" title="${t('remove')}" aria-label="${esc(t('remove') + ': ' + fname(f))}">${ICON.x}</button>
        </div></div>`;
    }).join('');
    const inMeal = new Set(m.items.map(i => i.id));
    const addable = av.filter(a => !inMeal.has(a.id));
    const sugIds = MF.suggestForMeal(m.type, sugOpts(av, fm));
    return `<section class="card meal">
      <div class="meal-banner" style="background-image:url(${IMG.meal(m.name)})">
        <div class="meal-h"><h3>${t(m.name)}</h3><span>${n(tot.k)} kcal · ${t('pS')} ${n(tot.p)} · ${t('cS')} ${n(tot.c)} · ${t('fS')} ${n(tot.f)}</span></div></div>
      ${rows}
      <select class="add" data-act="addFood" data-m="${mi}" aria-label="${esc(t('addFood') + ' · ' + t(m.name))}"><option value="">${t('addFood')}</option>${MF.CATS.map(c => {
        const l = addable.filter(a => a.cat === c); return l.length ? `<optgroup label="${t('cat_' + c)}">${l.map(a => `<option value="${a.id}">${esc(fname(a))}</option>`).join('')}</optgroup>` : '';
      }).join('')}${sugIds.length ? `<optgroup label="${t('sugInMeal')}">${sugIds.map(id => `<option value="new:${id}">+ ${esc(fname(fm[id]))}</option>`).join('')}</optgroup>` : ''}</select>
    </section>`;
  }

  const sugOpts = (av, fm) => ({ available: av, allFoods: allFoods(), plan: S.plan, targets: targets(), fmap: fm, dismissed: S.dismissed });
  function suggestCard(av, T, fm) {
    const list = MF.suggest({ ...sugOpts(av, fm), limit: 8 });
    const nd = Object.keys(S.dismissed).length;
    const fmac = f => `${n(f.k)} kcal · ${t('pS')} ${n(f.p, 1)} · ${t('cS')} ${n(f.c, 1)} · ${t('fS')} ${n(f.f, 1)} <span class="dim">/ 100 g</span>`;
    return `<section class="card">
      <div class="row between wrap"><div><h2>${t('sugTitle')}</h2><p class="muted small">${t('sugHelp')}</p></div>
        ${nd ? `<button class="btn small ghost" data-act="undismiss">${t('dismissedReset', { n: nd })}</button>` : ''}</div>
      ${S.pendingNew ? `<div class="note info">${t('sugPending', { n: S.pendingNew })} <button class="btn small" data-act="generate">${t('generate')}</button></div>` : ''}
      ${list.length ? `<div class="sugs">${list.map(s => { const f = fm[s.id]; return `<div class="sug">
          <div class="fmain"><b>${esc(fname(f))}</b><small class="muted">${fmac(f)}</small>
            <div class="why">${s.why.map(w => `<span class="tag">${t('r_' + w)}</span>`).join('')}</div></div>
          <div class="sug-act"><button class="btn small" data-act="sugAdd" data-id="${f.id}">${t('sugAdd')}</button>
            <button class="btn small ghost" data-act="sugDismiss" data-id="${f.id}">${t('sugDismiss')}</button></div></div>`; }).join('')}</div>`
        : `<p class="muted">${t('sugEmpty')}</p>`}
    </section>`;
  }

  function analysisCard(plan, T, av, fm) {
    const A = MF.analyze(plan, T, av, allFoods(), fm);
    const sug = s => (s && s.length ? `<div class="sugg">${t('suggest')} ${s.map(id => `<button class="chip small" data-act="quickAdd" data-id="${id}">+ ${esc(fname(fm[id]))}</button>`).join('')}</div>` : '');
    const li = (x, cls) => `<li class="${cls}">${t(x.k, x.v || { n: x.n })}${sug(x.s)}</li>`;
    return `<section class="card analysis"><h2>${t('analysisTitle')}</h2><div class="grid3">
      <div><h4 class="bad">${t('missingT')}</h4><ul>${A.missing.map(x => li(x, 'bad')).join('') || '<li class="muted">—</li>'}</ul></div>
      <div><h4 class="good">${t('okT')}</h4><ul>${A.ok.map(x => li(x, 'good')).join('') || '<li class="muted">—</li>'}</ul></div>
      <div><h4 class="tip">${t('tipsT')}</h4><ul>${A.tips.map(x => li(x, 'tip')).join('') || '<li class="muted">—</li>'}</ul></div>
    </div></section>`;
  }

  function generate(quiet) {
    const T = targets(), p = S.profile;
    const nm = p.meals || MF.recommendMeals(T, p.weight).ideal;
    S.plan = MF.generatePlan({ available: available(), nMeals: nm, nDays: p.days, seed: (Date.now() ^ (Math.random() * 1e9)) >>> 0, targets: T, fmap: fmap() });
    S.plan.tkey = tkey(T); S.plan.akey = akey();
    S.dayIdx = 0; S.shopChecked = {}; S.pendingNew = 0;
    save(); if (!quiet) rerenderView();
  }
  function resolveDay(d) {
    const T = targets();
    MF.solveDay(S.plan.days[d], T, fmap());
  }
  function readjust() {
    const T = targets(), fm = fmap();
    const av = available();
    S.plan.days.forEach(d => MF.solveDay(d, T, fm, av));
    S.plan.tkey = tkey(T);
    save(); rerenderView();
  }

  // ---------------- Diário ----------------
  const DY = () => MF.diary;
  const diaryDate = () => (S.ui.diaryDate && DY().DATE.test(S.ui.diaryDate) ? S.ui.diaryDate : today());
  const isBase = id => MF.FOODS.some(f => f.id === id);
  const entryName = (e, fm) => (fm[e.f] ? fname(fm[e.f]) : e.n || '?');
  const pctOf = (v, tg) => (tg ? Math.round(v / tg * 100) : 0);
  function macroBar(label, v, tg, unit, cls) {
    const pct = tg ? v / tg : 0, ok = Math.abs(pct - 1) <= 0.07;
    return `<div class="bar ${cls}"><div class="bl"><span>${label}</span><b class="${ok ? 'ok' : 'off'}">${n(v)}<small> / ${n(tg)} ${unit}</small></b></div>
      <div class="track"><div style="width:${Math.min(100, pct * 100)}%"></div></div></div>`;
  }
  // Refeições a mostrar: as do esquema de refeições da pessoa, mais as que já tenham registos nesse dia
  function diaryMeals(list) {
    const T = targets(), p = S.profile;
    const names = MF.MEAL_NAMES[p.meals || MF.recommendMeals(T, p.weight).ideal] || MF.MEAL_NAMES[4];
    return DY().MEALS.filter(m => names.includes(m) || list.some(e => e.m === m));
  }
  function diaryFoodOptions() {
    const av = available(), avIds = new Set(av.map(f => f.id)), all = allFoods();
    const opt = f => `<option value="${esc(f.id)}">${esc(fname(f))}</option>`;
    const mine = av.length ? `<optgroup label="${esc(t('diaryMine'))}">${av.map(opt).join('')}</optgroup>` : '';
    return mine + MF.CATS.map(c => { const l = all.filter(f => f.cat === c && !avIds.has(f.id)); return l.length ? `<optgroup label="${esc(t('cat_' + c))}">${l.map(opt).join('')}</optgroup>` : ''; }).join('');
  }
  function viewDiary() {
    const date = diaryDate(), T = targets(), fm = fmap();
    const list = DY().day(S.diary, date), tot = DY().totals(list);
    const dateLabel = new Date(date + 'T12:00:00').toLocaleDateString(S.lang === 'en' ? 'en-GB' : 'pt-PT', { weekday: 'long', day: 'numeric', month: 'long' });
    const opts = diaryFoodOptions();
    const di = S.plan ? clamp(S.dayIdx, 0, S.plan.days.length - 1) : 0;
    const planDay = S.plan && S.plan.days[di];
    const head = `<section class="card">
      <div class="row between wrap gap"><div><h2>${t('diaryTitle')}</h2><p class="muted small">${t('diaryHelp')}</p></div>
        <div class="row gap wrap diary-nav">
          <button class="btn small ghost" data-act="diaryShift" data-v="-1" aria-label="${esc(t('diaryPrev'))}" title="${esc(t('diaryPrev'))}">‹</button>
          <input type="date" value="${date}" data-act="diaryDate" aria-label="${esc(t('date'))}">
          <button class="btn small ghost" data-act="diaryShift" data-v="1" aria-label="${esc(t('diaryNext'))}" title="${esc(t('diaryNext'))}">›</button>
          ${date !== today() ? `<button class="btn small" data-act="diaryToday">${t('diaryToday')}</button>` : ''}
        </div></div>
      <p class="diary-date">${esc(dateLabel)}</p>
      <div class="bars">${macroBar('kcal', tot.k, T.kcal, '', 'k')}${macroBar(t('protein'), tot.p, T.p, 'g', 'p')}${macroBar(t('carbs'), tot.c, T.c, 'g', 'c')}${macroBar(t('fat'), tot.f, T.f, 'g', 'f')}</div>
      ${planDay ? `<div class="row gap wrap"><button class="btn ghost" data-act="diaryFromPlan">${t('diaryFromPlanDay', { d: di + 1 })}</button></div>` : ''}
    </section>`;
    const meals = diaryMeals(list).map(m => {
      const items = list.filter(e => e.m === m), mt = DY().totals(items);
      const inPlan = planDay && planDay.meals.some(pm => pm.name === m && pm.items.length);
      const rows = items.map(e => {
        const f = fm[e.f], q = e.g / 100;
        return `<div class="item">
          <div class="iname"><b>${esc(entryName(e, fm))}</b><small class="muted">${f ? unitText(f, e.g) : ''}</small></div>
          <div class="iqty"><input type="number" inputmode="decimal" min="0" step="1" value="${e.g}" data-act="diaryQty" data-k="${esc(e.key)}" aria-label="${esc(t('diaryGrams'))}"><span>g</span></div>
          <div class="imac muted">${n(e.v[0] * q)} kcal · ${t('pS')} ${n(e.v[1] * q)} · ${t('cS')} ${n(e.v[2] * q)} · ${t('fS')} ${n(e.v[3] * q)}</div>
          <div class="iact"><button class="icon small" data-act="diaryDel" data-k="${esc(e.key)}" aria-label="${esc(t('diaryRemove'))}" title="${esc(t('diaryRemove'))}">${ICON.x}</button></div>
        </div>`;
      }).join('');
      return `<section class="card meal">
        <div class="meal-banner" style="background-image:url(${IMG.meal(m)})">
          <div class="meal-h"><h3>${t(m)}</h3><span>${n(mt.k)} kcal · ${t('pS')} ${n(mt.p)} · ${t('cS')} ${n(mt.c)} · ${t('fS')} ${n(mt.f)}</span></div></div>
        ${rows || `<p class="muted small diary-empty">${t('diaryEmptyMeal')}</p>`}
        <form class="diary-add row gap wrap" data-meal="${m}">
          <select name="food" required aria-label="${esc(t('diaryAddFood'))}"><option value="">${t('diaryAddFood')}</option>${opts}</select>
          <input name="g" type="number" inputmode="decimal" min="1" max="5000" step="1" placeholder="g" aria-label="${esc(t('diaryGrams'))}">
          <button class="btn small" type="submit">${t('diaryAdd')}</button>
          ${inPlan ? `<button class="btn small ghost" type="button" data-act="diaryFromPlan" data-v="${m}">${t('diaryFromPlan')}</button>` : ''}
        </form>
      </section>`;
    }).join('');
    const rec = DY().recent(S.diary, today(), 7);
    const recent = rec.some(d => d.count) ? `<section class="card"><h2>${t('diaryRecent')}</h2>
      <table class="hist"><thead><tr><th>${t('date')}</th><th>kcal</th><th>${t('pS')}</th><th>${t('cS')}</th><th>${t('fS')}</th><th></th></tr></thead><tbody>
      ${rec.map(d => `<tr class="${d.date === date ? 'on' : ''}"><td><button class="linkbtn" data-act="diaryGo" data-v="${d.date}">${d.date}</button></td>
        <td>${d.count ? n(d.k) : '—'}</td><td>${d.count ? n(d.p) : ''}</td><td>${d.count ? n(d.c) : ''}</td><td>${d.count ? n(d.f) : ''}</td>
        <td class="muted small">${d.count ? t('diaryOfTarget', { p: pctOf(d.k, T.kcal) }) : ''}</td></tr>`).join('')}
      </tbody></table></section>` : '';
    return head + `<div class="meals">${meals}</div>` + recent;
  }
  function diaryAdd(meal, foodId, g) {
    const f = fmap()[foodId]; if (!f || !DY().MEALS.includes(meal)) return false;
    S.diary[DY().key(diaryDate())] = DY().entry(f, meal, g > 0 ? g : MF.defaultG(f), !isBase(f.id));
    return true;
  }
  // Copia para o diário as quantidades do dia do plano escolhido no separador Dieta (uma refeição ou todas)
  function diaryFromPlan(meal) {
    const plan = S.plan; if (!plan) return 0;
    const day = plan.days[clamp(S.dayIdx, 0, plan.days.length - 1)], fm = fmap();
    let count = 0;
    for (const m of day.meals) {
      if (meal && m.name !== meal) continue;
      for (const it of m.items) {
        const f = fm[it.id]; if (!f || !(it.g > 0)) continue;
        S.diary[DY().key(diaryDate())] = DY().entry(f, m.name, it.g, !isBase(f.id)); count++;
      }
    }
    return count;
  }

  // ---------------- Compras ----------------
  function shopData() {
    const plan = S.plan, fm = fmap(), tot = {};
    for (let d = 0; d < 7; d++) {
      const day = plan.days[d % plan.days.length];
      for (const m of day.meals) for (const it of m.items) tot[it.id] = (tot[it.id] || 0) + it.g;
    }
    return MF.CATS.map(c => [c, Object.keys(tot).filter(id => fm[id] && fm[id].cat === c).map(id => ({ f: fm[id], g: tot[id] }))]).filter(([, l]) => l.length);
  }
  function amountText(f, g) {
    const w = g >= 1000 ? `${n(g / 1000, 2)} kg` : `${n(g)} g`;
    if (!f.unit) return w;
    const k = Math.ceil(g / f.unit.g - 0.05);
    const u = S.lang === 'en' ? f.unit.en : f.unit.pt;
    return `${w} · ${t('approx', { n: k, u: esc(u) + (k > 1 ? 's' : '') })}`;
  }
  function viewShop() {
    if (!S.plan) return `<section class="card empty with-img" style="background-image:linear-gradient(rgba(10,14,12,.78),rgba(10,14,12,.9)),url(img/meal-lunch.jpg)"><p>${t('noPlan')}</p><button class="btn" data-act="tab" data-v="plan">${t('tabPlan')}</button></section>`;
    const data = shopData();
    return `<section class="card"><div class="row between wrap"><div><h2>${t('shopTitle')}</h2><p class="muted">${t('shopHelp')} ${t('shopWeightNote')}</p></div>
      <div class="row gap"><button class="btn" data-act="copyList">${t('copyList')}</button><button class="btn ghost" data-act="resetChecks">${t('resetChecks')}</button></div></div>
      ${data.map(([c, l]) => `<h3 class="cat-h c-${c}"><img class="cat-img" src="${IMG.cat(c)}" alt="" loading="lazy">${t('cat_' + c)}</h3><ul class="shop">${l.map(({ f, g }) => `
        <li class="${S.shopChecked[f.id] ? 'done' : ''}"><label><input type="checkbox" data-act="shopCheck" data-id="${f.id}" ${chk(S.shopChecked[f.id])}>
        <span>${esc(fname(f))}</span><b>${amountText(f, g)}</b></label></li>`).join('')}</ul>`).join('')}
    </section>`;
  }

  // ---------------- Progresso ----------------
  function viewProgress() {
    const T = targets(), g = MF.GOALS[S.profile.goal];
    const tr = MF.trend(S.weights);
    const ad = MF.adaptive(S.weights, T, g);
    const last = tr[tr.length - 1];
    const sign = x => (x > 0 ? '+' : '') ;
    const stats = `<div class="tiles">
      <div class="tile"><span>${t('trendW')}</span><b>${last ? n(last.trend, 1) + ' kg' : '—'}</b><small>${last ? n(last.kg, 1) + ' kg · ' + last.date : ''}</small></div>
      <div class="tile"><span>${t('weeklyChange')}</span><b>${ad.enough ? sign(ad.weeklyKg) + n(ad.weeklyKg, 2) + ' kg' : '—'}</b><small>${ad.enough ? sign(ad.weeklyPct) + n(ad.weeklyPct, 2) + '%' + t('perWeek') : ''}</small></div>
      <div class="tile"><span>${t('targetRate')}</span><b>${sign(g.rate)}${n(g.rate, 2)}%${t('perWeek')}</b><small>${last ? sign(g.rate) + n(g.rate / 100 * last.trend, 2) + ' kg' + t('perWeek') : ''}</small></div>
    </div>`;
    const adaptive = !ad.enough
      ? `<p class="muted">${t('adaptiveNeed', { n: ad.n || 0 })}</p>`
      : `<div class="tiles">
          <div class="tile"><span>${t('estTdee')}</span><b>${n(ad.tdee)} kcal</b></div>
          <div class="tile accent"><span>${t('recommended')}</span><b>${n(ad.recommended)} kcal</b><small>${t('dailyTarget')}: ${n(T.kcal)}</small></div>
        </div>
        <div class="note ${ad.status === 'onTrack' ? 'ok' : 'warn'}">${t('st_' + ad.status)}</div>
        ${ad.assumed ? `<p class="muted small">${t('assumedNote', { k: n(T.kcal) })}</p>` : ''}
        <button class="btn" data-act="applyKcal" data-v="${ad.recommended}">${t('apply')}</button>`;
    const hist = tr.slice().reverse().slice(0, 14).map(e => `<tr><td>${e.date}</td><td>${n(e.kg, 1)}</td><td>${n(e.trend, 1)}</td><td>${e.waist ? n(e.waist, 1) : ''}</td><td>${e.kcal ? n(e.kcal) : ''}</td>
      <td><button class="icon small" data-act="delWeight" data-v="${e.date}" title="${esc(t('del'))}" aria-label="${esc(t('delWeightOf', { d: e.date }))}">${ICON.x}</button></td></tr>`).join('');
    return `${accountCard()}<div class="grid2">
      <section class="card">
        <h2>${t('logWeight')}</h2>
        <form class="form cols4" id="weightForm">
          <label>${t('date')}<input type="date" name="date" value="${today()}" required></label>
          <label>${t('weightKg')}<input type="number" name="kg" step="0.1" min="30" max="300" required value="${last ? last.kg : S.profile.weight}"></label>
          <label>${t('waist')} <small class="muted">${t('optional')}</small><input type="number" name="waist" step="0.5" min="40" max="200"></label>
          <label>${t('kcalEaten')} <small class="muted">${t('optional')}</small><input type="number" name="kcal" step="10" min="500" max="10000"></label>
          <button class="btn" type="submit">${t('save')}</button>
        </form>
        <p class="muted small">${t('weighHint')}</p>
        ${stats}
        <div class="chart">${chart(tr)}</div>
      </section>
      <section class="card">
        <h2>${t('adaptiveTitle')}</h2>
        ${adaptive}
        <p class="muted small">${t('checkin')}</p>
        ${hist ? `<h3>${t('history')}</h3><table class="hist"><thead><tr><th>${t('date')}</th><th>kg</th><th>${t('trendW')}</th><th>${t('waist')}</th><th>kcal</th><th></th></tr></thead><tbody>${hist}</tbody></table>` : ''}
      </section>
    </div>
    <section class="card">
      <div class="row between wrap"><div><h2>${t('photosTitle')}</h2><p class="muted small">${t('photosLocal')}</p></div>
        <div class="row gap wrap">
          <input type="date" id="photoDate" value="${today()}" aria-label="${esc(t('photoDateL'))}">
          <select id="photoPose" aria-label="${esc(t('pose'))}"><option value="front">${t('front')}</option><option value="side">${t('side')}</option><option value="back">${t('back')}</option></select>
          <label class="btn">${t('addPhotos')}<input type="file" accept="image/*" multiple class="vh" data-act="photoFiles"></label>
        </div></div>
      <div id="compare"></div>
      <div id="gallery" class="gallery"></div>
    </section>
    <section class="card">
      <h2>${t('backupTitle')}</h2><p class="muted small">${t('dataLocal')}</p>
      <div class="row gap"><button class="btn ghost" data-act="export">${t('exportB')}</button>
      <label class="btn ghost">${t('importB')}<input type="file" accept="application/json" class="vh" data-act="import"></label></div>
    </section>`;
  }

  function chart(tr) {
    if (tr.length < 2) return `<p class="muted">${t('chartEmpty')}</p>`;
    const W = 640, H = 230, L = 40, R = 12, Tp = 12, B = 26;
    const xs = tr.map(e => dayNum(e.date));
    let x0 = Math.min(...xs), x1 = Math.max(...xs); if (x1 === x0) x1 = x0 + 1;
    const ys = tr.flatMap(e => [e.kg, e.trend]);
    const y0 = Math.floor(Math.min(...ys) - 0.5), y1 = Math.ceil(Math.max(...ys) + 0.5);
    const X = x => L + (x - x0) / (x1 - x0) * (W - L - R);
    const Y = y => Tp + (1 - (y - y0) / (y1 - y0)) * (H - Tp - B);
    const grid = [];
    const stepY = Math.max(0.5, Math.ceil((y1 - y0) / 4 * 2) / 2);
    for (let y = y0; y <= y1 + 1e-9; y += stepY) grid.push(`<line x1="${L}" x2="${W - R}" y1="${Y(y)}" y2="${Y(y)}" class="gl"/><text x="${L - 6}" y="${Y(y) + 4}" text-anchor="end">${n(y, stepY % 1 ? 1 : 0)}</text>`);
    const pts = tr.map(e => `<circle cx="${X(dayNum(e.date))}" cy="${Y(e.kg)}" r="3" class="raw"/>`).join('');
    const line = tr.map(e => `${X(dayNum(e.date)).toFixed(1)},${Y(e.trend).toFixed(1)}`).join(' ');
    return `<svg viewBox="0 0 ${W} ${H}" class="wchart" role="img" aria-label="${esc(t('chartAria', { a: tr[0].date, b: tr[tr.length - 1].date, k0: n(tr[0].trend, 1), k1: n(tr[tr.length - 1].trend, 1) }))}">
      ${grid.join('')}
      <polyline points="${line}" class="trend"/>${pts}
      <text x="${L}" y="${H - 6}">${tr[0].date}</text><text x="${W - R}" y="${H - 6}" text-anchor="end">${tr[tr.length - 1].date}</text>
    </svg>`;
  }

  async function renderPhotos() {
    const gal = $('#gallery'); if (!gal) return;
    photoURLs.forEach(URL.revokeObjectURL); photoURLs = [];
    let list = [];
    try { list = await MF.photos.all(); } catch (e) { gal.innerHTML = `<p class="note warn">IndexedDB: ${esc(e.message || e)}</p>`; return; }
    if (!document.body.contains(gal) || !$('#compare')) return; // entretanto o ecrã mudou (ex.: saiu da conta)
    list.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
    const url = p => { const u = URL.createObjectURL(p.blob); photoURLs.push(u); return u; };
    if (!list.length) { gal.innerHTML = `<p class="muted">${t('noPhotos')}</p>`; $('#compare').innerHTML = ''; return; }
    const urls = Object.fromEntries(list.map(p => [p.id, url(p)]));
    gal.innerHTML = list.map(p => `<figure><img src="${urls[p.id]}" alt="${esc(t('photoAlt', { pose: t(p.pose), d: p.date }))}" loading="lazy"><figcaption>${p.date} · ${t(p.pose)}
      <button class="icon small" data-act="delPhoto" data-id="${p.id}" title="${esc(t('del'))}" aria-label="${esc(t('delPhotoOf', { pose: t(p.pose), d: p.date }))}">${ICON.x}</button></figcaption></figure>`).join('');
    // Comparar: escolhe a pose, por defeito a mais antiga vs a mais recente
    const cmp = S.ui.cmp || {};
    const pose = cmp.pose && list.some(p => p.pose === cmp.pose) ? cmp.pose : list[0].pose;
    const ofPose = list.filter(p => p.pose === pose).slice().reverse();
    if (ofPose.length < 2) { $('#compare').innerHTML = ''; return; }
    const a = ofPose.find(p => p.id === cmp.a) || ofPose[0];
    const b = ofPose.find(p => p.id === cmp.b) || ofPose[ofPose.length - 1];
    const opts = cur => ofPose.map(p => `<option value="${p.id}" ${sel(p.id === cur.id)}>${p.date}</option>`).join('');
    $('#compare').innerHTML = `<h3>${t('compare')}</h3>
      <div class="row gap wrap"><select data-act="cmpPose" aria-label="${esc(t('pose'))}">${['front', 'side', 'back'].filter(ps => list.some(p => p.pose === ps)).map(ps => `<option value="${ps}" ${sel(ps === pose)}>${t(ps)}</option>`).join('')}</select>
      <label>${t('before')} <select data-act="cmpA">${opts(a)}</select></label><label>${t('after')} <select data-act="cmpB">${opts(b)}</select></label></div>
      <div class="cmp"><figure><img src="${urls[a.id]}" alt="${esc(t('before') + ' · ' + t(pose) + ' · ' + a.date)}"><figcaption>${t('before')} · ${a.date}</figcaption></figure><figure><img src="${urls[b.id]}" alt="${esc(t('after') + ' · ' + t(pose) + ' · ' + b.date)}"><figcaption>${t('after')} · ${b.date}</figcaption></figure></div>`;
  }

  async function exportAll() {
    const photos = await MF.photos.all().catch(() => []);
    const toData = blob => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); });
    const ph = [];
    for (const p of photos) ph.push({ id: p.id, date: p.date, pose: p.pose, data: await toData(p.blob) });
    const blob = new Blob([JSON.stringify({ app: 'macroforge', v: 1, state: S, photos: ph })], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `macroforge-${today()}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  async function importAll(file) {
    try {
      const data = JSON.parse(await file.text());
      if (data.app !== 'macroforge' || !data.state) throw new Error('bad');
      S = MF.store.replace({ ...sanitizeState(data.state), ownerId: S.ownerId, lang: S.lang, theme: S.theme, sharedFoods: S.sharedFoods }); save();
      await MF.photos.clear();
      for (const p of data.photos || []) {
        if (!p || !SAFE_ID.test(p.id) || !DATE.test(p.date) || !POSES.includes(p.pose) || !/^data:image\/(jpeg|png|webp);base64,/.test(p.data || '')) continue;
        await MF.photos.put({ id: p.id, date: p.date, pose: p.pose, blob: await (await fetch(p.data)).blob() });
      }
      render(); toast(t('importOk'));
    } catch (e) { toast(t('importFail')); }
  }

  const VIEWS = { goals: viewGoals, foods: viewFoods, gi: viewGI, supplements: viewSupplements, plan: viewPlan, diary: viewDiary, shop: viewShop, progress: viewProgress };
  const AFTER = { progress: renderPhotos };

  // ---------------- Eventos ----------------
  function setFood(id, key, val) {
    const st = S.foods[id] || (S.foods[id] = {});
    st[key] = val ?? !st[key];
  }
  function item(el) { return S.plan.days[S.dayIdx].meals[+el.dataset.m].items[+el.dataset.i]; }

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]'); if (!el || el.tagName === 'SELECT' || el.tagName === 'INPUT') return;
    const a = el.dataset.act, v = el.dataset.v, id = el.dataset.id;
    switch (a) {
      case 'tab': S.tab = v; save(); render(); window.scrollTo(0, 0); return;
      case 'downloadPlanPdf': downloadPlanPdf(); return;
      case 'gi-sort': giSort = v === 'desc' ? 'desc' : 'asc'; rerenderView(); return;
      case 'suppAddSlot': {
        const s = S.supplements.find(x => x.id === id); if (!s) return;
        s.slots.push({ id: `q_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, dose: null, unit: 'mg', meal: 'breakfast', time: '' });
        save(); rerenderView(); return;
      }
      case 'suppDeleteSlot': {
        const s = S.supplements.find(x => x.id === id); if (!s) return;
        s.slots = s.slots.filter(q => q.id !== el.dataset.slot); save(); rerenderView(); return;
      }
      case 'suppDelete':
        ask(t('suppDeleteConfirm'), { ok: t('del'), danger: true }).then(ok => {
          if (!ok) return;
          S.supplements = S.supplements.filter(x => x.id !== id);
          S.supplementLog = Object.fromEntries(Object.entries(S.supplementLog).filter(([k]) => !k.split('/').includes(id)));
          save(); rerenderView();
        });
        return;
      case 'lang': S.lang = v; save(); render(); return;
      case 'theme': S.theme = S.theme === 'dark' ? 'light' : 'dark'; save(); render(); return;
      case 'goal': Object.assign(S.profile, { goal: v, protein: null, fat: null, carbs: null, kcalOverride: null }); break;
      case 'mode': S.profile.mode = v; break;
      case 'resetMid': Object.assign(S.profile, { protein: null, fat: null, carbs: null, kcalPos: 0.5 }); break;
      case 'clearOverride': S.profile.kcalOverride = null; break;
      case 'like': case 'buy': setFood(id, a); save(); $('#foodlist').innerHTML = foodList(); updateAvail(); return;
      case 'cat': S.ui.cat = v; break;
      case 'basics': MF.BASICS.forEach(i => { setFood(i, 'like', true); setFood(i, 'buy', true); }); break;
      case 'allBuy': Object.values(S.foods).forEach(st => { if (st.like) st.buy = true; }); break;
      case 'clearSel': S.foods = {}; break;
      case 'delShared': {
        const f0 = fmap()[id];
        if (!f0 || !f0.mine) return;
        ask(t('confirmDelShared'), { ok: t('del'), danger: true }).then(ok => ok && MF.sync.deleteShared(f0.sid)
          .then(() => { S.sharedFoods = S.sharedFoods.filter(f => f.id !== id); S.giFoods = (S.giFoods || []).filter(f => (f.foodId || f.id) !== id); delete S.foods[id]; save(); rerenderView(); })
          .catch(() => toast(t('sharedFailed'))));
        return;
      }
      case 'delCustom':
        ask(t('confirmDel'), { ok: t('del'), danger: true }).then(ok => {
          if (!ok) return;
          S.customFoods = S.customFoods.filter(f => f.id !== id); S.giFoods = (S.giFoods || []).filter(f => (f.foodId || f.id) !== id); delete S.foods[id]; save(); rerenderView();
        });
        return;
      case 'editCustom': {
        let foodId = id, f = fmap()[foodId];
        if (!f) return;
        if (!f.custom && !(f.shared && f.mine)) {
          if (!f.shared) return;
          const localId = 'c_' + Date.now().toString(36);
          const local = { ...f, id: localId, custom: true };
          delete local.shared; delete local.mine; delete local.sid;
          S.customFoods.push(local); S.foods[localId] = { like: true, buy: true };
          if (S.plan) {
            for (const day of S.plan.days) for (const meal of day.meals) for (const item of meal.items) if (item.id === foodId) item.id = localId;
            S.plan.akey = akey();
          }
          save(); foodId = localId; f = local;
        }
        if (S.tab === 'plan') {
          editReturnTab = 'plan'; S.tab = 'foods'; save(); render();
          requestAnimationFrame(() => openCustomFoodEditor(foodId));
        } else openCustomFoodEditor(foodId);
        return;
      }
      case 'meals': S.profile.meals = +v; save(); if (S.plan) generate(); else rerenderView(); return;
      case 'days': S.profile.days = +v; save(); if (S.plan) generate(); else rerenderView(); return;
      case 'generate': generate(); return;
      case 'readjust': readjust(); return;
      case 'day': S.dayIdx = +v; break;
      case 'lock': { const it = item(el); it.locked = !it.locked; resolveDay(S.dayIdx); break; }
      case 'remove': S.plan.days[S.dayIdx].meals[+el.dataset.m].items.splice(+el.dataset.i, 1); resolveDay(S.dayIdx); break;
      case 'quickAdd': case 'sugAdd':
        setFood(id, 'like', true); setFood(id, 'buy', true); delete S.dismissed[id];
        S.pendingNew = (S.pendingNew || 0) + 1;
        if (fmap()[id]?.cat === 'carb') addFoodToGI(fmap()[id]); else toast(t('sugAdded'));
        break;
      case 'sugDismiss': S.dismissed[id] = true; break;
      case 'undismiss': S.dismissed = {}; break;
      case 'copyList': {
        const txt = shopData().map(([c, l]) => `${t('cat_' + c)}\n` + l.map(({ f, g }) => `- ${fname(f)}: ${amountText(f, g)}`).join('\n')).join('\n\n');
        navigator.clipboard?.writeText(txt).then(() => toast(t('copied')), () => toast(txt.slice(0, 40)));
        return;
      }
      case 'resetChecks': S.shopChecked = {}; break;
      case 'diaryShift': S.ui.diaryDate = MF.diary.shift(diaryDate(), +v); break;
      case 'diaryToday': S.ui.diaryDate = null; break;
      case 'diaryGo': if (MF.diary.DATE.test(v)) S.ui.diaryDate = v; break;
      case 'diaryDel': if (!S.diary[el.dataset.k]) return; delete S.diary[el.dataset.k]; toast(t('diaryDeleted')); break;
      case 'diaryFromPlan': toast(t('diaryCopied', { n: diaryFromPlan(v) })); break;
      case 'delWeight': S.weights = S.weights.filter(w => w.date !== v); break;
      case 'applyKcal': Object.assign(S.profile, { kcalOverride: +v, mode: 'kcal' }); save(); rerenderView(); toast(t('applied')); return;
      case 'delPhoto':
        ask(t('confirmDelPhoto'), { ok: t('del'), danger: true }).then(ok => ok && MF.photos.del(id)
          .then(() => { if (SY()) MF.sync.photoDeleted(id); renderPhotos(); }).catch(() => toast(t('photoDelFailed'))));
        return;
      case 'account': if (S.tab !== 'progress') { S.tab = 'progress'; save(); render(); } setTimeout(() => $('#account')?.scrollIntoView({ behavior: 'smooth' }), 50); return;
      case 'syncNow': MF.sync.now(); return;
      case 'recheck': MF.sync.recheck().then(st => { if (st !== 'approved') authMsg(t('pendingStill'), true); }); return;
      case 'gateSignOut': MF.sync.signOut().then(() => wipeLocal()); return;
      case 'signOut': (async () => {
        if (!(await ask(t('signOutConfirm'), { ok: t('signOut') }))) return;
        await MF.sync.now();
        if (MF.sync.status !== 'ok' && !(await ask(t('signOutUnsynced'), { ok: t('signOut'), danger: true }))) return;
        await MF.sync.signOut(); await wipeLocal(); toast(t('signedOut'));
      })(); return;
      case 'deleteAccount': (async () => {
        const word = t('deleteWord');
        const typed = await MF.ui.prompt(t('deleteWarn'), { ok: t('deleteAccountBtn'), danger: true, input: { expect: word, label: t('deleteConfirm', { w: word }) } });
        if (typed !== word) return toast(t('deleteCancelled'));
        try { await MF.sync.deleteAccount(); await wipeLocal(); toast(t('deleteDone')); }
        catch (e) { toast(t('deleteFailed') + ' ' + (e.message || '')); }
      })(); return;
      case 'forgot': {
        const email = ($('#authForm [name=email]') || {}).value;
        if (!email) return authMsg(t('accNeedEmail'));
        MF.sync.resetPassword(email).then(({ error }) => authMsg(error ? error.message : t('accResetSent'), !error));
        return;
      }
      case 'export': exportAll(); return;
      case 'labelManual': setLabel({ status: 'review', food: {}, flags: [] }); return;
      case 'labelEdit': {
        const f = fmap()[LS.savedId];
        setLabel({ status: 'review', flags: [], food: { name: f.pt, cat: f.cat, k: f.k, p: f.p, c: f.c, f: f.f, fb: f.fb, m: f.m, unit: f.unit, meas: f.meas, serving: f.por, editId: f.id } });
        return;
      }
      case 'labelUndo': {
        const f0 = fmap()[LS.savedId];
        if (f0 && f0.shared && f0.mine && MF.sync.user) MF.sync.deleteShared(f0.sid).catch(() => {});
        S.sharedFoods = (S.sharedFoods || []).filter(f => f.id !== LS.savedId);
      }
        S.customFoods = S.customFoods.filter(f => f.id !== LS.savedId); delete S.foods[LS.savedId];
        S.giFoods = (S.giFoods || []).filter(f => (f.foodId || f.id) !== LS.savedId);
        S.pendingNew = Math.max(0, (S.pendingNew || 0) - 1); LS = { status: 'idle' }; break;
      default: return;
    }
    save(); rerenderView();
  });

  function updateAvail() { const pill = document.querySelector('.big-pill'); if (pill) pill.textContent = t('availableCount', { n: available().length }); }

  const NUM_FIELDS = { age: 1, height: 1, weight: 1, bodyfat: 1, protein: 1, fat: 1, carbs: 1, kcalPos: 1, activity: 1 };
  document.addEventListener('input', e => {
    const el = e.target;
    if (el.name === 'ug' && el.form && ['customForm', 'labelForm'].includes(el.form.id)) el.setCustomValidity('');
    if (el.dataset.act === 'search') { foodQuery = el.value; $('#foodlist').innerHTML = foodList(); return; }
    if (el.dataset.act === 'gi-search') { giQuery = el.value; $('.gi-list').innerHTML = giListHTML(); return; }
    const k = el.dataset.bind; if (!k) return;
    if (NUM_FIELDS[k]) {
      const v = parseFloat(el.value);
      if (isNaN(v)) { if (['bodyfat', 'protein', 'fat', 'carbs'].includes(k)) S.profile[k] = null; else return; }
      else S.profile[k] = v;
    } else S.profile[k] = el.value;
    if (k === 'kcalPos' || k === 'weight') S.profile.kcalOverride = null;
    if (S.profile.weight < 30) return;
    save();
    const r = $('#results'); if (r) r.innerHTML = results();
    const h = $('#hero'); if (h) h.innerHTML = heroHTML();
    const mv = $('#multv'); if (mv) mv.textContent = '×' + MF.util.lerp(MF.GOALS[S.profile.goal].kcal, S.profile.kcalPos).toFixed(1);
  });

  document.addEventListener('change', async e => {
    const el = e.target, a = el.dataset.act;
    if (el.dataset.bind && el.tagName === 'SELECT') { S.profile[el.dataset.bind] = el.dataset.bind === 'activity' ? +el.value : el.value; save(); $('#results').innerHTML = results(); return; }
    switch (a) {
      case 'suppDose': case 'suppUnit': case 'suppMeal': case 'suppTime': {
        const s = S.supplements.find(x => x.id === el.dataset.id), slot = s && s.slots.find(x => x.id === el.dataset.slot);
        if (!slot) return;
        if (a === 'suppDose') { const dose = parseFloat(el.value); slot.dose = Number.isFinite(dose) && dose > 0 && dose <= 100000 ? dose : null; }
        if (a === 'suppUnit' && SUPP_UNITS.includes(el.value)) slot.unit = el.value;
        if (a === 'suppMeal' && SUPP_MEALS.includes(el.value)) slot.meal = el.value;
        if (a === 'suppTime') slot.time = /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(el.value) ? el.value : '';
        save(); rerenderView(); return;
      }
      case 'suppTaken': {
        const s = S.supplements.find(x => x.id === el.dataset.id), slot = s && s.slots.find(x => x.id === el.dataset.slot);
        if (!slot) return;
        const k = suppLogKey(s, slot);
        if (el.checked) S.supplementLog[k] = true; else delete S.supplementLog[k];
        save(); rerenderView(); return;
      }
      case 'qty': {
        const it = item(el); const v = Math.max(0, parseFloat(el.value) || 0);
        const u = MF.unitsOf(fmap()[it.id]).find(x => x[0] === it.u) || ['g', 1];
        it.g = Math.round(v * u[1] * 10) / 10; it.locked = true; resolveDay(S.dayIdx); break;
      }
      case 'qtyUnit': { const it = item(el); it.u = el.value === 'g' ? undefined : el.value; break; }
      case 'swap': {
        if (!el.value) return;
        const it = item(el); const f = fmap()[el.value];
        Object.assign(it, { id: f.id, g: MF.defaultG(f), locked: false, u: undefined }); addFoodToGI(f); resolveDay(S.dayIdx); break;
      }
      case 'addFood': {
        if (!el.value) return;
        let fid = el.value;
        if (fid.startsWith('new:')) { fid = fid.slice(4); setFood(fid, 'like', true); setFood(fid, 'buy', true); delete S.dismissed[fid]; }
        const f = fmap()[fid];
        addFoodToGI(f);
        S.plan.days[S.dayIdx].meals[+el.dataset.m].items.push({ id: f.id, g: MF.defaultG(f) }); resolveDay(S.dayIdx); break;
      }
      case 'diaryDate': if (!MF.diary.DATE.test(el.value)) return; S.ui.diaryDate = el.value; break;
      case 'diaryQty': {
        const en = S.diary[el.dataset.k]; if (!en) return;
        const v = parseFloat(el.value);
        if (v > 0 && v <= 5000) en.g = Math.round(v * 10) / 10;
        break;
      }
      case 'shopCheck': S.shopChecked[el.dataset.id] = el.checked; save(); el.closest('li').classList.toggle('done', el.checked); return;
      case 'photoFiles': {
        const date = $('#photoDate').value || today(), pose = $('#photoPose').value;
        for (const file of el.files) {
          const blob = await MF.photos.compress(file);
          const rec = { id: date + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), date, pose, blob };
          await MF.photos.put(rec);
          if (SY()) MF.sync.photoAdded(rec);
        }
        el.value = ''; renderPhotos(); return;
      }
      case 'supplementPhoto': if (el.files[0]) readSupplementPhoto(el.files[0]); el.value = ''; return;
      case 'cmpPose': S.ui.cmp = { pose: el.value }; save(); renderPhotos(); return;
      case 'cmpA': case 'cmpB': S.ui.cmp = { ...(S.ui.cmp || {}), pose: $('[data-act=cmpPose]').value, [a === 'cmpA' ? 'a' : 'b']: el.value }; save(); renderPhotos(); return;
      case 'import': if (el.files[0]) importAll(el.files[0]); return;
      case 'labelPhoto': if (el.files[0]) readLabel(el.files[0]); el.value = ''; return;
      default: return;
    }
    save(); rerenderView();
  });

  document.addEventListener('submit', e => {
    e.preventDefault();
    if (e.target.id === 'supplementManualForm') {
      const fd = new FormData(e.target), name = String(fd.get('name') || '').trim();
      if (!name) return;
      S.supplements.push({ id: `s_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, name: name.slice(0, 80), brand: String(fd.get('brand') || '').trim().slice(0, 60), labelServing: '', directions: '', activeIngredients: [], slots: [] });
      save(); rerenderView(); toast(t('suppManualAdded')); return;
    }
    if (e.target.id === 'authForm') {
      const fd = new FormData(e.target), email = fd.get('email').trim(), pw = fd.get('password');
      const up = e.submitter && e.submitter.value === 'up';
      if (up && !fd.get('consent')) return authMsg(t('consentNeeded'));
      authMsg(t('accWorking'), true);
      (up ? MF.sync.signUp(email, pw, { consent_at: new Date().toISOString(), consent_version: 1 }) : MF.sync.signIn(email, pw)).then(({ data, error }) => {
        if (error) return authMsg(error.message);
        if (up && !data.session) return authMsg(t('accCheckEmail'), true);
        toast(t('signedIn'));
      }).catch(e => authMsg(e && e.message ? e.message : t('accNetworkError')));
      return;
    }
    if (e.target.id === 'newPwForm') {
      MF.sync.updatePassword(new FormData(e.target).get('password')).then(({ error }) => {
        if (error) return authMsg(error.message);
        MF.sync.recovering = false; render(); toast(t('accPwChanged'));
      });
      return;
    }
    if (e.target.classList.contains('diary-add')) {
      const fd = new FormData(e.target);
      if (diaryAdd(e.target.dataset.meal, fd.get('food'), parseFloat(fd.get('g')))) { save(); rerenderView(); }
      return;
    }
    const fd = new FormData(e.target), g = k => fd.get(k);
    if (e.target.id === 'weightForm') {
      const rec = { date: g('date'), kg: parseFloat(g('kg')) };
      if (g('waist')) rec.waist = parseFloat(g('waist'));
      if (g('kcal')) rec.kcal = parseFloat(g('kcal'));
      S.weights = S.weights.filter(w => w.date !== rec.date).concat(rec);
      S.profile.weight = rec.kg; // a meta acompanha o peso mais recente
      save(); rerenderView(); return;
    }
    if (e.target.id === 'customForm' || e.target.id === 'labelForm') {
      const unitName = String(g('un') || '').trim();
      const unitWeight = e.target.elements.ug;
      unitWeight.setCustomValidity('');
      if (unitName && !(+g('ug') > 0)) {
        unitWeight.setCustomValidity(t('unitWeightRequired'));
        unitWeight.reportValidity();
        unitWeight.focus();
        return;
      }
      const draft = foodFromForm(fd);
      const oldId = draft.id;
      const old = fmap()[draft.id];
      if (old && old.shared && old.mine) draft.sid = old.sid;
      else if (old && old.shared) draft.id = 'c_' + Date.now().toString(36); // alimento de outra pessoa: a correção fica uma cópia só tua
      const isLabel = e.target.id === 'labelForm';
      saveFood(draft, isLabel ? 'label' : 'manual', !!g('editId')).then(food => {
        if (food.id !== oldId && S.plan) {
          for (const day of S.plan.days) for (const meal of day.meals) for (const item of meal.items) if (item.id === oldId) item.id = food.id;
          S.plan.akey = akey();
        }
        if (isLabel) LS = { status: 'done', savedId: food.id, food: LS.food };
        addFoodToGI(food);
        const returnTab = editReturnTab; editReturnTab = null;
        if (returnTab) { S.tab = returnTab; save(); render(); toast(t('unitSaved')); }
        else rerenderView();
      });
    }
  });

  // O estado guardado neste aparelho também passa pela limpeza, sem contar como alteração
  S = MF.store.replace({ ...sanitizeState(S), ownerId: S.ownerId, lang: S.lang, theme: S.theme, sharedFoods: S.sharedFoods });
  MF.store.adopt(S, S.updatedAt || 0);
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  render();
})();
