import { ask, type LevelTest, type TestGroup } from "./types";

/** One gap-fill sentence. */
const gap = (id: string, skill: string, text: string, options: string, why: string): TestGroup => ({
  id,
  prompt: "Choose the word that fits.",
  text,
  questions: [ask(id, skill, undefined, options, why)],
});

const grammar: TestGroup[] = [
  gap("ru-g1", "questions", "— ___ ты идёшь?\n— В магазин.", "Куда|Где|Откуда", "Куда asks where to; где asks where something is."),
  gap("ru-g2", "questions", "— ___ вы живёте?\n— В Москве.", "Где|Куда|Когда", "Living somewhere is a location, so где."),
  gap("ru-g3", "questions", "— ___ это?\n— Это мой брат.", "Кто|Что|Где", "Кто is for people, что for things."),
  gap("ru-g4", "questions", "— ___ вас зовут?\n— Анна.", "Как|Кто|Что", "Literally 'how do they call you?'"),
  gap("ru-g5", "questions", "— ___ стоит этот чай?\n— Сто рублей.", "Сколько|Как|Какой", "Сколько means how much."),

  gap("ru-g6", "gender", "Это ___ машина.", "моя|мой|моё", "Машина ends in -а, so it is feminine: моя."),
  gap("ru-g7", "gender", "___ письмо лежит на столе.", "Новое|Новый|Новая", "Письмо ends in -о, so it is neuter: новое."),
  gap("ru-g8", "gender", "Какой хороший ___!", "день|погода|утро", "Какой хороший is masculine, and only день is masculine."),
  gap("ru-g9", "gender", "Где ___ паспорт?", "ваш|ваша|ваше", "Паспорт ends in a consonant, so it is masculine: ваш."),

  gap("ru-g10", "genitive", "У меня нет ___.", "времени|время|временем", "After нет, use the genitive: время becomes времени."),
  gap("ru-g11", "genitive", "Это книга ___.", "Анны|Анна|Анне", "The owner goes in the genitive: Анна becomes Анны."),
  gap("ru-g12", "genitive", "В группе пять ___.", "студентов|студенты|студента", "From 5 to 20, use the genitive plural."),
  gap("ru-g13", "genitive", "Мой друг приехал из ___.", "Китая|Китай|Китае", "Из (from) takes the genitive."),

  gap("ru-g14", "dative", "___ нужно позвонить домой.", "Мне|Я|Меня", "With нужно, the person is in the dative: мне."),
  gap("ru-g15", "dative", "Я часто звоню ___.", "маме|маму|мама", "Звонить takes the dative: you call 'to' someone."),
  gap("ru-g16", "dative", "___ 25 лет.", "Моему брату|Мой брат|Моего брата", "Age uses the dative: 'to my brother are 25 years'."),
  gap("ru-g17", "dative", "___ нравится этот город.", "Ей|Она|Её", "With нравиться, the person who likes is in the dative."),

  gap("ru-g18", "accusative", "Я читаю интересную ___.", "книгу|книга|книге", "The object is accusative: -а becomes -у."),
  gap("ru-g19", "accusative", "Я хорошо знаю ___.", "Ивана|Иван|Ивану", "For a man or an animal, the accusative looks like the genitive."),
  gap("ru-g20", "accusative", "Летом мы поедем в ___.", "Россию|России|Россия", "Going somewhere: в plus the accusative."),
  gap("ru-g21", "accusative", "Мы смотрели фильм в ___.", "субботу|суббота|субботе", "Days of the week take в plus the accusative."),

  gap("ru-g22", "instrumental", "Я пью чай с ___.", "лимоном|лимон|лимоне", "С (with) takes the instrumental: -ом."),
  gap("ru-g23", "instrumental", "Мой отец работает ___.", "врачом|врач|врача", "Работать plus a job takes the instrumental."),
  gap("ru-g24", "instrumental", "Вечером я гуляю с ___.", "друзьями|друзья|друзьях", "С (with) takes the instrumental: друзьями."),

  gap("ru-g25", "prepositional", "Мы живём в большом ___.", "городе|город|города", "Location: в plus the prepositional, -е."),
  gap("ru-g26", "prepositional", "Книга лежит на ___.", "столе|стол|стола", "Location: на plus the prepositional, -е."),
  gap("ru-g27", "prepositional", "Мы говорим о ___.", "погоде|погода|погоду", "О (about) takes the prepositional."),

  gap("ru-g28", "motion", "Сейчас я ___ домой пешком.", "иду|еду|хожу", "On foot, one direction, right now: иду."),
  gap("ru-g29", "motion", "Каждый день я ___ на работу на автобусе.", "езжу|иду|хожу", "By transport and repeatedly: езжу."),
  gap("ru-g30", "motion", "Завтра мы ___ в Петербург на поезде.", "поедем|пойдём|ездили", "A future trip by transport: поедем."),
  gap("ru-g31", "motion", "Вчера они ___ в театр.", "ходили|идут|пойдут", "Вчера needs the past: they went and came back."),

  gap("ru-g32", "verbs", "Ты ___ по-английски?", "говоришь|говорит|говорите", "Ты takes -ишь here."),
  gap("ru-g33", "verbs", "Они ___ в университете.", "учатся|учится|учимся", "Они takes -ат, then -ся."),
  gap("ru-g34", "verbs", "Вы ___ кофе или чай?", "хотите|хочет|хотят", "Хотеть is irregular: вы хотите."),
  gap("ru-g35", "verbs", "Я ___ на гитаре.", "играю|играет|играть", "Я takes -ю."),

  gap("ru-g36", "aspect", "Вчера Анна весь вечер ___ письмо.", "писала|написала|напишет", "Весь вечер stresses how long it took, so use the imperfective."),
  gap("ru-g37", "aspect", "Он уже ___ эту книгу и теперь читает новую.", "прочитал|читает|прочитает", "It is finished, so use the perfective past."),
  gap("ru-g38", "aspect", "Завтра я обязательно ___ тебе.", "позвоню|звонил|позвонит", "One future call: perfective, я form."),
  gap("ru-g39", "aspect", "Каждое утро он ___ газету.", "читает|прочитал|прочитать", "A habit takes the imperfective present."),

  gap("ru-g40", "words", "Сегодня холодно. Возьми ___!", "шапку|словарь|билет", "Шапка is a warm hat."),
  gap("ru-g41", "words", "Я хочу есть. Пойдём в ___!", "столовую|аптеку|библиотеку", "Столовая is a canteen."),
  gap("ru-g42", "words", "Сегодня среда, завтра будет ___.", "четверг|вторник|пятница", "Среда is Wednesday, четверг is Thursday."),
  gap("ru-g43", "words", "Сестра моей мамы — это моя ___.", "тётя|бабушка|дочь", "Your mother's sister is your aunt, тётя."),
  gap("ru-g44", "words", "Зима, весна, лето, ___.", "осень|день|вечер", "The four seasons end with осень, autumn."),
];

