# TB-5 검증된 컴파일과 번역 검증 · 추가 연습

[본편 TB-5](../content/tb-5.md)

## 1. 손 계산·유도 · ★1

<details>
<summary>문항</summary>

스택의 꼭대기를 왼쪽에 쓴다. 초기 기호 스택이 [x, 9, y]일 때 `sub; push 4; sub`의 기호 실행을 한 단계씩 계산하라. 이어서 ρ(x)=7, ρ(y)=6인 환경에서 초기 스택을 구체화하여 같은 코드를 실행하라.

</details>

<details>
<summary>힌트</summary>

`sub`는 꼭대기 항을 오른쪽 피연산자로 사용한다.

</details>

<details>
<summary>해설</summary>

첫 `sub`는 오른쪽 x와 왼쪽 9를 꺼내 [9−x, y]를 만든다. `push 4` 뒤에는 [4, 9−x, y]이고, 마지막 `sub` 뒤에는 [(9−x)−4, y]가 남는다. 두 뺄셈 모두 두 리터럴을 직접 만나지 않으므로 접히지 않는다. 구체 실행은 [7, 9, 6]에서 [2, 6], [4, 2, 6], [0, 6]으로 진행한다. 마지막 2−4는 자연수 절단 뺄셈으로 0이다. 기호 최종 스택을 이 환경에서 평가해도 [0, 6]이다.

</details>

## 2. 손 계산·유도 · ★2

<details>
<summary>문항</summary>

현재 스택 높이 h에서 시작하는 코드 조각에 대해, 각 접두사의 순높이 변화량을 계산한다고 하자. `push`와 `load`는 +1, `sub`는 −1이다. 모든 명령을 실패 없이 실행할 수 있는 최소 h의 공식을 유도하고, `sub; load x; sub; sub; push 7`에 적용하라.

</details>

<details>
<summary>힌트</summary>

각 `sub` 직전의 높이에만 하한 2를 부과하라.

</details>

<details>
<summary>해설</summary>

명령 j 직전까지의 순높이 변화량을 dⱼ라 하자. 그 지점까지 성공했다면 높이는 h+dⱼ이다. 따라서 모든 `sub` 위치에서 h≥2−dⱼ여야 한다. 반대로 h가 이 조건들을 만족하면, 명령 순서에 대한 귀납으로 매 단계의 높이가 계산과 일치하고 각 `sub`에 두 항목이 있음을 보일 수 있다. `push`와 `load`에는 높이 조건이 없다. 그러므로 최소 h는 0과 모든 `sub` 위치의 2−dⱼ 중 최댓값이다. 주어진 코드에서 세 `sub` 직전의 변화량은 0, 0, −1이므로 최소 높이는 3이다. 실제 높이는 3→2→3→2→1→2로 변한다.

</details>

## 3. 손 계산·유도 · ★3

<details>
<summary>문항</summary>

입력 i에 대한 소스, 중간 코드, 타깃의 행동 집합을 각각 S(i), M(i), T(i)라 하자. 첫 패스는 P(i)일 때 M(i)⊆S(i)를 보장하고, 둘째 패스는 Q(i)일 때 T(i)⊆M(i)를 보장한다. 별도로 P(i)이면서 M(i)에 실패 관찰이 없으면 Q(i)임을 알고 있다. P(i)인 모든 입력에 대해 합성 보장을 얻으려면 소스에 관한 어떤 실패 배제 조건이면 충분한가? 그 조건을 사용해 포함과 타깃의 실패 배제를 함께 유도하라.

</details>

<details>
<summary>힌트</summary>

실패 관찰이 중간 코드에 속한다고 가정하고 첫 포함을 적용하라.

</details>

<details>
<summary>해설</summary>

P(i)인 모든 입력에서 실패 관찰이 S(i)에 속하지 않는다는 조건이면 충분하다. 임의의 P(i)인 입력을 고정한다. 첫 패스의 포함에 의해 실패가 M(i)에 있다면 S(i)에도 있어야 하므로, M(i)에는 실패가 없다. 따라서 연결 조건으로 Q(i)를 얻는다. 둘째 패스의 정리를 적용하면 T(i)⊆M(i)이고, 첫 포함과 합성하면 T(i)⊆S(i)이다. 소스에 실패가 없으므로 이 마지막 포함에 의해 타깃에도 실패가 없다. P(i)가 거짓인 입력에 대해서는 이 유도가 아무것도 주장하지 않는다.

</details>

## 4. 반례 찾기 · ★2

<details>
<summary>문항</summary>

잘못된 정규화기가 임의의 자연수 식에 대해 a−(b−c)를 (a−b)+c로 바꾼다고 하자. 여기서 +는 이 문항의 가상 확장에만 있는 자연수 덧셈이다. 두 식의 값이 다른 리터럴 반례를 찾고, 그 반례에서 b−c가 절단되지 않게 하라.

</details>

<details>
<summary>힌트</summary>

b≥c를 유지하면서 a−b가 절단되는 값을 골라라.

</details>

<details>
<summary>해설</summary>

a=2, b=5, c=2로 두면 b−c=3이므로 안쪽 뺄셈에는 절단이 없다. 원래 식의 값은 2−3=0이다. 변환된 식은 (2−5)+2=0+2=2이다. 즉, 안쪽 뺄셈에 절단이 없어도 변환 오른쪽의 a−b에서 절단이 일어나면 이 항등식은 깨진다.

</details>

## 5. 반례 찾기 · ★2

