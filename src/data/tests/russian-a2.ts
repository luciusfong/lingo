import { ask, type LevelTest, type TestGroup } from "./types";

/** One gap-fill sentence. */
const gap = (id: string, skill: string, text: string, options: string, why: string): TestGroup => ({
  id,
  prompt: "Choose the word that fits.",
  text,
  questions: [ask(id, skill, undefined, options, why)],
});

const grammar: TestGroup[] = [

  gap("ru-a2-g1", "genitive", "В магазине не было свежего ___.", "молока|молоко|молоку", "Не было takes the genitive, like нет."),
  gap("ru-a2-g2", "genitive", "Мама купила килограмм ___.", "яблок|яблоки|яблокам", "After килограмм and other amounts, use the genitive plural."),
  gap("ru-a2-g3", "genitive", "Мы живём недалеко от ___.", "вокзала|вокзал|вокзалу", "От takes the genitive."),
  gap("ru-a2-g4", "genitive", "В нашем городе много ___.", "музеев|музеи|музеям", "Много takes the genitive plural."),
  gap("ru-a2-g5", "genitive", "После ___ мы пошли в кафе.", "урока|урок|уроку", "После takes the genitive."),

  gap("ru-a2-g6", "dative", "Анна подарила ___ часы.", "старшему брату|старшего брата|старший брат", "The person who gets the present is in the dative."),
  gap("ru-a2-g7", "dative", "Вечером мы гуляли по ___.", "парку|парка|парком", "По (around, along) takes the dative."),
  gap("ru-a2-g8", "dative", "Завтра Олег пойдёт к ___.", "врачу|врача|врачом", "Going to a person: к plus the dative."),
  gap("ru-a2-g9", "dative", "___ надо отдохнуть.", "Вашим родителям|Ваши родители|Ваших родителей", "With надо, the person is in the dative."),
  gap("ru-a2-g10", "dative", "Виктору ___ играть в теннис.", "нравится|любит|хочет", "Виктору is dative, so only нравится fits. Любит and хочет need Виктор."),

  gap("ru-a2-g11", "accusative", "Вчера мы встретили ___.", "нашу учительницу|наша учительница|нашей учительнице", "The object is accusative: нашу учительницу."),
  gap("ru-a2-g12", "accusative", "Положи книгу на ___.", "стол|столе|столом", "Putting something somewhere is movement, so на takes the accusative."),
  gap("ru-a2-g13", "accusative", "Он пригласил на день рождения своих ___.", "друзей|друзья|друзьям", "For people, the accusative plural looks like the genitive."),
  gap("ru-a2-g14", "accusative", "Через ___ начинаются каникулы.", "неделю|неделя|неделе", "Через takes the accusative."),
  gap("ru-a2-g15", "accusative", "Он ждёт ___ уже полчаса.", "младшую сестру|младшая сестра|младшей сестре", "Ждать a person takes the accusative."),

  gap("ru-a2-g16", "instrumental", "Мой брат хочет стать ___.", "известным артистом|известный артист|известного артиста", "Стать (to become) takes the instrumental."),
  gap("ru-a2-g17", "instrumental", "Она интересуется ___.", "русской музыкой|русскую музыку|русская музыка", "Интересоваться takes the instrumental."),
  gap("ru-a2-g18", "instrumental", "Кафе находится рядом с ___.", "театром|театра|театре", "Рядом с takes the instrumental."),
  gap("ru-a2-g19", "instrumental", "Он всегда пишет письма ___.", "чёрной ручкой|чёрную ручку|чёрная ручка", "The tool you use is in the instrumental, with no preposition."),
  gap("ru-a2-g20", "instrumental", "Перед ___ надо мыть руки.", "обедом|обеда|обеде", "Перед (before) takes the instrumental."),

  gap("ru-a2-g21", "prepositional", "Летом они отдыхали на ___.", "Чёрном море|Чёрное море|Чёрного моря", "A place, not a direction, so на takes the prepositional."),
  gap("ru-a2-g22", "prepositional", "Она часто думает о ___.", "своих друзьях|своих друзей|своим друзьям", "О (about) takes the prepositional: друзьях."),
  gap("ru-a2-g23", "prepositional", "Мой день рождения в ___.", "январе|январь|января", "Months take в plus the prepositional."),
  gap("ru-a2-g24", "prepositional", "Утром дети гуляли в ___.", "саду|сада|садом", "A few short words take -у after в and на: в саду, в лесу, на мосту."),
  gap("ru-a2-g25", "prepositional", "Студенты говорили об ___.", "экзаменах|экзамены|экзаменам", "О becomes об before a vowel, and takes the prepositional."),

  gap("ru-a2-g26", "motion", "Мы опоздали: поезд уже ___.", "ушёл|пришёл|подошёл", "У- means leaving: the train has gone."),
  gap("ru-a2-g27", "motion", "Каждое утро он ___ из дома в восемь часов.", "выходит|входит|приходит", "Вы- means going out, and it goes with из."),
  gap("ru-a2-g28", "motion", "Мы ___ в Москву вчера и сейчас живём в гостинице.", "приехали|уехали|выехали", "При- means arriving, and they are there now."),
  gap("ru-a2-g29", "motion", "Привет! Куда ты сейчас ___?", "идёшь|ходишь|приходишь", "One direction, right now: идёшь."),
  gap("ru-a2-g30", "motion", "Она каждый год ___ к бабушке в деревню.", "ездит|едет|поехала", "Repeated trips by transport: ездит."),

  gap("ru-a2-g31", "aspect", "Обычно он сам ___ завтрак.", "готовит|приготовит|приготовил", "Обычно signals a habit, so use the imperfective."),
  gap("ru-a2-g32", "aspect", "Наконец мы ___ ключи! Они были в сумке.", "нашли|искали|ищем", "Искать is to look for; найти is the result."),
  gap("ru-a2-g33", "aspect", "Не ___ окно, здесь холодно!", "открывай|открой|открыть", "'Don't do it' normally takes the imperfective."),
  gap("ru-a2-g34", "aspect", "Виктор начал ___ русский язык в прошлом году.", "изучать|изучить|изучил", "After начать, use an imperfective infinitive."),
  gap("ru-a2-g35", "aspect", "Когда мы ужинали, ___ телефон.", "зазвонил|звонит|зазвонит", "One sudden event in the past: perfective."),

  gap("ru-a2-g36", "which", "Это студент, ___ приехал из Китая.", "который|которая|которого", "Студент is masculine, and he is the one who came: который."),
  gap("ru-a2-g37", "which", "Он читает книгу, ___ ему подарил друг.", "которую|которая|которой", "The friend gave the book, so it is the object: которую."),
  gap("ru-a2-g38", "which", "Вот дом, в ___ живёт Анна.", "котором|который|которого", "Living in it is a location: в котором."),
  gap("ru-a2-g39", "which", "Это девушка, ___ помогает мой брат.", "которой|которая|которую", "Мой брат does the helping, and помогать takes the dative: которой."),
  gap("ru-a2-g40", "which", "У меня есть друзья, ___ любят спорт.", "которые|который|которых", "Друзья is plural, and they do the liking: которые."),

  gap("ru-a2-g41", "joining", "Он не пришёл на урок, ___ заболел.", "потому что|поэтому|чтобы", "Being ill is the reason: потому что."),
  gap("ru-a2-g42", "joining", "Шёл дождь, ___ мы остались дома.", "поэтому|потому что|чтобы", "Staying home is the result: поэтому."),
  gap("ru-a2-g43", "joining", "Она приехала в Москву, ___ учиться.", "чтобы|потому что|если", "Purpose: чтобы plus the infinitive."),
  gap("ru-a2-g44", "joining", "___ завтра будет солнце, мы поедем на море.", "Если|Чтобы|Поэтому", "Если means 'if'."),
  gap("ru-a2-g45", "joining", "Скажите, пожалуйста, ___ находится этот музей?", "где|куда|откуда", "Находиться is about location: где."),

  gap("ru-a2-g46", "comparing", "Самолёт летит ___, чем едет поезд.", "быстрее|быстрый|быстро", "Чем needs a comparative: быстрее."),
  gap("ru-a2-g47", "comparing", "Сегодня ___, чем вчера.", "теплее|тепло|тёплый", "Чем needs a comparative: теплее."),
  gap("ru-a2-g48", "comparing", "Это ___ высокое здание в городе.", "самое|самый|самая", "Здание is neuter: самое."),
  gap("ru-a2-g49", "comparing", "Мой брат ___ меня на три года.", "младше|младший|молодой", "'Younger than me' is младше меня."),
  gap("ru-a2-g50", "comparing", "Твоя идея ___, чем моя.", "лучше|хорошая|хорошо", "The comparative of хороший is лучше."),

  gap("ru-a2-g51", "commands", "___, пожалуйста, где здесь банк?", "Скажите|Говорите|Сказать", "One piece of information: perfective скажите."),
  gap("ru-a2-g52", "commands", "Мама, ___ мне, пожалуйста, словарь!", "дай|дайте|дать", "You say ты to your mum: дай."),
  gap("ru-a2-g53", "commands", "___ пойдём сегодня в театр!", "Давай|Дай|Дать", "Давай plus the мы form means 'let's'."),
  gap("ru-a2-g54", "commands", "Здесь нельзя ___.", "курить|курит|курите", "Нельзя takes the infinitive."),
  gap("ru-a2-g55", "commands", "Дорогие гости, ___, пожалуйста!", "садитесь|садись|сидеть", "Гости is plural: садитесь."),

  gap("ru-a2-g56", "timing", "Раньше он жил в Лондоне. Он жил там ___.", "два года|через два года|на два года", "How long something went on: accusative with no preposition."),
  gap("ru-a2-g57", "timing", "Брат уехал в Сочи ___ и вернётся в среду.", "на неделю|неделю|неделю назад", "How long you go somewhere for: на plus the accusative."),
  gap("ru-a2-g58", "timing", "Подожди, фильм начнётся ___.", "через час|час назад|целый час", "Через час means 'in an hour'."),
  gap("ru-a2-g59", "timing", "Она окончила школу ___.", "два года назад|через два года|на два года", "Назад means 'ago'."),
  gap("ru-a2-g60", "timing", "Мы познакомились ___.", "в прошлом году|прошлый год|прошлого года", "'Last year' is в прошлом году."),

  gap("ru-a2-g61", "words", "У Ивана болит зуб. Ему нужно к ___.", "врачу|повару|продавцу", "Врач is a doctor or dentist."),
  gap("ru-a2-g62", "words", "Мой друг ___ в университете на втором курсе.", "учится|учит|изучает", "Учиться is to study somewhere."),
  gap("ru-a2-g63", "words", "Она уже год ___ русский язык.", "изучает|учится|занимается", "Изучать takes a direct object. Заниматься would need русским языком."),
  gap("ru-a2-g64", "words", "Какая красивая куртка! Можно её ___?", "примерить|проверить|повторить", "Примерить is to try on."),
  gap("ru-a2-g65", "words", "Мы опоздали на автобус, поэтому поехали на ___.", "такси|остановке|дороге", "You travel на такси. Остановка is a bus stop."),
];

