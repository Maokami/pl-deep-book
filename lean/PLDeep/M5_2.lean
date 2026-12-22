/-! # 동일성 타입과 J -/
namespace PLDeep.M5_2

universe u v

def J {A : Sort u} {x : A} (motive : (y : A) → x = y → Sort v)
    (base : motive x rfl) {y : A} (p : x = y) : motive y p :=
  Eq.rec (motive := motive) base p

theorem J_beta {A : Sort u} {x : A} (motive : (y : A) → x = y → Sort v)
    (base : motive x rfl) : J motive base (rfl : x = x) = base := rfl

theorem inverse {A : Sort u} {x y : A} (p : x = y) : y = x :=
  J (fun z _ => z = x) rfl p

theorem concat {A : Sort u} {x y z : A} (p : x = y) (q : y = z) : x = z :=
  J (fun w _ => x = w) p q

def transport {A : Sort u} (P : A → Sort v) {x y : A}
    (p : x = y) (a : P x) : P y :=
  J (fun z _ => P z) a p

theorem concat_inverse {A : Sort u} {x y : A} (p : x = y) :
    concat p (inverse p) = rfl :=
  J (fun _ q => concat q (inverse q) = rfl) rfl p

theorem transport_roundtrip {A : Sort u} (P : A → Sort v) {x y : A}
    (p : x = y) (a : P x) : transport P (inverse p) (transport P p a) = a :=
  J (fun _ q => transport P (inverse q) (transport P q a) = a) rfl p

def castVec {m n : Nat} (h : m = n) (xs : Fin m → Bool) : Fin n → Bool :=
  transport (fun k => Fin k → Bool) h xs

private theorem hiddenRefl : (2 : Nat) = 2 := rfl

theorem castVec_hiddenRefl (xs : Fin 2 → Bool) : castVec hiddenRefl xs = xs := rfl

#check @Eq.rec
#reduce castVec (rfl : 2 = 2) (fun _ => true)
#reduce fun (m n : Nat) (h : m = n) (xs : Fin m → Bool) => castVec h xs

end PLDeep.M5_2
