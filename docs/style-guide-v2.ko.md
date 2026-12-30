# 《프로그램을 읽는 수학》 서술·시각화·형식화 표준 v2.0 (Style Guide v2)

이 문서는 《프로그램을 읽는 수학》(`pl-deep-book`)의 한국어 정본(`content/*.md`, `workbook/*.md`, `study/*.md`), 영어 동기화 번역본(`translations/en/**`), Lean 4 형식화(`lean/PLDeep/**`), 그리고 TypeScript/Verso 출판 파이프라인(`scripts/render-verso.ts`, `ts/**`)에 공통으로 적용하는 공식 표준이다.

---

## 1. 7대 핵심 서술 원칙 요약

| # | 원칙 | 필수 요구사항 |
|---|---|---|
| 1 | **3단계 내비게이션 지도** | 표지·사용법(패러다임·증명 도구 총괄표 + 4대 학습 경로 + 모듈 의존도) → 부/모듈 그룹 목차 → 전 장(43/43) 상단 3줄 `:::chapter-guide` + 1줄 `**Lean 4** · ...` 메타 바 |
| 2 | **개념·기호 조감도 (`:::key-terms`)** | 모든 장 도입 직후 4열 핵심 용어·기호 요약 카드(`용어 | 기호·판단 | 핵심 직관 | Lean 대응`) 수록 |
| 3 | **구체 손계산 선행 + 주석 공식 (`:::annotated-formula`)** | 추상 정의 전에 손으로 추적 가능한 작은 예를 제시하고, 중심 판단·추론 규칙·정리에 번호 배지(`①`, `②`, ...)가 달린 `:::annotated-formula` 콜아웃 수록 |
| 4 | **명시적 증명 전략 (`*증명 전략.*` / `*Proof strategy.*`)** | 핵심 정리·Lean 증명 앞에 귀납 대상(구문/유도/경로/타입/연료), 일반화 변수(`generalizing`), 단순 시도가 막히는 지점을 3–5문장으로 명시 |
| 5 | **개념 쌍 대조표 의무화** | 모든 장(43/43) 본문에 혼동하기 쉬운 개념 쌍·삼중 축을 비교하는 마크다운 표(`\| 비교 축 \| 개념 A \| 개념 B \|`) 최소 1개 이상 필수 수록 |
| 6 | **범위와 반례 + 칠판 증명 연습 (`:::proof-exercise`)** | 전제를 하나 제거했을 때 증명의 어느 줄이 깨지는지 구체적 유한 반례로 보이고, 접이식 힌트·증명 윤곽이 달린 `:::proof-exercise`(`#board-exercise`) 제공 |
| 7 | **이중언어 접근성 SVG 도식 v2 (`:::diagram`) & 용어 SSOT** | `.dv2` 680-단위 디자인 시스템(다크·인쇄·고대비 대비율 `>= 4.5:1`, 무JS `:has(:checked)` 단계 추적기 포함) 도식 및 `verso/term-evidence.json` 금지 용어 변형 0건 강제 |

---

## 2. 시맨틱 마크다운 디렉티브 규약 (`scripts/render-verso.ts`)

원고는 순수 마크다운 가독성을 해치지 않으면서 구조적 학습 카드로 컴파일되도록 다음 시맨틱 블록을 사용한다.

### 2.1 장 첫머리 3줄 위치 카드 (`:::chapter-guide`) + Lean 4 메타 줄

모든 본편 43장(`content/w01.md`–`content/tb-6.md` 및 `translations/en/content/*.md`)의 `# 제목` 바로 아래에 배치한다.

```markdown
:::chapter-guide
*이 장에서.* Part I · M1 증명의 기초 (1/8장). 판단과 추론 규칙을 읽고, 집합을 술어로, 함수를 관계의 그래프로 정식화하며 동치관계와 분할의 양방향 대응을 세운다.

*선수 지식.* 고등학교 수준의 집합·함수 표기만 있으면 충분하다. 양화사($\forall, \exists$) 읽는 법은 이 장에서 처음부터 정립한다.

*이어지는 내용.* [W02 귀납법의 여러 얼굴](w02.md)에서 자연수·문법 트리·유도 트리에 대한 귀납으로 이번 장의 일회성 추론을 무한 구조 위로 확장한다.
:::

**Lean 4** · [`PLDeep.W01`](../lean/PLDeep/W01.lean) (검증 선언 19개 · [연습 답안](../lean/PLDeep/Solutions/W01.lean) · [별책 추가 연습](../workbook/w01.md))
```

영문판 라벨은 반드시 `*In this chapter.*`, `*Prerequisites.*`, `*Next.*`로 1:1 대응시킨다.

### 2.2 4열 핵심 용어·기호 요약표 (`:::key-terms`)

```markdown
:::key-terms
| 용어 | 기호 / 판단 | 핵심 직관 | Lean 4 형태 |
| --- | --- | --- | --- |
| 판단 (judgment) | $\Gamma \vdash J$ | 추론 규칙으로 성립 증거를 세우는 형식적 주장 | `Prop` 반환 명제·귀납 술어 |
| 상 (image) | $b \in f(S)$ | 출발 원소 증인 $a \in S$와 등식 $f(a)=b$의 쌍 | `Image f s b` (`∃ a, s a ∧ f a = b`) |
:::
```

