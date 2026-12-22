import PLDeep.W01

namespace Extra_W01

theorem exercise6 :
  ∀ {α β : Type} (f : α → β) (s t : PLDeep.W01.Pred α), PLDeep.W01.Subset (fun b => PLDeep.W01.Image f s b ∨ PLDeep.W01.Image f t b) (PLDeep.W01.Image f (fun a => s a ∨ t a)) :=
  by
    intro α β f s t b hb
    cases hb with
    | inl hs =>
        obtain ⟨a, ha, e⟩ := hs
        exact ⟨a, Or.inl ha, e⟩
    | inr ht =>
        obtain ⟨a, ha, e⟩ := ht
        exact ⟨a, Or.inr ha, e⟩

theorem exercise7 :
  ∀ {α β γ δ : Type} (r : PLDeep.W01.Rel α β) (s : PLDeep.W01.Rel β γ) (t : PLDeep.W01.Rel γ δ) (a : α) (d : δ), PLDeep.W01.Compose (PLDeep.W01.Compose r s) t a d ↔ PLDeep.W01.Compose r (PLDeep.W01.Compose s t) a d :=
  by
    intro α β γ δ r s t a d
    constructor
    · intro h
      obtain ⟨c, hrs, hcd⟩ := h
      obtain ⟨b, hab, hbc⟩ := hrs
      exact ⟨b, hab, ⟨c, hbc, hcd⟩⟩
    · intro h
      obtain ⟨b, hab, hst⟩ := h
      obtain ⟨c, hbc, hcd⟩ := hst
      exact ⟨c, ⟨b, hab, hbc⟩, hcd⟩

theorem exercise8 :
  ∀ {α β : Type} (r : PLDeep.W01.Rel α β) (p : PLDeep.W01.Pred β), PLDeep.W01.Total r → PLDeep.W01.SingleValued r → ∀ a : α, (∃ b, r a b ∧ p b) ↔ (∀ b, r a b → p b) :=
  by
    intro α β r p ht hs a
    constructor
    · intro h c hc
      obtain ⟨b, hb, hp⟩ := h
      have e : b = c := hs hb hc
      exact e ▸ hp
    · intro h
      obtain ⟨b, hb⟩ := ht a
      exact ⟨b, hb, h b hb⟩

end Extra_W01
