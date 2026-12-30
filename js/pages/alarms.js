/**
 * Page 06: Alarm & Event Log (报警与事件日志)
 * Full-Plant V0.2 18-channel Active Alarms with Acknowledge / Acknowledge All,
 * Alarm History, and filterable Audit Event Log (100% bilingual).
 */

import { t, pick, fmt, formatSimTime, escapeHtml } from '../i18n.js';

export class AlarmsPage {
  constructor(container, { client, showToast }) {
    this.container = container;
    this.client = client;
    this.showToast = showToast;
    this.activeCategory = 'ALL';
    this.activeLogTab = 'events';
    this.isActive = false;
    this.lastState = null;
    this.lastAlarmSig = '';
    this.events = [];
    this.alarmHistory = [];
    this.pollTimer = null;

    this.renderShell();
  }

  renderShell() {
    this.container.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:12px">
        <!-- Active Alarms Panel -->
        <div class="panel">
          <div class="panel-header">
            <div class="panel-title">
              <span data-i18n="alm.active_title">${t('alm.active_title')}</span>
              <span class="status-pill normal" id="alm-summary-pill">0</span>
            </div>
            <div style="display:flex;gap:8px;align-items:center">
              <button id="btn-ack-all" class="btn btn-sm btn-amber" data-i18n="alm.ack_all">${t('alm.ack_all')}</button>
              <button id="btn-alm-refresh" class="btn btn-sm btn-ghost" data-i18n="common.refresh">${t('common.refresh')}</button>
            </div>
          </div>
          <div class="table-scroll" id="alm-active-wrap">
            <div class="empty-state" data-i18n="alm.none">${t('alm.none')}</div>
          </div>
        </div>

        <!-- Audit Event Log & Alarm History Panel -->
        <div class="panel">
          <div class="panel-header" style="flex-wrap:wrap;gap:10px">
            <div style="display:flex;align-items:center;gap:8px">
              <button class="chip-btn active" data-logtab="events" data-i18n="alm.log_title">${t('alm.log_title')}</button>
              <button class="chip-btn" data-logtab="history" data-i18n="alm.history_title">${t('alm.history_title')}</button>
            </div>
            <div class="btn-group" id="alm-cat-filters">
              <button class="chip-btn active" data-cat="ALL" data-i18n="alm.cat_all">${t('alm.cat_all')}</button>
              <button class="chip-btn" data-cat="ALARM" data-i18n="alm.cat_alarm">${t('alm.cat_alarm')}</button>
              <button class="chip-btn" data-cat="OPERATOR" data-i18n="alm.cat_operator">${t('alm.cat_operator')}</button>
              <button class="chip-btn" data-cat="SCENARIO" data-i18n="alm.cat_scenario">${t('alm.cat_scenario')}</button>
              <button class="chip-btn" data-cat="SYSTEM" data-i18n="alm.cat_system">${t('alm.cat_system')}</button>
            </div>
          </div>
          <div class="table-scroll" style="max-height:380px" id="alm-log-wrap"></div>
        </div>
      </div>
    `;

    this.container.querySelector('#btn-ack-all')?.addEventListener('click', async () => {
      try {
        await this.client.ackAllAlarms();
        this.showToast(t('alm.ack_all'), 'success');
        await this.refreshLogs();
      } catch (err) {
        this.showToast(err.message, 'error');
      }
    });

    this.container.querySelector('#btn-alm-refresh')?.addEventListener('click', () => {
      this.refreshLogs();
    });

    this.container.querySelectorAll('[data-logtab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeLogTab = btn.getAttribute('data-logtab');
        this.container.querySelectorAll('[data-logtab]').forEach((b) => b.classList.toggle('active', b === btn));
        this.container.querySelector('#alm-cat-filters')?.classList.toggle('hidden', this.activeLogTab !== 'events');
        this.renderLogTable();
      });
    });

    this.container.querySelectorAll('[data-cat]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        this.activeCategory = btn.getAttribute('data-cat');
        this.container.querySelectorAll('[data-cat]').forEach((b) => b.classList.toggle('active', b === btn));
        await this.refreshLogs();
      });
    });
  }

  async onActivate() {
    this.isActive = true;
    await this.refreshLogs();
    if (!this.pollTimer) {
      this.pollTimer = setInterval(() => {
        if (this.isActive) this.refreshLogs();
      }, 2500);
    }
  }

  onDeactivate() {
    this.isActive = false;
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  onLanguageChange() {
    if (this.lastState) this.renderActiveAlarms(this.lastState.alarms);
    this.renderLogTable();
  }

  async refreshLogs() {
    try {
      const [evRes, almRes] = await Promise.all([
        this.client.getEvents(this.activeCategory, 200),
        this.client.getAlarms(),
      ]);
      this.events = evRes?.events || [];
      this.alarmHistory = almRes?.history || [];
      if (almRes?.active && this.lastState) {
        this.renderActiveAlarms({
          ...this.lastState.alarms,
          active: almRes.active,
        });
      }
      this.renderLogTable();
    } catch (_) {
      // ignore transient errors
    }
  }

  update(state) {
    if (!state) return;
    this.lastState = state;
    const alarms = state.alarms || { active: [], unacknowledged_count: 0, highest_severity: 'NORMAL' };
    this.renderActiveAlarms(alarms);

    const sig = (alarms.active || []).map((a) => `${a.alarm_id}:${a.acknowledged}`).join('|');
    if (sig !== this.lastAlarmSig) {
      this.lastAlarmSig = sig;
      if (this.isActive) this.refreshLogs();
    }
  }

  _sevClass(sev) {
    const s = String(sev || '').toUpperCase();
    if (s === 'HIHI' || s === 'LOLO' || s === 'TRIP' || s === 'FAULT') return 'critical';
    if (s === 'HI' || s === 'LO') return 'warning';
    return 'normal';
  }

  _unitLabel(sub) {
    const key = `eq.${sub}`;
    const label = t(key);
    return label === key ? sub : label;
  }

  renderActiveAlarms(alarms) {
    const list = alarms?.active || [];
    const pill = this.container.querySelector('#alm-summary-pill');
    const ackAllBtn = this.container.querySelector('#btn-ack-all');
    const wrap = this.container.querySelector('#alm-active-wrap');

    const unack = list.filter((a) => !a.acknowledged).length;
    if (pill) {
      pill.textContent = list.length ? `${list.length} (${t('common.unack', { n: unack })})` : t('common.no_alarms');
      const hi = String(alarms?.highest_severity || 'NORMAL').toUpperCase();
      const sevClass =
        list.length === 0
          ? 'normal'
          : ['CRITICAL', 'HIHI', 'LOLO', 'TRIP', 'FAULT'].includes(hi)
            ? 'critical'
            : ['WARNING', 'HI', 'LO'].includes(hi) || list.length > 0
              ? 'warning'
              : 'normal';
      pill.className = `status-pill ${sevClass}`;
    }
    if (ackAllBtn) ackAllBtn.disabled = unack === 0;

    if (!wrap) return;
    if (!list.length) {
      wrap.innerHTML = `<div class="empty-state" style="color:var(--emerald)">✓ ${t('alm.none')}</div>`;
      return;
    }

    wrap.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>${t('alm.col_sev')}</th>
            <th>${t('alm.col_unit')}</th>
            <th>${t('alm.col_param')}</th>
            <th>${t('alm.col_val')}</th>
            <th>${t('alm.col_lim')}</th>
            <th>${t('alm.col_diag')}</th>
            <th>${t('alm.col_time')}</th>
            <th>${t('alm.col_status')}</th>
            <th>${t('alm.col_action')}</th>
          </tr>
        </thead>
        <tbody>
          ${list
            .map((a) => {
              const sc = this._sevClass(a.severity);
              const detailTxt = pick(a, 'detail');
              const guideTxt = pick(a, 'guidance');
              return `
                <tr>
                  <td><span class="status-pill ${sc}">${escapeHtml(a.severity)}</span></td>
                  <td>${escapeHtml(this._unitLabel(a.subsystem))}</td>
                  <td>
                    <div style="font-weight:600">${escapeHtml(pick(a, 'label') || a.tag)}</div>
                    <div class="mono" style="font-size:10.5px;color:var(--text-muted)">${escapeHtml(a.tag)}</div>
                  </td>
                  <td class="mono" style="font-weight:700;color:${sc === 'critical' ? '#fca5a5' : 'var(--amber)'}">${fmt(a.value, 2)} ${escapeHtml(a.unit || '')}</td>
                  <td class="mono">${fmt(a.threshold, 2)} ${escapeHtml(a.unit || '')}</td>
                  <td style="max-width:340px">
                    ${detailTxt ? `<div class="alarm-diag-detail">${escapeHtml(detailTxt)}</div>` : '<span style="color:var(--text-muted)">—</span>'}
                    ${guideTxt ? `<div class="alarm-diag-guide">💡 ${escapeHtml(guideTxt)}</div>` : ''}
                  </td>
                  <td class="mono">${formatSimTime(a.raised_sim_time_s)}</td>
                  <td>
                    <span class="status-pill ${a.acknowledged ? 'muted' : 'warning'}">
                      ${a.acknowledged ? t('alm.acked') : t('alm.unacked')}
                    </span>
                  </td>
                  <td>
                    <button class="btn btn-sm ${a.acknowledged ? 'btn-ghost' : 'btn-amber'}" data-ack-id="${escapeHtml(a.alarm_id)}" ${a.acknowledged ? 'disabled' : ''}>
                      ${t('alm.ack')}
                    </button>
                  </td>
                </tr>
              `;
            })
            .join('')}
        </tbody>
      </table>
    `;

    wrap.querySelectorAll('[data-ack-id]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-ack-id');
        try {
          await this.client.ackAlarm(id);
          this.showToast(`${t('alm.acked')}: ${id}`, 'success');
          await this.refreshLogs();
        } catch (err) {
          this.showToast(err.message, 'error');
        }
      });
    });
  }

  renderLogTable() {
    const wrap = this.container.querySelector('#alm-log-wrap');
    if (!wrap) return;

    if (this.activeLogTab === 'history') {
      if (!this.alarmHistory.length) {
        wrap.innerHTML = `<div class="empty-state">—</div>`;
        return;
      }
      wrap.innerHTML = `
        <table class="data-table">
          <thead>
            <tr>
              <th>${t('alm.col_sev')}</th>
              <th>${t('alm.col_unit')}</th>
              <th>${t('alm.col_param')}</th>
              <th>${t('alm.col_val')}</th>
              <th>${t('alm.col_diag')}</th>
              <th>${t('alm.col_raised')}</th>
              <th>${t('alm.col_cleared')}</th>
              <th>${t('alm.col_status')}</th>
            </tr>
          </thead>
          <tbody>
            ${[...this.alarmHistory]
              .reverse()
              .map((a) => {
                const sc = this._sevClass(a.severity);
                const detailTxt = pick(a, 'detail');
                return `
                  <tr>
                    <td><span class="status-pill ${sc}">${escapeHtml(a.severity)}</span></td>
                    <td>${escapeHtml(this._unitLabel(a.subsystem))}</td>
                    <td>${escapeHtml(pick(a, 'label') || a.tag)}</td>
                    <td class="mono">${fmt(a.value, 2)} ${escapeHtml(a.unit || '')}</td>
                    <td style="max-width:300px;font-size:11.5px;color:var(--text-secondary)">${escapeHtml(detailTxt || '—')}</td>
                    <td class="mono">${formatSimTime(a.raised_sim_time_s)}</td>
                    <td class="mono">${a.cleared_sim_time_s != null ? formatSimTime(a.cleared_sim_time_s) : t('alm.still_active')}</td>
                    <td class="mono">${a.acknowledged ? t('alm.acked') : t('alm.unacked')}</td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      `;
      return;
    }

    if (!this.events.length) {
      wrap.innerHTML = `<div class="empty-state">—</div>`;
      return;
    }

    const catColor = (cat) => {
      if (cat === 'ALARM') return 'critical';
      if (cat === 'OPERATOR') return 'info';
      if (cat === 'SCENARIO') return 'warning';
      return 'muted';
    };

    wrap.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>${t('alm.col_time')}</th>
            <th>${t('alm.col_cat')}</th>
            <th>${t('alm.col_code')}</th>
            <th>${t('alm.col_desc')}</th>
          </tr>
        </thead>
        <tbody>
          ${[...this.events]
            .reverse()
            .map(
              (ev) => `
              <tr>
                <td class="mono">${formatSimTime(ev.sim_time_s)}</td>
                <td><span class="status-pill ${catColor(ev.category)}">${escapeHtml(ev.category)}</span></td>
                <td class="mono" style="color:var(--text-secondary)">${escapeHtml(ev.code)}</td>
                <td>${escapeHtml(pick(ev, 'message'))}</td>
              </tr>
            `
            )
            .join('')}
        </tbody>
      </table>
    `;
  }
}
