/-! # 1차 논리와 모델 -/

namespace PLDeep.W05

inductive Term (n : Nat) where
  | var : Fin n → Term n
  | constant : Term n
  | app : Term n → Term n

inductive Formula : Nat → Type where
  | eq : Term n → Term n → Formula n
  | rel : Term n → Term n → Formula n
  | bot : Formula n
  | and : Formula n → Formula n → Formula n
  | imp : Formula n → Formula n → Formula n
  | all : Formula (n + 1) → Formula n
  | ex : Formula (n + 1) → Formula n

structure Model where
  Domain : Type
  c : Domain
  f : Domain → Domain
  r : Domain → Domain → Prop

abbrev Env (M : Model) (n : Nat) := Fin n → M.Domain

def push (a : M.Domain) (ρ : Env M n) : Env M (n + 1) :=
  Fin.cases a ρ

def eval (M : Model) (ρ : Env M n) : Term n → M.Domain
  | .var i => ρ i
  | .constant => M.c
  | .app t => M.f (eval M ρ t)

def Sat (M : Model) (ρ : Env M n) : Formula n → Prop
  | .eq s t => eval M ρ s = eval M ρ t
  | .rel s t => M.r (eval M ρ s) (eval M ρ t)
  | .bot => False
  | .and A B => Sat M ρ A ∧ Sat M ρ B
  | .imp A B => Sat M ρ A → Sat M ρ B
  | .all A => ∀ a : M.Domain, Sat M (push a ρ) A
  | .ex A => ∃ a : M.Domain, Sat M (push a ρ) A

def Models (M : Model) (A : Formula 0) : Prop :=
  Sat M Fin.elim0 A

def substTerm (σ : Fin n → Term m) : Term n → Term m
  | .var i => σ i
  | .constant => .constant
  | .app t => .app (substTerm σ t)

theorem eval_subst (M : Model) (ρ : Env M m) (σ : Fin n → Term m) (t : Term n) :
    eval M ρ (substTerm σ t) = eval M (fun i => eval M ρ (σ i)) t := by
  induction t with
  | var i => rfl
  | constant => rfl
  | app t ih => exact congrArg M.f ih

def boolModel : Model where
  Domain := Bool
  c := false
  f := Bool.not
  r := Eq

def pointwise : Formula 0 :=
  .all (.ex (.rel (.var 1) (.var 0)))

def uniform : Formula 0 :=
  .ex (.all (.rel (.var 0) (.var 1)))

theorem bool_pointwise : Models boolModel pointwise := by
  change ∀ x : Bool, ∃ y : Bool, x = y
  exact fun x => ⟨x, rfl⟩

theorem bool_not_uniform : ¬ Models boolModel uniform := by
  change ¬ (∃ y : Bool, ∀ x : Bool, x = y)
  intro ⟨y, same⟩
  have conflict : false = true := (same false).trans (same true).symm
  cases conflict

def natModel : Model where
  Domain := Nat
  c := 0
  f := Nat.succ
  r := Nat.le

def hasFixedPoint : Formula 0 :=
  .ex (.eq (.app (.var 0)) (.var 0))

theorem nat_no_fixed_point : ¬ Models natModel hasFixedPoint := by
  change ¬ (∃ x : Nat, x + 1 = x)
  intro ⟨x, fixed⟩
  omega

theorem uniform_implies_pointwise (M : Model) (h : Models M uniform) :
    Models M pointwise := by
  change ∃ y : M.Domain, ∀ x : M.Domain, M.r x y at h
  change ∀ x : M.Domain, ∃ y : M.Domain, M.r x y
  obtain ⟨y, all⟩ := h
  exact fun x => ⟨y, all x⟩

end PLDeep.W05
