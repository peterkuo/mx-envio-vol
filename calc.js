'use strict';

// Mexico Domestic Courier Volumetric Weight & Oversize Surcharge Engine.
// Covers Estafeta, FedEx MX, DHL Express MX, and Paquetexpress (L*W*H / 5000).
// Uses integer units (0.1 mm -> mm, grams, centavos) to prevent floating-point drift.

const LAW_META = Object.freeze({
  region: 'MX',
  taxYear: '2025-2026',
  effectiveFrom: '2025-01-01',
  reviewDue: '2027-01-01',
  authority: 'PROFECO / SICT & Guías Nacionales (Estafeta, FedEx MX, DHL MX, Paquetexpress)',
  officialUrl: 'https://www.gob.mx/profeco'
});

const VOLUMETRIC_DIVISOR = 5000;
const MAX_DIM_CM = 500;
const MAX_WEIGHT_KG = 500;
const MAX_FEE_MXN = 10000;

const CARRIERS = Object.freeze({
  estafeta: Object.freeze({
    id: 'estafeta',
    name: 'Estafeta',
    divisor: 5000,
    maxSideCm: 120,
    maxSecondSideCm: null,
    maxGirthPlusLenCm: 300,
    heavyWeightKg: 30,
    maxPieceWeightKg: 60,
    maxHardSideCm: 200
  }),
  fedex: Object.freeze({
    id: 'fedex',
    name: 'FedEx MX',
    divisor: 5000,
    maxSideCm: 121,
    maxSecondSideCm: 76,
    maxGirthPlusLenCm: 330,
    heavyWeightKg: 31.5,
    maxPieceWeightKg: 68,
    maxHardSideCm: 243
  }),
  dhl: Object.freeze({
    id: 'dhl',
    name: 'DHL MX',
    divisor: 5000,
    maxSideCm: 120,
    maxSecondSideCm: null,
    maxGirthPlusLenCm: 300,
    heavyWeightKg: 30,
    maxPieceWeightKg: 70,
    maxHardSideCm: 200
  }),
  paquetexpress: Object.freeze({
    id: 'paquetexpress',
    name: 'Paquetexpress',
    divisor: 5000,
    maxSideCm: 120,
    maxSecondSideCm: null,
    maxGirthPlusLenCm: 300,
    heavyWeightKg: 30,
    maxPieceWeightKg: 60,
    maxHardSideCm: 200
  })
});

const CARRIER_IDS = Object.freeze(['estafeta', 'fedex', 'dhl', 'paquetexpress']);
const GUIDE_TIERS = Object.freeze([0, 1, 3, 5, 10, 15, 20, 30]);
const ROUNDING_MODES = Object.freeze(['ceil', 'half', 'exact']);

const PRESETS = Object.freeze({
  shoebox: Object.freeze({ lengthCm: 32, widthCm: 22, heightCm: 12, weightKg: 1.2, guideKg: 3 }),
  ecommerce: Object.freeze({ lengthCm: 45, widthCm: 35, heightCm: 25, weightKg: 3.5, guideKg: 5 }),
  oversize: Object.freeze({ lengthCm: 125, widthCm: 40, heightCm: 30, weightKg: 8, guideKg: 20 }),
  heavy: Object.freeze({ lengthCm: 60, widthCm: 50, heightCm: 40, weightKg: 35, guideKg: 30 })
});

function parseUtcDate(isoDate) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || '').trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]) - 1;
  const day = Number(m[3]);
  const ms = Date.UTC(year, month, day);
  const check = new Date(ms);
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month || check.getUTCDate() !== day) return null;
  return ms;
}

function isLawReviewDue(nowInput) {
  const dueMs = parseUtcDate(LAW_META.reviewDue);
  if (dueMs === null) return false;
  let todayMs;
  if (typeof nowInput === 'string') {
    todayMs = parseUtcDate(nowInput);
  } else if (nowInput instanceof Date && Number.isFinite(nowInput.getTime())) {
    todayMs = Date.UTC(nowInput.getUTCFullYear(), nowInput.getUTCMonth(), nowInput.getUTCDate());
  } else {
    const now = new Date();
    todayMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  }
  if (todayMs === null) return false;
  return todayMs > dueMs;
}

