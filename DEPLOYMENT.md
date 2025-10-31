# デプロイメントガイド

このドキュメントでは、Course Sections Data CollectorをAWS Lambdaにデプロイする手順を説明します。

## デプロイメント方法

以下の2つの方法でデプロイできます:

1. **AWS SAM (Serverless Application Model)** - AWS公式のサーバーレスフレームワーク
2. **Serverless Framework** - 人気のあるサードパーティフレームワーク

## 事前準備

### 1. AWS認証情報の設定

```bash
aws configure
```

以下の情報を入力:
- AWS Access Key ID
- AWS Secret Access Key
- Default region name: `ap-northeast-1`
- Default output format: `json`

### 2. 必要なツールのインストール

#### AWS SAMの場合
```bash
# macOS
brew tap aws/tap
brew install aws-sam-cli

# Linux
pip install aws-sam-cli

# 確認
sam --version
```

#### Serverless Frameworkの場合
```bash
npm install -g serverless

# 確認
serverless --version
```

### 3. プロジェクトのビルド

```bash
# 依存関係のインストール
npm install

# Prismaクライアントの生成
npm run prisma:generate

# TypeScriptのビルド
npm run build
```

## AWS SAMを使用したデプロイ

### 初回デプロイ

1. **ビルド**
```bash
sam build
```

2. **デプロイ (ガイド付き)**
```bash
sam deploy --guided
```

以下の質問に回答します:

```
Stack Name [course-sections-collector]: course-sections-collector
AWS Region [ap-northeast-1]: ap-northeast-1
Parameter DatabaseUrl []: mysql://user:password@host:3306/moodle
Parameter NewRelicLicenseKey []: your_new_relic_license_key
Parameter NewRelicAppName [course-sections-collector]: course-sections-collector
Parameter VpcSecurityGroupIds []: sg-xxxxxxxx (VPC内の場合)
Parameter VpcSubnetIds []: subnet-xxxxxxxx,subnet-yyyyyyyy (VPC内の場合)
Confirm changes before deploy [Y/n]: Y
Allow SAM CLI IAM role creation [Y/n]: Y
Disable rollback [y/N]: N
Save arguments to configuration file [Y/n]: Y
SAM configuration file [samconfig.toml]: samconfig.toml
SAM configuration environment [default]: default
```

3. **デプロイの確認**
```bash
aws cloudformation describe-stacks \
  --stack-name course-sections-collector \
  --query 'Stacks[0].Outputs'
```

### 2回目以降のデプロイ

設定が保存されているため、簡単にデプロイできます:

```bash
sam build && sam deploy
```

### ローカルテスト

```bash
# API Gatewayをローカルで起動
sam local start-api

# 別のターミナルでテスト
curl http://localhost:3000/sections
```

## Serverless Frameworkを使用したデプロイ

### 初回デプロイ

1. **環境変数の設定**
```bash
export DATABASE_URL="mysql://user:password@host:3306/moodle"
export NEW_RELIC_LICENSE_KEY="your_new_relic_license_key"
```

または、`.env`ファイルを作成:
```bash
cp .env.example .env
# .envファイルを編集
```

2. **Serverless Frameworkのプラグインをインストール**
```bash
npm install --save-dev serverless-offline serverless-prune-plugin
```

3. **デプロイ**
```bash
# 開発環境にデプロイ
serverless deploy --stage dev

# 本番環境にデプロイ
serverless deploy --stage production
```

4. **デプロイ結果の確認**
```
Service Information
service: course-sections-collector
stage: production
region: ap-northeast-1
stack: course-sections-collector-production
resources: 10
api keys:
  None
endpoints:
  GET - https://xxxxxxxxxx.execute-api.ap-northeast-1.amazonaws.com/sections
  GET - https://xxxxxxxxxx.execute-api.ap-northeast-1.amazonaws.com/sections/{id}
functions:
  courseSectionsCollector: course-sections-collector-production
```

### 2回目以降のデプロイ

```bash
serverless deploy --stage production
```

### ローカルテスト

```bash
# オフラインモードで起動
serverless offline

# 別のターミナルでテスト
curl http://localhost:3000/sections
```

## VPC内のデータベースへの接続

データベースがVPC内にある場合、Lambda関数もVPC内に配置する必要があります。

### AWS SAMの場合

`template.yaml`のパラメータにVPC設定を追加:

```bash
sam deploy \
  --parameter-overrides \
    "VpcSecurityGroupIds=sg-xxxxxxxx" \
    "VpcSubnetIds=subnet-xxxxxxxx,subnet-yyyyyyyy"
```

### Serverless Frameworkの場合

`serverless.yml`の`provider.vpc`セクションのコメントを解除:

