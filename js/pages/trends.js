/**
 * Page 04: Trend Monitoring (实时趋势监控)
 * Custom 100% offline High-DPI HTML5 Canvas multi-pen SCADA trend recorder (V0.2 Full-Plant).
 */

import { t, fmt, formatSimTime } from '../i18n.js';

const PENS = [
  { key: 'exhaust_temp_c', labelKey: 'param.exhaust_temp_c', unit: '°C', min: 60, max: 110, digits: 1, color: '#38bdf8' },
  { key: 'main_air_temp_c', labelKey: 'param.main_air_temp_c', unit: '°C', min: 20, max: 220, digits: 1, color: '#f59e0b' },
  { key: 'feed_flow_kgh', labelKey: 'param.feed_flow_kgh', unit: 'kg/h', min: 0, max: 4200, digits: 0, color: '#10b981' },
  { key: 'feed_ts_pct', labelKey: 'param.feed_ts_pct', unit: '%', min: 0, max: 55, digits: 1, color: '#a3e635' },
  { key: 'hpp_pressure_bar', labelKey: 'param.hpp_pressure_bar', unit: 'bar', min: 0, max: 330, digits: 1, color: '#f87171' },
  { key: 'powder_moisture_pct', labelKey: 'param.powder_moisture_pct', unit: '%', min: 1.0, max: 5.5, digits: 2, color: '#e2e8f0' },
  { key: 'powder_outlet_temp_c', labelKey: 'param.powder_outlet_temp_c', unit: '°C', min: 15, max: 50, digits: 1, color: '#fb923c' },
  { key: 'exhaust_rh_pct', labelKey: 'param.exhaust_rh_pct', unit: '%', min: 0, max: 30, digits: 1, color: '#2dd4bf' },
  { key: 'vfb_air_flow_total_kgh', labelKey: 'param.vfb_air_flow_total_kgh', unit: 'kg/h', min: 0, max: 17000, digits: 0, color: '#60a5fa' },
  { key: 'powder_production_kgh', labelKey: 'param.powder_production_kgh', unit: 'kg/h', min: 0, max: 2000, digits: 0, color: '#34d399' },
  { key: 'atomization_index', labelKey: 'param.atomization_index', unit: 'idx', min: 30, max: 110, digits: 1, color: '#fbbf24' },
  { key: 'sfb_air_temp_c', labelKey: 'param.sfb_air_temp_c', unit: '°C', min: 20, max: 125, digits: 1, color: '#94a3b8' },
  // V0.2 Full-Plant Extended Pens
  { key: 'chamber_pressure_mbar', labelKey: 'param.chamber_pressure_mbar', unit: 'mbar', min: -3.5, max: 1.0, digits: 2, color: '#38bdf8' },
  { key: 'bagfilter_dp_mbar', labelKey: 'param.bagfilter_dp_mbar', unit: 'mbar', min: 0.0, max: 4.5, digits: 2, color: '#f43f5e' },
  { key: 'bagfilter_pulse_air_bar', labelKey: 'param.bagfilter_pulse_air_bar', unit: 'bar', min: 2.0, max: 7.0, digits: 2, color: '#22d3ee' },
  { key: 'sfb_temp_diff_c', labelKey: 'param.sfb_temp_diff_c', unit: '°C', min: 0.0, max: 18.0, digits: 1, color: '#facc15' },
  { key: 'active_tank_level_pct', labelKey: 'param.active_tank_level_pct', unit: '%', min: 0.0, max: 100.0, digits: 1, color: '#c084fc' },
  { key: 'feed_density_kg_m3', labelKey: 'param.feed_density_kg_m3', unit: 'kg/m³', min: 980, max: 1240, digits: 1, color: '#4ade80' },
  { key: 'hpp_lube_oil_pressure_bar', labelKey: 'param.hpp_lube_oil_pressure_bar', unit: 'bar', min: 0.0, max: 5.5, digits: 2, color: '#fb7185' },
  { key: 'fines_line_a_pressure_mbar', labelKey: 'param.fines_line_a_pressure_mbar', unit: 'mbar', min: 0.0, max: 90.0, digits: 1, color: '#10b981' },
];

