/-! # 서브타이핑·존재 타입·Fω·모듈 -/
namespace PLDeep.M3_6

inductive Ty where
  | base : Ty
  | top : Ty
  | arr : Ty → Ty → Ty
  | prod : Ty → Ty → Ty
  deriving DecidableEq, Repr

inductive Sub : Ty → Ty → Prop where
  | base : Sub .base .base
  | top : Sub a .top
  | arr : Sub a₂ a₁ → Sub b₁ b₂ → Sub (.arr a₁ b₁) (.arr a₂ b₂)
  | prod : Sub a₁ a₂ → Sub b₁ b₂ → Sub (.prod a₁ b₁) (.prod a₂ b₂)

theorem subRefl (a : Ty) : Sub a a := by
  induction a with
  | base => exact .base
  | top => exact .top
  | arr _ _ iha ihb => exact .arr iha ihb
  | prod _ _ iha ihb => exact .prod iha ihb

theorem subTrans (b : Ty) (h : Sub a b) (k : Sub b c) : Sub a c := by
  induction b generalizing a c with
  | top =>
    cases k with
    | top => exact .top
  | base => cases h; exact k
  | arr dom cod ihDom ihCod =>
    cases k with
    | top => exact .top
    | arr kDom kCod =>
      cases h with
      | arr hDom hCod => exact .arr (ihDom kDom hDom) (ihCod hCod kCod)
  | prod l r ihL ihR =>
    cases k with
    | top => exact .top
    | prod kL kR =>
      cases h with
      | prod hL hR => exact .prod (ihL hL kL) (ihR hR kR)

structure Counter where
  Rep : Type
  initial : Rep
  step : Rep → Rep
  observe : Rep → Nat

def runTwo (c : Counter) : Nat :=
  c.observe (c.step (c.step c.initial))

def up : Counter := ⟨Nat, 0, Nat.succ, id⟩
def down : Counter := ⟨Nat, 2, fun n => n - 1, fun n => 2 - n⟩

theorem sameTwoObservations : runTwo up = runTwo down := rfl

inductive Kind where
  | star : Kind
  | arr : Kind → Kind → Kind
  deriving BEq, DecidableEq, Repr

inductive Op where
  | var : Nat → Op
  | fnTy : Op → Op → Op
  | lam : Kind → Op → Op
  | app : Op → Op → Op
  | all : Kind → Op → Op

def kindOf (Γ : List Kind) : Op → Option Kind
  | .var i => Γ[i]?
  | .fnTy a b => do
    let .star ← kindOf Γ a | none
    let .star ← kindOf Γ b | none
    return .star
  | .lam k body => do
    return .arr k (← kindOf (k :: Γ) body)
  | .app f a => do
    let .arr dom cod ← kindOf Γ f | none
    let k ← kindOf Γ a
    if dom == k then some cod else none
  | .all k body => do
    let .star ← kindOf (k :: Γ) body | none
    return .star

def duplicate : Op := .lam .star (.fnTy (.var 0) (.var 0))

theorem duplicateKind : kindOf [] duplicate = some (.arr .star .star) := rfl

end PLDeep.M3_6
