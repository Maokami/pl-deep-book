# 검증된 컴파일과 번역 검증

<!-- vnext-upgrade:top-start -->

:::chapter-guide
*이 장에서.* Part III · TB 심화 연구 트랙 (5/6장). 패스별 의미 보존(CompCert)과 사후 번역 검증(Alive2)의 명세·신뢰 경계를 비교하고, 상수 접기 정규화(`normalize`)와 기호 스택 실행(`symbolic`)을 이용해 승인된 모든 후보 코드가 임의 환경에서 정확함을 보장하는 검증기 건전성(`checked`)을 증명한다.

*선수 지식.* [TB-3 합성적 의미론과 시뮬레이션](tb-3.md)의 산술식·스택 명령 모델과 [M7-1 Hoare 논리와 검증 조건 생성](m7-1.md)의 건전성·완전성 비대칭 구분을 사용한다.

*이어지는 내용.* 이 장의 실행 함수 `run`, 정규화 `normalize`, 검증기 `validate`를 [TB-6 연구 프로젝트: 작은 검증 컴파일러](tb-6.md)에서 임의 초기 스택·계속 코드 명세 및 최적화 컴파일러와 하나로 결합한다.
:::

**Lean 4** · [`PLDeep.TB5`](../lean/PLDeep/TB5.html) ([`.lean`](../lean/PLDeep/TB5.lean) · 선언 11개 · `sorry` 0) · [연습 답안](../lean/PLDeep/Solutions/TB5.html) · [별책 추가 연습](../workbook/tb-5.md)

:::key-terms
| 용어 | 기호 | 핵심 의미 | Lean 4 형식화 |
| --- | --- | --- | --- |
| 번역 검증 (translation validation) | $\mathsf{validate}(e, c) = \mathsf{true} \Rightarrow \forall \rho,\; \mathsf{run}_\rho(c,[]) = [\mathsf{eval}_\rho(e)]$ | 후보 생성기는 신뢰 범위 밖으로 두고, 사후 검사기의 승인만으로 의미 보존을 획득 | `validate`, `checked` |
| 의미 정제 (semantic refinement) | $\forall i,\; P(i) \Rightarrow B(c, i) \subseteq B(e, i)$ | 소스가 정의된 입력에서 타깃이 새 실패나 허용되지 않은 행동을 도입하지 않는 포함 관계 | Alive2 UB / `poison` 정제 방향 |
| 상수 접기 정규화 (constant folding) | $\mathsf{eval}_\rho(\mathsf{normalize}(e)) = \mathsf{eval}_\rho(e)$ | 두 리터럴의 차 $\mathsf{lit}(a)-\mathsf{lit}(b)$를 컴파일 시점 리터럴 $\mathsf{lit}(a-b)$로 축약 | `foldSub`, `foldSound`, `normalizeSound` |
| 기호 스택 실행 (symbolic execution) | $\mathsf{run}_\rho(c, \mathsf{map}\,\mathsf{eval}_\rho\,s) = \mathsf{map}^?(\mathsf{map}\,\mathsf{eval}_\rho)(\mathsf{symbolic}(c,s))$ | 구체 값 대신 식을 스택에 쌓아 한 번의 실행으로 모든 환경 $\rho$의 결과를 대표 | `symbolic`, `symbolicSound` |
:::

<!-- vnext-upgrade:top-end -->

## 이 장에서 할 일

같은 최적화 패스의 모든 변환을 정리로 증명하는 방법도 있고, 패스가 내놓은 각 결과가 소스와 맞는지 검사하는 방법도 있다. 이번 장에서는 CompCert의 패스별 의미 보존과 Alive2의 번역 검증(translation validation)을 비교한 다음, [TB-3의 식과 스택 기계](tb-3.md)에 대해 작은 검증기를 작성한다. 10시간 중 2시간은 정확성 명세와 신뢰 경계, 2시간은 검증기의 손계산, 2시간은 의미 정제와 검증 한계, 3시간은 Lean과 연습, 1시간은 승인과 거부의 의미를 정리하는 데 쓴다.

## 원리

<!-- vnext-upgrade:principles-top-start -->

**작은 예로 먼저 보기.** 소스 $e = 8 - 3$의 정규형은 $\mathsf{lit}(5)$다. 상수 접기 후보 `[push 5]`는 기호 스택 `[lit 5]`를 내어 `acceptsFolded`로 승인되고, 피연산자 순서를 뒤집은 버그 후보 `[push 3, push 8, sub]`는 기호 스택 `[8, 3]`에서 $3 - 8 = 0$을 접어 `[lit 0]`이 되므로 `rejectsReversed`로 즉시 거부된다. 반면 $(x - 1) - 1$에 대한 후보 `load x; push 2; sub`는 모든 자연수에서 값이 같지만 구조 정규형이 $(x-1)-1 \neq x-2$라 보수적으로 거부된다(건전하지만 불완전).

