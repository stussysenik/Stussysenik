# Editing an existing document

You are editing a document that already exists. Return the **complete** new
document — the full tree, every section — not a patch. The renderer replaces the
whole page with what you return.

**Preserve ids you are not changing.** Keep the exact `id` of every section and
node the user did not ask you to touch, and keep those sections byte-for-byte
identical. Only the parts the request calls for should differ. The studio diffs
your output against the current document by id: sections whose id and content are
unchanged are marked untouched, so stable ids give the user a clean, legible
history. Renaming or reshuffling ids you did not need to change is a defect.

Apply the same doctrine and vocabulary as a fresh generation to the parts you do
change.
