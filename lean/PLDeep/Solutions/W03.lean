import PLDeep.W03

namespace PLDeep.Solutions.W03

open PLDeep.W03

theorem swapOr (A B : Form) : Derives [] (.imp (.or A B) (.or B A)) :=
  .impI (.orE (.hyp (List.Mem.head _))
    (.orR (.hyp (List.Mem.head _))) (.orL (.hyp (List.Mem.head _))))

theorem compose (A B C : Form) :
    Derives [.imp B C, .imp A B, A] C := by
  have bc : Derives [.imp B C, .imp A B, A] (.imp B C) :=
    .hyp (List.Mem.head _)
  have ab : Derives [.imp B C, .imp A B, A] (.imp A B) :=
    .hyp (List.Mem.tail _ (List.Mem.head _))
  have a : Derives [.imp B C, .imp A B, A] A :=
    .hyp (List.Mem.tail _ (List.Mem.tail _ (List.Mem.head _)))
  exact .impE bc (.impE ab a)

theorem expandAnd (proof : Derives Γ (.and A B)) : Derives Γ (.and A B) :=
  .andI (.andL proof) (.andR proof)

theorem explode (A B : Form) : Derives [A, neg A] B :=
  .botE (.impE (.hyp (List.Mem.tail _ (List.Mem.head _))) (.hyp (List.Mem.head _)))

end PLDeep.Solutions.W03
