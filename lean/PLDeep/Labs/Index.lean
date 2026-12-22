-- 경계 검사 하나를 둘러싼 세 가지 증명. Lean 4.36.0, 추가 패키지 없음.
namespace BoundsLab
universe u

-- A. 길이 n인 읽기 전용 테이블은 유효한 색인만 받는다.
abbrev Table (α : Type u) (n : Nat) := Fin n → α

def checked {α : Type u} {n : Nat} (t : Table α n) (i : Nat) : Option α :=
  if h : i < n then some (t ⟨i, h⟩) else none

theorem hit {α : Type u} {n i : Nat} (t : Table α n) (h : i < n) :
    checked t i = some (t ⟨i, h⟩) := by
  exact dite_eq_left h

theorem miss {α : Type u} {n i : Nat} (t : Table α n) (h : n ≤ i) :
    checked t i = none := by
  exact dite_eq_right (Nat.not_lt.mpr h)

-- C. 새 테이블로 바꿔도 다른 칸에서 관찰하는 값은 같다.
def put {α : Type u} {n : Nat} (t : Table α n) (p : Fin n) (v : α) : Table α n :=
  fun q => if q = p then v else t q

theorem sameCell {α : Type u} {n : Nat} (t : Table α n) (p : Fin n) (v : α) :
    put t p v p = v := by
  exact ite_eq_left rfl

theorem otherCell {α : Type u} {n : Nat} (t : Table α n) (p q : Fin n) (v : α)
    (sep : q ≠ p) : put t p v q = t q := by
  exact ite_eq_right sep

-- D. 구간 a ≤ i ≤ b가 입력 집합을 포함한다는 가정을 점검한다.
-- 정확한 방향은 가능한 입력의 집합 ⊆ 구간이다.
def covers (possible : Nat → Prop) (a b : Nat) : Prop :=
  ∀ i, possible i → a ≤ i ∧ i ≤ b

def accepts (b n : Nat) : Bool := decide (b < n)

theorem certify {n a b : Nat} {possible : Nat → Prop}
    (hc : covers possible a b) (ok : accepts b n = true) :
    ∀ i, possible i → i < n := by
  intro i hi
  have upper : i ≤ b := (hc i hi).2
  have bound : b < n := of_decide_eq_true ok
  exact Nat.lt_of_le_of_lt upper bound

-- A + D. 증거를 가진 모든 실제 입력에서 원래 연산과 특수화한 읽기가 일치한다.
theorem preserve {α : Type u} {n a b : Nat} {possible : Nat → Prop}
    (t : Table α n) (hc : covers possible a b) (ok : accepts b n = true)
    (i : Nat) (hi : possible i) :
    checked t i = some (t ⟨i, certify hc ok i hi⟩) := by
  exact hit t (certify hc ok i hi)

-- C + D. 쓰는 칸 p와 읽는 칸 i가 다르면 갱신 뒤에도 검사 결과가 같다.
theorem stable {α : Type u} {n a b : Nat} {possible : Nat → Prop}
    (t : Table α n) (p : Fin n) (v : α) (hc : covers possible a b)
    (ok : accepts b n = true) (i : Nat) (hi : possible i) (sep : i ≠ p.val) :
    checked (put t p v) i = checked t i := by
  have h : i < n := certify hc ok i hi
  have different : (⟨i, h⟩ : Fin n) ≠ p := by
    intro equality
    exact sep (congrArg Fin.val equality)
  rw [hit _ h, hit _ h, otherCell _ _ _ _ different]

def sample : Table Nat 4 := fun q => 10 * (q.val + 1)
def evenPair (i : Nat) : Prop := i = 0 ∨ i = 2

theorem sampleCover : covers evenPair 0 2 := by
  intro i hi
  cases hi with
  | inl h => subst i; decide
  | inr h => subst i; decide

theorem wider : covers evenPair 0 4 := by
  intro i hi
  exact ⟨Nat.zero_le i, Nat.le_trans (sampleCover i hi).2 (by decide)⟩

theorem refusalCanBeSafe :
    accepts 4 4 = false ∧ (∀ i, evenPair i → i < 4) := by
  exact ⟨by decide, certify (n := 4) sampleCover (by decide)⟩

theorem closedUpperBoundFails : 4 ≤ 4 ∧ checked sample 4 = none := by
  exact ⟨Nat.le_refl 4, miss sample (Nat.le_refl 4)⟩

#eval checked sample 2
#eval checked sample 4
#eval checked (put sample ⟨1, by decide⟩ 99) 2
#eval checked (put sample ⟨2, by decide⟩ 99) 2

#print axioms hit
#print axioms miss
#print axioms sameCell
#print axioms otherCell
#print axioms certify
#print axioms preserve
#print axioms stable
#print axioms sampleCover
#print axioms wider
#print axioms refusalCanBeSafe
#print axioms closedUpperBoundFails
end BoundsLab
