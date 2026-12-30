# 표시 의미론과 효과 심화

<!-- vnext-upgrade:top-start -->

:::chapter-guide
*이 장에서.* Part III · 심화 연구 트랙 TB (2/6장). 예외 실패 직전까지의 외부 출력 로그를 보존하는 관찰 영역 $O = \mathsf{List}\,\mathsf{Nat} \times \mathsf{Option}\,\mathsf{Nat}$(`Observation`)을 정의하고, 표시 의미(`denote`)와 큰걸음 연산 의미(`Eval`)의 양방향 적합성(`sound`, `complete`, `adequate`) 및 순차 합성의 합성성(`Seq`, `bindObs`, `compositional`)을 증명하며 완전 추상성과 재귀 스트리밍 관찰의 경계를 세운다.

*선수 지식.* [M6-2 영역 이론과 고정점 의미론](m6-2.md)의 순서·고정점 해석과 [M6-3 모나드와 효과 의미론](m6-3.md)의 모나드 바인드 결합을 사용한다.

*이어지는 내용.* [TB-3 합성적 의미론과 시뮬레이션](tb-3.md)에서 작은걸음 전이계의 전방·후방 시뮬레이션과 정체(stuttering) 방지 척도로 컴파일러 번역 검증의 핵심 기법을 전개한다.
:::

**Lean 4** · [`PLDeep.TB2`](../lean/PLDeep/TB2.html) ([`.lean`](../lean/PLDeep/TB2.lean) · 선언 10개 · `sorry` 0) · [연습 답안](../lean/PLDeep/Solutions/TB2.html) · [별책 추가 연습](../workbook/tb-2.md)

:::key-terms
| 용어 | 기호 | 핵심 의미 | Lean 4 형식화 |
| --- | --- | --- | --- |
| 로그 보존 효과 관찰 (`Observation`) | $O = \mathsf{List}\,\mathsf{Nat} \times \mathsf{Option}\,\mathsf{Nat}$ | 곱을 바깥에 두어 예외 실패(`none`)가 발생해도 그 이전까지 출력된 사건 열(`List Nat`)을 유지 | `Prog`, `Observation`, `denote` |
| 합성성 (compositionality) | $D(\mathrm{Seq}\,p\,k) = \mathrm{bindObs}(D(p),\; n \mapsto D(k(n)))$ | 순차 합성 전체의 의미가 앞 계산의 관찰과 반환값별 후속 관찰 함수만으로 완결 결정됨 | `Seq`, `bindObs`, `compositional` |
| 계산적 적합성 (adequacy) | $\mathrm{Eval}\,p\,o \;\Longleftrightarrow\; \mathrm{denote}\,p = o$ | 연산 유도 건전성(`⇒`)과 표시 결과의 실행 완전성(`⇐`)을 합쳐 닫힌 관찰의 일치를 보장 | `Eval`, `sound`, `complete`, `adequate` |
| 완전 추상성 (full abstraction) | $D(p) = D(q) \;\Longleftrightarrow\; \forall C,\; C[p] \simeq_{\mathrm{obs}} C[q]$ | 표시 동치가 문맥 관찰 동치에 대해 건전할 뿐 아니라 문맥이 볼 수 없는 과잉 구별도 남기지 않음 | 은닉 상태·처리기 관찰 경계 |
:::

<!-- vnext-upgrade:top-end -->

## 이 장에서 할 일

표시 의미론을 비교하려면 먼저 관찰을 정해야 한다. 정상값과 예외만 구분하는 모델에선 예외 직전의 출력을 잃어버릴 수 있다. 출력과 종료 결과를 함께 관찰하는 언어를 만들어, 그 언어의 표시 의미가 합성적이고 연산 의미와 맞는다는 것을 증명한다. [M6](m6-3.md)에서 배운 모나드 합성을 예외와 로그가 동시에 있는 계산에 적용하고, 재귀로 확장할 때 값·예외·발산을 어떻게 구분할지 살펴본다. 10시간 중 2시간은 관찰과 효과 모델 정하기, 2시간은 손계산과 합성성, 2시간은 적합성 및 재귀 확장, 3시간은 Lean과 연습, 1시간은 관찰 차이를 직접 반례로 만드는 데 쓴다.

## 원리

<!-- vnext-upgrade:principles-top-start -->

**작은 예로 먼저 보기.** $p = \mathsf{emit}(4, \mathsf{ret}(7))$ 뒤에 $k(n) = \mathsf{emit}(n, \mathsf{fail})$을 이어 붙인 `Seq p k`를 계산하자. $D(p) = ([4], \mathrm{some}\,7)$이고 후속 계산은 $D(k(7)) = ([7], \mathrm{none})$이므로 관찰 바인드 `bindObs`는 두 로그를 이어 $([4, 7], \mathrm{none})$을 돌려준다. 구문으로 합성한 $\mathsf{emit}(4, \mathsf{emit}(7, \mathsf{fail}))$을 큰걸음 규칙 `Eval`로 실행해도 정확히 $([4, 7], \mathrm{none})$이 나와, 최종 결과가 실패여도 그 전에 방출한 표식 `4`와 `7`이 순서대로 보존된다.

