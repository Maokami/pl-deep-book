/-! # 합성적 의미론과 시뮬레이션 -/

namespace PLDeep.TB3

inductive Expr where
  | lit (n : Nat)
  | var (x : Nat)
  | sub (l r : Expr)
  deriving DecidableEq, Repr

abbrev Env := Nat → Nat
abbrev Stack := List Nat

def eval (ρ : Env) : Expr → Nat
  | .lit n => n
  | .var x => ρ x
  | .sub l r => eval ρ l - eval ρ r

inductive Instr where
  | push (n : Nat)
  | load (x : Nat)
  | sub
  deriving Repr

def compile : Expr → List Instr
  | .lit n => [.push n]
  | .var x => [.load x]
  | .sub l r => compile l ++ compile r ++ [.sub]

inductive Work where
  | eval (e : Expr)
  | sub

def lower : List Work → List Instr
  | [] => []
  | .eval e :: ks => compile e ++ lower ks
  | .sub :: ks => .sub :: lower ks

inductive Source (ρ : Env) : List Work × Stack → List Work × Stack → Prop where
  | literal : Source ρ (.eval (.lit n) :: ks, s) (ks, n :: s)
  | lookup : Source ρ (.eval (.var x) :: ks, s) (ks, ρ x :: s)
  | expand : Source ρ (.eval (.sub l r) :: ks, s) (.eval l :: .eval r :: .sub :: ks, s)
  | subtract : Source ρ (.sub :: ks, r :: l :: s) (ks, (l - r) :: s)

inductive Target (ρ : Env) : List Instr × Stack → List Instr × Stack → Prop where
  | push : Target ρ (.push n :: cs, s) (cs, n :: s)
  | load : Target ρ (.load x :: cs, s) (cs, ρ x :: s)
  | subtract : Target ρ (.sub :: cs, r :: l :: s) (cs, (l - r) :: s)

inductive Star (step : α → α → Prop) : α → α → Prop where
  | nil : Star step a a
  | cons : step a b → Star step b c → Star step a c

theorem Star.trans {step : α → α → Prop} {a b c : α}
    (l : Star step a b) (r : Star step b c) : Star step a c := by
  induction l with
  | nil => exact r
  | cons h _ ih => exact .cons h (ih r)

def translate (q : List Work × Stack) : List Instr × Stack := (lower q.1, q.2)

theorem forward {ρ : Env} {q q'} (h : Source ρ q q') :
    Star (Target ρ) (translate q) (translate q') := by
  cases h with
  | literal => exact .cons .push .nil
  | lookup => exact .cons .load .nil
  | subtract => exact .cons .subtract .nil
  | expand =>
    simp only [translate, lower, compile, List.append_assoc, List.singleton_append]
    exact .nil

def workSize : Expr → Nat
  | .lit _ | .var _ => 1
  | .sub l r => workSize l + (workSize r + 2)

def rank : List Work → Nat
  | [] => 0
  | .eval e :: ks => workSize e + rank ks
  | .sub :: ks => 1 + rank ks

theorem rankDrops {ρ : Env} {q q'} (h : Source ρ q q') : rank q'.1 < rank q.1 := by
  cases h <;> simp [rank, workSize] <;> omega

theorem forwardRun {ρ : Env} {q q'} (run : Star (Source ρ) q q') :
    Star (Target ρ) (translate q) (translate q') := by
  induction run with
  | nil => exact .nil
  | cons h _ ih => exact (forward h).trans ih

theorem sourceEval (ρ : Env) (e : Expr) (ks : List Work) (s : Stack) :
    Star (Source ρ) (.eval e :: ks, s) (ks, eval ρ e :: s) := by
  induction e generalizing ks s with
  | lit _ => exact .cons .literal .nil
  | var _ => exact .cons .lookup .nil
  | sub l r ihL ihR =>
    exact .cons .expand
      ((ihL (.eval r :: .sub :: ks) s).trans
        ((ihR (.sub :: ks) (eval ρ l :: s)).trans (.cons .subtract .nil)))

theorem compiledTrace (ρ : Env) (e : Expr) (s : Stack) :
    Star (Target ρ) (compile e, s) ([], eval ρ e :: s) := by
  simpa [translate, lower] using forwardRun (sourceEval ρ e [] s)

end PLDeep.TB3
