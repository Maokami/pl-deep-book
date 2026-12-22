/- 한 식으로 건너는 PL 이론
   Lean 4.36.0 기본 라이브러리로 검사할 수 있다.
   01은 대상 언어에 관한 판단, 02 이후는 Lean 자체의 함수에 관한 정리다. -/
import Std

namespace TwoSteps
set_option autoImplicit false

-- §01  이름을 지운 원문은 lam (lam (app (var 1) (app (var 1) (var 0))))이다.
inductive Ty where
  | atom : Nat → Ty
  | arr : Ty → Ty → Ty
  deriving DecidableEq, Repr

inductive Tm where
  | var : Nat → Tm
  | lam : Tm → Tm
  | app : Tm → Tm → Tm
  deriving Repr

open Ty Tm
infixr:60 " ⟶ₜ " => Ty.arr

inductive Has : List Ty → Tm → Ty → Prop where
  | lookup {Γ : List Ty} {i : Nat} {A : Ty} :
      Γ[i]? = some A → Has Γ (var i) A
  | abs {Γ : List Ty} {b : Tm} {A B : Ty} :
      Has (A :: Γ) b B → Has Γ (lam b) (A ⟶ₜ B)
  | ap {Γ : List Ty} {u v : Tm} {A B : Ty} :
      Has Γ u (A ⟶ₜ B) → Has Γ v A → Has Γ (app u v) B

def twiceTerm := lam (lam (app (var 1) (app (var 1) (var 0))))

theorem twiceHas (A : Ty) :
    Has [] twiceTerm ((A ⟶ₜ A) ⟶ₜ A ⟶ₜ A) := by
  apply Has.abs
  apply Has.abs
  exact Has.ap (A := A) (.lookup rfl) (.ap (A := A) (.lookup rfl) (.lookup rfl))

-- 역방향도 따로 보인다. 변수 규칙의 문맥 조회와 함수 타입의 단사성이 관건이다.
theorem lookupInv {Γ : List Ty} {i : Nat} {A : Ty}
    (h : Has Γ (var i) A) : Γ[i]? = some A := by
  cases h with
  | lookup eq => exact eq

theorem onlyShape {T : Ty} (h : Has [] twiceTerm T) :
    ∃ A, T = ((A ⟶ₜ A) ⟶ₜ A ⟶ₜ A) := by
  unfold twiceTerm at h
  cases h with
  | @abs _ _ F _ h₁ =>
    cases h₁ with
    | @abs _ _ X Y h₂ =>
      cases h₂ with
      | @ap _ _ _ I _ hf hx =>
        cases hx with
        | @ap _ _ _ J _ hg hz =>
          have e₁ : F = (I ⟶ₜ Y) := Option.some.inj (lookupInv hf)
          have e₂ : F = (J ⟶ₜ I) := Option.some.inj (lookupInv hg)
          have e₃ : X = J := Option.some.inj (lookupInv hz)
          have eq := e₁.symm.trans e₂
          injection eq with e₄ e₅
          subst_vars
          exact ⟨_, rfl⟩

-- §02  Lean에서 직접 실행하는 다형 함수
universe u v
def twice {α : Type u} (f : α → α) (x : α) : α := f (f x)
#eval twice Nat.succ 3
#eval twice Bool.not true
#guard twice Nat.succ 3 == 5
#guard twice Bool.not true == true

-- g는 코드를 바꾸는 함수, f와 k는 두 표현 위에서 각각 한 걸음이다.
theorem commuteTwice {α : Type u} {β : Type v}
    (f : α → α) (k : β → β) (g : α → β)
    (one : ∀ x, g (f x) = k (g x)) (x : α) :
    g (twice f x) = twice k (g x) := by
  unfold twice
  rw [one (f x), one x]

-- §03  함수 그래프보다 일반적인 관계. 아래 정리는 이 함수 하나에 대한 증명이다.
theorem relatedTwice {α : Type u} {β : Type v} (R : α → β → Prop)
    (f : α → α) (k : β → β)
    (step : ∀ a b, R a b → R (f a) (k b))
    {x : α} {y : β} (xy : R x y) :
    R (twice f x) (twice k y) :=
  step (f x) (k y) (step x y xy)

def enc (n : Nat) := 2*n + 1
def inc2 (n : Nat) := n + 2
theorem oneEnc (n : Nat) : enc (Nat.succ n) = inc2 (enc n) := by
  unfold enc inc2
  omega

theorem runEnc (n : Nat) : enc (twice Nat.succ n) = twice inc2 (enc n) :=
  commuteTwice Nat.succ inc2 enc oneEnc n

example : enc (twice Nat.succ 3) ≠ twice Nat.succ (enc 3) := by decide

-- §04  타입이 매 단계 바뀌면 다음 호출에 색인을 넘긴다.
def advanceTwo {B : Nat → Type u}
    (push : (n : Nat) → B n → B (n+1)) (n : Nat) (x : B n) : B (n+2) :=
  push (n+1) (push n x)

def putZero (n : Nat) (xs : Vector Nat n) : Vector Nat (n+1) := xs.push 0
def sample : Vector Nat 3 := #v[4, 5, 6]
#eval (advanceTwo (B := Vector Nat) putZero 3 sample).toArray
#guard (advanceTwo (B := Vector Nat) putZero 3 sample).toArray == #[4,5,6,0,0]

theorem leftAdd (n : Nat) : 2+n = n+2 := Nat.add_comm 2 n
def reindex {B : Nat → Type u} (n : Nat) (x : B (n+2)) : B (2+n) :=
  (leftAdd n).symm ▸ x

-- §05  관찰을 바꾸면 허용되던 변환이 깨진다.
def logged (s : Bool × Nat) : Bool × Nat := (!s.1, s.2+1)
theorem bitOnly (s : Bool × Nat) : (twice logged s).1 = s.1 := by
  simp [twice, logged]

theorem withCount (s : Bool × Nat) : (twice logged s).2 = s.2 + 2 := by
  rfl

theorem distinguish (s : Bool × Nat) : twice logged s ≠ s := by
  intro h
  have e := congrArg Prod.snd h
  rw [withCount] at e
  omega
#eval twice logged (true, 0)
#guard twice logged (true, 0) == (true, 2)

#print axioms twiceHas
#print axioms onlyShape
#print axioms commuteTwice
#print axioms relatedTwice
#print axioms runEnc
#print axioms leftAdd
#print axioms bitOnly
#print axioms withCount
#print axioms distinguish
end TwoSteps
