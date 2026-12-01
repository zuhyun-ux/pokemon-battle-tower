# Pokémon Battle Tower

한국어 브라우저 기반 포켓몬 배틀타워 팬게임 프로토타입.

## 실행
- GitHub Pages: https://zuhyun-ux.github.io/pokemon-battle-tower/
- 또는 저장소에서 ZIP 다운로드 후 index.html을 브라우저로 열기.
- 인터넷 연결 필요 (PokéAPI, Pokémon 3D API, model-viewer CDN 사용).

## 현재 구현
- PokéAPI에서 전국도감 1~1025 데이터 목록 로드
- 한국어 포켓몬 이름(개별 상세 조회 시), 공식 아트워크 및 타입/기본 능력치 로드
- Pokémon 3D API에서 GLB 모델 주소 목록을 받아 배틀의 내 포켓몬/상대 포켓몬 모델 표시
- model-viewer의 autoplay로 모델에 포함된 애니메이션 재생
- 3마리 파티, 레벨 편집, 포켓몬 검색/추가/교체/제외
- 4개 기술 선택 UI, 타입 상성/자속 보정 기반 간이 턴제 싱글 배틀
- 연승, 10승 단위 보상, BP 상점, 브라우저 로컬 저장

## 중요한 한계
- 기술 목록은 포켓몬의 실제 기술 데이터 일부를 바탕으로 구성하지만, 기술명/위력/타입의 한국어 현지화는 현재 일부만 매핑되어 있음.
- 전투 계산은 교육용 간이 구현이며 본가 공식 전투 엔진과 동일하지 않음. 특성, 도구, 상태이상, 급소, 명중률, 더블배틀 등은 미구현.
- GLB에 포함된 애니메이션만 자동 재생됨. 개별 기술별 공격 모션이 모든 모델에 존재하는 것은 아니며, 현재 공격 이펙트는 화면 효과로 표현.
- 모델은 원본 저장소에서 브라우저로 직접 로드하므로 GitHub 저장소에 대용량 바이너리를 복사하지 않음.
- API/CDN 장애나 CORS/네트워크 상황에 따라 데이터 및 모델이 로드되지 않을 수 있음.

## 데이터 및 모델 출처
- PokéAPI: https://pokeapi.co/
- Pokémon 3D API: https://github.com/Pokemon-3D-api/Showcase
- 모델 에셋 저장소: https://github.com/Pokemon-3D-api/assets
- 참고 모델 자료: https://github.com/PoGo-Devs/PoGo-3D-Assets
