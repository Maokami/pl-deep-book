import PLDeep.M6_1

namespace Extra_M6_1

theorem exercise6 :
  ∀ {K : PLDeep.M6_1.Category} {A B X : K.Obj} (P : PLDeep.M6_1.Product K A B) (h j : K.Hom X P.obj), K.comp P.fst h = K.comp P.fst j → K.comp P.snd h = K.comp P.snd j → h = j :=
  by
    intro K A B X P h j hp hq
    exact Eq.trans (P.unique h (K.comp P.fst j) (K.comp P.snd j) hp hq) (PLDeep.M6_1.productEta P j)

theorem exercise7 :
  ∀ {X A B D : Type} (g : X → A → B) (r : D → A), PLDeep.M6_1.uncurry (fun x d => g x (r d)) = (fun p : X × D => PLDeep.M6_1.uncurry g (p.1, r p.2)) :=
  by
    intro X A B D g r
    rfl

theorem exercise8 :
  ∀ {A : Type} (t s : (X : Type) → (A → X) → X), (∀ (X Y : Type) (f : A → X) (k : X → Y), t Y (fun a => k (f a)) = k (t X f)) → (∀ (X Y : Type) (f : A → X) (k : X → Y), s Y (fun a => k (f a)) = k (s X f)) → t A id = s A id → ∀ (X : Type) (f : A → X), t X f = s X f :=
  by
    intro A t s ht hs h X f
    exact Eq.trans (PLDeep.M6_1.yonedaTypes t ht X f) (Eq.trans (congrArg f h) (PLDeep.M6_1.yonedaTypes s hs X f).symm)

end Extra_M6_1
