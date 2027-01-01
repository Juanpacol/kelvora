Architecture

This page shows how Kelvora is built and how one invoice moves through it. docs/decisions.md explains why each choice was made.

Diagram

https://github.com/Juanpacol/kelvora/blob/main/docs/architecture.svg

One invoice, step by step

The analyst logs in with Cognito and chooses a PDF. The API creates the invoice as pending and returns a signed link. The browser sends the file straight to S3, so the PDF never goes through the API.

S3 puts a message in an SQS queue and a Lambda worker takes it. The worker asks Muse Spark to read the PDF, checks the data, runs the three fraud rules and saves the result in Aurora DSQL.

If the worker fails three times, the message moves to a second queue and an alarm sends an email.

The web app asks the API for the invoice and shows the PDF beside the data. The analyst can correct a field, and then approves or rejects. Each correction and decision keeps who made it and when.

Layers of the code

The backend uses a hexagonal architecture. Dependencies point inward, so the business rules do not know about AWS, SQL or the model.

```
app/backend/
  domain/          fraud rules and money, with no AWS, SQL or HTTP
  application/     use cases and what they need from outside
  infrastructure/  DSQL, S3, Muse Spark, Ollama and in-memory fakes
  contracts/       the data the API sends and receives
  entrypoints/     the API and the worker
  migrations/      the database tables
app/web/           React with TypeScript
infra/             AWS CDK
```

CI checks that the domain stays free of AWS, SQL and HTTP.

How it was built

The backend came first against in-memory fakes, then the real database, storage and model behind the same interfaces. The web app could be used before AWS existed.

Each change goes through a branch and a pull request. GitHub Actions runs the tests, shows what would change in AWS and, after the merge, deploys.

The reader was measured before trusting it. docs/evals.md has the numbers, including a comparison with a local model.

What is not here

There is one environment, no roles and no second approval. The functions use the administrator role of the database, and the invoice files have no old versions. A real company would need these first.
