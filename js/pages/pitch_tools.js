/**
 * V0.3 Pitch Edition Interactive Overlays (js/pages/pitch_tools.js):
 * - InstructorConsole: Live 9-fault injection drawer
 * - PitchTour: Floating 3-Minute Guided Pitch Tour (4 auto-stageable steps)
 * - ArchitectureModal: 4-Pillar Offline / Private Deployment & V1.0 Roadmap modal
 */

import { t, fmt, escapeHtml } from '../i18n.js';

const FAULT_DEFS = [
  { key: 'feed_ts_offset', labelKey: 'inst.f_feed_ts_offset', min: -10, max: 0, step: 0.5, unit: '%' },
  { key: 'feed_flow_bias', labelKey: 'inst.f_feed_flow_bias', min: -600, max: 800, step: 50, unit: 'kg/h' },
  { key: 'main_air_temp_offset', labelKey: 'inst.f_main_air_temp_offset', min: -30, max: 0, step: 1, unit: '°C' },
  { key: 'vfb_air_flow_offset', labelKey: 'inst.f_vfb_air_flow_offset', min: -6000, max: 0, step: 250, unit: 'kg/h' },
  { key: 'nozzle_clog_severity', labelKey: 'inst.f_nozzle_clog_severity', min: 0, max: 0.4, step: 0.02, unit: '' },
  { key: 'bagfilter_fouling_dp', labelKey: 'inst.f_bagfilter_fouling_dp', min: 0, max: 3.0, step: 0.1, unit: 'mbar' },
  { key: 'bagfilter_pulse_air_offset', labelKey: 'inst.f_bagfilter_pulse_air_offset', min: -2.5, max: 0, step: 0.1, unit: 'bar' },
  { key: 'tank_inflow_cut', labelKey: 'inst.f_tank_inflow_cut', min: 0, max: 1, step: 1, unit: '', isBool: true },
  { key: 'hpp_lube_oil_drop', labelKey: 'inst.f_hpp_lube_oil_drop', min: 0, max: 2.5, step: 0.1, unit: 'bar' },
];

export class InstructorConsole {
  constructor(drawerEl, backdropEl, { client, showToast }) {
    this.drawer = drawerEl;
    this.backdrop = backdropEl;
    this.client = client;
    this.showToast = showToast;
    this.isOpen = false;
    this.draft = {};
    this.lastActive = {};
    FAULT_DEFS.forEach((f) => {
      this.draft[f.key] = 0;
    });
    this.backdrop?.addEventListener('click', () => this.close());
  }

  open() {
    this.isOpen = true;
    this.backdrop?.classList.remove('hidden');
    this.drawer?.classList.remove('hidden');
    this.render();
  }

  close() {
    this.isOpen = false;
    this.backdrop?.classList.add('hidden');
    this.drawer?.classList.add('hidden');
  }

  toggle() {
    if (this.isOpen) this.close();
    else this.open();
  }

  update(state) {
    const active = state?.instructor?.active_faults || {};
    this.lastActive = active;
    let count = 0;
    FAULT_DEFS.forEach((f) => {
      const v = Number(active[f.key] || 0);
      if (Math.abs(v) > 1e-6) count += 1;
      if (!this.isOpen) this.draft[f.key] = v;
    });

    const hdrBadge = document.getElementById('hdr-inst-badge');
    if (hdrBadge) {
      hdrBadge.textContent = String(count);
      hdrBadge.classList.toggle('hidden', count === 0);
    }
    const drawerBadge = this.drawer?.querySelector('#inst-active-pill');
    if (drawerBadge) {
      drawerBadge.textContent = t('inst.active_badge', { n: count });
      drawerBadge.className = `status-pill ${count > 0 ? 'warning' : 'normal'}`;
    }
  }

  onLanguageChange() {
    if (this.isOpen) this.render();
  }

