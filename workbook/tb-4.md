# TB-4 ITrees와 상호작용 의미론 · 추가 연습

[본편 TB-4](../content/tb-4.md)

## 1. 손 계산·유도 · ★2

<details>
<summary>문항</summary>

상태 A는 읽기를 요청한다. 거짓이면 다시 A로 가고, 참이면 상태 B로 간다. B는 7을 쓰고 상태 C로 가며, C는 4를 반환한다. A의 깊이 4 접두사를 구하고, 그 안에서 반환까지 보이는 응답열을 모두 적어라. 읽기의 자식은 거짓, 참 순으로 적는다.

</details>

<details>
<summary>힌트</summary>

A의 거짓 자식에는 A의 깊이 3 접두사가 들어간다.

</details>

<details>
<summary>해설</summary>

D를 cut으로 두자. A의 깊이 1 접두사는 read(D,D), 깊이 2 접두사는 read(read(D,D),write(7,D)), 깊이 3 접두사는 read(read(read(D,D),write(7,D)),write(7,ret(4)))이다. 깊이 4에서는 이 깊이 3 접두사를 거짓 자식에 붙이고, 참 자식에는 B의 깊이 3 접두사 write(7,ret(4))를 붙인다. 반환 노드까지는 마지막 읽기, 쓰기, 반환에 세 겹이 필요하므로 그 앞에 거짓 응답을 최대 한 번 넣을 수 있다. 따라서 반환까지 보이는 응답열은 [참]과 [거짓, 참]뿐이다.

</details>

## 2. 손 계산·유도 · ★2

<details>
<summary>문항</summary>

유한 접두사에서 바인드는 실제 ret(v) 잎만 후속 접두사 F(v)로 바꾸고 cut은 보존한다고 하자. P = read(ret(0),write(8,ret(1)))이고 F(v) = write(v+2,ret(v))이다. P를 먼저 바인드하고 깊이 2로 자른 결과와, P를 먼저 깊이 2로 자르고 바인드한 결과를 계산하라. 후자도 다시 깊이 2로 자르면 어떻게 되는가?

</details>

<details>
<summary>힌트</summary>

P의 두 반환 잎은 서로 다른 깊이에 있다.

</details>

<details>
<summary>해설</summary>

먼저 바인드하면 read(write(2,ret(0)),write(8,write(3,ret(1))))이고, 이를 깊이 2로 자르면 read(write(2,cut),write(8,cut))이다. 먼저 자르면 read(ret(0),write(8,cut))이다. 여기에 바인드하면 이미 cut으로 바뀐 참 가지에는 아무것도 붙지 않으므로 read(write(2,ret(0)),write(8,cut))이다. 이 결과에는 깊이 2 예산을 넘는 ret(0)이 남아 있다. 다시 깊이 2로 자르면 그 반환이 cut으로 바뀌어 첫 결과와 같아진다.

</details>

## 3. 손 계산·유도 · ★3

<details>
<summary>문항</summary>

같은 관찰 서명을 가진 세 상태 모델 A, B, C가 있다. A와 B 사이의 강한 쌍시뮬레이션 R, B와 C 사이의 강한 쌍시뮬레이션 Q가 주어졌다. T(a,c)를 ‘R(a,b)와 Q(b,c)를 만족하는 B의 상태 b가 존재한다’로 정의한다. T가 강한 쌍시뮬레이션임을 한 겹 조건으로 유도하라.

</details>

<details>
<summary>힌트</summary>

후속 상태 쌍을 연결하는 증인은 가운데 상태 b의 후속 상태다.

</details>

<details>
<summary>해설</summary>

T(a,c)의 증인 b를 고른다. R과 Q의 한 겹 조건 때문에 a, b, c의 노드 종류는 같다. 반환이면 a와 b의 값, b와 c의 값이 같으므로 a와 c의 값도 같고 후속 의무는 없다. 내부 단계이면 각 후속 상태를 a′, b′, c′라 할 때 R(a′,b′)와 Q(b′,c′)를 얻으므로 b′를 증인으로 T(a′,c′)를 얻는다. 쓰기도 같은 방식으로 후속 관계를 얻고, 쓴 값은 가운데 값과 각각 같으므로 서로 같다. 읽기에서는 임의의 응답 x를 세 지속 함수 모두에 넣는다. R(kA(x),kB(x))와 Q(kB(x),kC(x))가 성립하므로 kB(x)를 증인으로 T(kA(x),kC(x))를 얻는다. 거짓과 참 모두에 이 논증이 적용되어 한 겹 조건이 닫힌다.

</details>

## 4. 반례 찾기 · ★2

<details>
<summary>문항</summary>

‘초기 큐 [거짓, 참]과 [참, 거짓]에서 최종 반환값·남은 큐·로그가 모두 같게 나오는 두 프로그램은, 길이 2인 모든 큐에서도 같은 결과를 낸다’의 반례를 만들어라. 두 프로그램 모두 매 실행에서 정확히 두 번 읽고 한 번 쓰며 0을 반환해야 한다.

</details>

<details>
<summary>힌트</summary>

검사한 두 큐에서는 두 응답이 항상 서로 다르다.

</details>

<details>
<summary>해설</summary>

P는 두 번 읽고 두 응답이 같으면 1, 다르면 0을 쓴 뒤 0을 반환한다. Q는 두 번 읽고 응답에 관계없이 0을 쓴 뒤 0을 반환한다. 주어진 두 큐에서는 응답이 서로 다르므로 둘 다 반환값 0, 빈 큐, 로그 [0]을 낸다. 그러나 [참, 참]에서는 P의 로그가 [1], Q의 로그가 [0]이다. 두 프로그램은 모든 경우에 요구된 읽기·쓰기 횟수와 반환값을 지킨다.