:::annotated-formula 로그·예외 언어의 합성성과 연산·표시 양방향 적합성 (`compositional`, `adequate`)
$$
\underbrace{D(\mathrm{Seq}\,p\,k) = \mathrm{bindObs}(D(p),\; n \mapsto D(k(n)))}_{\text{(1) 합성성 (\texttt{compositional})}} \qquad \mathrm{bindObs}((t,r), f) = \begin{cases} (t, \mathrm{none}) & (r = \mathrm{none}) \\ (t \mathbin{++} u, r') & (r = \mathrm{some}\,n,\; f(n)=(u,r')) \end{cases} \qquad \underbrace{\mathrm{Eval}\,p\,o \;\Longleftrightarrow\; D(p) = o}_{\text{(2) 적합성 (\texttt{adequate})}}
$$
1. **효과 결합 순서의 선택**: `List Nat × Option A`에서는 실패 분기 `(t, none)`이 후속 함수 $f$를 건너뛰면서도 앞선 로그 $t$를 보존하고, 성공 분기에서는 $(a :: t) \mathbin{++} u = a :: (t \mathbin{++} u)$ 결합으로 합성성 ①이 성립한다.
2. **양방향 적합성 (②)**: `sound`(`Eval p o → D(p) = o`)는 실행 유도에 대한 규칙 귀납으로, `complete`(`Eval p (D(p))`)는 구문 `p`에 대한 구조적 귀납과 등식 수송(`h ▸ complete p`)으로 닫는다.
3. **문맥 정리로의 결합**: $D(p) = D(q)$이면 ①로부터 모든 허용 문맥 $C$에서 $D(C[p]) = D(C[q])$를 얻고, ②의 양방향으로 왕복해 연산 관찰 동치 $\mathrm{Eval}\,C[p]\,o \leftrightarrow \mathrm{Eval}\,C[q]\,o$를 도출한다.
:::

:::diagram tb-2-denotational-adequacy
출력 트레이스와 종료 결과를 함께 기록하는 관찰 영역 $O = \mathsf{List}\,\mathsf{Nat} \times \mathsf{Option}\,\mathsf{Nat}$ 위에서 큰걸음 실행(`Eval p o`)과 표시 의미(`denote p = o`)를 양방향으로 연결하는 건전성(`sound`)·완전성(`complete`) 적합성 다리와, 순차 합성성(`compositional`)으로부터 문맥 동치를 얻는 구조.
:::

<!-- vnext-upgrade:principles-top-end -->

효과 있는 표시 의미론(denotational semantics)에서 문맥 $\Gamma$의 항 $e$는 환경 $\rho$를 받아 효과 계산 $M A$를 반환한다. $M$에 무엇을 포함할지는 언어가 프로그램 밖에 제공하는 정보에 달려 있다. 쓰인 로그의 순서가 의미 있을 때는 순서 있는 리스트가 필요하고, 로그를 모델 밖의 관찰로 간주한다면 내부 의미에서 지울 수 있다. 이 장은 자연수 결과, 예외 실패 여부, 외부로 출력된 자연수 표식의 순서를 관찰한다. 순차 합성이 이 관찰을 어떻게 옮기는지 먼저 정하고, 연산 규칙과 비교한다.

작은 프로그램에는 $\mathsf{ret}(n)$, $\mathsf{emit}(a,p)$, $\mathsf{fail}$ 세 형태가 있다. 두 번째는 표식 $a$를 외부에 보낸 뒤 프로그램 $p$를 계속한다. 의미 공간은 $O=\mathsf{List}\,\mathsf{Nat}\times \mathsf{Option}\,\mathsf{Nat}$이다. `some n`은 성공, `none`은 실패다. 여기서는 프로그램이 유한하고 루프가 없으므로 `none`을 받은 실행도 실패로 종료했다. 의미 함수 $D$는 반환에 $([],\mathrm{some}(n))$, 실패에 $([],\mathrm{none})$을 부여한다. $D(p)=(t,r)$이면 $D(\mathsf{emit}(a,p))=(a::t,r)$이다. 이 정의에서 로그는 항상 결과 앞에 남는다.

순차 합성 $p\mathbin{\gg=}k$는 정상 반환에서만 $k(n)$을 실행하고, `emit` 선행 사건 뒤에는 나머지 계산을, `fail` 뒤에는 실패를 그대로 사용한다. 관찰의 바인드는 $(t,\mathrm{none})$에서 그대로 $(t,\mathrm{none})$을 돌려준다. $(t,\mathrm{some}(n))$에서 $k$의 의미가 $(u,r)$이면 $(t\mathbin{++}u,r)$를 돌려준다. 이 순차 합성의 합성성(compositionality) 정리는 $D(p\mathbin{\gg=}k)=\mathsf{bindObs}(D(p),n\mapsto D(k(n)))$이다. 첫 프로그램의 관찰과 반환값별 후속 관찰 함수만으로 전체 관찰을 계산할 수 있다는 뜻이다. 반환에서는 빈 로그를 앞에 붙여도 바뀌지 않으므로 $D(k(n))$을 얻는다. 실패에서는 후속 계산 없이 같은 결과를 얻는다. 출력에서는 먼저 꼬리 합성에 대한 귀납 가정을 적용한다. 꼬리의 관찰이 $(t,\mathrm{none})$이면 후속 계산 없이 기존 로그 $t$에 $a$를 붙여 $(a::t,\mathrm{none})$을 얻는다. 꼬리가 성공하면 후속 로그 $u$를 이어 붙이며, 리스트 등식 $(a::t)\mathbin{++}u=a::(t\mathbin{++}u)$로 두 계산이 일치한다.

