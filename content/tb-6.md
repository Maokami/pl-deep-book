# 연구 프로젝트: 작은 검증 컴파일러

<!-- vnext-upgrade:top-start -->

:::chapter-guide
*이 장에서.* Part III · TB 심화 연구 트랙 (6/6장 · 완결 프로젝트). [TB-3](tb-3.md)의 작은걸음 전이 기계와 [TB-5](tb-5.md)의 함수형 실행기·번역 검증기를 하나의 검증 컴파일러 프로젝트로 통합해, 계속 코드·하단 스택 보존 정리(`compileSuffix`, `compilerCorrect`), 기본 컴파일러의 검증기 자동 통과(`validatesCompiler`), 상수 접기 최적화 컴파일러 정확성(`optimizedCorrect`), 결정적 작은걸음 경로와 함수 실행의 일치(`targetDeterministic`, `targetRunPath`)를 완결한다.

*선수 지식.* [TB-3 합성적 의미론과 시뮬레이션](tb-3.md)의 `compile`, `Target`, `Star`와 [TB-5 검증된 컴파일과 번역 검증](tb-5.md)의 `run`, `normalize`, `symbolic`, `validate`를 직접 import해 사용한다.

*이어지는 내용.* 이 장으로 43장 본편 여정이 완결된다. 명령 확장·최대 스택 깊이 상한·분기 오프셋 컴파일 등 연구 프로젝트 확장은 별책 연습과 [`FinalLab.lean`](../lean/PLDeep/Labs/FinalLab.html)으로 이어진다.
:::

**Lean 4** · [`PLDeep.TB6`](../lean/PLDeep/TB6.html) ([`.lean`](../lean/PLDeep/TB6.lean) · 선언 9개 · `sorry` 0) · [연습 답안](../lean/PLDeep/Solutions/TB6.html) · [별책 추가 연습](../workbook/tb-6.md)

:::key-terms
| 용어 | 기호 | 핵심 의미 | Lean 4 형식화 |
| --- | --- | --- | --- |
| 계속 코드 일반화 (continuation suffix) | $\mathsf{run}_\rho(\mathsf{compile}(e) \mathbin{++} k, s) = \mathsf{run}_\rho(k, \mathsf{eval}_\rho(e) :: s)$ | 번역된 코드 뒤에 임의 명령 리스트 $k$가 붙어도 값 하나만 얹고 $k$로 정확히 진입 | `compileSuffix`, `symbolicSuffix` |
| 스택 하단 보존 (bottom-stack preservation) | $\forall s,\; \mathsf{run}_\rho(\mathsf{compile}(e), s) = \mathsf{some}(\mathsf{eval}_\rho(e) :: s)$ | 기존 스택 $s$의 값을 파괴하거나 더럽히지 않고 꼭대기에 결과 하나만 추가 | `compilerCorrect` ($k = []$) |
| 최적화 패스 합성 (optimizing pass composition) | $\mathsf{compileFolded}(e) := \mathsf{compile}(\mathsf{normalize}(e))$ | 소스 정규화 건전성과 기본 컴파일러 정확성 두 정리를 합성해 최적화 코드 검증 | `compileFolded`, `optimizedCorrect` |
| 작은걸음-함수 동치 (relational-functional bridge) | $a \to_{T,\rho}^* b \Rightarrow \mathsf{run}_\rho(a.1, a.2) = \mathsf{run}_\rho(b.1, b.2)$ | 결정적 전이 경로를 따라 함수 실행 결과가 불변임을 보여 두 의미론을 통합 | `targetDeterministic`, `targetRunStep`, `targetRunPath` |
:::

<!-- vnext-upgrade:top-end -->

## 이 장에서 할 일

앞 장에서 만든 전방 시뮬레이션과 번역 검증기를 한 프로젝트에 연결한다. 자연수 식을 스택 기계 명령으로 컴파일하고, 어떤 초기 스택에 두어도 기존 값을 보존하면서 천장에 결과 하나를 올린다는 정리를 증명한다. 이후 상수 접기 최적화를 합성하고, 실행 함수와 작은걸음 실행의 결과가 맞는지 확인한다. 트랙 B의 프로젝트는 여러 주에 걸쳐 반복할 수 있다. 한 주 10시간을 기준으로 2시간은 문법과 명세, 2시간은 코드 이어 붙이기와 손계산, 2시간은 증명의 양화, 3시간은 Lean과 연습, 1시간은 최적화와 추가 기능의 검증 범위를 기록하는 데 쓴다.

## 원리

<!-- vnext-upgrade:principles-top-start -->

**작은 예로 먼저 보기.** $\rho(0)=10$, 초기 하단 스택 $s=[99,78]$, 계속 코드 $k=[\mathsf{push}\,1, \mathsf{sub}]$에서 $e = x_0 - (6 - 2)$를 보자. 최적화 전 코드는 5단계로 $[6, 99, 78]$을 만든 뒤 $k$로 넘어가 $[5, 99, 78]$에 도달하고, `compileFolded e`인 `load 0; push 4; sub`는 3단계 만에 똑같은 중간 경계 $[6, 99, 78]$을 만들어 $k$에 넘긴다. 하단 $[99,78]$은 두 실행 내내 손상되지 않고 그대로 보존된다.

