/**
 * Page 03: SOP Sequence & Process Control (顺控与工艺控制)
 * - Top SOP Sequence Control Matrix (Presets, Dual-Train Route Selection, 14 Sequence Cards with INTLOCK/FREE/RUN/END)
 * - Global Mode Switch (MANUAL vs AUTO PI) & HPP Trip Reset
 * - Auxiliary Protection Controls (Auto-Nozzle 240 bar, Bag Filter Pulse Boost, 3 Hammer Groups, 3-Line Fines Divert)
 * - Complete SP vs PV Faceplates across Feed/HPP, Main Air/Chamber Vacuum, SFB, 4-Zone VFB, and Bag Filter Pulse-Jet.
 */

import { t, pick, fmt, fmtInt, escapeHtml } from '../i18n.js';

const SEQ_GROUPS = {
  startup: [
    'AIR_INTAKE_HEAT_ON',
    'AIR_ON',
    'HEAT_ON',
    'TRANSPORT_ON',
    'WATER_ON',
    'PRODUCT_ON',
  ],
  online: ['FEED_SHIFT_INITIAL', 'FEED_SHIFT_ON', 'SWAP_HPP'],
  shutdown: ['PRODUCT_OFF', 'WATER_OFF', 'TRANSPORT_OFF', 'HEAT_OFF', 'AIR_OFF'],
};

const SOP_STARTUP_STEPS = [
  { id: 'AIR_INTAKE_HEAT_ON', labelKey: 'sop.s1' },
  { id: 'AIR_ON', labelKey: 'sop.s2' },
  { id: 'HEAT_ON', labelKey: 'sop.s3' },
  { id: 'TRANSPORT_ON', labelKey: 'sop.s4' },
  { id: 'WATER_ON', labelKey: 'sop.s5' },
  { id: 'PRODUCT_ON', labelKey: 'sop.s6' },
];

const FACEPLATE_DEFS = [
  // Group 1: Feed & HPP
  { key: 'feed_flow_kgh', pvKey: 'feed_flow_kgh', group: 'feed', tag: 'FIC-201', unit: 'kg/h', step: 50, digits: 0, fallbackMin: 1500, fallbackMax: 4200, autoLocked: true },
  { key: 'exhaust_temp_sp_c', pvKey: 'exhaust_temp_c', group: 'feed', tag: 'TIC-301', unit: '°C', step: 0.5, digits: 1, fallbackMin: 76, fallbackMax: 96, autoHighlight: true },
  { key: 'feed_temp_c', pvKey: 'feed_temp_c', group: 'feed', tag: 'TIC-202', unit: '°C', step: 1.0, digits: 1, fallbackMin: 45, fallbackMax: 80 },
  // Group 2: Main Air & Chamber Vacuum
  { key: 'main_air_temp_c', pvKey: 'main_air_temp_c', group: 'main', tag: 'TIC-103', unit: '°C', step: 1.0, digits: 1, fallbackMin: 155, fallbackMax: 215 },
  { key: 'main_air_flow_kgh', pvKey: 'main_air_flow_kgh', group: 'main', tag: 'FIC-101', unit: 'kg/h', step: 500, digits: 0, fallbackMin: 28000, fallbackMax: 45000 },
  { key: 'chamber_pressure_sp_mbar', pvKey: 'chamber_pressure_mbar', group: 'main', tag: 'PIC-301', unit: 'mbar', step: 0.1, digits: 2, fallbackMin: -2.5, fallbackMax: -0.5 },
  // Group 3: SFB
  { key: 'sfb_air_temp_c', pvKey: 'sfb_air_temp_c', group: 'sfb', tag: 'TIC-302', unit: '°C', step: 1.0, digits: 1, fallbackMin: 70, fallbackMax: 120 },
  { key: 'sfb_air_flow_kgh', pvKey: 'sfb_air_flow_kgh', group: 'sfb', tag: 'FIC-302', unit: 'kg/h', step: 200, digits: 0, fallbackMin: 3500, fallbackMax: 7500 },
  // Group 4: 4-Zone VFB
  { key: 'vfb_air_flow_total_kgh', pvKey: 'vfb_air_flow_total_kgh', group: 'vfb', tag: 'FIC-401', unit: 'kg/h', step: 500, digits: 0, fallbackMin: 5000, fallbackMax: 16500 },
  { key: 'vfb_z1_temp_c', pvKey: 'vfb_z1_temp_c', group: 'vfb', tag: 'TIC-401 (A+B)', unit: '°C', step: 1.0, digits: 1, fallbackMin: 55, fallbackMax: 100 },
  { key: 'vfb_z2_temp_c', pvKey: 'vfb_z2_temp_c', group: 'vfb', tag: 'TIC-402 (C)', unit: '°C', step: 1.0, digits: 1, fallbackMin: 40, fallbackMax: 80 },
  { key: 'vfb_z3_temp_c', pvKey: 'vfb_z3_temp_c', group: 'vfb', tag: 'TIC-403 (D)', unit: '°C', step: 1.0, digits: 1, fallbackMin: 15, fallbackMax: 32 },
  // Group 5: Bag Filter Pulse-Jet
  { key: 'bagfilter_pulse_air_sp_bar', pvKey: 'bagfilter_pulse_air_bar', group: 'recovery', tag: 'PIC-503', unit: 'bar', step: 0.2, digits: 2, fallbackMin: 3.0, fallbackMax: 6.5 },
];

export class ControlPage {
  constructor(container, { client, showToast }) {
    this.container = container;
    this.client = client;
    this.showToast = showToast;
    this.config = null;
    this.lastState = null;
    this.dirtyInputs = new Set();
    this.rendered = false;
  }

  init(config) {
    this.config = config;
    this.renderShell();
    this.rendered = true;
    if (this.lastState) this.update(this.lastState);
  }

  _getLimits(def) {
    const lim = this.config?.factory_profile?.operating_limits?.[def.key];
    return {
      min: lim?.min ?? def.fallbackMin,
      max: lim?.max ?? def.fallbackMax,
      unit: lim?.unit ?? def.unit,
    };
  }

  _renderSeqCards(ids) {
    return ids
      .map(
        (seqId) => `
        <div class="seq-card" id="seq-card-${seqId}">
          <div class="seq-card-row">
            <span class="seq-card-name">${escapeHtml(t(`seq.${seqId}`))}</span>
            <div style="display:flex;align-items:center;gap:6px">
              <span class="seq-pill FREE" id="seq-pill-${seqId}">FREE</span>
              <button class="btn btn-sm btn-primary seq-start-btn" data-seq-start="${seqId}">${t('common.start')}</button>
            </div>
          </div>
          <div class="seq-card-reason hidden" id="seq-reason-${seqId}"></div>
        </div>
      `
      )
      .join('');
  }

