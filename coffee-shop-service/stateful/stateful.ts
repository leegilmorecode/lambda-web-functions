import * as cdk from 'aws-cdk-lib';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';

import type { Construct } from 'constructs';
import { DynamoDbTable } from '../app-constructs';
import type { Stage } from '../types';
import { getRemovalPolicyFromStage } from '../utils';

export interface StatefulStackProps extends cdk.StackProps {
  stateful: {
    tableName: string;
  };
  shared: {
    stage: Stage | string;
  };
}

export class CoffeeShopServiceStatefulStack extends cdk.Stack {
  public readonly table: dynamodb.TableV2;

  constructor(scope: Construct, id: string, props: StatefulStackProps) {
    super(scope, id, props);

    const {
      stateful: { tableName },
      shared: { stage },
    } = props;

    // create the orders table:
    this.table = new DynamoDbTable(this, 'OrdersTable', {
      tableName,
      partitionKey: {
        name: 'pk',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'sk',
        type: dynamodb.AttributeType.STRING,
      },
      globalSecondaryIndexes: [
        {
          indexName: 'gsi1',
          partitionKey: {
            name: 'gsi1pk',
            type: dynamodb.AttributeType.STRING,
          },
          sortKey: {
            name: 'gsi1sk',
            type: dynamodb.AttributeType.STRING,
          },
        },
      ],
      removalPolicy: getRemovalPolicyFromStage(stage),
    }).table;
  }
}