:::annotated-formula 계속 코드·스택 일반화 컴파일 정확성과 최적화 합성 (`compileSuffix`, `optimizedCorrect`)
$$
\underbrace{\mathsf{run}_\rho(\mathsf{compile}(e) \mathbin{++} \mathit{tail},\; s) = \mathsf{run}_\rho(\mathit{tail},\; \mathsf{eval}_\rho(e) :: s)}_{\text{\texttt{compileSuffix} (식 귀납, $\forall \mathit{tail}, s$)}} \;\xrightarrow{\mathit{tail}=[],\; e \mapsto \mathsf{normalize}(e)}\; \underbrace{\mathsf{run}_\rho(\mathsf{compileFolded}(e),\; s) = \mathsf{some}(\mathsf{eval}_\rho(e) :: s)}_{\text{\texttt{optimizedCorrect} (\texttt{compilerCorrect} + \texttt{normalizeSound})}}
$$
1. **두 귀납 가설의 연쇄 배선 (`sub l r`)**: `(compile l ++ compile r ++ [sub]) ++ tail`을 `compile l ++ (compile r ++ (sub :: tail))`로 다시 묶으면, `ihL`이 왼쪽 코드를 처리해 스택을 `eval ρ l :: s`로 바꾸고 `ihR`가 그 새 스택 위에서 오른쪽 코드를 처리해 `eval ρ r :: eval ρ l :: s`를 `sub :: tail` 앞에 정확히 놓는다.
2. **계속 코드 실패까지 포함하는 강한 등식**: 우변 `run ρ tail (eval ρ e :: s)`가 `none`이어도 좌변이 똑같이 `none`이 되며, `tail = []`를 대입하는 순간 `run ρ [] _ = some _`으로 컴파일 구간의 무실패 종료(`compilerCorrect`)가 도출된다.
3. **모듈식 검증 파이프라인 (`optimizedCorrect`, `validatesCompiler`)**: 최적화 컴파일러는 귀납을 다시 돌지 않고 `compilerCorrect`와 `normalizeSound` 두 줄(`rw`)로 증명되며, 같은 접미 귀납을 기호 스택에 적용한 `symbolicSuffix`는 `validate e (compile e) = true`를 즉시 산출한다.
:::

:::diagram tb-6-stack-compiler
`compile (l - r) ++ tail`을 임의의 하단 스택 `s`에서 실행할 때 왼쪽 식 평가 후 `eval l :: s`, 오른쪽 식 평가 후 `eval r :: eval l :: s`, `sub` 실행 후 `(eval l - eval r) :: s`를 거쳐 계속 코드 `tail`로 정확히 이어지는 스택 불변식(`compileSuffix`).
:::

<!-- vnext-upgrade:principles-top-end -->

### 문법, 환경, 명령

[TB-3](tb-3.md)의 소스 식 $e$는 자연수 리터럴 $n$, 변수 $x$, 두 식의 차 $l-r$을 갖는다. 변수 번호는 자연수이고 환경 $\rho$는 모든 변수 번호에 값을 준다. 따라서 조회에는 실패가 없고 평가 함수 $\mathsf{eval}_\rho$는 항상 값을 돌려준다. 뺄셈은 수학적 자연수에서 하는 절단 뺄셈이다. 음수가 될 차이를 계산하면 0이다. 소스 식과 변수 값을 바꿔서 더 풍부한 정수 모델을 만들 수 있지만, 그때 타깃 명령이 수행하는 뺄셈과 최적화의 상수 계산도 같은 산술로 맞춘다.

스택은 리스트이고 책에서는 가장 왼쪽이 꼭대기다. 타깃 `push n`은 리터럴을, `load x`는 환경의 $\rho(x)$를 올린다. `sub`는 $r::l::s$에서 $(l-r)::s$로 바꾼다. 앞의 $r$이 오른쪽 피연산자인 이유는 왼쪽을 먼저 평가하고 오른쪽을 다음에 평가하기 때문이다. 코드가 없으면 스택을 반환하고, `sub` 피연산자가 두 개 미만이면 실행 함수 $\mathsf{run}$은 실패한다. 작은걸음 의미에서는 그 상태에서 뺄셈 전이가 없고 아직 명령도 남아 있으므로 정지한 잘못된 상태(stuck state)다. 성공 명세에서 이런 중간 실패가 발생할 수 없음을 확인하게 된다.

컴파일러는 리터럴과 변수를 대응 명령 하나로 보내며 $l-r$은 $\mathsf{compile}(l)\mathbin{++}\mathsf{compile}(r)\mathbin{++}[\mathsf{sub}]$가 된다. 소스 평가 순서와 타깃의 스택 순서를 계약에 적어 두고 처음에는 상수만 있는 차에서도 피연산자가 반대로 들어가지 않는지 확인하자. 새 기능을 추가할 때도 소스 평가와 타깃 실행을 정의한 뒤 정확성 정리의 문장을 먼저 쓴다. 명세가 부족하면 증명에 필요한 귀납 가정을 얻을 수 없다.

### 계속 코드와 스택의 일반화

최종 요구는 임의의 환경 $\rho$와 스택 $s$에서 식 번역의 실행이 성공하고 출력이 $\mathsf{eval}_\rho(e)::s$라는 것이다. 증명은 더 강한 계속 코드 명세로 한다. 임의의 뒤따르는 코드 $k$를 붙여 실행하면, 식 값을 스택에 올린 뒤 $k$만 실행한 것과 동일하다.

