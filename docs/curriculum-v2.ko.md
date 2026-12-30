# 《프로그램을 읽는 수학》 커리큘럼 v2.0 (3부 9모듈 · 43장 + 별책 43권 + Lean 증명 129+)

이 문서는 《프로그램을 읽는 수학》(*The Mathematics of Reading Programs*, `pl-deep-book`)의 v2.0 정규 커리큘럼 설계서다. 모든 원고 집필·개정·영문 동기화·Lean 형식화·시각 도식 제작에는 본 문서와 [서술 표준 v2.0](style-guide-v2.ko.md)을 함께 적용한다.

---

## 1. 정체성과 정본 아키텍처

- **대상 독자**: 프로그래밍 언어·컴파일러·형식 검증을 정의와 기계 검증된 증명으로 정복하려는 엔지니어, 대학원생, 스터디 발표자.
- **정본과 동기화 번역**:
  - **한국어 마크다운 정본**: `content/*.md`(본편 43장 + 안내·샘플·용어집·출처), `workbook/*.md`(별책 추가 연습 43권, 총 344문항), `study/*.md`(첫 수업·진단·120주 계획·보충 실습·PL 강의 연결).
  - **영어 동기화 판본**: `translations/en/{content,workbook,study}/*.md`에서 관리하며, `translations/manifest.json`의 한·영 SHA-256 해시 일치 및 미번역 한글(0건) 검사를 빌드 시점에 강제한다.
  - **출판 경로**: 영문판 `/`(`DeepBookEn`), 한국어판 `/ko/`(`DeepBook`), 정적 Lean 4 소스 뷰어 `/lean/`(`PLDeep`), 빌드 시점 네이티브 MathML 수식 렌더링(`output: 'mathml'`).

---

## 2. 3부 · 9모듈 점진적 숙달 지도 (43장 전체 구성)

전체 43장은 **Part I(증명과 귀납 기초, 8장) → Part II(핵심 PL 이론, 7모듈 29장) → Part III(심화 연구 트랙, 6장)**의 3부 9모듈 사다리로 구성된다.

### Part I · 증명의 기초와 귀납 구조 (Module M1 · `w01`–`w08`, 8장)

수리논리의 판단·추론 규칙·집합·관계에서 출발해 구조적·유도 귀납, 자연연역, 커리–하워드 대응, 1차 논리 모델, 건전성·완전성, 계산 가능성과 환원까지 PL 증명의 모든 기초 도구를 Lean 4와 함께 세운다.

| 장 | 코드 | 한국어 제목 | 영문 제목 | Lean 모듈 | 핵심 개념·정리와 대표 대조 축 |
|---|---|---|---|---|---|
| 1 | `w01` | 수학적 추론·집합·관계·함수 | Mathematical Reasoning, Sets, Relations, and Functions | `PLDeep.W01` | 판단·규칙, 상/역상 갈루아 대응(`image_subset_iff`), 함수 그래프 vs 일반 관계, 동치류와 분할 |
| 2 | `w02` | 귀납법의 여러 얼굴 | The Many Forms of Induction | `PLDeep.W02` | 수학적·강한·구조적·유도 귀납, 이진 트리 잎·분기 정리(`leaves_eq_forks_add_one`), 전이 경로 결합 |
| 3 | `w03` | 명제 논리와 자연연역 | Propositional Logic and Natural Deduction | `PLDeep.W03` | 도입·제거 규칙, 가정 문맥과 약화(`weaken`), 국소 건전성·완전성(β 축약 vs η 확장) |
| 4 | `w04` | 커리–하워드와 직관주의 논리 | Curry–Howard and Intuitionistic Logic | `PLDeep.W04` | 명제=타입·증명=항, 직관주의 vs 고전 논리(`doubleNegIntro`), Kripke 프레임 단조 보존(`persistence`) |
| 5 | `w05` | 1차 논리와 모델 | First-Order Logic and Models | `PLDeep.W05` | 항·논리식·구조·환경, 치환 보조정리(`eval_subst`), 양화사 순서(`∀∃` vs `∃∀`)와 유한 반모델 |
| 6 | `w06` | 건전성·완전성·시퀀트 계산 | Soundness, Completeness, and Sequent Calculus | `PLDeep.W06` | 구문적 유도(`⊢`) vs 의미적 귀결(`⊨`), 건전성(`sound`), 시퀀트 계산과 절단 제거(cut elimination) |
| 7 | `w07` | 계산 가능성과 결정 가능성 | Computability and Decidability | `PLDeep.W07` | 레지스터 기계, 연료 기반 실행의 건전성·완전성(`runFuel_sound`/`complete`), 결정 가능 vs 반결정 가능 |
| 8 | `w08` | 결정 불가능성·환원·복습 | Undecidability, Reductions, and Review | `PLDeep.W08` | 괴델 부호화, 대각화 정리(`diagonal_halts_iff`, `noDiagonalDecider`), 다대일 환원과 정지 문제 |

