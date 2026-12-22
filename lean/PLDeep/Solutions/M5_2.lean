import PLDeep.M5_2

namespace PLDeep.Solutions.M5_2

open PLDeep.M5_2

universe u v

theorem concat_rfl_right {A : Sort u} {x y : A} (p : x = y) : concat p rfl = p :=
  rfl

theorem transport_concat {A : Sort u} (P : A → Sort v) {x y z : A}
    (p : x = y) (q : y = z) (a : P x) :
    transport P (concat p q) a = transport P q (transport P p a) :=
  J (fun _ r => transport P (concat p r) a =
      transport P r (transport P p a)) rfl q

end PLDeep.Solutions.M5_2