이 관찰 모델을 모든 반환 타입 $A$로 확장하면 $M A=\mathsf{List}\,\mathsf{Nat}\times\mathsf{Option}\,A$이다. 순수 주입에서 빈 로그와 정상값을 넣기 때문에 왼쪽 항등이 성립한다. 오른쪽 항등에서는 실패 가지가 그대로이고 성공 가지는 빈 로그만 뒤에 붙으므로 원래 결과가 나온다. 결합 법칙의 경우 첫 실패, 둘째 실패, 둘 다 성공의 세 경우를 본다. 첫 실패면 처음 로그만 있다. 둘째 실패면 처음 두 로그만 순서대로 붙는다. 첫 두 계산이 성공하면 셋째 계산은 성공과 실패 어느 쪽이든 그 결과를 그대로 남긴다. 왼쪽의 로그가 $(t\mathbin{++}u)\mathbin{++}v$라면 오른쪽은 $t\mathbin{++}(u\mathbin{++}v)$이고, 리스트 합성의 결합 법칙으로 일치한다. `Option (List Nat × A)` 같은 다른 표현은 실패했을 때 과거 로그에 접근할 수 없다. 어떤 조합을 쓰는지는 효과가 실패에 어떻게 반응하는가를 정하는 언어 설계다.

### 적합성의 두 방향

연산 판단 $p\Downarrow(t,r)$는 큰걸음으로 사건 순서와 결과를 기록한다. `ret`과 `fail`은 기저 규칙이고, $p\Downarrow(t,r)$이면 $\mathsf{emit}(a,p)\Downarrow(a::t,r)$이다. 표시 의미의 건전성은 $p\Downarrow o\Rightarrow D(p)=o$이고, 완전성은 $D(p)=o\Rightarrow p\Downarrow o$이다. 방향의 이름은 서술하는 판단에 따라 달라질 수 있으므로 등식을 함께 읽는다. 첫 방향은 연산 유도에 대해 귀납한다. 기저에서는 정의 계산이고, 출력 가지에서는 하위 유도의 등식을 사용해 $D(p)$를 $(t,r)$로 바꾼다. 둘째 방향에서는 먼저 모든 프로그램에 대해 $p\Downarrow D(p)$를 보인다. 출력 프로그램의 꼬리에 대해 이를 가정하고 꼬리의 의미를 쌍으로 분해하면, 출력 규칙의 전제가 바로 있다. 주어진 등식으로 최종 관찰을 옮기면 요구하는 판단을 얻는다.

적합성(adequacy)이 닫힌 프로그램과 선택한 관찰의 대응이라면, 완전 추상성(full abstraction)은 문맥이 관찰할 수 있는 동치와 표시 의미의 동치가 정확히 일치하는 성질이다. 합성성과 적합성을 합치면 같은 표시를 가진 하위 항을 문맥에 넣었을 때 전체 표시가 같고 관찰도 같다는 방향을 얻을 수 있다. 역방향에서는 같은 타입의 두 항이 서로 다른 표시를 가질 때, 두 항을 넣은 공개 관찰이 달라지는 닫는 문맥을 찾아야 한다. 이 장의 닫힌 프로그램은 표시 쌍 전체를 관찰하므로 빈 문맥에서 그 차이가 바로 드러난다. 예를 들어 모델에는 최종 내부 힙을 넣고 언어는 그 부분을 공개하지 않는다면, 의미가 다르면서 모든 공개 관찰이 같은 프로그램이 가능하다. 이 장의 정리는 닫힌 언어의 선택된 관찰에 대한 동치이고, 더 풍부한 문맥과 타입 전체의 완전 추상성을 주장하려면 정의와 정리를 추가해야 한다.

### 재귀와 스트리밍 관찰

발산을 추가하는 경우 우선 빈 관찰과 실패가 같은지 구분한다. 실패는 예외 처리나 종료 이벤트로 관찰 가능한 결과다. 무한 루프는 그 정상 결과를 결코 만들지 않는다. 최종 결과와 함께 로그를 반환하는 부분 함수로만 확장하면, 영원히 실행하며 표식 하나씩 출력하는 프로그램과 영원히 침묵하는 프로그램이 둘 다 미정의가 될 수 있다. 외부가 유한한 출력 접두사를 바로 관찰하는 언어라면 그 둘은 구별돼야 한다. 이때는 트레이스의 유한 접두사 또는 [상호작용 트리](tb-4.md)를 먼저 모델의 대상으로 잡고, 발산 중에도 생성한 출력이 의미에 남도록 한다.

