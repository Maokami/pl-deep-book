import PLDeep.M5_5

/-! # 커널·정교화·작은 타입 검사기 -/
namespace PLDeep.M5_6

open PLDeep.M5_1
open PLDeep.M5_5 (normalize)

inductive Error where
  | outOfFuel
  | normalization (err : PLDeep.M5_5.Error)
  | unbound (i : Nat)
  | cannotInfer (e : Expr)
  | expectedUniverse (actual : Expr)
  | expectedPi (actual : Expr)
  | expectedSigma (actual : Expr)
  | mismatch (actual expected : Expr)
  deriving Repr, DecidableEq

def norm (fuel : Nat) (Γ : Ctx) (e : Expr) : Except Error Expr :=
  (normalize fuel Γ.length e).mapError .normalization

def convert (fuel : Nat) (Γ : Ctx) (actual expected : Expr) : Except Error Unit := do
  let a ← norm fuel Γ actual
  let b ← norm fuel Γ expected
  if a = b then pure () else throw (.mismatch a b)

def jMotiveType (level : Nat) (a x : Expr) : Expr :=
  .pi a (.pi (.id (weaken a) (weaken x) (.var 0)) (.univ level))

mutual
  def infer : Nat → Ctx → Expr → Except Error Expr
    | 0, _, _ => .error .outOfFuel
    | n + 1, Γ, e => do
      match e with
      | .var i =>
        match lookup Γ i with
        | some a => pure a
        | none => throw (.unbound i)
      | .univ l => pure (.univ (l + 1))
      | .pi a b | .sigma a b =>
        let i ← inferLevel n Γ a
        let j ← inferLevel n (a :: Γ) b
        pure (.univ (max i j))
      | .lam _ | .pair .. => throw (.cannotInfer e)
      | .app f a =>
        let ty ← norm n Γ (← infer n Γ f)
        match ty with
        | .pi dom cod =>
          check n Γ a dom
          pure (inst cod a)
        | ty => throw (.expectedPi ty)
      | .fst p =>
        let ty ← norm n Γ (← infer n Γ p)
        match ty with
        | .sigma dom _ => pure dom
        | ty => throw (.expectedSigma ty)
      | .snd p =>
        let ty ← norm n Γ (← infer n Γ p)
        match ty with
        | .sigma _ cod => pure (inst cod (.fst p))
        | ty => throw (.expectedSigma ty)
      | .id a x y =>
        let l ← inferLevel n Γ a
        check n Γ x a
        check n Γ y a
        pure (.univ l)
      | .refl x =>
        let a ← infer n Γ x
        pure (.id a x x)
      | .j l a x m b y p =>
        let _ ← inferLevel n Γ a
        check n Γ x a
        check n Γ y a
        check n Γ p (.id a x y)
        check n Γ m (jMotiveType l a x)
        check n Γ b (.app (.app m x) (.refl x))
        pure (.app (.app m y) p)
      | .ann t a =>
        let _ ← inferLevel n Γ a
        check n Γ t a
        pure a
  termination_by structural fuel => fuel

  def inferLevel : Nat → Ctx → Expr → Except Error Nat
    | 0, _, _ => .error .outOfFuel
    | n + 1, Γ, e => do
      match ← norm n Γ (← infer n Γ e) with
      | .univ l => pure l
      | actual => throw (.expectedUniverse actual)
  termination_by structural fuel => fuel

  /-- The context and expected type have already passed formation checks. -/
  def check : Nat → Ctx → Expr → Expr → Except Error Unit
    | 0, _, _, _ => .error .outOfFuel
    | n + 1, Γ, e, expected => do
      match e with
      | .lam b =>
        match ← norm n Γ expected with
        | .pi dom cod => check n (dom :: Γ) b cod
        | ty => throw (.expectedPi ty)
      | .pair x y =>
        match ← norm n Γ expected with
        | .sigma dom cod =>
          check n Γ x dom
          check n Γ y (inst cod x)
        | ty => throw (.expectedSigma ty)
      | .refl x =>
        let target ← norm n Γ expected
        match target with
        | .id a lhs rhs =>
          check n Γ x a
          convert n Γ x lhs
          convert n Γ x rhs
        | _ => convert n Γ (← infer n Γ e) target
      | _ => convert n Γ (← infer n Γ e) expected
  termination_by structural fuel => fuel
end

def inferClosed (fuel : Nat) (e : Expr) : Except Error Expr := infer fuel [] e

def checkClosed (fuel : Nat) (e expected : Expr) : Except Error Unit := do
  let _ ← inferLevel fuel [] expected
  check fuel [] e expected

def universeId : Expr := .ann (.lam (.var 0)) (.pi (.univ 2) (.univ 2))
def smallPackage : Expr := .ann (.pair (.univ 1) (.pi (.univ 1) (.univ 1)))
  (.sigma (.univ 2) (.var 0))
def validPackage : Expr := .ann (.pair (.univ 1) (.univ 0))
  (.sigma (.univ 2) (.var 0))
def pathDemo : Expr :=
  .j 2 (.univ 1) (.univ 0) (.lam (.lam (.univ 1))) (.univ 0)
    (.univ 0) (.refl (.univ 0))

theorem infer_poly_id : inferClosed 100 polyId = .ok polyIdTy := rfl

theorem rejects_type_in_type :
    checkClosed 100 (.univ 0) (.univ 0) =
      .error (.mismatch (.univ 1) (.univ 0)) := rfl

theorem conversion_in_expected_type :
    checkClosed 100 (.univ 0) (.app universeId (.univ 1)) = .ok () := rfl

theorem package_projection :
    checkClosed 100 (.snd validPackage) (.univ 1) = .ok () := rfl

theorem bad_package :
    inferClosed 100 smallPackage = .error (.mismatch (.univ 2) (.univ 1)) := rfl

theorem j_checks : checkClosed 100 pathDemo (.univ 1) = .ok () := rfl

theorem j_computes : normalize 100 0 pathDemo = .ok (.univ 0) := rfl

theorem rejects_distinct_endpoints :
    checkClosed 100 (.refl (.univ 1))
      (.id (.univ 2) (.univ 1) (.pi (.univ 1) (.univ 1))) =
      .error (.mismatch (.univ 1) (.pi (.univ 1) (.univ 1))) := rfl

private def badPi : Expr := .pi (.lam (.var 0)) (.lam (.var 0))

theorem annotation_needs_formation :
    check 100 [] (.lam (.var 0)) badPi = .ok () ∧
    inferClosed 100 (.ann (.lam (.var 0)) badPi) =
      .error (.cannotInfer (.lam (.var 0))) := ⟨rfl, rfl⟩

#eval inferClosed 100 polyId
#eval checkClosed 100 (.snd validPackage) (.univ 1)
#eval inferClosed 100 smallPackage
#eval checkClosed 100 pathDemo (.univ 1)

end PLDeep.M5_6
