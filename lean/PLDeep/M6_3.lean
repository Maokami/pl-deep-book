/-! # 모나드와 계산 효과 -/

namespace PLDeep.M6_3

abbrev State (σ α : Type) := σ → α × σ

def statePure (a : α) : State σ α := fun s => (a, s)

def stateBind (m : State σ α) (k : α → State σ β) : State σ β := fun s =>
  let (a, s') := m s
  k a s'

theorem stateLeft (a : α) (k : α → State σ β) :
    stateBind (statePure a) k = k a := rfl

theorem stateRight (m : State σ α) : stateBind m statePure = m := by
  funext s
  unfold stateBind
  cases m s
  rfl

theorem stateAssoc (m : State σ α) (k : α → State σ β) (l : β → State σ γ) :
    stateBind (stateBind m k) l = stateBind m (fun a => stateBind (k a) l) := by
  funext s
  unfold stateBind
  cases m s
  rfl

def get : State σ σ := fun s => (s, s)
def put (t : σ) : State σ Unit := fun _ => ((), t)

theorem putPut (s t : σ) : stateBind (put s) (fun _ => put t) = put t := rfl

abbrev Except (ε α : Type) := Sum ε α

def exceptPure (a : α) : Except ε α := .inr a

def exceptBind (m : Except ε α) (k : α → Except ε β) : Except ε β :=
  match m with
  | .inl e => .inl e
  | .inr a => k a

theorem exceptLeft (a : α) (k : α → Except ε β) :
    exceptBind (exceptPure a) k = k a := rfl

theorem exceptRight (m : Except ε α) : exceptBind m exceptPure = m := by
  cases m <;> rfl

theorem exceptAssoc (m : Except ε α) (k : α → Except ε β) (l : β → Except ε γ) :
    exceptBind (exceptBind m k) l = exceptBind m (fun a => exceptBind (k a) l) := by
  cases m <;> rfl

end PLDeep.M6_3
