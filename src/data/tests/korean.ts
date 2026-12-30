import { ask, type LevelTest, type TestGroup } from "./types";

const one = (g: Omit<TestGroup, "questions">, skill: string, options: string, why?: string, q?: string): TestGroup => ({
  ...g,
  questions: [ask(`${g.id}a`, skill, q, options, why)],
});

const REPLY = "Listen and choose the reply that fits.";
const PLACE = "Listen. Where are they?";
const TOPIC_L = "Listen. What are they talking about?";
const MATCH_L = "Listen and choose what is true.";
const TOPIC_R = "What is this about?";
const GAP = "Choose what fits in the gap.";
const NOT = "Read the notice and choose what is NOT true.";
const MATCH_R = "Read and choose what is true.";
const ORDER = "Put the sentences in the right order.";

const listening: TestGroup[] = [
  one({ id: "ko-l1", prompt: REPLY, audio: [{ speaker: "남자", text: "가방이 있어요?" }] }, "replies", "네, 가방이 있어요.|네, 가방이 커요.|아니요, 가방이에요.|아니요, 가방이 좋아요.", "있어요? asks whether there is one."),
  one({ id: "ko-l2", prompt: REPLY, audio: [{ speaker: "여자", text: "지금 뭐 해요?" }] }, "replies", "책을 읽어요.|도서관이에요.|내일 만나요.|친구가 많아요.", "뭐 해요? asks what you are doing."),
  one({ id: "ko-l3", prompt: REPLY, audio: [{ speaker: "남자", text: "몇 시에 만나요?" }] }, "time", "두 시에 만나요.|친구를 만나요.|학교에서 만나요.|자주 만나요.", "몇 시 asks what time."),
  one({ id: "ko-l4", prompt: REPLY, audio: [{ speaker: "여자", text: "처음 뵙겠습니다." }] }, "replies", "만나서 반갑습니다.|안녕히 가세요.|천만에요.|잘 먹겠습니다.", "This is said when you meet someone for the first time."),
  one({ id: "ko-l5", prompt: REPLY, audio: [{ speaker: "남자", text: "맛있게 드세요." }] }, "replies", "잘 먹겠습니다.|어서 오세요.|미안합니다.|처음 뵙겠습니다.", "잘 먹겠습니다 is said before you eat."),
  one({ id: "ko-l6", prompt: PLACE, audio: [{ speaker: "남자", text: "어디가 아프세요?" }, { speaker: "여자", text: "머리가 아프고 열이 나요." }] }, "places", "병원|은행|서점|공항", "아프다 is to hurt, 열이 나다 is to have a fever."),
  one({ id: "ko-l7", prompt: PLACE, audio: [{ speaker: "여자", text: "이 편지를 말레이시아로 보내고 싶어요." }, { speaker: "남자", text: "네, 여기에 주소를 써 주세요." }] }, "places", "우체국|식당|극장|학교", "편지 is a letter, 주소 is an address."),
  one({ id: "ko-l8", prompt: PLACE, audio: [{ speaker: "남자", text: "이 책을 언제까지 빌릴 수 있어요?" }, { speaker: "여자", text: "다음 주 금요일까지예요." }] }, "places", "도서관|옷 가게|커피숍|약국", "빌리다 is to borrow."),
  one({ id: "ko-l9", prompt: TOPIC_L, audio: [{ speaker: "여자", text: "저는 여름을 좋아해요. 민수 씨는요?" }, { speaker: "남자", text: "저는 겨울이 좋아요." }] }, "words", "계절|음식|운동|가족", "여름 is summer, 겨울 is winter: 계절 means season."),
  one({ id: "ko-l10", prompt: TOPIC_L, audio: [{ speaker: "남자", text: "이분은 누구예요?" }, { speaker: "여자", text: "우리 언니예요. 그 옆은 제 동생이에요." }] }, "words", "가족|직업|나라|취미", "언니 is an older sister, 동생 a younger sibling."),
  one({
    id: "ko-l11", prompt: MATCH_L,
    audio: [
      { speaker: "남자", text: "주말에 뭐 했어요?" },
      { speaker: "여자", text: "친구하고 영화를 봤어요." },
      { speaker: "남자", text: "재미있었어요?" },
      { speaker: "여자", text: "아니요, 영화가 너무 길었어요." },
    ],
  }, "details", "여자는 친구와 영화를 봤습니다.|여자는 영화가 재미있었습니다.|남자는 주말에 영화를 봤습니다.|영화가 짧았습니다."),
  one({
    id: "ko-l12", prompt: MATCH_L,
    audio: [
      { speaker: "여자", text: "이 치마 얼마예요?" },
      { speaker: "남자", text: "삼만 원이에요. 그런데 오늘은 이만 오천 원이에요." },
      { speaker: "여자", text: "좋아요. 하나 주세요." },
    ],
  }, "numbers", "여자는 치마를 삽니다.|오늘 치마는 삼만 원입니다.|여자는 바지를 찾습니다.|여자는 치마를 사지 않습니다.", "삼만 is 30,000, the usual price; today it is 이만 오천, 25,000."),
  one({
    id: "ko-l13", prompt: "Listen. What is the woman's main point?",
    audio: [
      { speaker: "남자", text: "매일 운동해요?" },
      { speaker: "여자", text: "네, 아침마다 삼십 분 걸어요. 걸으면 기분이 좋아요. 민수 씨도 걸어 보세요." },
    ],
  }, "gist", "걸으면 기분이 좋습니다.|아침에는 바쁩니다.|운동은 어렵습니다.|저녁에 걸어야 합니다."),
  {
    id: "ko-l14",
    prompt: "Listen to the announcement and answer both questions.",
    audio: [{ speaker: "여자", text: "손님 여러분, 안녕하세요. 오늘은 저녁 여덟 시에 문을 닫습니다. 지금 일 층에서 과일을 싸게 팔고 있습니다. 사과 다섯 개에 오천 원입니다. 감사합니다." }],
    questions: [
      ask("ko-l14a", "places", "여기는 어디입니까?", "슈퍼마켓|기차역|병원|학교"),
      ask("ko-l14b", "details", "들은 내용과 같은 것을 고르십시오.", "과일은 일 층에 있습니다.|일곱 시에 문을 닫습니다.|사과는 한 개에 오천 원입니다.|오늘은 문을 열지 않습니다.", "일 층 is the ground floor. Five apples cost 5,000 won."),
    ],
  },
];

