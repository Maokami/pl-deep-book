/-! # let-다형성과 타입 추론 -/
namespace PLDeep.M3_4

inductive Ty where
  | var : Nat → Ty
  | nat : Ty
  | bool : Ty
  | arr : Ty → Ty → Ty
  | prod : Ty → Ty → Ty
  deriving DecidableEq, BEq, Repr

def Ty.free : Ty → List Nat
  | .var n => [n]
  | .arr a b | .prod a b => a.free ++ b.free
  | .nat | .bool => []

structure Scheme where
  bound : List Nat
  body : Ty
  deriving Repr

abbrev Subst := List (Nat × Ty)
abbrev Env := List (String × Scheme)

def applySubst (s : Subst) : Ty → Ty
  | .var n => (s.lookup n).getD (.var n)
  | .arr a b => .arr (applySubst s a) (applySubst s b)
  | .prod a b => .prod (applySubst s a) (applySubst s b)
  | .nat => .nat
  | .bool => .bool

def compose (later earlier : Subst) : Subst :=
  earlier.map (fun (n, t) => (n, applySubst later t)) ++ later

theorem eliminateFactor (r : Subst) (n : Nat) (rhs ty : Ty)
    (solvesHead : applySubst r (.var n) = applySubst r rhs) :
    applySubst r (applySubst [(n, rhs)] ty) = applySubst r ty := by
  induction ty with
  | var i =>
    by_cases same : i = n
    · subst i
      simpa [applySubst, List.lookup] using solvesHead.symm
    · have different : (i == n) = false := by simp [same]
      simp [applySubst, List.lookup, different]
  | nat => rfl
  | bool => rfl
  | arr a b iha ihb => simp [applySubst, iha, ihb]
  | prod a b iha ihb => simp [applySubst, iha, ihb]

def Scheme.free (p : Scheme) : List Nat :=
  p.body.free.filter fun n => !p.bound.contains n

def envFree (env : Env) : List Nat :=
  env.flatMap fun (_, p) => p.free

def applyEnv (s : Subst) (env : Env) : Env :=
  env.map fun (x, p) =>
    let active := s.filter fun (n, _) => !p.bound.contains n
    (x, { p with body := applySubst active p.body })

def generalize (env : Env) (t : Ty) : Scheme :=
  ⟨(t.free.filter fun n => !(envFree env).contains n).eraseDups, t⟩

def instantiate (p : Scheme) (next : Nat) : Ty × Nat :=
  let bindings := p.bound.zipIdx next |>.map fun (n, fresh) => (n, Ty.var fresh)
  (applySubst bindings p.body, next + p.bound.length)

inductive Error where
  | budget
  | occurs : Nat → Ty → Error
  | mismatch : Ty → Ty → Error
  | unbound : String → Error
  deriving BEq, Repr

def unify : Nat → List (Ty × Ty) → Except Error Subst
  | _, [] => .ok []
  | 0, _ :: _ => .error .budget
  | fuel + 1, (a, b) :: rest => do
    if a == b then
      unify fuel rest
    else
      match a, b with
      | .var n, t | t, .var n =>
        if t.free.contains n then
          .error (.occurs n t)
        else
          let one := [(n, t)]
          let rewritten := rest.map fun (l, r) => (applySubst one l, applySubst one r)
          let solved ← unify fuel rewritten
          return compose solved one
      | .arr a₁ a₂, .arr b₁ b₂ | .prod a₁ a₂, .prod b₁ b₂ =>
        unify fuel ((a₁, b₁) :: (a₂, b₂) :: rest)
      | _, _ => .error (.mismatch a b)

inductive Tm where
  | var : String → Tm
  | lam : String → Tm → Tm
  | app : Tm → Tm → Tm
  | letIn : String → Tm → Tm → Tm
  | nat : Nat → Tm
  | bool : Bool → Tm
  | pair : Tm → Tm → Tm
  deriving Repr

def extend (env : Env) (x : String) (p : Scheme) : Env :=
  (x, p) :: env.filter (fun (y, _) => x != y)

def infer (budget : Nat) (env : Env) (next : Nat) :
    Tm → Except Error (Subst × Ty × Nat)
  | .var x => do
    let some p := env.lookup x | throw (.unbound x)
    let (t, next') := instantiate p next
    return ([], t, next')
  | .nat _ => .ok ([], .nat, next)
  | .bool _ => .ok ([], .bool, next)
  | .lam x body => do
    let param := Ty.var next
    let (s, t, next') ← infer budget (extend env x ⟨[], param⟩) (next + 1) body
    return (s, .arr (applySubst s param) t, next')
  | .app f x => do
    let (s₁, tf, n₁) ← infer budget env next f
    let (s₂, tx, n₂) ← infer budget (applyEnv s₁ env) n₁ x
    let result := Ty.var n₂
    let s₃ ← unify budget [(applySubst s₂ tf, .arr tx result)]
    return (compose s₃ (compose s₂ s₁), applySubst s₃ result, n₂ + 1)
  | .letIn x rhs body => do
    let (s₁, t₁, n₁) ← infer budget env next rhs
    let env' := applyEnv s₁ env
    let (s₂, t₂, n₂) ← infer budget (extend env' x (generalize env' t₁)) n₁ body
    return (compose s₂ s₁, t₂, n₂)
  | .pair l r => do
    let (s₁, tl, n₁) ← infer budget env next l
    let (s₂, tr, n₂) ← infer budget (applyEnv s₁ env) n₁ r
    return (compose s₂ s₁, .prod (applySubst s₂ tl) tr, n₂)

def principalCandidate (budget : Nat) (term : Tm) : Except Error Scheme := do
  let (_, t, _) ← infer budget [] 0 term
  return generalize [] t

def idTerm : Tm := .lam "x" (.var "x")
def useAtTwoTypes : Tm :=
  .letIn "id" idTerm (.pair (.app (.var "id") (.nat 7)) (.app (.var "id") (.bool true)))

theorem identityScheme :
    principalCandidate 32 idTerm = .ok ⟨[0], .arr (.var 0) (.var 0)⟩ := rfl

theorem letPairType :
    principalCandidate 32 useAtTwoTypes = .ok ⟨[], .prod .nat .bool⟩ := rfl

theorem selfApplicationOccurs :
    principalCandidate 32 (.lam "x" (.app (.var "x") (.var "x"))) =
      .error (.occurs 0 (.arr (.var 0) (.var 1))) := rfl

theorem pairPropagatesSubstitution :
    principalCandidate 32 (.lam "f" (.pair (.var "f") (.app (.var "f") (.nat 0)))) =
      .ok ⟨[1], .arr (.arr .nat (.var 1)) (.prod (.arr .nat (.var 1)) (.var 1))⟩ := rfl

theorem letIdentitySelfApplication :
    principalCandidate 32 (.letIn "id" idTerm (.app (.var "id") (.var "id"))) =
      .ok ⟨[2], .arr (.var 2) (.var 2)⟩ := rfl

theorem lambdaIdentitySelfApplicationFails :
    principalCandidate 32 (.app (.lam "id" (.app (.var "id") (.var "id"))) idTerm) =
      .error (.occurs 0 (.arr (.var 0) (.var 1))) := rfl

#eval principalCandidate 32 idTerm
#eval principalCandidate 32 useAtTwoTypes
#eval principalCandidate 32 (.lam "x" (.app (.var "x") (.var "x")))

end PLDeep.M3_4
