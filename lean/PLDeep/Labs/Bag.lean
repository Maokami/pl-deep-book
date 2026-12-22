-- 같은 프로그램을 서로 다른 값 표현으로 읽어 보기
namespace OrderLab

-- 두 목록이 순열이면 같은 가방을 나타낸다.
abbrev Bag := Quot (@List.Perm Nat)

def pack (xs : List Nat) : Bag := Quot.mk _ xs

theorem swapPair : pack [1, 2] = pack [2, 1] :=
  Quot.sound (List.Perm.swap 2 1 [])

theorem totalInvariant {xs ys : List Nat} (h : xs.Perm ys) :
    xs.sum = ys.sum := by
  induction h with
  | nil => rfl
  | cons _ _ ih => simp [ih]
  | swap a b zs => simp only [List.sum_cons]; omega
  | trans _ _ ih₁ ih₂ => exact ih₁.trans ih₂

def total : Bag → Nat :=
  Quot.lift List.sum (fun _ _ h => totalInvariant h)

theorem totalPack (xs : List Nat) : total (pack xs) = xs.sum := rfl

theorem noFirst :
    ¬ ∃ f : Bag → Option Nat, ∀ xs, f (pack xs) = xs.head? := by
  intro h
  obtain ⟨f, hf⟩ := h
  have he := congrArg f swapPair
  rw [hf, hf] at he
  exact (by decide : ([1,2] : List Nat).head? ≠ [2,1].head?) he

theorem sameEquality {x y : Bag} (p q : x = y) : p = q := rfl

#eval total (pack [2, 1, 1])
#eval total (pack [1, 2, 1])

#print axioms swapPair
#print axioms totalInvariant
#print axioms totalPack
#print axioms noFirst
#print axioms sameEquality
end OrderLab
