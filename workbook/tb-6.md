# TB-6 연구 프로젝트: 작은 검증 컴파일러 · 추가 연습

[본편 TB-6](../content/tb-6.md)

## 1. 손 계산·유도 · ★2

<details>
<summary>문항</summary>

임의의 명령열 k에 대해 push와 load는 +1, sub는 −1로 세고, 명령 i 직전까지의 변화량 합을 dᵢ라 하자. k가 성공하는 데 필요한 최소 초기 스택 높이를 dᵢ로 표현하고, 그 식을 `sub; push 2; sub; sub`에 적용하라.

</details>

<details>
<summary>힌트</summary>

sub 직전 높이가 2 이상이어야 한다. 빈 코드도 처리할 수 있도록 최댓값 후보에 0을 넣어라.

</details>

<details>
<summary>해설</summary>

최소 높이는 H = max({0} ∪ {2−dᵢ : i번째 명령이 sub})이다. 높이 h에서 성공한다면 각 명령 직전의 높이는 h+dᵢ이므로 모든 sub에서 h≥2−dᵢ가 필요하다. 반대로 h≥H이면 접두사 길이에 대한 귀납으로 실행이 진행된다. push와 load는 항상 실행 가능하고, sub에 도달하면 지금까지의 높이 변화에 의해 높이가 h+dᵢ≥2이다. 주어진 코드에서 세 sub 직전의 변화량은 각각 0, 0, −1이므로 H=max(0,2,2,3)=3이다.

</details>

## 2. 손 계산·유도 · ★3

<details>
<summary>문항</summary>

식 e의 구문 트리에서 변수 잎 없이 리터럴만 포함하는 최대 부분트리들을 고른다. 여기서 최대란 같은 성질을 가진 더 큰 조상 부분트리에 포함되지 않는다는 뜻이다. 각 부분트리 T의 차 노드 수를 b(T)라 할 때, 상수 접기로 줄어드는 명령 수를 구하고 증명하라.

</details>

<details>
<summary>힌트</summary>

어떤 부분트리의 정규형이 리터럴인 것과 그 부분트리에 변수가 없는 것이 동치임을 먼저 보여라.

</details>

<details>
<summary>해설</summary>

정규형이 리터럴일 필요충분조건은 변수 잎이 없다는 것이다. 리터럴과 변수에서는 정의로 성립하고, 차에서는 양쪽 정규형이 모두 리터럴일 때에만 전체가 리터럴로 접히므로 구조 귀납이 성립한다. 따라서 서로 겹치지 않는 최대 부분트리들은 각각 리터럴 하나로 바뀌고, 그 바깥의 노드는 남는다. 차 노드가 b개인 이항 트리에는 잎이 b+1개 있다. 잎 하나와 차 노드 하나가 각각 명령 하나를 내므로 T의 원래 코드는 2b(T)+1개이고 바뀐 코드는 1개다. 전체 감소량은 2·Σ_T b(T)이며, 리터럴 하나뿐인 부분트리는 0을 기여한다.

</details>

## 3. 손 계산·유도 · ★2

<details>
<summary>문항</summary>

환경 ρ에서 k₁ 실행이 실패하면 그대로 실패하고, 성공해서 스택 t를 내면 k₂를 t에서 실행하는 함수를 생각하자. 이 함수의 결과가 runρ(k₁ ++ k₂, s)와 같음을 k₁의 길이에 대한 귀납으로 증명하라.

</details>

<details>
<summary>힌트</summary>

첫 명령이 스택을 바꾸는 경우와 첫 명령에서 실패하는 경우를 분리하라.

</details>

<details>
<summary>해설</summary>

초기 스택과 k₂를 임의로 둔다. k₁이 비어 있으면 첫 실행이 s를 그대로 반환하고, 연결한 코드도 k₂이므로 같다. k₁이 명령 i와 나머지 p로 이루어졌다면 양쪽 모두 i를 s에서 먼저 실행한다. i가 실패하면 양쪽 모두 즉시 실패한다. i가 새 스택 s′를 내면 연결 실행은 runρ(p ++ k₂, s′)가 되고, 분리 실행은 p를 s′에서 실행한 뒤 그 결과에 따라 실패를 반환하거나 k₂를 실행한다. 임의 스택에 대한 귀납 가정을 s′에 적용하면 두 결과가 같다. push와 load는 항상 성공하고, sub는 스택 높이가 2 미만일 때만 실패하므로 이 구분이 모든 명령을 덮는다.

</details>

## 4. 반례 찾기 · ★2

<details>
<summary>문항</summary>

다음 주장의 반례를 찾아라. 후보 코드가 모든 환경과 모든 초기 스택에서 원래 식의 값을 하나 올리고 기존 스택을 보존한다면, 검증기는 그 후보를 승인한다. 후보에는 기본 명령만 사용하라.

</details>

<details>
<summary>힌트</summary>

모든 자연수에 성립하지만 상수 접기만으로는 제거되지 않는 차를 찾아라.

</details>

<details>
<summary>해설</summary>

원래 식을 리터럴 0으로, 후보 코드를 `load 0; load 0; sub`로 둔다. 환경에서 변수 0의 값이 a이면 후보는 스택 위에 a를 두 번 올린 뒤 a−a=0을 올리므로 모든 환경과 초기 스택에서 요구한 결과를 낸다. 그러나 빈 기호 스택에서의 결과는 `[var(0)−var(0)]`이다. 두 피연산자가 리터럴이 아니어서 기호 뺄셈에서 접히지 않는다. 이는 원래 식의 정규형인 리터럴 0 하나를 담은 스택과 구조적으로 다르므로 검증기는 거절한다.

