/-! # 귀납·공귀납 정의와 전이 체계 -/
namespace PLDeep.M2_4

inductive Trace (R : S → S → Prop) : S → List S → Prop where
  | stop : Trace R s []
  | next : R s t → Trace R t rest → Trace R s (t :: rest)

def AlwaysWithin (R : S → S → Prop) (P : S → Prop) :=
  ∀ s t, P s → R s t → P t

theorem traceInvariant (h : Trace R s rest) (start : P s)
    (step : AlwaysWithin R P) : ∀ t ∈ rest, P t := by
  induction h with
  | stop => simp
  | next edge _ ih =>
    have reached := step _ _ start edge
    intro t ht
    rcases List.mem_cons.mp ht with eq | tail
    · simpa [eq] using reached
    · exact ih reached t tail

def MayRun (R : S → S → Prop) (s : S) : Prop :=
  ∃ P : S → Prop, P s ∧ ∀ x, P x → ∃ y, R x y ∧ P y

theorem unfoldRun (h : MayRun R s) : ∃ t, R s t ∧ MayRun R t := by
  obtain ⟨P, hs, closed⟩ := h
  obtain ⟨t, edge, ht⟩ := closed s hs
  exact ⟨t, edge, P, ht, closed⟩

theorem foldRun (h : ∃ t, R s t ∧ MayRun R t) : MayRun R s := by
  obtain ⟨t, edge, P, ht, closed⟩ := h
  refine ⟨fun x => x = s ∨ P x, Or.inl rfl, ?_⟩
  intro x hx
  rcases hx with rfl | hx
  · exact ⟨t, edge, Or.inr ht⟩
  · obtain ⟨y, hxy, hy⟩ := closed x hx
    exact ⟨y, hxy, Or.inr hy⟩

theorem streamGivesRun (path : Nat → S) (edge : ∀ n, R (path n) (path (n + 1))) :
    MayRun R (path 0) := by
  refine ⟨fun x => ∃ n, x = path n, ⟨0, rfl⟩, ?_⟩
  intro x hx
  obtain ⟨n, rfl⟩ := hx
  exact ⟨path (n + 1), edge n, n + 1, rfl⟩

inductive Tick : Bool → Bool → Prop where
  | flip (b : Bool) : Tick b (!b)

theorem tickRuns (b : Bool) : MayRun Tick b :=
  ⟨fun _ => True, trivial, fun x _ => ⟨!x, .flip x, trivial⟩⟩

end PLDeep.M2_4
