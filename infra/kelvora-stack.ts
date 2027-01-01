import { CfnOutput, Duration, RemovalPolicy, Stack, type StackProps } from "aws-cdk-lib";
import { CfnApp, CfnBranch } from "aws-cdk-lib/aws-amplify";
import { CorsHttpMethod, HttpApi, HttpMethod } from "aws-cdk-lib/aws-apigatewayv2";
import { HttpUserPoolAuthorizer } from "aws-cdk-lib/aws-apigatewayv2-authorizers";
import { HttpLambdaIntegration } from "aws-cdk-lib/aws-apigatewayv2-integrations";
import { Alarm, ComparisonOperator, type IMetric, TreatMissingData } from "aws-cdk-lib/aws-cloudwatch";
import { SnsAction } from "aws-cdk-lib/aws-cloudwatch-actions";
import {
  AccountRecovery,
  CfnManagedLoginBranding,
  FeaturePlan,
  ManagedLoginVersion,
  OAuthScope,
  UserPool,
} from "aws-cdk-lib/aws-cognito";
import { CfnCluster } from "aws-cdk-lib/aws-dsql";
import { PolicyStatement } from "aws-cdk-lib/aws-iam";
import { Architecture, type Code, Function, Runtime } from "aws-cdk-lib/aws-lambda";
import { SqsEventSource } from "aws-cdk-lib/aws-lambda-event-sources";
import { LogGroup, RetentionDays } from "aws-cdk-lib/aws-logs";
import { BlockPublicAccess, Bucket, EventType, HttpMethods } from "aws-cdk-lib/aws-s3";
import { SqsDestination } from "aws-cdk-lib/aws-s3-notifications";
import { Topic } from "aws-cdk-lib/aws-sns";
import { Queue } from "aws-cdk-lib/aws-sqs";
import type { Construct } from "constructs";

// The web app on a developer's computer.
const LOCAL_WEB = "http://localhost:5173";

// A person saves the Muse Spark key here by hand, as a SecureString.
const MUSE_SPARK_KEY_PARAM = "/kelvora/muse-spark-key";

// Every login address in the region must be different, so it ends in random
// characters. Changing it changes the address of the login page.
const LOGIN_PREFIX = "kelvora-7c41e9";

/**
 * What the web app can load and call. If someone gets code into the page, the
 * browser does not run it. The API and the bucket need the address of the web
 * app first, so their own addresses cannot be here.
 */
