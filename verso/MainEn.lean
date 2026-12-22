import DeepBookEn

open Verso Verso.Genre Verso.Genre.Manual Verso.Output.Html

def main := manualMain (%doc DeepBookEn) (config := {
  htmlDepth := 1
  emitHtmlMulti := .immediately
  extraFiles := [("static", "static")]
  extraHead := #[
    {{<link rel="stylesheet" href="static/reader.css"/>}},
    {{<link rel="stylesheet" href="static/textbook-ui.css"/>}},
    {{<link rel="stylesheet" href="static/deep-reader.css"/>}},
    {{<script defer="defer" src="static/deep-reader.js"></script>}}]
})