  render() {
    if (!this.drawer) return;
    const count = FAULT_DEFS.filter((f) => Math.abs(Number(this.lastActive[f.key] || 0)) > 1e-6).length;
    this.drawer.innerHTML = `
      <div class="drawer-header">
        <div>
          <div class="drawer-tag mono">INSTRUCTOR · LIVE OVERRIDE</div>
          <h2 class="drawer-title">${escapeHtml(t('inst.title'))}</h2>
        </div>
        <div class="drawer-header-right">
          <span id="inst-active-pill" class="status-pill ${count > 0 ? 'warning' : 'normal'}">${escapeHtml(t('inst.active_badge', { n: count }))}</span>
          <button id="inst-close-btn" class="btn-icon" aria-label="Close">✕</button>
        </div>
      </div>

      <div class="drawer-body" style="gap:9px">
        <div style="font-size:11.5px;color:var(--text-secondary)">${escapeHtml(t('inst.sub'))}</div>
        ${FAULT_DEFS.map((f) => {
          const val = Number(this.draft[f.key] || 0);
          const isAct = Math.abs(val) > 1e-6;
          if (f.isBool) {
            return `
              <div class="inst-fault-row ${isAct ? 'active' : ''}" id="inst-row-${f.key}">
                <div class="inst-fault-head">
                  <span>${escapeHtml(t(f.labelKey))}</span>
                  <button class="btn btn-sm ${isAct ? 'btn-danger' : 'btn-ghost'}" data-inst-bool="${f.key}">
                    ${isAct ? t('common.on') : t('common.off')}
                  </button>
                </div>
              </div>
            `;
          }
          return `
            <div class="inst-fault-row ${isAct ? 'active' : ''}" id="inst-row-${f.key}">
              <div class="inst-fault-head">
                <span>${escapeHtml(t(f.labelKey))}</span>
                <span class="mono" style="color:${isAct ? 'var(--amber)' : 'var(--cyan)'}" id="inst-val-${f.key}">
                  ${val > 0 ? '+' : ''}${fmt(val, f.step < 1 ? 2 : 0)} ${f.unit}
                </span>
              </div>
              <input type="range" data-inst-slider="${f.key}" min="${f.min}" max="${f.max}" step="${f.step}" value="${val}" />
            </div>
          `;
        }).join('')}
      </div>

      <div class="drawer-footer">
        <button id="inst-clear-btn" class="btn btn-sm btn-danger">${escapeHtml(t('inst.clear'))}</button>
        <div style="display:flex;gap:6px">
          <button id="inst-apply-btn" class="btn btn-sm btn-primary">${escapeHtml(t('inst.apply'))}</button>
          <button id="inst-close-foot" class="btn btn-sm btn-ghost">${escapeHtml(t('common.close'))}</button>
        </div>
      </div>
    `;

    this.drawer.querySelector('#inst-close-btn')?.addEventListener('click', () => this.close());
    this.drawer.querySelector('#inst-close-foot')?.addEventListener('click', () => this.close());

    this.drawer.querySelectorAll('[data-inst-slider]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const key = inp.getAttribute('data-inst-slider');
        const def = FAULT_DEFS.find((d) => d.key === key);
        const val = Number(inp.value);
        this.draft[key] = val;
        const valEl = this.drawer.querySelector(`#inst-val-${key}`);
        if (valEl) {
          valEl.textContent = `${val > 0 ? '+' : ''}${fmt(val, def.step < 1 ? 2 : 0)} ${def.unit}`;
          valEl.style.color = Math.abs(val) > 1e-6 ? 'var(--amber)' : 'var(--cyan)';
        }
        this.drawer.querySelector(`#inst-row-${key}`)?.classList.toggle('active', Math.abs(val) > 1e-6);
      });
    });

    this.drawer.querySelectorAll('[data-inst-bool]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-inst-bool');
        const next = Math.abs(Number(this.draft[key] || 0)) > 0.5 ? 0 : 1;
        this.draft[key] = next;
        this.render();
      });
    });

    this.drawer.querySelector('#inst-apply-btn')?.addEventListener('click', async () => {
      try {
        await this.client.setInstructorFaults({ faults: { ...this.draft } });
        this.showToast(t('inst.applied_toast'), 'warning');
      } catch (err) {
        this.showToast(err.message, 'error');
      }
    });

    this.drawer.querySelector('#inst-clear-btn')?.addEventListener('click', async () => {
      try {
        await this.client.setInstructorFaults({ clear_all: true });
        FAULT_DEFS.forEach((f) => {
          this.draft[f.key] = 0;
        });
        this.render();
        this.showToast(t('inst.cleared_toast'), 'success');
      } catch (err) {
        this.showToast(err.message, 'error');
      }
    });
  }
}

export class PitchTour {
  constructor(cardEl, { client, onNavigate, showToast }) {
    this.card = cardEl;
    this.client = client;
    this.onNavigate = onNavigate;
    this.showToast = showToast;
    this.isOpen = false;
    this.stepIdx = 0;
    this.steps = [
      {
        titleKey: 'pitch.s1_title',
        bodyKey: 'pitch.s1_body',
        stage: async () => {
          this.onNavigate?.('overview');
          await this.client.setInstructorFaults({ clear_all: true });
          await this.client.clockAction('reset');
        },
      },
      {
        titleKey: 'pitch.s2_title',
        bodyKey: 'pitch.s2_body',
        stage: async () => {
          this.onNavigate?.('overview');
          await this.client.clockAction('set_speed', { speed: 10 });
          await this.client.clockAction('play');
          await this.client.setInstructorFaults({ faults: { nozzle_clog_severity: 0.2 } });
        },
      },
      {
        titleKey: 'pitch.s3_title',
        bodyKey: 'pitch.s3_body',
        stage: async () => {
          this.onNavigate?.('feed_train');
        },
      },
      {
        titleKey: 'pitch.s4_title',
        bodyKey: 'pitch.s4_body',
        stage: async () => {
          await this.client.setInstructorFaults({ clear_all: true });
          await this.client.clockAction('pause');
          this.onNavigate?.('training');
        },
      },
    ];
  }

  open() {
    this.isOpen = true;
    this.card?.classList.remove('hidden');
    this.render();
  }

