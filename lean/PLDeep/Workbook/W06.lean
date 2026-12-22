import PLDeep.W06

namespace Extra_W06

theorem exercise6 :
  ∀ (v : PLDeep.W06.Valuation) (A : PLDeep.W03.Form) (Γ : List PLDeep.W03.Form), PLDeep.W06.Satisfies v Γ → PLDeep.W06.eval v A = true → PLDeep.W06.Satisfies v (A :: A :: Γ) :=
  fun _v _A _Γ hΓ hA => PLDeep.W06.extendSatisfies (PLDeep.W06.extendSatisfies hΓ hA) hA

theorem exercise7 :
  ∀ (A B : PLDeep.W03.Form), PLDeep.W06.Seq [A, B] (.and (.and A B) (.and B A)) :=
  by
    intro A B
    have hA : PLDeep.W06.Seq [A, B] A := PLDeep.W06.Seq.init (List.Mem.head _)
    have hB : PLDeep.W06.Seq [A, B] B := PLDeep.W06.Seq.init (List.Mem.tail _ (List.Mem.head _))
    exact PLDeep.W06.Seq.andR (PLDeep.W06.Seq.andR hA hB) (PLDeep.W06.Seq.andR hB hA)

theorem exercise8 :
  ∀ (v : PLDeep.W06.Valuation) (Γ : List PLDeep.W03.Form) (A B : PLDeep.W03.Form), PLDeep.W06.Seq Γ (.and A B) → PLDeep.W06.Satisfies v Γ → PLDeep.W06.eval v (.imp B A) = true :=
  by
    intro v Γ A B d hΓ
    have hA : PLDeep.W06.eval v A = true := (PLDeep.W06.andComponents (PLDeep.W06.seqSound v d hΓ)).1
    simp [PLDeep.W06.eval, hA]

end Extra_W06
