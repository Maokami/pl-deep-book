import {
  badgePill,
  curvedArrow,
  diagram,
  edge,
  labeledArrow,
  leafNode,
  opNode,
  panelCard,
  stateBox,
  stateChip,
  textAt,
  traceChoices,
  verdict,
} from './style.ts';

export type DiagramRenderer = (scope: string, english: boolean) => string;

const t = (en: boolean, koText: string, enText: string): string => (en ? enText : koText);

export const DIAGRAM_REGISTRY: Readonly<Record<string, DiagramRenderer>> = {
  'w01-equivalence-partition': (scope, en) => {
    const svg = diagram(
      scope,
      232,
      t(en, '동치관계의 서로소 분할과 비대칭 관계의 류 겹침', 'Disjoint partition of an equivalence relation vs overlapping classes without symmetry'),
      t(en, '왼쪽은 f(n)=n mod 2 핵 관계가 짝수·홀수 두 서로소 블록으로 분할하고, 오른쪽은 a <= b에서 [0]과 [1]이 1에서 겹치며 달라지는 반례를 보여 준다.',
        'Left shows kernel f(n)=n mod 2 partitioning numbers into disjoint even/odd blocks; right shows a <= b producing distinct overlapping classes [0] and [1].'),
      panelCard(16, 14, 316, 202, 1, t(en, '동치관계: 핵 f(n) = n mod 2', 'Equivalence: kernel f(n) = n mod 2')) +
        stateBox(102, 108, 134, 72, 'positive', 10) +
        textAt(102, 88, '[0] = {0, 2, 8, …}', 'code good') +
        textAt(102, 118, 'f(x) = 0', 'small') +
        stateBox(246, 108, 134, 72, 'positive', 10) +
        textAt(246, 88, '[3] = {1, 3, 7, …}', 'code good') +
        textAt(246, 118, 'f(x) = 1', 'small') +
        verdict(174, 182, 272, true, t(en, '[0] ∩ [3] = ∅ · 전체 분할', '[0] ∩ [3] = ∅ · Exact partition')) +
        panelCard(348, 14, 316, 202, 2, t(en, '대칭성 제거: 순서 a ≤ b', 'Drop symmetry: order a ≤ b'), true) +
        stateBox(468, 108, 188, 74, 'soft', 10) +
        textAt(424, 88, '[0] = {0, 1, 2, …}', 'code') +
        stateBox(534, 116, 146, 52, 'negative', 10) +
        textAt(534, 116, '[1] = {1, 2, …}', 'code bad') +
        verdict(506, 182, 276, false, t(en, '1 ∈ [0] ∩ [1], 그러나 [0] ≠ [1]', '1 ∈ [0] ∩ [1], yet [0] ≠ [1]'))
    );
    const trace = traceChoices(
      `${scope}-step`,
      t(en, '상·역상 및 동치류 추론 단계 확인', 'Step through image/preimage & class overlap'),
      [
        [t(en, '1. 반사성 (덮기)', '1. Reflexivity (cover)'), t(en, '모든 a에 대해 f(a) = f(a)이므로 a ∈ [a]_R (비어 있지 않고 전체를 덮음)', 'For every a, f(a) = f(a), so a ∈ [a]_R (nonempty blocks cover all elements)')],
        [t(en, '2. 대칭+추이 (공통 원소)', '2. Symm + Trans (overlap)'), t(en, 'x ∈ [a]_R ∩ [b]_R ⇒ aRx ∧ bRx ⇒ xRb (대칭) ⇒ aRb (추이) ⇒ [a]_R = [b]_R', 'x ∈ [a]_R ∩ [b]_R ⇒ aRx ∧ bRx ⇒ xRb (symm) ⇒ aRb (trans) ⇒ [a]_R = [b]_R')],
        [t(en, '3. ≤ 반례 지점', '3. Where ≤ breaks'), t(en, '0 ≤ 1 과 1 ≤ 1 은 성립하지만 1 ≤ 1 에서 1 ≤ 0 을 뒤집을 대칭성이 없어 0 ∉ [1]', '0 ≤ 1 and 1 ≤ 1 hold, but symmetry fails so 1 ≤ 0 cannot be derived and 0 ∉ [1]')],
      ]
    );
    return svg + trace;
  },

  'w02-structural-induction': (scope, en) =>
    diagram(
      scope,
      226,
      t(en, '이진 트리의 구조적 귀납: 잎의 수 = 내부 분기 수 + 1', 'Structural induction on binary trees: leaves = forks + 1'),
      t(en, '왼쪽 부분트리 L과 오른쪽 부분트리 R의 귀납 가정을 루트 node L R에서 합산해 L(node L R) = F(node L R) + 1을 얻는 구조.',
        'Combining induction hypotheses of left subtree L and right subtree R at root node L R yields leaves = forks + 1.'),
      panelCard(16, 14, 648, 196, 1, t(en, '구조적 귀납 단계: Tree.node L R 에서 두 부분트리 귀납 가정 결합', 'Structural induction step: combining both subtree IHs at Tree.node L R'), false) +
        opNode(200, 74, 'node', 84) +
        edge('M182 88 L112 132') +
        edge('M218 88 L288 132') +
        stateBox(112, 152, 144, 52, 'soft', 8) +
        textAt(112, 144, t(en, '부분트리 L', 'Subtree L'), 'key') +
        textAt(112, 165, 'IH₁: leaves L = forks L + 1', 'code small') +
        stateBox(288, 152, 144, 52, 'soft', 8) +
        textAt(288, 144, t(en, '부분트리 R', 'Subtree R'), 'key') +
        textAt(288, 165, 'IH₂: leaves R = forks R + 1', 'code small') +
        curvedArrow(scope, 'M370 124 H414') +
        stateBox(536, 124, 224, 118, 'positive', 10) +
        textAt(536, 86, 'leaves (node L R)', 'code good') +
        textAt(536, 110, '= leaves L + leaves R', 'code small') +
        textAt(536, 132, '= (forks L + 1) + (forks R + 1)', 'code small') +
        textAt(536, 156, '= (forks L + forks R + 1) + 1', 'code good small')
    ),

  'w03-natural-deduction': (scope, en) => {
    const svg = diagram(
      scope,
      230,
      t(en, '자연연역의 국소 건전성(β 우회 제거)과 국소 완전성(η 재구성)', 'Local soundness (detour reduction) and local completeness (expansion) in natural deduction'),
      t(en, '도입 직후 제거하는 우회 유도를 직접 증거로 줄이는 국소 건전성과, 제거 결과로 원래 연결사를 복원하는 국소 완전성.',
        'Local soundness eliminates an intro-then-elim detour; local completeness reconstructs a connective from its eliminations.'),
      panelCard(16, 14, 316, 200, 1, t(en, '국소 건전성 (β): 도입 직후 제거', 'Local soundness (β): Intro then Elim')) +
        leafNode(88, 76, '𝒟₁ : Γ ⊢ A', 108) +
        leafNode(234, 76, '𝒟₂ : Γ ⊢ B', 108) +
        edge('M88 92 L152 120') +
        edge('M234 92 L170 120') +
        badgePill(161, 128, 124, '∧I : Γ ⊢ A ∧ B', 'soft', 'code small') +
        curvedArrow(scope, 'M161 144 V166') +
        verdict(161, 184, 240, true, t(en, '∧E₁ ⇒ 𝒟₁ : Γ ⊢ A 로 즉시 축약', '∧E₁ ⇒ reduces directly to 𝒟₁ : Γ ⊢ A')) +
        panelCard(348, 14, 316, 200, 2, t(en, '국소 완전성 (η): 제거로 재조립', 'Local completeness (η): Rebuild via Elim')) +
        badgePill(506, 76, 150, '𝒟 : Γ ⊢ A → B', 'soft', 'code') +
        curvedArrow(scope, 'M506 92 V120') +
        stateBox(506, 136, 238, 30, 'change', 8) +
        textAt(506, 136, '→E : A :: Γ ⊢ (𝒟 ↑) 0 : B', 'code good small') +
        verdict(506, 184, 256, true, '→I ⇒ Γ ⊢ λx. 𝒟 x : A → B')
    );
    const trace = traceChoices(
      `${scope}-nd`,
      t(en, '문맥 Γ와 가정 관리 추적', 'Trace context Γ and assumption management'),
      [
        [t(en, '1. 가정 도입 (→I)', '1. Introduce assumption (→I)'), t(en, 'Γ ⊢ A → B ⇐ A :: Γ ⊢ B (가정 A를 문맥 머리에 추가)', 'Γ ⊢ A → B ⇐ A :: Γ ⊢ B (push assumption A onto context)')],
        [t(en, '2. 약화 (weaken)', '2. Weakening (weaken)'), t(en, 'Γ ⊢ C ⇒ B :: Γ ⊢ C (쓰지 않는 가정 B를 더해도 기존 유도 보존)', 'Γ ⊢ C ⇒ B :: Γ ⊢ C (unused assumption B preserves derivation)')],
        [t(en, '3. 국소 우회 제거', '3. Detour elimination'), t(en, '(∧E₁ (∧I dA dB)) ⊳ dA — 추론 규칙이 과도하게 강하지 않음을 보증', '(∧E₁ (∧I dA dB)) ⊳ dA — ensures elimination extracts no more than introduced')],
      ]
    );
    return svg + trace;
  },

  'w05-quantifier-order': (scope, en) =>
    diagram(
      scope,
      224,
      t(en, '1차 논리 모델 M={0,1}에서 양화사 순서 ∀x∃y 와 ∃y∀x 의 진리표 대조', 'Quantifier order ∀x∃y vs ∃y∀x in two-element first-order model M={0,1}'),
      t(en, '∀x∃y(x=y)는 x마다 y:=x를 골라 참이지만, ∃y∀x(x=y)는 고정한 y가 나머지 원소에서 거짓이 되어 반모델이 된다.',
        '∀x∃y(x=y) holds by picking y:=x after x; ∃y∀x(x=y) fails because no single y equals both 0 and 1.'),
      panelCard(16, 14, 316, 194, 1, t(en, '점별 선택: ∀x. ∃y. x = y', 'Pointwise choice: ∀x. ∃y. x = y')) +
        stateChip(104, 84, 128, 'x = 0 ↦ y := 0') +
        stateChip(244, 84, 128, 'x = 1 ↦ y := 1') +
        textAt(174, 126, t(en, 'x를 먼저 받은 뒤 증인 y(x) 선택 가능', 'Witness y(x) may depend on input x'), 'small') +
        verdict(174, 174, 256, true, 'M ⊨ ∀x. ∃y. x = y (bool_pointwise)') +
        panelCard(348, 14, 316, 194, 2, t(en, '균일 선택: ∃y. ∀x. x = y', 'Uniform choice: ∃y. ∀x. x = y'), true) +
        badgePill(436, 84, 134, 'y=0 ⇒ x=1: 1≠0', 'negative', 'code bad small') +
        badgePill(578, 84, 134, 'y=1 ⇒ x=0: 0≠1', 'negative', 'code bad small') +
        textAt(506, 126, t(en, '하나의 고정된 y가 모든 x를 동시에 만족해야 함', 'One fixed y must satisfy all x simultaneously'), 'small') +
        verdict(506, 174, 266, false, 'M ⊭ ∃y. ∀x. x = y (bool_not_uniform)')
    ),

  'w06-soundness-cut': (scope, en) =>
    diagram(
      scope,
      224,
      t(en, '구문적 유도와 의미적 귀결 사이의 건전성·완전성 다리와 Cut 제거', 'Soundness/completeness bridge between syntax and semantics, plus cut elimination'),
      t(en, '구문 층위의 유도 Γ ⊢ φ가 건전성으로 의미 층위 Γ ⊨ φ로 가고, 시퀀트 계산의 Cut 규칙 제거가 부분논리식 성질을 회복함.',
        'Soundness maps syntactic derivations Γ ⊢ φ to semantic consequence Γ ⊨ φ; cut elimination restores the subformula property.'),
      panelCard(16, 14, 648, 194, 1, t(en, '구문(증명 트리) ↔ 의미(모든 해석 v) 대응과 부분논리식 성질', 'Syntax (proof trees) ↔ Semantics (all valuations v) & subformula property')) +
        stateBox(132, 110, 188, 92, 'positive', 10) +
        textAt(132, 88, t(en, '구문 세계 (Syntax)', 'Syntactic World'), 'key good') +
        textAt(132, 114, 'Γ ⊢ φ / Seq Γ Δ', 'code good') +
        textAt(132, 138, t(en, '유한 유도 트리', 'Finite derivation tree'), 'small') +
        curvedArrow(scope, 'M234 96 H434') +
        badgePill(334, 78, 168, t(en, '건전성 (sound): 유도 귀납', 'Soundness: deriv. induction'), 'change', 'code good small') +
        curvedArrow(scope, 'M434 132 H234') +
        badgePill(334, 154, 184, t(en, '완전성: 반례 모형 구성', 'Completeness: countermodel'), 'soft', 'code small') +
        stateBox(544, 110, 188, 92, 'soft', 10) +
        textAt(544, 88, t(en, '의미 세계 (Semantics)', 'Semantic World'), 'key') +
        textAt(544, 114, '∀v, v ⊨ Γ ⇒ v ⊨ φ', 'code') +
        textAt(544, 138, t(en, 'Cut 제거 ⇒ 부분논리식만 탐색', 'Cut-free ⇒ subformulas only'), 'small')
    ),

  'w07-fuel-decidability': (scope, en) => {
    const svg = diagram(
      scope,
      224,
      t(en, '연료(fuel) 기반 단계 시뮬레이션과 결정 가능 vs 반결정 가능 집합', 'Fuel-bounded execution simulation and decidable vs semi-decidable sets'),
      t(en, '유한 연료 k를 늘려가며 실행하는 runFuel은 종료하는 입력에서 건전·완전하지만, 비종료 입력에서는 영원히 답을 확정하지 못한다.',
        'Increasing fuel k in runFuel is sound and complete for halting runs, but no finite k alone separates slow halting from divergence.'),
      panelCard(16, 14, 648, 194, 1, t(en, '연료 시뮬레이션 runFuel k c s 와 정지 관찰의 비대칭성', 'Fuel simulation runFuel k c s & asymmetry of halting observation')) +
        leafNode(96, 108, 'k = 0, 1, 2, …', 124) +
        labeledArrow(scope, 164, 254, 108, 76, 'runFuel') +
        stateBox(334, 108, 148, 66, 'soft', 10) +
        textAt(334, 98, 'Option State', 'code key') +
        textAt(334, 122, 'some s′ | none', 'code small') +
        curvedArrow(scope, 'M414 92 H472') +
        verdict(566, 86, 172, true, t(en, 'some s′ ⇒ 종료 확정', 'some s′ ⇒ Halts!')) +
        curvedArrow(scope, 'M414 128 H472', true) +
        verdict(566, 134, 172, false, t(en, 'none ⇒ 연료 부족? 발산?', 'none ⇒ More fuel or ∞?')) +
        textAt(340, 182, t(en, '건전성: runFuel k = some s′ ⇒ Run s s′  ·  완전성: Run s s′ ⇒ ∃k, runFuel k = some s′', 'Sound: runFuel k = some s′ ⇒ Run s s′  ·  Complete: Run s s′ ⇒ ∃k, runFuel k = some s′'), 'code small')
    );
    const trace = traceChoices(
      `${scope}-fuel`,
      t(en, '결정 가능성 vs 반결정 가능성 비교', 'Compare decidability vs semi-decidability'),
      [
        [t(en, '결정 가능 (Decidable)', 'Decidable'), t(en, '모든 입력 x에 유한 시간 내 true(예) 또는 false(아니오)를 반드시 반환하는 전역 종료 절차 존재', 'A total terminating procedure returns true (yes) or false (no) on every input x')],
        [t(en, '반결정 가능 (Semi-decidable)', 'Semi-decidable'), t(en, '예(종료)인 입력에는 어떤 연료 k에서 some을 반환하지만, 아니오(발산) 입력에서는 모든 k에서 none만 반복', 'Yes-instances witness some at finite fuel k; no-instances yield none at every k without halting')],
      ]
    );
    return svg + trace;
  },

  'm2-1-capture-avoiding': (scope, en) => {
    const svg = diagram(
      scope,
      230,
      t(en, '단순 문자열 치환의 변수 포획 오류 vs α-변환을 거친 포획 회피 치환', 'Variable capture in naive text replacement vs α-converted capture-avoiding substitution'),
      t(en, '(λx. λy. x) y 에서 안쪽 바인더 λy가 자유 변수 y를 포획하는 오류와, λz로 α-변환 또는 de Bruijn 인덱스로 자유 변수를 보존하는 정상 치환.',
        'In (λx. λy. x) y, naive substitution captures free y under inner λy, whereas α-renaming to λz (or de Bruijn shift) preserves meaning.'),
      panelCard(16, 14, 316, 200, 1, t(en, '단순 문자 치환: 자유 변수 y 포획!', 'Naive substitution: free y captured!'), true) +
        badgePill(174, 76, 224, '(λx. λy. x)[x := y]', 'soft', 'code') +
        curvedArrow(scope, 'M174 92 V120', true) +
        badgePill(174, 136, 224, t(en, 'λy. y   (항등 함수로 변질!)', 'λy. y   (corrupted into id!)'), 'negative', 'code bad') +
        verdict(174, 184, 268, false, t(en, 'FV: {y} → ∅ (외부 y가 안쪽 λy에 묶임)', 'FV: {y} → ∅ (outer y bound by inner λy)')) +
        panelCard(348, 14, 316, 200, 2, t(en, '포획 회피 치환: α-변환 / de Bruijn', 'Capture-avoiding: α-rename / de Bruijn')) +
        badgePill(506, 76, 250, '(λx. λz. x)[x := y]  (z ∉ FV(y))', 'soft', 'code small') +
        curvedArrow(scope, 'M506 92 V120') +
        badgePill(506, 136, 236, t(en, 'λz. y   (상수 함수 의미 보존)', 'λz. y   (constant fn preserved)'), 'positive', 'code good') +
        verdict(506, 184, 268, true, t(en, 'de Bruijn: (λ. λ. 1)[0 := free y] = λ. free y', 'de Bruijn: (λ. λ. 1)[0 := free y] = λ. free y'))
    );
    const trace = traceChoices(
      `${scope}-sub`,
      t(en, '바인더 통과 시 치환 규칙 점검', 'Inspect substitution across binders'),
      [
        [t(en, '1. 자유 변수 검사', '1. Check free variables'), t(en, 'y ∈ FV(N) 일 때 (λy. M)[x := N] 을 그대로 밀어 넣으면 자유 변수 y가 안쪽 매개변수로 둔갑함', 'When y ∈ FV(N), pushing [x := N] directly under λy captures free y as the inner parameter')],
        [t(en, '2. α-변환 후 진입', '2. α-rename then descend'), t(en, 'z ∉ FV(M) ∪ FV(N) 인 신선한 z로 λy. M ≡α λz. M[y:=z] 변환 후 (λz. M[y:=z])[x:=N] 계산', 'Pick fresh z ∉ FV(M) ∪ FV(N), α-rename λy. M ≡α λz. M[y:=z], then substitute [x := N]')],
        [t(en, '3. de Bruijn 인덱스 해법', '3. De Bruijn index solution'), t(en, '바인더 아래로 치환 σ를 내릴 때 liftSub σ (0 ↦ 0, i+1 ↦ shift(σ i))가 포획을 산술적으로 원천 차단', 'Under a binder, liftSub σ (0 ↦ 0, i+1 ↦ shift(σ i)) arithmetically prevents capture')],
      ]
    );
    return svg + trace;
  },

  'm2-3-confluence-contexts': (scope, en) =>
    diagram(
      scope,
      226,
      t(en, '평가 문맥 E[r] 분해에 의한 결정적 작은걸음과 일반 β-축약의 합류성 다이아몬드', 'Deterministic small-step via evaluation context E[r] vs general β-reduction confluence diamond'),
      t(en, '왼쪽은 CBV 평가 문맥이 유일한 다음 redex를 골라 결정성을 보장하는 구조이고, 오른쪽은 임의 위치 β-축약이 분기 후 공통 항 u로 다시 만나는 합류성 다이아몬드다.',
        'Left: CBV evaluation context picks a unique next redex (determinism). Right: general β-reduction branches rejoin at common term u (confluence).'),
      panelCard(16, 14, 316, 196, 1, t(en, 'CBV 평가 문맥: 유일한 다음 걸음', 'CBV Evaluation Context: Unique Step')) +
        badgePill(174, 78, 250, 'E ::= □ | E t | v E   (v : Value)', 'soft', 'code small') +
        curvedArrow(scope, 'M174 94 V120') +
        stateChip(174, 136, 236, 't = E[(λ.b) v]  →  E[b[0 := v]]') +
        verdict(174, 180, 266, true, t(en, 'deterministic: t → u₁ ∧ t → u₂ ⇒ u₁ = u₂', 'deterministic: t → u₁ ∧ t → u₂ ⇒ u₁ = u₂')) +
        panelCard(348, 14, 316, 196, 2, t(en, '일반 β-합류성 (Church–Rosser)', 'General β-Confluence (Diamond)')) +
        opNode(506, 68, 't', 54) +
        curvedArrow(scope, 'M482 80 L430 112') +
        curvedArrow(scope, 'M530 80 L582 112') +
        leafNode(424, 126, 't₁', 64) +
        leafNode(588, 126, 't₂', 64) +
        curvedArrow(scope, 'M432 142 L484 172') +
        curvedArrow(scope, 'M580 142 L528 172') +
        badgePill(506, 180, 118, t(en, '∃u (합류점)', '∃u (join)'), 'positive', 'code good small')
    ),

  'm3-1-type-safety': (scope, en) => {
    const svg = diagram(
      scope,
      230,
      t(en, '진행(Progress)과 보존(Preservation)의 결합으로 막힌 상태(stuck) 배제', 'Type safety: Progress + Preservation exclude stuck states across finite paths'),
      t(en, '빈 문맥에서 잘 타입된 항 t가 진행 정리로 값이거나 한 걸음 전이하고, 보존 정리로 새 항 u도 같은 타입 A를 유지해 절대 막히지 않는다.',
        'Any closed well-typed term t is either a Value or steps to u (Progress), and u retains type A (Preservation), ruling out stuck states.'),
      panelCard(16, 14, 648, 200, 1, t(en, 'Wright–Felleisen 구문적 타입 안전성 불변 루프 ([] ⊢ t : A)', 'Wright–Felleisen Syntactic Type Safety Loop ([] ⊢ t : A)')) +
        stateBox(126, 114, 168, 72, 'positive', 10) +
        textAt(126, 102, '[] ⊢ t : A', 'code key good') +
        textAt(126, 126, t(en, '잘 타입된 닫힌 항', 'Closed well-typed'), 'small') +
        labeledArrow(scope, 216, 304, 92, 82, 'progress') +
        labeledArrow(scope, 216, 304, 144, 82, 't → u') +
        verdict(412, 88, 186, true, t(en, 'Value t (정상 종료)', 'Value t (clean value)')) +
        stateChip(412, 144, 186, 'preservation: [] ⊢ u : A') +
        curvedArrow(scope, 'M412 162 Q 260 202 126 154') +
        verdict(582, 116, 134, false, t(en, 'Stuck 불가능', 'No Stuck'))
    );
    const trace = traceChoices(
      `${scope}-stlc`,
      t(en, 'I I : ι → ι 의 진행·보존 단계별 추적', 'Step-by-step safety trace on I I : ι → ι'),
      [
        [t(en, '1. 초기 타이핑', '1. Initial typing'), t(en, 'I = λ.0 일 때 왼쪽 [] ⊢ I : (ι→ι)→(ι→ι), 오른쪽 [] ⊢ I : ι→ι ⇒ App으로 [] ⊢ I I : ι→ι', 'For I = λ.0, left [] ⊢ I : (ι→ι)→(ι→ι) and right [] ⊢ I : ι→ι give [] ⊢ I I : ι→ι via App')],
        [t(en, '2. 진행 (Progress)', '2. Progress'), t(en, '함수 I와 인자 I 모두 Value이고 함수가 화살표 타입이므로 canonicalArrow + Step.beta 선택', 'Both function I and argument I are Values at arrow type, selecting canonicalArrow + Step.beta')],
        [t(en, '3. 보존 (Preservation)', '3. Preservation'), t(en, 'Lam 역전으로 [ι→ι] ⊢ 0 : ι→ι 획득 ⇒ substTop 적용해 [] ⊢ plug(0, I) = I : ι→ι 타입 보존', 'Lam inversion gives [ι→ι] ⊢ 0 : ι→ι; substTop preserves [] ⊢ plug(0, I) = I : ι→ι')],
        [t(en, '4. 정상형 도달', '4. Value reached'), t(en, '결과 I = λ.0 는 Value.lam 이므로 더 이상 전이 없이 타입 ι→ι의 값으로 안전하게 종료', 'Result I = λ.0 is Value.lam, terminating cleanly as a well-typed value of type ι→ι')],
      ]
    );
    return svg + trace;
  },

  'm3-4-unification-let': (scope, en) =>
    diagram(
      scope,
      226,
      t(en, '제약 기반 타입 추론, 출현 검사(occurs check), let-다형성 일반화 경계', 'Constraint-based type inference, occurs check failure, and let-polymorphism generalization'),
      t(en, '왼쪽은 let id = λx.x 에서 환경 자유 변수를 제외한 일반화로 두 타입에 재사용하는 성공 경로이고, 오른쪽은 λx. x x 에서 α = α → β 순환을 출현 검사가 차단하는 모습.',
        'Left: let-generalization quantifies variables not free in Γ; Right: occurs check rejects cyclic equation α = α → β in λx. x x.'),
      panelCard(16, 14, 316, 196, 1, t(en, 'let-일반화: Gen(Γ, A) = ∀(FV(A)\\FV(Γ)). A', 'Let-generalization: FV(A) \\ FV(Γ)')) +
        badgePill(174, 76, 256, 'id : ∀α. α → α   (α ∉ FV(Γ))', 'positive', 'code good small') +
        edge('M140 92 L106 126') +
        edge('M208 92 L242 126') +
        stateChip(104, 140, 128, 'id [Bool] true') +
        stateChip(244, 140, 128, 'id [Nat] 0') +
        verdict(174, 182, 266, true, t(en, '사용처마다 신선한 인스턴스 생성', 'Fresh instance at each use site')) +
        panelCard(348, 14, 316, 196, 2, t(en, '자기 적용 λx. x x 의 순환 제약', 'Self-application λx. x x cycle'), true) +
        badgePill(506, 76, 236, 'x : α  ⊢  x x : β  ⇒  α = α → β', 'soft', 'code small') +
        curvedArrow(scope, 'M506 92 V120', true) +
        badgePill(506, 136, 246, t(en, 'size(α) < size(α → β) (유한 해 없음)', 'size(α) < size(α → β) (no finite solution)'), 'negative', 'code bad small') +
        verdict(506, 182, 268, false, t(en, 'Occurs check: α ∈ FV(α → β) 거절', 'Occurs check rejects α ∈ FV(α → β)'))
    ),

  'm3-5-bidirectional': (scope, en) => {
    const svg = diagram(
      scope,
      224,
      t(en, '양방향 타입 검사: 합성 모드(⇒)와 검사 모드(⇐)의 정보 흐름', 'Bidirectional type checking: information flow between synthesis (⇒) and checking (⇐)'),
      t(en, '람다 추상화는 위에서 내려오는 목표 타입 A→B를 검사(⇐)로 분해하고, 함수 적용은 함수에서 합성(⇒)한 화살표 타입으로 인자를 검사(⇐)한다.',
        'Lambda abstractions check (⇐) against top-down expected A→B; applications synthesize (⇒) the function type to check (⇐) the argument.'),
      panelCard(16, 14, 316, 194, 1, t(en, '도입식(λ.b): 위에서 아래로 검사 (⇐)', 'Introduction (λ.b): Top-down Check (⇐)')) +
        badgePill(174, 78, 230, t(en, '목표 입력: Γ ⊢ λ.b ⇐ A → B', 'Goal input: Γ ⊢ λ.b ⇐ A → B'), 'positive', 'code good small') +
        curvedArrow(scope, 'M174 94 V124') +
        stateChip(174, 140, 230, t(en, '하위 목표: A :: Γ ⊢ b ⇐ B', 'Subgoal: A :: Γ ⊢ b ⇐ B')) +
        textAt(174, 180, t(en, '매개변수 타입 주석 없이 A를 문맥에 주입!', 'Pushes parameter type A without annotation!'), 'small') +
        panelCard(348, 14, 316, 194, 2, t(en, '제거식(f a): 합성(⇒) 후 인자 검사(⇐)', 'Elimination (f a): Synth (⇒) then Check (⇐)')) +
        badgePill(442, 82, 152, '1) Γ ⊢ f ⇒ A → B', 'change', 'code good small') +
        curvedArrow(scope, 'M522 82 H562') +
        badgePill(576, 128, 148, '2) Γ ⊢ a ⇐ A', 'soft', 'code small') +
        curvedArrow(scope, 'M518 98 L566 114') +
        verdict(506, 178, 244, true, t(en, '결과 출력: Γ ⊢ f a ⇒ B', 'Synthesized: Γ ⊢ f a ⇒ B'))
    );
    const trace = traceChoices(
      `${scope}-bidir`,
      t(en, '주석이 필요한 정확한 전환 지점', 'Where type annotations are actually needed'),
      [
        [t(en, '합성 → 검사 전환 (포섭)', 'Synth → Check (Subsumption)'), t(en, 'Γ ⊢ e ⇒ A 이고 A = B 이면 추가 주석 없이 Γ ⊢ e ⇐ B 성립', 'If Γ ⊢ e ⇒ A and A = B, then Γ ⊢ e ⇐ B holds with zero extra annotation')],
        [t(en, '검사 → 합성 전환 (주석 필수)', 'Check → Synth (Annotation needed)'), t(en, '(λ.0) x 같은 β-redex에서는 람다가 스스로 합성(⇒)할 수 없으므로 ((λ.0) : A → A) x 주석으로 합성 모드를 연다', 'At a β-redex like (λ.0) x, λ cannot synthesize (⇒) on its own, so ((λ.0) : A → A) x opens synthesis')],
      ]
    );
    return svg + trace;
  },

  'm4-2-logical-relations': (scope, en) =>
    diagram(
      scope,
      226,
      t(en, '단순 구문 귀납의 실패와 타입 계층 논리적 관계 SN_A 에 의한 강정규화', 'Why naive induction fails on application vs type-indexed unary logical relation SN_A'),
      t(en, 'f와 a가 각각 종료한다는 사실만으로는 치환 후 본문 b[0:=a]의 종료를 알 수 없어, 모든 좋은 인자를 좋은 결과로 보낸다는 SN_{A→B} 조건으로 귀납 가정을 강화한다.',
        'Termination of f and a alone cannot prove b[0:=a] halts; SN_{A→B} strengthens the invariant to preserve hereditary termination under application.'),
      panelCard(16, 14, 294, 196, 1, t(en, '단순 귀납 실패: f a 적용 분기', 'Naive induction fails at f a'), true) +
        badgePill(163, 82, 238, 'f ⇓ λ.b   ∧   a ⇓ v', 'soft', 'code') +
        curvedArrow(scope, 'M163 98 V126', true) +
        verdict(163, 146, 250, false, t(en, 'b[0 := v] 가 종료한다는 보장 없음!', 'No guarantee b[0 := v] halts!')) +
        textAt(163, 184, t(en, '(비타입 Ω = ω ω 가 바로 이 단계에서 발산)', '(Untyped Ω = ω ω diverges right here)'), 'small') +
        panelCard(326, 14, 338, 196, 2, t(en, '논리적 관계 SN_A (타입 크기로 귀납)', 'Logical predicate SN_A (by type size)')) +
        stateBox(495, 86, 298, 44, 'positive', 8) +
        textAt(495, 78, 'SN_ι(t)  :=  t ⇓', 'code good small') +
        textAt(495, 98, 'SN_{A→B}(f) := f ⇓ ∧ ∀a, SN_A(a) ⇒ SN_B(f a)', 'code good small') +
        curvedArrow(scope, 'M495 112 V140') +
        verdict(495, 164, 298, true, t(en, '기본 정리: Γ ⊢ t : A ⇒ γ ∈ SN_Γ → t[γ] ∈ SN_A', 'Fundamental: Γ ⊢ t : A ⇒ t[γ] ∈ SN_A'))
    ),

  'm4-5-cek-cps': (scope, en) => {
    const svg = diagram(
      scope,
      226,
      t(en, 'CEK 추상 기계의 3성분 상태 전이와 CPS 연속 스택의 대응', 'CEK abstract machine 3-component state transitions and CPS continuation correspondence'),
      t(en, '치환 대신 환경(Env)에 바인딩을 기록해 클로저를 만들고, 평가 문맥을 명시적 연속 프레임 리스트(Kont)로 펼쳐 꼬리 재귀 루프로 실행한다.',
        'Instead of eager substitution, CEK pairs code with an Env (closures) and reifies the evaluation context as a stack of Kont frames.'),
      panelCard(16, 14, 648, 196, 1, t(en, 'CEK 상태 ⟨Control c, Environment ρ, Continuation κ⟩ 전이 사이클', 'CEK State ⟨Control c, Environment ρ, Continuation κ⟩ Transition Cycle')) +
        stateBox(122, 114, 172, 86, 'positive', 10) +
        textAt(122, 92, 'Control (c)', 'key good') +
        textAt(122, 116, 'var i | lam b | app f a', 'code small') +
        textAt(122, 140, t(en, '현재 초점 식', 'Focused expression'), 'small') +
        labeledArrow(scope, 214, 262, 114, 44, 'ρ[i]') +
        stateBox(346, 114, 164, 86, 'soft', 10) +
        textAt(346, 92, 'Env (ρ) / Closure', 'key') +
        textAt(346, 116, '⟨b, ρ_def⟩', 'code') +
        textAt(346, 140, t(en, '정적 렉시컬 환경 보존', 'Lexical scope'), 'small') +
        labeledArrow(scope, 434, 482, 114, 44, 'push') +
        stateBox(566, 114, 164, 86, 'change', 10) +
        textAt(566, 92, 'Kont (κ)', 'key good') +
        textAt(566, 116, 'arg(a,ρ) :: fn(v) :: κ', 'code good small') +
        textAt(566, 140, t(en, 'CPS 연속 k 에 대응', 'Reified CPS k'), 'small')
    );
    const trace = traceChoices(
      `${scope}-cek`,
      t(en, 'CEK 전이 규칙 4단계 추적', 'Trace the 4 core CEK transitions'),
      [
        [t(en, '1. 적용 진입 (App)', '1. Enter App'), t(en, '⟨app f a, ρ, κ⟩ ↦ ⟨f, ρ, arg(a, ρ) :: κ⟩ — 인자 평가 약속을 연속 스택에 push', '⟨app f a, ρ, κ⟩ ↦ ⟨f, ρ, arg(a, ρ) :: κ⟩ — push deferred argument onto continuation κ')],
        [t(en, '2. 함수 값 완료', '2. Function value'), t(en, '⟨lam b, ρ_f, arg(a, ρ) :: κ⟩ ↦ ⟨a, ρ, fn(clos(b, ρ_f)) :: κ⟩ — 클로저 저장 후 인자 평가로 이동', '⟨lam b, ρ_f, arg(a, ρ) :: κ⟩ ↦ ⟨a, ρ, fn(clos(b, ρ_f)) :: κ⟩ — save closure, evaluate argument')],
        [t(en, '3. 클로저 호출 (β)', '3. Call closure (β)'), t(en, '⟨v, _, fn(clos(b, ρ_f)) :: κ⟩ ↦ ⟨b, v :: ρ_f, κ⟩ — 호출자 환경이 아닌 클로저 정의 환경 ρ_f 확장!', '⟨v, _, fn(clos(b, ρ_f)) :: κ⟩ ↦ ⟨b, v :: ρ_f, κ⟩ — extend lexical closure environment ρ_f!')],
        [t(en, '4. 종료 (Halt)', '4. Halt'), t(en, '⟨v, ρ, []⟩ — 연속 스택이 비고 값에 도달하면 최종 클로저/리터럴 반환', '⟨v, ρ, []⟩ — empty continuation at a value returns the final closure or literal')],
      ]
    );
    return svg + trace;
  },

  'm5-1-dependent-pi-sigma': (scope, en) =>
    diagram(
      scope,
      226,
      t(en, '의존 함수 타입 Π(x:A). B(x) 와 의존 쌍 타입 Σ(x:A). B(x) 의 섬유(fiber) 구조', 'Fiber geometry of dependent functions Π(x:A). B(x) vs dependent pairs Σ(x:A). B(x)'),
      t(en, '기저 타입 A의 각 원소 a마다 결과 타입 섬유 B(a)가 달라지며, Π는 모든 섬유의 단면(section)이고 Σ는 한 점 a와 그 위 섬유 원소 b : B(a)의 쌍이다.',
        'Over each base point a : A sits a distinct type fiber B(a): Π picks a section across all fibers, while Σ pairs one witness a with b : B(a).'),
      panelCard(16, 14, 316, 196, 1, t(en, '의존 함수 f : Π(x : A). B(x)', 'Dependent Function f : Π(x : A). B(x)')) +
        stateBox(92, 102, 92, 54, 'soft', 8) +
        textAt(92, 92, 'B(a₀)', 'code small') +
        textAt(92, 114, '• f(a₀)', 'code good small') +
        stateBox(236, 94, 92, 70, 'soft', 8) +
        textAt(236, 78, 'B(a₁)', 'code small') +
        textAt(236, 108, '• f(a₁)', 'code good small') +
        edge('M60 156 H280') +
        textAt(92, 174, 'a₀ : A', 'code small') +
        textAt(236, 174, 'a₁ : A', 'code small') +
        textAt(174, 196, t(en, '적용 규칙: f a : B[0 := a]', 'App rule: f a : B[0 := a]'), 'code good small') +
        panelCard(348, 14, 316, 196, 2, t(en, '의존 쌍 p : Σ(x : A). B(x)', 'Dependent Pair p : Σ(x : A). B(x)')) +
        badgePill(506, 82, 232, 'p = ⟨fst p : A,  snd p⟩', 'positive', 'code good') +
        curvedArrow(scope, 'M506 98 V126') +
        stateChip(506, 142, 252, 'snd p  :  B[0 := fst p]') +
        textAt(506, 184, t(en, '둘째 성분의 타입이 첫째 성분의 값에 의존!', 'Type of snd depends on the value of fst!'), 'small')
    ),

  'm5-5-nbe-roundtrip': (scope, en) => {
    const svg = diagram(
      scope,
      224,
      t(en, '평가에 의한 정규화(NbE): 구문 → 의미 영역 평가(eval) → 중립항/정상형 재인용(quote)', 'Normalization by Evaluation (NbE): Syntax → Semantic eval → Normal-form quote'),
      t(en, '열린 구문 항을 호스트 의미 영역 Val(클로저와 막힌 중립항)로 평가한 뒤 신선한 레벨 변수로 재인용해 βη-정규형을 단번에 얻는다.',
        'Open syntax is evaluated into semantic values Val (closures & neutral spines), then quoted back at fresh de Bruijn levels into βη-normal syntax.'),
      panelCard(16, 14, 648, 194, 1, t(en, 'NbE 파이프라인: norm(Γ, t) = quote(|Γ|, eval(idEnv Γ, t))', 'NbE Pipeline: norm(Γ, t) = quote(|Γ|, eval(idEnv Γ, t))')) +
        stateBox(122, 114, 172, 78, 'soft', 10) +
        textAt(122, 100, t(en, '구문 항 (Expr)', 'Syntax (Expr)'), 'key') +
        textAt(122, 126, '(λx. f x) y', 'code') +
        labeledArrow(scope, 214, 278, 114, 54, 'eval ρ') +
        stateBox(368, 114, 172, 78, 'positive', 10) +
        textAt(368, 96, t(en, '의미 영역 (Val)', 'Semantic Val'), 'key good') +
        textAt(368, 118, 'vClos | vNeu(x, sp)', 'code good small') +
        textAt(368, 138, 'vNeu(f, [vVar y])', 'code small') +
        labeledArrow(scope, 460, 514, 114, 54, 'quote l') +
        stateBox(586, 114, 132, 78, 'change', 10) +
        textAt(586, 100, t(en, '정규형 (Nf)', 'Normal Form'), 'key good') +
        textAt(586, 126, 'f y', 'code good')
    );
    const trace = traceChoices(
      `${scope}-nbe`,
      t(en, '중립항(Neutral)과 재인용(Quote) 동작 확인', 'Inspect neutral terms and quotation'),
      [
        [t(en, '1. 초기 환경 (reflect)', '1. Identity env (reflect)'), t(en, '열린 문맥의 각 자유 변수를 막힌 중립 값 Val.vVar level 로 환경에 배치', 'Populate the initial environment with fresh neutral level variables Val.vVar level')],
        [t(en, '2. 의미 평가 (eval)', '2. Semantic eval'), t(en, '닫힌 redex는 클로저 적용으로 즉시 계산하고, 머리 변수가 중립이면 인자 스파인에 누적', 'Reduce closed redexes via semantic closures; accumulate arguments onto neutral spines')],
        [t(en, '3. 재인용 (quote / η)', '3. Quotation (quote / η)'), t(en, '함수 타입 값은 신선한 변수 Val.vVar l 에 한 번 적용한 결과를 λ 아래로 읽어 η-장정규형까지 자동 일치!', 'Apply function values to fresh Val.vVar l and quote under λ to produce η-long β-normal forms!')],
      ]
    );
    return svg + trace;
  },

  'm6-2-kleene-fixpoint': (scope, en) =>
    diagram(
      scope,
      224,
      t(en, '순서 영역(ω-cpo)에서 단조·연속 연산자 F의 Kleene 상향 근사 사슬과 최소 고정점', 'Kleene ascending approximation chain ⊥ ⊑ F(⊥) ⊑ F²(⊥) ⊑ lfp(F) in an ω-cpo'),
      t(en, '정보가 전혀 없는 바닥 ⊥에서 시작해 루프 의미 연산자 F를 반복 적용한 상한이 최소 고정점 lfp(F)가 되며 연산 의미론과 일치(적합성)한다.',
        'Iterating monotone continuous loop operator F from bottom ⊥ builds an ascending chain whose supremum is lfp(F), matching operational runs.'),
      panelCard(16, 14, 648, 194, 1, t(en, '반복 근사 사슬 iterate F n ⊥ 과 최소 고정점 (lfp F)', 'Ascending Chain iterate F n ⊥ & Least Fixed Point lfp(F)')) +
        leafNode(74, 114, t(en, '⊥ (0회)', '⊥ (0 iter)'), 88) +
        labeledArrow(scope, 122, 168, 114, 36, '⊑') +
        leafNode(218, 114, t(en, 'F(⊥) (≤1회)', 'F(⊥) (≤1)'), 96) +
        labeledArrow(scope, 270, 316, 114, 36, '⊑') +
        leafNode(372, 114, t(en, 'F²(⊥) (≤2회)', 'F²(⊥) (≤2)'), 104) +
        labeledArrow(scope, 428, 480, 114, 44, '⊔ₙ') +
        stateBox(568, 114, 162, 72, 'positive', 10) +
        textAt(568, 100, 'lfp(F) = ⊔ₙ Fⁿ(⊥)', 'code key good small') +
        textAt(568, 126, 'F(lfp F) = lfp F', 'code good small') +
        textAt(340, 182, t(en, '모든 고정점 p (F p = p) 에 대해 Fⁿ(⊥) ⊑ p 이므로 lfp(F) ⊑ p  ·  whileAdequate: 표시 결과 ⇔ 종료 실행', 'Every fixpoint p bounds all Fⁿ(⊥), so lfp(F) ⊑ p  ·  whileAdequate: denotation ⇔ terminating run'), 'small')
    ),

  'm7-1-hoare-vcg': (scope, en) => {
    const svg = diagram(
      scope,
      228,
      t(en, 'Hoare 루프 불변식의 3대 검증 의무(진입·보존·탈출)와 종료 변량 V', 'Hoare loop invariant three obligations (entry, preservation, exit) plus termination variant V'),
      t(en, '사전조건 P에서 불변식 I로 진입하고, 조건 b가 참일 때 본문 c가 I를 보존하면서 자연수 변량 V를 엄격히 감소시키며, ¬b로 탈출 시 Q를 함의한다.',
        'Precondition P implies invariant I on entry; while guard b holds, body c preserves I and strictly decreases variant V; on exit I ∧ ¬b implies Q.'),
      panelCard(16, 14, 648, 198, 1, t(en, 'while b do c 의 검증 조건 분해 (부분 정확성 + 변량 V 종료)', 'Verification Conditions for while b do c (Invariant I + Variant V)')) +
        badgePill(86, 114, 108, t(en, '사전조건 P', 'Precond P'), 'soft', 'code') +
        labeledArrow(scope, 144, 214, 114, 56, t(en, '① 진입', '① Entry')) +
        stateBox(322, 114, 196, 82, 'positive', 10) +
        textAt(322, 96, t(en, '루프 불변식 I', 'Loop Invariant I'), 'key good') +
        textAt(322, 120, '② {I ∧ b ∧ V=v₀} c {I ∧ V<v₀}', 'code good small') +
        textAt(322, 142, t(en, '(보존 + 변량 엄격 감소)', '(Preservation + Variant drop)'), 'small') +
        labeledArrow(scope, 426, 500, 114, 64, t(en, '③ 탈출 ¬b', '③ Exit ¬b')) +
        verdict(578, 114, 140, true, 'I ∧ ¬b ⇒ Q')
    );
    const trace = traceChoices(
      `${scope}-vcg`,
      t(en, '최약 사전조건(wp) 역방향 계산 추적', 'Trace backward weakest-precondition (wp) calculation'),
      [
        [t(en, '대입 (Assign)', 'Assignment'), t(en, 'wp(x := e, Q) = Q[x := e]  (예: x := x + 1 뒤 x ≥ 4 이려면 실행 전 x + 1 ≥ 4 ⇔ x ≥ 3)', 'wp(x := e, Q) = Q[x := e]  (e.g. for x ≥ 4 after x := x + 1, require x + 1 ≥ 4 ⇔ x ≥ 3 before)')],
        [t(en, '순차 합성 (Seq)', 'Sequencing'), t(en, 'wp(c₁ ; c₂, Q) = wp(c₁, wp(c₂, Q))  (뒤 명령의 사전조건을 앞 명령의 사후조건으로 역전파)', 'wp(c₁ ; c₂, Q) = wp(c₁, wp(c₂, Q))  (propagate c₂ precondition backward as c₁ postcondition)')],
        [t(en, '반복문 (Loop Soundness)', 'Loop Soundness'), t(en, 'P ⇒ I (진입), {I ∧ b} c {I} (보존), I ∧ ¬b ⇒ Q (탈출) 세 논리식으로 프로그램 실행 없이 검증 완료', 'P ⇒ I (entry), {I ∧ b} c {I} (preservation), and I ∧ ¬b ⇒ Q (exit) verify loops statically')],
      ]
    );
    return svg + trace;
  },

  'm7-2-separation-frame': (scope, en) =>
    diagram(
      scope,
      228,
      t(en, '분리 논리의 서로소 힙 분할(h₁ ⊎ h₂)과 프레임 규칙 vs 별칭(aliasing) 파괴', 'Disjoint heap split (h₁ ⊎ h₂) and the Frame Rule vs aliasing corruption in Separation Logic'),
      t(en, '(x ↦ v) ∗ (y ↦ w) 는 x ≠ y 를 보장해 x 갱신이 y 영역(프레임 R)을 보존하지만, 일반 논리곱 ∧ 는 x = y 별칭을 허용해 프레임이 깨진다.',
        '(x ↦ v) ∗ (y ↦ w) forces disjoint domains (x ≠ y) so mutating x preserves frame R; ordinary ∧ allows x = y aliasing, breaking R.'),
      panelCard(16, 14, 316, 198, 1, t(en, '분리 곱 P ∗ R : 서로소 힙 h₁ ⊎ h₂', 'Separating ∗ : Disjoint h₁ ⊎ h₂')) +
        stateBox(108, 102, 128, 62, 'change', 8) +
        textAt(108, 92, 'h₁ : x ↦ 10 → 99', 'code good small') +
        textAt(108, 114, t(en, '국소 발자국 (갱신)', 'Local footprint'), 'small') +
        stateBox(242, 102, 120, 62, 'positive', 8) +
        textAt(242, 92, 'h₂ : y ↦ 7', 'code good small') +
        textAt(242, 114, t(en, '프레임 R (불변!)', 'Frame R (intact!)'), 'small') +
        verdict(174, 176, 272, true, 'noAlias: dom(h₁) ∩ dom(h₂) = ∅ ⇒ x ≠ y') +
        panelCard(348, 14, 316, 198, 2, t(en, '일반 논리곱 (x ↦ 10) ∧ (y ↦ 10)', 'Ordinary ∧ : Aliasing x = y allowed'), true) +
        stateBox(506, 102, 224, 62, 'negative', 8) +
        textAt(506, 92, 'x = y = ℓ  ⇒  [ℓ := 99]', 'code bad') +
        textAt(506, 116, t(en, 'y가 가리키던 값도 99로 덮어써짐!', 'Mutating *x silently overwrites *y!'), 'small') +
        verdict(506, 176, 268, false, t(en, '일반 ∧ 에서는 Frame 규칙 불성립', 'Frame rule unsound for ordinary ∧'))
    ),

  'm8-1-substructural-ownership': (scope, en) =>
    diagram(
      scope,
      228,
      t(en, '부분구조 타입의 문맥 소비(Γ ⊢ e : A ⊣ Δ)와 쌍대 세션 타입 프로토콜', 'Algorithmic linear context threading (Γ ⊢ e : A ⊣ Δ) and dual session protocol'),
      t(en, '선형 자원은 약화(버리기)와 축약(복사)이 금지되어 왼쪽 부분식에서 소비하고 남은 문맥 Δ를 오른쪽 부분식에 정확히 전달한다.',
        'Linear resources forbid weakening and contraction: expression e₁ consumes Γ down to residual Δ₁, which feeds into e₂ leaving Δ₂.'),
      panelCard(16, 14, 344, 198, 1, t(en, '선형 문맥 전달 (takeSound / inferSound)', 'Linear Context Threading')) +
        badgePill(84, 112, 92, t(en, '입력 Γ', 'Input Γ'), 'soft', 'code') +
        labeledArrow(scope, 134, 168, 112, 34, 'e₁') +
        stateChip(208, 112, 72, t(en, '잔여 Δ₁', 'Rem Δ₁')) +
        labeledArrow(scope, 248, 282, 112, 34, 'e₂') +
        verdict(318, 112, 68, true, 'Δ₂ = ∅') +
        textAt(188, 174, t(en, '버리기(약화 ✗) · 두 번 쓰기(축약 ✗) 모두 차단', 'Forbids both dropping (no weaken) & double-use (no contract)'), 'small') +
        panelCard(376, 14, 288, 198, 2, t(en, '쌍대 세션 타입 S ⋈ dual(S)', 'Dual Session Types S ⋈ dual(S)')) +
        badgePill(450, 96, 108, '!Nat . ?Bool . end', 'positive', 'code good small') +
        curvedArrow(scope, 'M508 88 H534') +
        curvedArrow(scope, 'M534 106 H508') +
        badgePill(592, 96, 108, '?Nat . !Bool . end', 'change', 'code good small') +
        verdict(520, 174, 244, true, t(en, '송신(!)↔수신(?) 쌍대 일치 ⇒ 교착 없음', 'Send(!) ↔ Recv(?) dual ⇒ deadlock-free'))
    ),

  'tb-1-kripke-step-index': (scope, en) => {
    const svg = diagram(
      scope,
      230,
      t(en, 'Kripke 세계 확장(w ⊑ w′)과 관찰 단계 감소(k → k−1)의 2차원 논리적 관계', '2D Kripke world extension (w ⊑ w′) × step-index budget (k → k−1) logical relation'),
      t(en, '힙 할당으로 커지는 세계 w ⊑ w′ 에 대해서는 단조성을 유지하고, 재귀 펼침·틱 한 걸음에서는 관찰 예산 j < k 를 줄여 순환 정의를 깬다.',
        'Heap growth moves right along monotone future worlds w ⊑ w′, while unfolding/ticking steps down from k to k−1 to break circularity.'),
      panelCard(16, 14, 648, 200, 1, t(en, '2차원 인덱싱: 세계 확장 (가로 w ⊑ w′) × 관찰 예산 하향 닫힘 (세로 j ≤ k)', '2D Indexing: Future Worlds (w ⊑ w′) × Downward-Closed Step Budget (j ≤ k)')) +
        stateBox(164, 90, 184, 48, 'soft', 8) +
        textAt(164, 82, '(k, w) : Approx k t₁ t₂', 'code small') +
        textAt(164, 102, t(en, '현재 예산 k · 현재 힙 세계 w', 'Budget k · Current world w'), 'small') +
        labeledArrow(scope, 264, 396, 90, 114, t(en, '힙 확장 w ⊑ w′', 'World ext w ⊑ w′')) +
        stateBox(506, 90, 188, 48, 'positive', 8) +
        textAt(506, 90, t(en, '(k, w′) : 미래 세계 단조 보존', '(k, w′) : monotone in future w′'), 'code good small') +
        curvedArrow(scope, 'M506 118 V150') +
        stateChip(506, 174, 248, t(en, '▷ (tickBoth / down): (k−1, w′) 귀납 호출!', '▷ (tickBoth / down): induct at (k−1, w′)!')) +
        textAt(184, 174, t(en, 'allIndices: (∀k, Approx k) ⇒ 완전 문맥 동치', 'allIndices: (∀k, Approx k) ⇒ full equivalence'), 'code good small')
    );
    const trace = traceChoices(
      `${scope}-stepidx`,
      t(en, '순환 역설이 풀리는 이유 추적', 'Trace how step-indexing resolves circularity'),
      [
        [t(en, '1. 순환 역설', '1. Circularity trap'), t(en, '재귀 타입 μX. X→X 나 고차 참조 Ref(Unit→Unit) 은 타입 크기가 줄지 않아 M4-2의 타입 크기 귀납이 불가능', 'Recursive μX. X→X and higher-order Ref(Unit→Unit) do not shrink in type size, blocking M4-2 induction')],
        [t(en, '2. 예산 하향 닫힘 (down)', '2. Downward closure (down)'), t(en, 'Approx k 가 성립하면 모든 j ≤ k 에 대해서도 Approx j 성립 (더 적은 걸음 동안은 당연히 구별 불가)', 'Approx k implies Approx j for all j ≤ k (indistinguishable for k steps ⇒ indistinguishable for j ≤ k)')],
        [t(en, '3. 한 걸음 소비 (Later ▷)', '3. Consume one step (▷)'), t(en, '재귀를 한 번 펼치거나 참조를 읽을 때 1걸음을 소비하므로 k−1 에서의 관계만 참조 ⇒ 자연수 k 에 대한 정초 귀납 완성!', 'Unfolding recursion or dereferencing consumes 1 step, consulting only k−1 and restoring well-founded induction on k!')],
      ]
    );
    return svg + trace;
  },

  'tb-2-denotational-adequacy': (scope, en) =>
    diagram(
      scope,
      224,
      t(en, '효과 있는 언어의 건전성·계산적 적합성(Adequacy)·완전 추상화 비교', 'Soundness, Computational Adequacy, and the Full Abstraction gap for effectful programs'),
      t(en, '실행 유도가 의미를 보존하는 건전성(⇒)과 의미값이 실제 종료 실행을 보장하는 적합성(⇐)이 합쳐져 문맥 동치의 충분조건을 이룬다.',
        'Soundness preserves meaning along evaluation; adequacy recovers operational termination from denotation, implying contextual equivalence.'),
      panelCard(16, 14, 648, 194, 1, t(en, '운영 의미론(Eval e o) ⇔ 표시 의미론(denote e = o) 적합성 삼각형', 'Operational (Eval e o) ⇔ Denotational (denote e = o) Adequacy Bridge')) +
        stateBox(136, 108, 192, 68, 'soft', 10) +
        textAt(136, 98, 'Eval e obs', 'code key') +
        textAt(136, 122, t(en, '운영 실행 관찰', 'Operational run'), 'small') +
        curvedArrow(scope, 'M238 94 H386') +
        badgePill(312, 76, 128, t(en, 'sound (유도 귀납)', 'sound (deriv. ind.)'), 'soft', 'code small') +
        curvedArrow(scope, 'M386 124 H238') +
        badgePill(312, 146, 138, t(en, 'complete (논리 관계)', 'complete (log. rel.)'), 'change', 'code good small') +
        stateBox(486, 108, 180, 68, 'positive', 10) +
        textAt(486, 98, 'denote e = obs', 'code key good') +
        textAt(486, 122, t(en, '합성적 의미 ⟦e⟧', 'Compositional ⟦e⟧'), 'small') +
        textAt(340, 188, t(en, 'adequate + compositional: ⟦e₁⟧ = ⟦e₂⟧ ⇒ ∀C, ⟦C[e₁]⟧ = ⟦C[e₂]⟧ ⇒ 문맥 동치 (역방향은 완전 추상화)', 'adequate + compositional: ⟦e₁⟧ = ⟦e₂⟧ ⇒ ∀C, C[e₁] ≃ C[e₂] (converse is full abstraction)'), 'small')
    ),

  'tb-3-forward-simulation': (scope, en) =>
    diagram(
      scope,
      230,
      t(en, '정체(stuttering) 감소 척도를 포함한 전방 시뮬레이션 사각형', 'Forward simulation diagram with multi-step matching and stuttering measure rank'),
      t(en, '소스 한 걸음 s → s′ 에 대해 타깃이 1걸음 이상 t →⁺ t′ 로 따라가거나, 0걸음(t=t′)일 때 정초 척도 rank(s′) < rank(s) 가 감소해 무한 정체를 막는다.',
        'Each source step s → s′ is matched either by t →⁺ t′ in target or by 0 target steps with rank(s′) < rank(s), preventing silent divergence.'),
      panelCard(16, 14, 648, 200, 1, t(en, '전방 시뮬레이션 (forward / forwardRun) & 정체 방지 척도 rankDrops', 'Forward Simulation Square & Anti-Stuttering Measure rankDrops')) +
        stateBox(146, 84, 144, 42, 'soft', 8) +
        textAt(146, 84, 'Source  s', 'code key') +
        labeledArrow(scope, 224, 434, 84, 124, 'SrcStep s s′') +
        stateBox(518, 84, 144, 42, 'soft', 8) +
        textAt(518, 84, 'Source  s′', 'code key') +
        edge('M146 110 V156', 'divider') +
        textAt(96, 134, 'Match s t', 'code small') +
        edge('M518 110 V156', 'divider') +
        textAt(584, 134, 'Match s′ t′', 'code good small') +
        stateBox(146, 178, 144, 42, 'positive', 8) +
        textAt(146, 178, 'Target  t', 'code good') +
        curvedArrow(scope, 'M224 178 H438') +
        badgePill(332, 178, 198, 't →⁺ t′  ∨  (t=t′ ∧ rank↓)', 'change', 'code good small') +
        stateBox(518, 178, 144, 42, 'positive', 8) +
        textAt(518, 178, 'Target  t′', 'code good')
    ),

  'tb-4-itree-interaction': (scope, en) =>
    diagram(
      scope,
      226,
      t(en, '상호작용 트리(ITree)의 3생성자(Ret·Tau·Vis)와 약한 동치(tau 압축)', 'Interaction Trees (Ret, Tau, Vis) and weak equivalence up to finite Tau steps'),
      t(en, '순수 반환 Ret, 내부 한 걸음 Tau, 외부 환경 질의-응답 분기 Vis e k 로 열린 시스템을 공귀납 트리로 표현하며 유한 Tau는 약한 동치에서 압축된다.',
        'Coinductive ITrees model open systems via Ret v, silent Tau t, and environment query Vis e k; weak bisimulation erases finite Tau prefixes.'),
      panelCard(16, 14, 344, 196, 1, t(en, 'ITree E R 의 세 가지 관측 노드', 'Three Observable Nodes of ITree E R')) +
        opNode(188, 76, 'Vis e k', 96) +
        edge('M156 90 L98 134') +
        edge('M220 90 L278 134') +
        badgePill(96, 148, 120, t(en, '응답 a₁ ↦ Ret v', 'Reply a₁ ↦ Ret v'), 'positive', 'code good small') +
        badgePill(274, 148, 132, t(en, '응답 a₂ ↦ Tau (k a₂)', 'Reply a₂ ↦ Tau (k a₂)'), 'soft', 'code small') +
        textAt(188, 188, t(en, '외부 효과를 해석기(handler)로 나중에 주입', 'Effects interpreted compositionally by handlers'), 'small') +
        panelCard(376, 14, 288, 196, 2, t(en, '유한 Tau 압축 vs 무한 spin 발산', 'Finite Tau erasure vs infinite spin')) +
        stateChip(520, 84, 238, 'Tau (Tau (Ret 42))  ≈_eutt  Ret 42') +
        badgePill(520, 136, 238, 'spin = Tau spin  ≉_eutt  Ret 42', 'negative', 'code bad small') +
        textAt(520, 182, t(en, 'spinDepth: 유한 접두사 관찰만으론 정지 보장 불가', 'spinDepth: finite prefix alone cannot prove halting'), 'small')
    ),

  'tb-5-verified-vs-tv': (scope, en) =>
    diagram(
      scope,
      226,
      t(en, '검증된 컴파일러(∀프로그램 증명) vs 번역 검증기(개별 입출력 쌍 사후 검사)', 'Verified Compiler (∀p theorem) vs Translation Validator (per-run checker soundness)'),
      t(en, '검증된 컴파일러는 컴파일러 함수 자체에 대해 한 번 증명하고, 번역 검증기는 비신뢰 최적화기의 출력 쌍을 기호 실행 검사기가 통과시킬 때만 동치를 보증한다.',
        'A verified compiler proves correctness once for all inputs; translation validation checks each compiled pair and guarantees soundness upon true.'),
      panelCard(16, 14, 316, 196, 1, t(en, '검증된 컴파일러 (Verified Compiler)', 'Verified Compiler (CompCert style)')) +
        badgePill(174, 82, 246, t(en, '신뢰 대상(TCB): 명세 + Lean 커널', 'TCB: Specification + Lean Kernel'), 'positive', 'code good small') +
        stateBox(174, 134, 266, 44, 'soft', 8) +
        textAt(174, 134, '∀e, Sem(compile e) = Sem(e)', 'code key') +
        textAt(174, 184, t(en, '컴파일러 패스를 고칠 때마다 증명도 함께 갱신', 'Proof updated whenever compiler pass changes'), 'small') +
        panelCard(348, 14, 316, 196, 2, t(en, '번역 검증 (Translation Validation)', 'Translation Validation (Alive2 style)')) +
        badgePill(506, 82, 256, t(en, '비신뢰 최적화기 + 검증된 검사기 check', 'Untrusted optimizer + verified checker'), 'change', 'code good small') +
        stateBox(506, 134, 272, 44, 'soft', 8) +
        textAt(506, 134, 'checked e c = true ⇒ Sem(c) = Sem(e)', 'code key small') +
        textAt(506, 184, t(en, 'false는 반례 또는 검사기 불완전성(보수적 거절)', 'false means bug or conservative validator refusal'), 'small')
    ),

  'tb-6-stack-compiler': (scope, en) => {
    const svg = diagram(
      scope,
      228,
      t(en, '스택 기계 컴파일러의 계속 코드·하단 스택 보존 불변식 (compileSuffix)', 'Stack compiler continuation & bottom-stack preservation invariant (compileSuffix)'),
      t(en, 'compile(l - r) ++ k 를 초기 스택 s 에서 실행하면 왼쪽 결과 eval(l)::s 와 오른쪽 결과 eval(r)::eval(l)::s 를 거쳐 sub 후 eval(l-r)::s 에서 k 를 이어 실행한다.',
        'Running compile(l - r) ++ k on stack s pushes eval(l), then eval(r), executes sub to leave (eval(l)-eval(r))::s, and continues with tail k.'),
      panelCard(16, 14, 648, 198, 1, t(en, 'compile(l − r) ++ k = compile(l) ++ (compile(r) ++ ([sub] ++ k)) 의 스택 변화', 'Stack Evolution for compile(l − r) ++ k across Both Induction Hypotheses')) +
        stateBox(92, 118, 114, 68, 'soft', 8) +
        textAt(92, 104, t(en, '초기 스택', 'Initial'), 'small') +
        textAt(92, 128, 's', 'code key') +
        labeledArrow(scope, 154, 206, 118, 52, 'IH(l)') +
        stateBox(274, 118, 128, 68, 'soft', 8) +
        textAt(274, 104, t(en, '왼쪽 완료', 'After l'), 'small') +
        textAt(274, 128, '⟦l⟧ :: s', 'code key') +
        labeledArrow(scope, 342, 394, 118, 52, 'IH(r)') +
        stateBox(468, 118, 140, 68, 'change', 8) +
        textAt(468, 104, t(en, 'sub 직전 (역순 주의!)', 'Before sub'), 'small') +
        textAt(468, 128, '⟦r⟧ :: ⟦l⟧ :: s', 'code good') +
        labeledArrow(scope, 542, 574, 118, 36, 'sub') +
        stateBox(618, 118, 80, 68, 'positive', 8) +
        textAt(618, 104, 'run k', 'small') +
        textAt(618, 128, '(⟦l⟧−⟦r⟧)::s', 'code good small') +
        textAt(340, 186, 'compileSuffix: run ρ (compile e ++ k) s = run ρ k (eval ρ e :: s)   (k = [] ⇒ compilerCorrect)', 'code good small')
    );
    const trace = traceChoices(
      `${scope}-stack`,
      t(en, '손계산 추적: e = x₀ − (6 − 2), ρ(0)=10, 초기 스택 s = [99, 78]', 'Hand trace: e = x₀ − (6 − 2), ρ(0)=10, initial stack s = [99, 78]'),
      [
        ['1. load 0', t(en, 'code: [push 6, push 2, sub, sub]  |  stack: [10, 99, 78]  (기존 하단 [99, 78] 보존)', 'code: [push 6, push 2, sub, sub]  |  stack: [10, 99, 78]  (bottom [99, 78] preserved)')],
        ['2. push 6; push 2', t(en, 'code: [sub, sub]                  |  stack: [2, 6, 10, 99, 78]  (최대 깊이 = 초기 + 3)', 'code: [sub, sub]                  |  stack: [2, 6, 10, 99, 78]  (peak depth = base + 3)')],
        [t(en, '3. 안쪽 sub', '3. Inner sub'), 'code: [sub]                       |  stack: [4, 10, 99, 78]     (6 - 2 = 4)'],
        [t(en, '4. 바깥 sub (완료)', '4. Outer sub (done)'), 'code: []                          |  stack: [6, 99, 78]         (10 - 4 = 6 = eval ρ e)'],
        [t(en, '5. 상수 접기 최적화', '5. Constant folding'), t(en, 'compileFolded e = [load 0, push 4, sub] ⇒ 단 3단계 만에 동일한 [6, 99, 78] 도달 (optimizedCorrect)', 'compileFolded e = [load 0, push 4, sub] ⇒ reaches identical [6, 99, 78] in 3 steps (optimizedCorrect)')],
      ]
    );
    return svg + trace;
  },
};

export function renderRegisteredDiagram(
  id: string,
  scope: string,
  english: boolean,
  captionHtml: string
): string {
  const renderer = DIAGRAM_REGISTRY[id];
  if (!renderer) {
    throw new Error(`Unknown diagram ID in :::diagram directive: ${id}`);
  }
  const inner = renderer(scope, english);
  const caption = captionHtml.trim() ? `<figcaption>${captionHtml.trim()}</figcaption>` : '';
  return `<figure class="pl-figure syntax-figure" id="fig-${scope}">${inner}${caption}</figure>\n`;
}