고정점으로 재귀를 해석할 때 순서는 정보의 양에 맞춰 선택한다. 중간 계산의 미정의 결과는 아직 출력하지 않았다는 정보와 이미 나온 로그 뒤에 결과가 없다는 정보를 구별해야 할 수 있다. 재귀 변수의 의미 영역에는 최소 원소 $\bot$과 모든 증가 $\omega$-연쇄의 최소 상한을 마련한다. 함수 공간을 쓰는 경우에는 이 정보 순서를 점별로 적용한다. 효과 연산의 연속성을 이용해 재귀 방정식의 우변 $F$가 단조이며 증가 $\omega$-연쇄의 상한을 보존함을 보인 뒤, [최소 고정점 논증](m6-2.md)으로 $\bigsqcup_{n\ge 0}F^n(\bot)$을 얻는다. 적합성 증명의 한 형태는 유한 관찰마다 표시 근사와 유한 실행을 연결하는 것이다. 표시 근사에서 얻은 정상 결과는 연료 횟수 귀납으로 실행을 만들고, 유한 실행에서 얻은 관찰은 실행 유도의 구조로 필요한 연료를 선택한다. 무한 출력과 침묵을 서로 다른 행동으로 보기 시작하면 종료 결과에 대한 두 방향만으로 충분하지 않아, 접두사나 트레이스 자체에 대한 정리를 쓴다.

### 합성성을 이용하는 문맥 정리

여기서는 프로그램 구멍 하나를 갖는 문맥을 세 가지 경우로 제한한다. 빈 문맥 $[\ ]$, 문맥을 출력 뒤에 붙인 $\mathsf{emit}(a,C)$, 문맥의 결과를 고정된 $k$에 넘기는 $C\mathbin{\gg=}k$다. 구멍에 프로그램 $p$를 넣어 얻은 계산을 $C[p]$라 적자. $D(p)=D(q)$라면 이 문맥에서 두 프로그램을 같은 유한 종료 관찰에 사용할 수 있다. 준비할 보조정리는 모든 $C$에서 $D(C[p])=D(C[q])$라는 등식이다.

빈 문맥에서는 처음 가정이 그대로 결론이다. 출력 문맥에서는 내부 문맥에 대한 귀납 가정으로 꼬리의 표시가 같다. 두 표시를 로그와 결과로 펼쳐 각각 공통된 사건 $a$를 앞에 붙이면 전체 표시의 첫 성분이 같고 결과 성분도 그대로 같다. 순차 문맥에서는 합성성 등식으로 양변을 관찰 바인드로 바꾼다. 첫 번째 인수는 귀납 가정에 의해 같고, 후속 함수 $n\mapsto D(k(n))$는 처음부터 같다. 따라서 같은 바인드 결과를 얻는다. 마지막에 $C[p]\Downarrow o$가 주어지면 건전성으로 $D(C[p])=o$를 얻고, 문맥 등식으로 $D(C[q])=o$로 변경한 뒤 완전성으로 $C[q]\Downarrow o$를 만든다. 두 프로그램의 순서를 바꾸어 반대 방향도 얻는다.

이 제한된 문맥에서는 빈 문맥이 이미 전체 표시를 시험한다. 모든 문맥에서 관찰이 같다는 가정으로부터 $C=[\ ]$를 고르자. $p\Downarrow D(p)$는 완전성 증명 중 이미 얻은 유도이므로, 같은 관찰이 $q$에서도 나타난다. 건전성에서 $D(q)=D(p)$가 나온다. 따라서 이 조각에서 모든 지정 문맥에 대한 관찰 동치와 표시의 동일성이 일치한다. 언어를 확장한 뒤 감춰야 할 결과나 개방 문맥이 생기면 빈 문맥이 모든 의미 성분을 관찰한다는 논증부터 다시 검사해야 한다.

<!-- vnext-upgrade:principles-bottom-start -->

| 비교 축 | 로그 보존 모델 `List Nat × Option A` (`TB2`) | 실패 롤백 모델 `Option (List Nat × A)` / 상태 은닉 |
| --- | --- | --- |
| 실패 직전 방출된 출력 | `(trace, none)`에 그대로 남아 외부 실시간 출력 관찰과 일치 | `none` 하나로 합쳐져 실패 이전에 내보낸 모든 출력 기록이 소실됨 |
| 모나드 법칙 성립 근거 | 빈 로그 `[]`의 항등성과 리스트 이어 붙이기 `++`의 결합법칙 | `Option` 단락 평가와 리스트 `++` 결합법칙(단, 실패 시 전체 로그 폐기) |
| 트랜잭션·처리기 해석 | 이미 외부 채널로 전송된 비가역 I/O 사건 모델링에 적합 | 실패 시 버퍼를 통째로 되돌리는 원자적 트랜잭션 로그 모델링에 적합 |
| 완전 추상성이 깨지는 지점 | 외부 처리기가 모든 로그를 삼키고 숨기면 표시가 과잉 구별을 남김 | 문맥이 읽을 수 있는 내부 상태를 표시에서 지우면 합성성 자체가 붕괴 |

<!-- vnext-upgrade:principles-bottom-end -->

## 작은 손계산과 유도

