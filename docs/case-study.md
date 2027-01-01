Kelvora case study

Kelvora is a demo that reads supplier invoices and warns an analyst before a payment. All its data is invented. It has not been used by a company.

The problem

Someone who pays supplier invoices has to notice that one was already sent, that the bank account is not the usual one, or that the amount is far from normal. Each of these can end in money sent twice or to the wrong account.

Checking by hand means comparing each new invoice with older ones. This description is our assumption. We have not yet asked a person who pays invoices how they check them today.

The solution

The analyst uploads a PDF. A model reads the supplier, tax ID, number, date, total, currency and bank account. Code then applies three rules and raises a flag when one matches.

A duplicate is an invoice number the supplier already sent, or the same amount and date under another number. A bank account change is an account that differs from the last approved one.

An unusual amount is a total more than three times the median approved amount of the supplier in that currency. It needs five approved invoices.

The analyst sees the PDF next to the data, and each flag shows the two values that raised it. They can correct a misread field, then approve or reject. The value the model read is kept.

Choices that limit the risk

The model only reads. It never decides whether something is fraud, so text hidden in an invoice cannot change a rule. It can still try to change what the model reads, which is why the analyst has the PDF in view.

No invoice is approved or rejected without a person. docs/decisions.md explains the other choices.

Results of the reader

These numbers were measured on 2026-12-29 with muse-spark-1.3. docs/evals.md has the detail.

Twelve invoices, each as the original, a scan, a photo and a poor copy, gave 331 of 336 fields correct. Four of the five errors dropped a repeated digit from a tax ID or a bank account.

Four harder invoices gave 27 of 28 fields. The reader left out the routing number of a US account. It was not misled by hidden text that asked for another total.

19 invoices made by others, from InvoiceBenchmark, gave 133 of 133 fields. They have no tax ID, so Kelvora would mark them as failed.

A local model got 480 of 497 fields on all these files, against 491 with Muse Spark, and most files took more than 30 seconds. It ran on a laptop, so nothing left the machine.

A test bench then checked the flags on invented Colombian invoices. The 30 simulated frauds raised their flags, also as scans and photos. Phone photos caused three false flags, and five frauds outside the three rules went unseen.

The check in AWS

The full flow ran on the deployed app. The three rules raised their flags, a file that is not an invoice was marked as failed, and a correction ran the rules again.

The model took less than 7 seconds for each of the first eight invoices. A two page invoice with a withholding showed the amount to pay, and a scanned copy of an approved invoice was flagged as a duplicate.

Limits

The invoices are invented and most are clean PDF files. The scans and photos are made by a script. Accuracy with real invoices is unknown.

Each PDF is sent to Muse Spark, a service of Meta. A company that cannot send its invoices outside would need another reader.

There are no roles, one user can approve alone, and nothing checks a new bank account with the supplier. Credit notes are not supported.

This is not ready for real payments. The database access and the single environment are choices for a demo.

What comes next

Talk to a person who pays invoices and correct the problem described above. Then measure with varied digits and real layouts, and try a larger local model.
