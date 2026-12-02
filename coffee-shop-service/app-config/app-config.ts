import { execSync } from 'node:child_process';
import { Region, Stage } from '../types';

export type LogLevel = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';

export interface EnvironmentConfig {
  shared: {
    stage: Stage | string;
    serviceName: string;
    logLevel: LogLevel;
    appVersion: string;
  };
  env: {
    // the aws account id (12 digits) the stage deploys to
    account: string;
    region: string;
  };
  stateless: {
    // the max number of concurrent requests a single execution environment will handle (1-128, default 64)
    maxConcurrencyPerEnvironment: number;
    // an optional cap on the number of execution environments for the endpoint (2 or greater)
    maxEnvironments: number;
    // an optional cap on requests per second for the endpoint (0, 100-1000 in 100s, 2000-10000 in 1000s)
    rateLimit: number;
    // how long a request can run before it is timed out (3-900 seconds, default 30)
    timeoutSeconds: number;
  };
  stateful: {
    tableName: string;
  };
}

// every deployment that changes code or config creates a new immutable revision, and
// cloudwatch metrics have no revision dimension. so we stamp each revision (and every log
// line) with the app version, which lets us tell revisions apart, for example during a canary
const getAppVersion = (): string => {
  if (process.env.APP_VERSION) return process.env.APP_VERSION;
  try {
    return execSync('git rev-parse --short HEAD', {
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString()
      .trim();
  } catch {
    return 'local';
  }
};

const appVersion = getAppVersion();

// todo: replace these placeholder account ids with your own before deploying. cdk will
// refuse to deploy a stage whose account doesn't match the credentials you deploy with
const accounts: Record<Stage, string> = {
  [Stage.develop]: '111111111111',
  [Stage.test]: '222222222222',
  [Stage.staging]: '333333333333',
  [Stage.prod]: '444444444444',
};

// we pin the region to dublin (one of the web functions launch regions)
const region = Region.dublin;

export const getEnvironmentConfig = (stage: string): EnvironmentConfig => {
  switch (stage) {
    case Stage.test:
      return {
        shared: {
          stage: Stage.test,
          serviceName: `gilmore-coffee-service-${Stage.test}`,
          logLevel: 'DEBUG',
          appVersion,
        },
        env: { account: accounts[Stage.test], region },
        stateless: {
          maxConcurrencyPerEnvironment: 64,
          maxEnvironments: 4,
          rateLimit: 200,
          timeoutSeconds: 10,
        },
        stateful: {
          tableName: `gilmore-coffee-orders-${Stage.test}`,
        },
      };
    case Stage.staging:
      return {
        shared: {
          stage: Stage.staging,
          serviceName: `gilmore-coffee-service-${Stage.staging}`,
          logLevel: 'INFO',
          appVersion,
        },
        env: { account: accounts[Stage.staging], region },
        stateless: {
          maxConcurrencyPerEnvironment: 64,
          maxEnvironments: 10,
          rateLimit: 500,
          timeoutSeconds: 10,
        },
        stateful: {
          tableName: `gilmore-coffee-orders-${Stage.staging}`,
        },
      };
    case Stage.prod:
      return {
        shared: {
          stage: Stage.prod,
          serviceName: `gilmore-coffee-service-${Stage.prod}`,
          logLevel: 'INFO',
          appVersion,
        },
        env: { account: accounts[Stage.prod], region },
        stateless: {
          maxConcurrencyPerEnvironment: 64,
          maxEnvironments: 50,
          rateLimit: 2000,
          timeoutSeconds: 10,
        },
        stateful: {
          tableName: `gilmore-coffee-orders-${Stage.prod}`,
        },
      };
    case Stage.develop:
      return {
        shared: {
          stage: Stage.develop,
          serviceName: `gilmore-coffee-service-${Stage.develop}`,
          logLevel: 'DEBUG',
          appVersion,
        },
        env: { account: accounts[Stage.develop], region },
        stateless: {
          maxConcurrencyPerEnvironment: 32,
          maxEnvironments: 2,
          rateLimit: 100,
          timeoutSeconds: 10,
        },
        stateful: {
          tableName: `gilmore-coffee-orders-${Stage.develop}`,
        },
      };
    default:
      // ephemeral environments (i.e. pr-123 or feature branches)
      return {
        shared: {
          stage: stage,
          serviceName: `gilmore-coffee-service-${stage}`,
          logLevel: 'DEBUG',
          appVersion,
        },
        // ephemeral environments deploy to the develop account
        env: { account: accounts[Stage.develop], region },
        stateless: {
          maxConcurrencyPerEnvironment: 32,
          maxEnvironments: 2,
          rateLimit: 100,
          timeoutSeconds: 10,
        },
        stateful: {
          tableName: `gilmore-coffee-orders-${stage}`,
        },
      };
  }
};
