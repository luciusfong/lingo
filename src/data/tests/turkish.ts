import { ask, type LevelTest, type TestGroup } from "./types";

const gap = (id: string, skill: string, text: string, options: string, why: string): TestGroup => ({
  id,
  prompt: "Choose the word that fits.",
  text,
  questions: [ask(`${id}a`, skill, undefined, options, why)],
});

const reading: TestGroup[] = [
  {
    id: "tr-r1",
    prompt: "Read the notice and answer.",
    text: "ECZANE\nHafta içi: 09.00 – 19.00\nCumartesi: 10.00 – 14.00\nPazar günü kapalı",
    questions: [ask("tr-r1a", "time", "Eczane ne zaman kapalı?", "Pazar günü|Cumartesi saat 11.00'de|Pazartesi saat 12.00'de", "Kapalı means closed, açık means open.")],
  },
  {
    id: "tr-r2",
    prompt: "Read the menu and answer.",
    text: "Mercimek çorbası: 120 TL\nTavuk şiş: 350 TL\nAyran: 60 TL\nÇay: 30 TL",
    questions: [
      ask("tr-r2a", "numbers", "Bir çorba ve bir ayran ne kadar?", "180 TL|150 TL|410 TL"),
      ask("tr-r2b", "numbers", "En ucuz ne?", "Çay|Ayran|Çorba", "En ucuz means the cheapest."),
    ],
  },
  gap("tr-r3", "verbs", "Ben her sabah otobüsle işe ___.", "gidiyorum|gidiyor|gidiyorsun", "Ben takes the ending -um."),
  gap("tr-r4", "cases", "Kitap masanın ___.", "üstünde|üstüne|üstünden", "-de says where something is."),
  gap("tr-r5", "past", "Dün akşam arkadaşımla sinemaya ___.", "gittik|gidiyoruz|gideceğiz", "Dün (yesterday) needs the past tense."),
  gap("tr-r6", "var", "Su var ama ekmek ___.", "yok|değil|hayır", "The opposite of var is yok."),
  {
    id: "tr-r7",
    prompt: "Read the text and answer.",
    text: "Benim adım Zeynep. 28 yaşındayım. Ankara'da oturuyorum ama İzmirliyim. Bir hastanede hemşireyim. Her gün saat yedide kalkıyorum ve işe metroyla gidiyorum. Hafta sonu ailemi ziyaret ediyorum.",
    questions: [
      ask("tr-r7a", "people", "Zeynep nereli?", "İzmirli|Ankaralı|İstanbullu", "-li says where you are from. She only lives in Ankara."),
      ask("tr-r7b", "places", "Zeynep nerede çalışıyor?", "Hastanede|Okulda|Bankada", "Hemşire is a nurse."),
      ask("tr-r7c", "details", "Zeynep işe nasıl gidiyor?", "Metroyla|Otobüsle|Arabayla", "-la or -le means by or with."),
    ],
  },
  {
    id: "tr-r8",
    prompt: "Read the message and answer.",
    text: "Merhaba Can,\nCumartesi günü benim doğum günüm. Saat sekizde bizim evde parti var. Pasta var ama içecek yok. Kola getirir misin?\nGörüşürüz,\nEce",
    questions: [
      ask("tr-r8a", "gist", "Ece neden yazıyor?", "Can'ı partiye davet ediyor|Can'a teşekkür ediyor|Can'dan özür diliyor", "Davet etmek is to invite."),
      ask("tr-r8b", "details", "Ece ne istiyor?", "İçecek|Pasta|Çiçek", "There is cake (pasta var) but no drinks (içecek yok)."),
    ],
  },
];

