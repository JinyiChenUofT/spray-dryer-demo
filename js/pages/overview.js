/**
 * Page 01: Dryer, 4-Zone VFB & Recovery P&ID (主塔与收粉流程)
 * Full-Plant V0.2 2D Interactive SVG Schematic (viewBox="0 0 1380 650")
 * Covers: Fan Room, Pre-Heater, Heat Recovery, Main Steam Heater, Nozzle Protect Fan,
 * Dual HPP Jump Header, Conical Chamber + 4 Pulsing Hammers, Integrated SFB,
 * 4-Zone External VFB (A+B/C/D) + Dual Sifters + Powder Outlet,
 * 5-Cyclone Bank + 6 Rotary Valves + 3 Fines Lines (A/B/C) + Roots Blowers/Heaters,
 * Bag Filter (BF-01) + Pulse-Jet + Anti-Condensation + Rework Cyclone + Exhaust Fan & Stack.
 */

import { t, pick, fmt, fmtInt, escapeHtml } from '../i18n.js';

const SOP_STARTUP_STEPS = [
  { id: 'AIR_INTAKE_HEAT_ON', labelKey: 'sop.s1' },
  { id: 'AIR_ON', labelKey: 'sop.s2' },
  { id: 'HEAT_ON', labelKey: 'sop.s3' },
  { id: 'TRANSPORT_ON', labelKey: 'sop.s4' },
  { id: 'WATER_ON', labelKey: 'sop.s5' },
  { id: 'PRODUCT_ON', labelKey: 'sop.s6' },
];

export class OverviewPage {
  constructor(container, { client, showToast, onSelectEquipment, onNavigate }) {
    this.container = container;
    this.client = client;
    this.showToast = showToast;
    this.onSelectEquipment = onSelectEquipment;
    this.onNavigate = onNavigate;
    this.lastState = null;
    this.lastConfig = null;
    this.sopExpandedOverride = null; // null = auto (compact in PRODUCTION, expanded in startup)
    this.renderShell();
  }

