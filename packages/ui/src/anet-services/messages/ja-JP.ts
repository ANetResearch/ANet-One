/** ANet ページ「サービス」「モデル」セクションの日本語文言。 */
export const anetServicesMessagesJaJP: Record<string, string> = {
  "anetLink.section.overview": "概要",
  "anetServices.section.services": "サービス",
  "anetServices.section.models": "モデル",
  "anetServices.checking": "ANet Local に接続しています",
  "anetServices.loading": "読み込み中",
  "anetServices.change.failed":
    "変更を ANet Local に送信できませんでした。もう一度お試しください。",

  "anetServices.offline.notInstalled.title": "ANet Local を利用できません",
  "anetServices.offline.notInstalled.description":
    "このコンピューターに ANet Local が見つからないか、ローカルインターフェースがオフになっています。ここに表示されるサービスとローカルモデルは ANet Local が提供します。バージョン 0.2.0 以降はローカルインターフェースが既定でオンです。",
  "anetServices.offline.unsupported.title": "このシステムでは ANet Local を利用できません",
  "anetServices.offline.unsupported.description":
    "ANet Local は macOS で動作します。サービスとローカルモデルは ANet Local を実行している Mac で管理します。",
  "anetServices.offline.unavailable.title": "ANet Local が応答しません",
  "anetServices.offline.unavailable.description":
    "ANet Local のローカルインターフェースは存在しますが、応答がありません。ANet Local が終了したか、起動中の可能性があります。",
  "anetServices.offline.reason": "理由：{reason}（{detail}）",
  "anetServices.offline.failure.connection-failed": "接続に失敗しました",
  "anetServices.offline.failure.timeout": "時間内に応答がありません",
  "anetServices.offline.failure.bad-response": "想定外の応答です",
  "anetServices.offline.failure.core-error": "ANet Local がエラーを報告しました",
  "anetServices.offline.recheck": "再確認",

  "anetServices.older.notice":
    "インストールされている ANet Local（{version}）はローカルコアインターフェース 1.0 より前のものです。指定ユーザー、制限、呼び出し元別の使用量、ノードのセットアップは ANet Local の更新後に利用できます。",
  "anetServices.older.unknownVersion": "バージョン不明",
  "anetServices.readOnly": "ANet Local の設定はコンピューター本体でのみ変更できます。",
  "anetServices.older.action":
    "インストールされている ANet Local はこの変更に対応していません。ANet Local の更新後に利用できます。",

  "anetServices.confirm.cancel": "キャンセル",
  "anetServices.confirm.public.title": "{service} をすべてのユーザーに提供",
  "anetServices.confirm.public.consequence":
    "すべての ANet ユーザーが、他の ANet ユーザー向けの制限の範囲内で、このコンピューターのこのサービスを呼び出せるようになります。",
  "anetServices.confirm.public.action": "すべてのユーザーに提供",
  "anetServices.confirm.revoke.title": "{name} のアクセスを取り消す",
  "anetServices.confirm.revoke.consequence":
    "{name} はこのコンピューターの {service} を呼び出せなくなります。",
  "anetServices.confirm.revoke.action": "取り消す",
  "anetServices.confirm.select.title": "{model} に切り替える",
  "anetServices.confirm.select.consequence":
    "実行中のローカルモデルは停止します。これを使う呼び出しは新しいモデルが起動するまで待機します。",
  "anetServices.confirm.select.action": "モデルを切り替える",

  "anetServices.inference.title": "ローカル推論",
  "anetServices.inference.description":
    "ANet Local がこのコンピューターで実行する大規模言語モデルです。モデルの選択とダウンロードは「モデル」で行います。",
  "anetServices.inference.state.absent": "未インストール",
  "anetServices.inference.state.installing": "インストール中",
  "anetServices.inference.state.installed": "停止中",
  "anetServices.inference.state.starting": "起動中",
  "anetServices.inference.state.running": "実行中",
  "anetServices.inference.state.failed": "失敗",
  "anetServices.inference.phase.environment": "実行環境を作成しています",
  "anetServices.inference.phase.runtime": "MLX ランタイムをインストールしています",
  "anetServices.inference.phase.download": "モデルをダウンロードしています",
  "anetServices.inference.phase.loading": "モデルを読み込んでいます",
  "anetServices.inference.model": "モデル：{model}（{size}）",
  "anetServices.inference.noModel": "モデルが選択されていません",
  "anetServices.inference.start": "起動",
  "anetServices.inference.stop": "停止",
  "anetServices.inference.install": "インストール",
  "anetServices.inference.failure": "ANet Local が報告した理由：{detail}",
  "anetServices.inference.startAtLogin": "ログイン時に起動",
  "anetServices.inference.startAtLogin.description":
    "ANet Local の起動時に選択したモデルを読み込みます。オンにすると、ANet Local もログイン時に開くよう設定されます。",
  "anetServices.inference.startAtLogin.headless":
    "ANet Local の起動時に選択したモデルを読み込みます。",
  "anetServices.inference.chatUsesLocal": "チャットサービスにローカルモデルを使用",
  "anetServices.inference.chatUsesLocal.description":
    "チャットサービスのエンジンを設定します。オフにすると、準備ができている最初の別のエンジンが選択されます。",
  "anetServices.inference.chatUsesLocal.unavailable":
    "この ANet Local のチャットサービスはローカルモデルを提供していません。",

  "anetServices.node.title": "ANet で提供",
  "anetServices.node.description":
    "このコンピューターの anet ノードです。指定ユーザーまたはすべてのユーザーと共有するサービスは、このノードを通じて提供されます。",
  "anetServices.node.state": "ノード",
  "anetServices.node.state.online": "実行中、登録済み",
  "anetServices.node.state.connecting": "実行中、hub に接続中",
  "anetServices.node.state.running": "実行中、未登録",
  "anetServices.node.state.stopped": "停止中",
  "anetServices.node.aid": "ノード AID",
  "anetServices.node.noAid": "ID はまだありません",
  "anetServices.node.hub": "Hub",
  "anetServices.node.hub.registered": "登録済み",
  "anetServices.node.hub.connecting": "接続中",
  "anetServices.node.hub.unregistered": "未登録",
  "anetServices.node.hub.none": "hub が設定されていません",
  "anetServices.node.offered": "提供中の機能",
  "anetServices.node.setup": "セットアップしてオンラインにする",
  "anetServices.node.setupRunning": "セットアップ中",
  "anetServices.node.setupAgain": "再度セットアップ",
  "anetServices.node.setupComplete": "すべての手順が完了し、ノードは ANet でオンラインです。",
  "anetServices.node.setupIncomplete":
    "完了していない手順があります。各手順に必要な対応を以下に示します。",
  "anetServices.node.copyCommand": "コマンドをコピー",
  "anetServices.node.commandCopied": "コマンドをコピーしました",
  "anetServices.node.setupOlder":
    "ANet One からノードをセットアップするには、新しい ANet Local が必要です。ノードは ANet Local でセットアップできます。",
  "anetServices.node.outcome.ok": "準備済み",
  "anetServices.node.outcome.done": "完了",
  "anetServices.node.outcome.needs_action": "対応が必要",
  "anetServices.node.outcome.failed": "失敗",
  "anetServices.node.outcome.skipped": "スキップ",
  "anetServices.node.step.installed": "anet のインストール",
  "anetServices.node.step.identity": "ID",
  "anetServices.node.step.hub": "hub への登録",
  "anetServices.node.step.running": "ノードの実行",
  "anetServices.node.step.capabilities": "機能の宣言",
  "anetServices.node.reason.anet_not_installed":
    "このコンピューターに anet コマンドがインストールされていません。",
  "anetServices.node.reason.hub_required":
    "このノードはまだ hub に参加していません。以下にノード名と hub のアドレスを入力してください。",
  "anetServices.node.reason.name_required":
    "hub に参加するには、以下にこのノードの名前を入力してください。",
  "anetServices.node.reason.bad_hub": "hub のアドレスは https アドレスである必要があります。",
  "anetServices.node.reason.bad_name": "ノード名は 1～64 文字である必要があります。",
  "anetServices.node.reason.hub_pending":
    "ノードは hub に参加し、承認を待っています。承認されると自動的に完了します。",
  "anetServices.node.reason.hub_admission_pending":
    "この hub は AID でノードを承認します。以下の行を hub の運営者に送付してください。承認されると自動的に完了します。",
  "anetServices.node.reason.node_not_running": "anet ノードを起動できませんでした。",
  "anetServices.node.hubForm.description":
    "hub に参加すると、このノードに ANet からアクセスできるようになります。ノード名と hub のアドレスを入力してください。",
  "anetServices.node.hubForm.name": "ノード名",
  "anetServices.node.hubForm.hub": "hub のアドレス",
  "anetServices.node.hubForm.hint": "名前は 1～64 文字、hub のアドレスは https アドレスです。",
  "anetServices.node.hubForm.nameInvalid":
    "ノード名は制御文字を含まない 1～64 文字である必要があります。",
  "anetServices.node.hubForm.hubInvalid": "hub のアドレスは https アドレスである必要があります。",
  "anetServices.node.hubForm.submit": "hub に参加して続行",

  "anetServices.list.title": "サービス",
  "anetServices.list.description":
    "各サービスは ANet Local で実行されます。変更は ANet Local に送信され、表示される値は ANet Local から読み直したものです。",
  "anetServices.list.empty": "ANet Local はサービスを報告していません。",
  "anetServices.service.off": "オフ",
  "anetServices.service.ready": "準備完了",
  "anetServices.service.notReady": "準備ができていません",
  "anetServices.service.enable": "{service} を提供",
  "anetServices.service.expand": "{service} の設定を表示",
  "anetServices.service.collapse": "{service} の設定を隠す",
  "anetServices.service.note": "ANet Local の報告：{note}",
  "anetServices.service.engine": "エンジン",
  "anetServices.service.engineNotReady": "{engine}（準備ができていません）",
  "anetServices.service.scope": "共有",
  "anetServices.service.voice.title": "音声会話",
  "anetServices.service.voice.summary":
    "1 回の音声のやり取り：認識、意図判定、回答、文ごとの読み上げ。",
  "anetServices.service.chat.title": "チャットモデル",
  "anetServices.service.chat.summary": "設定された大規模言語モデルで質問に答え、会話します。",
  "anetServices.service.summarize.title": "要約と ToDo",
  "anetServices.service.summarize.summary": "文字起こしや長文をタイトル、要約、ToDo にまとめます。",
  "anetServices.service.vision.title": "画像理解",
  "anetServices.service.vision.summary": "マルチモーダルモデルが画像を説明し、質問に答えます。",
  "anetServices.service.asr.title": "音声認識",
  "anetServices.service.asr.summary":
    "音声をテキストに変換します。このコンピューターでの認識はネットワークを使用しません。",
  "anetServices.service.tts.title": "音声合成",
  "anetServices.service.tts.summary":
    "テキストを 16 kHz の音声に変換します。このコンピューターでの合成はネットワークを使用しません。",
  "anetServices.service.intent.title": "意図認識",
  "anetServices.service.intent.summary":
    "文がメモ、リマインダー、想起、会話、タスク、返信、コマンドのどれかを判定します。",
  "anetServices.service.embed.title": "テキスト埋め込み",
  "anetServices.service.embed.summary":
    "このコンピューターで文ベクトルを計算し、検索とクラスタリングに使います。",
  "anetServices.service.memory.title": "パーソナルメモリー",
  "anetServices.service.memory.summary":
    "メモと出来事を保存し、質問で検索します。データはこのコンピューターにのみ保存されます。",
  "anetServices.service.recordings.title": "録音の保存",
  "anetServices.service.recordings.summary":
    "カードの録音と添付ファイルをコンテンツアドレスで保存します。データはこのコンピューターにのみ保存されます。",
  "anetServices.engine.minimax": "MiniMax",
  "anetServices.engine.mlx": "ローカルモデル（MLX）",
  "anetServices.engine.openai": "OpenAI 互換インターフェース",
  "anetServices.engine.apple": "このコンピューター（Apple）",
  "anetServices.engine.local": "ローカルモデル",
  "anetServices.engine.network": "ANet ネットワーク",
  "anetServices.engine.pipeline": "ローカルパイプライン",
  "anetServices.scope.mine": "自分のカードのみ",
  "anetServices.scope.mine.description":
    "所有者がペアリングした ANet Card だけがこのサービスを呼び出せます。",
  "anetServices.scope.people": "指定ユーザー",
  "anetServices.scope.people.description":
    "所有者のカードと、「指定ユーザー」に登録された ANet ユーザー。",
  "anetServices.scope.public": "すべてのユーザー",
  "anetServices.scope.public.description":
    "すべての ANet ユーザー。他の ANet ユーザー向けの制限が適用されます。",
  "anetServices.scope.personalData":
    "このサービスは個人データを扱います。ANet Local はすべてのユーザーには提供しません。",

  "anetServices.grants.title": "指定ユーザー",
  "anetServices.grants.older": "指定ユーザーの管理には新しい ANet Local が必要です。",
  "anetServices.grants.scopeHint":
    "指定ユーザーがこのサービスを呼び出せるのは、共有が「指定ユーザー」の場合のみです。",
  "anetServices.grants.empty": "指定ユーザーはいません。",
  "anetServices.grants.status.active": "有効",
  "anetServices.grants.status.disabled": "無効",
  "anetServices.grants.status.expired": "{date} に期限切れ",
  "anetServices.grants.status.active.short": "許可は有効",
  "anetServices.grants.status.disabled.short": "許可は無効",
  "anetServices.grants.status.expired.short": "許可は期限切れ",
  "anetServices.grants.noExpiry": "{state}、期限なし",
  "anetServices.grants.expires": "{state}、{date} に期限切れ",
  "anetServices.grants.ownLimits": "個別の制限",
  "anetServices.grants.enable": "{name} を許可",
  "anetServices.grants.limits": "制限",
  "anetServices.grants.revoke": "取り消す",
  "anetServices.grants.ownLimits.on": "このユーザーには個別の制限があります。",
  "anetServices.grants.ownLimits.off":
    "このユーザーには他の ANet ユーザー向けの制限が適用されています。保存すると個別の制限になります。",
  "anetServices.grants.ownLimits.save": "個別の制限を保存",
  "anetServices.grants.ownLimits.clear": "他の ANet ユーザー向けの制限を使用",
  "anetServices.grants.aid": "AID",
  "anetServices.grants.aidPlaceholder": "bafy…",
  "anetServices.grants.label": "ラベル",
  "anetServices.grants.expiry": "有効期限",
  "anetServices.grants.expiry.never": "期限なし",
  "anetServices.grants.expiry.day": "1 日",
  "anetServices.grants.expiry.days": "{days} 日",
  "anetServices.grants.add": "追加",
  "anetServices.grants.invalidAid": "AID は bafy で始まり、41～128 文字の英数字です。",
  "anetServices.grants.duplicate": "このユーザーはすでに登録されています。",
  "anetServices.grants.labelTooLong": "ラベルが 60 文字を超えています。",

  "anetServices.limits.title": "制限",
  "anetServices.limits.older": "制限には新しい ANet Local が必要です。",
  "anetServices.limits.class.card": "自分のカード",
  "anetServices.limits.class.peer": "他の ANet ユーザー",
  "anetServices.limits.perCallerPerMinute": "呼び出し元ごと・直近 60 秒",
  "anetServices.limits.perCallerPerDay": "呼び出し元ごと・直近 24 時間",
  "anetServices.limits.totalPerMinute": "全呼び出し元の合計・直近 60 秒",
  "anetServices.limits.concurrent": "同時呼び出し・全呼び出し元の合計",
  "anetServices.limits.hint":
    "0 は制限なしを表します。各期間は移動ウィンドウで、直近 60 秒または直近 24 時間の呼び出しを数えます。",
  "anetServices.limits.invalid": "各制限は 0 から 1,000,000 までの整数です。",
  "anetServices.limits.save": "保存",
  "anetServices.limits.reset": "既定値に戻す",

  "anetServices.usage.title": "過去 24 時間",
  "anetServices.usage.older": "呼び出し元別の使用量には新しい ANet Local が必要です。",
  "anetServices.usage.calls24h": "呼び出し：{count}",
  "anetServices.usage.empty": "過去 24 時間に呼び出しはありません。",
  "anetServices.usage.totals":
    "呼び出し：{calls} · 失敗：{failures} · 拒否：{refused} · 制限超過：{limited}",
  "anetServices.usage.caller": "呼び出し元",
  "anetServices.usage.calls": "呼び出し",
  "anetServices.usage.failures": "失敗",
  "anetServices.usage.refused": "拒否",
  "anetServices.usage.limited": "制限超過",
  "anetServices.usage.avgMs": "平均ミリ秒",
  "anetServices.usage.kind.card": "ANet Card",
  "anetServices.usage.kind.peer": "ANet ユーザー",
  "anetServices.usage.kind.local": "このコンピューター",

  "anetServices.try.title": "このコンピューターで試す",
  "anetServices.try.input": "送信するテキスト",
  "anetServices.try.placeholder": "テキストを入力",
  "anetServices.try.run": "実行",
  "anetServices.try.hint": "このコンピューターとして 1 回実行します。結果は保存されません。",
  "anetServices.try.tooLong": "テキストが {max} 文字を超えています。",
  "anetServices.try.duration": "{ms} ミリ秒",
  "anetServices.try.intent": "意図：{mode}（信頼度 {confidence}）",
  "anetServices.try.embedding": "ベクトル：{count}、次元 {dimension}",

  "anetServices.refusal.personal_data_not_public":
    "ANet Local は個人データを扱うサービスをすべてのユーザーには提供しません。",
  "anetServices.refusal.bad_scope": "ANet Local はこの共有設定を受け付けませんでした。",
  "anetServices.refusal.bad_engine": "このエンジンはこのサービスでは利用できません。",
  "anetServices.refusal.bad_limits":
    "ANet Local はこの制限を受け付けませんでした。各制限は 0 から 1,000,000 までの整数です。",
  "anetServices.refusal.bad_model": "ANet Local はこのモデルを認識していません。",
  "anetServices.refusal.not_installed": "ローカルモデルがインストールされていません。",
  "anetServices.refusal.no_such_grant": "このユーザーは登録されていません。一覧を読み直しました。",
  "anetServices.refusal.bad_grants": "ANet Local は指定ユーザーの一覧を受け付けませんでした。",
  "anetServices.refusal.duplicate_grant": "このユーザーはすでに登録されています。",
  "anetServices.refusal.too_many_grants":
    "1 つのサービスに登録できる指定ユーザーは最大 500 人です。",
  "anetServices.refusal.aid_required": "AID が必要です。",
  "anetServices.refusal.bad_aid":
    "ANet Local はこの AID を受け付けませんでした。AID は bafy で始まり、41～128 文字の英数字です。",
  "anetServices.refusal.bad_label":
    "ANet Local はこのラベルを受け付けませんでした。ラベルは 60 文字以内です。",
  "anetServices.refusal.bad_expires_at": "ANet Local はこの有効期限を受け付けませんでした。",
  "anetServices.refusal.bad_enabled":
    "ANet Local はこのユーザーの状態の変更を受け付けませんでした。",
  "anetServices.refusal.no_such_service": "ANet Local はこのサービスを提供しなくなりました。",
  "anetServices.refusal.provider_not_configured":
    "このエンジンのモデルプロバイダーは ANet Local で設定されていません。",
  "anetServices.refusal.engine_unavailable": "エンジンは現在利用できません。",
  "anetServices.refusal.engine_failed": "エンジンがエラーを報告しました。",
  "anetServices.refusal.no_such_action":
    "現在の動作モードの ANet Local はこの操作に対応していません。",
  "anetServices.refusal.node_not_running": "anet ノードが実行されていません。",
  "anetServices.refusal.not_allowed":
    "このサービスの共有設定ではこの呼び出しは許可されていません。",
  "anetServices.refusal.grant_expired": "この呼び出し元の許可は期限切れです。",
  "anetServices.refusal.rate_limited":
    "このサービスの制限に達しました。{seconds} 秒後に再度呼び出せます。",
  "anetServices.refusal.rate_limited.later":
    "このサービスの制限に達しました。しばらくしてから再度呼び出してください。",
  "anetServices.refusal.unexpected_result": "ANet Local が想定外の形式の結果を返しました。",
  "anetServices.refusal.other": "ANet Local はこの変更を受け付けませんでした（{code}）。",

  "anetServices.models.title": "ローカルモデル",
  "anetServices.models.description":
    "ANet Local がこのコンピューターで実行できるモデルです。ダウンロードと選択は ANet Local が行います。",
  "anetServices.models.source": "ダウンロード元",
  "anetServices.models.sourceUnknown": "未設定",
  "anetServices.models.source.modelscope": "ModelScope",
  "anetServices.models.source.huggingface": "Hugging Face ミラー",
  "anetServices.models.verify":
    "ダウンロード元が SHA-256 チェックサムを公開している場合、各ファイルはそれで検証されます。ModelScope はチェックサムを提供しています。",
  "anetServices.models.empty": "ANet Local にモデルはありません。",
  "anetServices.models.selected": "選択中",
  "anetServices.models.meta": "ダウンロード {size} · メモリ約 {memory} GB",
  "anetServices.models.state.installed": "インストール済み",
  "anetServices.models.state.notInstalled": "未インストール",
  "anetServices.models.state.downloading": "ダウンロード中",
  "anetServices.models.download": "ダウンロード",
  "anetServices.models.select": "選択",

  "anetServices.providers.title": "ANet Local のモデルプロバイダー",
  "anetServices.providers.description":
    "ANet One はプロバイダーが設定済みかどうかだけを表示します。ANet One はプロバイダーのキーを読み取らず、表示も送信もしません。キーは ANet Local で管理します。",
  "anetServices.providers.empty": "ANet Local はプロバイダーを報告していません。",
  "anetServices.providers.configured": "設定済み",
  "anetServices.providers.notConfigured": "未設定",
  "anetServices.providers.open": "ANet Local で「モデル」を開く",
  "anetServices.providers.openUnavailable":
    "ANet Local はウィンドウを開けませんでした。ウィンドウなしで実行されている可能性があります。",
};
