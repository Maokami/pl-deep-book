import DeepBook

open Verso Verso.Genre Verso.Genre.Manual Verso.Output.Html

def main := manualMain (%doc DeepBook) (config := {
  htmlDepth := 1
  emitHtmlMulti := .immediately
  extraFiles := [("static", "static")]
  extraHead := #[
    {{<link rel="stylesheet" href="static/reader.css"/>}},
    {{<link rel="stylesheet" href="static/textbook-ui.css"/>}},
    {{<link rel="stylesheet" href="static/composer.css"/>}},
    {{<script defer="defer" src="static/reader.js"></script>}},
    {{<script defer="defer" src="static/study-math.js"></script>}},
    {{<script defer="defer" src="static/ui-next.js"></script>}}]
})