:::annotated-formula 기호 실행 가환성과 번역 검증기 건전성 (`symbolicSound`, `checked`)
$$
\frac{\overbrace{\mathsf{symbolic}(c, []) = \mathsf{some}\,[\mathsf{normalize}(e)]}^{\mathsf{validate}(e,c) = \mathsf{true}} \quad \overbrace{\mathsf{run}_\rho(c, \mathsf{val}_\rho(s)) = \mathsf{map}^?\,\mathsf{val}_\rho\,(\mathsf{symbolic}(c,s))}^{\text{기호-구체 가환 (\texttt{symbolicSound})}}}{\forall \rho,\; \mathsf{run}_\rho(c, []) = \mathsf{some}\,[\mathsf{eval}_\rho(e)]}
$$
1. **기호 스택 일반화 (`symbolicSound`)**: 명령을 하나 실행할 때마다 스택이 변하므로 임의의 기호 스택 $s$에 대해 `induction cs generalizing s`로 구체화 사상 $\mathsf{val}_\rho = \mathsf{List.map}(\mathsf{eval}_\rho)$와의 가환성을 먼저 세운다.
2. **언더플로 동시 포착 (`sub` 길이 분기)**: 기호 스택 길이가 $0$ 또는 $1$이면 구체화된 스택 길이도 $0$ 또는 $1$이어서 양변이 모두 `none`이 되고, $r :: l :: s'$이면 `foldSound`로 새 꼭대기 값을 맞춘다.
3. **검사 성공에서 전칭 정리로 (`checked`)**: `of_decide_eq_true`로 불리언 승인을 등식 `symbolic cs [] = some [normalize e]`로 바꾼 뒤, $s = []$에서의 `symbolicSound`와 `normalizeSound`를 결합해 모든 환경 $\rho$에 대한 실행 등식을 얻는다.
:::

:::diagram tb-5-verified-vs-tv
컴파일러 함수 자체를 모든 입력 프로그램에 대해 한 번 증명하는 검증된 컴파일(CompCert)과, 비신뢰 최적화기가 낸 개별 `(소스, 후보 코드)` 쌍을 기호 실행 검사기 `validate e cs = true`가 승인할 때만 채택하는 번역 검증(Alive2)의 신뢰 경계 대조.
:::

<!-- vnext-upgrade:principles-top-end -->

검증된 컴파일러(verified compiler)의 정리는 컴파일 함수와 대상 언어의 의미를 함께 양화한다. 예를 들어 $\mathsf{compile}(p)=\mathrm{ok}(q)$이고 소스 프로그램이 잘 정의되면, $q$의 관찰 가능한 행동은 소스 의미가 허용한다고 말할 수 있다. 컴파일러가 지원하지 않는 입력에 대해 정상적으로 오류를 보고할 가능성도 고려하므로 성공을 전제로 쓰는 경우가 많다. 컴파일러가 일단 성공으로 표시한 코드에 대해 정리가 성립해야 한다. 특정 언어의 정의되지 않은 동작을 허용하는 의미에서는 동작 포함의 전제와 방향을 주의해서 읽는다. 소스가 정의된 입력에서 새 타깃 실패가 생기지 않도록 해야 하며, 실행이 비결정적이라면 타깃의 모든 행동에 대한 제약과 소스 각 행동을 구현할 수 있다는 방향이 다르다.

CompCert의 여러 언어는 각각 상태와 전이, 관찰을 갖고, 각 패스는 인접 두 언어 사이의 변환과 의미 보존 정리를 갖는다. 예를 들어 중간 표현에서 스택 프레임과 레지스터의 표현이 달라져도 시뮬레이션 관계가 변수 값과 메모리 상태 사이의 조건을 유지할 수 있다. 다음 패스에서 같은 종류의 상태를 다른 정책으로 구현해도 각 경로 정리의 시작과 종료 조건이 일치하면 이어 붙일 수 있다. 패스의 결론을 합성하려면 앞 패스의 출력이 뒤 패스 정리가 요구하는 전제를 만족해야 한다. 예를 들어 둘째 패스가 안전한 중간 프로그램만 받아들인다면, 첫째 패스의 결론이나 별도의 불변식으로 중간 프로그램의 안전성을 먼저 보인다. 같은 관찰에 대해 첫째 패스가 $B(q)\subseteq B(p)$, 둘째 패스가 $B(r)\subseteq B(q)$를 주면 두 포함을 이어 $B(r)\subseteq B(p)$를 얻는다. 결과의 신뢰 범위에는 증명 보조기의 커널, 소스와 타깃의 형식 의미, 검증 대상과 실제 실행 도구를 연결하는 부분의 가정이 들어간다. 실행 파일 전체에 어떤 단계까지 정리가 적용되는지 보려면 파싱, 전처리, 외부 함수, 어셈블러, 링크를 각각 어디서 다루는지 살펴야 한다.

