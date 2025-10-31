# Handson Registration Data Collector

AWS Lambda関数を使用してGamedayの`HandsonRegistration`テーブルからデータを収集するシステム。Node.js/TypeScript、Prisma、New Relicを統合し、効率的で監視可能なサーバーレスアーキテクチャを実現します。

## 特徴

- **TypeScript**: 型安全なコード実装
- **Prisma**: 型安全なデータベースアクセス
- **New Relic**: 包括的な監視とAPM
- **AWS Lambda**: サーバーレスアーキテクチャ
- **構造化ログ**: JSON形式のログ出力
- **エラーハンドリング**: 包括的なエラー処理
- **パフォーマンス最適化**: 接続プーリングとコールドスタート最適化

## プロジェクト構造

```
.
├── src/
│   ├── handlers/          # Lambda関数ハンドラー
│   │   └── index.ts
│   ├── services/          # ビジネスロジック
│   │   ├── data-collection.service.ts
│   │   └── newrelic.service.ts
│   ├── utils/             # ユーティリティ関数
│   │   ├── logger.ts
│   │   ├── error-handler.ts
│   │   ├── correlation-id.ts
│   │   └── prisma.ts
│   └── types/             # TypeScript型定義
│       ├── index.ts
│       └── prisma.d.ts
├── prisma/
│   └── schema.prisma      # Prismaスキーマ定義
├── tests/
│   ├── unit/              # 単体テスト
│   └── integration/       # 統合テスト
├── template.yaml          # AWS SAM テンプレート
├── serverless.yml         # Serverless Framework 設定
├── package.json
├── tsconfig.json
└── newrelic.js            # New Relic設定
```

## 前提条件

- Node.js 22.x以上
- npm または yarn
- AWS CLI (デプロイ用)
- AWS SAM CLI または Serverless Framework (デプロイ用)
- MySQL/MariaDB データベース (Gameday)
- New Relic アカウント (オプション)

## セットアップ

### 1. 依存関係のインストール

```bash
npm install
```

### 2. 環境変数の設定

`.env.example`をコピーして`.env`を作成し、環境変数を設定します:

```bash
cp .env.example .env
```

`.env`ファイルを編集:

```env
DATABASE_URL="mysql://gamedayuser:dh23!75c%qd@localhost:3306/gameday"
NEW_RELIC_LICENSE_KEY="your_license_key"
NEW_RELIC_APP_NAME="handson-registration-collector"
NEW_RELIC_DISTRIBUTED_TRACING_ENABLED=true
NEW_RELIC_LOG_LEVEL="info"
NODE_ENV="development"
LOG_LEVEL="info"
```

### 3. Prismaクライアントの生成

```bash
npm run prisma:generate
```

### 4. ビルド

```bash
npm run build
```

## 開発

### ローカルでの実行

```bash
# 開発モードでビルド監視
npm run watch

# ローカルでテスト (AWS SAM)
sam local start-api

# または Serverless Framework
npm install -g serverless
serverless offline
```

### テストの実行

```bash
# すべてのテスト
npm test

# 単体テストのみ
npm run test:unit

# 統合テストのみ
npm run test:integration
```

### コード品質

```bash
# Lint
npm run lint

# フォーマット
npm run format
```

## デプロイメント

### AWS SAMを使用したデプロイ

1. ビルド:
```bash
sam build
```

2. デプロイ:
```bash
sam deploy --guided
```

初回デプロイ時には以下の情報を入力します:
- Stack Name: `handson-registration-collector`
- AWS Region: `ap-northeast-1`
- DatabaseUrl: `mysql://gamedayuser:dh23!75c%qd@localhost:3306/gameday`
- NewRelicLicenseKey: New Relicライセンスキー
- NewRelicAppName: アプリケーション名

### Serverless Frameworkを使用したデプロイ

1. 環境変数を設定:
```bash
export DATABASE_URL="mysql://gamedayuser:dh23!75c%qd@localhost:3306/gameday"
export NEW_RELIC_LICENSE_KEY="..."
```

2. デプロイ:
```bash
serverless deploy --stage production
```

## API エンドポイント

### GET /registrations

ハンズオン登録のリストを取得します。