function clampDimMm(cmInput, fallbackCm = 0) {
  const n = Number(cmInput);
  const safe = Number.isFinite(n) ? n : fallbackCm;
  return Math.min(MAX_DIM_CM * 10, Math.max(0, Math.round(safe * 10)));
}

function clampWeightGrams(kgInput, fallbackKg = 0) {
  const n = Number(kgInput);
  const safe = Number.isFinite(n) ? n : fallbackKg;
  return Math.min(MAX_WEIGHT_KG * 1000, Math.max(0, Math.round(safe * 1000)));
}

function clampFeeCentavos(mxnInput, fallbackMxn = 0) {
  const n = Number(mxnInput);
  const safe = Number.isFinite(n) ? n : fallbackMxn;
  return Math.min(MAX_FEE_MXN * 100, Math.max(0, Math.round(safe * 100)));
}

function normalizeConfig(input = {}) {
  const carrier = Object.hasOwn(CARRIERS, input.carrier) ? input.carrier : 'estafeta';
  const rounding = ROUNDING_MODES.includes(input.rounding) ? input.rounding : 'ceil';
  const lengthMm = clampDimMm(input.lengthCm, 45);
  const widthMm = clampDimMm(input.widthCm, 35);
  const heightMm = clampDimMm(input.heightCm, 25);
  const weightGrams = clampWeightGrams(input.weightKg, 3.5);
  const rawGuide = Number(input.guideKg);
  const guideKg = Number.isFinite(rawGuide) && rawGuide >= 0 ? Math.min(500, Math.round(rawGuide)) : 5;
  const extraFeeCentavos = clampFeeCentavos(input.extraFeeMxn, 0);
  return {
    carrier,
    rounding,
    lengthCm: lengthMm / 10,
    widthCm: widthMm / 10,
    heightCm: heightMm / 10,
    weightKg: weightGrams / 1000,
    guideKg,
    extraFeeMxn: extraFeeCentavos / 100
  };
}

function evaluateCarrier(carrierId, metrics, guideKg = 0, extraFeeCentavos = 0, rounding = 'ceil') {
  const spec = CARRIERS[carrierId] || CARRIERS.estafeta;
  const divisor = spec.divisor;
  const { lengthMm, widthMm, heightMm, weightGrams, d1Mm, d2Mm, girthPlusLenMm } = metrics;
  const volNumerator = lengthMm * widthMm * heightMm;
  const scaleNumerator = weightGrams * divisor;
  const volGrams = Math.round(volNumerator / divisor);
  const maxNumerator = Math.max(volNumerator, scaleNumerator);

  let billedGrams = 0;
  if (maxNumerator > 0) {
    if (rounding === 'ceil') {
      const unitDenom = 1000 * divisor;
      const billedKg = Math.floor((maxNumerator + unitDenom - 1) / unitDenom);
      billedGrams = billedKg * 1000;
    } else if (rounding === 'half') {
      const halfDenom = 500 * divisor;
      const halfSteps = Math.floor((maxNumerator + halfDenom - 1) / halfDenom);
      billedGrams = halfSteps * 500;
    } else {
      billedGrams = Math.round(maxNumerator / divisor);
    }
  }

  let winner = 'tie';
  if (volNumerator > scaleNumerator) winner = 'volumetric';
  else if (scaleNumerator > volNumerator) winner = 'scale';

  const diffGrams = Math.abs(volGrams - weightGrams);
  const reasons = [];
  let level = 'ok';

  if (weightGrams > spec.maxPieceWeightKg * 1000 || billedGrams > spec.maxPieceWeightKg * 1000) {
    reasons.push('overMaxWeight');
    level = 'over';
  }
  if (d1Mm > spec.maxHardSideCm * 10) {
    reasons.push('overHardSide');
    level = 'over';
  }
  if (girthPlusLenMm > spec.maxGirthPlusLenCm * 10) {
    reasons.push('oversizeGirth');
    level = 'over';
  }
  if (d1Mm > spec.maxSideCm * 10 && d1Mm <= spec.maxHardSideCm * 10) {
    reasons.push('oversizeSide');
    if (level === 'ok') level = 'warn';
  }
  if (spec.maxSecondSideCm !== null && d2Mm > spec.maxSecondSideCm * 10) {
    reasons.push('oversizeSecondSide');
    if (level === 'ok') level = 'warn';
  }
  if (
    (weightGrams > spec.heavyWeightKg * 1000 || volGrams > spec.heavyWeightKg * 1000 || billedGrams > spec.heavyWeightKg * 1000) &&
    !reasons.includes('overMaxWeight')
  ) {
    reasons.push('heavyHandling');
    if (level === 'ok') level = 'warn';
  }

  const guideGrams = guideKg * 1000;
  let guideStatus = 'none';
  let excessGrams = 0;
  let headroomGrams = 0;
  let excessBillableKg = 0;
  let surchargeCentavos = 0;

  if (guideKg > 0) {
    if (billedGrams > guideGrams) {
      guideStatus = 'over';
      excessGrams = billedGrams - guideGrams;
      if (rounding === 'exact') {
        excessBillableKg = +(excessGrams / 1000).toFixed(2);
        if (extraFeeCentavos > 0) {
          surchargeCentavos = Math.round((excessGrams * extraFeeCentavos) / 1000);
        }
      } else if (rounding === 'half') {
        const halfUnits = Math.ceil(excessGrams / 500);
        excessBillableKg = (halfUnits * 5) / 10;
        if (extraFeeCentavos > 0) {
          surchargeCentavos = Math.round((halfUnits * extraFeeCentavos) / 2);
        }
      } else {
        excessBillableKg = Math.ceil(excessGrams / 1000);
        if (extraFeeCentavos > 0) {
          surchargeCentavos = excessBillableKg * extraFeeCentavos;
        }
      }
    } else {
      guideStatus = 'within';
      headroomGrams = guideGrams - billedGrams;
    }
  }

  return {
    carrierId: spec.id,
    carrierName: spec.name,
    divisor,
    volGrams,
    scaleGrams: weightGrams,
    exactMaxGrams: Math.max(volGrams, weightGrams),
    billedGrams,
    billedKg: billedGrams / 1000,
    volKg: volGrams / 1000,
    scaleKg: weightGrams / 1000,
    diffGrams,
    winner,
    level,
    reasons,
    guideKg,
    guideStatus,
    excessGrams,
    headroomGrams,
    excessBillableKg,
    surchargeCentavos
  };
}

