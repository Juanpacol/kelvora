Block 8: AI evaluation

Delivers

A hard set of invoices and a report that says how often the model reads each field correctly, how long it takes and how many tokens it uses. Every later change to the model or the prompt is measured with it.

Depends on

The reader from block 5. It is the first block of the second phase.

Steps

Step 1: Make the hard set

Turn each invoice in fixtures into a scan, a phone photo and a low quality copy, with scripts/make-eval-set.py. The files are generated on each computer and are not committed. The expected values are those of the original.

Step 2: Measure the reader

An ignored test reads the originals and the hard set and prints the results. It calls the real API, so it costs money and does not run in CI.

Step 3: Write the report

Commit docs/evals.md with the date, the model, the prompt version and the results. List each wrong field.

Step 4: Add harder layouts

Add invoices with two pages, several totals, credit terms and other date styles, until the report shows where the reader fails.

Done when

A person can run two commands and compare the result with the last report.
