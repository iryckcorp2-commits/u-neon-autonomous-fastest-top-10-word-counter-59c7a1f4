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

The program lists `/input`, reads the single `.in` file there as a Buffer,
and scans the bytes directly with no regex. It counts words in a Map,
then keeps only the best 10 with a selection pass instead of sorting all
distinct words, which stays fast even at 250,000 distinct words. Output
goes to `/output/<id>.out`, where `<id>` is the input file name without
its `.in` suffix. The program uses only Node built-ins and no network,
and two runs write identical bytes.

## Run it

```sh
node main.ts
```

It reads `/input/<id>.in` and writes `/output/<id>.out`. For local
testing, set `WC_INPUT_DIR` and `WC_OUTPUT_DIR` to override those paths.