const PRESETS = {
  all_key: ['exhaust_temp_c', 'feed_flow_kgh', 'hpp_pressure_bar', 'powder_moisture_pct', 'chamber_pressure_mbar'],
  thermal: ['main_air_temp_c', 'exhaust_temp_c', 'sfb_air_temp_c', 'sfb_temp_diff_c', 'exhaust_rh_pct'],
  feed_hpp: ['feed_flow_kgh', 'feed_density_kg_m3', 'active_tank_level_pct', 'hpp_pressure_bar', 'hpp_lube_oil_pressure_bar'],
  quality_vfb: ['powder_moisture_pct', 'powder_outlet_temp_c', 'vfb_air_flow_total_kgh', 'powder_production_kgh', 'atomization_index'],
  recovery_bf: ['chamber_pressure_mbar', 'bagfilter_dp_mbar', 'bagfilter_pulse_air_bar', 'fines_line_a_pressure_mbar'],
};

export class TrendsPage {
  constructor(container, { client }) {
    this.container = container;
    this.client = client;
    this.activePens = new Set(PRESETS.all_key);
    this.activePreset = 'all_key';
    this.windowS = 300;
    this.points = [];
    this.hoverIdx = -1;
    this.hoverX = 0;
    this.hoverY = 0;
    this.isActive = false;
    this.lastState = null;

    this.renderShell();
    this._setupCanvasEvents();
  }

