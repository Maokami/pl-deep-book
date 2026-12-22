/-! # 고급 논리적 관계 -/

namespace PLDeep.TB1

inductive Delay where
  | done (v : Nat)
  | tick (next : Delay)
  | diverge

inductive Returns : Delay → Nat → Nat → Prop where
  | done : Returns (.done v) 0 v
  | tick : Returns d k v → Returns (.tick d) (k + 1) v

def Approx (n : Nat) (l r : Delay) : Prop :=
  ∀ k v, k < n → Returns l k v → ∃ j, Returns r j v

theorem down {m n : Nat} {l r : Delay} (le : m ≤ n)
    (h : Approx n l r) : Approx m l r :=
  fun k v bound ret => h k v (Nat.lt_of_lt_of_le bound le) ret

theorem tickBoth {n : Nat} {l r : Delay} (h : Approx n l r) :
    Approx (n + 1) (.tick l) (.tick r) := by
  intro k v bound ret
  cases ret with
  | tick inner =>
    obtain ⟨j, out⟩ := h _ v (Nat.lt_of_succ_lt_succ bound) inner
    exact ⟨j + 1, .tick out⟩

theorem allIndices {l r : Delay} :
    (∀ n, Approx n l r) ↔ (∀ k v, Returns l k v → ∃ j, Returns r j v) :=
  ⟨fun h k v ret => h (k + 1) k v (Nat.lt_succ_self k) ret,
   fun h _ k v _ ret => h k v ret⟩

theorem atOne :
    Approx 1 (.tick (.done 7)) .diverge ∧
    ¬ Approx 2 (.tick (.done 7)) .diverge := by
  constructor
  · intro k v bound ret
    cases ret with
    | tick _ => omega
  · intro h
    obtain ⟨_, ret⟩ := h 1 7 (by decide) (.tick .done)
    cases ret

end PLDeep.TB1