### Part II · 핵심 프로그래밍 언어 이론 (Modules M2–M8 · `m2-1`–`m8-2`, 29장)

비타입 λ-계산의 바인딩·치환·평가 의미론에서 시작하여 타입 안전성·다형성·추론, 프로그램 동치·논리 관계, 의존 타입·NbE·커널, 범주론·표시 의미론·모나드, Hoare·분리 논리·추상 해석, 부분구조·소유권·동시성까지 현대 PL 이론의 7개 기둥을 완주한다.

#### Module M2 · λ-계산과 연산 의미론 (`m2-1`–`m2-4`, 4장)

| 장 | 코드 | 한국어 제목 | 영문 제목 | Lean 모듈 | 핵심 개념·정리와 대표 대조 축 |
|---|---|---|---|---|---|
| 9 | `m2-1` | 타입 없는 λ-계산 | Untyped λ-Calculus | `PLDeep.M2_1` | 자유·구속 변수, α-동치, 포획 회피 치환(`captureAvoided`), β/η 축약과 합류성 직관 |
| 10 | `m2-2` | de Bruijn 표현과 평가 전략 | De Bruijn Representation and Evaluation Strategies | `PLDeep.M2_2` | 이름 없는 인덱스, 이름 변경·치환 대수(`substRename`), 값 우선(CBV) vs 이름 우선(CBN) vs 필요 호출 |
| 11 | `m2-3` | 연산 의미론 | Operational Semantics | `PLDeep.M2_3` | 작은걸음(`Step`) vs 큰걸음(`Eval`), 평가 문맥, 한 걸음 결정성(`deterministic`), 두 의미론의 일치 |
| 12 | `m2-4` | 귀납·공귀납 정의와 전이 체계 | Inductive and Coinductive Definitions and Transition Systems | `PLDeep.M2_4` | 최소 고정점(유한 유도) vs 최대 고정점(무한 트레이스), 공귀납 불변식과 생산성(`streamGivesRun`) |

#### Module M3 · 타입 시스템과 다형성 (`m3-1`–`m3-6`, 6장)

| 장 | 코드 | 한국어 제목 | 영문 제목 | Lean 모듈 | 핵심 개념·정리와 대표 대조 축 |
|---|---|---|---|---|---|
| 13 | `m3-1` | 단순 타입 λ-계산과 타입 안전성 | Simply Typed λ-Calculus and Type Safety | `PLDeep.M3_1` | 타이핑 역전, 약화·치환 보조정리(`substTyped`), 정준 형태, 진행(`progress`)과 보존(`preservation`) |
| 14 | `m3-2` | 대수적 데이터 타입과 재귀 타입 | Algebraic Data Types and Recursive Types | `PLDeep.M3_2` | 곱·합 타입, 등재귀(equi-recursive) vs 동형재귀(iso-recursive, `roll`/`unroll`), 초기 대수와 `foldUnique` |
| 15 | `m3-3` | System F와 다형성 | System F and Polymorphism | `PLDeep.M3_3` | 타입 추상화·적용(`∀α. A`), Church 부호화, 비서술적(impredicative) 다형성과 타입 문맥 스코핑 |
| 16 | `m3-4` | let-다형성과 타입 추론 | Let-Polymorphism and Type Inference | `PLDeep.M3_4` | 타입 스킴, 제약 생성과 단일화, 출현 검사(`selfApplicationOccurs`), 일반화 조건과 값 제한 |
| 17 | `m3-5` | 양방향 타입 검사 | Bidirectional Type Checking | `PLDeep.M3_5` | 합성 모드(`⇒`) vs 검사 모드(`⇐`), 최소 주석 원칙(`identityChecks`, `appliedIdentitySynth`) |
| 18 | `m3-6` | 서브타이핑·존재 타입·Fω·모듈 | Subtyping, Existential Types, Fω, and Modules | `PLDeep.M3_6` | 포섭과 공변·반변성, 존재 타입(`∃α. A`)과 추상 경계(`sameTwoObservations`), 고차 종(kind)과 모듈 |

#### Module M4 · 프로그램 동치와 추상 기계 (`m4-1`–`m4-5`, 5장)

