// Custom draw paths: only for the few pictures whose automatic strokes don’t look right (99.9 % don’t need one).
// Key = the picture’s key (LAB_ICONS); value = its strokes in picture units (24 × 24 for the early pictures), in drawing order.
// A plain string is one stroke; { d, w, ink } sets the line width (as in the picture) and colour. Load before abd-strokes.js.
window.ABD_STROKE_DRAW = {
  // the paperclip in one unbroken wire, the way it is bent (the automatic split cut it at its tight bends)
  paperclip: [{ d: 'M9 7.5v9.2a3 3 0 006 0V5.6a2 2 0 00-4 0v10.6a1 1 0 002 0V8', w: 1.6, ink: '#7d8796' }],
};
