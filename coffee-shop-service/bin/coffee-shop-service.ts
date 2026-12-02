#!/usr/bin/env node

import * as cdk from 'aws-cdk-lib';

import { getEnvironmentConfig } from '../app-config';
import { CoffeeShopServiceStatefulStack } from '../stateful/stateful';
import { CoffeeShopServiceStatelessStack } from '../stateless/stateless';
import { getStage } from '../utils';

const stage = getStage(process.env.STAGE as string);
if (!stage) {
  throw new Error('STAGE must be set (i.e. STAGE=develop)');
}

const appConfig = getEnvironmentConfig(stage);

const app = new cdk.App();

const statefulStack = new CoffeeShopServiceStatefulStack(
  app,
  `CoffeeShopServiceStatefulStack${stage}`,
  {
    env: appConfig.env,
    stateful: appConfig.stateful,
    shared: appConfig.shared,
    stackName: `gilmore-coffee-service-${stage}-stateful`,
  },
);

new CoffeeShopServiceStatelessStack(
  app,
  `CoffeeShopServiceStatelessStack${stage}`,
  {
    env: appConfig.env,
    stateless: appConfig.stateless,
    stateful: appConfig.stateful,
    shared: appConfig.shared,
    table: statefulStack.table,
    stackName: `gilmore-coffee-service-${stage}-stateless`,
  },
);
