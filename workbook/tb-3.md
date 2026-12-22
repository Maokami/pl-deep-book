# TB-3 합성적 의미론과 시뮬레이션 · 추가 연습

[본편 TB-3](../content/tb-3.md)

## 1. 손 계산·유도 · ★2

<details>
<summary>문항</summary>

식 e에 포함된 차 노드의 수를 d(e)라 하자. 모든 식 e에 대해 소스 작업 크기 workSize e와 타깃 코드 길이의 차가 d(e)임을 구조 귀납으로 증명하라. 두 크기의 차를 뺄셈 없이 표현하라.

</details>

<details>
<summary>힌트</summary>

차 노드 하나가 작업 크기에는 2를, 코드 길이에는 1을 더한다.

</details>

<details>
<summary>해설</summary>

보일 식은 workSize e = length(compile e) + d(e)이다. 리터럴과 변수는 작업 크기와 코드 길이가 모두 1이고 차 노드가 없으므로 성립한다. e = l−r이면 작업 크기는 workSize l + workSize r + 2이다. 두 귀납 가정을 대입하고 덧셈을 재배열하면 (length(compile l) + length(compile r) + 1) + (d(l) + d(r) + 1)이 된다. 첫 괄호는 번역에 붙는 마지막 sub를 포함한 코드 길이이고, 둘째 괄호는 루트까지 포함한 차 노드의 수다.

</details>

## 2. 손 계산·유도 · ★2

<details>
<summary>문항</summary>

작업을 위에서부터 실행할 때 스택 부족만 검사하는 다음 절차를 생각하자. 높이 h에서 eval 작업은 h를 h+1로 바꾸고, 결과 뺄셈 작업은 h≥2일 때만 허용하며 h를 h−1로 바꾼다. 작업 리스트 k와 초기 스택 s에 대해 이 검사가 통과할 필요충분조건이 소스가 (k,s)에서 빈 작업 리스트에 도달할 수 있다는 것임을 증명하라.

</details>

<details>
<summary>힌트</summary>

eval 작업이 앞에 있을 때 본문의 평가 경로와 소스 전이의 결정성을 함께 써라.

</details>

<details>
<summary>해설</summary>

k에 대해 귀납하되 초기 스택은 임의로 둔다. 빈 리스트에서는 검사와 종료가 둘 다 즉시 성립한다. 첫 작업이 eval e라면 본문의 평가 경로로 꼬리 작업과 높이 |s|+1인 스택에 도달한다. 소스 전이는 첫 작업과 스택으로 유일하게 결정되고 빈 작업 상태에는 전이가 없으므로, 어떤 종료 경로도 이 평가 경로를 접두 경로로 따라야 한다. 따라서 종료 가능성은 그 꼬리 상태에서의 종료 가능성과 동치이며, 귀납 가정으로 높이 |s|+1에서의 검사와 동치다. 첫 작업이 결과 뺄셈이면 높이 0 또는 1에서는 전이가 없으므로 검사와 종료가 모두 실패한다. 높이가 2 이상이면 유일한 전이가 꼬리 작업과 높이 |s|−1인 스택으로 가므로, 귀납 가정이 검사와 종료의 동치를 준다.

</details>

## 3. 손 계산·유도 · ★3

<details>
<summary>문항</summary>

초기 상태 t₀에서 정상 종료 상태 f까지 길이 n인 경로가 있는 결정적 타깃 체계를 생각하자. 정상 종료 상태에는 나가는 전이가 없다. t₀에서 출발하는 모든 유한 경로가 주어진 경로의 접두 경로이며, 더 연장할 수 없는 실행은 정확히 n단계에서 f로 끝남을 증명하라.

</details>

<details>
<summary>힌트</summary>

두 경로 모두 첫 단계가 있다면 결정성으로 그 도착점이 같다.

</details>

<details>
<summary>해설</summary>

주어진 종료 경로의 길이 n에 대해 귀납한다. n=0이면 t₀=f이고 나가는 전이가 없으므로 가능한 경로는 빈 경로뿐이다. n>0이면 비교할 경로가 비어 있을 때는 즉시 접두 경로다. 비어 있지 않으면 결정성에 의해 첫 단계의 도착점이 두 경로에서 같고, 그 점에서 귀납 가정을 적용하면 나머지도 접두 경로다. 따라서 n보다 짧은 경로는 주어진 경로의 다음 단계로 연장되고, n단계 경로는 f에서 끝나 연장할 수 없다. 무한 실행도 있다면 길이 n+1의 접두 경로를 가져야 하므로 불가능하다.

</details>

## 4. 반례 찾기 · ★2

<details>
<summary>문항</summary>

상태 번역을 관계로 쓰면 타깃의 한 단계를 항상 소스의 정확히 한 단계로 되돌려 맞출 수 있다는 주장에 반례를 들어라. 타깃 시작 상태는 실제 소스 상태를 번역한 것이어야 한다.

</details>

<details>
<summary>힌트</summary>

차 평가의 첫 소스 단계는 타깃 명령을 소비하지 않는다.

</details>

<details>
<summary>해설</summary>

소스 시작 상태를 ([eval(5−2)], [])로 둔다. 타깃 시작 상태는 ([push 5, push 2, sub], [])이며, 한 번 전이하면 ([push 2, sub], [5])가 된다. 소스의 유일한 한 단계는 ([eval 5, eval 2, 결과 뺄셈], [])로의 분해다. 이 새 소스 상태의 번역은 여전히 타깃 시작 상태이므로 타깃의 도착점에 대응하지 않는다. 소스에서 분해에 이어 리터럴 평가까지 두 단계 진행하면 비로소 그 도착점에 대응한다.

