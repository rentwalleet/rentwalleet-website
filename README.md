# 월리트 (WALLEET)

월리트는 주식회사 월리트의 공식 웹사이트이자 두 브랜드 서비스의 시작점입니다. 메인 페이지에서 **임대리**와 **식부장**을 소개하고 각 서비스 페이지로 연결합니다.

| 구분 | 소개 | 페이지 |
| --- | --- | --- |
| 월리트 | 공식 홈페이지 · 브랜드 서비스 선택 | [월리트 홈](https://rentwalleet.com/) |
| 임대리 | 임대료·관리비 카드결제 서비스 | [임대리](https://rentwalleet.com/imdaeli) |
| 식부장 | 외식업 식자재 대금 카드결제 서비스 | [식부장](https://rentwalleet.com/sikbujang/) |

## 임대리

**월세는 카드로, 혜택은 리워드로.**

임대리는 임대차계약을 바탕으로 월세와 관리비를 카드로 결제하고, 임대인 계좌로 송금할 수 있도록 연결하는 서비스입니다.

- 월세와 관리비 카드결제 및 복수 카드 결제
- 지정일 정기결제와 송금 내역 확인
- 친구 초대 리워드 및 제휴몰 포인트 사용

서비스 이용 조건과 혜택은 운영 정책에 따라 달라질 수 있습니다.

[임대리 카카오 상담](https://pf.kakao.com/_WxcNmX)

## 식부장

식부장은 외식업 사업자가 식자재 대금을 카드로 결제하고, 확인된 거래처 계좌로 대금을 송금할 수 있도록 준비 중인 서비스입니다. 앱 출시 일정과 이용 조건은 식부장 페이지에서 안내합니다.

## 문의

고객센터 **02-3482-2085** | 평일 10:00~18:00
이메일 **help@rentwalleet.com**

© 2026 주식회사 월리트

## Cloudflare Pages — Monorepo

하나의 GitHub 저장소(`main`)를 세 Pages 프로젝트에 연결합니다. 원본 HTML과 공통 CSS/JS는 기존 `public/`에 그대로 유지하며, 브랜드별 빌드는 필요한 페이지·참조 리소스만 독립적인 출력 디렉터리에 생성합니다.

| 프로젝트 | Build command | Build output directory | 최종 도메인 |
| --- | --- | --- | --- |
| 기존 통합 운영 (전환 전) | `npm run build` | `dist` | https://www.rentwalleet.com/ |
| 월리트 (전환 후) | `npm run build:walleet` | `dist/walleet` | https://www.rentwalleet.com/ |
| 임대리 | `npm run build:imdaeli` | `dist/imdaeli` | https://imdaeli.rentwalleet.com/ |
| 식부장 | `npm run build:sikbujang` | `dist/sikbujang` | https://sikbujang.rentwalleet.com/ |

공통 설정: Framework preset None, Production branch main, Root directory 공란(저장소 루트), Build system V3. 이전에 입력한 `node scripts/build-pages.mjs imdaeli` 명령도 지원합니다.

### 빌드 및 검증

- `npm run check`: 기존 원본 HTML·리소스 검증
- `npm run check:pages`: 3개 독립 빌드를 실행한 후 페이지, 링크, CSS/JS 버전, CSP 해시, 사이트맵, 301 이전 규칙 검증
- 임대리 로컬 미리보기: `node scripts/server.mjs dist/imdaeli`. 식부장/월리트도 출력 폴더만 바꾸면 됩니다.
- `npm run build`는 기존 통합 빌드를 재생성하면서 `dist/` 전체를 비웁니다. 독립 빌드와 동시에 실행하지 마세요. 각 브랜드 빌드는 자기 출력 폴더만 지웁니다.
- 브랜드 페이지 목록과 출처-목적지 URL 매핑은 `scripts/build-pages.mjs`에서 관리합니다. 새 CSS/JS 및 이미지 등 정적 파일은 HTML/CSS의 정적 참조로 자동 수집됩니다. 동적 경로에 파일을 추가하는 경우 참조 수집 및 테스트도 함께 갱신하세요.

### 안전한 도메인 전환 순서

1. 기존 월리트 프로젝트는 `npm run build` / `dist` 상태로 유지합니다.
2. 임대리와 식부장 신규 Pages 프로젝트의 빌드 설정을 표대로 입력하고 각 `*.pages.dev` 주소에서 첫 화면, FAQ, 이용 매뉴얼 등을 점검합니다. 브랜드 간 링크와 정규 URL은 최종 커스텀 도메인을 사용하므로 연결 전에는 외부 이동이 실패할 수 있습니다.
3. 두 신규 Pages 프로젝트에 각각 임대리·식부장 Custom domain을 연결하고 DNS/TLS 및 최종 주소의 동작을 확인합니다.
4. **두 서비스 서브도메인이 정상 동작한 이후에만** 기존 월리트 프로젝트를 `npm run build:walleet` / `dist/walleet`로 변경합니다. 이때 기존 서비스 경로에 대한 301 규칙이 적용됩니다.
5. 각 도메인의 `sitemap.xml` 및 canonical을 확인하고 검색엔진에 사이트맵을 제출합니다. Build watch paths는 초기에는 `*` 상태를 유지하고 공통 리소스 의존성을 확인한 뒤 최적화합니다.

정책 페이지(이용약관·개인정보처리방침)는 월리트에서 관리합니다. 임대리의 FAQ와 매뉴얼은 임대리 도메인으로, 식부장의 FAQ는 식부장 도메인으로 이전됩니다. 문의하기 팝업은 원본의 준비 중 UI를 유지하며, D1/텔레그램 API 구현은 이번 빌드 전환 범위에 포함되지 않습니다.
