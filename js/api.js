/**
 * Client-Side Full-Plant V0.2 Multi-Stage Spray Dryer Simulation Engine & Drop-In ScadaClient
 *
 * TRAINING ONLY — 100% browser-local deterministic simulation (zero backend/cloud required).
 * Implements the exact ScadaClient API surface of frontend/js/api.js so all 7 SCADA pages
 * run identically on GitHub Pages static hosting.
 */

import { EMBEDDED_CONFIG } from './embedded_config.js';

const VERSION = '0.4.1-static';
const VALID_SPEEDS = new Set([1, 2, 5, 10]);

const KNOWN_VALVES = [
  'XV-101', 'XV-103', 'XV-501A/B',
  'XV-201', 'XV-202', 'XV-211W',
  'XV-201A', 'XV-202A', 'XV-201B', 'XV-202B',
];

function describeAlarmJs(tag, severity, value, threshold, unit) {
  const v = Number(value).toFixed(2);
  const lim = Number(threshold).toFixed(2);
  const u = unit ? ` ${unit}` : '';
  const isHi = ['HI', 'HIHI', 'TRIP'].includes(severity);

  if (tag === 'exhaust_temp_c') {
    return isHi
      ? [
          `Exhaust temp ${v}${u} exceeds ${severity} limit (${lim}${u}): scorching, browning, heat denaturation, and over-drying steam waste risk.`,
          `排风温度 ${v}${u} 超过 ${severity} 限值（${lim}${u}）：存在热变性褐变、焦粉及过干燥蒸汽浪费风险。`,
          'Check concentrate starvation (tank level / XV-201/202), nozzle clogging, or reduce Main Inlet Air Temp SP / increase Feed Flow SP.',
          '检查进料断流（平衡罐液位及 XV-201/202）、喷嘴堵塞情况，或适当下调主进风温度 SP / 提高进料量 SP。',
        ]
      : [
          `Exhaust temp ${v}${u} fell below ${severity} limit (${lim}${u}): evaporative overload or heat loss causing severe chamber wall-wetting & high moisture.`,
          `排风温度 ${v}${u} 低于 ${severity} 限值（${lim}${u}）：蒸发超负荷或热量不足，极易引发主塔粘壁结垢及成品水分超标。`,
          'Verify Main Steam valve XV-103 and Main Air Temp (TT-103), switch Exhaust Control to AUTO, or reduce Feed Flow SP immediately.',
          '立即核查主蒸汽隔离阀 XV-103 与主进风温度（TT-103），将排风温控切至 AUTO 或迅速下调进料流量 SP。',
        ];
  }
  if (tag === 'exhaust_rh_pct') {
    return isHi
      ? [
          `Exhaust relative humidity ${v}${u} exceeds ${severity} limit (${lim}${u}): chamber air nearing saturation, driving wet-wall fouling and sticky powder.`,
          `排风相对湿度 ${v}${u} 超过 ${severity} 限值（${lim}${u}）：塔内湿空气趋近饱和，将引发粘壁与粉体发粘结块。`,
          'Reduce Feed Flow SP or raise Main Inlet Air Temp SP; confirm Main Air Flow damper XV-101 is fully open.',
          '降低进料流量 SP 或提高主进风温度 SP，并确认主进风阀 XV-101 处于全开状态。',
        ]
      : [
          `Exhaust RH ${v}${u} below ${severity} limit (${lim}${u}): over-drying condition with excessive specific thermal energy.`,
          `排风相对湿度 ${v}${u} 低于 ${severity} 限值（${lim}${u}）：塔内过度干燥，单位能耗偏高。`,
          'Gently increase Feed Flow SP or lower Main Air Temp SP toward optimal moisture target.',
          '平稳微增进料量 SP 或略降主进风温度 SP，优化比能耗。',
        ];
  }
  if (tag === 'dewpoint_margin_c') {
    return [
      `Exhaust dewpoint margin ${v}${u} dropped below ${severity} limit (${lim}${u}): high risk of moisture condensation in chamber cones, cyclones, and bag filter.`,
      `排风露点裕度 ${v}${u} 低于 ${severity} 限值（${lim}${u}）：塔锥、旋风及布袋除尘器存在严重结露糊袋风险。`,
      'Cut Feed Flow SP immediately, verify XV-103 steam supply and Main Air Temp, and confirm Bag Filter bottom heater is ON.',
      '立即减料，确认主蒸汽阀 XV-103 及主进风热量正常，并核查布袋底部防结露加热器运行状态。',
    ];
  }
  if (tag === 'chamber_pressure_mbar') {
    return isHi
      ? [
          `Chamber pressure ${v}${u} exceeds ${severity} limit (${lim}${u}): loss of negative draft (positive pressure -> powder blow-out & safety interlock hazard!).`,
          `主塔压力 ${v}${u} 超过 ${severity} 限值（${lim}${u}）：微负压丧失（正压运行将导致粉尘外逸及安全联锁风险！）。`,
          'Check Stack Dampers XV-501A/B are OPEN, inspect Bag Filter ΔP (PDT-502) & enable Pulse Boost, and verify Exhaust Fan FN-501 VFD.',
          '立即检查烟囱防雨风阀 XV-501A/B 是否开启、排查布袋压差（PDT-502）并开启脉冲强吹，核查排风机 FN-501 变频。',
        ]
      : [
          `Chamber vacuum ${v}${u} dropped below ${severity} limit (${lim}${u}): excessive negative draft straining chamber shell & airlocks.`,
          `主塔负压 ${v}${u} 低于 ${severity} 限值（${lim}${u}）：负压过大将加剧塔体负荷与旋转阀漏风。`,
          'Verify Main Air Intake Damper XV-101 is OPEN, check main air flow (FT-101), and verify Chamber Vacuum SP (PIC-301).',
          '检查主进风风阀 XV-101 是否开启、核查主进风量（FT-101）及主塔微负压设定值（PIC-301）。',
        ];
  }
  if (tag === 'powder_moisture_pct') {
    return isHi
      ? [
          `Final powder moisture ${v}${u} exceeds ${severity} spec limit (${lim}${u}): product OFF-SPEC / rework risk and silo caking hazard.`,
          `成品粉末水分 ${v}${u} 超过 ${severity} 限值（${lim}${u}）：存在不合格返工及粉仓结块风险。`,
          'Check Exhaust Temp (TT-301), SFB & VFB drying air temps/flows, and reduce Feed Flow SP if evaporative load is too high.',
          '核查排风温度（TT-301）与 SFB/VFB 干燥段风温风量，若蒸发负荷过高请及时下调进料量 SP。',
        ]
      : [
          `Final powder moisture ${v}${u} fell below ${severity} limit (${lim}${u}): over-dried powder causing yield loss and thermal stress.`,
          `成品粉末水分 ${v}${u} 低于 ${severity} 限值（${lim}${u}）：粉体过干燥导致产率损失及热损伤。`,
          'Increase Feed Flow SP slightly or trim Main Air / SFB Air Temp SP to return moisture inside spec.',
          '适当提高进料量 SP 或微降主进风 / SFB 进风温度，使水分回归合格带。',
        ];
  }
  if (tag === 'powder_outlet_temp_c') {
    return [
      `Powder outlet temp ${v}${u} exceeds ${severity} limit (${lim}${u}): insufficient VFB Zone-D cooling risking fat oxidation & silo lump formation.`,
      `出粉温度 ${v}${u} 超过 ${severity} 限值（${lim}${u}）：VFB D 段冷却不足，易导致脂肪氧化与粉仓热结块。`,
      'Increase VFB Total Air Flow SP (FIC-400) and verify VFB Zone-D Cooling Air Temp SP (TIC-403) & chilled water supply.',
      '提高 VFB 总风量 SP（FIC-400），并核查 VFB D 段冷风温度 SP（TIC-403）及冷水供应。',
    ];
  }
  if (tag === 'hpp_pressure_bar') {
    if (severity === 'TRIP') {
      return [
        `HPP overpressure SAFETY TRIP active at ${v}${u} (trip limit ${lim}${u}): feed pump shut down to protect high-pressure manifold.`,
        `高压泵超压安全联锁跳车（${v}${u}，跳车限值 ${lim}${u}）：系统已紧急停泵保护高压管汇。`,
        'Open a clean standby nozzle lance (e.g., 7x_std or 6x_large), reduce Feed Flow SP, then click HPP Trip Reset.',
        '请先开启备用干净喷枪（如 7x_std 或 6x_large）并下调进料量 SP，再点击高压泵跳车复位。',
      ];
    }
    return isHi
      ? [
          `HPP pressure ${v}${u} exceeds ${severity} limit (${lim}${u}): partial nozzle clogging, high concentrate viscosity, or too few open lances (>=320 bar trips HPP).`,
          `高压泵压力 ${v}${u} 超过 ${severity} 限值（${lim}${u}）：可能发生喷嘴局部堵塞、料液粘度升高或开枪数不足（≥320 bar 将跳车）。`,
          'Open a standby nozzle lance (switch 6x_std → 7x_std / 6x_large), enable Auto-Nozzle mode, or reduce Feed Flow SP.',
          '立即开启备用喷枪（如切至 7x_std / 6x_large）、启用自动喷枪模式，或下调进料流量 SP 泄压。',
        ]
      : [
          `HPP pressure ${v}${u} dropped below ${severity} limit (${lim}${u}): poor atomization / coarse droplets; possible closed tank outlet valve (XV-201/202) or excess open lances.`,
          `高压泵压力 ${v}${u} 低于 ${severity} 限值（${lim}${u}）：雾化变差、液滴偏粗；可能因平衡罐出口阀（XV-201/202）关闭或开枪数过多所致。`,
          'Verify active tank outlet valve (XV-201/202) is OPEN, check feed flow & transfer pump discharge, or reduce open nozzle count.',
          '检查运行平衡罐出口阀（XV-201/202）是否开启、核查进料流量与输送泵出口压力，或适当减少开枪支数。',
        ];
  }
  if (tag === 'hpp_lube_oil_pressure_bar') {
    return [
      `Active HPP lube oil pressure ${v}${u} below ${severity} limit (${lim}${u}): crankshaft lubrication failure risk (<=1.5 bar trips HPP).`,
      `运行高压泵润滑油压 ${v}${u} 低于 ${severity} 限值（${lim}${u}）：曲轴润滑失效风险（≤1.5 bar 将触发联锁跳车）。`,
      'Execute bumpless SWAP_HPP sequence immediately to transfer duty to the healthy standby HPP.',
      '立即执行无扰动在线切泵顺控（SWAP_HPP），将进料负荷平稳切换至备用高压泵。',
    ];
  }
  if (tag === 'main_air_temp_c') {
    return isHi
      ? [
          `Main inlet air temp ${v}${u} exceeds ${severity} limit (${lim}${u}): risk of thermal scorching and heater over-temperature.`,
          `主进风温度 ${v}${u} 超过 ${severity} 限值（${lim}${u}）：存在过热焦粉及蒸汽加热器超温风险。`,
          'Lower Main Inlet Air Temp SP (TIC-103) and inspect main steam ratio valves S1/S2.',
          '下调主进风温度设定值（TIC-103）并检查主蒸汽比例阀 S1/S2 开度。',
        ]
      : [
          `Main inlet air temp ${v}${u} dropped below ${severity} limit (${lim}${u}): steam supply loss or XV-103 closed starving chamber evaporative capacity.`,
          `主进风温度 ${v}${u} 低于 ${severity} 限值（${lim}${u}）：主蒸汽不足或 XV-103 关闭，主塔蒸发能力急剧下降。`,
          'Verify Main Steam Isolation Valve XV-103 is OPEN and HP steam header pressure (PT-103); reduce Feed Flow SP to prevent wall wetting.',
          '立即确认主蒸汽隔离阀 XV-103 已开启并检查高压蒸汽母管压力；同步下调进料量 SP 防止塔内粘壁。',
        ];
  }
  if (tag === 'vfb_air_flow_total_kgh') {
    return [
      `VFB total air flow ${v}${u} dropped below ${severity} limit (${lim}${u}): under-fluidization in VFB Zones A–D causing wet/hot powder discharge.`,
      `VFB 总风量 ${v}${u} 低于 ${severity} 限值（${lim}${u}）：流化床 A–D 段流化不良，导致出粉水分与粉温升高。`,
      'Increase VFB Total Air Flow SP (FIC-400) and verify VFB fans & dampers are healthy.',
      '提高 VFB 总风量 SP（FIC-400），并检查 VFB 各段风机及风门运行状态。',
    ];
  }
  if (tag === 'atomization_index') {
    return [
      `Atomization quality index ${v}${u} fell below ${severity} limit (${lim}${u}): coarse spray droplets increasing chamber exit moisture & wall-buildup risk.`,
      `雾化质量指数 ${v}${u} 低于 ${severity} 限值（${lim}${u}）：雾滴偏粗将导致一段水分升高与粘壁风险。`,
      'Check HPP pressure (PT-242), inspect for nozzle clogging, and match open nozzle lances to current feed rate.',
      '核查高压泵压力（PT-242）、排查喷嘴堵塞，并使开启喷枪支数与当前进料量相匹配。',
    ];
  }
  if (tag === 'sfb_temp_diff_c') {
    return [
      `SFB bed temp differential ΔT ${v}${u} exceeds ${severity} limit (${lim}${u}): wet-bed slumping / poor fluidization risk inside Static Fluid Bed.`,
      `SFB 床层上下温差 ${v}${u} 超过 ${severity} 限值（${lim}${u}）：静态流化床存在湿床板结与流化不良风险。`,
      'Increase SFB Air Temp/Flow SP (TIC-302 / FIC-302) and raise Chamber Exhaust Temp by trimming Feed Flow SP.',
      '适当提高 SFB 进风温度与风量（TIC-302 / FIC-302），并下调进料量提高主塔排风温度。',
    ];
  }
  if (tag === 'active_tank_level_pct') {
    return isHi
      ? [
          `Active balance tank level ${v}${u} exceeds ${severity} limit (${lim}${u}): concentrate tank overflow risk.`,
          `运行平衡罐液位 ${v}${u} 超过 ${severity} 限值（${lim}${u}）：存在浓缩料液溢罐风险。`,
          'Close upstream EVA inflow valve (XV-201A/B or XV-202A/B) or coordinate evaporator discharge rate.',
          '关闭上游蒸发器进料阀（XV-201A/B 或 XV-202A/B）或协调降低蒸发器来料速率。',
        ]
      : [
          `Active balance tank level ${v}${u} fell below ${severity} limit (${lim}${u}): tank running dry (<=6% auto-triggers Product Off!).`,
          `运行平衡罐液位 ${v}${u} 低于 ${severity} 限值（${lim}${u}）：平衡罐即将抽空（≤6% 将自动触发停料切水！）。`,
          'Check upstream EVA inflow valves (XV-201A/B, XV-202A/B) or execute FEED_SHIFT_INITIAL → FEED_SHIFT_ON to swap to standby tank.',
          '检查上游蒸发器进料阀（XV-201A/B、XV-202A/B），或依次执行切罐准备（FEED_SHIFT_INITIAL）与在线切罐（FEED_SHIFT_ON）。',
        ];
  }
  if (tag === 'duplex_filter_dp_bar') {
    return [
      `Duplex strainer ΔP ${v}${u} exceeds ${severity} limit (${lim}${u}): fouled filter basket restricting HPP suction and risking cavitation.`,
      `双联过滤器压差 ${v}${u} 超过 ${severity} 限值（${lim}${u}）：滤篮堵塞限制高压泵吸入，存在气蚀风险。`,
      'Switch duplex strainer to clean standby basket and inspect concentrate solids / gel lumps.',
      '切换双联过滤器至备用干净滤篮，并排查来料固含量与蛋白结块情况。',
    ];
  }
  if (tag === 'bagfilter_dp_mbar') {
    return [
      `Bag filter ΔP ${v}${u} exceeds ${severity} limit (${lim}${u}): filter bag blinding choking exhaust draft and driving chamber pressure positive.`,
      `布袋除尘器压差 ${v}${u} 超过 ${severity} 限值（${lim}${u}）：滤袋糊袋堵塞将憋压导致主塔转为正压。`,
      'Enable Bag Filter Pulse Boost immediately, verify pulse air pressure (PT-503) & BF hammers (HM-502), and trim Main Air / Feed flow.',
      '立即开启布袋脉冲强吹，核查反吹气压（PT-503）与布袋气锤（HM-502），并适当下调主进风量与进料量。',
    ];
  }
  if (tag === 'bagfilter_pulse_air_bar') {
    return [
      `Bag filter pulse-jet air ${v}${u} dropped below ${severity} limit (${lim}${u}): insufficient compressed air for bag cleaning -> rapid ΔP buildup.`,
      `布袋反吹气压 ${v}${u} 低于 ${severity} 限值（${lim}${u}）：脉冲清灰气源不足，将导致布袋压差迅速攀升。`,
      'Enable Bag Filter Pulse Boost (backup air header) and raise Pulse Air SP (PIC-503) above 4.8 bar.',
      '立即启用布袋脉冲强吹（备用气源）并将反吹气压设定值（PIC-503）调至 4.8 bar 以上。',
    ];
  }
  if (tag === 'bagfilter_bottom_temp_c') {
    return [
      `Bag filter hopper temp ${v}${u} below ${severity} limit (${lim}${u}): condensation & wet powder caking risk in filter bottom hopper.`,
      `布袋底部温度 ${v}${u} 低于 ${severity} 限值（${lim}${u}）：布袋灰斗存在结露与湿粉板结风险。`,
      'Verify Bag Filter bottom anti-condensation heater & circulation fan are running and check exhaust temperature.',
      '核查布袋底部防结露电加热器与循环风机运行状态，并检查系统排风温度。',
    ];
  }
  if (tag === 'fines_line_a_pressure_mbar') {
    return [
      `Fines Line A pressure ${v}${u} exceeds ${severity} limit (${lim}${u}): pneumatic fines conveying line plugging risk.`,
      `细粉回流 A 线压力 ${v}${u} 超过 ${severity} 限值（${lim}${u}）：气力输送细粉管线存在堵管风险。`,
      'Divert Fines Line A to VFB-D per SOP, inspect Roots blower BL-501A, and check cyclone rotary valves.',
      '按 SOP 将细粉 A 线切往 VFB-D 出口，检查罗茨风机 BL-501A 及旋风旋转阀。',
    ];
  }
  return [
    `Process value ${v}${u} is ${isHi ? 'above' : 'below'} ${severity} limit (${lim}${u}).`,
    `当前工艺值 ${v}${u} ${isHi ? '高于' : '低于'} ${severity} 报警限值（${lim}${u}）。`,
    'Inspect related equipment telemetry and adjust setpoints smoothly per SOP.',
    '请检查对应工段仪表趋势，并按 SOP 平稳调整设定值。',
  ];
}

// V0.4 Read-Only OPC UA 18-Tag Mapping
const OPCUA_ENDPOINT_TEMPLATE = 'opc.tcp://<plant-historian>:4840/msd-dryer';
const OPCUA_TAG_MAP = [
  { opcua_node: 'ns=2;s=MSD.Feed.FT231.Flow',          isa_tag: 'FT-231',   sim_field: 'feed_flow_kgh',             unit: 'kg/h',  direction: 'READ' },
  { opcua_node: 'ns=2;s=MSD.Feed.DT231.Density',       isa_tag: 'DT-231',   sim_field: 'feed_density_kg_m3',        unit: 'kg/m³', direction: 'READ' },
  { opcua_node: 'ns=2;s=MSD.Feed.AT231.TS',            isa_tag: 'AT-231',   sim_field: 'feed_ts_pct',               unit: '%',     direction: 'READ' },
  { opcua_node: 'ns=2;s=MSD.Feed.TT221.Temp',          isa_tag: 'TT-221',   sim_field: 'feed_temp_c',               unit: '°C',    direction: 'READ' },
  { opcua_node: 'ns=2;s=MSD.Feed.LT202.Level',         isa_tag: 'LT-202',   sim_field: 'active_tank_level_pct',     unit: '%',     direction: 'READ' },
  { opcua_node: 'ns=2;s=MSD.Feed.PDT231.FilterDP',     isa_tag: 'PDT-231',  sim_field: 'duplex_filter_dp_bar',      unit: 'bar',   direction: 'READ' },
  { opcua_node: 'ns=2;s=MSD.HPP.PT242.Discharge',      isa_tag: 'PT-242',   sim_field: 'hpp_pressure_bar',          unit: 'bar',   direction: 'READ' },
  { opcua_node: 'ns=2;s=MSD.HPP.PT242L.LubeOil',       isa_tag: 'PT-242L',  sim_field: 'hpp_lube_oil_pressure_bar', unit: 'bar',   direction: 'READ' },
  { opcua_node: 'ns=2;s=MSD.Air.TT103.MainInlet',      isa_tag: 'TT-103',   sim_field: 'main_air_temp_c',           unit: '°C',    direction: 'READ' },
  { opcua_node: 'ns=2;s=MSD.Air.FT101.MainFlow',       isa_tag: 'FT-101',   sim_field: 'main_air_flow_kgh',         unit: 'kg/h',  direction: 'READ' },
  { opcua_node: 'ns=2;s=MSD.Chamber.TT301A.Exhaust',   isa_tag: 'TT-301A',  sim_field: 'exhaust_temp_c',            unit: '°C',    direction: 'READ' },
  { opcua_node: 'ns=2;s=MSD.Chamber.MT301.ExhaustRH',  isa_tag: 'MT-301',   sim_field: 'exhaust_rh_pct',            unit: '%',     direction: 'READ' },
  { opcua_node: 'ns=2;s=MSD.Chamber.PT301.Vacuum',     isa_tag: 'PT-301',   sim_field: 'chamber_pressure_mbar',     unit: 'mbar',  direction: 'READ' },
  { opcua_node: 'ns=2;s=MSD.SFB.TT302.DeltaT',         isa_tag: 'ΔTT-302',  sim_field: 'sfb_temp_diff_c',           unit: '°C',    direction: 'READ' },
  { opcua_node: 'ns=2;s=MSD.VFB.FT400.TotalFlow',      isa_tag: 'FT-400',   sim_field: 'vfb_air_flow_total_kgh',    unit: 'kg/h',  direction: 'READ' },
  { opcua_node: 'ns=2;s=MSD.BagFilter.PDT502.DP',      isa_tag: 'PDT-502',  sim_field: 'bagfilter_dp_mbar',         unit: 'mbar',  direction: 'READ' },
  { opcua_node: 'ns=2;s=MSD.BagFilter.PT503.PulseAir', isa_tag: 'PT-503',   sim_field: 'bagfilter_pulse_air_bar',   unit: 'bar',   direction: 'READ' },
  { opcua_node: 'ns=2;s=MSD.Outlet.TT403.PowderTemp',  isa_tag: 'TT-403',   sim_field: 'powder_outlet_temp_c',      unit: '°C',    direction: 'READ' },
];

const CALIB_CSV_COLUMNS = [
  'minute', 'feed_flow_kgh', 'feed_ts_pct', 'feed_temp_c', 'active_nozzles',
  'main_air_temp_c', 'main_air_flow_kgh', 'sfb_air_temp_c', 'sfb_air_flow_kgh',
  'vfb_air_flow_total_kgh', 'vfb_z1_temp_c', 'vfb_z2_temp_c', 'vfb_z3_temp_c',
  'hpp_pressure_bar', 'exhaust_temp_c', 'qc_powder_moisture_pct', 'qc_powder_outlet_temp_c',
];

const CALIB_SAMPLE_DATASETS = {
  ontario_1500_if: {
    id: 'ontario_1500_if',
    name_en: 'Ontario 1.5 t/h Infant Formula (Synthetic DCS+QC)',
    name_zh: '安省 1.5 t/h 婴配乳粉塔（合成 DCS+化验数据）',
    description_en: '3-hour 1-min historical DCS export (180 rows + 18 lab QC samples) with higher shell heat loss (UA=1.28 kW/K), tighter nozzle wear (K=0.00079), and shifted 3-stage drying kinetics.',
    description_zh: '3 小时 1 分钟粒度 DCS 历史导出（180 行 + 18 组实验室水分/粉温化验），模拟更高塔壁散热（UA=1.28）、更紧喷嘴流阻（K=0.00079）与偏移的三段干燥特性。',
    rows: 180,
    capacity_tph: 1.5,
    capacity_scale: 1.0,
    recipe_id: 'infant_formula',
    seed: 202601,
    true_params: {
      k_nozzle: 0.00079,
      chamber_ua_loss_kw_k: 1.28,
      stage1_x_ref_pct: 8.48,
      stage1_k_texh: -0.29,
      stage2_dx_nom_pct: 3.15,
      vfb_z3_cooling_ntu: 1.18,
    },
  },
  ontario_3000_smp: {
    id: 'ontario_3000_smp',
    name_en: 'Ontario 3.0 t/h Skim Milk Tower (Synthetic DCS+QC)',
    name_zh: '安省 3.0 t/h 脱脂乳粉塔（合成 DCS+化验数据）',
    description_en: '3-hour 2.0x scale-up dairy tower DCS+QC dataset (180 rows + 18 lab QC) with lower shell loss (UA=0.86 kW/K), wider nozzles (K=0.00066), and stronger SFB/VFB drying & cooling efficiency.',
    description_zh: '3 小时 2.0 倍产能脱脂乳粉塔 DCS+化验数据（180 行 + 18 组化验），模拟更低散热损失（UA=0.86）、大口径喷嘴（K=0.00066）及更强流化床干燥冷却能力。',
    rows: 180,
    capacity_tph: 3.0,
    capacity_scale: 2.0,
    recipe_id: 'skim_milk',
    seed: 202602,
    true_params: {
      k_nozzle: 0.00066,
      chamber_ua_loss_kw_k: 0.86,
      stage1_x_ref_pct: 7.65,
      stage1_k_texh: -0.22,
      stage2_dx_nom_pct: 3.65,
      vfb_z3_cooling_ntu: 1.48,
    },
  },
};

const CALIB_PARAM_META = [
  ['k_nozzle', 'Nozzle Resistance Coeff (K)', '喷嘴流阻系数 (K)', 'bar/(kg/h)²', 5],
  ['chamber_ua_loss_kw_k', 'Chamber Heat Loss (UA)', '主塔散热系数 (UA)', 'kW/K', 3],
  ['stage1_x_ref_pct', 'Stage-1 Base Moisture', '主塔一段基准水分', '%', 2],
  ['stage1_k_texh', 'Exhaust-Moisture Sensitivity', '排风-水分敏感度', '%/°C', 3],
  ['stage2_dx_nom_pct', 'SFB Moisture Removal', 'SFB 二段脱水能力', '%', 2],
  ['vfb_z3_cooling_ntu', 'VFB Zone-D Cooling NTU', 'VFB 冷风段换热系数 (NTU)', '-', 2],
];

const ALL_SEQUENCES = [
  'AIR_INTAKE_HEAT_ON',
  'AIR_ON',
  'HEAT_ON',
  'TRANSPORT_ON',
  'WATER_ON',
  'PRODUCT_ON',
  'FEED_SHIFT_INITIAL',
  'FEED_SHIFT_ON',
  'SWAP_HPP',
  'PRODUCT_OFF',
  'WATER_OFF',
  'POWDER_EMPTYING',
  'TRANSPORT_OFF',
  'HEAT_OFF',
  'AIR_OFF',
  'AIR_INTAKE_HEAT_OFF',
];

const STARTUP_PHASE_RANK = {
  COLD_STANDBY: 0,
  AIR_INTAKE_HEATED: 1,
  AIR_RUNNING: 2,
  HEATED_READY: 3,
  TRANSPORT_RUNNING: 4,
  WATER_RUN: 5,
  PRODUCTION: 6,
  WATER_STOPPED: 4,
  EMPTYING_DONE: 4,
  TRANSPORT_STOPPED: 3,
  HEAT_STOPPED: 2,
};

const SEVERITY_RANK = { NORMAL: 0, LO: 1, HI: 1, LOLO: 2, HIHI: 2, TRIP: 3 };

const TAG_TO_SUBSYSTEM = {
  exhaust_temp_c: 'main_chamber',
  exhaust_rh_pct: 'main_chamber',
  dewpoint_margin_c: 'main_chamber',
  chamber_pressure_mbar: 'main_chamber',
  powder_moisture_pct: 'powder_outlet',
  powder_outlet_temp_c: 'powder_outlet',
  hpp_pressure_bar: 'hpp',
  hpp_lube_oil_pressure_bar: 'hpp',
  main_air_temp_c: 'air_handling',
  vfb_air_flow_total_kgh: 'vfb',
  atomization_index: 'nozzle_bank',
  sfb_temp_diff_c: 'sfb',
  active_tank_level_pct: 'feed_system',
  duplex_filter_dp_bar: 'feed_system',
  bagfilter_dp_mbar: 'cyclone',
  bagfilter_pulse_air_bar: 'cyclone',
  bagfilter_bottom_temp_c: 'cyclone',
  fines_line_a_pressure_mbar: 'fines_return',
};

const PARAM_LABELS = {
  feed_flow_kgh: ['Feed Flow SP', '进料流量设定值', 'kg/h'],
  feed_ts_pct: ['Feed TS% SP', '进料固含量设定值', '%'],
  feed_temp_c: ['Feed Temp SP', '进料温度设定值', '°C'],
  exhaust_temp_sp_c: ['Exhaust Temp SP', '排风温度设定值', '°C'],
  chamber_pressure_sp_mbar: ['Chamber Vacuum SP', '主塔微负压设定值', 'mbar'],
  bagfilter_pulse_air_sp_bar: ['Bag Filter Pulse Air SP', '布袋脉冲反吹气压设定值', 'bar'],
  main_air_temp_c: ['Main Inlet Air Temp SP', '主进风温度设定值', '°C'],
  main_air_flow_kgh: ['Main Inlet Air Flow SP', '主进风量设定值', 'kg/h'],
  sfb_air_temp_c: ['SFB Air Temp SP', 'SFB进风温度设定值', '°C'],
  sfb_air_flow_kgh: ['SFB Air Flow SP', 'SFB风量设定值', 'kg/h'],
  vfb_air_flow_total_kgh: ['VFB Total Air Flow SP', 'VFB总风量设定值', 'kg/h'],
  vfb_z1_temp_c: ['VFB Zone A+B Temp SP', 'VFB A+B段温度设定值', '°C'],
  vfb_z2_temp_c: ['VFB Zone C Temp SP', 'VFB C段温度设定值', '°C'],
  vfb_z3_temp_c: ['VFB Zone D Cooling Temp SP', 'VFB D段冷风温度设定值', '°C'],
  nozzle_config: ['Nozzle Config', '喷嘴组配置', ''],
  fines_return_mode: ['Fines Return Mode', '细粉回流模式', ''],
  auto_nozzle_mode: ['Auto-Nozzle Mode', '自动喷枪模式', ''],
  bagfilter_pulse_boost: ['Bag Filter Pulse Boost', '布袋脉冲强吹/备用气源', ''],
};

const NUMERIC_SETPOINT_KEYS = [
  'feed_flow_kgh',
  'feed_ts_pct',
  'feed_temp_c',
  'exhaust_temp_sp_c',
  'chamber_pressure_sp_mbar',
  'bagfilter_pulse_air_sp_bar',
  'main_air_temp_c',
  'main_air_flow_kgh',
  'sfb_air_temp_c',
  'sfb_air_flow_kgh',
  'vfb_air_flow_total_kgh',
  'vfb_z1_temp_c',
  'vfb_z2_temp_c',
  'vfb_z3_temp_c',
];

const SLEW_LIMITED_KEYS = [
  'feed_flow_kgh',
  'main_air_temp_c',
  'main_air_flow_kgh',
  'sfb_air_temp_c',
  'sfb_air_flow_kgh',
  'vfb_air_flow_total_kgh',
  'vfb_z1_temp_c',
  'vfb_z2_temp_c',
  'vfb_z3_temp_c',
  'chamber_pressure_sp_mbar',
  'bagfilter_pulse_air_sp_bar',
];

// ---------------------------------------------------------------------------
// Math, Psychrometrics & Utility Helpers
// ---------------------------------------------------------------------------

function clip(val, lo, hi) {
  return Math.max(lo, Math.min(hi, val));
}

function roundN(val, digits = 2) {
  const f = 10 ** digits;
  return Math.round(Number(val) * f) / f;
}

function lerp(x, x0, x1, y0, y1) {
  if (x1 <= x0) return y1;
  const t = clip((x - x0) / (x1 - x0), 0, 1);
  return y0 + t * (y1 - y0);
}

