// Fastest Top-10 Word Counter.
// Reads the single .in file in /input, counts ASCII-letter words
// case-insensitively, and writes the 10 most frequent words with counts
// to /output/<id>.out, one "word count" line each, sorted by count
// highest first and by word in byte order ascending on ties.
// Node 22, no dependencies, standard library only.

import * as fs from "node:fs";
import * as path from "node:path";

const INPUT_DIR: string = process.env.WC_INPUT_DIR ?? "/input";
const OUTPUT_DIR: string = process.env.WC_OUTPUT_DIR ?? "/output";

function main(): void {
  let names: string[];
  try {
    names = fs.readdirSync(INPUT_DIR);
  } catch {
    return;
  }
  const inName: string | undefined = names.find((n) => n.endsWith(".in"));
  if (inName === undefined) return;
  const inPath: string = path.join(INPUT_DIR, inName);
  const id: string = inName.slice(0, -3);
  const outPath: string = path.join(OUTPUT_DIR, id + ".out");

  const buf: Buffer = fs.readFileSync(inPath);
  const counts = new Map<string, number>();
  const len: number = buf.length;
  let start: number = -1;
  for (let i: number = 0; i < len; i++) {
    const b: number = buf[i];
    const isLetter: boolean =
      (b >= 65 && b <= 90) || (b >= 97 && b <= 122);
    if (isLetter) {
      if (start < 0) start = i;
    } else if (start >= 0) {
      const word: string = buf
        .toString("latin1", start, i)
        .toLowerCase();
      counts.set(word, (counts.get(word) ?? 0) + 1);
      start = -1;
    }
  }
  if (start >= 0) {
    const word: string = buf.toString("latin1", start, len).toLowerCase();
    counts.set(word, (counts.get(word) ?? 0) + 1);
  }

  // Top-10 selection instead of a full sort: keep the best 10 entries in
  // sorted order and only compare each new entry against the current
  // worst. This is O(distinct) comparisons instead of O(distinct log
  // distinct) and much faster when distinct words number in the 100ks.
  // The final sort covers the case of fewer than 10 distinct words,
  // where the array never reached 10 and was never sorted in the loop.
  const cmp = (a: [string, number], b: [string, number]): number =>
    b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
  const top: Array<[string, number]> = [];
  for (const e of counts.entries()) {
    if (top.length < 10) {
      top.push(e);
      if (top.length === 10) top.sort(cmp);
    } else if (cmp(e, top[9]) < 0) {
      top[9] = e;
      let j: number = 9;
      while (j > 0 && cmp(top[j], top[j - 1]) < 0) {
        const t: [string, number] = top[j];
        top[j] = top[j - 1];
        top[j - 1] = t;
        j--;
      }
    }
  }
  top.sort(cmp);
  let out: string = "";
  for (const [w, c] of top) out += w + " " + c + "\n";

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(outPath, out);
}

main();
