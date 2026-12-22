# TB-1 고급 논리적 관계 · 추가 연습

[본편 TB-1](../content/tb-1.md)

## 1. 손 계산·유도 · ★2

<details>
<summary>문항</summary>

순차 실행 p >>= f에서 왼쪽의 앞 계산 p는 정확히 3단계에 a를 반환한다. a가 0이면 후속 계산은 0단계, 아니면 2단계에 종료한다. 두 경우 모두 최종값은 9이고, 바인드 전환 비용은 1단계다. 오른쪽 전체 계산은 정확히 10단계에 8을 반환한다. 두 방향에서 각각 유한 관찰 관계가 처음 깨지는 인덱스를 a의 경우별로 구하라.

</details>

<details>
<summary>힌트</summary>

왼쪽으로 놓인 실행의 종료 길이에만 엄격한 경계를 적용하라.

</details>

<details>
<summary>해설</summary>

p >>= f의 종료 길이는 a=0일 때 3+1+0=4이고, a≠0일 때 3+1+2=6이다. 두 경우 모두 오른쪽은 9를 반환하지 않으므로, 이 종료가 처음 포함되는 인덱스 5와 7에서 각각 관계가 깨진다. 그보다 작은 인덱스에서는 유일한 왼쪽 종료가 관찰되지 않는다. 방향을 뒤집으면 10단계의 값 8이 첫 관찰 대상이 된다. p >>= f는 어느 경우에도 8을 반환하지 않으므로 두 경우 모두 인덱스 11에서 처음 깨진다.

</details>

## 2. 손 계산·유도 · ★3

<details>
<summary>문항</summary>

값 타입을 S=μX.(Nat×X)로 두고, V₀의 접힌 값 조건은 항상 참, Vₙ₊₁의 접힌 값 조건은 머리 자연수의 동일성과 꼬리의 Vₙ이라고 하자. 무한 스트림 두 개에서 앞의 d개 머리는 같고 그다음 머리가 처음으로 다르다. 두 스트림이 Vₙ에 속하는 정확한 조건을 d에 대한 귀납법으로 구하라.

</details>

<details>
<summary>힌트</summary>

d=0에서는 양의 지표가 모두 실패한다. d+1인 경우에는 양의 지표에서 머리 하나를 떼어라.

</details>

<details>
<summary>해설</summary>

조건은 n≤d이다. d=0이면 V₀는 정의상 참이지만 양의 모든 지표에서는 첫 머리의 등식을 요구하므로 거짓이다. 처음 d+1개가 일치하는 경우 n=0이면 정의상 참이고 0≤d+1이다. n=m+1이면 현재 머리는 같으므로 남은 조건은 꼬리의 Vₘ이다. 꼬리에서는 처음 d개만 일치하고 그다음 머리가 다르므로 귀납 가정에 의해 Vₘ은 m≤d와 동치다. 이는 m+1≤d+1과 동치이므로 모든 n에 대해 결론을 얻는다.

</details>

## 3. 손 계산·유도 · ★2

<details>
<summary>문항</summary>

세계가 주소의 부분 일대일 대응이고, 각 대응 (a,b)는 H_L(a)=H_R(b)를 요구한다고 하자. 만족하는 두 힙에서 등록된 (a,b)를 골라 양쪽 셀에 각각 x와 y를 쓴다. 갱신된 힙이 같은 세계를 만족할 필요충분조건을 구하라.

</details>

<details>
<summary>힌트</summary>

선택한 쌍과 나머지 쌍을 나누고, 부분 일대일 조건을 양쪽 주소에 적용하라.

</details>

<details>
<summary>해설</summary>

필요충분조건은 x=y이다. 갱신 후에도 세계를 만족하면 등록된 (a,b)에 대한 등식이 곧 x=y이므로 필요하다. 반대로 x=y라면 선택한 쌍의 등식이 성립한다. 다른 등록 쌍 (c,d)는 부분 일대일 조건에 의해 c≠a이고 d≠b이다. 따라서 그 두 셀은 모두 갱신되지 않아 기존 등식이 유지된다. 모든 등록 쌍을 확인했으므로 같은 세계를 만족한다.

</details>

## 4. 반례 찾기 · ★2

<details>
<summary>문항</summary>

주장: 모든 n에 대해 Eₙ(l,r)가 성립하면, 같은 유한 타임아웃 연산을 양쪽에 씌워도 모든 지표에서 관계가 성립한다. 반례를 찾아라. 타임아웃 T는 인수가 0단계에 반환하면 그 값을 0단계에 반환하고, 그렇지 않으면 기본값 0을 0단계에 반환한다고 정한다.

</details>

<details>
<summary>힌트</summary>

같은 값을 반환하지만 첫 지연의 유무가 다른 계산을 골라라.

</details>

<details>
<summary>해설</summary>

l=done 1, r=tick(done 1)로 둔다. l의 유일한 종료 관찰은 0단계의 1이고, 그 관찰이 포함되는 모든 인덱스에서 r의 1단계 종료가 증인이 된다. 따라서 모든 n에서 Eₙ(l,r)가 성립한다. 하지만 T(l)은 즉시 1을 반환하고 T(r)은 0단계에 인수의 반환을 보지 못해 즉시 0을 반환한다. 인덱스 1에 포함되는 T(l)의 0단계 관찰에 대응하는 값 1의 반환이 T(r)에 없으므로 주장은 거짓이다.

</details>

