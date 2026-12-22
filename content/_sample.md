# 논리곱의 순서 바꾸기

가정 $A \land B$에서 $B \land A$를 유도한다. 논리곱의 제거 규칙으로 두 성분을 꺼내고, 도입 규칙으로 반대 순서의 논리곱을 만든다.

## 유도

$$
\frac{\dfrac{A \land B}{B}\;\land E_2
\qquad \dfrac{A \land B}{A}\;\land E_1}{B \land A}\;\land I
$$

```text
 A ∧ B          A ∧ B
 ───── ∧E₂      ───── ∧E₁
   B              A
 ──────────────────── ∧I
        B ∧ A
```

## Lean 검증

[`PLDeep.Sample.andSwap`](../lean/PLDeep/Sample.lean)은 `h.right`로 $B$, `h.left`로 $A$를 꺼낸다. 순서대로 생성자에 넣으면 목표 타입의 증명이 된다.

```lean
theorem andSwap (A B : Prop) (h : A ∧ B) : B ∧ A :=
  ⟨h.right, h.left⟩
```

## 연습

$C \land (A \land B)$를 가정하고 $B$를 유도한다. 제거 규칙의 적용 순서를 적어 보자.

<details><summary>해설</summary>

$C \land (A \land B)$에 **오른쪽 제거**를 적용해 $A \land B$를 얻는다. 여기서 다시 오른쪽 제거를 적용하면 $B$를 얻는다.

</details>

## 용어풀이

| 용어 | 원어 | 한 줄 뜻 |
| --- | --- | --- |
| 논리곱 | conjunction | 두 명제가 모두 성립함을 나타내는 연결사. |
| 유도 | derivation | 가정에서 결론에 이르는 추론 규칙 적용의 기록. |

## 출처와 더 읽기

- *Theorem Proving in Lean 4*, 3장 «Propositions and Proofs», 논리곱. [공식 교재](https://lean-lang.org/theorem_proving_in_lean4/propositions_and_proofs.html)