</details>

## 5. 반례 찾기 · ★3

<details>
<summary>문항</summary>

빈 타깃 경로를 매칭할 때마다 자연수 순위가 감소한다면, 무한 소스 실행의 매칭 타깃 실행은 관찰 사건도 무한히 많이 낸다는 주장에 반례를 들어라. 두 체계는 결정적이고 단계별 라벨이 보존되어야 한다.

</details>

<details>
<summary>힌트</summary>

전이를 밟는 것과 비어 있지 않은 라벨을 내는 것은 별개다.

</details>

<details>
<summary>해설</summary>

소스는 초기 상태 s에서 s로 가는 빈 라벨 전이 하나만, 타깃은 초기 상태 t에서 t로 가는 빈 라벨 전이 하나만 가진다. 두 상태 모두 비종료 상태이고 R={(s,t)}로 둔다. 매 소스 단계를 타깃의 한 단계로 매칭하므로 라벨은 같고 두 체계는 결정적이다. 순위를 항상 0으로 두어도 빈 경로를 매칭하는 경우가 없기에 감소 조건은 성립한다. 그러나 매칭 타깃 실행은 무한히 전이하면서도 사건은 하나도 내지 않는다.

</details>

## 6. Lean 증명 · ★1

<details>
<summary>문항</summary>

임의 환경과 스택 꼬리에서 sub 명령 하나가 위쪽 값 r과 그 아래 값 l을 소비하고 l−r을 올리는 타깃 경로를 증명하라. 뒤에 남은 코드 cs는 그대로 보존해야 한다.

```lean
-- theorem exercise6 : ∀ (ρ : PLDeep.TB3.Env) (cs : List PLDeep.TB3.Instr) (l r : Nat) (s : PLDeep.TB3.Stack), PLDeep.TB3.Star (PLDeep.TB3.Target ρ) (PLDeep.TB3.Instr.sub :: cs, r :: l :: s) (cs, (l - r) :: s)
-- 증명 빈칸. 위 정리의 증명항을 작성한다.
```

</details>

<details>
<summary>힌트</summary>

뺄셈 전이 하나 뒤에 빈 경로를 붙여라.

</details>

<details>
<summary>해설</summary>

Target.subtract가 주어진 스택과 코드에 정확히 맞는다. 도착점에서 시작하고 끝나는 Star.nil을 붙이면 원하는 경로가 된다.

검증된 증명은 [lean/PLDeep/Workbook/TB3.lean](../lean/PLDeep/Workbook/TB3.lean)의 `exercise6`에 있다.

</details>

## 7. Lean 증명 · ★2

<details>
<summary>문항</summary>

종료한 타깃 상태 ([],s)에서 시작하는 모든 유한 타깃 경로가 같은 상태에서 끝남을 증명하라.

```lean
-- theorem exercise7 : ∀ (ρ : PLDeep.TB3.Env) (s : PLDeep.TB3.Stack) (q : List PLDeep.TB3.Instr × PLDeep.TB3.Stack), PLDeep.TB3.Star (PLDeep.TB3.Target ρ) ([], s) q → q = ([], s)
-- 증명 빈칸. 위 정리의 증명항을 작성한다.
```

</details>

<details>
<summary>힌트</summary>

경로가 비어 있지 않다면 빈 코드에서 첫 전이가 가능해야 한다.

</details>

<details>
<summary>해설</summary>

경로 생성자를 나눈다. 빈 경로에서는 시작점과 끝점이 같아 반사성으로 끝난다. 비어 있지 않은 경로라면 첫 타깃 전이가 있어야 하지만, 타깃 전이의 세 생성자는 모두 시작 코드가 비어 있지 않을 것을 요구한다.

검증된 증명은 [lean/PLDeep/Workbook/TB3.lean](../lean/PLDeep/Workbook/TB3.lean)의 `exercise7`에 있다.

</details>

## 8. Lean 증명 · ★3

<details>
<summary>문항</summary>

임의의 두 작업 리스트 a, b에 대해, 먼저 작업을 연결해 낮추는 것과 각각을 낮춘 뒤 코드를 연결하는 것이 같음을 증명하라.

```lean
-- theorem exercise8 : ∀ (a b : List PLDeep.TB3.Work), PLDeep.TB3.lower (a ++ b) = PLDeep.TB3.lower a ++ PLDeep.TB3.lower b
-- 증명 빈칸. 위 정리의 증명항을 작성한다.
```

</details>

<details>
<summary>힌트</summary>

a에 대해 귀납하고, 머리 작업이 eval이면 리스트 연결의 결합 법칙을 써라.

</details>

<details>
<summary>해설</summary>

a가 비어 있으면 정의를 펼치는 것으로 충분하다. a의 머리가 eval e이면 귀납 가정으로 꼬리 번역을 분리한 뒤 compile e와 두 꼬리 코드 사이의 연결을 결합 법칙으로 정리한다. 머리가 결과 뺄셈이면 양변의 같은 sub 명령 뒤에서 귀납 가정을 적용한다.

검증된 증명은 [lean/PLDeep/Workbook/TB3.lean](../lean/PLDeep/Workbook/TB3.lean)의 `exercise8`에 있다.

</details>
