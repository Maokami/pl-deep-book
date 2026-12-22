import PLDeep.W05

namespace Extra_W05

theorem exercise6 :
  ∀ (M : PLDeep.W05.Model), PLDeep.W05.Models M (.ex (.eq (.app (.var 0)) (.app .constant))) :=
  by
    intro M
    change ∃ x : M.Domain, M.f x = M.f M.c
    exact ⟨M.c, rfl⟩

theorem exercise7 :
  ∀ (M : PLDeep.W05.Model) (ρ : PLDeep.W05.Env M 1), PLDeep.W05.Sat M ρ (.all (.rel (.var 0) (.var 1))) → PLDeep.W05.Sat M ρ (.rel (.app .constant) (.var 0)) :=
  by
    intro M ρ h
    change (∀ x : M.Domain, M.r x (ρ 0)) at h
    change M.r (M.f M.c) (ρ 0)
    exact h (M.f M.c)

theorem exercise8 :
  ∀ (M : PLDeep.W05.Model) (n : Nat) (ρ : PLDeep.W05.Env M n) (A B : PLDeep.W05.Formula (n + 1)), PLDeep.W05.Sat M ρ (.ex (.and A B)) → PLDeep.W05.Sat M ρ (.and (.ex A) (.ex B)) :=
  by
    intro M n ρ A B h
    change (∃ a : M.Domain, PLDeep.W05.Sat M (PLDeep.W05.push a ρ) A ∧ PLDeep.W05.Sat M (PLDeep.W05.push a ρ) B) at h
    change (∃ a : M.Domain, PLDeep.W05.Sat M (PLDeep.W05.push a ρ) A) ∧ (∃ b : M.Domain, PLDeep.W05.Sat M (PLDeep.W05.push b ρ) B)
    obtain ⟨a, hA, hB⟩ := h
    exact ⟨⟨a, hA⟩, ⟨a, hB⟩⟩

end Extra_W05
