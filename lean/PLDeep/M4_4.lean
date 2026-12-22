/-! # 쌍시뮬레이션과 step-indexing 입문 -/
namespace PLDeep.M4_4

abbrev LTS (S L : Type) := S → L → S → Prop

def Matches (step : LTS S L) (R : S → S → Prop) (p q : S) : Prop :=
  (∀ l p', step p l p' → ∃ q', step q l q' ∧ R p' q') ∧
  (∀ l q', step q l q' → ∃ p', step p l p' ∧ R p' q')

def Bisim (step : LTS S L) (R : S → S → Prop) : Prop :=
  ∀ p q, R p q → Matches step R p q

def Bisimilar (step : LTS S L) (p q : S) : Prop :=
  ∃ R, Bisim step R ∧ R p q

def Approx (step : LTS S L) : Nat → S → S → Prop
  | 0 => fun _ _ => True
  | n + 1 => Matches step (Approx step n)

theorem bisim_approx (h : Bisim step R) (n : Nat) (hr : R p q) :
    Approx step n p q := by
  induction n generalizing p q with
  | zero => trivial
  | succ n ih =>
    obtain ⟨go, back⟩ := h p q hr
    constructor
    · intro l p' hs
      obtain ⟨q', hq, hrel⟩ := go l p' hs
      exact ⟨q', hq, ih hrel⟩
    · intro l q' hs
      obtain ⟨p', hp, hrel⟩ := back l q' hs
      exact ⟨p', hp, ih hrel⟩

inductive State where
  | solo | even | odd | dead

inductive Tick : LTS State Unit where
  | solo : Tick .solo () .solo
  | even : Tick .even () .odd
  | odd : Tick .odd () .even

inductive Align : State → State → Prop where
  | atEven : Align .solo .even
  | atOdd : Align .solo .odd

theorem align_bisim : Bisim Tick Align := by
  intro p q h
  cases h with
  | atEven =>
    constructor
    · intro l p' hs
      cases hs
      exact ⟨.odd, .even, .atOdd⟩
    · intro l q' hs
      cases hs
      exact ⟨.solo, .solo, .atOdd⟩
  | atOdd =>
    constructor
    · intro l p' hs
      cases hs
      exact ⟨.even, .odd, .atEven⟩
    · intro l q' hs
      cases hs
      exact ⟨.solo, .solo, .atEven⟩

theorem solo_even : Bisimilar Tick .solo .even :=
  ⟨Align, align_bisim, .atEven⟩

theorem dead_fails_at_one : ¬ Approx Tick 1 .solo .dead := by
  intro h
  obtain ⟨q', hstep, _⟩ := h.1 () .solo .solo
  cases hstep

theorem solo_dead : ¬ Bisimilar Tick .solo .dead := by
  intro h
  obtain ⟨_, hR, hr⟩ := h
  exact dead_fails_at_one (bisim_approx hR 1 hr)

end PLDeep.M4_4
