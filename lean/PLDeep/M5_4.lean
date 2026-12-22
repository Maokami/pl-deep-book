/-! # 명제=타입, CoC·CIC, 증명 무관성·몫 -/
namespace PLDeep.M5_4

universe u v

theorem proofs_equal {P : Prop} (p q : P) : p = q := rfl

theorem and_true_iff (P : Prop) : (P ∧ True) ↔ P :=
  ⟨And.left, fun h => ⟨h, True.intro⟩⟩

theorem and_true_eq (P : Prop) : (P ∧ True) = P :=
  propext (and_true_iff P)

def AndCode (P : Prop) : Type := (P ∧ True) → Bool

def castAndCode {P : Prop} : AndCode P → (P → Bool) :=
  Eq.rec (motive := fun Q _ => AndCode P → (Q → Bool))
    (fun f => f) (and_true_eq P)

def Pointwise {A : Type u} {B : A → Type v}
    (f g : (x : A) → B x) : Prop :=
  ∀ x, f x = g x

def evaluateClass {A : Type u} {B : A → Type v}
    (q : Quot (@Pointwise A B)) (x : A) : B x :=
  Quot.lift (fun f => f x) (fun _ _ h => h x) q

theorem evaluateClass_mk {A : Type u} {B : A → Type v}
    (f : (x : A) → B x) (x : A) :
    evaluateClass (Quot.mk Pointwise f) x = f x := rfl

theorem funext_via_quot {A : Type u} {B : A → Type v}
    {f g : (x : A) → B x} (h : Pointwise f g) : f = g :=
  congrArg evaluateClass (Quot.sound h)

theorem builtin_funext {A : Type u} {B : A → Type v}
    {f g : (x : A) → B x} (h : Pointwise f g) : f = g :=
  funext h

def EvenDiff (a b : Nat) : Prop := a % 2 = b % 2

def parity : Quot EvenDiff → Nat :=
  Quot.lift (fun n => n % 2) (fun _ _ h => h)

theorem class_one_three : Quot.mk EvenDiff 1 = Quot.mk EvenDiff 3 :=
  Quot.sound rfl

theorem parity_three : parity (Quot.mk EvenDiff 3) = 1 := rfl

#check @Quot.lift
#check @Quot.ind
#check @False.elim
#check @Eq.rec
#check @Exists.rec
#check @funext
#reduce parity (Quot.mk EvenDiff 3)
#reduce castAndCode (P := True) (fun _ => true) True.intro
#print axioms proofs_equal
#print axioms funext_via_quot
#print axioms builtin_funext
#print axioms and_true_eq

end PLDeep.M5_4