  renderShell() {
    this.container.innerHTML = `
      <div class="trends-layout">
        <div class="trends-toolbar">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <span style="font-size:11.5px;color:var(--text-secondary);font-weight:600" data-i18n="tr.presets">${t('tr.presets')}:</span>
            <div class="btn-group">
              <button class="chip-btn active" data-preset="all_key" data-i18n="tr.preset_all">${t('tr.preset_all')}</button>
              <button class="chip-btn" data-preset="thermal" data-i18n="tr.preset_thermal">${t('tr.preset_thermal')}</button>
              <button class="chip-btn" data-preset="feed_hpp" data-i18n="tr.preset_feed">${t('tr.preset_feed')}</button>
              <button class="chip-btn" data-preset="quality_vfb" data-i18n="tr.preset_quality">${t('tr.preset_quality')}</button>
              <button class="chip-btn" data-preset="recovery_bf" data-i18n="tr.preset_recovery">${t('tr.preset_recovery')}</button>
            </div>
          </div>

          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <span style="font-size:11.5px;color:var(--text-secondary);font-weight:600" data-i18n="tr.window">${t('tr.window')}:</span>
            <div class="btn-group">
              <button class="chip-btn" data-win="120">2m</button>
              <button class="chip-btn active" data-win="300">5m</button>
              <button class="chip-btn" data-win="600">10m</button>
              <button class="chip-btn" data-win="0" data-i18n="tr.win_all">${t('tr.win_all')}</button>
            </div>
          </div>
        </div>

        <div class="trend-canvas-wrap" id="trend-canvas-wrap">
          <canvas id="trend-canvas"></canvas>
          <div id="trend-tooltip" class="trend-tooltip hidden"></div>
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;font-size:11px;color:var(--text-muted);padding:0 2px">
          <span data-i18n="tr.hover_hint">${t('tr.hover_hint')}</span>
          <span class="mono" id="trend-sample-count">0 pts</span>
        </div>

        <div class="pen-selector-grid" id="trend-pen-grid">
          ${PENS.map(
            (p) => `
              <div class="pen-pill ${this.activePens.has(p.key) ? '' : 'inactive'}" data-pen="${p.key}" id="pen-pill-${p.key}">
                <div class="pen-pill-left">
                  <span class="pen-swatch" style="background:${p.color}"></span>
                  <span class="pen-name" data-i18n="${p.labelKey}">${t(p.labelKey)}</span>
                </div>
                <span class="pen-val mono" id="pen-val-${p.key}">—</span>
              </div>
            `
          ).join('')}
        </div>
      </div>
    `;

    this.canvas = this.container.querySelector('#trend-canvas');
    this.tooltip = this.container.querySelector('#trend-tooltip');
    this.canvasWrap = this.container.querySelector('#trend-canvas-wrap');

    this.container.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = btn.getAttribute('data-preset');
        this.activePreset = preset;
        this.activePens = new Set(PRESETS[preset]);
        this.container.querySelectorAll('[data-preset]').forEach((b) => b.classList.toggle('active', b === btn));
        this._syncPenPills();
        this.draw();
      });
    });

    this.container.querySelectorAll('[data-win]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        this.windowS = Number(btn.getAttribute('data-win'));
        this.container.querySelectorAll('[data-win]').forEach((b) => b.classList.toggle('active', b === btn));
        await this.syncFromServer();
        this.draw();
      });
    });

    this.container.querySelectorAll('[data-pen]').forEach((pill) => {
      pill.addEventListener('click', () => {
        const key = pill.getAttribute('data-pen');
        if (this.activePens.has(key)) {
          if (this.activePens.size > 1) this.activePens.delete(key);
        } else {
          this.activePens.add(key);
        }
        this._syncPenPills();
        this.draw();
      });
    });
  }

  _syncPenPills() {
    PENS.forEach((p) => {
      this.container.querySelector(`#pen-pill-${p.key}`)?.classList.toggle('inactive', !this.activePens.has(p.key));
    });
  }

  _setupCanvasEvents() {
    const resizeObs = new ResizeObserver(() => {
      if (this.isActive) this.draw();
    });
    resizeObs.observe(this.canvasWrap);

    this.canvas.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.hoverX = e.clientX - rect.left;
      this.hoverY = e.clientY - rect.top;
      this._updateHoverFromMouse(rect.width);
      this.draw();
    });

    this.canvas.addEventListener('mouseleave', () => {
      this.hoverIdx = -1;
      this.tooltip.classList.add('hidden');
      this.draw();
    });

    window.addEventListener('themechange', () => {
      if (this.isActive) this.draw();
    });
  }

  async onActivate() {
    this.isActive = true;
    await this.syncFromServer();
    this.draw();
  }

  onDeactivate() {
    this.isActive = false;
  }

  onLanguageChange() {
    if (this.isActive) this.draw();
  }

  _num(v) {
    return v === null || v === undefined ? NaN : Number(v);
  }

  _normalizePoint(raw) {
    if (!raw) return null;
    const simTime = raw.sim_time_s ?? raw.clock?.sim_time_s;
    if (simTime === undefined) return null;
    const pv = raw.pv || raw;
    const q = raw.quality || raw;
    return {
      sim_time_s: Number(simTime),
      exhaust_temp_c: this._num(pv.exhaust_temp_c),
      main_air_temp_c: this._num(pv.main_air_temp_c),
      feed_flow_kgh: this._num(pv.feed_flow_kgh),
      feed_ts_pct: this._num(pv.feed_ts_pct),
      hpp_pressure_bar: this._num(pv.hpp_pressure_bar),
      powder_moisture_pct: this._num(pv.powder_moisture_pct),
      powder_outlet_temp_c: this._num(pv.powder_outlet_temp_c),
      exhaust_rh_pct: this._num(pv.exhaust_rh_pct),
      vfb_air_flow_total_kgh: this._num(pv.vfb_air_flow_total_kgh),
      powder_production_kgh: this._num(q.powder_production_kgh ?? pv.powder_production_kgh),
      atomization_index: this._num(pv.atomization_index),
      sfb_air_temp_c: this._num(pv.sfb_air_temp_c),
      chamber_pressure_mbar: this._num(pv.chamber_pressure_mbar ?? raw.chamber_sfb?.chamber_pressure_mbar),
      bagfilter_dp_mbar: this._num(pv.bagfilter_dp_mbar ?? raw.recovery_train?.bag_filter?.dp_mbar),
      bagfilter_pulse_air_bar: this._num(pv.bagfilter_pulse_air_bar ?? raw.recovery_train?.bag_filter?.pulse_air_bar),
      sfb_temp_diff_c: this._num(pv.sfb_temp_diff_c ?? raw.chamber_sfb?.sfb_temp_diff_c),
      active_tank_level_pct: this._num(pv.active_tank_level_pct ?? pv.balance_tank_level_pct),
      feed_density_kg_m3: this._num(pv.feed_density_kg_m3),
      hpp_lube_oil_pressure_bar: this._num(pv.hpp_lube_oil_pressure_bar),
      fines_line_a_pressure_mbar: this._num(pv.fines_line_a_pressure_mbar ?? raw.recovery_train?.fines_lines?.line_a?.pressure_mbar),
    };
  }

  async syncFromServer() {
    try {
      const w = this.windowS === 0 ? 7200 : this.windowS;
      const res = await this.client.getTrends(w);
      if (Array.isArray(res?.points)) {
        this.points = res.points.map((p) => this._normalizePoint(p)).filter(Boolean);
      }
    } catch (_) {
      // keep existing local points
    }
  }

  update(state) {
    if (!state) return;
    this.lastState = state;
    const pt = this._normalizePoint(state);
    if (pt) {
      const last = this.points[this.points.length - 1];
      if (!last || pt.sim_time_s < last.sim_time_s) {
        this.points = [pt];
      } else if (pt.sim_time_s > last.sim_time_s) {
        this.points.push(pt);
        if (this.points.length > 3600) this.points.shift();
      } else {
        this.points[this.points.length - 1] = pt;
      }
    }

    PENS.forEach((p) => {
      const el = this.container.querySelector(`#pen-val-${p.key}`);
      if (el && pt) el.textContent = `${fmt(pt[p.key], p.digits)} ${p.unit}`;
    });

    const cntEl = this.container.querySelector('#trend-sample-count');
    if (cntEl) cntEl.textContent = `${this.points.length} pts`;

    if (this.isActive) this.draw();
  }

  _getVisiblePoints() {
    if (!this.points.length) return [];
    if (this.windowS === 0) return this.points;
    const tMax = this.points[this.points.length - 1].sim_time_s;
    const tMin = tMax - this.windowS;
    return this.points.filter((p) => p.sim_time_s >= tMin);
  }

  _updateHoverFromMouse(canvasW) {
    const pts = this._getVisiblePoints();
    if (!pts.length) {
      this.hoverIdx = -1;
      this.tooltip.classList.add('hidden');
      return;
    }
    const padL = 56;
    const padR = 56;
    const plotW = Math.max(10, canvasW - padL - padR);
    const ratio = Math.max(0, Math.min(1, (this.hoverX - padL) / plotW));
    const tStart = pts[0].sim_time_s;
    const tEnd = Math.max(tStart + 1, pts[pts.length - 1].sim_time_s);
    const targetT = tStart + ratio * (tEnd - tStart);

    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < pts.length; i++) {
      const d = Math.abs(pts[i].sim_time_s - targetT);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    this.hoverIdx = best;
    const pt = pts[best];

    const rows = PENS.filter((p) => this.activePens.has(p.key))
      .map(
        (p) => `
        <div class="trend-tooltip-row">
          <span style="display:flex;align-items:center;gap:6px;color:var(--text-secondary)">
            <span class="pen-swatch" style="background:${p.color}"></span>
            <span>${t(p.labelKey)}</span>
          </span>
          <strong class="mono" style="color:${p.color}">${fmt(pt[p.key], p.digits)} ${p.unit}</strong>
        </div>
      `
      )
      .join('');

    this.tooltip.innerHTML = `
      <div class="trend-tooltip-time mono">${t('tr.sim_time')}: ${formatSimTime(pt.sim_time_s)} (${fmt(pt.sim_time_s, 0)}s)</div>
      ${rows}
    `;
    this.tooltip.classList.remove('hidden');

    const tipW = this.tooltip.offsetWidth || 220;
    const tipH = this.tooltip.offsetHeight || 120;
    const left = this.hoverX + 14 + tipW > canvasW ? Math.max(8, this.hoverX - tipW - 14) : this.hoverX + 14;
    const top = Math.max(8, Math.min(this.canvasWrap.clientHeight - tipH - 8, this.hoverY - 20));
    this.tooltip.style.left = `${left}px`;
    this.tooltip.style.top = `${top}px`;
  }

  draw() {
    if (!this.canvas || !this.canvasWrap) return;
    const rect = this.canvasWrap.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dpr = window.devicePixelRatio || 1;
    const W = rect.width;
    const H = rect.height;
    if (this.canvas.width !== Math.round(W * dpr) || this.canvas.height !== Math.round(H * dpr)) {
      this.canvas.width = Math.round(W * dpr);
      this.canvas.height = Math.round(H * dpr);
    }

    const ctx = this.canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isClassic = document.documentElement.getAttribute('data-theme') === 'classic';
    const penColor = (pen) => {
      if (!isClassic) return pen.color;
      if (pen.color === '#e2e8f0') return '#1e3a5f';
      if (pen.color === '#facc15' || pen.color === '#fbbf24') return '#b45309';
      if (pen.color === '#a3e635') return '#4d7c0f';
      if (pen.color === '#38bdf8' || pen.color === '#22d3ee') return '#0369a1';
      return pen.color;
    };

    ctx.fillStyle = isClassic ? '#ffffff' : '#0b1119';
    ctx.fillRect(0, 0, W, H);

    const padL = 56;
    const padR = 56;
    const padT = 22;
    const padB = 30;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    ctx.strokeStyle = isClassic ? '#e2e8f0' : '#1b2838';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = padT + (plotH * i) / 4;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(padL + plotW, y);
      ctx.stroke();
    }
    for (let i = 0; i <= 6; i++) {
      const x = padL + (plotW * i) / 6;
      ctx.beginPath();
      ctx.moveTo(x, padT);
      ctx.lineTo(x, padT + plotH);
      ctx.stroke();
    }

    ctx.strokeStyle = isClassic ? '#b6c2cf' : '#27384d';
    ctx.strokeRect(padL, padT, plotW, plotH);

    const activePenList = PENS.filter((p) => this.activePens.has(p.key));

    ctx.font = '10.5px ui-monospace, SFMono-Regular, Consolas, monospace';
    if (activePenList[0]) {
      const p0 = activePenList[0];
      ctx.fillStyle = penColor(p0);
      ctx.textAlign = 'right';
      for (let i = 0; i <= 4; i++) {
        const val = p0.max - ((p0.max - p0.min) * i) / 4;
        const y = padT + (plotH * i) / 4 + 3;
        ctx.fillText(fmt(val, p0.digits === 2 ? 1 : 0), padL - 6, y);
      }
      ctx.textAlign = 'left';
      ctx.fillText(`${p0.unit}`, 6, padT - 7);
    }
    if (activePenList[1]) {
      const p1 = activePenList[1];
      ctx.fillStyle = penColor(p1);
      ctx.textAlign = 'left';
      for (let i = 0; i <= 4; i++) {
        const val = p1.max - ((p1.max - p1.min) * i) / 4;
        const y = padT + (plotH * i) / 4 + 3;
        ctx.fillText(fmt(val, p1.digits === 2 ? 1 : 0), padL + plotW + 6, y);
      }
      ctx.textAlign = 'right';
      ctx.fillText(`${p1.unit}`, W - 6, padT - 7);
    }

    const pts = this._getVisiblePoints();
    if (pts.length < 2) {
      ctx.fillStyle = isClassic ? '#475569' : '#647b96';
      ctx.font = '12.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(t('tr.no_data'), padL + plotW / 2, padT + plotH / 2);
      return;
    }

    const tMin = pts[0].sim_time_s;
    const tMax = Math.max(tMin + 1, pts[pts.length - 1].sim_time_s);

    ctx.fillStyle = isClassic ? '#334e68' : '#8da2bc';
    ctx.font = '10.5px ui-monospace, SFMono-Regular, Consolas, monospace';
    ctx.textAlign = 'center';
    for (let i = 0; i <= 6; i++) {
      const ti = tMin + ((tMax - tMin) * i) / 6;
      const x = padL + (plotW * i) / 6;
      ctx.fillText(formatSimTime(ti), x, H - 10);
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(padL, padT, plotW, plotH);
    ctx.clip();

    activePenList.forEach((pen) => {
      ctx.strokeStyle = penColor(pen);
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      let started = false;
      for (let i = 0; i < pts.length; i++) {
        const val = pts[i][pen.key];
        if (Number.isNaN(val)) continue;
        const x = padL + ((pts[i].sim_time_s - tMin) / (tMax - tMin)) * plotW;
        const norm = (val - pen.min) / (pen.max - pen.min);
        const y = padT + plotH - Math.max(0, Math.min(1, norm)) * plotH;
        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
    });

    if (this.hoverIdx >= 0 && this.hoverIdx < pts.length) {
      const hp = pts[this.hoverIdx];
      const hx = padL + ((hp.sim_time_s - tMin) / (tMax - tMin)) * plotW;
      ctx.strokeStyle = isClassic ? 'rgba(15, 23, 42, 0.35)' : 'rgba(226, 232, 240, 0.45)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(hx, padT);
      ctx.lineTo(hx, padT + plotH);
      ctx.stroke();
      ctx.setLineDash([]);

      activePenList.forEach((pen) => {
        const val = hp[pen.key];
        if (Number.isNaN(val)) return;
        const norm = (val - pen.min) / (pen.max - pen.min);
        const hy = padT + plotH - Math.max(0, Math.min(1, norm)) * plotH;
        ctx.fillStyle = penColor(pen);
        ctx.beginPath();
        ctx.arc(hx, hy, 3.5, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    ctx.restore();
  }
}
