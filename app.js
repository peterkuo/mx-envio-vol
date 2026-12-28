'use strict';

const el = id => document.getElementById(id);
const storageKey = 'mx-envio-vol.language';
const stateKey = 'mx-envio-vol.state.v1';
const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const toastUndo = el('toastUndo');

const DEFAULT_STATE = Object.freeze({
  carrier: 'estafeta',
  lengthCm: 45,
  widthCm: 35,
  heightCm: 25,
  weightKg: 3.5,
  guideKg: 5,
  rounding: 'ceil',
  extraFeeMxn: 0
});

let state = loadState();
let lastUndoSnapshot = null;
let toastTimer = 0;

function showToast(message, options = {}) {
  if (!toast || !toastText) return;
  const durationMs = options.durationMs ?? 2000;
  clearTimeout(toastTimer);
  toastText.textContent = String(message ?? '');
  if (options.canUndo && toastUndo) {
    toastUndo.hidden = false;
    toast.classList.add('has-action');
  } else if (toastUndo) {
    toastUndo.hidden = true;
    toast.classList.remove('has-action');
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show', 'has-action');
    if (toastUndo) toastUndo.hidden = true;
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }, durationMs);
}

function loadState() {
  try {
    const raw = localStorage.getItem(stateKey);
    if (!raw) return normalizeConfig(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return normalizeConfig(DEFAULT_STATE);
    return normalizeConfig(parsed);
  } catch {
    return normalizeConfig(DEFAULT_STATE);
  }
}

function saveState() {
  try {
    localStorage.setItem(stateKey, JSON.stringify({ ...state, schemaVersion: 1 }));
  } catch {}
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(storageKey)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function fmtKg(kg, decimals = 2) {
  return Number(kg || 0).toFixed(decimals);
}

function fmtMxn(centavos) {
  return (centavos / 100).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatReason(reason, carrierSpec, t) {
  switch (reason) {
    case 'oversizeSide': return t.reasonOversizeSide.replaceAll('{max}', String(carrierSpec.maxSideCm));
    case 'oversizeSecondSide': return t.reasonOversizeSecondSide.replaceAll('{max}', String(carrierSpec.maxSecondSideCm));
    case 'oversizeGirth': return t.reasonOversizeGirth.replaceAll('{max}', String(carrierSpec.maxGirthPlusLenCm));
    case 'heavyHandling': return t.reasonHeavyHandling.replaceAll('{max}', String(carrierSpec.heavyWeightKg));
    case 'overMaxWeight': return t.reasonOverMaxWeight.replaceAll('{max}', String(carrierSpec.maxPieceWeightKg));
    case 'overHardSide': return t.reasonOverHardSide.replaceAll('{max}', String(carrierSpec.maxHardSideCm));
    default: return reason;
  }
}

function syncInputsFromState() {
  el('lengthInput').value = state.lengthCm;
  el('widthInput').value = state.widthCm;
  el('heightInput').value = state.heightCm;
  el('weightInput').value = state.weightKg;
  el('guideSelect').value = String(state.guideKg);
  el('roundingSelect').value = state.rounding;
  el('extraFeeInput').value = state.extraFeeMxn;
}

function render() {
  const code = currentLang();
  const t = messages[code];
  const res = calculateParcel(state);
  const sel = res.selected;
  const spec = CARRIERS[sel.carrierId];

  const lawBanner = el('lawReviewBanner');
  if (lawBanner) lawBanner.hidden = !isLawReviewDue();

  for (const btn of document.querySelectorAll('.seg-btn[data-carrier]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.carrier === state.carrier));
  }

  const billedDisplay = res.config.rounding === 'exact'
    ? fmtKg(sel.billedKg, 2) + ' kg'
    : res.config.rounding === 'half'
      ? fmtKg(sel.billedKg, 1) + ' kg'
      : Math.round(sel.billedKg) + ' kg';

  el('heroOutput').textContent = billedDisplay;
  el('heroCarrierTag').textContent = sel.carrierName;

  const winnerBadge = el('winnerBadge');
  winnerBadge.classList.remove('is-warn');
  if (sel.billedGrams === 0) {
    winnerBadge.textContent = t.winnerEmpty;
    el('heroSub').textContent = t.heroEmpty;
  } else if (sel.winner === 'volumetric') {
    winnerBadge.textContent = t.winnerVol.replaceAll('{diff}', fmtKg(sel.diffGrams / 1000, 2));
    winnerBadge.classList.add('is-warn');
    el('heroSub').textContent = t.heroExact
      .replaceAll('{exact}', fmtKg(sel.exactMaxGrams / 1000, 2))
      .replaceAll('{diff}', '+' + fmtKg(sel.diffGrams / 1000, 2) + ' kg');
  } else if (sel.winner === 'scale') {
    winnerBadge.textContent = t.winnerScale.replaceAll('{diff}', fmtKg(sel.diffGrams / 1000, 2));
    el('heroSub').textContent = t.heroExact
      .replaceAll('{exact}', fmtKg(sel.exactMaxGrams / 1000, 2))
      .replaceAll('{diff}', '+' + fmtKg(sel.diffGrams / 1000, 2) + ' kg');
  } else {
    winnerBadge.textContent = t.winnerTie;
    el('heroSub').textContent = t.heroExact
      .replaceAll('{exact}', fmtKg(sel.exactMaxGrams / 1000, 2))
      .replaceAll('{diff}', '0.00 kg');
  }

  const barMax = Math.max(sel.scaleGrams, sel.volGrams, 1000);
  el('scaleBar').style.width = Math.min(100, Math.round((sel.scaleGrams / barMax) * 100)) + '%';
  el('volBar').style.width = Math.min(100, Math.round((sel.volGrams / barMax) * 100)) + '%';
  el('scaleBarVal').textContent = fmtKg(sel.scaleKg, 2) + ' kg';
  el('volBarVal').textContent = fmtKg(sel.volKg, 2) + ' kg';

  el('bdScaleVal').textContent = fmtKg(sel.scaleKg, 2) + ' kg';
  el('bdVolVal').textContent = fmtKg(sel.volKg, 2) + ' kg';
  el('bdGirthVal').textContent = res.metrics.girthPlusLenCm.toFixed(0) + ' cm';

  const guideVerdict = el('guideVerdict');
  guideVerdict.className = 'verdict-strip';
  if (sel.guideStatus === 'none') {
    guideVerdict.classList.add('is-neutral');
    guideVerdict.textContent = t.guideNone.replaceAll('{vol}', res.metrics.volumeCm3.toLocaleString('en-US'));
  } else if (sel.guideStatus === 'within') {
    guideVerdict.classList.add('is-ok');
    guideVerdict.textContent = t.guideWithin
      .replaceAll('{guide}', String(sel.guideKg))
      .replaceAll('{free}', fmtKg(sel.headroomGrams / 1000, 2));
  } else {
    guideVerdict.classList.add(sel.excessBillableKg >= 5 ? 'is-over' : 'is-warn');
    const overStr = res.config.rounding === 'exact'
      ? fmtKg(sel.excessGrams / 1000, 2)
      : res.config.rounding === 'half'
        ? fmtKg(sel.excessBillableKg, 1)
        : String(sel.excessBillableKg);
    if (sel.surchargeCentavos > 0) {
      guideVerdict.textContent = t.guideOverFee
        .replaceAll('{guide}', String(sel.guideKg))
        .replaceAll('{over}', overStr)
        .replaceAll('{fee}', fmtMxn(sel.surchargeCentavos));
    } else {
      guideVerdict.textContent = t.guideOver
        .replaceAll('{guide}', String(sel.guideKg))
        .replaceAll('{over}', overStr);
    }
  }

  const alertBox = el('surchargeAlert');
  alertBox.className = 'alert-strip';
  const reasonText = sel.reasons.map(r => formatReason(r, spec, t)).join(' · ');
  if (sel.level === 'over') {
    alertBox.classList.add('is-over');
    alertBox.textContent = t.alertOver.replaceAll('{carrier}', sel.carrierName).replaceAll('{reasons}', reasonText);
  } else if (sel.level === 'warn') {
    alertBox.classList.add('is-warn');
    alertBox.textContent = t.alertWarn.replaceAll('{carrier}', sel.carrierName).replaceAll('{reasons}', reasonText);
  } else {
    alertBox.classList.add('is-ok');
    alertBox.textContent = t.alertOk.replaceAll('{carrier}', sel.carrierName);
  }

  el('printInputsLine').textContent = t.printInputs
    .replaceAll('{l}', String(res.metrics.lengthCm))
    .replaceAll('{w}', String(res.metrics.widthCm))
    .replaceAll('{h}', String(res.metrics.heightCm))
    .replaceAll('{wt}', fmtKg(res.metrics.weightKg, 2))
    .replaceAll('{vol}', res.metrics.volumeCm3.toLocaleString('en-US'));

  const list = el('carrierList');
  list.textContent = '';
  for (const id of CARRIER_IDS) {
    const c = res.carriers[id];
    const cSpec = CARRIERS[id];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'carrier-row-btn';
    btn.setAttribute('aria-pressed', String(id === state.carrier));
    btn.onclick = () => {
      state = normalizeConfig({ ...state, carrier: id });
      saveState();
      render();
    };

    const nameBox = document.createElement('div');
    nameBox.className = 'cr-name';
    const titleEl = document.createElement('strong');
    titleEl.textContent = c.carrierName;
    const subEl = document.createElement('small');
    subEl.textContent = c.reasons.length
      ? c.reasons.map(r => formatReason(r, cSpec, t)).join(' · ')
      : t.statusOk + ' (≤' + cSpec.maxSideCm + ' cm · ≤' + cSpec.heavyWeightKg + ' kg)';
    nameBox.append(titleEl, subEl);

    const billedEl = document.createElement('span');
    billedEl.className = 'cr-billed num';
    billedEl.dir = 'ltr';
    billedEl.textContent = res.config.rounding === 'exact'
      ? fmtKg(c.billedKg, 2) + ' kg'
      : res.config.rounding === 'half'
        ? fmtKg(c.billedKg, 1) + ' kg'
        : Math.round(c.billedKg) + ' kg';

    const badge = document.createElement('span');
    badge.className = 'cr-badge ' + (c.level === 'over' ? 'is-over' : c.level === 'warn' ? 'is-warn' : 'is-ok');
    badge.textContent = c.level === 'over' ? t.statusOver : c.level === 'warn' ? t.statusWarn : t.statusOk;

    btn.append(nameBox, billedEl, badge);
    list.append(btn);
  }
}

function translate() {
  const code = currentLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = 'ltr';
  document.title = t.appTitle;
  el('appTitle').textContent = t.appTitle;
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) {
    const node = el(id);
    if (node) node.setAttribute('aria-label', t[id]);
  }
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (Object.hasOwn(t, key)) node.textContent = t[key];
  }
  const moreApps = el('moreApps');
  if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : 'v001';
    const params = new URLSearchParams({ app: 'mx-envio-vol', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  render();
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(storageKey, choice);
    else localStorage.removeItem(storageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => { if (!choice) translate(); });
el('help').onclick = () => dialog.showModal();

const shareBtn = el('share');
if (shareBtn) {
  shareBtn.onclick = async () => {
    const t = messages[currentLang()];
    const url = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
    const title = document.title;
    const summary = url ? `${title} — ${url}` : title;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(url ? { title, text: title, url } : { title, text: title });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(summary);
      showToast(t.shareCopied);
    } catch {
      showToast(t.shareFailed);
    }
  };
}

for (const tab of document.querySelectorAll('.tabs [data-tab]')) {
  tab.onclick = () => {
    const target = tab.dataset.tab;
    document.body.dataset.mobileTab = target;
    for (const btn of document.querySelectorAll('.tabs [data-tab]')) {
      btn.setAttribute('aria-selected', String(btn.dataset.tab === target));
    }
  };
}

for (const btn of document.querySelectorAll('.seg-btn[data-carrier]')) {
  btn.onclick = () => {
    state = normalizeConfig({ ...state, carrier: btn.dataset.carrier });
    saveState();
    render();
  };
}

function updateNumericField(field, rawValue) {
  if (rawValue === '') {
    state = normalizeConfig({ ...state, [field]: 0 });
  } else {
    state = normalizeConfig({ ...state, [field]: Number(rawValue) });
  }
  saveState();
  render();
}

el('lengthInput').oninput = e => updateNumericField('lengthCm', e.target.value);
el('widthInput').oninput = e => updateNumericField('widthCm', e.target.value);
el('heightInput').oninput = e => updateNumericField('heightCm', e.target.value);
el('weightInput').oninput = e => updateNumericField('weightKg', e.target.value);
el('extraFeeInput').oninput = e => updateNumericField('extraFeeMxn', e.target.value);

el('guideSelect').onchange = e => {
  state = normalizeConfig({ ...state, guideKg: Number(e.target.value) });
  saveState();
  render();
};

el('roundingSelect').onchange = e => {
  state = normalizeConfig({ ...state, rounding: e.target.value });
  saveState();
  render();
};

for (const btn of document.querySelectorAll('.preset-btn[data-preset]')) {
  btn.onclick = () => {
    const p = PRESETS[btn.dataset.preset];
    if (!p) return;
    state = normalizeConfig({ ...state, ...p });
    syncInputsFromState();
    saveState();
    render();
  };
}

el('copySummary').onclick = async () => {
  const t = messages[currentLang()];
  const res = calculateParcel(state);
  const sel = res.selected;
  const spec = CARRIERS[sel.carrierId];
  const roundLabel = res.config.rounding === 'ceil' ? t.roundCeil : res.config.rounding === 'half' ? t.roundHalf : t.roundExact;
  const statusStr = sel.reasons.length
    ? sel.reasons.map(r => formatReason(r, spec, t)).join('; ')
    : t.statusOk;
  const billedStr = res.config.rounding === 'exact'
    ? fmtKg(sel.billedKg, 2)
    : res.config.rounding === 'half'
      ? fmtKg(sel.billedKg, 1)
      : String(sel.billedKg);
  const text = t.summaryTemplate
    .replaceAll('{carrier}', sel.carrierName)
    .replaceAll('{rounding}', roundLabel)
    .replaceAll('{l}', String(res.metrics.lengthCm))
    .replaceAll('{w}', String(res.metrics.widthCm))
    .replaceAll('{h}', String(res.metrics.heightCm))
    .replaceAll('{girth}', res.metrics.girthPlusLenCm.toFixed(0))
    .replaceAll('{scale}', fmtKg(sel.scaleKg, 2))
    .replaceAll('{vol}', fmtKg(sel.volKg, 2))
    .replaceAll('{billed}', billedStr)
    .replaceAll('{status}', statusStr);

  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      showToast(t.copied);
      return;
    } catch {}
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    showToast(ok ? t.copied : t.copyFallback);
  } catch {
    showToast(t.copyFallback);
  }
};

el('printBtn').onclick = () => {
  if (typeof window.print === 'function') window.print();
};

el('resetBtn').onclick = () => {
  const t = messages[currentLang()];
  lastUndoSnapshot = { ...state };
  state = normalizeConfig({ ...state, lengthCm: 0, widthCm: 0, heightCm: 0, weightKg: 0, extraFeeMxn: 0 });
  syncInputsFromState();
  saveState();
  render();
  showToast(t.resetDone, { canUndo: true, durationMs: 3600 });
};

if (toastUndo) {
  toastUndo.onclick = () => {
    if (!lastUndoSnapshot) return;
    state = normalizeConfig(lastUndoSnapshot);
    lastUndoSnapshot = null;
    syncInputsFromState();
    saveState();
    render();
    toast.classList.remove('show', 'has-action');
    toastUndo.hidden = true;
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  };
}

syncInputsFromState();
translate();
