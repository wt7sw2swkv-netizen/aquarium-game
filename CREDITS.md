# 素材クレジット

## 背景写真（Wikimedia Commons／生成AI）

各エリアの背景は Wikimedia Commons の写真を使用しています。ライセンス条件に従い、作者・ライセンス・出典を明記します。

- `assets/bg/river.jpg`（river）: 上半分は File:Oirase Mountain stream - panoramio.jpg — Ocavis Leechroot / CC BY 3.0 / https://commons.wikimedia.org/wiki/File:Oirase_Mountain_stream_-_panoramio.jpg 、下半分（水中）は生成AIの淡水背景を合成した分割水面の水槽背景（森だけで水面がなかったため）
- `assets/bg/fresh.jpg`（fresh）: 生成AIで作成した実写風の淡水水槽背景（水際の草地と水中の水草・砂底。旧Amazonia写真は木だらけで水槽らしくなかったため差し替え）
- `assets/bg/coral.jpg`（coral）: File:Underwater photo of coral reef.jpg — Jerry Reid, U.S. Fish and Wildlife Service / Public domain / https://commons.wikimedia.org/wiki/File:Underwater_photo_of_coral_reef.jpg
- `assets/bg/pacific.jpg`（pacific）: 生成AIで作成した実写風の太平洋水槽背景（v32で再生成: 水面からのゴッドレイ、火山岩の岩礁、コースティクスの砂底、漂うマリンスノー。人・魚・ダイバーなし）
- `assets/bg/deep.jpg`（deep）: 生成AIで作成した実写風の深海熱水噴出孔背景（旧ファイルがイラストだったため差し替え）
- `assets/bg/arctic.jpg`（arctic）: File:Iceberg in the Arctic with its underside exposed.jpg — AWeith / CC BY-SA 4.0 / https://commons.wikimedia.org/wiki/File:Iceberg_in_the_Arctic_with_its_underside_exposed.jpg
- `assets/bg/antarctic.jpg`（antarctic）: 生成AIで作成した実写風の屋内水族館ペンギン展示背景（v42で再生成: 天井照明と氷壁の壁画、人工岩と雪の斜面、展示プールの水面と水中。海・空・水平線・遠景の氷山なし。ペンギン・人なし）

## 生き物・飾りスプライト（生成画像）

`assets/sprites/*.webp` は生成AIで作成した実写風画像をマゼンタ背景で切り抜いたものです。サイト上の写真は使用していません。
143種すべてに種ごとの専用スプライトがあります（ペンギン6種は陸上・遊泳の2姿）。近縁種の使い回し・色調違い表示はしません。クリオネはクラゲではなく翼足類の姿です。頭・尾・ひれ・脚・触手・触角が画像端で切れていた種（アザラシ類の尻尾など）は全身が入る素材に差し替え、全種に透明余白を付けました。
元シートは `assets/gen/` に保管しています。

## その他

アイコン・音声・描画素材は生成または自作です。