$p=\mathsf{emit}(4,\mathsf{ret}(7))$, $k(n)=\mathsf{emit}(n,\mathsf{fail})$을 계산하자. 먼저 $D(p)=([4],\mathrm{some}(7))$이다. 후속 의미는 $D(k(7))=([7],\mathrm{none})$이다. 바인드가 로그를 이어 결과는 $([4,7],\mathrm{none})$이다. 반대로 구문에서 합성하면 첫 `emit` 앞부분을 보존하고 `ret 7` 꼬리를 $k(7)$로 치환해 $\mathsf{emit}(4,\mathsf{emit}(7,\mathsf{fail}))$을 만든다. 가장 안쪽 실패의 유도 $\mathsf{fail}\Downarrow([],\mathrm{none})$에 출력 규칙을 두 번 적용하면 같은 관찰이 나온다. 이 예에서 끝 결과가 실패여도 표식 4와 7은 둘 다 남아야 한다.

이제 $p'=\mathsf{emit}(4,\mathsf{fail})$에서 같은 $k$에 이어 붙이자. 첫 의미는 $([4],\mathrm{none})$이라 $k$가 실행되지 않는다. 구문으로도 꼬리 실패가 그대로 남아 $p'$와 같은 식이다. 이처럼 이전 결과를 보고 후속 계산을 선택하는 것은 예외의 성질이고, 실패 전의 로그를 유지하는 것은 이 장의 관찰 모델이 정한 효과 조합이다.

같은 적합성 증명 틀을 상태 효과로 옮겨 보자. 입력 상태 $s$와 반환값 $a$ 및 새 상태 $t$가 있는 판단 $s\vdash p\Downarrow(a,t)$를 둔다. 읽기의 의미는 $(s,s)$이고, 쓰기 $v$의 의미는 $((),v)$다. 순차 구문을 `let x ← p; q`로 두고, 환경과 입력 상태를 일반화한 채 구문에 귀납한다. 환경 $\rho$, 상태 $s$에서 첫 하위 항 $p$의 표시가 $(a,u)$라면 첫 귀납 가정으로 그 반환값과 상태의 연산 유도를 얻는다. 둘째 하위 항 $q$에는 같은 환경을 $x\mapsto a$로 확장하고, 초기 상태로 $u$를 건넨다. 일반화한 둘째 귀납 가정이 그 환경과 새 상태에서 유도를 제공하므로 둘을 순차 규칙으로 잇는다. 반대 방향에선 순차 유도가 제공한 중간값 $a$와 중간 상태 $u$를 두 하위 유도의 귀납 가정을 통해 표시의 바인드에 대입한다. 환경과 입력 상태를 일반화해야 두 번째 귀납 가정을 갱신된 상태에 사용할 수 있다.

### 상태와 출력이 한 계산에 들어갈 때

자연수 상태에서 시작값은 2라고 하자. 첫 계산은 상태를 읽어서 변수 $x$에 2를 보관한다. 다음으로 상태에 $x+3$을 쓰고, 현재 상태를 읽어 $y$에 보관한다. 마지막에 $x$와 $y$를 이 순서로 출력한 뒤 $y$를 반환한다. 반환값·상태·트레이스를 함께 기록하는 모형에서 읽기는 $(2,2,[])$, 쓰기는 $((),5,[])$, 두 번째 읽기는 $(5,5,[])$이다. 출력 두 개는 상태를 바꾸지 않으므로 각자 로그 $[2]$와 $[5]$를 더한다. 결과는 상태 5, 로그 $[2,5]$, 정상값 5다. 이전 상태를 후속 계산에 전달하는 잘못된 합성이라면 둘째 읽기는 2를 보게 된다. 로그도 $[2,2]$로 달라져 단순 반환값 외에 어떤 효과 성분이 합성에서 손상되는지 확인할 수 있다.

이 상태 모델에서 순차 평가를 관계로 읽어 보자. 첫 읽기 유도에서 $(x,u)=(2,2)$를 얻는다. 쓰기 유도에 그 중간 상태 $u$와 값 $x$를 대입하여 다음 상태 $v=5$를 얻는다. 이어 두 번째 읽기 유도는 $v$에서 $(y,w)=(5,5)$를 돌려준다. 이제 나머지 출력과 반환 규칙을 $x=2,y=5,w=5$에서 적용해 로그와 반환값을 만든다. 각 유도 뒤에 순차 규칙을 붙일 때 앞 유도의 출력 상태와 뒤 유도의 입력 상태가 완전히 같아야 한다. 함수 의미에서도 이후 계산에 넣는 상태가 정확히 그 값이므로, 각 작은 등식이 큰걸음 규칙의 전제와 대응한다.

실패를 두 번째 쓰기 직후에 삽입하면 모델 선택이 드러난다. 상태와 로그를 실패와 별개로 남기는 모형에서는 이미 쓰인 5가 유지된다. 실패를 포함한 계산을 처음 상태로 되돌리는 모형에서는 처리기가 이전 2를 다시 관찰할 수 있다. 어느 쪽이 옳은지는 언어의 실행 규칙에 달려 있다. 전자의 적합성을 증명하면서 후자의 의미를 사용하면, 실행 값이 실패로 같아도 생성한 저장 등식이 맞지 않는다.

## 반례와 가정

