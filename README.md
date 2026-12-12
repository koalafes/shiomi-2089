# 潮見市 2089 | SHIOMI

運河と海上鉄道のある街を育てる、ブラウザ向けの3D都市シミュレーションです。

## 遊ぶ・開発する

- [公開版を遊ぶ](https://shiomi-bay-2089.koalafes.chatgpt.site)
- ローカルでは、このリポジトリをクローンして `dist/index.html` を Chrome または Edge で開きます。WebGL が必要です。ゲームを開くだけなら、ビルドも npm install も不要です。

ゲームの編集対象は `dist/` 内の HTML・CSS・JavaScript です。このリポジトリへの push は公開サイトへの自動デプロイを行いません。

## 変更を出す

1. 最新の `main` から作業ブランチを作ります。
2. ローカルでゲームを開き、変えた操作と、周辺の機能が壊れていないことを確かめます。
3. ブランチを push して、`main` 向けの Pull Request を作ります。変更内容・確認手順・見た目が変わる場合はスクリーンショットを添えてください。

Three.js は同梱されており、ライセンスは [dist/three-LICENSE.txt](dist/three-LICENSE.txt) にあります。
