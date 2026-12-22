import PLDeep.M2_2
/-! # 연산 의미론 -/

namespace PLDeep.M2_3
open M2_1 (Tm)
open M2_2 (plug)

inductive Value : Tm → Prop where
  | lam : Value (.lam b)

inductive Step : Tm → Tm → Prop where
  | beta : Value a → Step (.app (.lam b) a) (plug b a)
  | left : Step f f' → Step (.app f a) (.app f' a)
  | right : Value f → Step a a' → Step (.app f a) (.app f a')

theorem valueNoStep (hv : Value t) (hs : Step t u) : False := by
  cases hv
  cases hs

theorem deterministic (h₁ : Step t u) (h₂ : Step t v) : u = v := by
  induction h₁ generalizing v with
  | beta ha =>
    cases h₂ with
    | beta => rfl
    | left hf => exact (valueNoStep .lam hf).elim
    | right _ hs => exact (valueNoStep ha hs).elim
  | left hs ih =>
    cases h₂ with
    | beta => exact (valueNoStep .lam hs).elim
    | left ht => rw [ih ht]
    | right hv _ => exact (valueNoStep hv hs).elim
  | right hv hs ih =>
    cases h₂ with
    | beta ha => exact (valueNoStep ha hs).elim
    | left ht => exact (valueNoStep hv ht).elim
    | right _ ht => rw [ih ht]

inductive Steps : Tm → Tm → Prop where
  | refl : Steps t t
  | next : Step t u → Steps u v → Steps t v

inductive Eval : Tm → Tm → Prop where
  | lam : Eval (.lam b) (.lam b)
  | app : Eval f (.lam b) → Eval a v → Eval (plug b v) w → Eval (.app f a) w

theorem evalValue (h : Eval t v) : Value v := by
  induction h with
  | lam => exact .lam
  | app _ _ _ _ _ ih => exact ih

theorem stepsLeft (h : Steps f g) (a : Tm) : Steps (.app f a) (.app g a) := by
  induction h with
  | refl => exact .refl
  | next step _ ih => exact .next (.left step) ih

theorem stepsRight (hf : Value f) (h : Steps a b) : Steps (.app f a) (.app f b) := by
  induction h with
  | refl => exact .refl
  | next step _ ih => exact .next (.right hf step) ih

theorem stepsTrans (h : Steps t u) (k : Steps u v) : Steps t v := by
  induction h with
  | refl => exact k
  | next step _ ih => exact .next step (ih k)

theorem evalToSteps (h : Eval t v) : Steps t v := by
  induction h with
  | lam => exact .refl
  | app _ ha _ ihf iha ihb =>
    exact stepsTrans (stepsLeft ihf _)
      (stepsTrans (stepsRight .lam iha) (.next (.beta (evalValue ha)) ihb))

theorem stepBackwards (s : Step t u) (h : Eval u v) : Eval t v := by
  induction s generalizing v with
  | beta ha =>
    cases ha
    exact .app .lam .lam h
  | left _ ih =>
    cases h with
    | app hf ha hb => exact .app (ih hf) ha hb
  | right _ _ ih =>
    cases h with
    | app hf ha hb => exact .app hf (ih ha) hb

theorem stepsToEval (h : Steps t v) (hv : Value v) : Eval t v := by
  induction h with
  | refl => cases hv; exact .lam
  | next step _ ih => exact stepBackwards step (ih hv)

end PLDeep.M2_3