$$
\mathsf{run}_\rho(\mathsf{compile}(e)\mathbin{++}k,s)=
\mathsf{run}_\rho(k,\mathsf{eval}_\rho(e)::s).
$$

오른쪽이 성공한다는 제약도 두지 않는다. 뒤따르는 코드에 피연산자가 부족하다면 왼쪽 전체 실행도 같은 방식으로 실패한다. 번역 구간 자체의 성공은 계속 코드를 비운 경우에서 확인한다. 일반 계속 코드에 대한 등식은 그 코드의 실행 결과와 전체 실행 결과를 대응시킨다. 리터럴과 변수에서 명령 하나를 실행하면 바로 오른쪽 식으로 계산된다. 차 $l-r$에서는 연결의 결합 법칙을 써서 왼쪽 코드와 그 뒤의 코드를 분리한다. $l$에 대한 귀납 가정에 초기 스택 $s$와 계속 코드 $\mathsf{compile}(r)\mathbin{++}[\mathsf{sub}]\mathbin{++}k$를 준다. 그 결과 $r$의 코드가 $\mathsf{eval}_\rho(l)::s$에서 시작한다. 이제 $r$에 대한 귀납 가정에 이 스택과 $[\mathsf{sub}]\mathbin{++}k$를 주면 스택 위부터 $\mathsf{eval}_\rho(r)$와 $\mathsf{eval}_\rho(l)$이 차례로 들어간다. 마지막 명령 실행이 한 값으로 줄인 뒤 $k$를 실행하므로, 소스의 $\mathsf{eval}_\rho(l-r)$ 정의와 정확히 맞는다. 끝에 $k=[]$를 선택하면 컴파일 구간만의 정확성 정리가 나온다.

작은걸음 경로에서 같은 결론을 얻는 방법도 있다. 한 타깃 단계 $a\to b$에서 나가기 전의 명령 리스트와 스택을 실행하는 것과, 나간 뒤 새 코드와 스택을 실행하는 것은 같아야 한다. `push`, `load`, `sub` 생성자마다 실행 함수 정의를 한 번 펼치면 등식이 나온다. 경로 길이에 대해 귀납하면 $a\to^*b$에서도 같다. [TB-3](tb-3.md)이 준 컴파일된 코드의 종료 경로 뒤에는 명령이 없고 스택에 결과가 있으므로, 경로 등식으로 함수 실행의 성공 결과도 얻는다. 타깃 결정성은 같은 현재 코드의 맨 앞 명령과 피연산자 모양에서 다음 상태가 유일함을 보장한다. 결정성 정리와 경로 정리를 함께 확인하면 불필요하게 두 의미 정의의 계산이 일치한다고 가정하는 일을 피할 수 있다.

### 명령을 실행했을 때와 코드를 붙였을 때

함수식 실행기와 관계식 실행기를 한 번 더 비교해 보자. $\mathsf{Target}_\rho(a,b)$는 현재 구성이 $a$일 때 다음 구성이 $b$가 되는 규칙 하나의 유도다. 첫 명령이 푸시라면 그 유도에서 $a=(\mathsf{push}(n)::k,s)$와 $b=(k,n::s)$를 읽을 수 있다. 따라서 $a$로 실행 함수를 호출한 결과를 한 번 펼치면 $b$로 호출한 식이 나온다. 조회는 $n$ 대신 $\rho(x)$를 넣으면 같고, 뺄셈은 전이 유도가 이미 스택을 $r::l::s$의 모양으로 제한했으므로 실패 가지를 고려할 필요 없이 $(l-r)::s$를 얻는다. 이 세 등식이 `targetRunStep`의 기저다.

경로의 등식은 앞 등식을 반복 적용해 얻는다. 먼저 아무 전이도 없는 경로라면 두 실행기 호출의 입력이 똑같아서 반사성으로 닫힌다. 한 전이 이상이면 앞 전이에서 $a$의 실행 결과가 $b$의 실행 결과와 같고, 나머지 경로의 귀납 가정에서 $b$의 실행 결과가 끝 $z$의 실행 결과와 같음을 얻는다. 중간 항이 동일한 두 등식을 추이성으로 합치면 $a$와 $z$에서 같은 결과가 나온다. 이 방식은 경로가 도중에 끝난 유한 접두사에도 적용한다. 끝에 빈 코드가 있는 경우에만 그 결과를 정상 종료 스택으로 직접 읽을 수 있다. 따라서 유한 경로를 붙이는 정리와, 끝에 도달할 수 있는 상태가 어떤 모양인지 증명하는 컴파일 정리가 서로 다른 의무를 맡는다.

임의의 계속 코드 명세에는 경로 등식만으로 곧바로 얻지 못하는 내용도 있다. 번역한 식과 뒤따르는 코드를 하나의 코드로 놓았을 때, 식 부분의 실행 단계가 계속 코드에 있는 명령을 미리 사용하지 않음을 보여야 한다. 이 예는 전이가 매번 맨 앞 명령 하나만 소비하므로, 한 단계 전이의 양쪽 코드 뒤에 $k$를 붙여도 같은 전이 규칙을 적용할 수 있다. 빈 경로에는 그대로 빈 경로를 붙이고, 실제 단계는 하나씩 옮겨 가며 경로 귀납을 하면 전체 경로에서 계속 코드를 거치지 않고 보존된다. 마지막 상태의 앞 코드가 비었다면 남아 있는 것은 $k$뿐이다. 그 상태에 앞의 실행 함수 경로 등식을 적용하면 임의의 $k$가 실패하는 경우까지 포함한 함수 등식이 나온다. 기본 구현은 이 결론을 식 구조에 귀납해 직접 증명하며, 경로 증명으로도 같은 책임을 어디서 처리하는지 확인할 수 있다.

