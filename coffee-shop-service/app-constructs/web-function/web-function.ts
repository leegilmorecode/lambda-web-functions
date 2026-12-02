import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as esbuild from 'esbuild';
import * as path from 'node:path';

import { Construct } from 'constructs';

interface WebFunctionProps extends Pick<
  lambda.WebFunctionProps,
  | 'webFunctionName'
  | 'environment'
  | 'maxConcurrencyPerEnvironment'
  | 'revisionDescription'
> {
  /**
   * The path to the TypeScript entry file of the web app (the file that starts the http server).
   * It is bundled with esbuild into a single index.js, the default entry point for the runtime.
   */
  entry: string;
  /**
   * The name of the web function
   */
  webFunctionName: string;
  /**
   * The removal policy for the log group
   */
  removalPolicy: cdk.RemovalPolicy;
  /**
   * The max number of concurrent requests a single execution environment handles (1-128)
   */
  maxConcurrencyPerEnvironment: number;
  /**
   * An optional cap on the number of execution environments for the endpoint (2 or greater)
   */
  maxEnvironments?: number;
  /**
   * An optional cap on the requests per second for the endpoint
   * (0, 100-1000 in steps of 100, or 2000-10000 in steps of 1000)
   */
  rateLimit?: number;
  /**
   * The request timeout
   */
  timeout?: cdk.Duration;
}

export class WebFunction extends Construct {
  public readonly webFunction: lambda.WebFunction;
  public readonly endpoint: lambda.WebFunctionEndpoint;
  public readonly logGroup: logs.LogGroup;

  constructor(scope: Construct, id: string, props: WebFunctionProps) {
    super(scope, id);

    const {
      entry,
      removalPolicy,
      maxEnvironments,
      rateLimit,
      environment,
      timeout,
      ...customProps
    } = props;

    this.logGroup = new logs.LogGroup(this, `${id}LogGroup`, {
      logGroupName: `/aws/lambda-web/${props.webFunctionName}`,
      retention: logs.RetentionDays.ONE_WEEK,
      removalPolicy,
    });

    // these are our fixed props as an example only
    const fixedProps = {
      // pin the runtime so a cdk upgrade doesn't silently move us to a new node version
      runtime: lambda.WebFunctionRuntime.NODEJS_24_X,
      // every endpoint is reachable from the internet, so we only allow signed requests
      // (cloudfront signs them for us using origin access control)
      defaultEndpointAuth: lambda.WebFunctionAuthType.IAM_AUTH,
      timeout: timeout ?? cdk.Duration.seconds(30),
      logGroup: this.logGroup,
      code: lambda.WebFunctionCode.fromAssetToManagedBucket(
        path.dirname(entry),
        {
          // only create a new revision when the bundled code changes (not on every source change)
          assetHashType: cdk.AssetHashType.OUTPUT,
          // we bundle the app ourselves with esbuild at synth time (much like NodejsFunction)
          // so the deployment package is a single minified index.js with no node_modules
          bundling: {
            // docker is only a fallback if local bundling fails, and isn't used normally
            image: cdk.DockerImage.fromRegistry(
              'public.ecr.aws/docker/library/node:24',
            ),
            local: {
              tryBundle(outputDir: string): boolean {
                esbuild.buildSync({
                  entryPoints: [entry],
                  outfile: path.join(outputDir, 'index.js'),
                  bundle: true,
                  platform: 'node',
                  target: 'node24',
                  format: 'cjs',
                  minify: true,
                  sourcemap: true,
                  sourcesContent: false,
                  legalComments: 'none',
                  logLevel: 'warning',
                });
                return true;
              },
            },
          },
        },
      ),
    };

    this.webFunction = new lambda.WebFunction(this, `${id}WebFunction`, {
      // fixed props
      ...fixedProps,
      // custom props
      ...customProps,
      environment: {
        NODE_OPTIONS: '--enable-source-maps',
        ...environment,
      },
      defaultEndpoint: {
        maxEnvironments,
        rateLimit,
      },
    });

    this.endpoint = this.webFunction.endpoint;
  }
}
