/-! # 타입 없는 λ-계산 -/
namespace PLDeep.M2_1

inductive Named where
  | var : String → Named
  | lam : String → Named → Named
  | app : Named → Named → Named
  deriving Repr

inductive Tm where
  | bound : Nat → Tm
  | free : String → Tm
  | lam : Tm → Tm
  | app : Tm → Tm → Tm
  deriving DecidableEq, Repr

def index (x : String) : List String → Option Nat
  | [] => none
  | y :: ys => if x == y then some 0 else (index x ys).map Nat.succ

def encode (scope : List String) : Named → Tm
  | .var x => (index x scope).elim (.free x) .bound
  | .lam x b => .lam (encode (x :: scope) b)
  | .app f a => .app (encode scope f) (encode scope a)

def Tm.freeVars : Tm → List String
  | .bound _ => []
  | .free x => [x]
  | .lam b => b.freeVars
  | .app f a => f.freeVars ++ a.freeVars

def Tm.Scoped (depth : Nat) : Tm → Prop
  | .bound i => i < depth
  | .free _ => True
  | .lam b => b.Scoped (depth + 1)
  | .app f a => f.Scoped depth ∧ a.Scoped depth

-- The replacement is intended to be scoped at depth zero.
def Tm.replaceFree (name : String) (arg : Tm) : Tm → Tm
  | .bound i => .bound i
  | .free x => if x == name then arg else .free x
  | .lam b => .lam (replaceFree name arg b)
  | .app f a => .app (replaceFree name arg f) (replaceFree name arg a)

theorem encodeAlphaExample :
    encode [] (.lam "x" (.var "x")) = encode [] (.lam "z" (.var "z")) := rfl

theorem captureAvoided :
    Tm.replaceFree "x" (.free "y") (encode [] (.lam "y" (.var "x"))) =
      .lam (.free "y") := rfl

theorem replaceAbsent (t : Tm) (x : String) (s : Tm) (h : x ∉ t.freeVars) :
    Tm.replaceFree x s t = t := by
  induction t with
  | bound => rfl
  | free y =>
    have hxy : x ≠ y := by simpa [Tm.freeVars] using h
    simp [Tm.replaceFree, Ne.symm hxy]
  | lam b ih => exact congrArg Tm.lam (ih h)
  | app f a ihf iha =>
    have both : x ∉ f.freeVars ∧ x ∉ a.freeVars := by simpa [Tm.freeVars] using h
    simp [Tm.replaceFree, ihf both.1, iha both.2]

end PLDeep.M2_1
