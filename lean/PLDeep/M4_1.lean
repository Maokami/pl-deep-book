/-! # 프로그램 동치 -/
namespace PLDeep.M4_1

inductive Expr where
  | lit (b : Bool)
  | neg (e : Expr)
  | ite (test yes no : Expr)
  deriving DecidableEq

def eval : Expr → Bool
  | .lit b => b
  | .neg e => !(eval e)
  | .ite t y n => if eval t then eval y else eval n

/-- Every constructor other than hole puts the unique hole in one child. -/
inductive Ctx where
  | hole
  | neg (c : Ctx)
  | test (c : Ctx) (yes no : Expr)
  | yes (test : Expr) (c : Ctx) (no : Expr)
  | no (test yes : Expr) (c : Ctx)

def plug (e : Expr) : Ctx → Expr
  | .hole => e
  | .neg c => .neg (plug e c)
  | .test c y n => .ite (plug e c) y n
  | .yes t c n => .ite t (plug e c) n
  | .no t y c => .ite t y (plug e c)

def Contextual (e f : Expr) : Prop :=
  ∀ c, eval (plug e c) = eval (plug f c)

theorem plug_preserves (h : eval e = eval f) (c : Ctx) :
    eval (plug e c) = eval (plug f c) := by
  induction c with
  | hole => exact h
  | neg c ih => simp only [plug, eval, ih]
  | test c y n ih => simp only [plug, eval, ih]
  | yes t c n ih => simp only [plug, eval, ih]
  | no t y c ih => simp only [plug, eval, ih]

theorem contextual_iff : Contextual e f ↔ eval e = eval f :=
  ⟨fun h => h .hole, plug_preserves⟩

theorem doubleNeg (e : Expr) : Contextual (.neg (.neg e)) e := by
  apply contextual_iff.mpr
  change Bool.not (Bool.not (eval e)) = eval e
  cases eval e <;> rfl

def witness : Ctx :=
  .test .hole (.lit false) (.lit true)

theorem literals_distinguished :
    ¬ Contextual (.lit true) (.lit false) := by
  intro h
  have impossible : false = true := h witness
  cases impossible

end PLDeep.M4_1
