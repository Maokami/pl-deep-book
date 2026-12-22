import PLDeep.W06

namespace PLDeep.Solutions.W06

open PLDeep.W03 PLDeep.W06

theorem atomNotProvable (n : Nat) : ¬ Derives [] (.atom n) := by
  apply refuteByValuation (v := fun _ => false)
  · intro _ member
    cases member
  · rfl

theorem cannotProjectOrLeft : ¬ Derives [.or (.atom 0) (.atom 1)] (.atom 0) := by
  apply refuteByValuation (v := fun n => n == 1)
  · intro _ member
    cases member with
    | head => rfl
    | tail _ bad => cases bad
  · rfl

theorem seqProjectLeft (A B : Form) : Seq [.and A B] A :=
  .andL (.init (List.Mem.head _))

theorem seqProjectRight (A B : Form) : Seq [.and A B] B :=
  .andL (.init (List.Mem.tail _ (List.Mem.head _)))

theorem seqApplyImp (A B : Form) : Seq [.imp A B, A] B :=
  .impL (.init (List.Mem.head _)) (.init (List.Mem.head _))

theorem seqOrSwap (A B : Form) : Seq [.or A B] (.or B A) :=
  .orL (.orR₂ (.init (List.Mem.head _))) (.orR₁ (.init (List.Mem.head _)))

theorem emptyDoesNotDeriveBot : ¬ Derives [] .bot := by
  apply refuteByValuation (v := fun _ => false)
  · intro _ member
    cases member
  · rfl

end PLDeep.Solutions.W06
