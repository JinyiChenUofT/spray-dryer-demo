/**
 * Page 05: Powder Quality & Mass/Heat Balance (粉体质量与衡算)
 * V0.2 Full-Plant: Live Mass Balance, Heat Recovery vs Main Steam Duty Split,
 * SFB ΔT & Bag Filter Anti-Condensation Health, 4-Stage Moisture Profile
 * (Main Chamber → SFB → VFB A+B → VFB C → VFB D), and Reserved/Uncalibrated Metrics.
 */

import { t, pick, fmt, fmtInt } from '../i18n.js';

export class QualityPage {
  constructor(container) {
    this.container = container;
    this.lastState = null;
    this.renderShell();
  }

  renderShell() {
    this.container.innerHTML = `
      <div class="training-notice-banner">
        <div>
          <strong>⚠</strong>
          <span data-i18n="q.disclaimer">${t('q.disclaimer')}</span>
        </div>
        <span class="badge badge-training">SYNTHETIC MODEL V0.3</span>
      </div>

      <!-- Top Row: Final Powder Spec Cards -->
      <div class="quality-top-grid">
        <div class="spec-card" id="q-card-moist">
          <div class="kpi-header">
            <span data-i18n="q.final_moisture">${t('q.final_moisture')}</span>
            <span class="status-pill on-spec" id="q-spec-pill">ON_SPEC</span>
          </div>
          <div class="kpi-main">
            <span class="kpi-value mono" id="q-moist-val">2.80</span>
            <span class="kpi-unit">%</span>
          </div>
          <div class="spec-bar">
            <div class="spec-band" style="left:30%;width:30%"></div>
            <div class="spec-pointer" id="q-moist-ptr" style="left:45%"></div>
          </div>
          <div class="fp-limits-row mono">
            <span>1.0%</span>
            <span style="color:var(--emerald)"><span data-i18n="q.spec_range">${t('q.spec_range')}</span>: 2.20–3.40%</span>
            <span>5.0%</span>
          </div>
        </div>

        <div class="spec-card" id="q-card-temp">
          <div class="kpi-header">
            <span data-i18n="q.outlet_temp">${t('q.outlet_temp')}</span>
            <span class="status-pill normal" id="q-temp-pill">NORMAL</span>
          </div>
          <div class="kpi-main">
            <span class="kpi-value mono" id="q-temp-val">32.5</span>
            <span class="kpi-unit">°C</span>
          </div>
          <div class="spec-bar">
            <div class="spec-band" style="left:14.3%;width:51.4%"></div>
            <div class="spec-pointer" id="q-temp-ptr" style="left:50%"></div>
          </div>
          <div class="fp-limits-row mono">
            <span>15 °C</span>
            <span style="color:var(--emerald)">Spec &lt; 38.0 °C (HIHI 42)</span>
            <span>50 °C</span>
          </div>
        </div>

        <div class="spec-card">
          <div class="kpi-header">
            <span data-i18n="q.cum_prod">${t('q.cum_prod')}</span>
            <span class="mono" style="color:var(--cyan)" id="q-rate-pill">1,480 kg/h</span>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:4px">
            <div class="drawer-kv">
              <div class="drawer-kv-lbl" data-i18n="q.cum_powder">${t('q.cum_powder')}</div>
              <div class="drawer-kv-val mono" id="q-cum-powder">0.0 kg</div>
            </div>
            <div class="drawer-kv">
              <div class="drawer-kv-lbl" data-i18n="q.cum_evap">${t('q.cum_evap')}</div>
              <div class="drawer-kv-val mono" id="q-cum-evap">0.0 kg</div>
            </div>
          </div>
          <div class="fp-limits-row mono" style="margin-top:auto">
            <span>Solids: <strong id="q-dry-solids-mini">1,440 kg/h</strong></span>
            <span>Loss: <strong id="q-loss-mini">1.06 kg/h</strong></span>
          </div>
        </div>
      </div>

      <!-- V0.3 Real-Time Production Economics & Cost of Mistake Panel -->
      <div class="panel econ-panel">
        <div class="panel-header">
          <span class="panel-title" data-i18n="q.econ_title">${t('q.econ_title')}</span>
          <span class="badge badge-training">ECONOMICS · TRAINING ONLY</span>
        </div>
        <div class="panel-body">
          <div class="econ-grid">
            <div class="econ-card highlight-ok">
              <div class="econ-lbl" data-i18n="q.econ_onspec">${t('q.econ_onspec')}</div>
              <div class="econ-val mono" style="color:var(--emerald)" id="ec-onspec-val">CA$0</div>
              <div class="econ-sub mono" id="ec-onspec-kg">0.0 kg</div>
            </div>
            <div class="econ-card" id="ec-rework-card">
              <div class="econ-lbl" data-i18n="q.econ_rework">${t('q.econ_rework')}</div>
              <div class="econ-val mono" id="ec-rework-loss">CA$0</div>
              <div class="econ-sub mono" id="ec-rework-kg">0.0 kg</div>
            </div>
            <div class="econ-card">
              <div class="econ-lbl" data-i18n="q.econ_energy">${t('q.econ_energy')}</div>
              <div class="econ-val mono" style="color:var(--cyan)" id="ec-energy">CA$0</div>
              <div class="econ-sub mono" id="ec-energy-sub">Steam + Elec</div>
            </div>
            <div class="econ-card" id="ec-pen-card">
              <div class="econ-lbl" data-i18n="q.econ_penalty">${t('q.econ_penalty')}</div>
              <div class="econ-val mono" id="ec-penalty">CA$0</div>
              <div class="econ-sub" id="ec-events">0 Trips · 0 Wet</div>
            </div>
            <div class="econ-card" id="ec-total-card">
              <div class="econ-lbl" data-i18n="q.econ_total_mistake">${t('q.econ_total_mistake')}</div>
              <div class="econ-val mono" id="ec-total-mistake">CA$0</div>
              <div class="econ-sub mono" id="ec-total-status">ON TARGET</div>
            </div>
          </div>
          <div class="econ-pitch-note" data-i18n="q.econ_pitch">${t('q.econ_pitch')}</div>
        </div>
      </div>

      <!-- Middle Row: Live Mass Balance + Heat Recovery / Main Steam Duty -->
      <div class="quality-mid-grid">
        <div class="panel">
          <div class="panel-header">
            <span class="panel-title" data-i18n="q.mass_balance">${t('q.mass_balance')}</span>
            <span class="status-pill normal" id="q-mb-ok" data-i18n="common.balanced">${t('common.balanced')}</span>
          </div>
          <div class="panel-body">
            <table class="balance-table">
              <tbody>
                <tr><td data-i18n="q.feed_in">${t('q.feed_in')}</td><td class="num" id="mb-feed">—</td></tr>
                <tr><td style="padding-left:18px;color:var(--text-secondary)" data-i18n="q.dry_solids">${t('q.dry_solids')}</td><td class="num" id="mb-solids">—</td></tr>
                <tr><td style="padding-left:18px;color:var(--text-secondary)" data-i18n="q.water_in">${t('q.water_in')}</td><td class="num" id="mb-water-in">—</td></tr>
                <tr><td data-i18n="q.powder_out">${t('q.powder_out')}</td><td class="num" style="color:var(--emerald)" id="mb-powder">—</td></tr>
                <tr><td data-i18n="q.water_evap">${t('q.water_evap')}</td><td class="num" style="color:var(--cyan)" id="mb-evap">—</td></tr>
                <tr><td data-i18n="q.stack_loss">${t('q.stack_loss')}</td><td class="num" id="mb-loss">—</td></tr>
                <tr style="border-top:1px solid var(--border-strong)">
                  <td style="font-weight:700" data-i18n="q.mb_residual">${t('q.mb_residual')}</td>
                  <td class="num" style="color:var(--emerald)" id="mb-err">0.0000 kg/h</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="panel">
          <div class="panel-header">
            <span class="panel-title" data-i18n="q.heat_balance">${t('q.heat_balance')}</span>
            <span class="mono panel-sub" id="q-amb-lbl">Ambient 22.0°C / 55%RH</span>
          </div>
          <div class="panel-body">
            <table class="balance-table">
              <tbody>
                <tr><td data-i18n="q.hr_duty">${t('q.hr_duty')}</td><td class="num" style="color:var(--emerald)" id="hb-hr">—</td></tr>
                <tr><td data-i18n="q.steam_duty">${t('q.steam_duty')}</td><td class="num" style="color:var(--amber)" id="hb-steam">—</td></tr>
                <tr><td data-i18n="q.main_duty">${t('q.main_duty')}</td><td class="num" id="hb-main">—</td></tr>
                <tr><td data-i18n="q.total_duty">${t('q.total_duty')}</td><td class="num" id="hb-total">—</td></tr>
                <tr><td data-i18n="q.thermal_eff">${t('q.thermal_eff')}</td><td class="num" style="color:var(--emerald)" id="hb-eff">—</td></tr>
                <tr><td data-i18n="q.spec_energy">${t('q.spec_energy')}</td><td class="num" id="hb-spec">—</td></tr>
                <tr><td data-i18n="q.exh_rh">${t('q.exh_rh')}</td><td class="num" id="hb-rh">—</td></tr>
                <tr><td style="font-weight:700" data-i18n="q.dew_margin">${t('q.dew_margin')}</td><td class="num" id="hb-margin">—</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- V0.2 SFB ΔT & Bag Filter Anti-Condensation Health -->
      <div class="panel" style="margin-bottom:12px">
        <div class="panel-header">
          <span class="panel-title" data-i18n="q.sfb_bf_health">${t('q.sfb_bf_health')}</span>
          <span class="mono panel-sub" id="q-psych-sub">Dew Point: 38.4 °C · Humidity: — g/kg</span>
        </div>
        <div class="panel-body">
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(215px,1fr));gap:8px">
            <div class="drawer-kv">
              <div class="drawer-kv-lbl" data-i18n="q.sfb_lower">${t('q.sfb_lower')}</div>
              <div class="drawer-kv-val mono" id="q-sfb-lo">67.5 °C</div>
            </div>
            <div class="drawer-kv">
              <div class="drawer-kv-lbl" data-i18n="q.sfb_upper">${t('q.sfb_upper')}</div>
              <div class="drawer-kv-val mono" id="q-sfb-up">62.5 °C</div>
            </div>
            <div class="drawer-kv">
              <div class="drawer-kv-lbl" data-i18n="q.sfb_dt">${t('q.sfb_dt')}</div>
              <div class="drawer-kv-val mono" id="q-sfb-dt">5.0 °C</div>
            </div>
            <div class="drawer-kv">
              <div class="drawer-kv-lbl" data-i18n="q.sfb_dp">${t('q.sfb_dp')}</div>
              <div class="drawer-kv-val mono" id="q-sfb-dp">9.5 mbar</div>
            </div>
            <div class="drawer-kv">
              <div class="drawer-kv-lbl" data-i18n="q.bf_bot_temp">${t('q.bf_bot_temp')}</div>
              <div class="drawer-kv-val mono" id="q-bf-bot">52.0 °C</div>
            </div>
            <div class="drawer-kv">
              <div class="drawer-kv-lbl" data-i18n="q.bf_out_temp">${t('q.bf_out_temp')}</div>
              <div class="drawer-kv-val mono" id="q-bf-out-t">76.9 °C</div>
            </div>
            <div class="drawer-kv">
              <div class="drawer-kv-lbl" data-i18n="q.bf_out_rh">${t('q.bf_out_rh')}</div>
              <div class="drawer-kv-val mono" id="q-bf-out-rh">13.8 %</div>
            </div>
            <div class="drawer-kv">
              <div class="drawer-kv-lbl" data-i18n="q.bf_dp">${t('q.bf_dp')}</div>
              <div class="drawer-kv-val mono" id="q-bf-dp">0.90 mbar</div>
            </div>
          </div>
        </div>
      </div>

      <!-- 4-Stage Moisture Drying Profile -->
      <div class="panel" style="margin-bottom:12px">
        <div class="panel-header">
          <span class="panel-title" data-i18n="q.moisture_profile">${t('q.moisture_profile')}</span>
          <span class="panel-sub mono">Feed → Main Chamber → SFB → VFB A+B → VFB C → VFB D</span>
        </div>
        <div class="panel-body">
          <div class="moisture-profile-grid">
            <div class="mstage-col">
              <div class="mstage-val mono" id="mp-feed">52.0%</div>
              <div class="mstage-bar-track"><div class="mstage-bar" id="mpb-feed" style="height:100%"></div></div>
              <div class="mstage-lbl" data-i18n="q.stage_feed">${t('q.stage_feed')}</div>
            </div>
            <div class="mstage-col">
              <div class="mstage-val mono" id="mp-ch">8.00%</div>
              <div class="mstage-bar-track"><div class="mstage-bar" id="mpb-ch" style="height:55%"></div></div>
              <div class="mstage-lbl" data-i18n="q.stage_ch">${t('q.stage_ch')}</div>
            </div>
            <div class="mstage-col">
              <div class="mstage-val mono" id="mp-sfb">4.60%</div>
              <div class="mstage-bar-track"><div class="mstage-bar" id="mpb-sfb" style="height:35%"></div></div>
              <div class="mstage-lbl" data-i18n="q.stage_sfb">${t('q.stage_sfb')}</div>
            </div>
            <div class="mstage-col">
              <div class="mstage-val mono" id="mp-z1">3.50%</div>
              <div class="mstage-bar-track"><div class="mstage-bar" id="mpb-z1" style="height:26%"></div></div>
              <div class="mstage-lbl" data-i18n="q.stage_vab">${t('q.stage_vab')}</div>
            </div>
            <div class="mstage-col">
              <div class="mstage-val mono" id="mp-z2">2.85%</div>
              <div class="mstage-bar-track"><div class="mstage-bar" id="mpb-z2" style="height:22%"></div></div>
              <div class="mstage-lbl" data-i18n="q.stage_vc">${t('q.stage_vc')}</div>
            </div>
            <div class="mstage-col">
              <div class="mstage-val mono" id="mp-out">2.80%</div>
              <div class="mstage-bar-track"><div class="mstage-bar final-ok" id="mpb-out" style="height:21%"></div></div>
              <div class="mstage-lbl" data-i18n="q.stage_vd">${t('q.stage_vd')}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Reserved / Uncalibrated Quality Cards -->
      <div class="panel">
        <div class="panel-header">
          <span class="panel-title" data-i18n="q.reserved_title">${t('q.reserved_title')}</span>
          <span class="badge badge-training" data-i18n="q.reserved_badge">${t('q.reserved_badge')}</span>
        </div>
        <div class="panel-body">
          <div class="reserved-grid" id="q-reserved-grid"></div>
        </div>
      </div>
    `;
  }

