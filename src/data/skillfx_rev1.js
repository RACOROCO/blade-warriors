// =============================================================
// skillfx_rev1.js — 스킬 이펙트 '리비전 1' 보관본 (DIR-021, 2026-12-12)
//   DIR-011(2026-12-10) ~ DIR-020까지 쓰던 이펙트 설정을 그대로 얼려 둔 것 (게임에서는 쓰지 않음)
//   개발자 페이지 '✨ 스킬 이펙트' 탭에서 '리비전 1'을 고르면 이 값으로 같은 스킬을 다시 보여 준다 → 새 이펙트와 비교 · 되돌리기용
//   되돌리려면: 이 파일의 { } 내용을 skillfx.js의 BW.data.skillfx = 뒤에 그대로 붙여 넣으면 된다
// =============================================================
BW.data.skillfx_rev1 = {
  "quality": 1,
  "shake": true,
  "flash": true,
  "jobs": {
    "warrior": { "c1": "#ffc94a", "c2": "#ff6a2a", "core": "#fff8e0" },
    "mage": { "c1": "#a98bff", "c2": "#4fd8ff", "core": "#f4eeff" },
    "archer": { "c1": "#6dffb4", "c2": "#2fc8ff", "core": "#effff6" },
    "pirate": { "c1": "#ffae42", "c2": "#ff4a2a", "core": "#fff1d6" },
    "thief": { "c1": "#d27bff", "c2": "#6a3aff", "core": "#fbefff" }
  },
  "skills": {
    "w_basic": { "cast": "slash", "size": 1, "hit": "spark" },
    "w_power": { "cast": "slash", "size": 1.45, "double": true, "streak": true, "hit": "impact", "shake": 0.004 },
    "w_iron": { "cast": "buffShield" },
    "w_storm": { "cast": "whirl", "size": 1.6, "streak": true, "hit": "impact", "shake": 0.006 },
    "m_basic": { "cast": "muzzle", "proj": "orb", "trail": 1, "hit": "nova" },
    "m_energy": { "cast": "muzzle", "proj": "orb", "size": 1.35, "trail": 2, "hit": "nova", "shake": 0.002 },
    "m_guard": { "cast": "buffRune" },
    "m_arc": { "cast": "lightning", "hit": "shock", "flash": 0.22, "shake": 0.006 },
    "a_basic": { "cast": "muzzle", "proj": "arrow", "trail": 1, "hit": "spark" },
    "a_double": { "cast": "muzzle", "proj": "arrow", "trail": 2, "hit": "spark" },
    "a_focus": { "cast": "buffReticle" },
    "a_pierce": { "cast": "muzzle", "proj": "arrow", "size": 1.5, "trail": 3, "beam": true, "charge": true, "hit": "impact", "shake": 0.004 },
    "p_basic": { "cast": "punch", "proj": "wave", "trail": 1, "hit": "impact" },
    "p_dash": { "cast": "uppercut", "hit": "impact", "shake": 0.005 },
    "p_buff": { "cast": "buffFlame" },
    "p_tornado": { "cast": "tornado", "size": 1.2, "hit": "impact", "shake": 0.005 },
    "t_basic": { "cast": "muzzle", "proj": "star", "spin": true, "trail": 1, "hit": "spark" },
    "t_lucky": { "cast": "muzzle", "proj": "star", "spin": true, "size": 1.2, "trail": 2, "hit": "sparkGold" },
    "t_haste": { "cast": "buffWind" },
    "t_shadow": { "cast": "smoke", "proj": "star", "spin": true, "size": 1.35, "trail": 3, "shadow": true, "hit": "shadow", "shake": 0.003 },
    // ---- 2차 스킬 (DIR-017): 기둥 연출은 world_t3.js가 fx 종류(blades·quake…)로 그린다 · 여기는 쓸 때·맞을 때 ----
    "w_skyrend": { "cast": "whirl", "size": 1.6, "hit": "impact", "shake": 0.006, "flash": 0.12 },
    "w_quake": { "cast": "uppercut", "size": 1.5, "hit": "impact", "shake": 0.008 },
    "m_starfall": { "cast": "lightning", "size": 1.5, "hit": "nova", "shake": 0.005, "flash": 0.15 },
    "m_vortex": { "cast": "tornado", "size": 1.5, "hit": "nova", "shake": 0.004 },
    "a_rain": { "cast": "muzzle", "size": 1.4, "charge": true, "hit": "spark", "shake": 0.003 },
    "a_skypierce": { "cast": "muzzle", "size": 1.7, "charge": true, "hit": "sparkGold", "shake": 0.006, "flash": 0.12 },
    "p_surge": { "cast": "punch", "size": 1.6, "hit": "shock", "shake": 0.007 },
    "p_depth": { "cast": "uppercut", "size": 1.5, "hit": "impact", "shake": 0.007 },
    "t_brand": { "cast": "smoke", "size": 1.5, "hit": "shadow", "shake": 0.004 },
    "t_bladerain": { "cast": "smoke", "size": 1.4, "hit": "shadow", "shake": 0.005 }
  }
};