const reading: TestGroup[] = [
  {
    id: "ru-r1",
    prompt: "Read the notice and answer.",
    text: "АПТЕКА\nРаботаем каждый день с 9:00 до 21:00.\nПерерыв с 13:00 до 14:00.",
    questions: [ask("ru-r1a", "time", "Когда аптека закрыта?", "В 13:30|В 10:00|В 20:00", "Перерыв is the lunch break.")],
  },
  {
    id: "ru-r2",
    prompt: "Read the advert and answer.",
    text: "Продаю велосипед. Новый, синий.\nЦена — 8000 рублей.\nЗвоните после 18:00.",
    questions: [
      ask("ru-r2a", "details", "Какой это велосипед?", "Новый|Старый|Красный"),
      ask("ru-r2b", "time", "Когда можно звонить?", "Вечером|Утром|Днём", "После 18:00 is after 6 pm."),
    ],
  },
  {
    id: "ru-r3",
    prompt: "Choose the sentence that comes next.",
    text: "Мой брат очень любит животных. …",
    questions: [ask("ru-r3a", "gist", undefined, "Дома у него две собаки и кошка.|Вчера он купил новую машину.|Он работает в банке.", "Животные are animals.")],
  },
  {
    id: "ru-r4",
    prompt: "Read the letter and answer.",
    text: "Привет, Марко!\nКак дела? Я уже месяц живу в Казани. Город большой и красивый. Я учусь в университете и живу в общежитии. Погода плохая: каждый день идёт дождь. В субботу мы с друзьями ходили в музей, а в воскресенье я отдыхала дома. Приезжай летом!\nТвоя Лаура",
    questions: [
      ask("ru-r4a", "places", "Где живёт Лаура?", "В общежитии|В гостинице|В музее", "Общежитие is a student hostel."),
      ask("ru-r4b", "details", "Какая сейчас погода в Казани?", "Идёт дождь|Идёт снег|Жарко"),
      ask("ru-r4c", "details", "Что делала Лаура в воскресенье?", "Отдыхала дома|Ходила в музей|Была в университете", "The museum was on Saturday, в субботу."),
    ],
  },
  {
    id: "ru-r5",
    prompt: "Read the text and answer.",
    text: "Сергей — врач. Он родился в маленьком городе, но сейчас живёт в Москве. Каждое утро он встаёт в шесть часов и едет на работу на метро. Он работает в больнице до пяти часов. Вечером Сергей изучает китайский язык, потому что летом хочет поехать в Китай. Его жена Ольга — учительница. У них есть сын. Ему семь лет.",
    questions: [
      ask("ru-r5a", "places", "Где работает Сергей?", "В больнице|В школе|В метро"),
      ask("ru-r5b", "details", "Почему Сергей изучает китайский язык?", "Он хочет поехать в Китай|Его жена из Китая|Он работает в Китае", "Потому что gives the reason."),
      ask("ru-r5c", "people", "Сколько лет сыну?", "Семь|Шесть|Пять", "Шесть is when Sergey gets up; пять is when he finishes work."),
    ],
  },
];

