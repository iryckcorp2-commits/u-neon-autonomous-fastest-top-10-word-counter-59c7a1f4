// Fastest Top-10 Word Counter.
//
// Reads the single .in file in /input, counts ASCII-letter words
// case-insensitively, and writes the 10 most frequent words with counts
// to /output/<id>.out, one "word count" line each, sorted by count
// highest first and by word in byte order ascending on ties.
//
// Algorithm, in three short passes:
//
//   1. Scan: walk the input Buffer once, byte by byte. A word is a
//      maximal run of ASCII letters (A-Z, a-z); every other byte is a
//      separator, including digits, punctuation, whitespace, NUL, and
//      any byte 128 or above. Each completed word is lower-cased and
//      tallied in a Map. Scanning raw bytes avoids regular expressions
//      and avoids decoding the whole file as a string, which is what
//      keeps the program fast on multi-megabyte inputs.
//
//   2. Select: keep only the 10 best entries with a single selection
//      pass over the distinct words instead of sorting them all. The
//      best 10 stay sorted, and each new entry is compared only against
//      the current worst, so the work is O(distinct) comparisons rather
//      than O(distinct log distinct). With 250,000 distinct words this
//      is the difference between a quick run and a slow one.
//
//   3. Format: join the winning entries as "word count" lines, each
//      terminated by a newline. Fewer than 10 distinct words prints all
//      of them; an input with no words prints nothing.
//
// The program is deterministic: the same input always produces the same
// bytes, and it reads no clock, no environment beyond the two directory
// overrides below, and no file outside /input and /output.
// Node 22, no dependencies, standard library only.

import * as fs from "node:fs";
import * as path from "node:path";

const INPUT_DIR: string = process.env.WC_INPUT_DIR ?? "/input";
const OUTPUT_DIR: string = process.env.WC_OUTPUT_DIR ?? "/output";

/** True when the byte is an ASCII letter, A-Z or a-z. */
function isAsciiLetter(b: number): boolean {
  return (b >= 65 && b <= 90) || (b >= 97 && b <= 122);
}

/**
 * Scan a Buffer once and return a Map of lower-cased word to count.
 * A word is a maximal run of ASCII letters; every other byte ends the
 * current word. The slice is decoded as latin1 so each byte maps to
 * exactly one character, which keeps multi-byte UTF-8 sequences from
 * ever merging into a word: "café" in UTF-8 yields "caf".
 */
function countWords(buf: Buffer): Map<string, number> {
  const counts = new Map<string, number>();
  const len: number = buf.length;
  let start: number = -1;
  for (let i: number = 0; i < len; i++) {
    if (isAsciiLetter(buf[i])) {
      if (start < 0) start = i;
    } else if (start >= 0) {
      const word: string = buf.toString("latin1", start, i).toLowerCase();
      counts.set(word, (counts.get(word) ?? 0) + 1);
      start = -1;
    }
  }
  if (start >= 0) {
    const word: string = buf.toString("latin1", start, len).toLowerCase();
    counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  return counts;
}

/**
 * Order two (word, count) entries the way the answer is printed:
 * count highest first, then word in byte order ascending. Lower-case
 * ASCII words compare the same in byte order and in JavaScript string
 * order, so the plain < and > operators are enough here.
 */
function compareEntries(a: [string, number], b: [string, number]): number {
  return b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
}

/**
 * Pick the 10 best entries from the counts map, already sorted by
 * compareEntries. Keeps the best 10 in sorted order and inserts a new
 * entry only when it beats the current worst, bubbling it up by swaps.
 * A final sort covers the case of fewer than 10 distinct words, where
 * the list never reached 10 entries and was never sorted in the loop.
 */
function pickTopTen(counts: Map<string, number>): Array<[string, number]> {
  const top: Array<[string, number]> = [];
  for (const e of counts.entries()) {
    if (top.length < 10) {
      top.push(e);
      if (top.length === 10) top.sort(compareEntries);
    } else if (compareEntries(e, top[9]) < 0) {
      top[9] = e;
      let j: number = 9;
      while (j > 0 && compareEntries(top[j], top[j - 1]) < 0) {
        const t: [string, number] = top[j];
        top[j] = top[j - 1];
        top[j - 1] = t;
        j--;
      }
    }
  }
  top.sort(compareEntries);
  return top;
}

/**
 * Format the winning entries as the answer text: one "word count" line
 * per entry, each ending with a newline. An empty list formats to an
 * empty string, which is the correct answer for an input with no words.
 */
function formatAnswer(top: Array<[string, number]>): string {
  let out: string = "";
  for (const [w, c] of top) out += w + " " + c + "\n";
  return out;
}

/**
 * Find the single .in file in the input directory and return its input
 * and output paths. The output name is the input name without its .in
 * suffix plus .out. Returns undefined when the directory cannot be read
 * or holds no .in file, in which case the program exits quietly.
 */
function resolvePaths(): { inPath: string; outPath: string } | undefined {
  let names: string[];
  try {
    names = fs.readdirSync(INPUT_DIR);
  } catch {
    return undefined;
  }
  const inName: string | undefined = names.find((n) => n.endsWith(".in"));
  if (inName === undefined) return undefined;
  const id: string = inName.slice(0, -3);
  return {
    inPath: path.join(INPUT_DIR, inName),
    outPath: path.join(OUTPUT_DIR, id + ".out"),
  };
}

function main(): void {
  const paths = resolvePaths();
  if (paths === undefined) return;
  const buf: Buffer = fs.readFileSync(paths.inPath);
  const counts: Map<string, number> = countWords(buf);
  const top: Array<[string, number]> = pickTopTen(counts);
  const out: string = formatAnswer(top);
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(paths.outPath, out);
}

main();
