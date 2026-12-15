# 블레이드 워리어스 (Blade Warriors) — 실험 빌드

## ⤓ 플레이 · 다운로드

| 방법 | 경로 |
|---|---|
| **웹에서 바로 플레이** | **https://racoroco.github.io/blade-warriors/** |
| **휴대폰 앱 설치** | 위 주소를 연 뒤 — 안드로이드 크롬: 메뉴 ⋮ → **앱 설치** (또는 홈 화면에 추가) · 아이폰 사파리: 공유 → **홈 화면에 추가** |
| **PC 다운로드 (ZIP)** | [**blade-warriors-main.zip 받기**](https://github.com/RACOROCO/blade-warriors/archive/refs/heads/main.zip) → 압축을 풀고 `index.html` 더블클릭 (설치·빌드 필요 없음) |

설치한 앱은 가로 전체화면으로 열립니다.

## 게임 개요

방치형 + 횡스크롤 RPG. 웹(PC)과 모바일 웹에서 바로 실행됩니다.
1인 개발 프로젝트이며, 개발 과정을 패치노트로 공개합니다 → [CHANGELOG.md](CHANGELOG.md)

## 특징

- 직업 5종 (검사 · 법사 · 궁수 · 해적 · 도적), 1차 전직, Lv 60까지 사냥터 9곳 (높이 1,080px · 발판 3층)
- 보스 원정 2종 × 4난이도, 펫 소환·합성, 해방 모드, 훈장, 오프라인 보상
- 키보드와 모바일 터치 모두 지원, 브라우저 저장(localStorage)

## 폴더 구조

| 폴더 | 내용 |
|---|---|
| `src/data/` | 모든 수치 (밸런스 · 스킬 · 몬스터 · 맵) — 코드 수정 없이 조정 |
| `src/systems/` | 게임 규칙 (캐릭터 · 인벤토리 · 저장 · 퀘스트 …) |
| `src/scenes/` | Phaser 장면 (필드 · 이펙트 · 보스 원정) |
| `src/ui/` | 창 · HUD · 월드 지도 |
| `tools/` | 모바일 단일 파일 빌드 · 보스 밸런스 시뮬레이터 |

## 사용한 것과 라이선스

- 엔진: [Phaser 3](https://phaser.io) (MIT)
- 효과음 · 이펙트 소스: CC0 무료 에셋 (출처는 `docs/sound-sourcing.md`), [Kenney](https://kenney.nl) Particle Pack (CC0)
- 그 밖의 그림은 코드로 직접 그린 도형 · 도트 변환 그래픽입니다

> 이 저장소의 게임 코드와 그림은 작성자의 저작물입니다. 개인 학습·플레이 목적의 열람은 자유롭게 하셔도 됩니다.
