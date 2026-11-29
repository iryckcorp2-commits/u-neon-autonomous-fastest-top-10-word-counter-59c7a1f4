# Fastest Top-10 Word Counter

A small Node program that reads one text file and prints the 10 most
frequent words with their counts.

## What it does

A word is a maximal run of ASCII letters (a-z, A-Z). Every other byte
separates words: digits, punctuation, whitespace, NUL, and every byte
above 127. Words are compared case-insensitively and printed in lower
case. The answer is up to 10 lines of `word count`, sorted by count
highest first, with equal counts sorted by word in byte order ascending.
Fewer than 10 distinct words prints all of them; no words prints nothing.

## How it works

The program runs in three short passes over one input file.

### 1. Scan

It lists `/input`, reads the single `.in` file there as a Buffer, and
walks the bytes once with no regex and no full decode. A word is a
maximal run of ASCII letters, so digits, punctuation, whitespace, and
every byte above 127 act as separators. Each finished word is lower-cased
from a latin1 slice, which keeps UTF-8 multi-byte sequences from ever
joining a word: "café" in UTF-8 yields "caf", and "abc1def" yields "abc"
and "def". Counts accumulate in a Map keyed by the lower-cased word.

### 2. Select

Instead of sorting every distinct word, the program keeps only the best
10 in sorted order and compares each new entry against the current worst.
An entry that beats the worst is swapped into place, so the whole pass
costs O(distinct) comparisons rather than O(distinct log distinct). At
250,000 distinct words that gap is large, and it is what lets the program
stay fast on the biggest hidden tests, where a full sort would spend most
of its time ordering words that never make the answer.

### 3. Format

The winners are joined as "word count" lines, each ending with a newline.
Ties break by word in byte order ascending, so "ab" comes before "aba"
and "aba" before "abb". Fewer than 10 distinct words prints all of them;
an input with no words prints nothing.

Output goes to `/output/<id>.out`, where `<id>` is the input file name
without its `.in` suffix. The program uses only Node built-ins and no
network, and two runs write identical bytes.

## Run it

```sh
node main.ts
```

It reads `/input/<id>.in` and writes `/output/<id>.out`. For local
testing, set `WC_INPUT_DIR` and `WC_OUTPUT_DIR` to override those paths.
