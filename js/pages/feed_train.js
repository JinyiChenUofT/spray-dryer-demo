/**
 * Page 02: Feed, Dual Balance Tanks, Dual HPEX, Dual HPP & Dual 8-Lance Nozzles P&ID
 * Full-Plant V0.2 2D Interactive SVG Schematic (viewBox="0 0 1380 650")
 * Features:
 * - Upstream EVA 1 / EVA 2 / WS / CIP valve routing matrix
 * - Dual Balance Tanks (TK-201 & TK-202) with live level fill, agitators, CIP spray balls,
 *   plus embedded interactive Feed Shift Initial & Feed Shift On buttons
 * - Dual Feed Transfer Pumps (PP-201/202) & Dual Plate Pre-Heaters (HPEX-1/2)
 * - Dual Duplex Inline Strainers (FLT-2 / FLT-1) with Inlet/Outlet/ΔP, Flowmeter, Density Meter
 *   plus embedded interactive Swap HPP button
 * - Dual High-Pressure Pumps (HPP-2 Top & HPP-1 Bottom) with VFD, Lube Oil, Cooling Pump,
 *   Stage 1 & Stage 2 gauges, Discharge bar, Manifold temp & Run Hours
 * - Dual 8-Lance Nozzle Manifolds (16 individually clickable pneumatic lance valves!)
 */

import { t, pick, fmt, fmtInt, escapeHtml } from '../i18n.js';

const DEFAULT_CIP_PROGRAMS = [
  { id: 'cip_feed_sys', label_en: 'Feed System CIP', label_zh: '物料系统清洗', status: 'INTLOCK' },
  { id: 'cip_single_tank', label_en: 'Single Balance Tank CIP', label_zh: '单罐清洗程序', status: 'INTLOCK' },
  { id: 'cip_tank_loop', label_en: 'Dual Tank Loop CIP', label_zh: '物料罐组清洗', status: 'INTLOCK' },
  { id: 'cip_lances', label_en: 'Feed Lines & Lances CIP', label_zh: '物料管线与喷枪清洗', status: 'INTLOCK' },
  { id: 'cip_recovery', label_en: 'Recovery Tank & Line CIP', label_zh: '回收罐及管线清洗', status: 'INTLOCK' },
  { id: 'cip_evap_hw', label_en: 'Evaporator Hot Water Flush', label_zh: '蒸发器热水罐清洗', status: 'INTLOCK' },
];

export class FeedTrainPage {
  constructor(container, { client, showToast, onSelectEquipment, onNavigate }) {
    this.container = container;
    this.client = client;
    this.showToast = showToast;
    this.onSelectEquipment = onSelectEquipment;
    this.onNavigate = onNavigate;
    this.lastState = null;
    this.lastConfig = null;
    this.renderShell();
  }

  _renderNozzleManifoldSvg(lineNum, startY) {
    const lances = [1, 2, 3, 4, 5, 6, 7, 8];
    const startX = 918;
    const pitch = 50;
    const headerY = startY + 20;
    const chamberY = startY + 82;
    const cipY = startY + 126;

    return `
      <g id="ft-manifold-l${lineNum}">
        <!-- Manifold Frame -->
        <rect x="862" y="${startY - 6}" width="504" height="142" rx="5" fill="#121d2b" stroke="#2d435e" stroke-width="1.3"/>
        <text x="874" y="${startY + 9}" fill="#8da2bc" font-size="9" font-weight="700" class="mono">
          NZ-L${lineNum} · NOZZLE MANIFOLD LINE ${lineNum} (CLICK LANCE #1–#8)
        </text>
        <text id="ft-l${lineNum}-count" x="1354" y="${startY + 9}" fill="#38bdf8" font-size="9" font-weight="700" text-anchor="end" class="mono">0/8 OPEN</text>

        <!-- High-pressure supply header pipe -->
        <path class="pipe-base" d="M 884 ${headerY} L ${startX + 7 * pitch} ${headerY}" stroke="#443a15" stroke-width="5"/>
        <path id="ft-flow-l${lineNum}-hdr" class="pipe-flow" d="M 884 ${headerY} L ${startX + 7 * pitch} ${headerY}" stroke="#eab308" stroke-width="2.2"/>

        <!-- Chamber roof receiver bar -->
        <rect x="894" y="${chamberY}" width="408" height="28" rx="3" fill="#1b293b" stroke="#446080" stroke-width="1.2"/>
        <text x="1098" y="${chamberY + 23}" fill="#7f97b4" font-size="8.5" font-weight="700" text-anchor="middle" class="mono">
          SPRAY CHAMBER ROOF HEADER — LINE ${lineNum}
        </text>

        <!-- CIP Return Line -->
        <path d="M 1302 ${chamberY + 14} L 1346 ${chamberY + 14} L 1346 ${cipY} L 876 ${cipY}" fill="none" stroke="#6b3b82" stroke-width="2.4"/>
        <text x="1348" y="${cipY - 5}" fill="#c084fc" font-size="8" text-anchor="end" class="mono">CIP RET</text>

        <!-- 8 Individually Clickable Pneumatic Lance Valves -->
        ${lances
          .map((num, idx) => {
            const cx = startX + idx * pitch;
            return `
              <g class="nozzle-lance" data-line="${lineNum}" data-lance="${num}" id="ft-lance-${lineNum}-${num}">
                <title>Line ${lineNum} Nozzle #${num} — Click to toggle</title>
                <!-- Hit area -->
                <rect x="${cx - 18}" y="${headerY}" width="36" height="86" fill="transparent"/>
                <!-- Drop stem -->
                <line x1="${cx}" y1="${headerY}" x2="${cx}" y2="${chamberY}" stroke="#475569" stroke-width="2.2"/>
                <!-- Pneumatic Valve Bowtie -->
                <polygon class="lance-valve" id="ft-lv-${lineNum}-${num}"
                         points="${cx - 10},${headerY + 18} ${cx + 10},${headerY + 18} ${cx},${headerY + 30} ${cx + 10},${headerY + 42} ${cx - 10},${headerY + 42} ${cx},${headerY + 30}"
                         fill="#1e293b" stroke="#64748b" stroke-width="1.3"/>
                <!-- Lance Number Badge -->
                <circle cx="${cx}" cy="${headerY + 54}" r="7.5" fill="#0d1520" stroke="#334a66" stroke-width="1"/>
                <text x="${cx}" y="${headerY + 57}" fill="#e6edf5" font-size="8.5" font-weight="700" text-anchor="middle" class="mono">${num}</text>
                <!-- Active Spray Plume Arrow (compact so it stays cleanly above roof header label) -->
                <polygon class="lance-spray" id="ft-ls-${lineNum}-${num}"
                         points="${cx},${chamberY + 1} ${cx - 6},${chamberY + 11} ${cx + 6},${chamberY + 11}"
                         fill="#eab308" opacity="0.1"/>
              </g>
            `;
          })
          .join('')}
      </g>
    `;
  }