function calculateParcel(input = {}) {
  const cfg = normalizeConfig(input);
  const lengthMm = clampDimMm(cfg.lengthCm, 0);
  const widthMm = clampDimMm(cfg.widthCm, 0);
  const heightMm = clampDimMm(cfg.heightCm, 0);
  const weightGrams = clampWeightGrams(cfg.weightKg, 0);
  const extraFeeCentavos = clampFeeCentavos(cfg.extraFeeMxn, 0);

  const sorted = [lengthMm, widthMm, heightMm].sort((a, b) => b - a);
  const [d1Mm, d2Mm, d3Mm] = sorted;
  const girthPlusLenMm = d1Mm + 2 * (d2Mm + d3Mm);
  const linearSumMm = d1Mm + d2Mm + d3Mm;
  const volumeCm3 = Math.round((lengthMm * widthMm * heightMm) / 1000);

  const metrics = {
    lengthMm,
    widthMm,
    heightMm,
    weightGrams,
    d1Mm,
    d2Mm,
    d3Mm,
    girthPlusLenMm,
    linearSumMm,
    volumeCm3
  };

  const carriers = {};
  for (const id of CARRIER_IDS) {
    carriers[id] = evaluateCarrier(id, metrics, cfg.guideKg, extraFeeCentavos, cfg.rounding);
  }

  return {
    config: cfg,
    metrics: {
      lengthCm: lengthMm / 10,
      widthCm: widthMm / 10,
      heightCm: heightMm / 10,
      weightKg: weightGrams / 1000,
      maxSideCm: d1Mm / 10,
      secondSideCm: d2Mm / 10,
      girthPlusLenCm: girthPlusLenMm / 10,
      linearSumCm: linearSumMm / 10,
      volumeCm3
    },
    selected: carriers[cfg.carrier],
    carriers
  };
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    VOLUMETRIC_DIVISOR,
    CARRIERS,
    CARRIER_IDS,
    GUIDE_TIERS,
    ROUNDING_MODES,
    PRESETS,
    parseUtcDate,
    isLawReviewDue,
    clampDimMm,
    clampWeightGrams,
    clampFeeCentavos,
    normalizeConfig,
    evaluateCarrier,
    calculateParcel
  };
}
