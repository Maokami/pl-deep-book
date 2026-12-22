import PLDeep.M4_3

namespace Extra_M4_3

theorem exercise6 :
  ∀ {A B C D E F : Type} (R : A → B → Prop) (S : C → D → Prop) (T : E → F → Prop) (f : A → C) (g : B → D) (k : C → E) (l : D → F), PLDeep.M4_3.RelatedFn R S f g → PLDeep.M4_3.RelatedFn S T k l → PLDeep.M4_3.RelatedFn R T (fun a => k (f a)) (fun b => l (g b)) :=
  by
    intro A B C D E F R S T f g k l hfg hkl a b hab
    exact hkl (f a) (g b) (hfg a b hab)

theorem exercise7 :
  ∀ {A B : Type} {R S : A → B → Prop} {xs : List A} {ys : List B}, (∀ a b, R a b → S a b) → PLDeep.M4_3.ListRel R xs ys → PLDeep.M4_3.ListRel S xs ys :=
  by
    intro A B R S xs ys hRS h
    induction h with
    | nil => exact PLDeep.M4_3.ListRel.nil
    | cons hab _ ih => exact PLDeep.M4_3.ListRel.cons (hRS _ _ hab) ih

theorem exercise8 :
  ∀ (p q : (A : Type) → List A → List A), PLDeep.M4_3.ParamList p → PLDeep.M4_3.ParamList q → PLDeep.M4_3.ParamList (fun A xs => p A (q A xs)) :=
  by
    intro p q hp hq A B R xs ys h
    exact hp A B R (q A xs) (q B ys) (hq A B R xs ys h)

end Extra_M4_3