## 5. 반례 찾기 · ★3

<details>
<summary>문항</summary>

세계는 자연수 주소 쌍의 부분 일대일 대응이고, 함수 관계의 입력과 출력은 모두 해당 세계의 주소 대응으로 검사한다. 현재 세계에서 관련된 모든 입력에 대해 관련된 출력을 내는 것만으로 모든 확장 세계에서도 같은 성질을 보장한다는 주장에 반례를 들어라. 초기 세계는 비어 있지 않아야 하고, 두 함수는 힙을 바꾸지 않는 전함수여야 한다. 각 함수는 입력 주소나 자신이 캡처한 기존 주소만 반환할 수 있다.

</details>

<details>
<summary>힌트</summary>

항등 함수와 상수 함수를 비교하되, 초기 세계에서는 두 반환 전략이 구별되지 않게 하라.

</details>

<details>
<summary>해설</summary>

초기 세계를 W={(2,7)}로 두고 왼쪽 함수는 입력을 그대로 반환하고 오른쪽 함수는 캡처한 주소 7만 반환하게 한다. 두 함수는 모든 입력에서 종료하며 힙을 바꾸지 않는다. W의 유일한 관련 입력 (2,7)에 대한 출력은 (2,7)이므로 현재 세계의 검사를 통과한다. 이제 새 주소를 등록해 W'={(2,7),(5,3)}으로 확장한다. 이는 여전히 부분 일대일 대응이다. 새 관련 입력 (5,3)에 대한 출력은 (5,7)인데 W'에 없다. 따라서 미래 세계까지 검사한다는 결론은 성립하지 않는다.

</details>

## 6. Lean 증명 · ★1

<details>
<summary>문항</summary>

오른쪽 계산에만 지연을 한 번 붙여도 같은 인덱스의 근사가 보존됨을 Lean으로 증명하라.

```lean
-- theorem exercise6 : ∀ {n : Nat} {l r : PLDeep.TB1.Delay}, PLDeep.TB1.Approx n l r → PLDeep.TB1.Approx n l (PLDeep.TB1.Delay.tick r)
-- 증명 빈칸. 위 정리의 증명항을 작성한다.
```

</details>

<details>
<summary>힌트</summary>

기존 오른쪽 종료 증인의 단계 수에만 1을 더한다.

</details>

<details>
<summary>해설</summary>

왼쪽의 임의의 관찰을 기존 근사에 넘겨 오른쪽의 j단계 반환을 얻는다. 오른쪽 반환 유도에 지연 생성자를 한 번 적용하면 같은 값의 j+1단계 반환이 된다. 왼쪽 관찰에는 변화가 없어 인덱스를 조정하지 않는다.

검증된 증명은 [lean/PLDeep/Workbook/TB1.lean](../lean/PLDeep/Workbook/TB1.lean)의 `exercise6`에 있다.

</details>

## 7. Lean 증명 · ★2

<details>
<summary>문항</summary>

왼쪽에 붙은 지연 한 번을 없애면서 인덱스를 1 내릴 수 있음을 Lean으로 증명하라. 오른쪽 계산은 그대로 둔다.

```lean
-- theorem exercise7 : ∀ {n : Nat} {l r : PLDeep.TB1.Delay}, PLDeep.TB1.Approx (n + 1) (PLDeep.TB1.Delay.tick l) r → PLDeep.TB1.Approx n l r
-- 증명 빈칸. 위 정리의 증명항을 작성한다.
```

</details>

<details>
<summary>힌트</summary>

안쪽 반환 증명에 지연 생성자를 붙여 가정에 넘겨라.

</details>

<details>
<summary>해설</summary>

안쪽 계산의 k단계 반환과 k<n을 받는다. 지연을 붙이면 같은 값의 k+1단계 반환이 되고 k+1<n+1이다. 주어진 근사에 이 관찰을 넘기면 목표에 필요한 오른쪽 증인을 그대로 얻는다.

검증된 증명은 [lean/PLDeep/Workbook/TB1.lean](../lean/PLDeep/Workbook/TB1.lean)의 `exercise7`에 있다.

</details>

## 8. Lean 증명 · ★3

<details>
<summary>문항</summary>

Eₙ(l,m)과 Eₙ(m,r)에 더해, m의 모든 종료 길이가 n보다 작다고 가정하자. 이 조건 아래 같은 지표에서 Eₙ(l,r)이 성립함을 Lean으로 증명하라.

```lean
-- theorem exercise8 : ∀ {n : Nat} {l m r : PLDeep.TB1.Delay}, PLDeep.TB1.Approx n l m → PLDeep.TB1.Approx n m r → (∀ j v, PLDeep.TB1.Returns m j v → j < n) → PLDeep.TB1.Approx n l r
-- 증명 빈칸. 위 정리의 증명항을 작성한다.
```

</details>

<details>
<summary>힌트</summary>

첫 근사가 준 중간 증인에 추가 가정을 적용한 뒤 두 번째 근사로 넘겨라.

</details>

<details>
<summary>해설</summary>

l의 k<n 반환을 첫 근사에 넘기면 m의 j단계 반환을 얻는다. 추가 가정은 이 증인에 j<n을 보장한다. 두 번째 근사는 그 관찰에 대해 r의 같은 값 반환을 제공한다.

검증된 증명은 [lean/PLDeep/Workbook/TB1.lean](../lean/PLDeep/Workbook/TB1.lean)의 `exercise8`에 있다.

</details>
