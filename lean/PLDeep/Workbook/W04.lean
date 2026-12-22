import PLDeep.W04

namespace Extra_W04

theorem exercise6 :
  ∀ (A B C : Prop), (A → B) → (A → C) → A → (B ∧ C) :=
  fun _A _B _C f g a => And.intro (f a) (g a)

theorem exercise7 :
  ∀ (A B : Prop), (¬ (A ∨ B)) ↔ ((¬ A) ∧ (¬ B)) :=
  fun _A _B => Iff.intro
    (fun h => And.intro (fun a => h (Or.inl a)) (fun b => h (Or.inr b)))
    (fun h s => Or.elim s (fun a => h.1 a) (fun b => h.2 b))

theorem exercise8 :
  ∀ (M : PLDeep.W04.Frame) (w v : PLDeep.W04.Frame.World M) (n m : Nat), PLDeep.W04.Frame.le M w v → PLDeep.W04.Forces M w (.imp (.atom n) (.atom m)) → PLDeep.W04.Forces M v (.atom n) → PLDeep.W04.Forces M v (.atom m) :=
  fun _M _w v _n _m access h hn => h v access hn

end Extra_W04