- 来館者・トレーナー・追加の生き物スプライト（visitor-0〜7、trainer-*、river/fresh/coral/pacific/arctic/antarctic の追加種）: 生成AIで作成した実写風素材を切り抜いたもの。実在の人物・写真ではありません。
- 水槽前・通路の来館者（visitor-back-0〜7）: 生成AIで作成した後ろ姿の実写風素材を切り抜いたもの。実在の人物・写真ではありません。
- 満腹シャチ（`assets/sprites/manpuku-orca.webp`）: 生成AIで作成した、座って丸く膨らんだ白いお腹を見せるふわふわのぬいぐるみ素材をマゼンタ背景で切り抜いたもの。黒い背中、白い目の横の模様、小さな目を含みます。
- 売店の満腹シャチぬいぐるみ（`assets/shop/manpuku-orca-plush.jpg`）: 生成AIで作成した実写風の売店商品写真。実在の商品・店舗の写真ではありません。
- 売店の商品（`assets/shop/*.webp`）: 実在の水族館ショップの商品（満腹シャチ／も〜っと満腹シャチ／満腹シャチミニ ボールチェーン／ふわふわマゼランペンギン／バンドウイルカぬいぐるみ／ゴマフアザラシぬいぐるみ／シャチのマスコットぬいぐるみ／ムキムキシャチ／オルカサブレ）の価格帯を参考に、生成AIで作成した実写風の商品素材をマゼンタ背景で切り抜いたもの。公式サイト・ショップの写真そのものは使用していません。
- 飾り全22種（`assets/sprites/decor-d0.webp`〜`decor-d21.webp`）: 生成AIで作成した実写風素材（サンゴ・岩・流木・水草・貝殻・宝箱・沈没船・トンネル・アーチ・イソギンチャク・海藻・砂山・氷山・雪だるま・滝・橋・灯台・気泡柱・光の柱・洞窟・柱・ボール）をマゼンタ背景で切り抜いたもの。実写写真そのものではありません。水槽内・歩行ビュー・飾り一覧で同じ素材を使います。
- 車・車内（ハンドル・ダッシュボード・メーター・ミラー）・街並み・道路・建物・海岸・船・海・釣りの竿と浮き・店内・水中・412号室の満腹シャチソファ: ウェブサイトの写真は使用せず、ゲーム内の描画（Canvas。素材感・光・影・反射・奥行きを付けた実写寄りの描画）と上記生成素材で表現しています。実写写真そのものではありません。実在の施設・店舗・地名は使用せず、看板は架空名です。
- 車内コクピット（`assets/sprites/car-cockpit.webp`）、船の操船席（`assets/sprites/boat-helm.webp`）、釣りの竿と手（`assets/sprites/fishing-rod.webp`）、素潜りの海中背景（`assets/bg/dive-reef.webp`）: 生成AIで作成した実写風素材。マゼンタ背景で切り抜いた前景素材と、海中背景素材です。ウェブサイトの写真は使用しておらず、実写写真そのものではありません。元画像は `assets/gen/` に保管しています。
- 街並み・道路・海面・砂浜の質感（`assets/sprites/tex-facade.webp`、`tex-asphalt.webp`、`tex-sea.webp`、`tex-sand.webp`）: 生成AIで作成した実写風テクスチャ素材を切り分けたもの。ウェブサイトの写真は使用しておらず、実写写真そのものではありません。
- 車の外観（`car-blue-side/front/rear`、`car-white-side`、`car-silver-side`、`car-red-side`）、船の外観（`boat-side/front/rear`）、街路樹・ヤシ・雲・ビーチパラソル・街灯（`tree-street`、`tree-palm`、`cloud-big`、`cloud-wispy`、`beach-parasol`、`street-lamp`）、建物ファサード4種（`tex-facade-0`〜`tex-facade-3`）: 生成AIで作成した実写風素材をマゼンタ背景で切り抜いたもの。ウェブサイトの写真は使用しておらず、実写写真そのものではありません。実在の車種・船名・施設名・地名は表示していません。
- 釣りの連打時の竿のしなり・リールの光、車のへこみ・傷・煙・フロントガラスのひび: 上記生成素材の上にゲーム内描画（Canvas）で重ねた表現です。ウェブサイトの写真は使用しておらず、実写写真そのものではありません。

- v72の画質・操作・表示の調整では新しい素材は追加していません。車・船・街・海・釣り・素潜りの見た目は、上記の生成した実写風素材とゲーム内描画（Canvas）の組み合わせです。ウェブサイトの写真は使用しておらず、実写写真そのものではありません。

- 音（v73）: 車のエンジン・ロードノイズ・ブレーキ・衝突、船のエンジン・航跡・船体の水音、素潜りの水中音・泡・泳ぐ音・息継ぎ、街のざわめき・通行人の声の気配・遠くの車、砂浜と浅瀬と桟橋の足音、ドルフィンラグーンのプールの水音と歩く音、ショーのイルカの笛音とクリック音、シャチのパルス音と噴気、満腹シャチのあくび・もぐもぐ・げっぷ・しゃっくり・寝息、おまかせパフォーマンスの生き物ごとの鳴き声は、すべてWebAudioで合成した音です。録音素材は使用しておらず、実録音ではありません。
- 雲（v73）: 上記の生成した実写風の雲素材を、画面端で切れないようフェードさせながら表示します。木の素材の切り抜きには透明余白があり、端で切れていません。
- 友達と出会う機能（v76）: PeerJS（MIT License）の公開シグナリングサーバーで端末同士をつなぎ、位置・名前・姿・スタンプはWebRTCで端末同士が直接送り合います。アカウント登録は不要です。合言葉そのものは送らず、ハッシュ化した部屋IDだけを使います。
