# 사운드(효과음 · 보이스 · BGM) 수집 방법 — 블레이드 워리어스

> 최초 작성 2026-12-08 · 관리: 새 소리를 넣을 때마다 아래 **사용 목록**에 한 줄 추가

## 1. 결론: 가장 효과적인 방법

| 순위 | 방법 | 왜 |
|---|---|---|
| ★1 | **OpenGameArt.org에서 CC0 팩 검색** | 출처 표기·허락이 필요 없는 CC0만 골라 받을 수 있고, 다운로드 링크가 바로 열린다. 이번 작업은 전부 여기서 받았다 |
| 2 | **Kenney.nl** (전부 CC0) | 품질이 고르고 팩 단위로 정리돼 있다. 사이트에서 직접 받거나, OpenGameArt에 올라온 Kenney 팩을 받는다 |
| 3 | itch.io 무료 에셋 ("free" + "sound" 태그) | 종류가 많지만 팩마다 라이선스가 다르다. 받을 때 페이지 하단 라이선스를 반드시 확인 |
| 4 | 직접 합성 (jsfxr 웹 툴) | 8비트 효과음을 버튼으로 만든다. 저작권 걱정이 아예 없다 |
| 피하기 | 유튜브 음원, 출처 불명 사이트 | 상업 배포(CrazyGames·Steam) 단계에서 문제가 될 수 있다 |

### 검색 요령 (OpenGameArt)
1. 고급 검색: `https://opengameart.org/art-search-advanced` → Art Type: **Sound Effect** 또는 **Music** → License: **CC0** 체크
2. 키워드 예: `rpg sfx`, `sword`, `magic`, `coin`, `voice`, `grunt`, `town theme`, `battle theme`, `chiptune`
3. 페이지 오른쪽 **License** 칸에 CC0가 있는지 확인. CC-BY만 있으면 크레딧 표기가 필요(아래 3장에 기록)
4. 한 팩 안에서 고르면 소리 질감이 통일된다

## 2. 게임에 넣는 방법 (이미 만들어 둔 구조)

- 파일 위치: `assets/audio/sfx`, `assets/audio/voice`, `assets/audio/bgm`
- 목록: `src/data/audio.js` — 소리 이름 → 파일·음량. **코드 수정 없이 파일 이름만 바꿔 교체**
- 맵별 BGM: `src/data/audio.js`의 `mapBgm` (분위기가 바뀌는 맵만 다른 곡: 마을 / 초원 / 숲·늪 / 광산·성채 / 협곡·용암 / 얼음·신전 / 보스)
- 형식: 효과음 **OGG**(작음), BGM **MP3**(아이폰 호환)
- 재생 방식: HTML `<audio>` 태그 → `index.html` 더블클릭(file://)에서도 재생됨. 휴대폰 단일 파일 빌드는 소리를 HTML 안에 넣는다
- 브라우저 규칙상 **첫 터치·키 입력 후에** 소리가 난다 (그 전에는 대기)
- 메뉴(Esc)에서 소리 켜기/끄기, BGM·효과음 음량 조절 (기기별 저장)

## 3. 사용 목록 (전부 CC0 — 출처 표기 의무 없음, 감사의 의미로 기록)

| 용도 | 파일 | 출처 |
|---|---|---|
| 베기·칼날·버프·마법·코인·슬라임·몬스터 사망·피격·포효 | sfx/swing·blade·magic1·buff·bolt·coin·slime·mobdie·hurt·roar·crit·pickup·gem | OpenGameArt "80 CC0 RPG SFX" (rubberduck) · "50 RPG sound effects" (Kenney) |
| 타격·레벨업 종·퀘스트·물약·포털·쿵·폭발·징 | sfx/hit·levelup·quest·potion·portal·slam·boom·gong | OpenGameArt "100 CC0 SFX" (rubberduck) |
| 창 열기/닫기·장착·상점·오류·점프·투척·활 | sfx/open·close·ui·equip·shop·error·jump·throw·bow | Kenney "RPG Audio" (OpenGameArt "50 RPG sound effects") |
| 보이스 "Level up" "Power up" "Congratulations" "Game over" "You win" "Mission completed" | voice/*.ogg | Kenney "Voiceover Pack" (OpenGameArt "Voiceover Pack: 40+ lines") |
| 보이스 "Prepare yourself" "Winner" "Fight" | voice/f_*.ogg | Kenney "Voiceover Pack: Fighter" |
| BGM 마을·타이틀 | bgm/town.mp3 | "Town Theme RPG" — cynicmusic (CC0) |
| BGM 새싹 들판 · 이끼 숲 · 녹슨 광산 | bgm/field·forest·mine.mp3 | "5 Chiptunes (Action)" — Juhani Junkala (CC0) |
| BGM 황혼 협곡 · 용암 지대 / 얼음 동굴 · 하늘 신전 (Lv 15~60, 0.2.2 추가) | bgm/canyon.mp3 (원곡 Title Screen) · bgm/ice.mp3 (원곡 Ending) | 같은 팩 "5 Chiptunes (Action)" — Juhani Junkala (CC0) · 안개 늪은 숲 곡, 망자의 성채는 광산 곡 재사용 |
| BGM 보스전 (보스 근처에서 자동 전환) | bgm/boss.mp3 | "Battle Theme A" — cynicmusic (CC0 포함 다중 라이선스 중 CC0 선택) |
| BGM 해방 모드 (30초 · 0.2.3 추가, 1.12배속 재생) · 보스 원정 방은 boss.mp3 | bgm/liberate.ogg | "Epic Combat" — Chester01, OpenGameArt (CC0) · OGG를 못 트는 아이폰 일부는 보스 곡으로 대체 |

## 4. 다음 단계 (v0.5 에셋 작업 때)
- 한국어 보이스가 필요하면: 무료 TTS로 만들고 라이선스(상업 이용 가능 여부) 확인 후 `voice/`에 추가
- BGM 루프 끊김이 거슬리면 Audacity(무료)로 앞뒤 무음 잘라 다시 저장
- itch.io 공개 페이지에 "Sound: CC0 (Kenney, rubberduck, cynicmusic, Juhani Junkala)" 크레딧 한 줄 넣기 (의무는 아니지만 예의)
