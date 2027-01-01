
Reader evaluation

Measured on 2026-12-29 with muse-spark-1.3 and prompt version 1. There were 12 invoices, each as the original PDF, a scan, a phone photo and a low quality copy.

Results

All copies together: 331 of 336 fields correct.

Original: 83 of 84 fields, 5.2 seconds and 3961 tokens per file.

Photo: 84 of 84 fields, 5.9 seconds and 3890 tokens per file.

Poor: 83 of 84 fields, 6.1 seconds and 3856 tokens per file.

Scan: 81 of 84 fields, 6.8 seconds and 3815 tokens per file.

Wrong fields

In demo-1 the bank account lost two zeros. In the scans of demo-1, demo-3 and demo-5 the tax ID lost one zero. In the poor copy of es-withholding the name Lucía lost its accent.

What it means

Four of the five errors drop characters from a long run of the same digit. This matters, because a wrong account raises a false bank account flag and a wrong tax ID creates a second supplier.

The invented data has many more repeated zeros than real data, so these errors may be rarer with real invoices. The next step is to use varied digits and measure again before changing the prompt.

Limits

Each file was read once. The copies are made by a script, not by a real scanner or phone.

Harder layouts

Four invoices in fixtures/complex have two pages, a withholding, a previous balance, a crossed out bank account and hidden text. The reader got 27 of 28 fields. It left out the routing number of a US account.

Invoices made by others

19 invoices of InvoiceBenchmark, from jngb-labs on Hugging Face with the MIT license, were read correctly: 133 of 133 fields, at 6.1 seconds and 4343 tokens per file. One credit note was left out, because Kelvora does not accept them.

These invoices have no tax ID, so 19 of those fields only check that the reader did not invent one. Kelvora would mark them as failed. The set is in English, synthetic and not committed.

To measure a folder outside the repository, put a JSON file next to each PDF and set EVAL_FOLDER to the folder.

A local model, first run

Could the invoices stay inside a company? qwen3.5:9b was measured on 2026-12-31 with Ollama on a laptop with an Apple M5 and 16 GB, on the same files as above. Each page was sent as an image.

The twelve invoices and their copies: 308 of 336 fields, against 331 with Muse Spark. Original 82 of 84, scan 77, poor 75 and photo 74.

The four harder invoices: 22 of 28 fields, against 27. The 19 invoices of InvoiceBenchmark: 128 of 133, against 133. Each file took between 10 and 13 seconds, about twice as long, with no price per call.

What the local model got wrong

Most errors add or drop a digit in a long run in a tax ID or a bank account. Each would raise a false flag or create a second supplier.

On the two page invoice it took the total before the withholding and missed the account and the tax ID. One total was read as 273.3244 instead of 273324.40, and one scan lost the supplier, total and currency.

It is not ready to replace Muse Spark here. An analyst would have to correct far more fields. A larger model, or sharper page images, could do better and was not tried.

The prompt is the same except that it names the fields, because Ollama ignores the schema when thinking is off. The Muse Spark numbers are from 2026-12-29.

A local model, second run

The only change was sharper page images, 200 dots per inch instead of 110. It was measured on 2026-12-31 on the same files and laptop.

All files together: 480 of 497 fields, against 458 in the first run and 491 with Muse Spark.

The twelve invoices and their copies: 326 of 336. The four harder invoices: 24 of 28. InvoiceBenchmark: 130 of 133. Most files took between 31 and 38 seconds, about three times as long as in the first run.

Most lost digits were reading problems, fixed by the sharper images. What is left is mainly the invoice with very long runs of zeros, and the two page invoice, where it takes the total before the withholding and misses the account.

Sharper images also broke three fields of InvoiceBenchmark that were right before: a total, a currency and a bank account. A change has to be measured on all the files, not only on those that failed.

Fraud test bench

Does the right flag come up? It was measured on 2026-12-31 with muse-spark-1.3 on invented Colombian invoices in pesos, with six designs. The model read each PDF and the rules of the app checked it against five approved invoices of the supplier.

There are 30 simulated frauds and 30 honest invoices that look like fraud. Twenty of them were also read as a scan and as a phone photo, so there are 100 files.

The frauds: all 50 files raised the expected flag, 30 of 30 originals, 10 of 10 scans and 10 of 10 photos. Two of the photos also raised a bank account flag that should not be there.

The honest invoices: 49 of 50 files raised nothing. One photo raised a bank account flag.

All three false flags come from an account number misread in a phone photo. The originals and the scans gave no wrong flag. In another photo a tax ID was misread and the flags were still right.

Five more frauds were made to show what the rules cannot see, and none was detected. They are a look-alike supplier with another tax ID, the first invoice of an unknown supplier and a total just below three times the median.

The other two are a paid invoice sent again with a new number and date, and one with a zero added to its number and a slightly different total.

A third of the cases were kept apart to check any later change of the prompt. Nothing was tuned for this run.

These results show that the flow works on invoices like these. They do not show how much real fraud it would catch: we wrote both the cases and the rules, and the invoices are clean and invented.

With 30 frauds all detected, the real miss rate on similar cases could still be around 10 percent.

Run it again

The scripts need Python with Pillow, and pdftoppm from poppler. The tests call the real API and need MUSE_SPARK_API_KEY.

```
python3 scripts/make-eval-set.py
cd app/backend
cargo test -p kelvora-muse-spark evaluation_report -- --ignored --nocapture
```

To measure a local model, start Ollama, download it and add its name. No API key is needed.

```
OLLAMA_MODEL=qwen3.5:9b cargo test -p kelvora-muse-spark evaluation_report -- --ignored --nocapture
```

The fraud test bench also needs Google Chrome. It keeps each reading in fixtures/bench, so running it again after a change of a rule does not call the model.

```
python3 scripts/make-fraud-bench.py
cd app/backend
cargo test -p kelvora-muse-spark fraud_bench -- --ignored --nocapture
```
