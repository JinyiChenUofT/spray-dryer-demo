/**
 * Page 08: Auto-Calibration, Soft Sensor & Read-Only Advisory Copilot (标定与自动副驾驶)
 * V0.4 Stage-2 Automation Bridge:
 * - Top Stage-2 Read-Only Safety Architecture Strip
 * - Panel 1: Live Soft Sensor vs Delayed Lab QC, Ontario Yield/Steam Optimization,
 *            4 Predictive Early-Warning Risk Gauges, and Live Prioritized Advisory Feed
 * - Panel 2: Historical DCS + Lab QC Auto-Calibration Workbench with CSV upload,
 *            4 Before/After RMSE KPI cards, Dual High-DPI Canvas Validation Charts
 *            (Dark + Classic Light), Parameter Diff Table, Apply Live & Export YAML
 * - Panel 3: Stage-2 Read-Only OPC UA / Historian Tag Map (18 Mapped Tags)
 */

import { t, pick, fmt, fmtInt, escapeHtml } from '../i18n.js';

export class CalibrationPage {
  constructor(container, { client, showToast }) {
    this.container = container;
    this.client = client;
    this.showToast = showToast;
    this.lastState = null;
    this.samples = [];
    this.selectedSampleId = '';
    this.customCsvText = null;
    this.customCsvName = null;
    this.calResult = null;
    this.opcuaTags = [];
    this.opcuaExpanded = true;
    this.isActive = false;
    this.isRunning = false;
    this.lastAdvSig = '';
    this.loadedMeta = false;

    this.renderShell();
    this._setupThemeAndResize();
  }

