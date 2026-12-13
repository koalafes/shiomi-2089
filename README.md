# 潮見市 2089 | SHIOMI

運河と海上鉄道のある街を育てる、ブラウザ向けの3D都市シミュレーションです。

![潮見市の夜景と海上鉄道](docs/shiomi-night.jpg)

## 遊ぶ・開発する

- [公開版を遊ぶ](https://shiomi-bay-2089.koalafes.chatgpt.site)
- ローカルでは、このリポジトリをクローンして `dist/index.html` を Chrome または Edge で開きます。WebGL が必要です。ゲームを開くだけなら、ビルドも npm install も不要です。

ゲームの編集対象は `dist/` 内の HTML・CSS・JavaScript です。このリポジトリへの push は公開サイトへの自動デプロイを行いません。

## 変更を出す

1. 最新の `main` から作業ブランチを作ります。
2. ローカルでゲームを開き、変えた操作と、周辺の機能が壊れていないことを確かめます。
3. ブランチを push して、`main` 向けの Pull Request を作ります。変更内容・確認手順・見た目が変わる場合はスクリーンショットを添えてください。

Three.js は同梱されており、ライセンスは [dist/three-LICENSE.txt](dist/three-LICENSE.txt) にあります。

## 3Dモデルの変更

Blender の Python モジュールで建物や車両を生成します。ブラウザは生成済みのメッシュを直接読み込みます。モデルを編集する人だけ Python 3.13 と bpy 5.1.2 が必要です。

リポジトリ直下で次のコマンドを実行します（Windows PowerShell）。

```powershell
python -m venv ..\shiomi-model-env
..\shiomi-model-env\Scripts\python.exe -m pip install bpy==5.1.2
..\shiomi-model-env\Scripts\python.exe tools/city_kit.py
node tools/check-kit.cjs
```

- [tools/city_kit.py](tools/city_kit.py) で形と配色を編集し、再生成した [dist/models.js](dist/models.js) と一緒にコミットします。生成時にシーンを初期化するため、専用の Python プロセスで実行してください。
- `--blend` を付けると、リポジトリの親フォルダに確認用の `ShiomiKit.blend` を出力します。同名のファイルがある場合は上書きします。確認用ファイルを直接編集した内容はスクリプトには戻りません。
- [dist/kit.js](dist/kit.js) はメッシュの復元と光の表現、[dist/view.js](dist/view.js) は配置、着色、アニメーションを担当します。マテリアル名は6桁のRGB値です。先頭の `!` は発光色、`?` は区画ごとに変更できる色です。
- Node.js 18以降で `node tools/check-kit.cjs` を実行すると、スクリプトの構文とモデルの参照・形状データを検査できます。追加パッケージは不要です。

### 見た目を変更したときの確認

夕方と夜の街を引きで確認し、拡大して屋根・看板・窓を見ます。住宅や商店を増築し、色を変えて再読み込みしてください。列車ボタンから海上橋を選び、車窓と追尾でも建物の見え方を確認します。
