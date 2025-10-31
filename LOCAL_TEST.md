# ローカルテストガイド

このガイドでは、Lambda関数をローカル環境でテストする方法を説明します。

## 前提条件

- Node.js 22.x以上
- MySQLデータベースが起動していること
- データベースに`HandsonRegistration`テーブルが存在すること

## セットアップ

### 1. 依存関係のインストール

```bash
npm install
```

### 2. Prismaクライアントの生成

```bash
npm run prisma:generate
```

### 3. 環境変数の設定

`.env.local`ファイルが既に作成されています。必要に応じて編集してください：

```bash
# .env.local
DATABASE_URL="mysql://gamedayuser:dh23!75c%qd@localhost:3306/gameday"
NEW_RELIC_LICENSE_KEY=""  # オプション（なくてもテスト可能）
NEW_RELIC_APP_NAME="handson-registration-collector-local"
NODE_ENV="development"
LOG_LEVEL="debug"
```

## テスト方法

### 方法1: TypeScriptを直接実行（推奨）

環境変数を読み込んで直接実行：

```bash
# .env.localを読み込んで実行
export $(cat .env.local | xargs) && npm run dev
```

または、環境変数を個別に設定：

```bash
export DATABASE_URL="mysql://gamedayuser:dh23!75c%qd@localhost:3306/gameday"
npm run dev
```

### 方法2: ビルド後にNode.jsで実行

```bash
# ビルドして実行
export $(cat .env.local | xargs) && npm run test:local
```

## テストの内容

ローカルテストスクリプトは以下のテストケースを実行します：

1. **GET /registrations** - すべての登録を取得（limit=10, offset=0）
2. **GET /registrations/1** - ID=1の登録を取得
3. **GET /registrations with filters** - フィルタ付きで取得（active=true, couponCode）
4. **GET /registrations/invalid** - 無効なIDでエラーハンドリングをテスト

## 出力例

```
==============================================
  Handson Registration Collector - Local Test
==============================================

環境変数:
- DATABASE_URL: ✓ 設定済み
- NEW_RELIC_LICENSE_KEY: ✗ 未設定

=== Test: GET /registrations ===
Status: 200
Headers: { 'Content-Type': 'application/json', 'correlation-id': 'test-1234567890' }
Body: {
  data: [
    {
      id: 1,
      couponCode: 'COUPON123',
      email: 'user@example.com',
      rpmId: 12345,
      handsonEmail: 'handson@example.com',
      upgraded: false,
      active: true,
      createdAt: '2024-01-01T00:00:00.000Z'
    }
  ],
  total: 150,
  hasMore: true,
  limit: 10,
  offset: 0
}

=== Test: GET /registrations/{id} ===
Status: 200
...
```

## データベースの準備

### テストデータの投入

テーブルにデータが無い場合は、以下のようなSQLでテストデータを投入できます：

```sql
INSERT INTO HandsonRegistration (couponCode, email, rpmId, handsonEmail, upgraded, active, createdAt)
VALUES
  ('COUPON123', 'user1@example.com', 12345, 'handson1@example.com', false, true, NOW()),
  ('COUPON456', 'user2@example.com', 12346, 'handson2@example.com', false, true, NOW()),
  ('COUPON789', 'user3@example.com', 12347, 'handson3@example.com', true, true, NOW()),
  ('COUPON000', 'user4@example.com', 12348, 'handson4@example.com', false, false, NOW());
```

### テーブルの作成

テーブルが存在しない場合：

```sql
CREATE TABLE IF NOT EXISTS HandsonRegistration (
  id INT AUTO_INCREMENT PRIMARY KEY,
  couponCode VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  rpmId INT NOT NULL,
  handsonEmail VARCHAR(255) NOT NULL,
  upgraded BOOLEAN DEFAULT false,
  active BOOLEAN DEFAULT true,
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_couponCode (couponCode),
  INDEX idx_couponCode_email (couponCode, email)
);
```

## トラブルシューティング

### データベース接続エラー

```
Error: Can't reach database server at `localhost:3306`
```

**解決策:**
- MySQLサーバーが起動しているか確認
- 接続情報（ユーザー名、パスワード、ポート）が正しいか確認
- `mysql -u gamedayuser -p -h localhost` で接続テスト

### Prismaクライアントエラー

```
Error: @prisma/client did not initialize yet
```

**解決策:**
```bash
npm run prisma:generate
```

### ts-nodeが見つからない

```
Error: Cannot find module 'ts-node'
```

**解決策:**
```bash
npm install
```

## カスタムテストの追加

`src/test-local.ts`を編集して、独自のテストケースを追加できます：

```typescript
async function myCustomTest() {
  console.log('\n=== My Custom Test ===');
  const event = createTestEvent('/registrations', {
    email: 'specific@example.com',
  });

  try {
    const response = await handler(event);
    console.log('Response:', JSON.parse(response.body));
  } catch (error) {
    console.error('Error:', error);
  }
}

// main関数内に追加
async function main() {
  // ... 既存のテスト
  await myCustomTest();
  // ...
}
```

## デバッグモード

より詳細なログを表示するには：

```bash
export LOG_LEVEL="debug"
npm run dev
```

## 参考

- [Prisma Documentation](https://www.prisma.io/docs/)
- [AWS Lambda Local Testing](https://docs.aws.amazon.com/lambda/latest/dg/testing-functions.html)
