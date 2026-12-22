import PLDeep.M3_2

namespace Extra_M3_2

theorem exercise6 :
  ∀ (A B C D : Type) (f : A → C) (g : B → C) (h : C → D) (q : PLDeep.M3_2.Choice A B), h (PLDeep.M3_2.choose f g q) = PLDeep.M3_2.choose (fun a => h (f a)) (fun b => h (g b)) q :=
  by
    intro A B C D f g h q
    cases q <;> rfl

theorem exercise7 :
  ∀ (n m : Nat) (xs ys : PLDeep.M3_2.NList), PLDeep.M3_2.NList.cons n xs = PLDeep.M3_2.NList.cons m ys → n = m ∧ xs = ys :=
  by
    intro n m xs ys h
    constructor
    · exact congrArg (fun z => PLDeep.M3_2.choose (fun _ => (0 : Nat)) (fun p => p.1) (PLDeep.M3_2.unroll z)) h
    · exact congrArg (fun z => PLDeep.M3_2.choose (fun _ => PLDeep.M3_2.NList.nil) (fun p => p.2) (PLDeep.M3_2.unroll z)) h

theorem exercise8 :
  ∀ (A B : Type) (a : A) (b : B) (k : Nat → A → A) (l : Nat → B → B) (h : A → B), h a = b → (∀ n x, h (k n x) = l n (h x)) → ∀ xs : PLDeep.M3_2.NList, h (PLDeep.M3_2.fold a k xs) = PLDeep.M3_2.fold b l xs :=
  by
    intro A B a b k l h h0 hs xs
    induction xs with
    | nil => exact h0
    | cons n tail ih =>
        change h (k n (PLDeep.M3_2.fold a k tail)) = l n (PLDeep.M3_2.fold b l tail)
        rw [hs, ih]

end Extra_M3_2