### 최적화와 검증기 연결

상수 접기는 [TB-5](tb-5.md)의 $\mathsf{normalize}(e)$를 사용한다. 리터럴과 변수에는 변화가 없고, 차의 양쪽을 정규화한 뒤 양쪽이 리터럴이면 빼기를 컴파일 시점에 수행한다. 그 외에는 정규화된 하위 식을 차로 묶는다. 최적화 컴파일러는 정규화 결과에 동일한 식 컴파일러를 적용한다. 처음 컴파일러의 정확성 정리를 $\mathsf{normalize}(e)$에 대입하면 실행 결과 스택의 맨 위는 $\mathsf{eval}_\rho(\mathsf{normalize}(e))$이다. 정규화의 의미 보존 정리로 그 값을 $\mathsf{eval}_\rho(e)$로 바꾼다. 이렇게 소스 내부의 최적화와 기계 코드의 생성은 두 개의 별도 정리로 연결된다.

기호 실행에서도 계속 코드 명세를 만들 수 있다. 이때는 기호 스택에 소스의 평가값 대신 정규화한 식을 올린다. 하위 식 둘을 실행한 다음 `sub`에서 `foldSub`를 실행하면 $\mathsf{normalize}$의 차 가지와 정확히 같은 식이 된다. 이 등식을 빈 기호 스택과 빈 계속 코드에 적용하면 정규화한 원식 하나가 남고, 원래 컴파일러의 승인 등식 `validate e (compile e) = true`를 얻는다. 최적화한 코드의 승인까지 주장하려면 정규화 결과에 다시 정규화를 적용해도 구조적으로 같다는 정리를 별도로 사용해야 한다. 검증기가 임의 후보에 대해 정밀한 의미 등식 결정기가 아니어도, 이 컴파일러가 생성한 코드가 승인된다는 성질을 따로 증명할 수 있다. 다른 최적화기가 보내는 결과도 같은 방식으로 증명할 수 있는지 확인하려면 그 최적화가 검증기의 정규형이 포착하는 규칙 안에 있는지 살펴야 한다.

<!-- vnext-upgrade:principles-bottom-start -->

| 비교 축 | 관계형 작은걸음 명세 (`TB3.compiledTrace`) | 함수형 계속 코드 명세 (`TB6.compileSuffix`) |
| --- | --- | --- |
| 실행 정의 형태 | 귀납 전이 관계 `Target ρ : Config → Config → Prop`의 폐포 `Star` | 전역 종료 계산 함수 `run ρ : List Instr → Stack → Option Stack` |
| 비결정성·막힘 표현 | 전이 부재(stuck)와 다중 분기 비결정성을 자연스럽게 표현 (`targetDeterministic` 별도 증명) | 함수 정의 자체가 결정성을 내장하며 막힘을 `none` 값으로 명시 반환 |
| 뒷코드 합성 방식 | 경로의 모든 상태 코드 뒤에 `tail`을 덧붙이는 프레임 보조정리가 추가로 필요 | 귀납 명제에 `++ tail`을 처음부터 넣어 `rw [ihL, ihR]` 두 번으로 즉시 합성 |
| 두 의미론의 연결 | `compiledTrace`가 정상 종료 도달 경로 존재를 공급 | `targetRunPath`가 `Star` 경로 양 끝의 `run` 등식을 이어 함수 결과와 일치시킴 |

<!-- vnext-upgrade:principles-bottom-end -->

## 작은 손계산과 유도

$\rho(0)=10$, $e=\mathsf{var}(0)-(6-2)$, 스택 $s=[99,78]$라 하자. 소스의 내부 차는 4, 바깥 차는 6이다. 컴파일러는 `load 0; push 6; push 2; sub; sub`를 낸다. 타깃 실행에서 스택은 $[10,99,78]$, $[6,10,99,78]$, $[2,6,10,99,78]$, $[4,10,99,78]$, $[6,99,78]$ 순이다. 계속 코드에 `push 1; sub`를 붙이면 마지막 두 단계에서 $[1,6,99,78]$을 거쳐 $[5,99,78]$이 된다. 정리 우변도 처음부터 $[6,99,78]$에 같은 계속 코드 두 개를 실행한 결과다.

최적화에서는 내부 차를 리터럴 4로 치환한다. 바깥 왼쪽은 변수라 바깥 차는 그대로 남는다. 코드가 `load 0; push 4; sub`로 줄어들며, 같은 스택에서 세 단계 뒤 $[6,99,78]$에 도달한다. 기호 실행이라면 `load 0`이 실제 값 10 대신 식 $\mathsf{var}(0)$을 올린다. 마지막 기호 결과는 $[\mathsf{var}(0)-4]$로 원래 식의 정규형과 같다. 환경에서 변수 0에 다른 값을 주더라도 동일한 기호 등식이 성립하고 이미 증명한 검증기 건전성이 모든 환경의 구체 계산을 보장한다.

