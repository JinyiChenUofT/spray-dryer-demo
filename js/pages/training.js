/**
 * Page 07: Training & Assessment (培训与考核评估)
 * Dynamically renders all 9 V0.2 scenarios (steady_state, cold_startup_practice, Case 01–07)
 * from /api/config, Active Exam Console with Diagnosis Submission, and 100-Point Assessment Report + Exports.
 */

import { t, pick, fmt, formatSimTime, escapeHtml } from '../i18n.js';

export class TrainingPage {
  constructor(container, { client, showToast, onNavigate }) {
    this.container = container;
    this.client = client;
    this.showToast = showToast;
    this.onNavigate = onNavigate;
    this.config = null;
    this.lastState = null;
    this.selectedScenarioId = 'case_01_feed_ts_drop';
    this.selectedDiagnosisId = null;
    this.showHint = false;
    this.latestReport = null;
    this.reportList = [];
    this.lastReportIdSeen = null;
    this.rendered = false;
  }

  init(config) {
    this.config = config;
    this.renderShell();
    this.rendered = true;
    this.loadLatestReport();
    if (this.lastState) this.update(this.lastState);
  }

  _getScenariosList() {
    const raw = this.config?.scenarios;
    if (!raw) return [];
    return Array.isArray(raw) ? raw : Object.values(raw);
  }

  _getScenarioById(id) {
    return this._getScenariosList().find((s) => s.id === id) || null;
  }

  async onActivate() {
    await this.loadLatestReport();
  }

  onLanguageChange() {
    if (this.rendered) {
      this.renderShell();
      if (this.lastState) this.update(this.lastState);
      if (this.latestReport) this.renderReport(this.latestReport);
    }
  }

  async loadLatestReport() {
    try {
      const [latestRes, listRes] = await Promise.all([
        this.client.getLatestReport(),
        this.client.getReports(),
      ]);
      this.reportList = listRes?.reports || [];
      if (latestRes && latestRes.report_id) {
        this.latestReport = latestRes;
      } else if (latestRes && latestRes.report && latestRes.report.report_id) {
        this.latestReport = latestRes.report;
      }
      this.renderReport(this.latestReport);
    } catch (_) {
      // ignore if no report yet
    }
  }

