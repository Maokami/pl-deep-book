/-! # 양방향 타입 검사 -/
namespace PLDeep.M3_5

inductive Ty where
  | base : Ty
  | arr : Ty → Ty → Ty
  deriving DecidableEq, BEq, Repr

mutual
  inductive Syn where
    | var : Nat → Syn
    | app : Syn → Chk → Syn
    | ann : Chk → Ty → Syn

  inductive Chk where
    | lam : Chk → Chk
    | fromSyn : Syn → Chk
end

mutual
  def synth (Γ : List Ty) : Syn → Option Ty
    | .var i => Γ[i]?
    | .app f a => do
      let .arr dom cod ← synth Γ f | none
      if check Γ a dom then some cod else none
    | .ann e a => if check Γ e a then some a else none

  def check (Γ : List Ty) : Chk → Ty → Bool
    | .lam b, .arr a c => check (a :: Γ) b c
    | .lam _, .base => false
    | .fromSyn e, a =>
      match synth Γ e with
      | some inferred => decide (inferred = a)
      | none => false
end

inductive Tm where
  | var : Nat → Tm
  | app : Tm → Tm → Tm
  | lam : Tm → Tm

mutual
  def Syn.erase : Syn → Tm
    | .var i => .var i
    | .app f a => .app f.erase a.erase
    | .ann e _ => e.erase

  def Chk.erase : Chk → Tm
    | .lam b => .lam b.erase
    | .fromSyn e => e.erase
end

inductive HasType : List Ty → Tm → Ty → Prop where
  | var : Γ[i]? = some a → HasType Γ (.var i) a
  | lam : HasType (a :: Γ) b c → HasType Γ (.lam b) (.arr a c)
  | app : HasType Γ f (.arr a b) → HasType Γ x a → HasType Γ (.app f x) b

mutual
  theorem synthSound (Γ : List Ty) (e : Syn) (a : Ty)
      (h : synth Γ e = some a) : HasType Γ e.erase a := by
    cases e with
    | var i => exact .var h
    | app f x =>
      cases hf : synth Γ f with
      | none => simp [synth, hf] at h
      | some ty =>
        cases ty with
        | base => simp [synth, hf] at h
        | arr dom cod =>
          cases hx : check Γ x dom with
          | false => simp [synth, hf, hx] at h
          | true =>
            simp [synth, hf, hx] at h
            subst a
            exact .app (synthSound Γ f _ hf) (checkSound Γ x _ hx)
    | ann e expected =>
      cases he : check Γ e expected with
      | false => simp [synth, he] at h
      | true =>
        simp [synth, he] at h
        subst a
        exact checkSound Γ e _ he
  termination_by structural e

  theorem checkSound (Γ : List Ty) (e : Chk) (a : Ty)
      (h : check Γ e a = true) : HasType Γ e.erase a := by
    cases e with
    | lam b =>
      cases a with
      | base => simp [check] at h
      | arr dom cod => exact .lam (checkSound (dom :: Γ) b cod (by simpa [check] using h))
    | fromSyn e =>
      cases he : synth Γ e with
      | none => simp [check, he] at h
      | some inferred =>
        simp [check, he] at h
        subst a
        exact synthSound Γ e _ he
  termination_by structural e
end

def identity : Chk := .lam (.fromSyn (.var 0))

theorem identityChecks (a : Ty) : check [] identity (.arr a a) = true := by
  simp [identity, check, synth]

theorem identityRejectsBase : check [] identity .base = false := rfl

def appliedIdentity : Syn :=
  .app (.ann identity (.arr (.arr .base .base) (.arr .base .base))) identity

theorem appliedIdentitySynth : synth [] appliedIdentity = some (.arr .base .base) := rfl

end PLDeep.M3_5
