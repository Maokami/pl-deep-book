import PLDeep.W04

namespace PLDeep.Solutions.W04

open PLDeep.W03 PLDeep.W04

theorem swap {A B : Type} (a : A) (b : B) :
    (fun p : A × B => (p.2, p.1)) (a, b) = (b, a) :=
  rfl

theorem topForcesEM (n : Nat) :
    Forces twoWorlds true (.or (.atom n) (neg (.atom n))) :=
  Or.inl rfl

theorem rootForcesDoubleNeg (n : Nat) :
    Forces twoWorlds false (neg (neg (.atom n))) := by
  intro v _ notAtom
  cases v with
  | false => exact notAtom true (fun _ => rfl) rfl
  | true => exact notAtom true (twoWorlds.refl true) rfl

theorem tripleNeg {A : Prop} (h : ¬ ¬ ¬ A) : ¬ A :=
  fun a => h (doubleNegIntro a)

theorem dneNotDerivable (n : Nat) :
    ¬ Derives [] (.imp (neg (neg (.atom n))) (.atom n)) := by
  intro proof
  have empty : Holds twoWorlds false [] := by
    intro _ member
    cases member
  have impossible : false = true :=
    kripkeSound twoWorlds proof false empty false (twoWorlds.refl false)
      (rootForcesDoubleNeg n)
  cases impossible

end PLDeep.Solutions.W04
