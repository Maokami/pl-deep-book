# PL 강의와 함께 읽기

《프로그래밍 언어》 강의의 원고와 이 책의 주제를 함께 읽는다. 관련 정의와 증명이 어떤 가정을 공유하는지 비교한다.

## M1 · 1–8주

**규칙과 참을 어떻게 구별할까?**

하나의 자연연역 유도를 그린 뒤 각 가정에 번호를 붙여 보자. 마지막에 닫은 가정이 어느 함수 인자가 되는가? 유도 트리에 대한 귀납이 참을 보존하는 이유까지 설명한다.

- [PL 3장](https://github.com/Maokami/programming-languages/blob/9926d2807c8db6dc69459df38d75542b0f7e2327/verso/PLBook/Ch03.lean)
- [PL 20장](https://github.com/Maokami/programming-languages/blob/9926d2807c8db6dc69459df38d75542b0f7e2327/verso/PLBook/Ch20.lean)
- [PFPL 판단과 규칙](https://www.cambridge.org/core/books/practical-foundations-for-programming-languages/3D852B5A14F48F85C60B95A0BBCAB7D9)
- [Pfenning · Sequent Calculus](https://www.cs.cmu.edu/~fp/courses/15317-s23/lectures/07-seqcalc.pdf)
- [TPiL 4 · 명제와 증명](https://lean-lang.org/theorem_proving_in_lean4/Propositions-and-Proofs/)

## M2 · 9–16주

**이름을 지우면 무엇이 남을까?**

식 (λx. λy. x) y에서 치환 전에 안쪽 변수 이름을 바꾼 경우와 그냥 덮어쓴 경우를 비교한다. 자유 변수 y가 묶였다면 치환이 잘못된 것이다. 발산하는 인자를 버리는 함수에는 두 평가 전략을 적용해 본다.

- [PL 14장](https://github.com/Maokami/programming-languages/blob/9926d2807c8db6dc69459df38d75542b0f7e2327/verso/PLBook/Ch14.lean#L91)
- [PL 15장](https://github.com/Maokami/programming-languages/blob/9926d2807c8db6dc69459df38d75542b0f7e2327/verso/PLBook/Ch15.lean#L84)
- [TAPL §§5–6](https://www.cis.upenn.edu/~bcpierce/tapl/contents.pdf)
- [PLFA · DeBruijn](https://plfa.github.io/DeBruijn/)

## M3 · 17–28주

**타입을 추론하고 나면 안전한가?**

변수 사용마다 같은 타입이 필요한지, 새 인스턴스를 만들 수 있는지 표시한다. 치환이 타이핑을 보존하는 증명에서 약화가 필요한 분기를 찾는다. 끝으로 진행·보존에서 종료까지 얻지 못하는 이유를 재귀 예제로 보인다.

- [PL 18장](https://github.com/Maokami/programming-languages/blob/9926d2807c8db6dc69459df38d75542b0f7e2327/verso/PLBook/Ch18.lean#L229)
- [PL 22장](https://github.com/Maokami/programming-languages/blob/9926d2807c8db6dc69459df38d75542b0f7e2327/verso/PLBook/Ch22.lean#L74)
- [PL 23장](https://github.com/Maokami/programming-languages/blob/9926d2807c8db6dc69459df38d75542b0f7e2327/verso/PLBook/Ch23.lean#L86)
- [PL 26장](https://github.com/Maokami/programming-languages/blob/9926d2807c8db6dc69459df38d75542b0f7e2327/verso/PLBook/Ch26.lean#L36)
- [TAPL §§22.3–7, 23.3](https://www.cis.upenn.edu/~bcpierce/tapl/contents.pdf)
- [PLFA · Properties](https://plfa.github.io/Properties/)

## M4 · 29–38주

**동일한 관찰을 어떻게 증명할까?**

한 상태에서는 n, 다른 상태에서는 2n+1을 저장하는 카운터를 만든다. 증가와 조회가 관계를 보존하는지 보인 뒤 내부 표현을 직접 읽는 기능을 추가한다. 어떤 전제가 무너지는가? CEK 기계에서는 같은 식의 다음 계산 위치도 표시한다.

- [PL 6장](https://github.com/Maokami/programming-languages/blob/9926d2807c8db6dc69459df38d75542b0f7e2327/verso/PLBook/Ch06.lean#L23)
- [PL 16장](https://github.com/Maokami/programming-languages/blob/9926d2807c8db6dc69459df38d75542b0f7e2327/verso/PLBook/Ch16.lean)
- [PL 30장](https://github.com/Maokami/programming-languages/blob/9926d2807c8db6dc69459df38d75542b0f7e2327/verso/PLBook/Ch30.lean#L71)
- [PL 31장](https://github.com/Maokami/programming-languages/blob/9926d2807c8db6dc69459df38d75542b0f7e2327/verso/PLBook/Ch31.lean#L26)
- [Software Foundations · Equiv](https://softwarefoundations.cis.upenn.edu/plf-current/Equiv.html)
- [Software Foundations · Norm](https://softwarefoundations.cis.upenn.edu/plf-current/Norm.html)
- [Wadler · Parametricity](https://homepages.inf.ed.ac.uk/wadler/topics/parametricity.html)

## M5 · 39–50주

**어떤 등식은 왜 증명이 필요할까?**

의존하는 쌍으로 길이를 감춘 인터페이스와 길이를 색인으로 드러낸 인터페이스를 비교한다. 두 길이가 명제적으로 같을 때 어떤 방향으로 값을 옮겨야 하는가? Rijke의 동일성 타입과 Lean의 Prop에 놓인 Eq를 옮겨 읽을 때 증명 무관성 가정을 표시한다.

- [PL 20장](https://github.com/Maokami/programming-languages/blob/9926d2807c8db6dc69459df38d75542b0f7e2327/verso/PLBook/Ch20.lean)
- [PL 26장](https://github.com/Maokami/programming-languages/blob/9926d2807c8db6dc69459df38d75542b0f7e2327/verso/PLBook/Ch26.lean#L116)
- [Rijke §§1–2, 4.6, 5–6](https://arxiv.org/abs/2212.11082)
- [TPiL 4 · 양화와 등식](https://lean-lang.org/theorem_proving_in_lean4/Quantifiers-and-Equality/)

## M6 · 51–60주

**반복문을 방정식 하나로 정해도 될까?**

while true do skip의 고정점 방정식만 쓰면 자기 자신과 같은 함수를 찾게 된다. 정보가 전혀 없는 근사에서 반복하면 어떤 의미가 선택되는가? 함수 공간의 순서와 연속성이 필요한 줄을 찾고, 함수 합성의 교환 그림과 나란히 둔다.

- [PL 7장](https://github.com/Maokami/programming-languages/blob/9926d2807c8db6dc69459df38d75542b0f7e2327/verso/PLBook/Ch07.lean)
- [PL 8장](https://github.com/Maokami/programming-languages/blob/9926d2807c8db6dc69459df38d75542b0f7e2327/verso/PLBook/Ch08.lean)
- [PL 32장](https://github.com/Maokami/programming-languages/blob/9926d2807c8db6dc69459df38d75542b0f7e2327/verso/PLBook/Ch32.lean#L106)
- [PL 33장](https://github.com/Maokami/programming-languages/blob/9926d2807c8db6dc69459df38d75542b0f7e2327/verso/PLBook/Ch33.lean#L40)
- [Leinster §§2, 4.2](https://arxiv.org/abs/1612.09375)
- [Cambridge · Denotational Semantics](https://www.cl.cam.ac.uk/teaching/2324/DenotSem/)

## M7 · 61–70주

**실행 전에는 무엇을 계산할 수 있을까?**

대입 x := x + 1 뒤의 요구 x ≥ 4를 실행 전의 x ≥ 3으로 되돌린다. 구간 분석으로 [0,5]를 [1,6]으로 보내는 계산과 정보가 흐르는 방향을 비교한다. 반복문을 추가하면 종료에 필요한 감소량도 별도로 고른다.

- [PL 10장](https://github.com/Maokami/programming-languages/blob/9926d2807c8db6dc69459df38d75542b0f7e2327/verso/PLBook/Ch10.lean)
- [PL 11장](https://github.com/Maokami/programming-languages/blob/9926d2807c8db6dc69459df38d75542b0f7e2327/verso/PLBook/Ch11.lean)
- [PL 12장](https://github.com/Maokami/programming-languages/blob/9926d2807c8db6dc69459df38d75542b0f7e2327/verso/PLBook/Ch12.lean)
- [Software Foundations · Hoare](https://softwarefoundations.cis.upenn.edu/plf-current/Hoare.html)
- [Møller·Schwartzbach · Static Program Analysis](https://cs.au.dk/~amoeller/spa/)

## M8 · 71–78주

**두 번 쓸 수 없는 자원이라면?**

twice의 본문에서 f가 두 번 등장한다. f가 한 번만 소비할 수 있는 자원이라면 기존 적용 규칙의 문맥 공유를 허용할 수 없다. 함수를 공유할 수 있는 경우와 파일 소유권을 이전하는 경우를 따로 유도한다.

- [PL 28장](https://github.com/Maokami/programming-languages/blob/9926d2807c8db6dc69459df38d75542b0f7e2327/verso/PLBook/Ch28.lean)
- [PL 29장](https://github.com/Maokami/programming-languages/blob/9926d2807c8db6dc69459df38d75542b0f7e2327/verso/PLBook/Ch29.lean#L43)
- [Separation Logic Foundations · Rules](https://softwarefoundations.cis.upenn.edu/slf-current/Rules.html)
- [RustBelt](https://plv.mpi-sws.org/rustbelt/popl18/)

## B · 79–108주

**검증된 변환과 번역 검증은 어디서 갈릴까?**

같은 변환에 대해 모든 입력 프로그램에 대한 컴파일러 정리를 적은 뒤, 특정 전후 코드 쌍을 받는 검사기의 명세를 써 본다. 각 경우의 전제, 정의되지 않은 동작, 관찰 가능한 사건, 유한한 탐색 한계가 결론을 어떻게 바꾸는지 표시한다.

- [PL 35장](https://github.com/Maokami/programming-languages/blob/9926d2807c8db6dc69459df38d75542b0f7e2327/verso/PLBook/Ch35.lean#L21)
- [PL 36장](https://github.com/Maokami/programming-languages/blob/9926d2807c8db6dc69459df38d75542b0f7e2327/verso/PLBook/Ch36.lean)
- [PL 37장](https://github.com/Maokami/programming-languages/blob/9926d2807c8db6dc69459df38d75542b0f7e2327/verso/PLBook/Ch37.lean)
- [Lean 컴파일러 검증 · 10장](https://github.com/Maokami/lean4-compiler-verification/blob/be5334761f7010ab3bcab124d30982504739352d/pilot/Chapter10/Core.lean#L122)
- [Leroy · CompCert](https://xavierleroy.org/publi/compcert-backend.pdf)
- [Lopes 외 · Alive2](https://users.cs.utah.edu/~regehr/alive2-pldi21.pdf)
