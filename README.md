# AWS Lambda Web Functions

In this article, we will cover how to build a server-side rendered website and JSON API with AWS Lambda Web Functions, Express 5, Amazon CloudFront and the AWS CDK, using our fictitious coffee shop chain Gilmore Coffee.

![image](./docs/images/cover.png)

> Note: If you choose to deploy these resources you may be charged for usage.

You can find the associated article here: https://blog.serverlessadvocate.com/how-lambda-web-functions-work-under-the-hood-and-how-they-differ-from-event-functions-2d501c4e588c

### Viewing the site

Once deployed, open the CloudFront URL from the `cdk-outputs.json` file in your browser to see the menu, place an order and watch its status update.

### Placing an order

The following CURL command allows you to test placing an order through the JSON API:

```
curl -X POST "https://your-cloudfront-domain/v1/orders" \
     -H "Content-Type: application/json" \
     -d '{
           "customerId": "lee-123",
           "items": [
             { "drink": "flat-white", "size": "medium", "milk": "oat", "quantity": 1 }
           ]
         }'
```

The following CURL command allows you to list the orders for a customer:

```
curl "https://your-cloudfront-domain/v1/orders?customerId=lee-123"
```

### Running locally

To run the site locally against a deployed table do the following:

1. In the `coffee-shop-service` folder run `npm i`.
2. In the `coffee-shop-service` folder run the following `TABLE_NAME=gilmore-coffee-orders-develop npm run dev`.
3. Open `http://127.0.0.1:3000` in your browser.

### Deploying the Solution

To deploy the solution do the following which will deploy the `develop` environment to `eu-west-1`:

1. In the `coffee-shop-service` folder run `npm i`.
2. In `coffee-shop-service/app-config/app-config.ts` replace the placeholder account ids (i.e. `111111111111` for `develop`) with your own AWS account ids. Ephemeral environments (i.e. `pr-123`) deploy to the `develop` account.
3. Make sure your AWS credentials are for the `develop` account (i.e. `export AWS_PROFILE=<your-develop-profile>`), and that the account is bootstrapped in `eu-west-1` (`npx cdk bootstrap aws://<account-id>/eu-west-1`).
4. In the `coffee-shop-service` folder run the following `npm run deploy:develop`.
5. In the `coffee-shop-service` folder run the following `npm run smoke` to check the deployed site end to end.

To remove the solution run the following:

1. In the `coffee-shop-service` folder run the following `npm run remove:develop`.