  renderShell() {
    this.container.innerHTML = `
      <!-- Top Stage 2 Read-Only Automation Architecture Strip -->
      <div id="cal-stage2-banner" class="stage2-banner">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <span class="status-pill info" data-i18n="cal.stage_badge">${t('cal.stage_badge')}</span>
          <span class="status-pill normal" data-i18n="cal.plc_disabled">${t('cal.plc_disabled')}</span>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <span id="cal-model-status-pill" class="badge badge-training">${t('cal.model_generic')}</span>
          <span id="cal-opcua-pill" class="mono" style="font-size:11px;color:var(--text-secondary)">OPC UA: READ-ONLY · 18 Tags</span>
        </div>
      </div>

      <!-- ===================== PANEL 1: LIVE SOFT SENSOR & ADVISORY COPILOT ===================== -->
      <div class="section-heading">
        <h3 data-i18n="cal.p1_title">${t('cal.p1_title')}</h3>
        <span class="badge badge-training">STAGE 2 · ADVISORY ONLY</span>
      </div>

      <div class="copilot-grid">
        <!-- Left Card: Moisture Soft Sensor vs Delayed Lab QC + Ontario Optimization -->
        <div class="copilot-card">
          <div style="font-size:12px;font-weight:700;color:var(--text-secondary)" data-i18n="cal.soft_sensor_title">${t('cal.soft_sensor_title')}</div>

          <div class="soft-sensor-hero">
            <div>
              <div style="font-size:10.5px;color:var(--text-muted)">Soft Sensor PV</div>
              <div class="mono">
                <span id="cop-ss-moist" class="soft-sensor-val">2.80</span>
                <span class="kpi-unit">%</span>
              </div>
            </div>
            <div style="text-align:right">
              <div style="font-size:10.5px;color:var(--text-muted)" data-i18n="cal.uncertainty">${t('cal.uncertainty')}</div>
              <div id="cop-ss-unc" class="soft-sensor-unc mono">±0.14 %</div>
            </div>
          </div>

          <div class="lab-qc-row">
            <div>
              <div style="font-size:11px;color:var(--text-secondary)" data-i18n="cal.last_lab_qc">${t('cal.last_lab_qc')}</div>
              <div class="mono" style="font-weight:700;font-size:13px" id="cop-lab-val">2.81 %</div>
            </div>
            <div style="text-align:right">
              <span class="status-pill warning mono" id="cop-lab-age">28 min ago</span>
              <div style="font-size:10px;color:var(--text-muted);margin-top:2px">
                <span data-i18n="cal.outlet_est">${t('cal.outlet_est')}</span>: <strong class="mono" id="cop-out-est">32.5 °C</strong>
              </div>
            </div>
          </div>

          <div class="ontario-opt-box">
            <div class="ontario-opt-title" data-i18n="cal.ontario_opt_title">${t('cal.ontario_opt_title')}</div>
            <div class="ontario-opt-metrics">
              <div class="ontario-opt-cell">
                <span data-i18n="cal.opt_target_m">${t('cal.opt_target_m')}</span>
                <strong class="mono" id="cop-opt-tgt">3.10 %</strong>
              </div>
              <div class="ontario-opt-cell">
                <span data-i18n="cal.opt_steam_red">${t('cal.opt_steam_red')}</span>
                <strong class="mono" id="cop-opt-steam">0.0 %</strong>
              </div>
              <div class="ontario-opt-cell">
                <span data-i18n="cal.opt_annual_cad">${t('cal.opt_annual_cad')}</span>
                <strong class="mono" style="color:var(--emerald)" id="cop-opt-cad">CA$0 / yr</strong>
              </div>
            </div>
          </div>
        </div>

        <!-- Middle Card: 4 Predictive Early-Warning Risk Gauges -->
        <div class="copilot-card">
          <div style="font-size:12px;font-weight:700;color:var(--text-secondary)" data-i18n="cal.risks_title">${t('cal.risks_title')}</div>
          <div class="risk-list">
            ${[
              { key: 'nozzle_fouling_pct', labelKey: 'cal.risk_nozzle' },
              { key: 'wall_wetting_pct', labelKey: 'cal.risk_wall' },
              { key: 'bagfilter_plugging_pct', labelKey: 'cal.risk_bf' },
              { key: 'energy_overdrying_pct', labelKey: 'cal.risk_overdry' },
            ]
              .map(
                (r) => `
                <div class="risk-row">
                  <div class="risk-row-head">
                    <span data-i18n="${r.labelKey}">${t(r.labelKey)}</span>
                    <span class="mono" id="cop-risk-val-${r.key}">0%</span>
                  </div>
                  <div class="risk-bar-track">
                    <div class="risk-bar-fill" id="cop-risk-bar-${r.key}" style="width:0%"></div>
                  </div>
                </div>
              `
              )
              .join('')}
          </div>
        </div>

        <!-- Right Card: Live Prioritized Operator Advisory Feed -->
        <div class="copilot-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
            <span style="font-size:12px;font-weight:700;color:var(--text-secondary)" data-i18n="cal.advisories_title">${t('cal.advisories_title')}</span>
            <span class="mono" style="font-size:10.5px;color:var(--text-muted)" id="cop-adv-count">0</span>
          </div>
          <div class="advisory-list" id="cop-advisory-list"></div>
        </div>
      </div>

      <!-- ===================== PANEL 2: AUTO-CALIBRATION WORKBENCH ===================== -->
      <div class="panel" style="margin-bottom:12px">
        <div class="panel-header">
          <span class="panel-title" data-i18n="cal.p2_title">${t('cal.p2_title')}</span>
          <span class="badge badge-training">NONLINEAR LEAST-SQUARES · OFFLINE</span>
        </div>

        <div class="cal-toolbar">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <label style="font-size:11.5px;font-weight:600;color:var(--text-secondary)" data-i18n="cal.dataset_lbl">${t('cal.dataset_lbl')}:</label>
            <select id="cal-dataset-select" style="min-width:255px"></select>
            <input type="file" id="cal-csv-file" accept=".csv,text/csv" class="hidden" />
            <button id="btn-cal-upload" class="btn btn-sm btn-ghost" data-i18n="cal.upload_csv">${t('cal.upload_csv')}</button>
            <a id="lnk-cal-sample-csv" class="btn btn-sm btn-ghost" download data-i18n="cal.download_sample">${t('cal.download_sample')}</a>
            <span id="cal-custom-csv-badge" class="status-pill info hidden"></span>
          </div>
          <button id="btn-cal-run" class="btn btn-primary" data-i18n="cal.run_btn">${t('cal.run_btn')}</button>
        </div>

        <div class="panel-body" id="cal-results-area">
          <div class="empty-state" data-i18n="cal.empty_hint">${t('cal.empty_hint')}</div>
        </div>
      </div>

      <!-- ===================== PANEL 3: READ-ONLY OPC UA TAG MAP ===================== -->
      <div class="panel">
        <div class="panel-header">
          <span class="panel-title" data-i18n="cal.p3_title">${t('cal.p3_title')}</span>
          <button id="btn-opcua-toggle" class="btn btn-sm btn-ghost" data-i18n="cal.p3_toggle_hide">${t('cal.p3_toggle_hide')}</button>
        </div>
        <div class="panel-body" id="cal-opcua-body">
          <div class="opcua-sec-banner" data-i18n="cal.opcua_note">${t('cal.opcua_note')}</div>
          <div class="table-scroll" style="max-height:280px" id="cal-opcua-table-wrap"></div>
        </div>
      </div>
    `;

    this._bindEvents();
  }