export function webHeaders(region: string): string {
  const storage = `https://*.s3.${region}.amazonaws.com`;
  const calls = [
    `https://*.execute-api.${region}.amazonaws.com`,
    `https://cognito-idp.${region}.amazonaws.com`,
    `https://${LOGIN_PREFIX}.auth.${region}.amazoncognito.com`,
    storage,
  ];
  const policy = [
    "default-src 'self'",
    // 'self' is for the sample PDFs of the demo, which the web app serves.
    `connect-src 'self' ${calls.join(" ")}`,
    // The PDF before and after the upload.
    `frame-src 'self' blob: ${storage}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    // Only the web app itself can frame its pages and sample PDFs.
    "frame-ancestors 'self'",
  ];
  return `customHeaders:
  - pattern: '**/*'
    headers:
      - key: 'Content-Security-Policy'
        value: "${policy.join("; ")}"
      - key: 'X-Content-Type-Options'
        value: 'nosniff'
      - key: 'Referrer-Policy'
        value: 'no-referrer'
`;
}

interface KelvoraProps extends StackProps {
  apiCode: Code;
  workerCode: Code;
}

export class KelvoraStack extends Stack {
  constructor(scope: Construct, id: string, props: KelvoraProps) {
    super(scope, id, props);

    // It has no connection to GitHub. The deploy uploads the files.
    const webApp = new CfnApp(this, "WebApp", {
      name: "kelvora",
      platform: "WEB",
      customHeaders: webHeaders(this.region),
    });
    const webBranch = new CfnBranch(this, "WebBranch", {
      appId: webApp.attrAppId,
      branchName: "main",
      stage: "PRODUCTION",
      enableAutoBuild: false,
    });
    const webUrl = `https://${webBranch.attrBranchName}.${webApp.attrDefaultDomain}`;
    const webOrigins = [LOCAL_WEB, webUrl];
    new CfnOutput(this, "WebAppId", { value: webApp.attrAppId });
    new CfnOutput(this, "WebUrl", { value: webUrl });

    // CDK keeps the bucket and its files if the stack is deleted.
    const invoices = new Bucket(this, "Invoices", {
      blockPublicAccess: BlockPublicAccess.BLOCK_ALL,
      enforceSSL: true,
      // GET, so the web app can draw the PDF and mark it.
      cors: [{ allowedMethods: [HttpMethods.PUT, HttpMethods.GET], allowedOrigins: webOrigins, allowedHeaders: ["content-type"] }],
    });

    const failed = new Queue(this, "FailedInvoices", { retentionPeriod: Duration.days(14) });
    const pending = new Queue(this, "PendingInvoices", {
      // Six times the three-minute worker timeout, as AWS recommends.
      visibilityTimeout: Duration.minutes(18),
      deadLetterQueue: { queue: failed, maxReceiveCount: 3 },
    });

    invoices.addEventNotification(EventType.OBJECT_CREATED, new SqsDestination(pending), { prefix: "invoices/" });

    const database = new CfnCluster(this, "Database", {
      deletionProtectionEnabled: true,
      tags: [{ key: "Name", value: "kelvora" }],
    });
    new CfnOutput(this, "DatabaseEndpoint", { value: database.attrEndpoint });

    // Only an administrator creates users and resets their passwords.
    const users = new UserPool(this, "Users", {
      // The new login page and its Spanish version need this plan.
      featurePlan: FeaturePlan.ESSENTIALS,
      selfSignUpEnabled: false,
      signInAliases: { username: true },
      signInCaseSensitive: false,
      accountRecovery: AccountRecovery.NONE,
      passwordPolicy: { minLength: 12 },
    });
    const loginPage = users.addDomain("LoginPage", {
      cognitoDomain: { domainPrefix: LOGIN_PREFIX },
      managedLoginVersion: ManagedLoginVersion.NEWER_MANAGED_LOGIN,
    });

    // Anyone can read the code of a web app, so this client has no secret.
    const webUrls = webOrigins.map((origin) => `${origin}/`);
    const webClient = users.addClient("WebClient", {
      generateSecret: false,
      oAuth: {
        flows: { authorizationCodeGrant: true, implicitCodeGrant: false },
        scopes: [OAuthScope.OPENID],
        callbackUrls: webUrls,
        logoutUrls: webUrls,
      },
      preventUserExistenceErrors: true,
      refreshTokenValidity: Duration.days(1),
    });
    // The login page does not work without a style, so use the default one.
    new CfnManagedLoginBranding(this, "LoginStyle", {
      userPoolId: users.userPoolId,
      clientId: webClient.userPoolClientId,
      useCognitoProvidedValues: true,
    });
    new CfnOutput(this, "LoginAuthority", { value: users.userPoolProviderUrl });
    new CfnOutput(this, "LoginDomain", { value: loginPage.baseUrl() });
    new CfnOutput(this, "WebClientId", { value: webClient.userPoolClientId });

    const api = new Function(this, "Api", {
      code: props.apiCode,
      handler: "bootstrap",
      runtime: Runtime.PROVIDED_AL2023,
      architecture: Architecture.ARM_64,
      memorySize: 256,
      timeout: Duration.seconds(15),
      environment: { DSQL_ENDPOINT: database.attrEndpoint, INVOICE_BUCKET: invoices.bucketName },
      logGroup: new LogGroup(this, "ApiLogs", {
        retention: RetentionDays.ONE_MONTH,
        removalPolicy: RemovalPolicy.DESTROY,
      }),
    });
    // The links that the API signs can do only what the API itself can do.
    api.addToRolePolicy(
      new PolicyStatement({
        actions: ["s3:GetObject", "s3:PutObject"],
        resources: [invoices.arnForObjects("invoices/*")],
      }),
    );
    api.addToRolePolicy(
      new PolicyStatement({ actions: ["dsql:DbConnectAdmin"], resources: [database.attrResourceArn] }),
    );

    const worker = new Function(this, "Worker", {
      code: props.workerCode,
      handler: "bootstrap",
      runtime: Runtime.PROVIDED_AL2023,
      architecture: Architecture.ARM_64,
      memorySize: 512,
      timeout: Duration.minutes(3),
      environment: {
        DSQL_ENDPOINT: database.attrEndpoint,
        INVOICE_BUCKET: invoices.bucketName,
        MUSE_SPARK_KEY_PARAM,
      },
      logGroup: new LogGroup(this, "WorkerLogs", {
        retention: RetentionDays.ONE_MONTH,
        removalPolicy: RemovalPolicy.DESTROY,
      }),
    });
    worker.addToRolePolicy(
      new PolicyStatement({ actions: ["s3:GetObject"], resources: [invoices.arnForObjects("invoices/*")] }),
    );
    // Without it, S3 answers that access is denied when a file is missing.
    worker.addToRolePolicy(new PolicyStatement({ actions: ["s3:ListBucket"], resources: [invoices.bucketArn] }));
    worker.addToRolePolicy(
      new PolicyStatement({
        actions: ["ssm:GetParameter"],
        resources: [this.formatArn({ service: "ssm", resource: `parameter${MUSE_SPARK_KEY_PARAM}` })],
      }),
    );
    worker.addToRolePolicy(
      new PolicyStatement({ actions: ["dsql:DbConnectAdmin"], resources: [database.attrResourceArn] }),
    );
    // Two at a time, so a large batch does not raise the cost quickly.
    worker.addEventSource(new SqsEventSource(pending, { batchSize: 1, maxConcurrency: 2 }));

    // API Gateway checks the token, so a call without one never starts the function.
    const gateway = new HttpApi(this, "Gateway", {
      createDefaultStage: false,
      defaultAuthorizer: new HttpUserPoolAuthorizer("Login", users, { userPoolClients: [webClient] }),
      corsPreflight: {
        allowOrigins: webOrigins,
        allowMethods: [CorsHttpMethod.GET, CorsHttpMethod.POST],
        allowHeaders: ["authorization", "content-type"],
      },
    });
    gateway.addRoutes({
      path: "/{proxy+}",
      methods: [HttpMethod.GET, HttpMethod.POST],
      integration: new HttpLambdaIntegration("ApiIntegration", api),
    });
    const stage = gateway.addStage("Live", {
      stageName: "$default",
      autoDeploy: true,
      throttle: { rateLimit: 2, burstLimit: 10 },
    });
    new CfnOutput(this, "ApiUrl", { value: stage.url });

    // A person subscribes their email by hand, so no address is in the code.
    const alarms = new Topic(this, "Alarms");
    const alarm = (id: string, description: string, metric: IMetric) =>
      new Alarm(this, id, {
        alarmDescription: description,
        metric,
        threshold: 1,
        evaluationPeriods: 1,
        comparisonOperator: ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
        // No data means that nothing happened.
        treatMissingData: TreatMissingData.NOT_BREACHING,
      }).addAlarmAction(new SnsAction(alarms));
    alarm(
      "FailedInvoicesAlarm",
      "An invoice could not be processed. It waits in the failed queue.",
      failed.metricApproximateNumberOfMessagesVisible(),
    );
    alarm("ApiErrorsAlarm", "The API answered with a server error.", stage.metricServerError({ statistic: "Sum" }));
    new CfnOutput(this, "AlarmTopicArn", { value: alarms.topicArn });
  }
}