스택 명세를 명령 리스트의 길이와 연결할 수도 있다. 소스의 리터럴과 변수 각각은 명령 한 개를 내고, 차는 양쪽 명령의 길이를 더한 뒤 한 개를 더한다. 따라서 이 모델에서 임시 스택 공간을 계산하려면 왼쪽 번역의 최대 깊이, 왼쪽 값을 보관한 채 오른쪽 번역을 하는 최대 깊이, 두 값을 하나로 바꾸는 뺄셈의 깊이를 따로 비교해야 한다. 입력 스택의 내용을 보존한다는 정리 자체가 최대 깊이를 주는 것은 아니다. 성능이나 스택 상한이 프로젝트 목표라면 소스 크기와 구체 스택 높이를 연결하는 정리를 별도로 추가한다.

관계형 실행만 사용한다면 계속 코드 정리를 다음과 같이 표현할 수 있다. $k$가 평가값을 얹은 스택 $V(e)::s$에서 최종 스택 $t$로 가는 경로가 주어졌다고 하자. 식 컴파일 코드의 실행 경로를 먼저 구하고 경로에 나오는 각 상태의 남은 코드 뒤에 $k$를 붙인다. 명령별 전이 규칙을 그대로 적용할 수 있으므로 이 새 경로도 유효하다. 이제 새 경로가 $(k,V(e)::s)$에서 끝나므로 주어진 계속 코드 경로와 연결하여 최종 스택 $t$를 얻는다. 여기서는 계속 코드가 실제로 정상 결과를 냈다는 경로가 전제다. 반면 실행 함수의 등식은 계속 코드가 막히는 경우까지 양변이 같은 실패를 반환한다는 조건을 함께 담는다. 타깃 언어에 비결정성이 생겨 함수 평가를 사용할 수 없으면 관계형 정리에서 허용하는 각 관찰과 경로의 양화 방향을 명시해야 한다.

### 프로젝트 확장의 기준 사례

스택 실행에 명령을 하나 추가할 때는 두 모형에 정의한 뒤 두 방향의 수정 지점을 간단한 예로 확인해 보자. 예로 리터럴 0을 올린 다음 최상단 값을 버리는 명령을 생각한다. 최소 입력은 빈 코드 또는 스택이 빈 채로 버리기 명령만 남은 상태다. 전자는 실행 결과가 그대로 성공해야 하고, 후자는 피연산자가 모자라 실패해야 한다. 스택이 $[0,99]$라면 버리기 명령 직후 $[99]$가 되며, 다음 명령이 있으면 그 스택으로 계속된다. 이 셋을 기준으로 전이 생성자, 실행 함수의 패턴, 전이 한 단계가 함수 결과를 보존하는 정리에서 같은 선택을 했는지 맞춰 볼 수 있다. 새 명령을 사용한 최적화가 기호 검증기에 들어간다면 기호 스택에서도 같은 길이 조건과 값의 보존을 확인한다.

식 컴파일에서 스택 사용량을 분석하는 프로젝트도 같은 프로그램으로 시작할 수 있다. 리터럴과 변수의 추가 깊이는 1이다. 차의 왼쪽 식이 최대 $L$개의 새 값을 쓰고, 오른쪽 식이 최대 $R$개의 새 값을 쓴다고 하자. 왼쪽을 마친 직후에는 기존 스택 위에 왼쪽 값 하나가 남아, 오른쪽 평가 구간은 원래 스택 위로 최대 $1+R$개를 사용한다. 뺄셈 시작 직전에는 값 두 개가 있고 직후에는 하나로 줄어든다. $R\ge1$인 가정 아래 둘의 최대치를 이미 $1+R$이 덮는다. 따라서 추가 깊이의 재귀식은 $\max(L,1+R)$이다. 식 $x-(6-2)$는 오른쪽 내부 차의 추가 깊이가 2여서 전체가 3까지 오른다. 손계산에서 스택 $[2,6,10,99,78]$의 길이가 처음의 2에서 5로 늘어난 순간과 맞는다. 이 상한을 형식화할 때는 종료 스택만 비교해서는 부족하므로, 실행 경로에서 만나는 모든 중간 스택의 높이를 귀납 명제에 넣는다.

## 반례와 가정

빈 스택 정확성만 귀납 가정으로 삼으면, 차를 번역할 때 오른쪽 코드가 이미 왼쪽 값이 들어간 스택에서 시작한다는 것을 다룰 수 없다. 더구나 특정 컴파일러가 빈 스택에서 맞았다는 테스트만으로 스택의 하단 보존까지 얻을 수 없다. 예를 들어 기존 스택을 지우고 원하는 값 하나를 올리는 명령을 타깃에 추가하는 경우, 빈 스택에서는 올바르게 보이지만 비어 있지 않은 스택에서는 계속 코드의 입력을 파괴한다. 임의의 스택을 양화한 정리는 이런 변경을 걸러낸다.

뺄셈 피연산자 순서를 확인하지 않으면 리터럴 8과 3의 경우에 타깃을 0으로 잘못 만들 수 있다. 퇴화한 입력 $e-e$나 양쪽이 0인 테스트만으로는 이 오류를 구별하지 못한다. 또 타깃에 분기와 점프를 넣을 때 지금과 같은 리스트 연결로 계속 코드의 위치를 설명할 수 있다고 가정하면 안 된다. 점프 대상이 절대 주소나 상대 오프셋에 의존한다면, 코드 배치와 실행 카운터가 어떤 정리의 인수인지 새로 명시해야 한다. 환경 갱신과 외부 효과를 더하는 경우에는 소스와 타깃이 같은 초기 환경을 읽는다는 전제 대신, 실행 사이의 저장 관계와 출력 트레이스 보존도 다룬다.

