import { App } from "aws-cdk-lib";
import { Code } from "aws-cdk-lib/aws-lambda";
import { KelvoraStack } from "./kelvora-stack.ts";
import { GithubStack } from "./github-stack.ts";

const app = new App();
const env = { account: process.env.CDK_DEFAULT_ACCOUNT, region: "us-east-1" };

// npm run build creates these files.
const apiCode = Code.fromAsset("../app/backend/target/lambda/kelvora-api/bootstrap.zip");
const workerCode = Code.fromAsset("../app/backend/target/lambda/kelvora-worker/bootstrap.zip");

new KelvoraStack(app, "Kelvora", { env, description: "Kelvora demo", apiCode, workerCode });
new GithubStack(app, "KelvoraGithub", { env, description: "GitHub Actions access for Kelvora" });