  _renderHppBlockSvg(hppNum, startY) {
    return `
      <g class="eq-node" data-eq="hpp" id="ft-hpp-block-${hppNum}">
        <rect class="eq-outline" id="ft-hpp${hppNum}-frame" x="862" y="${startY}" width="504" height="128" rx="5" fill="#131f2e" stroke="#37516e" stroke-width="1.5"/>
        <text x="874" y="${startY + 17}" fill="#e6edf5" font-size="10" font-weight="700" class="mono">
          HPP-${hppNum} · HIGH PRESSURE PUMP (LINE ${hppNum})
        </text>
        <rect id="ft-hpp${hppNum}-pill-bg" x="1264" y="${startY + 5}" width="92" height="18" rx="3" fill="#0e1722" stroke="#334a66"/>
        <text id="ft-hpp${hppNum}-pill-txt" x="1310" y="${startY + 17}" fill="#8da2bc" font-size="9" font-weight="700" text-anchor="middle" class="mono">STANDBY</text>

        <!-- Main Pump VFD Circle -->
        <circle id="ft-hpp${hppNum}-ring" cx="908" cy="${startY + 62}" r="22" fill="#0d1520" stroke="#475569" stroke-width="2"/>
        <polygon points="900,${startY + 52} 920,${startY + 62} 900,${startY + 72}" fill="#38bdf8" opacity="0.85"/>
        <text x="908" y="${startY + 100}" fill="#8da2bc" font-size="8.5" text-anchor="middle" class="mono">VFD</text>
        <text id="ft-hpp${hppNum}-vfd" x="908" y="${startY + 114}" fill="#38bdf8" font-size="10.5" font-weight="700" text-anchor="middle" class="mono">0.0%</text>

        <!-- Aux Lube Oil Pump & Cooling Water Pump -->
        <rect x="948" y="${startY + 28}" width="132" height="42" rx="3" fill="#0f1824" stroke="#283b52"/>
        <circle id="ft-hpp${hppNum}-lube-dot" cx="962" cy="${startY + 42}" r="5.5" fill="#475569"/>
        <text x="973" y="${startY + 45}" fill="#8da2bc" font-size="8.5" class="mono">PP-24${hppNum}L Lube</text>
        <text id="ft-hpp${hppNum}-lube-bar" x="973" y="${startY + 61}" fill="#e6edf5" font-size="10.5" font-weight="700" class="mono">0.00 bar</text>

        <rect x="948" y="${startY + 76}" width="132" height="40" rx="3" fill="#0f1824" stroke="#283b52"/>
        <circle id="ft-hpp${hppNum}-cool-dot" cx="962" cy="${startY + 90}" r="5.5" fill="#475569"/>
        <text x="973" y="${startY + 93}" fill="#8da2bc" font-size="8.5" class="mono">PP-24${hppNum}C Cool</text>
        <text id="ft-hpp${hppNum}-hours" x="973" y="${startY + 108}" fill="#8da2bc" font-size="9.5" class="mono">Run: 1420 h</text>

        <!-- 2-Stage Homogenizer / Pressure Head Block -->
        <rect x="1094" y="${startY + 34}" width="164" height="52" rx="4" fill="#1e2418" stroke="#ca8a04" stroke-width="1.4"/>
        <text x="1136" y="${startY + 48}" fill="#94a3b8" font-size="8" text-anchor="middle" class="mono">STAGE 1</text>
        <text id="ft-hpp${hppNum}-st1" x="1136" y="${startY + 68}" fill="#fde047" font-size="12" font-weight="700" text-anchor="middle" class="mono">0.0 bar</text>
        <line x1="1176" y1="${startY + 40}" x2="1176" y2="${startY + 80}" stroke="#5c4b1a" stroke-width="1.2"/>
        <text x="1216" y="${startY + 48}" fill="#94a3b8" font-size="8" text-anchor="middle" class="mono">STAGE 2</text>
        <text id="ft-hpp${hppNum}-st2" x="1216" y="${startY + 68}" fill="#fde047" font-size="12" font-weight="700" text-anchor="middle" class="mono">0.0 bar</text>

        <!-- Manifold Temp -->
        <rect class="pid-tag-box" x="1094" y="${startY + 92}" width="164" height="24"/>
        <text x="1102" y="${startY + 107}" fill="#8da2bc" font-size="8.5" class="mono">Manifold T:</text>
        <text id="ft-hpp${hppNum}-temp" x="1250" y="${startY + 107}" fill="#e6edf5" font-size="10" font-weight="700" text-anchor="end" class="mono">25.0 °C</text>

        <!-- Discharge Pressure Main Callout -->
        <rect class="pid-tag-box" x="1268" y="${startY + 34}" width="88" height="82"/>
        <text x="1312" y="${startY + 50}" fill="#8da2bc" font-size="8.5" text-anchor="middle" class="mono">DISCHARGE</text>
        <text id="ft-hpp${hppNum}-disch" x="1312" y="${startY + 80}" fill="#e6edf5" font-size="16" font-weight="700" text-anchor="middle" class="mono">0.0</text>
        <text x="1312" y="${startY + 102}" fill="#8da2bc" font-size="9.5" text-anchor="middle" class="mono">bar</text>
      </g>
    `;
  }

