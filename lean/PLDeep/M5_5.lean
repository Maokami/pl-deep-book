import PLDeep.M5_1

/-! # 평가에 의한 정규화 -/
namespace PLDeep.M5_5

open PLDeep.M5_1

inductive Error where
  | outOfFuel
  | unboundIndex (i : Nat)
  | escapedLevel (level depth : Nat)
  | expectedFunction
  | expectedPair
  | expectedPath
  deriving Repr, DecidableEq

inductive Val where
  | univ (level : Nat)
  | pi (dom : Val) (cod : Expr) (saved : List Val)
  | sigma (dom : Val) (cod : Expr) (saved : List Val)
  | lam (body : Expr) (saved : List Val)
  | pair (fst snd : Val)
  | id (carrier lhs rhs : Val)
  | refl (witness : Val)
  | free (level : Nat)
  | app (fn arg : Val)
  | fst (pair : Val)
  | snd (pair : Val)
  | j (level : Nat) (carrier lhs motive base rhs path : Val)
  deriving Repr

abbrev Env := List Val

def Val.isNeutral : Val → Bool
  | .free _ | .app .. | .fst _ | .snd _ | .j .. => true
  | _ => false

def project (first : Bool) (v : Val) : Except Error Val :=
  match v with
  | .pair x y => .ok (if first then x else y)
  | v =>
    if v.isNeutral then .ok (if first then .fst v else .snd v)
    else .error .expectedPair

mutual
  def eval : Nat → Env → Expr → Except Error Val
    | 0, _, _ => .error .outOfFuel
    | n + 1, ρ, e => do
      match e with
      | .var i =>
        match ρ[i]? with
        | some v => pure v
        | none => throw (.unboundIndex i)
      | .univ l => pure (.univ l)
      | .pi a b => pure (.pi (← eval n ρ a) b ρ)
      | .sigma a b => pure (.sigma (← eval n ρ a) b ρ)
      | .lam b => pure (.lam b ρ)
      | .app f a => applyVal n (← eval n ρ f) (← eval n ρ a)
      | .pair x y => pure (.pair (← eval n ρ x) (← eval n ρ y))
      | .fst p => project true (← eval n ρ p)
      | .snd p => project false (← eval n ρ p)
      | .id a x y => pure (.id (← eval n ρ a) (← eval n ρ x) (← eval n ρ y))
      | .refl x => pure (.refl (← eval n ρ x))
      | .j l a x m b y p =>
        let vp ← eval n ρ p
        match vp with
        | .refl _ => eval n ρ b
        | v =>
          if v.isNeutral then
            pure (.j l (← eval n ρ a) (← eval n ρ x) (← eval n ρ m)
              (← eval n ρ b) (← eval n ρ y) v)
          else throw .expectedPath
      | .ann t _ => eval n ρ t
  termination_by structural fuel => fuel

  def applyVal : Nat → Val → Val → Except Error Val
    | 0, _, _ => .error .outOfFuel
    | n + 1, .lam b ρ, a => eval n (a :: ρ) b
    | _ + 1, f, a =>
      if f.isNeutral then .ok (.app f a) else .error .expectedFunction
  termination_by structural fuel => fuel
end

def quote : Nat → Nat → Val → Except Error Expr
  | 0, _, _ => .error .outOfFuel
  | n + 1, depth, v => do
    match v with
    | .univ l => pure (.univ l)
    | .pi a b ρ =>
      let dom ← quote n depth a
      let cod ← quote n (depth + 1) (← eval n (.free depth :: ρ) b)
      pure (.pi dom cod)
    | .sigma a b ρ =>
      let dom ← quote n depth a
      let cod ← quote n (depth + 1) (← eval n (.free depth :: ρ) b)
      pure (.sigma dom cod)
    | .lam b ρ =>
      pure (.lam (← quote n (depth + 1) (← eval n (.free depth :: ρ) b)))
    | .pair a b => pure (.pair (← quote n depth a) (← quote n depth b))
    | .id a x y =>
      pure (.id (← quote n depth a) (← quote n depth x) (← quote n depth y))
    | .refl x => pure (.refl (← quote n depth x))
    | .free l =>
      if l < depth then pure (.var (depth - 1 - l)) else throw (.escapedLevel l depth)
    | .app f a => pure (.app (← quote n depth f) (← quote n depth a))
    | .fst p => pure (.fst (← quote n depth p))
    | .snd p => pure (.snd (← quote n depth p))
    | .j l a x m b y p =>
      pure (.j l (← quote n depth a) (← quote n depth x) (← quote n depth m)
        (← quote n depth b) (← quote n depth y) (← quote n depth p))

def openEnv : Nat → Env
  | 0 => []
  | d + 1 => .free d :: openEnv d

def normalize (fuel depth : Nat) (e : Expr) : Except Error Expr := do
  let v ← eval fuel (openEnv depth) e
  quote fuel depth v

theorem beta_open :
    normalize 20 1 (.app (.lam (.lam (.var 1))) (.var 0)) =
      .ok (.lam (.var 1)) := rfl

theorem project_pair :
    normalize 20 0 (.fst (.pair (.univ 0) (.univ 1))) = .ok (.univ 0) := rfl

theorem quote_neutral_app :
    normalize 20 2 (.app (.var 1) (.var 0)) = .ok (.app (.var 1) (.var 0)) := rfl

theorem normalize_family :
    normalize 20 0 (.pi (.univ 0) (.app (.lam (.var 0)) (.var 0))) =
      .ok (.pi (.univ 0) (.var 0)) := rfl

def stuckJ : Expr :=
  .j 2 (.univ 1) (.univ 0) (.lam (.lam (.univ 1))) (.univ 0)
    (.univ 0) (.var 0)

theorem quote_neutral_j : normalize 20 1 stuckJ = .ok stuckJ := rfl

theorem quote_raw_redex :
    quote 3 0 (.app (.lam (.var 0) []) (.univ 0)) =
      .ok (.app (.lam (.var 0)) (.univ 0)) := rfl

theorem empty_fuel : normalize 0 0 (.univ 0) = .error .outOfFuel := rfl

#eval normalize 20 1 (.app (.lam (.lam (.var 1))) (.var 0))
#eval normalize 20 2 (.app (.var 1) (.var 0))
#eval normalize 20 1 stuckJ

end PLDeep.M5_5