const listening: TestGroup[] = [
  {
    id: "ru-l1",
    prompt: "Listen and answer.",
    audio: [
      { speaker: "А", text: "Когда начинается фильм?" },
      { speaker: "Б", text: "В семь часов. А сейчас шесть." },
      { speaker: "А", text: "Хорошо, у нас есть час." },
    ],
    questions: [ask("ru-l1a", "time", "Когда начинается фильм?", "В 7 часов|В 6 часов|В час")],
  },
  {
    id: "ru-l2",
    prompt: "Listen to the conversation in a shop and answer.",
    audio: [
      { speaker: "А", text: "Здравствуйте. Дайте, пожалуйста, чёрный хлеб и молоко." },
      { speaker: "Б", text: "Пожалуйста. Сто двадцать рублей." },
    ],
    questions: [
      ask("ru-l2a", "details", "Что покупает человек?", "Хлеб и молоко|Хлеб и сыр|Молоко и чай"),
      ask("ru-l2b", "numbers", "Сколько это стоит?", "120 рублей|112 рублей|220 рублей", "Сто is 100, двадцать is 20."),
    ],
  },
  {
    id: "ru-l3",
    prompt: "Listen to the phone call and answer.",
    audio: [
      { speaker: "Анна", text: "Алло, Виктор? Это Анна. Ты придёшь сегодня на урок?" },
      { speaker: "Виктор", text: "Нет, я болею. У меня температура." },
      { speaker: "Анна", text: "Жаль. Тогда я позвоню тебе завтра." },
    ],
    questions: [
      ask("ru-l3a", "details", "Почему Виктор не придёт на урок?", "Он болеет|Он работает|Он в другом городе", "Я болею means I'm ill."),
      ask("ru-l3b", "details", "Что Анна сделает завтра?", "Позвонит Виктору|Пойдёт к врачу|Пойдёт в театр"),
    ],
  },
  {
    id: "ru-l4",
    prompt: "Listen to the station announcement and answer.",
    audio: [{ speaker: "Диктор", text: "Внимание! Поезд Москва — Казань отправляется в десять часов с третьей платформы." }],
    questions: [
      ask("ru-l4a", "places", "Куда идёт поезд?", "В Казань|В Москву|В Самару", "The second city is where the train is going."),
      ask("ru-l4b", "numbers", "Какая платформа?", "Третья|Вторая|Десятая"),
    ],
  },
  {
    id: "ru-l5",
    prompt: "Listen to Maria and answer.",
    audio: [
      {
        speaker: "Мария",
        text: "Меня зовут Мария. Я живу в Новосибирске. У меня большая семья: муж, две дочери и сын. Я работаю в библиотеке. В свободное время я люблю готовить и читать. Летом мы всегда ездим на море.",
      },
    ],
    questions: [
      ask("ru-l5a", "people", "Сколько детей у Марии?", "Трое|Двое|Четверо", "Две дочери и сын: two daughters and a son."),
      ask("ru-l5b", "places", "Где работает Мария?", "В библиотеке|В школе|В ресторане"),
      ask("ru-l5c", "places", "Где семья отдыхает летом?", "На море|В горах|Дома"),
    ],
  },
];

