import PLDeep.M2_4

namespace Extra_M2_4

theorem exercise6 :
  ∀ {S : Type} {R T : S → S → Prop} {s : S}, (∀ x y, R x y → T x y) → PLDeep.M2_4.MayRun R s → PLDeep.M2_4.MayRun T s :=
  by
    intro S R T s incl run
    obtain ⟨P, hs, closed⟩ := run
    refine ⟨P, hs, ?_⟩
    intro x hx
    obtain ⟨y, edge, hy⟩ := closed x hx
    exact ⟨y, incl x y edge, hy⟩

theorem exercise7 :
  ∀ {S : Type} {R : S → S → Prop} {s t u : S}, R s t → R t u → PLDeep.M2_4.MayRun R u → PLDeep.M2_4.MayRun R s :=
  by
    intro S R s t u hst htu hu
    have ht : PLDeep.M2_4.MayRun R t := PLDeep.M2_4.foldRun ⟨u, htu, hu⟩
    exact PLDeep.M2_4.foldRun ⟨t, hst, ht⟩

theorem exercise8 :
  ∀ {S U : Type} {R : S → S → Prop} {T : U → U → Prop} (f : S → U), (∀ x y, R x y → T (f x) (f y)) → ∀ {s : S} {xs : List S}, PLDeep.M2_4.Trace R s xs → PLDeep.M2_4.Trace T (f s) (List.map f xs) :=
  by
    intro S U R T f preserve s xs h
    induction h with
    | stop => exact PLDeep.M2_4.Trace.stop
    | next edge _ ih =>
        exact PLDeep.M2_4.Trace.next (preserve _ _ edge) ih

end Extra_M2_4
