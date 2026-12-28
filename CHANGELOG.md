# Changelog

## Unreleased

- Several Folio Reader tabs can be open at once, each with its own document,
  notes and translation. Opening another document no longer closes the first
  one, and links to Markdown files open in reader tabs of their own.

## 0.3.0 (2026-11-02)

- Zoom and pan Mermaid diagrams: over a diagram, `Ctrl`/`Cmd` + wheel (or a
  pinch) zooms at the pointer, dragging moves the zoomed diagram and a
  double-click toggles the zoom; a plain wheel still scrolls the page. The
  buttons on hover zoom in and out, fit, and open the diagram in the full
  window, with the same zoom as images.
- Search the web: with text selected in the preview, **Web** (with a small
  globe) in the tooltip (or `w`) searches it in your default browser,
  opening it if needed. Google by default; another engine with
  `folio.webSearch.url` (`https://duckduckgo.com/?q=%s`), in the settings
  window's new **Web search** section, where it can also be turned off.
- Replying to a note keeps the note and its replies in view above the reply
  box, instead of replacing them; a long thread scrolls on its own, showing
  the latest reply.
- Fixed: a document outside the folder open in VS Code, edited by another
  program (an AI agent, say), now updates in the preview as it changes on
  disk, instead of only after closing and reopening the preview.

## 0.2.0 (2026-10-12)

- Text size from the keyboard: `+`/`-` in the preview make the text one
  pixel larger or smaller and `0` resets it, with *Folio: Increase / Decrease
  / Reset Text Size* for shortcuts of your own. The size changes in place,
  keeping your place in the document.
