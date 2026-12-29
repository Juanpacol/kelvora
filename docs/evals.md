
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

Run it again

The script needs Python with Pillow, and pdftoppm from poppler. The last command calls the real API and needs MUSE_SPARK_API_KEY.

```
python3 scripts/make-eval-set.py
cd app/backend
cargo test -p kelvora-muse-spark evaluation_report -- --ignored --nocapture
```