로그를 순서 없는 집합으로 바꿔 보자. $\mathsf{emit}(1,\mathsf{emit}(2,\mathsf{ret}(0)))$와 $\mathsf{emit}(2,\mathsf{emit}(1,\mathsf{ret}(0)))$는 집합 표시가 둘 다 $\{1,2\}$다. 연산 의미에서 트레이스를 그대로 관찰하면 하나는 $[1,2]$, 다른 하나는 $[2,1]$이다. 의미를 비교하기 전에 관찰을 집합으로 투영하겠다고 명시해야 대응 정리를 세울 수 있다. 같은 이유로 트레이스에서 중복을 지우면 두 번 출력한 프로그램과 한 번 출력한 프로그램이 합쳐진다.

다른 반례로 첫 계산이 실패해도 후속 계산에 기본값 0을 넘기는 바인드를 생각하자. $p=\mathsf{fail}$이고 $k(0)=\mathsf{emit}(99,\mathsf{ret}(0))$일 때, 구문 합성은 실패인데 바뀐 관찰 바인드는 표식 99와 성공 0을 만들어 합성성 등식이 틀린다. 실패를 기본값으로 처리하고 싶다면 명령에 처리기를 추가하고 평가 규칙에도 그 선택을 표현한다. 실패와 발산을 같은 표식으로 읽고도 실패 처리기가 발산 상태에서 정상 결과를 내게 하는 의미는 선택한 종료 관찰에서도 일관되지 않다.

### 합성에서 필요한 관찰을 지우는 최소 예

두 계산 $p,q$가 모두 0을 반환하고 아무 로그도 남기지 않는다고 하자. $p$는 상태의 셀 하나를 1로 바꾸고 $q$는 그대로 둔다. 시작 상태는 0이다. 표시에서 상태를 지우면 두 결과가 같은 성공 0으로 합쳐진다. 하지만 고정된 계속 계산 $k$가 상태를 읽어 반환한다면 $p\mathbin{\gg=}k$는 1을, $q\mathbin{\gg=}k$는 0을 낸다. $D(p)$와 $D(q)$를 반환값 하나로 정의하고도 일반 순차 합성에 대해 동일한 바인드를 사용할 수 있다는 주장은 이 예에서 깨진다. 숨긴 성분을 문맥이 읽을 수 있는지 먼저 본 뒤, 드러낼 표시와 최종적인 외부 관찰을 구분한다.

반대로 내부적으로 추적할 상태나 로그를 모두 외부 관찰로 간주하면 관찰 동치를 너무 엄격하게 만들 수도 있다. 처리기가 출력 이벤트를 외부로 보내지 않고 모두 버리며, 그 기록에 나중에 접근하는 요청도 허용하지 않는 언어를 생각해 보자. 첫 계산이 4를 한 번 버린 뒤 7을 반환하고 둘째 계산은 즉시 7을 반환한다. 처리 전 표시의 트레이스는 다르지만 이 처리 뒤의 관찰은 같다. 이때 완전 추상성을 재검토하는 출발점은 프로그램의 구문적 효과 전체가 아니라 처리한 뒤의 관찰 경계다.

<!-- vnext-upgrade:scope-start -->

| 제거한 전제 | 증명에서 깨지는 지점 | 구체적 반례 |
| --- | --- | --- |
| 관찰 바인드에서 첫 계산이 `fail`이어도 기본값 `0`으로 후속 $k(0)$ 실행 | `Seq .fail k = .fail`의 표시와 `bindObs` 결과가 어긋나 `compositional` 붕괴 | $p = \mathsf{fail},\; k(0) = \mathsf{emit}(99, \mathsf{ret}\,0)$에서 구문 합성은 `([], none)`이나 바인드는 `([99], some 0)` |
| 가변 상태가 있는 언어에서 표시 $D(p)$에 반환값만 남기고 최종 상태 삭제 | 후속 문맥이 변경된 상태를 읽을 때 `bindObs`를 정의할 수 없어 합성성 실패 | 셀을 `1`로 쓰는 $p$와 그대로 두는 $q$는 둘 다 `0`을 반환하나 읽기 후속 $k$에서 `1 ≠ 0` |
| 무한 발산을 추가하면서 종료 쌍 `(List Nat × Option A) ∪ {⊥}`만 사용 | 발산 도중 무한히 출력하는 계산과 침묵하며 도는 루프가 둘 다 `⊥`로 뭉개짐 | 스트리밍 접두사를 관찰하는 외부 환경에서는 유한 접두사나 `ITree`(TB-4)로 확장 필수 |

<!-- vnext-upgrade:scope-end -->

## Lean 검증

<!-- vnext-upgrade:lean-start -->

**증명 전략.** 적합성 `adequate`에서 완전성 방향 `denote p = o → Eval p o`를 곧장 일반 `o`에 대해 귀납하려 하면 `emit` 가지에서 등식 분해가 번거로워진다. 대신 먼저 보조정리 `complete (p : Prog) : Eval p (denote p)`를 `p`의 구조적 귀납으로 증명하되, `emit a p` 가지에서 `cases eq : denote p with | mk trace result =>`로 꼬리 표시 쌍을 명시적 성분 `(trace, result)`로 쪼개 `Eval.emit` 생성자 모양에 맞춘 뒤, `adequate`에서는 등식 치환 `h ▸ complete p` 한 줄로 일반 `o`에 연결한다. 합성성 `compositional` 역시 `p`에 귀납한 뒤 `emit` 가지에서 `rw [ih]` 후 `denote p`의 성공·실패(`none` vs `some`)만 경우 분석하면 두 방향 모두 정의적 등식(`rfl`)으로 닫힌다.