### 뒤 코드가 실패하는 가장 작은 예

식 리터럴 0을 빈 스택에서 실행한 다음, 계속 코드로 뺄셈 명령 하나를 둔다. 식 부분 직후에는 $[0]$이 있으므로 컴파일 구간은 정상적으로 실행됐다. 그러나 계속 코드의 뺄셈에는 두 번째 값이 없어 실패한다. 그러므로 임의의 뒤 코드를 붙인 전체 실행이 항상 성공한다는 식의 강한 정리는 틀린다. 올바른 등식의 오른쪽 $\mathsf{run}_\rho([\mathsf{sub}],[0])$도 같은 이유로 실패하므로 이어 실행의 등식에는 반례가 아니다. 이 예는 사용자에게 어떤 코드의 정상 실행을 약속하는지 결정할 때, 식 단독 보장과 뒤 코드에까지 적용되는 보장의 경계를 정확히 나누어 준다.

시작 스택을 $[4]$로 바꾸면 식 컴파일은 $[0,4]$을 만든다. 뒤 코드의 뺄셈은 $4-0$을 계산해서 최종 스택을 $[4]$로 만든다. 계속 코드가 기존 스택 값을 사용했으므로, 식의 값 하나를 유지하면서 원래 스택을 보존한다는 주장을 전체 결합 코드의 결과에 요구할 수는 없다. 그 보존은 식 부분이 끝난 시점의 상태에 관한 계약이다. 이후의 효과는 오른쪽의 $\mathsf{run}$에 적힌 계속 코드가 결정한다.

<!-- vnext-upgrade:scope-start -->

| 제거한 전제 | 증명에서 깨지는 지점 | 구체적 반례 |
| --- | --- | --- |
| 초기 스택을 **`s = []`로 고정**하고 귀납 시도 | `sub l r`의 오른쪽 식 `r`이 비어 있지 않은 스택 `[eval ρ l]`에서 시작해 `ihR` 적용 불가 | 기존 스택을 통째로 비우고 값 하나만 올리는 파괴적 명령도 빈 스택 명세는 통과해 버림 |
| 계속 코드 **`++ tail` 일반화 생략** (`run ρ (compile e) s`만 귀납) | `compile l ++ compile r ++ [sub]`의 앞부분 `compile l`만 따로 떼어 `run`을 계산할 규칙 부재 | 연결된 코드 중간에서 `compile l` 단독 정리를 `rw`로 밀어 넣을 수 없어 귀납 단계가 즉시 정지 |
| `sub`의 스택 팝 순서를 **`l :: r :: s`로 뒤집음** | `ihL`, `ihR` 직후 스택 `eval ρ r :: eval ρ l :: s`에서 `eval ρ r - eval ρ l`을 계산해 `rfl` 실패 | $e = 8 - 3$에서 소스는 $5$지만 타깃 `push 8; push 3; sub`가 $3 - 8 = 0$을 반환 |

<!-- vnext-upgrade:scope-end -->

## Lean 검증

<!-- vnext-upgrade:lean-start -->

**증명 전략.** 스택 컴파일러 증명의 핵심 기술은 **정리 문장 강화(strengthening the induction hypothesis)**다. 최종 목표 `compilerCorrect`에는 `tail`이 없지만, 직접 증명하려 하지 말고 `compile e ++ tail`과 임의 스택 `s`에 대한 `compileSuffix`를 먼저 세운 뒤 `induction e generalizing tail s`를 실행한다. 그러면 `sub l r` 분기에서 `List.append_assoc`과 `List.singleton_append`로 리스트 괄호만 오른쪽으로 정리했을 때 `rw [ihL, ihR]`와 `rfl`만으로 증명이 끝난다. 똑같은 패턴을 기호 실행 `symbolic`에 복제하면 `symbolicSuffix`와 `validatesCompiler`가 그대로 따라 나오고, 최적화 정리는 새 귀납 없이 기존 정리들의 대수적 합성(`rw`)으로 마감한다.