const reading: TestGroup[] = [
  one({ id: "ko-r1", prompt: TOPIC_R, text: "사과가 있습니다. 배도 있습니다." }, "words", "과일|옷|시간|나라", "사과 is an apple, 배 a pear."),
  one({ id: "ko-r2", prompt: TOPIC_R, text: "저는 의사입니다. 동생은 선생님입니다." }, "words", "직업|이름|음식|날짜", "의사 is a doctor, 선생님 a teacher: 직업 means job."),
  one({ id: "ko-r3", prompt: TOPIC_R, text: "오늘은 비가 옵니다. 바람도 붑니다." }, "words", "날씨|취미|주말|장소", "비 is rain, 바람 is wind."),
  one({ id: "ko-r4", prompt: GAP, text: "저는 도서관( ) 책을 읽습니다." }, "particles", "에서|에|을|이", "에서 marks where an action happens."),
  one({ id: "ko-r5", prompt: GAP, text: "물을 마시고 싶습니다. 목이 ( )." }, "words", "마릅니다|좋습니다|큽니다|깁니다", "목이 마르다 is to be thirsty."),
  one({ id: "ko-r6", prompt: GAP, text: "편지를 보냅니다. 그래서 ( )에 갑니다." }, "places", "우체국|병원|공원|식당"),
  one({ id: "ko-r7", prompt: GAP, text: "저는 커피를 ( ) 마십니다. 하루에 다섯 잔 마십니다." }, "words", "많이|가끔|조금|아직", "Five cups a day is a lot: 많이."),
  one({ id: "ko-r8", prompt: GAP, text: "배가 고픕니다. ( ) 밥을 먹습니다." }, "connectors", "그래서|그렇지만|아직|또는", "그래서 means so."),
  one({ id: "ko-r9", prompt: GAP, text: "저는 친구( ) 선물을 줍니다." }, "particles", "에게|를|에서|까지", "에게 marks the person who receives something."),
  one({ id: "ko-r10", prompt: NOT, text: "한국 음식 교실\n날짜: 5월 3일 (토)\n시간: 오전 10시 ~ 12시\n장소: 문화 센터 2층\n요금: 10,000원" }, "time", "오후에 합니다.|토요일에 합니다.|두 시간 동안 합니다.|만 원입니다.", "오전 is morning, 오후 is afternoon."),
  one({ id: "ko-r11", prompt: NOT, text: "시립 박물관\n시간: 09:00 ~ 18:00\n매주 월요일은 쉽니다.\n어른 3,000원 / 어린이 무료" }, "time", "월요일에 갈 수 있습니다.|어린이는 돈을 안 냅니다.|아침 아홉 시에 문을 엽니다.|어른은 삼천 원입니다.", "쉽니다 here means closed; 무료 is free."),
  one({ id: "ko-r12", prompt: MATCH_R, text: "저는 어제 동생과 시장에 갔습니다. 동생은 모자를 샀습니다. 저는 아무것도 사지 않았습니다." }, "details", "동생이 모자를 샀습니다.|저는 혼자 시장에 갔습니다.|저는 오늘 시장에 갑니다.|저는 모자를 샀습니다."),
  one({ id: "ko-r13", prompt: MATCH_R, text: "저는 회사원입니다. 월요일부터 금요일까지 일합니다. 토요일에는 한국어를 배웁니다." }, "details", "저는 토요일에 한국어를 공부합니다.|저는 주말에 일합니다.|저는 한국어 선생님입니다.|저는 매일 한국어를 배웁니다."),
  one({ id: "ko-r14", prompt: "Read and choose the main point.", text: "제 방은 작습니다. 하지만 창문이 커서 밝습니다. 저는 제 방이 아주 마음에 듭니다." }, "gist", "저는 제 방을 좋아합니다.|저는 큰 방이 필요합니다.|저는 창문을 닫습니다.|저는 이사하고 싶습니다.", "마음에 들다 is to like."),
  one({ id: "ko-r15", prompt: ORDER, text: "(가) 그래서 약국에 갔습니다.\n(나) 어제부터 머리가 아팠습니다.\n(다) 지금은 머리가 아프지 않습니다.\n(라) 약을 사서 먹었습니다." }, "connectors", "(나)-(가)-(라)-(다)|(나)-(라)-(다)-(가)|(다)-(가)-(나)-(라)|(라)-(나)-(가)-(다)", "그래서 can't come first: something has to cause it."),
  one({ id: "ko-r16", prompt: ORDER, text: "(가) 내일은 친구의 생일입니다.\n(나) 친구가 이 가방을 좋아하면 좋겠습니다.\n(다) 그래서 선물을 사러 백화점에 갔습니다.\n(라) 백화점에서 예쁜 가방을 샀습니다." }, "connectors", "(가)-(다)-(라)-(나)|(가)-(나)-(다)-(라)|(라)-(가)-(나)-(다)|(다)-(라)-(나)-(가)", "이 가방 (this bag) has to follow the sentence about buying it."),
  {
    id: "ko-r17",
    prompt: "Read the text and answer both questions.",
    text: "저는 지난달에 한국에 왔습니다. 처음에는 한국 친구가 없어서 심심했습니다. ( ㉠ ) 지금은 친구가 많습니다. 주말마다 친구들과 같이 축구를 합니다.",
    questions: [
      ask("ko-r17a", "connectors", "㉠에 들어갈 말을 고르십시오.", "하지만|그러면|왜냐하면|또는", "하지만 means but: no friends then, many now."),
      ask("ko-r17b", "details", "이 글의 내용과 같은 것을 고르십시오.", "저는 주말에 친구들과 운동합니다.|저는 일 년 전에 한국에 왔습니다.|저는 지금 심심합니다.|저는 한국 친구가 없습니다."),
    ],
  },
  {
    id: "ko-r18",
    prompt: "Read the message and answer both questions.",
    text: "마이클 씨, 안녕하세요?\n이번 금요일 저녁 일곱 시에 우리 집에서 파티를 합니다. 제가 한국 음식을 만들 거예요. 마이클 씨도 꼭 오세요. 올 수 있으면 목요일까지 전화해 주세요.\n수진",
    questions: [
      ask("ko-r18a", "gist", "수진 씨는 왜 이 글을 썼습니까?", "파티에 초대하려고|약속을 취소하려고|음식을 부탁하려고|길을 물어보려고", "초대하다 is to invite."),
      ask("ko-r18b", "details", "이 글의 내용과 같은 것을 고르십시오.", "파티는 수진 씨 집에서 합니다.|파티는 목요일에 합니다.|마이클 씨가 음식을 만듭니다.|파티는 아침에 시작합니다.", "Thursday is only the deadline for calling."),
    ],
  },
];