  _bindEvents() {
    const sel = this.container.querySelector('#cal-dataset-select');
    sel?.addEventListener('change', () => {
      this.selectedSampleId = sel.value;
      this.customCsvText = null;
      this.customCsvName = null;
      this.container.querySelector('#cal-custom-csv-badge')?.classList.add('hidden');
      this._syncSampleCsvLink();
    });

    const fileInput = this.container.querySelector('#cal-csv-file');
    this.container.querySelector('#btn-cal-upload')?.addEventListener('click', () => {
      fileInput?.click();
    });
    fileInput?.addEventListener('change', async () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      try {
        this.customCsvText = await file.text();
        this.customCsvName = file.name;
        const badge = this.container.querySelector('#cal-custom-csv-badge');
        if (badge) {
          badge.textContent = `CSV: ${file.name}`;
          badge.classList.remove('hidden');
        }
        this.showToast(t('cal.csv_loaded_toast', { name: file.name }), 'info');
      } catch (err) {
        this.showToast(err.message, 'error');
      }
      fileInput.value = '';
    });

    this.container.querySelector('#btn-cal-run')?.addEventListener('click', () => {
      this._runCalibration();
    });

    this.container.querySelector('#btn-opcua-toggle')?.addEventListener('click', () => {
      this.opcuaExpanded = !this.opcuaExpanded;
      this.container.querySelector('#cal-opcua-body')?.classList.toggle('hidden', !this.opcuaExpanded);
      const btn = this.container.querySelector('#btn-opcua-toggle');
      if (btn) btn.textContent = this.opcuaExpanded ? t('cal.p3_toggle_hide') : t('cal.p3_toggle_show');
    });
  }

  _setupThemeAndResize() {
    window.addEventListener('themechange', () => {
      if (this.isActive && this.calResult) this._drawValidationCharts();
    });
    window.addEventListener('resize', () => {
      if (this.isActive && this.calResult) this._drawValidationCharts();
    });
  }

  async onActivate() {
    this.isActive = true;
    if (!this.loadedMeta) {
      await this._loadMetadata();
    }
    if (this.calResult) {
      requestAnimationFrame(() => this._drawValidationCharts());
    }
  }

  onDeactivate() {
    this.isActive = false;
  }

  onLanguageChange() {
    this._renderSampleSelectOptions();
    this._renderOpcuaTable();
    const toggleBtn = this.container.querySelector('#btn-opcua-toggle');
    if (toggleBtn) toggleBtn.textContent = this.opcuaExpanded ? t('cal.p3_toggle_hide') : t('cal.p3_toggle_show');
    if (this.calResult) {
      this._renderCalibrationResults();
    }
    this.lastAdvSig = '';
    if (this.lastState) this.update(this.lastState);
  }

  async _loadMetadata() {
    try {
      const [sampRes, opcRes] = await Promise.all([
        this.client.getCalibrationSamples(),
        this.client.getOpcuaTags(),
      ]);
      this.samples = sampRes?.samples || [];
      if (this.samples.length && !this.selectedSampleId) {
        this.selectedSampleId = this.samples[0].id;
      }
      this.opcuaTags = opcRes?.tags || [];
      this.loadedMeta = true;
      this._renderSampleSelectOptions();
      this._syncSampleCsvLink();
      this._renderOpcuaTable();
    } catch (_) {
      // retry on next activation
    }
  }

  _renderSampleSelectOptions() {
    const sel = this.container.querySelector('#cal-dataset-select');
    if (!sel) return;
    if (!this.samples.length) return;
    sel.innerHTML = this.samples
      .map(
        (s) =>
          `<option value="${escapeHtml(s.id)}" ${s.id === this.selectedSampleId ? 'selected' : ''}>${escapeHtml(
            pick(s, 'name') || s.id
          )} (${s.rows || 180} pts)</option>`
      )
      .join('');
  }

  _syncSampleCsvLink() {
    const lnk = this.container.querySelector('#lnk-cal-sample-csv');
    if (lnk && this.selectedSampleId) {
      lnk.href = this.client.getSampleCsvUrl(this.selectedSampleId);
    }
  }

  async _runCalibration() {
    if (this.isRunning) return;
    this.isRunning = true;
    const btn = this.container.querySelector('#btn-cal-run');
    if (btn) {
      btn.disabled = true;
      btn.textContent = t('cal.running_btn');
    }
    try {
      const payload = this.customCsvText
        ? { csv_text: this.customCsvText, dataset_name: this.customCsvName || 'Uploaded Plant CSV' }
        : { sample_id: this.selectedSampleId || this.samples[0]?.id || 'ontario_1500_if' };
      const res = await this.client.runCalibration(payload);
      this.calResult = res;
      this._renderCalibrationResults();
      this.showToast(
        t('cal.cal_done_toast', { rows: res.rows_parsed ?? 0, qc: res.qc_points_used ?? 0 }),
        'success'
      );
    } catch (err) {
      this.showToast(err.message, 'error');
    } finally {
      this.isRunning = false;
      if (btn) {
        btn.disabled = false;
        btn.textContent = t('cal.run_btn');
      }
    }
  }

  _renderCalibrationResults() {
    const area = this.container.querySelector('#cal-results-area');
    const r = this.calResult;
    if (!area || !r) return;
    const m = r.metrics || {};
    const params = r.parameters || [];

    area.innerHTML = `
      <!-- 4 Before -> After Validation KPI Cards -->
      <div class="cal-kpi-grid">
        <div class="cal-kpi-card">
          <div class="drawer-kv-lbl">${escapeHtml(t('cal.kpi_moisture'))}</div>
          <div class="cal-kpi-arrow mono">
            <span class="cal-kpi-before">${fmt(m.moisture_rmse_before_pct, 2)}%</span>
            <span>→</span>
            <span class="cal-kpi-after">${fmt(m.moisture_rmse_after_pct, 2)}%</span>
          </div>
          <div class="mono" style="font-size:11px;color:var(--cyan)">R² = ${fmt(m.moisture_r2_after, 3)} · ${r.qc_points_used ?? 0} Lab QC</div>
        </div>

        <div class="cal-kpi-card">
          <div class="drawer-kv-lbl">${escapeHtml(t('cal.kpi_exhaust'))}</div>
          <div class="cal-kpi-arrow mono">
            <span class="cal-kpi-before">${fmt(m.exhaust_temp_rmse_before_c, 2)}°C</span>
            <span>→</span>
            <span class="cal-kpi-after">${fmt(m.exhaust_temp_rmse_after_c, 2)}°C</span>
          </div>
          <div class="mono" style="font-size:11px;color:var(--cyan)">R² = ${fmt(m.exhaust_temp_r2_after, 3)} · ${r.rows_parsed ?? 0} DCS pts</div>
        </div>

        <div class="cal-kpi-card">
          <div class="drawer-kv-lbl">${escapeHtml(t('cal.kpi_hpp'))}</div>
          <div class="cal-kpi-arrow mono">
            <span class="cal-kpi-before">${fmt(m.hpp_pressure_rmse_before_bar, 1)} bar</span>
            <span>→</span>
            <span class="cal-kpi-after">${fmt(m.hpp_pressure_rmse_after_bar, 2)} bar</span>
          </div>
          <div class="mono" style="font-size:11px;color:var(--cyan)">R² = ${fmt(m.hpp_pressure_r2_after, 3)}</div>
        </div>

        <div class="cal-kpi-card">
          <div class="drawer-kv-lbl">${escapeHtml(t('cal.kpi_outlet'))}</div>
          <div class="cal-kpi-arrow mono">
            <span class="cal-kpi-before">${fmt(m.outlet_temp_rmse_before_c, 2)}°C</span>
            <span>→</span>
            <span class="cal-kpi-after">${fmt(m.outlet_temp_rmse_after_c, 2)}°C</span>
          </div>
          <div class="mono" style="font-size:11px;color:var(--text-secondary)">${escapeHtml(r.dataset_name || '')}</div>
        </div>
      </div>

      <!-- Dual High-DPI Validation Overlay Canvas Charts -->
      <div class="cal-charts-grid">
        <div class="cal-chart-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <strong style="font-size:12px">${escapeHtml(t('cal.chart_exh_title'))}</strong>
            <div class="pid-legend" style="gap:10px;font-size:10.5px">
              <span class="legend-item"><span class="legend-line" style="background:#38bdf8"></span>${escapeHtml(t('cal.leg_measured'))}</span>
              <span class="legend-item"><span class="legend-line" style="background:#f59e0b"></span>${escapeHtml(t('cal.leg_generic'))}</span>
              <span class="legend-item"><span class="legend-line" style="background:#10b981"></span>${escapeHtml(t('cal.leg_calibrated'))}</span>
            </div>
          </div>
          <div class="cal-chart-canvas-wrap"><canvas id="cal-canvas-exh"></canvas></div>
        </div>

        <div class="cal-chart-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <strong style="font-size:12px">${escapeHtml(t('cal.chart_moist_title'))}</strong>
            <div class="pid-legend" style="gap:10px;font-size:10.5px">
              <span class="legend-item"><span class="legend-line" style="background:#ef4444"></span>${escapeHtml(t('cal.leg_lab_qc'))}</span>
              <span class="legend-item"><span class="legend-line" style="background:#f59e0b"></span>${escapeHtml(t('cal.leg_generic'))}</span>
              <span class="legend-item"><span class="legend-line" style="background:#10b981"></span>${escapeHtml(t('cal.leg_calibrated'))}</span>
            </div>
          </div>
          <div class="cal-chart-canvas-wrap"><canvas id="cal-canvas-moist"></canvas></div>
        </div>
      </div>

      <!-- Identified Parameters Diff Table -->
      <div class="drawer-section-title">${escapeHtml(t('cal.params_title'))}</div>
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th>${escapeHtml(t('cal.col_param'))}</th>
              <th>${escapeHtml(t('cal.col_before'))}</th>
              <th>${escapeHtml(t('cal.col_after'))}</th>
              <th>${escapeHtml(t('cal.col_delta'))}</th>
              <th>${escapeHtml(t('cal.col_unit'))}</th>
            </tr>
          </thead>
          <tbody>
            ${params
              .map((p) => {
                const bef = Number(p.before);
                const aft = Number(p.after);
                const deltaPct = Math.abs(bef) > 1e-9 ? ((aft - bef) / Math.abs(bef)) * 100 : 0;
                const digs = Math.abs(bef) < 0.01 ? 5 : Math.abs(bef) < 2 ? 3 : 2;
                return `
                  <tr>
                    <td>
                      <div style="font-weight:600">${escapeHtml(pick(p, 'label') || p.key)}</div>
                      <div class="mono" style="font-size:10px;color:var(--text-muted)">${escapeHtml(p.key)}</div>
                    </td>
                    <td class="mono">${fmt(bef, digs)}</td>
                    <td class="mono" style="font-weight:700;color:var(--emerald)">${fmt(aft, digs)}</td>
                    <td class="mono" style="color:${Math.abs(deltaPct) > 10 ? 'var(--amber)' : 'var(--cyan)'}">${deltaPct >= 0 ? '+' : ''}${fmt(deltaPct, 1)}%</td>
                    <td class="mono" style="color:var(--text-secondary)">${escapeHtml(p.unit || '-')}</td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>

      <!-- Action Footer: Apply Live & Export YAML -->
      <div class="cal-action-footer">
        <span class="mono" style="font-size:11px;color:var(--text-secondary)">Dataset: ${escapeHtml(r.dataset_name || '')}</span>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button id="btn-cal-apply" class="btn btn-emerald">${escapeHtml(t('cal.apply_btn'))}</button>
          <a id="lnk-cal-yaml" class="btn btn-primary" href="${this.client.getCalibratedYamlUrl()}" download="factory_profile_calibrated.yaml">${escapeHtml(t('cal.export_yaml_btn'))}</a>
        </div>
      </div>
    `;

    area.querySelector('#btn-cal-apply')?.addEventListener('click', async () => {
      try {
        await this.client.applyCalibration(r.fitted_params || {}, r.dataset_name || 'Calibrated Profile');
        this.showToast(t('cal.apply_done_toast'), 'success');
      } catch (err) {
        this.showToast(err.message, 'error');
      }
    });

    requestAnimationFrame(() => this._drawValidationCharts());
  }

  _drawValidationCharts() {
    if (!this.calResult?.series) return;
    const s = this.calResult.series;
    this._drawLineScatterCanvas('#cal-canvas-exh', {
      xs: s.minutes || [],
      measured: s.measured_exhaust_c || [],
      before: s.pred_exhaust_before_c || [],
      after: s.pred_exhaust_after_c || [],
      unit: '°C',
      digits: 1,
      isDiamond: false,
    });
    this._drawLineScatterCanvas('#cal-canvas-moist', {
      xs: s.minutes || [],
      scatterXs: s.qc_minutes || [],
      measured: s.measured_qc_moisture_pct || [],
      before: s.pred_moisture_before_pct || [],
      after: s.pred_moisture_after_pct || [],
      unit: '%',
      digits: 2,
      isDiamond: true,
    });
  }

  _drawLineScatterCanvas(selector, cfg) {
    const canvas = this.container.querySelector(selector);
    if (!canvas || !canvas.parentElement) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dpr = window.devicePixelRatio || 1;
    const W = rect.width;
    const H = rect.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isClassic = document.documentElement.getAttribute('data-theme') === 'classic';
    ctx.fillStyle = isClassic ? '#ffffff' : '#0b1119';
    ctx.fillRect(0, 0, W, H);

    const padL = 46;
    const padR = 14;
    const padT = 14;
    const padB = 26;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const allY = [...(cfg.measured || []), ...(cfg.before || []), ...(cfg.after || [])].filter((v) => Number.isFinite(Number(v)));
    if (!allY.length || !(cfg.xs || []).length) return;
    let yMin = Math.min(...allY);
    let yMax = Math.max(...allY);
    const yPad = Math.max(0.2, (yMax - yMin) * 0.15);
    yMin -= yPad;
    yMax += yPad;

    const xMin = Math.min(...cfg.xs);
    const xMax = Math.max(xMin + 1, Math.max(...cfg.xs));
    const mapX = (x) => padL + ((x - xMin) / (xMax - xMin)) * plotW;
    const mapY = (y) => padT + plotH - ((y - yMin) / (yMax - yMin)) * plotH;

    // Grid
    ctx.strokeStyle = isClassic ? '#e2e8f0' : '#1b2838';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = padT + (plotH * i) / 4;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(padL + plotW, y);
      ctx.stroke();
    }
    ctx.strokeStyle = isClassic ? '#b6c2cf' : '#27384d';
    ctx.strokeRect(padL, padT, plotW, plotH);

    // Axis ticks
    ctx.font = '10px ui-monospace, SFMono-Regular, Consolas, monospace';
    ctx.fillStyle = isClassic ? '#334e68' : '#8da2bc';
    ctx.textAlign = 'right';
    for (let i = 0; i <= 4; i++) {
      const val = yMax - ((yMax - yMin) * i) / 4;
      ctx.fillText(fmt(val, cfg.digits), padL - 5, padT + (plotH * i) / 4 + 3);
    }
    ctx.textAlign = 'center';
    for (let i = 0; i <= 4; i++) {
      const xv = xMin + ((xMax - xMin) * i) / 4;
      ctx.fillText(`${Math.round(xv)}m`, padL + (plotW * i) / 4, H - 8);
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(padL, padT, plotW, plotH);
    ctx.clip();

    // Generic Model (Before): amber dashed
    const sXs = cfg.scatterXs || cfg.xs;
    const drawCurve = (ys, color, dashed, width) => {
      if (!ys?.length) return;
      const curveXs =
        cfg.scatterXs && ys.length === cfg.scatterXs.length && ys.length !== cfg.xs.length
          ? cfg.scatterXs
          : cfg.xs;
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dashed ? [5, 4] : []);
      ctx.beginPath();
      for (let i = 0; i < Math.min(curveXs.length, ys.length); i++) {
        const x = mapX(curveXs[i]);
        const y = mapY(ys[i]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    };

    drawCurve(cfg.before, isClassic ? '#d97706' : '#f59e0b', true, 1.8);
    drawCurve(cfg.after, isClassic ? '#047857' : '#10b981', false, 2.2);

    // Measured dots or Lab QC diamonds
    const stride = cfg.isDiamond ? 1 : Math.max(1, Math.floor(sXs.length / 45));
    ctx.fillStyle = cfg.isDiamond ? '#ef4444' : isClassic ? '#0284c7' : '#38bdf8';
    for (let i = 0; i < Math.min(sXs.length, cfg.measured.length); i += stride) {
      const px = mapX(sXs[i]);
      const py = mapY(cfg.measured[i]);
      if (cfg.isDiamond) {
        ctx.beginPath();
        ctx.moveTo(px, py - 4.5);
        ctx.lineTo(px + 4.5, py);
        ctx.lineTo(px, py + 4.5);
        ctx.lineTo(px - 4.5, py);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(px, py, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  _renderOpcuaTable() {
    const wrap = this.container.querySelector('#cal-opcua-table-wrap');
    if (!wrap) return;
    if (!this.opcuaTags.length) {
      wrap.innerHTML = `<div class="empty-state">—</div>`;
      return;
    }
    wrap.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>${escapeHtml(t('cal.col_node'))}</th>
            <th>${escapeHtml(t('cal.col_isa'))}</th>
            <th>${escapeHtml(t('cal.col_field'))}</th>
            <th>${escapeHtml(t('cal.col_unit'))}</th>
            <th>${escapeHtml(t('cal.col_dir'))}</th>
          </tr>
        </thead>
        <tbody>
          ${this.opcuaTags
            .map(
              (tag) => `
              <tr>
                <td class="mono" style="color:var(--cyan)">${escapeHtml(tag.opcua_node)}</td>
                <td class="mono" style="font-weight:700">${escapeHtml(tag.isa_tag)}</td>
                <td class="mono">${escapeHtml(tag.sim_field)}</td>
                <td class="mono" style="color:var(--text-secondary)">${escapeHtml(tag.unit || '-')}</td>
                <td><span class="status-pill normal">${escapeHtml(t('cal.dir_readonly'))}</span></td>
              </tr>
            `
            )
            .join('')}
        </tbody>
      </table>
    `;
  }

  async _executeSuggestedAction(action) {
    if (!action || !action.type) return;
    try {
      if (action.type === 'setpoints') {
        await this.client.setSetpoints(action.payload || {});
      } else if (action.type === 'mode') {
        await this.client.setControlMode(action.payload?.mode || action.payload);
      } else if (action.type === 'nozzle') {
        await this.client.setNozzleConfig(action.payload?.nozzle_config || action.payload);
      } else if (action.type === 'pulse_boost') {
        await this.client.setBagfilterPulseBoost(Boolean(action.payload?.enabled ?? true));
      } else if (action.type === 'sequence') {
        await this.client.startSequence(action.payload?.sequence || action.payload);
      }
      this.showToast(t('cal.action_executed', { label: pick(action, 'label') || action.type }), 'success');
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  _txt(id, val) {
    const el = this.container.querySelector(`#${id}`);
    if (el) el.textContent = val;
  }

  update(state) {
    if (!state) return;
    this.lastState = state;
    const cop = state.copilot;
    if (!cop) return;

    // Top Stage 2 Banner
    const isCal = Boolean(cop.calibrated);
    const banner = this.container.querySelector('#cal-stage2-banner');
    const stPill = this.container.querySelector('#cal-model-status-pill');
    if (banner) banner.classList.toggle('calibrated', isCal);
    if (stPill) {
      stPill.textContent = isCal
        ? t('cal.model_calibrated', { name: cop.calibrated_dataset_name || 'Plant Profile' })
        : t('cal.model_generic');
      stPill.className = isCal ? 'status-pill normal' : 'badge badge-training';
    }
    const opc = cop.opcua_connector || {};
    this._txt('cal-opcua-pill', `OPC UA: ${opc.access_mode || 'READ_ONLY'} · ${opc.mapped_tags_count ?? 18} Tags`);

    // Panel 1A: Soft Sensor & Ontario Optimization
    const ss = cop.soft_sensor || {};
    const opt = cop.optimization || {};
    this._txt('cop-ss-moist', fmt(ss.moisture_pct, 2));
    const uncEl = this.container.querySelector('#cop-ss-unc');
    if (uncEl) {
      uncEl.textContent = `±${fmt(ss.moisture_uncertainty_pct, 2)} %`;
      uncEl.classList.toggle('tight', Number(ss.moisture_uncertainty_pct || 0.14) <= 0.08);
    }
    this._txt('cop-lab-val', `${fmt(ss.last_lab_qc_moisture_pct, 2)} %`);
    this._txt('cop-lab-age', t('cal.lab_ago', { m: fmt(ss.lab_qc_age_min ?? 28, 0) }));
    this._txt('cop-out-est', `${fmt(ss.outlet_temp_est_c, 1)} °C`);

    this._txt('cop-opt-tgt', `${fmt(opt.target_moisture_opt_pct ?? 3.1, 2)} %`);
    this._txt('cop-opt-steam', `${fmt(opt.est_steam_saving_pct ?? 0, 1)} %`);
    this._txt('cop-opt-cad', `CA$${fmtInt(opt.est_annual_savings_cad ?? 0)} / yr`);

    // Panel 1B: 4 Predictive Risk Gauges
    const risks = cop.risks || {};
    ['nozzle_fouling_pct', 'wall_wetting_pct', 'bagfilter_plugging_pct', 'energy_overdrying_pct'].forEach((k) => {
      const v = Math.max(0, Math.min(100, Number(risks[k] ?? 0)));
      const cls = v >= 65 ? 'critical' : v >= 30 ? 'warning' : 'normal';
      const valEl = this.container.querySelector(`#cop-risk-val-${k}`);
      const barEl = this.container.querySelector(`#cop-risk-bar-${k}`);
      if (valEl) {
        valEl.textContent = `${fmt(v, 0)}%`;
        valEl.style.color = cls === 'critical' ? 'var(--crimson)' : cls === 'warning' ? 'var(--amber)' : 'var(--emerald)';
      }
      if (barEl) {
        barEl.style.width = `${v}%`;
        barEl.className = `risk-bar-fill ${cls === 'normal' ? '' : cls}`;
      }
    });

    // Panel 1C: Live Prioritized Advisories (only rebuild DOM if signature changed)
    const advs = cop.advisories || [];
    this._txt('cop-adv-count', `${advs.length}`);
    const sig = advs.map((a) => `${a.id}:${a.severity}:${pick(a, 'title')}:${Boolean(a.suggested_action)}`).join('|');
    if (sig !== this.lastAdvSig) {
      this.lastAdvSig = sig;
      const listEl = this.container.querySelector('#cop-advisory-list');
      if (listEl) {
        listEl.innerHTML = advs
          .map((a, idx) => {
            const sev = String(a.severity || 'INFO').toUpperCase();
            const pillCls = sev === 'CRITICAL' ? 'critical' : sev === 'WARNING' ? 'warning' : sev === 'OPTIMIZE' ? 'normal' : 'info';
            const act = a.suggested_action;
            return `
              <div class="advisory-card ${sev}">
                <div class="advisory-head">
                  <span class="advisory-title">${escapeHtml(pick(a, 'title'))}</span>
                  <span class="status-pill ${pillCls}">${escapeHtml(sev)}</span>
                </div>
                <div class="advisory-detail">${escapeHtml(pick(a, 'detail'))}</div>
                <div class="advisory-impact">${escapeHtml(pick(a, 'impact'))}</div>
                ${
                  act
                    ? `
                  <div class="advisory-action-row">
                    <button class="btn btn-sm btn-primary" data-cop-act-idx="${idx}">
                      ${escapeHtml(pick(act, 'label') || t('cal.sim_action_btn'))}
                    </button>
                    <span class="advisory-readonly-cap">${escapeHtml(t('cal.readonly_note'))}</span>
                  </div>
                `
                    : ''
                }
              </div>
            `;
          })
          .join('');

        listEl.querySelectorAll('[data-cop-act-idx]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.getAttribute('data-cop-act-idx'));
            const item = advs[idx];
            if (item?.suggested_action) {
              this._executeSuggestedAction(item.suggested_action);
            }
          });
        });
      }
    }
  }
}
