import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { App } from "aws-cdk-lib";
import { Match, Template } from "aws-cdk-lib/assertions";
import { Code } from "aws-cdk-lib/aws-lambda";
import { KelvoraStack, webHeaders } from "./kelvora-stack.ts";

// An empty folder in place of the real code, so the tests need no build.
const apiCode = Code.fromAsset(mkdtempSync(join(tmpdir(), "kelvora-")));
const webUrl = (end = "") => ({
  "Fn::Join": [
    "",
    [
      "https://",
      { "Fn::GetAtt": ["WebBranch", "BranchName"] },
      ".",
      { "Fn::GetAtt": ["WebApp", "DefaultDomain"] },
      ...(end ? [end] : []),
    ],
  ],
});
const template = Template.fromStack(new KelvoraStack(new App(), "Kelvora", { apiCode, workerCode: apiCode }));

test("the invoice bucket is private", () => {
  template.hasResourceProperties("AWS::S3::Bucket", {
    PublicAccessBlockConfiguration: {
      BlockPublicAcls: true,
      BlockPublicPolicy: true,
      IgnorePublicAcls: true,
      RestrictPublicBuckets: true,
    },
  });
});

test("browsers can only upload and read PDFs from the web app", () => {
  template.hasResourceProperties("AWS::S3::Bucket", {
    CorsConfiguration: {
      CorsRules: [{ AllowedMethods: ["PUT", "GET"], AllowedOrigins: ["http://localhost:5173", webUrl()] }],
    },
  });
});

test("only files under invoices/ reach the queue", () => {
  template.hasResourceProperties("Custom::S3BucketNotifications", {
    NotificationConfiguration: {
      QueueConfigurations: [
        {
          Events: ["s3:ObjectCreated:*"],
          Filter: { Key: { FilterRules: [{ Name: "prefix", Value: "invoices/" }] } },
        },
      ],
    },
  });
});

test("a message moves to the failed queue after three attempts", () => {
  template.hasResourceProperties("AWS::SQS::Queue", {
    VisibilityTimeout: 18 * 60,
    RedrivePolicy: {
      deadLetterTargetArn: { "Fn::GetAtt": [Match.stringLikeRegexp("^FailedInvoices"), "Arn"] },
      maxReceiveCount: 3,
    },
  });
});

test("the database cannot be deleted by mistake", () => {
  template.hasResourceProperties("AWS::DSQL::Cluster", { DeletionProtectionEnabled: true });
});

test("the database address is a stack output", () => {
  template.hasOutput("DatabaseEndpoint", {
    Value: { "Fn::GetAtt": [Match.stringLikeRegexp("^Database"), "Endpoint"] },
  });
});

test("only an administrator creates users", () => {
  template.hasResourceProperties("AWS::Cognito::UserPool", {
    AdminCreateUserConfig: { AllowAdminCreateUserOnly: true },
    AccountRecoverySetting: { RecoveryMechanisms: [{ Name: "admin_only", Priority: 1 }] },
  });
});

test("the login keeps the users if the stack is deleted", () => {
  template.hasResource("AWS::Cognito::UserPool", { DeletionPolicy: "Retain" });
});

test("the web client has no secret and uses only the code flow", () => {
  template.hasResourceProperties("AWS::Cognito::UserPoolClient", {
    GenerateSecret: false,
    AllowedOAuthFlows: ["code"],
    AllowedOAuthScopes: ["openid"],
    CallbackURLs: ["http://localhost:5173/", webUrl("/")],
    LogoutURLs: ["http://localhost:5173/", webUrl("/")],
  });
});

test("the login page has a style", () => {
  template.hasResourceProperties("AWS::Cognito::UserPoolDomain", { ManagedLoginVersion: 2 });
  template.hasResourceProperties("AWS::Cognito::ManagedLoginBranding", { UseCognitoProvidedValues: true });
});

