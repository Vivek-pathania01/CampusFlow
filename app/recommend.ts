import type { CampusEvent } from "./catalog";

// Content-based ranking. Rare terms carry more weight than common words.
// Bookmarks and registrations define the student's interests locally.
export function recommended(events: CampusEvent[]) {
  const documents = events.map(
    (e) =>
      [e.title, e.description, e.club, e.category, e.category, e.category]
        .join(" ")
        .toLowerCase()
        .match(/[\p{L}]{3,}/gu) ?? [],
  );
  const frequency = new Map<string, number>();
  for (const words of documents)
    for (const word of new Set(words))
      frequency.set(word, (frequency.get(word) ?? 0) + 1);
  const vectors = documents.map((words) => {
    const vector = new Map<string, number>();
    for (const word of words)
      vector.set(
        word,
        (vector.get(word) ?? 0) +
          Math.log(1 + events.length / frequency.get(word)!),
      );
    const norm = Math.hypot(...vector.values()) || 1;
    for (const [key, value] of vector) vector.set(key, value / norm);
    return vector;
  });
  const profile = new Map<string, number>();
  events.forEach((event, i) => {
    if ((event.saved || event.registered) && !event.cancelled)
      for (const [key, value] of vectors[i])
        profile.set(key, value + (profile.get(key) ?? 0));
  });
  const scores = new Map<string, number>();
  events.forEach((event, i) => {
    let score = 0;
    for (const [key, value] of vectors[i])
      score += value * (profile.get(key) ?? 0);
    scores.set(event.id, event.registered || event.saved ? -1 : score);
  });
  return scores;
}
