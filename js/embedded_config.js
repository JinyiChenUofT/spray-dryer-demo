// Auto-generated from configs/*.yaml by scripts/build_static_demo.py (TRAINING ONLY)
export const EMBEDDED_CONFIG = {
  "factory_profile": {
    "profile_meta": {
      "profile_id": "generic_msd_dairy_v02",
      "name_en": "Generic Full-Plant Mid-Scale MSD Spray Dryer (1.5 t/h Class)",
      "name_zh": "通用全厂级中型多段式喷雾干燥塔 (MSD 1.5吨/小时级)",
      "product_type": "Generic Dairy / Milk-Based Powder Concentrate",
      "training_only": true,
      "version": "0.2.0",
      "disclaimer": "TRAINING ONLY: Generic engineering parameters and empirical correlations; not calibrated to any proprietary facility or formulation."
    },
    "physical_constants": {
      "cp_dry_air_kj_kgk": 1.006,
      "cp_water_vapor_kj_kgk": 1.86,
      "cp_liquid_water_kj_kgk": 4.186,
      "cp_dry_solids_kj_kgk": 1.5,
      "h_fg0_kj_kg": 2501.0,
      "p_atm_kpa": 101.325,
      "base_dt_s": 1.0
    },
    "ambient": {
      "temp_c": 22.0,
      "rh_pct": 55.0
    },
    "nominal_setpoints": {
      "control_mode": "MANUAL",
      "startup_preset": "HOT_PRODUCTION",
      "feed_flow_kgh": 3000.0,
      "feed_ts_pct": 48.0,
      "feed_temp_c": 65.0,
      "balance_tank_level_pct": 60.0,
      "exhaust_temp_sp_c": 85.0,
      "chamber_pressure_sp_mbar": -1.2,
      "bagfilter_pulse_air_sp_bar": 5.0,
      "main_air_temp_c": 190.0,
      "main_air_flow_kgh": 36500.0,
      "sfb_air_temp_c": 95.0,
      "sfb_air_flow_kgh": 5500.0,
      "vfb_air_flow_total_kgh": 11000.0,
      "vfb_zone_flow_ratios": {
        "zone1_drying": 0.3181818,
        "zone2_drying": 0.2727273,
        "zone3_cooling": 0.4090909
      },
      "vfb_z1_temp_c": 80.0,
      "vfb_z2_temp_c": 60.0,
      "vfb_z3_temp_c": 22.0,
      "nozzle_config": "6x_std",
      "fines_return_mode": "CHAMBER_TOP"
    },
    "nominal_steady_state": {
      "exhaust_temp_c": 85.0,
      "exhaust_temp_1_c": 85.05,
      "exhaust_temp_2_c": 84.95,
      "exhaust_rh_pct": 11.66,
      "exhaust_dewpoint_c": 38.41,
      "dewpoint_margin_c": 46.59,
      "chamber_pressure_mbar": -1.2,
      "chamber_pressure_pa": -120.0,
      "chamber_exit_moisture_pct": 8.0,
      "sfb_exit_moisture_pct": 4.6,
      "vfb_z1_moisture_pct": 3.5,
      "vfb_z2_moisture_pct": 2.85,
      "powder_moisture_pct": 2.8,
      "sfb_bed_temp_c": 65.0,
      "sfb_lower_temp_c": 67.5,
      "sfb_upper_temp_c": 62.5,
      "sfb_temp_diff_c": 5.0,
      "sfb_dp_mbar": 9.5,
      "powder_outlet_temp_c": 32.51,
      "feed_density_kg_m3": 1191.05,
      "duplex_filter_dp_bar": 0.35,
      "hpp_pressure_bar": 180.0,
      "hpp_stage1_pressure_bar": 99.0,
      "hpp_lube_oil_pressure_bar": 3.5,
      "droplet_smd_um": 65.0,
      "atomization_index": 100.0,
      "dry_solids_kgh": 1440.0,
      "powder_production_kgh": 1480.44,
      "water_evaporation_kgh": 1518.5,
      "stack_powder_loss_kgh": 1.06,
      "fines_return_flow_kgh": 200.59,
      "fines_line_a_pressure_mbar": 42.0,
      "fines_line_b_pressure_mbar": 42.0,
      "fines_line_c_pressure_mbar": 40.5,
      "bagfilter_dp_mbar": 0.9,
      "bagfilter_pulse_air_bar": 5.0,
      "bagfilter_bottom_temp_c": 52.0,
      "bagfilter_outlet_temp_c": 76.92,
      "bagfilter_outlet_rh_pct": 13.83,
      "bagfilter_dewpoint_c": 35.54,
      "heat_recovery_outlet_temp_c": 37.65,
      "heat_recovery_duty_kw": 162.32,
      "heater_duty_main_kw": 1742.24,
      "heater_steam_main_kw": 1579.93,
      "heater_duty_total_kw": 1946.39,
      "thermal_efficiency_pct": 62.5,
      "specific_energy_kj_kg": 4614.4
    },
    "air_train": {
      "training_only": true,
      "intake_preheater": {
        "tag": "HX-101",
        "pump_tag": "PP-101",
        "damper_tag": "XV-101",
        "interlock_outside_temp_c": 15.0,
        "target_intake_temp_c": 18.0,
        "nominal_valve_pct": 0.0
      },
      "fan_room_supply": {
        "tag": "FN-102",
        "nominal_vfd_pct": 62.0,
        "nominal_room_pressure_mbar": 0.25,
        "room_temp_offset_c": 1.5
      },
      "main_air_intake_fan": {
        "tag": "FN-101",
        "rated_flow_kgh": 48000.0,
        "nominal_vfd_pct": 76.0
      },
      "heat_recovery": {
        "tag": "HX-102",
        "pump_tag": "PP-102",
        "effectiveness": 0.285,
        "nominal_hws_temp_c": 58.0,
        "nominal_hwr_temp_c": 44.0
      },
      "main_steam_heater": {
        "tag": "HX-103",
        "isolation_valve_tag": "XV-103",
        "ratio_valve_s1_tag": "TV-103A",
        "ratio_valve_s2_tag": "TV-103B",
        "rated_steam_duty_kw": 2200.0,
        "s1_ratio_gain": 1.05,
        "s2_ratio_gain": 0.95,
        "nominal_s1_pct": 75.4,
        "nominal_s2_pct": 68.2
      },
      "nozzle_protect_fan": {
        "tag": "FN-104",
        "damper_tag": "FV-104",
        "nominal_vfd_pct": 55.0,
        "nominal_damper_pct": 60.0,
        "nominal_flow_kgh": 1200.0,
        "temp_offset_c": 6.0
      }
    },
    "feed_train": {
      "training_only": true,
      "default_upstream_source": "EVA_2",
      "default_active_line": 2,
      "default_active_tank": 2,
      "default_active_hpp": 2,
      "balance_tanks": {
        "capacity_kg": 3000.0,
        "low_level_interlock_pct": 20.0,
        "lolo_auto_product_off_pct": 6.0,
        "tank_1": {
          "tag": "TK-201",
          "agitator_tag": "AG-201",
          "outlet_valve_tag": "XV-201",
          "cip_spray_tag": "XV-201C",
          "hot_standby_level_pct": 65.0,
          "hot_production_level_pct": 60.0,
          "cold_standby_level_pct": 65.0,
          "nominal_agitator_vfd_pct": 50.0
        },
        "tank_2": {
          "tag": "TK-202",
          "agitator_tag": "AG-202",
          "outlet_valve_tag": "XV-202",
          "cip_spray_tag": "XV-202C",
          "hot_standby_level_pct": 65.0,
          "hot_production_level_pct": 60.0,
          "cold_standby_level_pct": 65.0,
          "nominal_agitator_vfd_pct": 50.0
        }
      },
      "feed_transfer_pumps": {
        "fp_1": {
          "tag": "PP-201",
          "flush_valve_tag": "XV-211W",
          "nominal_vfd_pct": 70.0,
          "nominal_delivery_bar": 4.2
        },
        "fp_2": {
          "tag": "PP-202",
          "flush_valve_tag": "XV-212W",
          "nominal_vfd_pct": 70.0,
          "nominal_delivery_bar": 4.2
        }
      },
      "hpex_preheaters": {
        "hpex_1": {
          "tag": "HPEX-1",
          "hw_pump_tag": "PP-221",
          "steam_valve_tag": "TV-221",
          "nominal_hw_pressure_bar": 2.5,
          "nominal_steam_pct": 46.0,
          "target_outlet_temp_c": 65.0
        },
        "hpex_2": {
          "tag": "HPEX-2",
          "hw_pump_tag": "PP-222",
          "steam_valve_tag": "TV-222",
          "nominal_hw_pressure_bar": 2.5,
          "nominal_steam_pct": 46.0,
          "target_outlet_temp_c": 65.0
        }
      },
      "duplex_strainers": {
        "min_post_filter_bar_for_hpp": 3.5,
        "nominal_clean_dp_bar": 0.35,
        "density_formula": {
          "rho_water_20c_kg_m3": 998.0,
          "ts_coeff": 4.35,
          "temp_coeff": -0.35,
          "temp_ref_c": 20.0
        },
        "flt_1": {
          "tag": "FLT-1",
          "flowmeter_tag": "FT-231",
          "density_tag": "DT-231"
        },
        "flt_2": {
          "tag": "FLT-2",
          "flowmeter_tag": "FT-232",
          "density_tag": "DT-232"
        }
      },
      "hpp_pumps": {
        "rated_flow_kgh": 4200.0,
        "stage1_pressure_ratio": 0.55,
        "nominal_lube_oil_bar": 3.5,
        "nominal_lube_oil_temp_c": 44.0,
        "min_lube_oil_bar_for_swap": 2.5,
        "swap_ramp_duration_s": 15.0,
        "hpp_1": {
          "tag": "HPP-1",
          "lube_pump_tag": "PP-241L",
          "cooling_pump_tag": "PP-241C",
          "initial_run_hours": 1420.0
        },
        "hpp_2": {
          "tag": "HPP-2",
          "lube_pump_tag": "PP-242L",
          "cooling_pump_tag": "PP-242C",
          "initial_run_hours": 1685.0
        }
      },
      "nozzle_manifolds": {
        "lances_per_line": 8,
        "opening_sequence": [
          1,
          5,
          3,
          7,
          2,
          6,
          4,
          8
        ],
        "closing_sequence": [
          8,
          4,
          6,
          2,
          7,
          3,
          5,
          1
        ],
        "auto_open_pressure_bar": 240.0,
        "auto_open_dwell_s": 3.0,
        "shutdown_close_thresholds_bar": {
          "8": 180.0,
          "4": 165.0,
          "6": 150.0,
          "2": 130.0,
          "7": 120.0,
          "3": 100.0,
          "5": 60.0,
          "1": 0.0
        },
        "hot_production_open_lances_line_2": [
          1,
          5,
          3,
          7,
          2,
          6
        ],
        "line_1_tag_prefix": "NZ-L1-",
        "line_2_tag_prefix": "NZ-L2-"
      }
    },
    "chamber_sfb_extended": {
      "training_only": true,
      "chamber_tag": "DC-301",
      "exhaust_tx_1_tag": "TT-301A",
      "exhaust_tx_2_tag": "TT-301B",
      "exhaust_tx_split_offset_c": 0.05,
      "vacuum_tag": "PT-301",
      "nominal_vacuum_mbar": -1.2,
      "startup_vacuum_target_mbar": -1.5,
      "vacuum_flow_coeff_mbar_per_kgh": 0.00012,
      "vacuum_bf_dp_coupling": 0.55,
      "vacuum_fan_vfd_gain": -0.08,
      "sfb_tag": "SFB-302",
      "sfb_fan_tag": "FN-302",
      "sfb_steam_valve_tag": "TV-302",
      "sfb_discharge_valve_tag": "RV-302",
      "sfb_fan_rated_flow_kgh": 8000.0,
      "sfb_nominal_discharge_opening_pct": 55.0,
      "sfb_nominal_dp_mbar": 9.5,
      "sfb_lower_offset_c": 2.5,
      "sfb_lower_air_coeff": 0.08,
      "sfb_upper_offset_c": -2.5,
      "sfb_upper_wet_xch_coeff": -0.65,
      "sfb_upper_cool_exh_coeff": -0.15
    },
    "vfb_zones": {
      "training_only": true,
      "unit_tag": "VFB-401",
      "vibrator_motor_tag": "MT-401",
      "nominal_vibrator_vfd_pct": 72.0,
      "lecithin": {
        "tag": "LC-401",
        "default_enabled": true,
        "nominal_dosing_kgh": 1.8,
        "nominal_atom_air_bar": 2.2
      },
      "zone_ab": {
        "label_en": "Zone A+B (Drying 1)",
        "label_zh": "A+B段 (一段干燥)",
        "fan_tag": "FN-401",
        "steam_valve_tag": "TV-401",
        "cw_valve_tag": null,
        "dp_tag": "PDT-401",
        "nominal_flow_kgh": 3500.0,
        "nominal_temp_c": 80.0,
        "nominal_fan_vfd_pct": 68.0,
        "nominal_steam_pct": 48.0,
        "nominal_cw_valve_pct": null,
        "nominal_bed_dp_mbar": 4.2
      },
      "zone_c": {
        "label_en": "Zone C (Drying 2)",
        "label_zh": "C段 (二段干燥)",
        "fan_tag": "FN-402",
        "steam_valve_tag": "TV-402",
        "cw_valve_tag": null,
        "dp_tag": "PDT-402",
        "nominal_flow_kgh": 3000.0,
        "nominal_temp_c": 60.0,
        "nominal_fan_vfd_pct": 62.0,
        "nominal_steam_pct": 35.0,
        "nominal_cw_valve_pct": null,
        "nominal_bed_dp_mbar": 3.8
      },
      "zone_d": {
        "label_en": "Zone D (Cooling)",
        "label_zh": "D段 (冷却段)",
        "fan_tag": "FN-403",
        "steam_valve_tag": null,
        "cw_valve_tag": "TV-403",
        "dp_tag": "PDT-403",
        "nominal_flow_kgh": 4500.0,
        "nominal_temp_c": 22.0,
        "nominal_fan_vfd_pct": 76.0,
        "nominal_steam_pct": 48.0,
        "nominal_cw_valve_pct": 42.0,
        "nominal_bed_dp_mbar": 4.6
      },
      "sifters": {
        "sf_1": {
          "tag": "SF-1",
          "default_active": true
        },
        "sf_2": {
          "tag": "SF-2",
          "default_active": false
        }
      }
    },
    "recovery_train": {
      "training_only": true,
      "cyclones": {
        "primary_tags": [
          "CY-1",
          "CY-2",
          "CY-3",
          "CY-4"
        ],
        "vfb_tag": "CY-5",
        "rework_tag": "CY-RW",
        "primary_nominal_dp_mbar": 11.5,
        "vfb_nominal_dp_mbar": 9.2
      },
      "rotary_valves": {
        "tags": [
          "RV-1",
          "RV-2",
          "RV-3",
          "RV-4",
          "RV-5",
          "RV-6"
        ]
      },
      "fines_transport_lines": {
        "line_a": {
          "label_en": "Fines Line A (CY-1/2)",
          "label_zh": "细粉回流A线 (CY-1/2)",
          "blower_tag": "BL-501A",
          "heater_tag": "HX-501A",
          "pressure_tag": "PT-501A",
          "solids_share": 0.42,
          "nominal_blower_vfd_pct": 65.0,
          "nominal_heater_temp_c": 45.0,
          "nominal_pressure_mbar": 42.0,
          "default_divert": "CHAMBER_TOP"
        },
        "line_b": {
          "label_en": "Fines Line B (CY-3/4)",
          "label_zh": "细粉回流B线 (CY-3/4)",
          "blower_tag": "BL-501B",
          "heater_tag": "HX-501B",
          "pressure_tag": "PT-501B",
          "solids_share": 0.42,
          "nominal_blower_vfd_pct": 65.0,
          "nominal_heater_temp_c": 45.0,
          "nominal_pressure_mbar": 42.0,
          "default_divert": "CHAMBER_TOP"
        },
        "line_c": {
          "label_en": "Fines Line C (CY-5 VFB)",
          "label_zh": "细粉回流C线 (CY-5 VFB)",
          "blower_tag": "BL-501C",
          "heater_tag": "HX-501C",
          "pressure_tag": "PT-501C",
          "solids_share": 0.16,
          "nominal_blower_vfd_pct": 60.0,
          "nominal_heater_temp_c": 42.0,
          "nominal_pressure_mbar": 40.5,
          "default_divert": "CHAMBER_TOP"
        }
      },
      "bag_filter": {
        "tag": "BF-01",
        "dp_tag": "PDT-502",
        "pulse_air_tag": "PT-503",
        "bottom_heater_tag": "HX-502",
        "bottom_fan_tag": "FN-502",
        "top_backflush_fan_tag": "FN-503",
        "backflush_valves": [
          "XV-503-1",
          "XV-503-2",
          "XV-503-3",
          "XV-503-4",
          "XV-503-5"
        ],
        "nominal_air_flow_kgh": 53000.0,
        "nominal_clean_dp_mbar": 0.9,
        "dp_flow_exp": 1.7,
        "nominal_pulse_air_bar": 5.0,
        "pulse_air_penalty_threshold_bar": 4.5,
        "pulse_air_penalty_mbar_per_bar": 0.65,
        "pulse_boost_clean_rate_mbar_per_s": 0.045,
        "nominal_bottom_temp_c": 52.0,
        "min_bottom_temp_for_air_on_c": 50.0,
        "duct_heat_loss_c": 1.5
      },
      "exhaust_stack": {
        "fan_tag": "FN-501",
        "damper_tags": [
          "XV-501A",
          "XV-501B"
        ],
        "nominal_vfd_pct": 74.0,
        "min_vfd_pct": 45.0,
        "max_vfd_pct": 95.0
      }
    },
    "hammers": {
      "training_only": true,
      "chamber_cones": {
        "tag": "HM-301",
        "count": 4,
        "default_enabled": true,
        "pulse_interval_s": 12,
        "pulse_duration_s": 1.0
      },
      "cyclones": {
        "tag": "HM-501",
        "count": 5,
        "default_enabled": true,
        "pulse_interval_s": 10,
        "pulse_duration_s": 1.0
      },
      "bag_filter": {
        "tag": "HM-502",
        "count": 4,
        "default_enabled": true,
        "pulse_interval_s": 15,
        "pulse_duration_s": 1.0
      }
    },
    "sequences": {
      "training_only": true,
      "step_durations_s": {
        "AIR_INTAKE_HEAT_ON": 10,
        "AIR_ON": 15,
        "HEAT_ON": 18,
        "TRANSPORT_ON": 8,
        "WATER_ON": 20,
        "PRODUCT_ON": 18,
        "FEED_SHIFT_INITIAL": 8,
        "FEED_SHIFT_ON": 10,
        "SWAP_HPP": 15,
        "PRODUCT_OFF": 15,
        "WATER_OFF": 12,
        "POWDER_EMPTYING": 12,
        "TRANSPORT_OFF": 8,
        "HEAT_OFF": 10,
        "AIR_OFF": 12,
        "AIR_INTAKE_HEAT_OFF": 8
      },
      "interlocks": {
        "outside_temp_preheat_threshold_c": 15.0,
        "bagfilter_bottom_min_c": 50.0,
        "heat_on_vfb_enable_main_temp_c": 110.0,
        "water_on_duplex_min_bar": 3.5,
        "water_on_main_air_temp_c": 165.0,
        "water_on_min_exhaust_temp_c": 95.0,
        "product_on_min_tank_level_pct": 20.0,
        "feed_shift_min_standby_level_pct": 20.0,
        "auto_product_off_tank_lolo_pct": 6.0
      }
    },
    "utilities": {
      "training_only": true,
      "soft_water_bar": 3.9,
      "ro_water_bar": 4.0,
      "hp_steam_bar": 15.8,
      "lp_steam_bar": 5.0,
      "compressed_air_bar": 5.0,
      "chilled_water_temp_c": 7.5,
      "steam_latent_heat_kj_kg": 2015.0
    },
    "recipes": {
      "training_only": true,
      "default_recipe": "infant_formula",
      "catalog": {
        "infant_formula": {
          "label_en": "Generic Infant Formula (48% TS)",
          "label_zh": "通用婴配乳粉 (48% TS)",
          "feed_ts_pct": 48.0,
          "main_air_temp_c": 190.0,
          "exhaust_temp_sp_c": 85.0,
          "sfb_air_temp_c": 95.0,
          "moisture_min_pct": 2.2,
          "moisture_max_pct": 3.4,
          "max_outlet_temp_c": 38.0,
          "powder_value_cny_per_kg": 48.0
        },
        "whole_milk": {
          "label_en": "Generic Whole Milk Powder (50% TS)",
          "label_zh": "通用全脂乳粉 (50% TS)",
          "feed_ts_pct": 50.0,
          "main_air_temp_c": 195.0,
          "exhaust_temp_sp_c": 87.0,
          "sfb_air_temp_c": 96.0,
          "moisture_min_pct": 2.0,
          "moisture_max_pct": 3.2,
          "max_outlet_temp_c": 36.0,
          "powder_value_cny_per_kg": 34.0
        },
        "skim_milk": {
          "label_en": "Generic Skim Milk Powder (46% TS)",
          "label_zh": "通用脱脂乳粉 (46% TS)",
          "feed_ts_pct": 46.0,
          "main_air_temp_c": 200.0,
          "exhaust_temp_sp_c": 88.0,
          "sfb_air_temp_c": 98.0,
          "moisture_min_pct": 2.5,
          "moisture_max_pct": 3.8,
          "max_outlet_temp_c": 40.0,
          "powder_value_cny_per_kg": 28.0
        }
      }
    },
    "tower_templates": {
      "training_only": true,
      "default_template": "msd_1500",
      "catalog": {
        "msd_1500": {
          "label_en": "1.5 t/h Mid-Scale MSD (Baseline)",
          "label_zh": "1.5 t/h 中型 MSD 干燥塔 (基准)",
          "capacity_scale": 1.0,
          "nominal_powder_tph": 1.5
        },
        "msd_3000": {
          "label_en": "3.0 t/h Large Dairy MSD",
          "label_zh": "3.0 t/h 大型乳粉 MSD 干燥塔",
          "capacity_scale": 2.0,
          "nominal_powder_tph": 3.0
        },
        "msd_5000": {
          "label_en": "5.0 t/h Flagship Infant Formula Tower",
          "label_zh": "5.0 t/h 旗舰婴配干燥塔",
          "capacity_scale": 3.333,
          "nominal_powder_tph": 5.0
        }
      }
    },
    "economics": {
      "training_only": true,
      "currency_symbol": "¥",
      "rework_loss_fraction": 0.35,
      "steam_cost_cny_per_ton": 260.0,
      "electricity_cost_cny_per_kwh": 0.72,
      "base_fan_pump_kw": 185.0,
      "unplanned_trip_washout_cny": 45000.0,
      "wall_buildup_washout_cny": 35000.0
    },
    "recovery_tank": {
      "tag": "TK-203",
      "nominal_level_pct": 8.5,
      "n2_blanket": true,
      "status": "IDLE"
    },
    "cip_programs": [
      {
        "id": "cip_feed_sys",
        "label_en": "Feed System CIP",
        "label_zh": "物料系统清洗",
        "status": "INTLOCK"
      },
      {
        "id": "cip_single_tank",
        "label_en": "Single Balance Tank CIP",
        "label_zh": "单罐清洗程序",
        "status": "INTLOCK"
      },
      {
        "id": "cip_tank_loop",
        "label_en": "Dual Tank Loop CIP",
        "label_zh": "物料罐组清洗",
        "status": "INTLOCK"
      },
      {
        "id": "cip_lances",
        "label_en": "Feed Lines & Lances CIP",
        "label_zh": "物料管线与喷枪清洗",
        "status": "INTLOCK"
      },
      {
        "id": "cip_recovery",
        "label_en": "Recovery Tank & Line CIP",
        "label_zh": "回收罐及管线清洗",
        "status": "INTLOCK"
      },
      {
        "id": "cip_evap_hw",
        "label_en": "Evaporator Hot Water Flush",
        "label_zh": "蒸发器热水罐清洗",
        "status": "INTLOCK"
      }
    ],
    "operating_limits": {
      "feed_flow_kgh": {
        "min": 1500.0,
        "max": 4200.0,
        "rate_limit_per_s": 40.0,
        "unit": "kg/h"
      },
      "exhaust_temp_sp_c": {
        "min": 76.0,
        "max": 96.0,
        "rate_limit_per_s": 0.5,
        "unit": "°C"
      },
      "main_air_temp_c": {
        "min": 155.0,
        "max": 215.0,
        "rate_limit_per_s": 0.8,
        "unit": "°C"
      },
      "main_air_flow_kgh": {
        "min": 28000.0,
        "max": 45000.0,
        "rate_limit_per_s": 400.0,
        "unit": "kg/h"
      },
      "sfb_air_temp_c": {
        "min": 70.0,
        "max": 120.0,
        "rate_limit_per_s": 0.8,
        "unit": "°C"
      },
      "sfb_air_flow_kgh": {
        "min": 3500.0,
        "max": 7500.0,
        "rate_limit_per_s": 150.0,
        "unit": "kg/h"
      },
      "vfb_air_flow_total_kgh": {
        "min": 5000.0,
        "max": 16500.0,
        "rate_limit_per_s": 250.0,
        "unit": "kg/h"
      },
      "vfb_z1_temp_c": {
        "min": 55.0,
        "max": 100.0,
        "rate_limit_per_s": 0.6,
        "unit": "°C"
      },
      "vfb_z2_temp_c": {
        "min": 40.0,
        "max": 80.0,
        "rate_limit_per_s": 0.6,
        "unit": "°C"
      },
      "vfb_z3_temp_c": {
        "min": 15.0,
        "max": 32.0,
        "rate_limit_per_s": 0.5,
        "unit": "°C"
      },
      "chamber_pressure_sp_mbar": {
        "min": -2.5,
        "max": -0.5,
        "rate_limit_per_s": 0.1,
        "unit": "mbar"
      },
      "bagfilter_pulse_air_sp_bar": {
        "min": 3.0,
        "max": 6.5,
        "rate_limit_per_s": 0.25,
        "unit": "bar"
      }
    },
    "dynamics": {
      "feed_flow_kgh": {
        "tau_s": 6.0,
        "delay_s": 2
      },
      "hpp_pressure_bar": {
        "tau_s": 4.0,
        "delay_s": 1
      },
      "main_air_temp_c": {
        "tau_s": 18.0,
        "delay_s": 4
      },
      "main_air_flow_kgh": {
        "tau_s": 10.0,
        "delay_s": 2
      },
      "sfb_air_temp_c": {
        "tau_s": 15.0,
        "delay_s": 3
      },
      "sfb_air_flow_kgh": {
        "tau_s": 8.0,
        "delay_s": 2
      },
      "vfb_air_flow_total_kgh": {
        "tau_s": 8.0,
        "delay_s": 2
      },
      "vfb_z1_temp_c": {
        "tau_s": 14.0,
        "delay_s": 3
      },
      "vfb_z2_temp_c": {
        "tau_s": 14.0,
        "delay_s": 3
      },
      "vfb_z3_temp_c": {
        "tau_s": 14.0,
        "delay_s": 3
      },
      "exhaust_temp_c": {
        "tau_s": 22.0,
        "delay_s": 6
      },
      "exhaust_rh_pct": {
        "tau_s": 18.0,
        "delay_s": 5
      },
      "chamber_pressure_mbar": {
        "tau_s": 6.0,
        "delay_s": 1
      },
      "bagfilter_dp_mbar": {
        "tau_s": 12.0,
        "delay_s": 2
      },
      "bagfilter_pulse_air_bar": {
        "tau_s": 5.0,
        "delay_s": 1
      },
      "chamber_exit_moisture_pct": {
        "tau_s": 20.0,
        "delay_s": 8
      },
      "sfb_exit_moisture_pct": {
        "tau_s": 30.0,
        "delay_s": 12
      },
      "powder_moisture_pct": {
        "tau_s": 35.0,
        "delay_s": 20
      },
      "powder_outlet_temp_c": {
        "tau_s": 30.0,
        "delay_s": 18
      }
    },
    "sensor_noise_sigma": {
      "exhaust_temp_c": 0.08,
      "main_air_temp_c": 0.15,
      "hpp_pressure_bar": 0.35,
      "powder_moisture_pct": 0.015,
      "powder_outlet_temp_c": 0.08,
      "exhaust_rh_pct": 0.06,
      "chamber_pressure_mbar": 0.02,
      "bagfilter_dp_mbar": 0.015,
      "feed_density_kg_m3": 0.25
    },
    "nozzle_configs": {
      "4x_std": {
        "label_en": "4x Standard Lances",
        "label_zh": "4只标准喷嘴",
        "active_nozzles": 4,
        "k_nozzle": 0.00072,
        "smd_offset_um": 0.0,
        "clog_relief_factor": 1.0
      },
      "5x_std": {
        "label_en": "5x Standard Lances",
        "label_zh": "5只标准喷嘴",
        "active_nozzles": 5,
        "k_nozzle": 0.00072,
        "smd_offset_um": 0.0,
        "clog_relief_factor": 1.0
      },
      "6x_std": {
        "label_en": "6x Standard Lances (Nominal)",
        "label_zh": "6只标准喷嘴 (额定)",
        "active_nozzles": 6,
        "k_nozzle": 0.00072,
        "smd_offset_um": 0.0,
        "clog_relief_factor": 1.0
      },
      "7x_std": {
        "label_en": "7x Standard Lances (+1 Standby)",
        "label_zh": "7只标准喷嘴 (开启备用枪)",
        "active_nozzles": 7,
        "k_nozzle": 0.00072,
        "smd_offset_um": 0.0,
        "clog_relief_factor": 0.45
      },
      "8x_std": {
        "label_en": "8x Standard Lances (All Open)",
        "label_zh": "8只标准喷嘴 (全开)",
        "active_nozzles": 8,
        "k_nozzle": 0.00072,
        "smd_offset_um": 0.0,
        "clog_relief_factor": 0.35
      },
      "6x_large": {
        "label_en": "6x Large-Orifice Lances",
        "label_zh": "6只大孔径喷嘴",
        "active_nozzles": 6,
        "k_nozzle": 0.0005,
        "smd_offset_um": 4.0,
        "clog_relief_factor": 0.3
      }
    },
    "empirical_model": {
      "training_only": true,
      "chamber_ua_loss_kw_k": 1.00604,
      "cyclone": {
        "entrained_solids_fraction": 0.14,
        "recovery_efficiency": 0.995,
        "nominal_dp_pa": 1150.0,
        "nominal_exhaust_air_kgh": 42000.0
      },
      "hpp_atomization": {
        "ts_ref_pct": 48.0,
        "viscosity_ts_slope": 0.025,
        "p_ref_bar": 180.0,
        "smd_ref_um": 65.0,
        "smd_pressure_exp": 0.3,
        "smd_visc_exp": 0.25,
        "smd_clog_penalty_um": 150.0,
        "atom_index_smd_weight": 0.9,
        "atom_index_clog_weight": 70.0
      },
      "stage1_chamber_moisture": {
        "x_ref_pct": 8.0,
        "t_exh_ref_c": 85.0,
        "rh_exh_ref_pct": 11.6622,
        "k_texh": -0.25,
        "k_rh": 0.24,
        "k_smd": 0.095,
        "k_ts": 0.05,
        "min_pct": 3.5,
        "max_pct": 18.0
      },
      "stage2_sfb": {
        "dx_nom_pct": 3.4,
        "x_eq_pct": 2.2,
        "drive_exp": 0.6,
        "t_ref_c": 95.0,
        "k_temp": 0.012,
        "flow_ref_kgh": 5500.0,
        "flow_exp": 0.65,
        "solids_ref_kgh": 1440.0,
        "load_exp": 0.25,
        "wet_bed_threshold_pct": 10.0,
        "wet_bed_damp_slope": 0.04,
        "wet_bed_damp_min": 0.65,
        "bed_temp_coeff_texh": 0.6,
        "bed_temp_coeff_tsfb": 0.18,
        "bed_temp_offset_c": -3.1
      },
      "stage3_vfb": {
        "zone1": {
          "dx_nom_pct": 1.1,
          "x_eq_pct": 1.8,
          "x_in_ref_pct": 4.6,
          "drive_exp": 0.6,
          "t_ref_c": 80.0,
          "k_temp": 0.014,
          "flow_ref_kgh": 3500.0,
          "flow_exp": 0.85
        },
        "zone2": {
          "dx_nom_pct": 0.65,
          "x_eq_pct": 1.6,
          "x_in_ref_pct": 3.5,
          "drive_exp": 0.6,
          "t_ref_c": 60.0,
          "k_temp": 0.015,
          "flow_ref_kgh": 3000.0,
          "flow_exp": 0.85
        },
        "zone3_cooling": {
          "dx_nom_pct": 0.05,
          "x_eq_pct": 1.6,
          "x_in_ref_pct": 2.85,
          "flow_ref_kgh": 4500.0,
          "flow_exp": 0.85,
          "cooling_ntu_nom": 1.35,
          "solids_load_exp": 0.35
        }
      }
    },
    "controllers": {
      "training_only": true,
      "exhaust_temp_to_feed_flow": {
        "kp_kgh_per_c": 25.0,
        "ki_kgh_per_c_s": 0.85,
        "mv_min_kgh": 1800.0,
        "mv_max_kgh": 4000.0,
        "anti_windup": true,
        "bumpless_transfer": true
      },
      "chamber_vacuum_to_exhaust_fan": {
        "kp_pct_per_mbar": 10.0,
        "ki_pct_per_mbar_s": 0.6,
        "mv_min_pct": 45.0,
        "mv_max_pct": 95.0
      }
    },
    "alarms": {
      "exhaust_temp_c": {
        "label_en": "Exhaust Air Temperature",
        "label_zh": "排风温度",
        "unit": "°C",
        "lolo": 75.0,
        "lo": 80.0,
        "hi": 92.0,
        "hihi": 98.0,
        "deadband": 0.5,
        "trip_bar": null
      },
      "exhaust_rh_pct": {
        "label_en": "Exhaust Relative Humidity",
        "label_zh": "排风相对湿度",
        "unit": "%",
        "lolo": null,
        "lo": 5.0,
        "hi": 15.0,
        "hihi": 20.0,
        "deadband": 0.3,
        "trip_bar": null
      },
      "powder_moisture_pct": {
        "label_en": "Final Powder Moisture",
        "label_zh": "最终粉末水分",
        "unit": "%",
        "lolo": 1.8,
        "lo": 2.2,
        "hi": 3.4,
        "hihi": 4.0,
        "deadband": 0.05,
        "trip_bar": null
      },
      "powder_outlet_temp_c": {
        "label_en": "Powder Outlet Temperature",
        "label_zh": "出粉温度",
        "unit": "°C",
        "lolo": null,
        "lo": 20.0,
        "hi": 38.0,
        "hihi": 42.0,
        "deadband": 0.5,
        "trip_bar": null
      },
      "hpp_pressure_bar": {
        "label_en": "HPP Discharge Pressure",
        "label_zh": "高压泵出口压力",
        "unit": "bar",
        "lolo": 80.0,
        "lo": 120.0,
        "hi": 220.0,
        "hihi": 240.0,
        "deadband": 3.0,
        "trip_bar": 320.0
      },
      "main_air_temp_c": {
        "label_en": "Main Inlet Air Temperature",
        "label_zh": "主进风温度",
        "unit": "°C",
        "lolo": 165.0,
        "lo": 178.0,
        "hi": 205.0,
        "hihi": 215.0,
        "deadband": 1.0,
        "trip_bar": null
      },
      "vfb_air_flow_total_kgh": {
        "label_en": "VFB Total Air Flow",
        "label_zh": "VFB总风量",
        "unit": "kg/h",
        "lolo": 6500.0,
        "lo": 8500.0,
        "hi": 14500.0,
        "hihi": 16000.0,
        "deadband": 150.0,
        "trip_bar": null
      },
      "atomization_index": {
        "label_en": "Atomization Quality Index",
        "label_zh": "雾化质量指数",
        "unit": "idx",
        "lolo": 55.0,
        "lo": 75.0,
        "hi": null,
        "hihi": null,
        "deadband": 2.0,
        "trip_bar": null
      },
      "dewpoint_margin_c": {
        "label_en": "Exhaust Dew Point Margin",
        "label_zh": "排风露点安全裕度",
        "unit": "°C",
        "lolo": 20.0,
        "lo": 30.0,
        "hi": null,
        "hihi": null,
        "deadband": 1.0,
        "trip_bar": null
      },
      "chamber_pressure_mbar": {
        "label_en": "Chamber Vacuum Pressure (PT-301)",
        "label_zh": "主塔微负压 (PT-301)",
        "unit": "mbar",
        "lolo": -3.5,
        "lo": -3.0,
        "hi": -0.2,
        "hihi": 0.0,
        "deadband": 0.05,
        "trip_bar": null
      },
      "bagfilter_dp_mbar": {
        "label_en": "Bag Filter Differential Pressure (PDT-502)",
        "label_zh": "布袋除尘器压差 (PDT-502)",
        "unit": "mbar",
        "lolo": null,
        "lo": 0.25,
        "hi": 2.0,
        "hihi": 3.2,
        "deadband": 0.08,
        "trip_bar": null
      },
      "bagfilter_pulse_air_bar": {
        "label_en": "Bag Filter Pulse-Jet Air Pressure (PT-503)",
        "label_zh": "布袋脉冲反吹压缩空气压力 (PT-503)",
        "unit": "bar",
        "lolo": 3.5,
        "lo": 4.2,
        "hi": 6.5,
        "hihi": null,
        "deadband": 0.1,
        "trip_bar": null
      },
      "bagfilter_bottom_temp_c": {
        "label_en": "Bag Filter Bottom Anti-Condensation Temp (TT-502B)",
        "label_zh": "布袋底部防结露温度 (TT-502B)",
        "unit": "°C",
        "lolo": 42.0,
        "lo": 48.0,
        "hi": 68.0,
        "hihi": 75.0,
        "deadband": 0.5,
        "trip_bar": null
      },
      "sfb_temp_diff_c": {
        "label_en": "SFB Lower-Upper Bed Temp Differential",
        "label_zh": "SFB上下床层温差 (湿床预警)",
        "unit": "°C",
        "lolo": null,
        "lo": null,
        "hi": 10.0,
        "hihi": 14.0,
        "deadband": 0.4,
        "trip_bar": null
      },
      "active_tank_level_pct": {
        "label_en": "Active Concentrate Balance Tank Level",
        "label_zh": "当前运行平衡罐液位",
        "unit": "%",
        "lolo": 6.0,
        "lo": 20.0,
        "hi": 85.0,
        "hihi": 92.0,
        "deadband": 1.0,
        "trip_bar": null
      },
      "duplex_filter_dp_bar": {
        "label_en": "Duplex Strainer Differential Pressure",
        "label_zh": "双联过滤器压差",
        "unit": "bar",
        "lolo": null,
        "lo": null,
        "hi": 1.0,
        "hihi": 1.5,
        "deadband": 0.05,
        "trip_bar": null
      },
      "hpp_lube_oil_pressure_bar": {
        "label_en": "Active HPP Lube Oil Pressure",
        "label_zh": "运行高压泵润滑油压力",
        "unit": "bar",
        "lolo": 1.5,
        "lo": 2.2,
        "hi": 5.5,
        "hihi": null,
        "deadband": 0.1,
        "trip_bar": null
      },
      "fines_line_a_pressure_mbar": {
        "label_en": "Fines Return Line A Pressure (PT-501A)",
        "label_zh": "细粉回流A线压力 (PT-501A)",
        "unit": "mbar",
        "lolo": null,
        "lo": 15.0,
        "hi": 65.0,
        "hihi": 80.0,
        "deadband": 2.0,
        "trip_bar": null
      }
    },
    "extension_ports": {
      "wet_mix": {
        "enabled": false,
        "interface_signals": [
          "raw_milk_flow_kgh",
          "raw_ts_pct",
          "fat_protein_ratio",
          "viscosity_ref_cp"
        ]
      },
      "evaporator": {
        "enabled": false,
        "interface_signals": [
          "evap_out_flow_kgh",
          "evap_out_ts_pct",
          "evap_out_temp_c",
          "active_eva_line"
        ]
      },
      "packaging": {
        "enabled": false,
        "interface_signals": [
          "powder_production_kgh",
          "powder_moisture_pct",
          "powder_outlet_temp_c",
          "silo_route"
        ]
      },
      "cip": {
        "enabled": false,
        "interface_signals": [
          "equipment_running_state",
          "cip_phase",
          "fouling_reset_trigger"
        ]
      }
    }
  },
  "scenarios": {
    "steady_state": {
      "id": "steady_state",
      "code": "FREE",
      "is_training_case": false,
      "difficulty": "sandbox",
      "startup_preset": "HOT_PRODUCTION",
      "title_en": "Steady-State Sandbox Mode (Hot Production)",
      "title_zh": "稳态自由探索模式（热态生产）",
      "description_en": "Nominal steady-state MSD operation on Line 2 / Tank 2 / HPP 2 (6 lances open) with no injected faults. Experiment freely with setpoints, individual nozzle lances, Feed Shift, Swap HPP, and Manual vs. Auto control.",
      "description_zh": "无故障注入的额定稳态热运行模式（默认2号线/2号平衡罐/2号高压泵、6支喷嘴运行）。可自由调节工艺设定值、单支喷嘴开关、在线切罐/切泵与手自动切换。",
      "learning_objectives_en": [
        "Observe nominal steady-state mass & heat balance across Main Chamber, SFB, 4-Zone VFB, 5 Cyclones, and Bag Filter.",
        "Compare Manual feed control vs. Auto Exhaust-Temp-to-Feed-Flow PI control and test online Feed Shift / Swap HPP."
      ],
      "learning_objectives_zh": [
        "观察主塔、SFB、四段VFB、五旋风与布袋除尘器在额定工况下的物料与热量衡算。",
        "对比手动进料控制与排风温度自动串级PI控制，演练在线切罐与切泵操作。"
      ],
      "initial_control_mode": "MANUAL",
      "max_duration_s": 600,
      "faults": []
    },
    "cold_startup_practice": {
      "id": "cold_startup_practice",
      "code": "SOP-START",
      "is_training_case": false,
      "difficulty": "guided",
      "startup_preset": "COLD_STANDBY",
      "initial_ambient_temp_c": 12.0,
      "title_en": "Cold Standby SOP Startup Practice (Winter Interlock < 15 °C)",
      "title_zh": "冷态开机 SOP 顺控演练（冬季 <15 °C 进风预热联锁）",
      "description_en": "All equipment starts stopped in Cold Standby at 12.0 °C outside air temperature (triggering the <15 °C Air Intake Pre-Heat interlock). Practice the complete generic MSD startup sequence: Air Intake Heat On → Air On (verify -1.5 mbar vacuum & 52 °C bag filter bottom) → Heat On → Transport On → Water On (3.5 bar duplex filter, 240 bar auto-nozzle ramp) → Product On.",
      "description_zh": "全厂设备处于冷态停机状态，室外温度 12.0 °C（触发 <15 °C 进风预热联锁）。按规范顺序演练完整开机流程：进风预热开 → 风机开（监控 -1.5 mbar 负压与布袋底部 52 °C）→ 加热开 → 输送开 → 进水运行（过滤器 3.5 bar、240 bar 自动开枪）→ 进料生产。",
      "learning_objectives_en": [
        "Respect startup sequence interlocks (Outside Air < 15 °C pre-heat, Bag Filter bottom ≥ 50 °C, Chamber vacuum -1.5 mbar, Duplex filter ≥ 3.5 bar, Balance Tank ≥ 20%).",
        "Observe symmetrical 8-lance nozzle auto-opening [1, 5, 3, 7, 2, 6] at 240 bar during Water On & Product On."
      ],
      "learning_objectives_zh": [
        "掌握开机核心顺控联锁（室外<15°C预热、布袋底部≥50°C、塔负压-1.5 mbar、双联滤后≥3.5 bar、平衡罐液位≥20%）。",
        "观察进水与进料升压阶段高压泵达到 240 bar 时按对称序列 [1, 5, 3, 7, 2, 6] 自动逐支开枪。"
      ],
      "initial_control_mode": "MANUAL",
      "max_duration_s": 600,
      "recommended_sequence": [
        "AIR_INTAKE_HEAT_ON",
        "AIR_ON",
        "HEAT_ON",
        "TRANSPORT_ON",
        "WATER_ON",
        "PRODUCT_ON"
      ],
      "faults": []
    },
    "case_01_feed_ts_drop": {
      "id": "case_01_feed_ts_drop",
      "code": "Case 01",
      "is_training_case": true,
      "difficulty": "beginner",
      "startup_preset": "HOT_PRODUCTION",
      "title_en": "Case 01: Feed TS% Drop",
      "title_zh": "案例 01：进料固含量 (TS%) 下降",
      "description_en": "Upstream evaporator concentration drops from 48% to 43% TS. Inline density meter (DT-232) drops from 1191 to 1169 kg/m³, higher water load cools exhaust temp, SFB upper/lower ΔT widens, powder moisture climbs, and HPP pressure dips slightly.",
      "description_zh": "上游蒸发器出料固含量由 48% 降至 43%。在线密度计 (DT-232) 由 1191 降至 1169 kg/m³，进料含水率升高导致排风温度下降、SFB上下温差拉大、粉末水分超标、产量降低，同时高压泵压力略微下降。",
      "learning_objectives_en": [
        "Distinguish Feed TS% drop (inline density drops, HPP pressure dips, powder output drops) from Feed Flow surge (HPP pressure rises).",
        "Restore exhaust temperature and final powder moisture by reducing feed flow (or engaging AUTO mode) and trimming thermal input.",
        "Avoid the classic trap of increasing feed flow to recover falling powder production."
      ],
      "learning_objectives_zh": [
        "区分进料固含量下降（在线密度与高压泵压力同步下降、产量降低）与进料流量突增（高压泵压力飙升）的仪表特征。",
        "通过降低进料流量（或切换自动控制）并适度微调热风温度，恢复排风温度与最终粉末水分。",
        "避免为追回下降的出粉量而盲目增大进料流量的典型误操作。"
      ],
      "initial_control_mode": "MANUAL",
      "max_duration_s": 360,
      "faults": [
        {
          "fault_type": "feed_ts_offset",
          "target_param": "feed_ts_pct",
          "trigger_time_s": 15,
          "ramp_duration_s": 30,
          "delta": -5.0
        }
      ],
      "diagnosis": {
        "correct_root_cause": "feed_ts_drop",
        "related_subsystem": "feed_system",
        "hint_en": "Check Inline Density (DT-232), Exhaust Temp, Powder Production, and HPP Pressure together: why did Density & HPP pressure drop while Exhaust Temp fell?",
        "hint_zh": "联合观察在线密度计 (DT-232)、排风温度、出粉产量与高压泵压力：为何排风温度下降的同时，进料密度与高压泵压力也同步下降？"
      },
      "expected_actions": {
        "primary_strategies": [
          {
            "id": "reduce_feed_flow",
            "description_en": "Reduce Feed Flow SP by at least 150 kg/h to lower water load",
            "description_zh": "降低进料流量设定值至少 150 kg/h 以减轻蒸发负荷",
            "param": "feed_flow_kgh",
            "direction": "decrease",
            "min_delta": 150.0,
            "points": 20
          },
          {
            "id": "enable_auto_mode",
            "description_en": "Switch to AUTO mode (Exhaust Temp -> Feed Flow PI) to auto-reduce feed load",
            "description_zh": "切换至自动控制模式 (AUTO)，由排风温度PI自动下调进料量",
            "param": "control_mode",
            "expected_value": "AUTO",
            "points": 20
          }
        ],
        "secondary_actions": [
          {
            "id": "boost_main_air_temp",
            "description_en": "Modestly raise Main Inlet Air Temp SP (+2 to +8 °C)",
            "description_zh": "适度提高主进风温度设定值 (+2~+8 °C)",
            "param": "main_air_temp_c",
            "direction": "increase",
            "min_delta": 2.0,
            "max_safe_delta": 12.0,
            "points": 5
          },
          {
            "id": "boost_sfb_air_temp",
            "description_en": "Modestly raise SFB Air Temp SP (+3 to +10 °C)",
            "description_zh": "适度提高内置流化床 (SFB) 进风温度 (+3~+10 °C)",
            "param": "sfb_air_temp_c",
            "direction": "increase",
            "min_delta": 3.0,
            "max_safe_delta": 15.0,
            "points": 5
          }
        ]
      },
      "wrong_actions": [
        {
          "id": "increase_feed_flow_trap",
          "description_en": "Increasing Feed Flow SP while Exhaust Temp is falling (chasing powder output causes severe chamber wetting)",
          "description_zh": "排风温度下降时反向增大进料流量（试图追回产量会导致塔内粘壁潮湿）",
          "param": "feed_flow_kgh",
          "direction": "increase",
          "threshold_delta": 80.0,
          "penalty_points": 12
        },
        {
          "id": "drop_main_air_temp_trap",
          "description_en": "Lowering Main Inlet Air Temp SP during low Exhaust Temp event",
          "description_zh": "在排风温度偏低时进一步降低主进风温度",
          "param": "main_air_temp_c",
          "direction": "decrease",
          "threshold_delta": 3.0,
          "penalty_points": 8
        }
      ],
      "recovery_targets": {
        "hold_duration_s": 45,
        "variables": {
          "exhaust_temp_c": {
            "min": 82.0,
            "max": 89.0
          },
          "powder_moisture_pct": {
            "min": 2.2,
            "max": 3.3
          },
          "exhaust_rh_pct": {
            "min": 5.0,
            "max": 14.5
          }
        }
      },
      "time_benchmarks_s": {
        "excellent_action_s": 30,
        "good_action_s": 60,
        "acceptable_action_s": 120,
        "target_recovery_s": 180
      }
    },
    "case_02_feed_flow_surge": {
      "id": "case_02_feed_flow_surge",
      "code": "Case 02",
      "is_training_case": true,
      "difficulty": "beginner",
      "startup_preset": "HOT_PRODUCTION",
      "title_en": "Case 02: Feed Flow Surge",
      "title_zh": "案例 02：进料流量突增",
      "description_en": "A feed pump speed disturbance injects +450 kg/h (+15%) excess concentrate flow. HPP pressure surges toward HIHI, exhaust temperature plunges, and wet off-spec powder moisture spikes above 4.0%.",
      "description_zh": "高压泵转速异常扰动导致实际进料量突增 +450 kg/h (+15%)。高压泵压力飙升逼近高高限、排风温度骤降、粉末水分突破 4.0% 超标风险。",
      "learning_objectives_en": [
        "Recognize the coupled signature of a Feed Flow surge: rising Feed Flow, rising HPP Pressure, stable inline density, and plunging Exhaust Temp.",
        "Act rapidly to cut feed flow back to nominal (or engage AUTO mode) before chamber wetting occurs."
      ],
      "learning_objectives_zh": [
        "识别进料流量突增的典型组合特征：进料量上升、高压泵压力飙升、密度不变但排风温度骤降与水分急剧升高。",
        "迅速下调进料流量设定值（或切换自动模式），在干燥塔发生粘壁前恢复热质平衡。"
      ],
      "initial_control_mode": "MANUAL",
      "max_duration_s": 360,
      "faults": [
        {
          "fault_type": "feed_flow_bias",
          "target_param": "feed_flow_kgh",
          "trigger_time_s": 15,
          "ramp_duration_s": 20,
          "delta": 450.0
        }
      ],
      "diagnosis": {
        "correct_root_cause": "feed_flow_surge",
        "related_subsystem": "feed_system",
        "hint_en": "Notice that both Feed Flow and HPP Pressure surged sharply while Exhaust Temp plunged and Powder Moisture spiked.",
        "hint_zh": "注意进料流量与高压泵压力同步急剧上升，同时排风温度骤降、粉末水分飙升。"
      },
      "expected_actions": {
        "primary_strategies": [
          {
            "id": "cut_feed_flow",
            "description_en": "Reduce Feed Flow SP by at least 300 kg/h to offset the surge",
            "description_zh": "下调进料流量设定值至少 300 kg/h 以抵消进料突增",
            "param": "feed_flow_kgh",
            "direction": "decrease",
            "min_delta": 300.0,
            "points": 22
          },
          {
            "id": "enable_auto_mode",
            "description_en": "Switch to AUTO mode to automatically pull feed rate back down",
            "description_zh": "切换至自动模式 (AUTO)，自动回调进料流量稳定排风温度",
            "param": "control_mode",
            "expected_value": "AUTO",
            "points": 22
          }
        ],
        "secondary_actions": [
          {
            "id": "trim_main_air_temp",
            "description_en": "Temporarily trim Main Inlet Air Temp SP up (+2 to +6 °C) to speed moisture recovery",
            "description_zh": "临时微调主进风温度 (+2~+6 °C) 加速排风温度与水分恢复",
            "param": "main_air_temp_c",
            "direction": "increase",
            "min_delta": 2.0,
            "max_safe_delta": 10.0,
            "points": 3
          }
        ]
      },
      "wrong_actions": [
        {
          "id": "increase_feed_flow_trap",
          "description_en": "Further increasing Feed Flow SP during a feed surge (severe overpressure & wetting)",
          "description_zh": "进料突增工况下继续增大进料流量（引发高压泵超压与塔内严重潮湿）",
          "param": "feed_flow_kgh",
          "direction": "increase",
          "threshold_delta": 50.0,
          "penalty_points": 15
        },
        {
          "id": "close_nozzles_trap",
          "description_en": "Reducing active nozzle count (4x_std / 5x_std) during high feed flow (spikes HPP pressure > 300 bar)",
          "description_zh": "在高进料量时减少喷嘴数量（导致高压泵超压跳车）",
          "param": "nozzle_config",
          "forbidden_values": [
            "4x_std",
            "5x_std"
          ],
          "penalty_points": 12
        },
        {
          "id": "drop_main_air_temp_trap",
          "description_en": "Lowering Main Inlet Air Temp SP while Exhaust Temp is already in LO/LOLO",
          "description_zh": "在排风温度已偏低时降低主进风温度",
          "param": "main_air_temp_c",
          "direction": "decrease",
          "threshold_delta": 3.0,
          "penalty_points": 8
        }
      ],
      "recovery_targets": {
        "hold_duration_s": 45,
        "variables": {
          "exhaust_temp_c": {
            "min": 82.0,
            "max": 89.0
          },
          "powder_moisture_pct": {
            "min": 2.2,
            "max": 3.3
          },
          "hpp_pressure_bar": {
            "min": 130.0,
            "max": 215.0
          }
        }
      },
      "time_benchmarks_s": {
        "excellent_action_s": 25,
        "good_action_s": 55,
        "acceptable_action_s": 110,
        "target_recovery_s": 170
      }
    },
    "case_03_main_air_temp_drop": {
      "id": "case_03_main_air_temp_drop",
      "code": "Case 03",
      "is_training_case": true,
      "difficulty": "intermediate",
      "startup_preset": "HOT_PRODUCTION",
      "title_en": "Case 03: Main Inlet Air Temperature Drop",
      "title_zh": "案例 03：主进风温度下降",
      "description_en": "Steam supply pressure dips across main heater HX-103, causing an -18 °C drop in Main Inlet Air Temperature (190 → 172 °C). Exhaust temperature drops into LOLO (< 75 °C) and powder moisture climbs rapidly while HPP pressure stays unchanged.",
      "description_zh": "主加热器 (HX-103) 蒸汽压力波动导致主进风温度下降 18 °C（190 → 172 °C）。高压泵压力不变，但排风温度迅速跌破低低限 (< 75 °C)，粉末水分大幅超标。",
      "learning_objectives_en": [
        "Identify loss of thermal input (Main Inlet Air Temp LO alarm, stable Feed Flow & HPP Pressure).",
        "Re-establish energy balance by raising Main Air Temp SP (if heater headroom exists) and/or cutting Feed Flow (or engaging AUTO mode) to protect Exhaust Temp."
      ],
      "learning_objectives_zh": [
        "识别主热风供热不足的典型特征（主进风温度低报，进料量与高压泵压力维持平稳）。",
        "通过提升主进风/SFB温度设定值或降低进料流量（切换自动模式）以匹配当前供热能力，优先守住排风温度防线。"
      ],
      "initial_control_mode": "MANUAL",
      "max_duration_s": 360,
      "faults": [
        {
          "fault_type": "main_air_temp_offset",
          "target_param": "main_air_temp_c",
          "trigger_time_s": 15,
          "ramp_duration_s": 25,
          "delta": -18.0
        }
      ],
      "diagnosis": {
        "correct_root_cause": "main_air_temp_drop",
        "related_subsystem": "air_handling",
        "hint_en": "Feed Flow and HPP Pressure are rock steady at 3000 kg/h and 180 bar — check the upstream Main Inlet Air Temperature (TT-103).",
        "hint_zh": "进料量与高压泵压力均保持正常稳态，请重点检查主进风温度 (TT-103) 的变化趋势。"
      },
      "expected_actions": {
        "primary_strategies": [
          {
            "id": "restore_main_air_temp_sp",
            "description_en": "Increase Main Inlet Air Temp SP (+10 to +20 °C) to compensate steam supply dip",
            "description_zh": "提高主进风温度设定值 (+10~+20 °C) 补偿蒸汽压力下降",
            "param": "main_air_temp_c",
            "direction": "increase",
            "min_delta": 10.0,
            "points": 20
          },
          {
            "id": "reduce_feed_for_heat_loss",
            "description_en": "Reduce Feed Flow SP by at least 250 kg/h to match reduced thermal duty",
            "description_zh": "下调进料流量设定值至少 250 kg/h 以匹配降低后的干燥热负荷",
            "param": "feed_flow_kgh",
            "direction": "decrease",
            "min_delta": 250.0,
            "points": 20
          },
          {
            "id": "enable_auto_mode",
            "description_en": "Switch to AUTO mode so PI controller immediately cuts feed load to protect Exhaust Temp",
            "description_zh": "切换至自动模式 (AUTO)，自动降负荷保护排风温度",
            "param": "control_mode",
            "expected_value": "AUTO",
            "points": 20
          }
        ],
        "secondary_actions": [
          {
            "id": "boost_sfb_temp",
            "description_en": "Boost SFB Air Temp SP (+4 to +10 °C) to support post-drying",
            "description_zh": "适当提高 SFB 进风温度 (+4~+10 °C) 辅助二段干燥",
            "param": "sfb_air_temp_c",
            "direction": "increase",
            "min_delta": 4.0,
            "max_safe_delta": 15.0,
            "points": 5
          },
          {
            "id": "boost_main_air_flow",
            "description_en": "Increase Main Air Flow SP slightly (+1000 to +3000 kg/h) to raise heat capacity",
            "description_zh": "适度增大主进风量 (+1000~+3000 kg/h) 增加总热风携带热量",
            "param": "main_air_flow_kgh",
            "direction": "increase",
            "min_delta": 1000.0,
            "max_safe_delta": 5000.0,
            "points": 5
          }
        ]
      },
      "wrong_actions": [
        {
          "id": "increase_feed_flow_trap",
          "description_en": "Increasing Feed Flow SP when thermal input has dropped (drives Exhaust Temp below 70 °C)",
          "description_zh": "在主热风供热不足时继续加大进料量（导致排风温度跌破 70 °C 严重粘壁）",
          "param": "feed_flow_kgh",
          "direction": "increase",
          "threshold_delta": 80.0,
          "penalty_points": 12
        },
        {
          "id": "reduce_main_air_temp_trap",
          "description_en": "Further lowering Main Air Temp SP during heater dip",
          "description_zh": "继续降低主进风温度设定值",
          "param": "main_air_temp_c",
          "direction": "decrease",
          "threshold_delta": 3.0,
          "penalty_points": 10
        }
      ],
      "recovery_targets": {
        "hold_duration_s": 45,
        "variables": {
          "exhaust_temp_c": {
            "min": 81.5,
            "max": 89.5
          },
          "powder_moisture_pct": {
            "min": 2.2,
            "max": 3.3
          },
          "exhaust_rh_pct": {
            "min": 5.0,
            "max": 14.5
          }
        }
      },
      "time_benchmarks_s": {
        "excellent_action_s": 30,
        "good_action_s": 60,
        "acceptable_action_s": 120,
        "target_recovery_s": 185
      }
    },
    "case_04_vfb_air_flow_drop": {
      "id": "case_04_vfb_air_flow_drop",
      "code": "Case 04",
      "is_training_case": true,
      "difficulty": "intermediate",
      "startup_preset": "HOT_PRODUCTION",
      "title_en": "Case 04: VFB Air Flow Drop",
      "title_zh": "案例 04：振动流化床 (VFB) 风量下降",
      "description_en": "VFB supply air damper/filter restriction reduces effective VFB air flow across Zones A+B, C, and D by 45% (11,000 → 6,050 kg/h). The Main Chamber and SFB remain completely normal, yet final powder moisture creeps up and Powder Outlet Temperature climbs above 41 °C (caking & fat-melting risk).",
      "description_zh": "VFB 供风风机/风阀故障导致 A+B/C/D 四段总流化冷却风量骤降 45%（11,000 → 6,050 kg/h）。主塔排风温度与高压泵均完全正常，但最终粉末水分上升、出粉温度突破 41 °C（存在结块与游离脂肪析出风险）。",
      "learning_objectives_en": [
        "Isolate downstream Stage-3 (VFB) faults from Stage-1/2 (Main Tower & SFB) faults using stage-wise telemetry.",
        "Restore VFB total air flow to recover both final drying (Zones A+B, C) and powder cooling (Zone D).",
        "Avoid unnecessarily disturbing the Main Drying Chamber when Exhaust Temp is already on target."
      ],
      "learning_objectives_zh": [
        "通过分段仪表定位下游三段 (VFB) 故障：主塔和 SFB 全部正常，仅出粉温度与水分异常。",
        "及时提高 VFB 总风量设定值并配合温区微调，同步恢复后干燥与冷却性能。",
        "避免在主塔工况正常时盲目大幅提高主进风温度或削减进料。"
      ],
      "initial_control_mode": "MANUAL",
      "max_duration_s": 360,
      "faults": [
        {
          "fault_type": "vfb_air_flow_offset",
          "target_param": "vfb_air_flow_total_kgh",
          "trigger_time_s": 15,
          "ramp_duration_s": 25,
          "delta": -4950.0
        }
      ],
      "diagnosis": {
        "correct_root_cause": "vfb_air_flow_drop",
        "related_subsystem": "vfb",
        "hint_en": "Main Chamber Exhaust Temp (85 °C) and HPP Pressure (180 bar) are untouched — inspect the downstream VFB Zones A+B/C/D Air Flow and Powder Outlet Temp!",
        "hint_zh": "主塔排风温度 (85 °C) 与高压泵压力 (180 bar) 完全稳定，请重点检查下游 VFB 各段风量与出粉温度！"
      },
      "expected_actions": {
        "primary_strategies": [
          {
            "id": "restore_vfb_air_flow",
            "description_en": "Increase VFB Total Air Flow SP by at least 3000 kg/h to restore fluidization and Zone D cooling",
            "description_zh": "提高 VFB 总风量设定值至少 3000 kg/h，恢复流化干燥与 D段冷却风量",
            "param": "vfb_air_flow_total_kgh",
            "direction": "increase",
            "min_delta": 3000.0,
            "points": 20
          }
        ],
        "secondary_actions": [
          {
            "id": "trim_vfb_z1_temp",
            "description_en": "Boost VFB Zone A+B drying temp (+4 to +12 °C) to assist moisture recovery",
            "description_zh": "适当提高 VFB A+B段干燥温度 (+4~+12 °C) 辅助降水分",
            "param": "vfb_z1_temp_c",
            "direction": "increase",
            "min_delta": 4.0,
            "max_safe_delta": 15.0,
            "points": 3
          },
          {
            "id": "trim_vfb_z3_cooling",
            "description_en": "Lower VFB Zone D cooling air temp (-2 to -5 °C) to enhance powder cooling",
            "description_zh": "适度降低 VFB D段冷风温度 (-2~-5 °C) 强化出粉冷却",
            "param": "vfb_z3_temp_c",
            "direction": "decrease",
            "min_delta": 2.0,
            "max_safe_delta": 7.0,
            "points": 2
          }
        ]
      },
      "wrong_actions": [
        {
          "id": "overheat_main_air_trap",
          "description_en": "Cranking Main Inlet Air Temp SP up > +12 °C while Main Chamber is normal (overheats exhaust & fails to cool powder)",
          "description_zh": "主塔正常时盲目大幅提高主进风温度 (> +12 °C)，导致排风超温且无法解决出粉过热",
          "param": "main_air_temp_c",
          "direction": "increase",
          "threshold_delta": 12.0,
          "penalty_points": 10
        },
        {
          "id": "reduce_vfb_flow_trap",
          "description_en": "Further reducing VFB Air Flow SP (causes severe bed collapse & powder overheating > 45 °C)",
          "description_zh": "继续降低 VFB 风量设定值（导致塌床与出粉严重超温）",
          "param": "vfb_air_flow_total_kgh",
          "direction": "decrease",
          "threshold_delta": 500.0,
          "penalty_points": 12
        }
      ],
      "recovery_targets": {
        "hold_duration_s": 45,
        "variables": {
          "powder_moisture_pct": {
            "min": 2.2,
            "max": 3.3
          },
          "powder_outlet_temp_c": {
            "min": 24.0,
            "max": 36.5
          },
          "exhaust_temp_c": {
            "min": 82.0,
            "max": 89.5
          }
        }
      },
      "time_benchmarks_s": {
        "excellent_action_s": 30,
        "good_action_s": 65,
        "acceptable_action_s": 130,
        "target_recovery_s": 190
      }
    },
    "case_05_nozzle_clogging": {
      "id": "case_05_nozzle_clogging",
      "code": "Case 05",
      "is_training_case": true,
      "difficulty": "advanced",
      "startup_preset": "HOT_PRODUCTION",
      "title_en": "Case 05: Pressure Nozzle Partial Clogging",
      "title_zh": "案例 05：压力喷嘴部分堵塞",
      "description_en": "Partial fouling in active Nozzle Line 2 reduces effective discharge coefficient Cd from 1.00 to 0.80. HPP pressure spikes violently above 280 bar (HIHI!), droplet SMD coarsens, Atomization Index drops below 60, final moisture climbs to 3.8%, while Exhaust Temp paradoxically rises slightly.",
      "description_zh": "运行喷嘴组 (2号线) 发生部分蛋白焦结堵塞（有效流通系数 Cd 由 1.00 降至 0.80）。高压泵压力剧烈飙升至 280 bar 以上（高高限报警！）、雾滴粒径变粗、雾化指数跌破 60、最终水分升至 3.8%，且排风温度反常略微升高。",
      "learning_objectives_en": [
        "Recognize the unmistakable signature of partial nozzle clogging: HPP Pressure HIHI spike at constant Feed Flow + crashing Atomization Index + rising moisture despite slightly higher Exhaust Temp.",
        "Immediately protect the HPP from overpressure trip by opening a standby clean nozzle lance (Lance 4/8 → 7x_std/8x_std or 6x_large) and/or cutting Feed Flow SP.",
        "Avoid catastrophic traps: closing nozzles (4x_std/5x_std) or raising feed flow in response to slightly elevated Exhaust Temp."
      ],
      "learning_objectives_zh": [
        "识别喷嘴部分堵塞的典型特征：进料量不变时高压泵压力高高报、雾化指数骤降、水分升高且排风温度反常略升。",
        "立即采取降压保护与雾化恢复措施：开启备用洁净喷枪（4号/8号枪 → 7x_std / 8x_std 或 6x_large）和/或下调进料流量。",
        "严防致命误操作：切勿减少喷嘴数量或因排风温度略高而盲目增加进料流量（将触发 >320 bar 超压跳车）。"
      ],
      "initial_control_mode": "MANUAL",
      "max_duration_s": 360,
      "faults": [
        {
          "fault_type": "nozzle_clog_severity",
          "target_param": "clog_severity",
          "trigger_time_s": 15,
          "ramp_duration_s": 25,
          "delta": 0.2
        }
      ],
      "diagnosis": {
        "correct_root_cause": "nozzle_clogging",
        "related_subsystem": "nozzle_bank",
        "hint_en": "Feed Flow is steady at 3000 kg/h, yet HPP Pressure rocketed past 280 bar and Atomization Index collapsed while Exhaust Temp crept UP slightly.",
        "hint_zh": "进料量保持 3000 kg/h 未变，但高压泵压力突破 280 bar、雾化指数暴跌，而排风温度反而略升 — 这是喷嘴雾化端堵塞的典型特征。"
      },
      "expected_actions": {
        "primary_strategies": [
          {
            "id": "switch_standby_or_large_nozzle",
            "description_en": "Open standby clean nozzle lance (7x_std / 8x_std) or switch to 6x_large to relieve HPP pressure & restore atomization",
            "description_zh": "开启备用洁净喷枪 (7x_std / 8x_std) 或切换至 6x_large，立即卸压并改善雾化",
            "param": "nozzle_config",
            "expected_values": [
              "7x_std",
              "8x_std",
              "6x_large"
            ],
            "points": 20
          },
          {
            "id": "reduce_feed_relieve_pressure",
            "description_en": "Reduce Feed Flow SP by at least 250 kg/h to bring HPP pressure safely below 220 bar",
            "description_zh": "下调进料流量设定值至少 250 kg/h，将高压泵压力迅速降至 220 bar 安全线以下",
            "param": "feed_flow_kgh",
            "direction": "decrease",
            "min_delta": 250.0,
            "points": 18
          }
        ],
        "secondary_actions": [
          {
            "id": "modest_feed_trim_with_nozzle_switch",
            "description_en": "Combine nozzle switch with a modest feed trim (-100 to -250 kg/h) or SFB temp boost (+3 to +8 °C) to pull moisture cleanly into spec",
            "description_zh": "切换喷嘴后配合适度微调进料量 (-100~-250 kg/h) 或提高 SFB 温度 (+3~+8 °C) 使水分精准达标",
            "param": "feed_flow_kgh",
            "direction": "decrease",
            "min_delta": 100.0,
            "max_safe_delta": 500.0,
            "points": 5
          },
          {
            "id": "boost_sfb_temp_clog",
            "description_en": "Raise SFB Air Temp SP (+4 to +10 °C) to compensate slightly coarser droplets",
            "description_zh": "适度提高 SFB 进风温度 (+4~+10 °C) 弥补粗液滴造成的二段水分偏高",
            "param": "sfb_air_temp_c",
            "direction": "increase",
            "min_delta": 4.0,
            "max_safe_delta": 15.0,
            "points": 5
          }
        ]
      },
      "wrong_actions": [
        {
          "id": "fewer_nozzles_trap",
          "description_en": "Switching to fewer nozzles (4x_std or 5x_std) during clogging — causes catastrophic HPP overpressure trip (> 320 bar)!",
          "description_zh": "在喷嘴堵塞时减少喷嘴数量 (4x_std / 5x_std) — 导致高压泵严重超压跳车 (> 320 bar)！",
          "param": "nozzle_config",
          "forbidden_values": [
            "4x_std",
            "5x_std"
          ],
          "penalty_points": 18
        },
        {
          "id": "increase_feed_flow_trap",
          "description_en": "Increasing Feed Flow SP because Exhaust Temp rose slightly — drives HPP into > 320 bar trip!",
          "description_zh": "误因排风温度略升而增加进料量 — 直接引发高压泵超压跳车！",
          "param": "feed_flow_kgh",
          "direction": "increase",
          "threshold_delta": 60.0,
          "penalty_points": 15
        }
      ],
      "recovery_targets": {
        "hold_duration_s": 45,
        "variables": {
          "hpp_pressure_bar": {
            "min": 115.0,
            "max": 215.0
          },
          "powder_moisture_pct": {
            "min": 2.2,
            "max": 3.3
          },
          "exhaust_temp_c": {
            "min": 82.0,
            "max": 92.0
          }
        }
      },
      "time_benchmarks_s": {
        "excellent_action_s": 25,
        "good_action_s": 55,
        "acceptable_action_s": 110,
        "target_recovery_s": 180
      }
    },
    "case_06_bagfilter_dp_high": {
      "id": "case_06_bagfilter_dp_high",
      "code": "Case 06",
      "is_training_case": true,
      "difficulty": "advanced",
      "startup_preset": "HOT_PRODUCTION",
      "title_en": "Case 06: Bag Filter ΔP Spike & Pulse-Jet Air Drop",
      "title_zh": "案例 06：布袋除尘器压差飙升与脉冲反吹失压",
      "description_en": "Compressed air supply to Bag Filter (BF-01) pulse-jet headers drops from 5.0 to 3.2 bar (LOLO), causing rapid dust cake blinding across the filter bags. Bag Filter ΔP spikes from 0.90 to >3.5 mbar (HIHI), choking Main Exhaust Fan (FN-501) draft and driving Main Drying Chamber pressure positive (> 0.0 mbar HIHI — dust escape hazard!).",
      "description_zh": "布袋除尘器 (BF-01) 脉冲反吹压缩空气压力由 5.0 bar 跌至 3.2 bar（低低限报警），滤袋粉饼迅速糊袋堵塞。布袋压差由 0.90 mbar 飙升至 >3.5 mbar（高高限），主排风机抽风受阻导致主干燥塔微负压失控转为正压 (> 0.0 mbar 高高限粉尘外逸风险！)。",
      "learning_objectives_en": [
        "Recognize the coupled exhaust-side fault signature: Bag Filter Pulse Air LOLO + Bag Filter ΔP HIHI + Chamber Vacuum climbing into positive pressure (> 0.0 mbar).",
        "Immediately restore/boost pulse-jet compressed air (backup header / pulse boost), ensure BF hammers (HM-502) are running, and trim Main Air Flow & Feed Flow to recover safe negative chamber vacuum.",
        "Avoid the dangerous trap of increasing Main Air Flow (forces more air into a choked baghouse and spikes positive chamber pressure)."
      ],
      "learning_objectives_zh": [
        "识别尾气侧耦合故障特征：脉冲反吹气源低低报 + 布袋压差高高报 + 主干燥塔负压丧失转为正压 (> 0.0 mbar)。",
        "第一时间恢复/增压脉冲反吹气源、确认布袋气锤 (HM-502) 开启，并同步下调主进风量与进料负荷，迅速恢复塔内微负压。",
        "严防误操作：切勿在布袋堵塞时增大主进风量（将急剧恶化主塔正压外喷粉尘）。"
      ],
      "initial_control_mode": "MANUAL",
      "max_duration_s": 360,
      "faults": [
        {
          "fault_type": "bagfilter_pulse_air_offset",
          "target_param": "bagfilter_pulse_air_bar",
          "trigger_time_s": 15,
          "ramp_duration_s": 20,
          "delta": -1.8
        },
        {
          "fault_type": "bagfilter_fouling_mbar",
          "target_param": "bagfilter_dp_mbar",
          "trigger_time_s": 18,
          "ramp_duration_s": 35,
          "delta": 1.8
        }
      ],
      "diagnosis": {
        "correct_root_cause": "bagfilter_dp_high",
        "related_subsystem": "cyclone",
        "hint_en": "Chamber Vacuum (PT-301) is climbing toward POSITIVE pressure! Check Bag Filter ΔP (PDT-502) and Pulse-Jet Air Pressure (PT-503) downstream.",
        "hint_zh": "主干燥塔微负压 (PT-301) 正在丧失并逼近正压！请立即检查下游布袋压差 (PDT-502) 与脉冲反吹气压 (PT-503)。"
      },
      "expected_actions": {
        "primary_logic": "sum",
        "primary_strategies": [
          {
            "id": "restore_pulse_jet_air",
            "description_en": "Restore / boost Bag Filter pulse-jet compressed air (enable Pulse Boost or raise SP >= 4.8 bar)",
            "description_zh": "恢复/增压布袋脉冲反吹压缩空气（开启备用气源/强吹或提升反吹压力至 ≥ 4.8 bar）",
            "param": "bagfilter_pulse_boost",
            "expected_value": true,
            "points": 16
          },
          {
            "id": "reduce_main_air_flow_relief",
            "description_en": "Reduce Main Air Flow SP by at least 2000 kg/h to relieve baghouse face velocity & restore negative chamber vacuum",
            "description_zh": "下调主进风量设定值至少 2000 kg/h，降低布袋过滤风速以迅速恢复塔内微负压",
            "param": "main_air_flow_kgh",
            "direction": "decrease",
            "min_delta": 2000.0,
            "points": 16
          }
        ],
        "secondary_actions": [
          {
            "id": "trim_feed_with_air_reduction",
            "description_en": "Trim Feed Flow SP (-150 to -450 kg/h) or switch to AUTO to keep Exhaust Temp & moisture balanced at lower air flow",
            "description_zh": "配合降风同步下调进料量 (-150~-450 kg/h) 或切至 AUTO 维持排风温度与水分稳定",
            "param": "feed_flow_kgh",
            "direction": "decrease",
            "min_delta": 150.0,
            "max_safe_delta": 600.0,
            "points": 5
          },
          {
            "id": "enable_auto_mode_bf",
            "description_en": "Switch to AUTO mode to automatically balance feed against reduced drying airflow",
            "description_zh": "切换至自动模式 (AUTO) 自动匹配降风后的蒸发负荷",
            "param": "control_mode",
            "expected_value": "AUTO",
            "points": 4
          }
        ]
      },
      "wrong_actions": [
        {
          "id": "increase_main_air_trap",
          "description_en": "Increasing Main Air Flow SP while Bag Filter is blinded — forces severe positive pressure inside the drying chamber!",
          "description_zh": "布袋压差高报时反而增大主进风量 — 导致主塔严重正压粉尘外泄！",
          "param": "main_air_flow_kgh",
          "direction": "increase",
          "threshold_delta": 1000.0,
          "penalty_points": 15
        },
        {
          "id": "disable_bf_hammers_trap",
          "description_en": "Turning OFF Bag Filter hammers (HM-502) during high ΔP blinding event",
          "description_zh": "布袋高差压时关闭布袋气锤 (HM-502)",
          "param": "hammer_bag_filter",
          "forbidden_values": [
            false
          ],
          "penalty_points": 10
        }
      ],
      "recovery_targets": {
        "hold_duration_s": 45,
        "variables": {
          "bagfilter_dp_mbar": {
            "min": 0.4,
            "max": 1.85
          },
          "chamber_pressure_mbar": {
            "min": -2.4,
            "max": -0.4
          },
          "exhaust_temp_c": {
            "min": 81.5,
            "max": 90.0
          },
          "powder_moisture_pct": {
            "min": 2.2,
            "max": 3.35
          }
        }
      },
      "time_benchmarks_s": {
        "excellent_action_s": 30,
        "good_action_s": 60,
        "acceptable_action_s": 120,
        "target_recovery_s": 190
      }
    },
    "case_07_tank_swap_and_hpp_swap": {
      "id": "case_07_tank_swap_and_hpp_swap",
      "code": "Case 07",
      "is_training_case": true,
      "difficulty": "advanced",
      "startup_preset": "HOT_PRODUCTION",
      "title_en": "Case 07: Balance Tank Low + HPP Lube Warning (Online Feed Shift & Swap HPP)",
      "title_zh": "案例 07：平衡罐低液位与高压泵润滑油压低（在线切罐与切泵）",
      "description_en": "Active Balance Tank 2 (TK-202) stops receiving evaporator inflow and begins draining rapidly toward LO (20%) and LOLO (6% auto-Product-Off trip), while Active HPP 2 develops a low lube oil pressure warning (3.5 → 1.8 bar). Standby Tank 1 (TK-201, 75% level) and Standby HPP 1 (1420 h, healthy lube system) are ready. Execute bumpless Feed Shift (TK-202 → TK-201) and Swap HPP (HPP-2 → HPP-1) without disrupting powder quality!",
      "description_zh": "当前运行的 2 号平衡罐 (TK-202) 上游来料中断，液位快速跌向低报 (20%) 及低低报 (6% 自动停料联锁)；同时运行的 2 号高压泵 (HPP-2) 润滑油压由 3.5 bar 跌至 1.8 bar 低报。备用 1 号平衡罐 (TK-201, 75% 液位) 与 1 号高压泵 (HPP-1, 1420h 健康备用) 已就绪。请执行无扰动在线切罐 (Feed Shift) 与在线切泵 (Swap HPP)，确保干燥与粉末质量全程不中断！",
      "learning_objectives_en": [
        "Monitor dual-train auxiliaries (active tank level & active HPP lube oil pressure) alongside core drying KPIs.",
        "Execute the proper two-stage Feed Shift sequence (FEED_SHIFT_INITIAL → FEED_SHIFT_ON) before Tank 2 hits 6% LOLO.",
        "Execute bumpless Swap HPP (HPP-2 → HPP-1) before HPP-2 trips on low lube oil pressure, keeping exhaust temp & moisture in spec."
      ],
      "learning_objectives_zh": [
        "同步监盘双路辅助系统（运行平衡罐液位与运行高压泵润滑油压）及核心干燥参数。",
        "在 2 号罐跌破 6% 低低限联锁前，按规范执行两步在线切罐（切罐准备 FEED_SHIFT_INITIAL → 切罐执行 FEED_SHIFT_ON）。",
        "在 2 号高压泵低油压跳车前执行无扰动在线切泵 (SWAP_HPP)，保持排风温度、水分与出粉全程平稳。"
      ],
      "initial_control_mode": "MANUAL",
      "max_duration_s": 360,
      "initial_standby_tank_level_pct": 75.0,
      "faults": [
        {
          "fault_type": "active_tank_inflow_cut",
          "target_param": "tank_2_inflow_factor",
          "trigger_time_s": 10,
          "ramp_duration_s": 5,
          "delta": -1.0
        },
        {
          "fault_type": "hpp_2_lube_oil_drop",
          "target_param": "hpp_2_lube_oil_pressure_bar",
          "trigger_time_s": 20,
          "ramp_duration_s": 30,
          "delta": -1.7
        }
      ],
      "diagnosis": {
        "correct_root_cause": "tank_low_and_hpp_lube_warn",
        "related_subsystem": "hpp",
        "hint_en": "Inspect the Dual Feed & HPP train: Tank 2 level (LT-202) is draining steadily while Tank 1 is at 75%, AND HPP-2 lube oil pressure is falling into LO while HPP-1 is healthy!",
        "hint_zh": "检查双路进料与高压泵区域：2号罐 (TK-202) 液位持续下降（1号罐有75%余量），且 2号高压泵润滑油压跌入低报（1号泵健康备用）！"
      },
      "expected_actions": {
        "primary_logic": "sum",
        "primary_strategies": [
          {
            "id": "execute_feed_shift",
            "description_en": "Execute Feed Shift sequence (FEED_SHIFT_INITIAL → FEED_SHIFT_ON) to switch cleanly from Tank 2 to Tank 1",
            "description_zh": "执行在线切罐顺控（切罐准备 → 切罐执行），由 2 号平衡罐平稳切换至 1 号平衡罐",
            "param": "active_tank",
            "expected_value": 1,
            "points": 13
          },
          {
            "id": "execute_swap_hpp",
            "description_en": "Execute bumpless Swap HPP (SWAP_HPP) to switch from HPP-2 to healthy standby HPP-1",
            "description_zh": "执行无扰动在线切泵 (SWAP_HPP)，由 2 号高压泵平稳切换至健康备用的 1 号高压泵",
            "param": "active_hpp",
            "expected_value": 1,
            "points": 12
          }
        ],
        "secondary_actions": [
          {
            "id": "engage_auto_during_changeover",
            "description_en": "Optional: engage AUTO mode during dual changeover to stabilize any minor exhaust transient",
            "description_zh": "可选：切换期间启用 AUTO 自动控制模式以进一步平滑排风温度微幅波动",
            "param": "control_mode",
            "expected_value": "AUTO",
            "points": 3
          }
        ]
      },
      "wrong_actions": [
        {
          "id": "increase_feed_flow_drain_trap",
          "description_en": "Increasing Feed Flow SP while active tank is draining & HPP-2 has low lube oil pressure",
          "description_zh": "运行平衡罐快速掉液位且高压泵低油压时反而增大进料量（加速抽空与磨损）",
          "param": "feed_flow_kgh",
          "direction": "increase",
          "threshold_delta": 120.0,
          "penalty_points": 12
        },
        {
          "id": "unnecessary_product_off_trap",
          "description_en": "Triggering PRODUCT_OFF shutdown when healthy standby Tank 1 & HPP 1 are available for online changeover",
          "description_zh": "备用1号罐与1号泵均健康就绪时直接触发停料 (PRODUCT_OFF) 造成非计划停产",
          "param": "sequence_cmd",
          "forbidden_values": [
            "PRODUCT_OFF",
            "WATER_OFF"
          ],
          "penalty_points": 15
        }
      ],
      "recovery_targets": {
        "hold_duration_s": 45,
        "variables": {
          "active_tank_level_pct": {
            "min": 25.0,
            "max": 85.0
          },
          "hpp_lube_oil_pressure_bar": {
            "min": 2.8,
            "max": 4.5
          },
          "exhaust_temp_c": {
            "min": 82.0,
            "max": 89.0
          },
          "powder_moisture_pct": {
            "min": 2.2,
            "max": 3.3
          }
        }
      },
      "time_benchmarks_s": {
        "excellent_action_s": 35,
        "good_action_s": 70,
        "acceptable_action_s": 130,
        "target_recovery_s": 195
      }
    }
  },
  "diagnosis_catalog": [
    {
      "id": "feed_ts_drop",
      "label_en": "Feed Total Solids (TS%) Drop (Upstream Evaporator Dilution)",
      "label_zh": "进料固含量 (TS%) 下降（上游蒸发浓缩浓度不足）",
      "subsystem": "feed_system"
    },
    {
      "id": "feed_flow_surge",
      "label_en": "Feed Flow Surge / HPP Delivery Runaway",
      "label_zh": "进料流量突增 / 高压泵输送偏高",
      "subsystem": "feed_system"
    },
    {
      "id": "main_air_temp_drop",
      "label_en": "Main Inlet Air Temperature Drop (Heater / Steam Supply Dip)",
      "label_zh": "主进风温度下降（加热器/蒸汽供热不足）",
      "subsystem": "air_handling"
    },
    {
      "id": "vfb_air_flow_drop",
      "label_en": "VFB Fluidization & Cooling Air Flow Drop",
      "label_zh": "振动流化床 (VFB) 流化与冷却风量下降",
      "subsystem": "vfb"
    },
    {
      "id": "nozzle_clogging",
      "label_en": "Pressure Nozzle Partial Clogging / Atomization Degradation",
      "label_zh": "压力喷嘴部分堵塞 / 雾化质量恶化",
      "subsystem": "nozzle_bank"
    },
    {
      "id": "bagfilter_dp_high",
      "label_en": "Bag Filter ΔP Spike / Pulse-Jet Cleaning Air Pressure Drop",
      "label_zh": "布袋除尘器压差飙升 / 脉冲反吹压缩空气失压",
      "subsystem": "cyclone"
    },
    {
      "id": "tank_low_and_hpp_lube_warn",
      "label_en": "Active Balance Tank Depleting & Active HPP Lube Oil Low (Online Changeover Needed)",
      "label_zh": "运行平衡罐低液位预警与运行高压泵润滑油压低（需在线切罐与切泵）",
      "subsystem": "hpp"
    },
    {
      "id": "cyclone_fines_blockage",
      "label_en": "Cyclone / Fines Return Line Blockage (Distractor)",
      "label_zh": "旋风分离器 / 细粉回流管路堵塞（干扰项）",
      "subsystem": "fines_return"
    }
  ],
  "assessment_rules": {
    "rubric_meta": {
      "version": "0.2.0",
      "total_points": 100,
      "training_only": true
    },
    "dimensions": {
      "anomaly_identification": {
        "max_points": 20,
        "label_en": "Anomaly Identification",
        "label_zh": "异常识别与根因诊断",
        "scoring": {
          "correct_first_attempt": 20,
          "correct_second_attempt": 14,
          "correct_later_attempt": 10,
          "same_subsystem_partial": 8,
          "incorrect_or_missing": 0
        }
      },
      "action_selection": {
        "max_points": 25,
        "label_en": "Corrective Action Selection",
        "label_zh": "纠正动作选择",
        "scoring": {
          "allow_primary_strategy_or_logic": true,
          "allow_primary_strategy_sum_override": true,
          "max_secondary_bonus": 5,
          "wrong_action_penalty_cap": 20,
          "min_dimension_score": 0
        }
      },
      "parameter_recovery": {
        "max_points": 25,
        "label_en": "Parameter Recovery & Hold",
        "label_zh": "核心工艺参数恢复与稳态保持",
        "scoring": {
          "full_recovery_and_hold_weight": 0.7,
          "final_in_band_weight": 0.3,
          "near_band_partial_margin_ratio": 0.25,
          "near_band_partial_credit": 0.4
        }
      },
      "response_time": {
        "max_points": 15,
        "label_en": "Response Time",
        "label_zh": "异常响应速度",
        "scoring": {
          "first_action_weight": 0.6,
          "full_recovery_weight": 0.4,
          "first_action_curve": {
            "excellent_ratio": 1.0,
            "good_ratio": 0.75,
            "acceptable_ratio": 0.4,
            "late_floor_ratio": 0.1
          },
          "full_recovery_curve": {
            "within_target_ratio": 1.0,
            "within_1_5x_target_ratio": 0.55,
            "unrecovered_ratio": 0.0
          }
        }
      },
      "production_stability": {
        "max_points": 15,
        "label_en": "Production Stability & Safety",
        "label_zh": "生产稳定性与安全控制",
        "scoring": {
          "base_points": 15.0,
          "penalties": {
            "hihi_lolo_alarm_per_10s": 1.0,
            "hihi_lolo_grace_s": 30.0,
            "off_spec_rework_per_15s": 0.8,
            "off_spec_grace_s": 45.0,
            "excessive_control_changes_threshold": 14,
            "excessive_control_change_penalty": 2.5,
            "hpp_safety_trip_penalty": 10.0,
            "wall_buildup_sustained_penalty": 4.0,
            "positive_chamber_pressure_penalty": 4.5,
            "tank_run_dry_trip_penalty": 8.0,
            "hpp_lube_trip_penalty": 8.0
          },
          "min_dimension_score": 0.0
        }
      }
    },
    "grading_scale": [
      {
        "grade": "A",
        "min_score": 90,
        "label_en": "Excellent — Independent Shift Operator Ready",
        "label_zh": "优秀 — 具备独立值班操作能力"
      },
      {
        "grade": "B",
        "min_score": 80,
        "label_en": "Proficient — Solid Process Mastery",
        "label_zh": "良好 — 工艺因果理解扎实"
      },
      {
        "grade": "C",
        "min_score": 70,
        "label_en": "Competent — Minor Coaching Needed",
        "label_zh": "合格 — 需针对性加强细节"
      },
      {
        "grade": "D",
        "min_score": 60,
        "label_en": "Needs Improvement — Review SOP & Causality",
        "label_zh": "待提高 — 建议复习工艺原理与SOP"
      },
      {
        "grade": "F",
        "min_score": 0,
        "label_en": "Unsatisfactory — Safety / Recovery Target Missed",
        "label_zh": "不合格 — 未达成安全与工艺恢复目标"
      }
    ],
    "coaching_templates": {
      "low_anomaly_identification": {
        "threshold_ratio": 0.6,
        "en": "Cross-check coupled indicators before diagnosing: compare Inline Density (DT-232), Feed Flow, HPP Pressure, Exhaust Temp, SFB ΔT, VFB Outlet Temp, Bag Filter ΔP, and Tank/Lube auxiliaries together.",
        "zh": "诊断前请联合排查耦合仪表：将在线密度 (DT-232)、进料量、高压泵压力、排风温度、SFB温差、VFB出粉温度、布袋压差及平衡罐/油压辅机信号组合比对。"
      },
      "low_action_selection": {
        "threshold_ratio": 0.65,
        "en": "Prioritize direct root-cause actions (e.g., feed load trim, VFB airflow recovery, standby lance opening, pulse-jet restoration, or Feed Shift / Swap HPP) and avoid opposite-direction traps.",
        "zh": "优先执行直击根因的核心纠正动作（如调节进料负荷、恢复VFB风量、开启备用喷枪、恢复布袋脉冲反吹或执行在线切罐/切泵），避免反向误操作。"
      },
      "low_parameter_recovery": {
        "threshold_ratio": 0.7,
        "en": "Wait for multi-stage transport delays (20–35 s to VFB outlet) and fine-tune setpoints so Exhaust Temp, Final Moisture, HPP Pressure, Chamber Vacuum, and Powder Outlet Temp all stay continuously inside spec.",
        "zh": "注意多段干燥的物料滞后时间（至VFB出口约20–35秒），合理微调设定值，确保排风温度、最终水分、高压泵压力、塔内微负压及出粉温度持续稳定在合格带内。"
      },
      "low_response_time": {
        "threshold_ratio": 0.65,
        "en": "Monitor early trend slopes (Exhaust Temp, HPP Pressure, VFB Flow, Bag Filter ΔP, Tank Level) as soon as alarms appear so initial stabilization begins within 30 seconds of fault onset.",
        "zh": "关注报警初期的关键参数斜率（排风温度、高压泵压力、VFB风量、布袋压差、平衡罐液位），力争在异常发生后 30 秒内实施首个有效干预动作。"
      },
      "low_production_stability": {
        "threshold_ratio": 0.65,
        "en": "Make measured, deliberate setpoint changes rather than rapid over-corrections, and guard against HIHI/LOLO excursions such as HPP overpressure (>240 bar), positive chamber pressure (>0 mbar), or chamber wetting (<75 °C).",
        "zh": "调节工艺参数时避免频繁大幅震荡，严守高高限/低低限安全红线（防止高压泵超压 >240 bar、主塔正压 >0 mbar 或排风过低 <75 °C 引发粘壁）。"
      },
      "hpp_trip_triggered": {
        "en": "CRITICAL SAFETY NOTE: HPP discharge pressure exceeded the 320 bar safety relief limit. Always reduce feed flow or open a standby nozzle lance immediately whenever HPP pressure exceeds 240 bar.",
        "zh": "严重安全警示：高压泵出口压力突破 320 bar 安全跳车红线！当高压泵压力超过 240 bar 时，必须第一时间降进料或开启备用喷枪卸压。"
      },
      "bagfilter_positive_pressure": {
        "en": "EXHAUST DRAFT COACHING: High Bag Filter ΔP (>2.0 mbar) chokes the main exhaust fan and pushes the drying chamber positive (>0.0 mbar). Always restore pulse-jet compressed air (≥4.8 bar), keep BF hammers active, and reduce main air + feed load together.",
        "zh": "尾气负压专项辅导：布袋压差过高 (>2.0 mbar) 会导致排风机抽风受阻、主干燥塔转为正压粉尘外逸！务必第一时间恢复脉冲反吹气压 (≥4.8 bar)、确认布袋气锤开启，并同步减风减料恢复负压。"
      },
      "online_changeover_coaching": {
        "en": "ONLINE CHANGEOVER COACHING: Before active Balance Tank hits 20% LO (6% LOLO trip), run FEED_SHIFT_INITIAL → FEED_SHIFT_ON to transfer cleanly to the standby tank; when active HPP lube oil drops below 2.2 bar, execute SWAP_HPP rather than shutting down production.",
        "zh": "在线切换专项辅导：当运行平衡罐液位逼近 20% 低报（6% 低低报联锁停料）前，应依次执行切罐准备 (FEED_SHIFT_INITIAL) 与切罐执行 (FEED_SHIFT_ON)；当运行高压泵润滑油压低于 2.2 bar 时，应及时执行无扰动切泵 (SWAP_HPP) 避免非计划停产。"
      },
      "sequence_interlock_coaching": {
        "en": "SOP SEQUENCE INTERLOCK TIP: Respect startup prerequisites — Intake Pre-Heat if outside air <15 °C, Bag Filter bottom ≥50 °C and chamber vacuum -1.5 mbar in Air On, duplex strainer ≥3.5 bar in Water On, and balance tank ≥20% before Product On.",
        "zh": "顺控联锁提示：严格遵守开机前置条件 — 室外温度 <15 °C 必须先开进风预热；风机开阶段确认布袋底部 ≥50 °C 及塔负压 -1.5 mbar；进水阶段确认过滤器后 ≥3.5 bar；进料生产前确认平衡罐液位 ≥20%。"
      }
    }
  }
};
