// @module: словарь: водитель/рекорды (первую строку build.mjs срезает; исходник — legacy v93)
const driverText={
 "Откуда ты?":["Where are you from?","Woher kommst du?","Tu viens d’où ?","¿De dónde eres?","De onde você é?","من أين أنت؟","どこから来たの？","你来自哪里？"],
 "Выбери страну. Её флаг появится рядом с именем в таблице рекордов.":["Choose a country. Its flag will appear beside your name on the leaderboard.","Wähle ein Land aus. In der Bestenliste erscheint seine Flagge neben deinem Namen.","Choisis un pays. Son drapeau figurera à côté de ton nom dans le classement.","Elige un país. Su bandera aparecerá junto a tu nombre en la clasificación.","Escolha um país. A bandeira aparecerá ao lado do seu nome no ranking.","اختر بلدًا ليظهر علمه بجانب اسمك في لوحة الترتيب.","国を選ぶと、ランキングの名前の横に国旗が表示されます。","选择国家后，排行榜会在你的名字旁显示国旗。"],
 "Выбери страну":["Choose a country","Land auswählen","Choisis un pays","Elige un país","Escolha um país","اختر بلدًا","国を選択","选择国家"],
 "Поиск страны":["Search countries","Land suchen","Rechercher un pays","Buscar país","Buscar país","ابحث عن بلد","国を検索","搜索国家"],
 "Пропустить":["Skip","Überspringen","Passer","Omitir","Pular","تخطّي","スキップ","跳过"],
 "Без флага":["No flag","Ohne Flagge","Sans drapeau","Sin bandera","Sem bandeira","بدون علم","国旗なし","不显示国旗"],
 "Сменить имя или страну":["Change name or country","Name oder Land ändern","Changer de nom ou de pays","Cambiar de nombre o país","Alterar nome ou país","تغيير الاسم أو البلد","名前や国を変更","更改名字或国家"],
 "Ничего не найдено":["No matches","Keine Treffer","Aucun résultat","Sin resultados","Nenhum resultado","لا توجد نتائج","見つかりませんでした","没有匹配的结果"],
 "Как тебя называть?":["What should we call you?","Wie sollen wir dich nennen?","Comment on t’appelle ?","¿Cómo te llamamos?","Como podemos te chamar?","بأي اسم نناديك؟","なんて呼べばいい？","怎么称呼你？"],
 "В таблице рекордов — твоё лучшее время в спринте и максимальная дистанция в бесконечном ралли.":["The leaderboard shows your fastest sprint and how far you’ve driven in a single endless rally.","In der Bestenliste stehen deine schnellste Sprintzeit und deine längste Strecke in der Endlos-Rallye.","Le classement affiche ton meilleur temps en sprint et ta plus longue distance en rallye sans fin.","La clasificación muestra tu mejor tiempo en el esprint y la mayor distancia recorrida en el rally infinito.","O ranking mostra seu melhor tempo no sprint e a maior distância percorrida no rali infinito.","تُظهر لوحة الترتيب أفضل وقت لك في سبرنت وأطول مسافة قطعتها في رالي بلا نهاية.","ランキングにはスプリントのベストタイムと、エンドレスラリーの最長走行距離が記録されます。","排行榜会记录你的短程赛最快用时和无尽拉力赛最远行驶距离。"],
 "Рекорды хранятся только в этом браузере.":["Records are saved in this browser only.","Rekorde werden nur in diesem Browser gespeichert.","Les records sont enregistrés uniquement dans ce navigateur.","Los récords solo se guardan en este navegador.","Os recordes ficam salvos apenas neste navegador.","تُحفظ الأرقام القياسية في هذا المتصفح فقط.","記録はこのブラウザにのみ保存されます。","成绩仅保存在此浏览器中。"],
 "Рекорды хранятся до закрытия страницы.":["Records last until you close this page.","Rekorde bleiben erhalten, bis du die Seite schließt.","Les records sont conservés jusqu’à la fermeture de cette page.","Los récords se guardan hasta que cierres la página.","Os recordes ficam disponíveis até você fechar a página.","تبقى الأرقام القياسية حتى تغلق الصفحة.","記録はこのページを閉じるまで残ります。","关闭页面后记录将消失。"],
 "Сменить имя":["Change name","Namen wechseln","Changer de nom","Cambiar de nombre","Trocar de nome","تغيير الاسم","名前を変更","更改名字"],
 "Гость":["Guest","Gast","Invité","Invitado","Visitante","ضيف","ゲスト","游客"],
 "Ехать без имени":["Drive as a guest","Als Gast fahren","Rouler en invité","Jugar sin nombre","Jogar sem nome","القيادة كضيف","ゲストで走る","以游客身份驾驶"],
 "Имя или ник":["Name or nickname","Name oder Spitzname","Nom ou pseudo","Nombre o apodo","Nome ou apelido","الاسم أو اللقب","名前またはニックネーム","名字或昵称"],
 "Дальше":["Continue","Weiter","Continuer","Continuar","Continuar","متابعة","次へ","继续"],
 "Таблица рекордов":["Leaderboard","Bestenliste","Classement","Clasificación","Ranking","لوحة الترتيب","ランキング","排行榜"],
 "Имя":["Name","Name","Nom","Nombre","Nome","الاسم","名前","名字"],
 "Время":["Time","Zeit","Temps","Tiempo","Tempo","الوقت","タイム","用时"],
 "Дистанция":["Distance","Strecke","Distance","Distancia","Distância","المسافة","走行距離","距离"],
 "Пока нет заездов в ралли.":["No rally records yet.","Noch keine Rallye-Rekorde.","Pas encore de record en rallye.","Aún no hay récords de rally.","Ainda não há recordes no rali.","لا توجد أرقام قياسية للرالي بعد.","ラリーの記録はまだありません。","暂无拉力赛成绩。"],
 "Пока никто не финишировал в спринте.":["No one has finished a sprint yet.","Noch hat niemand das Sprintziel erreicht.","Personne n’a encore terminé le sprint.","Nadie ha completado el esprint todavía.","Ninguém terminou o sprint ainda.","لم يُنهِ أحد سبرنت بعد.","まだ誰もスプリントを完走していません。","还没有人跑完短程赛。"]
};

// Each entry follows the column order en, de, fr, es, pt-BR, ar, ja, zh-Hans.