  renderShell() {
    const nozzleConfigs = this.config?.factory_profile?.nozzle_configs || {};
    const nozzleKeys = ['4x_std', '5x_std', '6x_std', '7x_std', '8x_std', '6x_large'].filter((k) => nozzleConfigs[k]);

    const renderGroupFaceplates = (group) =>
      FACEPLATE_DEFS.filter((d) => d.group === group)
        .map((def) => {
          const lim = this._getLimits(def);
          return `
            <div class="faceplate" data-fp="${def.key}" id="fp-${def.key}">
              <div class="fp-head">
                <div>
                  <div class="fp-title" data-i18n="param.${def.key}">${t(`param.${def.key}`)}</div>
                  <div class="fp-tag mono">${def.tag} · ${lim.min}–${lim.max} ${lim.unit}</div>
                </div>
                <span class="status-pill muted hidden" id="fp-badge-${def.key}"></span>
              </div>

              <div class="fp-pv-row">
                <span class="fp-pv-label">PV</span>
                <div class="mono">
                  <span class="fp-pv-val" id="fp-pv-${def.key}">—</span>
                  <span class="kpi-unit">${lim.unit}</span>
                </div>
              </div>

              <div class="fp-bar-wrap">
                <div class="fp-bar-fill" id="fp-bar-${def.key}" style="width:50%"></div>
                <div class="fp-sp-marker" id="fp-spmark-${def.key}" style="left:50%" title="Setpoint"></div>
              </div>
              <div class="fp-limits-row mono">
                <span>${lim.min}</span>
                <span id="fp-spcur-${def.key}" style="color:var(--cyan)">SP: —</span>
                <span>${lim.max}</span>
              </div>

              <input type="range" class="fp-slider" id="fp-slider-${def.key}"
                     min="${lim.min}" max="${lim.max}" step="${def.step}" value="${lim.min}" />

              <div class="fp-sp-controls">
                <span class="fp-sp-label mono">SP</span>
                <button class="btn btn-sm fp-step-btn" data-step-key="${def.key}" data-dir="-1">−</button>
                <input type="number" class="fp-sp-input" id="fp-input-${def.key}"
                       min="${lim.min}" max="${lim.max}" step="${def.step}" />
                <button class="btn btn-sm fp-step-btn" data-step-key="${def.key}" data-dir="1">+</button>
                <button class="btn btn-sm btn-primary fp-apply-btn" data-apply-key="${def.key}" data-i18n="common.apply">${t('common.apply')}</button>
              </div>
            </div>
          `;
        })
        .join('');

    this.container.innerHTML = `
      <!-- HPP Trip Alert Banner (visible only when tripped) -->
      <div id="ctrl-hpp-trip-banner" class="hpp-trip-banner hidden">
        <div>
          <strong>⚠ TRIP:</strong>
          <span data-i18n="ctrl.hpp_trip_msg">${t('ctrl.hpp_trip_msg')}</span>
        </div>
        <button id="btn-hpp-reset" class="btn btn-danger" data-i18n="ctrl.hpp_reset_btn">${t('ctrl.hpp_reset_btn')}</button>
      </div>

      <!-- ===================== V0.4.1 VISUAL SOP BUTTON STARTUP STEPPER ===================== -->
      <div class="sop-stepper-bar control-mode" id="ctrl-sop-stepper">
        <div class="sop-stepper-head">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <span style="font-size:12.5px;font-weight:700;color:var(--text-primary)" data-i18n="sop.bar_title">${t('sop.bar_title')}</span>
            <span class="status-pill normal" id="ctrl-sop-phase-pill">${t('sop.prod_ready')}</span>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <button id="ctrl-btn-cold-start" class="btn btn-sm btn-amber" data-i18n="sop.cold_btn">${t('sop.cold_btn')}</button>
            <button id="ctrl-btn-hot-prod" class="btn btn-sm btn-emerald" data-i18n="sop.hot_btn">${t('sop.hot_btn')}</button>
          </div>
        </div>
        <div class="sop-stepper-track">
          ${SOP_STARTUP_STEPS.map(
            (st) => `
            <button class="sop-step-btn st-END" data-seq-start="${st.id}" id="ctrl-sop-btn-${st.id}">
              <div class="sop-step-title" data-i18n="${st.labelKey}">${t(st.labelKey)}</div>
              <div class="sop-step-meta">
                <span id="ctrl-sop-st-${st.id}">✓ END</span>
              </div>
              <div class="sop-step-reason hidden" id="ctrl-sop-rsn-${st.id}"></div>
            </button>
          `
          ).join('')}
        </div>
      </div>

      <!-- ===================== TOP SOP SEQUENCE CONTROL MATRIX ===================== -->
      <div class="seq-matrix-panel">
        <div class="seq-top-bar">
          <div class="panel-title">
            <span data-i18n="seq.matrix_title">${t('seq.matrix_title')}</span>
            <span id="seq-phase-pill" class="status-pill normal">PRODUCTION</span>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button id="btn-preset-hot" class="btn btn-sm btn-emerald" data-preset="HOT_PRODUCTION">${t('seq.preset_hot')}</button>
            <button id="btn-preset-cold" class="btn btn-sm btn-amber" data-preset="COLD_STANDBY">${t('seq.preset_cold')}</button>
          </div>
        </div>

        <!-- Dual-Train Route Selection Bar -->
        <div class="seq-route-bar">
          <span style="font-weight:650;font-size:11.5px;color:var(--text-secondary)">${t('seq.route_select')}:</span>
          <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">
            <div class="route-group">
              <span>${t('seq.use_eva')}</span>
              <div class="route-toggle-group">
                <button class="route-btn" data-route-key="use_eva" data-route-val="1">EVA 1</button>
                <button class="route-btn" data-route-key="use_eva" data-route-val="2">EVA 2</button>
              </div>
            </div>
            <div class="route-group">
              <span>${t('seq.use_tank')}</span>
              <div class="route-toggle-group">
                <button class="route-btn" data-route-key="use_tank" data-route-val="1">TK-201</button>
                <button class="route-btn" data-route-key="use_tank" data-route-val="2">TK-202</button>
              </div>
            </div>
            <div class="route-group">
              <span>${t('seq.use_line')}</span>
              <div class="route-toggle-group">
                <button class="route-btn" data-route-key="use_line" data-route-val="1">Line 1</button>
                <button class="route-btn" data-route-key="use_line" data-route-val="2">Line 2</button>
              </div>
            </div>
            <div class="route-group">
              <span>${t('seq.use_hpp')}</span>
              <div class="route-toggle-group">
                <button class="route-btn" data-route-key="use_hpp" data-route-val="1">HPP-1</button>
                <button class="route-btn" data-route-key="use_hpp" data-route-val="2">HPP-2</button>
              </div>
            </div>
          </div>
        </div>

        <!-- Active Sequence Progress Banner -->
        <div id="seq-active-banner" class="seq-active-banner hidden">
          <div style="display:flex;align-items:center;gap:10px">
            <span class="seq-pill RUN">${t('seq.active_running')}</span>
            <strong id="seq-active-name" class="mono">—</strong>
            <span id="seq-active-step" style="font-size:12px;color:var(--text-secondary)">—</span>
          </div>
          <div style="display:flex;align-items:center;gap:8px">
            <div class="seq-progress-track">
              <div class="seq-progress-fill" id="seq-active-bar" style="width:0%"></div>
            </div>
            <span class="mono" style="font-size:12px;font-weight:700;color:var(--cyan)" id="seq-active-pct">0%</span>
          </div>
        </div>

        <!-- 3-Column Sequence Cards -->
        <div class="seq-columns">
          <div>
            <div class="seq-col-title">${t('seq.grp_startup')}</div>
            <div class="seq-list">${this._renderSeqCards(SEQ_GROUPS.startup)}</div>
          </div>
          <div>
            <div class="seq-col-title">${t('seq.grp_online')}</div>
            <div class="seq-list">${this._renderSeqCards(SEQ_GROUPS.online)}</div>
          </div>
          <div>
            <div class="seq-col-title">${t('seq.grp_shutdown')}</div>
            <div class="seq-list">${this._renderSeqCards(SEQ_GROUPS.shutdown)}</div>
          </div>
        </div>
      </div>

      <!-- ===================== GLOBAL CONTROL MODE BAR ===================== -->
      <div class="control-mode-bar">
        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
          <span style="font-weight:650;color:var(--text-secondary)" data-i18n="ctrl.mode_label">${t('ctrl.mode_label')}</span>
          <div class="segmented-control">
            <button id="btn-mode-manual" class="seg-btn active" data-mode="MANUAL" data-i18n="ctrl.mode_manual">${t('ctrl.mode_manual')}</button>
            <button id="btn-mode-auto" class="seg-btn" data-mode="AUTO" data-i18n="ctrl.mode_auto">${t('ctrl.mode_auto')}</button>
          </div>
        </div>
        <div class="pi-telemetry mono">
          <span><span data-i18n="ctrl.pi_cmd">${t('ctrl.pi_cmd')}</span>: <strong id="ctrl-pi-cmd">3000 kg/h</strong></span>
          <span><span data-i18n="ctrl.pi_err">${t('ctrl.pi_err')}</span>: <strong id="ctrl-pi-err">0.0 °C</strong></span>
        </div>
      </div>

      <!-- ===================== AUXILIARY & PROTECTION CONTROLS ===================== -->
      <div class="aux-control-grid">
        <!-- Auto-Nozzle & Bag Filter Boost -->
        <div class="aux-card">
          <div class="aux-card-title">${t('ctrl.aux_title')}</div>
          <div class="aux-toggle-row">
            <span>${t('ctrl.auto_nozzle_lbl')}</span>
            <button id="btn-auto-nozzle" class="btn btn-sm btn-ghost">OFF</button>
          </div>
          <div class="aux-toggle-row">
            <span>${t('ctrl.bf_boost_lbl')}</span>
            <button id="btn-bf-boost" class="btn btn-sm btn-ghost">OFF</button>
          </div>
        </div>

        <!-- 3 Pneumatic Hammer Groups -->
        <div class="aux-card">
          <div class="aux-card-title">${t('ctrl.hammers_lbl')}</div>
          <div class="aux-toggle-row">
            <span>${t('ctrl.hm_chamber')}</span>
            <div style="display:flex;align-items:center;gap:6px">
              <span class="status-pill warning hidden" id="hm-pulse-chamber_cones">${t('common.pulsing')}</span>
              <button class="btn btn-sm btn-emerald" data-hammer="chamber_cones" id="btn-hm-chamber_cones">ON</button>
            </div>
          </div>
          <div class="aux-toggle-row">
            <span>${t('ctrl.hm_cyclones')}</span>
            <div style="display:flex;align-items:center;gap:6px">
              <span class="status-pill warning hidden" id="hm-pulse-cyclones">${t('common.pulsing')}</span>
              <button class="btn btn-sm btn-emerald" data-hammer="cyclones" id="btn-hm-cyclones">ON</button>
            </div>
          </div>
          <div class="aux-toggle-row">
            <span>${t('ctrl.hm_bagfilter')}</span>
            <div style="display:flex;align-items:center;gap:6px">
              <span class="status-pill warning hidden" id="hm-pulse-bag_filter">${t('common.pulsing')}</span>
              <button class="btn btn-sm btn-emerald" data-hammer="bag_filter" id="btn-hm-bag_filter">ON</button>
            </div>
          </div>
        </div>

        <!-- 3-Line Fines Return Divert -->
        <div class="aux-card">
          <div class="aux-card-title">${t('ctrl.fines_divert_lbl')}</div>
          ${[
            { key: 'line_a', lbl: t('ctrl.fines_line_a') },
            { key: 'line_b', lbl: t('ctrl.fines_line_b') },
            { key: 'line_c', lbl: t('ctrl.fines_line_c') },
          ]
            .map(
              (ln) => `
            <div class="fines-divert-row">
              <span style="color:var(--text-secondary)">${ln.lbl}</span>
              <div class="route-toggle-group">
                <button class="route-btn" data-fines-line="${ln.key}" data-fines-target="CHAMBER_TOP">${t('ctrl.fines_top')}</button>
                <button class="route-btn" data-fines-line="${ln.key}" data-fines-target="CHAMBER_MID">${t('ctrl.fines_mid')}</button>
                <button class="route-btn" data-fines-line="${ln.key}" data-fines-target="VFB">${t('ctrl.fines_vfb')}</button>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>

      <!-- ===================== SUBSYSTEM 1: FEED, HPP & ATOMIZATION ===================== -->
      <div class="subsystem-section">
        <div class="section-heading">
          <h3 data-i18n="ctrl.grp_feed">${t('ctrl.grp_feed')}</h3>
        </div>
        <div class="faceplate-grid">
          ${renderGroupFaceplates('feed')}

          <!-- Upstream Feed TS% & Inline Density Monitor Card -->
          <div class="faceplate" id="fp-feed_ts_monitor">
            <div class="fp-head">
              <div>
                <div class="fp-title" data-i18n="param.feed_ts_pct">${t('param.feed_ts_pct')}</div>
                <div class="fp-tag mono">AI-232 · 40–55 % · DT Density</div>
              </div>
              <span class="status-pill muted" data-i18n="ctrl.upstream_only">${t('ctrl.upstream_only')}</span>
            </div>
            <div class="fp-pv-row">
              <span class="fp-pv-label">PV</span>
              <div class="mono">
                <span class="fp-pv-val" id="ctrl-feed-ts-pv">48.0</span>
                <span class="kpi-unit">%</span>
              </div>
            </div>
            <div class="fp-bar-wrap">
              <div class="fp-bar-fill" id="ctrl-feed-ts-bar" style="width:53%"></div>
            </div>
            <div class="fp-limits-row mono">
              <span>40.0%</span>
              <span>Nom 48.0%</span>
              <span>55.0%</span>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--text-secondary);padding-top:4px;border-top:1px solid #1e2d40">
              <span>${t('param.feed_density_kg_m3')}: <strong class="mono" id="ctrl-density-pv">1191 kg/m³</strong></span>
              <span>Tank: <strong class="mono" id="ctrl-tank-lvl">60.0%</strong></span>
            </div>
          </div>