```yaml
provider:
  vpc:
    securityGroupIds:
      - sg-xxxxxxxx
    subnetIds:
      - subnet-xxxxxxxx
      - subnet-yyyyyyyy
```

### VPC要件

- **サブネット**: プライベートサブネットを推奨
- **セキュリティグループ**: データベースへのアクセスを許可
- **NAT Gateway**: インターネットアクセスが必要な場合（New Relic等）

## 環境変数の管理

### AWS Systems Manager Parameter Storeを使用

1. **パラメータの作成**
```bash
aws ssm put-parameter \
  --name "/course-sections-collector/database-url" \
  --value "mysql://user:password@host:3306/moodle" \
  --type "SecureString"

aws ssm put-parameter \
  --name "/course-sections-collector/newrelic-license-key" \
  --value "your_license_key" \
  --type "SecureString"
```

2. **SAMテンプレートの更新**
```yaml
Environment:
  Variables:
    DATABASE_URL: '{{resolve:ssm:/course-sections-collector/database-url:1}}'
    NEW_RELIC_LICENSE_KEY: '{{resolve:ssm:/course-sections-collector/newrelic-license-key:1}}'
```

### AWS Secrets Managerを使用

```bash
aws secretsmanager create-secret \
  --name course-sections-collector/database \
  --secret-string '{"username":"user","password":"password","host":"host","port":3306,"database":"moodle"}'
```

## デプロイ後の確認

### 1. Lambda関数の動作確認

```bash
# AWS CLI経由で直接呼び出し
aws lambda invoke \
  --function-name course-sections-collector \
  --payload '{"queryStringParameters":{"limit":"10"}}' \
  response.json

# レスポンスの確認
cat response.json
```

### 2. API Gatewayエンドポイントの確認

```bash
# エンドポイントURLの取得
aws cloudformation describe-stacks \
  --stack-name course-sections-collector \
  --query 'Stacks[0].Outputs[?OutputKey==`ApiEndpoint`].OutputValue' \
  --output text
```

```bash
# APIのテスト
curl "https://xxxxxxxxxx.execute-api.ap-northeast-1.amazonaws.com/Prod/sections?limit=5"
```

### 3. CloudWatch Logsの確認

```bash
# ログストリームの確認
aws logs describe-log-streams \
  --log-group-name /aws/lambda/course-sections-collector \
  --order-by LastEventTime \
  --descending \
  --max-items 1

# ログの取得
aws logs tail /aws/lambda/course-sections-collector --follow
```

### 4. New Relicの確認

1. New Relicダッシュボードにログイン
2. APM > Applications > course-sections-collector
3. メトリクスとトランザクションを確認

## CI/CDパイプライン

### GitHub Actionsの例

`.github/workflows/deploy.yml`:

```yaml
name: Deploy to AWS Lambda

on:
  push:
    branches:
      - main

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '22'

      - name: Install dependencies
        run: npm ci

      - name: Generate Prisma Client
        run: npm run prisma:generate

      - name: Build
        run: npm run build

      - name: Run tests
        run: npm test

      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v2
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: ap-northeast-1

      - name: SAM Build and Deploy
        run: |
          sam build
          sam deploy --no-confirm-changeset --no-fail-on-empty-changeset
```

## ロールバック

### AWS SAMの場合

```bash
# 以前のバージョンにロールバック
aws cloudformation cancel-update-stack --stack-name course-sections-collector
```

### Serverless Frameworkの場合

```bash
# 以前のデプロイメントにロールバック
serverless rollback --timestamp <timestamp>
```

## クリーンアップ

### AWS SAMの場合

```bash
sam delete
```

### Serverless Frameworkの場合

```bash
serverless remove --stage production
```

## トラブルシューティング

### デプロイエラー

1. **IAM権限エラー**
   - デプロイユーザーに必要な権限があるか確認
   - `CAPABILITY_IAM`フラグが設定されているか確認

2. **VPCエラー**
   - セキュリティグループとサブネットの設定を確認
   - ENI (Elastic Network Interface) の制限を確認

3. **パッケージサイズエラー**
   - 不要な依存関係を除外
   - `.gitignore`と`.npmignore`を確認

### パフォーマンスの問題

1. **コールドスタート時間**
   - Lambda関数のメモリサイズを増やす (512MB → 1024MB)
   - Provisioned Concurrencyを設定

2. **タイムアウト**
   - タイムアウト時間を調整 (30秒 → 60秒)
   - クエリの最適化

## 参考資料

- [AWS SAM CLI Command Reference](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/serverless-sam-cli-command-reference.html)
- [Serverless Framework AWS Guide](https://www.serverless.com/framework/docs/providers/aws/guide/intro)
- [AWS Lambda VPC Networking](https://docs.aws.amazon.com/lambda/latest/dg/configuration-vpc.html)
