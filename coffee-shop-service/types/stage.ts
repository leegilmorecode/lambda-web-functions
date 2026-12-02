// lambda web functions launched in: us-east-1, us-east-2, us-west-2, ap-northeast-1 and eu-west-1
export enum Region {
  dublin = 'eu-west-1',
  virginia = 'us-east-1',
  ohio = 'us-east-2',
  oregon = 'us-west-2',
  tokyo = 'ap-northeast-1',
}

export enum Stage {
  develop = 'develop',
  staging = 'staging',
  prod = 'prod',
  test = 'test',
}
