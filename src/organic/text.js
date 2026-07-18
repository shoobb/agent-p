const STOP_WORDS = new Set("alors avec avoir cette comme dans des elle elles encore est faire ici les leur mais mes moi mon nous notre ont par pas pour que qui ses son sur tes toi ton très une vos votre vous the and for from this with".split(" "));

export function normalize(text) {
  return String(text || "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function keywords(text, limit = 16) {
  const counts = new Map();
  for (const word of normalize(text).split(" ")) {
    if (word.length < 3 || STOP_WORDS.has(word)) continue;
    counts.set(word, (counts.get(word) || 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, limit).map(([word]) => word);
}

export function overlap(left, right) {
  const a = new Set(left);
  const b = new Set(right);
  if (!a.size || !b.size) return 0;
  let common = 0;
  for (const value of a) if (b.has(value)) common++;
  return common / Math.sqrt(a.size * b.size);
}
