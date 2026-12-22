# TB-2 표시 의미론과 효과 심화 · 추가 연습

[본편 TB-2](../content/tb-2.md)

## 1. 손 계산·유도 · ★2

<details>
<summary>문항</summary>

관찰에 표식 변경 함수 $R_f(t,r)=(\mathrm{map}\,f\,t,r)$를 적용한다. 임의의 $f:\mathsf{Nat}\to\mathsf{Nat}$에 대해 $R_f(\mathsf{bindObs}(o,K))=\mathsf{bindObs}(R_f(o),n\mapsto R_f(K(n)))$을 유도하라.

</details>

<details>
<summary>힌트</summary>

첫 관찰의 성공과 실패를 나누고, 성공 가지에서는 리스트의 map과 이어 붙이기의 관계를 사용하라.

</details>

<details>
<summary>해설</summary>

$o=(t,\mathrm{none})$이면 양변은 후속 함수의 값을 쓰지 않고 $(\mathrm{map}\,f\,t,\mathrm{none})$을 낸다. $o=(t,\mathrm{some}(n))$이고 $K(n)=(u,r)$이면 양변의 결과 성분은 모두 $r$이다. 로그는 왼쪽이 $\mathrm{map}\,f\,(t++u)$, 오른쪽이 $(\mathrm{map}\,f\,t)++(\mathrm{map}\,f\,u)$이다. 이 등식은 $t$에 대한 귀납으로 성립한다. 빈 리스트에서는 양변이 $\mathrm{map}\,f\,u$이고, $t=a::s$에서는 양변의 머리가 $f(a)$이며 꼬리가 귀납 가정으로 같다.

</details>

## 2. 손 계산·유도 · ★3

<details>
<summary>문항</summary>

유한 언어에서 $C[p]=\mathsf{emit}(a,p\mathbin{\gg=}k)$로 두고 $D(k(n))=([n],\mathrm{some}(0))$이라고 하자. $D(C[p])$만 주어졌을 때 $D(p)$를 복원하는 절차를 유도하고, 이 문맥의 관찰이 같은 두 프로그램은 원래 관찰도 같음을 보여라.

</details>

<details>
<summary>힌트</summary>

공통 머리를 제거한 뒤 종료 결과를 보라. 성공 가지에서 후속 계산이 붙인 표식은 로그의 마지막 원소다.

</details>

<details>
<summary>해설</summary>

$D(p)=(t,\mathrm{none})$이면 전체 관찰은 $(a::t,\mathrm{none})$이므로 머리 $a$만 제거하면 된다. $D(p)=(t,\mathrm{some}(n))$이면 전체 관찰은 $(a::(t++[n]),\mathrm{some}(0))$이다. 머리 $a$를 제거한 리스트는 비어 있지 않다. 그 마지막 원소가 $n$이고, 마지막 원소를 제거한 앞부분이 $t$이므로 $(t,\mathrm{some}(n))$을 복원한다. 두 가지는 전체 결과의 실패와 성공으로 구분되고, 각 가지의 복원은 유일하다. 따라서 전체 관찰이 같으면 복원한 원래 관찰도 같다.

</details>

## 3. 손 계산·유도 · ★2

<details>
<summary>문항</summary>

재귀 계산 $X=\mathsf{emit}(6,X)$의 근사를 $x_0=([],?)$, $x_{i+1}=(6::t,?)$ (단, $x_i=(t,?)$)로 정의한다. $?$는 종료를 아직 관찰하지 않았다는 뜻이다. 이 근사들의 로그에 접두사 순서를 주고 무한 리스트도 허용할 때, 각 근사의 로그와 로그 연쇄의 최소 상계를 구하라. 이 계산을 출력 없이 발산하는 계산과 구별하는 유한 관찰도 제시하라.

</details>

<details>
<summary>힌트</summary>

근사 번호와 로그 길이의 관계를 구하라.

</details>

<details>
<summary>해설</summary>

