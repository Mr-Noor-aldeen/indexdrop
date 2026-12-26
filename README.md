# Drop the index column an export leaves behind

> Part of a set of small tools for spreadsheet files: https://mr-noor-aldeen.github.io/csv-tools/

A file arrives with `Unnamed: 0` as its first column and numbers down the side. Someone imports it and the database gains a column of counting numbers that means nothing, and it quietly becomes the first field.

https://mr-noor-aldeen.github.io/indexdrop/

## What it does

- Finds a column whose header reads `Unnamed: 0`, `Unnamed: 3`, `Index`, `level_0`, `__index__`, `row id`, `No.` or `#`, and ticks it for you.
- Offers a column that only counts up from 0 or 1, and leaves it unticked, because that is what an index looks like but it is also what a small id looks like.
- Leaves a real id that starts at 7 alone, and a year column alone, and a quantity column with gaps alone.
- Lets you tick any column yourself, so a misnamed index still goes.
- Reports which columns went and how many stayed, and refuses to drop every column.

## What it does not do

It does not read the meaning of a column. It cannot tell a customer number from an index; it shows what it found and why, and you decide. Nothing is dropped without a tick.

## Runs offline

One page, two scripts, no dependencies, no network calls. Open `index.html` from disk and it works.

## Checks

```
node test.js
```

Twenty-three checks: `Unnamed: 0`, an `Index` header, `level_0`, `Unnamed: 3`, a headerless column counting from 0 offered but not ticked, an id starting at 7 left alone, a year column left alone, a quantity column with gaps left alone, a text column never an index, case-insensitive header matching, a dropped column gone from every row, the dropped column named, two columns at once, row widths kept, dropping nothing changing nothing, dropping every column refused, an empty file refused, the input not modified, a quoted comma round trip, a semicolon file, and a one-row file.
