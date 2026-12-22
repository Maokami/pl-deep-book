import PLDeep.W03

namespace PLDeep.W04

open W03

def duplicate {A : Type} (x : A) : A × A := (x, x)

theorem betaProjection {A : Type} (x : A) :
    (duplicate x).2 = x :=
  rfl

theorem doubleNegIntro {A : Prop} (a : A) : ¬ ¬ A :=
  fun notA => notA a

theorem doubleNegEM (A : Prop) : ¬ ¬ (A ∨ ¬ A) :=
  fun noEM => noEM (Or.inr (fun a => noEM (Or.inl a)))

structure Frame where
  World : Type
  le : World → World → Prop
  refl : ∀ w, le w w
  trans : ∀ {w u v}, le w u → le u v → le w v
  atom : World → Nat → Prop
  atomMono : ∀ {w v n}, le w v → atom w n → atom v n

def Forces (M : Frame) (w : M.World) : Form → Prop
  | .atom n => M.atom w n
  | .bot => False
  | .and A B => Forces M w A ∧ Forces M w B
  | .or A B => Forces M w A ∨ Forces M w B
  | .imp A B => ∀ v, M.le w v → Forces M v A → Forces M v B

theorem persistence (M : Frame) (A : Form) {w v : M.World}
    (access : M.le w v) (truth : Forces M w A) : Forces M v A := by
  induction A generalizing w v with
  | atom n => exact M.atomMono access truth
  | bot => exact truth
  | and A B left right => exact ⟨left access truth.1, right access truth.2⟩
  | or A B left right =>
      cases truth with
      | inl h => exact Or.inl (left access h)
      | inr h => exact Or.inr (right access h)
  | imp A B _ _ =>
      intro u vu prem
      exact truth u (M.trans access vu) prem

def Holds (M : Frame) (w : M.World) (Γ : Context) : Prop :=
  ∀ {A}, A ∈ Γ → Forces M w A

theorem extendHolds {M : Frame} {w : M.World}
    (ctx : Holds M w Γ) (fact : Forces M w A) : Holds M w (A :: Γ) := by
  intro B member
  cases member with
  | head => exact fact
  | tail _ old => exact ctx old

theorem kripkeSound (M : Frame) (proof : Derives Γ A) (w : M.World)
    (ctx : Holds M w Γ) : Forces M w A := by
  induction proof generalizing w with
  | hyp member => exact ctx member
  | andI _ _ left right => exact ⟨left w ctx, right w ctx⟩
  | andL _ ih => exact (ih w ctx).1
  | andR _ ih => exact (ih w ctx).2
  | orL _ ih => exact Or.inl (ih w ctx)
  | orR _ ih => exact Or.inr (ih w ctx)
  | orE _ _ _ major left right =>
      cases major w ctx with
      | inl a => exact left w (extendHolds ctx a)
      | inr b => exact right w (extendHolds ctx b)
  | impI _ ih =>
      intro v access prem
      have later : Holds M v _ := fun member => persistence M _ access (ctx member)
      exact ih v (extendHolds later prem)
  | impE _ _ major minor => exact major w ctx w (M.refl w) (minor w ctx)
  | botE _ ih => exact False.elim (ih w ctx)

def twoWorlds : Frame where
  World := Bool
  le w v := w = true → v = true
  refl _ h := h
  trans h₁ h₂ h := h₂ (h₁ h)
  atom w _ := w = true
  atomMono access h := access h

theorem rootRejectsEM (n : Nat) :
    ¬ Forces twoWorlds false (.or (.atom n) (neg (.atom n))) := by
  intro truth
  cases truth with
  | inl atom =>
      change false = true at atom
      cases atom
  | inr notAtom =>
      exact notAtom true (fun _ => rfl) rfl

theorem emNotDerivable (n : Nat) :
    ¬ Derives [] (.or (.atom n) (neg (.atom n))) := by
  intro proof
  apply rootRejectsEM n
  apply kripkeSound twoWorlds proof false
  intro _ member
  cases member

end PLDeep.W04