</details>

## 5. 반례 찾기 · ★2

<details>
<summary>문항</summary>

‘절단은 순서를 바꾸어도 결과가 같으므로 두 예산 중 큰 값으로 한 번 자른 것과 같다’라는 주장에 양의 예산만으로 반례를 들어라. 순서를 바꾸어도 같다는 부분까지 이 반례가 부정하는지도 설명하라.

</details>

<details>
<summary>힌트</summary>

작은 예산에서 사라진 반환을 큰 예산이 되살릴 수 있는지 보라.

</details>

<details>
<summary>해설</summary>

P = write(6,ret(2)), 예산은 1과 2로 잡는다. 깊이 2 절단은 P를 그대로 두고 깊이 1 절단은 write(6,cut)을 만든다. 2 뒤에 1을 적용하면 write(6,cut)이다. 1 뒤에 2를 적용해도 cut은 그대로이므로 write(6,cut)이다. 반면 큰 예산인 2로 한 번만 자르면 write(6,ret(2))이다. 따라서 이 반례는 큰 예산으로 한 번 자른다는 결론을 부정하지만, 두 절단의 순서를 바꾸어도 같다는 부분은 부정하지 않는다.

</details>

## 6. Lean 증명 · ★1

<details>
<summary>문항</summary>

임의의 상태 모델에서 시작 상태의 첫 관찰이 반환이라면, 모든 양의 깊이에서 접두사가 바로 그 반환임을 Lean으로 증명하라.

```lean
-- theorem exercise6 : ∀ (S : Type) (step : S → PLDeep.TB4.View S) (s : S) (v n : Nat), step s = PLDeep.TB4.View.ret v → PLDeep.TB4.observe step (n + 1) s = PLDeep.TB4.Prefix.ret v
-- 증명 빈칸. 위 정리의 증명항을 작성한다.
```

</details>

<details>
<summary>힌트</summary>

양의 깊이에서 observe를 한 번 펼친 뒤 첫 관찰에 대한 가정을 사용한다.

</details>

<details>
<summary>해설</summary>

깊이가 n+1이므로 observe는 step s를 검사한다. 주어진 등식으로 이를 ret v로 바꾸면 반환 가지가 선택된다. 이 가지에는 재귀 호출이 없어 남은 깊이 n과 관계없이 결과가 ret v이다.

검증된 증명은 [lean/PLDeep/Workbook/TB4.lean](../lean/PLDeep/Workbook/TB4.lean)의 `exercise6`에 있다.

</details>

## 7. Lean 증명 · ★2

<details>
<summary>문항</summary>

서로 다른 상태 타입을 쓰는 두 모델에서, 깊이 2 관찰이 같으면 깊이 1 관찰도 같음을 Lean으로 증명하라.

```lean
-- theorem exercise7 : ∀ (S T : Type) (f : S → PLDeep.TB4.View S) (g : T → PLDeep.TB4.View T) (s : S) (t : T), PLDeep.TB4.observe f 2 s = PLDeep.TB4.observe g 2 t → PLDeep.TB4.observe f 1 s = PLDeep.TB4.observe g 1 t
-- 증명 빈칸. 위 정리의 증명항을 작성한다.
```

</details>

<details>
<summary>힌트</summary>

깊이 2 등식의 양변에 같은 절단 함수를 적용한다.

</details>

<details>
<summary>해설</summary>

깊이 2 접두사 등식에 깊이 1 절단을 적용한다. 1≤2이므로 양쪽에 일관성 정리를 적용할 수 있다. 각각을 직접 얻은 깊이 1 관찰로 바꾸면 목표 등식이 된다.

검증된 증명은 [lean/PLDeep/Workbook/TB4.lean](../lean/PLDeep/Workbook/TB4.lean)의 `exercise7`에 있다.

</details>

## 8. Lean 증명 · ★3

<details>
<summary>문항</summary>

임의의 접두사 p에 같은 예산 n으로 두 번 절단해도 한 번 절단한 것과 같음을 Lean으로 증명하라. p가 상태 모델에서 생성되었다고 가정하지 않는다.

```lean
-- theorem exercise8 : ∀ (n : Nat) (p : PLDeep.TB4.Prefix), PLDeep.TB4.truncate n (PLDeep.TB4.truncate n p) = PLDeep.TB4.truncate n p
-- 증명 빈칸. 위 정리의 증명항을 작성한다.
```

</details>

<details>
<summary>힌트</summary>

n에 대해 귀납하되 p를 일반화해야 읽기의 두 자식에 귀납 가정을 각각 적용할 수 있다.

</details>

<details>
<summary>해설</summary>

예산이 0이면 양쪽이 cut이다. 예산이 양수이면 cut과 반환은 그대로 보존된다. 내부 단계와 쓰기는 생성자를 보존하며 자식에서만 작은 예산으로 절단하므로 귀납 가정 하나로 충분하다. 읽기는 두 자식에 각각 귀납 가정을 적용하면 된다. 증명에서는 생성자별 절단 규칙과 귀납 가정으로 양변을 단순화한다.

검증된 증명은 [lean/PLDeep/Workbook/TB4.lean](../lean/PLDeep/Workbook/TB4.lean)의 `exercise8`에 있다.

</details>
