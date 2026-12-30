/**
 * Main SCADA HMI Application Coordinator (js/app.js) — V0.2 Full-Plant 7-Page HMI
 * Manages telemetry stream, top header/clock/phase bar, 7-page routing, language switch,
 * toast feedback, and the contextual Equipment Detail Slide-Over Drawer.
 */

import { ScadaClient } from './api.js';
import { t, pick, getLang, toggleLang, onLangChange, applyStaticI18n, fmt, fmtInt, escapeHtml } from './i18n.js';
import { OverviewPage } from './pages/overview.js';
import { FeedTrainPage } from './pages/feed_train.js';
import { ControlPage } from './pages/control.js';
import { TrendsPage } from './pages/trends.js';
import { QualityPage } from './pages/quality.js';
import { AlarmsPage } from './pages/alarms.js';
import { TrainingPage } from './pages/training.js';
import { CalibrationPage } from './pages/calibration.js';
import { InstructorConsole, PitchTour, ArchitectureModal } from './pages/pitch_tools.js';

const EQUIPMENT_SPECS = {
  feed_system: {
    tag: 'TK-201/202 · HPEX-1/2 · FLT-1/2',
    showFeedLink: true,
    pvs: [
      { key: 'feed_flow_kgh', unit: 'kg/h', digits: 0 },
      { key: 'feed_ts_pct', unit: '%', digits: 1 },
      { key: 'feed_density_kg_m3', unit: 'kg/m³', digits: 1 },
      { key: 'active_tank_level_pct', unit: '%', digits: 1 },
      { key: 'feed_temp_c', unit: '°C', digits: 1 },
      { key: 'duplex_filter_dp_bar', unit: 'bar', digits: 2 },
    ],
    quickSetpoints: [
      { key: 'feed_flow_kgh', step: 100, min: 1500, max: 4200, unit: 'kg/h' },
      { key: 'feed_temp_c', step: 1, min: 45, max: 80, unit: '°C' },
    ],
  },
  hpp: {
    tag: 'HPP-1 / HPP-2 · DUAL HIGH PRESSURE PUMPS',
    showFeedLink: true,
    pvs: [
      { key: 'hpp_pressure_bar', unit: 'bar', digits: 1 },
      { key: 'hpp_lube_oil_pressure_bar', unit: 'bar', digits: 2 },
      { key: 'feed_flow_kgh', unit: 'kg/h', digits: 0 },
      { key: 'droplet_smd_um', unit: 'µm', digits: 1 },
      { key: 'atomization_index', unit: 'idx', digits: 1 },
    ],
    quickSetpoints: [{ key: 'feed_flow_kgh', step: 100, min: 1500, max: 4200, unit: 'kg/h' }],
    hasHppReset: true,
  },
  nozzle_bank: {
    tag: 'NZ-L1 / NZ-L2 · DUAL 8-LANCE NOZZLES',
    showFeedLink: true,
    pvs: [
      { key: 'hpp_pressure_bar', unit: 'bar', digits: 1 },
      { key: 'droplet_smd_um', unit: 'µm', digits: 1 },
      { key: 'atomization_index', unit: 'idx', digits: 1 },
      { key: 'feed_flow_kgh', unit: 'kg/h', digits: 0 },
    ],
    hasNozzleSwitch: true,
  },
  main_chamber: {
    tag: 'DR-01 · MAIN DRYING CHAMBER & HM-301',
    pvs: [
      { key: 'exhaust_temp_c', unit: '°C', digits: 1 },
      { key: 'chamber_pressure_mbar', unit: 'mbar', digits: 2 },
      { key: 'exhaust_rh_pct', unit: '%', digits: 1 },
      { key: 'dewpoint_margin_c', unit: '°C', digits: 1 },
    ],
    quickSetpoints: [
      { key: 'exhaust_temp_sp_c', step: 0.5, min: 76, max: 96, unit: '°C' },
      { key: 'chamber_pressure_sp_mbar', step: 0.1, min: -2.5, max: -0.5, unit: 'mbar' },
      { key: 'main_air_temp_c', step: 2, min: 155, max: 215, unit: '°C' },
    ],
    hammerGroup: 'chamber_cones',
  },
  sfb: {
    tag: 'SFB-01 · INTEGRATED STATIC FLUID BED',
    pvs: [
      { key: 'sfb_air_temp_c', unit: '°C', digits: 1 },
      { key: 'sfb_air_flow_kgh', unit: 'kg/h', digits: 0 },
      { key: 'sfb_lower_temp_c', unit: '°C', digits: 1 },
      { key: 'sfb_upper_temp_c', unit: '°C', digits: 1 },
      { key: 'sfb_temp_diff_c', unit: '°C', digits: 1 },
      { key: 'sfb_bed_dp_mbar', unit: 'mbar', digits: 1 },
    ],
    quickSetpoints: [
      { key: 'sfb_air_temp_c', step: 2, min: 70, max: 120, unit: '°C' },
      { key: 'sfb_air_flow_kgh', step: 200, min: 3500, max: 7500, unit: 'kg/h' },
    ],
  },
  vfb: {
    tag: 'VFB-401 · 4-ZONE VFB (A+B / C / D) & SIFTERS',
    pvs: [
      { key: 'vfb_air_flow_total_kgh', unit: 'kg/h', digits: 0 },
      { key: 'vfb_z1_temp_c', unit: '°C', digits: 1 },
      { key: 'vfb_z2_temp_c', unit: '°C', digits: 1 },
      { key: 'vfb_z3_temp_c', unit: '°C', digits: 1 },
      { key: 'powder_moisture_pct', unit: '%', digits: 2 },
      { key: 'powder_outlet_temp_c', unit: '°C', digits: 1 },
    ],
    quickSetpoints: [
      { key: 'vfb_air_flow_total_kgh', step: 500, min: 5000, max: 16500, unit: 'kg/h' },
      { key: 'vfb_z1_temp_c', step: 2, min: 55, max: 100, unit: '°C' },
      { key: 'vfb_z3_temp_c', step: 1, min: 15, max: 32, unit: '°C' },
    ],
  },
  cyclone: {
    tag: 'CY-1..5 · 5-CYCLONE BANK & RV-1..6',
    pvs: [
      { key: 'cyclone_dp_pa', unit: 'Pa', digits: 0 },
      { key: 'fines_return_flow_kgh', unit: 'kg/h', digits: 1 },
      { key: 'exhaust_temp_c', unit: '°C', digits: 1 },
      { key: 'exhaust_rh_pct', unit: '%', digits: 1 },
    ],
    hammerGroup: 'cyclones',
  },
  fines_return: {
    tag: 'BL-501A/B/C · 3-LINE FINES PNEUMATIC RETURN',
    pvs: [
      { key: 'fines_return_flow_kgh', unit: 'kg/h', digits: 1 },
      { key: 'fines_line_a_pressure_mbar', unit: 'mbar', digits: 1 },
      { key: 'fines_line_b_pressure_mbar', unit: 'mbar', digits: 1 },
      { key: 'fines_line_c_pressure_mbar', unit: 'mbar', digits: 1 },
    ],
    hasFinesMode: true,
  },
  bag_filter: {
    tag: 'BF-01 · BAG FILTER, PULSE-JET & FN-501 STACK',
    alarmSubsystems: ['bag_filter', 'cyclone'],
    pvs: [
      { key: 'bagfilter_dp_mbar', unit: 'mbar', digits: 2 },
      { key: 'bagfilter_pulse_air_bar', unit: 'bar', digits: 2 },
      { key: 'bagfilter_bottom_temp_c', unit: '°C', digits: 1 },
      { key: 'bagfilter_outlet_temp_c', unit: '°C', digits: 1 },
      { key: 'bagfilter_outlet_rh_pct', unit: '%', digits: 1 },
      { key: 'chamber_pressure_mbar', unit: 'mbar', digits: 2 },
    ],
    quickSetpoints: [
      { key: 'bagfilter_pulse_air_sp_bar', step: 0.2, min: 3.0, max: 6.5, unit: 'bar' },
      { key: 'main_air_flow_kgh', step: 500, min: 28000, max: 45000, unit: 'kg/h' },
    ],
    hasPulseBoost: true,
    hammerGroup: 'bag_filter',
  },
  air_handling: {
    tag: 'AHU-100 · FAN ROOM, HX-102 & HX-103 HEATER',
    pvs: [
      { key: 'main_air_temp_c', unit: '°C', digits: 1 },
      { key: 'main_air_flow_kgh', unit: 'kg/h', digits: 0 },
      { key: 'outside_air_temp_c', unit: '°C', digits: 1 },
      { key: 'fan_room_temp_c', unit: '°C', digits: 1 },
      { key: 'fan_room_pressure_mbar', unit: 'mbar', digits: 2 },
      { key: 'dewpoint_margin_c', unit: '°C', digits: 1 },
    ],
    quickSetpoints: [
      { key: 'main_air_temp_c', step: 2, min: 155, max: 215, unit: '°C' },
      { key: 'main_air_flow_kgh', step: 500, min: 28000, max: 45000, unit: 'kg/h' },
    ],
  },
  powder_outlet: {
    tag: 'PO-01 · DUAL SIFTERS & POWDER OUTLET',
    pvs: [
      { key: 'powder_moisture_pct', unit: '%', digits: 2 },
      { key: 'powder_outlet_temp_c', unit: '°C', digits: 1 },
      { key: 'powder_production_kgh', unit: 'kg/h', digits: 0, fromQuality: true },
      { key: 'cumulative_powder_kg', unit: 'kg', digits: 1, fromQuality: true },
    ],
  },
};

