/** Rough heuristic: about four characters per token in English text. */
export function tokenEstimate(text) {
  return Math.ceil(text.length / 4);
}