$x_i$의 로그는 6을 정확히 $i$번 나열한 리스트다. $i=0$에서는 정의상 비어 있고, 다음 단계마다 앞에 6을 한 번 붙인다. 모든 근사 로그는 무한 리스트 $6,6,6,\ldots$의 접두사이므로 이 리스트는 상계다. 다른 상계도 임의의 $i$에 대해 처음 $i$개 원소가 모두 6이어야 한다. 유한 리스트는 이 조건을 만족할 수 없고, 무한 리스트라면 모든 위치가 6으로 정해진다. 따라서 이 무한 리스트가 최소 상계다. 길이 1의 출력 접두사 $[6]$은 $X$에서 관찰되지만 침묵 발산에서는 관찰되지 않는다. 어느 근사에도 종료 결과는 없다.

</details>

## 4. 반례 찾기 · ★2

<details>
<summary>문항</summary>

로그의 첫 표식만 남기는 사영 $H(t,r)=(\mathsf{head?}(t),r)$을 생각하자. 변경된 바인드는 첫 사영 관찰과 반환값별 후속 사영 관찰만으로 합성 결과의 사영을 계산한다고 한다. 이 주장을 깨는 반례를 찾거나, 불가능하다면 이유를 설명하라는 문제가 주어졌다. 대신 같은 설정에서 첫 표식과 마지막 표식의 차이만 남기는 사영 $J(t,r)=(d(t),r)$에 대한 반례를 찾아라. 여기서 길이 0 또는 1이면 $d(t)=0$, 그 밖에는 $d(t)=\text{마지막 표식}-\text{첫 표식}$이며 뺄셈은 정수에서 한다.

</details>

<details>
<summary>힌트</summary>

한 원소 로그끼리는 차이가 모두 0이지만 같은 표식을 뒤에 붙이면 어떻게 되는가?

</details>

<details>
<summary>해설</summary>

$p=\mathsf{emit}(2,\mathsf{ret}(0))$, $q=\mathsf{emit}(5,\mathsf{ret}(0))$이면 두 사영은 모두 $(0,\mathrm{some}(0))$이다. 같은 후속 함수 $k(n)=\mathsf{emit}(8,\mathsf{ret}(1))$을 사용하면 후속 사영 함수도 양쪽에서 같다. 그런데 합성 로그는 각각 $[2,8]$, $[5,8]$이므로 결과 사영은 $(6,\mathrm{some}(1))$, $(3,\mathrm{some}(1))$이다. 동일한 두 입력으로 서로 다른 출력을 내야 하므로 $J$만 이용하는 바인드는 존재하지 않는다. 참고로 $H$는 빈 로그인지 판별할 수 있어 이 문제가 없다. 성공 합성에서는 첫 로그가 비어 있을 때만 후속 로그의 첫 표식을 택하면 되고, 실패는 그대로 전파하면 된다.

</details>

## 5. 반례 찾기 · ★2

<details>
<summary>문항</summary>

실패 처리 연산 $p\mathbin{\mathsf{orElse}}q$를 추가한다. $p$가 성공하면 $q$를 실행하지 않고, 실패하면 $p$의 로그를 보존한 채 $q$를 실행한다. 최종 관찰은 로그와 종료 결과의 쌍이다. 이 연산이 교환적이라는 주장에 대해, 양쪽 순서에서 모두 같은 정상값을 반환하지만 로그로 구별되는 반례를 찾아라.

</details>

<details>
<summary>힌트</summary>

한쪽은 고유한 표식을 출력한 뒤 실패하고 다른 쪽은 곧바로 성공하게 하라.

</details>

<details>
<summary>해설</summary>

$p=\mathsf{emit}(3,\mathsf{fail})$, $q=\mathsf{ret}(7)$로 둔다. $p\mathbin{\mathsf{orElse}}q$는 3을 출력하고 실패한 뒤 $q$로 복구하므로 $([3],\mathrm{some}(7))$이다. $q\mathbin{\mathsf{orElse}}p$는 $q$가 즉시 성공해 $p$를 실행하지 않으므로 $([],\mathrm{some}(7))$이다. 정상값은 같지만 로그가 달라 교환 법칙이 성립하지 않는다.