  renderShell() {
    const scenarios = this._getScenariosList();
    const diagCatalog = this.config?.diagnosis_catalog || [];

    const diffLabel = (d) => {
      const k = `trn.diff_${d}`;
      const val = t(k);
      return val === k ? d : val;
    };
    const diffBadge = (d) => {
      if (d === 'advanced') return 'critical';
      if (d === 'intermediate') return 'warning';
      if (d === 'beginner' || d === 'guided') return 'info';
      return 'muted';
    };

    this.container.innerHTML = `
      <!-- Active Exam Console (shown when an exam is running) -->
      <div id="trn-active-console" class="exam-active-panel hidden">
        <div class="panel-header" style="background:#14263a">
          <div class="panel-title">
            <span class="status-pill info" data-i18n="trn.active_exam">${t('trn.active_exam')}</span>
            <span id="trn-active-title">—</span>
          </div>
          <div style="display:flex;gap:8px;align-items:center">
            <button id="btn-trn-hint" class="btn btn-sm btn-ghost" data-i18n="trn.show_hint">${t('trn.show_hint')}</button>
            <button id="btn-trn-finish" class="btn btn-sm btn-emerald" data-i18n="trn.finish_btn">${t('trn.finish_btn')}</button>
          </div>
        </div>

        <div class="exam-console-grid">
          <!-- Left: Live Exam Progress & Hint -->
          <div style="display:flex;flex-direction:column;gap:10px">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
              <div class="drawer-kv">
                <div class="drawer-kv-lbl" data-i18n="trn.elapsed">${t('trn.elapsed')}</div>
                <div class="drawer-kv-val mono" id="trn-elapsed">00:00 / 06:00</div>
              </div>
              <div class="drawer-kv">
                <div class="drawer-kv-lbl" data-i18n="trn.fault_status">${t('trn.fault_status')}</div>
                <div class="drawer-kv-val" id="trn-fault-status" style="font-size:13px">—</div>
              </div>
            </div>

            <div class="drawer-kv">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <span class="drawer-kv-lbl" data-i18n="trn.recovery_hold">${t('trn.recovery_hold')}</span>
                <span class="mono" style="font-size:12px;font-weight:700" id="trn-hold-text">0s / 45s</span>
              </div>
              <div class="recovery-progress-track">
                <div class="recovery-progress-fill" id="trn-hold-bar" style="width:0%"></div>
              </div>
              <div id="trn-recovered-msg" class="hidden" style="margin-top:6px;font-size:11.5px;color:var(--emerald);font-weight:600" data-i18n="trn.recovered_ok">${t('trn.recovered_ok')}</div>
            </div>

            <div id="trn-hint-box" class="hidden" style="padding:9px 11px;background:var(--amber-dim);border:1px solid var(--amber-border);border-radius:4px;font-size:12px;color:#fde68a"></div>

            <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:auto">
              <button id="btn-jump-overview" class="btn btn-sm btn-ghost">01 ${t('nav.overview')}</button>
              <button id="btn-jump-feed" class="btn btn-sm btn-ghost">02 ${t('nav.feed_train')}</button>
              <button id="btn-jump-control" class="btn btn-sm btn-primary">03 ${t('nav.control')}</button>
              <button id="btn-jump-trends" class="btn btn-sm btn-ghost">04 ${t('nav.trends')}</button>
            </div>
          </div>

          <!-- Right: Anomaly Root-Cause Diagnosis Submission -->
          <div style="display:flex;flex-direction:column;gap:8px">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <span style="font-weight:650;font-size:12.5px" data-i18n="trn.diag_title">${t('trn.diag_title')}</span>
              <span class="mono" style="font-size:11px;color:var(--text-secondary)" id="trn-diag-meta"></span>
            </div>
            <div class="diagnosis-list" id="trn-diag-list">
              ${diagCatalog
                .map(
                  (d) => `
                  <label class="diag-option" data-diag-id="${escapeHtml(d.id)}">
                    <input type="radio" name="diag_choice" value="${escapeHtml(d.id)}" ${this.selectedDiagnosisId === d.id ? 'checked' : ''} />
                    <span>${escapeHtml(pick(d, 'label'))}</span>
                  </label>
                `
                )
                .join('')}
            </div>
            <div style="display:flex;justify-content:flex-end;margin-top:2px">
              <button id="btn-submit-diag" class="btn btn-primary" data-i18n="trn.diag_submit">${t('trn.diag_submit')}</button>
            </div>
          </div>
        </div>
      </div>

      <!-- Scenario Selector Grid (All 9 V0.2 Scenarios) -->
      <div class="section-heading">
        <h3 data-i18n="trn.select_title">${t('trn.select_title')}</h3>
        <span class="badge badge-training">100-PT RUBRIC · 9 SCENARIOS · V0.2</span>
      </div>

      <div class="scenario-grid" id="trn-scenario-grid">
        ${scenarios
          .map((sc) => {
            const objs = (pick(sc, 'learning_objectives') || []).slice(0, 2);
            return `
              <div class="scenario-card ${sc.id === this.selectedScenarioId ? 'selected' : ''}" data-scenario-id="${escapeHtml(sc.id)}">
                <div class="scenario-card-top">
                  <span class="mono" style="font-weight:700;color:var(--cyan);font-size:11.5px">${escapeHtml(sc.code)}</span>
                  <span class="status-pill ${diffBadge(sc.difficulty)}">${escapeHtml(diffLabel(sc.difficulty))}</span>
                </div>
                <div class="scenario-title">${escapeHtml(pick(sc, 'title'))}</div>
                <div class="scenario-desc">${escapeHtml(pick(sc, 'description'))}</div>
                ${
                  objs.length
                    ? `<ul class="scenario-objectives">${objs.map((o) => `<li>${escapeHtml(o)}</li>`).join('')}</ul>`
                    : ''
                }
              </div>
            `;
          })
          .join('')}
      </div>

      <!-- Initial Condition Setup & Start Exam Bar -->
      <div class="launch-bar">
        <div class="launch-fields">
          <div class="field-group">
            <label data-i18n="trn.operator_name">${t('trn.operator_name')}</label>
            <input type="text" id="trn-op-name" value="Operator" style="width:140px;font-family:var(--font-sans)" />
          </div>
          <div class="field-group">
            <label data-i18n="trn.init_feed">${t('trn.init_feed')} (kg/h)</label>
            <input type="number" id="trn-init-feed" placeholder="3000" min="1500" max="4200" step="50" style="width:120px" />
          </div>
          <div class="field-group">
            <label data-i18n="trn.init_temp">${t('trn.init_temp')} (°C)</label>
            <input type="number" id="trn-init-temp" placeholder="190" min="155" max="215" step="1" style="width:120px" />
          </div>
          <div class="field-group">
            <label data-i18n="trn.init_mode">${t('trn.init_mode')}</label>
            <select id="trn-init-mode" style="width:120px">
              <option value="MANUAL">MANUAL</option>
              <option value="AUTO">AUTO</option>
            </select>
          </div>
        </div>
        <button id="btn-start-scenario" class="btn btn-primary" style="padding:8px 18px;font-size:13px" data-i18n="trn.start_exam_btn">${t('trn.start_exam_btn')}</button>
      </div>

      <!-- Assessment Report Panel -->
      <div class="panel" id="trn-report-panel">
        <div class="panel-header">
          <div class="panel-title">
            <span data-i18n="trn.report_title">${t('trn.report_title')}</span>
            <span id="trn-report-id-pill" class="mono panel-sub"></span>
          </div>
          <div id="trn-export-btns" class="hidden" style="display:flex;gap:6px">
            <a id="exp-html" class="btn btn-sm btn-primary" target="_blank" download data-i18n="trn.export_html">${t('trn.export_html')}</a>
            <a id="exp-json" class="btn btn-sm btn-ghost" target="_blank" download data-i18n="trn.export_json">${t('trn.export_json')}</a>
            <a id="exp-md" class="btn btn-sm btn-ghost" target="_blank" download data-i18n="trn.export_md">${t('trn.export_md')}</a>
          </div>
        </div>
        <div id="trn-report-body">
          <div class="empty-state" data-i18n="trn.no_report">${t('trn.no_report')}</div>
        </div>
      </div>
    `;

    this._bindEvents();
    this._updateStartButtonLabel();
  }