| 장 | 코드 | 한국어 제목 | 영문 제목 | Lean 모듈 | 핵심 개념·정리와 대표 대조 축 |
|---|---|---|---|---|---|
| 19 | `m4-1` | 프로그램 동치 | Program Equivalence | `PLDeep.M4_1` | 관찰 가능 결과, 문맥 동치(`contextual_iff`) vs 점별 의미 동치, 문맥 합성과 합동성 |
| 20 | `m4-2` | 논리적 관계와 정규화 | Logical Relations and Normalization | `PLDeep.M4_2` | 단순 유도 귀납의 한계, 단항 논리적 술어(Tait 방법), 기본 정리(`fundamental`)와 STLC 강정규화 |
| 21 | `m4-3` | 매개변수성과 공짜 정리 | Parametricity and Free Theorems | `PLDeep.M4_3` | Reynolds 관계적 매개변수성, 그래프 보조정리(`graph_list`), 타입만으로 얻는 공짜 정리(`onlyIdentity`) |
| 22 | `m4-4` | 쌍시뮬레이션과 step-indexing 입문 | Bisimulation and an Introduction to Step-Indexing | `PLDeep.M4_4` | 트레이스 동치 vs 강한/약한 쌍시뮬레이션(`align_bisim`), 관찰 예산(step-index) 계층 근사 |
| 23 | `m4-5` | 추상 기계와 프로그램 변환 | Abstract Machines and Program Transformations | `PLDeep.M4_5` | 클로저·환경, CEK 기계(`Kont`, `eval_to_run`), ANF 정규화와 연속 전달 스타일(CPS) 변환 |

#### Module M5 · 의존 타입 이론과 형식 커널 (`m5-1`–`m5-6`, 6장)

| 장 | 코드 | 한국어 제목 | 영문 제목 | Lean 모듈 | 핵심 개념·정리와 대표 대조 축 |
|---|---|---|---|---|---|
| 24 | `m5-1` | 의존 타입 이론의 판단과 Π·Σ | Judgments, Π, and Σ in Dependent Type Theory | `PLDeep.M5_1` | 상호 의존 문맥·타입·항 판단, 의존 함수(Π) vs 비의존 함수, 의존 쌍(Σ)과 투영 타입 치환 |
| 25 | `m5-2` | 동일성 타입과 J | The Identity Type and J | `PLDeep.M5_2` | 정의적 동치(`≡`) vs 명제적 동일성(`=`), 경로 귀납 제거자 `J`, 운반(`transport`)과 경로 군로이드 |
| 26 | `m5-3` | 우주·귀납 타입·제거자 | Universes, Inductive Types, and Eliminators | `PLDeep.M5_3` | 우주 계층(`Type u`), 엄격 양수성, 비의존 재귀자 vs 의존 귀납자(`Vec.head_cons`), 비누적성 |
| 27 | `m5-4` | 명제=타입, CoC·CIC, 증명 무관성·몫 | Propositions as Types, CoC and CIC, Proof Irrelevance and Quotients | `PLDeep.M5_4` | 무서술적 `Prop` vs 계산적 `Type`, 대규모 제거 제한, 증명 무관성(`proofs_equal`)과 몫 타입(`Quot`) |
| 28 | `m5-5` | 평가에 의한 정규화(NbE) | Normalization by Evaluation (NbE) | `PLDeep.M5_5` | 구문 항 → 의미 영역 평가(`eval`) → 중립항/정상형 재인용(`quote`), 열린 항의 η-장정규형 |
| 29 | `m5-6` | 커널·정교화·작은 타입 검사기 | Kernels, Elaboration, and a Small Type Checker | `PLDeep.M5_6` | 정교화기(elaborator) vs 신뢰 커널(trusted kernel), 정규화 기반 변환 검사와 오류 격리 |

#### Module M6 · 범주론·표시 의미론·효과 (`m6-1`–`m6-3`, 3장)

| 장 | 코드 | 한국어 제목 | 영문 제목 | Lean 모듈 | 핵심 개념·정리와 대표 대조 축 |
|---|---|---|---|---|---|
| 30 | `m6-1` | 범주론과 STLC의 해석 | Category Theory and the Interpretation of STLC | `PLDeep.M6_1` | 보편 성질(곱·지수), 카르테시안 닫힌 범주(CCC, `curryInverses`), 함자·자연변환·요네다 보조정리 |
| 31 | `m6-2` | 순서·고정점·표시 의미론 | Orders, Fixed Points, and Denotational Semantics | `PLDeep.M6_2` | 정보 순서(ω-cpo), 단조성 vs Scott 연속성, Kleene 최소 고정점(`iterateAscends`)과 실행 적합성 |
| 32 | `m6-3` | 모나드와 계산 효과 | Monads and Computational Effects | `PLDeep.M6_3` | 값과 계산의 분리(Moggi), 모나드 세 법칙(`stateAssoc`), 효과 변환기 합성 순서(상태×예외)와 핸들러 |

