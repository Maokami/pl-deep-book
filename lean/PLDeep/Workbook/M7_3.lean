import PLDeep.M7_3

namespace Extra_M7_3

theorem exercise6 :
  ∀ (P Q : Int → Prop) (s : PLDeep.M7_3.Sign), PLDeep.M7_3.alpha (fun x => P x ∨ Q x) s → PLDeep.M7_3.alpha P s ∨ PLDeep.M7_3.alpha Q s :=
  by
    intro P Q s h
    obtain ⟨x, hx, hs⟩ := h
    cases hx with
    | inl hp => exact Or.inl ⟨x, hp, hs⟩
    | inr hq => exact Or.inr ⟨x, hq, hs⟩

theorem exercise7 :
  ∀ (A A' B : PLDeep.M7_3.Abstract), (∀ s, A s → A' s) → ∀ r, PLDeep.M7_3.add A B r → PLDeep.M7_3.add A' B r :=
  by
    intro A A' B h r hr
    obtain ⟨s, t, hs, ht, hst⟩ := hr
    exact ⟨s, t, h s hs, ht, hst⟩

-- 각 부호를 실제로 갖는 정수가 있다. 따라서 구체화로 사라지는 부호가 없다.
open PLDeep.M7_3
theorem exercise8 (A B : Abstract) (h : ∀ x, gamma A x → gamma B x) :
    ∀ s, A s → B s := by
  intro s hs
  have existsRep : ∃ x : Int, sign x = s := by
    cases s with
    | neg  => exact ⟨-1, by decide⟩
    | zero => exact ⟨0, by decide⟩
    | pos  => exact ⟨1, by decide⟩
  obtain ⟨x, rfl⟩ := existsRep
  exact h x hs

end Extra_M7_3
