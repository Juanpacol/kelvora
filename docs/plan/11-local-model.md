Block 11: Compare with a local model

Delivers

A second reader that uses Ollama on a laptop, to answer whether invoices can stay inside a company.

Depends on

Block 8.

Steps

Step 1: Add OllamaReader behind the InvoiceReader port. It turns each page into an image, because local vision models do not read PDF files.

Step 2: Run the evaluation with one or two vision models and add the results to docs/evals.md, with the hardware used.

This reader is only for the evaluation. It is not deployed.

Done when

The report compares accuracy, time and cost of the local models with Muse Spark.
