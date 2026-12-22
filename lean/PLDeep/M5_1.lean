/-! # 의존 타입 이론의 판단과 Π·Σ -/
namespace PLDeep.M5_1

/-- Raw syntax. Indices count binders from the most recent binder. -/
inductive Expr where
  | var (index : Nat)
  | univ (level : Nat)
  | pi (dom cod : Expr)
  | lam (body : Expr)
  | app (fn arg : Expr)
  | sigma (dom cod : Expr)
  | pair (fst snd : Expr)
  | fst (pair : Expr)
  | snd (pair : Expr)
  | id (carrier lhs rhs : Expr)
  | refl (witness : Expr)
  | j (level : Nat) (carrier lhs motive base rhs path : Expr)
  | ann (term type : Expr)
  deriving Repr, DecidableEq, BEq

def liftRen (ren : Nat → Nat) : Nat → Nat
  | 0 => 0
  | i + 1 => ren i + 1

def rename (ren : Nat → Nat) : Expr → Expr
  | .var i => .var (ren i)
  | .univ l => .univ l
  | .pi a b => .pi (rename ren a) (rename (liftRen ren) b)
  | .lam b => .lam (rename (liftRen ren) b)
  | .app f a => .app (rename ren f) (rename ren a)
  | .sigma a b => .sigma (rename ren a) (rename (liftRen ren) b)
  | .pair a b => .pair (rename ren a) (rename ren b)
  | .fst p => .fst (rename ren p)
  | .snd p => .snd (rename ren p)
  | .id a x y => .id (rename ren a) (rename ren x) (rename ren y)
  | .refl x => .refl (rename ren x)
  | .j l a x m b y p =>
      .j l (rename ren a) (rename ren x) (rename ren m)
        (rename ren b) (rename ren y) (rename ren p)
  | .ann t a => .ann (rename ren t) (rename ren a)

def weaken : Expr → Expr := rename Nat.succ

def liftSub (sub : Nat → Expr) : Nat → Expr
  | 0 => .var 0
  | i + 1 => weaken (sub i)

def subst (sub : Nat → Expr) : Expr → Expr
  | .var i => sub i
  | .univ l => .univ l
  | .pi a b => .pi (subst sub a) (subst (liftSub sub) b)
  | .lam b => .lam (subst (liftSub sub) b)
  | .app f a => .app (subst sub f) (subst sub a)
  | .sigma a b => .sigma (subst sub a) (subst (liftSub sub) b)
  | .pair a b => .pair (subst sub a) (subst sub b)
  | .fst p => .fst (subst sub p)
  | .snd p => .snd (subst sub p)
  | .id a x y => .id (subst sub a) (subst sub x) (subst sub y)
  | .refl x => .refl (subst sub x)
  | .j l a x m b y p =>
      .j l (subst sub a) (subst sub x) (subst sub m)
        (subst sub b) (subst sub y) (subst sub p)
  | .ann t a => .ann (subst sub t) (subst sub a)

def inst (body arg : Expr) : Expr :=
  subst (fun | 0 => arg | i + 1 => .var i) body

abbrev Ctx := List Expr

/-- Entries are scoped over their own older entries. Weaken once per crossed binder. -/
def lookup : Ctx → Nat → Option Expr
  | [], _ => none
  | a :: _, 0 => some (weaken a)
  | _ :: Γ, i + 1 => (lookup Γ i).map weaken

def polyIdTy : Expr := .pi (.univ 0) (.pi (.var 0) (.var 1))
def polyId : Expr := .ann (.lam (.lam (.var 0))) polyIdTy
def packageTy : Expr := .sigma (.univ 0) (.var 0)

theorem substitute_under_lambda :
    inst (.lam (.var 1)) (.var 0) = .lam (.var 1) := rfl

theorem package_second_type :
    inst (.var 0) (.fst (.var 0)) = .fst (.var 0) := rfl

theorem lookup_dependent :
    lookup [.var 0, .univ 0] 0 = some (.var 1) := rfl

end PLDeep.M5_1