  renderShell() {
    this.container.innerHTML = `
      <div class="overview-layout">
        <div class="pid-card">
          <div class="pid-toolbar" style="gap:10px">
            <div class="panel-title" style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">
              <span data-i18n="ft.pid_title">${t('ft.pid_title')}</span>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:nowrap;flex-shrink:0">
              <div class="pid-legend" style="gap:10px;white-space:nowrap">
                <span class="legend-item"><span class="legend-line" style="background:#eab308"></span><span data-i18n="ft.leg_concentrate">${t('ft.leg_concentrate')}</span></span>
                <span class="legend-item"><span class="legend-line" style="background:#38bdf8"></span><span data-i18n="ft.leg_water">${t('ft.leg_water')}</span></span>
                <span class="legend-item"><span class="legend-line" style="background:#c084fc"></span><span data-i18n="ft.leg_cip">${t('ft.leg_cip')}</span></span>
              </div>
              <button id="ft-btn-auto-nozzle" class="btn btn-sm btn-ghost" style="white-space:nowrap;flex-shrink:0">
                <span data-i18n="ft.auto_nozzle">${t('ft.auto_nozzle')}</span>: <strong id="ft-auto-noz-st" class="mono">OFF</strong>
              </button>
              <button id="ft-btn-goto-ctrl" class="btn btn-sm btn-primary" style="white-space:nowrap;flex-shrink:0" data-i18n="ft.goto_control">${t('ft.goto_control')}</button>
            </div>
          </div>

          <div class="pid-stage">
            <svg id="feed-train-svg" class="pid-svg fullplant" viewBox="0 0 1380 650" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="ft-conc-grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#facc15" stop-opacity="0.72"/>
                  <stop offset="100%" stop-color="#ca8a04" stop-opacity="0.88"/>
                </linearGradient>
                <linearGradient id="ft-water-grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.62"/>
                  <stop offset="100%" stop-color="#0284c7" stop-opacity="0.82"/>
                </linearGradient>
                <marker id="ft-arr-y" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
                  <path d="M1,1 L9,5 L1,9 Z" fill="#eab308"/>
                </marker>
                <marker id="ft-arr-c" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
                  <path d="M1,1 L9,5 L1,9 Z" fill="#38bdf8"/>
                </marker>
                <marker id="ft-arr-m" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
                  <path d="M1,1 L9,5 L1,9 Z" fill="#c084fc"/>
                </marker>
              </defs>

              <!-- ===================== PIPING NETWORK ===================== -->
              <g id="ft-pipes">
                <!-- Upstream EVA 2, EVA 1, CIP & WS headers -->
                <path class="pipe-base" d="M 540 50 L 254 50 L 254 178" stroke="#423915" stroke-width="6"/>
                <path id="ft-flow-eva2" class="pipe-flow" d="M 540 50 L 254 50 L 254 178" stroke="#eab308" stroke-width="2.5" marker-end="url(#ft-arr-y)"/>

                <path class="pipe-base" d="M 540 88 L 402 88 L 402 178" stroke="#423915" stroke-width="6"/>
                <path id="ft-flow-eva1" class="pipe-flow" d="M 540 88 L 402 88 L 402 178" stroke="#eab308" stroke-width="2.5" marker-end="url(#ft-arr-y)"/>

                <!-- CIP Top Header into Tank Spray Balls -->
                <path d="M 48 26 L 456 26 L 456 178 M 298 26 L 298 178" fill="none" stroke="#6b3b82" stroke-width="2.5"/>
                <path d="M 48 26 L 48 456 L 130 456" fill="none" stroke="#6b3b82" stroke-width="2.2"/>

                <!-- Water Supply (WS) Header -->
                <path class="pipe-base" d="M 48 474 L 180 474" stroke="#16354a" stroke-width="5"/>
                <path id="ft-flow-ws" class="pipe-flow stopped" d="M 48 474 L 180 474" stroke="#38bdf8" stroke-width="2.2" marker-end="url(#ft-arr-c)"/>

                <!-- Tank 1 & Tank 2 Outlets -> Transfer Pumps PP-201 / PP-202 -->
                <path class="pipe-base" d="M 254 358 L 254 416 L 348 416" stroke="#423915" stroke-width="5.5"/>
                <path id="ft-flow-tk1-out" class="pipe-flow stopped" d="M 254 358 L 254 416 L 348 416" stroke="#eab308" stroke-width="2.4"/>

                <path class="pipe-base" d="M 402 358 L 402 456 L 348 456" stroke="#423915" stroke-width="5.5"/>
                <path id="ft-flow-tk2-out" class="pipe-flow" d="M 402 358 L 402 456 L 348 456" stroke="#eab308" stroke-width="2.4"/>

                <!-- Transfer Pumps -> HPEX-1 / HPEX-2 -> Duplex Filters FLT-2 (top) & FLT-1 (bottom) -->
                <path class="pipe-base" d="M 556 560 L 614 560 L 614 148 L 656 148" stroke="#423915" stroke-width="6"/>
                <path id="ft-flow-line2-flt" class="pipe-flow" d="M 556 560 L 614 560 L 614 148 L 656 148" stroke="#eab308" stroke-width="2.6" marker-end="url(#ft-arr-y)"/>

                <path class="pipe-base" d="M 278 594 L 630 594 L 630 462 L 656 462" stroke="#423915" stroke-width="6"/>
                <path id="ft-flow-line1-flt" class="pipe-flow stopped" d="M 278 594 L 630 594 L 630 462 L 656 462" stroke="#eab308" stroke-width="2.6" marker-end="url(#ft-arr-y)"/>

                <!-- Duplex Filters -> HPP-2 & HPP-1 -->
                <path class="pipe-base" d="M 814 148 L 862 148 L 862 84" stroke="#423915" stroke-width="6"/>
                <path id="ft-flow-flt2-hpp2" class="pipe-flow" d="M 814 148 L 862 148 L 862 84" stroke="#eab308" stroke-width="2.6"/>

                <path class="pipe-base" d="M 814 462 L 862 462 L 862 396" stroke="#423915" stroke-width="6"/>
                <path id="ft-flow-flt1-hpp1" class="pipe-flow stopped" d="M 814 462 L 862 462 L 862 396" stroke="#eab308" stroke-width="2.6"/>

                <!-- HPP-2 -> Nozzle Line 2 & HPP-1 -> Nozzle Line 1 -->
                <path class="pipe-base" d="M 1356 86 L 1370 86 L 1370 182 L 884 182" stroke="#443a15" stroke-width="5"/>
                <path id="ft-flow-hpp2-nz" class="pipe-flow" d="M 1356 86 L 1370 86 L 1370 182 L 884 182" stroke="#eab308" stroke-width="2.2"/>

                <path class="pipe-base" d="M 1356 398 L 1370 398 L 1370 496 L 884 496" stroke="#443a15" stroke-width="5"/>
                <path id="ft-flow-hpp1-nz" class="pipe-flow stopped" d="M 1356 398 L 1370 398 L 1370 496 L 884 496" stroke="#eab308" stroke-width="2.2"/>
              </g>

              <!-- ===================== 1. UPSTREAM VALVE MATRIX (EVA 1/2, WS, CIP) ===================== -->
              <g id="ft-upstream-matrix">
                <rect x="20" y="12" width="590" height="120" rx="5" fill="#131e2c" stroke="#2d435e" stroke-width="1.2"/>
                <text x="32" y="29" fill="#8da2bc" font-size="9.5" font-weight="700">UPSTREAM CONCENTRATE, WATER &amp; CIP VALVE ROUTING MATRIX</text>

                <!-- CIP Header Badge -->
                <rect x="34" y="42" width="64" height="22" rx="3" fill="rgba(192,132,252,0.14)" stroke="#a855f7"/>
                <text x="66" y="57" fill="#c084fc" font-size="9.5" font-weight="700" text-anchor="middle" class="mono">CIP</text>
                <text id="ft-cip-st" x="66" y="78" fill="#647b96" font-size="8.5" text-anchor="middle" class="mono">IDLE</text>

                <!-- Clickable Water Supply Flush Valve XV-211W -->
                <g class="pid-valve" data-valve-id="XV-211W" id="ft-valve-XV-211W">
                  <title>XV-211W (WS) — ${t('ov.valve_tip')}</title>
                  <rect id="ft-xv211w-box" x="34" y="90" width="128" height="26" rx="3" fill="rgba(239,68,68,0.16)" stroke="#ef4444" stroke-width="1.2"/>
                  <text x="44" y="107" fill="#38bdf8" font-size="9" font-weight="700" class="mono">XV-211W · WS</text>
                  <text id="ft-ws-st" x="154" y="107" fill="#fca5a5" font-size="8.5" font-weight="700" text-anchor="end" class="mono">CLOSED</text>
                </g>

                <!-- EVA 2 / EVA 1 Source Pills -->
                <rect id="ft-eva2-bg" x="518" y="38" width="80" height="24" rx="3" fill="#1a2433" stroke="#475569"/>
                <text id="ft-eva2-txt" x="558" y="54" fill="#94a3b8" font-size="9.5" font-weight="700" text-anchor="middle" class="mono">◀ EVA 2</text>

                <rect id="ft-eva1-bg" x="518" y="76" width="80" height="24" rx="3" fill="#182a20" stroke="#10b981"/>
                <text id="ft-eva1-txt" x="558" y="92" fill="#10b981" font-size="9.5" font-weight="700" text-anchor="middle" class="mono">◀ EVA 1</text>

                <!-- Clickable Automated Changeover Valve Cluster (XV-201A / XV-202A / XV-201B / XV-202B) -->
                ${[
                  { id: 'XV-201A', x: 254, y: 50 },
                  { id: 'XV-202A', x: 402, y: 50 },
                  { id: 'XV-201B', x: 254, y: 88 },
                  { id: 'XV-202B', x: 402, y: 88 },
                ]
                  .map(
                    (v) => `
                  <g class="pid-valve" data-valve-id="${v.id}" id="ft-valve-${v.id}">
                    <title>${v.id} — ${t('ov.valve_tip')}</title>
                    <rect id="ft-mat-${v.id}" x="${v.x - 24}" y="${v.y - 10}" width="48" height="20" rx="3" fill="#182433" stroke="#475569" stroke-width="1.3"/>
                    <text id="ft-mat-txt-${v.id}" x="${v.x}" y="${v.y + 3}" fill="#e6edf5" font-size="7.5" font-weight="700" text-anchor="middle" class="mono">${v.id}</text>
                  </g>
                `
                  )
                  .join('')}
              </g>

              <!-- ===================== 2. FEED SHIFT INTERACTIVE FACEPLATES (LEFT OF TANKS) ===================== -->
              <g id="ft-feed-shift-controls">
                <!-- Feed Shift Initial -->
                <rect x="20" y="182" width="150" height="68" rx="5" fill="#131f2e" stroke="#334a66" stroke-width="1.3"/>
                <text x="95" y="199" fill="#e6edf5" font-size="9.5" font-weight="700" text-anchor="middle">Feed Shift Initial</text>
                <rect id="ft-fsi-st-bg" x="30" y="210" width="64" height="28" rx="3" fill="rgba(16,185,129,0.15)" stroke="#10b981"/>
                <text id="ft-fsi-st-txt" x="62" y="228" fill="#10b981" font-size="9.5" font-weight="700" text-anchor="middle" class="mono">FREE</text>
                <g class="svg-action-btn" id="ft-btn-fsi" data-seq="FEED_SHIFT_INITIAL">
                  <rect class="btn-bg" x="100" y="210" width="60" height="28" rx="3" fill="#154360" stroke="#38bdf8" stroke-width="1.2"/>
                  <text x="130" y="228" fill="#e0f4ff" font-size="10" font-weight="700" text-anchor="middle">Start</text>
                </g>

                <!-- Feed Shift On -->
                <rect x="20" y="264" width="150" height="68" rx="5" fill="#131f2e" stroke="#334a66" stroke-width="1.3"/>
                <text x="95" y="281" fill="#e6edf5" font-size="9.5" font-weight="700" text-anchor="middle">Feed Shift On</text>
                <rect id="ft-fso-st-bg" x="30" y="292" width="64" height="28" rx="3" fill="rgba(245,158,11,0.15)" stroke="#f59e0b"/>
                <text id="ft-fso-st-txt" x="62" y="310" fill="#f59e0b" font-size="9.5" font-weight="700" text-anchor="middle" class="mono">INTLOCK</text>
                <g class="svg-action-btn" id="ft-btn-fso" data-seq="FEED_SHIFT_ON">
                  <rect class="btn-bg" x="100" y="292" width="60" height="28" rx="3" fill="#154360" stroke="#38bdf8" stroke-width="1.2"/>
                  <text x="130" y="310" fill="#e0f4ff" font-size="10" font-weight="700" text-anchor="middle">Start</text>
                </g>
              </g>

              <!-- ===================== 3. DUAL BALANCE TANKS (TK-201 & TK-202) ===================== -->
              <g class="eq-node" data-eq="feed_system" id="ft-eq-tanks">
                <!-- TANK 1 (TK-201) -->
                <g id="ft-tank1">
                  <rect x="234" y="146" width="40" height="22" rx="3" fill="#14202e" stroke="#475569"/>
                  <circle id="ft-ag1-dot" cx="244" cy="157" r="4" fill="#10b981"/>
                  <text id="ft-ag1-vfd" x="252" y="160" fill="#e6edf5" font-size="8" class="mono">45%</text>
                  <text x="228" y="160" fill="#8da2bc" font-size="8" text-anchor="end" class="mono">AG-201</text>

                  <!-- Tank 1 Body -->
                  <path class="eq-outline" id="ft-tk1-shell" d="M 196 180 L 312 180 L 312 318 L 270 348 L 238 348 L 196 318 Z"
                        fill="#141e2b" stroke="#446080" stroke-width="1.8"/>
                  <!-- Tank 1 Liquid Fill Clip & Rect -->
                  <clipPath id="clip-tk1"><path d="M 198 182 L 310 182 L 310 317 L 269 346 L 239 346 L 198 317 Z"/></clipPath>
                  <rect id="ft-tk1-fill" x="198" y="254" width="112" height="94" fill="url(#ft-conc-grad)" clip-path="url(#clip-tk1)"/>

                  <!-- Agitator Shaft + Impeller -->
                  <line x1="254" y1="168" x2="254" y2="306" stroke="#64748b" stroke-width="2"/>
                  <line x1="234" y1="306" x2="274" y2="306" stroke="#94a3b8" stroke-width="3"/>
                  <!-- CIP Spray Ball -->
                  <circle id="ft-tk1-cip" cx="288" cy="204" r="6" fill="#22192e" stroke="#6b3b82" stroke-width="1.2"/>

                  <text x="254" y="200" fill="#e6edf5" font-size="10.5" font-weight="700" text-anchor="middle" class="mono">TK-201 · #1</text>
                  <text id="ft-tk1-role" x="254" y="216" fill="#8da2bc" font-size="8.5" font-weight="700" text-anchor="middle" class="mono">STANDBY</text>

                  <rect class="pid-tag-box" x="206" y="268" width="96" height="34"/>
                  <text id="ft-tk1-lvl" x="254" y="285" fill="#e6edf5" font-size="12" font-weight="700" text-anchor="middle" class="mono">55.0 %</text>
                  <text id="ft-tk1-in" x="254" y="298" fill="#8da2bc" font-size="8" text-anchor="middle" class="mono">In: 0 kg/h</text>

                  <!-- Clickable Outlet Isolation Valve XV-201 -->
                  <g class="pid-valve" data-valve-id="XV-201" id="ft-valve-XV-201">
                    <title>XV-201 — ${t('ov.valve_tip')}</title>
                    <rect x="200" y="351" width="68" height="30" fill="transparent"/>
                    <polygon id="ft-xv201" points="244,354 264,354 254,366 264,378 244,378 254,366" fill="#ef4444" stroke="#f87171" stroke-width="1.4"/>
                    <text x="234" y="369" fill="#e6edf5" font-size="8" font-weight="700" text-anchor="end" class="mono">XV-201</text>
                  </g>
                </g>

                <!-- TANK 2 (TK-202) -->
                <g id="ft-tank2">
                  <rect x="382" y="146" width="40" height="22" rx="3" fill="#14202e" stroke="#475569"/>
                  <circle id="ft-ag2-dot" cx="392" cy="157" r="4" fill="#10b981"/>
                  <text id="ft-ag2-vfd" x="400" y="160" fill="#e6edf5" font-size="8" class="mono">50%</text>
                  <text x="428" y="160" fill="#8da2bc" font-size="8" text-anchor="start" class="mono">AG-202</text>

                  <!-- Tank 2 Body -->
                  <path class="eq-outline" id="ft-tk2-shell" d="M 344 180 L 460 180 L 460 318 L 418 348 L 386 348 L 344 318 Z"
                        fill="#141e2b" stroke="#10b981" stroke-width="2"/>
                  <clipPath id="clip-tk2"><path d="M 346 182 L 458 182 L 458 317 L 417 346 L 387 346 L 346 317 Z"/></clipPath>
                  <rect id="ft-tk2-fill" x="346" y="246" width="112" height="102" fill="url(#ft-conc-grad)" clip-path="url(#clip-tk2)"/>

                  <!-- Agitator Shaft + Impeller -->
                  <line x1="402" y1="168" x2="402" y2="306" stroke="#64748b" stroke-width="2"/>
                  <line x1="382" y1="306" x2="422" y2="306" stroke="#94a3b8" stroke-width="3"/>
                  <!-- CIP Spray Ball -->
                  <circle id="ft-tk2-cip" cx="436" cy="204" r="6" fill="#22192e" stroke="#6b3b82" stroke-width="1.2"/>

                  <text x="402" y="200" fill="#e6edf5" font-size="10.5" font-weight="700" text-anchor="middle" class="mono">TK-202 · #2</text>
                  <text id="ft-tk2-role" x="402" y="216" fill="#10b981" font-size="8.5" font-weight="700" text-anchor="middle" class="mono">ACTIVE</text>

                  <rect class="pid-tag-box" x="354" y="268" width="96" height="34"/>
                  <text id="ft-tk2-lvl" x="402" y="285" fill="#e6edf5" font-size="12" font-weight="700" text-anchor="middle" class="mono">60.0 %</text>
                  <text id="ft-tk2-in" x="402" y="298" fill="#8da2bc" font-size="8" text-anchor="middle" class="mono">In: 3000 kg/h</text>

                  <!-- Clickable Outlet Isolation Valve XV-202 -->
                  <g class="pid-valve" data-valve-id="XV-202" id="ft-valve-XV-202">
                    <title>XV-202 — ${t('ov.valve_tip')}</title>
                    <rect x="388" y="351" width="76" height="30" fill="transparent"/>
                    <polygon id="ft-xv202" points="392,354 412,354 402,366 412,378 392,378 402,366" fill="#10b981" stroke="#34d399" stroke-width="1.4"/>
                    <text x="424" y="369" fill="#e6edf5" font-size="8" font-weight="700" class="mono">XV-202</text>
                  </g>
                </g>

                <!-- RECOVERY / REWORK TANK 3 (TK-203) WITH N2 BLANKET -->
                <g id="ft-tank3">
                  <rect x="498" y="148" width="72" height="20" rx="3" fill="#112233" stroke="#38bdf8" stroke-width="1.1"/>
                  <circle id="ft-tk203-ag" cx="508" cy="158" r="3.5" fill="#475569"/>
                  <text x="518" y="161" fill="#38bdf8" font-size="8" font-weight="700" class="mono">N₂ BLANKET</text>

                  <path class="eq-outline" id="ft-tk203-shell" d="M 488 184 L 580 184 L 580 318 L 548 348 L 520 348 L 488 318 Z"
                        fill="#141e2b" stroke="#3b5a7a" stroke-width="1.6"/>
                  <clipPath id="clip-tk203"><path d="M 490 186 L 578 186 L 578 317 L 547 346 L 521 346 L 490 317 Z"/></clipPath>
                  <rect id="ft-tk203-fill" x="490" y="332" width="88" height="14" fill="url(#ft-water-grad)" clip-path="url(#clip-tk203)"/>

                  <text x="534" y="203" fill="#e6edf5" font-size="9.5" font-weight="700" text-anchor="middle" class="mono">TK-203 · REC</text>
                  <text id="ft-tk203-st" x="534" y="218" fill="#8da2bc" font-size="8" font-weight="700" text-anchor="middle" class="mono">IDLE</text>

                  <rect class="pid-tag-box" x="496" y="268" width="76" height="34"/>
                  <text id="ft-tk203-lvl" x="534" y="285" fill="#38bdf8" font-size="11.5" font-weight="700" text-anchor="middle" class="mono">8.5 %</text>
                  <text x="534" y="298" fill="#8da2bc" font-size="7.5" text-anchor="middle" class="mono">REWORK / N₂</text>
                </g>

                <!-- DUAL FEED TRANSFER PUMPS PP-201 & PP-202 -->
                <rect x="296" y="396" width="286" height="82" rx="5" fill="#131f2e" stroke="#2d435e" stroke-width="1.2"/>
                <text x="306" y="411" fill="#8da2bc" font-size="8.5" font-weight="700">FEED TRANSFER PUMPS (PP-201 / PP-202)</text>

                <!-- PP-201 -->
                <circle id="ft-pp201-ring" cx="326" cy="434" r="12" fill="#0d1520" stroke="#475569" stroke-width="1.6"/>
                <text x="346" y="431" fill="#e6edf5" font-size="9" font-weight="700" class="mono">PP-201 (L1)</text>
                <text id="ft-pp201-val" x="346" y="444" fill="#8da2bc" font-size="8.5" class="mono">0% · 0.0 bar</text>

                <!-- PP-202 -->
                <circle id="ft-pp202-ring" cx="468" cy="434" r="12" fill="#0d1520" stroke="#10b981" stroke-width="1.6"/>
                <text x="488" y="431" fill="#e6edf5" font-size="9" font-weight="700" class="mono">PP-202 (L2)</text>
                <text id="ft-pp202-val" x="488" y="444" fill="#10b981" font-size="8.5" class="mono">54% · 4.2 bar</text>

                <text x="306" y="468" fill="#647b96" font-size="8" class="mono">WS Flush: <tspan id="ft-flush-st" fill="#8da2bc">CLOSED</tspan></text>
                <text x="468" y="468" fill="#8da2bc" font-size="8" class="mono">Feed TS%: <tspan id="ft-ts-read" fill="#38bdf8" font-weight="700">48.0 %</tspan></text>

                <!-- DUAL PLATE PRE-HEATERS (HPEX-1 & HPEX-2) -->
                <!-- HPEX-1 -->
                <rect id="ft-hpex1-frame" x="20" y="502" width="272" height="122" rx="5" fill="#131f2e" stroke="#334a66" stroke-width="1.3"/>
                <text x="32" y="519" fill="#8da2bc" font-size="9.5" font-weight="700" class="mono">HPEX-1 · PLATE PRE-HEATER (LINE 1)</text>
                <rect x="34" y="530" width="44" height="62" rx="3" fill="#0f1824" stroke="#475569" stroke-width="1.3"/>
                <line x1="44" y1="536" x2="44" y2="586" stroke="#38bdf8" stroke-width="1.5"/>
                <line x1="56" y1="536" x2="56" y2="586" stroke="#f59e0b" stroke-width="1.5"/>
                <line x1="68" y1="536" x2="68" y2="586" stroke="#38bdf8" stroke-width="1.5"/>
                <circle id="ft-pp221-ring" cx="106" cy="586" r="10" fill="#0d1520" stroke="#475569" stroke-width="1.5"/>
                <text x="106" y="610" fill="#647b96" font-size="8" text-anchor="middle" class="mono">PP-221</text>
                <text x="134" y="544" fill="#8da2bc" font-size="8.5" class="mono">Out Temp: <tspan id="ft-hpex1-t" fill="#e6edf5" font-weight="700">22.0 °C</tspan></text>
                <text x="134" y="564" fill="#8da2bc" font-size="8.5" class="mono">Steam TV: <tspan id="ft-hpex1-st" fill="#f59e0b" font-weight="700">0.0 %</tspan></text>
                <text x="134" y="584" fill="#8da2bc" font-size="8.5" class="mono">HW Loop:  <tspan id="ft-hpex1-p" fill="#38bdf8" font-weight="700">0.00 bar</tspan></text>

                <!-- HPEX-2 -->
                <rect id="ft-hpex2-frame" x="310" y="502" width="272" height="122" rx="5" fill="#131f2e" stroke="#10b981" stroke-width="1.4"/>
                <text x="322" y="519" fill="#e6edf5" font-size="9.5" font-weight="700" class="mono">HPEX-2 · PLATE PRE-HEATER (LINE 2)</text>
                <rect x="324" y="530" width="44" height="62" rx="3" fill="#0f1824" stroke="#10b981" stroke-width="1.3"/>
                <line x1="334" y1="536" x2="334" y2="586" stroke="#38bdf8" stroke-width="1.5"/>
                <line x1="346" y1="536" x2="346" y2="586" stroke="#f59e0b" stroke-width="1.5"/>
                <line x1="358" y1="536" x2="358" y2="586" stroke="#38bdf8" stroke-width="1.5"/>
                <circle id="ft-pp222-ring" cx="396" cy="586" r="10" fill="#0d1520" stroke="#10b981" stroke-width="1.5"/>
                <text x="396" y="610" fill="#647b96" font-size="8" text-anchor="middle" class="mono">PP-222</text>
                <text x="424" y="544" fill="#8da2bc" font-size="8.5" class="mono">Out Temp: <tspan id="ft-hpex2-t" fill="#e6edf5" font-weight="700">65.0 °C</tspan></text>
                <text x="424" y="564" fill="#8da2bc" font-size="8.5" class="mono">Steam TV: <tspan id="ft-hpex2-st" fill="#f59e0b" font-weight="700">64.0 %</tspan></text>
                <text x="424" y="584" fill="#8da2bc" font-size="8.5" class="mono">HW Loop:  <tspan id="ft-hpex2-p" fill="#38bdf8" font-weight="700">3.50 bar</tspan></text>
              </g>

              <!-- ===================== 4. DUAL DUPLEX INLINE STRAINERS + SWAP HPP ===================== -->
              <g id="ft-duplex-section">
                <!-- FLT-2 (Top, Line 2) -->
                <rect id="ft-flt2-frame" x="656" y="82" width="160" height="210" rx="5" fill="#131f2e" stroke="#10b981" stroke-width="1.4"/>
                <text x="736" y="99" fill="#e6edf5" font-size="9.5" font-weight="700" text-anchor="middle" class="mono">FLT-2 · DUPLEX (L2)</text>
                <!-- Parallel filter canisters -->
                <rect x="684" y="114" width="24" height="44" rx="3" fill="#0d1520" stroke="#475569" stroke-dasharray="3 2"/>
                <rect x="764" y="114" width="24" height="44" rx="3" fill="#0d1520" stroke="#10b981" stroke-dasharray="3 2"/>
                <line x1="708" y1="136" x2="764" y2="136" stroke="#334a66" stroke-width="1.2"/>

                <rect class="pid-tag-box" x="668" y="168" width="136" height="32"/>
                <text x="674" y="180" fill="#8da2bc" font-size="8" class="mono">In/Out:</text>
                <text id="ft-flt2-p" x="798" y="180" fill="#e6edf5" font-size="8.5" font-weight="700" text-anchor="end" class="mono">4.2 / 3.9 bar</text>
                <text x="674" y="194" fill="#8da2bc" font-size="8" class="mono">ΔP:</text>
                <text id="ft-flt2-dp" x="798" y="194" fill="#10b981" font-size="9" font-weight="700" text-anchor="end" class="mono">0.35 bar</text>

                <rect class="pid-tag-box" x="668" y="206" width="136" height="34"/>
                <text x="674" y="219" fill="#8da2bc" font-size="8" class="mono">FT-232 Mass Flow</text>
                <text id="ft-flt2-flow" x="798" y="234" fill="#38bdf8" font-size="11" font-weight="700" text-anchor="end" class="mono">3,000 kg/h</text>

                <rect class="pid-tag-box" x="668" y="246" width="136" height="34"/>
                <text x="674" y="259" fill="#8da2bc" font-size="8" class="mono">DT-232 Density</text>
                <text id="ft-flt2-rho" x="798" y="274" fill="#10b981" font-size="11" font-weight="700" text-anchor="end" class="mono">1191 kg/m³</text>

                <!-- SWAP HPP Interactive Faceplate + Batch Feed Tonnage -->
                <rect x="656" y="302" width="160" height="84" rx="5" fill="#131f2e" stroke="#3b5a7a" stroke-width="1.4"/>
                <text x="736" y="317" fill="#e6edf5" font-size="9.5" font-weight="700" text-anchor="middle">Swap HPP (Bumpless)</text>
                <rect id="ft-swap-st-bg" x="666" y="324" width="68" height="24" rx="3" fill="rgba(16,185,129,0.15)" stroke="#10b981"/>
                <text id="ft-swap-st-txt" x="700" y="340" fill="#10b981" font-size="9" font-weight="700" text-anchor="middle" class="mono">FREE</text>
                <g class="svg-action-btn" id="ft-btn-swap-hpp" data-seq="SWAP_HPP">
                  <rect class="btn-bg" x="742" y="324" width="64" height="24" rx="3" fill="#154360" stroke="#38bdf8" stroke-width="1.2"/>
                  <text x="774" y="340" fill="#e0f4ff" font-size="9.5" font-weight="700" text-anchor="middle">Start</text>
                </g>
                <rect class="pid-tag-box" x="666" y="356" width="140" height="22"/>
                <text x="672" y="370" fill="#8da2bc" font-size="8" class="mono">Batch Fed:</text>
                <text id="ft-svg-batch-tons" x="800" y="370" fill="#38bdf8" font-size="9.5" font-weight="700" text-anchor="end" class="mono">0.000 T</text>

                <!-- FLT-1 (Bottom, Line 1) -->
                <rect id="ft-flt1-frame" x="656" y="394" width="160" height="210" rx="5" fill="#131f2e" stroke="#334a66" stroke-width="1.3"/>
                <text x="736" y="411" fill="#8da2bc" font-size="9.5" font-weight="700" text-anchor="middle" class="mono">FLT-1 · DUPLEX (L1)</text>
                <rect x="684" y="426" width="24" height="44" rx="3" fill="#0d1520" stroke="#475569" stroke-dasharray="3 2"/>
                <rect x="764" y="426" width="24" height="44" rx="3" fill="#0d1520" stroke="#475569" stroke-dasharray="3 2"/>
                <line x1="708" y1="448" x2="764" y2="448" stroke="#334a66" stroke-width="1.2"/>

                <rect class="pid-tag-box" x="668" y="480" width="136" height="32"/>
                <text x="674" y="492" fill="#8da2bc" font-size="8" class="mono">In/Out:</text>
                <text id="ft-flt1-p" x="798" y="492" fill="#8da2bc" font-size="8.5" font-weight="700" text-anchor="end" class="mono">0.0 / 0.0 bar</text>
                <text x="674" y="506" fill="#8da2bc" font-size="8" class="mono">ΔP:</text>
                <text id="ft-flt1-dp" x="798" y="506" fill="#8da2bc" font-size="9" font-weight="700" text-anchor="end" class="mono">0.00 bar</text>

                <rect class="pid-tag-box" x="668" y="518" width="136" height="34"/>
                <text x="674" y="531" fill="#8da2bc" font-size="8" class="mono">FT-231 Mass Flow</text>
                <text id="ft-flt1-flow" x="798" y="546" fill="#8da2bc" font-size="11" font-weight="700" text-anchor="end" class="mono">0 kg/h</text>

                <rect class="pid-tag-box" x="668" y="558" width="136" height="34"/>
                <text x="674" y="571" fill="#8da2bc" font-size="8" class="mono">DT-231 Density</text>
                <text id="ft-flt1-rho" x="798" y="586" fill="#8da2bc" font-size="11" font-weight="700" text-anchor="end" class="mono">998 kg/m³</text>
              </g>

              <!-- ===================== 5. RIGHT TOP: HPP-2 & NOZZLE MANIFOLD LINE 2 ===================== -->
              ${this._renderHppBlockSvg(2, 16)}
              ${this._renderNozzleManifoldSvg(2, 162)}

              <!-- ===================== 6. RIGHT BOTTOM: HPP-1 & NOZZLE MANIFOLD LINE 1 ===================== -->
              ${this._renderHppBlockSvg(1, 330)}
              ${this._renderNozzleManifoldSvg(1, 476)}
            </svg>
          </div>
        </div>

        <!-- Bottom Active Train Summary Strip -->
        <div class="feed-summary-strip">
          <div class="kpi-tile">
            <div class="kpi-header"><span data-i18n="ft.active_train">${t('ft.active_train')}</span></div>
            <div class="kpi-main"><span class="kpi-value mono" style="font-size:16px;color:var(--cyan)" id="ft-sum-route">EVA 1 → TK-202 → L2</span></div>
          </div>
          <div class="kpi-tile" id="ft-sum-tank-card">
            <div class="kpi-header"><span data-i18n="ft.active_tank">${t('ft.active_tank')}</span><span class="mono" id="ft-sum-tank-tag">TK-202</span></div>
            <div class="kpi-main"><span class="kpi-value mono" style="font-size:18px" id="ft-sum-tank-lvl">60.0%</span></div>
          </div>
          <div class="kpi-tile" id="ft-sum-hpp-card">
            <div class="kpi-header"><span data-i18n="ft.active_hpp">${t('ft.active_hpp')}</span><span class="mono" id="ft-sum-hpp-tag">HPP-2</span></div>
            <div class="kpi-main"><span class="kpi-value mono" style="font-size:18px" id="ft-sum-hpp-bar">180.0 bar</span></div>
          </div>
          <div class="kpi-tile">
            <div class="kpi-header"><span data-i18n="ft.feed_medium">${t('ft.feed_medium')}</span><span class="mono" style="color:var(--cyan)" id="ft-sum-batch">0.000 T</span></div>
            <div class="kpi-main"><span class="kpi-value mono" style="font-size:15px;color:var(--emerald)" id="ft-sum-medium">PRODUCT</span></div>
          </div>
          <div class="kpi-tile">
            <div class="kpi-header"><span data-i18n="ft.open_lances">${t('ft.open_lances')}</span><span class="mono" id="ft-sum-noz-cfg">6x_std</span></div>
            <div class="kpi-main"><span class="kpi-value mono" style="font-size:18px;color:var(--cyan)" id="ft-sum-lances">6 / 8</span></div>
          </div>
        </div>

        <!-- V0.3 CIP Programs Interlock Bar (6 CIP Stubs) -->
        <div class="cip-interlock-bar">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
            <span style="font-size:11.5px;font-weight:700;color:var(--text-secondary)" data-i18n="ft.cip_bar_title">${t('ft.cip_bar_title')}</span>
            <span class="badge badge-training">CIP INTERLOCK · TRAINING ONLY</span>
          </div>
          <div class="cip-grid" id="ft-cip-grid"></div>
        </div>
      </div>
    `;

    this._bindEvents();
  }