export const koreanTest: LevelTest = {
  title: "TOPIK I practice test",
  compare: [
    "Based on the paper TOPIK I: listening and reading only, 100 points each. 80 points in total gives Level 1 and 140 gives Level 2.",
    "The official test has 30 listening questions in 40 minutes and 40 reading questions in 60 minutes. This one has 15 and 20, at about the same pace.",
    "Every question is worth the same here, and there are no picture questions. The real exam gives questions 2 to 4 points.",
    "You sit both parts together in the real exam. Here your best score in each part counts.",
    "The questions are original and haven't been checked by a native speaker.",
  ],
  scoring: {
    kind: "total",
    levels: [
      { name: "Level 1", from: 80 },
      { name: "Level 2", from: 140 },
    ],
  },
  skills: {
    replies: { label: "Everyday replies", hint: "Learn greetings and their set answers in pairs." },
    time: { label: "Times and days", hint: "몇 시, 오전 and 오후, and the days of the week." },
    places: { label: "Places", hint: "우체국, 병원, 도서관 and what you do in each." },
    words: { label: "Topic words", hint: "Group words by topic: weather, jobs, family, seasons, food." },
    numbers: { label: "Numbers and prices", hint: "천, 만 and prices such as 이만 오천 원." },
    particles: { label: "Particles", hint: "에 or 에서, 을/를, 이/가 and 에게." },
    connectors: { label: "Linking words", hint: "그래서, 하지만, 그리고 and what each one signals." },
    details: { label: "Finding details", hint: "Check who, when and where before you choose." },
    gist: { label: "Main idea", hint: "Ask what the speaker wants to say, not which words you recognise." },
  },
  sections: [
    { id: "ko-listening", kind: "choice", title: "Listening", minutes: 20, groups: listening },
    { id: "ko-reading", kind: "choice", title: "Reading", minutes: 30, groups: reading },
  ],
};