</details>

## 6. Lean 증명 · ★1

<details>
<summary>문항</summary>

실패한 관찰에 대해 바인드가 후속 함수의 선택과 무관함을 Lean으로 증명하라.

```lean
-- theorem exercise6 : ∀ (t : List Nat) (k₁ k₂ : Nat → PLDeep.TB2.Observation), PLDeep.TB2.bindObs (t, none) k₁ = PLDeep.TB2.bindObs (t, none) k₂
-- 증명 빈칸. 위 정리의 증명항을 작성한다.
```

</details>

<details>
<summary>힌트</summary>

결과가 `none`이면 두 바인드가 정의상 같은 쌍으로 계산된다.

</details>

<details>
<summary>해설</summary>

두 호출 모두 실패 분기를 선택한다. 그 분기는 후속 함수에 의존하지 않고 입력 로그와 실패 결과를 그대로 돌려주므로 `rfl`로 닫힌다.

검증된 증명은 [lean/PLDeep/Workbook/TB2.lean](../lean/PLDeep/Workbook/TB2.lean)의 `exercise6`에 있다.

</details>

## 7. Lean 증명 · ★2

<details>
<summary>문항</summary>

같은 프로그램의 두 큰걸음 유도가 같은 관찰을 내놓는다는 결정성을 Lean으로 증명하라.

```lean
-- theorem exercise7 : ∀ (p : PLDeep.TB2.Prog) (o₁ o₂ : PLDeep.TB2.Observation), PLDeep.TB2.Eval p o₁ → PLDeep.TB2.Eval p o₂ → o₁ = o₂
-- 증명 빈칸. 위 정리의 증명항을 작성한다.
```

</details>

<details>
<summary>힌트</summary>

두 유도를 각각 `PLDeep.TB2.sound`에 넣어 공통된 표시를 경유하라.

</details>

<details>
<summary>해설</summary>

첫 유도의 건전성 등식을 뒤집으면 첫 관찰에서 프로그램의 표시로 가는 등식이 된다. 여기에 둘째 유도의 건전성 등식을 이어 두 관찰을 연결한다.

검증된 증명은 [lean/PLDeep/Workbook/TB2.lean](../lean/PLDeep/Workbook/TB2.lean)의 `exercise7`에 있다.

</details>

## 8. Lean 증명 · ★3

<details>
<summary>문항</summary>

출력 하나를 꼬리 프로그램 앞에 붙인 실행에서 그 출력을 제거하는 역전 정리를 Lean으로 증명하라. 전체 관찰이 $(a::t,r)$이면 꼬리가 $(t,r)$로 평가되어야 한다.

```lean
-- theorem exercise8 : ∀ (a : Nat) (p : PLDeep.TB2.Prog) (t : List Nat) (r : Option Nat), PLDeep.TB2.Eval (PLDeep.TB2.Prog.emit a p) (a :: t, r) → PLDeep.TB2.Eval p (t, r)
-- 증명 빈칸. 위 정리의 증명항을 작성한다.
```

</details>

<details>
<summary>힌트</summary>

큰걸음 증거에 `cases`를 적용하면 출력 생성자만 남고, 인덱스의 생성자 일치가 꼬리 관찰을 정한다.

</details>

<details>
<summary>해설</summary>

큰걸음 증거를 분해하면 프로그램 인덱스가 출력 형태이므로 반환과 실패 생성자는 배제된다. 출력 생성자의 관찰 인덱스를 주어진 쌍과 맞추면 남는 하위 증거의 타입이 정확히 목표가 된다.

검증된 증명은 [lean/PLDeep/Workbook/TB2.lean](../lean/PLDeep/Workbook/TB2.lean)의 `exercise8`에 있다.

</details>