- Notes, quicker: with text selected in the preview, `n` (or *Folio: Add
  Note to Selection*, or the preview's context menu) adds a note to it,
  without going through the translation tooltip.
- Notes on hover: resting the pointer on a note's text or its pin shows the
  note and its replies; the card stays while the pointer is on it, and stays
  open once used (`folio.notes.hoverPreview`, on by default).
- Previews on hover, for every file a link points to, with its path in the
  workspace: the lines of a source file, highlighted (`#L10-L25` as on
  GitHub, else the first lines); an image; a folder's contents; a missing
  file. Clicking a link with `#L10-L25` opens the file with those lines
  selected; a link to a folder shows it in the Explorer.
- What changed since you last read it: edits made to a document since you
  last read it in Folio (by an AI assistant, for one) are marked — new and
  changed paragraphs with a bar in the margin and their new words
  highlighted, removed text with a tick that shows it on hover — with a
  count at the top, Next (`c`/`C`) and Mark as read. Or compared with the
  last Git commit (`folio.changes.baseline`). One compressed copy per
  document is kept, for the 200 read last.
- File names as links: names of existing files written in the text as
  inline code (`docs/setup.md`, `src/app.ts:42`) get a dotted underline, the
  link preview on hover, and open on click, at that line
  (`folio.reading.fileReferences`).
- Fixed: hover previews, notes and the translation tooltip were placed as
  if they were a little narrower, and could stick out of the window's right
  edge; near that edge, a note's card could shrink and break its buttons
  mid-word.
- Image zoom, closer: in the large view of an image, pinch the trackpad (or
  Ctrl/Cmd + wheel, double-click, `+`/`-`/`0`) to zoom up to 8× at the
  pointer, and move the image with two fingers or by dragging.

## 0.1.0 (2026-09-24)

- **Folio**: the extension's new name and identity, a calm Markdown reader
  (formerly Markdown Translate Preview). Settings are now `folio.*` and
  commands `Folio: …`; former settings and downloaded models are carried
  over on first start.
- Reading: typography settings (text size, line spacing, column width,
  font), a table of contents with the current section highlighted, reading
  time and a progress bar, focus mode, and resume reading where you stopped.
  The table of contents opens as a sidebar beside the text (the text moves
  over and keeps your place). A preview too narrow for it is widened the
  first time the table of contents opens, taking room from the editor
  beside it (`folio.reading.outlineFit`: `once`, `always` to also give the
  room back when it closes, or `never`); where it still floats over the
  text, a click on the text closes it (`folio.reading.outlineAutoClose`).
- Reading, more: fold sections from their heading; footnotes and link
  targets (a heading, another Markdown file) previewed on hover; Back after
  following a link, with the mouse's back button, Alt+← or a Back button;
  keys to move through the document (j/k, J/K, g/G, t); focus on the
  sentence being read; Atkinson Hyperlegible and OpenDyslexic fonts
  (bundled); justified, hyphenated text.
- Focus mode, more: the focus is a section by default (a heading with its
  paragraphs, cut into parts when taller than the window); one wheel notch,
  ↑/↓ or j/k moves it to the next or previous part (or it follows the page:
  `folio.reading.focusNavigation`); the rest fades and blurs a little, in
  three strengths; `f` over the preview (`folio.reading.focusKey`) or
  *Folio: Toggle Focus Mode* turns it on and off.
- Folio Reader: Markdown files as the reading view in their own tab
  (Open With…, *Folio: Open in Reader*; `folio.openInReader` for every file,
  off by default), with *Folio: Open Source* back to the text.
- Translate the whole document offline, each translation below its
  original (bold, italics and links kept; code and math left alone), the
  visible part first; from the settings panel or *Folio: Translate
  Document*.
- Rendering: `[[wiki links]]` (pages found anywhere in the workspace,
  `![[image]]` embeds), front matter shown as a header on request, and a
  stylesheet of your own for the preview and exports.
- Notes in the margin: highlight selected text with a note; notes follow
  their text when the document changes and are listed in the table of
  contents.
- Notes are kept in the document itself, in one HTML comment at its end
  that other Markdown viewers hide: they travel with the file, and an AI
  reading it can answer them (replies) or resolve them; Folio shows the
  replies and dims resolved notes. Reply, Resolve and Reopen in the note's
  card. "Copy for AI" copies the notes as a ready-made message. The block is
  never rendered, exported or copied. `folio.notes.storage: sidecar` keeps
  them in `<file>.folio.json` instead; notes already there are offered to be
  moved. `folio.notes.author` sets the name on notes.
- Copy buttons on code blocks, image zoom, and "Copy as formatted text" of
  the whole document (for email, Word or Google Docs; math as TeX).
- First version, derived from Markdown Preview Enhanced 0.8.36 / crossnote 0.9.39
  (see UPSTREAM.md) and rebuilt on a minimal markdown-it engine.
- Preview with live update, scroll sync, 3 preview themes (Light, Dark in the VS Code theme
  colors, Sepia) and
  24 code block themes.
- Text selected in the preview is selected and highlighted in the source
  editor, when that editor is visible (the file is never opened for it).
- KaTeX math, Mermaid diagrams, GitHub alerts, footnotes, emoji, task lists.
- Offline translation of selected text in a tooltip: Bergamot WASM engine in
  a worker thread, local language detection (eld), 11 languages, models
  downloaded once on request (or supplied in a folder), in-memory cache.
  No API keys and no cloud services.
- PDF and HTML exports always use the Light theme.
- Clicking a link in the preview no longer also opens its internal
  vscode-resource address in the browser.
- Scroll sync no longer drifts the preview down on its own: only scrolls
  made by the user are synced, and the editor does not echo them back.
- Selections are translated inside their sentence, so words get the meaning
  that fits the context (the sentence is part of the cache key).
- Single words can also show their other meanings, behind an "Other
  meanings" button, from an offline Wiktionary dictionary (WikDict),
  downloaded on request.
- A calmer, macOS-like interface: translucent tooltip and panels, segmented
  theme picker, a settings window with sections; a centred reading column
  and softer typography in the preview.
- Quick settings panel in the preview (discreet gear button): theme, target
  language, translation and scroll sync toggles, exports; and a full settings
  view with every setting in sections, including the offline languages
  (download or remove each one).
- The built-in Markdown preview button is hidden (configurable).
- Export to PDF (local Chrome/Edge/Chromium/Brave) and self-contained HTML.
