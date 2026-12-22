import PLDeep.M5_4

namespace Extra_M5_4
universe u v

-- 6. 대표를 일괄 선택하는 함수 없이, 각 몫 원소에 대한 귀납법을 사용한다.
theorem exercise6 {X : Type u} (r : X → X → Prop) (F G : Quot r → Bool)
    (agree : ∀ x, F (Quot.mk r x) = G (Quot.mk r x)) : F = G := by
  funext q
  exact Quot.inductionOn q agree

-- 7. 같은 명제의 증거는 정의적으로 같다.
theorem exercise7 {P Q : Prop} (p : P) (u v : Q) (F : (P ∧ Q) → Nat) :
    F ⟨p, u⟩ = F ⟨p, v⟩ := rfl

-- 8. 보존 전제는 대표 선택과 독립적인 함수를 만드는 데 사용한다.
variable {A : Type u} {B : Type v} {r : A → A → Prop} {s : B → B → Prop}
def induced (g : A → B) (h : ∀ a b, r a b → s (g a) (g b)) : Quot r → Quot s :=
  Quot.lift (fun a => Quot.mk s (g a)) (fun a b hab => Quot.sound (h a b hab))

theorem exercise8 (g : A → B) (h : ∀ a b, r a b → s (g a) (g b)) (a : A) :
    induced g h (Quot.mk r a) = Quot.mk s (g a) := rfl
end Extra_M5_4
