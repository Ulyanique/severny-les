// @module: словарь: онлайн-таблица (первую строку build.mjs срезает; исходник — legacy v93)
const onlineText={
 "В мире":["Global","Weltweit","Monde","Mundial","Mundial","عالمي","世界","全球"],
 "На устройстве":["On device","Auf dem Gerät","Sur cet appareil","En este dispositivo","Neste dispositivo","على الجهاز","この端末","本机"],
 "Обновить":["Refresh","Aktualisieren","Actualiser","Actualizar","Atualizar","تحديث","更新","刷新"],
 "Ещё":["More","Mehr","Plus","Más","Mais","المزيد","もっと見る","更多"],
 "Загружаем рекорды…":["Loading records…","Lade Rekorde…","Chargement des records…","Cargando récords…","Carregando recordes…","جارٍ تحميل الأرقام القياسية…","記録を読み込み中…","正在加载成绩…"],
 "Нет связи с рейтингом. Личные рекорды доступны на устройстве.":["Can’t reach the leaderboard. Your personal bests are still on this device.","Bestenliste nicht erreichbar. Deine persönlichen Rekorde sind auf diesem Gerät verfügbar.","Classement indisponible. Tes records personnels restent accessibles sur cet appareil.","No se puede acceder a la clasificación. Tus récords siguen disponibles en este dispositivo.","Ranking indisponível. Seus recordes pessoais continuam neste dispositivo.","تعذّر الاتصال بلوحة الترتيب. ما زالت أرقامك القياسية متاحة على هذا الجهاز.","ランキングに接続できません。自己ベストはこの端末で確認できます。","无法连接排行榜。你仍可在本机查看个人最佳成绩。"],
 "Здесь пока нет результатов.":["No results yet.","Noch keine Ergebnisse.","Pas encore de résultats.","Aún no hay resultados.","Ainda não há resultados.","لا توجد نتائج بعد.","まだ記録がありません。","暂无成绩。"],
 "Имя, флаг и рекорды видны всем. Для проверки спринта сервер получает запись управления машиной.":["Your name, flag and records are public. The server verifies sprints using a log of your driving inputs.", "Name, Flagge und Rekorde sind öffentlich. Der Server prüft Sprints anhand deiner aufgezeichneten Fahrbefehle.", "Ton nom, ton drapeau et tes records sont publics. Le serveur vérifie les sprints à partir de tes commandes de conduite enregistrées.", "Tu nombre, bandera y récords son públicos. El servidor recibe tus acciones al volante para verificar los sprints.", "Seu nome, bandeira e recordes são públicos. O servidor recebe o registro dos comandos de direção para verificar os sprints.", "يرى الجميع اسمك وعلمك وأرقامك القياسية. يتلقى الخادم سجلّ تحكّمك بالسيارة للتحقّق من نتيجة السباق القصير.", "名前・国旗・記録は公開されます。スプリントの検証のため、車の操作記録をサーバーに送信します。", "你的名字、旗帜和纪录将公开。车辆操控记录会发送至服务器，用于验证冲刺赛成绩。"],
 "Гостевые старты считаем анонимно. Результаты остаются на устройстве.":["Guest starts are counted anonymously. Results stay on this device.", "Gaststarts zählen wir anonym. Ergebnisse bleiben auf diesem Gerät.", "Les départs des invités sont comptés anonymement. Les résultats restent sur cet appareil.", "Las salidas de invitados se cuentan de forma anónima. Los resultados se guardan en este dispositivo.", "As largadas de visitantes são contadas de forma anônima. Os resultados ficam neste dispositivo.", "نحسب انطلاقات الضيوف بشكل مجهول. تبقى النتائج على هذا الجهاز.", "ゲストのスタート回数は匿名で集計します。記録はこの端末にのみ保存されます。", "游客的发车次数会匿名统计。成绩仅保存在本机。"],
 "Публиковать мои рекорды":["Publish my records","Meine Rekorde veröffentlichen","Publier mes records","Publicar mis récords","Publicar meus recordes","نشر أرقامي القياسية","自己ベストを公開する","公开我的最佳成绩"],
 "Рекорды в этом браузере":["Records in this browser","Rekorde in diesem Browser","Records dans ce navigateur","Récords en este navegador","Recordes neste navegador","الأرقام القياسية في هذا المتصفح","このブラウザの記録","此浏览器中的成绩"],
 "Результат сохранён только на устройстве.":["Result saved on this device only.","Ergebnis nur auf diesem Gerät gespeichert.","Résultat enregistré uniquement sur cet appareil.","Resultado guardado solo en este dispositivo.","Resultado salvo apenas neste dispositivo.","حُفظت النتيجة على هذا الجهاز فقط.","記録はこの端末にのみ保存されました。","成绩仅保存在本机。"],
 "Общий рейтинг":["Global leaderboard","Weltweite Bestenliste","Classement mondial","Clasificación mundial","Ranking mundial","الترتيب العالمي","世界ランキング","全球排行榜"],
 "Показать ещё":["Show more","Mehr anzeigen","Afficher plus","Mostrar más","Mostrar mais","عرض المزيد","さらに表示","显示更多"],
 "Ваше место":["Your rank","Dein Rang","Ta place","Tu puesto","Sua posição","ترتيبك","あなたの順位","你的排名"],
 "{0} из {1}":["{0} of {1}","{0} von {1}","{0} sur {1}","{0} de {1}","{0} de {1}","{0} من {1}","{1} 人中 {0} 位","{1} 人中第 {0} 名"],
 "К моему месту":["Go to my rank","Zu meinem Rang","Voir ma place","Ir a mi puesto","Ver minha posição","انتقل إلى ترتيبي","自分の順位へ","查看我的排名"],
 "К лидерам":["Back to the top","Zur Spitze","Voir la tête du classement","Ver líderes","Ver líderes","الصدارة","トップへ","回到榜首"],
 "Ваша позиция":["Your rank","Dein Rang","Ta place","Tu posición","Sua posição","ترتيبك","あなたの順位","你的排名"],
 "Обновить таблицу":["Refresh leaderboard","Bestenliste aktualisieren","Actualiser le classement","Actualizar clasificación","Atualizar ranking","تحديث لوحة الترتيب","ランキングを更新","刷新排行榜"],
 "Место":["Rank","Platz","Rang","Puesto","Posição","المركز","順位","名次"],
 "Запись результата…":["Saving result…","Speichere Ergebnis…","Enregistrement du résultat…","Guardando resultado…","Salvando resultado…","جارٍ حفظ النتيجة…","記録を保存中…","正在保存成绩…"],
 "Выйти":["Exit","Verlassen","Quitter","Salir","Sair","خروج","退出","退出"]
};

// en, de, fr, es, pt-BR, ar, ja, zh-Hans
