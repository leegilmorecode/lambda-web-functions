import * as path from 'node:path';

import * as cdk from 'aws-cdk-lib';
import type * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as s3deploy from 'aws-cdk-lib/aws-s3-deployment';
import type { Construct } from 'constructs';

import type { LogLevel } from '../app-config';
import {
  StaticAssetsBucket,
  WebFunction,
  WebFunctionDistribution,
} from '../app-constructs';
import type { Stage } from '../types';
import { getRemovalPolicyFromStage } from '../utils';

export interface StatelessStackProps extends cdk.StackProps {
  stateless: {
    maxConcurrencyPerEnvironment: number;
    maxEnvironments: number;
    rateLimit: number;
    timeoutSeconds: number;
  };
  shared: {
    stage: Stage | string;
    serviceName: string;
    logLevel: LogLevel;
    appVersion: string;
  };
  stateful: {
    tableName: string;
  };
  table: dynamodb.ITableV2;
}

export class CoffeeShopServiceStatelessStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: StatelessStackProps) {
    super(scope, id, props);

    const {
      shared: { stage, serviceName, logLevel, appVersion },
      stateless: {
        maxConcurrencyPerEnvironment,
        maxEnvironments,
        rateLimit,
        timeoutSeconds,
      },
      stateful: { tableName },
      table,
    } = props;

    // the express app running as a lambda web function
    const { webFunction, endpoint } = new WebFunction(this, 'CoffeeShopApi', {
      webFunctionName: `gilmore-coffee-api-${stage}`,
      entry: path.join(__dirname, './src/index.ts'),
      revisionDescription: `Gilmore Coffee API ${stage} (${appVersion})`,
      removalPolicy: getRemovalPolicyFromStage(stage),
      timeout: cdk.Duration.seconds(timeoutSeconds),
      maxConcurrencyPerEnvironment,
      maxEnvironments,
      rateLimit,
      environment: {
        STAGE: stage,
        TABLE_NAME: tableName,
        APP_REGION: this.region,
        SERVICE_NAME: serviceName,
        LOG_LEVEL: logLevel,
        APP_VERSION: appVersion,
      },
    });

    // give the web function access to the orders table
    table.grantReadWriteData(webFunction);

    // the static assets (css and js) for the server-rendered pages live in s3
    const { bucket: staticAssetsBucket } = new StaticAssetsBucket(
      this,
      'StaticAssets',
      { removalPolicy: getRemovalPolicyFromStage(stage) },
    );

    // cloudfront in front of the web function endpoint, using origin access control
    const { distribution } = new WebFunctionDistribution(
      this,
      'CoffeeShopDistribution',
      {
        webFunction,
        comment: `Gilmore Coffee API ${stage}`,
        // the menu rarely changes, so we let cloudfront cache it at the edge
        cachedPathPatterns: ['/v1/menu'],
        // the css and js for the pages come straight from s3
        staticAssets: {
          bucket: staticAssetsBucket,
          pathPattern: '/static/*',
        },
      },
    );

    // upload the static assets to s3 under static/, and invalidate them in cloudfront
    new s3deploy.BucketDeployment(this, 'StaticAssetsDeployment', {
      sources: [s3deploy.Source.asset(path.join(__dirname, './public'))],
      destinationBucket: staticAssetsBucket,
      destinationKeyPrefix: 'static/',
      distribution,
      distributionPaths: ['/static/*'],
      cacheControl: [s3deploy.CacheControl.fromString('public, max-age=3600')],
    });

    new cdk.CfnOutput(this, 'DistributionUrl', {
      description: 'The public url of the coffee shop api (via cloudfront)',
      value: `https://${distribution.distributionDomainName}`,
    });

    new cdk.CfnOutput(this, 'WebFunctionEndpointUrl', {
      description:
        'The web function endpoint (IAM auth, so unsigned requests get a 403)',
      value: `https://${endpoint.domainName}`,
    });
  }
}