번역 검증에서는 신뢰할 필요가 없는 생산자가 $p$의 후보 $q$를 내고, 검증기 $V$가 $V(p,q)=\mathsf{true}$일 때만 후보를 채택한다. 검증기 건전성은 성공한 후보의 의미 보존을 보장한다. 컴파일러가 어떤 알고리즘으로 후보를 만들었는지는 검증기 정리의 전제가 아니다. 검증기의 완전성까지 요구하면 모든 올바른 후보를 받아야 하지만, 실용적인 검증기는 시간이 초과되거나 증명할 방법을 찾지 못해 안전한 후보도 거부할 수 있다. 그때 올바른 다른 후보를 선택하거나, 정확성이 이미 증명된 느린 경로로 돌아가거나, 컴파일 실패를 보고하는 등 채택 정책을 별도로 둔다. 가능 후보 전체를 검증하는 이 정리는 테스트 몇 개를 실행해 우연히 같은 값이 나오는 것보다 강하다.

### Alive2의 정제 질문

Alive2는 LLVM IR에서 최적화 전과 후를 비교해 bounded translation validation을 수행한다. 선택한 한계에서 두 프로그램의 의미에 대해 반례가 존재하는지 SMT 질의로 만든다. 소스가 허용하는 결과의 집합과 타깃이 허용하는 결과가 있고, 타깃이 소스보다 더 많은 정의된 입력에서 실패하거나 허용되지 않은 결과를 도입했는지가 질문에 들어간다. LLVM의 정의되지 않은 동작(undefined behavior), `poison`과 `undef` 같은 값 규칙이 달라지면 소스와 타깃의 허용 행동도 달라진다. 그래서 단순히 몇 개 산술식을 표준 정수 등식으로 비교하는 것과 다른 모델이 필요하다. 반복을 유한 깊이까지 전개하면 그 깊이 안에서의 결과를 줄 수 있지만, 더 긴 실행 전체에 대한 증명으로 읽을 수 있는지는 한계와 가정을 확인해야 한다.

Alive2의 SMT 기반 방식과 이 장의 기호 검증기는 채택 판단을 낸다는 점에서 같은 질문을 다룬다. 예제는 분기가 없는 자연수 산술이라 경로와 반복의 깊이 한계를 설정할 필요가 없다. 대신 같은 의미를 가진 서로 다른 식을 일반적으로 증명하지 않고, 좁은 정규형에서 구조적으로 동일한 결과만 받아들인다. 예제 산술은 자연수의 절단 뺄셈이고, LLVM의 고정 폭 비트벡터나 비결정적 값 규칙을 포함하지 않는다. 스택 기계의 실패는 피연산자 부족으로 따로 모델링한다. Lean 정리가 보장하는 것은 합의한 자연수 모델에서 전체 환경에 관한 등식이다.

### 검증 결과와 프로그램 행동의 방향

행동 집합 $B(e,i)$가 주어지면, 소스 $e$와 타깃 $c$를 비교하는 하나의 조건은 입력 $i$마다 $B(c,i)\subseteq B(e,i)$가 성립한다는 것이다. 소스가 비결정적으로 0 또는 1을 반환하고 타깃이 1만 반환하는 예에서는 포함이 성립한다. 반대로 타깃에 2를 추가하면 2가 소스의 집합에 없으므로 실패한다. 양방향 등식이 필요한 관찰이라면 첫 예도 거부해야 한다. 정제 검증의 답을 읽을 때는 구현이 소스보다 선택이 적어도 좋은지, 그리고 실패와 발산이 행동 집합에 어떻게 들어가는지를 먼저 확인한다.

소스가 명세의 전제를 만족하는 입력에서만 보장을 요구하는 경우에는 $P(i)\Rightarrow B(c,i)\subseteq B(e,i)$를 쓴다. 도구가 반례를 찾는 쪽으로 이 식을 바꾸면 $P(i)$와 함께 타깃에는 있고 소스에는 없는 관찰을 찾아야 한다. 둘 다 만족하는 증인이 발견되면 그 입력에서 두 형식 의미론을 따라 확인할 수 있다. 의미 대상의 일부 실행만 펼쳤을 때 모델을 못 찾는다면, 그 부재는 실제로 탐색한 제약에 대한 결론이다. 이 장의 작은 검증기는 공통 환경의 모든 변수 해석을 정리의 입력으로 양화하고, 실행 코드가 유한 리스트라서 루프 깊이에 관한 제한을 쓰지 않는다.

검증기 건전성은 채택 단계의 전제도 요구한다. 생산자가 제출한 후보 $c$를 검사해 승인받았다면, 실행 단계에는 바로 그 후보와 같은 환경 및 관찰 경계가 전달되어야 한다. 후보를 받은 뒤 별도의 비검증 패스가 번역물을 바꾸면 이전 승인은 변경된 코드의 정리가 아니다. 증명으로부터 컴파일 파이프라인의 보장을 얻는 방법은 승인 직후의 후보를 고정해 실행하거나, 후속 번역의 의미 보존을 추가로 입증해 두 정리를 이어 쓰는 것이다. 예제의 `checked`가 함수 입력으로 받은 코드 자체에 대해 구체 실행 등식을 돌려준다는 점을 마지막에 확인하자.

