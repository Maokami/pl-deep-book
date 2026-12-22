import PLDeep.M2_1
/-! # de Bruijn 표현과 평가 전략 -/

namespace PLDeep.M2_2
open M2_1 (Tm)

def liftRen (ρ : Nat → Nat) : Nat → Nat
  | 0 => 0
  | i + 1 => ρ i + 1

def rename (ρ : Nat → Nat) : Tm → Tm
  | .bound i => .bound (ρ i)
  | .free x => .free x
  | .lam b => .lam (rename (liftRen ρ) b)
  | .app f a => .app (rename ρ f) (rename ρ a)

def liftSub (σ : Nat → Tm) : Nat → Tm
  | 0 => .bound 0
  | i + 1 => rename Nat.succ (σ i)

def subst (σ : Nat → Tm) : Tm → Tm
  | .bound i => σ i
  | .free x => .free x
  | .lam b => .lam (subst (liftSub σ) b)
  | .app f a => .app (subst σ f) (subst σ a)

def single (a : Tm) : Nat → Tm
  | 0 => a
  | i + 1 => .bound i

def plug (body arg : Tm) : Tm :=
  subst (single arg) body

theorem renameId (t : Tm) : rename id t = t := by
  have lifted : liftRen id = id := by
    funext i
    cases i <;> rfl
  induction t with
  | bound => rfl
  | free => rfl
  | lam b ih => simp [rename, lifted, ih]
  | app f a ihf iha => simp [rename, ihf, iha]

theorem substId (t : Tm) : subst Tm.bound t = t := by
  have lifted : liftSub Tm.bound = Tm.bound := by
    funext i
    cases i <;> rfl
  induction t with
  | bound => rfl
  | free => rfl
  | lam b ih => simp [subst, lifted, ih]
  | app f a ihf iha => simp [subst, ihf, iha]

theorem renameComp (t : Tm) (ρ τ : Nat → Nat) :
    rename τ (rename ρ t) = rename (τ ∘ ρ) t := by
  induction t generalizing ρ τ with
  | bound => rfl
  | free => rfl
  | lam b ih =>
    have lifted : liftRen τ ∘ liftRen ρ = liftRen (τ ∘ ρ) := by
      funext i
      cases i <;> rfl
    simp [rename, ih, lifted]
  | app f a ihf iha => simp [rename, ihf, iha]

theorem substRename (t : Tm) (ρ : Nat → Nat) (σ : Nat → Tm) :
    subst σ (rename ρ t) = subst (σ ∘ ρ) t := by
  induction t generalizing ρ σ with
  | bound => rfl
  | free => rfl
  | lam b ih =>
    have lifted : liftSub σ ∘ liftRen ρ = liftSub (σ ∘ ρ) := by
      funext i
      cases i <;> rfl
    simp [rename, subst, ih, lifted]
  | app f a ihf iha => simp [rename, subst, ihf, iha]

theorem renameScoped (h : t.Scoped d) (ok : ∀ i, i < d → ρ i < e) :
    (rename ρ t).Scoped e := by
  induction t generalizing d e ρ with
  | bound i => exact ok i h
  | free => trivial
  | lam b ih =>
    apply ih h
    intro i hi
    cases i with
    | zero => exact Nat.zero_lt_succ e
    | succ i => exact Nat.succ_lt_succ (ok i (Nat.lt_of_succ_lt_succ hi))
  | app f a ihf iha =>
    exact ⟨ihf h.1 ok, iha h.2 ok⟩

theorem substScoped (h : t.Scoped d) (ok : ∀ i, i < d → (σ i).Scoped e) :
    (subst σ t).Scoped e := by
  induction t generalizing d e σ with
  | bound i => exact ok i h
  | free => trivial
  | lam b ih =>
    apply ih h
    intro i hi
    cases i with
    | zero => exact Nat.zero_lt_succ e
    | succ i =>
      exact renameScoped (ok i (Nat.lt_of_succ_lt_succ hi))
        (fun _ hj => Nat.succ_lt_succ hj)
  | app f a ihf iha =>
    exact ⟨ihf h.1 ok, iha h.2 ok⟩

theorem plugScoped (hb : body.Scoped (d + 1)) (ha : arg.Scoped d) :
    (plug body arg).Scoped d := by
  apply substScoped hb
  intro i hi
  cases i with
  | zero => exact ha
  | succ i => exact Nat.lt_of_succ_lt_succ hi

theorem plugUnderBinder :
    plug (.lam (.app (.bound 1) (.bound 0))) (.bound 0) =
      .lam (.app (.bound 1) (.bound 0)) := rfl

end PLDeep.M2_2
