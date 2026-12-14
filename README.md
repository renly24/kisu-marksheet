# 基数変換マーク演習

[![CI/CD](https://github.com/renly24/kisu-marksheet/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/renly24/kisu-marksheet/actions/workflows/ci-cd.yml)

**▶ アプリを開く: http://e.gmobb.jp/omaesensei/digital/kisu-marksheet/** （GitHub Pages: https://renly24.github.io/kisu-marksheet/）

2進法・10進法・16進法の問題を、共通テスト（旧センター試験）と同じ形式の **マークシート** で解く演習アプリです。

- 解答欄は **0〜9 と a〜f の16択**。問題文の ア・イウ などの空欄に入る1文字ずつを、解答用紙の対応する行に塗りつぶします。
- 問題はすべてテンプレートと乱数から生成する **オリジナル問題** です。毎回ちがう問題が出ます。
- ビルド不要の静的サイト（HTML / CSS / JavaScript のみ）。

## 出題分野

| 大問 | 内容 |
| --- | --- |
| 第1問 基数変換 | 2進⇔10進、10進⇔16進、2進⇔16進、2進小数→10進（発展） |
| 第2問 2進数の演算 | 加算・減算、論理シフト、AND / OR / XOR（標準〜）、2の補数（標準〜） |
| 第3問 情報量とデータ量 | ビット数と表せるパターン数、色数、画像のデータ量、音声のデータ量（発展） |

難易度（基礎・標準・発展）、問題数（3 / 5 / 10 / 15）、出題分野を選べます。

## 操作

- 楕円をクリック（タップ）でマーク。もう一度クリックで消去。
- キーボード：行を選んで `0`〜`9` `a`〜`f` でマークして次の行へ。`↑` `↓` で行移動、`←` `→` で選択肢を移動、`Backspace` で消去。
- 問題文の空欄をクリックすると、解答用紙の該当行へ移動します。
- スマートフォンでは解答用紙が画面下部に固定され、「たたむ／ひらく」で切り替えられます。
- 制限時間はありません。経過時間を表示し、採点時に解答時間として記録します。
- 「採点する」で解答欄（例：アイ）単位で採点し、100点満点に換算。正解の位置が赤丸で示され、各問に解説が付きます。
- 解答途中の状態と成績の履歴はブラウザの localStorage に保存されます。

## 起動

```bash
npm start   # http://localhost:8000 で起動（python3 の簡易サーバー）
```

ES Modules を使っているため、`index.html` をファイルとして直接開くのではなく、HTTP サーバー経由で開いてください。GitHub Pages にそのまま置くこともできます。

## テスト

```bash
npm test
```

問題生成器について、すべての解答が 0-9a-f の1文字ずつで空欄数と一致すること、変換結果が正しいこと、採点が正しいことを検証します。

## CI/CD

`.github/workflows/ci-cd.yml` で GitHub Actions を使っています。

- プルリクエストと `main` への push のたびに `npm test` と構文チェックを実行。
- `main` への push でテストが通ると、`index.html` `style.css` `js/` を GitHub Pages に自動デプロイ。
- `main` への push で、`.github/workflows/deploy-ftp.yml` が FTP サーバーの `digital/kisu-marksheet/` にも FTPS でアップロード（他の教材リポジトリと同じ構成）。公開 URL は http://e.gmobb.jp/omaesensei/digital/kisu-marksheet/ 。
  - 事前に Settings → Secrets and variables → Actions に `FTP_HOST` `FTP_USER` `FTP_PASS` を登録してください（edu-deploy-workflows の「Sync FTP secrets to repositories」で `kisu-marksheet` を指定してコピーもできます）。
- 初回のみ、リポジトリの Settings → Pages → Build and deployment の Source を **GitHub Actions** にしてください。

## ファイル構成

```
index.html          画面
style.css           スタイル（マークシートの見た目を含む）
js/questions.js     問題生成と採点（DOM 非依存）
js/app.js           画面描画・マーク操作・タイマー
test/               node:test によるテスト
```

## ライセンス

MIT
