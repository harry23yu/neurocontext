// Experiment: asks Google Docs to render an "annotated canvas" (real text elements in the page)
// for this extension. Docs only honors this for extension IDs Google allows, so it may do nothing.
// Runs in the page's own world, before Docs loads, because Docs reads the flag at startup.
window._docs_annotate_canvas_by_ext = "dighkdjnmjgdponpfboemeapbdlpeheb";
