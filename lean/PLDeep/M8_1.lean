/-! # 부분구조 타입·소유권·세션 타입 -/

namespace PLDeep.M8_1

inductive Ty where
  | token
  | tensor (l r : Ty)
  deriving DecidableEq, Repr

inductive Expr where
  | use (x : Nat)
  | pair (l r : Expr)

abbrev Context := List (Nat × Ty)

inductive Take (x : Nat) : Context → Ty → Context → Prop where
  | here : Take x ((x, t) :: Γ) t Γ
  | there : x ≠ y → Take x Γ t Δ → Take x ((y, u) :: Γ) t ((y, u) :: Δ)

def take (x : Nat) : Context → Option (Ty × Context)
  | [] => none
  | (y, t) :: Γ =>
    if x = y then some (t, Γ)
    else (take x Γ).map fun (u, Δ) => (u, (y, t) :: Δ)

inductive Checks : Context → Expr → Ty → Context → Prop where
  | use : Take x Γ t Δ → Checks Γ (.use x) t Δ
  | pair : Checks Γ l a Θ → Checks Θ r b Δ → Checks Γ (.pair l r) (.tensor a b) Δ

def infer : Expr → Context → Option (Ty × Context)
  | .use x, Γ => take x Γ
  | .pair l r, Γ => do
    let (a, Θ) ← infer l Γ
    let (b, Δ) ← infer r Θ
    pure (.tensor a b, Δ)

theorem takeSound {x Γ t Δ} (h : take x Γ = some (t, Δ)) : Take x Γ t Δ := by
  induction Γ generalizing Δ with
  | nil => simp [take] at h
  | cons entry Γ ih =>
    obtain ⟨y, u⟩ := entry
    by_cases same : x = y
    · subst y
      simp [take] at h
      obtain ⟨rfl, rfl⟩ := h
      exact .here
    · cases ht : take x Γ with
      | none => simp [take, same, ht] at h
      | some p =>
        obtain ⟨v, rest⟩ := p
        simp [take, same, ht] at h
        obtain ⟨rfl, rfl⟩ := h
        exact .there same (ih ht)

theorem inferSound {e Γ t Δ} (h : infer e Γ = some (t, Δ)) : Checks Γ e t Δ := by
  induction e generalizing Γ t Δ with
  | use _ => exact .use (takeSound h)
  | pair l r ihL ihR =>
    cases hl : infer l Γ with
    | none => simp [infer, hl] at h
    | some result =>
      obtain ⟨a, Θ⟩ := result
      cases hr : infer r Θ with
      | none => simp [infer, hl, hr] at h
      | some result =>
        obtain ⟨b, rest⟩ := result
        simp [infer, hl, hr] at h
        obtain ⟨rfl, rfl⟩ := h
        exact .pair (ihL hl) (ihR hr)

theorem takeComplete {x Γ t Δ} (h : Take x Γ t Δ) : take x Γ = some (t, Δ) := by
  induction h with
  | here => simp [take]
  | there ne _ ih => simp [take, ne, ih]

theorem inferComplete {e Γ t Δ} (h : Checks Γ e t Δ) : infer e Γ = some (t, Δ) := by
  induction h with
  | use h => exact takeComplete h
  | pair _ _ ihL ihR => simp [infer, ihL, ihR]

def check (e : Expr) (Γ : Context) : Option Ty :=
  match infer e Γ with
  | some (t, []) => some t
  | _ => none

theorem checkSpec (e : Expr) (Γ : Context) (t : Ty) :
    check e Γ = some t ↔ Checks Γ e t [] := by
  constructor
  · intro h
    unfold check at h
    split at h
    · rename_i he
      injection h with same
      subst t
      exact inferSound he
    · contradiction
  · intro h
    simp [check, inferComplete h]

end PLDeep.M8_1
