import PLDeep.M6_2

namespace Extra_M6_2

theorem exercise6 :
  ∀ (f : Nat → Nat), PLDeep.M6_2.Monotone f → ∀ (b c : Nat), f b ≤ b → f c ≤ c → PLDeep.M6_2.iterate f b ≤ PLDeep.M6_2.iterate f c :=
  by
    intro f hm b c hb hc
    have h := PLDeep.M6_2.fixedByHeight f hm hc
    exact PLDeep.M6_2.iterateBound f hm (Nat.le_of_eq h) b

theorem exercise7 :
  ∀ (σ : Type) (test : σ → Bool) (body : σ → σ) (s t : σ), test s = true → PLDeep.M6_2.WhileEval test body s t → ∃ n, PLDeep.M6_2.whileApprox test body n (body s) = some t :=
  by
    intro σ test body s t hg he
    obtain ⟨n, hn⟩ := PLDeep.M6_2.approxComplete he
    cases n with
    | zero => simp [PLDeep.M6_2.whileApprox] at hn
    | succ n =>
      exact ⟨n, by simpa [PLDeep.M6_2.whileApprox, hg] using hn⟩

theorem exercise8 :
  ∀ (σ : Type) (test : σ → Bool) (body : σ → σ), (∀ s, test s = true) → ∀ s t, ¬ PLDeep.M6_2.WhileEval test body s t :=
  by
    intro σ test body hg s t he
    have hnone (n : Nat) : ∀ x, PLDeep.M6_2.whileApprox test body n x = none := by
      induction n with
      | zero => intro x; rfl
      | succ n ih =>
        intro x
        simpa [PLDeep.M6_2.whileApprox, hg x] using ih (body x)
    obtain ⟨n, hn⟩ := PLDeep.M6_2.approxComplete he
    rw [hnone n s] at hn
    cases hn

end Extra_M6_2
