/-! # System F와 다형성 -/
namespace PLDeep.M3_3

inductive Ty where
  | var : Nat → Ty
  | arr : Ty → Ty → Ty
  | all : Ty → Ty
  deriving DecidableEq, Repr

def Ty.rename (ρ : Nat → Nat) : Ty → Ty
  | .var i => .var (ρ i)
  | .arr a b => .arr (a.rename ρ) (b.rename ρ)
  | .all b => .all (b.rename fun i =>
      match i with
      | 0 => 0
      | j + 1 => ρ j + 1)

def Ty.subst (σ : Nat → Ty) : Ty → Ty
  | .var i => σ i
  | .arr a b => .arr (a.subst σ) (b.subst σ)
  | .all b => .all (b.subst fun i =>
      match i with
      | 0 => .var 0
      | j + 1 => (σ j).rename Nat.succ)

def Ty.openWith (body arg : Ty) : Ty :=
  body.subst fun i =>
    match i with
    | 0 => arg
    | j + 1 => .var j

abbrev Ty.Scoped (depth : Nat) : Ty → Prop
  | .var i => i < depth
  | .arr a b => a.Scoped depth ∧ b.Scoped depth
  | .all b => b.Scoped (depth + 1)

inductive Tm where
  | var : Nat → Tm
  | lam : Ty → Tm → Tm
  | app : Tm → Tm → Tm
  | tyLam : Tm → Tm
  | tyApp : Tm → Ty → Tm
  deriving Repr

inductive HasType : Nat → List Ty → Tm → Ty → Prop where
  | var : Γ[i]? = some a → HasType d Γ (.var i) a
  | lam : a.Scoped d → HasType d (a :: Γ) body b →
      HasType d Γ (.lam a body) (.arr a b)
  | app : HasType d Γ f (.arr a b) → HasType d Γ x a →
      HasType d Γ (.app f x) b
  | tyLam : HasType (d + 1) (Γ.map (Ty.rename Nat.succ)) body b →
      HasType d Γ (.tyLam body) (.all b)
  | tyApp : HasType d Γ f (.all b) → a.Scoped d →
      HasType d Γ (.tyApp f a) (b.openWith a)

def α : Ty := .var 0
def idTy : Ty := .all (.arr α α)
def polyId : Tm := .tyLam (.lam α (.var 0))

theorem polyIdTyped : HasType 0 [] polyId idTy :=
  .tyLam (.lam (by simp [α]) (.var rfl))

def boolTy : Ty := .all (.arr α (.arr α α))
def tru : Tm := .tyLam (.lam α (.lam α (.var 1)))
def fls : Tm := .tyLam (.lam α (.lam α (.var 0)))

theorem truTyped : HasType 0 [] tru boolTy :=
  .tyLam (.lam (by simp [α]) (.lam (by simp [α]) (.var rfl)))

theorem boolTyScoped : boolTy.Scoped 0 := by simp [boolTy, Ty.Scoped, α]

theorem idAtBool : HasType 0 [] (.tyApp polyId boolTy) (.arr boolTy boolTy) :=
  .tyApp polyIdTyped boolTyScoped

def natTy : Ty := .all (.arr (.arr α α) (.arr α α))
def two : Tm :=
  .tyLam (.lam (.arr α α) (.lam α (.app (.var 1) (.app (.var 1) (.var 0)))))

theorem twoTyped : HasType 0 [] two natTy :=
  .tyLam (.lam (by simp [Ty.Scoped, α]) (.lam (by simp [α])
    (.app (.var rfl) (.app (.var rfl) (.var rfl)))))

def successor : Tm :=
  .lam natTy (.tyLam (.lam (.arr α α) (.lam α
    (.app (.var 1) (.app (.app (.tyApp (.var 2) α) (.var 1)) (.var 0))))))

theorem successorTyped : HasType 0 [] successor (.arr natTy natTy) := by
  have n : HasType 1 [α, .arr α α, natTy] (.var 2) natTy := .var rfl
  have atR : HasType 1 [α, .arr α α, natTy] (.tyApp (.var 2) α)
      (.arr (.arr α α) (.arr α α)) :=
    .tyApp n (by simp [α])
  exact .lam (by simp [natTy, Ty.Scoped, α]) (.tyLam
    (.lam (by simp [Ty.Scoped, α]) (.lam (by simp [α])
      (.app (.var rfl) (.app (.app atR (.var rfl)) (.var rfl))))))

end PLDeep.M3_3