  renderShell() {
    this.container.innerHTML = `
      <div class="overview-layout">
        <div class="pid-card">
          <div class="pid-toolbar">
            <div class="panel-title">
              <span data-i18n="ov.pid_title">${t('ov.pid_title')}</span>
            </div>
            <div class="pid-legend">
              <span class="legend-item"><span class="legend-line" style="background:#f59e0b"></span><span data-i18n="ov.leg_hot_air">${t('ov.leg_hot_air')}</span></span>
              <span class="legend-item"><span class="legend-line" style="background:#38bdf8"></span><span data-i18n="ov.leg_cool_air">${t('ov.leg_cool_air')}</span></span>
              <span class="legend-item"><span class="legend-line" style="background:#94a3b8"></span><span data-i18n="ov.leg_exhaust">${t('ov.leg_exhaust')}</span></span>
              <span class="legend-item"><span class="legend-line" style="background:#e2e8f0"></span><span data-i18n="ov.leg_powder">${t('ov.leg_powder')}</span></span>
              <span class="legend-item"><span class="legend-line" style="background:#10b981"></span><span data-i18n="ov.leg_fines">${t('ov.leg_fines')}</span></span>
              <span class="legend-item"><span class="legend-line" style="background:#eab308"></span><span data-i18n="ov.leg_feed">${t('ov.leg_feed')}</span></span>
            </div>
          </div>

          <!-- V0.4.1 Compact SOP Quick Startup Bar -->
          <div class="sop-stepper-bar" id="ov-sop-bar">
            <div class="sop-stepper-head">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                <span style="font-size:11.5px;font-weight:700;color:var(--text-secondary)" data-i18n="sop.bar_title">${t('sop.bar_title')}</span>
                <span class="status-pill normal" id="ov-sop-phase-pill">${t('sop.prod_ready')}</span>
              </div>
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                <button id="ov-btn-cold-start" class="btn btn-sm btn-amber" data-i18n="sop.cold_btn">${t('sop.cold_btn')}</button>
                <button id="ov-btn-hot-prod" class="btn btn-sm btn-emerald" data-i18n="sop.hot_btn">${t('sop.hot_btn')}</button>
                <button id="ov-btn-sop-toggle" class="btn btn-sm btn-ghost" data-i18n="sop.expand">${t('sop.expand')}</button>
              </div>
            </div>
            <div class="sop-stepper-track hidden" id="ov-sop-track">
              ${SOP_STARTUP_STEPS.map(
                (st) => `
                <button class="sop-step-btn st-END" data-ov-seq="${st.id}" id="ov-sop-btn-${st.id}">
                  <div class="sop-step-title" data-i18n="${st.labelKey}">${t(st.labelKey)}</div>
                  <div class="sop-step-meta">
                    <span id="ov-sop-st-${st.id}">✓ END</span>
                  </div>
                  <div class="sop-step-reason hidden" id="ov-sop-rsn-${st.id}"></div>
                </button>
              `
              ).join('')}
            </div>
          </div>

          <div class="pid-stage">
            <svg id="msd-pid-svg" class="pid-svg fullplant" viewBox="0 0 1380 650" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="ov-chamber-grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#2b231d" stop-opacity="0.95"/>
                  <stop offset="50%" stop-color="#192432" stop-opacity="0.96"/>
                  <stop offset="100%" stop-color="#14202d" stop-opacity="0.98"/>
                </linearGradient>
                <linearGradient id="ov-spray-plume" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#eab308" stop-opacity="0.42"/>
                  <stop offset="100%" stop-color="#eab308" stop-opacity="0.02"/>
                </linearGradient>
                <marker id="ov-arr-hot" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
                  <path d="M1,1 L9,5 L1,9 Z" fill="#f59e0b"/>
                </marker>
                <marker id="ov-arr-cool" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
                  <path d="M1,1 L9,5 L1,9 Z" fill="#38bdf8"/>
                </marker>
                <marker id="ov-arr-exh" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
                  <path d="M1,1 L9,5 L1,9 Z" fill="#94a3b8"/>
                </marker>
                <marker id="ov-arr-pow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
                  <path d="M1,1 L9,5 L1,9 Z" fill="#e2e8f0"/>
                </marker>
                <marker id="ov-arr-fin" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
                  <path d="M1,1 L9,5 L1,9 Z" fill="#10b981"/>
                </marker>
                <marker id="ov-arr-feed" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
                  <path d="M1,1 L9,5 L1,9 Z" fill="#eab308"/>
                </marker>
              </defs>

              <!-- ===================== PROCESS PIPELINES & DUCTS ===================== -->
              <g id="ov-pipes">
                <!-- Main Air Intake -> HX-102 -> HX-103 -> Chamber Roof Disperser -->
                <path class="pipe-base" d="M 38 74 L 560 74 L 560 112" stroke="#453620" stroke-width="8"/>
                <path id="ov-flow-main-air" class="pipe-flow" d="M 38 74 L 560 74 L 560 112" stroke="#f59e0b" stroke-width="3.2" marker-end="url(#ov-arr-hot)"/>

                <!-- Nozzle Protect Cooling Air -> Chamber Top Nozzle Housing -->
                <path class="pipe-base" d="M 384 134 L 538 134 L 538 112" stroke="#183447" stroke-width="5"/>
                <path id="ov-flow-protect-air" class="pipe-flow slow" d="M 384 134 L 538 134 L 538 112" stroke="#38bdf8" stroke-width="2" marker-end="url(#ov-arr-cool)"/>

                <!-- Dual HPP High-Pressure Feed Drop into Chamber Nozzle Bank -->
                <path class="pipe-base" d="M 605 78 L 605 112" stroke="#443a15" stroke-width="5.5"/>
                <path id="ov-flow-hp-feed" class="pipe-flow" d="M 605 78 L 605 112" stroke="#eab308" stroke-width="2.5" marker-end="url(#ov-arr-feed)"/>

                <!-- Fan Room Vertical Header feeding SFB & VFB Fans -->
                <path class="pipe-base" d="M 102 252 L 102 580" stroke="#173042" stroke-width="5"/>
                <path id="ov-flow-fanroom" class="pipe-flow slow" d="M 102 252 L 102 580" stroke="#38bdf8" stroke-width="2"/>

                <!-- SFB Supply Air Duct -> SFB Plenum -->
                <path class="pipe-base" d="M 102 356 L 548 356" stroke="#453620" stroke-width="7"/>
                <path id="ov-flow-sfb-air" class="pipe-flow" d="M 102 356 L 548 356" stroke="#f59e0b" stroke-width="3" marker-end="url(#ov-arr-hot)"/>

                <!-- VFB Zone A+B Supply Duct -->
                <path class="pipe-base" d="M 102 456 L 560 456 L 560 472" stroke="#453620" stroke-width="6"/>
                <path id="ov-flow-vfb-ab" class="pipe-flow" d="M 102 456 L 560 456 L 560 472" stroke="#f59e0b" stroke-width="2.6" marker-end="url(#ov-arr-hot)"/>

                <!-- VFB Zone C Supply Duct -->
                <path class="pipe-base" d="M 102 518 L 642 518 L 642 495" stroke="#453620" stroke-width="6"/>
                <path id="ov-flow-vfb-c" class="pipe-flow" d="M 102 518 L 642 518 L 642 495" stroke="#f59e0b" stroke-width="2.6" marker-end="url(#ov-arr-hot)"/>

                <!-- VFB Zone D Cooling Supply Duct -->
                <path class="pipe-base" d="M 102 580 L 714 580 L 714 495" stroke="#183447" stroke-width="6"/>
                <path id="ov-flow-vfb-d" class="pipe-flow" d="M 102 580 L 714 580 L 714 495" stroke="#38bdf8" stroke-width="2.6" marker-end="url(#ov-arr-cool)"/>

                <!-- SFB Discharge -> VFB Inlet -->
                <path class="pipe-base" d="M 605 398 L 605 444" stroke="#334155" stroke-width="7"/>
                <path id="ov-flow-sfb-vfb" class="pipe-flow slow" d="M 605 398 L 605 444" stroke="#e2e8f0" stroke-width="3" marker-end="url(#ov-arr-pow)"/>

                <!-- VFB -> Dual Sifters -> Powder Outlet -->
                <path class="pipe-base" d="M 744 492 L 774 510 L 822 528" stroke="#334155" stroke-width="6"/>
                <path id="ov-flow-vfb-sifter" class="pipe-flow slow" d="M 744 492 L 774 510 L 822 528" stroke="#e2e8f0" stroke-width="2.6" marker-end="url(#ov-arr-pow)"/>

                <!-- Main Chamber Exhaust -> 4 Primary Cyclones (CY-1..CY-4) -->
                <path class="pipe-base" d="M 692 162 L 796 162" stroke="#253447" stroke-width="10"/>
                <path id="ov-flow-exh-main" class="pipe-flow" d="M 692 162 L 796 162" stroke="#94a3b8" stroke-width="3.6" marker-end="url(#ov-arr-exh)"/>

                <!-- VFB Exhaust Riser -> CY-5 -->
                <path class="pipe-base" d="M 728 446 L 728 212 L 818 212 L 818 192" stroke="#253447" stroke-width="6"/>
                <path id="ov-flow-exh-vfb" class="pipe-flow slow" d="M 728 446 L 728 212 L 818 212 L 818 192" stroke="#94a3b8" stroke-width="2.2" marker-end="url(#ov-arr-exh)"/>

                <!-- 5-Cyclone Outlet -> Bag Filter (BF-01) -->
                <path class="pipe-base" d="M 992 152 L 1044 152" stroke="#253447" stroke-width="9"/>
                <path id="ov-flow-cyc-bf" class="pipe-flow" d="M 992 152 L 1044 152" stroke="#94a3b8" stroke-width="3.4" marker-end="url(#ov-arr-exh)"/>

                <!-- Bag Filter Clean Exhaust -> Main Exhaust Fan (FN-501) -> Stack -->
                <path class="pipe-base" d="M 1152 106 L 1324 106 L 1324 58" stroke="#253447" stroke-width="9"/>
                <path id="ov-flow-bf-stack" class="pipe-flow" d="M 1152 106 L 1324 106 L 1324 58" stroke="#94a3b8" stroke-width="3.4" marker-end="url(#ov-arr-exh)"/>

                <!-- Bag Filter Bottom Rework Discharge -> Rework Cyclone (CY-RW) -->
                <path class="pipe-base" d="M 1098 262 L 1098 468" stroke="#334155" stroke-width="5"/>
                <path id="ov-flow-rework" class="pipe-flow slow" d="M 1098 262 L 1098 468" stroke="#e2e8f0" stroke-width="2" marker-end="url(#ov-arr-pow)"/>

                <!-- 3 Parallel Pneumatic Fines Return Lines (A, B, C) from Blowers -> Rotary Valves -> Return Header -->
                <!-- Line A (top) -->
                <path class="pipe-base" d="M 1245 456 L 1245 316 L 764 316" stroke="#15382e" stroke-width="5"/>
                <path id="ov-flow-fines-a" class="pipe-flow slow" d="M 1245 456 L 1245 316 L 764 316" stroke="#10b981" stroke-width="2.2"/>
                <!-- Line B (middle) -->
                <path class="pipe-base" d="M 1292 508 L 1292 356 L 764 356" stroke="#15382e" stroke-width="5"/>
                <path id="ov-flow-fines-b" class="pipe-flow slow" d="M 1292 508 L 1292 356 L 764 356" stroke="#10b981" stroke-width="2.2"/>
                <!-- Line C (bottom) -->
                <path class="pipe-base" d="M 1338 560 L 1338 396 L 764 396" stroke="#15382e" stroke-width="5"/>
                <path id="ov-flow-fines-c" class="pipe-flow slow" d="M 1338 560 L 1338 396 L 764 396" stroke="#10b981" stroke-width="2.2"/>

                <!-- Fines Return Riser to Chamber Top / Mid / VFB -->
                <path class="pipe-base" d="M 764 396 L 764 114 L 664 114" stroke="#15382e" stroke-width="5.5"/>
                <path id="ov-flow-fines-top" class="pipe-flow slow" d="M 764 396 L 764 114 L 664 114" stroke="#10b981" stroke-width="2.4" marker-end="url(#ov-arr-fin)"/>
                <path id="ov-pipe-fines-mid" class="pipe-base" d="M 764 242 L 690 242" stroke="#15382e" stroke-width="4.5" opacity="0.35"/>
                <path id="ov-flow-fines-mid" class="pipe-flow slow stopped" d="M 764 242 L 690 242" stroke="#10b981" stroke-width="2" marker-end="url(#ov-arr-fin)"/>
                <path id="ov-pipe-fines-vfb" class="pipe-base" d="M 764 396 L 764 446" stroke="#15382e" stroke-width="4.5" opacity="0.35"/>
                <path id="ov-flow-fines-vfb" class="pipe-flow slow stopped" d="M 764 396 L 764 446" stroke="#10b981" stroke-width="2" marker-end="url(#ov-arr-fin)"/>

                <!-- Cyclone Drop Chutes to 6 Rotary Valves -->
                <g stroke="#2c3e52" stroke-width="3">
                  <line x1="820" y1="210" x2="820" y2="396"/>
                  <line x1="858" y1="210" x2="858" y2="356"/>
                  <line x1="896" y1="210" x2="896" y2="316"/>
                  <line x1="934" y1="210" x2="934" y2="356"/>
                  <line x1="972" y1="210" x2="972" y2="316"/>
                </g>
              </g>

              <!-- ===================== 1. FAN ROOM & MAIN AIR THERMAL TRAIN ===================== -->
              <g class="eq-node" data-eq="air_handling" id="ov-eq-air_handling">
                <!-- Top Main Air Train Frame -->
                <rect class="eq-outline" x="12" y="14" width="474" height="106" rx="5" fill="#131e2c" stroke="#334a66" stroke-width="1.4"/>
                <text x="22" y="30" fill="#8da2bc" font-size="9.5" font-weight="700">AHU-100 · MAIN AIR INTAKE, HEAT RECOVERY &amp; STEAM HEATER</text>

                <!-- Clickable Outside Damper XV-101 -->
                <g class="pid-valve" data-valve-id="XV-101" id="ov-valve-XV-101">
                  <title>XV-101 — ${t('ov.valve_tip')}</title>
                  <rect id="ov-xv101-box" x="20" y="54" width="24" height="36" rx="3" fill="rgba(16,185,129,0.16)" stroke="#10b981" stroke-width="1.4"/>
                  <line id="ov-xv101-blade" x1="24" y1="72" x2="40" y2="72" stroke="#10b981" stroke-width="2.6"/>
                  <text x="32" y="102" fill="#e6edf5" font-size="8.5" font-weight="700" text-anchor="middle" class="mono">XV-101</text>
                </g>

                <rect id="ov-hx101-box" x="50" y="56" width="32" height="32" rx="2" fill="#111d2c" stroke="#38bdf8" stroke-width="1.2"/>
                <path d="M55 82 L61 62 L67 82 L73 62 L77 78" fill="none" stroke="#38bdf8" stroke-width="1.3"/>
                <text x="66" y="48" fill="#8da2bc" font-size="8.5" text-anchor="middle" class="mono" id="ov-out-temp">22.0°C</text>
                <text x="66" y="102" fill="#647b96" font-size="8.5" text-anchor="middle" class="mono">HX-101</text>

                <!-- Main Intake Fan FN-101 -->
                <circle id="ov-fn101-ring" cx="114" cy="72" r="16" fill="#0e1722" stroke="#10b981" stroke-width="1.8"/>
                <path d="M114 60 L118 72 L114 84 L110 72 Z" fill="#10b981" opacity="0.8"/>
                <text x="114" y="49" fill="#10b981" font-size="9" font-weight="700" text-anchor="middle" class="mono" id="ov-fn101-vfd">76.0%</text>
                <text x="114" y="102" fill="#647b96" font-size="8.5" text-anchor="middle" class="mono">FN-101</text>

                <!-- Intake %RH Tag -->
                <rect class="pid-tag-box" x="136" y="58" width="48" height="26"/>
                <text class="pid-tag-val" id="ov-intake-rh" x="160" y="75" text-anchor="middle" font-size="10">55%RH</text>

                <!-- Heat Recovery HX-102 + HWS/HWR Pump PP-102 -->
                <rect x="192" y="50" width="42" height="44" rx="3" fill="#102226" stroke="#10b981" stroke-width="1.3"/>
                <path d="M198 86 L208 58 L218 86 L228 58" fill="none" stroke="#10b981" stroke-width="1.4"/>
                <text x="213" y="44" fill="#10b981" font-size="8.5" text-anchor="middle" class="mono" id="ov-hr-temp">37.7°C</text>
                <text x="213" y="106" fill="#647b96" font-size="8.5" text-anchor="middle" class="mono">HX-102</text>
                <circle id="ov-pp102-ring" cx="176" cy="102" r="7" fill="#0d1520" stroke="#10b981" stroke-width="1.3"/>
                <text x="164" y="105" fill="#8da2bc" font-size="8" text-anchor="end" class="mono">PP-102</text>

                <!-- Main Steam Heater HX-103 + XV-103 + S1/S2 Steam Valves -->
                <rect x="248" y="48" width="66" height="48" rx="3" fill="#241b13" stroke="#f59e0b" stroke-width="1.5"/>
                <path d="M256 88 L264 56 L273 88 L282 56 L291 88 L300 56 L306 84" fill="none" stroke="#f59e0b" stroke-width="1.5"/>
                <text x="281" y="109" fill="#647b96" font-size="8.5" text-anchor="middle" class="mono">HX-103 STEAM</text>
                <!-- Dual Steam Valve Readouts S1 / S2 -->
                <text x="256" y="42" fill="#f59e0b" font-size="8.5" class="mono" id="ov-s1-pct">S1:75%</text>
                <text x="294" y="42" fill="#f59e0b" font-size="8.5" class="mono" id="ov-s2-pct">S2:68%</text>

                <!-- Main Air Flow & Inlet Temp Callouts -->
                <rect class="pid-tag-box" x="326" y="44" width="74" height="36"/>
                <text class="pid-tag-label" x="331" y="56">Q_main</text>
                <text class="pid-tag-val cyan" id="ov-main-flow" x="331" y="72" font-size="10.5">36,500</text>

                <rect class="pid-tag-box" x="406" y="44" width="72" height="36"/>
                <text class="pid-tag-label" x="411" y="56">TT-103</text>
                <text class="pid-tag-val" id="ov-main-temp" x="411" y="72" font-size="10.5">190.0°C</text>

                <!-- Clickable Main Steam Isolation Valve XV-103 -->
                <g class="pid-valve" data-valve-id="XV-103" id="ov-valve-XV-103">
                  <title>XV-103 — ${t('ov.valve_tip')}</title>
                  <rect id="ov-xv103-box" x="324" y="88" width="76" height="20" rx="3" fill="rgba(16,185,129,0.16)" stroke="#10b981" stroke-width="1.2"/>
                  <circle id="ov-xv103-dot" cx="332" cy="98" r="3.2" fill="#10b981"/>
                  <text x="339" y="101" fill="#e6edf5" font-size="8" font-weight="700" class="mono">XV-103 <tspan id="ov-xv103-st" fill="#10b981">OPEN</tspan></text>
                </g>
                <text x="406" y="101" fill="#8da2bc" font-size="8.5" class="mono">HR: <tspan id="ov-hr-kw" fill="#10b981">162kW</tspan></text>

                <!-- Fan Room Sub-Panel -->
                <rect x="12" y="130" width="120" height="122" rx="5" fill="#131e2c" stroke="#334a66" stroke-width="1.3"/>
                <text x="20" y="146" fill="#8da2bc" font-size="9.5" font-weight="700">FAN ROOM</text>
                <circle id="ov-fn102-ring" cx="44" cy="176" r="15" fill="#0e1722" stroke="#10b981" stroke-width="1.6"/>
                <path d="M44 165 L48 176 L44 187 L40 176 Z" fill="#10b981" opacity="0.8"/>
                <text x="70" y="170" fill="#647b96" font-size="8.5" class="mono">FN-102</text>
                <text x="70" y="184" fill="#10b981" font-size="10.5" font-weight="700" class="mono" id="ov-fn102-vfd">58.0%</text>
                <rect class="pid-tag-box" x="20" y="200" width="104" height="20"/>
                <text x="25" y="213" fill="#8da2bc" font-size="8.5" class="mono">P: <tspan id="ov-fr-press" fill="#e6edf5" font-weight="700">0.25 mbar</tspan></text>
                <rect class="pid-tag-box" x="20" y="224" width="104" height="20"/>
                <text x="25" y="237" fill="#8da2bc" font-size="8.5" class="mono">T: <tspan id="ov-fr-temp" fill="#e6edf5" font-weight="700">23.5 °C</tspan></text>

                <!-- Nozzle Protect Cooling Fan FN-104 -->
                <rect x="278" y="128" width="194" height="44" rx="4" fill="#132130" stroke="#2c4b68" stroke-width="1.2"/>
                <circle id="ov-fn104-ring" cx="300" cy="150" r="12" fill="#0e1722" stroke="#38bdf8" stroke-width="1.5"/>
                <path d="M300 141 L303 150 L300 159 L297 150 Z" fill="#38bdf8" opacity="0.85"/>
                <text x="319" y="144" fill="#8da2bc" font-size="8.5" font-weight="700">FN-104 · NOZZLE PROTECT</text>
                <text x="319" y="160" fill="#38bdf8" font-size="9.5" font-weight="700" class="mono" id="ov-fn104-read">55% · 28.0°C · Dmp 45%</text>

                <g class="eq-alarm-badge">
                  <circle class="eq-alarm-dot" cx="476" cy="24" r="5" fill="#f59e0b"/>
                </g>
              </g>

              <!-- ===================== 1B. MINI DUAL BALANCE TANKS (TK-201 / TK-202 -> JUMP PAGE 02) ===================== -->
              <g class="hpp-jump-node" id="ov-tanks-jump" title="${t('ov.jump_feed_hint')}">
                <rect class="hpp-jump-outline" x="142" y="130" width="126" height="122" rx="5" fill="#131e2c" stroke="#3b5a7a" stroke-width="1.3"/>
                <text x="150" y="145" fill="#38bdf8" font-size="8.5" font-weight="700" class="mono">TANKS ↗ 02</text>
                <!-- Mini TK-201 -->
                <rect x="154" y="154" width="44" height="66" rx="3" fill="#0c131d" stroke="#475569" stroke-width="1.2"/>
                <rect id="ov-mini-tk1-fill" x="156" y="180" width="40" height="38" rx="1" fill="#eab308" opacity="0.72"/>
                <text x="176" y="196" fill="#e6edf5" font-size="9" font-weight="700" text-anchor="middle" class="mono" id="ov-mini-tk1-lvl">65%</text>
                <text x="176" y="234" fill="#8da2bc" font-size="8" font-weight="700" text-anchor="middle" class="mono">TK-201</text>
                <text x="176" y="245" fill="#647b96" font-size="7" text-anchor="middle" class="mono" id="ov-mini-tk1-st">STBY</text>
                <!-- Mini TK-202 -->
                <rect x="210" y="154" width="44" height="66" rx="3" fill="#0c131d" stroke="#10b981" stroke-width="1.4" id="ov-mini-tk2-shell"/>
                <rect id="ov-mini-tk2-fill" x="212" y="182" width="40" height="36" rx="1" fill="#eab308" opacity="0.85"/>
                <text x="232" y="196" fill="#e6edf5" font-size="9" font-weight="700" text-anchor="middle" class="mono" id="ov-mini-tk2-lvl">60%</text>
                <text x="232" y="234" fill="#e6edf5" font-size="8" font-weight="700" text-anchor="middle" class="mono">TK-202</text>
                <text x="232" y="245" fill="#10b981" font-size="7" text-anchor="middle" class="mono" id="ov-mini-tk2-st">IN_USE</text>
              </g>

              <!-- ===================== 2. TOP CENTER DUAL HPP JUMP HEADER ===================== -->
              <g class="hpp-jump-node" id="ov-hpp-jump" title="${t('ov.jump_feed_hint')}">
                <rect class="hpp-jump-outline" x="500" y="6" width="268" height="62" rx="5" fill="#152232" stroke="#3b5a7a" stroke-width="1.5"/>
                <text x="510" y="20" fill="#38bdf8" font-size="9.5" font-weight="700">DUAL HPP FEED HEADER  ↗ 02 FEED &amp; HPP</text>

                <!-- HPP-2 Row -->
                <rect id="ov-hpp2-bg" x="510" y="25" width="120" height="37" rx="3" fill="#0f2321" stroke="#10b981" stroke-width="1.2"/>
                <text x="516" y="38" fill="#8da2bc" font-size="9" font-weight="700" class="mono">HPP-2 <tspan id="ov-hpp2-st" fill="#10b981">RUN</tspan></text>
                <text x="516" y="54" fill="#e6edf5" font-size="11" font-weight="700" class="mono" id="ov-hpp2-val">180.0 bar</text>
                <text x="624" y="54" fill="#38bdf8" font-size="9.5" text-anchor="end" class="mono" id="ov-hpp2-vfd">62%</text>

                <!-- HPP-1 Row -->
                <rect id="ov-hpp1-bg" x="638" y="25" width="120" height="37" rx="3" fill="#0f1722" stroke="#2c3e52" stroke-width="1.2"/>
                <text x="644" y="38" fill="#8da2bc" font-size="9" font-weight="700" class="mono">HPP-1 <tspan id="ov-hpp1-st" fill="#647b96">STBY</tspan></text>
                <text x="644" y="54" fill="#8da2bc" font-size="11" font-weight="700" class="mono" id="ov-hpp1-val">0.0 bar</text>
                <text x="752" y="54" fill="#647b96" font-size="9.5" text-anchor="end" class="mono" id="ov-hpp1-vfd">0%</text>
              </g>

              <!-- ===================== 3. CONICAL MAIN DRYING CHAMBER (DR-01) ===================== -->
              <g class="eq-node" data-eq="main_chamber" id="ov-eq-main_chamber">
                <!-- Chamber Cylindrical + Conical Shell -->
                <path class="eq-outline" d="M 510 112 L 696 112 L 696 226 L 642 342 L 564 342 L 510 226 Z"
                      fill="url(#ov-chamber-grad)" stroke="#446080" stroke-width="2"/>
                <!-- Air Disperser Ring -->
                <rect x="572" y="112" width="62" height="10" fill="#2b3d54" stroke="#537294" stroke-width="1"/>
                <!-- Spray Plume -->
                <polygon id="ov-spray-cone" points="603,122 544,218 662,218" fill="url(#ov-spray-plume)"/>

                <!-- Inspection Lamp Icon -->
                <circle id="ov-lamp-dot" cx="536" cy="144" r="6" fill="#fef08a" stroke="#f59e0b" stroke-width="1.3"/>
                <text x="536" y="160" fill="#8da2bc" font-size="7.5" text-anchor="middle" class="mono">LAMP</text>

                <!-- Chamber Title -->
                <text x="603" y="142" fill="#e6edf5" font-size="10.5" font-weight="700" text-anchor="middle">DR-01 · MAIN CHAMBER</text>
                <text x="603" y="155" fill="#7f97b4" font-size="8.5" text-anchor="middle" class="mono" id="ov-nozzle-summary">L2 · 6/8 Lances · 65.0 µm</text>

                <!-- Prominent ★ EXHAUST · TT-301A / TT-301B Hero Instrumentation Block -->
                <g class="exhaust-hero-group" id="ov-exh-hero-group">
                  <!-- Thermocouple leader line to main chamber exhaust exit duct -->
                  <path d="M 780 62 L 746 62 L 746 158" fill="none" stroke="#38bdf8" stroke-width="1.4" stroke-dasharray="3 2" opacity="0.85"/>
                  <circle cx="746" cy="162" r="4" fill="#38bdf8" stroke="#0d1520" stroke-width="1.2"/>

                  <!-- Hero Outer Frame (x:780..998, y:6..84 — crisp clearance from HPP-1 & CY-1..5) -->
                  <rect class="exhaust-hero-box" x="780" y="6" width="218" height="78" rx="5" fill="#111d2b" stroke="#38bdf8" stroke-width="1.8"/>
                  <rect class="exhaust-hero-hdr" x="781" y="7" width="216" height="20" rx="4" fill="#182c42"/>
                  <text x="789" y="20" fill="#38bdf8" font-size="9" font-weight="700" class="mono">★ EXHAUST · TT-301A / B</text>
                  <text x="990" y="20" fill="#fde68a" font-size="8.5" font-weight="700" text-anchor="end" class="mono" id="ov-exh-hero-sp">SP 85.0°C</text>

                  <!-- Left Tile: TT-301A -->
                  <rect class="exhaust-hero-tile pid-tag-box" x="788" y="32" width="98" height="45" rx="3"/>
                  <text x="795" y="45" fill="#94a3b8" font-size="8.5" font-weight="700" class="mono">TT-301A</text>
                  <text x="837" y="68" class="pid-tag-val cyan" id="ov-tt301a" text-anchor="middle" style="font-size:13.5px;font-weight:800">85.1 °C</text>

                  <!-- Right Tile: TT-301B -->
                  <rect class="exhaust-hero-tile pid-tag-box" x="892" y="32" width="98" height="45" rx="3"/>
                  <text x="899" y="45" fill="#94a3b8" font-size="8.5" font-weight="700" class="mono">TT-301B</text>
                  <text x="941" y="68" class="pid-tag-val cyan" id="ov-tt301b" text-anchor="middle" style="font-size:13.5px;font-weight:800">85.0 °C</text>
                </g>

                <!-- Chamber Vacuum PT-301 -->
                <rect class="pid-tag-box" x="634" y="176" width="84" height="36"/>
                <text class="pid-tag-label" x="640" y="189">PT-301 Vac</text>
                <text class="pid-tag-val cyan" id="ov-pt301" x="640" y="205" font-size="10.5">-1.20 mbar</text>

                <!-- Exhaust RH & Absolute Humidity (g/kg) -->
                <rect class="pid-tag-box" x="524" y="174" width="88" height="48"/>
                <text class="pid-tag-label" x="530" y="186">Exhaust RH / g/kg</text>
                <text class="pid-tag-val" id="ov-exh-rh" x="530" y="201" font-size="10">11.7 %</text>
                <text class="pid-tag-val cyan" id="ov-exh-hum" x="530" y="216" font-size="9.5">44.6 g/kg</text>

                <rect class="pid-tag-box" x="556" y="256" width="94" height="34"/>
                <text class="pid-tag-label" x="603" y="269" text-anchor="middle">Stage-1 Exit X</text>
                <text class="pid-tag-val cyan" id="ov-x-ch" x="603" y="284" text-anchor="middle" font-size="10.5">8.00 %</text>

                <!-- 4 Animated Pneumatic Hammers (HM-301) on Left Cone Wall -->
                <g id="ov-hm301-group" class="hammer-unit">
                  <rect class="hammer-body" x="498" y="230" width="16" height="9" rx="2" fill="#334155" stroke="#64748b" transform="rotate(-24 506 234)"/>
                  <rect class="hammer-body" x="512" y="258" width="16" height="9" rx="2" fill="#334155" stroke="#64748b" transform="rotate(-24 520 262)"/>
                  <rect class="hammer-body" x="526" y="286" width="16" height="9" rx="2" fill="#334155" stroke="#64748b" transform="rotate(-24 534 290)"/>
                  <rect class="hammer-body" x="540" y="314" width="16" height="9" rx="2" fill="#334155" stroke="#64748b" transform="rotate(-24 548 318)"/>
                  <text x="488" y="278" fill="#8da2bc" font-size="8.5" text-anchor="end" class="mono">HM-301</text>
                  <text x="488" y="290" fill="#647b96" font-size="8" text-anchor="end" class="mono" id="ov-hm301-st">ON (4x)</text>
                </g>

                <g class="eq-alarm-badge">
                  <circle class="eq-alarm-dot" cx="686" cy="122" r="5.5" fill="#ef4444"/>
                </g>
              </g>

              <!-- ===================== 4. INTEGRATED STATIC FLUID BED (SFB-01) ===================== -->
              <g class="eq-node" data-eq="sfb" id="ov-eq-sfb">
                <!-- SFB Supply Fan FN-302 + Steam Valve TV-302 + Readouts -->
                <rect x="138" y="324" width="328" height="58" rx="4" fill="#131e2c" stroke="#334a66" stroke-width="1.2"/>
                <circle id="ov-fn302-ring" cx="164" cy="356" r="14" fill="#0e1722" stroke="#10b981" stroke-width="1.6"/>
                <path d="M164 345 L168 356 L164 367 L160 356 Z" fill="#10b981" opacity="0.8"/>
                <text x="164" y="336" fill="#10b981" font-size="8.5" font-weight="700" text-anchor="middle" class="mono" id="ov-fn302-vfd">68%</text>
                <text x="164" y="379" fill="#647b96" font-size="8" text-anchor="middle" class="mono">FN-302</text>

                <!-- SFB Steam Valve -->
                <polygon points="196,350 206,356 196,362" fill="#f59e0b"/>
                <polygon points="216,350 206,356 216,362" fill="#f59e0b"/>
                <text x="206" y="344" fill="#f59e0b" font-size="8.5" text-anchor="middle" class="mono" id="ov-tv302-pct">44%</text>
                <text x="206" y="376" fill="#647b96" font-size="8" text-anchor="middle" class="mono">TV-302</text>

                <rect class="pid-tag-box" x="232" y="336" width="76" height="34"/>
                <text class="pid-tag-label" x="237" y="348">SFB Flow</text>
                <text class="pid-tag-val cyan" id="ov-sfb-flow" x="237" y="363" font-size="10">5,500 kg/h</text>

                <rect class="pid-tag-box" x="314" y="336" width="68" height="34"/>
                <text class="pid-tag-label" x="319" y="348">SFB T_air</text>
                <text class="pid-tag-val" id="ov-sfb-tair" x="319" y="363" font-size="10">95.0 °C</text>

                <rect class="pid-tag-box" x="388" y="336" width="72" height="34"/>
                <text class="pid-tag-label" x="393" y="348">Bed ΔP</text>
                <text class="pid-tag-val" id="ov-sfb-dp" x="393" y="363" font-size="10">9.5 mbar</text>

                <!-- SFB Vessel + Upper/Lower Bed Temps & ΔT -->
                <rect class="eq-outline" x="548" y="342" width="110" height="58" rx="4" fill="#152333" stroke="#446080" stroke-width="1.6"/>
                <line x1="554" y1="382" x2="652" y2="382" stroke="#f59e0b" stroke-width="1.8" stroke-dasharray="4 3"/>
                <text x="603" y="355" fill="#94a3b8" font-size="9" font-weight="700" text-anchor="middle">SFB-01</text>
                <text x="556" y="370" fill="#e6edf5" font-size="9" class="mono" id="ov-sfb-lo-up">67.5 / 62.5°C</text>
                <text x="603" y="395" fill="#38bdf8" font-size="9" font-weight="700" text-anchor="middle" class="mono" id="ov-sfb-dt-x">ΔT 5.0°C · X 4.6%</text>

                <!-- SFB Discharge Rotary Valve RV-302 + Gate % -->
                <circle id="ov-rv302-ring" cx="605" cy="418" r="10" fill="#0e1722" stroke="#10b981" stroke-width="1.6"/>
                <line x1="598" y1="418" x2="612" y2="418" stroke="#10b981" stroke-width="1.4"/>
                <line x1="605" y1="411" x2="605" y2="425" stroke="#10b981" stroke-width="1.4"/>
                <text x="622" y="416" fill="#8da2bc" font-size="8.5" class="mono">RV-302</text>
                <text x="622" y="427" fill="#38bdf8" font-size="9" font-weight="700" class="mono" id="ov-sfb-gate">Gate 62%</text>

                <g class="eq-alarm-badge">
                  <circle class="eq-alarm-dot" cx="650" cy="350" r="4.5" fill="#f59e0b"/>
                </g>
              </g>

              <!-- ===================== 5. 4-ZONE EXTERNAL VFB (VFB-401) + DUAL SIFTERS ===================== -->
              <g class="eq-node" data-eq="vfb" id="ov-eq-vfb">
                <!-- Zone A+B Supply Row -->
                <rect x="138" y="432" width="332" height="48" rx="4" fill="#131e2c" stroke="#334a66" stroke-width="1.1"/>
                <circle id="ov-fn401-ring" cx="162" cy="456" r="12" fill="#0e1722" stroke="#10b981" stroke-width="1.5"/>
                <text x="162" y="476" fill="#647b96" font-size="7.5" text-anchor="middle" class="mono">FN-401</text>
                <text x="180" y="448" fill="#f59e0b" font-size="8.5" font-weight="700">ZONE A+B</text>
                <text x="180" y="463" fill="#10b981" font-size="9" class="mono" id="ov-vab-vfd">66% · TV 38%</text>
                <text x="272" y="451" fill="#38bdf8" font-size="9.5" font-weight="700" class="mono" id="ov-vab-q">3,500 kg/h</text>
                <text x="272" y="467" fill="#e6edf5" font-size="9.5" font-weight="700" class="mono" id="ov-vab-t">80.0 °C</text>
                <text x="364" y="459" fill="#94a3b8" font-size="9.5" class="mono" id="ov-vab-dp">ΔP 4.2 mbar</text>

                <!-- Zone C Supply Row -->
                <rect x="138" y="492" width="332" height="48" rx="4" fill="#131e2c" stroke="#334a66" stroke-width="1.1"/>
                <circle id="ov-fn402-ring" cx="162" cy="516" r="12" fill="#0e1722" stroke="#10b981" stroke-width="1.5"/>
                <text x="162" y="536" fill="#647b96" font-size="7.5" text-anchor="middle" class="mono">FN-402</text>
                <text x="180" y="508" fill="#f59e0b" font-size="8.5" font-weight="700">ZONE C</text>
                <text x="180" y="523" fill="#10b981" font-size="9" class="mono" id="ov-vc-vfd">61% · TV 24%</text>
                <text x="272" y="511" fill="#38bdf8" font-size="9.5" font-weight="700" class="mono" id="ov-vc-q">3,000 kg/h</text>
                <text x="272" y="527" fill="#e6edf5" font-size="9.5" font-weight="700" class="mono" id="ov-vc-t">60.0 °C</text>
                <text x="364" y="519" fill="#94a3b8" font-size="9.5" class="mono" id="ov-vc-dp">ΔP 3.8 mbar</text>

                <!-- Zone D Cooling Supply Row (with CW Cooler) -->
                <rect x="138" y="554" width="332" height="50" rx="4" fill="#102030" stroke="#2c5275" stroke-width="1.1"/>
                <circle id="ov-fn403-ring" cx="162" cy="578" r="12" fill="#0e1722" stroke="#38bdf8" stroke-width="1.5"/>
                <text x="162" y="598" fill="#647b96" font-size="7.5" text-anchor="middle" class="mono">FN-403</text>
                <text x="180" y="570" fill="#38bdf8" font-size="8.5" font-weight="700">ZONE D (COOL)</text>
                <text x="180" y="586" fill="#38bdf8" font-size="9" class="mono" id="ov-vd-vfd">70% · CW 42%</text>
                <text x="272" y="573" fill="#38bdf8" font-size="9.5" font-weight="700" class="mono" id="ov-vd-q">4,500 kg/h</text>
                <text x="272" y="589" fill="#38bdf8" font-size="9.5" font-weight="700" class="mono" id="ov-vd-t">22.0 °C</text>
                <text x="364" y="581" fill="#94a3b8" font-size="9.5" class="mono" id="ov-vd-dp">ΔP 4.6 mbar</text>

                <!-- VFB-401 Vessel Body (A+B | C | D) -->
                <rect class="eq-outline" x="518" y="446" width="228" height="54" rx="4" fill="#152333" stroke="#446080" stroke-width="1.8"/>
                <line x1="600" y1="446" x2="600" y2="500" stroke="#334a66" stroke-width="1.2" stroke-dasharray="3 2"/>
                <line x1="674" y1="446" x2="674" y2="500" stroke="#334a66" stroke-width="1.2" stroke-dasharray="3 2"/>
                <text x="559" y="463" fill="#f59e0b" font-size="9" font-weight="700" text-anchor="middle">A + B</text>
                <text x="559" y="484" fill="#38bdf8" font-size="9.5" font-weight="700" text-anchor="middle" class="mono" id="ov-vab-x">3.50%</text>
                <text x="637" y="463" fill="#f59e0b" font-size="9" font-weight="700" text-anchor="middle">C</text>
                <text x="637" y="484" fill="#38bdf8" font-size="9.5" font-weight="700" text-anchor="middle" class="mono" id="ov-vc-x">2.85%</text>
                <text x="710" y="463" fill="#38bdf8" font-size="9" font-weight="700" text-anchor="middle">D COOL</text>
                <text x="710" y="484" fill="#10b981" font-size="9.5" font-weight="700" text-anchor="middle" class="mono" id="ov-vd-x">2.80%</text>

                <!-- Vibrator Drive MT-401 & Lecithin LC-401 -->
                <rect x="524" y="532" width="108" height="24" rx="4" fill="#111b27" stroke="#2c4058" stroke-width="1"/>
                <circle id="ov-mt401-dot" cx="538" cy="544" r="6" fill="#0e1722" stroke="#10b981" stroke-width="1.5"/>
                <text x="549" y="547" fill="#8da2bc" font-size="8.5" class="mono">MT-401: <tspan id="ov-mt401-vfd" fill="#10b981" font-weight="700">72%</tspan></text>
                <text x="518" y="440" fill="#8da2bc" font-size="8.5" class="mono">LC-401: <tspan id="ov-lc-st" fill="#647b96">OFF</tspan></text>

                <!-- Dual Vibrating Sifters SF-1 & SF-2 -->
                <rect x="752" y="504" width="60" height="22" rx="3" fill="#122030" stroke="#475569" stroke-width="1.2"/>
                <circle id="ov-sf1-dot" cx="764" cy="515" r="4" fill="#10b981"/>
                <text x="774" y="519" fill="#e6edf5" font-size="9" font-weight="700" class="mono">SF-1</text>

                <rect x="752" y="530" width="60" height="22" rx="3" fill="#122030" stroke="#475569" stroke-width="1.2"/>
                <circle id="ov-sf2-dot" cx="764" cy="541" r="4" fill="#10b981"/>
                <text x="774" y="545" fill="#e6edf5" font-size="9" font-weight="700" class="mono">SF-2</text>

                <g class="eq-alarm-badge">
                  <circle class="eq-alarm-dot" cx="738" cy="454" r="4.5" fill="#f59e0b"/>
                </g>
              </g>

              <!-- ===================== 6. POWDER OUTLET (PO-01) ===================== -->
              <g class="eq-node" data-eq="powder_outlet" id="ov-eq-powder_outlet">
                <rect class="eq-outline" x="824" y="504" width="188" height="122" rx="5" fill="#14202e" stroke="#446080" stroke-width="1.6"/>
                <text x="834" y="521" fill="#8da2bc" font-size="9.5" font-weight="700">PO-01 · POWDER OUTLET</text>
                <rect id="ov-spec-box" x="834" y="528" width="168" height="20" rx="3" fill="rgba(16,185,129,0.16)" stroke="rgba(16,185,129,0.5)"/>
                <text id="ov-spec-txt" x="918" y="542" fill="#10b981" font-size="10" font-weight="700" text-anchor="middle">ON_SPEC · 合格</text>

                <text class="pid-tag-label" x="836" y="568">Rate:</text>
                <text class="pid-tag-val" id="ov-pow-rate" x="1000" y="568" text-anchor="end">1,480 kg/h</text>
                <text class="pid-tag-label" x="836" y="590">Moisture:</text>
                <text class="pid-tag-val emerald" id="ov-pow-moist" x="1000" y="590" text-anchor="end">2.80 %</text>
                <text class="pid-tag-label" x="836" y="612">T_out:</text>
                <text class="pid-tag-val" id="ov-pow-temp" x="1000" y="612" text-anchor="end">32.5 °C</text>
                <g class="eq-alarm-badge">
                  <circle class="eq-alarm-dot" cx="1002" cy="514" r="4.5" fill="#ef4444"/>
                </g>
              </g>

              <!-- ===================== 7. 5-CYCLONE BANK + 6 ROTARY VALVES ===================== -->
              <g class="eq-node" data-eq="cyclone" id="ov-eq-cyclone">
                <rect class="eq-outline" x="796" y="96" width="202" height="134" rx="5" fill="#131f2d" stroke="#3c5674" stroke-width="1.5"/>
                <text x="806" y="112" fill="#8da2bc" font-size="9" font-weight="700">CY-1..5 · 5-CYCLONE BANK</text>
                <text x="988" y="112" fill="#38bdf8" font-size="9" font-weight="700" text-anchor="end" class="mono" id="ov-cyc-dp">11.5 mbar</text>

                <!-- 5 Cyclone silhouettes (CY-5 VFB on left, CY-1..4 Primary) -->
                ${[
                  { x: 820, lbl: '5' },
                  { x: 858, lbl: '3' },
                  { x: 896, lbl: '1' },
                  { x: 934, lbl: '4' },
                  { x: 972, lbl: '2' },
                ]
                  .map(
                    (c) => `
                  <path d="M ${c.x - 14} 124 L ${c.x + 14} 124 L ${c.x + 14} 158 L ${c.x + 4} 206 L ${c.x - 4} 206 L ${c.x - 14} 158 Z"
                        fill="#1c2b3d" stroke="#537294" stroke-width="1.2"/>
                  <text x="${c.x}" y="148" fill="#e6edf5" font-size="9" font-weight="700" text-anchor="middle" class="mono">${c.lbl}</text>
                `
                  )
                  .join('')}

                <!-- Cyclone Hammer HM-501 -->
                <g id="ov-hm501-group" class="hammer-unit">
                  <rect class="hammer-body" x="804" y="210" width="16" height="9" rx="2" fill="#334155" stroke="#64748b"/>
                  <text x="826" y="218" fill="#8da2bc" font-size="8" class="mono">HM-501 (5x)</text>
                </g>

                <!-- 6 Rotary Airlocks RV-1..RV-6 -->
                ${[
                  { id: 'RV-1', x: 896, y: 316 },
                  { id: 'RV-2', x: 972, y: 316 },
                  { id: 'RV-3', x: 858, y: 356 },
                  { id: 'RV-4', x: 934, y: 356 },
                  { id: 'RV-5', x: 820, y: 396 },
                  { id: 'RV-6', x: 972, y: 396 },
                ]
                  .map(
                    (rv) => `
                  <circle id="ov-${rv.id.toLowerCase()}" cx="${rv.x}" cy="${rv.y}" r="8" fill="#0e1722" stroke="#10b981" stroke-width="1.5"/>
                  <text x="${rv.x}" y="${rv.y + 18}" fill="#647b96" font-size="7.5" text-anchor="middle" class="mono">${rv.id}</text>
                `
                  )
                  .join('')}

                <g class="eq-alarm-badge">
                  <circle class="eq-alarm-dot" cx="988" cy="105" r="4.5" fill="#f59e0b"/>
                </g>
              </g>

              <!-- ===================== 8. 3-LINE FINES PNEUMATIC RETURN (A/B/C) ===================== -->
              <g class="eq-node" data-eq="fines_return" id="ov-eq-fines_return">
                <!-- Line A/B/C Pressure Callouts -->
                <rect class="pid-tag-box" x="1126" y="302" width="100" height="24"/>
                <text x="1132" y="317" fill="#10b981" font-size="8.5" font-weight="700" class="mono">A: <tspan id="ov-fin-pa" fill="#e6edf5">42.0 mbar</tspan></text>

                <rect class="pid-tag-box" x="1126" y="342" width="100" height="24"/>
                <text x="1132" y="357" fill="#10b981" font-size="8.5" font-weight="700" class="mono">B: <tspan id="ov-fin-pb" fill="#e6edf5">42.0 mbar</tspan></text>

                <rect class="pid-tag-box" x="1126" y="382" width="100" height="24"/>
                <text x="1132" y="397" fill="#10b981" font-size="8.5" font-weight="700" class="mono">C: <tspan id="ov-fin-pc" fill="#e6edf5">40.5 mbar</tspan></text>

                <!-- 3 Roots Blowers + Heaters Box (Bottom Right) -->
                <rect class="eq-outline" x="1162" y="432" width="204" height="194" rx="5" fill="#122120" stroke="#1f5a49" stroke-width="1.4"/>
                <text x="1172" y="449" fill="#10b981" font-size="9" font-weight="700">FINES BLOWERS &amp; HEATERS</text>
                <text x="1172" y="463" fill="#8da2bc" font-size="8.5" class="mono">Total: <tspan id="ov-fin-tot" fill="#10b981" font-weight="700">200.6 kg/h</tspan></text>

                <!-- Line A Blower + Heater + Clickable Divert Pill -->
                <rect x="1172" y="472" width="184" height="42" rx="3" fill="#0e1a1a" stroke="#254c43"/>
                <circle id="ov-bla-dot" cx="1188" cy="493" r="9" fill="#0c1517" stroke="#10b981" stroke-width="1.5"/>
                <text x="1204" y="489" fill="#e6edf5" font-size="8.5" font-weight="700" class="mono">BL-501A / HX-501A</text>
                <text x="1204" y="504" fill="#10b981" font-size="8.5" class="mono" id="ov-bla-info">65% · 45°C</text>
                <g class="fines-divert-pill" data-fines-toggle="line_a" id="ov-fin-tog-line_a">
                  <title>${t('ov.fines_toggle_tip')}</title>
                  <rect id="ov-fin-bg-line_a" x="1306" y="488" width="44" height="19" rx="3" fill="rgba(16,185,129,0.18)" stroke="#10b981"/>
                  <text id="ov-fin-txt-line_a" x="1328" y="501" fill="#10b981" font-size="8" font-weight="700" text-anchor="middle" class="mono">TOP</text>
                </g>

                <!-- Line B Blower + Heater + Clickable Divert Pill -->
                <rect x="1172" y="520" width="184" height="42" rx="3" fill="#0e1a1a" stroke="#254c43"/>
                <circle id="ov-blb-dot" cx="1188" cy="541" r="9" fill="#0c1517" stroke="#10b981" stroke-width="1.5"/>
                <text x="1204" y="537" fill="#e6edf5" font-size="8.5" font-weight="700" class="mono">BL-501B / HX-501B</text>
                <text x="1204" y="552" fill="#10b981" font-size="8.5" class="mono" id="ov-blb-info">65% · 45°C</text>
                <g class="fines-divert-pill" data-fines-toggle="line_b" id="ov-fin-tog-line_b">
                  <title>${t('ov.fines_toggle_tip')}</title>
                  <rect id="ov-fin-bg-line_b" x="1306" y="536" width="44" height="19" rx="3" fill="rgba(16,185,129,0.18)" stroke="#10b981"/>
                  <text id="ov-fin-txt-line_b" x="1328" y="549" fill="#10b981" font-size="8" font-weight="700" text-anchor="middle" class="mono">TOP</text>
                </g>

                <!-- Line C Blower + Heater + Clickable Divert Pill -->
                <rect x="1172" y="568" width="184" height="42" rx="3" fill="#0e1a1a" stroke="#254c43"/>
                <circle id="ov-blc-dot" cx="1188" cy="589" r="9" fill="#0c1517" stroke="#10b981" stroke-width="1.5"/>
                <text x="1204" y="585" fill="#e6edf5" font-size="8.5" font-weight="700" class="mono">BL-501C / HX-501C</text>
                <text x="1204" y="600" fill="#10b981" font-size="8.5" class="mono" id="ov-blc-info">60% · 42°C</text>
                <g class="fines-divert-pill" data-fines-toggle="line_c" id="ov-fin-tog-line_c">
                  <title>${t('ov.fines_toggle_tip')}</title>
                  <rect id="ov-fin-bg-line_c" x="1306" y="584" width="44" height="19" rx="3" fill="rgba(16,185,129,0.18)" stroke="#10b981"/>
                  <text id="ov-fin-txt-line_c" x="1328" y="597" fill="#10b981" font-size="8" font-weight="700" text-anchor="middle" class="mono">TOP</text>
                </g>

                <g class="eq-alarm-badge">
                  <circle class="eq-alarm-dot" cx="1356" cy="442" r="4.5" fill="#f59e0b"/>
                </g>
              </g>

              <!-- ===================== 9. BAG FILTER (BF-01), REWORK & EXHAUST STACK ===================== -->
              <g class="eq-node" data-eq="bag_filter" id="ov-eq-bag_filter">
                <!-- Bag Filter Housing -->
                <path class="eq-outline" d="M 1046 86 L 1152 86 L 1152 212 L 1114 264 L 1084 264 L 1046 212 Z"
                      fill="#162333" stroke="#446080" stroke-width="1.8"/>
                <!-- Internal Filter Bags representation -->
                <g stroke="#334d6b" stroke-width="2" stroke-dasharray="4 3">
                  <line x1="1064" y1="120" x2="1064" y2="196"/>
                  <line x1="1082" y1="120" x2="1082" y2="196"/>
                  <line x1="1100" y1="120" x2="1100" y2="196"/>
                  <line x1="1118" y1="120" x2="1118" y2="196"/>
                  <line x1="1134" y1="120" x2="1134" y2="196"/>
                </g>
                <text x="1099" y="106" fill="#e6edf5" font-size="9.5" font-weight="700" text-anchor="middle">BF-01 · BAG FILTER</text>

                <!-- Bag Filter ΔP PDT-502 -->
                <rect class="pid-tag-box" x="1054" y="138" width="90" height="36"/>
                <text class="pid-tag-label" x="1099" y="150" text-anchor="middle">PDT-502 ΔP</text>
                <text class="pid-tag-val" id="ov-bf-dp" x="1099" y="166" text-anchor="middle" font-size="10.5">0.90 mbar</text>

                <!-- Pulse-Jet Compressed Air Header PT-503 -->
                <rect class="pid-tag-box" x="1046" y="32" width="112" height="38"/>
                <text class="pid-tag-label" x="1052" y="45">PT-503 Pulse Air</text>
                <text class="pid-tag-val cyan" id="ov-bf-pulse" x="1052" y="61" font-size="10.5">5.00 bar</text>
                <rect id="ov-bf-boost-pill" x="1164" y="42" width="60" height="18" rx="3" fill="rgba(56,189,248,0.18)" stroke="#38bdf8" opacity="0"/>
                <text id="ov-bf-boost-txt" x="1194" y="54" fill="#38bdf8" font-size="8.5" font-weight="700" text-anchor="middle" class="mono" opacity="0">BOOST</text>

                <!-- Bag Filter Hammer HM-502 -->
                <g id="ov-hm502-group" class="hammer-unit">
                  <rect class="hammer-body" x="1040" y="220" width="15" height="8" rx="2" fill="#334155" stroke="#64748b" transform="rotate(-34 1047 224)"/>
                  <text x="1050" y="248" fill="#8da2bc" font-size="8" text-anchor="end" class="mono">HM-502</text>
                </g>

                <!-- Bottom Anti-Condensation Heater & Fan (TT-502B) -->
                <rect x="1168" y="216" width="102" height="58" rx="4" fill="#131f2e" stroke="#334a66" stroke-width="1.2"/>
                <text x="1175" y="231" fill="#8da2bc" font-size="8" font-weight="700">ANTI-CONDENS.</text>
                <text x="1175" y="248" fill="#10b981" font-size="10.5" font-weight="700" class="mono" id="ov-bf-bot-t">52.0 °C</text>
                <text x="1175" y="264" fill="#647b96" font-size="8" class="mono" id="ov-bf-bot-st">HX-502 / FN-502 ON</text>

                <!-- Outlet Exhaust Temp, %RH & Absolute Humidity (g/kg) -->
                <rect class="pid-tag-box" x="1166" y="70" width="114" height="52"/>
                <text class="pid-tag-label" x="1172" y="83">BF Out T / RH / g/kg</text>
                <text class="pid-tag-val" id="ov-bf-out" x="1172" y="99" font-size="10">76.9°C · 13.8%</text>
                <text class="pid-tag-val cyan" id="ov-bf-hum" x="1172" y="114" font-size="9.5">38.2 g/kg</text>

                <!-- 5-Valve Backflush Manifold XV-503-1..5 -->
                <rect x="1286" y="142" width="76" height="96" rx="4" fill="#111b28" stroke="#2c4058"/>
                <text x="1324" y="156" fill="#7f97b4" font-size="7.5" font-weight="700" text-anchor="middle" class="mono">XV-503-1..5</text>
                ${[0, 1, 2, 3, 4]
                  .map(
                    (i) => `
                  <line x1="1294" y1="${168 + i * 14}" x2="1354" y2="${168 + i * 14}" stroke="#38bdf8" stroke-width="1.3"/>
                  <polygon points="1316,${164 + i * 14} 1324,${168 + i * 14} 1316,${172 + i * 14}" fill="#38bdf8"/>
                  <polygon points="1332,${164 + i * 14} 1324,${168 + i * 14} 1332,${172 + i * 14}" fill="#38bdf8"/>
                `
                  )
                  .join('')}

                <!-- Main Exhaust Fan FN-501 & Rainproof Stack Dampers XV-501A/B -->
                <circle id="ov-fn501-ring" cx="1324" cy="106" r="16" fill="#0e1722" stroke="#10b981" stroke-width="1.8"/>
                <path d="M1324 94 L1328 106 L1324 118 L1320 106 Z" fill="#10b981" opacity="0.85"/>
                <text x="1324" y="134" fill="#10b981" font-size="9" font-weight="700" text-anchor="middle" class="mono" id="ov-fn501-vfd">FN-501 74%</text>

                <!-- Clickable Stack Dampers XV-501A/B -->
                <g class="pid-valve" data-valve-id="XV-501A/B" id="ov-valve-XV-501AB">
                  <title>XV-501A/B — ${t('ov.valve_tip')}</title>
                  <rect id="ov-stack-box" x="1302" y="20" width="44" height="34" rx="3" fill="rgba(16,185,129,0.16)" stroke="#10b981" stroke-width="1.4"/>
                  <line id="ov-stack-dmp" x1="1310" y1="37" x2="1338" y2="37" stroke="#10b981" stroke-width="2.6"/>
                  <text x="1324" y="15" fill="#e6edf5" font-size="8" font-weight="700" text-anchor="middle" class="mono">XV-501A/B</text>
                </g>

                <!-- Rework Cyclone CY-RW + Rework Hopper TK-501 -->
                <path d="M 1068 468 L 1128 468 L 1128 504 L 1106 558 L 1090 558 L 1068 504 Z"
                      fill="#162130" stroke="#446080" stroke-width="1.4"/>
                <text x="1098" y="485" fill="#8da2bc" font-size="8.5" font-weight="700" text-anchor="middle">CY-RW</text>
                <text x="1098" y="500" fill="#e6edf5" font-size="9" font-weight="700" text-anchor="middle" class="mono" id="ov-rw-flow">1.1 kg/h</text>

                <!-- Rework Hopper TK-501 -->
                <rect x="1044" y="568" width="108" height="62" rx="4" fill="#131f2e" stroke="#3c5674" stroke-width="1.3"/>
                <text x="1052" y="582" fill="#8da2bc" font-size="8" font-weight="700" class="mono">TK-501 REWORK</text>
                <rect x="1052" y="588" width="92" height="10" rx="2" fill="#0b1119" stroke="#334a66"/>
                <rect id="ov-tk501-fill" x="1053" y="589" width="22" height="8" rx="1" fill="#eab308"/>
                <text x="1052" y="612" fill="#e6edf5" font-size="9" font-weight="700" class="mono">Lvl: <tspan id="ov-tk501-lvl" fill="#38bdf8">24.0%</tspan></text>
                <text x="1052" y="624" fill="#8da2bc" font-size="8" class="mono">Trans: <tspan id="ov-tk501-tr" fill="#10b981">ON</tspan></text>

                <g class="eq-alarm-badge">
                  <circle class="eq-alarm-dot" cx="1144" cy="94" r="5" fill="#ef4444"/>
                </g>
              </g>
            </svg>
          </div>
        </div>

        <!-- Bottom 4 KPI Summary Tiles -->
        <div class="kpi-strip">
          <div class="kpi-tile" id="kpi-exhaust-card">
            <div class="kpi-header">
              <span data-i18n="ov.kpi_exhaust">${t('ov.kpi_exhaust')}</span>
              <span class="mono" style="color:var(--cyan)" id="kpi-exh-sp">SP 85.0 °C</span>
            </div>
            <div class="kpi-main">
              <span class="kpi-value mono" id="kpi-exh-temp">85.0</span>
              <span class="kpi-unit">°C</span>
            </div>
            <div class="kpi-sub">
              <span>Vac: <strong class="mono" id="kpi-ch-vac">-1.20 mbar</strong></span>
              <span>RH: <strong class="mono" id="kpi-exh-rh">11.7%</strong></span>
            </div>
          </div>

          <div class="kpi-tile" id="kpi-hpp-card">
            <div class="kpi-header">
              <span data-i18n="ov.kpi_hpp">${t('ov.kpi_hpp')}</span>
              <span class="mono" id="kpi-nozzle-tag">6x_std</span>
            </div>
            <div class="kpi-main">
              <span class="kpi-value mono" id="kpi-hpp-val">180.0</span>
              <span class="kpi-unit">bar</span>
            </div>
            <div class="kpi-sub">
              <span>Atom Idx: <strong class="mono" id="kpi-atom-val">100.0</strong></span>
              <span>Lube: <strong class="mono" id="kpi-lube-val">3.50 bar</strong></span>
            </div>
          </div>

          <div class="kpi-tile" id="kpi-powder-card">
            <div class="kpi-header">
              <span data-i18n="ov.kpi_powder">${t('ov.kpi_powder')}</span>
              <span class="status-pill on-spec" id="kpi-spec-pill">ON_SPEC</span>
            </div>
            <div class="kpi-main">
              <span class="kpi-value mono" id="kpi-moist-val">2.80</span>
              <span class="kpi-unit">%</span>
            </div>
            <div class="kpi-sub">
              <span>T_out: <strong class="mono" id="kpi-pout-temp">32.5 °C</strong></span>
              <span>SFB ΔT: <strong class="mono" id="kpi-sfb-dt">5.0 °C</strong></span>
            </div>
          </div>

          <div class="kpi-tile" id="kpi-output-card">
            <div class="kpi-header">
              <span data-i18n="ov.kpi_output">${t('ov.kpi_output')}</span>
              <span class="mono" id="kpi-eff-val">Eff 62.5%</span>
            </div>
            <div class="kpi-main">
              <span class="kpi-value mono" id="kpi-rate-val">1,480</span>
              <span class="kpi-unit">kg/h</span>
            </div>
            <div class="kpi-sub">
              <span>BF ΔP: <strong class="mono" id="kpi-bf-dp">0.90 mbar</strong></span>
              <span>Tank: <strong class="mono" id="kpi-tank-lvl">60.0%</strong></span>
            </div>
          </div>
        </div>

        <!-- Future Extension Ports Architectural Indicator -->
        <div class="ext-ports-bar">
          <span data-i18n="ov.ext_title">${t('ov.ext_title')}</span>
          <div class="ext-ports-list">
            <span class="ext-port-chip" data-i18n="ov.ext_wet_mix">${t('ov.ext_wet_mix')}</span>
            <span class="ext-port-chip" data-i18n="ov.ext_evap">${t('ov.ext_evap')}</span>
            <span class="ext-port-chip" data-i18n="ov.ext_pack">${t('ov.ext_pack')}</span>
            <span class="ext-port-chip" data-i18n="ov.ext_cip">${t('ov.ext_cip')}</span>
          </div>
        </div>
      </div>
    `;

    // Clickable Isolation Valves on Page 01 (stopPropagation so parent drawer does not open)
    this.container.querySelectorAll('.pid-valve[data-valve-id]').forEach((vNode) => {
      vNode.addEventListener('click', async (e) => {
        e.stopPropagation();
        if (!this.client) return;
        const vid = vNode.getAttribute('data-valve-id');
        const curOpen = this._isValveOpen(vid);
        const nextOpen = !curOpen;
        try {
          await this.client.setValve(vid, nextOpen);
          this.showToast?.(
            t('ov.valve_toggled', { id: vid, state: nextOpen ? t('common.open') : t('common.closed') }),
            nextOpen ? 'success' : 'warning'
          );
        } catch (err) {
          this.showToast?.(err.message, 'error');
        }
      });
    });

    // Clickable Fines Return Divert Pills (TOP <-> VFB)
    this.container.querySelectorAll('.fines-divert-pill[data-fines-toggle]').forEach((pill) => {
      pill.addEventListener('click', async (e) => {
        e.stopPropagation();
        if (!this.client) return;
        const line = pill.getAttribute('data-fines-toggle');
        const cur = this.lastState?.recovery_train?.fines_lines?.[line]?.divert || 'CHAMBER_TOP';
        const isVfb = cur === 'VFB' || cur === 'VFB_DIVERT';
        const nextTarget = isVfb ? 'CHAMBER_TOP' : 'VFB';
        try {
          await this.client.setFinesDivert(line, nextTarget);
          this.showToast?.(
            t('ov.fines_toggled', { line: line.replace('_', ' ').toUpperCase(), target: nextTarget }),
            'success'
          );
        } catch (err) {
          this.showToast?.(err.message, 'error');
        }
      });
    });

    // SOP Quick Startup Bar controls
    this.container.querySelector('#ov-btn-cold-start')?.addEventListener('click', async () => {
      if (!this.client) return;
      try {
        await this.client.applyPreset('COLD_STANDBY');
        await this.client.clockAction('play');
        this.sopExpandedOverride = true;
        this.showToast?.(t('sop.cold_btn'), 'info');
      } catch (err) {
        this.showToast?.(err.message, 'error');
      }
    });

    this.container.querySelector('#ov-btn-hot-prod')?.addEventListener('click', async () => {
      if (!this.client) return;
      try {
        await this.client.applyPreset('HOT_PRODUCTION');
        this.sopExpandedOverride = false;
        this.showToast?.(t('sop.hot_btn'), 'success');
      } catch (err) {
        this.showToast?.(err.message, 'error');
      }
    });

    this.container.querySelector('#ov-btn-sop-toggle')?.addEventListener('click', () => {
      const track = this.container.querySelector('#ov-sop-track');
      const currentlyVisible = track && !track.classList.contains('hidden');
      this.sopExpandedOverride = !currentlyVisible;
      if (this.lastState) this._updateSopBar(this.lastState);
    });

    this.container.querySelectorAll('[data-ov-seq]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!this.client) return;
        const seqId = btn.getAttribute('data-ov-seq');
        try {
          await this.client.startSequence(seqId);
          this.showToast?.(t('ft.seq_started', { seq: t(`seq.${seqId}`) }), 'success');
        } catch (err) {
          this.showToast?.(err.message, 'error');
        }
      });
    });

    // Click any equipment module -> open contextual detail drawer
    this.container.querySelectorAll('.eq-node').forEach((node) => {
      node.addEventListener('click', () => {
        const eqId = node.getAttribute('data-eq');
        if (eqId && this.onSelectEquipment) {
          this.onSelectEquipment(eqId);
        }
      });
    });

    // Click top Dual HPP Summary Header or Mini Balance Tanks -> jump straight to Page 02 (Feed & HPP Train)
    ['#ov-hpp-jump', '#ov-tanks-jump'].forEach((sel) => {
      this.container.querySelector(sel)?.addEventListener('click', () => {
        if (this.onNavigate) this.onNavigate('feed_train');
      });
    });
  }

  _isValveOpen(valveId) {
    const vMap = this.lastState?.valves;
    if (vMap && Object.prototype.hasOwnProperty.call(vMap, valveId)) {
      return Boolean(vMap[valveId]);
    }
    if (valveId === 'XV-101') return this.lastState?.air_train?.intake_damper_open !== false;
    if (valveId === 'XV-103') return this.lastState?.air_train?.main_steam_iso_open !== false;
    if (valveId === 'XV-501A/B') return this.lastState?.recovery_train?.exhaust_fan?.stack_dampers_open !== false;
    return true;
  }

  _updateSopBar(state) {
    const phase = state.plant_state?.phase || 'PRODUCTION';
    const seqs = state.sequences || {};
    const seqStates = seqs.states || {};
    const isProd = phase === 'PRODUCTION' && !seqs.active_sequence;
    const expanded = this.sopExpandedOverride !== null ? this.sopExpandedOverride : !isProd;

    const track = this.container.querySelector('#ov-sop-track');
    const toggleBtn = this.container.querySelector('#ov-btn-sop-toggle');
    const phasePill = this.container.querySelector('#ov-sop-phase-pill');
    if (track) track.classList.toggle('hidden', !expanded);
    if (toggleBtn) toggleBtn.textContent = expanded ? t('sop.collapse') : t('sop.expand');
    if (phasePill) {
      phasePill.textContent = isProd ? t('sop.prod_ready') : t(`phase.${phase}`) || phase;
      phasePill.className = `status-pill ${isProd ? 'normal' : phase === 'COLD_STANDBY' ? 'warning' : 'info'}`;
    }

    SOP_STARTUP_STEPS.forEach((step) => {
      const stObj = seqStates[step.id] || { status: isProd ? 'END' : 'FREE' };
      const st = stObj.status || 'FREE';
      const btn = this.container.querySelector(`#ov-sop-btn-${step.id}`);
      const meta = this.container.querySelector(`#ov-sop-st-${step.id}`);
      const rsn = this.container.querySelector(`#ov-sop-rsn-${step.id}`);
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
  }

  onLanguageChange() {
    if (this.lastState) this.update(this.lastState, this.lastConfig);
  }

  _setText(id, text, colorClass = null) {
    const el = this.container.querySelector(`#${id}`);
    if (!el) return;
    el.textContent = text;
    if (colorClass !== null) {
      el.classList.remove('ok', 'cyan', 'emerald', 'warning', 'critical');
      if (colorClass) el.classList.add(colorClass);
    }
  }

  _setRing(id, running, activeColor = '#10b981') {
    const el = this.container.querySelector(`#${id}`);
    if (!el) return;
    el.setAttribute('stroke', running ? activeColor : '#475569');
  }

  _severityClass(val, limits) {
    if (val === null || val === undefined || !limits) return 'ok';
    if ((limits.hihi != null && val >= limits.hihi) || (limits.lolo != null && val <= limits.lolo)) {
      return 'critical';
    }
    if ((limits.hi != null && val >= limits.hi) || (limits.lo != null && val <= limits.lo)) {
      return 'warning';
    }
    return 'ok';
  }

  update(state, config = null) {
    if (!state) return;
    this.lastState = state;
    if (config) this.lastConfig = config;

    const { pv = {}, quality = {}, control = {}, equipment = {}, clock = {} } = state;
    const air = state.air_train || {};
    const ft = state.feed_train || {};
    const cs = state.chamber_sfb || {};
    const vfb = state.vfb_zones || {};
    const rec = state.recovery_train || {};
    const hm = state.hammers || {};
    const alarmsCfg = this.lastConfig?.factory_profile?.alarms || {};

    // 1. Flow animation states
    const simRunning = Boolean(clock.running);
    const airRunning = air.main_intake_fan_running ?? (pv.main_air_flow_kgh > 1000);
    const feedRunning = !pv.hpp_tripped && Number(pv.feed_flow_kgh || 0) > 10;
    const sfbRunning = cs.sfb_fan_running ?? (pv.sfb_air_flow_kgh > 200);
    const vfbRunning = vfb.zone_ab?.fan_running ?? (pv.vfb_air_flow_total_kgh > 200);

    this.container.querySelectorAll('.pipe-flow').forEach((p) => {
      p.classList.toggle('paused', !simRunning);
    });
    this.container.querySelector('#ov-flow-main-air')?.classList.toggle('stopped', !airRunning);
    this.container.querySelector('#ov-flow-protect-air')?.classList.toggle('stopped', !(air.nozzle_protect_fan_running ?? airRunning));
    this.container.querySelector('#ov-flow-hp-feed')?.classList.toggle('stopped', !feedRunning);
    this.container.querySelector('#ov-flow-sfb-air')?.classList.toggle('stopped', !sfbRunning);
    this.container.querySelector('#ov-flow-vfb-ab')?.classList.toggle('stopped', !vfbRunning);
    this.container.querySelector('#ov-flow-vfb-c')?.classList.toggle('stopped', !(vfb.zone_c?.fan_running ?? vfbRunning));
    this.container.querySelector('#ov-flow-vfb-d')?.classList.toggle('stopped', !(vfb.zone_d?.fan_running ?? vfbRunning));
    this.container.querySelector('#ov-flow-sfb-vfb')?.classList.toggle('stopped', !feedRunning);
    this.container.querySelector('#ov-flow-vfb-sifter')?.classList.toggle('stopped', !feedRunning);
    this.container.querySelector('#ov-flow-exh-main')?.classList.toggle('stopped', !airRunning);
    this.container.querySelector('#ov-flow-exh-vfb')?.classList.toggle('stopped', !vfbRunning);
    this.container.querySelector('#ov-flow-cyc-bf')?.classList.toggle('stopped', !airRunning);
    this.container.querySelector('#ov-flow-bf-stack')?.classList.toggle('stopped', !(rec.exhaust_fan?.running ?? airRunning));

    // Spray plume
    const plume = this.container.querySelector('#ov-spray-cone');
    if (plume) plume.setAttribute('opacity', feedRunning ? '1' : '0.06');

    // 2. Fan Room & Main Air Train + Clickable Valves XV-101 & XV-103
    const outTemp = air.outside_temp_c ?? pv.outside_air_temp_c ?? pv.ambient_temp_c ?? 22.0;
    this._setText('ov-out-temp', `${fmt(outTemp, 1)}°C`, outTemp < 15 ? 'cyan' : 'ok');
    this._setRing('ov-hx101-box', Boolean(air.preheater_running), '#f59e0b');
    this._setRing('ov-fn101-ring', airRunning);
    this._setText('ov-fn101-vfd', `${fmt(air.main_intake_fan_vfd_pct ?? 76, 1)}%`);
    this._setText('ov-intake-rh', `${fmt(air.intake_rh_pct ?? pv.ambient_rh_pct ?? 55, 0)}%RH`);
    this._setText('ov-hr-temp', `${fmt(air.heat_recovery_out_temp_c ?? 37.7, 1)}°C`);
    this._setRing('ov-pp102-ring', air.heat_recovery_pump_running ?? airRunning);
    this._setText('ov-hr-kw', `${fmtInt(air.heat_recovery_duty_kw ?? 162)}kW`);
    this._setText('ov-s1-pct', `S1:${fmt(air.steam_valve_s1_pct ?? 75, 0)}%`);
    this._setText('ov-s2-pct', `S2:${fmt(air.steam_valve_s2_pct ?? 68, 0)}%`);

    const xv101Open = this._isValveOpen('XV-101');
    const xv101Box = this.container.querySelector('#ov-xv101-box');
    const xv101Blade = this.container.querySelector('#ov-xv101-blade');
    if (xv101Box && xv101Blade) {
      xv101Box.setAttribute('fill', xv101Open ? 'rgba(16,185,129,0.16)' : 'rgba(239,68,68,0.2)');
      xv101Box.setAttribute('stroke', xv101Open ? '#10b981' : '#ef4444');
      xv101Blade.setAttribute('stroke', xv101Open ? '#10b981' : '#ef4444');
      xv101Blade.setAttribute('x1', xv101Open ? '24' : '32');
      xv101Blade.setAttribute('y1', xv101Open ? '72' : '60');
      xv101Blade.setAttribute('x2', xv101Open ? '40' : '32');
      xv101Blade.setAttribute('y2', xv101Open ? '72' : '84');
    }

    const xv103Open = this._isValveOpen('XV-103');
    const xv103Box = this.container.querySelector('#ov-xv103-box');
    const xv103Dot = this.container.querySelector('#ov-xv103-dot');
    const xv103St = this.container.querySelector('#ov-xv103-st');
    if (xv103Box && xv103Dot && xv103St) {
      xv103Box.setAttribute('fill', xv103Open ? 'rgba(16,185,129,0.16)' : 'rgba(239,68,68,0.2)');
      xv103Box.setAttribute('stroke', xv103Open ? '#10b981' : '#ef4444');
      xv103Dot.setAttribute('fill', xv103Open ? '#10b981' : '#ef4444');
      xv103St.setAttribute('fill', xv103Open ? '#10b981' : '#fca5a5');
      xv103St.textContent = xv103Open ? t('common.open') : t('common.closed');
    }

    this._setText('ov-main-flow', `${fmtInt(pv.main_air_flow_kgh)}`);
    this._setText('ov-main-temp', `${fmt(pv.main_air_temp_c, 1)}°C`, this._severityClass(pv.main_air_temp_c, alarmsCfg.main_air_temp_c));

    this._setRing('ov-fn102-ring', air.fan_room_fan_running ?? true);
    this._setText('ov-fn102-vfd', `${fmt(air.fan_room_fan_vfd_pct ?? 58, 1)}%`);
    this._setText('ov-fr-press', `${fmt(air.fan_room_pressure_mbar ?? pv.fan_room_pressure_mbar ?? 0.25, 2)} mbar`);
    this._setText('ov-fr-temp', `${fmt(air.fan_room_temp_c ?? pv.fan_room_temp_c ?? 23.5, 1)} °C`);

    this._setRing('ov-fn104-ring', air.nozzle_protect_fan_running ?? true, '#38bdf8');
    this._setText(
      'ov-fn104-read',
      `${fmt(air.nozzle_protect_fan_vfd_pct ?? 55, 0)}% · ${fmt(air.nozzle_protect_temp_c ?? 28, 1)}°C · Dmp ${fmt(air.nozzle_protect_damper_pct ?? 45, 0)}%`
    );

    // 3. Top Center Dual HPP Summary Header
    const hpp2 = ft.hpps?.['2'] || { running: !pv.hpp_tripped, discharge_bar: pv.hpp_pressure_bar, vfd_pct: 62, tripped: pv.hpp_tripped };
    const hpp1 = ft.hpps?.['1'] || { running: false, discharge_bar: 0, vfd_pct: 0, tripped: false };
    const updateHppMini = (idx, h) => {
      const bg = this.container.querySelector(`#ov-hpp${idx}-bg`);
      const st = this.container.querySelector(`#ov-hpp${idx}-st`);
      const val = this.container.querySelector(`#ov-hpp${idx}-val`);
      const vfd = this.container.querySelector(`#ov-hpp${idx}-vfd`);
      const tripped = Boolean(h.tripped);
      const run = Boolean(h.running) && !tripped;
      if (bg) {
        bg.setAttribute('fill', tripped ? 'rgba(239,68,68,0.18)' : run ? '#0f2321' : '#0f1722');
        bg.setAttribute('stroke', tripped ? '#ef4444' : run ? '#10b981' : '#2c3e52');
      }
      if (st) {
        st.textContent = tripped ? 'TRIP' : run ? 'RUN' : 'STBY';
        st.setAttribute('fill', tripped ? '#ef4444' : run ? '#10b981' : '#647b96');
      }
      if (val) {
        val.textContent = `${fmt(h.discharge_bar, 1)} bar`;
        val.setAttribute('fill', tripped ? '#fca5a5' : run ? '#e6edf5' : '#8da2bc');
      }
      if (vfd) {
        vfd.textContent = `${fmt(h.vfd_pct, 0)}%`;
        vfd.setAttribute('fill', run ? '#38bdf8' : '#647b96');
      }
    };
    updateHppMini(2, hpp2);
    updateHppMini(1, hpp1);

    // 4. Main Drying Chamber + Hammers
    const activeLine = ft.active_line ?? 2;
    const openCount = ft.nozzle_manifolds?.[String(activeLine)]?.open_count ?? pv.active_nozzles ?? 6;
    this._setText('ov-nozzle-summary', `L${activeLine} · ${openCount}/8 · ${fmt(pv.droplet_smd_um, 1)} µm`);

    const exhSev = this._severityClass(pv.exhaust_temp_c, alarmsCfg.exhaust_temp_c);
    this._setText('ov-tt301a', `${fmt(cs.exhaust_temp_1_c ?? pv.exhaust_temp_1_c ?? pv.exhaust_temp_c, 1)} °C`, exhSev === 'ok' ? 'cyan' : exhSev);
    this._setText('ov-tt301b', `${fmt(cs.exhaust_temp_2_c ?? pv.exhaust_temp_2_c ?? pv.exhaust_temp_c, 1)} °C`, exhSev === 'ok' ? 'cyan' : exhSev);
    this._setText('ov-exh-hero-sp', `SP ${fmt(control.setpoints?.exhaust_temp_sp_c ?? 85.0, 1)}°C`);
    const heroGrp = this.container.querySelector('#ov-exh-hero-group');
    if (heroGrp) {
      heroGrp.classList.toggle('alarm-warning', exhSev === 'warning');
      heroGrp.classList.toggle('alarm-critical', exhSev === 'critical');
    }

    const chVac = cs.chamber_pressure_mbar ?? pv.chamber_pressure_mbar ?? -1.2;
    const vacSev = this._severityClass(chVac, alarmsCfg.chamber_pressure_mbar);
    this._setText('ov-pt301', `${fmt(chVac, 2)} mbar`, vacSev === 'ok' ? 'cyan' : vacSev);
    this._setText('ov-exh-rh', `${fmt(pv.exhaust_rh_pct, 1)} %`, this._severityClass(pv.exhaust_rh_pct, alarmsCfg.exhaust_rh_pct));
    const exhHum = rec.exhaust_abs_humidity_g_kg ?? pv.exhaust_humidity_g_kg ?? 44.6;
    this._setText('ov-exh-hum', `${fmt(exhHum, 1)} g/kg`, 'cyan');
    this._setText('ov-x-ch', `${fmt(pv.chamber_exit_moisture_pct, 2)} %`);

    // Mini Dual Balance Tanks (TK-201 / TK-202)
    [1, 2].forEach((n) => {
      const tk = ft.tanks?.[String(n)] || {
        level_pct: n === 2 ? pv.active_tank_level_pct ?? pv.balance_tank_level_pct ?? 60 : 65,
        status: (ft.active_tank ?? 2) === n ? 'IN_USE' : 'STANDBY',
      };
      const lvl = Math.max(0, Math.min(100, Number(tk.level_pct ?? 0)));
      const h = Math.round((lvl / 100) * 62);
      const fillEl = this.container.querySelector(`#ov-mini-tk${n}-fill`);
      if (fillEl) {
        fillEl.setAttribute('y', String(218 - h));
        fillEl.setAttribute('height', String(h));
        fillEl.setAttribute('fill', lvl <= 6 ? '#ef4444' : lvl <= 20 ? '#f59e0b' : '#eab308');
      }
      this._setText(`ov-mini-tk${n}-lvl`, `${fmt(lvl, 0)}%`);
      const st = tk.status || ((ft.active_tank ?? 2) === n ? 'IN_USE' : 'STANDBY');
      const stEl = this.container.querySelector(`#ov-mini-tk${n}-st`);
      if (stEl) {
        stEl.textContent = st;
        stEl.setAttribute('fill', st === 'IN_USE' ? '#10b981' : '#8da2bc');
      }
    });

    const lampDot = this.container.querySelector('#ov-lamp-dot');
    if (lampDot) lampDot.setAttribute('fill', cs.inspection_lamp_on === false ? '#334155' : '#fef08a');

    // Hammers animation
    const updateHammer = (elId, stId, hObj, countFallback) => {
      const g = this.container.querySelector(`#${elId}`);
      if (!g) return;
      const enabled = hObj ? Boolean(hObj.enabled) : true;
      const pulsing = hObj ? Boolean(hObj.pulsing) : false;
      g.classList.toggle('disabled', !enabled);
      g.classList.toggle('pulsing', enabled && pulsing);
      if (stId) {
        this._setText(stId, enabled ? (pulsing ? t('common.pulsing') : `ON (${hObj?.count ?? countFallback}x)`) : 'OFF');
      }
    };
    updateHammer('ov-hm301-group', 'ov-hm301-st', hm.chamber_cones, 4);
    updateHammer('ov-hm501-group', null, hm.cyclones, 5);
    updateHammer('ov-hm502-group', null, hm.bag_filter, 4);

    // 5. Integrated SFB
    this._setRing('ov-fn302-ring', sfbRunning);
    this._setText('ov-fn302-vfd', `${fmt(cs.sfb_fan_vfd_pct ?? 68, 0)}%`);
    this._setText('ov-tv302-pct', `${fmt(cs.sfb_steam_valve_pct ?? 44, 0)}%`);
    this._setText('ov-sfb-flow', `${fmtInt(pv.sfb_air_flow_kgh)} kg/h`);
    this._setText('ov-sfb-tair', `${fmt(pv.sfb_air_temp_c, 1)} °C`);
    this._setText('ov-sfb-dp', `${fmt(cs.sfb_bed_dp_mbar ?? pv.sfb_bed_dp_mbar ?? 9.5, 1)} mbar`);
    const sfbLo = cs.sfb_lower_temp_c ?? pv.sfb_lower_temp_c ?? 67.5;
    const sfbUp = cs.sfb_upper_temp_c ?? pv.sfb_upper_temp_c ?? 62.5;
    const sfbDt = cs.sfb_temp_diff_c ?? pv.sfb_temp_diff_c ?? (sfbLo - sfbUp);
    this._setText('ov-sfb-lo-up', `${fmt(sfbLo, 1)} / ${fmt(sfbUp, 1)}°C`);
    this._setText('ov-sfb-dt-x', `ΔT ${fmt(sfbDt, 1)}°C · X ${fmt(pv.sfb_exit_moisture_pct, 2)}%`, this._severityClass(sfbDt, alarmsCfg.sfb_temp_diff_c));
    this._setRing('ov-rv302-ring', cs.sfb_rotary_valve_running ?? feedRunning);
    this._setText('ov-sfb-gate', `Gate ${fmt(cs.sfb_discharge_gate_pct ?? 62, 0)}%`);

    // 6. 4-Zone VFB + Sifters + Powder Outlet
    const zab = vfb.zone_ab || {};
    const zc = vfb.zone_c || {};
    const zd = vfb.zone_d || {};
    this._setRing('ov-fn401-ring', zab.fan_running ?? vfbRunning);
    this._setText('ov-vab-vfd', `${fmt(zab.fan_vfd_pct ?? 66, 0)}% · TV ${fmt(zab.steam_valve_pct ?? 38, 0)}%`);
    this._setText('ov-vab-q', `${fmtInt(zab.flow_kgh ?? pv.vfb_z1_flow_kgh)} kg/h`);
    this._setText('ov-vab-t', `${fmt(zab.temp_c ?? pv.vfb_z1_temp_c, 1)} °C`);
    this._setText('ov-vab-dp', `ΔP ${fmt(zab.bed_dp_mbar ?? 4.2, 1)} mbar`);
    this._setText('ov-vab-x', `${fmt(zab.exit_moisture_pct ?? pv.vfb_z1_moisture_pct, 2)}%`);

    this._setRing('ov-fn402-ring', zc.fan_running ?? vfbRunning);
    this._setText('ov-vc-vfd', `${fmt(zc.fan_vfd_pct ?? 61, 0)}% · TV ${fmt(zc.steam_valve_pct ?? 24, 0)}%`);
    this._setText('ov-vc-q', `${fmtInt(zc.flow_kgh ?? pv.vfb_z2_flow_kgh)} kg/h`);
    this._setText('ov-vc-t', `${fmt(zc.temp_c ?? pv.vfb_z2_temp_c, 1)} °C`);
    this._setText('ov-vc-dp', `ΔP ${fmt(zc.bed_dp_mbar ?? 3.8, 1)} mbar`);
    this._setText('ov-vc-x', `${fmt(zc.exit_moisture_pct ?? pv.vfb_z2_moisture_pct, 2)}%`);

    this._setRing('ov-fn403-ring', zd.fan_running ?? vfbRunning, '#38bdf8');
    this._setText('ov-vd-vfd', `${fmt(zd.fan_vfd_pct ?? 70, 0)}% · CW ${fmt(zd.cw_valve_pct ?? 42, 0)}%`);
    this._setText('ov-vd-q', `${fmtInt(zd.flow_kgh ?? pv.vfb_z3_flow_kgh)} kg/h`);
    this._setText('ov-vd-t', `${fmt(zd.temp_c ?? pv.vfb_z3_temp_c, 1)} °C`);
    this._setText('ov-vd-dp', `ΔP ${fmt(zd.bed_dp_mbar ?? 4.6, 1)} mbar`);
    this._setText('ov-vd-x', `${fmt(zd.exit_moisture_pct ?? pv.powder_moisture_pct, 2)}%`);

    this._setRing('ov-mt401-dot', vfb.vibrator_running ?? vfbRunning);
    this._setText('ov-mt401-vfd', `${fmt(vfb.vibrator_vfd_pct ?? 72, 0)}%`);
    this._setText('ov-lc-st', vfb.lecithin_dosing_enabled ? 'ON' : 'OFF');
    this.container.querySelector('#ov-sf1-dot')?.setAttribute('fill', vfb.sifters?.['1']?.running === false ? '#475569' : '#10b981');
    this.container.querySelector('#ov-sf2-dot')?.setAttribute('fill', vfb.sifters?.['2']?.running === false ? '#475569' : '#10b981');

    // Powder Outlet
    const onSpec = quality.product_status === 'ON_SPEC';
    const moistSev = this._severityClass(pv.powder_moisture_pct, alarmsCfg.powder_moisture_pct);
    const poutSev = this._severityClass(pv.powder_outlet_temp_c, alarmsCfg.powder_outlet_temp_c);
    this._setText('ov-pow-rate', `${fmtInt(quality.powder_production_kgh)} kg/h`);
    this._setText('ov-pow-moist', `${fmt(pv.powder_moisture_pct, 2)} %`, moistSev === 'ok' ? 'emerald' : moistSev);
    this._setText('ov-pow-temp', `${fmt(pv.powder_outlet_temp_c, 1)} °C`, poutSev);
    const specBox = this.container.querySelector('#ov-spec-box');
    const specTxt = this.container.querySelector('#ov-spec-txt');
    if (specBox && specTxt) {
      specBox.setAttribute('fill', onSpec ? 'rgba(16,185,129,0.16)' : 'rgba(239,68,68,0.2)');
      specBox.setAttribute('stroke', onSpec ? 'rgba(16,185,129,0.5)' : 'rgba(239,68,68,0.65)');
      specTxt.setAttribute('fill', onSpec ? '#10b981' : '#fca5a5');
      specTxt.textContent = onSpec ? t('common.on_spec') : t('common.off_spec');
    }

    // 7. 5-Cyclones, 6 Rotary Valves & 3 Fines Lines
    const cycDpMbar = rec.cyclones?.[0]?.dp_mbar ?? (Number(pv.cyclone_dp_pa || 1150) / 100);
    this._setText('ov-cyc-dp', `${fmt(cycDpMbar, 1)} mbar`);
    const rvs = rec.rotary_valves || {};
    ['RV-1', 'RV-2', 'RV-3', 'RV-4', 'RV-5', 'RV-6'].forEach((rvTag) => {
      this._setRing(`ov-${rvTag.toLowerCase()}`, rvs[rvTag] !== false && airRunning);
    });

    const fl = rec.fines_lines || {};
    const la = fl.line_a || {};
    const lb = fl.line_b || {};
    const lc = fl.line_c || {};
    const pa = la.pressure_mbar ?? pv.fines_line_a_pressure_mbar ?? 42.0;
    const pb = lb.pressure_mbar ?? pv.fines_line_b_pressure_mbar ?? 42.0;
    const pc = lc.pressure_mbar ?? pv.fines_line_c_pressure_mbar ?? 40.5;
    this._setText('ov-fin-pa', `${fmt(pa, 1)} mbar`, this._severityClass(pa, alarmsCfg.fines_line_a_pressure_mbar));
    this._setText('ov-fin-pb', `${fmt(pb, 1)} mbar`);
    this._setText('ov-fin-pc', `${fmt(pc, 1)} mbar`);
    this._setText('ov-fin-tot', `${fmt(pv.fines_return_flow_kgh, 1)} kg/h`);

    const shortDiv = (d) => (d === 'CHAMBER_MID' ? 'MID' : d === 'VFB' || d === 'VFB_DIVERT' ? 'VFB-D' : 'TOP');
    this._setRing('ov-bla-dot', la.running !== false);
    this._setRing('ov-blb-dot', lb.running !== false);
    this._setRing('ov-blc-dot', lc.running !== false);
    this._setText('ov-bla-info', `${fmt(la.vfd_pct ?? 65, 0)}% · ${fmt(la.heater_temp_c ?? 45, 0)}°C`);
    this._setText('ov-blb-info', `${fmt(lb.vfd_pct ?? 65, 0)}% · ${fmt(lb.heater_temp_c ?? 45, 0)}°C`);
    this._setText('ov-blc-info', `${fmt(lc.vfd_pct ?? 60, 0)}% · ${fmt(lc.heater_temp_c ?? 42, 0)}°C`);

    [
      { key: 'line_a', d: la.divert },
      { key: 'line_b', d: lb.divert },
      { key: 'line_c', d: lc.divert },
    ].forEach(({ key, d }) => {
      const sd = shortDiv(d);
      const isVfb = sd === 'VFB-D';
      const bg = this.container.querySelector(`#ov-fin-bg-${key}`);
      const txt = this.container.querySelector(`#ov-fin-txt-${key}`);
      if (bg && txt) {
        bg.setAttribute('fill', isVfb ? 'rgba(56,189,248,0.2)' : 'rgba(16,185,129,0.18)');
        bg.setAttribute('stroke', isVfb ? '#38bdf8' : '#10b981');
        txt.setAttribute('fill', isVfb ? '#38bdf8' : '#10b981');
        txt.textContent = sd;
      }
    });

    // Divert pipe animation highlighting
    const divs = [la.divert, lb.divert, lc.divert].map(shortDiv);
    const anyTop = divs.includes('TOP') || !fl.line_a;
    const anyMid = divs.includes('MID');
    const anyVfb = divs.includes('VFB-D');
    this.container.querySelector('#ov-flow-fines-a')?.classList.toggle('stopped', la.running === false);
    this.container.querySelector('#ov-flow-fines-b')?.classList.toggle('stopped', lb.running === false);
    this.container.querySelector('#ov-flow-fines-c')?.classList.toggle('stopped', lc.running === false);
    this.container.querySelector('#ov-flow-fines-top')?.classList.toggle('stopped', !anyTop || !airRunning);
    this.container.querySelector('#ov-flow-fines-mid')?.classList.toggle('stopped', !anyMid || !airRunning);
    this.container.querySelector('#ov-pipe-fines-mid')?.setAttribute('opacity', anyMid ? '1' : '0.25');
    this.container.querySelector('#ov-flow-fines-vfb')?.classList.toggle('stopped', !anyVfb || !airRunning);
    this.container.querySelector('#ov-pipe-fines-vfb')?.setAttribute('opacity', anyVfb ? '1' : '0.25');

    // 8. Bag Filter (BF-01), Rework Cyclone & Exhaust Fan
    const bf = rec.bag_filter || {};
    const bfDp = bf.dp_mbar ?? pv.bagfilter_dp_mbar ?? 0.9;
    const bfPulse = bf.pulse_air_bar ?? pv.bagfilter_pulse_air_bar ?? 5.0;
    const bfBot = bf.bottom_temp_c ?? pv.bagfilter_bottom_temp_c ?? 52.0;
    const bfOutT = bf.outlet_temp_c ?? pv.bagfilter_outlet_temp_c ?? 76.9;
    const bfOutRh = bf.outlet_rh_pct ?? pv.bagfilter_outlet_rh_pct ?? 13.8;
    const bfDpSev = this._severityClass(bfDp, alarmsCfg.bagfilter_dp_mbar);
    const bfPulseSev = this._severityClass(bfPulse, alarmsCfg.bagfilter_pulse_air_bar);
    const bfBotSev = this._severityClass(bfBot, alarmsCfg.bagfilter_bottom_temp_c);

    this._setText('ov-bf-dp', `${fmt(bfDp, 2)} mbar`, bfDpSev);
    this._setText('ov-bf-pulse', `${fmt(bfPulse, 2)} bar`, bfPulseSev === 'ok' ? 'cyan' : bfPulseSev);
    const boostOn = Boolean(bf.pulse_boost_active || control.setpoints?.bagfilter_pulse_boost);
    this.container.querySelector('#ov-bf-boost-pill')?.setAttribute('opacity', boostOn ? '1' : '0');
    this.container.querySelector('#ov-bf-boost-txt')?.setAttribute('opacity', boostOn ? '1' : '0');

    this._setText('ov-bf-bot-t', `${fmt(bfBot, 1)} °C`, bfBotSev === 'ok' ? 'emerald' : bfBotSev);
    this._setText('ov-bf-bot-st', `HX/FN-502 ${bf.bottom_heater_running === false ? 'OFF' : 'ON'}`);
    this._setText('ov-bf-out', `${fmt(bfOutT, 1)}°C · ${fmt(bfOutRh, 1)}%`);
    const bfHum = bf.outlet_abs_humidity_g_kg ?? (Number(rec.exhaust_abs_humidity_g_kg ?? pv.exhaust_humidity_g_kg ?? 44.6) * 0.86);
    this._setText('ov-bf-hum', `${fmt(bfHum, 1)} g/kg`, 'cyan');
    this._setText('ov-rw-flow', `${fmt(bf.rework_flow_kgh ?? quality.stack_powder_loss_kgh ?? 1.06, 2)} kg/h`);

    // Rework Hopper TK-501
    const rwLvl = Math.max(0, Math.min(100, Number(bf.rework_hopper_level_pct ?? 24.0)));
    const rwFill = this.container.querySelector('#ov-tk501-fill');
    if (rwFill) rwFill.setAttribute('width', String(Math.round((rwLvl / 100) * 90)));
    this._setText('ov-tk501-lvl', `${fmt(rwLvl, 1)}%`);
    const rwTrans = bf.rework_transport_running !== false;
    const rwTrEl = this.container.querySelector('#ov-tk501-tr');
    if (rwTrEl) {
      rwTrEl.textContent = rwTrans ? t('common.on') : t('common.off');
      rwTrEl.setAttribute('fill', rwTrans ? '#10b981' : '#647b96');
    }

    const exhFan = rec.exhaust_fan || {};
    this._setRing('ov-fn501-ring', exhFan.running !== false && airRunning);
    this._setText('ov-fn501-vfd', `FN-501 ${fmt(exhFan.vfd_pct ?? 74, 0)}%`);
    const stackOpen = this._isValveOpen('XV-501A/B');
    const stackBox = this.container.querySelector('#ov-stack-box');
    const stackDmp = this.container.querySelector('#ov-stack-dmp');
    if (stackBox && stackDmp) {
      stackBox.setAttribute('fill', stackOpen ? 'rgba(16,185,129,0.16)' : 'rgba(239,68,68,0.2)');
      stackBox.setAttribute('stroke', stackOpen ? '#10b981' : '#ef4444');
      stackDmp.setAttribute('stroke', stackOpen ? '#10b981' : '#ef4444');
      stackDmp.setAttribute('x1', stackOpen ? '1310' : '1324');
      stackDmp.setAttribute('y1', stackOpen ? '37' : '25');
      stackDmp.setAttribute('x2', stackOpen ? '1338' : '1324');
      stackDmp.setAttribute('y2', stackOpen ? '37' : '49');
    }

    // Update Compact SOP Startup Stepper
    this._updateSopBar(state);

    // 9. Equipment alarm outlines on SVG
    Object.entries(equipment).forEach(([eqId, info]) => {
      const nodes = this.container.querySelectorAll(`.eq-node[data-eq="${eqId}"]`);
      nodes.forEach((node) => {
        node.classList.remove('alarm-warning', 'alarm-critical');
        if (info.alarm_level === 'CRITICAL') {
          node.classList.add('alarm-critical');
          node.querySelector('.eq-alarm-dot')?.setAttribute('fill', '#ef4444');
        } else if (info.alarm_level === 'WARNING') {
          node.classList.add('alarm-warning');
          node.querySelector('.eq-alarm-dot')?.setAttribute('fill', '#f59e0b');
        }
      });
    });
    // Also mirror Bag Filter alarms onto ov-eq-bag_filter (in case backend maps bagfilter alarms to cyclone or bag_filter)
    const bfNode = this.container.querySelector('#ov-eq-bag_filter');
    if (bfNode && !equipment.bag_filter) {
      const bfSev = bfDpSev === 'critical' || bfPulseSev === 'critical' || bfBotSev === 'critical'
        ? 'critical'
        : bfDpSev === 'warning' || bfPulseSev === 'warning' || bfBotSev === 'warning'
          ? 'warning'
          : 'ok';
      bfNode.classList.toggle('alarm-critical', bfSev === 'critical');
      bfNode.classList.toggle('alarm-warning', bfSev === 'warning');
    }

    // 10. Bottom 4 KPI Tiles
    this._setText('kpi-exh-temp', fmt(pv.exhaust_temp_c, 1));
    this._setText('kpi-exh-sp', `SP ${fmt(control.setpoints?.exhaust_temp_sp_c, 1)} °C`);
    this._setText('kpi-ch-vac', `${fmt(chVac, 2)} mbar`);
    this._setText('kpi-exh-rh', `${fmt(pv.exhaust_rh_pct, 1)}%`);
    this._setCardSeverity(
      'kpi-exhaust-card',
      exhSev === 'critical' || vacSev === 'critical' ? 'critical' : exhSev === 'warning' || vacSev === 'warning' ? 'warning' : 'normal'
    );

    const hppSev = pv.hpp_tripped ? 'critical' : this._severityClass(pv.hpp_pressure_bar, alarmsCfg.hpp_pressure_bar);
    const lubeBar = pv.hpp_lube_oil_pressure_bar ?? 3.5;
    const lubeSev = this._severityClass(lubeBar, alarmsCfg.hpp_lube_oil_pressure_bar);
    this._setText('kpi-hpp-val', fmt(pv.hpp_pressure_bar, 1));
    this._setText('kpi-nozzle-tag', `${control.setpoints?.nozzle_config || '6x_std'} · L${activeLine}`);
    this._setText('kpi-atom-val', fmt(pv.atomization_index, 1));
    this._setText('kpi-lube-val', `${fmt(lubeBar, 2)} bar`);
    this._setCardSeverity(
      'kpi-hpp-card',
      hppSev === 'critical' || lubeSev === 'critical' ? 'critical' : hppSev === 'warning' || lubeSev === 'warning' ? 'warning' : 'normal'
    );

    this._setText('kpi-moist-val', fmt(pv.powder_moisture_pct, 2));
    this._setText('kpi-pout-temp', `${fmt(pv.powder_outlet_temp_c, 1)} °C`);
    this._setText('kpi-sfb-dt', `${fmt(sfbDt, 1)} °C`);
    const specPill = this.container.querySelector('#kpi-spec-pill');
    if (specPill) {
      specPill.textContent = onSpec ? t('common.on_spec') : t('common.off_spec');
      specPill.className = `status-pill ${onSpec ? 'on-spec' : 'off-spec'}`;
    }
    this._setCardSeverity(
      'kpi-powder-card',
      !onSpec || moistSev === 'critical' || poutSev === 'critical' ? 'critical' : moistSev === 'warning' || poutSev === 'warning' ? 'warning' : 'normal'
    );

    const activeTankLvl = pv.active_tank_level_pct ?? pv.balance_tank_level_pct ?? 60.0;
    const tankSev = this._severityClass(activeTankLvl, alarmsCfg.active_tank_level_pct);
    this._setText('kpi-rate-val', fmtInt(quality.powder_production_kgh));
    this._setText('kpi-eff-val', `Eff ${fmt(quality.thermal_efficiency_pct, 1)}%`);
    this._setText('kpi-bf-dp', `${fmt(bfDp, 2)} mbar`);
    this._setText('kpi-tank-lvl', `${fmt(activeTankLvl, 1)}%`);
    this._setCardSeverity(
      'kpi-output-card',
      bfDpSev === 'critical' || tankSev === 'critical' ? 'critical' : bfDpSev === 'warning' || tankSev === 'warning' ? 'warning' : 'normal'
    );
  }

  _setCardSeverity(id, sev) {
    const el = this.container.querySelector(`#${id}`);
    if (!el) return;
    el.classList.remove('warning', 'critical');
    if (sev === 'warning' || sev === 'critical') el.classList.add(sev);
  }
}
