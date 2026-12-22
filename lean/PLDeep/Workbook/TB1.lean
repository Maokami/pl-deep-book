import PLDeep.TB1

namespace Extra_TB1

theorem exercise6 :
  ∀ {n : Nat} {l r : PLDeep.TB1.Delay}, PLDeep.TB1.Approx n l r → PLDeep.TB1.Approx n l (PLDeep.TB1.Delay.tick r) :=
  by
    intro n l r h k v bound ret
    obtain ⟨j, out⟩ := h k v bound ret
    exact ⟨j + 1, PLDeep.TB1.Returns.tick out⟩

theorem exercise7 :
  ∀ {n : Nat} {l r : PLDeep.TB1.Delay}, PLDeep.TB1.Approx (n + 1) (PLDeep.TB1.Delay.tick l) r → PLDeep.TB1.Approx n l r :=
  by
    intro n l r h k v bound ret
    exact h (k + 1) v (Nat.succ_lt_succ bound) (PLDeep.TB1.Returns.tick ret)

theorem exercise8 :
  ∀ {n : Nat} {l m r : PLDeep.TB1.Delay}, PLDeep.TB1.Approx n l m → PLDeep.TB1.Approx n m r → (∀ j v, PLDeep.TB1.Returns m j v → j < n) → PLDeep.TB1.Approx n l r :=
  by
    intro n l m r hlm hmr short k v bound ret
    obtain ⟨j, mid⟩ := hlm k v bound ret
    exact hmr j v (short j v mid) mid

end Extra_TB1