### 기호 스택과 검증기 명세

환경 $\rho$를 구체 값으로 채우지 않고, 스택 위 값을 나타내는 소스 식을 보관한다. `push n`은 리터럴 식을 넣고, `load x`는 변수 식을 넣는다. `sub`는 오른쪽 식 $r$과 왼쪽 식 $l$을 꺼내 $l-r$을 넣는다. 두 항이 모두 리터럴이면 즉시 계산한 리터럴 하나를 넣는다. 이 연산을 $\mathsf{foldSub}$라고 한다. 그 의미가 $\mathsf{eval}_\rho(l)-\mathsf{eval}_\rho(r)$와 같음은 두 입력의 모양을 검사해 보인다. 둘 다 리터럴이면 실제 자연수 뺄셈이고, 그 외에는 원래 구문을 평가한 결과가 식의 정의와 같다. 소스 식에도 같은 규칙을 하위 식부터 적용한 $\mathsf{normalize}$를 정의한다. 식 구조의 귀납에서 각 하위 정규화의 의미 등식과 $\mathsf{foldSub}$ 등식을 차례로 사용한다.

기호 실행 $\mathsf{symbolic}$과 구체 실행 $\mathsf{run}_\rho$의 관계를 다음처럼 둔다. 빈 코드에서는 기호 스택 각 항을 평가하면 구체 스택이다. 코드가 첫 명령과 꼬리로 나뉘면, 첫 명령에서 기호로 바뀐 스택을 구체화하는 것과 구체 명령의 결과가 같다. 이 스택에 꼬리 코드의 귀납 가정을 적용한다. `push`와 `load`에서는 식의 평가 정의를 쓴다. `sub`에 스택 항목이 0개나 1개면 양쪽 실행은 실패한다. 두 개 이상이면 기호 뺄셈의 의미 등식으로 스택 위 구체 값이 맞고, 나머지 명령에 귀납 가정을 쓴다. 이 명세를 임의의 초깃값 스택에 대해 증명하면 호출마다 스택 길이가 달라지는 상황도 자연스럽게 귀납에서 처리된다.

검증기 $V(e,c)$는 빈 기호 스택에서 코드 $c$를 실행한 결과가 정확히 $[\mathsf{normalize}(e)]$인지 계산한다. 이 검사는 실패와 정상적인 빈 스택, 두 값 이상을 남긴 경우까지 구분한다. 등식이 성립한다면 임의의 $\rho$에서 기호 실행 결과를 구체화하여 $[\mathsf{eval}_\rho(\mathsf{normalize}(e))]$를 얻고, 정규화 건전성으로 원래 소스 값 $\mathsf{eval}_\rho(e)$를 복원한다. 올바른 후보라도 정규형이 다르면 거부될 수 있다. 반면 성공한 후보에 대해서는 한두 개 환경만 비교한 결과가 아니라 모든 환경에 대한 정리가 성립한다.

<!-- vnext-upgrade:principles-bottom-start -->

| 비교 축 | 검증된 컴파일러 (CompCert 패스 증명) | 번역 검증기 (Alive2 / `validate` 사후 검사) |
| --- | --- | --- |
| 증명 대상과 시점 | 컴파일러 패스 함수 `compile` 자체에 대해 오프라인에서 $\forall p$ 1회 증명 | 컴파일 실행 시마다 개별 쌍 `(e, cs)`를 검사하고 검사기 건전성 `checked`만 증명 |
| 신뢰 컴퓨팅 기반 (TCB) | 컴파일러 본체는 TCB에서 제외되나 패스가 바뀔 때마다 증명을 함께 수정해야 함 | 복잡한 휴리스틱 최적화기를 TCB 밖에 두고 작은 검증기 `validate`만 신뢰 |
| 완전성과 거부 처리 | 지원 언어 범위 안의 모든 입력에 대해 항상 검증된 타깃 코드를 생성 | 올바른 최적화(`x - 0 ↦ x` 등)도 정규형·SMT 한계 밖이면 보수적으로 거부 가능 |
| 컴파일 시간 비용 | 런타임 검증 오버헤드 없음 (증명은 컴파일러 빌드 시 완료) | 매 컴파일마다 기호 실행·SMT 정제 질의 비용 발생, 거부 시 폴백 경로 필요 |

<!-- vnext-upgrade:principles-bottom-end -->

## 작은 손계산과 유도

$e=8-3$의 정규형은 리터럴 5다. 후보 $[\mathsf{push}(5)]$는 빈 기호 스택을 $[\mathsf{lit}(5)]$로 만든다. 따라서 검사 결과는 참이다. 일반 컴파일 코드 $[\mathsf{push}(8),\mathsf{push}(3),\mathsf{sub}]$의 기호 스택은 $[8]$, $[3,8]$, $[5]$를 차례로 지나므로 같은 결과다. 순서를 $[\mathsf{push}(3),\mathsf{push}(8),\mathsf{sub}]$로 바꾸면 기호 스택이 $[8,3]$이어서 왼쪽 3에서 오른쪽 8을 뺀다. 자연수 절단으로 0이 되고 소스 정규형 5와 달라 실패한다.