const listening: TestGroup[] = [
  {
    id: "tr-l1",
    prompt: "Listen and answer.",
    audio: [
      { speaker: "A", text: "Affedersiniz, saat kaç?" },
      { speaker: "B", text: "Saat üç buçuk." },
    ],
    questions: [ask("tr-l1a", "time", "Saat kaç?", "3.30|3.00|2.30", "Buçuk adds half an hour.")],
  },
  {
    id: "tr-l2",
    prompt: "Listen to the conversation in a shop and answer.",
    audio: [
      { speaker: "Müşteri", text: "Merhaba. Bir kilo elma, lütfen." },
      { speaker: "Satıcı", text: "Buyurun. Elli lira." },
    ],
    questions: [
      ask("tr-l2a", "details", "Müşteri ne alıyor?", "Elma|Ekmek|Portakal"),
      ask("tr-l2b", "numbers", "Ne kadar?", "50 lira|15 lira|60 lira", "Elli is 50, altmış is 60."),
    ],
  },
  {
    id: "tr-l3",
    prompt: "Listen to the directions and answer.",
    audio: [
      { speaker: "A", text: "Affedersiniz, postane nerede?" },
      { speaker: "B", text: "Düz gidin, sonra sola dönün. Parkın karşısında." },
    ],
    questions: [
      ask("tr-l3a", "places", "Postane nerede?", "Parkın karşısında|Bankanın yanında|Otelin arkasında", "Karşısında means opposite."),
      ask("tr-l3b", "places", "Hangi tarafa dönmek gerekiyor?", "Sola|Sağa|Geriye", "Sol is left, sağ is right."),
    ],
  },
  {
    id: "tr-l4",
    prompt: "Listen to the station announcement and answer.",
    audio: [{ speaker: "Anons", text: "Sayın yolcular, Ankara treni saat on ikide ikinci perondan kalkıyor." }],
    questions: [
      ask("tr-l4a", "places", "Tren nereye gidiyor?", "Ankara'ya|İzmir'e|Bursa'ya"),
      ask("tr-l4b", "time", "Tren saat kaçta kalkıyor?", "12.00|10.00|2.00", "On iki is 12. İkinci (second) is the platform."),
    ],
  },
  {
    id: "tr-l5",
    prompt: "Listen to the phone call and answer.",
    audio: [
      { speaker: "Ali", text: "Alo, Selin? Bu akşam ne yapıyorsun?" },
      { speaker: "Selin", text: "Evdeyim, ders çalışıyorum. Yarın sınavım var." },
      { speaker: "Ali", text: "Tamam. O zaman cuma günü buluşalım mı?" },
      { speaker: "Selin", text: "Olur, görüşürüz!" },
    ],
    questions: [
      ask("tr-l5a", "details", "Selin bu akşam ne yapıyor?", "Ders çalışıyor|Sinemaya gidiyor|Yemek yapıyor"),
      ask("tr-l5b", "details", "Selin'in yarın nesi var?", "Sınavı|Toplantısı|Partisi", "Sınav is an exam."),
      ask("tr-l5c", "time", "Ne zaman buluşuyorlar?", "Cuma günü|Yarın|Bu akşam"),
    ],
  },
];