class ScadaApp {
  constructor() {
    this.client = new ScadaClient();
    this.config = null;
    this.state = null;
    this.activePage = 'overview';
    this.drawerEqId = null;
    this.pages = {};
  }

  async boot() {
    document.documentElement.lang = getLang() === 'zh' ? 'zh-CN' : 'en';
    this._initTheme();
    applyStaticI18n();

    // Instantiate all 8 SCADA page modules
    this.pages = {
      overview: new OverviewPage(document.getElementById('page-overview'), {
        client: this.client,
        showToast: (msg, type) => this.showToast(msg, type),
        onSelectEquipment: (eqId) => this.openDrawer(eqId),
        onNavigate: (p) => this.navigateTo(p),
      }),
      feed_train: new FeedTrainPage(document.getElementById('page-feed_train'), {
        client: this.client,
        showToast: (msg, type) => this.showToast(msg, type),
        onSelectEquipment: (eqId) => this.openDrawer(eqId),
        onNavigate: (p) => this.navigateTo(p),
      }),
      control: new ControlPage(document.getElementById('page-control'), {
        client: this.client,
        showToast: (msg, type) => this.showToast(msg, type),
      }),
      trends: new TrendsPage(document.getElementById('page-trends'), {
        client: this.client,
      }),
      quality: new QualityPage(document.getElementById('page-quality')),
      alarms: new AlarmsPage(document.getElementById('page-alarms'), {
        client: this.client,
        showToast: (msg, type) => this.showToast(msg, type),
      }),
      training: new TrainingPage(document.getElementById('page-training'), {
        client: this.client,
        showToast: (msg, type) => this.showToast(msg, type),
        onNavigate: (p) => this.navigateTo(p),
      }),
      calibration: new CalibrationPage(document.getElementById('page-calibration'), {
        client: this.client,
        showToast: (msg, type) => this.showToast(msg, type),
      }),
    };

    // Instantiate V0.3 Pitch Edition overlays
    this.instructorConsole = new InstructorConsole(
      document.getElementById('instructor-drawer'),
      document.getElementById('inst-backdrop'),
      { client: this.client, showToast: (msg, type) => this.showToast(msg, type) }
    );
    this.pitchTour = new PitchTour(document.getElementById('pitch-tour-card'), {
      client: this.client,
      onNavigate: (p) => this.navigateTo(p),
      showToast: (msg, type) => this.showToast(msg, type),
    });
    this.archModal = new ArchitectureModal(
      document.getElementById('arch-modal-backdrop'),
      document.getElementById('arch-modal')
    );

    this._bindHeaderAndNav();
    this._bindDrawer();

    // Language listener
    onLangChange(() => {
      this._updateThemeButtonLabel();
      Object.values(this.pages).forEach((p) => p.onLanguageChange?.());
      this.instructorConsole?.onLanguageChange?.();
      this.pitchTour?.onLanguageChange?.();
      this.archModal?.onLanguageChange?.();
      if (this.state) this._updateHeader(this.state);
      if (this.drawerEqId) this._renderDrawerContent();
    });

    // Connection & State listeners
    this.client.onConnection((status) => this._updateConnBadge(status));
    this.client.onState((snapshot) => this._onStateUpdate(snapshot));

    // Fetch initial config and state
    try {
      const [cfg, st] = await Promise.all([this.client.getConfig(), this.client.getState()]);
      this.config = cfg;
      this.pages.control.init(cfg);
      this.pages.training.init(cfg);
      this._onStateUpdate(st);
    } catch (err) {
      this.showToast(`Backend connection pending: ${err.message}`, 'warning');
    }

    // Start WebSocket stream (with polling fallback)
    this.client.connectTelemetry();

    // Support URL hash initial route
    const hash = window.location.hash.replace('#', '');
    if (hash && this.pages[hash]) {
      this.navigateTo(hash);
    }
  }