          <!-- HPP Pressure & Lube Oil Monitor Card -->
          <div class="faceplate" id="fp-hpp-monitor">
            <div class="fp-head">
              <div>
                <div class="fp-title" data-i18n="param.hpp_pressure_bar">${t('param.hpp_pressure_bar')}</div>
                <div class="fp-tag mono">PI-242 · HI 220 / HIHI 240 / TRIP 320 bar</div>
              </div>
              <span class="status-pill normal" id="ctrl-hpp-status">RUNNING</span>
            </div>
            <div class="fp-pv-row">
              <span class="fp-pv-label">PV</span>
              <div class="mono">
                <span class="fp-pv-val" id="ctrl-hpp-pv">180.0</span>
                <span class="kpi-unit">bar</span>
              </div>
            </div>
            <div class="fp-bar-wrap">
              <div class="fp-bar-fill" id="ctrl-hpp-bar" style="width:56%"></div>
              <div class="fp-sp-marker" style="left:68.75%;background:var(--amber)" title="HI 220 bar"></div>
              <div class="fp-sp-marker" style="left:75%;background:var(--crimson)" title="HIHI 240 bar"></div>
            </div>
            <div class="fp-limits-row mono">
              <span>0</span><span>120</span><span>220</span><span>320 bar</span>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--text-secondary);padding-top:4px;border-top:1px solid #1e2d40">
              <span>Lube: <strong class="mono" id="ctrl-lube-pv">3.50 bar</strong></span>
              <span>SMD: <strong class="mono" id="ctrl-smd-pv">65.0 µm</strong></span>
              <span>Idx: <strong class="mono" id="ctrl-atom-pv">100.0</strong></span>
            </div>
          </div>

          <!-- Nozzle Configuration Card (4x..8x_std, 6x_large) -->
          <div class="faceplate">
            <div class="fp-head">
              <div>
                <div class="fp-title" data-i18n="ctrl.nozzle_title">${t('ctrl.nozzle_title')}</div>
                <div class="fp-tag mono">NZ-L<span id="ctrl-active-line">2</span> · Active Lances: <span id="ctrl-active-nozzles">6</span></div>
              </div>
            </div>
            <div class="nozzle-grid" id="ctrl-nozzle-grid">
              ${nozzleKeys
                .map((k) => {
                  const nc = nozzleConfigs[k];
                  return `
                    <button class="nozzle-btn" data-nozzle="${k}">
                      <span class="nozzle-code">${k}</span>
                      <span class="nozzle-desc">${escapeHtml(pick(nc, 'label'))}</span>
                    </button>
                  `;
                })
                .join('')}
            </div>
          </div>
        </div>
      </div>

      <!-- ===================== SUBSYSTEM 2: MAIN AIR & CHAMBER VACUUM ===================== -->
      <div class="subsystem-section">
        <div class="section-heading">
          <h3 data-i18n="ctrl.grp_main">${t('ctrl.grp_main')}</h3>
        </div>
        <div class="faceplate-grid">
          ${renderGroupFaceplates('main')}
        </div>
      </div>

      <!-- ===================== SUBSYSTEM 3: STATIC FLUID BED ===================== -->
      <div class="subsystem-section">
        <div class="section-heading">
          <h3 data-i18n="ctrl.grp_sfb">${t('ctrl.grp_sfb')}</h3>
          <span class="panel-sub mono" id="ctrl-sfb-sub">Lower: 67.5°C · Upper: 62.5°C · ΔT: 5.0°C</span>
        </div>
        <div class="faceplate-grid">
          ${renderGroupFaceplates('sfb')}
        </div>
      </div>

      <!-- ===================== SUBSYSTEM 4: 4-ZONE VIBRATING FLUID BED ===================== -->
      <div class="subsystem-section">
        <div class="section-heading">
          <h3 data-i18n="ctrl.grp_vfb">${t('ctrl.grp_vfb')}</h3>
          <span class="panel-sub mono" id="ctrl-vfb-splits">A+B: 3500 · C: 3000 · D: 4500 kg/h</span>
        </div>
        <div class="faceplate-grid">
          ${renderGroupFaceplates('vfb')}
        </div>
      </div>

      <!-- ===================== SUBSYSTEM 5: BAG FILTER PULSE-JET & RECOVERY ===================== -->
      <div class="subsystem-section">
        <div class="section-heading">
          <h3 data-i18n="ctrl.grp_recovery">${t('ctrl.grp_recovery')}</h3>
        </div>
        <div class="faceplate-grid">
          ${renderGroupFaceplates('recovery')}

          <!-- Bag Filter ΔP & Bottom Temp Monitor -->
          <div class="faceplate" id="fp-bf-monitor">
            <div class="fp-head">
              <div>
                <div class="fp-title">${t('param.bagfilter_dp_mbar')}</div>
                <div class="fp-tag mono">PDT-502 · HI 2.00 / HIHI 3.20 mbar</div>
              </div>
              <span class="status-pill normal" id="ctrl-bf-status">NORMAL</span>
            </div>
            <div class="fp-pv-row">
              <span class="fp-pv-label">ΔP</span>
              <div class="mono">
                <span class="fp-pv-val" id="ctrl-bf-dp-pv">0.90</span>
                <span class="kpi-unit">mbar</span>
              </div>
            </div>
            <div class="fp-bar-wrap">
              <div class="fp-bar-fill" id="ctrl-bf-dp-bar" style="width:22%"></div>
              <div class="fp-sp-marker" style="left:50%;background:var(--amber)" title="HI 2.0 mbar"></div>
              <div class="fp-sp-marker" style="left:80%;background:var(--crimson)" title="HIHI 3.2 mbar"></div>
            </div>
            <div class="fp-limits-row mono">
              <span>0.0</span><span>2.0</span><span>3.2</span><span>4.0 mbar</span>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--text-secondary);padding-top:4px;border-top:1px solid #1e2d40">
              <span>TT-502B: <strong class="mono" id="ctrl-bf-bot-pv">52.0 °C</strong></span>
              <span>Out: <strong class="mono" id="ctrl-bf-out-pv">76.9°C / 13.8%</strong></span>
            </div>
          </div>
        </div>
      </div>
    `;

    this._bindEvents();
  }

  _bindEvents() {
    // Visual SOP Stepper Cold Startup (12°C) & Hot Production buttons
    this.container.querySelector('#ctrl-btn-cold-start')?.addEventListener('click', async () => {
      try {
        await this.client.applyPreset('COLD_STANDBY');
        await this.client.clockAction('play');
        this.showToast(t('sop.cold_btn'), 'info');
      } catch (err) {
        this.showToast(err.message, 'error');
      }
    });

    this.container.querySelector('#ctrl-btn-hot-prod')?.addEventListener('click', async () => {
      try {
        await this.client.applyPreset('HOT_PRODUCTION');
        this.showToast(t('sop.hot_btn'), 'success');
      } catch (err) {
        this.showToast(err.message, 'error');
      }
    });

    // Quick Presets (HOT_PRODUCTION / COLD_STANDBY)
    this.container.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const preset = btn.getAttribute('data-preset');
        try {
          await this.client.applyPreset(preset);
          this.showToast(preset === 'HOT_PRODUCTION' ? t('seq.preset_hot') : t('seq.preset_cold'), 'success');
        } catch (err) {
          this.showToast(err.message, 'error');
        }
      });
    });

    // Dual-Train Route Selection
    this.container.querySelectorAll('[data-route-key]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const key = btn.getAttribute('data-route-key');
        const val = Number(btn.getAttribute('data-route-val'));
        try {
          await this.client.selectRoute({ [key]: val });
          this.showToast(`${key} → ${val}`, 'success');
        } catch (err) {
          this.showToast(err.message, 'error');
        }
      });
    });

    // Sequence Start Buttons
    this.container.querySelectorAll('[data-seq-start]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const seqId = btn.getAttribute('data-seq-start');
        try {
          await this.client.startSequence(seqId);
          this.showToast(t('ft.seq_started', { seq: t(`seq.${seqId}`) }), 'success');
        } catch (err) {
          this.showToast(err.message, 'error');
        }
      });
    });

    // Mode toggle
    this.container.querySelectorAll('.seg-btn[data-mode]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const mode = btn.getAttribute('data-mode');
        try {
          await this.client.setControlMode(mode);
          this.showToast(`${t('ctrl.mode_label')} → ${mode}`, 'success');
        } catch (err) {
          this.showToast(err.message, 'error');
        }
      });
    });

    // HPP Reset
    this.container.querySelector('#btn-hpp-reset')?.addEventListener('click', async () => {
      try {
        await this.client.resetHpp();
        this.showToast(t('ctrl.hpp_reset_btn'), 'success');
      } catch (err) {
        this.showToast(err.message, 'error');
      }
    });

    // Auto-Nozzle Toggle
    this.container.querySelector('#btn-auto-nozzle')?.addEventListener('click', async () => {
      const cur = Boolean(
        this.lastState?.feed_train?.auto_nozzle_mode ?? this.lastState?.control?.setpoints?.auto_nozzle_mode
      );
      try {
        await this.client.setNozzleLance({ auto_nozzle_mode: !cur });
        this.showToast(`${t('ctrl.auto_nozzle_lbl')} → ${!cur ? t('common.on') : t('common.off')}`, 'success');
      } catch (err) {
        this.showToast(err.message, 'error');
      }
    });

    // Bag Filter Pulse Boost Toggle
    this.container.querySelector('#btn-bf-boost')?.addEventListener('click', async () => {
      const cur = Boolean(
        this.lastState?.recovery_train?.bag_filter?.pulse_boost_active ??
          this.lastState?.control?.setpoints?.bagfilter_pulse_boost
      );
      try {
        await this.client.setBagfilterPulseBoost(!cur);
        this.showToast(`${t('ctrl.bf_boost_lbl')} → ${!cur ? t('common.on') : t('common.off')}`, 'success');
      } catch (err) {
        this.showToast(err.message, 'error');
      }
    });

    // Hammer Group Toggles
    this.container.querySelectorAll('[data-hammer]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const group = btn.getAttribute('data-hammer');
        const cur = Boolean(this.lastState?.hammers?.[group]?.enabled ?? true);
        try {
          await this.client.setHammer(group, !cur);
          this.showToast(`${group} → ${!cur ? t('common.on') : t('common.off')}`, 'success');
        } catch (err) {
          this.showToast(err.message, 'error');
        }
      });
    });

    // 3-Line Fines Divert
    this.container.querySelectorAll('[data-fines-line]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const line = btn.getAttribute('data-fines-line');
        const target = btn.getAttribute('data-fines-target');
        try {
          await this.client.setFinesDivert(line, target);
          this.showToast(`${line.toUpperCase()} → ${target}`, 'success');
        } catch (err) {
          this.showToast(err.message, 'error');
        }
      });
    });

    // Nozzle Config selector
    this.container.querySelectorAll('.nozzle-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const cfg = btn.getAttribute('data-nozzle');
        try {
          await this.client.setNozzleConfig(cfg);
          this.showToast(`${t('ctrl.nozzle_title')} → ${cfg}`, 'success');
        } catch (err) {
          this.showToast(err.message, 'error');
        }
      });
    });

    // Faceplate inputs, sliders, steppers, and Apply buttons
    FACEPLATE_DEFS.forEach((def) => {
      const input = this.container.querySelector(`#fp-input-${def.key}`);
      const slider = this.container.querySelector(`#fp-slider-${def.key}`);
      if (!input || !slider) return;

      const markDirty = () => {
        this.dirtyInputs.add(def.key);
        this.container.querySelector(`#fp-${def.key}`)?.classList.add('dirty');
      };

      input.addEventListener('input', () => {
        slider.value = input.value;
        markDirty();
      });

      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          this._commitSetpoint(def.key, Number(input.value));
        }
      });

      slider.addEventListener('input', () => {
        input.value = slider.value;
        markDirty();
      });
    });

    this.container.querySelectorAll('[data-step-key]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-step-key');
        const dir = Number(btn.getAttribute('data-dir'));
        const def = FACEPLATE_DEFS.find((d) => d.key === key);
        if (!def) return;
        const lim = this._getLimits(def);
        const input = this.container.querySelector(`#fp-input-${key}`);
        const cur = Number(input.value || this.lastState?.control?.setpoints?.[key] || lim.min);
        const next = Math.max(lim.min, Math.min(lim.max, +(cur + dir * def.step).toFixed(2)));
        input.value = next;
        this._commitSetpoint(key, next);
      });
    });

    this.container.querySelectorAll('[data-apply-key]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-apply-key');
        const input = this.container.querySelector(`#fp-input-${key}`);
        if (!input) return;
        this._commitSetpoint(key, Number(input.value));
      });
    });
  }

  async _commitSetpoint(key, value) {
    if (Number.isNaN(value)) return;
    try {
      await this.client.setSetpoints({ [key]: value });
      this.dirtyInputs.delete(key);
      this.container.querySelector(`#fp-${key}`)?.classList.remove('dirty');
      this.showToast(`${t(`param.${key}`)} → ${value}`, 'success');
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  onLanguageChange() {
    if (this.rendered) {
      this.dirtyInputs.clear();
      this.renderShell();
      if (this.lastState) this.update(this.lastState);
    }
  }

  update(state) {
    if (!state) return;
    this.lastState = state;
    if (!this.rendered) return;

    const { pv = {}, control = {} } = state;
    const sp = control.setpoints || {};
    const isAuto = control.mode === 'AUTO';
    const alarmsCfg = this.config?.factory_profile?.alarms || {};
    const ps = state.plant_state || {};
    const seqs = state.sequences || {};
    const ft = state.feed_train || {};
    const rec = state.recovery_train || {};
    const hm = state.hammers || {};

    // 1. Sequence Matrix Header & Route Selection
    const phase = ps.phase || 'PRODUCTION';
    const phasePill = this.container.querySelector('#seq-phase-pill');
    if (phasePill) {
      phasePill.textContent = t(`phase.${phase}`) || phase;
      phasePill.className = `status-pill ${phase === 'PRODUCTION' ? 'normal' : phase === 'COLD_STANDBY' ? 'muted' : 'info'}`;
    }

    const sel = ps.selected || {
      use_tank: ft.active_tank ?? 2,
      use_eva: ft.active_eva ?? 1,
      use_line: ft.active_line ?? 2,
      use_hpp: ft.active_hpp ?? 2,
    };
    this.container.querySelectorAll('[data-route-key]').forEach((b) => {
      const k = b.getAttribute('data-route-key');
      const v = Number(b.getAttribute('data-route-val'));
      b.classList.toggle('active', Number(sel[k]) === v);
    });

    // Active sequence progress banner
    const activeSeq = seqs.active_sequence;
    const banner = this.container.querySelector('#seq-active-banner');
    if (banner) {
      banner.classList.toggle('hidden', !activeSeq);
      if (activeSeq) {
        this.container.querySelector('#seq-active-name').textContent = t(`seq.${activeSeq}`) || activeSeq;
        this.container.querySelector('#seq-active-step').textContent = pick(seqs, 'active_step_text') || '';
        const pct = Math.max(0, Math.min(100, Number(seqs.active_progress_pct || 0)));
        this.container.querySelector('#seq-active-bar').style.width = `${pct}%`;
        this.container.querySelector('#seq-active-pct').textContent = `${fmt(pct, 0)}%`;
      }
    }

    // Visual SOP Stepper Sync
    const seqStates = seqs.states || {};
    const isProd = phase === 'PRODUCTION' && !activeSeq;
    const sopPhasePill = this.container.querySelector('#ctrl-sop-phase-pill');
    if (sopPhasePill) {
      sopPhasePill.textContent = isProd ? t('sop.prod_ready') : t(`phase.${phase}`) || phase;
      sopPhasePill.className = `status-pill ${isProd ? 'normal' : phase === 'COLD_STANDBY' ? 'warning' : 'info'}`;
    }
    SOP_STARTUP_STEPS.forEach((step) => {
      const stObj = seqStates[step.id] || { status: isProd ? 'END' : 'FREE' };
      const st = stObj.status || 'FREE';
      const btn = this.container.querySelector(`#ctrl-sop-btn-${step.id}`);
      const meta = this.container.querySelector(`#ctrl-sop-st-${step.id}`);
      const rsn = this.container.querySelector(`#ctrl-sop-rsn-${step.id}`);
      if (btn) {
        btn.className = `sop-step-btn st-${st}`;
        btn.disabled = st === 'INTLOCK' || st === 'RUN';
        const reasonTxt = pick(stObj, 'reason');
        btn.title = reasonTxt || t(`seq.${step.id}`);
      }
      if (meta) {
        if (st === 'END') meta.textContent = '✓ END';
        else if (st === 'RUN') meta.textContent = `RUN ${fmt(seqs.active_progress_pct ?? 0, 0)}%`;
        else if (st === 'FREE') meta.textContent = t('sop.cta_start');
        else meta.textContent = '🔒 INTLOCK';
      }
      if (rsn) {
        const reasonTxt = pick(stObj, 'reason');
        rsn.textContent = reasonTxt || '';
        rsn.classList.toggle('hidden', !(st === 'INTLOCK' && reasonTxt));
      }
    });

    // Sequence Cards
    [...SEQ_GROUPS.startup, ...SEQ_GROUPS.online, ...SEQ_GROUPS.shutdown].forEach((seqId) => {
      const stObj = seqStates[seqId] || { status: 'FREE', interlock_ok: true };
      const st = stObj.status || 'FREE';
      const card = this.container.querySelector(`#seq-card-${seqId}`);
      const pill = this.container.querySelector(`#seq-pill-${seqId}`);
      const reasonEl = this.container.querySelector(`#seq-reason-${seqId}`);
      const btn = card?.querySelector('[data-seq-start]');

      if (card) card.className = `seq-card st-${st}`;
      if (pill) {
        pill.textContent = t(`seq.st_${st}`) || st;
        pill.className = `seq-pill ${st}`;
      }
      if (btn) {
        btn.disabled = st === 'INTLOCK' || st === 'RUN';
      }
      if (reasonEl) {
        const rsn = pick(stObj, 'reason');
        reasonEl.textContent = rsn ? `⚠ ${rsn}` : '';
        reasonEl.classList.toggle('hidden', !rsn || st !== 'INTLOCK');
      }
    });

    // 2. Global Control Mode & HPP Trip Banner
    this.container.querySelector('#btn-mode-manual')?.classList.toggle('active', !isAuto);
    this.container.querySelector('#btn-mode-auto')?.classList.toggle('active', isAuto);
    const piOut = control.controller_output || {};
    const piCmdEl = this.container.querySelector('#ctrl-pi-cmd');
    const piErrEl = this.container.querySelector('#ctrl-pi-err');
    if (piCmdEl) piCmdEl.textContent = `${fmt(piOut.auto_feed_flow_cmd_kgh, 0)} kg/h`;
    if (piErrEl) piErrEl.textContent = `${piOut.pi_error_c >= 0 ? '+' : ''}${fmt(piOut.pi_error_c, 2)} °C`;
    this.container.querySelector('#ctrl-hpp-trip-banner')?.classList.toggle('hidden', !pv.hpp_tripped);

    // 3. Auxiliary Controls (Auto-Nozzle, Bag Filter Boost, Hammers, Fines Divert)
    const autoNoz = Boolean(ft.auto_nozzle_mode ?? sp.auto_nozzle_mode);
    const anBtn = this.container.querySelector('#btn-auto-nozzle');
    if (anBtn) {
      anBtn.textContent = autoNoz ? t('common.on') : t('common.off');
      anBtn.className = `btn btn-sm ${autoNoz ? 'btn-primary' : 'btn-ghost'}`;
    }

    const bfBoost = Boolean(rec.bag_filter?.pulse_boost_active ?? sp.bagfilter_pulse_boost);
    const bfBtn = this.container.querySelector('#btn-bf-boost');
    if (bfBtn) {
      bfBtn.textContent = bfBoost ? t('common.boost') : t('common.off');
      bfBtn.className = `btn btn-sm ${bfBoost ? 'btn-primary' : 'btn-ghost'}`;
    }

    ['chamber_cones', 'cyclones', 'bag_filter'].forEach((grp) => {
      const hObj = hm[grp] || { enabled: true, pulsing: false };
      const btn = this.container.querySelector(`#btn-hm-${grp}`);
      const pulse = this.container.querySelector(`#hm-pulse-${grp}`);
      if (btn) {
        btn.textContent = hObj.enabled ? t('common.on') : t('common.off');
        btn.className = `btn btn-sm ${hObj.enabled ? 'btn-emerald' : 'btn-ghost'}`;
      }
      if (pulse) pulse.classList.toggle('hidden', !(hObj.enabled && hObj.pulsing));
    });

    const fl = rec.fines_lines || {};
    ['line_a', 'line_b', 'line_c'].forEach((ln) => {
      const curDiv = fl[ln]?.divert || 'CHAMBER_TOP';
      const normDiv = curDiv === 'VFB_DIVERT' ? 'VFB' : curDiv;
      this.container.querySelectorAll(`[data-fines-line="${ln}"]`).forEach((b) => {
        b.classList.toggle('active', b.getAttribute('data-fines-target') === normDiv);
      });
    });

    // 4. Controllable Faceplates
    FACEPLATE_DEFS.forEach((def) => {
      const lim = this._getLimits(def);
      const pvVal = Number(pv[def.pvKey]);
      const spVal = Number(sp[def.key] ?? (def.key === 'chamber_pressure_sp_mbar' ? -1.2 : def.key === 'bagfilter_pulse_air_sp_bar' ? 5.0 : pvVal));
      const card = this.container.querySelector(`#fp-${def.key}`);
      const pvEl = this.container.querySelector(`#fp-pv-${def.key}`);
      const barEl = this.container.querySelector(`#fp-bar-${def.key}`);
      const spMarkEl = this.container.querySelector(`#fp-spmark-${def.key}`);
      const spCurEl = this.container.querySelector(`#fp-spcur-${def.key}`);
      const inputEl = this.container.querySelector(`#fp-input-${def.key}`);
      const sliderEl = this.container.querySelector(`#fp-slider-${def.key}`);
      const badgeEl = this.container.querySelector(`#fp-badge-${def.key}`);

      if (pvEl) pvEl.textContent = fmt(pvVal, def.digits);
      if (spCurEl) spCurEl.textContent = `SP: ${fmt(spVal, def.digits)} ${lim.unit}`;

      const pct = Math.max(0, Math.min(100, ((pvVal - lim.min) / (lim.max - lim.min)) * 100));
      const spPct = Math.max(0, Math.min(100, ((spVal - lim.min) / (lim.max - lim.min)) * 100));
      if (barEl) barEl.style.width = `${pct}%`;
      if (spMarkEl) spMarkEl.style.left = `${spPct}%`;

      const aLim = alarmsCfg[def.pvKey];
      let sev = 'normal';
      if (aLim && !Number.isNaN(pvVal)) {
        if ((aLim.hihi != null && pvVal >= aLim.hihi) || (aLim.lolo != null && pvVal <= aLim.lolo)) sev = 'critical';
        else if ((aLim.hi != null && pvVal >= aLim.hi) || (aLim.lo != null && pvVal <= aLim.lo)) sev = 'warning';
      }
      card?.classList.remove('alarm-warning', 'alarm-critical');
      barEl?.classList.remove('warning', 'critical');
      pvEl?.classList.remove('warning', 'critical');
      if (sev !== 'normal') {
        card?.classList.add(`alarm-${sev}`);
        barEl?.classList.add(sev);
        pvEl?.classList.add(sev);
      }

      const locked = Boolean(def.autoLocked && isAuto);
      card?.classList.toggle('auto-driven', locked || Boolean(def.autoHighlight && isAuto));
      if (inputEl && sliderEl) {
        inputEl.disabled = locked;
        sliderEl.disabled = locked;
        card?.querySelectorAll('.fp-step-btn, .fp-apply-btn').forEach((b) => (b.disabled = locked));
        const isEditing = this.dirtyInputs.has(def.key) || document.activeElement === inputEl || document.activeElement === sliderEl;
        if (!isEditing && !Number.isNaN(spVal)) {
          inputEl.value = fmt(spVal, def.digits);
          sliderEl.value = spVal;
        }
      }

      if (badgeEl) {
        if (locked) {
          badgeEl.textContent = t('ctrl.auto_locked');
          badgeEl.className = 'status-pill info';
        } else if (this.dirtyInputs.has(def.key)) {
          badgeEl.textContent = t('ctrl.modified');
          badgeEl.className = 'status-pill warning';
        } else if (def.autoHighlight && isAuto) {
          badgeEl.textContent = t('ctrl.auto_active');
          badgeEl.className = 'status-pill info';
        } else {
          badgeEl.className = 'status-pill muted hidden';
        }
      }
    });

    // 5. Monitor Cards (Feed TS/Density, HPP/Lube, Nozzle Config, SFB, VFB, Bag Filter)
    const tsEl = this.container.querySelector('#ctrl-feed-ts-pv');
    if (tsEl) {
      tsEl.textContent = fmt(pv.feed_ts_pct, 1);
      tsEl.classList.toggle('warning', pv.feed_ts_pct < 45);
    }
    const tsBar = this.container.querySelector('#ctrl-feed-ts-bar');
    if (tsBar) tsBar.style.width = `${Math.max(0, Math.min(100, ((pv.feed_ts_pct - 40) / 15) * 100))}%`;
    const densEl = this.container.querySelector('#ctrl-density-pv');
    if (densEl) densEl.textContent = `${fmt(pv.feed_density_kg_m3 ?? 1191, 1)} kg/m³`;
    const tankEl = this.container.querySelector('#ctrl-tank-lvl');
    if (tankEl) tankEl.textContent = `${fmt(pv.active_tank_level_pct ?? pv.balance_tank_level_pct, 1)}%`;

    const hppPv = this.container.querySelector('#ctrl-hpp-pv');
    const hppBar = this.container.querySelector('#ctrl-hpp-bar');
    const hppStatus = this.container.querySelector('#ctrl-hpp-status');
    const hppCard = this.container.querySelector('#fp-hpp-monitor');
    const lubeBar = pv.hpp_lube_oil_pressure_bar ?? 3.5;
    const hppSev =
      pv.hpp_tripped || pv.hpp_pressure_bar >= 240 || lubeBar <= 1.5
        ? 'critical'
        : pv.hpp_pressure_bar >= 220 || pv.hpp_pressure_bar <= 120 || lubeBar <= 2.2
          ? 'warning'
          : 'normal';
    if (hppPv) {
      hppPv.textContent = fmt(pv.hpp_pressure_bar, 1);
      hppPv.className = `fp-pv-val ${hppSev === 'normal' ? '' : hppSev}`;
    }
    if (hppBar) {
      hppBar.style.width = `${Math.max(0, Math.min(100, (pv.hpp_pressure_bar / 320) * 100))}%`;
      hppBar.className = `fp-bar-fill ${hppSev === 'normal' ? '' : hppSev}`;
    }
    if (hppStatus) {
      hppStatus.textContent = pv.hpp_tripped ? t('common.tripped') : t('common.running');
      hppStatus.className = `status-pill ${pv.hpp_tripped ? 'critical' : hppSev === 'normal' ? 'normal' : hppSev}`;
    }
    hppCard?.classList.remove('alarm-warning', 'alarm-critical');
    if (hppSev !== 'normal') hppCard?.classList.add(`alarm-${hppSev}`);
    const lubeEl = this.container.querySelector('#ctrl-lube-pv');
    if (lubeEl) {
      lubeEl.textContent = `${fmt(lubeBar, 2)} bar`;
      lubeEl.style.color = lubeBar <= 1.5 ? '#f87171' : lubeBar <= 2.2 ? 'var(--amber)' : 'var(--emerald)';
    }
    const smdEl = this.container.querySelector('#ctrl-smd-pv');
    const atomEl = this.container.querySelector('#ctrl-atom-pv');
    if (smdEl) smdEl.textContent = `${fmt(pv.droplet_smd_um, 1)} µm`;
    if (atomEl) atomEl.textContent = fmt(pv.atomization_index, 1);

    const activeLine = ft.active_line ?? 2;
    const nozLineEl = this.container.querySelector('#ctrl-active-line');
    if (nozLineEl) nozLineEl.textContent = String(activeLine);
    const nozCount = this.container.querySelector('#ctrl-active-nozzles');
    if (nozCount) nozCount.textContent = String(ft.nozzle_manifolds?.[String(activeLine)]?.open_count ?? pv.active_nozzles ?? 6);
    this.container.querySelectorAll('.nozzle-btn').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-nozzle') === sp.nozzle_config);
    });

    // SFB sub-header & VFB splits
    const sfbSub = this.container.querySelector('#ctrl-sfb-sub');
    if (sfbSub) {
      sfbSub.textContent = `Lower: ${fmt(pv.sfb_lower_temp_c ?? 67.5, 1)}°C · Upper: ${fmt(pv.sfb_upper_temp_c ?? 62.5, 1)}°C · ΔT: ${fmt(pv.sfb_temp_diff_c ?? 5.0, 1)}°C`;
    }
    const splitsEl = this.container.querySelector('#ctrl-vfb-splits');
    if (splitsEl) {
      splitsEl.textContent = `A+B: ${fmtInt(pv.vfb_z1_flow_kgh)} · C: ${fmtInt(pv.vfb_z2_flow_kgh)} · D: ${fmtInt(pv.vfb_z3_flow_kgh)} kg/h`;
    }

    // Bag Filter Monitor Card
    const bfDp = pv.bagfilter_dp_mbar ?? rec.bag_filter?.dp_mbar ?? 0.9;
    const bfSev = bfDp >= 3.2 ? 'critical' : bfDp >= 2.0 ? 'warning' : 'normal';
    const bfPv = this.container.querySelector('#ctrl-bf-dp-pv');
    const bfBar = this.container.querySelector('#ctrl-bf-dp-bar');
    const bfSt = this.container.querySelector('#ctrl-bf-status');
    const bfCard = this.container.querySelector('#fp-bf-monitor');
    if (bfPv) {
      bfPv.textContent = fmt(bfDp, 2);
      bfPv.className = `fp-pv-val ${bfSev === 'normal' ? '' : bfSev}`;
    }
    if (bfBar) {
      bfBar.style.width = `${Math.max(0, Math.min(100, (bfDp / 4.0) * 100))}%`;
      bfBar.className = `fp-bar-fill ${bfSev === 'normal' ? '' : bfSev}`;
    }
    if (bfSt) {
      bfSt.textContent = bfSev === 'normal' ? t('common.normal') : bfSev === 'warning' ? t('common.warning') : t('common.critical');
      bfSt.className = `status-pill ${bfSev}`;
    }
    bfCard?.classList.remove('alarm-warning', 'alarm-critical');
    if (bfSev !== 'normal') bfCard?.classList.add(`alarm-${bfSev}`);
    const bfBotEl = this.container.querySelector('#ctrl-bf-bot-pv');
    const bfOutEl = this.container.querySelector('#ctrl-bf-out-pv');
    if (bfBotEl) bfBotEl.textContent = `${fmt(pv.bagfilter_bottom_temp_c ?? 52.0, 1)} °C`;
    if (bfOutEl) bfOutEl.textContent = `${fmt(pv.bagfilter_outlet_temp_c ?? 76.9, 1)}°C / ${fmt(pv.bagfilter_outlet_rh_pct ?? 13.8, 1)}%`;
  }
}
