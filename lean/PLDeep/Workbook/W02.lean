import PLDeep.W02

namespace Extra_W02

theorem exercise6 :
  ∀ (t : PLDeep.W02.Tree) (a b : List Unit), PLDeep.W02.collect t a ++ b = PLDeep.W02.collect t (a ++ b) :=
  by
    intro t a b
    induction t generalizing a with
    | leaf => rfl
    | fork l r ihl ihr =>
        simp only [PLDeep.W02.collect]
        rw [ihl (PLDeep.W02.collect r a), ihr a]

theorem exercise7 :
  ∀ {α β : Type} {R : α → α → Prop} {S : β → β → Prop} (f : α → β), (∀ {x y : α}, R x y → PLDeep.W02.Path S (f x) (f y)) → ∀ {a b : α}, PLDeep.W02.Path R a b → PLDeep.W02.Path S (f a) (f b) :=
  by
    intro α β R S f expand a b p
    induction p with
    | refl => exact PLDeep.W02.Path.refl
    | cons edge tail ih =>
        exact PLDeep.W02.pathAppend (expand edge) ih

theorem exercise8 :
  ∀ n : Nat, 0 < n → 2 ^ (PLDeep.W02.halveDepth n) ≤ n :=
  by
    intro n
    refine Nat.strongRecOn n ?_
    intro k ih hk
    rw [PLDeep.W02.halveDepth]
    split
    · change 1 ≤ k
      omega
    · have hlt : k / 2 < k := by omega
      have hpos : 0 < k / 2 := by omega
      have h := ih (k / 2) hlt hpos
      rw [Nat.add_comm 1 (PLDeep.W02.halveDepth (k / 2)), Nat.pow_succ]
      omega

end Extra_W02