const reading: TestGroup[] = [
  {
    id: "ru-a2-r1",
    prompt: "Read the notice and answer.",
    text: "Уважаемые гости!\nС 1 по 20 марта музей закрыт на ремонт.\nЕсли вы уже купили билеты на эти дни, их можно вернуть в кассе или на сайте музея.",
    questions: [ask("ru-a2-r1a", "details", "У вас есть билет на 5 марта. Что надо сделать?", "Вернуть билет|Прийти в музей утром|Купить новый билет", "The museum is closed from 1 to 20 March, and tickets can be returned (вернуть).")],
  },
  {
    id: "ru-a2-r2",
    prompt: "Read the advert and answer.",
    text: "Кафе «Весна» ищет повара.\nОпыт работы — не меньше двух лет. Работа пять дней в неделю, по выходным мы закрыты. Обед бесплатный.\nЕсли вас интересует эта работа, пишите нам на почту. По телефону мы не отвечаем.",
    questions: [
      ask("ru-a2-r2a", "details", "Кому подойдёт эта работа?", "Повару, который работал три года|Студенту, который никогда не работал|Повару, который хочет работать в субботу", "Не меньше двух лет means at least two years, and the café is closed at weekends."),
      ask("ru-a2-r2b", "details", "Как можно узнать об этой работе больше?", "Написать письмо|Позвонить в кафе|Прийти в воскресенье"),
    ],
  },
  {
    id: "ru-a2-r3",
    prompt: "Choose the sentence that comes next.",
    text: "Вчера Виктор опоздал на последний автобус. …",
    questions: [ask("ru-a2-r3a", "gist", undefined, "Поэтому он поехал домой на такси.|Потому что автобус пришёл вовремя.|Он купил билет и сел у окна.", "The next sentence gives the result: поэтому.")],
  },
  {
    id: "ru-a2-r4",
    prompt: "Read the text and answer.",
    text: "Марина Соколова родилась в небольшом городе на Волге. Её отец работал на заводе, а мать преподавала музыку в школе. Родители думали, что дочь тоже станет учительницей музыки, но Марину больше интересовали машины. Часто после уроков она приходила к отцу на завод и смотрела, как работают станки.\nПосле школы Марина поехала в Самару, чтобы поступить в технический университет. В первый год она не поступила, потому что плохо сдала экзамен по физике. Марина не вернулась домой. Она нашла работу в библиотеке и весь год занималась физикой. На следующий год она сдала все экзамены на «отлично».\nСейчас Марина — главный инженер завода, на котором раньше работал её отец. Но музыку она тоже не забыла: каждую пятницу она играет на пианино в маленьком клубе. Там она познакомилась со своим мужем, который играет на гитаре.",
    questions: [
      ask("ru-a2-r4a", "details", "Чего хотели родители Марины?", "Чтобы она преподавала музыку|Чтобы она работала на заводе|Чтобы она стала врачом", "Родители думали, что дочь тоже станет учительницей музыки."),
      ask("ru-a2-r4b", "reasons", "Почему Марина не поступила в университет в первый год?", "Она плохо сдала физику|Она опоздала на экзамен|Она хотела вернуться домой"),
      ask("ru-a2-r4c", "details", "Что она делала весь следующий год?", "Работала и занималась|Отдыхала дома|Играла в клубе", "She worked in a library and studied physics."),
      ask("ru-a2-r4d", "details", "Где Марина работает сейчас?", "На заводе|В библиотеке|В музыкальной школе"),
      ask("ru-a2-r4e", "gist", "О чём этот текст?", "Как Марина стала инженером|Как поступить в университет|Почему надо играть на пианино"),
    ],
  },
  {
    id: "ru-a2-r5",
    prompt: "Read the story and answer.",
    text: "Однажды Антон ехал на поезде из Москвы в Казань. Рядом с ним сидела пожилая женщина. Она везла большую сумку и всё время смотрела в окно.\n— Вы едете домой? — спросил Антон.\n— Нет, к внуку. Он учится в Казани. Я везу ему пироги, потому что в общежитии он плохо ест.\nОни разговаривали всю дорогу. Женщина рассказала, что её внука зовут Миша, что он изучает химию и очень любит шахматы. Когда поезд приехал, Антон помог ей с сумкой. На платформе стоял молодой человек с цветами.\n— Миша? — удивился Антон. — Это ты?\nОказалось, что Антон и Миша давно играют в шахматы по интернету, но никогда раньше не встречались. Женщина засмеялась и сказала:\n— Значит, пирогов хватит на троих!",
    questions: [
      ask("ru-a2-r5a", "reasons", "Зачем женщина ехала в Казань?", "Чтобы увидеть внука|Чтобы учиться|Чтобы купить пироги", "К внуку: she was going to see her grandson."),
      ask("ru-a2-r5b", "details", "Что женщина везла в сумке?", "Еду|Книги по химии|Шахматы", "Пироги are pies."),
      ask("ru-a2-r5c", "details", "Как Антон познакомился с Мишей?", "Они играли в шахматы по интернету|Они вместе учились в Казани|Они жили в одном общежитии"),
      ask("ru-a2-r5d", "gist", "Что женщина хотела сказать в конце?", "Антон может поесть с ними|Пирогов слишком мало|Антону пора ехать домой", "There are enough pies for three (на троих), so Anton is invited."),
    ],
  },
  {
    id: "ru-a2-r6",
    prompt: "Read the message and answer.",
    text: "Привет, Света! Извини, я не смогу прийти в субботу: ко мне приезжают родители, и я должна встретить их на вокзале. Может быть, пойдём на выставку в воскресенье? Она работает до шести, но лучше пойти утром, когда там меньше людей. Напиши мне, когда тебе удобно. Катя",
    questions: [
      ask("ru-a2-r6a", "reasons", "Почему Катя не может прийти в субботу?", "К ней приезжают родители|Выставка закрыта|Она уезжает к родителям", "Ко мне приезжают родители."),
      ask("ru-a2-r6b", "details", "Когда Катя хочет пойти на выставку?", "В воскресенье утром|В воскресенье вечером|В субботу после шести", "Fewer people go in the morning."),
    ],
  },
];

