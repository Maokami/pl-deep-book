import PLDeep.TB6

namespace PLDeep.Solutions.TB6

open PLDeep.TB3 PLDeep.TB5 PLDeep.TB6

theorem optimizedExample (s : Stack) :
    run (fun _ => 10) (compileFolded (.sub (.var 0) (.sub (.lit 6) (.lit 2)))) s =
      some (6 :: s) :=
  optimizedCorrect (fun _ => 10) (.sub (.var 0) (.sub (.lit 6) (.lit 2))) s

theorem correctnessFromPath (ρ : Env) (e : Expr) (s : Stack) :
    run ρ (compile e) s = some (eval ρ e :: s) :=
  targetRunPath (compiledTrace ρ e s)

end PLDeep.Solutions.TB6
