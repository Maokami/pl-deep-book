/-! # Hoare 논리와 VC -/

namespace PLDeep.M7_1

abbrev Store := Nat → Nat
abbrev Assertion := Store → Prop

def update (s : Store) (x v : Nat) : Store := fun y => if y = x then v else s y

inductive Cmd where
  | skip
  | assign (x : Nat) (e : Store → Nat)
  | seq (c d : Cmd)
  | branch (b : Store → Bool) (c d : Cmd)
  | loop (b : Store → Bool) (c : Cmd)

inductive Eval : Cmd → Store → Store → Prop where
  | skip : Eval .skip s s
  | assign : Eval (.assign x e) s (update s x (e s))
  | seq : Eval c s u → Eval d u t → Eval (.seq c d) s t
  | take : b s = true → Eval c s t → Eval (.branch b c d) s t
  | leave : b s = false → Eval d s t → Eval (.branch b c d) s t
  | stop : b s = false → Eval (.loop b c) s s
  | again : b s = true → Eval c s u → Eval (.loop b c) u t → Eval (.loop b c) s t

def Valid (P : Assertion) (c : Cmd) (Q : Assertion) : Prop :=
  ∀ ⦃s t⦄, Eval c s t → P s → Q t

inductive Derives : Assertion → Cmd → Assertion → Prop where
  | skip : Derives P .skip P
  | assign (Q : Assertion) : Derives (fun s => Q (update s x (e s))) (.assign x e) Q
  | seq : Derives P c R → Derives R d Q → Derives P (.seq c d) Q
  | branch : Derives (fun s => P s ∧ b s = true) c Q →
      Derives (fun s => P s ∧ b s = false) d Q → Derives P (.branch b c d) Q
  | loop : Derives (fun s => I s ∧ b s = true) c I →
      Derives I (.loop b c) (fun s => I s ∧ b s = false)
  | consequence : (∀ s, P s → P' s) → Derives P' c Q' →
      (∀ s, Q' s → Q s) → Derives P c Q

theorem loopSound (I : Assertion) (b : Store → Bool) (c : Cmd)
    (body : Valid (fun s => I s ∧ b s = true) c I) :
    Valid I (.loop b c) (fun s => I s ∧ b s = false) := by
  intro s t run
  generalize he : Cmd.loop b c = cmd at run
  induction run with
  | stop hb =>
    cases he
    exact fun hs => ⟨hs, hb⟩
  | again hb step _ _ ih =>
    cases he
    exact fun hs => ih rfl (body step ⟨hs, hb⟩)
  | skip | assign | seq | take | leave => cases he

theorem sound {P Q : Assertion} {c : Cmd} (proof : Derives P c Q) : Valid P c Q := by
  induction proof with
  | skip =>
    intro s t run hs
    cases run
    exact hs
  | assign _ =>
    intro s t run hs
    cases run
    exact hs
  | seq _ _ left right =>
    intro s t run hs
    cases run with
    | seq h₁ h₂ => exact right h₂ (left h₁ hs)
  | branch _ _ left right =>
    intro s t run hs
    cases run with
    | take hb step => exact left step ⟨hs, hb⟩
    | leave hb step => exact right step ⟨hs, hb⟩
  | loop _ ih => exact loopSound _ _ _ ih
  | consequence pre _ post ih =>
    intro s t run hs
    exact post t (ih run (pre s hs))

def wlp (c : Cmd) (Q : Assertion) : Assertion :=
  fun s => ∀ t, Eval c s t → Q t

theorem weakest {P Q : Assertion} {c : Cmd} :
    Valid P c Q ↔ ∀ s, P s → wlp c Q s :=
  ⟨fun h _ hp _ run => h run hp, fun h _ _ run hp => h _ hp _ run⟩

end PLDeep.M7_1
