import PLDeep.TB3

namespace PLDeep.Solutions.TB3

open PLDeep.TB3

theorem nestedTrace :
    Star (Target (fun _ => 9)) ([.load 0, .push 4, .push 1, .sub, .sub], [22]) ([], [6, 22]) :=
  compiledTrace (fun _ => 9) (.sub (.var 0) (.sub (.lit 4) (.lit 1))) [22]

end PLDeep.Solutions.TB3