const listening: TestGroup[] = [
  {
    id: "ru-a2-l1",
    prompt: "Listen and answer.",
    audio: [
      { speaker: "А", text: "Извините, как доехать до Русского музея?" },
      { speaker: "Б", text: "На метро две остановки. Но лучше пешком: идите прямо, потом направо. Это минут пятнадцать." },
      { speaker: "А", text: "Спасибо, тогда я пойду пешком." },
    ],
    questions: [ask("ru-a2-l1a", "details", "Как человек решил добраться до музея?", "Пешком|На метро|На такси")],
  },
  {
    id: "ru-a2-l2",
    prompt: "Listen to the airport announcement and answer.",
    audio: [
      {
        speaker: "Диктор",
        text: "Внимание! Рейс двести сорок пять в Сочи задерживается на два часа. Самолёт вылетит в восемнадцать тридцать. Регистрация начнётся в шестнадцать часов.",
      },
    ],
    questions: [
      ask("ru-a2-l2a", "numbers", "Когда вылетит самолёт?", "В 18:30|В 16:30|В 16:00", "18:30 is the new time, and check-in opens at 16:00."),
      ask("ru-a2-l2b", "details", "Что случилось?", "Самолёт опаздывает|Рейс отменили|Самолёт уже улетел", "Задерживается means it is delayed."),
    ],
  },
  {
    id: "ru-a2-l3",
    prompt: "Listen to the phone message and answer.",
    audio: [
      {
        speaker: "Ольга",
        text: "Игорь, привет, это Ольга. Встречу перенесли со среды на четверг, на одиннадцать часов. И не в офисе, а в кафе рядом с офисом. Возьми, пожалуйста, компьютер. Если не сможешь прийти, позвони мне сегодня вечером.",
      },
    ],
    questions: [
      ask("ru-a2-l3a", "numbers", "Когда будет встреча?", "В четверг в 11|В среду в 11|В четверг в 12"),
      ask("ru-a2-l3b", "details", "Где будет встреча?", "В кафе|В офисе|У Ольги дома"),
      ask("ru-a2-l3c", "details", "Что Игорь должен взять?", "Компьютер|Документы|Телефон"),
    ],
  },
  {
    id: "ru-a2-l4",
    prompt: "Listen to the conversation and answer.",
    audio: [
      { speaker: "Анна", text: "Павел, как ты отдохнул?" },
      { speaker: "Павел", text: "Отлично! Мы с женой ездили на Байкал." },
      { speaker: "Анна", text: "На самолёте?" },
      { speaker: "Павел", text: "Туда на поезде, четыре дня, а обратно на самолёте. Я хотел увидеть всю Сибирь из окна." },
      { speaker: "Анна", text: "И вы купались? Вода же холодная!" },
      { speaker: "Павел", text: "Жена купалась, а я только смотрел и фотографировал." },
      { speaker: "Анна", text: "Покажешь фотографии?" },
      { speaker: "Павел", text: "Конечно, завтра принесу." },
    ],
    questions: [
      ask("ru-a2-l4a", "details", "Как Павел ехал на Байкал?", "На поезде|На самолёте|На машине", "Туда на поезде, обратно на самолёте."),
      ask("ru-a2-l4b", "reasons", "Почему он выбрал этот транспорт?", "Он хотел увидеть Сибирь|Это было дешевле|Его жена боится летать"),
      ask("ru-a2-l4c", "details", "Кто купался?", "Жена Павла|Павел|Анна"),
      ask("ru-a2-l4d", "details", "Что Павел сделает завтра?", "Принесёт фотографии|Поедет на Байкал|Пойдёт купаться"),
    ],
  },
  {
    id: "ru-a2-l5",
    prompt: "Listen to the story and answer.",
    audio: [
      {
        speaker: "Рассказчик",
        text: "Николай всю жизнь работал водителем автобуса. Когда ему было шестьдесят лет, он решил изучать испанский язык. Дети удивились: зачем? Николай ответил, что каждый день возил туристов из Испании и хотел с ними разговаривать. Он занимался по вечерам, слушал песни и смотрел фильмы. Через три года Николай начал работать гидом. Сейчас он показывает испанцам свой город и говорит, что это его самая любимая работа.",
      },
    ],
    questions: [
      ask("ru-a2-l5a", "details", "Кем Николай работал раньше?", "Водителем|Учителем|Гидом"),
      ask("ru-a2-l5b", "reasons", "Зачем он начал изучать испанский язык?", "Чтобы говорить с туристами|Чтобы жить в Испании|Чтобы помогать детям"),
      ask("ru-a2-l5c", "numbers", "Сколько времени он учил язык, прежде чем стал гидом?", "Три года|Шесть лет|Один год", "Через три года means three years later."),
      ask("ru-a2-l5d", "gist", "Какая главная мысль рассказа?", "Учиться никогда не поздно|Водитель — трудная работа|Испанский язык очень лёгкий"),
    ],
  },
];