export const turkishTest: LevelTest = {
  title: "Turkish A1 practice test",
  compare: [
    "There is no official Turkish A1 exam to copy: certificates from the official TYS exam start at B2.",
    "This uses the four skills that TYS tests (reading, listening, writing and speaking) at CEFR A1 level.",
    "The 66% pass mark is this app's choice, to match the Russian test. It isn't an official Turkish rule.",
    "The questions are original and haven't been checked by a native speaker.",
  ],
  scoring: { kind: "each", pass: 66 },
  skills: {
    time: { label: "Times and days", hint: "Saat kaç, buçuk, and the days of the week." },
    numbers: { label: "Numbers and prices", hint: "Count in tens to 100, then in hundreds, and say prices." },
    verbs: { label: "Present tense endings", hint: "Gidiyorum, gidiyorsun, gidiyor." },
    past: { label: "Past tense", hint: "Gittim, gittin, gitti, with dün." },
    cases: { label: "Place endings", hint: "-de for at, -e for to, -den for from." },
    var: { label: "Var and yok", hint: "Var for there is, yok for there isn't." },
    people: { label: "Personal details", hint: "Nerelisin, kaç yaşındasın, and the ending -li." },
    places: { label: "Places and directions", hint: "Sağ, sol, düz, yanında, karşısında." },
    details: { label: "Finding details", hint: "Read or listen once for the topic, then again for the answer." },
    gist: { label: "Main idea", hint: "Ask why the person is writing before you look for details." },
    questions: { label: "Asking questions", hint: "Ne, nerede, ne zaman, and mi/mı/mu/mü." },
    letter: { label: "Writing a message", hint: "Practise a greeting, 8 short sentences and two questions." },
    replies: { label: "Answering questions aloud", hint: "Give full-sentence answers to everyday questions." },
    starting: { label: "Starting a conversation", hint: "Practise asking for things and asking the way." },
    talk: { label: "Speaking about yourself", hint: "Prepare 6 sentences about yourself and say them without notes." },
  },
  sections: [
    { id: "tr-reading", kind: "choice", title: "Reading", minutes: 15, groups: reading },
    { id: "tr-listening", kind: "choice", title: "Listening", minutes: 12, groups: listening },
    {
      id: "tr-writing",
      kind: "writing",
      title: "Writing",
      minutes: 20,
      task: "Write a message in Turkish to Deniz, a new pen friend. Write at least 8 sentences.",
      points: ["your name and where you're from", "where you live", "your work", "what you like", "at least two questions for Deniz"],
      minSentences: 8,
      minQuestions: 2,
      sample:
        "Merhaba Deniz!\nBenim adım Lucius. Malezyalıyım. Penang'da yaşıyorum. Mühendisim. Bir şirkette çalışıyorum. Çok işim var. Müzik seviyorum. Acı sevmem. Türkçe öğreniyorum. Türkiye'ye gitmek istiyorum. Sen nerede yaşıyorsun? Ne iş yapıyorsun?\nGörüşürüz!\nLucius",
      checklist: [
        { skill: "letter", text: "I wrote at least 8 sentences." },
        { skill: "letter", text: "I covered every point in the task." },
        { skill: "letter", text: "I opened and closed it like a message." },
        { skill: "questions", text: "I asked at least two questions." },
        { skill: "verbs", text: "My verb endings match the person (yaşıyorum, yaşıyorsun)." },
        { skill: "cases", text: "My place endings follow vowel harmony (Penang'da, şirkette)." },
      ],
    },
    {
      id: "tr-speaking",
      kind: "speaking",
      title: "Speaking",
      minutes: 10,
      tasks: [
        { id: "tr-s1", skill: "replies", prompt: "Listen and answer in full sentences.", cue: "Merhaba! Adınız ne? Nerelisiniz?", sample: "Merhaba! Benim adım Lucius. Malezyalıyım." },
        { id: "tr-s2", skill: "replies", prompt: "Listen and answer in a full sentence.", cue: "Ne iş yapıyorsunuz?", sample: "Mühendisim. Bir şirkette çalışıyorum." },
        { id: "tr-s3", skill: "replies", prompt: "Listen and answer in a full sentence.", cue: "Ne yapmayı seviyorsunuz?", sample: "Müzik dinlemeyi seviyorum." },
        { id: "tr-s4", skill: "starting", prompt: "You're in a café. Order a tea and a simit, and ask the price.", sample: "Merhaba! Bir çay ve bir simit, lütfen. Ne kadar?" },
        { id: "tr-s5", skill: "starting", prompt: "You're lost in the street. Ask a passer-by where the metro is and whether it's far.", sample: "Affedersiniz, metro nerede? Uzak mı?" },
        {
          id: "tr-s6",
          skill: "talk",
          prompt: "Talk about yourself for about a minute: name, home, work, likes and plans. Say at least 6 sentences.",
          sample: "Benim adım Lucius. Malezyalıyım. Penang'da yaşıyorum. Mühendisim. Müzik seviyorum. Türkçe öğreniyorum. Türkiye'ye gitmek istiyorum.",
        },
      ],
    },
  ],
};