**クエリパラメータ:**
- `limit` (オプション): 取得件数 (デフォルト: 100, 最大: 1000)
- `offset` (オプション): オフセット (デフォルト: 0)
- `couponCode` (オプション): クーポンコードでフィルター
- `email` (オプション): メールアドレスでフィルター
- `active` (オプション): アクティブ状態でフィルター (true/false)
- `upgraded` (オプション): アップグレード状態でフィルター (true/false)

**例:**
```bash
curl "https://api-endpoint.amazonaws.com/registrations?limit=10&offset=0&active=true"
```

**レスポンス:**
```json
{
  "data": [
    {
      "id": 1,
      "couponCode": "COUPON123",
      "email": "user@example.com",
      "rpmId": 12345,
      "handsonEmail": "handson@example.com",
      "upgraded": false,
      "active": true,
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ],
  "total": 150,
  "hasMore": true,
  "limit": 10,
  "offset": 0
}
```

### GET /registrations/{id}

特定のハンズオン登録を取得します。

**パスパラメータ:**
- `id`: ハンズオン登録ID

**例:**
```bash
curl "https://api-endpoint.amazonaws.com/registrations/123"
```

**レスポンス:**
```json
{
  "id": 123,
  "couponCode": "COUPON123",
  "email": "user@example.com",
  "rpmId": 12345,
  "handsonEmail": "handson@example.com",
  "upgraded": false,
  "active": true,
  "createdAt": "2024-01-01T00:00:00.000Z"
}
```

## New Relic監視

このLambda関数は、New Relicを使用して以下のメトリクスを記録します:

### カスタムメトリクス

- `Custom/HandsonRegistration/CollectionSuccess`: データ収集成功回数
- `Custom/HandsonRegistration/RecordsCollected`: 収集されたレコード数
- `Custom/HandsonRegistration/CollectionDuration`: データ収集時間
- `Custom/HandsonRegistration/CollectionError`: エラー発生回数
- `Custom/Database/Query/{queryType}/Duration`: クエリ実行時間
- `Custom/Lambda/ColdStart`: コールドスタート回数

### カスタムイベント

- `HandsonRegistrationCollection`: データ収集イベント
- `DatabaseQuery`: データベースクエリイベント
- `LambdaColdStart`: Lambda コールドスタートイベント

### New Relicでの確認方法

1. New Relicダッシュボードにログイン
2. APM > Applications > handson-registration-collector を選択
3. カスタムメトリクスとイベントを確認

## トラブルシューティング

### データベース接続エラー

```
Error: P2002: Database connection failed
```

**解決策:**
1. `DATABASE_URL`環境変数が正しく設定されているか確認
2. データベースがアクセス可能か確認
3. VPC設定が正しいか確認（VPC内のデータベースの場合）

### Prismaクライアントエラー

```
Error: @prisma/client did not initialize yet
```

**解決策:**
```bash
npm run prisma:generate
npm run build
```

### New Relicメトリクスが表示されない

**解決策:**
1. `NEW_RELIC_LICENSE_KEY`が正しく設定されているか確認
2. New Relic Layerが正しくアタッチされているか確認
3. `newrelic.js`ファイルが含まれているか確認

## パフォーマンス最適化

### 接続プーリング

Prismaクライアントは自動的に接続プーリングを管理します。Lambda関数の外でグローバルに初期化されるため、コンテナの再利用時に接続が再利用されます。

### コールドスタート最適化

- 必要最小限の依存関係のみをパッケージに含める
- Prisma バイナリターゲットを `rhel-openssl-3.0.x` に設定
- 初期化処理をハンドラー外で実行

## ライセンス

MIT

## サポート

問題が発生した場合は、以下を確認してください:
- CloudWatch Logs: Lambda関数のログを確認
- New Relic: パフォーマンスメトリクスとエラーを確認
- AWS X-Ray: 分散トレーシング情報を確認

## 参考資料

- [AWS Lambda Documentation](https://docs.aws.amazon.com/lambda/)
- [Prisma Documentation](https://www.prisma.io/docs/)
- [New Relic Node.js Agent](https://docs.newrelic.com/docs/agents/nodejs-agent/)
- [AWS SAM Documentation](https://docs.aws.amazon.com/serverless-application-model/)
- [Serverless Framework Documentation](https://www.serverless.com/framework/docs/)