const story =
  "Ирина жила в большом городе и работала в банке. Работа была хорошая, но каждый вечер Ирина чувствовала себя уставшей. Однажды летом она поехала к бабушке в деревню. Бабушка научила её печь хлеб. Ирине так понравилось, что дома она пекла хлеб каждые выходные и дарила его соседям. Соседи говорили: «Такого вкусного хлеба нет ни в одном магазине!» Через год Ирина ушла из банка и открыла маленькую пекарню. Теперь она встаёт в четыре часа утра, но больше не чувствует себя уставшей.";

export const russianA2Test: LevelTest = {
  title: "TORFL A2 (ТБУ) practice test",
  compare: [
    "The official test has the same five parts. Test centres now ask for at least 66% in every part; an older official sample asked for 75%.",
    "This one is shorter. The official grammar part has 110 tasks in 50 minutes; here you get 39 in 18, at the same pace. Reading and listening have about half as many tasks.",
    "The official writing part has two tasks: retelling a text and writing a letter. Here one letter covers both.",
    "In the real exam, examiners mark writing and speaking. Here you mark them yourself against a sample.",
    "The questions are original and haven't been checked by a native speaker.",
  ],
  scoring: { kind: "each", pass: 66 },
  skills: {
    genitive: { label: "Genitive case", hint: "After много, килограмм, не было, от and после, including the plural." },
    dative: { label: "Dative case", hint: "Подарить брату, к врачу, по парку and родителям надо." },
    accusative: { label: "Accusative case", hint: "People as objects, на стол for movement, and через неделю." },
    instrumental: { label: "Instrumental case", hint: "Стать, интересоваться, рядом с, перед, and the tool you use." },
    prepositional: { label: "Prepositional case", hint: "Months, о друзьях, and places with adjectives: на Чёрном море." },
    motion: { label: "Verbs of motion with prefixes", hint: "При- arrives, у- leaves, вы- goes out. Compare идёт with ходит." },
    aspect: { label: "Choosing the aspect", hint: "Habits and processes are imperfective; single results are perfective." },
    which: { label: "Который", hint: "It takes its gender from the noun before it and its case from its own clause." },
    joining: { label: "Joining sentences", hint: "Потому что, поэтому, чтобы and если." },
    comparing: { label: "Comparing", hint: "Лучше, хуже, быстрее, чем… and самый." },
    commands: { label: "Requests and commands", hint: "Скажите, дай, давай пойдём, and нельзя plus the infinitive." },
    timing: { label: "Saying when and how long", hint: "Два года, на неделю, через час, год назад, в прошлом году." },
    words: { label: "Similar and everyday words", hint: "Учиться, изучать and заниматься; clothes, transport and jobs." },
    numbers: { label: "Times and numbers", hint: "Practise the 24-hour clock and three-digit numbers by ear." },
    details: { label: "Finding details", hint: "Read the questions first, then listen or read for each answer." },
    reasons: { label: "Reasons and purposes", hint: "Look for потому что, поэтому and чтобы near the answer." },
    gist: { label: "The main idea", hint: "Sum up each text in one sentence before you answer." },
    letter: { label: "Writing a letter", hint: "Practise a 15-sentence letter with a greeting, news, reasons and questions." },
    retell: { label: "Retelling a story", hint: "Say who, where, what changed and how it ended, in your own words." },
    replies: { label: "Answering aloud", hint: "Give two or three sentences, with a reason, not just one word." },
    starting: { label: "Starting a conversation", hint: "Practise asking for help in shops, stations, hotels and clinics." },
    talk: { label: "Speaking on a topic", hint: "Prepare 12 sentences on a topic and join them with потому что, поэтому and если." },
  },
  sections: [
    { id: "ru-a2-grammar", kind: "choice", title: "Vocabulary and grammar", minutes: 18, groups: grammar, draw: 39 },
    { id: "ru-a2-reading", kind: "choice", title: "Reading", minutes: 25, groups: reading },
    { id: "ru-a2-listening", kind: "choice", title: "Listening", minutes: 17, groups: listening },
    {
      id: "ru-a2-writing",
      kind: "writing",
      title: "Writing",
      minutes: 40,
      task: "Read the story. Then write a letter in Russian to your friend Oleg. Write at least 15 sentences. You may use a dictionary.",
      source: story,
      points: [
        "Irina's story in your own words, in at least 6 sentences",
        "what you think of her decision, and why",
        "your own work",
        "what you'd like to learn, and why",
        "your plans for the next holiday",
        "at least two questions for Oleg",
      ],
      minSentences: 15,
      minQuestions: 2,
      sample:
        "Здравствуй, Олег!\nКак твои дела? Хочу рассказать тебе интересную историю. Ирина работала в банке в большом городе. Каждый вечер она была уставшей. Летом она поехала в деревню, где живёт её бабушка. Там она научилась печь хлеб. Потом Ирина пекла хлеб дома и дарила его соседям. Хлеб всем очень нравился. Через год она открыла пекарню. Теперь она встаёт очень рано, но чувствует себя хорошо.\nПо-моему, это хорошее решение, потому что любимая работа — это счастье. А я инженер. У меня много работы, но мне интересно. Я изучаю русский язык, чтобы поехать в Россию. Если будет отпуск, летом я поеду в Казань. А ты хочешь поменять работу? Что ты будешь делать летом?\nПиши!\nЛуциус",
      checklist: [
        { skill: "letter", text: "I wrote at least 15 sentences and covered every point." },
        { skill: "letter", text: "I opened and closed it like a letter and asked two questions." },
        { skill: "retell", text: "Someone who hasn't read the story would understand it from my letter." },
        { skill: "retell", text: "I used my own words and didn't copy whole sentences." },
        { skill: "aspect", text: "I used perfective verbs for single events (открыла) and imperfective ones for habits (пекла)." },
        { skill: "joining", text: "I joined ideas with words like потому что, чтобы and если." },
      ],
    },
    {
      id: "ru-a2-speaking",
      kind: "speaking",
      title: "Speaking",
      minutes: 25,
      tasks: [
        { id: "ru-a2-s1", skill: "replies", prompt: "Listen and answer in two or three sentences.", cue: "Почему вы изучаете русский язык?", sample: "Я изучаю русский язык, потому что хочу поехать в Россию. Ещё мне нравится, как он звучит." },
        { id: "ru-a2-s2", skill: "replies", prompt: "Listen and answer in two or three sentences.", cue: "Какое время года вам нравится больше всего? Почему?", sample: "Мне больше всего нравится зима, потому что в Малайзии её нет. У нас всегда жарко. Я хочу увидеть снег." },
        { id: "ru-a2-s3", skill: "replies", prompt: "Listen. A friend invites you. Say no politely, give a reason and suggest another time.", cue: "Привет! Пойдём сегодня вечером в театр?", sample: "Спасибо, но сегодня я, к сожалению, не могу. У меня много работы. Давай пойдём в субботу!" },
        { id: "ru-a2-s4", skill: "replies", prompt: "Listen and answer. Say what is wrong and since when.", cue: "Здравствуйте! Что у вас болит?", sample: "Здравствуйте! У меня болит голова, уже два дня. А вчера была температура." },
        { id: "ru-a2-s5", skill: "starting", prompt: "You're at the station. Buy a return ticket to St Petersburg for Friday and ask when the train leaves.", sample: "Здравствуйте! Один билет в Петербург на пятницу, пожалуйста, туда и обратно. Когда отправляется поезд?" },
        { id: "ru-a2-s6", skill: "starting", prompt: "The jacket you bought is too small. Explain this to the shop assistant and ask for a bigger one.", sample: "Здравствуйте! Эта куртка мне мала. У вас есть размер побольше? Вот чек." },
        { id: "ru-a2-s7", skill: "starting", prompt: "Something in your hotel room doesn't work. Tell reception and ask for another room.", sample: "Добрый вечер! Извините, в номере не работает душ. Можно другой номер, пожалуйста?" },
        { id: "ru-a2-s8", skill: "starting", prompt: "Phone a colleague. Say who you are and move tomorrow's meeting to another day.", sample: "Алло, здравствуйте, это Луциус. Завтра я, к сожалению, не могу. Давайте встретимся в четверг, в десять часов. Вам удобно?" },
        {
          id: "ru-a2-s9",
          skill: "retell",
          prompt: "Read the story, then retell it without looking. Say at least 7 sentences, and finish with what you think of it.",
          source:
            "Однажды зимой Павел нашёл на улице маленькую собаку. Было очень холодно, и он взял её домой. На собаке был красный ошейник с телефоном, но номер не отвечал. Павел написал объявление и повесил его около метро. Прошла неделя, и он уже привык к собаке: они вместе гуляли и вместе завтракали. В воскресенье ему позвонила девушка, которую звали Лена. Она плакала от радости. Лена приехала за собакой и увидела, что Павлу очень грустно. «Приходите к нам в гости», — сказала она. Сейчас Павел и Лена гуляют с собакой вместе каждый вечер.",
          sample:
            "Зимой Павел нашёл на улице собаку. Было холодно, поэтому он взял её домой. Он написал объявление и повесил его около метро. Через неделю ему позвонила девушка. Её звали Лена, и это была её собака. Лена приехала, а Павлу было грустно. Она пригласила его в гости. Теперь они гуляют с собакой вместе. Мне нравится эта история, потому что она добрая.",
        },
        {
          id: "ru-a2-s10",
          skill: "talk",
          prompt: "Talk for about two minutes about the place where you live: where it is, what to see, the weather, the food, what is good and bad, and what a visitor should do. Say at least 12 sentences.",
          sample:
            "Я живу на Пенанге. Это остров в Малайзии. Он небольшой, но очень красивый. Здесь есть море, горы и старый город. Старый город — это самое интересное место для туристов. У нас всегда жарко, и часто идёт дождь. Зимы у нас нет. На Пенанге очень вкусная еда, но я не люблю острое. Мне нравится, что море близко. Но на дорогах много машин. Если вы приедете к нам, погуляйте по старому городу. Ещё надо подняться на гору, потому что оттуда виден весь остров.",
        },
      ],
    },
  ],
};