  _initTheme() {
    const saved = localStorage.getItem('scada_theme') || 'dark';
    this._applyTheme(saved, false);
  }

  _applyTheme(theme, emitEvent = true) {
    const isClassic = theme === 'classic';
    if (isClassic) {
      document.documentElement.setAttribute('data-theme', 'classic');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    localStorage.setItem('scada_theme', isClassic ? 'classic' : 'dark');
    this._updateThemeButtonLabel();
    if (emitEvent) {
      window.dispatchEvent(new Event('themechange'));
    }
  }

  _updateThemeButtonLabel() {
    const isClassic = document.documentElement.getAttribute('data-theme') === 'classic';
    const icon = document.getElementById('theme-toggle-icon');
    const lbl = document.getElementById('theme-toggle-label');
    if (icon) icon.textContent = isClassic ? '☾' : '☀';
    if (lbl) lbl.textContent = isClassic ? t('hdr.theme_dark') : t('hdr.theme_classic');
  }

  _bindHeaderAndNav() {
    document.querySelectorAll('.nav-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        const page = tab.getAttribute('data-page');
        this.navigateTo(page);
      });
    });

    document.getElementById('hdr-alarm-pill')?.addEventListener('click', () => {
      this.navigateTo('alarms');
    });

    document.getElementById('hdr-cost-pill')?.addEventListener('click', () => {
      this.navigateTo('quality');
    });

    document.getElementById('btn-lang-toggle')?.addEventListener('click', () => {
      toggleLang();
    });

    // V0.3 Theme Toggle
    document.getElementById('btn-theme-toggle')?.addEventListener('click', () => {
      const isClassic = document.documentElement.getAttribute('data-theme') === 'classic';
      this._applyTheme(isClassic ? 'dark' : 'classic', true);
    });

    // V0.3 Pitch Tour / Instructor / Architecture buttons
    document.getElementById('btn-pitch-tour')?.addEventListener('click', () => {
      this.pitchTour?.toggle();
    });
    document.getElementById('btn-instructor')?.addEventListener('click', () => {
      this.instructorConsole?.toggle();
    });
    document.getElementById('btn-arch-modal')?.addEventListener('click', () => {
      this.archModal?.open();
    });

    // V0.3 Recipe & Tower Capacity Selectors
    document.getElementById('sel-recipe')?.addEventListener('change', async (e) => {
      const recipeId = e.target.value;
      try {
        await this.client.setRecipe(recipeId);
        this.showToast(t('util.recipe_changed', { name: t(`recipe.${recipeId}`) }), 'success');
      } catch (err) {
        this.showToast(err.message, 'error');
      }
    });

    document.getElementById('sel-tower')?.addEventListener('change', async (e) => {
      const templateId = e.target.value;
      try {
        await this.client.setTowerTemplate(templateId);
        this.showToast(t('util.tower_changed', { name: t(`tower.${templateId}`) }), 'success');
      } catch (err) {
        this.showToast(err.message, 'error');
      }
    });

    // V0.3 Global Persistent Bottom Alarm Strip Actions
    document.getElementById('btn-bar-ack')?.addEventListener('click', async () => {
      try {
        await this.client.ackAllAlarms();
        this.showToast(t('alm.ack_all'), 'success');
      } catch (err) {
        this.showToast(err.message, 'error');
      }
    });

    document.getElementById('btn-bar-test')?.addEventListener('click', async () => {
      try {
        await this.client.triggerAlarmTest();
        this.showToast(t('bar.test_ok'), 'warning');
      } catch (err) {
        this.showToast(err.message, 'error');
      }
    });

    document.getElementById('btn-bar-goto-alarms')?.addEventListener('click', () => {
      this.navigateTo('alarms');
    });

    document.getElementById('btn-play-pause')?.addEventListener('click', async () => {
      const running = Boolean(this.state?.clock?.running);
      try {
        await this.client.clockAction(running ? 'pause' : 'play');
      } catch (err) {
        this.showToast(err.message, 'error');
      }
    });

    document.getElementById('btn-step')?.addEventListener('click', async () => {
      try {
        await this.client.clockAction('step', { steps: 1 });
      } catch (err) {
        this.showToast(err.message, 'error');
      }
    });

    document.querySelectorAll('.btn-speed').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const speed = Number(btn.getAttribute('data-speed'));
        try {
          await this.client.clockAction('set_speed', { speed });
        } catch (err) {
          this.showToast(err.message, 'error');
        }
      });
    });

    document.getElementById('btn-restore')?.addEventListener('click', async () => {
      try {
        await this.client.clockAction('restore_initial');
        this.showToast(t('clock.restore'), 'info');
      } catch (err) {
        this.showToast(err.message, 'error');
      }
    });

    document.getElementById('btn-reset')?.addEventListener('click', async () => {
      try {
        await this.client.clockAction('reset');
        this.showToast(t('clock.reset'), 'info');
      } catch (err) {
        this.showToast(err.message, 'error');
      }
    });
  }

  navigateTo(pageKey) {
    if (!this.pages[pageKey]) return;
    if (this.activePage !== pageKey) {
      this.pages[this.activePage]?.onDeactivate?.();
    }
    this.activePage = pageKey;
    window.history.replaceState(null, '', `#${pageKey}`);

    document.querySelectorAll('.nav-tab').forEach((tab) => {
      tab.classList.toggle('active', tab.getAttribute('data-page') === pageKey);
    });
    document.querySelectorAll('.scada-page').forEach((sec) => {
      sec.classList.toggle('active', sec.id === `page-${pageKey}`);
    });

    this.pages[pageKey]?.onActivate?.();
  }

  _updateConnBadge(status) {
    const badge = document.getElementById('conn-badge');
    const lbl = document.getElementById('conn-label');
    if (!badge || !lbl) return;
    badge.className = `conn-badge ${status}`;
    lbl.textContent = status === 'connected' ? 'WS' : status === 'polling' ? 'POLL' : 'OFF';
  }

  _onStateUpdate(state) {
    if (!state) return;
    this.state = state;
    if (!this.config && !this._loadingConfig) {
      this._loadingConfig = true;
      this.client
        .getConfig()
        .then((cfg) => {
          this.config = cfg;
          this.pages.control.init(cfg);
          this.pages.training.init(cfg);
          this.pages.overview.update(this.state, cfg);
          this.pages.feed_train.update(this.state, cfg);
        })
        .catch(() => {})
        .finally(() => {
          this._loadingConfig = false;
        });
    }
    this._updateHeader(state);

    // Update all 8 page views + Instructor Console
    this.pages.overview.update(state, this.config);
    this.pages.feed_train.update(state, this.config);
    this.pages.control.update(state);
    this.pages.trends.update(state);
    this.pages.quality.update(state);
    this.pages.alarms.update(state);
    this.pages.training.update(state);
    this.pages.calibration.update(state);
    this.instructorConsole?.update(state);

    if (this.drawerEqId) {
      this._updateDrawerLiveValues();
    }
  }

  _updateHeader(state) {
    const { clock, control, alarms, training, plant_state, sequences } = state;

    // Clock display & play/pause state
    const clkEl = document.getElementById('sim-clock-display');
    const dotEl = document.getElementById('clock-status-dot');
    const ppIcon = document.getElementById('play-pause-icon');
    const ppLbl = document.getElementById('play-pause-label');
    if (clkEl) clkEl.textContent = clock?.formatted || '00:00:00';
    if (dotEl) dotEl.className = `status-dot ${clock?.running ? 'running' : 'paused'}`;
    if (ppIcon) ppIcon.textContent = clock?.running ? '⏸' : '▶';
    if (ppLbl) ppLbl.textContent = clock?.running ? t('clock.pause') : t('clock.play');

    document.querySelectorAll('.btn-speed').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.getAttribute('data-speed')) === Number(clock?.speed));
    });

    // Plant Phase / Active Sequence Badge
    const phaseEl = document.getElementById('hdr-phase-badge');
    const seqDot = document.getElementById('nav-seq-dot');
    const activeSeq = sequences?.active_sequence;
    if (phaseEl) {
      if (activeSeq) {
        const pct = fmt(sequences?.active_progress_pct ?? 0, 0);
        phaseEl.textContent = `SEQ: ${activeSeq} (${pct}%)`;
        phaseEl.className = 'badge badge-phase seq-run mono';
      } else {
        const phase = plant_state?.phase || 'PRODUCTION';
        const phaseCls = phase === 'COLD_STANDBY' || phase === 'SHUTDOWN' ? 'standby' : phase === 'WATER_RUN' ? 'water' : 'production';
        phaseEl.textContent = t(`phase.${phase}`) || phase;
        phaseEl.className = `badge badge-phase ${phaseCls} mono`;
      }
    }
    if (seqDot) seqDot.classList.toggle('hidden', !activeSeq);

    // Global Mode Badge
    const modeEl = document.getElementById('hdr-mode-badge');
    if (modeEl) {
      const mode = control?.mode || 'MANUAL';
      modeEl.textContent = mode;
      modeEl.classList.toggle('auto', mode === 'AUTO');
    }

    // Active Scenario Badge (concise code in header; full title in tooltip)
    const scEl = document.getElementById('hdr-scenario-badge');
    const examDot = document.getElementById('nav-exam-dot');
    if (scEl && training) {
      const code = training.scenario_code || 'FREE';
      const title = pick(training, 'scenario_title') || training.scenario_id;
      scEl.textContent = code;
      scEl.setAttribute('title', `${code} · ${title}`);
      scEl.classList.toggle('exam-active', Boolean(training.is_exam_active));
    }
    if (examDot) examDot.classList.toggle('hidden', !training?.is_exam_active);

    // Alarm Pill & Nav Badge
    const activeList = alarms?.active || [];
    const count = activeList.length;
    const unack = alarms?.unacknowledged_count || 0;
    const hiSev = String(alarms?.highest_severity || 'NORMAL').toUpperCase();
    const sevClass =
      count === 0
        ? 'normal'
        : ['CRITICAL', 'HIHI', 'LOLO', 'TRIP', 'FAULT'].includes(hiSev)
          ? 'critical'
          : ['WARNING', 'HI', 'LO'].includes(hiSev) || count > 0
            ? 'warning'
            : 'normal';

    const pill = document.getElementById('hdr-alarm-pill');
    const pillTxt = document.getElementById('hdr-alarm-text');
    const navBadge = document.getElementById('nav-alarm-count');

    if (pill && pillTxt) {
      pill.className = `alarm-pill ${sevClass}`;
      if (count === 0) {
        pillTxt.textContent = t('common.no_alarms');
      } else {
        pillTxt.textContent = `${t('common.alarms_active', { n: count })}${unack > 0 ? ` (${t('common.unack', { n: unack })})` : ''}`;
      }
    }

    if (navBadge) {
      navBadge.textContent = String(count);
      navBadge.classList.toggle('hidden', count === 0);
      navBadge.classList.toggle('warning', sevClass === 'warning');
    }

    const calDot = document.getElementById('nav-cal-dot');
    if (calDot) {
      calDot.classList.toggle('hidden', !state.copilot?.calibrated);
    }

    // V0.3 Utilities, Recipe, Tower Scale & Live Cost-of-Mistake Strip
    const u = state.utilities || {};
    const setTxt = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };
    setTxt('u-soft', `${fmt(u.soft_water_bar ?? 3.9, 1)} bar`);
    setTxt('u-ro', `${fmt(u.ro_water_bar ?? 4.0, 1)} bar`);
    setTxt('u-hp-st', `${fmt(u.hp_steam_bar ?? 15.8, 1)} bar · ${fmtInt(u.hp_steam_flow_kgh ?? 2820)} kg/h`);
    setTxt('u-lp-st', `${fmt(u.lp_steam_bar ?? 5.0, 1)} bar`);
    setTxt('u-air', `${fmt(u.compressed_air_bar ?? 5.0, 1)} bar`);
    setTxt('u-chw', `${fmt(u.chilled_water_temp_c ?? 7.5, 1)} °C`);

    const selRec = document.getElementById('sel-recipe');
    if (selRec && plant_state?.recipe_id && selRec.value !== plant_state.recipe_id) {
      selRec.value = plant_state.recipe_id;
    }
    const selTow = document.getElementById('sel-tower');
    if (selTow && plant_state?.tower_template_id && selTow.value !== plant_state.tower_template_id) {
      selTow.value = plant_state.tower_template_id;
    }

    const ec = state.economics || {};
    const mistakeCost = Number(ec.total_mistake_cost_cny || 0);
    const curSym = ec.currency || 'CA$';
    const costPill = document.getElementById('hdr-cost-pill');
    const costVal = document.getElementById('hdr-cost-val');
    if (costVal) costVal.textContent = `${curSym}${fmtInt(mistakeCost)}`;
    if (costPill) {
      costPill.className = `cost-pill ${mistakeCost >= 10000 ? 'critical' : mistakeCost > 0 ? 'warning' : 'ok'}`;
    }

    // V0.3/V0.4.1 Global Persistent Bottom Live Alarm Strip with Specific Diagnostic Detail
    const bar = document.getElementById('bottom-alarm-strip');
    const barSev = document.getElementById('bottom-alarm-sev');
    const barMsg = document.getElementById('bottom-alarm-msg');
    const barAck = document.getElementById('btn-bar-ack');
    if (bar && barMsg && barSev) {
      bar.className = `bottom-alarm-strip ${sevClass}`;
      if (count === 0) {
        barSev.classList.add('hidden');
        barMsg.textContent = t('bar.normal');
        barMsg.removeAttribute('title');
      } else {
        const latest = activeList.find((a) => !a.acknowledged) || activeList[activeList.length - 1];
        const lSev = String(latest.severity || '').toUpperCase();
        const isCrit = ['HIHI', 'LOLO', 'TRIP', 'FAULT', 'CRITICAL'].includes(lSev);
        barSev.textContent = lSev;
        barSev.className = `status-pill ${isCrit ? 'critical' : 'warning'}`;
        const label = pick(latest, 'label') || latest.tag;
        const detail = pick(latest, 'detail');
        const guide = pick(latest, 'guidance');
        const valSummary = `[${latest.tag}] ${label} ${fmt(latest.value, 2)} ${latest.unit || ''}`;
        const suffix = count > 1 ? ` (+${count - 1})` : '';
        barMsg.textContent = detail ? `${valSummary} — ${detail}${suffix}` : `${valSummary} (Lim ${fmt(latest.threshold, 2)})${suffix}`;
        barMsg.setAttribute('title', guide ? `${barMsg.textContent}\n💡 ${guide}` : barMsg.textContent);
      }
    }
    if (barAck) {
      barAck.disabled = unack === 0;
    }
  }

  // ---- Equipment Detail Slide-Over Drawer ----
  _bindDrawer() {
    const close = () => this.closeDrawer();
    document.getElementById('drawer-backdrop')?.addEventListener('click', close);
    document.getElementById('drawer-close-btn')?.addEventListener('click', close);
    document.getElementById('drawer-close-footer')?.addEventListener('click', close);
    document.getElementById('drawer-goto-control')?.addEventListener('click', () => {
      this.closeDrawer();
      this.navigateTo('control');
    });
    document.getElementById('drawer-goto-feed')?.addEventListener('click', () => {
      this.closeDrawer();
      this.navigateTo('feed_train');
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (this.drawerEqId) this.closeDrawer();
        if (this.instructorConsole?.isOpen) this.instructorConsole.close();
        if (this.archModal?.isOpen) this.archModal.close();
      }
    });
  }

  openDrawer(eqId) {
    if (!EQUIPMENT_SPECS[eqId]) return;
    this.drawerEqId = eqId;
    document.getElementById('drawer-backdrop')?.classList.remove('hidden');
    document.getElementById('equipment-drawer')?.classList.remove('hidden');
    document.getElementById('drawer-goto-feed')?.classList.toggle('hidden', !EQUIPMENT_SPECS[eqId].showFeedLink);
    this._renderDrawerContent();
  }

  closeDrawer() {
    this.drawerEqId = null;
    document.getElementById('drawer-backdrop')?.classList.add('hidden');
    document.getElementById('equipment-drawer')?.classList.add('hidden');
  }

  _renderDrawerContent() {
    const eqId = this.drawerEqId;
    const spec = EQUIPMENT_SPECS[eqId];
    if (!spec || !this.state) return;

    document.getElementById('drawer-eq-tag').textContent = spec.tag;
    document.getElementById('drawer-eq-title').textContent = t(`eq.${eqId}`);

    const body = document.getElementById('drawer-body');
    const nozzleConfigs = this.config?.factory_profile?.nozzle_configs || {};
    const nozzleKeys = ['4x_std', '5x_std', '6x_std', '7x_std', '8x_std', '6x_large'].filter((k) => nozzleConfigs[k]);
    const hasControls = Boolean(
      spec.quickSetpoints || spec.hasNozzleSwitch || spec.hasHppReset || spec.hasFinesMode || spec.hasPulseBoost || spec.hammerGroup
    );

    body.innerHTML = `
      <div>
        <div class="drawer-section-title">${t('drawer.live_pv')}</div>
        <div class="drawer-kv-grid">
          ${spec.pvs
            .map(
              (item) => `
              <div class="drawer-kv">
                <div class="drawer-kv-lbl">${escapeHtml(t(`param.${item.key}`))}</div>
                <div class="drawer-kv-val mono" id="drw-pv-${item.key}">—</div>
              </div>
            `
            )
            .join('')}
        </div>
      </div>

      ${
        hasControls
          ? `
        <div>
          <div class="drawer-section-title">${t('drawer.quick_control')}</div>
          <div style="display:flex;flex-direction:column;gap:8px">
            ${(spec.quickSetpoints || [])
              .map(
                (q) => `
                <div class="drawer-kv" style="display:flex;align-items:center;justify-content:space-between;gap:8px">
                  <div>
                    <div class="drawer-kv-lbl">${escapeHtml(t(`param.${q.key}`))}</div>
                    <div class="mono" style="font-size:12px;color:var(--cyan)" id="drw-sp-${q.key}">SP: —</div>
                  </div>
                  <div style="display:flex;gap:4px">
                    <button class="btn btn-sm" data-drw-step="${q.key}" data-delta="${-q.step}">−${q.step}</button>
                    <button class="btn btn-sm" data-drw-step="${q.key}" data-delta="${q.step}">+${q.step}</button>
                  </div>
                </div>
              `
              )
              .join('')}

            ${spec.hasHppReset ? `<button id="drw-hpp-reset" class="btn btn-danger hidden">${t('ctrl.hpp_reset_btn')}</button>` : ''}

            ${
              spec.hasPulseBoost
                ? `
                <div class="drawer-kv" style="display:flex;align-items:center;justify-content:space-between">
                  <span style="font-size:12px">${t('ctrl.bf_boost_lbl')}</span>
                  <button id="drw-bf-boost" class="btn btn-sm btn-ghost">OFF</button>
                </div>
              `
                : ''
            }

            ${
              spec.hammerGroup
                ? `
                <div class="drawer-kv" style="display:flex;align-items:center;justify-content:space-between">
                  <span style="font-size:12px">${t('ctrl.hammers_lbl')}</span>
                  <button id="drw-hammer-btn" data-drw-hammer="${spec.hammerGroup}" class="btn btn-sm btn-emerald">ON</button>
                </div>
              `
                : ''
            }

            ${
              spec.hasNozzleSwitch
                ? `
                <div class="nozzle-grid">
                  ${nozzleKeys
                    .map(
                      (k) => `
                      <button class="nozzle-btn" data-drw-nozzle="${k}">
                        <span class="nozzle-code">${k}</span>
                        <span class="nozzle-desc">${escapeHtml(pick(nozzleConfigs[k], 'label'))}</span>
                      </button>
                    `
                    )
                    .join('')}
                </div>
              `
                : ''
            }

            ${
              spec.hasFinesMode
                ? `
                <div style="display:flex;gap:6px">
                  <button class="btn btn-sm" style="flex:1" data-drw-fines="CHAMBER_TOP">${t('ctrl.fines_top')}</button>
                  <button class="btn btn-sm" style="flex:1" data-drw-fines="CHAMBER_MID">${t('ctrl.fines_mid')}</button>
                  <button class="btn btn-sm" style="flex:1" data-drw-fines="VFB">${t('ctrl.fines_vfb')}</button>
                </div>
              `
                : ''
            }
          </div>
        </div>
      `
          : ''
      }

      <div>
        <div class="drawer-section-title">${t('drawer.active_alarms')}</div>
        <div id="drw-alarms-box"></div>
      </div>
    `;

    // Bind quick actions inside drawer
    body.querySelectorAll('[data-drw-step]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const key = btn.getAttribute('data-drw-step');
        const delta = Number(btn.getAttribute('data-delta'));
        const q = (spec.quickSetpoints || []).find((x) => x.key === key);
        const cur = Number(this.state?.control?.setpoints?.[key] ?? 0);
        const next = Math.max(q.min, Math.min(q.max, +(cur + delta).toFixed(2)));
        try {
          await this.client.setSetpoints({ [key]: next });
          this.showToast(`${t(`param.${key}`)} → ${next} ${q.unit}`, 'success');
        } catch (err) {
          this.showToast(err.message, 'error');
        }
      });
    });

    body.querySelector('#drw-hpp-reset')?.addEventListener('click', async () => {
      try {
        await this.client.resetHpp();
        this.showToast(t('ctrl.hpp_reset_btn'), 'success');
      } catch (err) {
        this.showToast(err.message, 'error');
      }
    });

    body.querySelector('#drw-bf-boost')?.addEventListener('click', async () => {
      const cur = Boolean(
        this.state?.recovery_train?.bag_filter?.pulse_boost_active ??
          this.state?.control?.setpoints?.bagfilter_pulse_boost
      );
      try {
        await this.client.setBagfilterPulseBoost(!cur);
        this.showToast(`${t('ctrl.bf_boost_lbl')} → ${!cur ? t('common.on') : t('common.off')}`, 'success');
      } catch (err) {
        this.showToast(err.message, 'error');
      }
    });

    body.querySelector('#drw-hammer-btn')?.addEventListener('click', async (e) => {
      const grp = e.currentTarget.getAttribute('data-drw-hammer');
      const cur = Boolean(this.state?.hammers?.[grp]?.enabled ?? true);
      try {
        await this.client.setHammer(grp, !cur);
        this.showToast(`${grp} → ${!cur ? t('common.on') : t('common.off')}`, 'success');
      } catch (err) {
        this.showToast(err.message, 'error');
      }
    });

    body.querySelectorAll('[data-drw-nozzle]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const cfg = btn.getAttribute('data-drw-nozzle');
        try {
          await this.client.setNozzleConfig(cfg);
          this.showToast(`${t('ctrl.nozzle_title')} → ${cfg}`, 'success');
        } catch (err) {
          this.showToast(err.message, 'error');
        }
      });
    });

    body.querySelectorAll('[data-drw-fines]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const target = btn.getAttribute('data-drw-fines');
        try {
          await this.client.setFinesDivert('all', target);
          this.showToast(`${t('ctrl.fines_all')} → ${target}`, 'success');
        } catch (err) {
          this.showToast(err.message, 'error');
        }
      });
    });

    this._updateDrawerLiveValues();
  }

  _updateDrawerLiveValues() {
    const eqId = this.drawerEqId;
    const spec = EQUIPMENT_SPECS[eqId];
    if (!spec || !this.state) return;

    const { pv = {}, quality = {}, control = {}, equipment = {}, alarms = {} } = this.state;
    const eqInfo = equipment[eqId] || { status: 'RUNNING', alarm_level: 'NORMAL' };

    const stPill = document.getElementById('drawer-eq-status');
    if (stPill) {
      stPill.textContent = eqInfo.status;
      const cls = eqInfo.alarm_level === 'CRITICAL' ? 'critical' : eqInfo.alarm_level === 'WARNING' ? 'warning' : 'normal';
      stPill.className = `status-pill ${cls}`;
    }

    spec.pvs.forEach((item) => {
      const el = document.getElementById(`drw-pv-${item.key}`);
      if (!el) return;
      const raw = item.fromQuality ? quality[item.key] : pv[item.key];
      const text = item.digits === 0 ? fmtInt(raw) : fmt(raw, item.digits);
      el.textContent = `${text} ${item.unit}`;
    });

    (spec.quickSetpoints || []).forEach((q) => {
      const el = document.getElementById(`drw-sp-${q.key}`);
      if (el) el.textContent = `SP: ${fmt(control.setpoints?.[q.key], q.step < 1 ? 2 : 0)} ${q.unit}`;
    });

    const hppResetBtn = document.getElementById('drw-hpp-reset');
    if (hppResetBtn) hppResetBtn.classList.toggle('hidden', !pv.hpp_tripped);

    const bfBoostBtn = document.getElementById('drw-bf-boost');
    if (bfBoostBtn) {
      const on = Boolean(
        this.state.recovery_train?.bag_filter?.pulse_boost_active ?? control.setpoints?.bagfilter_pulse_boost
      );
      bfBoostBtn.textContent = on ? t('common.boost') : t('common.off');
      bfBoostBtn.className = `btn btn-sm ${on ? 'btn-primary' : 'btn-ghost'}`;
    }

    const hmBtn = document.getElementById('drw-hammer-btn');
    if (hmBtn && spec.hammerGroup) {
      const en = Boolean(this.state.hammers?.[spec.hammerGroup]?.enabled ?? true);
      hmBtn.textContent = en ? t('common.on') : t('common.off');
      hmBtn.className = `btn btn-sm ${en ? 'btn-emerald' : 'btn-ghost'}`;
    }

    document.querySelectorAll('[data-drw-nozzle]').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-drw-nozzle') === control.setpoints?.nozzle_config);
    });

    const curFines = this.state.recovery_train?.fines_lines?.line_a?.divert || control.setpoints?.fines_return_mode || 'CHAMBER_TOP';
    const normFines = curFines === 'VFB_DIVERT' ? 'VFB' : curFines;
    document.querySelectorAll('[data-drw-fines]').forEach((b) => {
      b.classList.toggle('btn-primary', b.getAttribute('data-drw-fines') === normFines);
    });

    const almBox = document.getElementById('drw-alarms-box');
    if (almBox) {
      const subs = spec.alarmSubsystems || [eqId];
      const unitAlarms = (alarms.active || []).filter((a) => subs.includes(a.subsystem));
      if (!unitAlarms.length) {
        almBox.innerHTML = `<div style="font-size:12px;color:var(--emerald)">✓ ${t('drawer.no_unit_alarms')}</div>`;
      } else {
        almBox.innerHTML = unitAlarms
          .map((a) => {
            const crit = ['HIHI', 'LOLO', 'TRIP', 'FAULT'].includes(a.severity);
            return `
              <div class="wrong-action-item" style="border-left-color:${crit ? 'var(--crimson)' : 'var(--amber)'};background:${crit ? 'var(--crimson-dim)' : 'var(--amber-dim)'};color:${crit ? '#fecaca' : '#fde68a'}">
                <strong>${escapeHtml(a.severity)}</strong> · ${escapeHtml(pick(a, 'label'))}:
                <span class="mono">${fmt(a.value, 2)} ${escapeHtml(a.unit || '')}</span>
                (Lim ${fmt(a.threshold, 2)})
              </div>
            `;
          })
          .join('');
      }
    }
  }

  showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 3200);
  }
}

const app = new ScadaApp();
app.boot();
