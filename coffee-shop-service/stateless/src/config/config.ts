type ConfigSchema = {
  stage: string;
  tableName: string;
  region: string;
  httpEndpoint: string;
  appVersion: string;
  serviceName: string;
  logLevel: string;
};

const schema: Record<keyof ConfigSchema, { env: string[]; default: string }> = {
  stage: { env: ['STAGE'], default: 'local' },
  tableName: { env: ['TABLE_NAME'], default: '' },
  region: { env: ['AWS_REGION', 'APP_REGION'], default: 'eu-west-1' },
  // lambda sets AWS_LAMBDA_HTTP_ENDPOINT (host:port) which our server must listen on.
  // it isn't set locally, so we fall back to localhost:3000 (as per the aws docs example)
  httpEndpoint: {
    env: ['AWS_LAMBDA_HTTP_ENDPOINT'],
    default: 'localhost:3000',
  },
  // stamped on every log line so we can tell which revision served a request
  appVersion: { env: ['APP_VERSION'], default: 'local' },
  serviceName: { env: ['SERVICE_NAME'], default: 'gilmore-coffee-local' },
  // debug, info, warn, error (or silent), in any case
  logLevel: { env: ['LOG_LEVEL'], default: 'info' },
};

const loaded: ConfigSchema = Object.entries(schema).reduce(
  (acc, [key, { env, default: def }]) => {
    const value = env.map((name) => process.env[name]).find(Boolean);
    acc[key as keyof ConfigSchema] = value ?? def;
    return acc;
  },
  {} as ConfigSchema,
);

class Config {
  private values: ConfigSchema;
  constructor(values: ConfigSchema) {
    this.values = values;
  }
  get<K extends keyof ConfigSchema>(key: K): ConfigSchema[K] {
    if (!(key in this.values)) {
      throw new Error(`Unknown config key: ${String(key)}`);
    }
    return this.values[key];
  }
}

export const config = new Config(loaded);
