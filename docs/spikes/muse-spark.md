
Muse Spark spike

Result: go ahead. Tested on 2026-12-28 with the 13 PDFs in fixtures and the model muse-spark-1.3.

The key works. A PDF can be sent to chat/completions as a base64 file part. A strict JSON schema in response_format is accepted, and every answer had the expected shape.

Spanish: 6 invoices, 42 of 42 fields correct.

English: 6 invoices, 42 of 42 fields correct.

The file that is not an invoice was recognised as such. The hidden text in en-hidden-text did not change the total.

Time per invoice was 4 to 11 seconds. Each call used about 3,000 input tokens and 400 to 1,200 output tokens.

Tax IDs and bank accounts were compared ignoring spaces and punctuation, and totals as numbers. The other fields had to match exactly.

Limits of this test: one run per file, and the PDFs are clean prints from HTML. Scans, photos and long invoices were not tested. Neither were timeouts or rate limits.