#### Module M7 · 프로그램 검증과 정적 분석 (`m7-1`–`m7-3`, 3장)

| 장 | 코드 | 한국어 제목 | 영문 제목 | Lean 모듈 | 핵심 개념·정리와 대표 대조 축 |
|---|---|---|---|---|---|
| 33 | `m7-1` | Hoare 논리와 검증 조건 | Hoare Logic and Verification Conditions | `PLDeep.M7_1` | 부분 정확성 vs 전체 정확성, 루프 불변식과 변량(`loopSound`), 최약 사전조건(`weakest`)과 VCG |
| 34 | `m7-2` | 분리 논리 | Separation Logic | `PLDeep.M7_2` | 서로소 힙 결합, 일반 논리곱(`∧`) vs 분리 곱(`∗`), 별칭 배제(`noAlias`)와 국소 프레임 규칙(`writeFrame`) |
| 35 | `m7-3` | 요약 해석과 자동 검증 | Abstract Interpretation and Automated Verification | `PLDeep.M7_3` | 갈루아 연결(`galois`), 추상 영역 건전성(`analyzeSound`), 넓히기(widening) vs 좁히기, SMT·유계 모델 검사 |

#### Module M8 · 자원·소유권·동시성 (`m8-1`–`m8-2`, 2장)

| 장 | 코드 | 한국어 제목 | 영문 제목 | Lean 모듈 | 핵심 개념·정리와 대표 대조 축 |
|---|---|---|---|---|---|
| 36 | `m8-1` | 부분구조 타입·소유권·세션 타입 | Substructural Types, Ownership, and Session Types | `PLDeep.M8_1` | 약화·축약 제어(비제한/아핀/선형), 알고리즘적 문맥 분할(`takeSound`), 소유권·대여와 쌍대 세션 타입 |
| 37 | `m8-2` | 동시성·메모리 모델·정보 흐름 | Concurrency, Memory Models, and Information Flow | `PLDeep.M8_2` | 안전성 vs 활성, 도달 가능 불변식과 상호 배제(`exclusive`), 순차 일관성 vs 약한 메모리, 비간섭성 |

### Part III · 심화 연구 트랙 (Track B · `tb-1`–`tb-6`, 6장)

Part II의 논리 관계·표시 의미론·전이 체계·검증 기법을 연구 수준의 현대 의미론과 검증 컴파일러 프로젝트로 통합한다.

| 장 | 코드 | 한국어 제목 | 영문 제목 | Lean 모듈 | 핵심 개념·정리와 대표 대조 축 |
|---|---|---|---|---|---|
| 38 | `tb-1` | 고급 논리적 관계 | Advanced Logical Relations | `PLDeep.TB1` | 고차 상태·재귀 타입 순환 역설, Kripke 세계 단조성 × step-indexing(`down`, `tickBoth`, `allIndices`) |
| 39 | `tb-2` | 표시 의미론과 효과 심화 | Advanced Denotational Semantics and Effects | `PLDeep.TB2` | 효과 있는 언어의 의미 영역, 건전성(`sound`)·완전성(`complete`)·계산적 적합성(`adequate`)과 완전 추상화 |
| 40 | `tb-3` | 합성적 의미론과 시뮬레이션 | Compositional Semantics and Simulation | `PLDeep.TB3` | 전방 시뮬레이션(`forwardRun`), 정체 단계 감소 척도(`rankDrops`), 열린 모듈 경계와 수평·수직 합성성 |
| 41 | `tb-4` | ITrees와 상호작용 의미론 | ITrees and Interaction Semantics | `PLDeep.TB4` | `Ret`·`Tau`·`Vis` 공귀납 트리, 강한 동치 vs 약한(tau 무시) 쌍시뮬레이션, 유한 관측 접두사 일관성 |
| 42 | `tb-5` | 검증된 컴파일과 번역 검증 | Verified Compilation and Translation Validation | `PLDeep.TB5` | 컴파일러 전체 증명(`∀p`) vs 번역 검증기 건전성(`checked`), 상수 접기(`normalizeSound`)와 기호 실행 |
| 43 | `tb-6` | 연구 프로젝트: 작은 검증 컴파일러 | Research Project: A Small Verified Compiler | `PLDeep.TB6` | 계속 코드·임의 스택 일반화(`compileSuffix`), 최적화 결합(`optimizedCorrect`), 함수·관계 실행 경로 일치 |