### 2.3 핵심 판단·규칙 주석 공식 카드 (`:::annotated-formula`)

첫 줄에 카드 제목을 적고, 본문에 표시 수식(`$$ ... $$`)과 번호 매긴 목록(`1. ...`, `2. ...`)을 두면 컴파일러가 `.af-title`, `.af-math`, 원형 배지(`①`, `②`, ...)가 붙은 `.af-callouts` 그리드로 변환한다.

```markdown
:::annotated-formula 상과 역상의 수반(갈루아) 포함 법칙
$$
\underbrace{f(S) \subseteq T}_{\text{① 공역에서의 상 포함}}
\;\Longleftrightarrow\;
\underbrace{S \subseteq f^{-1}(T)}_{\text{② 정의역에서의 역상 포함}}
$$
1. **좌→우(증인 공급)**: 임의의 $a \in S$에 대해 자기 자신 $a$와 반사성 $f(a)=f(a)$로 $f(a) \in f(S)$를 만든 뒤 ①을 적용해 $f(a) \in T$를 얻는다.
2. **우→좌(증인 분해와 치환)**: $b \in f(S)$에서 증인 $a \in S$와 등식 $f(a)=b$를 꺼낸 뒤 ②로 $f(a) \in T$를 얻고 등식으로 고쳐 $b \in T$를 닫는다.
:::
```

### 2.4 이중언어 접근성 SVG 도식 v2 (`:::diagram <id>`)

```markdown
:::diagram w01-equivalence-partition
관찰 함수 $f(n) = n \bmod 2$의 핵 관계가 동치류를 이루며 전체 집합을 서로소 블록으로 분할하는 구조와, 대칭성이 깨진 $a \le b$에서 두 류 $[0]_\le, [1]_\le$가 겹치는 반례 대조.
:::
```

- `ts/diagrams/figures.ts`에 등록된 도식 ID를 조회해 한국어판에는 한국어 레이블·단계 추적기를, 영문판에는 영문 레이블·단계 추적기를 정적 HTML/SVG로 삽입한다.
- 모든 도식은 `viewBox="0 0 680 H"`, `<title>`, `<desc>`, `Pretendard Variable`/`JuliaMono` 웹폰트, 라이트/다크/`@media print`/`(forced-colors: active)` 대비율 `>= 4.5:1`을 준수한다.

### 2.5 칠판·빈 종이 증명 연습 (`:::proof-exercise`) 및 접이식 `Lean 4 형식화` 카드

- 각 장 연습 섹션 상단(또는 핵심 정리 직후)에 `:::proof-exercise` 블록을 두어, 발표자나 독학자가 빈 종이에서 재구성할 핵심 증명 과제와 2단계 접이식 힌트(`<details><summary>증명 윤곽 보기</summary>...</details>`)를 제공한다.
- 각 장의 `Lean 검증` 절에는 본문 코드와 더불어 접이식 `<details><summary>Lean 4 형식화 · 모듈 및 선언 바로가기</summary>...</details>`(영문: `Lean 4 formalization · ...`) 카드를 두어 `/lean/<Module>.html#<decl>` 정적 소스 뷰어의 정확한 선언 줄로 바로 이동하게 한다.

---

## 3. 한·영 정본 동기화와 용어 단일 출처 (SSOT)

1. **번역 매니페스트 무결성**:
   - `content/*.md`, `workbook/*.md`, `study/first-lesson.md` 등 번역 대상 원고를 수정할 때마다 `translations/en/`의 대응 파일을 동일 구조·동일 논리량으로 갱신하고 `translations/manifest.json`의 `ko`/`en` SHA-256 해시를 갱신한다.
   - 영문 원고(`translations/en/**`)에는 용어집 표의 첫 번째 `Korean` 열을 제외하고 단 한 글자의 미번역 한글(`\p{Script=Hangul}`)도 남을 수 없다(`scripts/render-verso.ts` 자동 차단).
2. **용어 단일 출처 (`verso/term-evidence.json`)**:
   - 43장 전체의 핵심 기술 용어(226개 표제어)는 `verso/term-evidence.json`을 단일 원본으로 삼는다.
   - 금지 변형(`forbidden`, 예: `판정식` → `판단`, `도출 트리` → `유도`, `반전 추론` → `역전`, `쌍모사` → `쌍시뮬레이션` 등)이 한국어 원고에 등장하면 빌드가 즉시 실패한다.
   - 빌드 후처리(`verso/term_popovers.py`)가 장 본문 첫 등장 용어에 `<dfn class="term-ref term-ref--new">`와 복습 용어 팝오버(`static/glossary-index.json`)를 자동 연결한다.
3. **자연스러운 한국어·영어 학술 문체**:
   - 한국어는 간결한 해라체(`~이다`, `~한다`, `~하자`)를 유지하고 양화사 순서(`모든 ... 에 대해 어떤 ... 가 존재한다`)와 전제·결론의 방향을 생략 없이 적는다.
   - 영어는 직역투를 피하고 표준 PL 교과서(*TAPL*, *PFPL*, *Software Foundations*)의 정확한 수학적 영문 어법을 따른다.
