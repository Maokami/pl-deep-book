import PLDeep.W03

namespace Extra_W03

theorem exercise6 :
  ∀ (A B : PLDeep.W03.Form), PLDeep.W03.Derives [] (.imp A (.imp B (.and A B))) :=
  fun A B =>
  PLDeep.W03.Derives.impI (PLDeep.W03.Derives.impI
    (PLDeep.W03.Derives.andI
      (PLDeep.W03.Derives.hyp (List.Mem.tail B (List.Mem.head [])))
      (PLDeep.W03.Derives.hyp (List.Mem.head [A]))))

theorem exercise7 :
  ∀ (Γ : PLDeep.W03.Context) (A B C : PLDeep.W03.Form), PLDeep.W03.Derives Γ (.imp A C) → PLDeep.W03.Derives Γ (.imp B C) → PLDeep.W03.Derives Γ (.or A B) → PLDeep.W03.Derives Γ C :=
  fun Γ A B C f g s => by
    have fA : PLDeep.W03.Derives (A :: Γ) (.imp A C) := PLDeep.W03.weaken f
    have gB : PLDeep.W03.Derives (B :: Γ) (.imp B C) := PLDeep.W03.weaken g
    exact PLDeep.W03.Derives.orE s
      (PLDeep.W03.Derives.impE fA (PLDeep.W03.Derives.hyp (List.Mem.head Γ)))
      (PLDeep.W03.Derives.impE gB (PLDeep.W03.Derives.hyp (List.Mem.head Γ)))

theorem exercise8 :
  ∀ (Γ : PLDeep.W03.Context) (A B C : PLDeep.W03.Form), PLDeep.W03.Derives (A :: B :: Γ) C → PLDeep.W03.Derives (B :: A :: Γ) C :=
  by
    intro Γ A B C d
    apply PLDeep.W03.changeContext d
    intro X member
    cases member with
    | head => exact List.Mem.tail B (List.Mem.head Γ)
    | tail _ rest =>
        cases rest with
        | head => exact List.Mem.head (A :: Γ)
        | tail _ old => exact List.Mem.tail B (List.Mem.tail A old)

end Extra_W03