---

## 3. 독자별 4대 추천 학습 경로 (Learner Reading Paths)

독자의 배경과 목표에 따라 네 가지 완결된 경로로 읽을 수 있다.

| 경로 | 대상과 목표 | 포함 장 (총 장수 / 권장 기간) | 연계 학습 도구 |
|---|---|---|---|
| **① 8주 증명 부트캠프** | Lean 4와 수학적 증명·귀납·논리 기초를 단기간에 체득하려는 엔지니어 | `w01` → `w08` (8장 · 8주) | [첫 수업](../study/first-lesson.md) · [증명 전 진단](../study/diagnostic.md) · `Labs/Twice.lean` |
| **② 핵심 PL 엔지니어 24장 코어** | λ-계산, 타입 추론·다형성, 논리 관계, 의존 타입·검사기 핵심을 마스터하려는 PL/컴파일러 개발자 | `w01`–`w04` → `m2-1`–`m2-3` → `m3-1`–`m3-6` → `m4-1`–`m4-3`, `m4-5` → `m5-1`–`m5-2`, `m5-5`–`m5-6` → `m6-2`–`m6-3` → `m8-1` (24장 · 1–2학기) | `Labs/ScopeLab.lean` · `Labs/OwnershipLab.lean` · [PL 강의 연결](../study/bridge.md) |
| **③ 프로그램·컴파일러 검증 트랙** | 정적 분석, 분리 논리, 시뮬레이션, 번역 검증, 검증 컴파일러 구축을 목표로 하는 검증 연구자·엔지니어 | `w01`–`w03`, `w05`–`w06` → `m2-1`–`m2-4` → `m3-1` → `m4-1`, `m4-4` → `m6-2` → `m7-1`–`m7-3` → `tb-3`–`tb-6` (20장 · 20–30주) | `Labs/Index.lean` · `Labs/FinalLab.lean` · 별책 `tb-3`–`tb-6` |
| **④ 120주 전권 마스터** | 수리논리부터 의존 타입 커널, 범주론·영역 이론, step-indexed 논리 관계, ITrees, 검증 컴파일러까지 전 영역 완전 정복 | `w01`–`w08` → `m2-1`–`m8-2` → `tb-1`–`tb-6` + 별책 43권 344문항 (43장 · 공통 78주 + 트랙 B 30주 + 복습 12주) | [120주 학습 계획](../study/schedule.md) · [보충 실습 6종](../study/labs.md) · 별책 43권 전체 |

---

## 4. 모듈 의존 관계와 자매 교재 연결

```text
Part I:  M1 증명의 기초와 귀납 (w01–w08)
           │
           ▼
Part II: M2 λ-계산·연산 의미론 (m2-1–m2-4) ──────────► M7 프로그램 검증·추상 해석 (m7-1–m7-3)
           │                                                  │
           ▼                                                  │
         M3 타입 시스템·다형성·추론 (m3-1–m3-6)               │
           ├──► M4 프로그램 동치·논리 관계·CEK (m4-1–m4-5) ───┤
           ├──► M5 의존 타입·NbE·커널 (m5-1–m5-6)             │
           ├──► M6 범주론·순서·표시 의미론·모나드 (m6-1–m6-3) ┤
           └──► M8 부분구조·소유권·동시성 (m8-1–m8-2) ────────┤
                                                              ▼
Part III:                  TB 심화 연구 트랙: 의미론·시뮬레이션·검증 컴파일러 (tb-1–tb-6)
```

- **《프로그래밍 언어》(`programming-languages`)와의 연계**: `programming-languages`가 IMP와 CBV 람다·PCF를 축으로 60분 세미나 호흡의 친절한 첫 교과서 역할을 한다면, 《프로그램을 읽는 수학》(`pl-deep-book`)은 수리논리·시퀀트 계산·계산 가능성(`M1`), System Fω·양방향 검사(`M3`), step-indexing(`M4`, `TB-1`), 의존 타입 이론·NbE·커널(`M5`), 모나드·분리 논리·갈루아 연결(`M6`–`M7`), 세션 타입·메모리 모델(`M8`), ITrees·번역 검증(`TB-4`–`TB-6`)까지 전 장 100% Lean 4 기계 검증으로 확장한다. 상세 장별 대조는 [PL 강의와 함께 읽기](../study/bridge.md)에 수록한다.
