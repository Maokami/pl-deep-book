/-! # 순서·고정점·표시 의미론 -/

namespace PLDeep.M6_2

def Monotone (f : Nat → Nat) : Prop :=
  ∀ {x y}, x ≤ y → f x ≤ f y

def iterate (f : Nat → Nat) : Nat → Nat
  | 0 => 0
  | n + 1 => f (iterate f n)

theorem iterateAscends (f : Nat → Nat) (mono : Monotone f) (n : Nat) :
    iterate f n ≤ iterate f (n + 1) := by
  induction n with
  | zero => exact Nat.zero_le _
  | succ _ ih => exact mono ih

theorem iterateBound (f : Nat → Nat) (mono : Monotone f) {b : Nat}
    (hb : f b ≤ b) (n : Nat) : iterate f n ≤ b := by
  induction n with
  | zero => exact Nat.zero_le _
  | succ _ ih => exact Nat.le_trans (mono ih) hb

theorem stablePersists (f : Nat → Nat) {n : Nat}
    (h : iterate f n = iterate f (n + 1)) (k : Nat) :
    iterate f (n + k) = iterate f (n + k + 1) := by
  induction k with
  | zero => exact h
  | succ _ ih => exact congrArg f ih

theorem fixedByHeight (f : Nat → Nat) (mono : Monotone f) {b : Nat}
    (hb : f b ≤ b) : f (iterate f b) = iterate f b := by
  apply Classical.byContradiction
  intro h
  have strict (n : Nat) (hn : n ≤ b) : iterate f n < iterate f (n + 1) := by
    apply Nat.lt_of_le_of_ne (iterateAscends f mono n)
    intro heq
    have stable := stablePersists f heq (b - n)
    rw [Nat.add_sub_of_le hn] at stable
    exact h stable.symm
  have lower (n : Nat) (hn : n ≤ b + 1) : n ≤ iterate f n := by
    induction n with
    | zero => exact Nat.zero_le _
    | succ n ih =>
      have hn' : n ≤ b := Nat.le_of_succ_le_succ hn
      exact Nat.lt_of_le_of_lt (ih (Nat.le_trans hn' (Nat.le_succ b))) (strict n hn')
  exact Nat.not_succ_le_self b
    (Nat.le_trans (lower (b + 1) (Nat.le_refl _)) (iterateBound f mono hb (b + 1)))

def rise (n : Nat) : Nat := min 3 (n + 1)

theorem riseMonotone : Monotone rise := by
  intro x y h
  unfold rise
  omega

theorem riseLeast : rise (iterate rise 3) = iterate rise 3 ∧
    ∀ x, rise x ≤ x → iterate rise 3 ≤ x :=
  ⟨fixedByHeight rise riseMonotone (by decide), fun _ h => iterateBound rise riseMonotone h 3⟩

def whileApprox (test : σ → Bool) (body : σ → σ) : Nat → σ → Option σ
  | 0, _ => none
  | n + 1, s => if test s then whileApprox test body n (body s) else some s

inductive WhileEval (test : σ → Bool) (body : σ → σ) : σ → σ → Prop where
  | stop : test s = false → WhileEval test body s s
  | loop : test s = true → WhileEval test body (body s) t → WhileEval test body s t

theorem approxSound {test : σ → Bool} {body : σ → σ} {n s t}
    (h : whileApprox test body n s = some t) : WhileEval test body s t := by
  induction n generalizing s with
  | zero => simp [whileApprox] at h
  | succ n ih =>
    cases hg : test s with
    | false =>
      have eq : s = t := by simpa [whileApprox, hg] using h
      subst t
      exact .stop hg
    | true => exact .loop hg (ih (by simpa [whileApprox, hg] using h))

theorem approxComplete {test : σ → Bool} {body : σ → σ} {s t}
    (h : WhileEval test body s t) : ∃ n, whileApprox test body n s = some t := by
  induction h with
  | stop hg => exact ⟨1, by simp [whileApprox, hg]⟩
  | loop hg _ ih =>
    obtain ⟨n, hn⟩ := ih
    exact ⟨n + 1, by simpa [whileApprox, hg] using hn⟩

theorem whileAdequate (test : σ → Bool) (body : σ → σ) (s t : σ) :
    (∃ n, whileApprox test body n s = some t) ↔ WhileEval test body s t :=
  ⟨fun ⟨_, h⟩ => approxSound h, approxComplete⟩

end PLDeep.M6_2