export const russianTest: LevelTest = {
  title: "TORFL A1 (ТЭУ) practice test",
  compare: [
    "The official test has the same five parts and the same pass mark: 66% in every part. You can retake one part on its own.",
    "This one is shorter. A published official sample has 70 grammar tasks in 50 minutes; here you get 24.",
    "In the real exam, examiners mark writing and speaking. Here you mark them yourself against a sample.",
    "The questions are original and haven't been checked by a native speaker.",
  ],
  scoring: { kind: "each", pass: 66 },
  skills: {
    questions: { label: "Question words", hint: "Где, куда, откуда, кто, что, как and сколько." },
    gender: { label: "Gender and agreement", hint: "Match мой, моя, моё and новый, новая, новое to the noun." },
    genitive: { label: "Genitive case", hint: "After нет and из, for owners, and after numbers from 5." },
    dative: { label: "Dative case", hint: "Мне нужно, мне нравится, ages, and звонить маме." },
    accusative: { label: "Accusative case", hint: "Objects (читаю книгу), destinations (в Россию) and days (в субботу)." },
    instrumental: { label: "Instrumental case", hint: "С лимоном, с друзьями and работать врачом." },
    prepositional: { label: "Prepositional case", hint: "Where something is (в городе, на столе) and о погоде." },
    motion: { label: "Verbs of motion", hint: "Идти or ходить on foot, ехать or ездить by transport." },
    verbs: { label: "Present tense endings", hint: "Я говорю, ты говоришь, они говорят, and хотеть." },
    aspect: { label: "Past, future and aspect", hint: "Писать for the process, написать for the result." },
    words: { label: "Everyday words", hint: "Days, seasons, family, clothes and places in town." },
    time: { label: "Times and days", hint: "В семь часов, с девяти до пяти, утром, вечером." },
    numbers: { label: "Numbers and prices", hint: "Say prices up to 1,000 aloud, plus первый, второй, третий." },
    places: { label: "Places", hint: "Places in town with в and на, and куда or где." },
    people: { label: "Family and age", hint: "У меня есть…, ему семь лет, and family words." },
    details: { label: "Finding details", hint: "Read or listen once for the topic, then again for the answer." },
    gist: { label: "Following a text", hint: "Work out the topic first, then see which sentence fits." },
    letter: { label: "Writing a letter", hint: "Practise a greeting, 12 short sentences and two questions." },
    replies: { label: "Answering questions aloud", hint: "Give full-sentence answers to everyday questions." },
    starting: { label: "Starting a conversation", hint: "Practise asking for things and asking the way." },
    talk: { label: "Speaking about yourself", hint: "Prepare 10 sentences about yourself and say them without notes." },
  },
  sections: [
    { id: "ru-grammar", kind: "choice", title: "Vocabulary and grammar", minutes: 14, groups: grammar, draw: 24 },
    { id: "ru-reading", kind: "choice", title: "Reading", minutes: 13, groups: reading },
    { id: "ru-listening", kind: "choice", title: "Listening", minutes: 15, groups: listening },
    {
      id: "ru-writing",
      kind: "writing",
      title: "Writing",
      minutes: 30,
      task: "Write a letter in Russian to Oleg, a new pen friend. Write at least 12 sentences. You may use a dictionary.",
      points: ["your name and where you live", "your work", "what you like doing", "the weather where you live", "a trip you'd like to take", "at least two questions for Oleg"],
      minSentences: 12,
      minQuestions: 2,
      sample:
        "Здравствуй, Олег!\nМеня зовут Луциус. Я живу в Малайзии, на острове Пенанг. Я инженер. Я работаю в компании. Ещё я работаю в IT. У меня много работы. Вечером я изучаю русский язык. Я люблю музыку. У нас всегда жарко, зимы нет. Я не люблю острое. Я хочу поехать в Россию. А где ты живёшь? Что ты любишь делать?\nПиши!\nЛуциус",
      checklist: [
        { skill: "letter", text: "I wrote at least 12 sentences." },
        { skill: "letter", text: "I covered every point in the task." },
        { skill: "letter", text: "I opened and closed it like a letter." },
        { skill: "questions", text: "I asked at least two questions." },
        { skill: "verbs", text: "My verb endings match the person (я живу, ты живёшь)." },
        { skill: "prepositional", text: "My case endings are right after в and на." },
      ],
    },
    {
      id: "ru-speaking",
      kind: "speaking",
      title: "Speaking",
      minutes: 10,
      tasks: [
        { id: "ru-s1", skill: "replies", prompt: "Listen and answer in a full sentence.", cue: "Здравствуйте! Как вас зовут? Откуда вы?", sample: "Здравствуйте! Меня зовут Луциус. Я из Малайзии." },
        { id: "ru-s2", skill: "replies", prompt: "Listen and answer in a full sentence.", cue: "Кем вы работаете?", sample: "Я инженер. Ещё я работаю в IT." },
        { id: "ru-s3", skill: "replies", prompt: "Listen and answer in a full sentence.", cue: "Что вы любите делать в свободное время?", sample: "Я люблю слушать музыку и изучаю русский язык." },
        { id: "ru-s4", skill: "starting", prompt: "You're in a café. Order tea and something to eat, and ask the price.", sample: "Здравствуйте! Чай с лимоном и блины, пожалуйста. Сколько это стоит?" },
        { id: "ru-s5", skill: "starting", prompt: "You're lost in the street. Ask a passer-by where the metro is and whether it's far.", sample: "Извините, скажите, пожалуйста, где метро? Это далеко?" },
        {
          id: "ru-s6",
          skill: "talk",
          prompt: "Talk about yourself for about a minute: name, home, work, free time and plans. Say at least 8 sentences.",
          sample: "Меня зовут Луциус. Я живу в Малайзии, на Пенанге. Я инженер. Я работаю в компании. У меня много работы. Вечером я изучаю русский язык. Я люблю музыку. Я хочу поехать в Россию.",
        },
      ],
    },
  ],
};
