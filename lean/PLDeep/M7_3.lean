/-! # 요약 해석과 자동 검증 -/

namespace PLDeep.M7_3

inductive Sign where
  | neg | zero | pos
  deriving DecidableEq, Repr

def sign (n : Int) : Sign := if n < 0 then .neg else if n = 0 then .zero else .pos

abbrev Abstract := Sign → Prop

def alpha (P : Int → Prop) : Abstract := fun s => ∃ x, P x ∧ sign x = s
def gamma (A : Abstract) : Int → Prop := fun x => A (sign x)

theorem galois (P : Int → Prop) (A : Abstract) :
    (∀ s, alpha P s → A s) ↔ (∀ x, P x → gamma A x) := by
  constructor
  · intro h x hx
    exact h _ ⟨x, hx, rfl⟩
  · intro h s hs
    obtain ⟨x, hx, rfl⟩ := hs
    exact h x hx

def addTable : Sign → Sign → Abstract
  | .zero, t => fun r => r = t
  | s, .zero => fun r => r = s
  | .neg, .neg => fun r => r = .neg
  | .pos, .pos => fun r => r = .pos
  | _, _ => fun _ => True

theorem addTableSound (x y : Int) : addTable (sign x) (sign y) (sign (x + y)) := by
  by_cases hx : x = 0
  · subst x
    simp [sign, addTable]
  by_cases hy : y = 0
  · subst y
    have eq (s : Sign) : addTable s .zero s := by cases s <;> rfl
    simpa [sign, hx] using eq (sign x)
  unfold sign
  split <;> split <;> simp_all [addTable] <;> split <;> simp_all <;> omega

def add (A B : Abstract) : Abstract :=
  fun r => ∃ s t, A s ∧ B t ∧ addTable s t r

theorem addSound {A B : Abstract} {x y : Int}
    (hx : gamma A x) (hy : gamma B y) : gamma (add A B) (x + y) :=
  ⟨sign x, sign y, hx, hy, addTableSound x y⟩

inductive Expr where
  | lit (n : Int)
  | var (x : Nat)
  | sum (l r : Expr)

def eval (env : Nat → Int) : Expr → Int
  | .lit n => n
  | .var x => env x
  | .sum l r => eval env l + eval env r

def analyze (env : Nat → Abstract) : Expr → Abstract
  | .lit n => fun r => r = sign n
  | .var x => env x
  | .sum l r => add (analyze env l) (analyze env r)

theorem analyzeSound (e : Expr) {env : Nat → Int} {abs : Nat → Abstract}
    (h : ∀ x, gamma (abs x) (env x)) : gamma (analyze abs e) (eval env e) := by
  induction e with
  | lit _ => rfl
  | var x => exact h x
  | sum _ _ ih₁ ih₂ => exact addSound ih₁ ih₂

end PLDeep.M7_3