</details>

## 5. 반례 찾기 · ★1

<details>
<summary>문항</summary>

빈 스택에서 실행한 코드가 멈춰서 실패했다. 명령을 삭제하지 않고 코드 맨 뒤에 명령을 덧붙이면 언제나 그 실패를 고칠 수 있다는 주장에 대해, 원래 코드의 길이가 최소인 반례를 찾아라.

</details>

<details>
<summary>힌트</summary>

맨 뒤에 명령을 붙여도 첫 명령이 읽는 스택은 바뀌지 않는다.

</details>

<details>
<summary>해설</summary>

원래 코드로 `[sub]`를 택한다. 어떤 명령열을 뒤에 붙이더라도 첫 명령은 빈 스택에서 실행하는 sub라서 즉시 실패한다. 길이 0인 코드는 빈 스택을 성공적으로 반환하므로 실패한다는 전제에 맞지 않는다. 따라서 길이 1이 최소다.

</details>

## 6. Lean 증명 · ★1

<details>
<summary>문항</summary>

왼쪽 피연산자가 0이고 오른쪽 피연산자가 임의의 x인 sub를 실행하면, 남은 코드가 0을 꼭대기에 둔 스택에서 실행되는 것과 같음을 Lean으로 증명하라.

```lean
-- theorem exercise6 : ∀ (ρ : PLDeep.TB3.Env) (x : Nat) (k : List PLDeep.TB3.Instr) (s : PLDeep.TB3.Stack), PLDeep.TB5.run ρ (PLDeep.TB3.Instr.sub :: k) (x :: 0 :: s) = PLDeep.TB5.run ρ k (0 :: s)
-- 증명 빈칸. 위 정리의 증명항을 작성한다.
```

</details>

<details>
<summary>힌트</summary>

실행 함수의 첫 단계와 자연수의 0−x를 단순화하라.

</details>

<details>
<summary>해설</summary>

스택의 꼭대기 x는 오른쪽 피연산자이므로 sub의 결과는 0−x이다. `run`의 해당 규칙을 펼치고 `Nat.zero_sub`로 이 값을 0으로 바꾸면 두 실행 식이 일치한다.

검증된 증명은 [lean/PLDeep/Workbook/TB6.lean](../lean/PLDeep/Workbook/TB6.lean)의 `exercise6`에 있다.

</details>

## 7. Lean 증명 · ★2

<details>
<summary>문항</summary>

두 식을 차로 묶지 않고 각 컴파일 결과를 차례로 실행한다. 그 뒤 임의의 계속 코드 k를 실행한 결과가 오른쪽 식의 값과 왼쪽 식의 값을 그 순서로 꼭대기부터 둔 스택에서 k를 실행한 결과와 같음을 Lean으로 증명하라.

```lean
-- theorem exercise7 : ∀ (ρ : PLDeep.TB3.Env) (l r : PLDeep.TB3.Expr) (k : List PLDeep.TB3.Instr) (s : PLDeep.TB3.Stack), PLDeep.TB5.run ρ (PLDeep.TB3.compile l ++ (PLDeep.TB3.compile r ++ k)) s = PLDeep.TB5.run ρ k (PLDeep.TB3.eval ρ r :: PLDeep.TB3.eval ρ l :: s)
-- 증명 빈칸. 위 정리의 증명항을 작성한다.
```

</details>

<details>
<summary>힌트</summary>

괄호를 명제에 적힌 그대로 두면 `compileSuffix`를 두 번 적용할 수 있다.

</details>

<details>
<summary>해설</summary>

첫 적용에서 왼쪽 코드 뒤의 전체를 계속 코드로 취한다. 그러면 왼쪽 값이 들어간 스택에서 오른쪽 코드와 k를 실행하게 된다. 둘째 적용에서 k만 계속 코드로 취하면 오른쪽 값이 왼쪽 값 위에 놓인다.

검증된 증명은 [lean/PLDeep/Workbook/TB6.lean](../lean/PLDeep/Workbook/TB6.lean)의 `exercise7`에 있다.

</details>

## 8. Lean 증명 · ★3

<details>
<summary>문항</summary>

같은 상태 a에서 시작한 두 유한 타깃 경로가 모두 빈 코드에 도달하면, 두 최종 스택 t와 u가 같음을 Lean으로 증명하라. 한 단계 결정성 대신 실행 함수와 경로를 연결하는 정리를 사용하라.

```lean
-- theorem exercise8 : ∀ (ρ : PLDeep.TB3.Env) (a : List PLDeep.TB3.Instr × PLDeep.TB3.Stack) (t u : PLDeep.TB3.Stack), PLDeep.TB3.Star (PLDeep.TB3.Target ρ) a ([], t) → PLDeep.TB3.Star (PLDeep.TB3.Target ρ) a ([], u) → t = u
-- 증명 빈칸. 위 정리의 증명항을 작성한다.
```

</details>

<details>
<summary>힌트</summary>

두 경로에서 얻은 실행 등식을 합성한 뒤 `Option.some`의 단사성을 사용하라.

</details>

<details>
<summary>해설</summary>

두 경로에 `targetRunPath`를 적용하면 공통 출발점의 실행 결과가 각각 `some t`와 `some u`임을 얻는다. 첫 등식을 뒤집어 둘째와 합성하면 `some t = some u`가 되며, 생성자의 단사성으로 t=u가 따른다.

검증된 증명은 [lean/PLDeep/Workbook/TB6.lean](../lean/PLDeep/Workbook/TB6.lean)의 `exercise8`에 있다.

</details>