변수 예로 $e=(x-2)-1$을 보자. 원래 코드의 기호 실행은 $[x]$, $[2,x]$, $[x-2]$, $[1,x-2]$, $[(x-2)-1]$이다. 이 결과는 정규화된 소스와 구조가 같아서 승인한다. 후보가 $x-3$의 코드라면 자연수 뺄셈은 두 식에 같은 값을 주지만, 이 검증기는 상수 리터럴 둘이 직접 만나야 계산한다. 따라서 왼쪽 결과는 $(x-2)-1$, 오른쪽 결과는 $x-3$으로 남아 거부한다. 두 코드가 다르게 실행된다는 구체 반례를 발견한 상황과, 선택한 모델의 규칙이 등식을 설명하지 못한 상황이 여기서 구분된다.

### 기호 실행의 귀납을 스택에서 확인하기

$\mathsf{val}_\rho(s)$를 기호 스택 $s$의 각 식에 $\mathsf{eval}_\rho$를 적용한 리스트라고 하자. $\mathsf{symbolic}(c,s)$의 결과는 실패 또는 기호 리스트이고, 실패는 그대로 두고 성공 리스트만 $\mathsf{val}_\rho$로 바꾼다. 핵심 등식은 그 결과가 $\mathsf{run}_\rho(c,\mathsf{val}_\rho(s))$와 같다는 것이다. 스택은 귀납 명제에서 임의로 둔 채 코드 $c$를 앞에서 한 명령씩 떼어 보자.

1. 코드가 비었으면 기호 쪽은 $s$ 그대로 성공하고, 그 리스트에 평가를 적용하면 $\mathsf{val}_\rho(s)$다. 구체 쪽도 처음 스택 그대로 성공한다.
2. 앞 명령이 리터럴을 푸시하면 기호 쪽의 새 스택은 $\mathsf{lit}(n)::s$다. 여기에 평가를 적용하면 $n::\mathsf{val}_\rho(s)$라서 구체 명령 직후의 스택과 같다. 이 새 기호 스택으로 나머지 코드의 귀납 가정을 쓴다. 변수 조회에서는 $\mathsf{var}(x)$의 평가가 정확히 $\rho(x)$여서 같은 순서를 따른다.
3. 앞 명령이 뺄셈이면 원래 기호 스택의 길이를 0, 1, 2 이상으로 나눈다. 평가를 리스트 각 항목에 적용해도 길이가 유지되므로, 두 짧은 경우 모두 기호 실행과 구체 실행이 실패한다. 두 항목이 있으면 $r::l::s'$에서 기호 새 꼭대기는 $\mathsf{foldSub}(l,r)$다. 이 식을 구체화한 값이 $\mathsf{eval}_\rho(l)-\mathsf{eval}_\rho(r)$라는 등식을 사용해 구체 명령의 새 꼭대기와 맞춘다. 아래 스택 $s'$는 양쪽에서 같은 순서로 유지된다. 이제 그 새 기호 스택과 꼬리 코드에 귀납 가정을 적용한다.

마지막으로 Boolean 검사 결과가 참이라는 가정을 구조 등식으로 읽는다. 빈 기호 스택은 구체화해도 빈 스택이고, 승인 등식의 오른쪽에 있는 성공 리스트는 정규화한 식 하나를 담는다. 핵심 등식에 이 결과를 대입하면 타깃 실행이 정규화된 식의 구체값 하나를 담아 성공함을 얻는다. 정규화 건전성으로 그 값에 원래 소스 평가 등식을 대입한다. 여기까지 환경 $\rho$에 특수한 가정이 없으므로 승인된 코드는 임의 환경에서 성립한다.

## 반례와 가정

검증기가 마지막 스택의 첫 값만 비교한다면, 후보 `push 42; push 5`를 소스 리터럴 5와 같다고 승인할 수 있다. 최종 스택 $[5,42]$에서 머리만 보면 5이지만, 스택 전체를 관찰하면 42가 남는다. 후속 코드가 추가 항목을 읽을 수도 있다. 이 장은 빈 초기 스택에서 한 값으로 끝나는 명세를 쓰므로 기호 결과와 길이까지 정확히 비교한다. 임의 초기 스택까지 포함하는 컴파일러 명세는 [TB-6](tb-6.md)에서 따로 증명한다.

