import PLDeep.M8_1

namespace OwnershipLab
open PLDeep.M8_1

-- 핸들 하나를 실제 자원의 식별자로 해석한다.
abbrev Loc := Nat → Nat
def held (loc : Loc) (Γ : Context) := Γ.map (fun p => loc p.1)
def used (loc : Loc) : Expr → List Nat
  | .use x => [loc x]
  | .pair l r => used loc l ++ used loc r

theorem takePerm (loc : Loc) (h : Take x Γ t Δ) :
    (held loc Γ).Perm (loc x :: held loc Δ) := by
  induction h with
  | here => exact .refl _
  | @there y _ _ _ _ _ _ ih =>
    exact (ih.cons (loc y)).trans (.swap _ _ _)

theorem perm (loc : Loc) (h : Checks Γ e t Δ) :
    (held loc Γ).Perm (used loc e ++ held loc Δ) := by
  induction h with
  | use h => exact takePerm loc h
  | pair _ _ ih₁ ih₂ =>
    simp only [used, List.append_assoc]
    exact ih₁.trans (ih₂.append_left _)

theorem once (loc : Loc) (noAlias : (held loc Γ).Nodup)
    (ok : check e Γ = some t) : (used loc e).Nodup := by
  have hp := perm loc ((checkSpec _ _ _).mp ok)
  simpa [held] using hp.nodup_iff.mp noAlias

def pair : Expr := .pair (.use 2) (.use 1)
def handles : Context := [(1, .token), (2, .token)]
def aliases : Loc := fun _ => 9
theorem counterexample :
    check pair handles = some (.tensor .token .token) ∧
    ¬ (used aliases pair).Nodup := by
  exact ⟨rfl, by decide⟩

#print axioms takePerm
#print axioms perm
#print axioms once
#print axioms counterexample
end OwnershipLab
