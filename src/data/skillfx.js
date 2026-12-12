// =============================================================
// skillfx.js — 스킬 이펙트 연출 (DIR-011, 2026-12-10)
// 규칙: { } 안은 JSON 형식 · 주석은 줄 맨 앞 // 만
// 그림은 scenes/world_fx.js가 코드로 만든 빛 텍스처(번짐 · 초승달 베기 · 별빛 · 마법진 · 광선)를 겹쳐서 만든다 → 외부 그림 파일 없음
// quality : 입자 수 배율 (휴대폰이 느리면 0.5)
// shake   : 화면 흔들림 켜기 / flash: 번쩍임 켜기
// jobs.<직업>: c1 주 색 · c2 보조 색 · core 중심(가장 밝은) 색
// skills.<스킬ID>
//   cast  : 쓸 때 연출 — slash(베기) whirl(회오리 베기) buffShield buffRune buffReticle buffFlame buffWind
//           lightning(마법진 + 번개) tornado(회전 돌풍) uppercut(올려치기 화염) punch(충격파 주먹) smoke(그림자 연기) muzzle(발사 섬광)
//   size  : 크기 배율 · double: 베기 두 겹 · streak: 속도선
//   proj  : 투사체 장식 — orb(마력구) arrow(화살) wave(충격파) star(표창) · trail: 꼬리 단계 1~3 · spin: 회전
//   beam  : 쏠 때 사거리 전체에 빛줄기 · charge: 쏘기 전 모으는 빛 · shadow: 잔상
//   hit   : 맞을 때 — spark(불꽃) impact(강타) nova(마력 폭발) shock(감전) sparkGold(금빛) shadow(그림자 폭발)
//   shake : 화면 흔들림 세기 (0.002 약 ~ 0.008 강) · flash: 번쩍임 세기 (0~0.4)
// =============================================================
// style  : 2 = DIR-021 덧칠(히트스톱 · 짧은 섬광 · 튀는 불꽃 · 가짜 블룸 · 예비 동작, scenes/world_fx2.js) · 없으면 리버전 1 그대로
// style2 : hitstopMs 무거운 타격 멈춤(ms) · hitstopCritMs 치명타 멈춤 · hitstopGapMs 멈춤 최소 간격 · sparks 불꽃 줄기 수 · bloom 번짐 진하기(0~1) · flashMs 섬광 길이 · anticipation 예비 동작
BW.data.skillfx = {
  "style": 2,
  "style2": { "hitstopMs": 55, "hitstopCritMs": 85, "hitstopGapMs": 180, "sparks": 6, "bloom": 0.35, "flashMs": 50, "anticipation": true },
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
    "t_bladerain": { "cast": "smoke", "size": 1.4, "hit": "shadow", "shake": 0.005 },
    // ---- 3차 스킬 (DIR-021): 키다운 · 설치 · 하이퍼의 큰 그림은 world_skill3.js가 look 값으로 · 여기는 맞을 때 · 버프 쓸 때 ----
    "w_chain": { "hit": "impact", "shake": 0.003 },
    "w_ward": { "hit": "sparkGold" },
    "w_awaken": { "cast": "buffShield" },
    "w_ender": { "hit": "impact", "shake": 0.006 },
    "m_beam": { "hit": "nova" },
    "m_tower": { "hit": "shock" },
    "m_nebula": { "cast": "buffRune" },
    "m_bigbang": { "hit": "nova", "shake": 0.006 },
    "a_storm": { "hit": "spark" },
    "a_ballista": { "hit": "spark" },
    "a_stareye": { "cast": "buffReticle" },
    "a_meteor": { "hit": "sparkGold", "shake": 0.005 },
    "p_rush": { "hit": "impact", "shake": 0.003 },
    "p_anchor": { "hit": "shock" },
    "p_admiral": { "cast": "buffFlame" },
    "p_cannon": { "hit": "impact", "shake": 0.007 },
    "t_flurry": { "hit": "shadow" },
    "t_clone": { "hit": "shadow" },
    "t_eclipse": { "cast": "buffWind" },
    "t_umbra": { "hit": "shadow", "shake": 0.006 }
  },
  // 3차 스킬 연출 숫자 (world_skill3.js) — looks.<모양>: size 크기 배율 · n 입자 수
  //   hyper: delayMs 연출 뒤 첫 타격까지(ms) · gapMs 타격 간격(ms) · dark 화면 어둡게(0~1) · zoom 확대 배율
  "tier3": {
    "looks": {
      "slash": { "size": 1.3, "n": 12 }, "beam": { "size": 1.0, "n": 10 }, "rapid": { "size": 1.0, "n": 8 },
      "nova": { "size": 1.3, "n": 16 }, "rain": { "size": 1.2, "n": 12 }, "cannon": { "size": 1.2, "n": 12 }, "eclipse": { "size": 1.2, "n": 10 },
      "sword": { "size": 1.0, "n": 8 }, "crystal": { "size": 1.0, "n": 8 }, "ballista": { "size": 1.0, "n": 8 }, "anchor": { "size": 1.0, "n": 8 }, "clone": { "size": 1.0, "n": 8 }
    },
    "hyper": { "delayMs": 380, "gapMs": 70, "dark": 0.55, "zoom": 1.08 }
  }
};
