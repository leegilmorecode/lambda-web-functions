import * as cdk from 'aws-cdk-lib';
import * as s3 from 'aws-cdk-lib/aws-s3';

import { Construct } from 'constructs';

interface StaticAssetsBucketProps {
  /**
   * The removal policy for the bucket (the objects are auto deleted when it is destroyed)
   */
  removalPolicy: cdk.RemovalPolicy;
}

export class StaticAssetsBucket extends Construct {
  public readonly bucket: s3.Bucket;

  constructor(scope: Construct, id: string, props: StaticAssetsBucketProps) {
    super(scope, id);

    // a private bucket: the files are only ever read by cloudfront (using origin access control)
    this.bucket = new s3.Bucket(this, `${id}Bucket`, {
      // fixed props
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      objectOwnership: s3.ObjectOwnership.BUCKET_OWNER_ENFORCED,
      // custom props
      removalPolicy: props.removalPolicy,
      autoDeleteObjects: props.removalPolicy === cdk.RemovalPolicy.DESTROY,
    });
  }
}