**검증된 선언 (`PLDeep.TB2`)** · [`Prog`](../lean/PLDeep/TB2.lean#Prog) · [`Observation`](../lean/PLDeep/TB2.lean#Observation) · [`denote`](../lean/PLDeep/TB2.lean#denote) · [`Eval`](../lean/PLDeep/TB2.lean#Eval) · [`sound`](../lean/PLDeep/TB2.lean#sound) · [`complete`](../lean/PLDeep/TB2.lean#complete) · [`adequate`](../lean/PLDeep/TB2.lean#adequate) · [`Seq`](../lean/PLDeep/TB2.lean#Seq) · [`bindObs`](../lean/PLDeep/TB2.lean#bindObs) · [`compositional`](../lean/PLDeep/TB2.lean#compositional)

<!-- vnext-upgrade:lean-end -->

[장 모듈](../lean/PLDeep/TB2.lean)의 `Observation`이 로그와 정상값 또는 실패를 쌍으로 묶는다. `sound`는 `Eval` 증명의 생성자에 귀납한다. `complete`는 프로그램 구조에 귀납해 계산 결과를 관찰로 삼는 유도를 만든다. 꼬리 `denote p`를 쌍으로 분해하는 이유는 출력 규칙이 로그와 결과를 각각 인수로 요구하기 때문이다.

```lean
theorem adequate (p : Prog) (o : Observation) : Eval p o ↔ denote p = o :=
  ⟨sound, fun h => h ▸ complete p⟩
```

다음 정리에서 출력 가지를 펼치면 두 표시 계산에 공통 접두사가 나타난다. 귀납 가정으로 `denote (Seq p k)`를 꼬리 관찰의 합성으로 바꾼 후, 결과가 성공인지 실패인지 분해한다. Lean은 양쪽 로그 리스트를 생성자 정의로 비교한다. 이 모듈에는 실행 중의 입출력이나 무한 접두사 계산이 없으므로 정리의 관찰은 유한 종료 관찰이다.

```lean
theorem compositional (p : Prog) (k : Nat → Prog) :
    denote (Seq p k) = bindObs (denote p) (fun n => denote (k n)) := by
  induction p with
  | ret n => cases denote (k n) <;> rfl
  | fail => rfl
  | emit a p ih =>
    change (let (tr, v) := denote (Seq p k); (a :: tr, v)) =
      bindObs (let (tr, v) := denote p; (a :: tr, v)) (fun n => denote (k n))
    rw [ih]
    cases denote p with
    | mk trace result => cases result <;> rfl
```

## 연습

<!-- vnext-upgrade:board-start -->

:::proof-exercise 칠판 증명 과제 · 로그·예외 언어의 표시 완전성(`complete`)과 순차 합성성(`compositional`) 증명
프로그램 문법 `Prog`(`ret n`, `emit a p`, `fail`) 위에서 (1) 모든 $p$에 대해 `Eval p (denote p)`가 성립함을 보여 `Eval p o ↔ denote p = o`를 도출하고, (2) 모든 $p, k$에 대해 `denote (Seq p k) = bindObs (denote p) (fun n => denote (k n))`임을 구조적 귀납으로 증명하라.

<details><summary>힌트</summary>

(1)의 `emit a p` 단계에서는 `denote p`를 쌍 `(trace, result)`로 분해해야 `Eval.emit` 규칙을 적용할 수 있고, (2)의 `emit a p` 단계에서는 귀납 가설을 적용한 뒤 `result`가 `none`인지 `some n`인지 두 경우로 나누어 리스트 맨 앞 원소 `a :: _`가 `bindObs` 바깥으로 묶여 나오는지를 확인하라.

</details>

<details><summary>증명 개요</summary>

1. (`complete`) `p`에 구조적 귀납한다. `ret n`과 `fail`은 `denote` 정의가 각각 `([], some n)`, `([], none)`이므로 `Eval.ret`, `Eval.fail`로 즉시 성립한다. `emit a p`에서는 `denote p = (trace, result)`로 분해해 귀납 가설 `Eval p (trace, result)`에 `Eval.emit`을 씌워 `Eval (.emit a p) (a :: trace, result)`를 얻고, 등식 `h : denote p = o`가 주어지면 치환으로 `adequate`의 역방향을 닫는다.
2. (`compositional` 기저) `p = ret n`이면 좌변은 `denote (k n)`이고 우변은 `bindObs ([], some n) _ = ([] ++ (denote (k n)).1, (denote (k n)).2) = denote (k n)`이다. `p = fail`이면 양변 모두 `([], none)`이다.
3. (`compositional` 단계) `p = emit a p'`이면 좌변 `denote (.emit a (Seq p' k))`의 꼬리에 귀납 가설을 대입한다. `denote p' = (tr, none)`이면 양변 모두 `(a :: tr, none)`이고, `denote p' = (tr, some n)`이면 좌변 `(a :: (tr ++ u), r)`과 우변 `((a :: tr) ++ u, r)`이 리스트 `::`/`++` 정의로 일치한다.

</details>
:::

<!-- vnext-upgrade:board-end -->

1. $D(\mathsf{emit}(4,\mathsf{emit}(4,\mathsf{fail})))$을 구하라.

<details><summary>해설</summary>

실패 관찰 $([],\mathrm{none})$의 로그 앞에 4를 두 번 붙인다. 결과는 $([4,4],\mathrm{none})$이다.

</details>

2. 두 로그를 합치되 둘째 실패에 첫 로그부터 모두 지우는 모델에서 이 장의 어떤 계산이 달라지는가?

<details><summary>해설</summary>

$\mathsf{emit}(4,\mathsf{ret}(7))$ 뒤에 $\mathsf{emit}(7,\mathsf{fail})$을 이으면, 새 모델에서는 관찰이 실패만 담는다. 기존 모델의 의미에는 로그 $[4,7]$가 포함된다.

</details>

3. 출력 후 정상 종료와 빈 로그 정상 종료가 같은 의미가 되는 관찰을 정해 보라.

<details><summary>해설</summary>

결과 $\mathsf{Option}\,\mathsf{Nat}$만 관찰하도록 사영하면 둘이 같은 정상값을 돌려줄 때 구별하지 못한다. 이때 연산 결과에도 같은 사영을 적용해야 적합성의 진술이 맞는다.

</details>

4. 실패를 잡고 정상 종료하는 처리기를 추가할 때 과거 로그의 처리를 어떻게 정할 수 있는가?

<details><summary>해설</summary>

이미 외부에 알린 출력이라면 순서를 보존한 채 처리기의 새 로그를 잇는다. 트랜잭션 내부 기록처럼 되돌릴 수 있는 모델에서는 실패 부분의 로그를 폐기하는 선택도 가능하다. 연산과 표시 의미에 같은 선택을 명시한다.

</details>

5. Lean에서 로그 4와 7을 남긴 뒤 실패하는 순차 합성의 연산 유도를 구하라.

<details><summary>해설</summary>

관찰 등식을 계산하고 `adequate`의 오른쪽에서 왼쪽 방향으로 옮긴다. [Lean 답안](../lean/PLDeep/Solutions/TB2.lean)

</details>

6. 출력 사건 9를 기록하는 문맥에 일반 프로그램 $p$를 두고, 그 앞에 빈 로그의 정상 반환을 붙여 보라. $p$에 예외가 들어 있어도 두 관찰이 같은 이유를 설명하라.

<details><summary>해설</summary>

순수 반환을 바인드할 때 빈 로그만 앞에 붙고, 그 값이 후속 함수에 전달된다. 후속 함수의 입력을 무시하고 늘 $p$를 내도록 정했으므로 의미는 $D(p)$다. $p$가 실패하면 실패와 그 전에 쌓은 로그가 그대로 남는다. 사건 9를 양쪽 관찰의 머리에 붙이면 결과가 같으므로 적합성을 써서 실행 관찰까지 같음을 얻는다.

</details>

[별책 TB-2 추가 연습](../workbook/tb-2.md)

## 용어풀이

| 용어 | 원어 | 한 줄 뜻 |
| --- | --- | --- |
| 관찰 | observation | 언어 의미가 외부에 제공한다고 명시한 결과나 사건. |
| 합성성 | compositionality | 전체 의미가 부분의 의미와 그 결합 방식으로 결정되는 성질. |
| 적합성 | adequacy | 표시 의미의 관찰과 연산 의미의 관찰을 연결하는 정리. |
| 완전 추상성 | full abstraction | 표시 동치와 선택한 문맥적 관찰 동치가 일치함. |
| 트레이스 | trace | 실행에 등장한 외부 관찰 사건의 순서 있는 기록. |

## 출처와 더 읽기

- Glynn Winskel, *The Formal Semantics of Programming Languages*, IMP 표시 의미와 연산 의미의 관계. [1993년판 서지](https://katalog.bibliothek.kit.edu/bib/92515)
- Eugenio Moggi, *Notions of Computation and Monads*, 1991, Information and Computation. 계산과 값의 구별 및 효과 모델. [논문](https://doi.org/10.1016/0890-5401(91)90052-4)
- Gordon Plotkin, Matija Pretnar, *Handling Algebraic Effects*, 2013, Logical Methods in Computer Science. 효과 연산의 모델과 처리기. [논문](https://lmcs.episciences.org/705)

### 학습 점검

- [ ] 합성성, 적합성, 완전 추상성이 각각 연결하는 대상을 적는다.
- [ ] 순차 계산에서 앞 계산의 오류가 발생할 때 뒷 계산과 트레이스를 추적한다.
- [ ] Lean의 `adequate`에 들어가는 건전성과 완전성의 두 방향을 설명한다.
- [ ] Winskel의 표시 의미론과 이 장을 대조하여 적합성과 완전 추상성이 요구하는 관찰 범위를 비교한다.