  close() {
    this.isOpen = false;
    this.card?.classList.add('hidden');
  }

  toggle() {
    if (this.isOpen) this.close();
    else this.open();
  }

  onLanguageChange() {
    if (this.isOpen) this.render();
  }

  render() {
    if (!this.card) return;
    const step = this.steps[this.stepIdx];
    this.card.innerHTML = `
      <div class="pitch-tour-head">
        <div class="panel-title" style="font-size:12.5px">
          <span>🎯 ${escapeHtml(t('pitch.title'))}</span>
        </div>
        <div style="display:flex;align-items:center;gap:8px">
          <span class="mono" style="font-size:11px;color:var(--cyan)">${escapeHtml(t('pitch.step_counter', { cur: this.stepIdx + 1, tot: this.steps.length }))}</span>
          <button id="pitch-close-btn" class="btn-icon" style="width:24px;height:24px" aria-label="Close">✕</button>
        </div>
      </div>

      <div class="pitch-tour-body">
        <div class="pitch-step-title">${escapeHtml(t(step.titleKey))}</div>
        <div class="pitch-step-desc">${escapeHtml(t(step.bodyKey))}</div>
        <button id="pitch-stage-btn" class="btn btn-sm btn-emerald" style="align-self:flex-start">${escapeHtml(t('pitch.stage'))}</button>
      </div>

      <div class="pitch-tour-foot">
        <button id="pitch-prev-btn" class="btn btn-sm btn-ghost" ${this.stepIdx === 0 ? 'disabled' : ''}>${escapeHtml(t('pitch.prev'))}</button>
        <div style="display:flex;gap:5px">
          ${this.steps
            .map(
              (_, i) =>
                `<span style="width:8px;height:8px;border-radius:50%;background:${i === this.stepIdx ? 'var(--cyan)' : 'var(--border-strong)'}"></span>`
            )
            .join('')}
        </div>
        <button id="pitch-next-btn" class="btn btn-sm btn-primary" ${this.stepIdx === this.steps.length - 1 ? 'disabled' : ''}>${escapeHtml(t('pitch.next'))}</button>
      </div>
    `;

    this.card.querySelector('#pitch-close-btn')?.addEventListener('click', () => this.close());
    this.card.querySelector('#pitch-prev-btn')?.addEventListener('click', () => {
      if (this.stepIdx > 0) {
        this.stepIdx -= 1;
        this.render();
      }
    });
    this.card.querySelector('#pitch-next-btn')?.addEventListener('click', () => {
      if (this.stepIdx < this.steps.length - 1) {
        this.stepIdx += 1;
        this.render();
      }
    });
    this.card.querySelector('#pitch-stage-btn')?.addEventListener('click', async () => {
      try {
        await step.stage();
        this.showToast(t('pitch.staged_toast', { n: this.stepIdx + 1 }), 'success');
      } catch (err) {
        this.showToast(err.message, 'error');
      }
    });
  }
}

export class ArchitectureModal {
  constructor(backdropEl, modalEl) {
    this.backdrop = backdropEl;
    this.modal = modalEl;
    this.isOpen = false;
    this.backdrop?.addEventListener('click', (e) => {
      if (e.target === this.backdrop) this.close();
    });
  }

  open() {
    this.isOpen = true;
    this.backdrop?.classList.remove('hidden');
    this.render();
  }

  close() {
    this.isOpen = false;
    this.backdrop?.classList.add('hidden');
  }

  onLanguageChange() {
    if (this.isOpen) this.render();
  }

  render() {
    if (!this.modal) return;
    const pillars = [
      { t: t('arch.p1_t'), b: t('arch.p1_b') },
      { t: t('arch.p2_t'), b: t('arch.p2_b') },
      { t: t('arch.p3_t'), b: t('arch.p3_b') },
      { t: t('arch.p4_t'), b: t('arch.p4_b') },
    ];
    this.modal.innerHTML = `
      <div class="drawer-header">
        <div>
          <span class="badge badge-training">${escapeHtml(t('arch.badge'))}</span>
          <h2 class="drawer-title" style="margin-top:4px">${escapeHtml(t('arch.title'))}</h2>
        </div>
        <button id="arch-close-btn" class="btn-icon" aria-label="Close">✕</button>
      </div>
      <div class="arch-grid">
        ${pillars
          .map(
            (p) => `
          <div class="arch-pillar">
            <h4>${escapeHtml(p.t)}</h4>
            <p>${escapeHtml(p.b)}</p>
          </div>
        `
          )
          .join('')}
      </div>
      <div class="drawer-footer">
        <span class="mono" style="font-size:11px;color:var(--text-muted)">MSD Simulator V0.4 · Stage-2 Copilot · 100% Offline</span>
        <button id="arch-close-foot" class="btn btn-sm btn-primary">${escapeHtml(t('common.close'))}</button>
      </div>
    `;
    this.modal.querySelector('#arch-close-btn')?.addEventListener('click', () => this.close());
    this.modal.querySelector('#arch-close-foot')?.addEventListener('click', () => this.close());
  }
}