  onLanguageChange() {
    if (this.lastState) this.update(this.lastState);
  }

  _txt(id, val) {
    const el = this.container.querySelector(`#${id}`);
    if (el) el.textContent = val;
  }

  update(state) {
    if (!state) return;
    this.lastState = state;
    const { pv = {}, quality = {} } = state;
    const air = state.air_train || {};
    const cs = state.chamber_sfb || {};
    const bf = state.recovery_train?.bag_filter || {};

    // Final moisture card
    const m = Number(pv.powder_moisture_pct);
    const onSpec = quality.product_status === 'ON_SPEC';
    this._txt('q-moist-val', fmt(m, 2));
    const mPill = this.container.querySelector('#q-spec-pill');
    if (mPill) {
      mPill.textContent = onSpec ? t('common.on_spec') : t('common.off_spec');
      mPill.className = `status-pill ${onSpec ? 'on-spec' : 'off-spec'}`;
    }
    const mPtr = this.container.querySelector('#q-moist-ptr');
    if (mPtr) mPtr.style.left = `${Math.max(0, Math.min(100, ((m - 1.0) / 4.0) * 100))}%`;

    // Outlet temp card
    const pt = Number(pv.powder_outlet_temp_c);
    this._txt('q-temp-val', fmt(pt, 1));
    const tPill = this.container.querySelector('#q-temp-pill');
    if (tPill) {
      const tSev = pt >= 42 ? 'critical' : pt >= 38 || pt <= 20 ? 'warning' : 'normal';
      tPill.textContent = tSev === 'normal' ? t('common.normal') : tSev === 'warning' ? t('common.warning') : t('common.critical');
      tPill.className = `status-pill ${tSev}`;
    }
    const tPtr = this.container.querySelector('#q-temp-ptr');
    if (tPtr) tPtr.style.left = `${Math.max(0, Math.min(100, ((pt - 15) / 35) * 100))}%`;

    // Cumulative
    this._txt('q-rate-pill', `${fmtInt(quality.powder_production_kgh)} kg/h`);
    this._txt('q-cum-powder', `${fmt(quality.cumulative_powder_kg, 1)} kg`);
    this._txt('q-cum-evap', `${fmt(quality.cumulative_water_evap_kg, 1)} kg`);
    this._txt('q-dry-solids-mini', `${fmtInt(quality.dry_solids_kgh)} kg/h`);
    this._txt('q-loss-mini', `${fmt(quality.stack_powder_loss_kgh, 2)} kg/h`);

    // V0.3 Production Economics & Cost of Mistake
    const ec = state.economics || {};
    const cur = ec.currency || 'CA$';
    const totalMistake = Number(ec.total_mistake_cost_cny || 0);
    const reworkLoss = Number(ec.rework_loss_cny || 0);
    const penCost = Number(ec.downtime_penalty_cny || 0);
    this._txt('ec-onspec-val', `${cur}${fmtInt(ec.on_spec_value_cny || 0)}`);
    this._txt('ec-onspec-kg', `${fmt(ec.on_spec_powder_kg || 0, 1)} kg`);
    this._txt('ec-rework-loss', `${cur}${fmtInt(reworkLoss)}`);
    this._txt('ec-rework-kg', `${fmt(ec.off_spec_rework_kg || 0, 1)} kg`);
    this._txt('ec-energy', `${cur}${fmtInt(ec.energy_cost_cny || 0)}`);
    this._txt('ec-penalty', `${cur}${fmtInt(penCost)}`);
    this._txt('ec-events', t('q.econ_events', { trips: ec.trip_events ?? 0, wet: ec.wall_wet_events ?? 0 }));
    this._txt('ec-total-mistake', `${cur}${fmtInt(totalMistake)}`);
    this._txt('ec-total-status', totalMistake > 0 ? t('common.off_spec') : t('common.normal'));

    const rwCard = this.container.querySelector('#ec-rework-card');
    const penCard = this.container.querySelector('#ec-pen-card');
    const totCard = this.container.querySelector('#ec-total-card');
    const totVal = this.container.querySelector('#ec-total-mistake');
    if (rwCard) rwCard.classList.toggle('highlight-loss', reworkLoss > 100);
    if (penCard) penCard.classList.toggle('highlight-loss', penCost > 0);
    if (totCard) {
      totCard.classList.toggle('highlight-loss', totalMistake > 0);
      totCard.classList.toggle('highlight-ok', totalMistake <= 0);
    }
    if (totVal) {
      totVal.style.color = totalMistake >= 10000 ? 'var(--crimson)' : totalMistake > 0 ? 'var(--amber)' : 'var(--emerald)';
    }

    // Mass Balance table
    const feedIn = Number(pv.feed_flow_kgh);
    const solids = Number(quality.dry_solids_kgh);
    const waterIn = Math.max(0, feedIn - solids);
    this._txt('mb-feed', `${fmt(feedIn, 2)} kg/h`);
    this._txt('mb-solids', `${fmt(solids, 2)} kg/h`);
    this._txt('mb-water-in', `${fmt(waterIn, 2)} kg/h`);
    this._txt('mb-powder', `${fmt(quality.powder_production_kgh, 2)} kg/h`);
    this._txt('mb-evap', `${fmt(quality.water_evaporation_kgh, 2)} kg/h`);
    this._txt('mb-loss', `${fmt(quality.stack_powder_loss_kgh, 2)} kg/h`);
    this._txt('mb-err', `${fmt(quality.mass_balance_error_kgh, 4)} kg/h`);

    // Heat Recovery vs Main Steam Duty Split
    const ambT = air.outside_temp_c ?? pv.outside_air_temp_c ?? pv.ambient_temp_c ?? 22.0;
    const ambRh = air.intake_rh_pct ?? pv.ambient_rh_pct ?? 55.0;
    this._txt('q-amb-lbl', `Outside ${fmt(ambT, 1)}°C / ${fmt(ambRh, 0)}%RH`);

    const hrKw = Number(air.heat_recovery_duty_kw ?? 0);
    const mainCombinedKw = Number(quality.heater_duty_main_kw ?? 0);
    const steamKw = air.main_steam_duty_kw != null ? Number(air.main_steam_duty_kw) : Math.max(0, mainCombinedKw - hrKw);
    const hrPct = mainCombinedKw > 1 ? (hrKw / mainCombinedKw) * 100 : 0;

    this._txt('hb-hr', `${fmt(hrKw, 1)} kW (${fmt(hrPct, 1)}%)`);
    this._txt('hb-steam', `${fmt(steamKw, 1)} kW`);
    this._txt('hb-main', `${fmt(mainCombinedKw, 1)} kW`);
    this._txt('hb-total', `${fmt(quality.heater_duty_total_kw, 1)} kW`);
    this._txt('hb-eff', `${fmt(quality.thermal_efficiency_pct, 1)} %`);
    this._txt('hb-spec', `${fmt(quality.specific_energy_kj_kg, 0)} kJ/kg`);
    this._txt('hb-rh', `${fmt(pv.exhaust_rh_pct, 2)} %`);

    const marginEl = this.container.querySelector('#hb-margin');
    if (marginEl) {
      marginEl.textContent = `${fmt(pv.dewpoint_margin_c, 1)} °C`;
      marginEl.style.color = pv.dewpoint_margin_c <= 20 ? 'var(--crimson)' : pv.dewpoint_margin_c <= 30 ? 'var(--amber)' : 'var(--emerald)';
    }

    // SFB ΔT & Bag Filter Health
    this._txt('q-psych-sub', `Dew Point: ${fmt(pv.exhaust_dewpoint_c, 1)} °C · Humidity: ${fmt(pv.exhaust_humidity_g_kg, 2)} g/kg`);
    const sfbLo = cs.sfb_lower_temp_c ?? pv.sfb_lower_temp_c ?? 67.5;
    const sfbUp = cs.sfb_upper_temp_c ?? pv.sfb_upper_temp_c ?? 62.5;
    const sfbDt = cs.sfb_temp_diff_c ?? pv.sfb_temp_diff_c ?? (sfbLo - sfbUp);
    const sfbDp = cs.sfb_bed_dp_mbar ?? pv.sfb_bed_dp_mbar ?? 9.5;
    this._txt('q-sfb-lo', `${fmt(sfbLo, 1)} °C`);
    this._txt('q-sfb-up', `${fmt(sfbUp, 1)} °C`);
    const dtEl = this.container.querySelector('#q-sfb-dt');
    if (dtEl) {
      dtEl.textContent = `${fmt(sfbDt, 1)} °C`;
      dtEl.style.color = sfbDt >= 14 ? 'var(--crimson)' : sfbDt >= 10 ? 'var(--amber)' : 'var(--emerald)';
    }
    this._txt('q-sfb-dp', `${fmt(sfbDp, 1)} mbar`);

    const bfBot = bf.bottom_temp_c ?? pv.bagfilter_bottom_temp_c ?? 52.0;
    const bfBotEl = this.container.querySelector('#q-bf-bot');
    if (bfBotEl) {
      bfBotEl.textContent = `${fmt(bfBot, 1)} °C`;
      bfBotEl.style.color = bfBot <= 42 ? 'var(--crimson)' : bfBot <= 48 ? 'var(--amber)' : 'var(--emerald)';
    }
    this._txt('q-bf-out-t', `${fmt(bf.outlet_temp_c ?? pv.bagfilter_outlet_temp_c ?? 76.9, 1)} °C`);
    this._txt('q-bf-out-rh', `${fmt(bf.outlet_rh_pct ?? pv.bagfilter_outlet_rh_pct ?? 13.8, 1)} %`);
    const bfDp = bf.dp_mbar ?? pv.bagfilter_dp_mbar ?? 0.9;
    const bfDpEl = this.container.querySelector('#q-bf-dp');
    if (bfDpEl) {
      bfDpEl.textContent = `${fmt(bfDp, 2)} mbar`;
      bfDpEl.style.color = bfDp >= 3.2 ? 'var(--crimson)' : bfDp >= 2.0 ? 'var(--amber)' : 'var(--emerald)';
    }

    // 4-stage moisture bars
    const feedWater = Math.max(0, 100 - Number(pv.feed_ts_pct));
    this._txt('mp-feed', `${fmt(feedWater, 1)}%`);
    this._txt('mp-ch', `${fmt(pv.chamber_exit_moisture_pct, 2)}%`);
    this._txt('mp-sfb', `${fmt(pv.sfb_exit_moisture_pct, 2)}%`);
    this._txt('mp-z1', `${fmt(pv.vfb_z1_moisture_pct, 2)}%`);
    this._txt('mp-z2', `${fmt(pv.vfb_z2_moisture_pct, 2)}%`);
    this._txt('mp-out', `${fmt(m, 2)}%`);

    const scaleStage = (val) => Math.max(8, Math.min(100, (val / 14) * 100));
    this.container.querySelector('#mpb-feed').style.height = `${Math.max(25, Math.min(100, feedWater * 1.5))}%`;
    this.container.querySelector('#mpb-ch').style.height = `${scaleStage(pv.chamber_exit_moisture_pct)}%`;
    this.container.querySelector('#mpb-sfb').style.height = `${scaleStage(pv.sfb_exit_moisture_pct)}%`;
    this.container.querySelector('#mpb-z1').style.height = `${scaleStage(pv.vfb_z1_moisture_pct)}%`;
    this.container.querySelector('#mpb-z2').style.height = `${scaleStage(pv.vfb_z2_moisture_pct)}%`;
    const outBar = this.container.querySelector('#mpb-out');
    outBar.style.height = `${scaleStage(m)}%`;
    outBar.className = `mstage-bar ${onSpec ? 'final-ok' : 'final-bad'}`;

    // Reserved / Uncalibrated Metrics
    const resGrid = this.container.querySelector('#q-reserved-grid');
    if (resGrid && quality.reserved_metrics) {
      resGrid.innerHTML = Object.entries(quality.reserved_metrics)
        .map(
          ([, info]) => `
            <div class="reserved-card">
              <div style="font-size:12px;font-weight:650;color:var(--text-secondary)">${pick(info, 'label')}</div>
              <div class="reserved-val mono">N/A <span style="font-size:11px;font-weight:500">${info.unit || ''}</span></div>
              <div><span class="badge badge-training">RESERVED · UNCALIBRATED</span></div>
            </div>
          `
        )
        .join('');
    }
  }
}