<details>
<summary>문항</summary>

행동을 (출력 트레이스, 반환값) 쌍으로 관찰한다. 한 검증기가 가능한 트레이스 집합과 가능한 반환값 집합을 각각 따로 비교해, 두 타깃 집합이 대응하는 소스 집합에 포함되면 승인한다. 각 집합이 소스와 타깃에서 아예 같은데도 타깃의 쌍 집합은 소스에 포함되지 않는 반례를 만들어라.

</details>

<details>
<summary>힌트</summary>

트레이스 두 개와 반환값 두 개를 사용하고 짝을 맞바꿔라.

</details>

<details>
<summary>해설</summary>

소스의 행동을 {([4], 0), ([7], 1)}, 타깃의 행동을 {([4], 1), ([7], 0)}으로 둔다. 양쪽 트레이스 집합은 { [4], [7] }이고 반환값 집합은 {0, 1}이어서 잘못된 검사는 승인한다. 그러나 타깃 행동 ([4], 1)은 소스에 없다. 출력과 반환값을 따로 비교하면 어떤 출력 뒤에 어떤 값이 반환되었는지가 사라지므로, 쌍을 관찰하는 정제에는 충분하지 않다.

</details>

## 6. Lean 증명 · ★1

<details>
<summary>문항</summary>

임의의 환경과 초기 구체 스택에서 `push 4; push 9; sub`를 실행하면 초기 스택 위에 0 하나가 추가됨을 Lean으로 증명하라.

```lean
-- theorem exercise6 : ∀ (ρ : PLDeep.TB3.Env) (s : PLDeep.TB3.Stack), PLDeep.TB5.run ρ [.push 4, .push 9, .sub] s = some (0 :: s)
-- 증명 빈칸. 위 정리의 증명항을 작성한다.
```

</details>

<details>
<summary>힌트</summary>

닫힌 뺄셈과 실행 정의는 정의적 계산으로 줄어든다.

</details>

<details>
<summary>해설</summary>

두 푸시 직후의 스택은 9 :: 4 :: s이다. `sub`는 4에서 9를 빼므로 0 :: s를 만들고 빈 명령 리스트는 이 스택을 성공 결과로 반환한다. 초기 스택의 내용과 환경을 검사할 필요가 없어 `rfl`로 끝난다.

검증된 증명은 [lean/PLDeep/Workbook/TB5.lean](../lean/PLDeep/Workbook/TB5.lean)의 `exercise6`에 있다.

</details>

## 7. Lean 증명 · ★2

<details>
<summary>문항</summary>

같은 소스에 대해 승인된 임의의 두 타깃 코드가 빈 스택부터 실행될 때, 모든 공통 환경에서 실행 결과가 같음을 Lean으로 증명하라.

```lean
-- theorem exercise7 : ∀ (e : PLDeep.TB3.Expr) (c d : List PLDeep.TB3.Instr) (ρ : PLDeep.TB3.Env), PLDeep.TB5.validate e c = true → PLDeep.TB5.validate e d = true → PLDeep.TB5.run ρ c [] = PLDeep.TB5.run ρ d []
-- 증명 빈칸. 위 정리의 증명항을 작성한다.
```

</details>

<details>
<summary>힌트</summary>

두 승인 가정에 각각 `PLDeep.TB5.checked`를 적용하라.

</details>

<details>
<summary>해설</summary>

건전성 정리는 각 코드의 결과를 같은 성공 스택 `some [PLDeep.TB3.eval ρ e]`에 연결한다. 첫 등식 뒤에 두 번째 등식을 뒤집어 이어 붙이면 코드끼리의 등식을 얻는다.

검증된 증명은 [lean/PLDeep/Workbook/TB5.lean](../lean/PLDeep/Workbook/TB5.lean)의 `exercise7`에 있다.

</details>

## 8. Lean 증명 · ★3

<details>
<summary>문항</summary>

두 코드의 기호 실행 결과가 어떤 공통 초기 기호 스택에서 같다고 하자. 그 스택을 구체화하여 양쪽 코드를 실행하면 모든 환경에서 같은 결과를 얻음을 Lean으로 증명하라. 기호 실행의 공통 결과가 실패인 경우도 명제에 포함하라.

```lean
-- theorem exercise8 : ∀ (ρ : PLDeep.TB3.Env) (c d : List PLDeep.TB3.Instr) (s : List PLDeep.TB3.Expr), PLDeep.TB5.symbolic c s = PLDeep.TB5.symbolic d s → PLDeep.TB5.run ρ c (List.map (PLDeep.TB3.eval ρ) s) = PLDeep.TB5.run ρ d (List.map (PLDeep.TB3.eval ρ) s)
-- 증명 빈칸. 위 정리의 증명항을 작성한다.
```

</details>

<details>
<summary>힌트</summary>

`PLDeep.TB5.symbolicSound`로 양쪽을 기호 결과의 구체화로 바꾼 뒤 주어진 등식을 사용하라.

</details>

<details>
<summary>해설</summary>

각 구체 실행은 건전성에 의해 해당 기호 실행 결과에 평가 매핑을 적용한 값과 같다. 이 매핑은 `Option` 전체에 적용되므로 실패면 실패로 남는다. 가정으로 두 기호 결과를 맞춘 뒤 두 번째 건전성 등식을 역방향으로 사용한다.

검증된 증명은 [lean/PLDeep/Workbook/TB5.lean](../lean/PLDeep/Workbook/TB5.lean)의 `exercise8`에 있다.

</details>