구체 입력 하나로 검사할 때는 상수 5와 변수 $x$를 $\rho(x)=5$에서 같은 것으로 잘못 승인할 수 있다. 기호 스택의 변수는 실제 평가 직전까지 구체화하지 않으므로 비교 끝까지 두 후보가 다르게 남는다. 코드를 대상 기계에서 실행할 때는 정수 연산의 의미가 이 모듈과 같아야 한다. 예를 들어 고정 폭 정수에서 3에서 8을 뺀 뒤 모듈러 결과를 사용하면 0이 아니다. 해당 타깃으로 옮기려면 기호 단계가 실제 명령의 산술과 일치함을 새로 증명해야 한다.

출력 효과가 있는 번역기로 이 검증기를 확장한다면 반환값을 비교하는 기호 스택만으로는 부족하다. 기호 실행 상태에 출력 사건의 목록도 추가해, 각 출력에서 값 식을 정확히 그 순서로 저장해야 한다. 예를 들어 원 코드가 $[4,7]$을 출력하고 후보가 $[7,4]$를 출력하면 두 프로그램이 같은 숫자 0을 반환해도 나열된 트레이스가 다르다. 기호 실행 건전성의 명세에서 최종 스택과 기호 트레이스의 구체화를 동시에 비교하면 후보 검사의 조건에 두 관찰을 넣을 수 있다.

### 한계를 늘렸을 때만 드러나는 차이

리터럴 0을 반환하는 유한 프로그램과, 어떤 사건도 내지 않으면서 계속 자기 자신으로 돌아가는 프로그램을 비교하자. 정상 종료한 타깃에서만 결과값을 검사하는 약한 조건이라면, 두 번째 프로그램을 타깃으로 놓을 때 비교할 종료가 하나도 없어 조건이 참이 된다. 소스가 보장한 종료가 타깃에서도 필요하다면 발산을 행동으로 포함하거나, 별도의 진행·종료 정리를 요구해야 한다. 이 장의 작은 검증기는 실행이 명령 리스트로 구조 재귀하고, 성공 값도 정확히 하나를 요구하므로 이런 무한 루프를 표현할 수 없다. 루프가 있는 언어의 정리를 예제 정리와 같은 문장으로 바꾸면 이런 차이를 놓치게 된다.

유한 전개 한계를 보는 작은 예도 만들 수 있다. 소스가 세 번째 반복에서 0을 반환하고 타깃은 같은 지점에서 1을 반환하며, 그 전에는 두 실행 모두 관찰 가능한 사건을 내지 않는다고 하자. 두 번 반복까지만 실행하는 비교에서는 서로 다른 반환값이 아직 등장하지 않는다. 한계를 세 번으로 늘리면 $0$과 $1$이 정상 결과로 각각 나타나, 타깃 결과가 소스에 허용되지 않음을 확인할 수 있다. 어느 도구가 어떤 한계를 적용했는지 확인할 때는 외부 관찰이 나타나는 위치와 그 전에 어떤 전이까지 열거했는지를 함께 살핀다.

<!-- vnext-upgrade:scope-start -->

| 제거한 전제 | 증명에서 깨지는 지점 | 구체적 반례 |
| --- | --- | --- |
| 최종 스택 전체 대신 **맨 위 원소(`head?`) 하나만 비교** | `[normalize e]` 단일 원소 리스트 등식이 깨져 잉여 스택 오염 허용 | `push 42; push 5`가 리터럴 $5$의 올바른 번역으로 잘못 승인되어 스택 바닥에 $42$가 남음 |
| 기호 실행 대신 **단일 구체 환경 $\rho_0$ 테스트**로 대체 | 미해석 변수 $\mathsf{var}(x)$가 상수와 우연히 일치해 $\forall \rho$ 일반화 실패 | $\rho_0(x)=5$ 하나만 검사하면 변수 코드 `load x`를 상수 $5$의 번역으로 잘못 승인 |
| 승인 직후 타깃에 **비검증 후속 패스(모듈러 폭 변환 등)** 적용 | `checked`가 보증한 자연수 절단 산술과 실제 기계 실행 의미의 연결 단절 | $3-8$이 검증기에서는 $0$으로 통과하지만 8비트 모듈러 타깃에서는 $251$로 실행되어 불일치 |

<!-- vnext-upgrade:scope-end -->

## Lean 검증

<!-- vnext-upgrade:lean-start -->

**증명 전략.** 번역 검증기 건전성(`checked`)은 후보 코드 `cs`가 어떻게 생성되었는지 전혀 모르므로 식 귀납이 아니라 **명령 리스트 귀납(`symbolicSound`)**으로 풀어야 한다. 이때 빈 스택 `[]`만 놓고 귀납하면 첫 명령 직후 스택이 비지 않게 되어 귀납 가설이 막히므로, 임의 기호 스택 `s : List Expr`로 문장을 강화하고 `induction cs generalizing s`를 사용한다. `sub` 분기에서는 기호 스택을 `nil`, `cons r nil`, `cons r (cons l s)` 세 모양으로 나누면 짧은 두 경우는 `rfl`(`none = none`)로 닫히고, 길이가 $2$ 이상인 경우만 `foldSound`와 `ih (foldSub l r :: s)`로 연결된다.

