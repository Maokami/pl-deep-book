import PLDeep.TB3

/-! # 검증된 컴파일과 번역 검증 -/

namespace PLDeep.TB5

open PLDeep.TB3

def run (ρ : Env) : List Instr → Stack → Option Stack
  | [], s => some s
  | .push n :: cs, s => run ρ cs (n :: s)
  | .load x :: cs, s => run ρ cs (ρ x :: s)
  | .sub :: cs, r :: l :: s => run ρ cs ((l - r) :: s)
  | .sub :: _, _ => none

def foldSub (l r : Expr) : Expr :=
  match l, r with
  | .lit a, .lit b => .lit (a - b)
  | _, _ => .sub l r

theorem foldSound (ρ : Env) (l r : Expr) :
    eval ρ (foldSub l r) = eval ρ l - eval ρ r := by
  cases l <;> cases r <;> rfl

def normalize : Expr → Expr
  | .lit n => .lit n
  | .var x => .var x
  | .sub l r => foldSub (normalize l) (normalize r)

theorem normalizeSound (ρ : Env) (e : Expr) : eval ρ (normalize e) = eval ρ e := by
  induction e with
  | lit _ | var _ => rfl
  | sub l r ihL ihR => simp [normalize, foldSound, eval, ihL, ihR]

def symbolic : List Instr → List Expr → Option (List Expr)
  | [], s => some s
  | .push n :: cs, s => symbolic cs (.lit n :: s)
  | .load x :: cs, s => symbolic cs (.var x :: s)
  | .sub :: cs, r :: l :: s => symbolic cs (foldSub l r :: s)
  | .sub :: _, _ => none

theorem symbolicSound (ρ : Env) (cs : List Instr) (s : List Expr) :
    run ρ cs (s.map (eval ρ)) = (symbolic cs s).map (List.map (eval ρ)) := by
  induction cs generalizing s with
  | nil => rfl
  | cons i cs ih =>
    cases i with
    | push n => exact ih (.lit n :: s)
    | load x => exact ih (.var x :: s)
    | sub =>
      cases s with
      | nil => rfl
      | cons r s =>
        cases s with
        | nil => rfl
        | cons l s =>
          have h := ih (foldSub l r :: s)
          simpa only [List.map_cons, foldSound, run, symbolic] using h

def validate (e : Expr) (cs : List Instr) : Bool :=
  decide (symbolic cs [] = some [normalize e])

theorem checked {e : Expr} {cs : List Instr} (ok : validate e cs = true) (ρ : Env) :
    run ρ cs [] = some [eval ρ e] := by
  have h : symbolic cs [] = some [normalize e] := of_decide_eq_true ok
  have sound := symbolicSound ρ cs []
  simpa [h, normalizeSound] using sound

theorem acceptsFolded :
    validate (.sub (.lit 8) (.lit 3)) [.push 5] = true := by decide

theorem rejectsReversed :
    validate (.sub (.lit 8) (.lit 3)) [.push 3, .push 8, .sub] = false := by decide

end PLDeep.TB5
