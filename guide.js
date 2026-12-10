// 首拍架設手冊的互動元件：步驟勾選、光斑讀邊、準直曲線、對準用圖、紀錄表。
// 所有光學數字都是幾何估計（見頁面第 14 節），不是量測值。
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 檔案模式下若被擋就不存 */ } }
  };
  const fmt = (v, n = 1) => Number.isFinite(v) ? v.toFixed(n) : '—';

  /* ---------- 1. 步驟勾選 ---------- */
  const CHK = 'bench-guide-checks-v1';
  const checks = store.get(CHK, {});
  function refreshSteps() {
    $$('.step').forEach(step => {
      const boxes = $$('input[type=checkbox][data-k]', step);
      step.classList.toggle('done', boxes.length > 0 && boxes.every(b => b.checked));
    });
  }
  $$('input[type=checkbox][data-k]').forEach(b => {
    b.checked = !!checks[b.dataset.k];
    b.addEventListener('change', () => { checks[b.dataset.k] = b.checked; store.set(CHK, checks); refreshSteps(); });
  });
  refreshSteps();

  /* ---------- 2. 光斑剖面與讀邊 ----------
     LED＋磨砂：超高斯 I(x)=exp(-2(|x|/w)^p)，p=4、w=19 mm → W90≈18、W50≈29、W10≈39 mm。
     雷射高斯：p=2、w=25 mm（1/e² 半徑）→ W50≈29、W13.5=50 mm。
     相機量到的值 = min(1, 曝光×I)；過曝時以「畫面最亮處」當 100% 讀邊會讀寬。 */
  const SHAPES = { led: { p: 4, w: 19 }, gauss: { p: 2, w: 25 } };
  const spot = { shape: 'led', t: 0.5, exp: 0.8 };
  const sc = $('#spot-canvas');
  const halfWidth = (s, rel) => s.w * Math.pow(Math.log(1 / rel) / 2, 1 / s.p);
  function drawSpot() {
    if (!sc) return;
    const g = sc.getContext('2d'), W = sc.width, H = sc.height;
    const L = 46, R = 14, T = 16, B = 36, xr = 45, ymax = 1.3;
    const X = x => L + (x + xr) / (2 * xr) * (W - L - R);
    const Y = y => T + (1 - y / ymax) * (H - T - B);
    const s = SHAPES[spot.shape], e = spot.exp;
    const I = x => Math.exp(-2 * Math.pow(Math.abs(x) / s.w, s.p));
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#142a31'; g.fillRect(0, 0, W, H);
    g.font = '12px "Microsoft JhengHei",sans-serif'; g.lineWidth = 1;
    for (let x = -40; x <= 40; x += 10) {
      g.strokeStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.moveTo(X(x), T); g.lineTo(X(x), H - B); g.stroke();
      g.fillStyle = '#9fb3b0'; g.textAlign = 'center'; g.fillText(String(x), X(x), H - B + 15);
    }
    g.fillText('位置（mm）', X(0), H - 4);
    g.textAlign = 'right';
    [0, 0.5, 1].forEach(y => { g.fillStyle = '#9fb3b0'; g.fillText(y === 1 ? '滿刻度' : (y * 100) + '%', L - 4, Y(y) + 4); });
    g.strokeStyle = '#e0b36a'; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(L, Y(1)); g.lineTo(W - R, Y(1)); g.stroke(); g.setLineDash([]);
    if (e > 1) {
      g.strokeStyle = 'rgba(160,210,255,.45)'; g.setLineDash([3, 4]); g.beginPath();
      for (let i = 0; i <= 360; i++) { const x = -xr + i / 360 * 2 * xr; const y = Math.min(ymax, e * I(x)); i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)); }
      g.stroke(); g.setLineDash([]);
    }
    g.strokeStyle = '#7cc8ff'; g.lineWidth = 2.4; g.beginPath();
    for (let i = 0; i <= 360; i++) { const x = -xr + i / 360 * 2 * xr; const y = Math.min(1, e * I(x)); i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)); }
    g.stroke(); g.lineWidth = 1;
    const peak = Math.min(1, e), thrY = spot.t * peak;
    const xTrue = halfWidth(s, spot.t), xApp = halfWidth(s, spot.t * peak / e);
    g.strokeStyle = '#f2f2e8'; g.setLineDash([6, 3]); g.beginPath(); g.moveTo(L, Y(thrY)); g.lineTo(W - R, Y(thrY)); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#f2f2e8'; g.textAlign = 'left'; g.fillText('讀邊門檻 ' + (spot.t * 100).toFixed(spot.t < 0.1 ? 0 : (spot.t === 0.135 ? 1 : 0)) + '%', L + 6, Y(thrY) - 5);
    const vline = (x, c) => { g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.moveTo(X(x), T); g.lineTo(X(x), H - B); g.stroke(); g.lineWidth = 1; };
    if (Math.abs(xApp - xTrue) > 0.05) { vline(-xTrue, '#8fd19e'); vline(xTrue, '#8fd19e'); }
    vline(-xApp, '#ff9d6e'); vline(xApp, '#ff9d6e');
    const out = $('#spot-readout');
    const tName = { 0.9: 'W90', 0.5: 'W50', 0.135: 'W13.5', 0.1: 'W10', 0.03: 'W3' }[spot.t];
    let html = '<b>' + tName + '</b>　模型寬度 <b>' + fmt(2 * xTrue) + ' mm</b>（綠線）<br>';
    if (e > 1) {
      const over = (xApp / xTrue - 1) * 100;
      html += '以畫面最亮處當 100% 讀：<b style="color:#b0471d">' + fmt(2 * xApp) + ' mm</b>（橘線，讀寬 ' + fmt(over, 0) + '%）<br>頂端被削平（過曝 ' + fmt(e, 1) + ' 倍）：讀到的峰值不是真峰值，門檻跟著變低，邊就往外跑。';
    } else {
      html += '量到：<b>' + fmt(2 * xApp) + ' mm</b>（橘線；沒過曝時就是模型寬度）<br>峰值用到滿刻度的 ' + fmt(e * 100, 0) + '%' + (e < 0.3 ? '：訊號太弱，雜訊會讓外圍的邊難讀。' : '：寬度不偏。');
    }
    const s9 = halfWidth(s, 0.9) * 2, s5 = halfWidth(s, 0.5) * 2, s1 = halfWidth(s, 0.1) * 2;
    html += '<br><span style="color:#52625b">這個形狀：W90 ' + fmt(s9, 0) + '、W50 ' + fmt(s5, 0) + '、W10 ' + fmt(s1, 0) + ' mm（示意，不是量測值）</span>';
    out.innerHTML = html;
    $('#spot-exp-out').textContent = '×' + fmt(e, 1) + (e > 1 ? '（過曝）' : '');
  }
  if (sc) {
    $('#spot-shape').addEventListener('change', ev => { spot.shape = ev.target.value; drawSpot(); });
    $$('#spot-thr button').forEach(b => b.addEventListener('click', () => {
      spot.t = Number(b.dataset.t);
      $$('#spot-thr button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      drawSpot();
    }));
    $('#spot-exp').addEventListener('input', ev => { spot.exp = Number(ev.target.value); drawSpot(); });
    drawSpot();
  }

  /* ---------- 3. 準直：光斑全寬對距離 ----------
     幾何包絡 W(z) = D0·|1 − z·Δ/(f(f+Δ))| + z·e/(f+Δ) + 2·z·tan(θd)
     f = 20.1 mm（ACL2520U），e = 1.5 mm（晶粒邊長），D0 = 22 mm（出口光束全寬，估），
     Δ = 晶粒離焦點的距離（>0 晶粒在焦點外、光先會聚），θd = 磨砂擴散半角（原廠未給，估 3–6°）。 */
  const F = 20.1, E = 1.5, D0 = 22;
  const col = { d: 0, diff: 0 };
  const cc = $('#col-canvas');
  const Wz = (z, d, diff) => D0 * Math.abs(1 - z * d / (F * (F + d))) + z * E / (F + d) + 2 * z * Math.tan(diff * Math.PI / 180);
  function drawCol() {
    if (!cc) return;
    const g = cc.getContext('2d'), W = cc.width, H = cc.height;
    const L = 46, R = 14, T = 14, B = 36, zmax = 1200;
    const ymax = Math.max(320, 80 * Math.ceil(Wz(zmax, col.d, col.diff) / 80));
    const X = z => L + z / zmax * (W - L - R);
    const Y = y => T + (1 - Math.min(y, ymax) / ymax) * (H - T - B);
    g.clearRect(0, 0, W, H); g.fillStyle = '#142a31'; g.fillRect(0, 0, W, H);
    g.font = '12px "Microsoft JhengHei",sans-serif';
    for (let z = 0; z <= zmax; z += 200) {
      g.strokeStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.moveTo(X(z), T); g.lineTo(X(z), H - B); g.stroke();
      g.fillStyle = '#9fb3b0'; g.textAlign = 'center'; g.fillText(String(z), X(z), H - B + 15);
    }
    g.fillText('離黑筒出口的距離（mm）', X(600), H - 4);
    g.textAlign = 'right';
    for (let y = 0; y <= ymax; y += 80) { g.fillStyle = '#9fb3b0'; g.fillText(String(y), L - 4, Y(y) + 4); g.strokeStyle = 'rgba(255,255,255,.06)'; g.beginPath(); g.moveTo(L, Y(y)); g.lineTo(W - R, Y(y)); g.stroke(); }
    g.save(); g.translate(12, Y(ymax / 2)); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.fillText('幾何包絡全寬（mm）', 0, 0); g.restore();
    const curve = (d, diff, color, dash, lw) => {
      g.strokeStyle = color; g.lineWidth = lw; g.setLineDash(dash); g.beginPath();
      for (let i = 0; i <= 400; i++) { const z = i / 400 * zmax; const y = Wz(z, d, diff); i ? g.lineTo(X(z), Y(y)) : g.moveTo(X(z), Y(y)); }
      g.stroke(); g.setLineDash([]); g.lineWidth = 1;
    };
    curve(0, 0, 'rgba(255,255,255,.35)', [4, 4], 1.4);
    curve(col.d, col.diff, '#7cc8ff', [], 2.4);
    [[30, '30'], [110, 'DMD 110'], [1000, '遠牆 1000']].forEach(([z, label]) => {
      g.strokeStyle = 'rgba(224,179,106,.8)'; g.beginPath(); g.moveTo(X(z), T); g.lineTo(X(z), H - B); g.stroke();
      g.fillStyle = '#e0b36a'; g.textAlign = z > 900 ? 'right' : 'left'; g.fillText(label, X(z) + (z > 900 ? -4 : 4), T + 12 + (z === 30 ? 16 : 0));
    });
    g.fillStyle = 'rgba(255,255,255,.55)'; g.textAlign = 'left'; g.fillText('虛線：Δ=0、不計磨砂（前焦面示例）', L + 8, Y(ymax) + 30);
    const d = col.d;
    const w30 = Wz(30, d, col.diff), w70 = Wz(70, d, col.diff), w110 = Wz(110, d, col.diff), w1000 = Wz(1000, d, col.diff);
    const grow = Wz(1100, d, col.diff) - w1000;
    let state;
    if (Math.abs(d) < 0.05) state = '晶粒在焦點上：各發光點各自形成一束近平行光；整片晶粒仍有角度展寬。';
    else if (d > 0) { const sp = F * (F + d) / d; state = '晶粒在焦點外 ' + fmt(d) + ' mm：光先會聚，軸上單點的幾何像在等效鏡的下游約 ' + fmt(sp, 0) + ' mm。整片晶粒與散射仍有有限寬度。'; }
    else { const sp = F * (F + d) / d; state = '晶粒在焦點內 ' + fmt(-d) + ' mm：光一出來就發散（如從等效鏡上游 ' + fmt(-sp, 0) + ' mm 的點發出）。'; }
    $('#col-readout').innerHTML = state + '<br>模型包絡：30 mm 處 <b>' + fmt(w30, 1) + '</b>、70 mm 處 <b>' + fmt(w70, 1) + '</b>、DMD（110 mm）<b>' + fmt(w110, 1) + '</b>、1000 mm 處 <b>' + fmt(w1000, 0) + '</b> mm<br>遠處每走 100 mm 長大 <b>' + fmt(grow, 1) + ' mm</b>（Δ=0、忽略磨砂時的包絡示例約 7.5 mm）<br><span style="color:#52625b">包絡含光暈。覆蓋要在晶片姿態的白卡上查圖樣四角，W50／W10 要由照片量。</span>';
    $('#col-d-out').textContent = (d > 0 ? '+' : '') + fmt(d) + ' mm';
  }
  if (cc) {
    $('#col-d').addEventListener('input', ev => { col.d = Number(ev.target.value); drawCol(); });
    $('#col-diff').addEventListener('change', ev => { col.diff = Number(ev.target.value); drawCol(); });
    drawCol();
  }

  /* ---------- 4. 對準用圖（1920×1080、8 位元灰階、無反鋸齒） ----------
     DLP6500 微鏡間距 7.56 µm：1.8 mm＝238 px（4×4 外緣）、3.3 mm＝437 px（7×7 外緣）、200 px＝1.512 mm。 */
  const PW = 1920, PH = 1080, CX = 960, CY = 540;
  const pc = $('#pat-preview');
  const pat = { id: 'cross', level: 128 };
  const NAMES = {
    white: ['全白（255）', 'white'], black: ['全黑（0）', 'black'],
    cross: ['十字：線寬 10 px（76 µm）、臂長 ±420 px（±3.2 mm），中心 (960,540)', 'cross'],
    roi: ['ROI 框：4×4 外緣 238 px（1.8 mm）、7×7 外緣 437 px（3.3 mm），線寬 3 px，中心小十字', 'roi_4x4_7x7'],
    dline: ['雙線 #：直線與橫線各一對，線中心相距 200 px（1× 時 1.512 mm），線寬 4 px', 'doubleline_200px'],
    checker: ['1 px 棋盤格（週期 15 µm）：可能因光學模糊或取樣呈灰色或摩爾紋；另用雙線實測倍率', 'checker_1px'],
    bars16: ['對焦條：直條紋，週期 16 px（1× 時 121 µm），亮暗各 8 px', 'bars_period16px'],
    steps: ['灰階 9 階：0、32、64、96、128、160、192、224、255（由左到右）', 'graysteps_9'],
    gray: ['均勻灰', 'gray']
  };
  function render() {
    const img = new Uint8ClampedArray(PW * PH * 4);
    const put = (x, y, v) => { const i = (y * PW + x) * 4; img[i] = img[i + 1] = img[i + 2] = v; img[i + 3] = 255; };
    const rect = (x0, y0, w, h, v) => { for (let y = Math.max(0, y0); y < Math.min(PH, y0 + h); y++) for (let x = Math.max(0, x0); x < Math.min(PW, x0 + w); x++) put(x, y, v); };
    const frame = (side, lw) => { const h0 = Math.floor(side / 2), x0 = CX - h0, y0 = CY - h0; rect(x0, y0, side, lw, 255); rect(x0, y0 + side - lw, side, lw, 255); rect(x0, y0, lw, side, 255); rect(x0 + side - lw, y0, lw, side, 255); };
    for (let i = 3; i < img.length; i += 4) img[i] = 255;
    switch (pat.id) {
      case 'white': rect(0, 0, PW, PH, 255); break;
      case 'black': break;
      case 'cross': rect(CX - 5, CY - 420, 10, 840, 255); rect(CX - 420, CY - 5, 840, 10, 255); break;
      case 'roi': frame(238, 3); frame(437, 3); rect(CX - 1, CY - 20, 2, 40, 255); rect(CX - 20, CY - 1, 40, 2, 255); break;
      case 'dline': rect(CX - 100 - 2, CY - 200, 4, 400, 255); rect(CX + 100 - 2, CY - 200, 4, 400, 255); rect(CX - 200, CY - 100 - 2, 400, 4, 255); rect(CX - 200, CY + 100 - 2, 400, 4, 255); break;
      case 'checker': for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) if ((x + y) & 1) put(x, y, 255); break;
      case 'bars16': for (let x = 0; x < PW; x++) if ((x % 16) < 8) rect(x, 0, 1, PH, 255); break;
      case 'steps': { const lv = [0, 32, 64, 96, 128, 160, 192, 224, 255]; for (let k = 0; k < 9; k++) { const x0 = Math.round(k * PW / 9), x1 = Math.round((k + 1) * PW / 9); rect(x0, 0, x1 - x0, PH, lv[k]); } break; }
      case 'gray': rect(0, 0, PW, PH, pat.level); break;
    }
    pc.getContext('2d').putImageData(new ImageData(img, PW, PH), 0, 0);
    const nm = NAMES[pat.id];
    $('#pat-name').textContent = pat.id === 'gray' ? '均勻灰：灰階值 ' + pat.level + '（灰階線性檢查用，0–255 各拍一張）' : nm[0];
    $$('#pat-buttons button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.p === pat.id)));
  }
  if (pc) {
    $$('#pat-buttons button').forEach(b => b.addEventListener('click', () => { pat.id = b.dataset.p; render(); }));
    $('#pat-level').addEventListener('change', ev => { pat.level = Number(ev.target.value); if (pat.id === 'gray') render(); });
    $('#pat-download').addEventListener('click', () => {
      const base = NAMES[pat.id][1] + (pat.id === 'gray' ? '_' + String(pat.level).padStart(3, '0') : '');
      pc.toBlob(blob => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'dmd1080p_' + base + '.png'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }, 'image/png');
    });
    render();
  }

  /* ---------- 5. 紀錄表 ---------- */
  const REC = 'bench-guide-record-v1';
  const rec = store.get(REC, {});
  const fields = $$('[data-rec]');
  function updateMP() {
    const L = parseFloat($('#rec-L').value), o = $('#rec-MP');
    if (!(L > 0)) { o.textContent = '—'; return; }
    const m = L / 1.512;
    o.textContent = m.toFixed(3) + '×（以靶面間距核對 1× 目標）';
  }
  fields.forEach(f => {
    if (rec[f.dataset.rec] !== undefined) f.value = rec[f.dataset.rec];
    f.addEventListener('input', () => { rec[f.dataset.rec] = f.value; store.set(REC, rec); updateMP(); });
  });
  updateMP();
  const labelOf = f => { const l = f.closest('label'); return l ? l.childNodes[0].textContent.trim() : f.dataset.rec; };
  function rows() {
    const out = fields.map(f => [labelOf(f), f.value]);
    out.splice(out.findIndex(r => r[0].startsWith('雙線')) + 1, 0, ['投影倍率 M_P', $('#rec-MP').textContent]);
    return out;
  }
  function download(name, text, type) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  const stamp = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '_' + p(d.getHours()) + p(d.getMinutes()); };
  const q = s => '"' + String(s).replace(/"/g, '""') + '"';
  if ($('#rec-csv')) {
    $('#rec-csv').addEventListener('click', () => {
      const done = $$('input[type=checkbox][data-k]').map(b => [b.labels[0] ? b.labels[0].textContent.trim() : b.dataset.k, b.checked ? '完成' : '']);
      const csv = '﻿欄位,值\n' + rows().concat([['— 步驟勾選 —', '']], done).map(r => q(r[0]) + ',' + q(r[1])).join('\n');
      download('首拍紀錄_' + stamp() + '.csv', csv, 'text/csv;charset=utf-8');
    });
    $('#rec-json').addEventListener('click', () => {
      download('首拍紀錄_' + stamp() + '.json', JSON.stringify({ exported: new Date().toISOString(), page: '首拍架設手冊 2026-12-09', fields: rec, MP: $('#rec-MP').textContent, checks }, null, 2), 'application/json');
    });
    $('#rec-print').addEventListener('click', () => window.print());
    $('#rec-clear').addEventListener('click', () => {
      if (!confirm('清除這台電腦上的全部紀錄與步驟勾選？（建議先匯出）')) return;
      Object.keys(rec).forEach(k => delete rec[k]); Object.keys(checks).forEach(k => delete checks[k]);
      store.set(REC, rec); store.set(CHK, checks);
      fields.forEach(f => { f.value = ''; }); $$('input[type=checkbox][data-k]').forEach(b => { b.checked = false; });
      updateMP(); refreshSteps();
    });
  }
})();
