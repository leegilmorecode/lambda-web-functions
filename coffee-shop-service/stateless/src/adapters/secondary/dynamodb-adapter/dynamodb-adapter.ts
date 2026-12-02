import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
} from '@aws-sdk/lib-dynamodb';
import { config } from '@config';
import { getLogger } from '@shared/logger';

// the client is created once per execution environment and shared by every concurrent
// request (the sdk keeps connections alive by default, so they are reused too)
const client = DynamoDBDocumentClient.from(
  new DynamoDBClient({ region: config.get('region') }),
  {
    marshallOptions: { removeUndefinedValues: true },
  },
);

export async function putItem<T extends Record<string, unknown>>(
  tableName: string,
  item: T,
): Promise<T> {
  await client.send(
    new PutCommand({
      TableName: tableName,
      Item: item,
      // never overwrite an existing order
      ConditionExpression: 'attribute_not_exists(pk)',
    }),
  );

  getLogger().debug({ tableName }, 'item created');

  return item;
}

export async function getItem<T>(
  tableName: string,
  key: { pk: string; sk: string },
): Promise<T | undefined> {
  const { Item } = await client.send(
    new GetCommand({
      TableName: tableName,
      Key: key,
    }),
  );

  return Item as T | undefined;
}

export async function queryByPartitionKey<T>(
  tableName: string,
  {
    indexName,
    partitionKeyName,
    partitionKeyValue,
    newestFirst = true,
    limit = 50,
  }: {
    indexName?: string;
    partitionKeyName: string;
    partitionKeyValue: string;
    newestFirst?: boolean;
    limit?: number;
  },
): Promise<T[]> {
  const { Items = [] } = await client.send(
    new QueryCommand({
      TableName: tableName,
      IndexName: indexName,
      KeyConditionExpression: '#pk = :pk',
      ExpressionAttributeNames: { '#pk': partitionKeyName },
      ExpressionAttributeValues: { ':pk': partitionKeyValue },
      ScanIndexForward: !newestFirst,
      Limit: limit,
    }),
  );

  return Items as T[];
}