test("every API route needs a login", () => {
  template.resourceCountIs("AWS::ApiGatewayV2::Route", 2);
  template.allResourcesProperties("AWS::ApiGatewayV2::Route", {
    AuthorizationType: "JWT",
    AuthorizerId: Match.anyValue(),
  });
});

test("only the web app can call the API from a browser", () => {
  template.hasResourceProperties("AWS::ApiGatewayV2::Api", {
    CorsConfiguration: { AllowOrigins: ["http://localhost:5173", webUrl()] },
  });
});

test("the web app runs only its own code", () => {
  const headers = webHeaders("us-east-1");
  assert.match(headers, /default-src 'self';/);
  assert.match(headers, /frame-ancestors 'self';?/);
  assert.doesNotMatch(headers, /unsafe|script-src/);
});

test("the web app has no connection to GitHub", () => {
  template.hasResourceProperties("AWS::Amplify::App", {
    Platform: "WEB",
    Repository: Match.absent(),
    AccessToken: Match.absent(),
  });
});

test("the API accepts 2 requests per second with bursts of 10", () => {
  template.hasResourceProperties("AWS::ApiGatewayV2::Stage", {
    DefaultRouteSettings: { ThrottlingRateLimit: 2, ThrottlingBurstLimit: 10 },
  });
});

test("the API can only use the invoice files and the database", () => {
  template.hasResourceProperties("AWS::IAM::Policy", {
    PolicyName: Match.stringLikeRegexp("^ApiServiceRole"),
    PolicyDocument: {
      Statement: [
        {
          Action: ["s3:GetObject", "s3:PutObject"],
          Effect: "Allow",
          Resource: {
            "Fn::Join": ["", [{ "Fn::GetAtt": [Match.stringLikeRegexp("^Invoices"), "Arn"] }, "/invoices/*"]],
          },
        },
        {
          Action: "dsql:DbConnectAdmin",
          Effect: "Allow",
          Resource: { "Fn::GetAtt": ["Database", "ResourceArn"] },
        },
      ],
    },
  });
});

test("the worker takes one invoice at a time, at most two together", () => {
  template.hasResourceProperties("AWS::Lambda::EventSourceMapping", {
    BatchSize: 1,
    ScalingConfig: { MaximumConcurrency: 2 },
  });
  template.hasResourceProperties("AWS::Lambda::Function", {
    Timeout: 180,
    Environment: { Variables: Match.objectLike({ MUSE_SPARK_KEY_PARAM: "/kelvora/muse-spark-key" }) },
  });
});

test("the worker can read invoices, the key and the database, and write no file", () => {
  const policies = template.findResources("AWS::IAM::Policy", {
    Properties: { PolicyName: Match.stringLikeRegexp("^WorkerServiceRole") },
  });
  const [policy] = Object.values(policies);
  const actions = policy.Properties.PolicyDocument.Statement.flatMap((s: { Action: string | string[] }) => s.Action);
  assert.deepEqual(
    actions.filter((action: string) => !action.startsWith("sqs:")).sort(),
    ["dsql:DbConnectAdmin", "s3:GetObject", "s3:ListBucket", "ssm:GetParameter"],
  );
});

test("an alarm tells by email that an invoice failed or the API has errors", () => {
  template.resourceCountIs("AWS::CloudWatch::Alarm", 2);
  for (const metric of [
    { Namespace: "AWS/SQS", MetricName: "ApproximateNumberOfMessagesVisible" },
    { Namespace: "AWS/ApiGateway", MetricName: "5xx" },
  ]) {
    template.hasResourceProperties("AWS::CloudWatch::Alarm", {
      ...metric,
      Threshold: 1,
      ComparisonOperator: "GreaterThanOrEqualToThreshold",
      TreatMissingData: "notBreaching",
      AlarmActions: [{ Ref: Match.stringLikeRegexp("^Alarms") }],
    });
  }
});

test("no email address is in the code", () => {
  template.resourceCountIs("AWS::SNS::Subscription", 0);
});
