Kelvora

Kelvora helps a company check supplier invoices before paying them. It reads each invoice, warns about possible fraud and leaves the decision to a person.

It looks for three things: duplicate invoices, a change of bank account and unusual amounts. It is a demo in Spanish and English, and all its data is invented.

The case study says what problem it solves, what was measured and what it cannot do yet.

https://github.com/Juanpacol/kelvora/blob/main/docs/case-study.md

The architecture page has a diagram of AWS and the layers of the code.

https://github.com/Juanpacol/kelvora/blob/main/docs/architecture.md

Two screenshots with sample data show the list of invoices and a change of bank account marked on the PDF.

https://github.com/Juanpacol/kelvora/blob/main/docs/screenshots/invoice-list.png

https://github.com/Juanpacol/kelvora/blob/main/docs/screenshots/bank-account-change.png

Status

The project is in progress. This section says what works today.

The API runs on a laptop with sample invoices. It can list invoices, show one, create an upload, correct a misread field and record the decision of an analyst. Every correction and decision keeps who made it and when.

The worker in AWS processes each uploaded invoice. It reads it with Muse Spark, checks the data, runs the three fraud rules and saves the result. It needs the Muse Spark key, which a person saves in SSM as /kelvora/muse-spark-key.

The first flags you see are part of the sample data. When you correct an invoice, the real rules run.

In AWS there is private storage for the PDFs, a queue, a database, a login with Cognito, the API and the web app on Amplify. Each merge to main that changes the app or the infrastructure deploys it. Two alarms can send an email when an invoice fails or the API has server errors.

The code that saves invoices in that database and PDFs in that storage is written and tested on real AWS services. So is the command that creates the tables. The API in AWS checks the login and uses both. Each deploy also updates the tables.

The web app shows the list of sample invoices in Spanish or English, with their status and flags. It starts with the flagged invoices that wait for a decision and says why each was flagged. Tabs with their counts show each status, and the list refreshes by itself while an invoice is being read.

It is light, and a button changes it to dark.

Above the list is the total amount of the flagged invoices. Each flag shows side by side the two values that raised it.

A flag also says what to do, and the invoice keeps a history on screen. To approve a new bank account, the web app asks how it was confirmed and saves it in the note. The API does not require it.

From an invoice you can go to the next flagged one. Open an invoice to see its data, its PDF and the reason of each flag, correct a misread field, and approve or reject it.

Three of the sample invoices come with their PDF. On a flagged invoice, the value that caused the flag is marked on the PDF, if the PDF has text.

You can also upload a PDF of your own and see it before you send it. With the sample data, nothing leaves the browser and the data it shows is invented.

Anyone can try the demo from the login page, without an account. It uses the sample data in the browser, so it calls neither AWS nor the model, and it has no upload.

A page open to anyone says what Kelvora solves, how it was built, what was measured and what went wrong.

The web app can also use the API in AWS, with the Cognito login. The full flow was checked there on 2026-12-29, from the upload to the flags, with a correction. The model read each of the eight sample invoices in less than 7 seconds.

Run the API

Install Rust with rustup. The right version downloads by itself. You do not need an AWS account.

```
cd app/backend
KELVORA_FAKES=1 cargo run -p kelvora-api --bin kelvora-api
```

In another terminal, list the invoices, then approve one that has a flag. The second command needs jq, and sends the data you saw along with the decision. The data goes back to the start when you stop the API.

```
curl http://localhost:3000/invoices
INVOICE=http://localhost:3000/invoices/00000000-0000-0000-0000-000000000002
curl -s $INVOICE | jq '{outcome: "approved", seen: .data}' | curl $INVOICE/decision -H "content-type: application/json" -d @-
```

Run the web app

Install Node 24 or newer. The app uses its own sample invoices, so it needs neither the API nor AWS. Open http://localhost:5173 in the browser.

```
cd app/web
npm ci
npm run dev
```

To use the API in AWS, log in with the AWS CLI and write its addresses to a file that git ignores. You need jq and a Cognito user. Without the key in SSM, an uploaded invoice stays as Reading.

```
cd app/web
aws cloudformation describe-stacks --region us-east-1 --stack-name Kelvora | jq -r '
  .Stacks[0].Outputs | map({(.OutputKey): .OutputValue}) | add |
  "VITE_API_URL=\(.ApiUrl)",
  "VITE_COGNITO_AUTHORITY=\(.LoginAuthority)",
  "VITE_COGNITO_CLIENT_ID=\(.WebClientId)",
  "VITE_COGNITO_DOMAIN=\(.LoginDomain)"' > .env.aws
npm run dev -- --mode aws
```

Run both together

This starts the API with sample invoices and the web app that uses it. Ctrl+C stops both. An upload fails here, because there is no real storage.

```
scripts/dev.sh
```

Run the tests

The web and infrastructure tests need Node 24 or newer. None of these commands touch AWS.

```
cd app/backend
cargo test --workspace
cd ../web
npm ci
npm test
cd ../../infra
npm ci
npm test
```

How it is built

The backend is written in Rust and the infrastructure in TypeScript with AWS CDK. The web app uses React.

The business rules do not know about AWS, the database or the model. That is why the API can run today with everything in memory.

Read more

docs/architecture.md shows how it is built. CLAUDE.md has the rules of the project.

docs/decisions.md explains the main choices and what we gave up. docs/plan/README.md has the work plan. docs/aws-teardown.md explains how to delete everything from AWS. app/backend/contracts/openapi.json describes the API.