function utcNowIso() {
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function formatClock(simSec) {
  const total = Math.max(0, Math.floor(simSec));
  const h = String(Math.floor(total / 3600)).padStart(2, '0');
  const m = String(Math.floor((total % 3600) / 60)).padStart(2, '0');
  const s = String(total % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

function applySlewLimit(current, target, rateLimitPerS, dtS) {
  const maxDelta = Math.max(0, rateLimitPerS) * dtS;
  const diff = target - current;
  if (diff > maxDelta) return current + maxDelta;
  if (diff < -maxDelta) return current - maxDelta;
  return target;
}

function wetToDryBasis(moisturePct) {
  const x = clip(Number(moisturePct), 0, 99.5) / 100;
  return x / (1 - x);
}

function saturationVaporPressureKpa(tempC) {
  return 0.61078 * Math.exp((17.27 * tempC) / (tempC + 237.3));
}

function humidityRatioFromTRh(tempC, rhPct, pAtm = 101.325) {
  const pSat = saturationVaporPressureKpa(tempC);
  const pV = clip((rhPct / 100) * pSat, 0, pAtm * 0.99);
  return (0.62198 * pV) / (pAtm - pV);
}

function rhFromTY(tempC, yKgKg, pAtm = 101.325) {
  const y = Math.max(0, yKgKg);
  const pV = (y * pAtm) / (0.62198 + y);
  const pSat = Math.max(1e-6, saturationVaporPressureKpa(tempC));
  return clip((100 * pV) / pSat, 0, 100);
}

function dewpointCFromY(yKgKg, pAtm = 101.325) {
  const y = Math.max(0, yKgKg);
  const pV = (y * pAtm) / (0.62198 + y);
  const lnRatio = Math.log(Math.max(pV, 1e-6) / 0.61078);
  return (237.3 * lnRatio) / (17.27 - lnRatio);
}

function moistAirEnthalpy(tempC, yKgKg, consts) {
  return consts.cp_dry_air_kj_kgk * tempC + yKgKg * (consts.h_fg0_kj_kg + consts.cp_water_vapor_kj_kgk * tempC);
}

function escapeHtmlStr(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

// ---------------------------------------------------------------------------
// Dynamic Delay + First-Order Lag Channel
// ---------------------------------------------------------------------------

class DelayLagChannel {
  constructor(initialValue, tauS, delayS, dtS = 1.0) {
    this.tauS = Math.max(dtS, Number(tauS));
    this.delaySteps = Math.max(0, Math.round(delayS / dtS));
    this.value = Number(initialValue);
    this.buffer = [];
    for (let i = 0; i < this.delaySteps; i++) this.buffer.push(this.value);
  }

  step(targetValue, dtS = 1.0) {
    const target = Number(targetValue);
    let delayed = target;
    if (this.delaySteps > 0) {
      delayed = this.buffer.shift();
      this.buffer.push(target);
    }
    const alpha = Math.min(1.0, dtS / this.tauS);
    this.value = this.value + alpha * (delayed - this.value);
    return this.value;
  }
}

// ---------------------------------------------------------------------------
// Report Exporters (HTML / JSON / Markdown)
// ---------------------------------------------------------------------------

function buildReportMarkdown(report) {
  const m = report.metrics || {};
  const lines = [
    `# Generic Spray Dryer Simulator — Competency Assessment Report`,
    '',
    '> **TRAINING ONLY** — Generated offline in browser for operator training.',
    '',
    `- **Report ID**: \`${report.report_id}\``,
    `- **Generated**: ${report.generated_at}`,
    `- **Operator**: ${report.operator_name}`,
    `- **Scenario**: ${report.scenario_title_en} / ${report.scenario_title_zh}`,
    `- **Total Score**: **${report.total_score} / ${report.max_score}** (Grade **${report.grade}** — ${report.grade_label_en})`,
    '',
    '## Score Breakdown',
    '',
    '| Dimension | Score | Max | Detail |',
    '|---|---:|---:|---|',
  ];
  for (const d of Object.values(report.dimensions || {})) {
    lines.push(`| ${d.label_en} (${d.label_zh}) | ${d.score} | ${d.max} | ${d.detail_en} |`);
  }
  lines.push(
    '',
    '## Key Metrics',
    `- Exam Duration: ${m.exam_duration_s} s`,
    `- Reaction Time: ${m.reaction_time_s ?? 'N/A'} s`,
    `- Recovery Time: ${m.recovery_time_s ?? 'Unrecovered'} s`,
    `- Recovered: ${m.recovered ? 'YES' : 'NO'}`,
    `- Submitted Diagnosis: ${m.submitted_diagnosis || 'None'} (Correct: ${m.correct_root_cause || 'N/A'})`,
    '',
    '## Coaching Recommendations',
    ''
  );
  for (const r of report.recommendations || []) {
    lines.push(`- ${r.en} / ${r.zh}`);
  }
  lines.push('', '## Operator & Alarm Timeline', '', '| Sim Time (s) | Code | Description |', '|---:|---|---|');
  for (const ev of (report.action_timeline || []).slice(-80)) {
    lines.push(`| ${ev.sim_time_s} | ${ev.code} | ${ev.message_en} |`);
  }
  return lines.join('\n');
}

function buildRadarSvg(dimensions) {
  const order = [
    ['anomaly_identification', 'Anomaly ID', '异常识别'],
    ['action_selection', 'Action Selection', '动作选择'],
    ['parameter_recovery', 'Recovery', '参数恢复'],
    ['response_time', 'Response Time', '响应速度'],
    ['production_stability', 'Stability', '运行稳定'],
  ];
  const cx = 175;
  const cy = 145;
  const rMax = 92;
  const angles = order.map((_, i) => -Math.PI / 2 + (i * 2 * Math.PI) / 5);
  const ratios = order.map(([k]) => {
    const d = (dimensions && dimensions[k]) || { score: 0, max: 1 };
    return clip(Number(d.score) / Math.max(1e-6, Number(d.max)), 0, 1);
  });

  const rings = [0.25, 0.5, 0.75, 1.0]
    .map((f) => {
      const pts = angles.map((a) => `${(cx + rMax * f * Math.cos(a)).toFixed(1)},${(cy + rMax * f * Math.sin(a)).toFixed(1)}`).join(' ');
      return `<polygon points="${pts}" fill="none" stroke="${f === 1 ? '#94a3b8' : '#cbd5e1'}" stroke-width="1"/>`;
    })
    .join('');

  const spokes = angles
    .map((a) => `<line x1="${cx}" y1="${cy}" x2="${(cx + rMax * Math.cos(a)).toFixed(1)}" y2="${(cy + rMax * Math.sin(a)).toFixed(1)}" stroke="#cbd5e1" stroke-width="1"/>`)
    .join('');

  const labels = order
    .map(([, en, zh], i) => {
      const a = angles[i];
      let lx = cx + (rMax + 28) * Math.cos(a);
      let ly = cy + (rMax + 22) * Math.sin(a);
      let anchor = 'middle';
      if (Math.cos(a) > 0.25) {
        anchor = 'start';
        lx -= 8;
      } else if (Math.cos(a) < -0.25) {
        anchor = 'end';
        lx += 8;
      }
      if (i === 0) ly -= 4;
      const pct = Math.round(ratios[i] * 100);
      return (
        `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}" font-size="10.5" font-weight="700" fill="#1e293b">${escapeHtmlStr(en)} (${pct}%)</text>` +
        `<text x="${lx.toFixed(1)}" y="${(ly + 12.5).toFixed(1)}" text-anchor="${anchor}" font-size="9.5" fill="#64748b">${escapeHtmlStr(zh)}</text>`
      );
    })
    .join('');

  const coords = angles.map((a, i) => [cx + rMax * ratios[i] * Math.cos(a), cy + rMax * ratios[i] * Math.sin(a)]);
  const valPts = coords.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const dots = coords.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="#0284c7" stroke="#ffffff" stroke-width="1.5"/>`).join('');

  return `<svg viewBox="0 0 350 295" width="320" height="270" role="img" style="display:block;margin:0 auto;overflow:visible;">${rings}${spokes}<polygon points="${valPts}" fill="rgba(2,132,199,0.22)" stroke="#0284c7" stroke-width="2.2"/>${dots}${labels}</svg>`;
}

function buildReportHtml(report) {
  const m = report.metrics || {};
  const ctx = report.plant_context || {};
  const econ = report.economics || {};
  const cur = escapeHtmlStr(econ.currency || 'CA$');
  const recipeLbl = ctx.recipe_label_en || ctx.recipe_id || 'Generic Infant Formula (48% TS)';
  const towerLbl = ctx.tower_label_en || ctx.tower_template_id || '1.5 t/h Mid-Scale MSD (Baseline)';
  const radarSvg = buildRadarSvg(report.dimensions || {});
  const mistakeCost = Number(econ.total_mistake_cost_cny || 0);
  const costColor = mistakeCost > 0 ? '#b91c1c' : '#15803d';

  const dimRows = Object.values(report.dimensions || {})
    .map(
      (d) =>
        `<tr><td><strong>${escapeHtmlStr(d.label_en)}</strong><br><small>${escapeHtmlStr(d.label_zh)}</small></td>` +
        `<td style="text-align:right;font-family:monospace"><strong>${d.score} / ${d.max}</strong></td>` +
        `<td>${escapeHtmlStr(d.detail_en)}<br><small style="color:#64748b">${escapeHtmlStr(d.detail_zh)}</small></td></tr>`
    )
    .join('');
  const recoItems = (report.recommendations || [])
    .map((r) => `<li>${escapeHtmlStr(r.en)}<br><small style="color:#64748b">${escapeHtmlStr(r.zh)}</small></li>`)
    .join('');
  const evRows = (report.action_timeline || [])
    .slice(-80)
    .map(
      (ev) =>
        `<tr><td style="font-family:monospace">${ev.sim_time_s}s</td><td style="font-family:monospace">${escapeHtmlStr(ev.code)}</td><td>${escapeHtmlStr(ev.message_en)}</td></tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>GMP Training Record ${escapeHtmlStr(report.report_id)} — TRAINING ONLY</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Noto Sans SC', sans-serif; color: #0f172a; max-width: 1020px; margin: 24px auto; padding: 0 20px; line-height: 1.5; }
  .gmp-bar { display: flex; justify-content: space-between; background: #0f172a; color: #f8fafc; padding: 10px 16px; border-radius: 6px; font-size: 12px; margin-bottom: 12px; }
  .banner { background: #fef3c7; border: 1px solid #f59e0b; padding: 8px 14px; border-radius: 6px; font-weight: 600; font-size: 12px; margin-bottom: 16px; }
  .hero { display: flex; justify-content: space-between; align-items: center; background: #f8fafc; border: 1px solid #cbd5e1; padding: 16px 20px; border-radius: 8px; }
  .score { font-size: 34px; font-weight: 800; color: #0284c7; font-family: monospace; }
  .split { display: grid; grid-template-columns: 330px 1fr; gap: 18px; align-items: center; margin: 12px 0; }
  .radar-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px; text-align: center; }
  .econ-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 12px 0; }
  .econ-card { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px 12px; }
  table { width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 12.5px; }
  th, td { border: 1px solid #cbd5e1; padding: 7px 9px; text-align: left; vertical-align: top; }
  th { background: #f1f5f9; }
  h2 { margin-top: 22px; border-left: 4px solid #0284c7; padding-left: 10px; font-size: 15.5px; }
  .signoff { margin-top: 26px; padding-top: 14px; border-top: 2px solid #cbd5e1; page-break-inside: avoid; }
  .signoff-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-top: 10px; }
  .sig-box { border: 1px solid #cbd5e1; border-radius: 6px; padding: 12px; background: #f8fafc; }
  .sig-line { border-bottom: 1px solid #64748b; margin: 22px 0 6px 0; }
  @media print { body { margin: 0; max-width: 100%; } .split, .econ-grid, .signoff { break-inside: avoid; } }
</style>
</head>
<body>
  <div class="gmp-bar"><strong style="color:#38bdf8">GMP / ISO TRAINING RECORD · TRAINING ONLY — Operator Competency Record</strong><span>${escapeHtmlStr(report.report_id)} · ${escapeHtmlStr(report.generated_at)}</span></div>
  <div class="banner">TRAINING ONLY — Generic Full-Plant MSD Spray Dryer V0.3 Pitch Edition Operator Competency Report</div>
  <div class="hero">
    <div>
      <h1 style="margin:0 0 6px 0;font-size:20px">${escapeHtmlStr(report.scenario_title_en)} / ${escapeHtmlStr(report.scenario_title_zh)}</h1>
      <div style="font-size:12.5px;color:#334155"><strong>Operator:</strong> ${escapeHtmlStr(report.operator_name)} &nbsp;|&nbsp; <strong>Recipe:</strong> ${escapeHtmlStr(recipeLbl)} &nbsp;|&nbsp; <strong>Tower:</strong> ${escapeHtmlStr(towerLbl)}</div>
    </div>
    <div style="text-align:right">
      <div class="score">${report.total_score} / ${report.max_score}</div>
      <div style="font-size:13.5px;font-weight:700;color:#15803d">Grade ${escapeHtmlStr(report.grade)} · ${escapeHtmlStr(report.grade_label_en)}</div>
    </div>
  </div>

  <h2>1. Competency Score Breakdown</h2>
  <div class="split">
    <div class="radar-card"><div style="font-size:11.5px;font-weight:700;color:#334155;margin-bottom:4px">5-DIMENSION COMPETENCY RADAR</div>${radarSvg}</div>
    <table><thead><tr><th>Dimension</th><th>Score</th><th>Assessment Detail</th></tr></thead><tbody>${dimRows}</tbody></table>
  </div>

  <h2>2. Economic Impact Summary (TRAINING ONLY)</h2>
  <div class="econ-grid">
    <div class="econ-card"><div style="font-size:10.5px;color:#64748b">ON-SPEC POWDER</div><div style="font-size:16px;font-weight:700;color:#15803d">${econ.on_spec_powder_kg ?? 0} kg</div><small>${cur}${Number(econ.on_spec_value_cny || 0).toFixed(2)}</small></div>
    <div class="econ-card"><div style="font-size:10.5px;color:#64748b">OFF-SPEC REWORK</div><div style="font-size:16px;font-weight:700;color:#b45309">${econ.off_spec_rework_kg ?? 0} kg</div><small>Loss: ${cur}${Number(econ.rework_loss_cny || 0).toFixed(2)}</small></div>
    <div class="econ-card"><div style="font-size:10.5px;color:#64748b">ENERGY COST</div><div style="font-size:16px;font-weight:700;color:#0369a1">${cur}${Number(econ.energy_cost_cny || 0).toFixed(2)}</div><small>Steam + Power</small></div>
    <div class="econ-card"><div style="font-size:10.5px;color:#64748b">MISTAKE / DOWNTIME</div><div style="font-size:16px;font-weight:700;color:${costColor}">${cur}${mistakeCost.toFixed(2)}</div><small>Trips: ${econ.trip_events ?? 0} · Wet: ${econ.wall_wet_events ?? 0}</small></div>
  </div>

  <h2>3. Key Metrics</h2>
  <p>Duration: <strong>${m.exam_duration_s}s</strong> | Reaction: <strong>${m.reaction_time_s ?? 'N/A'}s</strong> | Recovery: <strong>${m.recovery_time_s ?? 'Unrecovered'}s</strong> | Recovered: <strong>${m.recovered ? 'YES' : 'NO'}</strong> | Diagnosis: <strong>${escapeHtmlStr(m.submitted_diagnosis || 'None')}</strong></p>

  <h2>4. Coaching Recommendations</h2>
  <ul>${recoItems}</ul>

  <h2>5. Operator &amp; Alarm Timeline</h2>
  <table><thead><tr><th>Time</th><th>Code</th><th>Event</th></tr></thead><tbody>${evRows}</tbody></table>

  <div class="signoff">
    <strong>GMP / ISO Training Record Sign-Off / 培训考核归档签字确认</strong>
    <div class="signoff-grid">
      <div class="sig-box"><div style="font-size:11.5px;font-weight:700">Trainee Signature / 学员签字</div><div class="sig-line"></div><small>${escapeHtmlStr(report.operator_name)} · Date: ____-__-__</small></div>
      <div class="sig-box"><div style="font-size:11.5px;font-weight:700">Instructor Signature / 教官签字</div><div class="sig-line"></div><small>Instructor · Date: ____-__-__</small></div>
      <div class="sig-box"><div style="font-size:11.5px;font-weight:700">QA / Training Dept Verification</div><div class="sig-line"></div><small>Reviewer · Date: ____-__-__</small></div>
    </div>
  </div>
</body>
</html>`;
}

// ---------------------------------------------------------------------------
// V0.4 Client-Side Historical DCS Auto-Calibration Engine & YAML Exporter
// ---------------------------------------------------------------------------

function makeSeededRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeGaussRng(seed) {
  const u = makeSeededRng(seed);
  return (sigma) => {
    const u1 = Math.max(1e-9, u());
    const u2 = u();
    return sigma * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  };
}

function getBaselineCalibParams(profile) {
  const em = profile.empirical_model;
  return {
    k_nozzle: Number(profile.nozzle_configs['6x_std'].k_nozzle),
    chamber_ua_loss_kw_k: Number(em.chamber_ua_loss_kw_k),
    stage1_x_ref_pct: Number(em.stage1_chamber_moisture.x_ref_pct),
    stage1_k_texh: Number(em.stage1_chamber_moisture.k_texh),
    stage2_dx_nom_pct: Number(em.stage2_sfb.dx_nom_pct),
    vfb_z3_cooling_ntu: Number(em.stage3_vfb.zone3_cooling.cooling_ntu_nom),
  };
}

function predictSteadyStateRow(row, profile, params, capScale = 1.0) {
  const consts = profile.physical_constants;
  const em = profile.empirical_model;
  const hppCfg = em.hpp_atomization;
  const st1 = em.stage1_chamber_moisture;
  const st2 = em.stage2_sfb;
  const st3 = em.stage3_vfb;

  const scale = Math.max(0.1, Number(capScale));
  const qFeed = Math.max(100, Number(row.feed_flow_kgh) / scale);
  const feedTs = clip(Number(row.feed_ts_pct), 25, 60);
  const feedTemp = Number(row.feed_temp_c ?? 65);
  const nActive = Math.max(1, Math.round(Number(row.active_nozzles ?? 6)));
  const mainAirTemp = Number(row.main_air_temp_c);
  const mainAirFlow = Math.max(5000, Number(row.main_air_flow_kgh) / scale);
  const sfbAirTemp = Number(row.sfb_air_temp_c ?? 95);
  const sfbAirFlow = Math.max(500, Number(row.sfb_air_flow_kgh ?? 5500 * scale) / scale);
  const vfbFlow = Math.max(2000, Number(row.vfb_air_flow_total_kgh ?? 11000 * scale) / scale);
  const vfbZ1Temp = Number(row.vfb_z1_temp_c ?? 80);
  const vfbZ2Temp = Number(row.vfb_z2_temp_c ?? 60);
  const vfbZ3Temp = Number(row.vfb_z3_temp_c ?? 22);

  const tAmb = Number(profile.ambient.temp_c);
  const rhAmb = Number(profile.ambient.rh_pct);
  const yAmb = humidityRatioFromTRh(tAmb, rhAmb, consts.p_atm_kpa);

  const fVisc = Math.max(0.5, 1 + hppCfg.viscosity_ts_slope * (feedTs - hppCfg.ts_ref_pct));
  const pHpp = Number(params.k_nozzle) * (qFeed / nActive) ** 2 * fVisc;
  const smd = hppCfg.smd_ref_um * (hppCfg.p_ref_bar / Math.max(pHpp, 40)) ** hppCfg.smd_pressure_exp * fVisc ** hppCfg.smd_visc_exp;

  const mS = qFeed * (feedTs / 100);
  const mWIn = qFeed - mS;
  const hFeedIn = (mS * consts.cp_dry_solids_kj_kgk + mWIn * consts.cp_liquid_water_kj_kgk) * feedTemp;
  const mAirExh = mainAirFlow + sfbAirFlow;
  const hMainIn = mainAirFlow * moistAirEnthalpy(mainAirTemp, yAmb, consts);
  const hSfbIn = sfbAirFlow * moistAirEnthalpy(sfbAirTemp, yAmb, consts);
  const uaKjh = Number(params.chamber_ua_loss_kw_k) * 3600;

  let tExh = 85;
  let rhExh = st1.rh_exh_ref_pct;
  let xCh = Number(params.stage1_x_ref_pct);
  let xSfb = 4.6;
  let tPSfb = 65;

  const sfbTempF = Math.max(0.4, 1 + st2.k_temp * (sfbAirTemp - st2.t_ref_c));
  const sfbFlowF = (sfbAirFlow / st2.flow_ref_kgh) ** st2.flow_exp;
  const sfbLoadF = (st2.solids_ref_kgh / Math.max(mS, 400)) ** st2.load_exp;
  const sfbMult = Number(params.stage2_dx_nom_pct) * sfbTempF * sfbFlowF * sfbLoadF;

  for (let i = 0; i < 18; i++) {
    xCh = clip(
      Number(params.stage1_x_ref_pct) +
        Number(params.stage1_k_texh) * (tExh - st1.t_exh_ref_c) +
        st1.k_rh * (rhExh - st1.rh_exh_ref_pct) +
        st1.k_smd * (smd - hppCfg.smd_ref_um) +
        st1.k_ts * (feedTs - hppCfg.ts_ref_pct),
      st1.min_pct,
      st1.max_pct
    );
    const driveSfb = Math.max(0, (xCh - st2.x_eq_pct) / (8.0 - st2.x_eq_pct));
    const wetDamp = Math.max(st2.wet_bed_damp_min, 1 - st2.wet_bed_damp_slope * Math.max(0, xCh - st2.wet_bed_threshold_pct));
    xSfb = Math.max(st2.x_eq_pct, xCh - sfbMult * driveSfb ** st2.drive_exp * wetDamp);
    tPSfb = st2.bed_temp_coeff_texh * tExh + st2.bed_temp_coeff_tsfb * sfbAirTemp + st2.bed_temp_offset_c;

    const wSfb = wetToDryBasis(xSfb);
    const mEvap12 = Math.max(0, mWIn - mS * wSfb);
    const yExh = (mAirExh * yAmb + mEvap12) / mAirExh;
    const hPSfb = (mS * consts.cp_dry_solids_kj_kgk + mS * wSfb * consts.cp_liquid_water_kj_kgk) * tPSfb;
    const qLossKjh = uaKjh * (0.5 * (mainAirTemp + tExh) - tAmb);
    const hAvail = hMainIn + hSfbIn + hFeedIn - hPSfb - qLossKjh;
    const tNew = (hAvail / mAirExh - yExh * consts.h_fg0_kj_kg) / (consts.cp_dry_air_kj_kgk + yExh * consts.cp_water_vapor_kj_kgk);
    const tClamped = clip(tNew, tAmb, mainAirTemp);
    const diff = Math.abs(tClamped - tExh);
    tExh = 0.78 * tClamped + 0.22 * tExh;
    rhExh = rhFromTY(tExh, yExh, consts.p_atm_kpa);
    if (diff < 1e-6) break;
  }

  const ratios = profile.nominal_setpoints.vfb_zone_flow_ratios;
  const mV1 = vfbFlow * ratios.zone1_drying;
  const mV2 = vfbFlow * ratios.zone2_drying;
  const mV3 = vfbFlow * ratios.zone3_cooling;
  const { zone1: z1, zone2: z2, zone3_cooling: z3 } = st3;

  const d1 = Math.max(0, (xSfb - z1.x_eq_pct) / (z1.x_in_ref_pct - z1.x_eq_pct));
  const dx1 = z1.dx_nom_pct * d1 ** z1.drive_exp * Math.max(0.3, 1 + z1.k_temp * (vfbZ1Temp - z1.t_ref_c)) * (Math.max(100, mV1) / z1.flow_ref_kgh) ** z1.flow_exp * sfbLoadF;
  const xV1 = Math.max(z1.x_eq_pct, xSfb - dx1);

  const d2 = Math.max(0, (xV1 - z2.x_eq_pct) / (z2.x_in_ref_pct - z2.x_eq_pct));
  const dx2 = z2.dx_nom_pct * d2 ** z2.drive_exp * Math.max(0.3, 1 + z2.k_temp * (vfbZ2Temp - z2.t_ref_c)) * (Math.max(100, mV2) / z2.flow_ref_kgh) ** z2.flow_exp * sfbLoadF;
  const xV2 = Math.max(z2.x_eq_pct, xV1 - dx2);

  const d3 = Math.max(0, (xV2 - z3.x_eq_pct) / (z3.x_in_ref_pct - z3.x_eq_pct));
  const dx3 = z3.dx_nom_pct * d3 * (Math.max(100, mV3) / z3.flow_ref_kgh) ** z3.flow_exp;
  const xFinal = Math.max(1.5, xV2 - dx3);

  const tPV1 = tPSfb + 0.35 * (vfbZ1Temp - tPSfb) * Math.min(1.3, (Math.max(100, mV1) / z1.flow_ref_kgh) ** z1.flow_exp) - 3.0 * dx1;
  const tPV2 = tPV1 + 0.4 * (vfbZ2Temp - tPV1) * Math.min(1.3, (Math.max(100, mV2) / z2.flow_ref_kgh) ** z2.flow_exp) - 2.5 * dx2;
  const epsCool = 1 - Math.exp(-Number(params.vfb_z3_cooling_ntu) * (Math.max(100, mV3) / z3.flow_ref_kgh) * (st2.solids_ref_kgh / Math.max(mS, 400)) ** z3.solids_load_exp);
  const tPOut = tPV2 - epsCool * (tPV2 - vfbZ3Temp);
  return [pHpp, tExh, xFinal, tPOut];
}

function generateSampleRowsJs(sampleId, profile) {
  const meta = CALIB_SAMPLE_DATASETS[sampleId];
  if (!meta) throw new Error(`Unknown sample_id '${sampleId}'`);
  const gauss = makeGaussRng(meta.seed);
  const scale = meta.capacity_scale;
  const baseTs = meta.recipe_id === 'infant_formula' ? 48.0 : 46.0;
  const baseMainT = meta.recipe_id === 'infant_formula' ? 190.0 : 198.0;
  const rows = [];

  for (let m = 0; m < meta.rows; m++) {
    const qNorm = 3000 + 280 * Math.sin((2 * Math.PI * m) / 95) + 120 * Math.cos((2 * Math.PI * m) / 43);
    const ts = baseTs + 1.5 * Math.sin((2 * Math.PI * m) / 130 + 0.6);
    const fTemp = 65 + 1.2 * Math.sin((2 * Math.PI * m) / 70);
    const nNoz = qNorm > 3220 ? 7 : qNorm < 2760 ? 5 : 6;
    const mainT = baseMainT + 6.5 * Math.sin((2 * Math.PI * m) / 80 + 1.1) + 2.5 * Math.cos((2 * Math.PI * m) / 35);
    const mainFlowNorm = 36500 + 1800 * Math.sin((2 * Math.PI * m) / 110);
    const sfbT = 95 + 5.5 * Math.sin((2 * Math.PI * m) / 65);
    const sfbFlowNorm = 5500 + 450 * Math.cos((2 * Math.PI * m) / 88);
    const vfbFlowNorm = 11000 + 1200 * Math.sin((2 * Math.PI * m) / 75 + 0.4);
    const vfbZ1T = 80 + 3 * Math.sin((2 * Math.PI * m) / 90);
    const vfbZ2T = 60 + 2.5 * Math.cos((2 * Math.PI * m) / 85);
    const vfbZ3T = 22 + 2 * Math.sin((2 * Math.PI * m) / 60);

    const row = {
      minute: m,
      feed_flow_kgh: roundN(qNorm * scale, 1),
      feed_ts_pct: roundN(ts, 2),
      feed_temp_c: roundN(fTemp, 2),
      active_nozzles: nNoz,
      main_air_temp_c: roundN(mainT, 2),
      main_air_flow_kgh: roundN(mainFlowNorm * scale, 1),
      sfb_air_temp_c: roundN(sfbT, 2),
      sfb_air_flow_kgh: roundN(sfbFlowNorm * scale, 1),
      vfb_air_flow_total_kgh: roundN(vfbFlowNorm * scale, 1),
      vfb_z1_temp_c: roundN(vfbZ1T, 2),
      vfb_z2_temp_c: roundN(vfbZ2T, 2),
      vfb_z3_temp_c: roundN(vfbZ3T, 2),
    };
    const [pTrue, exhTrue, xTrue, toutTrue] = predictSteadyStateRow(row, profile, meta.true_params, scale);
    row.hpp_pressure_bar = roundN(pTrue + gauss(0.55), 2);
    row.exhaust_temp_c = roundN(exhTrue + gauss(0.16), 2);
    if (m % 10 === 5) {
      row.qc_powder_moisture_pct = roundN(xTrue + gauss(0.035), 3);
      row.qc_powder_outlet_temp_c = roundN(toutTrue + gauss(0.16), 2);
    } else {
      row.qc_powder_moisture_pct = null;
      row.qc_powder_outlet_temp_c = null;
    }
    rows.push(row);
  }
  return rows;
}

function buildSampleCsvJs(sampleId, profile) {
  const rows = generateSampleRowsJs(sampleId, profile);
  const lines = [CALIB_CSV_COLUMNS.join(',')];
  for (const r of rows) {
    lines.push(CALIB_CSV_COLUMNS.map((c) => (r[c] == null ? '' : String(r[c]))).join(','));
  }
  return `${lines.join('\n')}\n`;
}

function parseDcsCsvJs(csvText) {
  const text = String(csvText || '').trim();
  if (!text) throw new Error('CSV text is empty.');
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) throw new Error('CSV must include header and data rows.');
  const headers = lines[0].split(',').map((h) => h.trim());
  const req = ['feed_flow_kgh', 'feed_ts_pct', 'main_air_temp_c', 'main_air_flow_kgh', 'hpp_pressure_bar', 'exhaust_temp_c'];
  const missing = req.filter((c) => !headers.includes(c));
  if (missing.length) throw new Error(`Missing required DCS CSV columns: ${missing.join(', ')}`);

  const optNum = (v) => {
    if (v == null) return null;
    const s = String(v).trim();
    if (!s || ['nan', 'null', 'none', '-'].includes(s.toLowerCase())) return null;
    const n = Number(s);
    if (Number.isNaN(n)) throw new Error(`Non-numeric CSV value '${s}'`);
    return n;
  };

  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const vals = lines[i].split(',');
    const rec = {};
    headers.forEach((h, idx) => { rec[h] = vals[idx] ?? ''; });
    const q = optNum(rec.feed_flow_kgh);
    const ts = optNum(rec.feed_ts_pct);
    const mt = optNum(rec.main_air_temp_c);
    const mf = optNum(rec.main_air_flow_kgh);
    const hp = optNum(rec.hpp_pressure_bar);
    const et = optNum(rec.exhaust_temp_c);
    if ([q, ts, mt, mf, hp, et].some((x) => x == null)) continue;
    const minV = optNum(rec.minute);
    rows.push({
      minute: minV != null ? Math.round(minV) : i - 1,
      feed_flow_kgh: q,
      feed_ts_pct: ts,
      feed_temp_c: optNum(rec.feed_temp_c) ?? 65,
      active_nozzles: Math.round(optNum(rec.active_nozzles) ?? 6),
      main_air_temp_c: mt,
      main_air_flow_kgh: mf,
      sfb_air_temp_c: optNum(rec.sfb_air_temp_c) ?? 95,
      sfb_air_flow_kgh: optNum(rec.sfb_air_flow_kgh) ?? mf * (5500 / 36500),
      vfb_air_flow_total_kgh: optNum(rec.vfb_air_flow_total_kgh) ?? mf * (11000 / 36500),
      vfb_z1_temp_c: optNum(rec.vfb_z1_temp_c) ?? 80,
      vfb_z2_temp_c: optNum(rec.vfb_z2_temp_c) ?? 60,
      vfb_z3_temp_c: optNum(rec.vfb_z3_temp_c) ?? 22,
      hpp_pressure_bar: hp,
      exhaust_temp_c: et,
      qc_powder_moisture_pct: optNum(rec.qc_powder_moisture_pct),
      qc_powder_outlet_temp_c: optNum(rec.qc_powder_outlet_temp_c),
    });
  }
  if (rows.length < 5) throw new Error(`CSV must contain at least 5 valid DCS rows (found ${rows.length}).`);
  return rows;
}

function goldenSectionMin(fn, lo, hi, iters = 22) {
  const gr = (Math.sqrt(5) - 1) / 2;
  let a = lo;
  let b = hi;
  let c = b - gr * (b - a);
  let d = a + gr * (b - a);
  let fc = fn(c);
  let fd = fn(d);
  for (let i = 0; i < iters; i++) {
    if (fc < fd) {
      b = d;
      d = c;
      fd = fc;
      c = b - gr * (b - a);
      fc = fn(c);
    } else {
      a = c;
      c = d;
      fc = fd;
      d = a + gr * (b - a);
      fd = fn(d);
    }
  }
  return 0.5 * (a + b);
}

function calcRmse(actual, pred) {
  if (!actual.length) return 0;
  let s = 0;
  for (let i = 0; i < actual.length; i++) s += (actual[i] - pred[i]) ** 2;
  return Math.sqrt(s / actual.length);
}

function calcR2(actual, pred) {
  if (actual.length < 2) return 1;
  const mean = actual.reduce((a, b) => a + b, 0) / actual.length;
  let ssTot = 0;
  let ssRes = 0;
  for (let i = 0; i < actual.length; i++) {
    ssTot += (actual[i] - mean) ** 2;
    ssRes += (actual[i] - pred[i]) ** 2;
  }
  if (ssTot <= 1e-12) return ssRes <= 1e-12 ? 1 : 0;
  return clip(1 - ssRes / ssTot, -1, 1);
}

function toSimpleYaml(obj, indent = 0) {
  const pad = '  '.repeat(indent);
  if (obj === null || obj === undefined) return 'null';
  if (typeof obj === 'boolean' || typeof obj === 'number') return String(obj);
  if (typeof obj === 'string') return JSON.stringify(obj);
  if (Array.isArray(obj)) {
    if (!obj.length) return '[]';
    if (obj.every((v) => typeof v !== 'object' || v === null)) return `[${obj.map((v) => toSimpleYaml(v, 0)).join(', ')}]`;
    return obj.map((v) => `${pad}- ${typeof v === 'object' ? `\n${toSimpleYaml(v, indent + 1)}` : toSimpleYaml(v, 0)}`).join('\n');
  }
  return Object.entries(obj)
    .map(([k, v]) => {
      if (v && typeof v === 'object' && (!Array.isArray(v) || v.some((x) => x && typeof x === 'object'))) {
        return `${pad}${k}:\n${toSimpleYaml(v, indent + 1)}`;
      }
      return `${pad}${k}: ${toSimpleYaml(v, 0)}`;
    })
    .join('\n');
}

function generateCalibratedYamlJs(profile, fittedParams, datasetName) {
  const cal = deepClone(profile);
  const slug = String(datasetName || 'plant').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 36) || 'plant';
  cal.profile_meta.profile_id = `calibrated_${slug}`;
  cal.profile_meta.calibrated_from = datasetName;
  cal.profile_meta.version = '0.4.0';
  const baseK = Number(cal.nozzle_configs['6x_std'].k_nozzle);
  const ratio = Number(fittedParams.k_nozzle) / Math.max(1e-9, baseK);
  for (const spec of Object.values(cal.nozzle_configs)) {
    if (spec && typeof spec.k_nozzle === 'number') spec.k_nozzle = roundN(spec.k_nozzle * ratio, 6);
  }
  cal.empirical_model.chamber_ua_loss_kw_k = roundN(fittedParams.chamber_ua_loss_kw_k, 5);
  cal.empirical_model.stage1_chamber_moisture.x_ref_pct = roundN(fittedParams.stage1_x_ref_pct, 4);
  cal.empirical_model.stage1_chamber_moisture.k_texh = roundN(fittedParams.stage1_k_texh, 4);
  cal.empirical_model.stage2_sfb.dx_nom_pct = roundN(fittedParams.stage2_dx_nom_pct, 4);
  cal.empirical_model.stage3_vfb.zone3_cooling.cooling_ntu_nom = roundN(fittedParams.vfb_z3_cooling_ntu, 4);
  return `# Auto-Calibrated Factory Profile — ${datasetName}\n# TRAINING ONLY / Stage-2 Automation Bridge Calibration Export\n${toSimpleYaml(cal)}\n`;
}

function runCalibrationJs(profile, { sample_id = null, csv_text = null, dataset_name = null } = {}) {
  let rows;
  let dsName;
  let capScale;
  if (csv_text && String(csv_text).trim()) {
    rows = parseDcsCsvJs(csv_text);
    dsName = (dataset_name || 'Custom Uploaded Plant DCS+QC CSV').trim();
    const flows = rows.map((r) => Number(r.feed_flow_kgh)).sort((a, b) => a - b);
    const ratio = flows[Math.floor(flows.length / 2)] / 3000;
    capScale = ratio >= 0.65 && ratio <= 1.35 ? 1.0 : roundN(ratio, 3);
  } else {
    const sid = sample_id || 'ontario_1500_if';
    rows = generateSampleRowsJs(sid, profile);
    dsName = dataset_name || CALIB_SAMPLE_DATASETS[sid].name_en;
    capScale = CALIB_SAMPLE_DATASETS[sid].capacity_scale;
  }

  const baseline = getBaselineCalibParams(profile);
  const fitted = { ...baseline };
  const hppCfg = profile.empirical_model.hpp_atomization;

  const beforeP = [];
  const beforeExh = [];
  const beforeAllX = [];
  const beforeQcX = [];
  const beforeQcTout = [];
  const measP = [];
  const measExh = [];
  const qcRowsX = [];
  const qcRowsTout = [];
  const qcMinutes = [];
  const measQcX = [];
  const measQcTout = [];

  for (const r of rows) {
    const [p0, e0, x0, t0] = predictSteadyStateRow(r, profile, baseline, capScale);
    beforeP.push(p0);
    beforeExh.push(e0);
    beforeAllX.push(x0);
    measP.push(Number(r.hpp_pressure_bar));
    measExh.push(Number(r.exhaust_temp_c));
    if (r.qc_powder_moisture_pct != null) {
      qcRowsX.push(r);
      qcMinutes.push(Number(r.minute));
      measQcX.push(Number(r.qc_powder_moisture_pct));
      beforeQcX.push(x0);
    }
    if (r.qc_powder_outlet_temp_c != null) {
      qcRowsTout.push(r);
      measQcTout.push(Number(r.qc_powder_outlet_temp_c));
      beforeQcTout.push(t0);
    }
  }

  // Step 1: Closed-form OLS for k_nozzle
  let num = 0;
  let den = 0;
  for (const r of rows) {
    const qNorm = Number(r.feed_flow_kgh) / capScale;
    const nNoz = Math.max(1, Math.round(Number(r.active_nozzles ?? 6)));
    const fVisc = Math.max(0.5, 1 + hppCfg.viscosity_ts_slope * (Number(r.feed_ts_pct) - hppCfg.ts_ref_pct));
    const xi = (qNorm / nNoz) ** 2 * fVisc;
    num += xi * Number(r.hpp_pressure_bar);
    den += xi * xi;
  }
  if (den > 1e-9) fitted.k_nozzle = clip(num / den, 0.00035, 0.0014);

  // Step 2: Golden-Section for chamber_ua_loss_kw_k
  const stride = Math.max(1, Math.floor(rows.length / 60));
  const uaRows = rows.filter((_, i) => i % stride === 0);
  const uaLoss = (ua) => {
    const c = { ...fitted, chamber_ua_loss_kw_k: ua };
    let e = 0;
    for (const r of uaRows) {
      const [, tPred] = predictSteadyStateRow(r, profile, c, capScale);
      const d = tPred - Number(r.exhaust_temp_c);
      e += d * d;
    }
    return e / uaRows.length;
  };
  fitted.chamber_ua_loss_kw_k = goldenSectionMin(uaLoss, 0.2, 3.0, 22);

  // Step 3: 3D Nelder-Mead Simplex for 3-stage moisture kinetics
  if (qcRowsX.length) {
    const moistLossVec = (v) => {
      const xr = clip(v[0], 5.5, 11.5);
      const kt = clip(v[1], -0.5, -0.08);
      const dx = clip(v[2], 1.8, 5.2);
      const c = { ...fitted, stage1_x_ref_pct: xr, stage1_k_texh: kt, stage2_dx_nom_pct: dx };
      let e = 0;
      for (const r of qcRowsX) {
        const [, , xPred] = predictSteadyStateRow(r, profile, c, capScale);
        const d = xPred - Number(r.qc_powder_moisture_pct);
        e += d * d;
      }
      const mse = e / qcRowsX.length;
      const pen =
        ((v[0] - xr) ** 2 + (v[1] - kt) ** 2 + (v[2] - dx) ** 2) * 10 +
        5e-5 * (xr - baseline.stage1_x_ref_pct) ** 2 +
        5e-5 * (dx - baseline.stage2_dx_nom_pct) ** 2 +
        5e-5 * (kt - baseline.stage1_k_texh) ** 2;
      return mse + pen;
    };
    const x0 = [fitted.stage1_x_ref_pct, fitted.stage1_k_texh, fitted.stage2_dx_nom_pct];
    let simplex = [
      [...x0],
      [x0[0] + 0.6, x0[1], x0[2]],
      [x0[0], x0[1] - 0.05, x0[2]],
      [x0[0], x0[1], x0[2] + 0.35],
    ];
    let fvals = simplex.map(moistLossVec);
    for (let it = 0; it < 70; it++) {
      const ord = [0, 1, 2, 3].sort((a, b) => fvals[a] - fvals[b]);
      simplex = ord.map((i) => simplex[i]);
      fvals = ord.map((i) => fvals[i]);
      if (fvals[3] - fvals[0] < 1e-9) break;
      const cen = [0, 1, 2].map((j) => (simplex[0][j] + simplex[1][j] + simplex[2][j]) / 3);
      const xrPt = [0, 1, 2].map((j) => cen[j] + (cen[j] - simplex[3][j]));
      const fr = moistLossVec(xrPt);
      if (fvals[0] <= fr && fr < fvals[2]) {
        simplex[3] = xrPt;
        fvals[3] = fr;
      } else if (fr < fvals[0]) {
        const xePt = [0, 1, 2].map((j) => cen[j] + 2 * (xrPt[j] - cen[j]));
        const fe = moistLossVec(xePt);
        if (fe < fr) {
          simplex[3] = xePt;
          fvals[3] = fe;
        } else {
          simplex[3] = xrPt;
          fvals[3] = fr;
        }
      } else {
        const xcPt = [0, 1, 2].map((j) => cen[j] + 0.5 * (simplex[3][j] - cen[j]));
        const fc = moistLossVec(xcPt);
        if (fc < fvals[3]) {
          simplex[3] = xcPt;
          fvals[3] = fc;
        } else {
          for (let i = 1; i < 4; i++) {
            simplex[i] = [0, 1, 2].map((j) => simplex[0][j] + 0.5 * (simplex[i][j] - simplex[0][j]));
            fvals[i] = moistLossVec(simplex[i]);
          }
        }
      }
    }
    fitted.stage1_x_ref_pct = clip(simplex[0][0], 5.5, 11.5);
    fitted.stage1_k_texh = clip(simplex[0][1], -0.5, -0.08);
    fitted.stage2_dx_nom_pct = clip(simplex[0][2], 1.8, 5.2);
    fitted.chamber_ua_loss_kw_k = goldenSectionMin(uaLoss, 0.2, 3.0, 16);
  }

  // Step 4: Golden-Section for VFB Zone-D Cooling NTU
  if (qcRowsTout.length) {
    const ntuLoss = (ntu) => {
      const c = { ...fitted, vfb_z3_cooling_ntu: ntu };
      let e = 0;
      for (const r of qcRowsTout) {
        const [, , , tPred] = predictSteadyStateRow(r, profile, c, capScale);
        const d = tPred - Number(r.qc_powder_outlet_temp_c);
        e += d * d;
      }
      return e / qcRowsTout.length;
    };
    fitted.vfb_z3_cooling_ntu = goldenSectionMin(ntuLoss, 0.45, 2.8, 22);
  }

  const fittedRounded = {
    k_nozzle: roundN(fitted.k_nozzle, 6),
    chamber_ua_loss_kw_k: roundN(fitted.chamber_ua_loss_kw_k, 4),
    stage1_x_ref_pct: roundN(fitted.stage1_x_ref_pct, 3),
    stage1_k_texh: roundN(fitted.stage1_k_texh, 4),
    stage2_dx_nom_pct: roundN(fitted.stage2_dx_nom_pct, 3),
    vfb_z3_cooling_ntu: roundN(fitted.vfb_z3_cooling_ntu, 3),
  };

  const afterP = [];
  const afterExh = [];
  const afterAllX = [];
  const afterQcX = [];
  const afterQcTout = [];
  const minutes = [];
  for (const r of rows) {
    minutes.push(Number(r.minute));
    const [p1, e1, x1, t1] = predictSteadyStateRow(r, profile, fittedRounded, capScale);
    afterP.push(p1);
    afterExh.push(e1);
    afterAllX.push(x1);
    if (r.qc_powder_moisture_pct != null) afterQcX.push(x1);
    if (r.qc_powder_outlet_temp_c != null) afterQcTout.push(t1);
  }

  const parameters = CALIB_PARAM_META.map(([key, en, zh, unit, digs]) => ({
    key,
    label_en: en,
    label_zh: zh,
    before: roundN(baseline[key], digs),
    after: roundN(fittedRounded[key], digs),
    unit,
  }));

  return {
    dataset_name: dsName,
    rows_parsed: rows.length,
    qc_points_used: qcRowsX.length,
    training_only: true,
    metrics: {
      exhaust_temp_rmse_before_c: roundN(calcRmse(measExh, beforeExh), 3),
      exhaust_temp_rmse_after_c: roundN(calcRmse(measExh, afterExh), 3),
      exhaust_temp_r2_after: roundN(calcR2(measExh, afterExh), 4),
      hpp_pressure_rmse_before_bar: roundN(calcRmse(measP, beforeP), 2),
      hpp_pressure_rmse_after_bar: roundN(calcRmse(measP, afterP), 2),
      hpp_pressure_r2_after: roundN(calcR2(measP, afterP), 4),
      moisture_rmse_before_pct: roundN(calcRmse(measQcX, beforeQcX), 3),
      moisture_rmse_after_pct: roundN(calcRmse(measQcX, afterQcX), 3),
      moisture_r2_after: roundN(calcR2(measQcX, afterQcX), 4),
      outlet_temp_rmse_before_c: roundN(calcRmse(measQcTout, beforeQcTout), 3),
      outlet_temp_rmse_after_c: roundN(calcRmse(measQcTout, afterQcTout), 3),
    },
    parameters,
    fitted_params: fittedRounded,
    series: {
      minutes,
      measured_exhaust_c: measExh.map((v) => roundN(v, 2)),
      pred_exhaust_before_c: beforeExh.map((v) => roundN(v, 2)),
      pred_exhaust_after_c: afterExh.map((v) => roundN(v, 2)),
      qc_minutes: qcMinutes,
      measured_qc_moisture_pct: measQcX.map((v) => roundN(v, 3)),
      pred_moisture_before_pct: beforeAllX.map((v) => roundN(v, 3)),
      pred_moisture_after_pct: afterAllX.map((v) => roundN(v, 3)),
    },
    calibrated_yaml: generateCalibratedYamlJs(profile, fittedRounded, dsName),
  };
}

// ---------------------------------------------------------------------------
// Complete Client-Side Simulator Runtime (V0.4 Stage-2 Automation Bridge)
// ---------------------------------------------------------------------------

class LocalSimulatorRuntime {
  constructor(configBundle) {
    this.configBundle = deepClone(configBundle);
    this.baseProfile = deepClone(this.configBundle.factory_profile);
    this.profile = deepClone(this.baseProfile);
    this.scenarios = this.configBundle.scenarios;
    this.diagnosisCatalog = this.configBundle.diagnosis_catalog;
    this.rules = this.configBundle.assessment_rules;
    this.dtS = Number(this.profile.physical_constants?.base_dt_s ?? 1.0);
    this.TANK_DRAIN_TRAINING_SCALE = 12.6;
    this.lastCalibrationResult = null;
    this.isCalibrated = false;
    this.calibratedDatasetName = null;
    this.lastLabQcMoisturePct = 2.81;
    this.lastLabQcCycle = 0;
    this.copilotState = {};

    // Clock
    this.clock = {
      sim_time_s: 0.0,
      step_count: 0,
      running: false,
      speed: 1,
      dt_s: this.dtS,
      seed: 42,
    };

    // Reports & counters
    this.reportCounter = 0;
    this.reports = {};
    this.reportOrder = [];
    this.latestReportId = null;

    // Initialize nominal steady state
    this.initializeSession('steady_state', 'Operator', {}, false);
  }

  _clampSetpoint(param, val) {
    const lim = this.profile.operating_limits?.[param];
    if (lim) return clip(Number(val), Number(lim.min), Number(lim.max));
    if (param === 'feed_ts_pct') return clip(Number(val), 25, 60);
    if (param === 'feed_temp_c') return clip(Number(val), 30, 85);
    if (param === 'chamber_pressure_sp_mbar') return clip(Number(val), -2.5, -0.5);
    if (param === 'bagfilter_pulse_air_sp_bar') return clip(Number(val), 3.0, 6.5);
    return Number(val);
  }

  _getNozzleSpec(configId) {
    const spec = this.profile.nozzle_configs?.[configId];
    if (!spec) throw new Error(`Unknown nozzle_config '${configId}'`);
    return spec;
  }

  _dynParams(key, defTau = 15.0, defDelay = 3) {
    const d = this.profile.dynamics?.[key];
    return d ? [Number(d.tau_s), Number(d.delay_s)] : [defTau, defDelay];
  }

  initializeSession(scenarioId, operatorName = 'Operator', initialOverrides = {}, autoStart = null, presetOverride = null) {
    const sc = this.scenarios[scenarioId];
    if (!sc) throw new Error(`Unknown scenario_id '${scenarioId}'`);

    this.currentScenarioId = scenarioId;
    this.operatorName = (operatorName || 'Operator').trim() || 'Operator';
    const isCase = Boolean(sc.is_training_case);
    this.isExamActive = isCase;
    this.examStatus = isCase ? 'RUNNING' : 'IDLE';
    this.initialOverrides = deepClone(initialOverrides || {});

    const startupPreset = presetOverride || sc.startup_preset || this.profile.nominal_setpoints.startup_preset || 'HOT_PRODUCTION';
    this.initialPreset = startupPreset;
    this.initialAmbientTempC = sc.initial_ambient_temp_c ?? null;
    this.initialStandbyTankLevelPct = sc.initial_standby_tank_level_pct ?? null;

    // Reset clock (keep speed)
    this.clock.sim_time_s = 0.0;
    this.clock.step_count = 0;
    this.clock.running = false;

    // Reset scenario recovery tracking
    this.faultTriggered = false;
    this.recoveryHoldProgressS = 0.0;
    this.maxRecoveryHoldS = 0.0;
    this.recovered = false;
    this.recoveredAtSimTimeS = null;
    this.excursionObserved = false;
    const targetVars = sc.recovery_targets?.variables || {};
    this.perVarHoldS = {};
    this.perVarMaxHoldS = {};
    for (const k of Object.keys(targetVars)) {
      this.perVarHoldS[k] = 0.0;
      this.perVarMaxHoldS[k] = 0.0;
    }

    // Reset alarms & events
    this.alarmCounter = 0;
    this.activeAlarmsByTag = {};
    this.alarmHistory = [];
    this.eventCounter = 0;
    this.events = [];
    this.trends = [];

    // Reset physics engine
    this._resetPhysics({
      initialMode: sc.initial_control_mode || this.profile.nominal_setpoints.control_mode || 'MANUAL',
      initialOverrides: this.initialOverrides,
      startupPreset,
      ambientTempC: this.initialAmbientTempC,
      standbyTankLevelPct: this.initialStandbyTankLevelPct,
    });

    // Reset assessment session
    this.baselineSetpoints = deepClone(this.setpoints);
    this.baselineMode = this.controlMode;
    this.diagnosisSubmitted = false;
    this.diagnosisAttempts = 0;
    this.diagnosisHistory = [];
    this.lastDiagnosisId = null;
    this.firstValidActionS = null;
    this.totalControlChanges = 0;
    this.fulfilledPrimaries = {};
    this.fulfilledSecondaries = {};
    this.triggeredWrongActions = {};
    this.hihiLoloAfterGraceS = 0.0;
    this.offSpecAfterFaultS = 0.0;
    this.wallBuildupAfterGraceS = 0.0;
    this.hppTripOccurred = false;
    this.positiveChamberPressureS = 0.0;
    this.tankRunDryOccurred = false;
    this.hppLubeTripOccurred = false;

    this._evaluateAlarms();
    this._recordTrendPoint();
    this._logEvent(
      isCase ? 'SCENARIO' : 'SYSTEM',
      'SESSION_START',
      `Session initialized: ${sc.title_en} (Preset: ${startupPreset}, Mode: ${this.controlMode})`,
      `会话已初始化：${sc.title_zh}（初始状态：${startupPreset}，控制模式：${this.controlMode}）`,
      { scenario_id: scenarioId, operator_name: this.operatorName, preset: startupPreset }
    );

    const shouldRun = autoStart === null ? isCase : Boolean(autoStart);
    if (shouldRun) this.clock.running = true;
    return this.getStateSnapshot();
  }

  _resetPhysics({ initialMode, initialOverrides, startupPreset, ambientTempC, standbyTankLevelPct }) {
    this.profile = deepClone(this.baseProfile);
    this.isCalibrated = false;
    this.calibratedDatasetName = null;
    this.lastLabQcMoisturePct = 2.81;
    this.lastLabQcCycle = 0;

    const nom = this.profile.nominal_setpoints;
    const ft = this.profile.feed_train;
    const rec = this.profile.recovery_train;
    const hm = this.profile.hammers;

    this.preset = startupPreset;
    this.outsideTempC = ambientTempC != null ? Number(ambientTempC) : Number(this.profile.ambient.temp_c);
    this.intakeTempC = this.outsideTempC;

    // Control setpoints
    this.controlMode = initialMode || nom.control_mode || 'MANUAL';
    this.setpoints = {
      feed_flow_kgh: Number(nom.feed_flow_kgh),
      feed_ts_pct: Number(nom.feed_ts_pct),
      feed_temp_c: Number(nom.feed_temp_c),
      exhaust_temp_sp_c: Number(nom.exhaust_temp_sp_c),
      chamber_pressure_sp_mbar: Number(nom.chamber_pressure_sp_mbar ?? -1.2),
      bagfilter_pulse_air_sp_bar: Number(nom.bagfilter_pulse_air_sp_bar ?? 5.0),
      main_air_temp_c: Number(nom.main_air_temp_c),
      main_air_flow_kgh: Number(nom.main_air_flow_kgh),
      sfb_air_temp_c: Number(nom.sfb_air_temp_c),
      sfb_air_flow_kgh: Number(nom.sfb_air_flow_kgh),
      vfb_air_flow_total_kgh: Number(nom.vfb_air_flow_total_kgh),
      vfb_z1_temp_c: Number(nom.vfb_z1_temp_c),
      vfb_z2_temp_c: Number(nom.vfb_z2_temp_c),
      vfb_z3_temp_c: Number(nom.vfb_z3_temp_c),
      nozzle_config: String(nom.nozzle_config),
      fines_return_mode: String(nom.fines_return_mode || 'CHAMBER_TOP'),
      auto_nozzle_mode: false,
      bagfilter_pulse_boost: false,
    };

    if (initialOverrides) {
      for (const [k, v] of Object.entries(initialOverrides)) {
        if (v === undefined || v === null || v === '') continue;
        if (k === 'control_mode' && (v === 'MANUAL' || v === 'AUTO')) {
          this.controlMode = v;
        } else if (k === 'nozzle_config') {
          this._getNozzleSpec(String(v));
          this.setpoints.nozzle_config = String(v);
        } else if (k === 'fines_return_mode') {
          this.setpoints.fines_return_mode = String(v);
        } else if (k === 'auto_nozzle_mode' || k === 'bagfilter_pulse_boost') {
          this.setpoints[k] = Boolean(v);
        } else if (NUMERIC_SETPOINT_KEYS.includes(k)) {
          this.setpoints[k] = this._clampSetpoint(k, Number(v));
        }
      }
    }

    this.actuatorCmds = {};
    for (const k of SLEW_LIMITED_KEYS) this.actuatorCmds[k] = Number(this.setpoints[k]);

    // PI controllers
    this.pi = {
      qBias: Number(this.setpoints.feed_flow_kgh),
      integral: 0.0,
      lastError: 0.0,
      lastOutput: Number(this.setpoints.feed_flow_kgh),
    };
    this.vacPi = {
      vfdBias: Number(rec.exhaust_stack.nominal_vfd_pct),
      integral: 0.0,
      lastError: 0.0,
      lastOutput: Number(rec.exhaust_stack.nominal_vfd_pct),
    };

    // Equipment unit status map (exact 10 core keys)
    this.equipmentUnits = {
      feed_system: { status: 'RUNNING', alarm_level: 'NORMAL' },
      hpp: { status: 'RUNNING', alarm_level: 'NORMAL' },
      nozzle_bank: { status: 'RUNNING', alarm_level: 'NORMAL' },
      main_chamber: { status: 'RUNNING', alarm_level: 'NORMAL' },
      sfb: { status: 'RUNNING', alarm_level: 'NORMAL' },
      vfb: { status: 'RUNNING', alarm_level: 'NORMAL' },
      cyclone: { status: 'RUNNING', alarm_level: 'NORMAL' },
      fines_return: { status: 'RUNNING', alarm_level: 'NORMAL' },
      air_handling: { status: 'RUNNING', alarm_level: 'NORMAL' },
      powder_outlet: { status: 'RUNNING', alarm_level: 'NORMAL' },
    };

    // Reset safety & totals
    this.hppTripped = false;
    this.hppHighPressureTimerS = 0.0;
    this.safetyInterlockWarn = false;
    this.hppTrippedMap = { 1: false, 2: false };
    this.hppLubeTripped = false;
    this.tankRunDryTriggered = false;
    this.wallBuildupRisk = false;
    this.cumulativePowderKg = 0.0;
    this.cumulativeWaterEvapKg = 0.0;
    this.bagfilterFoulingCleanedMbar = 0.0;
    this.bagfilterHammerOffFoulingMbar = 0.0;
    this.activeFaults = this._emptyFaults();

    // V0.3 Pitch Edition live state
    this.recipeId = this.profile.recipes?.default_recipe || 'infant_formula';
    this.towerTemplateId = this.profile.tower_templates?.default_template || 'msd_1500';
    this.capacityScale = Number(this.profile.tower_templates?.catalog?.[this.towerTemplateId]?.capacity_scale ?? 1.0);
    this.batchFeedTons = 0.0;
    this.recoveryTankLevelPct = Number(this.profile.recovery_tank?.nominal_level_pct ?? 8.5);
    this.reworkHopperLevelPct = 18.0;
    this.instructorFaults = this._emptyInstructorFaults();
    this.utilitiesState = {};
    this.economicsState = {};
    this.econOnSpecKg = 0.0;
    this.econOffSpecKg = 0.0;
    this.econOnSpecCny = 0.0;
    this.econReworkLossCny = 0.0;
    this.econEnergyCostCny = 0.0;
    this.econDowntimePenaltyCny = 0.0;
    this.econTripEvents = 0;
    this.econWallWetEvents = 0;
    this.prevHppTripped = false;
    this.wallWetTimerS = 0.0;
    this.wallWetPenalized = false;

    // Sequence state
    this.seqActive = null;
    this.seqElapsedS = 0.0;
    this.seqDurationS = 0.0;
    this.seqProgressPct = 0.0;
    this.seqStepEn = '';
    this.seqStepZh = '';
    this.feedShiftReady = false;
    this.completedSequences = new Set(
      startupPreset === 'HOT_PRODUCTION'
        ? ['AIR_INTAKE_HEAT_ON', 'AIR_ON', 'HEAT_ON', 'TRANSPORT_ON', 'WATER_ON', 'PRODUCT_ON']
        : []
    );

    // Nozzle manifolds & hammers & fines divert
    this.openingSeq = [...(ft.nozzle_manifolds.opening_sequence || [1, 5, 3, 7, 2, 6, 4, 8])];
    this.closingSeq = [...(ft.nozzle_manifolds.closing_sequence || [8, 4, 6, 2, 7, 3, 5, 1])];
    this.lances = { 1: Array(8).fill(false), 2: Array(8).fill(false) };
    this.autoNozzleHighPTimerS = 0.0;

    this.finesDivert = {
      line_a: rec.fines_transport_lines.line_a.default_divert || 'CHAMBER_TOP',
      line_b: rec.fines_transport_lines.line_b.default_divert || 'CHAMBER_TOP',
      line_c: rec.fines_transport_lines.line_c.default_divert || 'CHAMBER_TOP',
    };

    this.hammers = {
      chamber_cones: { tag: hm.chamber_cones.tag, count: hm.chamber_cones.count, enabled: true, interval_s: hm.chamber_cones.pulse_interval_s, pulsing: false },
      cyclones: { tag: hm.cyclones.tag, count: hm.cyclones.count, enabled: true, interval_s: hm.cyclones.pulse_interval_s, pulsing: false },
      bag_filter: { tag: hm.bag_filter.tag, count: hm.bag_filter.count, enabled: true, interval_s: hm.bag_filter.pulse_interval_s, pulsing: false },
    };

    this.hppRunHours = {
      1: Number(ft.hpp_pumps.hpp_1.initial_run_hours),
      2: Number(ft.hpp_pumps.hpp_2.initial_run_hours),
    };

    if (startupPreset === 'COLD_STANDBY') {
      this._initColdStandby(standbyTankLevelPct);
    } else {
      this._initHotProduction(standbyTankLevelPct);
    }
  }

  _setSymmetricalLances(activeLine, count) {
    const n = clip(Math.floor(count), 0, 8);
    const arr = Array(8).fill(false);
    for (let i = 0; i < n; i++) arr[this.openingSeq[i] - 1] = true;
    this.lances[1] = activeLine === 1 ? arr : Array(8).fill(false);
    this.lances[2] = activeLine === 2 ? arr : Array(8).fill(false);
  }

  _totalOpenLances() {
    return this.lances[1].filter(Boolean).length + this.lances[2].filter(Boolean).length;
  }

  _initHotProduction(standbyTankLevelPct) {
    const ft = this.profile.feed_train;
    const sp = this.setpoints;
    this.phase = 'PRODUCTION';
    this.activeTank = Number(ft.default_active_tank ?? 2);
    this.activeLine = Number(ft.default_active_line ?? 2);
    this.activeHpp = Number(ft.default_active_hpp ?? 2);
    this.activeEva = 1;
    this.selected = { use_tank: this.activeTank, use_eva: 1, use_line: this.activeLine, use_hpp: this.activeHpp };
    this.feedMedium = 'PRODUCT';
    this.waterSupplyValveOpen = false;
    this.cipActive = false;

    this.intakeDamperOpen = true;
    this.preheaterRunning = this.outsideTempC < this.profile.air_train.intake_preheater.interlock_outside_temp_c;
    if (this.preheaterRunning) {
      this.intakeTempC = Math.max(this.outsideTempC, this.profile.air_train.intake_preheater.target_intake_temp_c);
      this.preheaterValvePct = 55.0;
    } else {
      this.intakeTempC = this.outsideTempC;
      this.preheaterValvePct = 0.0;
    }

    this.fanRoomFanRunning = true;
    this.mainIntakeFanRunning = true;
    this.heatRecoveryPumpRunning = true;
    this.mainSteamIsoOpen = true;
    this.nozzleProtectFanRunning = true;
    this.sfbFanRunning = true;
    this.vfbFansRunning = true;
    this.vfbHeatEnabled = true;
    this.exhaustFanRunning = true;
    this.stackDampersOpen = true;
    this.transportRunning = true;
    this.bfBottomHeaterRunning = true;
    this.bfBottomFanRunning = true;
    this.bfBottomTempC = Number(this.profile.recovery_train.bag_filter.nominal_bottom_temp_c);
    this.inspectionLampOn = true;
    this.lecithinEnabled = Boolean(this.profile.vfb_zones.lecithin.default_enabled);
    this.sifter1Running = true;
    this.sifter2Running = false;
    this.exhaustFanVfdPct = Number(this.profile.recovery_train.exhaust_stack.nominal_vfd_pct);

    this.manualValves = {
      'XV-101': true,
      'XV-103': true,
      'XV-501A/B': true,
      'XV-201': this.activeTank === 1,
      'XV-202': this.activeTank === 2,
      'XV-211W': false,
      'XV-201A': false,
      'XV-202A': false,
      'XV-201B': this.activeTank === 1,
      'XV-202B': this.activeTank === 2,
    };

    const tk1Lvl = standbyTankLevelPct != null ? Number(standbyTankLevelPct) : Number(ft.balance_tanks.tank_1.hot_standby_level_pct);
    const tk2Lvl = Number(this.profile.nominal_setpoints.balance_tank_level_pct);
    this.tankLevels = { 1: tk1Lvl, 2: tk2Lvl };
    this.tankAgitators = { 1: true, 2: true };
    this.tankInflowsKgh = {
      1: this.activeTank === 1 ? sp.feed_flow_kgh : 0.0,
      2: this.activeTank === 2 ? sp.feed_flow_kgh : 0.0,
    };

    this.transferPumpRunning = { 1: this.activeLine === 1, 2: this.activeLine === 2 };
    this.transferPumpBar = { 1: this.activeLine === 1 ? 4.2 : 0.0, 2: this.activeLine === 2 ? 4.2 : 0.0 };
    this.hpexRunning = { 1: this.activeLine === 1, 2: this.activeLine === 2 };
    this.hpexTempC = { 1: this.activeLine === 1 ? sp.feed_temp_c : this.outsideTempC, 2: this.activeLine === 2 ? sp.feed_temp_c : this.outsideTempC };
    this.hppRunning = { 1: this.activeHpp === 1, 2: this.activeHpp === 2 };
    this.hppLubeRunning = { 1: this.activeHpp === 1, 2: this.activeHpp === 2 };
    this.hppCoolRunning = { 1: this.activeHpp === 1, 2: this.activeHpp === 2 };
    this.hppLubeBar = { 1: this.activeHpp === 1 ? 3.5 : 0.0, 2: this.activeHpp === 2 ? 3.5 : 0.0 };

    const spec = this._getNozzleSpec(sp.nozzle_config);
    this._setSymmetricalLances(this.activeLine, spec.active_nozzles);

    const eq = this._solveEquilibrium({
      feedFlow: sp.feed_flow_kgh,
      feedTs: sp.feed_ts_pct,
      feedTemp: sp.feed_temp_c,
      nozzleConfig: sp.nozzle_config,
      clogSeverity: 0.0,
      mainAirTemp: sp.main_air_temp_c,
      mainAirFlow: sp.main_air_flow_kgh,
      sfbAirTemp: sp.sfb_air_temp_c,
      sfbAirFlow: sp.sfb_air_flow_kgh,
      vfbFlow: sp.vfb_air_flow_total_kgh,
      vfbZ1Temp: sp.vfb_z1_temp_c,
      vfbZ2Temp: sp.vfb_z2_temp_c,
      vfbZ3Temp: sp.vfb_z3_temp_c,
      activeNozzlesOverride: this._totalOpenLances(),
    });

    const bfDpInit = this._computeBagfilterDp(
      sp.main_air_flow_kgh + sp.sfb_air_flow_kgh + sp.vfb_air_flow_total_kgh,
      sp.bagfilter_pulse_air_sp_bar,
      0.0,
      true
    );
    const chPInit = this._computeChamberVacuumMbar(
      sp.main_air_flow_kgh + sp.sfb_air_flow_kgh,
      bfDpInit,
      this.exhaustFanVfdPct,
      true
    );

    this._initChannels({
      feed_flow_kgh: sp.feed_flow_kgh,
      hpp_pressure_bar: eq.hpp_pressure_bar,
      main_air_temp_c: sp.main_air_temp_c,
      main_air_flow_kgh: sp.main_air_flow_kgh,
      sfb_air_temp_c: sp.sfb_air_temp_c,
      sfb_air_flow_kgh: sp.sfb_air_flow_kgh,
      vfb_air_flow_total_kgh: sp.vfb_air_flow_total_kgh,
      vfb_z1_temp_c: sp.vfb_z1_temp_c,
      vfb_z2_temp_c: sp.vfb_z2_temp_c,
      vfb_z3_temp_c: sp.vfb_z3_temp_c,
      exhaust_temp_c: eq.exhaust_temp_c,
      exhaust_rh_pct: eq.exhaust_rh_pct,
      chamber_pressure_mbar: chPInit,
      bagfilter_dp_mbar: bfDpInit,
      bagfilter_pulse_air_bar: sp.bagfilter_pulse_air_sp_bar,
      chamber_exit_moisture_pct: eq.chamber_exit_moisture_pct,
      sfb_exit_moisture_pct: eq.sfb_exit_moisture_pct,
      vfb_z1_moisture_pct: eq.vfb_z1_moisture_pct,
      vfb_z2_moisture_pct: eq.vfb_z2_moisture_pct,
      powder_moisture_pct: eq.powder_moisture_pct,
      powder_outlet_temp_c: eq.powder_outlet_temp_c,
    });

    const vfdNom = clip((100 * sp.feed_flow_kgh) / 4200, 0, 100);
    this.hppVfdPct = { 1: this.activeHpp === 1 ? vfdNom : 0, 2: this.activeHpp === 2 ? vfdNom : 0 };
    this.hppDischargeBar = { 1: this.activeHpp === 1 ? eq.hpp_pressure_bar : 0, 2: this.activeHpp === 2 ? eq.hpp_pressure_bar : 0 };

    if (this.controlMode === 'AUTO') {
      const err = eq.exhaust_temp_c - sp.exhaust_temp_sp_c;
      const kp = this.profile.controllers.exhaust_temp_to_feed_flow.kp_kgh_per_c;
      this.pi.qBias = sp.feed_flow_kgh - kp * err;
      this.pi.integral = 0;
      this.pi.lastError = err;
      this.pi.lastOutput = sp.feed_flow_kgh;
    }

    this._publishState(sp.feed_ts_pct, sp.feed_temp_c, sp.nozzle_config, 0.0, eq, false);
  }

  _initColdStandby(standbyTankLevelPct) {
    this.phase = 'COLD_STANDBY';
    this.activeTank = 1;
    this.activeLine = 1;
    this.activeHpp = 1;
    this.activeEva = 1;
    this.selected = { use_tank: 1, use_eva: 1, use_line: 1, use_hpp: 1 };
    this.feedMedium = 'NONE';
    this.waterSupplyValveOpen = false;
    this.cipActive = false;

    this.intakeDamperOpen = false;
    this.preheaterRunning = false;
    this.preheaterValvePct = 0.0;
    this.fanRoomFanRunning = false;
    this.mainIntakeFanRunning = false;
    this.heatRecoveryPumpRunning = false;
    this.mainSteamIsoOpen = false;
    this.nozzleProtectFanRunning = false;
    this.sfbFanRunning = false;
    this.vfbFansRunning = false;
    this.vfbHeatEnabled = false;
    this.exhaustFanRunning = false;
    this.stackDampersOpen = false;
    this.transportRunning = false;
    this.bfBottomHeaterRunning = false;
    this.bfBottomFanRunning = false;
    this.bfBottomTempC = this.outsideTempC;
    this.inspectionLampOn = true;
    this.lecithinEnabled = Boolean(this.profile.vfb_zones.lecithin.default_enabled);
    this.sifter1Running = false;
    this.sifter2Running = false;
    this.exhaustFanVfdPct = 0.0;
    this.manualValves = Object.fromEntries(KNOWN_VALVES.map((v) => [v, false]));

    for (const h of Object.values(this.hammers)) {
      h.enabled = false;
      h.pulsing = false;
    }
    const lvl = standbyTankLevelPct != null ? Number(standbyTankLevelPct) : 65.0;
    this.tankLevels = { 1: lvl, 2: lvl };
    this.tankAgitators = { 1: false, 2: false };
    this.tankInflowsKgh = { 1: 0, 2: 0 };
    this.transferPumpRunning = { 1: false, 2: false };
    this.transferPumpBar = { 1: 0, 2: 0 };
    this.hpexRunning = { 1: false, 2: false };
    this.hpexTempC = { 1: this.outsideTempC, 2: this.outsideTempC };
    this.hppRunning = { 1: false, 2: false };
    this.hppLubeRunning = { 1: false, 2: false };
    this.hppCoolRunning = { 1: false, 2: false };
    this.hppLubeBar = { 1: 0, 2: 0 };
    this.hppVfdPct = { 1: 0, 2: 0 };
    this.hppDischargeBar = { 1: 0, 2: 0 };
    this.lances = { 1: Array(8).fill(false), 2: Array(8).fill(false) };

    for (const u of Object.values(this.equipmentUnits)) {
      u.status = 'IDLE';
      u.alarm_level = 'NORMAL';
    }

    const tAmb = this.outsideTempC;
    const rhAmb = Number(this.profile.ambient.rh_pct);
    const yAmb = humidityRatioFromTRh(tAmb, rhAmb, this.profile.physical_constants.p_atm_kpa);

    this._initChannels({
      feed_flow_kgh: 0,
      hpp_pressure_bar: 0,
      main_air_temp_c: tAmb,
      main_air_flow_kgh: 0,
      sfb_air_temp_c: tAmb,
      sfb_air_flow_kgh: 0,
      vfb_air_flow_total_kgh: 0,
      vfb_z1_temp_c: tAmb,
      vfb_z2_temp_c: tAmb,
      vfb_z3_temp_c: tAmb,
      exhaust_temp_c: tAmb,
      exhaust_rh_pct: rhAmb,
      chamber_pressure_mbar: 0,
      bagfilter_dp_mbar: 0,
      bagfilter_pulse_air_bar: this.setpoints.bagfilter_pulse_air_sp_bar,
      chamber_exit_moisture_pct: 0,
      sfb_exit_moisture_pct: 0,
      vfb_z1_moisture_pct: 0,
      vfb_z2_moisture_pct: 0,
      powder_moisture_pct: 0,
      powder_outlet_temp_c: tAmb,
    });
    this.actuatorCmds.feed_flow_kgh = 0;

    const eqCold = {
      y_amb: yAmb,
      hpp_pressure_bar: 0,
      active_nozzles: 0,
      effective_cd: 1,
      droplet_smd_um: 65,
      atomization_index: 0,
      exhaust_temp_c: tAmb,
      exhaust_rh_pct: rhAmb,
      y_exh: yAmb,
      chamber_exit_moisture_pct: 0,
      sfb_exit_moisture_pct: 0,
      sfb_bed_temp_c: tAmb,
      sfb_dp_pa: 0,
      vfb_z1_flow_kgh: 0,
      vfb_z2_flow_kgh: 0,
      vfb_z3_flow_kgh: 0,
      vfb_z1_moisture_pct: 0,
      vfb_z2_moisture_pct: 0,
      powder_moisture_pct: 0,
      powder_outlet_temp_c: tAmb,
      q_loss_kw: 0,
    };
    this._publishState(this.setpoints.feed_ts_pct, tAmb, this.setpoints.nozzle_config, 0, eqCold, false);
  }

  _initChannels(values) {
    this.channels = {};
    for (const [k, v] of Object.entries(values)) {
      let tau;
      let delay;
      if (k === 'vfb_z1_moisture_pct') [tau, delay] = [32.0, 15];
      else if (k === 'vfb_z2_moisture_pct') [tau, delay] = [34.0, 18];
      else [tau, delay] = this._dynParams(k);
      this.channels[k] = new DelayLagChannel(v, tau, delay, this.dtS);
    }
  }

  _emptyFaults() {
    return {
      feed_ts_offset: 0,
      feed_flow_bias: 0,
      main_air_temp_offset: 0,
      vfb_air_flow_offset: 0,
      vfb_flow_factor: 1,
      clog_severity: 0,
      bagfilter_pulse_air_offset: 0,
      bagfilter_fouling_mbar: 0,
      tank_1_inflow_cut: 0,
      tank_2_inflow_cut: 0,
      hpp_1_lube_oil_offset: 0,
      hpp_2_lube_oil_offset: 0,
      duplex_filter_fouling_bar: 0,
      fines_block_a_mbar: 0,
      fines_block_b_mbar: 0,
      fines_block_c_mbar: 0,
    };
  }

  _emptyInstructorFaults() {
    return {
      feed_ts_offset: 0,
      feed_flow_bias: 0,
      main_air_temp_offset: 0,
      vfb_air_flow_offset: 0,
      nozzle_clog_severity: 0,
      bagfilter_fouling_dp: 0,
      bagfilter_pulse_air_offset: 0,
      tank_inflow_cut: 0,
      hpp_lube_oil_drop: 0,
    };
  }

  _activeRecipe() {
    const cat = this.profile.recipes?.catalog || {};
    return cat[this.recipeId] || Object.values(cat)[0] || {
      label_en: 'Generic Infant Formula (48% TS)',
      label_zh: '通用婴配乳粉 (48% TS)',
      moisture_min_pct: 2.2,
      moisture_max_pct: 3.4,
      max_outlet_temp_c: 38.0,
      powder_value_cny_per_kg: 48.0,
    };
  }

  _combineWithInstructorFaults(base) {
    const inst = this.instructorFaults;
    if (!Object.values(inst).some((v) => Math.abs(v) > 1e-12)) return base;
    const out = { ...base };
    out.feed_ts_offset += inst.feed_ts_offset;
    out.feed_flow_bias += inst.feed_flow_bias;
    out.main_air_temp_offset += inst.main_air_temp_offset;
    out.vfb_air_flow_offset += inst.vfb_air_flow_offset;
    out.clog_severity += Math.max(0, inst.nozzle_clog_severity);
    out.bagfilter_fouling_mbar += Math.max(0, inst.bagfilter_fouling_dp);
    out.bagfilter_pulse_air_offset += inst.bagfilter_pulse_air_offset;
    const tCut = clip(Math.abs(inst.tank_inflow_cut), 0, 1);
    if (this.activeTank === 1) out.tank_1_inflow_cut = Math.min(1, out.tank_1_inflow_cut + tCut);
    else out.tank_2_inflow_cut = Math.min(1, out.tank_2_inflow_cut + tCut);
    const lDrop = Math.abs(inst.hpp_lube_oil_drop) > 1e-12 ? -Math.abs(inst.hpp_lube_oil_drop) : 0;
    if (this.activeHpp === 1) out.hpp_1_lube_oil_offset += lDrop;
    else out.hpp_2_lube_oil_offset += lDrop;
    return out;
  }

  // -------------------------------------------------------------------------
  // Physics Helper Equations
  // -------------------------------------------------------------------------

  _computeFeedDensity(tsPct, tempC, isWater = false) {
    const df = this.profile.feed_train.duplex_strainers.density_formula;
    const ts = isWater ? 0 : tsPct;
    return df.rho_water_20c_kg_m3 + df.ts_coeff * ts + df.temp_coeff * (tempC - df.temp_ref_c);
  }

  _computeDuplexDp(feedFlow, tsPct, foulingBar) {
    if (feedFlow <= 1e-3) return 0;
    const cfg = this.profile.empirical_model.hpp_atomization;
    const fVisc = Math.max(0.5, 1 + cfg.viscosity_ts_slope * (tsPct - cfg.ts_ref_pct));
    const nomDp = this.profile.feed_train.duplex_strainers.nominal_clean_dp_bar;
    return nomDp * (feedFlow / 3000) ** 1.6 * fVisc + Math.max(0, foulingBar);
  }

  _computeBagfilterDp(mAirBf, pulseBar, foulingMbar, fansRunning) {
    if (!fansRunning || mAirBf <= 10) return 0;
    const bf = this.profile.recovery_train.bag_filter;
    const cleanDp = bf.nominal_clean_dp_mbar * (Math.max(0, mAirBf) / bf.nominal_air_flow_kgh) ** bf.dp_flow_exp;
    const penalty = bf.pulse_air_penalty_mbar_per_bar * Math.max(0, bf.pulse_air_penalty_threshold_bar - pulseBar);
    return Math.max(0, cleanDp + Math.max(0, foulingMbar) + penalty);
  }

  _computeChamberVacuumMbar(mAirExh, bfDpMbar, exhaustVfd, fansRunning) {
    if (!fansRunning || mAirExh <= 10) return 0;
    const ext = this.profile.chamber_sfb_extended;
    const nomBfDp = this.profile.recovery_train.bag_filter.nominal_clean_dp_mbar;
    const nomVfd = this.profile.recovery_train.exhaust_stack.nominal_vfd_pct;
    const vfdDelta = exhaustVfd - nomVfd;
    let effDelta = vfdDelta;
    if (vfdDelta > 0) {
      const choke = clip(1 - Math.max(0, bfDpMbar - 1.5) / 1.5, 0, 1);
      effDelta = vfdDelta * choke;
    }
    return (
      ext.nominal_vacuum_mbar +
      ext.vacuum_flow_coeff_mbar_per_kgh * (mAirExh - 42000) +
      ext.vacuum_bf_dp_coupling * Math.max(0, bfDpMbar - nomBfDp) +
      ext.vacuum_fan_vfd_gain * effDelta
    );
  }

  _computeAtomization(nozzleConfig, hppPressure, feedTs, clogSeverity, nOverride = null) {
    const spec = this._getNozzleSpec(nozzleConfig);
    const cfg = this.profile.empirical_model.hpp_atomization;
    const nActive = nOverride != null ? nOverride : spec.active_nozzles;
    let relief = spec.clog_relief_factor;
    if (nOverride != null && nOverride >= 7) {
      relief = Math.min(relief, nOverride === 7 ? 0.45 : 0.35);
    }
    const effCd = Math.max(0.5, 1.0 - Math.max(0, clogSeverity) * relief);
    const fVisc = Math.max(0.5, 1.0 + cfg.viscosity_ts_slope * (feedTs - cfg.ts_ref_pct));
    if (hppPressure <= 1.0 || nActive <= 0) {
      return { nActive, kNozzle: spec.k_nozzle, effCd, smd: cfg.smd_ref_um, atomIdx: 0 };
    }
    const pAtomEff = hppPressure * effCd * effCd;
    const smd =
      cfg.smd_ref_um * (cfg.p_ref_bar / Math.max(pAtomEff, 40.0)) ** cfg.smd_pressure_exp * fVisc ** cfg.smd_visc_exp +
      spec.smd_offset_um +
      cfg.smd_clog_penalty_um * (1 - effCd);
    const atomIdx = clip(
      100 - cfg.atom_index_smd_weight * Math.abs(smd - cfg.smd_ref_um) - cfg.atom_index_clog_weight * (1 - effCd),
      0,
      100
    );
    return { nActive, kNozzle: spec.k_nozzle, effCd, smd, atomIdx };
  }

  _computeTargetHppBar(feedFlow, feedTs, nActive, kNozzle, effCd) {
    if (this.hppTripped || feedFlow <= 1e-3 || nActive <= 0) return 0;
    const cfg = this.profile.empirical_model.hpp_atomization;
    const fVisc = Math.max(0.5, 1 + cfg.viscosity_ts_slope * (feedTs - cfg.ts_ref_pct));
    const denom = Math.max(1e-6, nActive * effCd);
    return kNozzle * (feedFlow / denom) ** 2 * fVisc;
  }

  _computeStage2Sfb(xCh, tExh, sfbAirTemp, sfbAirFlow, mS) {
    const cfg = this.profile.empirical_model.stage2_sfb;
    const drive = Math.max(0, (xCh - cfg.x_eq_pct) / (8.0 - cfg.x_eq_pct));
    const tempF = Math.max(0.4, 1 + cfg.k_temp * (sfbAirTemp - cfg.t_ref_c));
    const flowF = (Math.max(500, sfbAirFlow) / cfg.flow_ref_kgh) ** cfg.flow_exp;
    const loadF = (cfg.solids_ref_kgh / Math.max(mS, 400)) ** cfg.load_exp;
    const wetDamp = Math.max(cfg.wet_bed_damp_min, 1 - cfg.wet_bed_damp_slope * Math.max(0, xCh - cfg.wet_bed_threshold_pct));
    const dxSfb = cfg.dx_nom_pct * drive ** cfg.drive_exp * tempF * flowF * loadF * wetDamp;
    const xSfb = Math.max(cfg.x_eq_pct, xCh - dxSfb);
    const tPSfb = cfg.bed_temp_coeff_texh * tExh + cfg.bed_temp_coeff_tsfb * sfbAirTemp + cfg.bed_temp_offset_c;
    const dpPa = 950 * (Math.max(0, sfbAirFlow) / cfg.flow_ref_kgh) ** 1.5 * (Math.max(mS, 100) / cfg.solids_ref_kgh) ** 0.35;
    return { xSfb, tPSfb, dpPa };
  }

  _splitVfbFlows(vfbTotal) {
    const r = this.profile.nominal_setpoints.vfb_zone_flow_ratios;
    const tot = Math.max(0, vfbTotal);
    return [tot * r.zone1_drying, tot * r.zone2_drying, tot * r.zone3_cooling];
  }

  _computeStage3Vfb(xSfb, tPSfb, vfbTotal, z1T, z2T, z3T, mS) {
    const [mV1, mV2, mV3] = this._splitVfbFlows(vfbTotal);
    const cfg3 = this.profile.empirical_model.stage3_vfb;
    const sRef = this.profile.empirical_model.stage2_sfb.solids_ref_kgh;
    const loadExp = this.profile.empirical_model.stage2_sfb.load_exp;
    const fLoad = (sRef / Math.max(mS, 400)) ** loadExp;

    const z1 = cfg3.zone1;
    const d1 = Math.max(0, (xSfb - z1.x_eq_pct) / (z1.x_in_ref_pct - z1.x_eq_pct));
    const dx1 =
      z1.dx_nom_pct *
      d1 ** z1.drive_exp *
      Math.max(0.3, 1 + z1.k_temp * (z1T - z1.t_ref_c)) *
      (Math.max(100, mV1) / z1.flow_ref_kgh) ** z1.flow_exp *
      fLoad;
    const xV1 = Math.max(z1.x_eq_pct, xSfb - dx1);

    const z2 = cfg3.zone2;
    const d2 = Math.max(0, (xV1 - z2.x_eq_pct) / (z2.x_in_ref_pct - z2.x_eq_pct));
    const dx2 =
      z2.dx_nom_pct *
      d2 ** z2.drive_exp *
      Math.max(0.3, 1 + z2.k_temp * (z2T - z2.t_ref_c)) *
      (Math.max(100, mV2) / z2.flow_ref_kgh) ** z2.flow_exp *
      fLoad;
    const xV2 = Math.max(z2.x_eq_pct, xV1 - dx2);

    const z3 = cfg3.zone3_cooling;
    const d3 = Math.max(0, (xV2 - z3.x_eq_pct) / (z3.x_in_ref_pct - z3.x_eq_pct));
    const dx3 = z3.dx_nom_pct * d3 * (Math.max(100, mV3) / z3.flow_ref_kgh) ** z3.flow_exp;
    const xFinal = Math.max(1.5, xV2 - dx3);

    const tPV1 = tPSfb + 0.35 * (z1T - tPSfb) * Math.min(1.3, (Math.max(100, mV1) / z1.flow_ref_kgh) ** z1.flow_exp) - 3.0 * dx1;
    const tPV2 = tPV1 + 0.4 * (z2T - tPV1) * Math.min(1.3, (Math.max(100, mV2) / z2.flow_ref_kgh) ** z2.flow_exp) - 2.5 * dx2;
    const epsCool = 1 - Math.exp(-z3.cooling_ntu_nom * (Math.max(100, mV3) / z3.flow_ref_kgh) * (sRef / Math.max(mS, 400)) ** z3.solids_load_exp);
    const tPOut = tPV2 - epsCool * (tPV2 - z3T);
    return { mV1, mV2, mV3, xV1, xV2, xFinal, tPOut };
  }

  _solveEquilibrium({
    feedFlow,
    feedTs,
    feedTemp,
    nozzleConfig,
    clogSeverity,
    mainAirTemp,
    mainAirFlow,
    sfbAirTemp,
    sfbAirFlow,
    vfbFlow,
    vfbZ1Temp,
    vfbZ2Temp,
    vfbZ3Temp,
    hppPressureOverride = null,
    activeNozzlesOverride = null,
  }) {
    const consts = this.profile.physical_constants;
    const tAmb = this.intakeTempC;
    const rhAmb = Number(this.profile.ambient.rh_pct);
    const yAmb = humidityRatioFromTRh(tAmb, rhAmb, consts.p_atm_kpa);

    const effTs = this.feedMedium === 'WATER' ? 0 : feedTs;
    const q = Math.max(0, feedFlow);
    const mS = q * (clip(effTs, 0, 95) / 100);
    const mWIn = q - mS;
    const hFeedIn = (mS * consts.cp_dry_solids_kj_kgk + mWIn * consts.cp_liquid_water_kj_kgk) * feedTemp;

    const atomPre = this._computeAtomization(nozzleConfig, 180, feedTs, clogSeverity, activeNozzlesOverride);
    const pHppStar = this._computeTargetHppBar(
      feedFlow,
      this.feedMedium === 'WATER' ? 48.0 : effTs,
      atomPre.nActive,
      atomPre.kNozzle,
      atomPre.effCd
    );
    const pForAtom = hppPressureOverride == null ? pHppStar : hppPressureOverride;
    const atom = this._computeAtomization(nozzleConfig, pForAtom, feedTs, clogSeverity, activeNozzlesOverride);

    const mAirExhRaw = mainAirFlow + sfbAirFlow;
    if (mAirExhRaw <= 10) {
      return {
        y_amb: yAmb,
        hpp_pressure_bar: 0,
        active_nozzles: atom.nActive,
        effective_cd: atom.effCd,
        droplet_smd_um: 65,
        atomization_index: 0,
        exhaust_temp_c: tAmb,
        exhaust_rh_pct: rhAmb,
        y_exh: yAmb,
        chamber_exit_moisture_pct: 0,
        sfb_exit_moisture_pct: 0,
        sfb_bed_temp_c: tAmb,
        sfb_dp_pa: 0,
        vfb_z1_flow_kgh: 0,
        vfb_z2_flow_kgh: 0,
        vfb_z3_flow_kgh: 0,
        vfb_z1_moisture_pct: 0,
        vfb_z2_moisture_pct: 0,
        powder_moisture_pct: 0,
        powder_outlet_temp_c: tAmb,
        q_loss_kw: 0,
      };
    }

    const mAirExh = Math.max(1, mAirExhRaw);
    const hMainIn = mainAirFlow * moistAirEnthalpy(mainAirTemp, yAmb, consts);
    const hSfbIn = sfbAirFlow * moistAirEnthalpy(sfbAirTemp, yAmb, consts);
    const uaKjh = this.profile.empirical_model.chamber_ua_loss_kw_k * 3600;
    const st1 = this.profile.empirical_model.stage1_chamber_moisture;
    const smdRef = this.profile.empirical_model.hpp_atomization.smd_ref_um;
    const tsRef = this.profile.empirical_model.hpp_atomization.ts_ref_pct;

    let tExh = 85.0;
    let rhExh = st1.rh_exh_ref_pct;
    let xCh = st1.x_ref_pct;
    let xSfb = 4.6;
    let tPSfb = 65.0;
    let sfbDpPa = 950.0;
    let yExh = yAmb;
    let qLossKjh = 0;

    if (feedFlow <= 1e-3) {
      for (let i = 0; i < 15; i++) {
        qLossKjh = uaKjh * (0.5 * (mainAirTemp + tExh) - tAmb);
        const hAvail = hMainIn + hSfbIn - qLossKjh;
        const tNew = (hAvail / mAirExh - yAmb * consts.h_fg0_kj_kg) / (consts.cp_dry_air_kj_kgk + yAmb * consts.cp_water_vapor_kj_kgk);
        tExh = clip(0.7 * tNew + 0.3 * tExh, tAmb, mainAirTemp);
      }
      yExh = yAmb;
      rhExh = rhFromTY(tExh, yExh, consts.p_atm_kpa);
      xCh = st1.min_pct;
      const s2 = this._computeStage2Sfb(xCh, tExh, sfbAirTemp, sfbAirFlow, 400);
      xSfb = s2.xSfb;
      tPSfb = s2.tPSfb;
      sfbDpPa = s2.dpPa;
    } else if (mS <= 1e-3) {
      yExh = (mAirExh * yAmb + mWIn) / mAirExh;
      for (let i = 0; i < 15; i++) {
        qLossKjh = uaKjh * (0.5 * (mainAirTemp + tExh) - tAmb);
        const hAvail = hMainIn + hSfbIn + hFeedIn - qLossKjh;
        const tNew = (hAvail / mAirExh - yExh * consts.h_fg0_kj_kg) / (consts.cp_dry_air_kj_kgk + yExh * consts.cp_water_vapor_kj_kgk);
        tExh = clip(0.7 * tNew + 0.3 * tExh, tAmb, mainAirTemp);
      }
      rhExh = rhFromTY(tExh, yExh, consts.p_atm_kpa);
      xCh = 0;
      xSfb = 0;
      tPSfb = tExh - 15;
      sfbDpPa = 950 * (Math.max(0, sfbAirFlow) / 5500) ** 1.5 * 0.65;
    } else {
      for (let i = 0; i < 25; i++) {
        xCh = clip(
          st1.x_ref_pct +
            st1.k_texh * (tExh - st1.t_exh_ref_c) +
            st1.k_rh * (rhExh - st1.rh_exh_ref_pct) +
            st1.k_smd * (atom.smd - smdRef) +
            st1.k_ts * (feedTs - tsRef),
          st1.min_pct,
          st1.max_pct
        );
        const s2 = this._computeStage2Sfb(xCh, tExh, sfbAirTemp, sfbAirFlow, mS);
        xSfb = s2.xSfb;
        tPSfb = s2.tPSfb;
        sfbDpPa = s2.dpPa;
        const mEvap12 = Math.max(0, mWIn - mS * wetToDryBasis(xSfb));
        yExh = (mAirExh * yAmb + mEvap12) / mAirExh;
        const hPSfb = (mS * consts.cp_dry_solids_kj_kgk + mS * wetToDryBasis(xSfb) * consts.cp_liquid_water_kj_kgk) * tPSfb;
        qLossKjh = uaKjh * (0.5 * (mainAirTemp + tExh) - tAmb);
        const hAvail = hMainIn + hSfbIn + hFeedIn - hPSfb - qLossKjh;
        const tNew = (hAvail / mAirExh - yExh * consts.h_fg0_kj_kg) / (consts.cp_dry_air_kj_kgk + yExh * consts.cp_water_vapor_kj_kgk);
        const tClamped = clip(tNew, tAmb, mainAirTemp);
        const diff = Math.abs(tClamped - tExh);
        tExh = 0.75 * tClamped + 0.25 * tExh;
        rhExh = rhFromTY(tExh, yExh, consts.p_atm_kpa);
        if (diff < 1e-8) break;
      }
    }

    const s3 = this._computeStage3Vfb(xSfb, tPSfb, vfbFlow, vfbZ1Temp, vfbZ2Temp, vfbZ3Temp, mS);
    if (mS <= 1e-3 && this.feedMedium === 'WATER') {
      s3.xV1 = 0;
      s3.xV2 = 0;
      s3.xFinal = 0;
      s3.tPOut = vfbZ3Temp + 6;
    }

    return {
      y_amb: yAmb,
      hpp_pressure_bar: pHppStar,
      active_nozzles: atom.nActive,
      effective_cd: atom.effCd,
      droplet_smd_um: atom.smd,
      atomization_index: atom.atomIdx,
      exhaust_temp_c: tExh,
      exhaust_rh_pct: rhExh,
      y_exh: yExh,
      chamber_exit_moisture_pct: xCh,
      sfb_exit_moisture_pct: xSfb,
      sfb_bed_temp_c: tPSfb,
      sfb_dp_pa: sfbDpPa,
      vfb_z1_flow_kgh: s3.mV1,
      vfb_z2_flow_kgh: s3.mV2,
      vfb_z3_flow_kgh: s3.mV3,
      vfb_z1_moisture_pct: s3.xV1,
      vfb_z2_moisture_pct: s3.xV2,
      powder_moisture_pct: s3.xFinal,
      powder_outlet_temp_c: s3.tPOut,
      q_loss_kw: qLossKjh / 3600,
    };
  }

  // -------------------------------------------------------------------------
  // SOP Sequence State Machine (16 Sequences + Exact Interlocks)
  // -------------------------------------------------------------------------

  _evaluateSequenceStates() {
    const il = this.profile.sequences.interlocks;
    const phase = this.phase;
    const rank = STARTUP_PHASE_RANK[phase] ?? 0;
    const busy = this.seqActive !== null;
    const standbyTank = this.activeTank === 2 ? 1 : 2;
    const activeTankLvl = this.tankLevels[this.activeTank] ?? 0;
    const standbyTankLvl = this.tankLevels[standbyTank] ?? 0;
    const standbyHpp = this.activeHpp === 2 ? 1 : 2;
    const standbyHppLubeOk =
      3.5 + (standbyHpp === 1 ? this.activeFaults.hpp_1_lube_oil_offset : this.activeFaults.hpp_2_lube_oil_offset) >= 2.5;
    const standbyHppHealthy = !this.hppTrippedMap[standbyHpp] && standbyHppLubeOk;

    const states = {};
    const entry = (seq, status, ok, reasonEn = '', reasonZh = '') => {
      if (this.seqActive === seq) {
        states[seq] = { status: 'RUN', interlock_ok: true, reason_en: '', reason_zh: '' };
      } else if (busy && status === 'FREE') {
        states[seq] = {
          status: 'INTLOCK',
          interlock_ok: false,
          reason_en: `Sequence ${this.seqActive} is currently running`,
          reason_zh: `顺控 ${this.seqActive} 正在执行中`,
        };
      } else {
        states[seq] = { status, interlock_ok: ok, reason_en: reasonEn, reason_zh: reasonZh };
      }
    };

    if (this.preheaterRunning || rank >= 2 || this.completedSequences.has('AIR_INTAKE_HEAT_ON')) {
      entry('AIR_INTAKE_HEAT_ON', 'END', true);
    } else if (phase === 'COLD_STANDBY') {
      entry('AIR_INTAKE_HEAT_ON', 'FREE', true);
    } else {
      entry('AIR_INTAKE_HEAT_ON', 'INTLOCK', false, 'Only available from Cold Standby', '仅在冷态停机状态下可启动');
    }

    if (['AIR_RUNNING', 'HEATED_READY', 'TRANSPORT_RUNNING', 'WATER_RUN', 'PRODUCTION'].includes(phase)) {
      entry('AIR_ON', 'END', true);
    } else if (['COLD_STANDBY', 'AIR_INTAKE_HEATED', 'HEAT_STOPPED'].includes(phase)) {
      const needsPreheat =
        this.outsideTempC < il.outside_temp_preheat_threshold_c &&
        this.intakeTempC < il.outside_temp_preheat_threshold_c &&
        !this.preheaterRunning;
      if (needsPreheat) {
        entry(
          'AIR_ON',
          'INTLOCK',
          false,
          `Outside air (${this.outsideTempC.toFixed(1)}°C) < ${il.outside_temp_preheat_threshold_c}°C: run Air Intake Heat On first`,
          `室外温度 (${this.outsideTempC.toFixed(1)}°C) < ${il.outside_temp_preheat_threshold_c}°C：需先执行进风预热开 (Air Intake Heat On)`
        );
      } else {
        entry('AIR_ON', 'FREE', true);
      }
    } else {
      entry('AIR_ON', 'INTLOCK', false, 'Stop plant before restarting air', '需先完成停机后重启风机');
    }

    if (['HEATED_READY', 'TRANSPORT_RUNNING', 'WATER_RUN', 'PRODUCTION'].includes(phase)) {
      entry('HEAT_ON', 'END', true);
    } else if (['AIR_RUNNING', 'TRANSPORT_STOPPED'].includes(phase)) {
      entry('HEAT_ON', 'FREE', true);
    } else {
      entry('HEAT_ON', 'INTLOCK', false, 'Run Air On first', '需先完成风机启动 (Air On)');
    }

    if (['TRANSPORT_RUNNING', 'WATER_RUN', 'PRODUCTION'].includes(phase)) {
      entry('TRANSPORT_ON', 'END', true);
    } else if (['HEATED_READY', 'WATER_STOPPED', 'EMPTYING_DONE'].includes(phase)) {
      entry('TRANSPORT_ON', 'FREE', true);
    } else {
      entry('TRANSPORT_ON', 'INTLOCK', false, 'Run Heat On first', '需先完成塔体升温预热 (Heat On)');
    }

    if (['WATER_RUN', 'PRODUCTION'].includes(phase)) {
      entry('WATER_ON', 'END', true);
    } else if (phase === 'TRANSPORT_RUNNING') {
      if (this.selected.use_tank !== this.selected.use_line) {
        entry(
          'WATER_ON',
          'INTLOCK',
          false,
          'Selected Balance Tank and Feed Line must match',
          '所选平衡罐与进料管线编号须保持一致'
        );
      } else {
        entry('WATER_ON', 'FREE', true);
      }
    } else {
      entry('WATER_ON', 'INTLOCK', false, 'Run Transport On first', '需先启动细粉输送与振动筛 (Transport On)');
    }

    if (phase === 'PRODUCTION') {
      entry('PRODUCT_ON', 'END', true);
    } else if (phase === 'WATER_RUN') {
      const lvl = this.tankLevels[this.selected.use_tank] ?? activeTankLvl;
      if (lvl < il.product_on_min_tank_level_pct) {
        entry(
          'PRODUCT_ON',
          'INTLOCK',
          false,
          `Active Balance Tank level (${lvl.toFixed(1)}%) < ${il.product_on_min_tank_level_pct}%`,
          `运行平衡罐液位 (${lvl.toFixed(1)}%) < ${il.product_on_min_tank_level_pct}%，不允许切料`
        );
      } else {
        entry('PRODUCT_ON', 'FREE', true);
      }
    } else {
      entry('PRODUCT_ON', 'INTLOCK', false, 'Run Water On first', '需先完成进水运行 (Water On)');
    }

    if (phase === 'PRODUCTION') {
      if (this.feedShiftReady) entry('FEED_SHIFT_INITIAL', 'END', true);
      else if (standbyTankLvl < il.feed_shift_min_standby_level_pct) {
        entry(
          'FEED_SHIFT_INITIAL',
          'INTLOCK',
          false,
          `Standby Tank ${standbyTank} level (${standbyTankLvl.toFixed(1)}%) < ${il.feed_shift_min_standby_level_pct}%`,
          `备用 ${standbyTank} 号罐液位 (${standbyTankLvl.toFixed(1)}%) < ${il.feed_shift_min_standby_level_pct}%`
        );
      } else entry('FEED_SHIFT_INITIAL', 'FREE', true);
    } else {
      entry('FEED_SHIFT_INITIAL', 'INTLOCK', false, 'Only available during Production', '仅在进料生产阶段可执行切罐准备');
    }

    if (phase === 'PRODUCTION') {
      if (!this.feedShiftReady) {
        entry('FEED_SHIFT_ON', 'INTLOCK', false, 'Run Feed Shift Initial first', '需先完成切罐准备 (Feed Shift Initial)');
      } else if (standbyTankLvl < il.feed_shift_min_standby_level_pct) {
        entry('FEED_SHIFT_ON', 'INTLOCK', false, `Standby Tank ${standbyTank} level too low`, `备用 ${standbyTank} 号罐液位过低`);
      } else {
        entry('FEED_SHIFT_ON', 'FREE', true);
      }
    } else {
      entry('FEED_SHIFT_ON', 'INTLOCK', false, 'Only available during Production', '仅在进料生产阶段可执行在线切罐');
    }

    if (phase === 'PRODUCTION') {
      if (!standbyHppHealthy) {
        entry('SWAP_HPP', 'INTLOCK', false, `Standby HPP-${standbyHpp} not healthy`, `备用高压泵 HPP-${standbyHpp} 状态异常`);
      } else {
        entry('SWAP_HPP', 'FREE', true);
      }
    } else {
      entry('SWAP_HPP', 'INTLOCK', false, 'Only available during Production', '仅在进料生产阶段可执行在线切泵');
    }

    entry('PRODUCT_OFF', phase === 'PRODUCTION' ? 'FREE' : 'INTLOCK', phase === 'PRODUCTION', 'Not currently in Production', '当前未处于进料生产状态');
    entry('WATER_OFF', phase === 'WATER_RUN' ? 'FREE' : 'INTLOCK', phase === 'WATER_RUN', 'Run Product Off first', '需先执行停料切水 (Product Off)');
    entry('POWDER_EMPTYING', phase === 'WATER_STOPPED' ? 'FREE' : phase === 'EMPTYING_DONE' ? 'END' : 'INTLOCK', phase === 'WATER_STOPPED' || phase === 'EMPTYING_DONE', 'Run Water Off first', '需先完成停水 (Water Off)');
    entry(
      'TRANSPORT_OFF',
      ['WATER_STOPPED', 'EMPTYING_DONE', 'TRANSPORT_RUNNING'].includes(phase)
        ? 'FREE'
        : ['TRANSPORT_STOPPED', 'HEAT_STOPPED', 'COLD_STANDBY'].includes(phase)
          ? 'END'
          : 'INTLOCK',
      ['WATER_STOPPED', 'EMPTYING_DONE', 'TRANSPORT_RUNNING', 'TRANSPORT_STOPPED', 'HEAT_STOPPED', 'COLD_STANDBY'].includes(phase),
      'Run Water Off first',
      '需先完成停水 (Water Off)'
    );
    entry(
      'HEAT_OFF',
      ['TRANSPORT_STOPPED', 'HEATED_READY'].includes(phase) ? 'FREE' : ['HEAT_STOPPED', 'COLD_STANDBY'].includes(phase) ? 'END' : 'INTLOCK',
      ['TRANSPORT_STOPPED', 'HEATED_READY', 'HEAT_STOPPED', 'COLD_STANDBY'].includes(phase),
      'Run Transport Off first',
      '需先停止输送系统'
    );
    entry(
      'AIR_OFF',
      ['HEAT_STOPPED', 'AIR_RUNNING'].includes(phase) ? 'FREE' : phase === 'COLD_STANDBY' ? 'END' : 'INTLOCK',
      ['HEAT_STOPPED', 'AIR_RUNNING', 'COLD_STANDBY'].includes(phase),
      'Run Heat Off first',
      '需先停止加热'
    );
    entry(
      'AIR_INTAKE_HEAT_OFF',
      ['COLD_STANDBY', 'AIR_INTAKE_HEATED'].includes(phase) && this.preheaterRunning ? 'FREE' : !this.preheaterRunning ? 'END' : 'INTLOCK',
      !this.preheaterRunning || ['COLD_STANDBY', 'AIR_INTAKE_HEATED'].includes(phase),
      'Run Air Off first',
      '需先停止风机 (Air Off)'
    );

    return states;
  }

  _sequenceStepText(seq, frac) {
    const map = {
      AIR_INTAKE_HEAT_ON: ['Warming outside intake air above 18.0 °C interlock...', '正在将室外进风预热至 18.0 °C 以上...'],
      AIR_ON: ['Starting fans, BF bottom heater (52 °C) & locking -1.2 mbar vacuum...', '启动各风机、布袋底部防结露加热 (52 °C) 并建立 -1.2 mbar 微负压...'],
      HEAT_ON: ['Opening main steam XV-103, VFB heaters & Heat Recovery PP-102...', '开启主蒸汽总阀 XV-103、VFB蒸汽与余热回收泵 PP-102...'],
      TRANSPORT_ON: ['Starting Roots blowers, VFB vibrator, sifters, hammers & RV-1..6...', '启动罗茨风机、VFB振动电机、振动筛、气锤与旋转阀 RV-1..6...'],
      WATER_ON: ['Pressurizing water line (>=3.5 bar) & opening lances 1→5→3...', '建立进水线压力 (≥3.5 bar) 并对称开启喷枪 1→5→3...'],
      PRODUCT_ON: ['Milk-push-water transition, T_main → 190 °C & 6 lances open...', '执行奶顶水过渡，主进风升至 190 °C 并开满 6 支生产喷枪...'],
      FEED_SHIFT_INITIAL: ['Warming standby HPEX & pressurizing standby duplex strainer...', '预热备用板换并建立备用双联过滤器压力...'],
      FEED_SHIFT_ON: ['Executing bumpless Feed Shift to standby tank & line...', '正在执行无扰动在线切罐至备用平衡罐与进料线...'],
      SWAP_HPP: ['Synchronizing standby HPP lube/cooling & transferring discharge duty...', '同步备用高压泵油压并无扰动转移进料负荷...'],
      PRODUCT_OFF: ['Flushing with water, diverting fines to VFB & closing lances...', '水顶奶冲洗、细粉切往VFB并按序关枪...'],
      WATER_OFF: ['Closing steam valves, stopping HPP & closing remaining lances...', '关闭蒸汽阀、停止高压泵并关闭剩余喷枪...'],
      POWDER_EMPTYING: ['Emptying residual powder through SFB, VFB & sifters...', '排空 SFB、VFB 与振动筛残留粉末...'],
      TRANSPORT_OFF: ['Stopping RV-1..6, hammers, VFB vibrator, sifters & blowers...', '停止旋转阀、气锤、VFB振动电机、振动筛与罗茨风机...'],
      HEAT_OFF: ['Closing steam valves & stopping heat recovery PP-102...', '关闭蒸汽阀并停止余热回收泵 PP-102...'],
      AIR_OFF: ['Stopping fans & closing dampers (BF bottom heater remains ON)...', '按序停止风机并关闭风阀（保持布袋底部防结露加热）...'],
      AIR_INTAKE_HEAT_OFF: ['Stopping intake air pre-heater PP-101 / HX-101...', '停止进风预热系统 PP-101 / HX-101...'],
    };
    return map[seq] || ['Executing sequence...', '正在执行顺控...'];
  }

  startSequence(sequenceName, force = false) {
    const seq = String(sequenceName || '').toUpperCase();
    if (!ALL_SEQUENCES.includes(seq)) throw new Error(`Unknown sequence '${sequenceName}'`);
    if (!force) {
      const states = this._evaluateSequenceStates();
      const st = states[seq];
      if (!st || st.status !== 'FREE') {
        throw new Error(`${st?.reason_en || `Sequence ${seq} is ${st?.status}`} | ${st?.reason_zh || ''}`);
      }
    }
    this.seqActive = seq;
    this.seqElapsedS = 0;
    this.seqDurationS = Math.max(1, Number(this.profile.sequences.step_durations_s?.[seq] ?? 10));
    this.seqProgressPct = 0;
    [this.seqStepEn, this.seqStepZh] = this._sequenceStepText(seq, 0);

    this._logEvent(
      'OPERATOR',
      'SEQUENCE_STARTED',
      `SOP Sequence started: ${seq} (${this.seqDurationS}s)`,
      `启动 SOP 顺控：${seq}（预计 ${this.seqDurationS} 秒）`,
      { sequence: seq, duration_s: this.seqDurationS, forced: force }
    );
    this._noteValidSequenceInitiated(seq);
    this._recordOperatorAction('sequence_cmd', '', seq);
    return this.getStateSnapshot();
  }

  _stepActiveSequence(dt) {
    if (!this.seqActive) return;
    const seq = this.seqActive;
    this.seqElapsedS += dt;
    const frac = Math.min(1, this.seqElapsedS / Math.max(1, this.seqDurationS));
    this.seqProgressPct = roundN(frac * 100, 1);
    [this.seqStepEn, this.seqStepZh] = this._sequenceStepText(seq, frac);
    const completed = frac >= 1;

    if (seq === 'AIR_INTAKE_HEAT_ON') {
      this.preheaterRunning = true;
      this.preheaterValvePct = roundN(55 * Math.min(1, frac * 1.4), 1);
      const tgt = Math.max(this.outsideTempC, this.profile.air_train.intake_preheater.target_intake_temp_c);
      this.intakeTempC = this.outsideTempC + frac * (tgt - this.outsideTempC);
      if (completed) {
        this.intakeTempC = tgt;
        if (this.phase === 'COLD_STANDBY') this.phase = 'AIR_INTAKE_HEATED';
      }
    } else if (seq === 'AIR_ON') {
      this.intakeDamperOpen = true;
      this.stackDampersOpen = true;
      this.manualValves['XV-101'] = true;
      this.manualValves['XV-501A/B'] = true;
      this.bfBottomHeaterRunning = true;
      this.bfBottomFanRunning = true;
      const bfNom = Number(this.profile.recovery_train.bag_filter.nominal_bottom_temp_c);
      this.bfBottomTempC = this.outsideTempC + Math.min(1, frac * 1.5) * (bfNom - this.outsideTempC);
      if (frac >= 0.3) {
        this.fanRoomFanRunning = true;
        this.nozzleProtectFanRunning = true;
        this.exhaustFanRunning = true;
      }
      if (frac >= 0.55) {
        this.mainIntakeFanRunning = true;
        this.sfbFanRunning = true;
        this.vfbFansRunning = true;
      }
      if (completed) {
        this.bfBottomTempC = bfNom;
        this.phase = 'AIR_RUNNING';
      }
    } else if (seq === 'HEAT_ON') {
      this.mainSteamIsoOpen = true;
      this.manualValves['XV-103'] = true;
      if (this.channels.main_air_temp_c.value >= 110 || frac >= 0.5) {
        this.vfbHeatEnabled = true;
        this.heatRecoveryPumpRunning = true;
      }
      if (completed) {
        this.vfbHeatEnabled = true;
        this.heatRecoveryPumpRunning = true;
        this.phase = 'HEATED_READY';
      }
    } else if (seq === 'TRANSPORT_ON') {
      this.transportRunning = true;
      this.sifter1Running = true;
      for (const h of Object.values(this.hammers)) h.enabled = true;
      if (completed) this.phase = 'TRANSPORT_RUNNING';
    } else if (seq === 'WATER_ON') {
      this.activeTank = this.selected.use_tank;
      this.activeLine = this.selected.use_line;
      this.activeHpp = this.selected.use_hpp;
      this.waterSupplyValveOpen = true;
      this.manualValves['XV-211W'] = true;
      this.feedMedium = 'WATER';
      this.transferPumpRunning[this.activeLine] = true;
      this.transferPumpBar[this.activeLine] = roundN(4.2 * Math.min(1, frac * 2.5), 2);
      this.hpexRunning[this.activeLine] = true;
      this.hpexTempC[this.activeLine] = this.outsideTempC + frac * (65 - this.outsideTempC);
      this.hppLubeRunning[this.activeHpp] = true;
      this.hppCoolRunning[this.activeHpp] = true;
      this.hppLubeBar[this.activeHpp] = roundN(3.5 * Math.min(1, frac * 3.0), 2);
      if (frac >= 0.25) this.hppRunning[this.activeHpp] = true;
      const targetCnt = frac < 0.45 ? 1 : frac < 0.7 ? 2 : 3;
      this._setSymmetricalLances(this.activeLine, targetCnt);
      if (completed) {
        this.transferPumpBar[this.activeLine] = 4.2;
        this.hpexTempC[this.activeLine] = 65;
        this.hppLubeBar[this.activeHpp] = 3.5;
        this.phase = 'WATER_RUN';
      }
    } else if (seq === 'PRODUCT_ON') {
      this.feedMedium = 'PRODUCT';
      this.waterSupplyValveOpen = frac < 0.35;
      this.manualValves['XV-211W'] = this.waterSupplyValveOpen;
      this.manualValves['XV-201'] = this.activeTank === 1;
      this.manualValves['XV-202'] = this.activeTank === 2;
      this.manualValves['XV-201B'] = this.activeTank === 1 && this.activeEva === 1;
      this.manualValves['XV-202B'] = this.activeTank === 2 && this.activeEva === 1;
      this.manualValves['XV-201A'] = this.activeTank === 1 && this.activeEva === 2;
      this.manualValves['XV-202A'] = this.activeTank === 2 && this.activeEva === 2;
      this.tankAgitators[this.activeTank] = true;
      const targetCnt = frac < 0.35 ? 4 : frac < 0.65 ? 5 : 6;
      this._setSymmetricalLances(this.activeLine, targetCnt);
      if (completed) {
        this.waterSupplyValveOpen = false;
        this.manualValves['XV-211W'] = false;
        this.setpoints.nozzle_config = '6x_std';
        this._setSymmetricalLances(this.activeLine, 6);
        this.phase = 'PRODUCTION';
        for (const u of Object.values(this.equipmentUnits)) u.status = 'RUNNING';
      }
    } else if (seq === 'FEED_SHIFT_INITIAL') {
      const sb = this.activeTank === 2 ? 1 : 2;
      this.tankAgitators[sb] = true;
      this.hpexRunning[sb] = true;
      this.hpexTempC[sb] = this.hpexTempC[sb] + frac * (65 - this.hpexTempC[sb]);
      this.transferPumpRunning[sb] = true;
      this.transferPumpBar[sb] = roundN(4.2 * Math.min(1, frac * 1.4), 2);
      if (completed) {
        this.hpexTempC[sb] = 65;
        this.transferPumpBar[sb] = 4.2;
      }
    } else if (seq === 'FEED_SHIFT_ON' && completed) {
      const oldTank = this.activeTank;
      const newTank = oldTank === 2 ? 1 : 2;
      const openCnt = Math.max(4, this._totalOpenLances());
      this.activeTank = newTank;
      this.activeLine = newTank;
      this.selected.use_tank = newTank;
      this.selected.use_line = newTank;
      this.manualValves['XV-201'] = newTank === 1;
      this.manualValves['XV-202'] = newTank === 2;
      this.manualValves['XV-201B'] = newTank === 1 && this.activeEva === 1;
      this.manualValves['XV-202B'] = newTank === 2 && this.activeEva === 1;
      this.manualValves['XV-201A'] = newTank === 1 && this.activeEva === 2;
      this.manualValves['XV-202A'] = newTank === 2 && this.activeEva === 2;
      this._setSymmetricalLances(newTank, openCnt);
      this.transferPumpRunning[oldTank] = false;
      this.transferPumpBar[oldTank] = 0;
      this.hpexRunning[oldTank] = false;
      this.transferPumpRunning[newTank] = true;
      this.transferPumpBar[newTank] = 4.2;
      this.hpexRunning[newTank] = true;
      this.hpexTempC[newTank] = this.setpoints.feed_temp_c;
      this._logEvent(
        'SYSTEM',
        'FEED_SHIFT_COMPLETED',
        `Feed Shift completed: Tank ${oldTank} → Tank ${newTank}.`,
        `在线切罐完成：${oldTank} 号罐 → ${newTank} 号罐。`,
        { param: 'active_tank', old: oldTank, new: newTank }
      );
      this._recordOperatorAction('active_tank', oldTank, newTank);
    } else if (seq === 'SWAP_HPP') {
      const oldHpp = this.activeHpp;
      const newHpp = oldHpp === 2 ? 1 : 2;
      this.hppLubeRunning[newHpp] = true;
      this.hppCoolRunning[newHpp] = true;
      const faultOff = newHpp === 1 ? this.activeFaults.hpp_1_lube_oil_offset : this.activeFaults.hpp_2_lube_oil_offset;
      this.hppLubeBar[newHpp] = Math.max(0, 3.5 * Math.min(1, frac * 3) + faultOff);
      if (frac >= 0.3) this.hppRunning[newHpp] = true;
      if (completed) {
        this.activeHpp = newHpp;
        this.selected.use_hpp = newHpp;
        this.hppRunning[oldHpp] = false;
        this.hppLubeRunning[oldHpp] = false;
        this.hppCoolRunning[oldHpp] = false;
        this.hppLubeBar[oldHpp] = 0;
        this.hppVfdPct[oldHpp] = 0;
        this.hppDischargeBar[oldHpp] = 0;
        this._logEvent(
          'SYSTEM',
          'HPP_SWAPPED',
          `Bumpless Swap HPP completed: HPP-${oldHpp} → HPP-${newHpp}.`,
          `无扰动在线切泵完成：HPP-${oldHpp} → HPP-${newHpp}。`,
          { param: 'active_hpp', old: oldHpp, new: newHpp }
        );
        this._recordOperatorAction('active_hpp', oldHpp, newHpp);
      }
    } else if (seq === 'PRODUCT_OFF') {
      this.waterSupplyValveOpen = true;
      this.manualValves['XV-211W'] = true;
      this.manualValves['XV-201'] = false;
      this.manualValves['XV-202'] = false;
      this.feedMedium = 'WATER';
      this.finesDivert = { line_a: 'VFB', line_b: 'VFB', line_c: 'VFB' };
      this._setSymmetricalLances(this.activeLine, frac < 0.35 ? 5 : frac < 0.7 ? 4 : 3);
      if (completed) this.phase = 'WATER_RUN';
    } else if (seq === 'WATER_OFF') {
      this.mainSteamIsoOpen = false;
      this.manualValves['XV-103'] = false;
      this.vfbHeatEnabled = false;
      if (frac >= 0.5) this._setSymmetricalLances(this.activeLine, 1);
      if (completed) {
        this.lances = { 1: Array(8).fill(false), 2: Array(8).fill(false) };
        this.waterSupplyValveOpen = false;
        this.manualValves['XV-211W'] = false;
        this.feedMedium = 'NONE';
        this.hppRunning[this.activeHpp] = false;
        this.hppLubeRunning[this.activeHpp] = false;
        this.hppCoolRunning[this.activeHpp] = false;
        this.transferPumpRunning[this.activeLine] = false;
        this.transferPumpBar[this.activeLine] = 0;
        this.hpexRunning[this.activeLine] = false;
        this.phase = 'WATER_STOPPED';
      }
    } else if (seq === 'POWDER_EMPTYING' && completed) {
      this.phase = 'EMPTYING_DONE';
    } else if (seq === 'TRANSPORT_OFF' && completed) {
      this.transportRunning = false;
      this.sifter1Running = false;
      this.sifter2Running = false;
      for (const h of Object.values(this.hammers)) {
        h.enabled = false;
        h.pulsing = false;
      }
      this.phase = 'TRANSPORT_STOPPED';
    } else if (seq === 'HEAT_OFF') {
      this.mainSteamIsoOpen = false;
      this.manualValves['XV-103'] = false;
      this.vfbHeatEnabled = false;
      this.heatRecoveryPumpRunning = false;
      if (completed) this.phase = 'HEAT_STOPPED';
    } else if (seq === 'AIR_OFF' && completed) {
      this.vfbFansRunning = false;
      this.sfbFanRunning = false;
      this.mainIntakeFanRunning = false;
      this.nozzleProtectFanRunning = false;
      this.exhaustFanRunning = false;
      this.fanRoomFanRunning = false;
      this.stackDampersOpen = false;
      this.intakeDamperOpen = false;
      this.manualValves['XV-501A/B'] = false;
      this.manualValves['XV-101'] = false;
      this.bfBottomHeaterRunning = true;
      this.bfBottomFanRunning = true;
      this.phase = 'COLD_STANDBY';
    } else if (seq === 'AIR_INTAKE_HEAT_OFF' && completed) {
      this.preheaterRunning = false;
      this.preheaterValvePct = 0;
      this.intakeTempC = this.outsideTempC;
      this.phase = 'COLD_STANDBY';
    }

    if (completed) {
      this.seqActive = null;
      this.seqElapsedS = 0;
      this.seqDurationS = 0;
      this.seqProgressPct = 100;
      this.completedSequences.add(seq);
      if (seq === 'FEED_SHIFT_INITIAL') this.feedShiftReady = true;
      else if (['FEED_SHIFT_ON', 'PRODUCT_OFF', 'WATER_OFF', 'AIR_OFF'].includes(seq)) this.feedShiftReady = false;
      this._logEvent(
        'SYSTEM',
        'SEQUENCE_COMPLETED',
        `SOP Sequence completed: ${seq} (Phase: ${this.phase})`,
        `SOP 顺控执行完成：${seq}（当前状态：${this.phase}）`,
        { sequence: seq, phase: this.phase }
      );
    }
  }

  // -------------------------------------------------------------------------
  // Fixed-Step Simulation Tick (dt = 1.0 s)
  // -------------------------------------------------------------------------

  _computeFaultInjection(simT) {
    const sc = this.scenarios[this.currentScenarioId];
    const faults = sc?.faults || [];
    const inj = this._emptyFaults();
    let anyActive = false;
    let justTriggered = false;

    for (const f of faults) {
      const tStart = Number(f.trigger_time_s ?? 0);
      const ramp = Math.max(0, Number(f.ramp_duration_s ?? 0));
      const delta = Number(f.delta ?? 0);
      const ftype = String(f.fault_type || '');
      const tParam = String(f.target_param || '');
      let val = 0;
      if (simT >= tStart) {
        anyActive = true;
        val = ramp <= 1e-6 ? delta : delta * Math.min(1, (simT - tStart) / ramp);
      }
      if (ftype === 'feed_ts_offset') inj.feed_ts_offset += val;
      else if (ftype === 'feed_flow_bias') inj.feed_flow_bias += val;
      else if (ftype === 'main_air_temp_offset') inj.main_air_temp_offset += val;
      else if (ftype === 'vfb_air_flow_offset') inj.vfb_air_flow_offset += val;
      else if (ftype === 'vfb_flow_factor' && simT >= tStart) {
        const frac = ramp <= 1e-6 ? 1 : Math.min(1, (simT - tStart) / ramp);
        inj.vfb_flow_factor *= 1 + frac * (delta - 1);
      } else if (ftype === 'nozzle_clog_severity') inj.clog_severity += val;
      else if (ftype === 'bagfilter_pulse_air_offset') inj.bagfilter_pulse_air_offset += val;
      else if (ftype === 'bagfilter_fouling_mbar' || ftype === 'bagfilter_fouling_dp') inj.bagfilter_fouling_mbar += val;
      else if (ftype === 'active_tank_inflow_cut' || ftype === 'tank_inflow_loss') {
        if (tParam.includes('tank_1')) inj.tank_1_inflow_cut = Math.min(1, inj.tank_1_inflow_cut + Math.abs(val));
        else inj.tank_2_inflow_cut = Math.min(1, inj.tank_2_inflow_cut + Math.abs(val));
      } else if (ftype === 'hpp_2_lube_oil_drop' || ftype === 'hpp_lube_oil_drop') {
        if (tParam.includes('hpp_1')) inj.hpp_1_lube_oil_offset += val;
        else inj.hpp_2_lube_oil_offset += val;
      } else if (ftype === 'hpp_1_lube_oil_drop') inj.hpp_1_lube_oil_offset += val;
    }

    if (anyActive && !this.faultTriggered) {
      this.faultTriggered = true;
      justTriggered = true;
    }
    return { inj, justTriggered };
  }

  stepOnce() {
    this.clock.step_count += 1;
    this.clock.sim_time_s = roundN(this.clock.step_count * this.dtS, 4);
    const simT = this.clock.sim_time_s;
    const dt = this.dtS;

    const { inj: scInj, justTriggered } = this._computeFaultInjection(simT);
    const inj = this._combineWithInstructorFaults(scInj);
    this.activeFaults = inj;
    if (justTriggered) {
      const sc = this.scenarios[this.currentScenarioId];
      this._logEvent(
        'SCENARIO',
        'FAULT_INJECTED',
        `Process disturbance initiated (${sc.code}). Monitor telemetry and alarms.`,
        `工艺扰动开始注入（${sc.code}），请关注仪表趋势与报警。`,
        { scenario_id: sc.id }
      );
    }

    // Active sequence & hammer pulsing
    this._stepActiveSequence(dt);
    const tInt = Math.round(simT);
    for (const hg of Object.values(this.hammers)) {
      hg.pulsing = hg.enabled && hg.interval_s > 0 && tInt > 0 && tInt % hg.interval_s === 0;
    }

    // PI controller + actuator slew limits
    const sp = this.setpoints;
    const piCfg = this.profile.controllers.exhaust_temp_to_feed_flow;
    let targetFeedCmd = sp.feed_flow_kgh;
    if (this.hppTripped) {
      targetFeedCmd = 0;
    } else if (this.controlMode === 'AUTO') {
      const err = this.channels.exhaust_temp_c.value - sp.exhaust_temp_sp_c;
      this.pi.lastError = err;
      const qUnsat = this.pi.qBias + piCfg.kp_kgh_per_c * err + this.pi.integral;
      targetFeedCmd = clip(qUnsat, piCfg.mv_min_kgh, piCfg.mv_max_kgh);
      const satHi = qUnsat >= piCfg.mv_max_kgh && err > 0;
      const satLo = qUnsat <= piCfg.mv_min_kgh && err < 0;
      if (!piCfg.anti_windup || (!satHi && !satLo)) {
        this.pi.integral += piCfg.ki_kgh_per_c_s * err * dt;
        const totI = this.pi.qBias + this.pi.integral;
        if (totI > piCfg.mv_max_kgh) this.pi.integral = piCfg.mv_max_kgh - this.pi.qBias;
        else if (totI < piCfg.mv_min_kgh) this.pi.integral = piCfg.mv_min_kgh - this.pi.qBias;
      }
      this.pi.lastOutput = targetFeedCmd;
    } else {
      this.pi.lastError = this.channels.exhaust_temp_c.value - sp.exhaust_temp_sp_c;
      this.pi.lastOutput = targetFeedCmd;
    }

    for (const k of SLEW_LIMITED_KEYS) {
      const tgt = k === 'feed_flow_kgh' ? targetFeedCmd : Number(sp[k]);
      const lim = this.profile.operating_limits?.[k];
      let rate = lim ? Number(lim.rate_limit_per_s) : 1e9;
      if (k === 'feed_flow_kgh' && this.hppTripped) rate = 1500;
      this.actuatorCmds[k] = applySlewLimit(this.actuatorCmds[k], tgt, rate, dt);
    }

    const inProduction = this.phase === 'PRODUCTION';
    const feedTsActual = clip(sp.feed_ts_pct + inj.feed_ts_offset, 25, 60);
    const feedTempActual = inProduction ? sp.feed_temp_c : this.hpexTempC[this.activeLine];
    const clogSeverity = clip(inj.clog_severity, 0, 0.45);

    let targetFeedFlow = 0;
    if (this.hppTripped) targetFeedFlow = 0;
    else if (inProduction && this.seqActive !== 'PRODUCT_OFF') {
      const actTkValve = this.activeTank === 1 ? 'XV-201' : 'XV-202';
      targetFeedFlow = this.manualValves?.[actTkValve] === false ? 150.0 : Math.max(0, this.actuatorCmds.feed_flow_kgh + inj.feed_flow_bias);
    } else if (this.seqActive === 'PRODUCT_ON') targetFeedFlow = 1800 + (this.seqProgressPct / 100) * (sp.feed_flow_kgh - 1800);
    else if (this.seqActive === 'WATER_ON') targetFeedFlow = 1800 * Math.max(0, (this.seqProgressPct / 100 - 0.2) / 0.8);
    else if (this.phase === 'WATER_RUN' || this.seqActive === 'PRODUCT_OFF') targetFeedFlow = 1800;

    const tIn = this.intakeTempC;
    const targetMainFlow = this.mainIntakeFanRunning
      ? this.manualValves?.['XV-101'] === false
        ? 0.15 * Number(this.profile.nominal_setpoints.main_air_flow_kgh)
        : this.actuatorCmds.main_air_flow_kgh
      : 0;
    const targetSfbFlow = this.mainIntakeFanRunning && this.sfbFanRunning ? this.actuatorCmds.sfb_air_flow_kgh : 0;
    const targetVfbFlow = this.vfbFansRunning
      ? Math.max(1500, this.actuatorCmds.vfb_air_flow_total_kgh * inj.vfb_flow_factor + inj.vfb_air_flow_offset)
      : 0;

    let targetMainTemp = tIn;
    let targetSfbTemp = tIn;
    if (this.mainSteamIsoOpen && this.manualValves?.['XV-103'] !== false && this.mainIntakeFanRunning) {
      let baseMainT = 165.0;
      if (inProduction) baseMainT = this.actuatorCmds.main_air_temp_c;
      else if (this.seqActive === 'PRODUCT_ON') baseMainT = 165.0 + (this.seqProgressPct / 100) * (this.actuatorCmds.main_air_temp_c - 165.0);
      targetMainTemp = Math.max(120, baseMainT + inj.main_air_temp_offset);
      targetSfbTemp = this.actuatorCmds.sfb_air_temp_c;
    } else {
      targetMainTemp =
        this.heatRecoveryPumpRunning && this.mainIntakeFanRunning
          ? Math.max(tIn, Math.min(45.0, Number(this.airTrainState?.heat_recovery_out_temp_c ?? 45.0)))
          : tIn;
      targetSfbTemp = inProduction && this.sfbFanRunning ? this.actuatorCmds.sfb_air_temp_c : tIn;
    }

    const feedFlowAct = this.channels.feed_flow_kgh.step(targetFeedFlow, dt);
    const mainAirTempAct = this.channels.main_air_temp_c.step(targetMainTemp, dt);
    const mainAirFlowAct = this.channels.main_air_flow_kgh.step(targetMainFlow, dt);
    const sfbAirTempAct = this.channels.sfb_air_temp_c.step(targetSfbTemp, dt);
    const sfbAirFlowAct = this.channels.sfb_air_flow_kgh.step(targetSfbFlow, dt);
    const vfbFlowAct = this.channels.vfb_air_flow_total_kgh.step(targetVfbFlow, dt);
    const vfbZ1TempAct = this.channels.vfb_z1_temp_c.step(this.vfbHeatEnabled && this.vfbFansRunning ? this.actuatorCmds.vfb_z1_temp_c : tIn, dt);
    const vfbZ2TempAct = this.channels.vfb_z2_temp_c.step(this.vfbHeatEnabled && this.vfbFansRunning ? this.actuatorCmds.vfb_z2_temp_c : tIn, dt);
    const vfbZ3TempAct = this.channels.vfb_z3_temp_c.step(this.vfbHeatEnabled && this.vfbFansRunning ? this.actuatorCmds.vfb_z3_temp_c : tIn, dt);

    // Bag Filter Pulse Air, Active Cleaning, ΔP & Chamber Vacuum PI
    const pulseBoost = Boolean(sp.bagfilter_pulse_boost);
    const spPulse = this.actuatorCmds.bagfilter_pulse_air_sp_bar;
    const targetPulse = pulseBoost ? Math.max(5.4, spPulse) : Math.max(0, spPulse + inj.bagfilter_pulse_air_offset);
    const pulseAirAct = this.channels.bagfilter_pulse_air_bar.step(targetPulse, dt);

    const bfCfg = this.profile.recovery_train.bag_filter;
    const faultFoul = Math.max(0, inj.bagfilter_fouling_mbar);
    if (!this.hammers.bag_filter.enabled && inProduction) {
      this.bagfilterHammerOffFoulingMbar = Math.min(0.6, this.bagfilterHammerOffFoulingMbar + 0.004 * dt);
    } else {
      this.bagfilterHammerOffFoulingMbar = Math.max(0, this.bagfilterHammerOffFoulingMbar - 0.02 * dt);
    }
    if (faultFoul > 0.25 && (pulseBoost || pulseAirAct >= 4.8) && this.hammers.bag_filter.enabled) {
      this.bagfilterFoulingCleanedMbar = Math.min(
        Math.max(0, faultFoul - 0.25),
        this.bagfilterFoulingCleanedMbar + bfCfg.pulse_boost_clean_rate_mbar_per_s * dt
      );
    } else if (faultFoul <= 1e-6) {
      this.bagfilterFoulingCleanedMbar = 0;
    }
    const effBfFoul = Math.max(0, faultFoul - this.bagfilterFoulingCleanedMbar) + this.bagfilterHammerOffFoulingMbar;
    const bfDpStar = this._computeBagfilterDp(mainAirFlowAct + sfbAirFlowAct + vfbFlowAct, pulseAirAct, effBfFoul, this.exhaustFanRunning);
    const bfDpAct = this.channels.bagfilter_dp_mbar.step(bfDpStar, dt);

    if (this.exhaustFanRunning) {
      const vc = this.profile.controllers.chamber_vacuum_to_exhaust_fan;
      const err = this.channels.chamber_pressure_mbar.value - this.actuatorCmds.chamber_pressure_sp_mbar;
      this.vacPi.lastError = err;
      const uUnsat = this.vacPi.vfdBias + vc.kp_pct_per_mbar * err + this.vacPi.integral;
      const uCmd = clip(uUnsat, vc.mv_min_pct, vc.mv_max_pct);
      const satHi = uUnsat >= vc.mv_max_pct && err > 0;
      const satLo = uUnsat <= vc.mv_min_pct && err < 0;
      if (!satHi && !satLo) {
        this.vacPi.integral += vc.ki_pct_per_mbar_s * err * dt;
        const totI = this.vacPi.vfdBias + this.vacPi.integral;
        if (totI > vc.mv_max_pct) this.vacPi.integral = vc.mv_max_pct - this.vacPi.vfdBias;
        else if (totI < vc.mv_min_pct) this.vacPi.integral = vc.mv_min_pct - this.vacPi.vfdBias;
      }
      this.vacPi.lastOutput = uCmd;
      this.exhaustFanVfdPct = uCmd;
    } else {
      this.exhaustFanVfdPct = 0;
    }
    let pChStar = this._computeChamberVacuumMbar(mainAirFlowAct + sfbAirFlowAct, bfDpAct, this.exhaustFanVfdPct, this.exhaustFanRunning);
    if (this.manualValves?.['XV-501A/B'] === false && (this.exhaustFanRunning || this.mainIntakeFanRunning)) {
      pChStar = Math.max(1.85, pChStar + 3.2);
    }
    if (this.manualValves?.['XV-101'] === false && this.exhaustFanRunning && this.manualValves?.['XV-501A/B'] !== false) {
      pChStar -= 0.75;
    }
    this.channels.chamber_pressure_mbar.step(pChStar, dt);

    // HPP hydraulics, auto-nozzle & safety interlocks
    const spec = this._getNozzleSpec(sp.nozzle_config);
    let nOpen = this._totalOpenLances();
    if (nOpen === 0 && inProduction) nOpen = spec.active_nozzles;
    const atomPre = this._computeAtomization(sp.nozzle_config, 180, feedTsActual, clogSeverity, nOpen);
    const pHppStar = this._computeTargetHppBar(feedFlowAct, this.feedMedium === 'WATER' ? 48 : feedTsActual, nOpen, atomPre.kNozzle, atomPre.effCd);
    const hppPressAct = this.channels.hpp_pressure_bar.step(pHppStar, dt);

    const nmCfg = this.profile.feed_train.nozzle_manifolds;
    if (sp.auto_nozzle_mode && inProduction && !this.hppTripped) {
      if (hppPressAct >= nmCfg.auto_open_pressure_bar) {
        this.autoNozzleHighPTimerS += dt;
        if (this.autoNozzleHighPTimerS >= nmCfg.auto_open_dwell_s) {
          this.autoNozzleHighPTimerS = 0;
          const arr = this.lances[this.activeLine];
          const nextLance = this.openingSeq.find((n) => !arr[n - 1]);
          if (nextLance) {
            arr[nextLance - 1] = true;
            const newCnt = this._totalOpenLances();
            const cand = `${newCnt}x_std`;
            if (this.profile.nozzle_configs[cand]) this.setpoints.nozzle_config = cand;
            this._logEvent(
              'SYSTEM',
              'AUTO_NOZZLE_OPEN',
              `Auto-Nozzle opened Lance ${nextLance} on Line ${this.activeLine} (HPP >= ${nmCfg.auto_open_pressure_bar} bar).`,
              `自动喷枪开启 ${this.activeLine} 号线 ${nextLance} 号喷枪（高压泵 ≥ ${nmCfg.auto_open_pressure_bar} bar）。`,
              { line: this.activeLine, lance: nextLance, open_count: newCnt }
            );
          }
        }
      } else {
        this.autoNozzleHighPTimerS = 0;
      }
    }

    // Dual HPP lube oil & run hours
    for (const idx of [1, 2]) {
      if (this.hppRunning[idx]) this.hppRunHours[idx] += dt / 3600;
      if (this.hppLubeRunning[idx]) {
        const off = idx === 1 ? inj.hpp_1_lube_oil_offset : inj.hpp_2_lube_oil_offset;
        const tgt = Math.max(0, 3.5 + off);
        this.hppLubeBar[idx] += Math.min(1, dt / 4) * (tgt - this.hppLubeBar[idx]);
      } else {
        this.hppLubeBar[idx] = 0;
      }
    }

    // HPP Safety trip check
    const tripBar = Number(this.profile.alarms.hpp_pressure_bar?.trip_bar ?? 320);
    if (!this.hppTripped) {
      if (hppPressAct >= 290) this.hppHighPressureTimerS += dt;
      else this.hppHighPressureTimerS = Math.max(0, this.hppHighPressureTimerS - dt);
      this.safetyInterlockWarn = this.hppHighPressureTimerS >= 15;
      if (hppPressAct >= tripBar) {
        this.hppTripped = true;
        this.safetyInterlockWarn = true;
      }
    }
    const lubeTripBar = Number(this.profile.alarms.hpp_lube_oil_pressure_bar?.lolo ?? 1.5);
    if (this.hppRunning[this.activeHpp] && inProduction && this.seqActive !== 'SWAP_HPP' && this.hppLubeBar[this.activeHpp] <= lubeTripBar) {
      this.hppTripped = true;
      this.hppLubeTripped = true;
    }
    this.hppTrippedMap[this.activeHpp] = this.hppTripped;

    // Solve coupled equilibrium & advance process channels
    const eq = this._solveEquilibrium({
      feedFlow: feedFlowAct,
      feedTs: feedTsActual,
      feedTemp: feedTempActual,
      nozzleConfig: sp.nozzle_config,
      clogSeverity,
      mainAirTemp: mainAirTempAct,
      mainAirFlow: mainAirFlowAct,
      sfbAirTemp: sfbAirTempAct,
      sfbAirFlow: sfbAirFlowAct,
      vfbFlow: vfbFlowAct,
      vfbZ1Temp: vfbZ1TempAct,
      vfbZ2Temp: vfbZ2TempAct,
      vfbZ3Temp: vfbZ3TempAct,
      hppPressureOverride: hppPressAct,
      activeNozzlesOverride: this._totalOpenLances(),
    });

    this.channels.exhaust_temp_c.step(eq.exhaust_temp_c, dt);
    this.channels.exhaust_rh_pct.step(eq.exhaust_rh_pct, dt);
    this.channels.chamber_exit_moisture_pct.step(eq.chamber_exit_moisture_pct, dt);
    this.channels.sfb_exit_moisture_pct.step(eq.sfb_exit_moisture_pct, dt);
    this.channels.vfb_z1_moisture_pct.step(eq.vfb_z1_moisture_pct, dt);
    this.channels.vfb_z2_moisture_pct.step(eq.vfb_z2_moisture_pct, dt);
    this.channels.powder_moisture_pct.step(eq.powder_moisture_pct, dt);
    this.channels.powder_outlet_temp_c.step(eq.powder_outlet_temp_c, dt);

    // Balance tank integration + LOLO auto-PRODUCT_OFF
    const capKg = Math.max(100, Number(this.profile.feed_train.balance_tanks.capacity_kg));
    for (const idx of [1, 2]) {
      const cut = clip(idx === 1 ? inj.tank_1_inflow_cut : inj.tank_2_inflow_cut, 0, 1);
      const supplying = idx === this.activeTank && this.feedMedium === 'PRODUCT' && inProduction && !this.hppTripped;
      const inflowOpen = idx === 1
        ? Boolean(this.manualValves?.['XV-201A'] || this.manualValves?.['XV-201B'])
        : Boolean(this.manualValves?.['XV-202A'] || this.manualValves?.['XV-202B']);
      const qOut = supplying ? feedFlowAct : 0;
      const qIn = supplying ? (inflowOpen ? qOut * (1 - cut) : 0) : (inflowOpen && inProduction ? 2400 * (1 - cut) : 0);
      this.tankInflowsKgh[idx] = qIn;
      if (Math.abs(qIn - qOut) > 1e-6) {
        const dLvl = ((qIn - qOut) / (capKg * 3600)) * 100 * this.TANK_DRAIN_TRAINING_SCALE * dt;
        this.tankLevels[idx] = clip(this.tankLevels[idx] + dLvl, 0, 100);
      }
    }
    const loloPct = Number(this.profile.sequences.interlocks.auto_product_off_tank_lolo_pct ?? 6.0);
    if (inProduction && !this.seqActive && this.tankLevels[this.activeTank] <= loloPct) {
      this.tankRunDryTriggered = true;
      this.startSequence('PRODUCT_OFF', true);
      this._logEvent(
        'ALARM',
        'TANK_LOLO_AUTO_PRODUCT_OFF',
        `SAFETY INTERLOCK: Tank ${this.activeTank} hit LOLO (<= ${loloPct}%) — auto-triggering PRODUCT_OFF!`,
        `安全联锁：${this.activeTank} 号平衡罐触及低低限 (≤ ${loloPct}%)，自动触发停料切水！`,
        { tank: this.activeTank, level_pct: roundN(this.tankLevels[this.activeTank], 2) }
      );
    }

    this._publishState(feedTsActual, feedTempActual, sp.nozzle_config, clogSeverity, eq, true);
    this._evaluateAlarms();
    this._recordTrendPoint();
    this._updateRecovery(simT, dt);
    this._updateAssessmentStep(simT, dt);

    const maxDur = Number(this.scenarios[this.currentScenarioId]?.max_duration_s ?? 600);
    if (this.isExamActive && simT >= maxDur) {
      this.finishTraining('TIME_LIMIT');
    }
  }

  _publishState(feedTsActual, feedTempActual, nozzleConfig, clogSeverity, eq, integrateTotals) {
    const consts = this.profile.physical_constants;
    const tAmb = this.intakeTempC;
    const rhAmb = Number(this.profile.ambient.rh_pct);
    const yAmb = eq.y_amb;

    const feedFlow = this.channels.feed_flow_kgh.value;
    const hppPress = this.channels.hpp_pressure_bar.value;
    const mainAirTemp = this.channels.main_air_temp_c.value;
    const mainAirFlow = this.channels.main_air_flow_kgh.value;
    const sfbAirTemp = this.channels.sfb_air_temp_c.value;
    const sfbAirFlow = this.channels.sfb_air_flow_kgh.value;
    const vfbFlow = this.channels.vfb_air_flow_total_kgh.value;
    const vfbZ1Temp = this.channels.vfb_z1_temp_c.value;
    const vfbZ2Temp = this.channels.vfb_z2_temp_c.value;
    const vfbZ3Temp = this.channels.vfb_z3_temp_c.value;

    const tExh = this.channels.exhaust_temp_c.value;
    const rhExh = this.channels.exhaust_rh_pct.value;
    const pChMbar = this.channels.chamber_pressure_mbar.value;
    const bfDpMbar = this.channels.bagfilter_dp_mbar.value;
    const pulseAirBar = this.channels.bagfilter_pulse_air_bar.value;
    const xCh = this.channels.chamber_exit_moisture_pct.value;
    const xSfb = this.channels.sfb_exit_moisture_pct.value;
    const xV1 = this.channels.vfb_z1_moisture_pct.value;
    const xV2 = this.channels.vfb_z2_moisture_pct.value;
    const xFinal = this.channels.powder_moisture_pct.value;
    const tPOut = this.channels.powder_outlet_temp_c.value;

    // Exact Mass Balance
    const effTs = this.feedMedium === 'WATER' ? 0 : feedTsActual;
    const mS = Math.max(0, feedFlow) * (clip(effTs, 0, 95) / 100);
    const mWIn = Math.max(0, feedFlow) - mS;
    const mAirExh = mainAirFlow + sfbAirFlow;
    const cyCfg = this.profile.empirical_model.cyclone;
    const mFinesRet = mS * cyCfg.entrained_solids_fraction * cyCfg.recovery_efficiency;
    const mSLoss = mS * cyCfg.entrained_solids_fraction * (1 - cyCfg.recovery_efficiency);
    const mSProd = mS - mSLoss;
    const cycloneDpPa = cyCfg.nominal_dp_pa * (Math.max(0, mAirExh) / cyCfg.nominal_exhaust_air_kgh) ** 2;

    let mPowder = 0;
    let mStackLoss = 0;
    let mEvapTotal = 0;
    if (feedFlow > 1e-6) {
      if (mS <= 1e-6) {
        mEvapTotal = feedFlow;
      } else {
        mPowder = mSProd / (1 - xFinal / 100);
        mStackLoss = mSLoss / (1 - xSfb / 100);
        mEvapTotal = mWIn - mPowder * (xFinal / 100) - mStackLoss * (xSfb / 100);
      }
    }
    const massBalanceError = Math.abs(feedFlow - (mPowder + mEvapTotal + mStackLoss));

    // Psychrometrics
    const mEvap12 = feedFlow <= 1e-6 ? 0 : mS <= 1e-6 ? mEvapTotal : Math.max(0, mWIn - mS * wetToDryBasis(xSfb));
    const mEvapVfb = Math.max(0, mEvapTotal - mEvap12);
    const yExh = mAirExh > 1 ? (mAirExh * yAmb + mEvap12) / mAirExh : yAmb;
    const tDew = dewpointCFromY(yExh, consts.p_atm_kpa);
    const dewMargin = tExh - tDew;

    // SFB Lower/Upper Bed Temps
    let tPSfb = tAmb;
    let sfbDpPa = 0;
    let sfbLower = tAmb;
    let sfbUpper = tAmb;
    let sfbDiff = 0;
    if (mAirExh > 10 && mS > 1e-3) {
      const s2 = this._computeStage2Sfb(xCh, tExh, sfbAirTemp, sfbAirFlow, mS);
      tPSfb = s2.tPSfb;
      sfbDpPa = s2.dpPa;
      const ext = this.profile.chamber_sfb_extended;
      sfbLower = tPSfb + ext.sfb_lower_offset_c + ext.sfb_lower_air_coeff * (sfbAirTemp - 95);
      sfbUpper =
        tPSfb +
        ext.sfb_upper_offset_c +
        ext.sfb_upper_wet_xch_coeff * Math.max(0, xCh - 8) +
        ext.sfb_upper_cool_exh_coeff * Math.max(0, 85 - tExh);
      sfbDiff = sfbLower - sfbUpper;
    } else if (mAirExh > 10) {
      tPSfb = tExh;
      sfbLower = tExh;
      sfbUpper = tExh;
      sfbDpPa = sfbAirFlow > 10 ? 950 * (sfbAirFlow / 5500) ** 1.5 * 0.65 : 0;
    }

    const [mV1, mV2, mV3] = this._splitVfbFlows(vfbFlow);
    const mAirVfb = mV1 + mV2 + mV3;
    const mAirBf = mAirExh + mAirVfb;

    // Bag Filter Outlet Temp, RH & Absolute Humidity (V0.2 + V0.3)
    let tBfOut = tAmb;
    let rhBfOut = rhAmb;
    let yBf = yAmb;
    let tVfbExh = tAmb;
    if (mAirBf > 1) {
      let yVfbExh = yAmb;
      if (mAirVfb > 1) {
        yVfbExh = (mAirVfb * yAmb + mEvapVfb) / mAirVfb;
        const hVfbIn =
          mV1 * moistAirEnthalpy(vfbZ1Temp, yAmb, consts) +
          mV2 * moistAirEnthalpy(vfbZ2Temp, yAmb, consts) +
          mV3 * moistAirEnthalpy(vfbZ3Temp, yAmb, consts);
        const hPSfb = mS > 1e-3 ? (mS * consts.cp_dry_solids_kj_kgk + mS * wetToDryBasis(xSfb) * consts.cp_liquid_water_kj_kgk) * tPSfb : 0;
        const hPOut = mS > 1e-3 ? (mS * consts.cp_dry_solids_kj_kgk + mS * wetToDryBasis(xFinal) * consts.cp_liquid_water_kj_kgk) * tPOut : 0;
        const hVfbOut = hVfbIn + hPSfb - hPOut;
        tVfbExh = clip((hVfbOut / mAirVfb - yVfbExh * consts.h_fg0_kj_kg) / (consts.cp_dry_air_kj_kgk + yVfbExh * consts.cp_water_vapor_kj_kgk), tAmb, 120);
      }
      yBf = (mAirExh * yExh + mAirVfb * yVfbExh) / mAirBf;
      const hBf = (mAirExh * moistAirEnthalpy(tExh, yExh, consts) + mAirVfb * moistAirEnthalpy(tVfbExh, yVfbExh, consts)) / mAirBf;
      const ductLoss = this.profile.recovery_train.bag_filter.duct_heat_loss_c;
      tBfOut = Math.max(tAmb, (hBf - yBf * consts.h_fg0_kj_kg) / (consts.cp_dry_air_kj_kgk + yBf * consts.cp_water_vapor_kj_kgk) - ductLoss);
      rhBfOut = rhFromTY(tBfOut, yBf, consts.p_atm_kpa);
    }

    // Energy, Heat Recovery & Steam Valves S1/S2
    const hAmb = moistAirEnthalpy(tAmb, yAmb, consts);
    const qMainKw = (mainAirFlow / 3600) * Math.max(0, moistAirEnthalpy(mainAirTemp, yAmb, consts) - hAmb);
    const qSfbKw = (sfbAirFlow / 3600) * Math.max(0, moistAirEnthalpy(sfbAirTemp, yAmb, consts) - hAmb);
    const qV1Kw = (mV1 / 3600) * Math.max(0, moistAirEnthalpy(vfbZ1Temp, yAmb, consts) - hAmb);
    const qV2Kw = (mV2 / 3600) * Math.max(0, moistAirEnthalpy(vfbZ2Temp, yAmb, consts) - hAmb);
    const qTotalKw = qMainKw + qSfbKw + qV1Kw + qV2Kw;
    const qSfbVfbKw = Math.max(0, qTotalKw - qMainKw);
    const etaThermal = clip((100 * (mainAirTemp - tExh)) / Math.max(1, mainAirTemp - tAmb), 0, 100);
    const specEnergy = (qTotalKw * 3600) / Math.max(mEvapTotal, 1);

    const hrCfg = this.profile.air_train.heat_recovery;
    const stmCfg = this.profile.air_train.main_steam_heater;
    let tAfterHr = tAmb;
    let qHrKw = 0;
    if (this.heatRecoveryPumpRunning && mainAirFlow > 10 && tBfOut > tAmb) {
      tAfterHr = tAmb + hrCfg.effectiveness * (tBfOut - tAmb);
      qHrKw = (mainAirFlow / 3600) * Math.max(0, moistAirEnthalpy(tAfterHr, yAmb, consts) - hAmb);
    }
    let qSteamMainKw = 0;
    let s1Pct = 0;
    let s2Pct = 0;
    if (this.mainSteamIsoOpen && mainAirFlow > 10) {
      qSteamMainKw = Math.max(0, qMainKw - qHrKw);
      const uStm = clip((100 * qSteamMainKw) / Math.max(1, stmCfg.rated_steam_duty_kw), 0, 100);
      s1Pct = clip(uStm * stmCfg.s1_ratio_gain, 0, 100);
      s2Pct = clip(uStm * stmCfg.s2_ratio_gain, 0, 100);
    }
    const qLossKw = mAirExh > 10 ? this.profile.empirical_model.chamber_ua_loss_kw_k * (0.5 * (mainAirTemp + tExh) - tAmb) : 0;

    // Fines line pressures
    const fl = this.profile.recovery_train.fines_transport_lines;
    const fRatio = mFinesRet > 1 ? Math.max(0.25, mFinesRet / 200.59) ** 1.1 : 0.55;
    const fPA = this.transportRunning ? fl.line_a.nominal_pressure_mbar * fRatio + this.activeFaults.fines_block_a_mbar : 0;
    const fPB = this.transportRunning ? fl.line_b.nominal_pressure_mbar * fRatio + this.activeFaults.fines_block_b_mbar : 0;
    const fPC = this.transportRunning ? fl.line_c.nominal_pressure_mbar * fRatio + this.activeFaults.fines_block_c_mbar : 0;
    const finesLineKpa = 18 * (Math.max(0, mFinesRet) / 200.6) ** 1.2;

    // HPP & Atomization
    const nOpen = this._totalOpenLances();
    const atom = this._computeAtomization(nozzleConfig, hppPress, feedTsActual, clogSeverity, nOpen);
    const hppSpeedPct = this.hppTripped || feedFlow <= 1e-3 ? 0 : clip((feedFlow / 4000) * 100, 0, 100);
    const hppPowerKw = this.hppTripped || feedFlow <= 1e-3 ? 0 : (((feedFlow / 1120) / 3600) * (hppPress * 100)) / 0.82;
    const feedDensity = this._computeFeedDensity(feedTsActual, feedTempActual, this.feedMedium === 'WATER');
    const duplexDp = this._computeDuplexDp(feedFlow, feedTsActual, this.activeFaults.duplex_filter_fouling_bar);

    // Dual HPP VFD / Discharge
    const actVfd = this.hppRunning[this.activeHpp] ? clip((100 * feedFlow) / 4200, 0, 100) : 0;
    const otherHpp = this.activeHpp === 2 ? 1 : 2;
    if (this.seqActive === 'SWAP_HPP') {
      const ramp = clip((this.seqProgressPct / 100 - 0.3) / 0.65, 0, 1);
      this.hppVfdPct[this.activeHpp] = roundN(actVfd * (1 - ramp), 1);
      this.hppVfdPct[otherHpp] = roundN(actVfd * ramp, 1);
      this.hppDischargeBar[this.activeHpp] = roundN(hppPress, 2);
      this.hppDischargeBar[otherHpp] = roundN(hppPress * ramp, 2);
    } else {
      this.hppVfdPct[this.activeHpp] = roundN(actVfd, 1);
      this.hppVfdPct[otherHpp] = 0;
      this.hppDischargeBar[this.activeHpp] = roundN(hppPress, 2);
      this.hppDischargeBar[otherHpp] = 0;
    }

    // Quality classification (recipe-aware) & V0.3 utilities / economics
    const recipe = this._activeRecipe();
    const scale = Number(this.capacityScale || 1.0);
    this.wallBuildupRisk = this.phase === 'PRODUCTION' && (tExh < 75 || rhExh > 20);
    let productStatus = 'ON_SPEC';
    if (this.hppTripped) productStatus = 'OFF_SPEC_REWORK';
    else if (this.phase === 'PRODUCTION') {
      const mMin = Number(recipe.moisture_min_pct ?? 2.2);
      const mMax = Number(recipe.moisture_max_pct ?? 3.4);
      const tMax = Number(recipe.max_outlet_temp_c ?? 38.0);
      if (xFinal > mMax + 0.4 || tPOut > tMax + 4.0) productStatus = 'OFF_SPEC_REWORK';
      else if (xFinal < mMin || xFinal > mMax || tPOut > tMax) productStatus = 'WARNING';
    }

    const uCfg = this.profile.utilities || {};
    const hpSteamBar = Math.max(8.0, Number(uCfg.hp_steam_bar ?? 15.8) + 0.18 * Math.min(0, Number(this.activeFaults.main_air_temp_offset || 0)));
    const totalSteamKw = (qSteamMainKw + qSfbVfbKw) * scale;
    const hpSteamFlowKgh = this.mainSteamIsoOpen ? (totalSteamKw * 3600) / Math.max(100, Number(uCfg.steam_latent_heat_kj_kg ?? 2015)) : 0;
    this.utilitiesState = {
      soft_water_bar: roundN(uCfg.soft_water_bar ?? 3.9, 2),
      ro_water_bar: roundN(uCfg.ro_water_bar ?? 4.0, 2),
      hp_steam_bar: roundN(hpSteamBar, 2),
      hp_steam_flow_kgh: roundN(hpSteamFlowKgh, 1),
      lp_steam_bar: roundN(uCfg.lp_steam_bar ?? 5.0, 2),
      compressed_air_bar: roundN(pulseAirBar, 2),
      chilled_water_temp_c: roundN(uCfg.chilled_water_temp_c ?? 7.5, 1),
    };

    const eCfg = this.profile.economics || {};
    if (integrateTotals) {
      this.cumulativePowderKg += Math.max(0, mPowder * scale) * (this.dtS / 3600);
      this.cumulativeWaterEvapKg += Math.max(0, mEvapTotal * scale) * (this.dtS / 3600);
      this.batchFeedTons += Math.max(0, feedFlow * scale) * (this.dtS / 3600000);
      if (this.phase === 'PRODUCTION' && productStatus === 'OFF_SPEC_REWORK') {
        this.recoveryTankLevelPct = Math.min(95, this.recoveryTankLevelPct + 0.04 * this.dtS);
      }
      if (this.phase === 'PRODUCTION' && mStackLoss > 0) {
        this.reworkHopperLevelPct = Math.min(95, this.reworkHopperLevelPct + ((mStackLoss * scale * this.dtS) / 3600) * 0.8);
      }
      if (this.hppTripped && !this.prevHppTripped) {
        this.econTripEvents += 1;
        this.econDowntimePenaltyCny += Number(eCfg.unplanned_trip_washout_cny ?? 45000);
      }
      this.prevHppTripped = this.hppTripped;
      if (this.phase === 'PRODUCTION' && tExh < 75) {
        this.wallWetTimerS += this.dtS;
        if (this.wallWetTimerS > 30 && !this.wallWetPenalized) {
          this.wallWetPenalized = true;
          this.econWallWetEvents += 1;
          this.econDowntimePenaltyCny += Number(eCfg.wall_buildup_washout_cny ?? 35000);
        }
      } else if (tExh >= 78) {
        this.wallWetTimerS = 0;
        this.wallWetPenalized = false;
      }
      if (this.phase === 'PRODUCTION') {
        const dKg = Math.max(0, mPowder * scale) * (this.dtS / 3600);
        const valKg = Number(recipe.powder_value_cny_per_kg ?? 48);
        if (productStatus === 'OFF_SPEC_REWORK') {
          this.econOffSpecKg += dKg;
          this.econReworkLossCny += dKg * valKg * Number(eCfg.rework_loss_fraction ?? 0.35);
        } else {
          this.econOnSpecKg += dKg;
          this.econOnSpecCny += dKg * valKg;
        }
        const steamTons = (hpSteamFlowKgh / 1000) * (this.dtS / 3600);
        const elecKwh = Number(eCfg.base_fan_pump_kw ?? 185) * scale * (this.dtS / 3600);
        this.econEnergyCostCny += steamTons * Number(eCfg.steam_cost_cny_per_ton ?? 260) + elecKwh * Number(eCfg.electricity_cost_cny_per_kwh ?? 0.72);
      }
    }

    this.economicsState = {
      training_only: true,
      currency: String(eCfg.currency_symbol ?? 'CA$'),
      on_spec_powder_kg: roundN(this.econOnSpecKg, 2),
      off_spec_rework_kg: roundN(this.econOffSpecKg, 2),
      on_spec_value_cny: roundN(this.econOnSpecCny, 2),
      rework_loss_cny: roundN(this.econReworkLossCny, 2),
      energy_cost_cny: roundN(this.econEnergyCostCny, 2),
      downtime_penalty_cny: roundN(this.econDowntimePenaltyCny, 2),
      total_mistake_cost_cny: roundN(this.econReworkLossCny + this.econDowntimePenaltyCny, 2),
      trip_events: this.econTripEvents,
      wall_wet_events: this.econWallWetEvents,
    };

    // 10 core equipment running states
    if (this.phase === 'COLD_STANDBY') {
      for (const u of Object.values(this.equipmentUnits)) u.status = 'IDLE';
    } else if (this.hppTripped) {
      this.equipmentUnits.hpp.status = 'TRIPPED';
      this.equipmentUnits.feed_system.status = 'IDLE';
    } else {
      this.equipmentUnits.air_handling.status = this.mainIntakeFanRunning ? 'RUNNING' : 'IDLE';
      this.equipmentUnits.main_chamber.status = this.mainIntakeFanRunning ? 'RUNNING' : 'IDLE';
      this.equipmentUnits.sfb.status = this.sfbFanRunning ? 'RUNNING' : 'IDLE';
      this.equipmentUnits.vfb.status = this.vfbFansRunning ? 'RUNNING' : 'IDLE';
      this.equipmentUnits.cyclone.status = this.exhaustFanRunning ? 'RUNNING' : 'IDLE';
      this.equipmentUnits.fines_return.status = this.transportRunning ? 'RUNNING' : 'IDLE';
      this.equipmentUnits.powder_outlet.status = this.sifter1Running || this.sifter2Running ? 'RUNNING' : 'IDLE';
      this.equipmentUnits.feed_system.status = this.phase === 'PRODUCTION' || this.phase === 'WATER_RUN' ? 'RUNNING' : 'IDLE';
      this.equipmentUnits.hpp.status = this.hppRunning[this.activeHpp] ? 'RUNNING' : 'IDLE';
      this.equipmentUnits.nozzle_bank.status = nOpen > 0 ? 'RUNNING' : 'IDLE';
    }

    const splitOff = this.profile.chamber_sfb_extended.exhaust_tx_split_offset_c;
    const frCfg = this.profile.air_train.fan_room_supply;
    const fanRoomP = this.fanRoomFanRunning ? frCfg.nominal_room_pressure_mbar : 0;
    const fanRoomT = this.fanRoomFanRunning ? tAmb + frCfg.room_temp_offset_c : this.outsideTempC;
    const pChPa = pChMbar * 100;

    this.pv = {
      feed_flow_kgh: roundN(feedFlow * scale, 2),
      feed_ts_pct: roundN(feedTsActual, 2),
      feed_temp_c: roundN(feedTempActual, 2),
      balance_tank_level_pct: roundN(this.tankLevels[this.activeTank], 2),
      active_tank_level_pct: roundN(this.tankLevels[this.activeTank], 2),
      duplex_filter_dp_bar: roundN(duplexDp, 2),
      feed_density_kg_m3: roundN(feedDensity, 2),
      hpp_pressure_bar: roundN(Math.max(0, hppPress), 2),
      hpp_lube_oil_pressure_bar: roundN(this.hppLubeBar[this.activeHpp], 2),
      hpp_tripped: this.hppTripped,
      hpp_speed_pct: roundN(hppSpeedPct, 2),
      hpp_power_kw: roundN(hppPowerKw * scale, 2),
      safety_interlock_warn: this.safetyInterlockWarn,
      droplet_smd_um: roundN(atom.smd, 2),
      atomization_index: roundN(atom.atomIdx, 2),
      active_nozzles: atom.nActive,
      effective_cd: roundN(atom.effCd, 4),
      main_air_temp_c: roundN(mainAirTemp, 2),
      main_air_flow_kgh: roundN(mainAirFlow * scale, 1),
      exhaust_air_flow_kgh: roundN(mAirExh * scale, 1),
      chamber_pressure_mbar: roundN(pChMbar, 2),
      chamber_pressure_pa: roundN(pChPa, 2),
      chamber_pressure_mmh2o: roundN(pChPa / 9.80665, 2),
      exhaust_temp_c: roundN(tExh, 2),
      exhaust_temp_1_c: roundN(tExh + splitOff, 2),
      exhaust_temp_2_c: roundN(tExh - splitOff, 2),
      exhaust_rh_pct: roundN(clip(rhExh, 0, 100), 2),
      exhaust_dewpoint_c: roundN(tDew, 2),
      dewpoint_margin_c: roundN(dewMargin, 2),
      exhaust_humidity_g_kg: roundN(yExh * 1000, 2),
      wall_buildup_risk: this.wallBuildupRisk,
      sfb_air_temp_c: roundN(sfbAirTemp, 2),
      sfb_air_flow_kgh: roundN(sfbAirFlow * scale, 1),
      sfb_bed_temp_c: roundN(tPSfb, 2),
      sfb_lower_temp_c: roundN(sfbLower, 2),
      sfb_upper_temp_c: roundN(sfbUpper, 2),
      sfb_temp_diff_c: roundN(sfbDiff, 2),
      sfb_bed_dp_mbar: roundN(sfbDpPa / 100, 2),
      sfb_dp_pa: roundN(sfbDpPa, 1),
      vfb_air_flow_total_kgh: roundN(vfbFlow * scale, 1),
      vfb_z1_flow_kgh: roundN(mV1 * scale, 1),
      vfb_z2_flow_kgh: roundN(mV2 * scale, 1),
      vfb_z3_flow_kgh: roundN(mV3 * scale, 1),
      vfb_z1_temp_c: roundN(vfbZ1Temp, 2),
      vfb_z2_temp_c: roundN(vfbZ2Temp, 2),
      vfb_z3_temp_c: roundN(vfbZ3Temp, 2),
      chamber_exit_moisture_pct: roundN(xCh, 2),
      sfb_exit_moisture_pct: roundN(xSfb, 2),
      vfb_z1_moisture_pct: roundN(xV1, 2),
      vfb_z2_moisture_pct: roundN(xV2, 2),
      powder_moisture_pct: roundN(Math.max(0, xFinal), 2),
      powder_outlet_temp_c: roundN(tPOut, 2),
      cyclone_dp_pa: roundN(cycloneDpPa, 1),
      fines_return_flow_kgh: roundN(mFinesRet * scale, 2),
      fines_line_pressure_kpa: roundN(finesLineKpa, 2),
      fines_line_a_pressure_mbar: roundN(fPA, 2),
      fines_line_b_pressure_mbar: roundN(fPB, 2),
      fines_line_c_pressure_mbar: roundN(fPC, 2),
      bagfilter_dp_mbar: roundN(Math.max(0, bfDpMbar), 2),
      bagfilter_pulse_air_bar: roundN(pulseAirBar, 2),
      bagfilter_bottom_temp_c: roundN(this.bfBottomTempC, 2),
      bagfilter_outlet_temp_c: roundN(tBfOut, 2),
      bagfilter_outlet_rh_pct: roundN(rhBfOut, 2),
      outside_air_temp_c: roundN(this.outsideTempC, 2),
      fan_room_temp_c: roundN(fanRoomT, 2),
      fan_room_pressure_mbar: roundN(fanRoomP, 2),
      ambient_temp_c: roundN(tAmb, 2),
      ambient_rh_pct: roundN(rhAmb, 2),
    };

    this.quality = {
      dry_solids_kgh: roundN(mS * scale, 2),
      powder_production_kgh: roundN(mPowder * scale, 2),
      cumulative_powder_kg: roundN(this.cumulativePowderKg, 2),
      water_evaporation_kgh: roundN(mEvapTotal * scale, 2),
      cumulative_water_evap_kg: roundN(this.cumulativeWaterEvapKg, 2),
      stack_powder_loss_kgh: roundN(mStackLoss * scale, 2),
      mass_balance_error_kgh: massBalanceError * scale,
      heater_duty_main_kw: roundN(qMainKw * scale, 2),
      heater_steam_main_kw: roundN(qSteamMainKw * scale, 2),
      heat_recovery_duty_kw: roundN(qHrKw * scale, 2),
      heater_duty_total_kw: roundN(qTotalKw * scale, 2),
      chamber_heat_loss_kw: roundN(qLossKw * scale, 2),
      thermal_efficiency_pct: roundN(etaThermal, 2),
      specific_energy_kj_kg: roundN(specEnergy, 1),
      product_status: productStatus,
      training_only: true,
      reserved_metrics: {
        bulk_density_g_ml: { status: 'RESERVED_UNCALIBRATED', value: null, unit: 'g/mL', label_en: 'Bulk Density (Tapped)', label_zh: '振实堆密度' },
        particle_size_d50_um: { status: 'RESERVED_UNCALIBRATED', value: null, unit: 'µm', label_en: 'Particle Size D50', label_zh: '粉体中位粒径 D50' },
        insolubility_index_ml: { status: 'RESERVED_UNCALIBRATED', value: null, unit: 'mL', label_en: 'Insolubility Index (ADPI)', label_zh: '不溶度指数' },
        free_fat_pct: { status: 'RESERVED_UNCALIBRATED', value: null, unit: '%', label_en: 'Surface Free Fat', label_zh: '表面游离脂肪' },
      },
    };

    // Build structured V0.2 + V0.3 subsystem dicts
    this._lastThermalCache = {
      tAfterHr, qHrKw, qSteamMainKw, s1Pct, s2Pct, duplexDp, feedDensity, fPA, fPB, fPC,
      tBfOut, rhBfOut, mFinesRet, mStackLoss, sfbDpPa, sfbLower, sfbUpper, sfbDiff,
      yExhGKg: yExh * 1000, yBfGKg: yBf * 1000, tVfbExh,
    };
    this._rebuildV02Subsystems();
  }

  _rebuildV02Subsystems() {
    const atCfg = this.profile.air_train;
    const ftCfg = this.profile.feed_train;
    const chCfg = this.profile.chamber_sfb_extended;
    const vfbCfg = this.profile.vfb_zones;
    const recCfg = this.profile.recovery_train;
    const c = this._lastThermalCache;
    const scale = Number(this.capacityScale || 1.0);

    const feedFlow = this.channels.feed_flow_kgh.value;
    const mainAirFlow = this.channels.main_air_flow_kgh.value;
    const sfbAirFlow = this.channels.sfb_air_flow_kgh.value;
    const sfbAirTemp = this.channels.sfb_air_temp_c.value;
    const vfbFlow = this.channels.vfb_air_flow_total_kgh.value;
    const tIn = this.intakeTempC;

    this.airTrainState = {
      outside_temp_c: roundN(this.outsideTempC, 2),
      intake_temp_c: roundN(tIn, 2),
      intake_damper_open: this.intakeDamperOpen,
      xv101_open: Boolean(this.manualValves?.['XV-101'] ?? this.intakeDamperOpen),
      xv103_open: Boolean(this.manualValves?.['XV-103'] ?? this.mainSteamIsoOpen),
      xv501_open: Boolean(this.manualValves?.['XV-501A/B'] ?? this.stackDampersOpen),
      preheater_running: this.preheaterRunning,
      preheater_valve_pct: roundN(this.preheaterValvePct, 1),
      fan_room_fan_running: this.fanRoomFanRunning,
      fan_room_fan_vfd_pct: roundN(this.fanRoomFanRunning ? atCfg.fan_room_supply.nominal_vfd_pct : 0, 1),
      fan_room_pressure_mbar: roundN(this.fanRoomFanRunning ? atCfg.fan_room_supply.nominal_room_pressure_mbar : 0, 2),
      fan_room_temp_c: roundN(this.fanRoomFanRunning ? tIn + atCfg.fan_room_supply.room_temp_offset_c : this.outsideTempC, 2),
      main_intake_fan_running: this.mainIntakeFanRunning,
      main_intake_fan_vfd_pct: roundN(this.mainIntakeFanRunning ? clip((100 * mainAirFlow) / atCfg.main_air_intake_fan.rated_flow_kgh, 0, 100) : 0, 1),
      intake_rh_pct: roundN(this.profile.ambient.rh_pct, 1),
      heat_recovery_pump_running: this.heatRecoveryPumpRunning,
      heat_recovery_out_temp_c: roundN(c.tAfterHr, 2),
      heat_recovery_duty_kw: roundN(c.qHrKw * scale, 2),
      main_steam_iso_open: this.mainSteamIsoOpen,
      steam_valve_s1_pct: roundN(c.s1Pct, 1),
      steam_valve_s2_pct: roundN(c.s2Pct, 1),
      main_steam_duty_kw: roundN(c.qSteamMainKw * scale, 2),
      nozzle_protect_fan_running: this.nozzleProtectFanRunning,
      nozzle_protect_fan_vfd_pct: roundN(this.nozzleProtectFanRunning ? atCfg.nozzle_protect_fan.nominal_vfd_pct : 0, 1),
      nozzle_protect_damper_pct: roundN(this.nozzleProtectFanRunning ? atCfg.nozzle_protect_fan.nominal_damper_pct : 0, 1),
      nozzle_protect_temp_c: roundN(this.nozzleProtectFanRunning ? tIn + atCfg.nozzle_protect_fan.temp_offset_c : this.outsideTempC, 2),
    };

    const tanks = {};
    const transferPumps = {};
    const hpex = {};
    const duplexFilters = {};
    const hpps = {};
    const s1Ratio = ftCfg.hpp_pumps.stage1_pressure_ratio;

    for (const idx of [1, 2]) {
      const k = String(idx);
      const tkCfg = idx === 1 ? ftCfg.balance_tanks.tank_1 : ftCfg.balance_tanks.tank_2;
      const fpCfg = idx === 1 ? ftCfg.feed_transfer_pumps.fp_1 : ftCfg.feed_transfer_pumps.fp_2;
      const hxCfg = idx === 1 ? ftCfg.hpex_preheaters.hpex_1 : ftCfg.hpex_preheaters.hpex_2;
      const flCfg = idx === 1 ? ftCfg.duplex_strainers.flt_1 : ftCfg.duplex_strainers.flt_2;
      const hpCfg = idx === 1 ? ftCfg.hpp_pumps.hpp_1 : ftCfg.hpp_pumps.hpp_2;

      const tkValveKey = idx === 1 ? 'XV-201' : 'XV-202';
      const tkValveOpen = Boolean(this.manualValves?.[tkValveKey]);
      const isActTank = idx === this.activeTank && this.feedMedium === 'PRODUCT' && this.phase === 'PRODUCTION';
      const tkStatus = isActTank ? 'IN_USE' : this.tankLevels[idx] > 10 ? 'STANDBY' : 'IDLE';
      tanks[k] = {
        tag: tkCfg.tag,
        level_pct: roundN(this.tankLevels[idx], 2),
        status: tkStatus,
        agitator_running: this.tankAgitators[idx],
        agitator_vfd_pct: roundN(this.tankAgitators[idx] ? tkCfg.nominal_agitator_vfd_pct : 0, 1),
        outlet_valve_open: tkValveOpen,
        cip_spray_active: false,
        inflow_kgh: roundN(this.tankInflowsKgh[idx] * scale, 1),
      };

      const isActLine = idx === this.activeLine;
      const fpRun = this.transferPumpRunning[idx];
      const starved = isActLine && this.phase === 'PRODUCTION' && this.feedMedium === 'PRODUCT' && !tkValveOpen;
      const fpBar = fpRun ? (starved ? 0.85 : this.transferPumpBar[idx]) : 0;
      transferPumps[k] = {
        tag: fpCfg.tag,
        running: fpRun,
        vfd_pct: roundN(fpRun ? clip(25 + 0.015 * (isActLine ? feedFlow : 1500), 0, 100) : 0, 1),
        discharge_bar: roundN(fpBar, 2),
        flush_water_open: this.waterSupplyValveOpen && isActLine,
      };

      const hxRun = this.hpexRunning[idx];
      hpex[k] = {
        tag: hxCfg.tag,
        running: hxRun,
        hw_pump_running: hxRun,
        steam_valve_pct: roundN(hxRun ? hxCfg.nominal_steam_pct : 0, 1),
        water_pressure_bar: roundN(hxRun ? hxCfg.nominal_hw_pressure_bar : 0, 2),
        outlet_temp_c: roundN(hxRun && isActLine ? this.pv.feed_temp_c : this.hpexTempC[idx], 2),
      };

      let fIn = 0;
      let fDp = 0;
      let fOut = 0;
      let fFlow = 0;
      let fDens = 998;
      if (fpRun && isActLine) {
        fIn = fpBar;
        fDp = c.duplexDp;
        fOut = Math.max(0, fIn - fDp);
        fFlow = feedFlow * scale;
        fDens = c.feedDensity;
      } else if (fpRun) {
        fIn = fpBar;
        fDp = 0.2;
        fOut = Math.max(0, fIn - fDp);
        fDens = c.feedDensity;
      }
      duplexFilters[k] = {
        tag: flCfg.tag,
        inlet_bar: roundN(fIn, 2),
        outlet_bar: roundN(fOut, 2),
        dp_bar: roundN(fDp, 2),
        flow_kgh: roundN(fFlow, 1),
        density_kg_m3: roundN(fDens, 2),
      };

      const disBar = this.hppRunning[idx] ? this.hppDischargeBar[idx] : 0;
      hpps[k] = {
        tag: hpCfg.tag,
        running: this.hppRunning[idx],
        vfd_pct: roundN(this.hppVfdPct[idx], 1),
        lube_pump_running: this.hppLubeRunning[idx],
        cool_pump_running: this.hppCoolRunning[idx],
        lube_oil_bar: roundN(this.hppLubeBar[idx], 2),
        stage1_bar: roundN(disBar * s1Ratio, 2),
        stage2_bar: roundN(disBar, 2),
        discharge_bar: roundN(disBar, 2),
        manifold_temp_c: roundN(this.hppRunning[idx] ? this.pv.feed_temp_c + 1 : this.outsideTempC, 2),
        run_hours: roundN(this.hppRunHours[idx], 2),
        tripped: this.hppTrippedMap[idx],
      };
    }

    const isCollecting = this.phase === 'PRODUCTION' && this.quality?.product_status === 'OFF_SPEC_REWORK';
    const cipStatus = this.phase === 'COLD_STANDBY' ? 'FREE' : 'INTLOCK';
    const cipList = (this.profile.cip_programs || []).map((p) => ({
      id: p.id,
      label_en: p.label_en,
      label_zh: p.label_zh,
      status: cipStatus,
    }));

    this.feedTrainState = {
      active_tank: this.activeTank,
      active_line: this.activeLine,
      active_hpp: this.activeHpp,
      active_eva: this.activeEva,
      water_supply_valve_open: this.waterSupplyValveOpen,
      cip_active: this.cipActive,
      feed_medium: this.feedMedium,
      batch_feed_tons: roundN(this.batchFeedTons, 4),
      tanks,
      recovery_tank: {
        tag: this.profile.recovery_tank?.tag || 'TK-203',
        level_pct: roundN(this.recoveryTankLevelPct, 2),
        n2_blanket: Boolean(this.profile.recovery_tank?.n2_blanket ?? true),
        status: isCollecting ? 'COLLECTING' : 'IDLE',
        agitator_running: isCollecting,
      },
      cip_programs: cipList,
      transfer_pumps: transferPumps,
      hpex,
      duplex_filters: duplexFilters,
      hpps,
      nozzle_manifolds: {
        1: { tag: 'NZ-L1', lances: [...this.lances[1]], open_count: this.lances[1].filter(Boolean).length, cip_return_open: false },
        2: { tag: 'NZ-L2', lances: [...this.lances[2]], open_count: this.lances[2].filter(Boolean).length, cip_return_open: false },
      },
      auto_nozzle_mode: Boolean(this.setpoints.auto_nozzle_mode),
    };

    const sfbVfd = this.sfbFanRunning ? clip((100 * sfbAirFlow) / chCfg.sfb_fan_rated_flow_kgh, 0, 100) : 0;
    const sfbStm = this.mainSteamIsoOpen && this.sfbFanRunning ? clip((44 * Math.max(0, sfbAirTemp - tIn)) / 73, 0, 100) : 0;
    this.chamberSfbState = {
      chamber_pressure_mbar: this.pv.chamber_pressure_mbar,
      exhaust_temp_1_c: this.pv.exhaust_temp_1_c,
      exhaust_temp_2_c: this.pv.exhaust_temp_2_c,
      inspection_lamp_on: this.inspectionLampOn,
      sfb_fan_running: this.sfbFanRunning,
      sfb_fan_vfd_pct: roundN(sfbVfd, 1),
      sfb_steam_valve_pct: roundN(sfbStm, 1),
      sfb_bed_dp_mbar: this.pv.sfb_bed_dp_mbar,
      sfb_lower_temp_c: this.pv.sfb_lower_temp_c,
      sfb_upper_temp_c: this.pv.sfb_upper_temp_c,
      sfb_temp_diff_c: this.pv.sfb_temp_diff_c,
      sfb_rotary_valve_running: this.transportRunning,
      sfb_discharge_gate_pct: roundN(this.transportRunning ? chCfg.sfb_nominal_discharge_opening_pct : 0, 1),
    };

    const [mV1, mV2, mV3] = this._splitVfbFlows(vfbFlow);
    const zAb = vfbCfg.zone_ab;
    const zC = vfbCfg.zone_c;
    const zD = vfbCfg.zone_d;
    this.vfbZonesState = {
      vibrator_running: this.transportRunning,
      vibrator_vfd_pct: roundN(this.transportRunning ? vfbCfg.nominal_vibrator_vfd_pct : 0, 1),
      lecithin_dosing_enabled: this.lecithinEnabled && this.phase === 'PRODUCTION',
      zone_ab: {
        fan_running: this.vfbFansRunning,
        fan_vfd_pct: roundN(this.vfbFansRunning ? clip(zAb.nominal_fan_vfd_pct * (mV1 / zAb.nominal_flow_kgh), 0, 100) : 0, 1),
        steam_valve_pct: roundN(this.vfbHeatEnabled ? clip((zAb.nominal_steam_pct ?? 48) * Math.max(0, this.pv.vfb_z1_temp_c - tIn) / 58, 0, 100) : 0, 1),
        flow_kgh: roundN(mV1 * scale, 1),
        temp_c: this.pv.vfb_z1_temp_c,
        bed_dp_mbar: roundN(this.vfbFansRunning ? zAb.nominal_bed_dp_mbar * (mV1 / zAb.nominal_flow_kgh) ** 1.5 : 0, 2),
        exit_moisture_pct: this.pv.vfb_z1_moisture_pct,
      },
      zone_c: {
        fan_running: this.vfbFansRunning,
        fan_vfd_pct: roundN(this.vfbFansRunning ? clip(zC.nominal_fan_vfd_pct * (mV2 / zC.nominal_flow_kgh), 0, 100) : 0, 1),
        steam_valve_pct: roundN(this.vfbHeatEnabled ? clip((zC.nominal_steam_pct ?? 35) * Math.max(0, this.pv.vfb_z2_temp_c - tIn) / 38, 0, 100) : 0, 1),
        flow_kgh: roundN(mV2 * scale, 1),
        temp_c: this.pv.vfb_z2_temp_c,
        bed_dp_mbar: roundN(this.vfbFansRunning ? zC.nominal_bed_dp_mbar * (mV2 / zC.nominal_flow_kgh) ** 1.5 : 0, 2),
        exit_moisture_pct: this.pv.vfb_z2_moisture_pct,
      },
      zone_d: {
        fan_running: this.vfbFansRunning,
        fan_vfd_pct: roundN(this.vfbFansRunning ? clip(zD.nominal_fan_vfd_pct * (mV3 / zD.nominal_flow_kgh), 0, 100) : 0, 1),
        cw_valve_pct: roundN(this.vfbHeatEnabled ? clip((zD.nominal_cw_valve_pct ?? 42) * Math.max(0.2, (32 - this.pv.vfb_z3_temp_c) / 10), 0, 100) : 0, 1),
        flow_kgh: roundN(mV3 * scale, 1),
        temp_c: this.pv.vfb_z3_temp_c,
        bed_dp_mbar: roundN(this.vfbFansRunning ? zD.nominal_bed_dp_mbar * (mV3 / zD.nominal_flow_kgh) ** 1.5 : 0, 2),
        exit_moisture_pct: this.pv.powder_moisture_pct,
      },
      sifters: {
        1: { tag: vfbCfg.sifters.sf_1.tag, running: this.sifter1Running },
        2: { tag: vfbCfg.sifters.sf_2.tag, running: this.sifter2Running },
      },
    };

    const mAirExh = mainAirFlow + sfbAirFlow;
    const cyP = this.exhaustFanRunning ? recCfg.cyclones.primary_nominal_dp_mbar * (mAirExh / 42000) ** 2 : 0;
    const cyV = this.vfbFansRunning ? recCfg.cyclones.vfb_nominal_dp_mbar * (vfbFlow / 11000) ** 2 : 0;
    const cyPrimT = this.exhaustFanRunning ? roundN(this.pv.exhaust_temp_c - 1.2, 2) : roundN(this.outsideTempC, 2);
    const cyVfbT = this.vfbFansRunning ? roundN((c.tVfbExh ?? 51.8) - 0.8, 2) : roundN(this.outsideTempC, 2);
    const fl = recCfg.fines_transport_lines;
    this.recoveryTrainState = {
      exhaust_abs_humidity_g_kg: roundN(c.yExhGKg ?? 44.55, 2),
      cyclones: [
        { id: 1, tag: 'CY-1', role: 'PRIMARY', dp_mbar: roundN(cyP, 2), exit_temp_c: cyPrimT, rotary_valve_running: this.transportRunning },
        { id: 2, tag: 'CY-2', role: 'PRIMARY', dp_mbar: roundN(cyP, 2), exit_temp_c: cyPrimT, rotary_valve_running: this.transportRunning },
        { id: 3, tag: 'CY-3', role: 'PRIMARY', dp_mbar: roundN(cyP, 2), exit_temp_c: cyPrimT, rotary_valve_running: this.transportRunning },
        { id: 4, tag: 'CY-4', role: 'PRIMARY', dp_mbar: roundN(cyP, 2), exit_temp_c: cyPrimT, rotary_valve_running: this.transportRunning },
        { id: 5, tag: 'CY-5', role: 'VFB', dp_mbar: roundN(cyV, 2), exit_temp_c: cyVfbT, rotary_valve_running: this.transportRunning },
      ],
      rotary_valves: {
        'RV-1': this.transportRunning,
        'RV-2': this.transportRunning,
        'RV-3': this.transportRunning,
        'RV-4': this.transportRunning,
        'RV-5': this.transportRunning,
        'RV-6': this.transportRunning,
      },
      fines_lines: {
        line_a: {
          blower_tag: fl.line_a.blower_tag,
          running: this.transportRunning,
          vfd_pct: roundN(this.transportRunning ? fl.line_a.nominal_blower_vfd_pct : 0, 1),
          heater_temp_c: roundN(this.transportRunning ? fl.line_a.nominal_heater_temp_c : this.outsideTempC, 1),
          pressure_mbar: roundN(c.fPA, 2),
          divert: this.finesDivert.line_a,
          flow_kgh: roundN(c.mFinesRet * scale * fl.line_a.solids_share, 2),
        },
        line_b: {
          blower_tag: fl.line_b.blower_tag,
          running: this.transportRunning,
          vfd_pct: roundN(this.transportRunning ? fl.line_b.nominal_blower_vfd_pct : 0, 1),
          heater_temp_c: roundN(this.transportRunning ? fl.line_b.nominal_heater_temp_c : this.outsideTempC, 1),
          pressure_mbar: roundN(c.fPB, 2),
          divert: this.finesDivert.line_b,
          flow_kgh: roundN(c.mFinesRet * scale * fl.line_b.solids_share, 2),
        },
        line_c: {
          blower_tag: fl.line_c.blower_tag,
          running: this.transportRunning,
          vfd_pct: roundN(this.transportRunning ? fl.line_c.nominal_blower_vfd_pct : 0, 1),
          heater_temp_c: roundN(this.transportRunning ? fl.line_c.nominal_heater_temp_c : this.outsideTempC, 1),
          pressure_mbar: roundN(c.fPC, 2),
          divert: this.finesDivert.line_c,
          flow_kgh: roundN(c.mFinesRet * scale * fl.line_c.solids_share, 2),
        },
      },
      bag_filter: {
        tag: recCfg.bag_filter.tag,
        dp_mbar: this.pv.bagfilter_dp_mbar,
        pulse_air_bar: this.pv.bagfilter_pulse_air_bar,
        pulse_boost_active: Boolean(this.setpoints.bagfilter_pulse_boost),
        bottom_heater_running: this.bfBottomHeaterRunning,
        bottom_fan_running: this.bfBottomFanRunning,
        bottom_temp_c: this.pv.bagfilter_bottom_temp_c,
        outlet_temp_c: this.pv.bagfilter_outlet_temp_c,
        outlet_rh_pct: this.pv.bagfilter_outlet_rh_pct,
        outlet_abs_humidity_g_kg: roundN(c.yBfGKg ?? 38.2, 2),
        rework_rotary_running: this.transportRunning,
        rework_transport_running: this.transportRunning,
        rework_hopper_level_pct: roundN(this.reworkHopperLevelPct, 2),
        rework_flow_kgh: roundN(c.mStackLoss * scale, 2),
      },
      exhaust_fan: {
        tag: recCfg.exhaust_stack.fan_tag,
        running: this.exhaustFanRunning,
        vfd_pct: roundN(this.exhaustFanVfdPct, 1),
        stack_dampers_open: this.stackDampersOpen,
      },
    };
    this._refreshCopilot();
  }

  _refreshCopilot() {
    if (!this.pv) return;
    const cycle = Math.floor((24 * 60 + this.clock.sim_time_s) / 1800);
    if (cycle > this.lastLabQcCycle) {
      this.lastLabQcCycle = cycle;
      this.lastLabQcMoisturePct = roundN(Number(this.pv.powder_moisture_pct ?? 2.8), 2);
    }

    const sp = this.setpoints;
    const recipe = this._activeRecipe();
    const scale = Math.max(0.1, Number(this.capacityScale || 1));
    const inProd = this.phase === 'PRODUCTION';
    const xLive = Number(this.pv.powder_moisture_pct ?? 2.8);
    const tOutLive = Number(this.pv.powder_outlet_temp_c ?? 32.51);
    const unc = this.isCalibrated ? 0.06 : 0.16;
    const labAgeMin = roundN(((24 * 60 + this.clock.sim_time_s) % 1800) / 60, 1);

    const softSensor = {
      moisture_pct: roundN(xLive, 2),
      moisture_uncertainty_pct: unc,
      last_lab_qc_moisture_pct: roundN(this.lastLabQcMoisturePct, 2),
      lab_qc_age_min: labAgeMin,
      outlet_temp_est_c: roundN(tOutLive, 2),
    };

    const targetOpt = roundN(Number(recipe.moisture_max_pct ?? 3.4) - 0.25, 2);
    let risks = { nozzle_fouling_pct: 0, wall_wetting_pct: 0, bagfilter_plugging_pct: 0, energy_overdrying_pct: 0 };
    if (inProd) {
      const qNorm = Number(this.pv.feed_flow_kgh ?? 3000) / scale;
      const nAct = Math.max(1, Number(this.pv.active_nozzles ?? 6));
      const tsVal = Number(this.pv.feed_ts_pct ?? 48);
      const hppCfg = this.profile.empirical_model.hpp_atomization;
      const spec = this._getNozzleSpec(sp.nozzle_config);
      const fVisc = Math.max(0.5, 1 + hppCfg.viscosity_ts_slope * (tsVal - hppCfg.ts_ref_pct));
      const pClean = spec.k_nozzle * (qNorm / nAct) ** 2 * fVisc;
      const pAct = Number(this.pv.hpp_pressure_bar ?? 180);
      const nozRisk = this.pv.hpp_tripped ? 100 : clip(4 + Math.max(0, pAct - pClean) * 1.15 + Math.max(0, 92 - Number(this.pv.atomization_index ?? 100)) * 1.2, 0, 100);

      const tExh = Number(this.pv.exhaust_temp_c ?? 85);
      const rhExh = Number(this.pv.exhaust_rh_pct ?? 11.66);
      const dpMargin = Number(this.pv.dewpoint_margin_c ?? 46.59);
      const sfbDt = Number(this.pv.sfb_temp_diff_c ?? 5);
      const wallRisk = clip(6 + Math.max(0, 83 - tExh) * 7.5 + Math.max(0, rhExh - 13) * 6 + Math.max(0, 38 - dpMargin) * 2.5 + Math.max(0, sfbDt - 7) * 5, 0, 100);

      const bfCfg = this.profile.recovery_train.bag_filter;
      const mAirBfNorm = (Number(this.pv.exhaust_air_flow_kgh ?? 42000) + Number(this.pv.vfb_air_flow_total_kgh ?? 11000)) / scale;
      const bfClean = bfCfg.nominal_clean_dp_mbar * (Math.max(1000, mAirBfNorm) / bfCfg.nominal_air_flow_kgh) ** bfCfg.dp_flow_exp;
      const bfRisk = clip(
        8 + Math.max(0, Number(this.pv.bagfilter_dp_mbar ?? 0.9) - bfClean) * 32 + Math.max(0, 4.5 - Number(this.pv.bagfilter_pulse_air_bar ?? 5)) * 22 + Math.max(0, Number(this.pv.chamber_pressure_mbar ?? -1.2) + 0.4) * 35,
        0,
        100
      );
      const enRisk = clip(5 + Math.max(0, targetOpt - xLive) * 55 + Math.max(0, tExh - Number(sp.exhaust_temp_sp_c ?? 85) - 1.5) * 6.5, 0, 100);
      risks = {
        nozzle_fouling_pct: roundN(nozRisk, 1),
        wall_wetting_pct: roundN(wallRisk, 1),
        bagfilter_plugging_pct: roundN(bfRisk, 1),
        energy_overdrying_pct: roundN(enRisk, 1),
      };
    }

    let estSteamSav = 0;
    let estHourlyCad = 0;
    let estAnnualCad = 0;
    if (inProd && !this.pv.hpp_tripped && xLive < targetOpt - 0.08) {
      const gap = Math.min(1, targetOpt - xLive);
      estSteamSav = roundN(clip(gap * 5.2, 0.8, 4.5), 2);
      const pwdKgh = Number(this.quality?.powder_production_kgh ?? 1480 * scale);
      const stmTph = (Number(this.quality?.heater_duty_total_kw ?? 1946 * scale) * 3.6) / Math.max(100, Number(this.profile.utilities?.steam_latent_heat_kj_kg ?? 2015));
      estHourlyCad = roundN(stmTph * (estSteamSav / 100) * 58 + pwdKgh * (gap / 100) * 0.85 * 8.5, 2);
      estAnnualCad = Math.round(estHourlyCad * 6500);
    }

    const advisories = [];
    const addAdv = (severity, title_en, title_zh, detail_en, detail_zh, impact_en, impact_zh, suggested_action = null) => {
      advisories.push({ id: `adv_${String(advisories.length + 1).padStart(2, '0')}`, severity, title_en, title_zh, detail_en, detail_zh, impact_en, impact_zh, suggested_action });
    };

    if (!inProd) {
      addAdv('INFO', `Plant in ${this.phase} — Read-Only Startup Monitoring`, `当前处于 ${this.phase} 阶段 — 只读顺控监盘中`, 'Complete SOP startup sequences to enter Production and activate live moisture soft-sensor optimization.', '请按 SOP 顺控完成启机进入生产状态，随后自动激活实时水分软测量与节能优化建议。', 'Read-Only Standby', '只读待命', null);
    } else {
      if (this.pv.hpp_tripped || risks.nozzle_fouling_pct >= 35) {
        const sev = this.pv.hpp_tripped || Number(this.pv.hpp_pressure_bar) >= 235 ? 'CRITICAL' : 'WARNING';
        const nextNoz = sp.nozzle_config !== '7x_std' ? '7x_std' : '8x_std';
        addAdv(sev, 'Nozzle Fouling / High HPP Pressure Detected', '检测到喷嘴堵塞 / 高压泵压力偏高', `HPP discharge is ${this.pv.hpp_pressure_bar} bar (Atomization Index ${this.pv.atomization_index}). Open a clean standby nozzle lance to relieve backpressure.`, `当前高压泵出口压力 ${this.pv.hpp_pressure_bar} bar（雾化指数 ${this.pv.atomization_index}）。建议开启备用喷枪（${nextNoz}）泄压。`, 'Prevents CA$8,500+ unplanned washout', '避免超压跳车与非计划洗塔损失', { type: 'nozzle', payload: { nozzle_config: nextNoz }, label_en: `Preview: Switch Nozzle → ${nextNoz}`, label_zh: `仿真预演：切换喷嘴至 ${nextNoz}` });
      }
      if (risks.bagfilter_plugging_pct >= 35) {
        const sev = Number(this.pv.chamber_pressure_mbar) >= -0.2 || Number(this.pv.bagfilter_dp_mbar) >= 2.5 ? 'CRITICAL' : 'WARNING';
        addAdv(sev, 'Bag Filter Blinding & Chamber Vacuum Loss', '布袋除尘器压差飙升 / 主塔微负压丧失风险', `BF ΔP is ${this.pv.bagfilter_dp_mbar} mbar with Pulse Air ${this.pv.bagfilter_pulse_air_bar} bar (Chamber P = ${this.pv.chamber_pressure_mbar} mbar). Enable Pulse-Jet Boost immediately.`, `布袋压差已达 ${this.pv.bagfilter_dp_mbar} mbar，反吹气压 ${this.pv.bagfilter_pulse_air_bar} bar。建议立即开启布袋脉冲强吹。`, 'Restores safe negative draft (-1.2 mbar)', '恢复主塔安全微负压（-1.2 mbar）', { type: 'pulse_boost', payload: { enabled: true }, label_en: 'Preview: Enable BF Pulse Boost', label_zh: '仿真预演：开启布袋强吹' });
      }
      if (Number(this.pv.active_tank_level_pct ?? 60) <= 28) {
        addAdv(Number(this.pv.active_tank_level_pct) <= 16 ? 'CRITICAL' : 'WARNING', 'Active Balance Tank Depleting — Prepare Online Feed Shift', '运行平衡罐液位下降 — 建议执行在线切罐准备', `Active tank level is ${this.pv.active_tank_level_pct}%. Run FEED_SHIFT_INITIAL → FEED_SHIFT_ON before LOLO (6%) trip.`, `当前运行平衡罐液位 ${this.pv.active_tank_level_pct}%。请尽快执行在线切罐准备与切罐。`, 'Avoids involuntary Product-Off', '避免断料触发非计划停料切水', { type: 'sequence', payload: { sequence: 'FEED_SHIFT_INITIAL' }, label_en: 'Preview: Start FEED_SHIFT_INITIAL', label_zh: '仿真预演：启动切罐准备' });
      }
      if (Number(this.pv.hpp_lube_oil_pressure_bar ?? 3.5) <= 2.3) {
        addAdv(Number(this.pv.hpp_lube_oil_pressure_bar) <= 1.75 ? 'CRITICAL' : 'WARNING', 'Active HPP Lube Oil Low — Execute Bumpless Swap HPP', '运行高压泵润滑油压低 — 建议执行无扰动在线切泵', `Active HPP lube oil dropped to ${this.pv.hpp_lube_oil_pressure_bar} bar. Initiate SWAP_HPP cleanly.`, `运行高压泵润滑油压降至 ${this.pv.hpp_lube_oil_pressure_bar} bar，建议启动在线切泵（SWAP_HPP）。`, 'Protects HPP crankshaft & prevents trip', '保护高压泵曲轴并避免低油压跳车', { type: 'sequence', payload: { sequence: 'SWAP_HPP' }, label_en: 'Preview: Start SWAP_HPP', label_zh: '仿真预演：启动在线切泵' });
      }
      if (risks.wall_wetting_pct >= 35 || xLive > Number(recipe.moisture_max_pct ?? 3.4)) {
        const sev = Number(this.pv.exhaust_temp_c) <= 77 || xLive > Number(recipe.moisture_max_pct ?? 3.4) + 0.4 ? 'CRITICAL' : 'WARNING';
        const sug = this.controlMode === 'MANUAL'
          ? { type: 'mode', payload: { mode: 'AUTO' }, label_en: 'Preview: Switch to AUTO T_exh Control', label_zh: '仿真预演：切至排风温控 AUTO 模式' }
          : { type: 'setpoints', payload: { feed_flow_kgh: Math.max(1800, Math.round(sp.feed_flow_kgh - 250)) }, label_en: `Preview: Trim Feed SP → ${Math.max(1800, Math.round(sp.feed_flow_kgh - 250))} kg/h`, label_zh: `仿真预演：下调进料 SP 至 ${Math.max(1800, Math.round(sp.feed_flow_kgh - 250))} kg/h` };
        addAdv(sev, 'Chamber Wetting / High Moisture Risk', '主塔粘壁 / 成品水分偏高风险', `Exhaust Temp is ${this.pv.exhaust_temp_c}°C and Soft Sensor Moisture is ${xLive.toFixed(2)}% (Spec max ${recipe.moisture_max_pct}%).`, `排风温度 ${this.pv.exhaust_temp_c}°C，软测量水分 ${xLive.toFixed(2)}%（上限 ${recipe.moisture_max_pct}%）。`, 'Prevents wall buildup & off-spec rework', '防止塔壁结垢粘壁与不合格返工', sug);
      }
      if (tOutLive > Number(recipe.max_outlet_temp_c ?? 38) || Number(this.pv.vfb_air_flow_total_kgh ?? 11000) / scale < 8800) {
        const newVfb = Math.min(16000, Math.round(sp.vfb_air_flow_total_kgh + 2000));
        addAdv('WARNING', 'VFB Cooling / Fluidization Deficit', 'VFB 流化风量不足 / 出粉温度偏高', `Powder outlet temp is ${tOutLive.toFixed(1)}°C (Max ${recipe.max_outlet_temp_c}°C). Increase VFB air flow to restore Zone-D cooling.`, `出粉温度达 ${tOutLive.toFixed(1)}°C（上限 ${recipe.max_outlet_temp_c}°C），建议提高 VFB 总风量。`, 'Prevents silo caking & fat oxidation', '防止粉体热结块与脂肪氧化', { type: 'setpoints', payload: { vfb_air_flow_total_kgh: newVfb }, label_en: `Preview: Raise VFB Flow → ${newVfb} kg/h`, label_zh: `仿真预演：提高 VFB 风量至 ${newVfb} kg/h` });
      }
      if (estHourlyCad > 5 && !advisories.some((a) => a.severity === 'CRITICAL')) {
        const newQ = Math.min(4000, Math.round(sp.feed_flow_kgh + 120));
        addAdv('OPTIMIZE', `Over-Drying Detected — Save ~CA$${estAnnualCad.toLocaleString()}/yr`, `检测到轻微过干燥 — 预计年节省 ~CA$${estAnnualCad.toLocaleString()}`, `Soft Sensor moisture is ${xLive.toFixed(2)}% vs optimal target ${targetOpt.toFixed(2)}%. Gently raising Feed Flow saves ~${estSteamSav.toFixed(1)}% steam + moisture yield.`, `软测量水分 ${xLive.toFixed(2)}% 低于最优目标 ${targetOpt.toFixed(2)}%，微增进料量可节汽约 ${estSteamSav.toFixed(1)}% 并提升产率。`, `+CA$${estHourlyCad.toFixed(1)}/hr · ~${estSteamSav.toFixed(1)}% Steam Saving`, `+CA$${estHourlyCad.toFixed(1)}/小时 · 节汽约 ${estSteamSav.toFixed(1)}%`, { type: 'setpoints', payload: { feed_flow_kgh: newQ }, label_en: `Preview: Trim Feed SP → ${newQ} kg/h`, label_zh: `仿真预演：微增进料 SP 至 ${newQ} kg/h` });
      }
      if (!advisories.length) {
        addAdv('INFO', 'Process Optimal — Continuous Read-Only Monitoring', '当前工艺平稳 — 持续只读监测中', `Soft Sensor moisture (${xLive.toFixed(2)}% ±${unc.toFixed(2)}%), Chamber Vacuum (${this.pv.chamber_pressure_mbar} mbar), and BF ΔP (${this.pv.bagfilter_dp_mbar} mbar) are optimal.`, `软测量水分（${xLive.toFixed(2)}% ±${unc.toFixed(2)}%）、主塔微负压及布袋压差均处于理想区间。`, 'On-Spec & Energy Balanced', '水分达标且能耗均衡', null);
      }
    }

    this.copilotState = {
      mode: 'READ_ONLY_ADVISORY',
      plc_write_enabled: false,
      calibrated: this.isCalibrated,
      calibrated_dataset_name: this.calibratedDatasetName,
      soft_sensor: softSensor,
      risks,
      optimization: {
        target_moisture_opt_pct: targetOpt,
        est_steam_saving_pct: estSteamSav,
        est_annual_savings_cad: estAnnualCad,
        est_hourly_savings_cad: estHourlyCad,
      },
      advisories,
      opcua_connector: {
        status: 'SIMULATED_READ_ONLY',
        endpoint_template: OPCUA_ENDPOINT_TEMPLATE,
        access_mode: 'READ_ONLY',
        mapped_tags_count: OPCUA_TAG_MAP.length,
      },
    };
  }

  // -------------------------------------------------------------------------
  // Alarm Engine (All 18 V0.2 Alarms + ISA-18.2 State Shelving)
  // -------------------------------------------------------------------------

  _isTagActiveInPhase(tag) {
    if (this.phase === 'PRODUCTION') return [true, true];
    if (tag === 'active_tank_level_pct' || tag === 'bagfilter_pulse_air_bar') return [true, true];
    if (tag === 'hpp_pressure_bar') return [true, false];
    if (['chamber_pressure_mbar', 'bagfilter_dp_mbar', 'bagfilter_bottom_temp_c'].includes(tag)) {
      const ok = ['AIR_RUNNING', 'HEATED_READY', 'TRANSPORT_RUNNING', 'WATER_RUN'].includes(this.phase);
      return [ok, ok];
    }
    if (tag === 'duplex_filter_dp_bar' || tag === 'hpp_lube_oil_pressure_bar') {
      const ok = this.phase === 'WATER_RUN';
      return [ok, ok];
    }
    if (tag === 'main_air_temp_c') return [['HEATED_READY', 'TRANSPORT_RUNNING', 'WATER_RUN'].includes(this.phase), false];
    return [false, false];
  }

  _evaluateAlarms() {
    const simT = this.clock.sim_time_s;
    for (const [tag, spec] of Object.entries(this.profile.alarms || {})) {
      if (!(tag in this.pv)) continue;
      const val = Number(this.pv[tag]);
      const cur = this.activeAlarmsByTag[tag] || null;
      const [evalHi, evalLo] = this._isTagActiveInPhase(tag);
      let res = null;

      if (evalHi || evalLo) {
        if (tag === 'hpp_pressure_bar' && this.pv.hpp_tripped) {
          res = ['TRIP', Number(spec.trip_bar ?? 320)];
        } else {
          const db = Math.max(0, Number(spec.deadband ?? 0));
          const curSev = cur ? cur.severity : null;
          if (evalHi) {
            if (spec.hihi != null && (val >= spec.hihi || (curSev === 'HIHI' && val >= spec.hihi - db))) res = ['HIHI', Number(spec.hihi)];
            else if (spec.hi != null && (val >= spec.hi || ((curSev === 'HI' || curSev === 'HIHI') && val >= spec.hi - db))) res = ['HI', Number(spec.hi)];
          }
          if (!res && evalLo) {
            if (spec.lolo != null && (val <= spec.lolo || (curSev === 'LOLO' && val <= spec.lolo + db))) res = ['LOLO', Number(spec.lolo)];
            else if (spec.lo != null && (val <= spec.lo || ((curSev === 'LO' || curSev === 'LOLO') && val <= spec.lo + db))) res = ['LO', Number(spec.lo)];
          }
        }
      }

      if (!res) {
        if (cur) {
          cur.active = false;
          cur.cleared_sim_time_s = roundN(simT, 1);
          cur.value = roundN(val, 2);
          delete this.activeAlarmsByTag[tag];
          this._logEvent(
            'ALARM',
            'ALARM_CLEARED',
            `[CLEARED] ${cur.label_en} returned to normal (${val.toFixed(2)} ${cur.unit})`,
            `[恢复] ${cur.label_zh} 恢复正常（${val.toFixed(2)} ${cur.unit}）`,
            { alarm_id: cur.alarm_id, tag, value: roundN(val, 2) }
          );
        }
      } else {
        const [newSev, threshold] = res;
        const [detEn, detZh, guidEn, guidZh] = describeAlarmJs(tag, newSev, val, threshold, spec.unit || '');
        if (!cur || cur.severity !== newSev) {
          let wasAcked = false;
          if (cur) {
            cur.active = false;
            cur.cleared_sim_time_s = roundN(simT, 1);
            wasAcked = cur.acknowledged && SEVERITY_RANK[newSev] < SEVERITY_RANK[cur.severity];
          }
          this.alarmCounter += 1;
          const rec = {
            alarm_id: `alm_${String(this.alarmCounter).padStart(4, '0')}`,
            tag,
            subsystem: TAG_TO_SUBSYSTEM[tag] || 'main_chamber',
            label_en: spec.label_en,
            label_zh: spec.label_zh,
            severity: newSev,
            value: roundN(val, 2),
            threshold: roundN(threshold, 2),
            unit: spec.unit || '',
            active: true,
            acknowledged: wasAcked,
            raised_sim_time_s: roundN(simT, 1),
            cleared_sim_time_s: null,
            acked_sim_time_s: wasAcked ? roundN(simT, 1) : null,
            wall_timestamp: utcNowIso(),
            detail_en: detEn,
            detail_zh: detZh,
            guidance_en: guidEn,
            guidance_zh: guidZh,
          };
          this.activeAlarmsByTag[tag] = rec;
          this.alarmHistory.push(rec);
          this._logEvent(
            'ALARM',
            `ALARM_${newSev}`,
            `[${newSev}] ${rec.label_en} = ${val.toFixed(2)} ${rec.unit} (limit ${threshold.toFixed(2)})`,
            `[${newSev}] ${rec.label_zh} = ${val.toFixed(2)} ${rec.unit}（限值 ${threshold.toFixed(2)}）`,
            rec
          );
        } else {
          cur.value = roundN(val, 2);
          cur.detail_en = detEn;
          cur.detail_zh = detZh;
          cur.guidance_en = guidEn;
          cur.guidance_zh = guidZh;
        }
      }
    }

    // Aggregate per-equipment alarm levels
    for (const u of Object.values(this.equipmentUnits)) u.alarm_level = 'NORMAL';
    for (const rec of Object.values(this.activeAlarmsByTag)) {
      const u = this.equipmentUnits[rec.subsystem];
      if (!u) continue;
      if (['TRIP', 'HIHI', 'LOLO'].includes(rec.severity)) u.alarm_level = 'CRITICAL';
      else if (u.alarm_level !== 'CRITICAL') u.alarm_level = 'WARNING';
    }
  }

  _getAlarmSummary() {
    const active = Object.values(this.activeAlarmsByTag).sort(
      (a, b) => (SEVERITY_RANK[b.severity] || 0) - (SEVERITY_RANK[a.severity] || 0) || b.raised_sim_time_s - a.raised_sim_time_s
    );
    const unacked = active.filter((r) => !r.acknowledged).length;
    let highest = 'NORMAL';
    let bestRank = 0;
    for (const r of active) {
      const rk = SEVERITY_RANK[r.severity] || 0;
      if (rk > bestRank) {
        bestRank = rk;
        highest = r.severity;
      }
    }
    return { active: active.map((r) => ({ ...r })), unacknowledged_count: unacked, highest_severity: highest };
  }

  acknowledgeAlarms(alarmId = null, ackAll = false) {
    let count = 0;
    for (const rec of Object.values(this.activeAlarmsByTag)) {
      if (ackAll || (alarmId && rec.alarm_id === alarmId)) {
        if (!rec.acknowledged) {
          rec.acknowledged = true;
          rec.acked_sim_time_s = roundN(this.clock.sim_time_s, 1);
          count += 1;
          this._logEvent(
            'OPERATOR',
            'ALARM_ACK',
            `Acknowledged alarm ${rec.alarm_id} (${rec.label_en} ${rec.severity})`,
            `已确认报警 ${rec.alarm_id}（${rec.label_zh} ${rec.severity}）`,
            { alarm_id: rec.alarm_id, tag: rec.tag }
          );
        }
      }
    }
    return { acknowledged: count, alarms: this._getAlarmSummary() };
  }

  // -------------------------------------------------------------------------
  // Event Logger & Trend Recorder
  // -------------------------------------------------------------------------

  _logEvent(category, code, messageEn, messageZh, details = {}) {
    this.eventCounter += 1;
    this.events.push({
      event_id: `evt_${String(this.eventCounter).padStart(4, '0')}`,
      sim_time_s: roundN(this.clock.sim_time_s, 1),
      wall_timestamp: utcNowIso(),
      category,
      code,
      message_en: messageEn,
      message_zh: messageZh,
      details: deepClone(details),
    });
    if (this.events.length > 2000) this.events.shift();
  }

  _recordTrendPoint() {
    const pt = {
      sim_time_s: roundN(this.clock.sim_time_s, 1),
      exhaust_temp_c: this.pv.exhaust_temp_c,
      exhaust_temp_sp_c: this.setpoints.exhaust_temp_sp_c,
      exhaust_rh_pct: this.pv.exhaust_rh_pct,
      powder_moisture_pct: this.pv.powder_moisture_pct,
      chamber_exit_moisture_pct: this.pv.chamber_exit_moisture_pct,
      sfb_exit_moisture_pct: this.pv.sfb_exit_moisture_pct,
      powder_outlet_temp_c: this.pv.powder_outlet_temp_c,
      hpp_pressure_bar: this.pv.hpp_pressure_bar,
      atomization_index: this.pv.atomization_index,
      feed_flow_kgh: this.pv.feed_flow_kgh,
      feed_ts_pct: this.pv.feed_ts_pct,
      main_air_temp_c: this.pv.main_air_temp_c,
      sfb_air_temp_c: this.pv.sfb_air_temp_c,
      vfb_air_flow_total_kgh: this.pv.vfb_air_flow_total_kgh,
      chamber_pressure_mbar: this.pv.chamber_pressure_mbar,
      bagfilter_dp_mbar: this.pv.bagfilter_dp_mbar,
      bagfilter_pulse_air_bar: this.pv.bagfilter_pulse_air_bar,
      active_tank_level_pct: this.pv.active_tank_level_pct,
      hpp_lube_oil_pressure_bar: this.pv.hpp_lube_oil_pressure_bar,
      sfb_temp_diff_c: this.pv.sfb_temp_diff_c,
      feed_density_kg_m3: this.pv.feed_density_kg_m3,
      powder_production_kgh: this.quality.powder_production_kgh,
      product_status: this.quality.product_status,
    };
    if (this.trends.length && Math.abs(this.trends[this.trends.length - 1].sim_time_s - pt.sim_time_s) < 1e-6) {
      this.trends[this.trends.length - 1] = pt;
    } else {
      this.trends.push(pt);
      if (this.trends.length > 3600) this.trends.shift();
    }
  }

  // -------------------------------------------------------------------------
  // Recovery Tracking & 100-Point Assessment Engine
  // -------------------------------------------------------------------------

  _faultOnsetS() {
    const faults = this.scenarios[this.currentScenarioId]?.faults || [];
    if (!faults.length) return 0;
    return Math.min(...faults.map((f) => Number(f.trigger_time_s ?? 0)));
  }

  _updateRecovery(simT, dt) {
    const sc = this.scenarios[this.currentScenarioId];
    if (!sc?.is_training_case) return;
    const vars = sc.recovery_targets?.variables || {};
    const keys = Object.keys(vars);
    if (!keys.length) return;

    let allOk = true;
    const okMap = {};
    for (const k of keys) {
      const b = vars[k];
      const v = this.pv[k];
      const ok = v != null && Number(v) >= Number(b.min) && Number(v) <= Number(b.max);
      okMap[k] = ok;
      if (!ok) allOk = false;
    }

    const faults = sc.faults || [];
    if (faults.length) {
      const earliest = Math.min(...faults.map((f) => Number(f.trigger_time_s ?? 0)));
      const fullFault = Math.max(...faults.map((f) => Number(f.trigger_time_s ?? 0) + Number(f.ramp_duration_s ?? 0)));
      if (simT >= earliest && !allOk) this.excursionObserved = true;
      if (simT < fullFault) return;
      if (!(this.firstValidActionS != null || this.excursionObserved)) return;
    }

    for (const k of keys) {
      if (okMap[k]) {
        this.perVarHoldS[k] = (this.perVarHoldS[k] || 0) + dt;
        this.perVarMaxHoldS[k] = Math.max(this.perVarMaxHoldS[k] || 0, this.perVarHoldS[k]);
      } else {
        this.perVarHoldS[k] = 0;
      }
    }

    if (allOk) {
      this.recoveryHoldProgressS += dt;
      this.maxRecoveryHoldS = Math.max(this.maxRecoveryHoldS, this.recoveryHoldProgressS);
    } else {
      this.recoveryHoldProgressS = 0;
    }

    const holdTarget = Number(sc.recovery_targets?.hold_duration_s ?? 45);
    if (!this.recovered && this.recoveryHoldProgressS >= holdTarget) {
      this.recovered = true;
      this.recoveredAtSimTimeS = simT;
      this._logEvent(
        'SCENARIO',
        'RECOVERY_ACHIEVED',
        `Target parameters held continuously in spec for ${holdTarget} s!`,
        `关键工艺参数已连续稳定在合格带内达到 ${holdTarget} 秒！`,
        { sim_time_s: simT }
      );
    }
  }

  _noteValidSequenceInitiated(seq) {
    const sc = this.scenarios[this.currentScenarioId];
    if (!sc?.is_training_case) return;
    const primParams = new Set((sc.expected_actions?.primary_strategies || []).map((p) => p.param));
    const relevant =
      ((seq === 'FEED_SHIFT_INITIAL' || seq === 'FEED_SHIFT_ON') && primParams.has('active_tank')) ||
      (seq === 'SWAP_HPP' && primParams.has('active_hpp'));
    if (relevant && this.clock.sim_time_s >= this._faultOnsetS() && this.firstValidActionS == null) {
      this.firstValidActionS = this.clock.sim_time_s;
    }
  }

  _checkActionRule(rule, oldVal, newVal) {
    const param = rule.param;
    if ('expected_value' in rule) {
      const v = param === 'control_mode' ? this.controlMode : newVal;
      const ok = v === rule.expected_value;
      return [ok, ok];
    }
    if ('expected_values' in rule) {
      const v = param === 'control_mode' ? this.controlMode : newVal;
      const ok = rule.expected_values.includes(v);
      return [ok, ok];
    }
    const dir = rule.direction;
    const minDelta = Number(rule.min_delta ?? 0);
    const maxSafe = rule.max_safe_delta;
    const baseVal = Number(this.baselineSetpoints[param] ?? oldVal);
    const curVal = Number(this.setpoints[param] ?? newVal);
    const netDelta = curVal - baseVal;
    const stepDelta = Number(newVal) - Number(oldVal);
    let movingRight = false;
    let mag = 0;
    if (dir === 'decrease') {
      movingRight = stepDelta < -1e-6 || netDelta <= -minDelta;
      mag = -netDelta;
    } else if (dir === 'increase') {
      movingRight = stepDelta > 1e-6 || netDelta >= minDelta;
      mag = netDelta;
    } else return [false, false];

    let matched = mag >= minDelta - 1e-6;
    if (matched && maxSafe != null) matched = mag <= Number(maxSafe) + 1e-6;
    return [matched, movingRight];
  }

  _recordOperatorAction(param, oldVal, newVal) {
    this.totalControlChanges += 1;
    const sc = this.scenarios[this.currentScenarioId];
    if (!sc?.is_training_case) return;
    const faultOnset = this._faultOnsetS();
    const simT = this.clock.sim_time_s;

    for (const strat of sc.expected_actions?.primary_strategies || []) {
      let matched = false;
      let movingRight = false;
      if (strat.param === 'bagfilter_pulse_boost' && param === 'bagfilter_pulse_air_sp_bar') {
        if (Number(newVal) >= 4.8) [matched, movingRight] = [true, true];
        else continue;
      } else if (strat.param !== param) continue;
      else [matched, movingRight] = this._checkActionRule(strat, oldVal, newVal);

      if (movingRight && simT >= faultOnset && this.firstValidActionS == null) this.firstValidActionS = simT;
      if (matched && !this.fulfilledPrimaries[strat.id]) {
        this.fulfilledPrimaries[strat.id] = {
          id: strat.id,
          param: strat.param,
          points: Number(strat.points ?? 20),
          sim_time_s: roundN(simT, 1),
          description_en: strat.description_en || '',
          description_zh: strat.description_zh || '',
        };
      }
    }

    for (const sec of sc.expected_actions?.secondary_actions || []) {
      if (sec.param !== param) continue;
      const [matched, movingRight] = this._checkActionRule(sec, oldVal, newVal);
      if (movingRight && simT >= faultOnset && this.firstValidActionS == null) this.firstValidActionS = simT;
      if (matched) {
        this.fulfilledSecondaries[sec.id] = {
          id: sec.id,
          param,
          points: Number(sec.points ?? 5),
          sim_time_s: roundN(simT, 1),
          description_en: sec.description_en || '',
          description_zh: sec.description_zh || '',
        };
      }
    }

    for (const trap of sc.wrong_actions || []) {
      if (trap.param !== param) continue;
      let hit = false;
      if ('forbidden_values' in trap) hit = trap.forbidden_values.includes(newVal);
      else {
        const thresh = Number(trap.threshold_delta ?? 0);
        const baseVal = Number(this.baselineSetpoints[param] ?? newVal);
        const curVal = Number(this.setpoints[param] ?? newVal);
        const net = curVal - baseVal;
        if (trap.direction === 'increase') hit = net >= thresh - 1e-6;
        else if (trap.direction === 'decrease') hit = -net >= thresh - 1e-6;
      }
      if (hit && !this.triggeredWrongActions[trap.id]) {
        this.triggeredWrongActions[trap.id] = {
          id: trap.id,
          param,
          sim_time_s: roundN(simT, 1),
          penalty_points: Number(trap.penalty_points ?? 10),
          description_en: trap.description_en || '',
          description_zh: trap.description_zh || '',
          value: newVal,
        };
      }
    }
  }

  _updateAssessmentStep(simT, dt) {
    const sc = this.scenarios[this.currentScenarioId];
    if (!sc?.is_training_case) return;
    if (this.pv.hpp_tripped) this.hppTripOccurred = true;
    if (this.tankRunDryTriggered) this.tankRunDryOccurred = true;
    if (this.hppLubeTripped) this.hppLubeTripOccurred = true;

    const faultOnset = this._faultOnsetS();
    const pen = this.rules.dimensions?.production_stability?.scoring?.penalties || {};
    const hihiGrace = Number(pen.hihi_lolo_grace_s ?? 30);

    if (simT >= faultOnset && this.quality.product_status === 'OFF_SPEC_REWORK') {
      this.offSpecAfterFaultS += dt;
    }
    if (simT >= faultOnset + hihiGrace) {
      const hasCrit = Object.values(this.activeAlarmsByTag).some((r) => ['TRIP', 'HIHI', 'LOLO'].includes(r.severity));
      if (hasCrit) this.hihiLoloAfterGraceS += dt;
      if (Number(this.pv.exhaust_temp_c) < 75) this.wallBuildupAfterGraceS += dt;
      if (Number(this.pv.chamber_pressure_mbar) > 0) this.positiveChamberPressureS += dt;
    }
  }

  submitDiagnosis(diagnosisId) {
    const item = this.diagnosisCatalog.find((d) => d.id === diagnosisId);
    if (!item) throw new Error(`Unknown diagnosis_id '${diagnosisId}'`);

    this.diagnosisAttempts += 1;
    this.diagnosisSubmitted = true;
    this.lastDiagnosisId = diagnosisId;

    const sc = this.scenarios[this.currentScenarioId];
    const diagCfg = sc?.diagnosis || {};
    const isCorrect = diagCfg.correct_root_cause != null && diagnosisId === diagCfg.correct_root_cause;
    const isSameSub = diagCfg.related_subsystem != null && item.subsystem === diagCfg.related_subsystem;

    this.diagnosisHistory.push({
      attempt: this.diagnosisAttempts,
      sim_time_s: roundN(this.clock.sim_time_s, 1),
      diagnosis_id: diagnosisId,
      subsystem: item.subsystem,
      is_correct: isCorrect,
      is_same_subsystem: isSameSub,
    });

    this._logEvent(
      'OPERATOR',
      'DIAGNOSIS_SUBMITTED',
      `Submitted root-cause diagnosis: ${item.label_en}`,
      `提交异常根因诊断：${item.label_zh}`,
      { diagnosis_id: diagnosisId, attempts: this.diagnosisAttempts }
    );

    return {
      accepted: true,
      attempts: this.diagnosisAttempts,
      submitted_id: diagnosisId,
      message_en: `Diagnosis recorded (attempt #${this.diagnosisAttempts}): ${item.label_en}.`,
      message_zh: `已提交根因诊断（第 ${this.diagnosisAttempts} 次）：${item.label_zh}。`,
    };
  }

  finishTraining(reason = 'MANUAL_SUBMIT') {
    this.clock.running = false;
    if (this.isExamActive) {
      this.examStatus = 'COMPLETED';
      this.isExamActive = false;
    }
    const sc = this.scenarios[this.currentScenarioId];
    const dimsCfg = this.rules.dimensions;

    const d1 = this._scoreAnomalyId(dimsCfg.anomaly_identification, sc);
    const d2 = this._scoreActionSelection(dimsCfg.action_selection, sc);
    const d3 = this._scoreParamRecovery(dimsCfg.parameter_recovery, sc);
    const d4 = this._scoreResponseTime(dimsCfg.response_time, sc);
    const d5 = this._scoreProdStability(dimsCfg.production_stability);

    const totalScore = roundN(d1.score + d2.score + d3.score + d4.score + d5.score, 1);
    const maxScore = Number(this.rules.rubric_meta?.total_points ?? 100);
    const scale = [...(this.rules.grading_scale || [])].sort((a, b) => b.min_score - a.min_score);
    const gradeInfo = scale.find((g) => totalScore >= g.min_score) || { grade: 'F', label_en: 'Unsatisfactory', label_zh: '不合格' };

    const dimensions = {
      anomaly_identification: d1,
      action_selection: d2,
      parameter_recovery: d3,
      response_time: d4,
      production_stability: d5,
    };
    const recommendations = this._buildRecommendations(dimensions, sc);

    const faultOnset = this._faultOnsetS();
    const reactionTime = this.firstValidActionS != null ? roundN(Math.max(0, this.firstValidActionS - faultOnset), 1) : null;
    const recoveryTime = this.recovered && this.recoveredAtSimTimeS != null ? roundN(Math.max(0, this.recoveredAtSimTimeS - faultOnset), 1) : null;

    this.reportCounter += 1;
    const dTag = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const reportId = `rpt_${dTag}_${String(this.reportCounter).padStart(3, '0')}`;

    const rec = this._activeRecipe();
    const tmpl = this.profile.tower_templates?.catalog?.[this.towerTemplateId] || {};
    const report = {
      report_id: reportId,
      training_only: true,
      generated_at: utcNowIso(),
      operator_name: this.operatorName,
      scenario_id: sc.id,
      scenario_code: sc.code || sc.id,
      scenario_title_en: sc.title_en || sc.id,
      scenario_title_zh: sc.title_zh || sc.id,
      plant_context: {
        recipe_id: this.recipeId,
        recipe_label_en: rec.label_en || this.recipeId,
        recipe_label_zh: rec.label_zh || this.recipeId,
        tower_template_id: this.towerTemplateId,
        tower_label_en: tmpl.label_en || this.towerTemplateId,
        tower_label_zh: tmpl.label_zh || this.towerTemplateId,
        capacity_scale: roundN(this.capacityScale, 3),
      },
      economics: deepClone(this.economicsState),
      total_score: totalScore,
      max_score: maxScore,
      grade: gradeInfo.grade,
      grade_label_en: gradeInfo.label_en,
      grade_label_zh: gradeInfo.label_zh,
      dimensions,
      metrics: {
        exam_duration_s: roundN(this.clock.sim_time_s, 1),
        fault_onset_s: roundN(faultOnset, 1),
        first_valid_action_s: this.firstValidActionS != null ? roundN(this.firstValidActionS, 1) : null,
        reaction_time_s: reactionTime,
        recovery_time_s: recoveryTime,
        recovered: this.recovered,
        correct_root_cause: sc.diagnosis?.correct_root_cause || null,
        submitted_diagnosis: this.lastDiagnosisId,
        diagnosis_attempts: this.diagnosisAttempts,
        hpp_trip_occurred: this.hppTripOccurred,
        tank_run_dry_occurred: this.tankRunDryOccurred,
        hpp_lube_trip_occurred: this.hppLubeTripOccurred,
        positive_chamber_pressure_s: roundN(this.positiveChamberPressureS, 1),
        total_control_changes: this.totalControlChanges,
      },
      wrong_actions: Object.values(this.triggeredWrongActions),
      action_timeline: deepClone(this.events),
      trend_summary: this.trends.slice(-20),
      recommendations,
    };

    this.reports[reportId] = report;
    this.reportOrder.push(reportId);
    this.latestReportId = reportId;
    this._logEvent(
      'SCENARIO',
      'EXAM_FINISHED',
      `Assessment completed (${reason}): ${report.total_score}/${report.max_score} (Grade ${report.grade})`,
      `培训考核完成（${reason}）：总分 ${report.total_score}/${report.max_score}（等级 ${report.grade}）`,
      { report_id: reportId, total_score: report.total_score, grade: report.grade }
    );
    return deepClone(report);
  }

  _dimEntry(score, maxPts, cfg, detailEn, detailZh) {
    return {
      score: roundN(score, 1),
      max: roundN(maxPts, 1),
      label_en: cfg.label_en || '',
      label_zh: cfg.label_zh || '',
      detail_en: detailEn,
      detail_zh: detailZh,
    };
  }

  _scoreAnomalyId(cfg, sc) {
    const maxPts = Number(cfg.max_points);
    const s = cfg.scoring;
    if (!sc.is_training_case) return this._dimEntry(maxPts, maxPts, cfg, 'Sandbox mode.', '自由探索模式。');
    let score = Number(s.incorrect_or_missing);
    let en = 'No root-cause diagnosis submitted.';
    let zh = '未提交异常根因诊断。';
    const firstOk = this.diagnosisHistory.find((h) => h.is_correct);
    if (firstOk) {
      if (firstOk.attempt === 1) {
        score = Number(s.correct_first_attempt);
        en = `Correct root cause identified on first attempt (${firstOk.diagnosis_id}).`;
        zh = `首次提交即准确识别故障根因（${firstOk.diagnosis_id}）。`;
      } else if (firstOk.attempt === 2) {
        score = Number(s.correct_second_attempt);
        en = `Correct root cause on attempt #2 (${firstOk.diagnosis_id}).`;
        zh = `第 2 次尝试准确识别故障根因（${firstOk.diagnosis_id}）。`;
      } else {
        score = Number(s.correct_later_attempt);
        en = `Correct root cause on attempt #${firstOk.attempt}.`;
        zh = `第 ${firstOk.attempt} 次尝试识别故障根因。`;
      }
    } else if (this.diagnosisHistory.some((h) => h.is_same_subsystem)) {
      score = Number(s.same_subsystem_partial);
      en = 'Related subsystem identified, exact cause differed.';
      zh = '定位到了相关子系统，具体根因略有偏差。';
    }
    return this._dimEntry(Math.min(maxPts, score), maxPts, cfg, en, zh);
  }

  _scoreActionSelection(cfg, sc) {
    const maxPts = Number(cfg.max_points);
    const s = cfg.scoring;
    if (!sc.is_training_case) return this._dimEntry(maxPts, maxPts, cfg, 'Sandbox mode.', '自由探索模式。');
    const useSum = (s.allow_primary_strategy_sum_override !== false && sc.expected_actions?.primary_logic === 'sum') || !s.allow_primary_strategy_or_logic;
    let primPts = 0;
    const counted = new Set();
    const primList = Object.values(this.fulfilledPrimaries);
    if (primList.length) {
      if (useSum) {
        primPts = Math.min(maxPts, primList.reduce((acc, x) => acc + x.points, 0));
        primList.forEach((x) => counted.add(x.param));
      } else {
        const best = primList.reduce((a, b) => (b.points > a.points ? b : a), primList[0]);
        primPts = best.points;
        counted.add(best.param);
      }
    }
    let secRaw = 0;
    for (const sec of Object.values(this.fulfilledSecondaries)) {
      if (!counted.has(sec.param)) secRaw += sec.points;
    }
    const secPts = Math.min(Number(s.max_secondary_bonus ?? 5), secRaw);
    const pen = Math.min(
      Number(s.wrong_action_penalty_cap ?? 20),
      Object.values(this.triggeredWrongActions).reduce((a, w) => a + w.penalty_points, 0)
    );
    const score = clip(primPts + secPts - pen, Number(s.min_dimension_score ?? 0), maxPts);
    return this._dimEntry(
      score,
      maxPts,
      cfg,
      `Primary: +${primPts.toFixed(1)}; Secondary: +${secPts.toFixed(1)}${pen > 0 ? `; Penalties: -${pen.toFixed(1)}` : ''}`,
      `核心动作 +${primPts.toFixed(1)}；辅助微调 +${secPts.toFixed(1)}${pen > 0 ? `；误操作扣分 -${pen.toFixed(1)}` : ''}`
    );
  }

  _scoreParamRecovery(cfg, sc) {
    const maxPts = Number(cfg.max_points);
    const s = cfg.scoring;
    const targets = sc.recovery_targets?.variables || {};
    const keys = Object.keys(targets);
    if (!sc.is_training_case || !keys.length) return this._dimEntry(maxPts, maxPts, cfg, 'Sandbox mode.', '自由探索模式。');
    const holdTarget = Math.max(1, Number(sc.recovery_targets?.hold_duration_s ?? 45));
    let holdFrac = 1.0;
    if (!this.recovered) {
      const simFrac = Math.min(1, this.maxRecoveryHoldS / holdTarget);
      const avgVar = keys.reduce((a, k) => a + Math.min(1, (this.perVarMaxHoldS[k] || 0) / holdTarget), 0) / keys.length;
      holdFrac = 0.55 * simFrac + 0.45 * avgVar;
    }
    let inBandCount = 0;
    const fScores = keys.map((k) => {
      const lo = Number(targets[k].min);
      const hi = Number(targets[k].max);
      const val = Number(this.pv[k] ?? 0);
      const margin = Number(s.near_band_partial_margin_ratio ?? 0.25) * Math.max(1e-6, hi - lo);
      if (val >= lo && val <= hi) {
        inBandCount += 1;
        return 1.0;
      }
      if (val >= lo - margin && val <= hi + margin) return Number(s.near_band_partial_credit ?? 0.4);
      return 0.0;
    });
    const finalFrac = fScores.reduce((a, b) => a + b, 0) / keys.length;
    const score = maxPts * (Number(s.full_recovery_and_hold_weight ?? 0.7) * holdFrac + Number(s.final_in_band_weight ?? 0.3) * finalFrac);
    return this._dimEntry(
      score,
      maxPts,
      cfg,
      `Recovered: ${this.recovered ? 'YES' : 'NO'} (hold ${this.maxRecoveryHoldS.toFixed(0)}/${holdTarget}s); In-band: ${inBandCount}/${keys.length}`,
      `稳态达标：${this.recovered ? '已达标' : '未达标'}（持续 ${this.maxRecoveryHoldS.toFixed(0)}/${holdTarget}秒）；合格项：${inBandCount}/${keys.length}`
    );
  }

  _scoreResponseTime(cfg, sc) {
    const maxPts = Number(cfg.max_points);
    const s = cfg.scoring;
    const bm = sc.time_benchmarks_s;
    if (!sc.is_training_case || !bm) return this._dimEntry(maxPts, maxPts, cfg, 'Sandbox mode.', '自由探索模式。');
    const faultOnset = this._faultOnsetS();
    const tExc = Number(bm.excellent_action_s ?? 30);
    const tGood = Number(bm.good_action_s ?? 60);
    const tAcc = Number(bm.acceptable_action_s ?? 120);
    const tRecT = Number(bm.target_recovery_s ?? 180);

    let actRatio = 0;
    let actStr = 'N/A';
    if (this.firstValidActionS != null) {
      const dtAct = Math.max(0, this.firstValidActionS - faultOnset);
      actStr = `${dtAct.toFixed(1)}s`;
      const fc = s.first_action_curve || {};
      const rE = Number(fc.excellent_ratio ?? 1);
      const rG = Number(fc.good_ratio ?? 0.75);
      const rA = Number(fc.acceptable_ratio ?? 0.4);
      const rF = Number(fc.late_floor_ratio ?? 0.1);
      if (dtAct <= tExc) actRatio = rE;
      else if (dtAct <= tGood) actRatio = lerp(dtAct, tExc, tGood, rE, rG);
      else if (dtAct <= tAcc) actRatio = lerp(dtAct, tGood, tAcc, rG, rA);
      else if (dtAct <= 2 * tAcc) actRatio = lerp(dtAct, tAcc, 2 * tAcc, rA, rF);
      else actRatio = rF;
    }

    let recRatio = 0;
    let recStr = 'Unrecovered';
    if (this.recovered && this.recoveredAtSimTimeS != null) {
      const dtRec = Math.max(0, this.recoveredAtSimTimeS - faultOnset);
      recStr = `${dtRec.toFixed(1)}s`;
      const rc = s.full_recovery_curve || {};
      const rT = Number(rc.within_target_ratio ?? 1);
      const r15 = Number(rc.within_1_5x_target_ratio ?? 0.55);
      if (dtRec <= tRecT) recRatio = rT;
      else if (dtRec <= 1.5 * tRecT) recRatio = lerp(dtRec, tRecT, 1.5 * tRecT, rT, r15);
      else recRatio = lerp(dtRec, 1.5 * tRecT, 2.5 * tRecT, r15, 0.15);
    }

    const score = maxPts * (Number(s.first_action_weight ?? 0.6) * actRatio + Number(s.full_recovery_weight ?? 0.4) * recRatio);
    return this._dimEntry(score, maxPts, cfg, `First action: ${actStr}; Recovery: ${recStr}`, `首次有效干预：${actStr}；完全恢复：${recStr}`);
  }

  _scoreProdStability(cfg) {
    const maxPts = Number(cfg.max_points);
    const s = cfg.scoring;
    const pen = s.penalties || {};
    let ded = 0;
    const en = [];
    const zh = [];
    if (this.hihiLoloAfterGraceS > 0) {
      const p = (this.hihiLoloAfterGraceS / 10) * Number(pen.hihi_lolo_alarm_per_10s ?? 1);
      ded += p;
      en.push(`HIHI/LOLO ${this.hihiLoloAfterGraceS.toFixed(0)}s (-${p.toFixed(1)})`);
      zh.push(`严重报警持续 ${this.hihiLoloAfterGraceS.toFixed(0)}秒 (-${p.toFixed(1)})`);
    }
    const excOff = Math.max(0, this.offSpecAfterFaultS - Number(pen.off_spec_grace_s ?? 45));
    if (excOff > 0) {
      const p = (excOff / 15) * Number(pen.off_spec_rework_per_15s ?? 0.8);
      ded += p;
      en.push(`Off-spec ${excOff.toFixed(0)}s (-${p.toFixed(1)})`);
      zh.push(`不合格返工 ${excOff.toFixed(0)}秒 (-${p.toFixed(1)})`);
    }
    if (this.totalControlChanges > Number(pen.excessive_control_changes_threshold ?? 14)) {
      const p = Number(pen.excessive_control_change_penalty ?? 2.5);
      ded += p;
      en.push(`Excessive changes (-${p.toFixed(1)})`);
      zh.push(`频繁调节 (-${p.toFixed(1)})`);
    }
    if (this.hppTripOccurred && !this.hppLubeTripOccurred) {
      const p = Number(pen.hpp_safety_trip_penalty ?? 10);
      ded += p;
      en.push(`HPP trip (-${p.toFixed(1)})`);
      zh.push(`高压泵跳车 (-${p.toFixed(1)})`);
    }
    if (this.wallBuildupAfterGraceS > 30) {
      const p = Number(pen.wall_buildup_sustained_penalty ?? 4);
      ded += p;
      en.push(`Chamber wetting (-${p.toFixed(1)})`);
      zh.push(`粘壁风险 (-${p.toFixed(1)})`);
    }
    if (this.positiveChamberPressureS > 25) {
      const p = Number(pen.positive_chamber_pressure_penalty ?? 4.5);
      ded += p;
      en.push(`Positive chamber P (-${p.toFixed(1)})`);
      zh.push(`主塔正压 (-${p.toFixed(1)})`);
    }
    if (this.tankRunDryOccurred) {
      const p = Number(pen.tank_run_dry_trip_penalty ?? 8);
      ded += p;
      en.push(`Tank run-dry trip (-${p.toFixed(1)})`);
      zh.push(`平衡罐抽空停料 (-${p.toFixed(1)})`);
    }
    if (this.hppLubeTripOccurred) {
      const p = Number(pen.hpp_lube_trip_penalty ?? 8);
      ded += p;
      en.push(`HPP lube trip (-${p.toFixed(1)})`);
      zh.push(`高压泵低油压跳车 (-${p.toFixed(1)})`);
    }
    const score = clip(Number(s.base_points ?? maxPts) - ded, Number(s.min_dimension_score ?? 0), maxPts);
    return this._dimEntry(score, maxPts, cfg, en.length ? en.join('; ') : 'Smooth, safe stabilization.', zh.length ? zh.join('；') : '操作平稳安全，无扣分。');
  }

  _buildRecommendations(dims, sc) {
    const tpls = this.rules.coaching_templates || {};
    const recs = [];
    if (this.hppTripOccurred && tpls.hpp_trip_triggered) recs.push({ en: tpls.hpp_trip_triggered.en, zh: tpls.hpp_trip_triggered.zh });
    if (this.positiveChamberPressureS > 25 && tpls.bagfilter_positive_pressure) recs.push({ en: tpls.bagfilter_positive_pressure.en, zh: tpls.bagfilter_positive_pressure.zh });
    if ((this.tankRunDryOccurred || this.hppLubeTripOccurred) && tpls.online_changeover_coaching) recs.push({ en: tpls.online_changeover_coaching.en, zh: tpls.online_changeover_coaching.zh });
    const map = {
      anomaly_identification: 'low_anomaly_identification',
      action_selection: 'low_action_selection',
      parameter_recovery: 'low_parameter_recovery',
      response_time: 'low_response_time',
      production_stability: 'low_production_stability',
    };
    for (const [dk, tk] of Object.entries(map)) {
      const tpl = tpls[tk];
      if (!tpl) continue;
      const d = dims[dk];
      if (d.score / Math.max(1e-6, d.max) < Number(tpl.threshold_ratio ?? 0.65)) recs.push({ en: tpl.en, zh: tpl.zh });
    }
    for (const w of Object.values(this.triggeredWrongActions)) {
      recs.push({ en: `Avoid trap: ${w.description_en}`, zh: `避免误操作：${w.description_zh}` });
    }
    if (!recs.length) {
      recs.push({
        en: `Strong execution on ${sc.title_en || ''}. Maintain disciplined trend monitoring.`,
        zh: `在「${sc.title_zh || ''}」中表现优秀，请继续保持规范的监盘与平稳调节习惯。`,
      });
    }
    return recs;
  }

  // -------------------------------------------------------------------------
  // Public Control Mutations
  // -------------------------------------------------------------------------

  handleClockAction(action, opts = {}) {
    if (action === 'play') {
      this.clock.running = true;
      this._logEvent('SYSTEM', 'CLOCK_PLAY', `Simulation resumed at ${this.clock.speed}x.`, `仿真恢复运行（${this.clock.speed}x）。`);
    } else if (action === 'pause') {
      this.clock.running = false;
      this._logEvent('SYSTEM', 'CLOCK_PAUSE', 'Simulation paused.', '仿真已暂停。');
    } else if (action === 'set_speed') {
      const spd = Number(opts.speed);
      if (!VALID_SPEEDS.has(spd)) throw new Error(`Invalid speed ${spd}`);
      this.clock.speed = spd;
      this._logEvent('SYSTEM', 'CLOCK_SPEED', `Speed set to ${spd}x.`, `倍速切换为 ${spd}x。`, { speed: spd });
    } else if (action === 'reset') {
      this.initializeSession('steady_state', this.operatorName, {}, false);
    } else if (action === 'restore_initial') {
      this.initializeSession(this.currentScenarioId, this.operatorName, this.initialOverrides, false);
    } else if (action === 'step') {
      const n = clip(Math.floor(Number(opts.steps ?? 1)), 1, 3600);
      for (let i = 0; i < n; i++) this.stepOnce();
    } else {
      throw new Error(`Unknown clock action '${action}'`);
    }
    return this.getStateSnapshot();
  }

  applySetpoints(updates) {
    for (const [k, rawVal] of Object.entries(updates || {})) {
      let oldV;
      let newV;
      if (k === 'nozzle_config') {
        newV = String(rawVal);
        const spec = this._getNozzleSpec(newV);
        oldV = this.setpoints.nozzle_config;
        if (newV !== oldV) {
          this.setpoints.nozzle_config = newV;
          if (this.phase === 'PRODUCTION' || this.phase === 'WATER_RUN') {
            this._setSymmetricalLances(this.activeLine, spec.active_nozzles);
          }
          this._rebuildV02Subsystems();
        }
      } else if (k === 'fines_return_mode') {
        newV = String(rawVal);
        if (!['CHAMBER_TOP', 'CHAMBER_MID', 'VFB_DIVERT', 'VFB'].includes(newV)) throw new Error(`Invalid fines_return_mode '${newV}'`);
        oldV = this.setpoints.fines_return_mode;
        this.setpoints.fines_return_mode = newV;
      } else if (k === 'auto_nozzle_mode' || k === 'bagfilter_pulse_boost') {
        newV = Boolean(rawVal);
        oldV = Boolean(this.setpoints[k]);
        this.setpoints[k] = newV;
        this._rebuildV02Subsystems();
      } else if (NUMERIC_SETPOINT_KEYS.includes(k)) {
        newV = roundN(this._clampSetpoint(k, Number(rawVal)), 4);
        oldV = Number(this.setpoints[k]);
        this.setpoints[k] = newV;
      } else {
        throw new Error(`Unknown setpoint parameter: '${k}'`);
      }

      if (newV !== oldV) {
        const [enL, zhL, unit] = PARAM_LABELS[k] || [k, k, ''];
        const suf = unit ? ` ${unit}` : '';
        this._logEvent(
          'OPERATOR',
          k === 'nozzle_config' ? 'NOZZLE_CHANGE' : 'SETPOINT_CHANGE',
          `${enL} changed from ${oldV} to ${newV}${suf}`,
          `${zhL}由 ${oldV} 调整为 ${newV}${suf}`,
          { param: k, old: oldV, new: newV }
        );
        this._recordOperatorAction(k, oldV, newV);
      }
    }
    return this.getStateSnapshot();
  }

  applyControlMode(newMode) {
    if (newMode !== 'MANUAL' && newMode !== 'AUTO') throw new Error(`Invalid control mode '${newMode}'`);
    const oldMode = this.controlMode;
    if (oldMode !== newMode) {
      if (newMode === 'AUTO') {
        const err = this.pv.exhaust_temp_c - this.setpoints.exhaust_temp_sp_c;
        const kp = this.profile.controllers.exhaust_temp_to_feed_flow.kp_kgh_per_c;
        this.pi.qBias = this.actuatorCmds.feed_flow_kgh - kp * err;
        this.pi.integral = 0;
        this.pi.lastError = err;
        this.pi.lastOutput = this.actuatorCmds.feed_flow_kgh;
      } else {
        this.setpoints.feed_flow_kgh = roundN(this._clampSetpoint('feed_flow_kgh', this.actuatorCmds.feed_flow_kgh), 2);
      }
      this.controlMode = newMode;
      this._logEvent('OPERATOR', 'MODE_CHANGE', `Control mode switched from ${oldMode} to ${newMode}`, `控制模式由 ${oldMode} 切换为 ${newMode}`, { param: 'control_mode', old: oldMode, new: newMode });
      this._recordOperatorAction('control_mode', oldMode, newMode);
    }
    return this.getStateSnapshot();
  }

  applyHppReset() {
    if (this.hppTripped) {
      this.hppTripped = false;
      this.hppHighPressureTimerS = 0;
      this.safetyInterlockWarn = false;
      this.hppTrippedMap[this.activeHpp] = false;
      if (this.setpoints.feed_flow_kgh > 2600) this.setpoints.feed_flow_kgh = 2400;
      this.actuatorCmds.feed_flow_kgh = Math.min(this.setpoints.feed_flow_kgh, this.channels.feed_flow_kgh.value);
      this.pv.hpp_tripped = false;
      this.pv.safety_interlock_warn = false;
      this.equipmentUnits.hpp.status = 'RUNNING';
      this.equipmentUnits.feed_system.status = 'RUNNING';
      this._rebuildV02Subsystems();
      this._evaluateAlarms();
      this._logEvent('OPERATOR', 'HPP_TRIP_RESET', 'HPP safety interlock trip reset by operator.', '操作员复位高压泵超压跳车联锁。');
    }
    return this.getStateSnapshot();
  }

  applySequenceSelect(sel) {
    for (const k of ['use_tank', 'use_eva', 'use_line', 'use_hpp']) {
      if (sel[k] != null) {
        const v = Number(sel[k]);
        if (v !== 1 && v !== 2) throw new Error(`${k} must be 1 or 2`);
        this.selected[k] = v;
      }
    }
    if (['COLD_STANDBY', 'AIR_INTAKE_HEATED', 'AIR_RUNNING', 'HEATED_READY', 'TRANSPORT_RUNNING'].includes(this.phase)) {
      this.activeTank = this.selected.use_tank;
      this.activeLine = this.selected.use_line;
      this.activeHpp = this.selected.use_hpp;
    }
    this.activeEva = this.selected.use_eva;
    this._rebuildV02Subsystems();
    return this.getStateSnapshot();
  }

  applyNozzleLance(payload) {
    if (payload.auto_nozzle_mode !== undefined) {
      this.applySetpoints({ auto_nozzle_mode: Boolean(payload.auto_nozzle_mode) });
    }
    if (payload.line != null && payload.lance != null && payload.open !== undefined) {
      const line = Number(payload.line);
      const lance = Number(payload.lance);
      if (line !== 1 && line !== 2) throw new Error(`Invalid nozzle line ${line}`);
      if (lance < 1 || lance > 8) throw new Error(`Invalid lance ${lance}`);
      this.lances[line][lance - 1] = Boolean(payload.open);
      const openCnt = this._totalOpenLances();
      const oldCfg = this.setpoints.nozzle_config;
      let newCfg = oldCfg;
      if (openCnt >= 4 && openCnt <= 8 && !(oldCfg === '6x_large' && openCnt === 6)) {
        const cand = `${openCnt}x_std`;
        if (this.profile.nozzle_configs[cand]) {
          newCfg = cand;
          this.setpoints.nozzle_config = newCfg;
        }
      }
      this._rebuildV02Subsystems();
      this._logEvent(
        'OPERATOR',
        'NOZZLE_LANCE_TOGGLE',
        `Nozzle Line ${line} Lance #${lance} ${payload.open ? 'OPENED' : 'CLOSED'} (${openCnt} open)`,
        `${line} 号线 ${lance} 号喷枪已${payload.open ? '开启' : '关闭'}（共开 ${openCnt} 支）`,
        { line, lance, open: Boolean(payload.open), open_count: openCnt }
      );
      if (newCfg !== oldCfg) this._recordOperatorAction('nozzle_config', oldCfg, newCfg);
    }
    return this.getStateSnapshot();
  }

  applyHammer(group, enabled, intervalS = undefined) {
    const hg = this.hammers[group];
    if (!hg) throw new Error(`Unknown hammer group '${group}'`);
    const oldEn = hg.enabled;
    hg.enabled = Boolean(enabled);
    if (intervalS !== undefined) hg.interval_s = clip(Math.floor(Number(intervalS)), 2, 120);
    if (!hg.enabled) hg.pulsing = false;
    this._logEvent(
      'OPERATOR',
      'HAMMER_CONTROL',
      `Hammer ${hg.tag} (${group}) set to ${hg.enabled ? 'ON' : 'OFF'}`,
      `气锤组 ${hg.tag} (${group}) 已设为 ${hg.enabled ? '开启' : '关闭'}`,
      { group, ...hg }
    );
    this._recordOperatorAction(`hammer_${group}`, oldEn, hg.enabled);
    return this.getStateSnapshot();
  }

  applyFinesDivert(line, target) {
    if (!['CHAMBER_TOP', 'CHAMBER_MID', 'VFB'].includes(target)) throw new Error(`Invalid divert target '${target}'`);
    if (line === 'all') {
      this.finesDivert = { line_a: target, line_b: target, line_c: target };
    } else if (line in this.finesDivert) {
      this.finesDivert[line] = target;
    } else {
      throw new Error(`Invalid fines line '${line}'`);
    }
    this.setpoints.fines_return_mode = target === 'VFB' ? 'VFB_DIVERT' : target;
    this._rebuildV02Subsystems();
    this._logEvent('OPERATOR', 'FINES_DIVERT', `Fines ${line} diverted to ${target}`, `细粉回流 ${line} 已切换至 ${target}`, { line, target });
    return this.getStateSnapshot();
  }

  applyPreset(preset) {
    if (preset !== 'HOT_PRODUCTION' && preset !== 'COLD_STANDBY') throw new Error(`Invalid preset '${preset}'`);
    const scId = preset === 'COLD_STANDBY' && this.scenarios.cold_startup_practice ? 'cold_startup_practice' : 'steady_state';
    return this.initializeSession(scId, this.operatorName, {}, false, preset);
  }

  applyRecipe(recipeId) {
    const rec = this.profile.recipes?.catalog?.[recipeId];
    if (!rec) throw new Error(`Unknown recipe_id '${recipeId}'`);
    this.recipeId = recipeId;
    this.applySetpoints({
      feed_ts_pct: rec.feed_ts_pct,
      main_air_temp_c: rec.main_air_temp_c,
      exhaust_temp_sp_c: rec.exhaust_temp_sp_c,
      sfb_air_temp_c: rec.sfb_air_temp_c,
    });
    this._logEvent(
      'OPERATOR',
      'RECIPE_CHANGE',
      `Active recipe switched to ${rec.label_en}`,
      `产品配方切换为 ${rec.label_zh}`,
      { recipe_id: recipeId, ...rec }
    );
    return this.getStateSnapshot();
  }

  applyTowerTemplate(templateId) {
    const tmpl = this.profile.tower_templates?.catalog?.[templateId];
    if (!tmpl) throw new Error(`Unknown template_id '${templateId}'`);
    this.towerTemplateId = templateId;
    this.capacityScale = Number(tmpl.capacity_scale ?? 1.0);
    const yAmb = humidityRatioFromTRh(this.intakeTempC, this.profile.ambient.rh_pct, this.profile.physical_constants.p_atm_kpa);
    this._publishState(
      Number(this.pv.feed_ts_pct ?? this.setpoints.feed_ts_pct),
      Number(this.pv.feed_temp_c ?? this.setpoints.feed_temp_c),
      String(this.setpoints.nozzle_config),
      clip(this.activeFaults.clog_severity, 0, 0.45),
      { y_amb: yAmb },
      false
    );
    this._logEvent(
      'OPERATOR',
      'TOWER_TEMPLATE_CHANGE',
      `Tower capacity template switched to ${tmpl.label_en} (${this.capacityScale}x)`,
      `干燥塔产能规格切换为 ${tmpl.label_zh}（${this.capacityScale}x）`,
      { template_id: templateId, ...tmpl }
    );
    return this.getStateSnapshot();
  }

  applyInstructorFaults(faults = null, clearAll = false) {
    if (clearAll) this.instructorFaults = this._emptyInstructorFaults();
    if (faults) {
      for (const [k, v] of Object.entries(faults)) {
        if (!(k in this.instructorFaults)) throw new Error(`Unknown instructor fault key '${k}'`);
        this.instructorFaults[k] = Number(v);
      }
    }
    this._logEvent(
      'SCENARIO',
      'INSTRUCTOR_FAULT',
      clearAll && !faults ? 'Instructor cleared all live faults.' : 'Instructor live fault injection updated.',
      clearAll && !faults ? '教官已清除全部实时注入故障。' : '教官实时故障注入已更新。',
      { active_faults: { ...this.instructorFaults }, clear_all: Boolean(clearAll) }
    );
    return this.getStateSnapshot();
  }

  triggerAlarmTest() {
    this._logEvent('ALARM', 'ALARM_TEST', 'ALARM_TEST: Horn & indicator lamp test OK', 'ALARM_TEST：声光报警器与盘面指示灯自检正常', { status: 'OK' });
    return this.getStateSnapshot();
  }

  applyValveControl(valveId, isOpen) {
    if (!KNOWN_VALVES.includes(valveId)) {
      throw new Error(`Unknown valve_id '${valveId}'. Valid valves: ${KNOWN_VALVES.join(', ')}`);
    }
    const val = Boolean(isOpen);
    this.manualValves[valveId] = val;
    if (valveId === 'XV-101') this.intakeDamperOpen = val;
    else if (valveId === 'XV-103') this.mainSteamIsoOpen = val;
    else if (valveId === 'XV-501A/B') this.stackDampersOpen = val;
    else if (valveId === 'XV-211W') this.waterSupplyValveOpen = val;
    this._rebuildV02Subsystems();
    this._logEvent(
      'OPERATOR',
      'VALVE_TOGGLE',
      `Valve ${valveId} ${val ? 'OPENED' : 'CLOSED'}`,
      `手动${val ? '开启' : '关闭'}阀门 ${valveId}`,
      { valve_id: valveId, open: val, valves: { ...this.manualValves } }
    );
    return this.getStateSnapshot();
  }

  runCalibration(payload = {}) {
    const res = runCalibrationJs(this.baseProfile, payload || {});
    this.lastCalibrationResult = res;
    const m = res.metrics;
    this._logEvent(
      'SYSTEM',
      'CALIBRATION_COMPLETED',
      `Auto-Calibration completed (${res.dataset_name}): Moisture RMSE ${m.moisture_rmse_before_pct}→${m.moisture_rmse_after_pct}%, Exhaust RMSE ${m.exhaust_temp_rmse_before_c}→${m.exhaust_temp_rmse_after_c}°C`,
      `历史数据自动标定完成（${res.dataset_name}）：水分 RMSE ${m.moisture_rmse_before_pct}→${m.moisture_rmse_after_pct}%，排风 RMSE ${m.exhaust_temp_rmse_before_c}→${m.exhaust_temp_rmse_after_c}°C`,
      { dataset_name: res.dataset_name, metrics: m }
    );
    return deepClone(res);
  }

  applyCalibratedParams(fittedParams, datasetName = '') {
    const fp = fittedParams || {};
    if (fp.k_nozzle != null) {
      const baseK = Number(this.baseProfile.nozzle_configs['6x_std'].k_nozzle);
      const ratio = clip(Number(fp.k_nozzle), 0.0003, 0.0016) / Math.max(1e-9, baseK);
      for (const [k, spec] of Object.entries(this.baseProfile.nozzle_configs)) {
        this.profile.nozzle_configs[k].k_nozzle = roundN(Number(spec.k_nozzle) * ratio, 6);
      }
    }
    const em = this.profile.empirical_model;
    if (fp.chamber_ua_loss_kw_k != null) em.chamber_ua_loss_kw_k = clip(Number(fp.chamber_ua_loss_kw_k), 0.15, 3.5);
    if (fp.stage1_x_ref_pct != null) em.stage1_chamber_moisture.x_ref_pct = clip(Number(fp.stage1_x_ref_pct), 5.0, 12.0);
    if (fp.stage1_k_texh != null) em.stage1_chamber_moisture.k_texh = clip(Number(fp.stage1_k_texh), -0.55, -0.05);
    if (fp.stage2_dx_nom_pct != null) em.stage2_sfb.dx_nom_pct = clip(Number(fp.stage2_dx_nom_pct), 1.5, 5.5);
    if (fp.vfb_z3_cooling_ntu != null) em.stage3_vfb.zone3_cooling.cooling_ntu_nom = clip(Number(fp.vfb_z3_cooling_ntu), 0.4, 3.0);

    const ds = (datasetName || this.lastCalibrationResult?.dataset_name || 'Calibrated Plant Profile').trim();
    this.isCalibrated = true;
    this.calibratedDatasetName = ds;
    if (!this.lastCalibrationResult) {
      const cur = getBaselineCalibParams(this.profile);
      this.lastCalibrationResult = { dataset_name: ds, fitted_params: cur, calibrated_yaml: generateCalibratedYamlJs(this.baseProfile, cur, ds) };
    }
    this._refreshCopilot();
    this._logEvent('SYSTEM', 'CALIBRATION_APPLIED', `Calibrated plant model applied live (${ds}). Soft Sensor uncertainty ±0.06%.`, `已在线加载标定后的机理参数（${ds}），软测量置信区间收窄至 ±0.06%。`, { dataset_name: ds });
    return this.getStateSnapshot();
  }

  // -------------------------------------------------------------------------
  // State Snapshot & Queries
  // -------------------------------------------------------------------------

  getStateSnapshot() {
    const sc = this.scenarios[this.currentScenarioId];
    return {
      training_only: true,
      profile_id: this.profile.profile_meta.profile_id,
      clock: {
        sim_time_s: roundN(this.clock.sim_time_s, 1),
        formatted: formatClock(this.clock.sim_time_s),
        running: this.clock.running,
        speed: this.clock.speed,
        dt_s: this.clock.dt_s,
        step_count: this.clock.step_count,
      },
      control: {
        mode: this.controlMode,
        setpoints: { ...this.setpoints },
        controller_output: {
          auto_feed_flow_cmd_kgh: roundN(this.pi.lastOutput, 2),
          pi_error_c: roundN(this.pi.lastError, 3),
          pi_integral_kgh: roundN(this.pi.qBias + this.pi.integral, 2),
          exhaust_fan_vfd_cmd_pct: roundN(this.vacPi.lastOutput, 2),
          chamber_pressure_error_mbar: roundN(this.vacPi.lastError, 3),
        },
      },
      pv: { ...this.pv },
      quality: deepClone(this.quality),
      equipment: deepClone(this.equipmentUnits),
      alarms: this._getAlarmSummary(),
      training: {
        scenario_id: sc.id,
        scenario_code: sc.code || sc.id,
        scenario_title_en: sc.title_en || sc.id,
        scenario_title_zh: sc.title_zh || sc.id,
        is_exam_active: this.isExamActive,
        exam_status: this.examStatus,
        operator_name: this.operatorName,
        elapsed_s: roundN(this.clock.sim_time_s, 1),
        max_duration_s: Number(sc.max_duration_s ?? 600),
        fault_triggered: this.faultTriggered,
        diagnosis_submitted: this.diagnosisSubmitted,
        diagnosis_attempts: this.diagnosisAttempts,
        last_diagnosis_id: this.lastDiagnosisId,
        recovery_hold_progress_s: roundN(this.recoveryHoldProgressS, 1),
        recovery_hold_target_s: Number(sc.recovery_targets?.hold_duration_s ?? 45),
        recovered: this.recovered,
        latest_report_id: this.latestReportId,
      },
      plant_state: {
        preset: this.preset,
        phase: this.phase,
        selected: { ...this.selected },
        recipe_id: this.recipeId,
        tower_template_id: this.towerTemplateId,
        capacity_scale: roundN(this.capacityScale, 3),
      },
      utilities: deepClone(this.utilitiesState),
      economics: deepClone(this.economicsState),
      instructor: {
        active_faults: { ...this.instructorFaults },
      },
      copilot: deepClone(this.copilotState),
      valves: { ...this.manualValves },
      air_train: deepClone(this.airTrainState),
      feed_train: deepClone(this.feedTrainState),
      chamber_sfb: deepClone(this.chamberSfbState),
      vfb_zones: deepClone(this.vfbZonesState),
      recovery_train: deepClone(this.recoveryTrainState),
      hammers: deepClone(this.hammers),
      sequences: {
        active_sequence: this.seqActive,
        active_progress_pct: roundN(this.seqProgressPct, 1),
        active_step_text_en: this.seqStepEn,
        active_step_text_zh: this.seqStepZh,
        states: this._evaluateSequenceStates(),
      },
    };
  }
}

// ---------------------------------------------------------------------------
// Drop-In Browser ScadaClient (100% API-compatible with frontend/js/api.js)
// ---------------------------------------------------------------------------

export class ScadaClient {
  constructor() {
    this.runtime = new LocalSimulatorRuntime(EMBEDDED_CONFIG);
    this.wsState = 'connected';
    this.stateListeners = new Set();
    this.connListeners = new Set();
    this._loopTimer = null;
    this._lastWallMs = 0;
    this._simAccS = 0;
    this._lastEmitMs = 0;
    this._blobUrls = [];
    this.destroyed = false;
  }

  onState(fn) {
    this.stateListeners.add(fn);
    return () => this.stateListeners.delete(fn);
  }

  onConnection(fn) {
    this.connListeners.add(fn);
    return () => this.connListeners.delete(fn);
  }

  _emitState(snapshot) {
    if (!snapshot) return;
    this.stateListeners.forEach((fn) => {
      try {
        fn(snapshot);
      } catch (e) {
        console.error('State listener error:', e);
      }
    });
  }

  _setConn(status) {
    this.wsState = status;
    this.connListeners.forEach((fn) => {
      try {
        fn(status);
      } catch (_) {
        /* ignore */
      }
    });
  }

  connectTelemetry() {
    if (this.destroyed) return;
    this._setConn('connected');
    this._emitState(this.runtime.getStateSnapshot());
    if (this._loopTimer) return;
    this._lastWallMs = Date.now();
    this._lastEmitMs = Date.now();
    this._simAccS = 0;
    this._loopTimer = setInterval(() => {
      const now = Date.now();
      const clk = this.runtime.clock;
      if (clk.running) {
        const elapsedS = Math.min(1.0, Math.max(0, (now - this._lastWallMs) / 1000));
        this._lastWallMs = now;
        this._simAccS += elapsedS * Number(clk.speed);
        const steps = Math.min(20, Math.floor(this._simAccS / clk.dt_s));
        if (steps > 0) {
          for (let i = 0; i < steps; i++) {
            if (!clk.running) break;
            this.runtime.stepOnce();
          }
          this._simAccS -= steps * clk.dt_s;
        }
        if (now - this._lastEmitMs >= 240) {
          this._lastEmitMs = now;
          this._emitState(this.runtime.getStateSnapshot());
        }
      } else {
        this._lastWallMs = now;
        this._simAccS = 0;
      }
    }, 50);
  }

  disconnectTelemetry() {
    if (this._loopTimer) {
      clearInterval(this._loopTimer);
      this._loopTimer = null;
    }
  }

  destroy() {
    this.destroyed = true;
    this.disconnectTelemetry();
    if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
      this._blobUrls.forEach((u) => URL.revokeObjectURL(u));
    }
    this._blobUrls = [];
  }

  // ---- Core V0.1 API Methods ----
  async getHealth() {
    return { status: 'ok', version: VERSION, training_only: true };
  }

  async getConfig() {
    return deepClone(EMBEDDED_CONFIG);
  }

  async getState() {
    return this.runtime.getStateSnapshot();
  }

  async clockAction(action, opts = {}) {
    const snap = this.runtime.handleClockAction(action, opts);
    this._lastWallMs = Date.now();
    this._simAccS = 0;
    this._emitState(snap);
    return snap;
  }

  clock(action, opts = {}) {
    return this.clockAction(action, opts);
  }

  async setSetpoints(setpoints) {
    const snap = this.runtime.applySetpoints(setpoints);
    this._emitState(snap);
    return snap;
  }

  async setControlMode(mode) {
    const snap = this.runtime.applyControlMode(mode);
    this._emitState(snap);
    return snap;
  }

  setMode(mode) {
    return this.setControlMode(mode);
  }

  async setNozzleConfig(nozzle_config) {
    const snap = this.runtime.applySetpoints({ nozzle_config });
    this._emitState(snap);
    return snap;
  }

  setNozzle(nozzle_config) {
    return this.setNozzleConfig(nozzle_config);
  }

  async resetHpp() {
    const snap = this.runtime.applyHppReset();
    this._emitState(snap);
    return snap;
  }

  // ---- V0.2 Full-Plant Control & Sequence Methods ----
  async startSequence(sequence) {
    const snap = this.runtime.startSequence(sequence);
    this._emitState(snap);
    return snap;
  }

  async selectRoute(selection) {
    const snap = this.runtime.applySequenceSelect(selection);
    this._emitState(snap);
    return snap;
  }

  selectSequenceRoute(selection) {
    return this.selectRoute(selection);
  }

  async setNozzleLance(payloadOrLine, lanceArg = undefined, openArg = undefined) {
    const payload =
      typeof payloadOrLine === 'object' && payloadOrLine !== null
        ? payloadOrLine
        : { line: payloadOrLine, lance: lanceArg, open: openArg };
    const snap = this.runtime.applyNozzleLance(payload);
    this._emitState(snap);
    return snap;
  }

  async setHammer(group, enabled, interval_s = undefined) {
    const snap = this.runtime.applyHammer(group, enabled, interval_s);
    this._emitState(snap);
    return snap;
  }

  async setBagfilterPulseBoost(enabled) {
    const snap = this.runtime.applySetpoints({ bagfilter_pulse_boost: Boolean(enabled) });
    this._emitState(snap);
    return snap;
  }

  setBagFilterPulseBoost(enabled) {
    return this.setBagfilterPulseBoost(enabled);
  }

  async setFinesDivert(line, target) {
    const snap = this.runtime.applyFinesDivert(line, target);
    this._emitState(snap);
    return snap;
  }

  async applyPreset(preset) {
    const snap = this.runtime.applyPreset(preset);
    this._emitState(snap);
    return snap;
  }

  setPreset(preset) {
    return this.applyPreset(preset);
  }

  // ---- V0.3 Pitch Edition Methods ----
  async setRecipe(recipe_id) {
    const snap = this.runtime.applyRecipe(recipe_id);
    this._emitState(snap);
    return snap;
  }

  async setTowerTemplate(template_id) {
    const snap = this.runtime.applyTowerTemplate(template_id);
    this._emitState(snap);
    return snap;
  }

  async setInstructorFaults(faultsOrPayload = null, clearAllArg = false) {
    let faults = faultsOrPayload;
    let clearAll = Boolean(clearAllArg);
    if (faultsOrPayload && typeof faultsOrPayload === 'object' && ('faults' in faultsOrPayload || 'clear_all' in faultsOrPayload)) {
      faults = faultsOrPayload.faults ?? null;
      clearAll = Boolean(faultsOrPayload.clear_all);
    }
    const snap = this.runtime.applyInstructorFaults(faults, clearAll);
    this._emitState(snap);
    return snap;
  }

  async triggerAlarmTest() {
    const snap = this.runtime.triggerAlarmTest();
    this._emitState(snap);
    return snap;
  }

  async setValve(valve_id, open) {
    const snap = this.runtime.applyValveControl(valve_id, Boolean(open));
    this._emitState(snap);
    return snap;
  }

  // ---- V0.4 Stage-2 Automation Bridge Methods (Calibration, Soft Sensor & OPC UA) ----
  async getCalibrationSamples() {
    const samples = Object.values(CALIB_SAMPLE_DATASETS).map((m) => ({
      id: m.id,
      name_en: m.name_en,
      name_zh: m.name_zh,
      description_en: m.description_en,
      description_zh: m.description_zh,
      rows: m.rows,
      capacity_tph: m.capacity_tph,
      recipe_id: m.recipe_id,
    }));
    return { samples, csv_columns: [...CALIB_CSV_COLUMNS] };
  }

  _makeDownloadUrl(content, mime) {
    if (typeof Blob !== 'undefined' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
      const url = URL.createObjectURL(new Blob([content], { type: mime }));
      this._blobUrls.push(url);
      return url;
    }
    return `data:${mime},${encodeURIComponent(content)}`;
  }

  getSampleCsvUrl(sampleId = 'ontario_1500_if') {
    const csv = buildSampleCsvJs(sampleId, this.runtime.baseProfile);
    return this._makeDownloadUrl(csv, 'text/csv;charset=utf-8');
  }

  async runCalibration(payload = {}) {
    const res = this.runtime.runCalibration(payload);
    this._emitState(this.runtime.getStateSnapshot());
    return res;
  }

  async applyCalibration(fittedParamsOrPayload, datasetName = '') {
    let fitted = fittedParamsOrPayload;
    let dsName = datasetName;
    if (fittedParamsOrPayload && typeof fittedParamsOrPayload === 'object' && 'fitted_params' in fittedParamsOrPayload) {
      fitted = fittedParamsOrPayload.fitted_params;
      dsName = fittedParamsOrPayload.dataset_name || datasetName;
    }
    const snap = this.runtime.applyCalibratedParams(fitted, dsName);
    this._emitState(snap);
    return snap;
  }

  getCalibratedYamlUrl() {
    const yamlText =
      this.runtime.lastCalibrationResult?.calibrated_yaml ||
      generateCalibratedYamlJs(this.runtime.baseProfile, getBaselineCalibParams(this.runtime.profile), this.runtime.calibratedDatasetName || 'Generic MSD Baseline');
    return this._makeDownloadUrl(yamlText, 'text/yaml;charset=utf-8');
  }

  async getOpcuaTags() {
    return {
      access_mode: 'READ_ONLY',
      plc_write_enabled: false,
      endpoint_template: OPCUA_ENDPOINT_TEMPLATE,
      tags: OPCUA_TAG_MAP.map((t) => ({ ...t })),
    };
  }

  // ---- Trends, Alarms, Events, Training & Report Exports ----
  async getTrends(window_s = 600) {
    const pts = this.runtime.trends;
    if (!pts.length) return { points: [], count: 0 };
    const latest = pts[pts.length - 1].sim_time_s;
    const cutoff = latest - Math.max(1, Number(window_s));
    const filtered = pts.filter((p) => p.sim_time_s >= cutoff);
    return { points: deepClone(filtered), count: filtered.length };
  }

  async getAlarms() {
    const summary = this.runtime._getAlarmSummary();
    return {
      active: summary.active,
      history: [...this.runtime.alarmHistory].slice(-200).reverse(),
    };
  }

  async ackAlarm(alarm_id) {
    const res = this.runtime.acknowledgeAlarms(alarm_id, false);
    this._emitState(this.runtime.getStateSnapshot());
    return res;
  }

  async ackAllAlarms() {
    const res = this.runtime.acknowledgeAlarms(null, true);
    this._emitState(this.runtime.getStateSnapshot());
    return res;
  }

  async getEvents(category = 'ALL', limit = 200) {
    const cat = String(category || 'ALL').toUpperCase();
    let list = this.runtime.events;
    if (cat !== 'ALL') list = list.filter((e) => e.category === cat);
    const sliced = list.slice(-Math.max(1, Number(limit))).reverse();
    return { events: deepClone(sliced), count: sliced.length };
  }

  async startTraining(scenario_id, operator_name = 'Operator', initial_overrides = {}, auto_start = null) {
    const snap = this.runtime.initializeSession(scenario_id, operator_name, initial_overrides, auto_start);
    this._lastWallMs = Date.now();
    this._simAccS = 0;
    this._emitState(snap);
    return snap;
  }

  async submitDiagnosis(diagnosis_id) {
    const res = this.runtime.submitDiagnosis(diagnosis_id);
    this._emitState(this.runtime.getStateSnapshot());
    return res;
  }

  async finishTraining() {
    const report = this.runtime.finishTraining('MANUAL_SUBMIT');
    this._emitState(this.runtime.getStateSnapshot());
    return report;
  }

  async getLatestReport() {
    const id = this.runtime.latestReportId;
    if (!id) return { report: null };
    return deepClone(this.runtime.reports[id]);
  }

  async getReports() {
    const list = [...this.runtime.reportOrder].reverse().map((id) => {
      const r = this.runtime.reports[id];
      return {
        report_id: r.report_id,
        generated_at: r.generated_at,
        operator_name: r.operator_name,
        scenario_id: r.scenario_id,
        scenario_code: r.scenario_code,
        scenario_title_en: r.scenario_title_en,
        scenario_title_zh: r.scenario_title_zh,
        total_score: r.total_score,
        max_score: r.max_score,
        grade: r.grade,
        recovered: r.metrics.recovered,
      };
    });
    return { reports: list };
  }

  getExportUrl(reportId, format = 'html') {
    const report = this.runtime.reports[reportId];
    if (!report) return '#';
    const fmt = String(format || 'html').toLowerCase();
    let content;
    let mime;
    if (fmt === 'json') {
      content = JSON.stringify(report, null, 2);
      mime = 'application/json;charset=utf-8';
    } else if (fmt === 'md' || fmt === 'markdown') {
      content = buildReportMarkdown(report);
      mime = 'text/markdown;charset=utf-8';
    } else {
      content = buildReportHtml(report);
      mime = 'text/html;charset=utf-8';
    }
    if (typeof Blob !== 'undefined' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
      const url = URL.createObjectURL(new Blob([content], { type: mime }));
      this._blobUrls.push(url);
      return url;
    }
    return `data:${mime},${encodeURIComponent(content)}`;
  }

  exportReportUrl(reportId, format = 'html') {
    return this.getExportUrl(reportId, format);
  }
}