  _bindEvents() {
    // 16 individually clickable nozzle lance valves
    this.container.querySelectorAll('.nozzle-lance').forEach((g) => {
      g.addEventListener('click', async (e) => {
        e.stopPropagation();
        const line = Number(g.getAttribute('data-line'));
        const lance = Number(g.getAttribute('data-lance'));
        const curOpen = Boolean(
          this.lastState?.feed_train?.nozzle_manifolds?.[String(line)]?.lances?.[lance - 1]
        );
        const nextOpen = !curOpen;
        try {
          await this.client.setNozzleLance({ line, lance, open: nextOpen });
          this.showToast(
            t('ft.lance_toggled', {
              line,
              lance,
              state: nextOpen ? t('common.open') : t('common.closed'),
            }),
            'success'
          );
        } catch (err) {
          this.showToast(err.message, 'error');
        }
      });
    });

    // Embedded SVG sequence action buttons (Feed Shift Initial, Feed Shift On, Swap HPP)
    this.container.querySelectorAll('.svg-action-btn[data-seq]').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const seqName = btn.getAttribute('data-seq');
        const seqState = this.lastState?.sequences?.states?.[seqName];
        if (seqState && seqState.status === 'INTLOCK') {
          const reason = pick(seqState, 'reason') || seqState.status;
          this.showToast(t('ft.seq_blocked', { reason }), 'warning');
          return;
        }
        try {
          await this.client.startSequence(seqName);
          this.showToast(t('ft.seq_started', { seq: t(`seq.${seqName}`) }), 'success');
        } catch (err) {
          this.showToast(err.message, 'error');
        }
      });
    });

    // Auto-nozzle 240 bar toggle
    this.container.querySelector('#ft-btn-auto-nozzle')?.addEventListener('click', async () => {
      const cur = Boolean(
        this.lastState?.feed_train?.auto_nozzle_mode ?? this.lastState?.control?.setpoints?.auto_nozzle_mode
      );
      try {
        await this.client.setNozzleLance({ auto_nozzle_mode: !cur });
        this.showToast(`${t('ft.auto_nozzle')} → ${!cur ? t('common.on') : t('common.off')}`, 'success');
      } catch (err) {
        this.showToast(err.message, 'error');
      }
    });

    // Jump to Page 03 Sequence & Control
    this.container.querySelector('#ft-btn-goto-ctrl')?.addEventListener('click', () => {
      this.onNavigate?.('control');
    });

    // Clickable Isolation & Routing Valves (stopPropagation so parent drawer does not open)
    this.container.querySelectorAll('.pid-valve[data-valve-id]').forEach((vNode) => {
      vNode.addEventListener('click', async (e) => {
        e.stopPropagation();
        const vid = vNode.getAttribute('data-valve-id');
        const curOpen = this._isValveOpen(vid);
        const nextOpen = !curOpen;
        try {
          await this.client.setValve(vid, nextOpen);
          this.showToast(
            t('ov.valve_toggled', { id: vid, state: nextOpen ? t('common.open') : t('common.closed') }),
            nextOpen ? 'success' : 'warning'
          );
        } catch (err) {
          this.showToast(err.message, 'error');
        }
      });
    });

    // Clickable equipment blocks open detail drawer
    this.container.querySelectorAll('.eq-node').forEach((node) => {
      node.addEventListener('click', () => {
        const eqId = node.getAttribute('data-eq');
        if (eqId && this.onSelectEquipment) this.onSelectEquipment(eqId);
      });
    });
  }

  _isValveOpen(vid) {
    const vMap = this.lastState?.valves;
    if (vMap && Object.prototype.hasOwnProperty.call(vMap, vid)) {
      return Boolean(vMap[vid]);
    }
    const ft = this.lastState?.feed_train || {};
    if (vid === 'XV-201') return Boolean(ft.tanks?.['1']?.outlet_valve_open);
    if (vid === 'XV-202') return Boolean(ft.tanks?.['2']?.outlet_valve_open ?? true);
    if (vid === 'XV-211W') return Boolean(ft.water_supply_valve_open);
    const eva = ft.active_eva ?? 1;
    const tk = ft.active_tank ?? 2;
    if (vid === 'XV-201A') return eva === 2 && tk === 1;
    if (vid === 'XV-202A') return eva === 2 && tk === 2;
    if (vid === 'XV-201B') return eva === 1 && tk === 1;
    if (vid === 'XV-202B') return eva === 1 && tk === 2;
    return false;
  }

  onLanguageChange() {
    if (this.lastState) this.update(this.lastState, this.lastConfig);
  }

  _txt(id, val) {
    const el = this.container.querySelector(`#${id}`);
    if (el) el.textContent = val;
  }

  _updateSeqPill(prefix, btnId, stObj) {
    const st = stObj?.status || 'FREE';
    const bg = this.container.querySelector(`#${prefix}-st-bg`);
    const txt = this.container.querySelector(`#${prefix}-st-txt`);
    const btn = this.container.querySelector(`#${btnId}`);
    const palette = {
      FREE: { fill: 'rgba(16,185,129,0.16)', stroke: '#10b981', text: '#10b981' },
      RUN: { fill: 'rgba(56,189,248,0.18)', stroke: '#38bdf8', text: '#38bdf8' },
      END: { fill: '#182434', stroke: '#475569', text: '#94a3b8' },
      INTLOCK: { fill: 'rgba(245,158,11,0.15)', stroke: '#f59e0b', text: '#f59e0b' },
    }[st] || { fill: '#182434', stroke: '#475569', text: '#94a3b8' };

    if (bg) {
      bg.setAttribute('fill', palette.fill);
      bg.setAttribute('stroke', palette.stroke);
    }
    if (txt) {
      txt.textContent = st;
      txt.setAttribute('fill', palette.text);
    }
    if (btn) {
      btn.classList.toggle('disabled', st === 'INTLOCK' || st === 'RUN');
    }
  }

  update(state, config = null) {
    if (!state) return;
    this.lastState = state;
    if (config) this.lastConfig = config;

    const { pv = {}, control = {}, clock = {} } = state;
    const ft = state.feed_train || {};
    const seqs = state.sequences?.states || {};
    const alarmsCfg = this.lastConfig?.factory_profile?.alarms || {};

    const simRun = Boolean(clock.running);
    const activeTank = ft.active_tank ?? 2;
    const activeLine = ft.active_line ?? 2;
    const activeHpp = ft.active_hpp ?? 2;
    const activeEva = ft.active_eva ?? 1;
    const medium = ft.feed_medium || 'PRODUCT';

    this.container.querySelectorAll('.pipe-flow').forEach((p) => p.classList.toggle('paused', !simRun));

    // Upstream EVA / WS / CIP
    const setEva = (num) => {
      const active = activeEva === num && medium === 'PRODUCT';
      const bg = this.container.querySelector(`#ft-eva${num}-bg`);
      const txt = this.container.querySelector(`#ft-eva${num}-txt`);
      if (bg) {
        bg.setAttribute('fill', active ? 'rgba(16,185,129,0.16)' : '#1a2433');
        bg.setAttribute('stroke', active ? '#10b981' : '#475569');
      }
      if (txt) txt.setAttribute('fill', active ? '#10b981' : '#8da2bc');
    };
    setEva(1);
    setEva(2);

    const wsOpen = this._isValveOpen('XV-211W');
    this.container.querySelector('#ft-flow-eva1')?.classList.toggle('stopped', !(activeEva === 1 && medium === 'PRODUCT'));
    this.container.querySelector('#ft-flow-eva2')?.classList.toggle('stopped', !(activeEva === 2 && medium === 'PRODUCT'));
    this.container.querySelector('#ft-flow-ws')?.classList.toggle('stopped', !wsOpen);
    const wsBox = this.container.querySelector('#ft-xv211w-box');
    const wsTxt = this.container.querySelector('#ft-ws-st');
    if (wsBox && wsTxt) {
      wsBox.setAttribute('fill', wsOpen ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.16)');
      wsBox.setAttribute('stroke', wsOpen ? '#10b981' : '#ef4444');
      wsTxt.setAttribute('fill', wsOpen ? '#10b981' : '#fca5a5');
      wsTxt.textContent = wsOpen ? t('common.open') : t('common.closed');
    }
    this._txt('ft-cip-st', ft.cip_active ? t('common.running') : 'IDLE');

    // Upstream Matrix Valves (XV-201A / XV-202A / XV-201B / XV-202B)
    ['XV-201A', 'XV-202A', 'XV-201B', 'XV-202B'].forEach((vid) => {
      const open = this._isValveOpen(vid);
      const rect = this.container.querySelector(`#ft-mat-${vid}`);
      const txt = this.container.querySelector(`#ft-mat-txt-${vid}`);
      if (rect && txt) {
        rect.setAttribute('fill', open ? 'rgba(16,185,129,0.24)' : 'rgba(71,85,105,0.28)');
        rect.setAttribute('stroke', open ? '#10b981' : '#64748b');
        txt.setAttribute('fill', open ? '#6ee7b7' : '#94a3b8');
      }
    });

    // Feed Shift & Swap HPP Embedded Faceplates
    this._updateSeqPill('ft-fsi', 'ft-btn-fsi', seqs.FEED_SHIFT_INITIAL);
    this._updateSeqPill('ft-fso', 'ft-btn-fso', seqs.FEED_SHIFT_ON);
    this._updateSeqPill('ft-swap', 'ft-btn-swap-hpp', seqs.SWAP_HPP);

    // Dual Balance Tanks
    [1, 2].forEach((n) => {
      const tk = ft.tanks?.[String(n)] || {
        level_pct: n === 2 ? pv.balance_tank_level_pct ?? 60 : 55,
        agitator_running: true,
        agitator_vfd_pct: 50,
        outlet_valve_open: n === activeTank,
        cip_spray_active: false,
        inflow_kgh: n === activeTank ? pv.feed_flow_kgh : 0,
      };
      const isAct = activeTank === n;
      const lvl = Math.max(0, Math.min(100, Number(tk.level_pct ?? 0)));
      const fillH = Math.round((lvl / 100) * 164);
      const fillEl = this.container.querySelector(`#ft-tk${n}-fill`);
      if (fillEl) {
        fillEl.setAttribute('y', String(346 - fillH));
        fillEl.setAttribute('height', String(fillH));
        fillEl.setAttribute(
          'fill',
          lvl <= 6 ? '#ef4444' : lvl <= 20 ? '#f59e0b' : medium === 'WATER' && isAct ? 'url(#ft-water-grad)' : 'url(#ft-conc-grad)'
        );
      }
      const shell = this.container.querySelector(`#ft-tk${n}-shell`);
      if (shell) {
        shell.setAttribute('stroke', lvl <= 6 && isAct ? '#ef4444' : lvl <= 20 && isAct ? '#f59e0b' : isAct ? '#10b981' : '#446080');
      }
      const roleEl = this.container.querySelector(`#ft-tk${n}-role`);
      const tkStatus = tk.status || (isAct ? 'IN_USE' : 'STANDBY');
      if (roleEl) {
        roleEl.textContent = tkStatus;
        roleEl.setAttribute('fill', tkStatus === 'IN_USE' ? '#10b981' : tkStatus === 'STANDBY' ? '#38bdf8' : '#8da2bc');
      }
      this._txt(`ft-tk${n}-lvl`, `${fmt(lvl, 1)} %`);
      this._txt(`ft-tk${n}-in`, `In: ${fmtInt(tk.inflow_kgh)} kg/h`);
      this.container.querySelector(`#ft-ag${n}-dot`)?.setAttribute('fill', tk.agitator_running ? '#10b981' : '#475569');
      this._txt(`ft-ag${n}-vfd`, `${fmt(tk.agitator_vfd_pct, 0)}%`);
      const cipEl = this.container.querySelector(`#ft-tk${n}-cip`);
      if (cipEl) {
        cipEl.setAttribute('fill', tk.cip_spray_active ? '#c084fc' : '#22192e');
        cipEl.setAttribute('stroke', tk.cip_spray_active ? '#e9d5ff' : '#6b3b82');
      }
      const xvOpen = this._isValveOpen(`XV-20${n}`);
      const xv = this.container.querySelector(`#ft-xv20${n}`);
      if (xv) {
        xv.setAttribute('fill', xvOpen ? '#10b981' : '#ef4444');
        xv.setAttribute('stroke', xvOpen ? '#34d399' : '#f87171');
      }
      this.container.querySelector(`#ft-flow-tk${n}-out`)?.classList.toggle('stopped', !xvOpen);
    });

    // Transfer Pumps PP-201 / PP-202
    const pp1 = ft.transfer_pumps?.['1'] || { running: false, vfd_pct: 0, discharge_bar: 0, flush_water_open: false };
    const pp2 = ft.transfer_pumps?.['2'] || { running: true, vfd_pct: 54, discharge_bar: 4.2, flush_water_open: false };
    this.container.querySelector('#ft-pp201-ring')?.setAttribute('stroke', pp1.running ? '#10b981' : '#475569');
    this.container.querySelector('#ft-pp202-ring')?.setAttribute('stroke', pp2.running ? '#10b981' : '#475569');
    this._txt('ft-pp201-val', `${fmt(pp1.vfd_pct, 0)}% · ${fmt(pp1.discharge_bar, 1)} bar`);
    this._txt('ft-pp202-val', `${fmt(pp2.vfd_pct, 0)}% · ${fmt(pp2.discharge_bar, 1)} bar`);
    this._txt('ft-flush-st', pp1.flush_water_open || pp2.flush_water_open ? t('common.open') : t('common.closed'));
    this._txt('ft-ts-read', `${fmt(pv.feed_ts_pct, 1)} %`);

    // Dual Plate Pre-Heaters HPEX-1 / HPEX-2
    [1, 2].forEach((n) => {
      const hx = ft.hpex?.[String(n)] || {
        running: n === activeLine,
        hw_pump_running: n === activeLine,
        steam_valve_pct: n === activeLine ? 64 : 0,
        water_pressure_bar: n === activeLine ? 3.5 : 0,
        outlet_temp_c: n === activeLine ? pv.feed_temp_c ?? 65 : 22,
      };
      this.container.querySelector(`#ft-hpex${n}-frame`)?.setAttribute('stroke', hx.running ? '#10b981' : '#334a66');
      this.container.querySelector(`#ft-pp22${n}-ring`)?.setAttribute('stroke', hx.hw_pump_running ? '#10b981' : '#475569');
      this._txt(`ft-hpex${n}-t`, `${fmt(hx.outlet_temp_c, 1)} °C`);
      this._txt(`ft-hpex${n}-st`, `${fmt(hx.steam_valve_pct, 1)} %`);
      this._txt(`ft-hpex${n}-p`, `${fmt(hx.water_pressure_bar, 2)} bar`);
    });

    // Dual Duplex Filters FLT-1 / FLT-2
    [1, 2].forEach((n) => {
      const flt = ft.duplex_filters?.[String(n)] || {
        inlet_bar: n === activeLine ? 4.2 : 0,
        outlet_bar: n === activeLine ? 3.85 : 0,
        dp_bar: n === activeLine ? pv.duplex_filter_dp_bar ?? 0.35 : 0,
        flow_kgh: n === activeLine ? pv.feed_flow_kgh : 0,
        density_kg_m3: n === activeLine ? pv.feed_density_kg_m3 ?? 1191 : 998,
      };
      const isAct = activeLine === n && Number(flt.flow_kgh || 0) > 10;
      const dpHigh = Number(flt.dp_bar || 0) >= 1.0;
      const dpCrit = Number(flt.dp_bar || 0) >= 1.5;
      this.container.querySelector(`#ft-flt${n}-frame`)?.setAttribute('stroke', dpCrit ? '#ef4444' : dpHigh ? '#f59e0b' : isAct ? '#10b981' : '#334a66');
      this._txt(`ft-flt${n}-p`, `${fmt(flt.inlet_bar, 1)} / ${fmt(flt.outlet_bar, 1)} bar`);
      const dpEl = this.container.querySelector(`#ft-flt${n}-dp`);
      if (dpEl) {
        dpEl.textContent = `${fmt(flt.dp_bar, 2)} bar`;
        dpEl.setAttribute('fill', dpCrit ? '#ef4444' : dpHigh ? '#f59e0b' : isAct ? '#10b981' : '#8da2bc');
      }
      this._txt(`ft-flt${n}-flow`, `${fmtInt(flt.flow_kgh)} kg/h`);
      this._txt(`ft-flt${n}-rho`, `${fmt(flt.density_kg_m3, 1)} kg/m³`);
      this.container.querySelector(`#ft-flow-line${n}-flt`)?.classList.toggle('stopped', !isAct);
      this.container.querySelector(`#ft-flow-flt${n}-hpp${n}`)?.classList.toggle('stopped', !isAct);
    });

    // Dual HPP-2 & HPP-1
    [1, 2].forEach((n) => {
      const h = ft.hpps?.[String(n)] || {
        running: n === activeHpp && !pv.hpp_tripped,
        vfd_pct: n === activeHpp ? 62 : 0,
        lube_pump_running: n === activeHpp,
        cool_pump_running: n === activeHpp,
        lube_oil_bar: n === activeHpp ? pv.hpp_lube_oil_pressure_bar ?? 3.5 : 0,
        stage1_bar: n === activeHpp ? (pv.hpp_pressure_bar || 0) * 0.55 : 0,
        stage2_bar: n === activeHpp ? pv.hpp_pressure_bar || 0 : 0,
        discharge_bar: n === activeHpp ? pv.hpp_pressure_bar || 0 : 0,
        manifold_temp_c: n === activeHpp ? pv.feed_temp_c ?? 64.5 : 25,
        run_hours: n === 1 ? 1420 : 1685,
        tripped: n === activeHpp && Boolean(pv.hpp_tripped),
      };
      const tripped = Boolean(h.tripped);
      const run = Boolean(h.running) && !tripped;
      const lubeLow = run && Number(h.lube_oil_bar) <= 2.2;
      const lubeCrit = run && Number(h.lube_oil_bar) <= 1.5;
      const pHigh = Number(h.discharge_bar) >= 220;
      const pCrit = Number(h.discharge_bar) >= 240;

      const frame = this.container.querySelector(`#ft-hpp${n}-frame`);
      if (frame) {
        frame.setAttribute(
          'stroke',
          tripped || pCrit || lubeCrit ? '#ef4444' : pHigh || lubeLow ? '#f59e0b' : run ? '#10b981' : '#334a66'
        );
      }
      const pBg = this.container.querySelector(`#ft-hpp${n}-pill-bg`);
      const pTxt = this.container.querySelector(`#ft-hpp${n}-pill-txt`);
      if (pBg && pTxt) {
        pBg.setAttribute('fill', tripped ? 'rgba(239,68,68,0.2)' : run ? 'rgba(16,185,129,0.16)' : '#0e1722');
        pBg.setAttribute('stroke', tripped ? '#ef4444' : run ? '#10b981' : '#334a66');
        pTxt.setAttribute('fill', tripped ? '#fca5a5' : run ? '#10b981' : '#8da2bc');
        pTxt.textContent = tripped ? t('common.tripped') : run ? t('common.running') : t('common.standby');
      }
      this.container.querySelector(`#ft-hpp${n}-ring`)?.setAttribute('stroke', tripped ? '#ef4444' : run ? '#10b981' : '#475569');
      this._txt(`ft-hpp${n}-vfd`, `${fmt(h.vfd_pct, 1)}%`);
      this.container.querySelector(`#ft-hpp${n}-lube-dot`)?.setAttribute('fill', lubeCrit ? '#ef4444' : lubeLow ? '#f59e0b' : h.lube_pump_running ? '#10b981' : '#475569');
      const lubeEl = this.container.querySelector(`#ft-hpp${n}-lube-bar`);
      if (lubeEl) {
        lubeEl.textContent = `${fmt(h.lube_oil_bar, 2)} bar`;
        lubeEl.setAttribute('fill', lubeCrit ? '#ef4444' : lubeLow ? '#f59e0b' : h.lube_pump_running ? '#10b981' : '#8da2bc');
      }
      this.container.querySelector(`#ft-hpp${n}-cool-dot`)?.setAttribute('fill', h.cool_pump_running ? '#38bdf8' : '#475569');
      this._txt(`ft-hpp${n}-hours`, `Run: ${fmt(h.run_hours, 0)} h`);
      this._txt(`ft-hpp${n}-st1`, `${fmt(h.stage1_bar, 1)} bar`);
      this._txt(`ft-hpp${n}-st2`, `${fmt(h.stage2_bar, 1)} bar`);
      this._txt(`ft-hpp${n}-temp`, `${fmt(h.manifold_temp_c, 1)} °C`);
      const dEl = this.container.querySelector(`#ft-hpp${n}-disch`);
      if (dEl) {
        dEl.textContent = fmt(h.discharge_bar, 1);
        dEl.setAttribute('fill', tripped || pCrit ? '#ef4444' : pHigh ? '#f59e0b' : run ? '#e6edf5' : '#8da2bc');
      }
      this.container.querySelector(`#ft-flow-hpp${n}-nz`)?.classList.toggle('stopped', !run);
    });

    // Dual 8-Lance Nozzle Manifolds (16 individually clickable valves)
    [1, 2].forEach((lineNum) => {
      const m = ft.nozzle_manifolds?.[String(lineNum)] || {
        lances: lineNum === 2 ? [true, true, true, false, true, true, true, false] : [false, false, false, false, false, false, false, false],
        open_count: lineNum === 2 ? 6 : 0,
      };
      const lances = m.lances || [];
      const openCnt = m.open_count ?? lances.filter(Boolean).length;
      const lineActive = activeLine === lineNum && Number(pv.feed_flow_kgh || 0) > 10 && !pv.hpp_tripped;
      this._txt(`ft-l${lineNum}-count`, `${openCnt}/8 OPEN`);
      this.container.querySelector(`#ft-flow-l${lineNum}-hdr`)?.classList.toggle('stopped', !(lineActive && openCnt > 0));

      for (let i = 1; i <= 8; i++) {
        const isOpen = Boolean(lances[i - 1]);
        const lv = this.container.querySelector(`#ft-lv-${lineNum}-${i}`);
        const ls = this.container.querySelector(`#ft-ls-${lineNum}-${i}`);
        if (lv) {
          lv.setAttribute('fill', isOpen ? (lineActive ? '#f59e0b' : '#38bdf8') : '#1e293b');
          lv.setAttribute('stroke', isOpen ? (lineActive ? '#fef08a' : '#7dd3fc') : '#64748b');
        }
        if (ls) {
          ls.setAttribute('opacity', isOpen ? (lineActive ? '0.92' : '0.45') : '0.06');
          ls.setAttribute('fill', lineActive ? '#eab308' : '#38bdf8');
        }
      }
    });

    // Auto-nozzle toolbar button state
    const autoNoz = Boolean(ft.auto_nozzle_mode ?? control.setpoints?.auto_nozzle_mode);
    const autoNozBtn = this.container.querySelector('#ft-btn-auto-nozzle');
    if (autoNozBtn) {
      autoNozBtn.className = `btn btn-sm ${autoNoz ? 'btn-primary' : 'btn-ghost'}`;
    }
    this._txt('ft-auto-noz-st', autoNoz ? t('common.on') : t('common.off'));

    // Bottom Summary Strip
    this._txt('ft-sum-route', `EVA ${activeEva} → TK-20${activeTank} → L${activeLine}`);
    this._txt('ft-sum-tank-tag', `TK-20${activeTank}`);
    const actLvl = pv.active_tank_level_pct ?? ft.tanks?.[String(activeTank)]?.level_pct ?? pv.balance_tank_level_pct ?? 60;
    this._txt('ft-sum-tank-lvl', `${fmt(actLvl, 1)}%`);
    const tankCard = this.container.querySelector('#ft-sum-tank-card');
    if (tankCard) {
      tankCard.classList.toggle('critical', actLvl <= (alarmsCfg.active_tank_level_pct?.lolo ?? 6));
      tankCard.classList.toggle('warning', actLvl > (alarmsCfg.active_tank_level_pct?.lolo ?? 6) && actLvl <= (alarmsCfg.active_tank_level_pct?.lo ?? 20));
    }

    this._txt('ft-sum-hpp-tag', `HPP-${activeHpp}`);
    this._txt('ft-sum-hpp-bar', `${fmt(pv.hpp_pressure_bar, 1)} bar`);
    const hppCard = this.container.querySelector('#ft-sum-hpp-card');
    if (hppCard) {
      const lube = pv.hpp_lube_oil_pressure_bar ?? 3.5;
      hppCard.classList.toggle('critical', Boolean(pv.hpp_tripped) || pv.hpp_pressure_bar >= 240 || lube <= 1.5);
      hppCard.classList.toggle('warning', !pv.hpp_tripped && ((pv.hpp_pressure_bar >= 220 && pv.hpp_pressure_bar < 240) || (lube > 1.5 && lube <= 2.2)));
    }

    // Recovery / Rework Tank TK-203
    const recTk = ft.recovery_tank || { tag: 'TK-203', level_pct: 8.5, n2_blanket: true, status: 'IDLE', agitator_running: false };
    const rLvl = Math.max(0, Math.min(100, Number(recTk.level_pct ?? 8.5)));
    const rFillH = Math.round((rLvl / 100) * 160);
    const rFill = this.container.querySelector('#ft-tk203-fill');
    if (rFill) {
      rFill.setAttribute('y', String(346 - rFillH));
      rFill.setAttribute('height', String(rFillH));
    }
    this._txt('ft-tk203-lvl', `${fmt(rLvl, 1)} %`);
    const rStEl = this.container.querySelector('#ft-tk203-st');
    if (rStEl) {
      rStEl.textContent = recTk.status || 'IDLE';
      rStEl.setAttribute('fill', recTk.status === 'COLLECTING' ? '#f59e0b' : '#8da2bc');
    }
    this.container.querySelector('#ft-tk203-ag')?.setAttribute('fill', recTk.agitator_running ? '#10b981' : '#475569');

    // Batch Cumulative Feed Tonnage
    const batchTons = Number(ft.batch_feed_tons ?? 0);
    this._txt('ft-svg-batch-tons', `${fmt(batchTons, 3)} T`);
    this._txt('ft-sum-batch', `${fmt(batchTons, 3)} T`);

    this._txt('ft-sum-medium', t(`ft.medium_${medium}`) || medium);
    const activeOpen = ft.nozzle_manifolds?.[String(activeLine)]?.open_count ?? pv.active_nozzles ?? 6;
    this._txt('ft-sum-noz-cfg', control.setpoints?.nozzle_config || '6x_std');
    this._txt('ft-sum-lances', `${activeOpen} / 8`);

    // 6-Program CIP Interlock Bar
    const cipGrid = this.container.querySelector('#ft-cip-grid');
    if (cipGrid) {
      const programs = Array.isArray(ft.cip_programs) && ft.cip_programs.length ? ft.cip_programs : DEFAULT_CIP_PROGRAMS;
      const isCold = (state.plant_state?.phase || 'PRODUCTION') === 'COLD_STANDBY';
      cipGrid.innerHTML = programs
        .map((p) => {
          const st = p.status || (isCold ? 'FREE' : 'INTLOCK');
          const isFree = st === 'FREE';
          return `
            <div class="cip-chip">
              <div class="cip-chip-name" title="${escapeHtml(pick(p, 'label'))}">${escapeHtml(pick(p, 'label'))}</div>
              <div>
                <span class="seq-pill ${isFree ? 'FREE' : 'INTLOCK'}">
                  ${isFree ? t('ft.cip_cold_free') : t('ft.cip_interlock')}
                </span>
              </div>
            </div>
          `;
        })
        .join('');
    }
  }
}
