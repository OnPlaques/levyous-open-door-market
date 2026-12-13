// Some text saved through a Windows console comes back garbled ("ΓÇô" instead of "–").
// This puts the right characters back so shoppers never see the garbage.
const REPAIRS: [string, string][] = [
  ["ΓÇô", "–"],
  ["ΓÇö", "—"],
  ["ΓÇÖ", "’"],
  ["ΓÇ£", "“"],
  ["ΓÇ¥", "”"],
  ["ΓÇ£", "“"],
  ["Ã—", "×"],
  ["â€“", "–"],
  ["â€”", "—"],
  ["â€™", "’"],
];

export function fixText(value: string): string {
  let out = value;
  for (const [bad, good] of REPAIRS) out = out.split(bad).join(good);
  return out;
}
