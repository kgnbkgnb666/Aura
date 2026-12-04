const translations: Record<string, string[]> = {
  "上一页": ["上一頁", "Previous", "前へ"],
  "下一页": ["下一頁", "Next", "次へ"],
  "重播演示": ["重播示範", "Replay demo", "デモを再生"],
  "开始": ["開始", "Start", "開始"],
  "结束": ["結束", "Stop", "終了"],
  "嗯，明天下午三点开会": ["嗯，明天下午三點開會", "Um, let's meet tomorrow at three", "ええと、明日の午後3時に会議です"],
  "明天下午三点开会。": ["明天下午三點開會。", "Let's meet tomorrow at 3 p.m.", "明日の午後3時に会議です。"],
  "周三下午开会。": ["週三下午開會。", "The meeting is Wednesday afternoon.", "水曜の午後に会議です。"],
  "把周三改成周四": ["把週三改成週四", "Change Wednesday to Thursday", "水曜を木曜に変えて"],
  "周四下午开会。": ["週四下午開會。", "The meeting is Thursday afternoon.", "木曜の午後に会議です。"],
  "谢谢你的帮助": ["謝謝你的幫助", "Gracias por tu ayuda", "手伝ってくれてありがとう"],
  "使用教程": ["使用教學", "Quick guide", "使い方"],
  "语音听写": ["語音聽寫", "Dictation", "音声入力"],
  "选区改写": ["選取範圍改寫", "Rewrite a selection", "選択範囲の書き換え"],
  "把光标放进输入框，按一次开始说话，再按一次结束。": ["將游標放在輸入框，按一次開始說話，再按一次結束。", "Place the cursor in a text field. Press once to speak and again to finish.", "入力欄にカーソルを置き、一度押して話し、もう一度押して終了します。"],
  "先选中文字，再按快捷键说出修改要求，按同一快捷键结束。": ["先選取文字，再按快捷鍵說出修改要求，按同一快捷鍵結束。", "Select text, press the shortcut and say what to change. Press it again to finish.", "文章を選択し、ショートカットを押して変更内容を話します。もう一度押して終了します。"],
  "按一次开始，按同一组合键结束。目标语言在设置里选择。": ["按一次開始，按同一組合鍵結束。目標語言可在設定中選擇。", "Press once to start and again to finish. Choose the target language in Settings.", "一度押して開始し、もう一度押して終了します。翻訳先の言語は設定で選びます。"],
  "跳过": ["略過", "Skip", "スキップ"],
  "开始使用": ["開始使用", "Get started", "はじめる"],
  "编辑词条": ["編輯詞條", "Edit word", "単語を編集"],
  "显示密钥": ["顯示金鑰", "Show API key", "API キーを表示"],
  "隐藏密钥": ["隱藏金鑰", "Hide API key", "API キーを隠す"],
  "导出": ["匯出", "Export", "エクスポート"],
  "实时字幕与转写由千问提供": ["即時字幕與轉錄由千問提供", "Qwen provides live captions and transcription", "リアルタイム字幕と文字起こしは Qwen が担当します"],
  "用于听写润色、翻译和选区改写": ["用於聽寫潤飾、翻譯及選取範圍改寫", "Used for dictation cleanup, translation, and rewriting", "音声入力の整文、翻訳、選択範囲の編集に使用します"],
  "去 AI 味": ["去 AI 味", "Natural writing", "自然な文章に"],
  "用户想消除套话、改得更自然、像本人写的。": ["使用者希望刪除套話，讓文字更自然、更像本人。", "Remove stock phrases and keep the writer’s own voice.", "定型句を減らし、書き手自身の自然な文体に整えます。"],
  "自定义": [
    "自訂",
    "Custom",
    "カスタム"
  ],
  "豆包": [
    "豆包",
    "Doubao",
    "Doubao"
  ],
  "服务商提供的 Base URL": [
    "服務商提供的 Base URL",
    "Enter your provider’s base URL",
    "提供元の Base URL を入力"
  ],
  "请填写服务商的有效 URL": [
    "請填寫服務商的有效 URL",
    "Enter a valid provider URL",
    "提供元の有効な URL を入力してください"
  ],
  "请填写模型名称": [
    "請填寫模型名稱",
    "Enter the model ID",
    "モデル ID を入力してください"
  ],
  "语音": [
    "語音",
    "Speech",
    "音声"
  ],
  "文字": [
    "文字",
    "Text",
    "テキスト"
  ],
  "缺少密钥": [
    "缺少金鑰",
    "Key required",
    "キーが必要です"
  ],
  "检查密钥": [
    "檢查金鑰",
    "Check key",
    "キーを確認"
  ],
  "连接失败": [
    "連線失敗",
    "Connection failed",
    "接続失敗"
  ],
  "连接超时": [
    "連線逾時",
    "Timed out",
    "タイムアウト"
  ],
  "录音结束后转写。支持 OpenAI 兼容的音频转录接口。": [
    "錄音結束後轉錄。支援 OpenAI 相容的音訊轉錄介面。",
    "Transcribes after recording using an OpenAI-compatible audio endpoint.",
    "録音後に OpenAI 互換の音声文字起こし API で処理します。"
  ],
  "按下键盘快捷或鼠标按钮": [
    "按下快捷鍵或滑鼠按鈕",
    "Press a shortcut or mouse button",
    "キーまたはマウスボタンを押す"
  ],
  "语音快捷键": [
    "語音快捷鍵",
    "Voice shortcut",
    "音声ショートカット"
  ],
  "语音输入": [
    "語音輸入",
    "Dictation",
    "音声入力"
  ],
  "语音翻译": [
    "語音翻譯",
    "Voice translation",
    "音声翻訳"
  ],
  "轻按开始，再按一次完成。": [
    "按一下開始，再按一下完成。",
    "Press once to record and again to finish.",
    "押すと録音、もう一度押すと完了します。"
  ],
  "说完后将译文输入到光标处。": [
    "說完後將譯文輸入到游標處。",
    "Insert the translation when you finish speaking.",
    "録音を終えると訳文を入力します。"
  ],
  "翻译目标语言": [
    "翻譯目標語言",
    "Translate into",
    "翻訳先の言語"
  ],
  "语音文字预览": [
    "語音文字預覽",
    "Live transcript preview",
    "文字起こしのプレビュー"
  ],
  "在语音条中": [
    "在語音列中",
    "In the voice bar",
    "音声バーに表示"
  ],
  "跟随光标": [
    "跟隨游標",
    "Beside the cursor",
    "カーソルのそばに表示"
  ],
  "录音时看字幕，完成后写入": [
    "錄音時看字幕，完成後寫入",
    "Read along in the bar. Finish to insert.",
    "バーで確認し、録音終了時に入力します。"
  ],
  "在光标处预览，完成后写入": [
    "在游標處預覽，完成後寫入",
    "Preview beside the cursor. Finish to insert.",
    "カーソルのそばで確認し、録音終了時に入力します。"
  ],
  "编辑 Skill": [
    "編輯 Skill",
    "Edit skill",
    "スキルを編集"
  ],
  "新建 Skill": [
    "新增 Skill",
    "New skill",
    "新しいスキル"
  ],
  "名称": [
    "名稱",
    "Name",
    "名前"
  ],
  "何时使用": [
    "何時使用",
    "When to use",
    "使用条件"
  ],
  "改写指令": [
    "改寫指令",
    "Instructions",
    "書き換えの指示"
  ],
  "取消": [
    "取消",
    "Cancel",
    "キャンセル"
  ],
  "保存": [
    "儲存",
    "Save",
    "保存"
  ],
  "新建": [
    "新增",
    "New",
    "新規"
  ],
  "导入": [
    "匯入",
    "Import",
    "インポート"
  ],
  "导出 JSON": [
    "匯出 JSON",
    "Export JSON",
    "JSON をエクスポート"
  ],
  "启用": [
    "啟用",
    "Enabled",
    "有効"
  ],
  "编辑": [
    "編輯",
    "Edit",
    "編集"
  ],
  "删除": [
    "刪除",
    "Delete",
    "削除"
  ],
  "导入文件不能超过 512 KB": [
    "匯入檔案不能超過 512 KB",
    "Maximum file size is 512 KB",
    "ファイルの上限は 512 KB です"
  ],
  "同名 Skill 已存在": [
    "已有同名 Skill",
    "Skill already exists",
    "同名のスキルが存在します"
  ],
  "正在结束测试…": [
    "正在結束測試…",
    "Stopping…",
    "停止中…"
  ],
  "正在打开麦克风…": [
    "正在開啟麥克風…",
    "Opening microphone…",
    "マイクを開始しています…"
  ],
  "测试已结束": [
    "測試已結束",
    "Test ended",
    "テスト終了"
  ],
  "请说话，观察波形是否随声音变化": [
    "請說話，觀察波形是否隨聲音變化",
    "Speak and watch the waveform.",
    "話すと波形が動きます。"
  ],
  "麦克风测试失败": [
    "麥克風測試失敗",
    "Microphone test failed",
    "マイクテストに失敗しました"
  ],
  "麦克风实时音量": [
    "麥克風即時音量",
    "Live microphone level",
    "マイクの入力レベル"
  ],
  "结束测试": [
    "結束測試",
    "Stop test",
    "テストを終了"
  ],
  "右 Alt 开始": [
    "右 Alt 開始",
    "Right Alt to start",
    "右 Alt で開始"
  ],
  "撤销改写": [
    "復原改寫",
    "Undo edit",
    "元に戻す"
  ],
  "已输入": [
    "已輸入",
    "Inserted",
    "入力済み"
  ],
  "已复制": [
    "已複製",
    "Copied",
    "コピー済み"
  ],
  "复制失败，点击重试": [
    "複製失敗，點擊重試",
    "Copy failed. Click to retry.",
    "コピー失敗。クリックで再試行"
  ],
  "已撤销": [
    "已復原",
    "Undone",
    "元に戻しました"
  ],
  "选区已变": [
    "選取範圍已變",
    "Selection changed",
    "選択範囲が変わりました"
  ],
  "正在启动录音": [
    "正在啟動錄音",
    "Starting microphone",
    "録音開始中"
  ],
  "说出修改要求": [
    "說出修改要求",
    "Describe your edit",
    "編集内容を話してください"
  ],
  "正在聆听": [
    "正在聆聽",
    "Listening",
    "録音中"
  ],
  "正在转写…": [
    "正在轉錄…",
    "Transcribing…",
    "文字起こし中…"
  ],
  "复制结果": [
    "複製結果",
    "Copy result",
    "結果をコピー"
  ],
  "完成听写": [
    "完成聽寫",
    "Finish dictation",
    "入力を完了"
  ],
  "开始听写": [
    "開始聽寫",
    "Start dictation",
    "入力を開始"
  ],
  "本次目标语言": [
    "本次目標語言",
    "Target language",
    "翻訳先"
  ],
  "翻译为": [
    "翻譯為",
    "To",
    "翻訳先"
  ],
  "取消并隐藏": [
    "取消並隱藏",
    "Cancel and hide",
    "キャンセルして閉じる"
  ],
  "处理中": [
    "處理中",
    "Working",
    "処理中"
  ],
  "启动中": [
    "啟動中",
    "Starting",
    "開始中"
  ],
  "点此复制": [
    "點此複製",
    "Copy",
    "コピー"
  ],
  "未听清": [
    "未聽清",
    "Too quiet",
    "音量不足"
  ],
  "录音太短": [
    "錄音太短",
    "Too short",
    "録音が短すぎます"
  ],
  "先选文字": [
    "請先選取文字",
    "Select text",
    "文字を選択"
  ],
  "改写失败": [
    "改寫失敗",
    "Edit failed",
    "編集失敗"
  ],
  "转写失败": [
    "轉錄失敗",
    "ASR failed",
    "認識失敗"
  ],
  "正在录音": [
    "正在錄音",
    "Recording",
    "録音中"
  ],
  "音量": [
    "音量",
    "Volume",
    "音量"
  ],
  "没有可输入的文字": [
    "沒有可輸入的文字",
    "No text to insert",
    "入力する文字がありません"
  ]
};

export function localText(value: string, language = document.documentElement.lang) {
  const index = ["zh-TW", "en", "ja"].indexOf(language);
  return translations[value]?.[index] ?? value;
}
