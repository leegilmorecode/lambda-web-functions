import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as iam from 'aws-cdk-lib/aws-iam';
import type * as lambda from 'aws-cdk-lib/aws-lambda';
import type * as s3 from 'aws-cdk-lib/aws-s3';

import { Construct } from 'constructs';

interface WebFunctionDistributionProps {
  /**
   * The web function to put the distribution in front of.
   * Note: the distribution must be in the same stack as the web function, as the
   * endpoint resource policy references the distribution arn (and vice versa).
   */
  webFunction: lambda.WebFunction;
  /**
   * Optional description (comment) for the distribution
   */
  comment?: string;
  /**
   * Optional path patterns (i.e. /v1/menu) which can be cached at the edge
   */
  cachedPathPatterns?: string[];
  /**
   * Optional static assets (css, js, images) served from s3 rather than the web function
   */
  staticAssets?: {
    bucket: s3.IBucket;
    pathPattern: string;
  };
}

export class WebFunctionDistribution extends Construct {
  public readonly distribution: cloudfront.Distribution;
  public readonly originAccessControl: cloudfront.FunctionUrlOriginAccessControl;

  constructor(
    scope: Construct,
    id: string,
    props: WebFunctionDistributionProps,
  ) {
    super(scope, id);

    const {
      webFunction,
      comment,
      cachedPathPatterns = [],
      staticAssets,
    } = props;

    // origin access control of type 'lambda'. web function origins only support
    // the 'always-amz-auth' signing behaviour (always sign, preserve the viewer authorization header)
    this.originAccessControl = new cloudfront.FunctionUrlOriginAccessControl(
      this,
      `${id}Oac`,
      {
        description: 'OAC for a Lambda Web Function origin',
        signing: cloudfront.Signing.SIGV4_ALWAYS_AMZ_AUTH,
      },
    );

    // there is no dedicated web function origin class yet (see aws/aws-cdk#39434), so we use
    // a standard https origin pointing at the web function endpoint domain, and attach the oac
    // by id (every origin accepts originAccessControlId, cdk renders it onto this origin)
    const origin = new origins.HttpOrigin(webFunction.endpoint.domainName, {
      protocolPolicy: cloudfront.OriginProtocolPolicy.HTTPS_ONLY,
      originSslProtocols: [cloudfront.OriginSslPolicy.TLS_V1_2],
      originAccessControlId: this.originAccessControl.originAccessControlId,
    });

    // lambda adds a lambda-web-logstream header to every response, which exposes the
    // function name, revision and execution environment id. it is added after our app
    // responds (so express can't remove it), so we strip it here before it reaches the viewer
    const responseHeadersPolicy = new cloudfront.ResponseHeadersPolicy(
      this,
      `${id}ResponseHeadersPolicy`,
      {
        comment: 'Removes Lambda Web Function internal response headers',
        removeHeaders: ['lambda-web-logstream'],
      },
    );

    const dynamicBehavior: cloudfront.BehaviorOptions = {
      origin,
      viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
      allowedMethods: cloudfront.AllowedMethods.ALLOW_ALL,
      cachePolicy: cloudfront.CachePolicy.CACHING_DISABLED,
      // we must not forward the viewer host header, as the endpoint returns a 404
      // if the host isn't its own domain name
      originRequestPolicy:
        cloudfront.OriginRequestPolicy.ALL_VIEWER_EXCEPT_HOST_HEADER,
      responseHeadersPolicy,
    };

    const cachedBehavior: cloudfront.BehaviorOptions = {
      ...dynamicBehavior,
      allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD,
      cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
    };

    this.distribution = new cloudfront.Distribution(this, `${id}Distribution`, {
      comment,
      defaultBehavior: dynamicBehavior,
      additionalBehaviors: {
        ...Object.fromEntries(
          cachedPathPatterns.map((pattern) => [pattern, cachedBehavior]),
        ),
        // static assets come straight from s3 (with its own s3 origin access control),
        // so they never reach the web function
        ...(staticAssets && {
          [staticAssets.pathPattern]: {
            origin: origins.S3BucketOrigin.withOriginAccessControl(
              staticAssets.bucket,
            ),
            viewerProtocolPolicy:
              cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
            allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD,
            cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
            compress: true,
          },
        }),
      },
      priceClass: cloudfront.PriceClass.PRICE_CLASS_100,
      httpVersion: cloudfront.HttpVersion.HTTP2_AND_3,
    });

    // allow only this distribution to invoke the endpoint (a statement in the
    // web function's resource-based policy, scoped with aws:SourceArn)
    webFunction.endpoint.grants.invoke(
      new iam.ServicePrincipal('cloudfront.amazonaws.com', {
        conditions: {
          ArnLike: {
            'aws:SourceArn': this.distribution.distributionArn,
          },
        },
      }),
    );
  }
}