**검증된 선언 (`PLDeep.TB6`)** · [`compileSuffix`](../lean/PLDeep/TB6.lean#compileSuffix) · [`compilerCorrect`](../lean/PLDeep/TB6.lean#compilerCorrect) · [`symbolicSuffix`](../lean/PLDeep/TB6.lean#symbolicSuffix) · [`validatesCompiler`](../lean/PLDeep/TB6.lean#validatesCompiler) · [`compileFolded`](../lean/PLDeep/TB6.lean#compileFolded) · [`optimizedCorrect`](../lean/PLDeep/TB6.lean#optimizedCorrect) · [`targetDeterministic`](../lean/PLDeep/TB6.lean#targetDeterministic) · [`targetRunStep`](../lean/PLDeep/TB6.lean#targetRunStep) · [`targetRunPath`](../lean/PLDeep/TB6.lean#targetRunPath)

<!-- vnext-upgrade:lean-end -->

[장 모듈](../lean/PLDeep/TB6.lean)은 `TB3`의 문법·컴파일·전이와 `TB5`의 실행·정규화·기호 실행을 재사용한다. 증명의 핵심인 아래 정리에서 `induction e generalizing tail s`가 뒤 코드와 스택을 바꿔 양쪽 귀납 가정을 쓰도록 한다. 리스트 단일 원소 연결은 `List.singleton_append`로 머리 명령을 드러낸다. 그 다음 첫 `rw`는 왼쪽 코드, 다음 `rw`는 오른쪽 코드 정리를 적용한다. 마지막 `rfl`에서 `sub` 명령과 소스 뺄셈이 같은 계산으로 줄어든다.

```lean
theorem compileSuffix (ρ : Env) (e : Expr) (tail : List Instr) (s : Stack) :
    run ρ (compile e ++ tail) s = run ρ tail (eval ρ e :: s) := by
  induction e generalizing tail s with
  | lit _ | var _ => rfl
  | sub l r ihL ihR =>
    simp only [compile, List.append_assoc, List.singleton_append]
    rw [ihL, ihR]
    rfl
```

`compilerCorrect`는 뒤 코드를 빈 리스트로 두고 `run`의 빈 코드 규칙을 사용한다. `symbolicSuffix`는 같은 귀납에서 기호 스택과 정규화를 사용하고, `validatesCompiler`는 이를 검증기 정의에 대입한다. `optimizedCorrect`에서 최적화 컴파일 함수부터 펼친 뒤 일반 컴파일 정확성과 정규화 건전성을 한 번씩 쓴다. `targetRunStep`과 `targetRunPath`는 같은 기계가 가진 함수와 관계의 실행 결과를 연결한다. 아래 정리는 경로를 첫 단계와 나머지로 나누어 등식을 합성한다.

```lean
theorem targetRunPath {ρ : Env} {a b} (h : Star (Target ρ) a b) :
    run ρ a.1 a.2 = run ρ b.1 b.2 := by
  induction h with
  | nil => rfl
  | cons first _ ih => exact (targetRunStep first).trans ih
```

## 연습

<!-- vnext-upgrade:board-start -->

:::proof-exercise 칠판 증명 과제 · 계속 코드·스택 일반화를 이용한 `compileSuffix`와 `optimizedCorrect` 완전 증명
$\mathsf{compile}(l-r) = \mathsf{compile}(l) \mathbin{++} \mathsf{compile}(r) \mathbin{++} [\mathsf{sub}]$와 $\mathsf{run}_\rho(\mathsf{sub}::k,\; r::l::s) = \mathsf{run}_\rho(k,\; (l-r)::s)$를 사용하여, (1) 모든 $e, \mathit{tail}, s$에 대해 $\mathsf{run}_\rho(\mathsf{compile}(e) \mathbin{++} \mathit{tail}, s) = \mathsf{run}_\rho(\mathit{tail}, \mathsf{eval}_\rho(e) :: s)$임을 증명하고, (2) 이로부터 $\mathsf{normalize}$의 건전성을 결합해 $\mathsf{run}_\rho(\mathsf{compile}(\mathsf{normalize}(e)), s) = \mathsf{some}(\mathsf{eval}_\rho(e) :: s)$를 유도하라.

<details><summary>힌트</summary>

$l - r$ 단계에서 $\mathrm{IH}_l$에 넘길 $(\mathit{tail}_1, s_1)$과 $\mathrm{IH}_r$에 넘길 $(\mathit{tail}_2, s_2)$ 쌍을 각각 명시적으로 적고, 마지막에 $\mathit{tail} = []$를 먼저 대입한 뒤 $e$ 자리에 $\mathsf{normalize}(e)$를 대입하라.

</details>

<details><summary>증명 개요</summary>

1. 식 $e$에 귀납하되 $P(e) := \forall \mathit{tail}\,s,\; \mathsf{run}_\rho(\mathsf{compile}(e)\mathbin{++}\mathit{tail}, s) = \mathsf{run}_\rho(\mathit{tail}, \mathsf{eval}_\rho(e)::s)$로 세운다; 리터럴과 변수는 `run` 한 단계 정의로 즉시 성립한다.
2. 차 $l-r$에서 리스트 결합법칙으로 코드를 $\mathsf{compile}(l) \mathbin{++} (\mathsf{compile}(r) \mathbin{++} (\mathsf{sub} :: \mathit{tail}))$로 묶고, $\mathrm{IH}_l$에 $(\mathsf{compile}(r) \mathbin{++} (\mathsf{sub}::\mathit{tail}),\; s)$를, 이어 $\mathrm{IH}_r$에 $(\mathsf{sub}::\mathit{tail},\; \mathsf{eval}_\rho(l)::s)$를 적용하면 $\mathsf{run}_\rho(\mathsf{sub}::\mathit{tail},\; \mathsf{eval}_\rho(r)::\mathsf{eval}_\rho(l)::s) = \mathsf{run}_\rho(\mathit{tail},\; \mathsf{eval}_\rho(l-r)::s)$가 된다 (`compileSuffix`).
3. $\mathit{tail} = []$를 대입해 $\mathsf{compilerCorrect}$를 얻은 뒤 $e := \mathsf{normalize}(e)$에 적용하고 `normalizeSound`로 $\mathsf{eval}_\rho(\mathsf{normalize}(e)) = \mathsf{eval}_\rho(e)$를 치환해 닫는다 (`optimizedCorrect`).

</details>
:::

<!-- vnext-upgrade:board-end -->

1. 처음부터 스택이 $[17]$일 때 $3-9$의 코드와 최종 스택을 적어라.

<details><summary>해설</summary>

`push 3; push 9; sub`를 실행한다. 중간 스택은 $[3,17]$과 $[9,3,17]$이고, 절단 뺄셈으로 최종은 $[0,17]$이다.

</details>

2. 차의 증명에서 오른쪽 하위 식의 귀납 가정에 실제로 넣는 스택과 꼬리 코드를 적어라.

<details><summary>해설</summary>

스택은 $\mathsf{eval}_\rho(l)::s$, 꼬리는 $[\mathsf{sub}]\mathbin{++}k$이다. 왼쪽 귀납 가정으로 왼쪽 코드의 효과를 먼저 처리한 뒤에 이 스택이 나온다.

</details>

3. 새 덧셈 식을 추가한다면 계속 코드 명세의 덧셈 가지에서 무엇을 바꾸어야 하는가?

<details><summary>해설</summary>

컴파일에서 `add`를 두 하위 코드의 뒤에 붙인다. 스택 의미는 두 수를 읽어 합을 올려야 한다. 두 귀납 가정을 쓰는 방식은 유지되고 마지막 계산만 소스의 덧셈과 맞춘다. 뺄셈의 순서를 우연히 맞추려고 덧셈만 테스트하면 피연산자 순서 실수를 발견할 수 없다.

</details>

4. 원래 컴파일러의 검증 성공을 증명할 때 모든 환경을 기호 실행에 입력해야 하는가?

<details><summary>해설</summary>

기호 실행은 환경을 읽는 대신 변수 식을 올려 모든 환경을 포괄한다. 검증 성공 정리는 기호 값의 구조 등식이고, 의미 건전성 정리에서만 임의의 환경으로 그 값을 구체화한다.

</details>

5. Lean에서 최적화 코드가 임의 스택 아래의 값을 보존하는 예를 보이고, 경로 정리로 같은 결과를 도출하는 방법도 확인하라.

<details><summary>해설</summary>

첫 증명은 `optimizedCorrect`에 구체 소스와 임의 스택을 적용한다. 둘째 증명은 `compileFolded e`를 정규화된 식의 일반 컴파일로 펼친다. 정규화된 식에 `compiledTrace`를 적용하여 경로를 얻고, `targetRunPath`로 실행 등식을 만든다. 마지막 빈 코드를 계산하고 스택 꼭대기를 `normalizeSound`로 원래 식의 값과 일치시킨다. [Lean 답안](../lean/PLDeep/Solutions/TB6.lean)

</details>

6. 코드 길이가 같아도 스택 사용량이 다를 수 있는 두 식을 찾아라.

<details><summary>해설</summary>

세 리터럴을 $((9-4)-2)$와 $(9-(4-2))$로 묶는다. 두 코드에는 푸시 셋과 뺄셈 둘이 있어 길이는 5다. 첫 식에서는 앞 차이가 계산되어 값 하나만 남은 뒤 2를 푸시하므로 초기 스택 위로 최대 둘이 들어간다. 둘째 식에서는 9를 보관한 채 4와 2를 연달아 푸시하므로 최대 셋이 들어간다. 코드 길이 보조정리만으로는 이 차이를 얻지 못한다.

</details>

[별책 TB-6 추가 연습](../workbook/tb-6.md)

## 용어풀이

| 용어 | 원어 | 한 줄 뜻 |
| --- | --- | --- |
| 정확성 명세 | correctness specification | 컴파일 전후 실행 결과가 만족해야 할 수학적 관계. |
| 계속 코드 | continuation code | 번역한 코드가 끝난 뒤 뒤따라 실행되는 명령 목록. |
| 스택 하단 보존 | stack preservation | 식 평가가 기존 스택을 유지한 채 결과를 꼭대기에 추가하는 성질. |
| 결정적 전이 | deterministic transition | 한 상태에 대해 가능한 다음 상태가 둘 이상으로 갈라지지 않는 전이. |
| 정규화 | normalization | 의미를 보존하며 정한 규칙에 따라 식을 표준화하는 계산. |

## 출처와 더 읽기

- 공개 PL 교재 *Programming Languages*, 부록 A.1의 정리 A.1.2와 따름정리 A.1.4. 스택 실행과 코드 위치를 구분한 식 컴파일 증명. [저장소](https://github.com/Maokami/programming-languages/blob/main/verso/PLBook/AppA1.lean)
- Tobias Nipkow, Gerwin Klein, *Concrete Semantics*, §3.3의 산술식 스택 컴파일과 §8.3의 프로그램 카운터를 사용하는 컴파일. 임의의 초기 스택을 사용하는 정확성 정리를 대조한다. [저자 공개본](https://concrete-semantics.org/concrete-semantics.pdf)
- Xavier Leroy, *A Formally Verified Compiler Back-end*, 2009, Journal of Automated Reasoning. 중간 언어 표현의 연결과 시뮬레이션. [공개 저자본](https://arxiv.org/abs/0902.2137)

### 학습 점검

- [ ] 식 평가와 스택 실행에서 각각 환경과 초기 스택이 어디에 쓰이는지 적는다.
- [ ] 뺄셈의 왼쪽·오른쪽 피연산자와 계속 코드의 실행 순서를 유도한다.
- [ ] Lean의 `compilerCorrect`와 `targetRunPath`가 보장하는 실행의 형태를 구별한다.
- [ ] Leroy의 컴파일러에서 추가로 다뤄야 하는 상태와 관찰을 각각 하나씩 설명한다.
