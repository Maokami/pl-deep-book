import PLDeep.M2_3
/-! # 단순 타입 λ-계산과 타입 안전성 -/

namespace PLDeep.M3_1
open M2_1 (Tm)
open M2_2 (liftRen rename liftSub subst single plug)
open M2_3 (Value Step Steps)

inductive Ty where
  | base : Ty
  | arr : Ty → Ty → Ty
  deriving DecidableEq, Repr

inductive HasType : List Ty → Tm → Ty → Prop where
  | var : Γ[i]? = some a → HasType Γ (.bound i) a
  | lam : HasType (a :: Γ) b c → HasType Γ (.lam b) (.arr a c)
  | app : HasType Γ f (.arr a b) → HasType Γ x a → HasType Γ (.app f x) b

theorem renameTyped (h : HasType Γ t a)
    (ok : ∀ i b, Γ[i]? = some b → Δ[ρ i]? = some b) :
    HasType Δ (rename ρ t) a := by
  induction h generalizing Δ ρ with
  | var h => exact .var (ok _ _ h)
  | lam _ ih =>
    apply HasType.lam
    apply ih
    intro i b h
    cases i with
    | zero => exact h
    | succ i => exact ok i b h
  | app _ _ ihf ihx => exact .app (ihf ok) (ihx ok)

theorem weaken (h : HasType Γ t a) (b : Ty) :
    HasType (b :: Γ) (rename Nat.succ t) a :=
  renameTyped h (fun _ _ hi => hi)

theorem substTyped (h : HasType Γ t a)
    (ok : ∀ i b, Γ[i]? = some b → HasType Δ (σ i) b) :
    HasType Δ (subst σ t) a := by
  induction h generalizing Δ σ with
  | var h => exact ok _ _ h
  | lam _ ih =>
    apply HasType.lam
    apply ih
    intro i b hi
    cases i with
    | zero =>
      simp only [List.getElem?_cons_zero, Option.some.injEq] at hi
      subst b
      exact .var rfl
    | succ i => exact weaken (ok i b hi) _
  | app _ _ ihf ihx => exact .app (ihf ok) (ihx ok)

theorem substTop (hb : HasType (a :: Γ) b c) (hx : HasType Γ x a) :
    HasType Γ (plug b x) c := by
  apply substTyped hb
  intro i d hi
  cases i with
  | zero =>
    simp only [List.getElem?_cons_zero, Option.some.injEq] at hi
    subst d
    exact hx
  | succ i => exact .var hi

theorem canonicalArrow (hv : Value t) (ht : HasType Γ t (.arr a b)) :
    ∃ body, t = .lam body ∧ HasType (a :: Γ) body b := by
  cases hv
  cases ht with
  | lam hb => exact ⟨_, rfl, hb⟩

theorem progress (h : HasType [] t a) : Value t ∨ ∃ u, Step t u := by
  generalize he : ([] : List Ty) = Γ at h
  induction h with
  | var hi => simp [← he] at hi
  | lam => exact Or.inl .lam
  | app hf _ ihf ihx =>
    rcases ihf he with hvf | ⟨f', hs⟩
    · rcases ihx he with hvx | ⟨x', hs⟩
      · obtain ⟨body, rfl, _⟩ := canonicalArrow hvf hf
        exact Or.inr ⟨_, .beta hvx⟩
      · exact Or.inr ⟨_, .right hvf hs⟩
    · exact Or.inr ⟨_, .left hs⟩

theorem preservation (s : Step t u) (h : HasType Γ t a) : HasType Γ u a := by
  induction s generalizing Γ a with
  | beta =>
    cases h with
    | app hf hx =>
      cases hf with
      | lam hb => exact substTop hb hx
  | left _ ih =>
    cases h with
    | app hf hx => exact .app (ih hf) hx
  | right _ _ ih =>
    cases h with
    | app hf hx => exact .app hf (ih hx)

theorem preservationMany (s : Steps t u) (h : HasType Γ t a) : HasType Γ u a := by
  induction s with
  | refl => exact h
  | next step _ ih => exact ih (preservation step h)

end PLDeep.M3_1