**검증된 선언 (`PLDeep.TB5`)** · [`run`](../lean/PLDeep/TB5.lean#run) · [`foldSub`](../lean/PLDeep/TB5.lean#foldSub) · [`foldSound`](../lean/PLDeep/TB5.lean#foldSound) · [`normalize`](../lean/PLDeep/TB5.lean#normalize) · [`normalizeSound`](../lean/PLDeep/TB5.lean#normalizeSound) · [`symbolic`](../lean/PLDeep/TB5.lean#symbolic) · [`symbolicSound`](../lean/PLDeep/TB5.lean#symbolicSound) · [`validate`](../lean/PLDeep/TB5.lean#validate) · [`checked`](../lean/PLDeep/TB5.lean#checked) · [`acceptsFolded`](../lean/PLDeep/TB5.lean#acceptsFolded) · [`rejectsReversed`](../lean/PLDeep/TB5.lean#rejectsReversed)

<!-- vnext-upgrade:lean-end -->

[장 모듈](../lean/PLDeep/TB5.lean)의 `run`은 명령 리스트가 줄어드는 함수다. 명령이 없는 경우에 현재 스택을 성공 결과로 주고, `sub`가 두 값에 접근할 수 없으면 `none`이다. `symbolic`의 명령 구조는 같지만 스택이 값 대신 식을 담는다. 다음 정의에서 `decide`는 식에 파생된 결정 가능한 동등성으로 결과가 정확히 같은지 계산한다.

```lean
def validate (e : Expr) (cs : List Instr) : Bool :=
  decide (symbolic cs [] = some [normalize e])
```

`symbolicSound`는 임의의 기호 스택을 받아 먼저 각 항을 평가하는 실행과, 결과로 나온 스택에 평가를 매핑하는 실행이 같다고 말한다. `sub`에서 항목 둘을 꺼낼 수 있는 경우 `foldSound`를 적용해야 양쪽 초기 스택이 일치한다. 다음 정리는 Boolean 검사 성공을 등식 증명으로 바꾼 뒤 그 등식과 `normalizeSound`를 구체화 결과에 적용한다. 후보 생성에 관한 가정은 없고 검사가 성공했음만 요구한다.

```lean
theorem checked {e : Expr} {cs : List Instr} (ok : validate e cs = true) (ρ : Env) :
    run ρ cs [] = some [eval ρ e] := by
  have h : symbolic cs [] = some [normalize e] := of_decide_eq_true ok
  have sound := symbolicSound ρ cs []
  simpa [h, normalizeSound] using sound
```

## 연습

<!-- vnext-upgrade:board-start -->

:::proof-exercise 칠판 증명 과제 · 기호 스택 실행과 구체 스택 실행의 가환성에서 검증기 건전성 유도
다음 두 보조정리 (A) $\forall \rho\,e,\; \mathsf{eval}_\rho(\mathsf{normalize}(e)) = \mathsf{eval}_\rho(e)$와 (B) $\forall \rho\,c\,s,\; \mathsf{run}_\rho(c, s.\mathsf{map}(\mathsf{eval}_\rho)) = (\mathsf{symbolic}(c,s)).\mathsf{map}(\mathsf{List.map}(\mathsf{eval}_\rho))$를 가정하고, 먼저 (B)의 `sub` 명령 단계($s = r :: l :: s'$)가 `foldSound`로 어떻게 닫히는지 보인 뒤, $\mathsf{symbolic}(c, []) = \mathsf{some}\,[\mathsf{normalize}(e)]$에서 $\forall \rho,\; \mathsf{run}_\rho(c, []) = \mathsf{some}\,[\mathsf{eval}_\rho(e)]$를 유도하라.

<details><summary>힌트</summary>

$s = r :: l :: s'$를 `map (eval ρ)`로 보낸 구체 스택 모양 $\mathsf{eval}_\rho(r) :: \mathsf{eval}_\rho(l) :: s'.\mathsf{map}(\mathsf{eval}_\rho)$에서 `run`이 어느 쪽에서 어느 쪽을 빼는지 확인하고, 마지막 유도에서는 (B)에 $s = []$를 대입하라.

</details>

<details><summary>증명 개요</summary>

1. `sub :: cs`와 $s = r :: l :: s'$에서 좌변은 $\mathsf{run}_\rho(cs, (\mathsf{eval}_\rho(l) - \mathsf{eval}_\rho(r)) :: s'.\mathsf{map}(\mathsf{eval}_\rho))$로 펼쳐진다.
2. `foldSound`로 머리 원소를 $\mathsf{eval}_\rho(\mathsf{foldSub}(l,r))$로 바꾸면 스택 전체가 $(\mathsf{foldSub}(l,r) :: s').\mathsf{map}(\mathsf{eval}_\rho)$가 되어 꼬리 `cs`의 귀납 가설과 정확히 맞물린다 (`symbolicSound`).
3. (B)에 $s = []$와 $\mathsf{symbolic}(c,[]) = \mathsf{some}\,[\mathsf{normalize}(e)]$를 대입하면 $\mathsf{run}_\rho(c,[]) = \mathsf{some}\,[\mathsf{eval}_\rho(\mathsf{normalize}(e))]$를 얻고, (A)로 $\mathsf{some}\,[\mathsf{eval}_\rho(e)]$를 닫는다 (`checked`).

</details>
:::

<!-- vnext-upgrade:board-end -->

1. $\mathsf{validate}(8-3,[\mathsf{push}(5),\mathsf{push}(0)])$의 결과를 구하라.

<details><summary>해설</summary>

기호 스택은 $[0,5]$이고 필요한 결과는 $[5]$이므로 구조가 달라 거부된다.

</details>

2. 코드가 빈 스택에 곧바로 `sub`를 실행하면 기호와 구체 결과는 각각 무엇인가?

<details><summary>해설</summary>

두 경우 모두 첫 명령에 필요한 항목 둘이 없다. 기호와 구체 실행이 `none`으로 실패한다.

</details>

3. $x-0$과 $x$의 코드는 이 검증기에서 항상 서로 대체할 수 있는가?

<details><summary>해설</summary>

의미는 모든 자연수 환경에서 같지만, $x-0$은 두 리터럴의 차가 아니어서 폴딩되지 않는다. 일반 컴파일에서 각각 변수 식과 $x-0$이 남으므로 구조 비교에서 승인이 거부된다.

</details>

4. 어떤 번역기에서는 결과가 거부될 때 원 코드를 실행한다. 어떤 정리를 별도로 확인해야 하는가?

<details><summary>해설</summary>

거부된 후보는 채택하지 않으므로 검사기의 성공 건전성과 충돌하지 않는다. 반환한 원 코드가 해당 실행 환경에서 원 소스의 의미를 구현한다는 컴파일 정확성 정리를 별도로 확인한다.

</details>

5. Lean에서 $8-3$을 상수 5로 바꾼 코드가 임의의 환경에서 올바른 결과를 냄을 확인하라.

<details><summary>해설</summary>

`acceptsFolded`가 검사 성공을 증명한다. 그 증명을 `checked`에 건네고 소스 평가를 줄이면 결과가 $[5]$다. [Lean 답안](../lean/PLDeep/Solutions/TB5.lean)

</details>

6. 소스가 자연수에서 $(x-1)-1$이고 타깃이 $x-2$를 계산한다고 하자. 유효한 변환인지와 이 장의 검증기 결과를 각각 설명하라.

<details><summary>해설</summary>

$x=0,1$이면 양쪽 모두 절단되어 0이다. $x=n+2$라면 왼쪽은 $n+1$에서 1을 한 번 더 빼 $n$이고 오른쪽도 $n$이다. 모든 자연수가 이 경우 중 하나이므로 변환은 유효하다. 그러나 검증기의 기호 실행은 변수와 리터럴 사이의 차를 접지 않고, 소스 정규화도 중첩된 두 차를 하나로 합치지 않는다. 기호 식의 구조가 달라 승인되지 않는다.

</details>

[별책 TB-5 추가 연습](../workbook/tb-5.md)

## 용어풀이

| 용어 | 원어 | 한 줄 뜻 |
| --- | --- | --- |
| 번역 검증 | translation validation | 변환이 실행된 뒤 각 소스·결과 쌍의 의미 관계를 확인하는 방법. |
| 의미 보존 | semantic preservation | 컴파일 결과의 관찰이 소스 의미의 요구를 만족하는 성질. |
| 의미 정제 | semantic refinement | 타깃 행동이 소스에서 허용된 행동의 범위 안에 있는 관계. |
| 기호 스택 | symbolic stack | 구체 값 대신 이후 구체화할 식을 저장하는 피연산자 스택. |
| 상수 접기 | constant folding | 상수 인수의 연산을 컴파일 시점에 계산한 결과로 치환하는 최적화. |

## 출처와 더 읽기

- Xavier Leroy, *Formal Verification of a Realistic Compiler*, 2009, Communications of the ACM. CompCert의 구조와 의미 보존. [저자본](https://xavierleroy.org/publi/compcert-CACM.pdf)
- Nuno P. Lopes 외, *Alive2: Bounded Translation Validation for LLVM*, 2021, PLDI. 정제 검사와 유한 루프 전개. [PLDI 논문](https://web.tecnico.ulisboa.pt/nuno.lopes/pubs/alive2-pldi21.pdf)

### 학습 점검

- [ ] 번역 검증의 성공이 보장하는 의미 관계와 그 방향을 적는다.
- [ ] 스택에서 뺄셈 피연산자의 순서를 바꿨을 때 결과를 손으로 계산한다.
- [ ] Lean의 `checked`가 검사기가 성공한 경우에 보장하는 등식을 설명한다.
- [ ] Alive2가 고려하는 정제 관계와 여기서 비교한 결과의 동등성을 구별한다.
