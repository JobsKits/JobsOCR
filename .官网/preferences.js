// 本地词典和偏好逻辑随独立官网一起分发，切换时保留样本与视角。
;(() => {
  'use strict'
  // 繁中、藏文、英文、日文、法文、西班牙文、德文、俄文、韩文。
  const words = {
    "语言": ["語言","སྐད་ཡིག","Language","言語","Langue","Idioma","Sprache","Язык","언어"],
    "主题": ["主題","མཐོང་སྣང་།","Theme","テーマ","Thème","Tema","Design","Тема","테마"],
    "跟随系统": ["跟隨系統","མ་ལག་ལྟར།","Follow system","システムに合わせる","Selon le système","Según el sistema","Wie im System","Как в системе","시스템 설정 따르기"],
    "白天": ["淺色","ཉིན་མོ།","Light","ライト","Clair","Claro","Hell","Светлая","밝게"],
    "黑夜": ["深色","མཚན་མོ།","Dark","ダーク","Sombre","Oscuro","Dunkel","Тёмная","어둡게"],
    "数据库与版本": ["資料庫與版本","གཞི་གྲངས་མཛོད་དང་པར་གཞི།","Databases and versions","データベースとバージョン","Bases de données et versions","Bases de datos y versiones","Datenbanken und Versionen","Базы данных и версии","데이터베이스 및 버전"],
    "工程评分": ["工程評分","ལག་རྩལ་སྐར་གྲངས།","Readiness score","実用性評価","Évaluation technique","Evaluación técnica","Technische Reife","Техническая оценка","기술 평가"],
    "回到顶部": ["回到頂部","ཐོག་ལ་ལོག","Back to top","ページ上部へ","Retour en haut","Volver arriba","Nach oben","В начало","맨 위로"],
    "到底部": ["到頁底","མཇུག་ཏུ་འགྲོ།","Go to bottom","ページ下部へ","Aller en bas","Ir al final","Nach unten","В конец","맨 아래로"],
    "主要导航": ["頁內導覽","ཤོག་ངོས་དཀར་ཆག","On this page","ページ内目次","Sur cette page","En esta página","Auf dieser Seite","На этой странице","페이지 목차"],
    "本站": ["官網","གཞུང་དྲ།","Website","公式サイト","Site officiel","Web oficial","Website","Сайт","공식 사이트"],
    "离线文字识别": ["離線文字辨識","དྲ་མེད་ཡིག་ངོས་འཛིན།","Offline text recognition","オフライン文字認識","Reconnaissance hors ligne","Reconocimiento sin conexión","Offline-Texterkennung","Распознавание без сети","오프라인 문자 인식"],
    "跳到正文": ["跳至正文","ནང་དོན་ལ་སྐྱོད།","Skip to content","本文へ","Aller au contenu","Ir al contenido","Zum Inhalt","К содержимому","본문으로"],
    "一张图，三行混排文字": ["一張圖，三行混排文字","པར་གཅིག ཡིག་ཕྲེང་གསུམ།","One image, three lines","画像 1 枚、文字 3 行","Une image, trois lignes","Una imagen, tres líneas","Ein Bild, drei Zeilen","Одно фото, три строки","한 이미지, 세 줄"],
    "接入你的应用": ["整合至你的應用程式","ཉེར་སྤྱོད་ལ་སྦྲེལ།","App integration","アプリに組み込む","Intégration","Integración","Integration","Интеграция","앱 연동"],
    "图片转文字，": ["圖片轉文字，","པར་ནས་ཡི་གེ།","Image to text,","画像を文字に、","De l’image au texte,","De imagen a texto,","Vom Bild zum Text,","Из фото в текст","이미지를 텍스트로"],
    "就在本机。": ["就在本機。","རང་ཆས་ཐོག","on your device.","端末だけで。","sur votre appareil.","en tu dispositivo.","direkt auf dem Gerät.","на устройстве.","기기에서 바로."],
    "把离线识别放进你的应用。准备好本地模型和运行时，断网也能从图片中提取文字、行框和段落。": ["將離線辨識整合至應用程式。備妥本機模型與執行環境，斷網也能擷取圖片中的文字、行框和段落。","ཉེར་སྤྱོད་ལ་དྲ་མེད་ངོས་འཛིན་སྣོན། རང་ཆས་སུ་དཔེ་དབྱིབས་དང་འཁོར་སྐྱོད་ཁོར་ཡུག་སྒྲིག་ནས་པར་ལས་ཡི་གེ་དང་ཕྲེང་སྒྲོམ་དང་ཚན་པ་ལེན་ཐུབ།","Add offline OCR to your app. With a local model and runtime, extract text, line boxes and paragraphs from images without a network connection.","アプリにオフライン OCR を追加。モデルと実行環境を端末に用意すれば、画像から文字、行枠、段落を抽出できます。","Intégrez la reconnaissance hors ligne à votre application. Un modèle et un moteur locaux suffisent pour extraire le texte, les cadres de lignes et les paragraphes.","Integra el reconocimiento sin conexión. Con el modelo y el entorno local puedes extraer texto, cuadros de línea y párrafos de las imágenes.","Offline-OCR für Ihre App. Mit lokalem Modell und Laufzeitumgebung lassen sich Text, Zeilenrahmen und Absätze ohne Netz aus Bildern extrahieren.","Добавьте в приложение автономное распознавание. Локальная модель и среда выполнения извлекают текст, границы строк и абзацы без интернета.","앱에 오프라인 OCR을 추가하세요. 로컬 모델과 런타임을 준비하면 인터넷 없이도 이미지에서 텍스트, 줄 경계, 단락을 추출할 수 있습니다."],
    "回放识别过程": ["播放辨識過程","ངོས་འཛིན་སླར་གཏོང་།","Replay OCR","認識を再生","Revoir l’OCR","Repetir OCR","OCR abspielen","Повторить OCR","인식 재생"],
    "停止回放": ["停止播放","མཚམས་འཇོག","Stop replay","再生停止","Arrêter","Detener","Anhalten","Остановить","재생 중지"],
    "下一层": ["下一層","རིམ་པ་རྗེས་མ།","Next layer","次の層","Calque suivant","Capa siguiente","Nächste Ebene","Следующий слой","다음 레이어"],
    "接入我的应用": ["整合至應用程式","མཐུད་ཚུལ།","Integrate OCR","組み込み方法","Intégrer l’OCR","Integrar OCR","OCR einbinden","Подключить OCR","앱에 연동"],
    "用真实样本试一试。网页只回放原生识别结果，无需上传图片。": ["試試真實樣本。網頁只播放原生辨識結果，無需上傳圖片。","དཔེ་མཚོན་དངོས་ལ་ཚོད་ལྟ་བྱོས། དྲ་ངོས་ཀྱིས་རང་ཆས་ཀྱི་འབྲས་བུ་ཁོ་ན་སྟོན། པར་ཡར་གཏོང་མི་དགོས།","Explore a real sample. This page replays native OCR results. No image upload is needed.","実際のサンプルを使い、ネイティブの認識結果を再生します。画像のアップロードは不要です。","Explorez un vrai exemple. La page rejoue le résultat natif sans envoyer d’image.","Prueba una muestra real. La página reproduce resultados nativos sin subir imágenes.","Echtes Beispiel mit aufgezeichneten OCR-Ergebnissen. Ein Bild-Upload ist nicht nötig.","Реальный пример воспроизводит результат нативной обработки. Загружать фото не нужно.","실제 예시로 네이티브 인식 결과를 재생합니다. 이미지를 업로드할 필요가 없습니다."],
    "三行真实样本的交互回放": ["三行真實樣本互動播放","དཔེ་དངོས་ཕྲེང་གསུམ་སླར་གཏོང་།","Interactive three-line replay","実例 3 行の再生","Exemple interactif de trois lignes","Muestra interactiva de tres líneas","Interaktive Wiedergabe von drei Zeilen","Интерактивный пример из трёх строк","세 줄 샘플 재생"],
    "点选行 · 拖动旋转": ["點選行 · 拖曳旋轉","ཕྲེང་འདེམ། འདྲུད་ནས་བསྐོར།","Select a line / Drag to rotate","行を選択・ドラッグで回転","Choisir une ligne / Faire pivoter","Elige una línea y gira","Zeile wählen / Drehen","Выбор строки / Поворот","줄 선택 / 드래그로 회전"],
    "选择展示层": ["選擇圖層","རིམ་པ་འདེམ།","Choose a layer","レイヤーを選択","Choisir un calque","Elegir capa","Ebene wählen","Выбрать слой","레이어 선택"],
    "原图": ["原圖","པར།","Image","原画","Image","Imagen","Bild","Фото","원본"],
    "行框": ["行框","སྒྲོམ།","Boxes","行枠","Cadres","Marcos","Rahmen","Рамки","경계"],
    "文字": ["文字","ཡི་གེ།","Text","文字","Texte","Texto","Text","Текст","문자"],
    "复位视角": ["重設視角","མཐོང་སྣང་སླར་གསོ།","Reset view","表示をリセット","Réinitialiser la vue","Restablecer vista","Ansicht zurücksetzen","Сбросить вид","시점 초기화"],
    "复制此行": ["複製此行","ཕྲེང་བཤུ།","Copy line","行をコピー","Copier la ligne","Copiar línea","Zeile kopieren","Копировать строку","줄 복사"],
    "行 {0}  ·  {1}": ["第 {0} 行 / {1}","ཕྲེང་ {0} / {1}","Line {0} / {1}","{0} 行目 / {1}","Ligne {0} / {1}","Línea {0} / {1}","Zeile {0} / {1}","Строка {0} / {1}","{0}행 / {1}"],
    "第 {0} 行 · 置信度 {1}": ["第 {0} 行 / 信賴度 {1}","ཕྲེང་ {0} / ཡིད་རྟོན་ {1}","Line {0} / Confidence {1}","{0} 行 / 信頼度 {1}","Ligne {0} / Confiance {1}","Línea {0} / Confianza {1}","Zeile {0} / Konfidenz {1}","Строка {0} / Уверенность {1}","{0}행 / 신뢰도 {1}"],
    "第 {0} 行，{1}，置信度 {2}": ["第 {0} 行，{1}，信賴度 {2}","ཕྲེང་ {0} / {1} / ཡིད་རྟོན་ {2}","Line {0}, {1}, confidence {2}","{0} 行目、{1}、信頼度 {2}","Ligne {0}, {1}, confiance {2}","Línea {0}, {1}, confianza {2}","Zeile {0}, {1}, Konfidenz {2}","Строка {0}, {1}, уверенность {2}","{0}행, {1}, 신뢰도 {2}"],
    "点原图或识别结果中的任一行，对照它在整张图中的位置。": ["點選原圖或辨識結果中的任一行，核對它在整張圖中的位置。","པར་རམ་འབྲས་བུའི་ཕྲེང་བདམས་ནས་གནས་ལ་ལྟ།","Select a line in the image or results to locate it in the full picture.","画像または認識結果の行を選ぶと位置を確認できます。","Sélectionnez une ligne de l’image ou des résultats pour la situer.","Elige una línea en la imagen o en los resultados para localizarla.","Zeile im Bild oder Ergebnis wählen, um ihre Position zu sehen.","Выберите строку на фото или в тексте, чтобы увидеть её расположение.","이미지나 인식 결과에서 줄을 선택해 위치를 확인하세요."],
    "回到三维视图 ↗": ["回到 3D 檢視 ↗","རྩ་གསུམ་ལ་ལོག ↗","Back to 3D ↗","3D に戻る ↗","Retour en 3D ↗","Volver a 3D ↗","Zurück zu 3D ↗","К виду 3D ↗","3D로 돌아가기 ↗"],
    "测试原图": ["測試原圖","ཚོད་ལྟའི་པར།","Source image","テスト画像","Image source","Imagen original","Testbild","Исходное фото","테스트 원본"],
    "识别结果": ["辨識結果","འབྲས་བུ།","OCR results","認識結果","Résultat OCR","Resultados","OCR-Ergebnis","Результат OCR","인식 결과"],
    "复制全文": ["複製全文","ཆ་ཚང་བཤུ།","Copy all","全文コピー","Tout copier","Copiar todo","Alles kopieren","Копировать всё","전체 복사"],
    "回放结果格式": ["播放結果格式","འབྲས་བུའི་རྣམ་པ།","Output format","出力形式","Format de sortie","Formato de salida","Ausgabeformat","Формат вывода","출력 형식"],
    "纯文字": ["純文字","ཡིག་རྐྱང་།","Plain text","テキスト","Texte","Texto","Text","Текст","텍스트"],
    "JSON 节选": ["JSON 節錄","JSON ཆ་ཤས།","JSON excerpt","JSON 抜粋","Extrait JSON","Extracto JSON","JSON-Auszug","Фрагмент JSON","JSON 발췌"],
    "复制结果": ["複製結果","འབྲས་བུ་བཤུ།","Copy result","結果をコピー","Copier le résultat","Copiar resultado","Ergebnis kopieren","Копировать результат","결과 복사"],
    "复制代码": ["複製程式碼","ཨང་བཤུ།","Copy code","コードをコピー","Copier le code","Copiar código","Code kopieren","Копировать код","코드 복사"],
    "已复制": ["已複製","བཤུས་ཟིན།","Copied","コピー済み","Copié","Copiado","Kopiert","Скопировано","복사됨"],
    "请手动复制选中的文字": ["請手動複製所選文字","བདམས་པའི་ཡི་གེ་ལག་བཤུས་བྱ།","Copy the selected text manually","選択した文字を手動でコピーしてください","Copiez le texte sélectionné","Copia el texto seleccionado","Ausgewählten Text manuell kopieren","Скопируйте выделенный текст","선택한 텍스트를 직접 복사하세요"],
    "命令行": ["命令列","བཀའ་ཕྲེང་།","Command line","コマンドライン","Ligne de commande","Línea de comandos","Befehlszeile","Командная строка","명령줄"],
    "原生宿主": ["原生宿主","རང་ཆས།","Native host","ネイティブホスト","Hôte natif","Host nativo","Nativer Host","Нативный хост","네이티브 호스트"],
    "本地文件处理": ["本機檔案處理","རང་ཆས་ཡིག་ཆ།","Local files","ローカルファイル","Fichiers locaux","Archivos locales","Lokale Dateien","Локальные файлы","로컬 파일"],
    "哪些输入和输出可以使用？": ["可用的輸入和輸出有哪些？","ནང་འཇུག་དང་ཕྱིར་འདོན་གང་དག་ཡོད།","Which formats are supported?","対応する入出力形式は？","Quels formats sont acceptés ?","¿Qué formatos se admiten?","Welche Formate werden unterstützt?","Какие форматы поддерживаются?","지원하는 형식은 무엇인가요?"],
    "是否可以直接在浏览器中识别？": ["能直接在瀏覽器辨識嗎？","བཤར་ཆས་ནང་ངོས་འཛིན་ཐུབ་བམ།","Can OCR run in the browser?","ブラウザーで認識できますか？","L’OCR fonctionne-t-il dans le navigateur ?","¿Se puede ejecutar en el navegador?","Funktioniert OCR im Browser?","Можно ли распознавать в браузере?","브라우저에서 인식할 수 있나요?"],
    "设备端核心": ["裝置端核心","སྒྲིག་ཆས་ཀྱི་སྙིང་པོ།","On-device core","端末のコア","Cœur local","Núcleo local","Lokaler Kern","Локальное ядро","기기 코어"],
    "运行时与模型": ["執行環境與模型","འཁོར་སྐྱོད་དང་དཔེ་དབྱིབས།","Runtime and model","ランタイムとモデル","Moteur et modèle","Entorno y modelo","Laufzeit und Modell","Среда и модель","런타임 및 모델"],
    "桌面与移动端": ["桌面與行動裝置","གློག་ཀླད་དང་ཁ་པར།","Desktop and mobile","デスクトップとモバイル","Ordinateur et mobile","Escritorio y móvil","Desktop und Mobilgeräte","ПК и смартфоны","데스크톱 및 모바일"],
    "核心与识别回归": ["核心與辨識回歸","སྙིང་པོ་ཚོད་ལྟ།","Core OCR regression","コアの回帰テスト","Régression du moteur","Regresión OCR","OCR-Regression","Проверка ядра OCR","코어 회귀 테스트"],
    "离线与稳定性": ["離線與穩定性","དྲ་མེད་དང་བརྟན་ཆ།","Offline stability","オフライン安定性","Stabilité hors ligne","Estabilidad sin conexión","Offline-Stabilität","Стабильность без сети","오프라인 안정성"],
    "桌面语言接入": ["桌面語言整合","གློག་ཀླད་སྐད་ཡིག་སྦྲེལ།","Desktop bindings","デスクトップ連携","Interfaces de bureau","Enlaces de escritorio","Desktop-Anbindung","Подключение на ПК","데스크톱 연동"],
    "移动设备验证": ["行動裝置驗證","ཁ་པར་ཚོད་ལྟ།","Mobile validation","携帯端末の検証","Tests mobiles","Pruebas móviles","Mobiltests","Мобильные тесты","모바일 검증"],
    "分发与跨平台运行": ["發佈與跨平台執行","སྤེལ་བ་དང་ལས་སྟེགས་སྣ་མང་།","Distribution and portability","配布と移植性","Diffusion et portabilité","Distribución y portabilidad","Verteilung und Portabilität","Поставка и переносимость","배포와 이식성"],
    "各平台验证范围 ↗": ["各平台驗證範圍 ↗","ལས་སྟེགས་ཚོད་ལྟ། ↗","Platform coverage ↗","検証範囲 ↗","Plateformes testées ↗","Plataformas probadas ↗","Testumfang ↗","Тесты платформ ↗","플랫폼 검증 범위 ↗"],
    "接口测试与绑定回归 ↗": ["介面測試與繫結回歸 ↗","མཐུད་སྣེ་ཚོད་ལྟ། ↗","API and binding tests ↗","API テスト ↗","Tests d’API ↗","Pruebas de API ↗","Schnittstellentests ↗","Тесты API ↗","API 테스트 ↗"],
    "模型许可 ↗": ["模型授權 ↗","དཔེ་དབྱིབས་ཆོག་མཆན། ↗","Model license ↗","モデルライセンス ↗","Licence du modèle ↗","Licencia del modelo ↗","Modelllizenz ↗","Лицензия модели ↗","모델 라이선스 ↗"],
    "JobsOCR · 离线文字识别": ["JobsOCR · 離線文字辨識","JobsOCR · དྲ་མེད་ཡིག་ངོས་འཛིན།","JobsOCR · Offline text recognition","JobsOCR · オフライン文字認識","JobsOCR · Reconnaissance hors ligne","JobsOCR · Reconocimiento sin conexión","JobsOCR · Offline-Texterkennung","JobsOCR · Распознавание без сети","JobsOCR · 오프라인 문자 인식"],
    "↺ 复位": ["↺ 重置","↺ སླར་སྒྲིག","↺ Reset","↺ リセット","↺ Réinitialiser","↺ Restablecer","↺ Zurücksetzen","↺ Сбросить","↺ 초기화"],
    "01 / 原图": ["01 / 原圖","01 / པར།","01 / Image","01 / 原画","01 / Image","01 / Imagen","01 / Bild","01 / Фото","01 / 원본"],
    "02 / 行框": ["02 / 行框","02 / སྒྲོམ།","02 / Boxes","02 / 行枠","02 / Cadres","02 / Marcos","02 / Rahmen","02 / Рамки","02 / 경계"],
    "03 / 文字": ["03 / 文字","03 / ཡི་གེ།","03 / Text","03 / 文字","03 / Texte","03 / Texto","03 / Text","03 / Текст","03 / 문자"],
    "Windows 命令行": ["Windows 命令列","Windows བཀའ་ཕྲེང་།","Windows Command line","Windows コマンドライン","Windows Ligne de commande","Windows Línea de comandos","Windows Befehlszeile","Windows Командная строка","Windows 명령줄"],
    "{0} 与 {1}": ["{0} / {1}","{0} / {1}","{0} / {1}","{0} / {1}","{0} / {1}","{0} / {1}","{0} / {1}","{0} / {1}","{0} / {1}"]
  }

  const theme = document.querySelector('header #theme')
  const dark = matchMedia('(prefers-color-scheme: dark)')
  const themeKey = 'jobsocr-theme'
  function applyTheme() {
    const follow = theme.value === 'system'
    document.documentElement.dataset.theme = follow ? (dark.matches ? 'dark' : 'light') : theme.value
  }
  function restoreTheme(value) {
    theme.value = ['light','dark'].includes(value) ? value : 'system'
    applyTheme()
  }
  let savedTheme
  try { savedTheme = localStorage.getItem(themeKey) } catch {}
  restoreTheme(savedTheme)
  theme.addEventListener('change', () => {
    try { localStorage.setItem(themeKey, theme.value) } catch {}
    applyTheme()
  })
  dark.addEventListener('change', applyTheme)

  const languages = new Map([
    ['zh-CN', '🇨🇳 简体中文'], ['zh-TW', '🇨🇳 繁體中文'], ['bo', '🇨🇳 བོད་ཡིག'],
    ['en', '🇬🇧 English'], ['ja', '🇯🇵 日本語'], ['fr', '🇫🇷 Français'],
    ['es', '🇪🇸 Español'], ['de', '🇩🇪 Deutsch'], ['ru', '🇷🇺 Русский'], ['ko', '🇰🇷 한국어'],
  ])
  const key = 'jobsocr-language'
  const patterns = []
  for (const [source, row] of Object.entries(words)) {
    if (!/\{\d+\}/.test(source)) continue
    const order = []
    const pattern = source.split(/(\{\d+\})/).map(part => {
      if (!/^\{\d+\}$/.test(part)) return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      order.push(part)
      return '(.+?)'
    }).join('')
    patterns.push({ test: new RegExp('^' + pattern + '$'), order, row })
  }
  const codes = [...languages.keys()]
  let locale, column
  function systemLanguage() {
    for (const entry of navigator.languages?.length ? navigator.languages : [navigator.language]) {
      const tag = entry.toLowerCase().replaceAll('_', '-')
      const base = tag.split('-')[0]
      if (base === 'zh') return /^zh-(hant|tw|hk|mo)(-|$)/.test(tag) ? 'zh-TW' : 'zh-CN'
      if (languages.has(base)) return base
    }
    return 'zh-CN'
  }
  function translate(source) {
    if (column < 0 || typeof source !== 'string') return source
    if (Object.hasOwn(words, source)) return words[source][column] || source
    if (!/[\u3400-\u9fff]/.test(source)) return source
    for (const { test, row, order } of patterns) {
      const match = test.exec(source)
      if (!match || !row[column]) continue
      return row[column].replace(/\{\d+\}/g, token => {
        const value = match[order.indexOf(token) + 1]
        return Object.hasOwn(words, value) ? words[value][column] || value : value
      })
    }

    return source
  }
  const language = document.createElement('select')
  language.id = 'language-choice'
  language.add(new Option('跟随系统', 'system'))
  for (const [code, name] of languages) {
    const option = new Option(name, code)
    option.lang = code
    language.add(option)
  }
  const pair = document.createElement('span')
  pair.className = 'site-preferences'
  pair.translate = false
  const previous = theme.closest('label') || theme
  previous.replaceWith(pair)
  // 移动原生控件，保留已有事件、键盘操作及宿主的主题存储逻辑。
  function choice(select, kind, shape) {
    const label = document.createElement('label')
    label.className = 'site-choice site-' + kind + (select === theme ? ' theme' : '')
    label.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/>' + shape + '</svg><span class="site-caption" aria-hidden="true"></span><i class="site-arrow" aria-hidden="true"></i>'
    label.append(select)
    pair.append(label)
    return label.querySelector('.site-caption')
  }
  const mode = choice(theme, 'theme', '<path fill="currentColor" d="M12 3a9 9 0 0 1 0 18Z"/>')
  const name = choice(language, 'language', '<ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>')
  const attributes = ['aria-label', 'title', 'placeholder', 'alt', 'aria-description', 'aria-valuetext']
  const ignore = 'pre,code,kbd,samp,script,style,textarea,svg,#picked,#path,.mermaid,[translate="no"],[data-no-i18n]'
  const cache = new WeakMap()
  // 只记录文本节点及属性的原文。切换时保留筛选、焦点、折叠状态和演示对象。
  function localize(node, attr) {
    const current = attr ? node.getAttribute(attr) : node.data
    if (!current?.trim()) return
    const state = cache.get(node) || new Map()
    const saved = state.get(attr)
    const source = saved?.rendered === current ? saved.source : current
    const key = source.trim()
    const value = translate(key)
    if (value === key && !saved) return
    const rendered = source.replace(key, () => value)
    state.set(attr, { source, rendered })
    cache.set(node, state)
    if (current === rendered) return
    if (attr) node.setAttribute(attr, rendered)
    else node.data = rendered
  }
  function walk(node) {
    if (node.nodeType === Node.TEXT_NODE) return localize(node)
    if (node.nodeType !== Node.ELEMENT_NODE || node.matches(ignore)) return
    for (const attr of attributes) if (node.hasAttribute(attr)) localize(node, attr)
    for (const child of node.childNodes) walk(child)
  }
  const observer = new MutationObserver(records => {
    for (const record of records) {
      const parent = record.target.nodeType === Node.TEXT_NODE ? record.target.parentElement : record.target
      if (!parent?.isConnected || parent.closest(ignore)) continue
      if (record.type === 'attributes') localize(record.target, record.attributeName)
      else if (record.type === 'characterData') localize(record.target)
      else for (const node of record.addedNodes) walk(node)
    }
  })
  function captions() {
    mode.textContent = theme.selectedOptions[0]?.textContent || translate('跟随系统')
    name.textContent = languages.get(locale).split(' ').slice(1).join(' ')
    theme.parentNode.title = translate('主题') + ' · ' + mode.textContent
    language.parentNode.title = translate('语言') + ' · ' + language.selectedOptions[0].textContent
  }
  function apply() {
    locale = language.value === 'system' ? systemLanguage() : language.value
    column = codes.indexOf(locale) - 1
    document.documentElement.lang = locale
    observer.disconnect()
    language.setAttribute('aria-label', translate('语言'))
    theme.setAttribute('aria-label', translate('主题'))
    language.options[0].textContent = '🌐 ' + translate('跟随系统')
    for (const option of theme.options) {
      option.textContent = translate(({light:'白天', dark:'黑夜'})[option.value] || '跟随系统')
    }
    captions()
    walk(document.querySelector('title') || document.head)
    walk(document.body)
    observer.observe(document.body, { subtree:true, childList:true, characterData:true, attributeFilter:attributes })
    window.dispatchEvent(new CustomEvent('jobs-site-language', { detail:locale }))
  }
  function restore(value) {
    language.value = languages.has(value) ? value : 'system'
    apply()
  }
  theme.addEventListener('change', captions)
  language.addEventListener('change', () => {
    try { localStorage.setItem(key, language.value) } catch {}
    apply()
  })
  window.addEventListener('languagechange', () => { if (language.value === 'system') apply() })
  window.addEventListener('storage', event => {
    if (event.key === themeKey || event.key === null) {
      restoreTheme(event.newValue)
      captions()
    }
    if (event.key === key || event.key === null) restore(event.newValue)
  })
  let saved
  try { saved = localStorage.getItem(key) } catch {}
  restore(saved)
})()
