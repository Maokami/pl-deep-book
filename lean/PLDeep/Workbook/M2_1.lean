import PLDeep.M2_1

namespace Extra_M2_1

theorem exercise6 :
  PLDeep.M2_1.encode [] (.lam "a" (.lam "b" (.var "a"))) ≠ PLDeep.M2_1.encode [] (.lam "a" (.lam "b" (.var "b"))) :=
  by
    decide

theorem exercise7 :
  ∀ (t : PLDeep.M2_1.Tm) (x : String), PLDeep.M2_1.Tm.replaceFree x (.free x) t = t :=
  by
    intro t x
    induction t with
    | bound i => rfl
    | free y =>
        by_cases h : y = x
        · subst y
          simp [PLDeep.M2_1.Tm.replaceFree]
        · simp [PLDeep.M2_1.Tm.replaceFree, h]
    | lam b ih => simp [PLDeep.M2_1.Tm.replaceFree, ih]
    | app f a ihf iha => simp [PLDeep.M2_1.Tm.replaceFree, ihf, iha]

theorem exercise8 :
  ∀ (t : PLDeep.M2_1.Tm) (x y : String) (d : Nat), PLDeep.M2_1.Tm.Scoped d t → PLDeep.M2_1.Tm.Scoped d (PLDeep.M2_1.Tm.replaceFree x (.free y) t) :=
  by
    intro t x y
    induction t with
    | bound i =>
        intro d h
        exact h
    | free z =>
        intro d h
        by_cases hz : z = x
        · subst z
          simp [PLDeep.M2_1.Tm.replaceFree, PLDeep.M2_1.Tm.Scoped]
        · simp [PLDeep.M2_1.Tm.replaceFree, PLDeep.M2_1.Tm.Scoped, hz]
    | lam b ih =>
        intro d h
        exact ih (d + 1) h
    | app f a ihf iha =>
        intro d h
        exact And.intro (ihf d h.1) (iha d h.2)

end Extra_M2_1
