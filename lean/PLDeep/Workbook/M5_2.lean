import PLDeep.M5_2

namespace Extra_M5_2
open PLDeep.M5_2

universe u v w
variable {A : Type u} {x y : A}

-- 6. 쌍을 운반한 뒤 사영하는 계산은 성분을 직접 운반하는 계산과 같다.
theorem exercise6 (P : A → Type v) (Q : A → Type w)
    (p : x = y) (a : Q x) (b : P x) :
    (transport (fun t => Q t × P t) p (a, b)).2 = transport P p b :=
  J (fun _t s => (transport (fun k => Q k × P k) s (a, b)).2 =
    transport P s b) rfl p

-- 7. b는 끝점에 의존한다. 동기를 쓸 때 b까지 일반화해야 한다.
theorem exercise7 (P : A → Type v) (Q : A → Type w)
    (p : x = y) (f : P x → Q x) (b : P y) :
    (transport (fun t => P t → Q t) p f) b =
    transport Q p (f (transport P (inverse p) b)) :=
  J (fun t s => ∀ c : P t, (transport (fun k => P k → Q k) s f) c =
    transport Q s (f (transport P (inverse s) c))) (fun _ => rfl) p b

-- 8. 반환 타입이 Type에 사는 실제 함수를 먼저 만들고, 반사성에서의 계산을 증명한다.
def back (D : (t : A) → x = t → Type v) (p : x = y) :
    D y p → D x rfl :=
  J (fun t s => D t s → D x rfl) (fun a => a) p

theorem exercise8 (D : (t : A) → x = t → Type v) :
    back D rfl = (fun a => a) := rfl

end Extra_M5_2
