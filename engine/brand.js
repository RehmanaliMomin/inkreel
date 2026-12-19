// Your channel's look. core.js reads window.BRAND before any scene runs.
//   handle  shown on end cards (scenes draw it with HANDLE)
//   font    CSS font list for all text; a bundled engine/fonts/hand.ttf (see scripts/get-font.sh) goes in front of it
//   theme   dark | light | flash | neon | marker (a ?theme= URL parameter or THEME=... on the command line overrides it)
window.BRAND = {
  handle: '@yourhandle',
  font: 'Noteworthy, "Comic Sans MS", cursive',
  theme: 'dark',
};