  _bindEvents() {
    this.container.querySelectorAll('.scenario-card').forEach((card) => {
      card.addEventListener('click', () => {
        this.selectedScenarioId = card.getAttribute('data-scenario-id');
        this.container.querySelectorAll('.scenario-card').forEach((c) => c.classList.toggle('selected', c === card));
        this._updateStartButtonLabel();
      });
    });

    this.container.querySelector('#btn-start-scenario')?.addEventListener('click', async () => {
      const opName = this.container.querySelector('#trn-op-name')?.value.trim() || 'Operator';
      const initFeed = this.container.querySelector('#trn-init-feed')?.value;
      const initTemp = this.container.querySelector('#trn-init-temp')?.value;
      const initMode = this.container.querySelector('#trn-init-mode')?.value || 'MANUAL';

      const overrides = {};
      if (initFeed !== '' && !Number.isNaN(Number(initFeed))) overrides.feed_flow_kgh = Number(initFeed);
      if (initTemp !== '' && !Number.isNaN(Number(initTemp))) overrides.main_air_temp_c = Number(initTemp);
      if (initMode) overrides.control_mode = initMode;

      try {
        this.selectedDiagnosisId = null;
        this.showHint = false;
        await this.client.startTraining(this.selectedScenarioId, opName, overrides);
        await this.client.clockAction('play');
        const sc = this._getScenarioById(this.selectedScenarioId);
        this.showToast(`${pick(sc, 'title') || this.selectedScenarioId}`, 'success');
        // If Cold Standby SOP Practice, jump straight to Sequence & Control page
        if (this.selectedScenarioId === 'cold_startup_practice') {
          this.onNavigate?.('control');
        }
      } catch (err) {
        this.showToast(err.message, 'error');
      }
    });

    this.container.querySelectorAll('.diag-option').forEach((opt) => {
      opt.addEventListener('click', () => {
        const id = opt.getAttribute('data-diag-id');
        this.selectedDiagnosisId = id;
        const radio = opt.querySelector('input[type="radio"]');
        if (radio) radio.checked = true;
        this.container.querySelectorAll('.diag-option').forEach((o) => o.classList.toggle('selected', o === opt));
      });
    });

    this.container.querySelector('#btn-submit-diag')?.addEventListener('click', async () => {
      if (!this.selectedDiagnosisId) {
        this.showToast(t('common.select_diag_first'), 'warning');
        return;
      }
      try {
        const res = await this.client.submitDiagnosis(this.selectedDiagnosisId);
        this.showToast(pick(res, 'message') || t('trn.diag_submit'), res.accepted ? 'success' : 'warning');
      } catch (err) {
        this.showToast(err.message, 'error');
      }
    });

    this.container.querySelector('#btn-trn-hint')?.addEventListener('click', () => {
      this.showHint = !this.showHint;
      this._renderHint();
    });

    this.container.querySelector('#btn-trn-finish')?.addEventListener('click', async () => {
      try {
        const report = await this.client.finishTraining();
        this.latestReport = report;
        this.lastReportIdSeen = report?.report_id || null;
        this.renderReport(report);
        this.showToast(`${t('trn.report_title')}: ${fmt(report.total_score, 1)} / 100 (${report.grade})`, 'success');
        this.container.querySelector('#trn-report-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } catch (err) {
        this.showToast(err.message, 'error');
      }
    });

    this.container.querySelector('#btn-jump-overview')?.addEventListener('click', () => this.onNavigate?.('overview'));
    this.container.querySelector('#btn-jump-feed')?.addEventListener('click', () => this.onNavigate?.('feed_train'));
    this.container.querySelector('#btn-jump-control')?.addEventListener('click', () => this.onNavigate?.('control'));
    this.container.querySelector('#btn-jump-trends')?.addEventListener('click', () => this.onNavigate?.('trends'));
  }

  _updateStartButtonLabel() {
    const sc = this._getScenarioById(this.selectedScenarioId);
    const btn = this.container.querySelector('#btn-start-scenario');
    if (btn) {
      btn.textContent = sc?.is_training_case ? t('trn.start_exam_btn') : t('trn.start_btn');
    }
  }

  _renderHint() {
    const hintBox = this.container.querySelector('#trn-hint-box');
    const hintBtn = this.container.querySelector('#btn-trn-hint');
    if (!hintBox || !hintBtn) return;
    hintBtn.textContent = this.showHint ? t('trn.hide_hint') : t('trn.show_hint');
    if (!this.showHint) {
      hintBox.classList.add('hidden');
      return;
    }
    const sc = this._getScenarioById(this.lastState?.training?.scenario_id);
    const hintText = pick(sc?.diagnosis, 'hint') || '';
    hintBox.textContent = `💡 ${hintText}`;
    hintBox.classList.remove('hidden');
  }

  update(state) {
    if (!state) return;
    this.lastState = state;
    if (!this.rendered) return;

    const tr = state.training || {};
    const consoleEl = this.container.querySelector('#trn-active-console');
    if (consoleEl) consoleEl.classList.toggle('hidden', !tr.is_exam_active);

    if (tr.is_exam_active) {
      const titleEl = this.container.querySelector('#trn-active-title');
      if (titleEl) titleEl.textContent = `${tr.scenario_code || ''} · ${pick(tr, 'scenario_title')}`;

      const elEl = this.container.querySelector('#trn-elapsed');
      if (elEl) elEl.textContent = `${formatSimTime(tr.elapsed_s)} / ${formatSimTime(tr.max_duration_s)}`;

      const fltEl = this.container.querySelector('#trn-fault-status');
      if (fltEl) {
        fltEl.textContent = tr.fault_triggered ? t('trn.fault_active') : t('trn.fault_pending');
        fltEl.style.color = tr.fault_triggered ? 'var(--amber)' : 'var(--text-secondary)';
      }

      const holdProg = Number(tr.recovery_hold_progress_s || 0);
      const holdTgt = Math.max(1, Number(tr.recovery_hold_target_s || 45));
      const holdPct = Math.min(100, (holdProg / holdTgt) * 100);
      const holdTxt = this.container.querySelector('#trn-hold-text');
      const holdBar = this.container.querySelector('#trn-hold-bar');
      if (holdTxt) holdTxt.textContent = `${fmt(holdProg, 0)}s / ${fmt(holdTgt, 0)}s`;
      if (holdBar) {
        holdBar.style.width = `${holdPct}%`;
        holdBar.classList.toggle('done', Boolean(tr.recovered));
      }
      this.container.querySelector('#trn-recovered-msg')?.classList.toggle('hidden', !tr.recovered);

      const metaEl = this.container.querySelector('#trn-diag-meta');
      if (metaEl) {
        metaEl.textContent = `${t('trn.diag_attempts')}: ${tr.diagnosis_attempts || 0}${
          tr.last_diagnosis_id ? ` · ${tr.last_diagnosis_id}` : ''
        }`;
      }
      this._renderHint();
    }

    if (tr.latest_report_id && tr.latest_report_id !== this.lastReportIdSeen) {
      this.lastReportIdSeen = tr.latest_report_id;
      this.loadLatestReport();
    }
  }

  renderReport(report) {
    const body = this.container.querySelector('#trn-report-body');
    const idPill = this.container.querySelector('#trn-report-id-pill');
    const expBtns = this.container.querySelector('#trn-export-btns');
    if (!body) return;

    if (!report || !report.report_id) {
      if (idPill) idPill.textContent = '';
      expBtns?.classList.add('hidden');
      body.innerHTML = `<div class="empty-state">${t('trn.no_report')}</div>`;
      return;
    }

    if (idPill) idPill.textContent = `${report.report_id} · ${report.operator_name || 'Operator'}`;
    if (expBtns) {
      expBtns.classList.remove('hidden');
      this.container.querySelector('#exp-html').href = this.client.getExportUrl(report.report_id, 'html');
      this.container.querySelector('#exp-json').href = this.client.getExportUrl(report.report_id, 'json');
      this.container.querySelector('#exp-md').href = this.client.getExportUrl(report.report_id, 'md');
    }

    const score = Number(report.total_score || 0);
    const maxScore = Number(report.max_score || 100);
    const pct = Math.max(0, Math.min(100, (score / maxScore) * 100));
    const ringColor = score >= 80 ? '#10b981' : score >= 70 ? '#38bdf8' : score >= 60 ? '#f59e0b' : '#ef4444';
    const r = 60;
    const circ = 2 * Math.PI * r;
    const dashOffset = circ * (1 - pct / 100);

    const dims = Object.values(report.dimensions || {});
    const m = report.metrics || {};
    const wrongActions = report.wrong_actions || [];
    const recos = report.recommendations || [];
    const timeline = report.action_timeline || [];

    body.innerHTML = `
      <div class="report-hero">
        <div class="score-ring-wrap">
          <svg viewBox="0 0 156 156" width="144" height="144">
            <circle cx="78" cy="78" r="${r}" fill="none" stroke="#1a2636" stroke-width="10"/>
            <circle cx="78" cy="78" r="${r}" fill="none" stroke="${ringColor}" stroke-width="10"
                    stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${dashOffset.toFixed(1)}"
                    stroke-linecap="round" transform="rotate(-90 78 78)"/>
            <text x="78" y="73" text-anchor="middle" fill="#e6edf5" font-size="25" font-weight="700" class="mono">${fmt(score, 1)}</text>
            <text x="78" y="93" text-anchor="middle" fill="#8da2bc" font-size="10" class="mono">/ ${fmt(maxScore, 0)} · ${escapeHtml(report.grade)}</text>
          </svg>
          <div style="text-align:center">
            <div style="font-weight:700;color:${ringColor};font-size:13px">${escapeHtml(pick(report, 'grade_label'))}</div>
            <div style="font-size:11.5px;color:var(--text-secondary);margin-top:2px">${escapeHtml(pick(report, 'scenario_title'))}</div>
          </div>
        </div>

        <div class="dim-list">
          ${dims
            .map((d) => {
              const dpct = d.max > 0 ? Math.min(100, (d.score / d.max) * 100) : 0;
              const cls = dpct >= 80 ? 'high' : dpct >= 60 ? 'mid' : 'low';
              return `
                <div class="dim-row">
                  <div class="dim-row-head">
                    <span>${escapeHtml(pick(d, 'label'))}</span>
                    <span class="mono">${fmt(d.score, 1)} / ${fmt(d.max, 0)}</span>
                  </div>
                  <div class="dim-bar-track">
                    <div class="dim-bar-fill ${cls}" style="width:${dpct}%"></div>
                  </div>
                  <div class="dim-detail">${escapeHtml(pick(d, 'detail'))}</div>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>

      <!-- Key Exam Metrics Strip -->
      <div class="metrics-strip">
        <div class="metric-mini">
          <span class="metric-mini-lbl">${t('trn.m_reaction')}</span>
          <span class="metric-mini-val mono">${m.reaction_time_s != null ? `${fmt(m.reaction_time_s, 1)} s` : '—'}</span>
        </div>
        <div class="metric-mini">
          <span class="metric-mini-lbl">${t('trn.m_recovery')}</span>
          <span class="metric-mini-val mono">${m.recovery_time_s != null ? `${fmt(m.recovery_time_s, 1)} s` : '—'}</span>
        </div>
        <div class="metric-mini">
          <span class="metric-mini-lbl">${t('trn.m_recovered')}</span>
          <span class="metric-mini-val" style="color:${m.recovered ? 'var(--emerald)' : 'var(--amber)'}">${m.recovered ? t('common.yes') : t('common.no')}</span>
        </div>
        <div class="metric-mini">
          <span class="metric-mini-lbl">${t('trn.m_diag')}</span>
          <span class="metric-mini-val mono" style="font-size:11.5px;color:${m.submitted_diagnosis === m.correct_root_cause ? 'var(--emerald)' : 'var(--crimson)'}">
            ${escapeHtml(m.submitted_diagnosis || t('common.none'))}
          </span>
        </div>
        <div class="metric-mini">
          <span class="metric-mini-lbl">${t('trn.m_changes')}</span>
          <span class="metric-mini-val mono">${m.total_control_changes ?? 0}</span>
        </div>
        <div class="metric-mini">
          <span class="metric-mini-lbl">${t('trn.m_trip')}</span>
          <span class="metric-mini-val" style="color:${m.hpp_trip_occurred ? 'var(--crimson)' : 'var(--emerald)'}">${m.hpp_trip_occurred ? t('common.tripped') : t('common.safe')}</span>
        </div>
      </div>

      <!-- Penalties & Coaching Recommendations -->
      <div class="panel-body" style="display:grid;grid-template-columns:1fr 1fr;gap:14px">
        <div>
          <div class="drawer-section-title">${t('trn.wrong_title')}</div>
          ${
            wrongActions.length
              ? wrongActions
                  .map(
                    (w) => `
                  <div class="wrong-action-item">
                    <strong>−${fmt(w.penalty_points || w.penalty || 0, 1)} pts</strong> · ${escapeHtml(pick(w, 'description') || w.id || JSON.stringify(w))}
                  </div>
                `
                  )
                  .join('')
              : `<div style="color:var(--emerald);font-size:12px">✓ ${t('trn.no_wrong')}</div>`
          }
        </div>
        <div>
          <div class="drawer-section-title">${t('trn.reco_title')}</div>
          <ul class="reco-list">
            ${
              recos.length
                ? recos.map((r) => `<li class="reco-item">${escapeHtml(pick(r, '') || r.zh || r.en || '')}</li>`).join('')
                : `<li class="reco-item">—</li>`
            }
          </ul>
        </div>
      </div>

      <!-- Action Timeline -->
      ${
        timeline.length
          ? `
        <div class="panel-body" style="border-top:1px solid var(--border)">
          <div class="drawer-section-title">${t('trn.timeline_title')}</div>
          <div class="table-scroll" style="max-height:220px">
            <table class="data-table">
              <thead>
                <tr><th>${t('alm.col_time')}</th><th>${t('alm.col_code')}</th><th>${t('alm.col_desc')}</th></tr>
              </thead>
              <tbody>
                ${timeline
                  .map(
                    (ev) => `
                    <tr>
                      <td class="mono">${formatSimTime(ev.sim_time_s)}</td>
                      <td class="mono" style="color:var(--cyan)">${escapeHtml(ev.code || ev.type || '')}</td>
                      <td>${escapeHtml(pick(ev, 'message') || ev.detail || '')}</td>
                    </tr>
                  `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      `
          : ''
      }
    `;
  }
}
