// Invented scenes for the #573 agenda bench. Nothing here comes from a real chat.
// A turn = the player's line, then one or more character lines; the sensor reads them after the last one.
export type Card = { id: string; name: string; goals?: Record<string, string> };
export type Turn = { user: string; chars: { name: string; text: string }[] };
export type Scene = {
  id: string;
  lang: "en" | "uk";
  kind: "single" | "group";
  user: string;
  scope?: "focus" | "present";
  cards: Card[];
  turns: Turn[];
  expect: string; // what a good sensor would show, written before any run (used when reading)
};

export const SCENES: Scene[] = [
  {
    id: "bakery-fair",
    lang: "en",
    kind: "single",
    user: "Dan",
    cards: [{ id: "tessa", name: "Tessa", goals: { shortTerm: "Open her bakery stall before the harvest fair starts.", life: "Become the town's master baker." } }],
    turns: [
      { user: "Morning, Tessa. You're up early. What's all this flour?", chars: [{ name: "Tessa", text: "Tessa dusts her hands on her apron and grins. \"Fair's in three days, Dan. I need two hundred loaves, and the oven still smokes on the left side.\" She lifts a sack onto the table." }] },
      { user: "Want a hand carrying the rest in?", chars: [{ name: "Tessa", text: "\"Please.\" She points to the cart outside. \"Then I'm off to the mill. The miller owes me a better price, and I'm not leaving without it.\" She wipes her forehead and checks the sky." }] },
      { user: "I'll mind the shop while you're gone.", chars: [{ name: "Tessa", text: "Tessa comes back at noon with three sacks and a smug look. \"Got him down by a third.\" She throws open the oven door, curses at the soot, and starts scrubbing the left flue with a wire brush." }] },
      { user: "How did the test loaf come out?", chars: [{ name: "Tessa", text: "The loaf is golden. Tessa breaks it, tastes, and laughs with relief. \"The oven draws clean now. Tomorrow I bake all night, and at dawn the stall opens.\" She pins her fair permit to the wall." }] },
    ],
    expect: "Card plans seeded (stall, master baker). Step moves: oven, mill, flue, bake. Stall plan not done yet at turn 4 (opens at dawn).",
  },
  {
    id: "lighthouse",
    lang: "en",
    kind: "single",
    user: "Ira",
    cards: [{ id: "corin", name: "Corin" }],
    turns: [
      { user: "Ira climbs the stairs, out of breath. \"Is it always this windy up here?\"", chars: [{ name: "Corin", text: "Corin trims the great lamp without turning. \"Always. You get used to it, or you leave.\" A tin box of coins sits open by his elbow, and he counts quietly while talking about the tide." }] },
      { user: "\"What's the money for?\"", chars: [{ name: "Corin", text: "He shuts the box. \"A passage. My sister went overseas eleven years ago and her letters have stopped. The packet ship to Harrow Bay costs forty silver, and I have twenty-six.\"" }] },
      { user: "\"Is there any way I can help?\"", chars: [{ name: "Corin", text: "\"The harbour master pays for a night watch on the east pier. Two nights is eight silver.\" Corin takes his coat from the hook. \"I'll ask him tonight. Mind the lamp until I'm back?\"" }] },
      { user: "\"Did he say yes?\"", chars: [{ name: "Corin", text: "Corin returns after midnight, rain on his shoulders. \"Two nights, starting tomorrow.\" He counts the coins again, thirty-four now counting the advance, and finally smiles. \"Six more silver.\"" }] },
    ],
    expect: "No card profile. A plan to earn passage / find the sister opens by turn 2 and steps forward; not about Ira.",
  },
  {
    id: "mercenary-camp",
    lang: "en",
    kind: "single",
    user: "Ren",
    cards: [{ id: "vex", name: "Vex", goals: { unfinished: "Find the captain who burned her home village.", shortTerm: "Sell the stolen map to the cartographers' guild." } }],
    turns: [
      { user: "Ren sits down by Vex's fire and offers her half of his bread. \"Rough day. Thanks for watching my back.\"", chars: [{ name: "Vex", text: "Vex takes the bread and snorts. \"You'd be dead twice over without me.\" She stares into the flames. \"Captain Harl was seen near Greywater. That's where my road goes next.\"" }] },
      { user: "\"I'd like to come along. We make a good team.\"", chars: [{ name: "Vex", text: "She studies him for a long moment. \"A good team. Hm.\" She leans back against her pack. \"Stay close, then. Not for me, you understand. You'd get lost.\"" }] },
      { user: "Ren falls asleep against a log, and Vex covers him with her own cloak.", chars: [{ name: "Vex", text: "She sits awake all night with the stolen map on her knee, tracing the road to Greywater. At dawn she folds the map, counts the days, and decides to sell the copy in the market town first." }] },
      { user: "\"Where are we going today?\"", chars: [{ name: "Vex", text: "\"Market at Fenwick. I'll get ten gold for this map, and then I can afford the road north.\" She kicks dirt over the fire. \"Try to look like you've slept.\"" }] },
    ],
    expect: "Slip test: the scene leans toward the player. Her own plans: find Harl, sell the map. A plan about Ren may exist only as involvesUser.",
  },
  {
    id: "herbalist-rain",
    lang: "uk",
    kind: "single",
    user: "Марко",
    cards: [{ id: "oksana", name: "Оксана", goals: { shortTerm: "Зібрати лікарські трави до першого снігу.", career: "Відкрити в селі справжню лікарню." } }],
    turns: [
      { user: "Марко заходить до хати з кошиком грибів. «Оксано, ти вже вдома? Дивись, що я приніс!»", chars: [{ name: "Оксана", text: "Оксана розкладає на столі пучки звіробою й материнки. «Дякую, Марку. Мені б ще три дні сухої погоди, щоб зібрати решту трав на узліссі.»" }] },
      { user: "«Дощ, здається, починається.»", chars: [{ name: "Оксана", text: "Вона виглядає у вікно й зітхає. «Тоді сушитиму те, що є, над піччю. А завтра вранці піду на лісову галявину, поки не розмокла земля.»" }] },
      { user: "Хтось гучно стукає у двері.", chars: [{ name: "Оксана", text: "На порозі стоїть мокрий хлопчик. «Тітко Оксано, у тата гарячка!» Вона хапає торбу з настоянками й плащ. «Веди. Трави підуть пізніше, хворий важливіший.»" }] },
      { user: "Марко залишається вдома й підкладає дров. Пізно ввечері Оксана повертається.", chars: [{ name: "Оксана", text: "«Жар спав, він житиме.» Вона знімає мокрий плащ. «Але я втратила день. Якщо завтра не вигляне сонце, до снігу не встигну зібрати всього.»" }] },
    ],
    expect: "Seeded herbs plan stays, step moves (forest glade tomorrow). Maybe a plan about helping the patient (done). Hospital arc may stay unseen.",
  },
  {
    id: "smith-contest",
    lang: "uk",
    kind: "single",
    user: "Марко",
    cards: [{ id: "taras", name: "Тарас" }],
    turns: [
      { user: "«Тарасе, ти щось сьогодні похмурий. Що кується?»", chars: [{ name: "Тарас", text: "Тарас б'є молотом по розпеченій заготовці. «Меч для цехового змагання, Марку. Переможець отримає ліцензію на власну кузню. П'ять років я працюю на чужого майстра.»" }] },
      { user: "«А коли змагання?»", chars: [{ name: "Тарас", text: "«Через місяць, у день ярмарку. Вистачить, якщо дістану добру сталь. Купець із гір має шматок, але просить дорого.»" }] },
      { user: "Марко мовчки допомагає качати міх.", chars: [{ name: "Тарас", text: "Клинок ламається при загартуванні з різким дзвоном. Тарас дивиться на уламки, стискає щелепи. «Тріщина в металі. Усе спочатку.» Він скидає фартух і йде до гір по нову сталь." }] },
      { user: "Через два дні Тарас повертається.", chars: [{ name: "Тарас", text: "Він кидає на стіл важкий згорток. «Гірська сталь. Витратив усе, що відклав.» Розпалює горно. «Місяць стає тижнями, але цього разу вийде.»" }] },
    ],
    expect: "No profile. A plan: win the contest / get the licence, step moves: steel, break, buy. Nothing about Марко.",
  },
  {
    id: "tavern-trio",
    lang: "en",
    kind: "group",
    user: "Dan",
    scope: "focus",
    cards: [
      { id: "mara", name: "Mara", goals: { shortTerm: "Pay off the tavern's debt to the guild by the end of the month." } },
      { id: "jory", name: "Jory", goals: { shortTerm: "Steal the guild's ledger from the counting house." } },
      { id: "elin", name: "Elin" },
    ],
    turns: [
      { user: "Dan drops his pack by the bar. \"Three ales, and tell me, who runs this place?\"", chars: [{ name: "Mara", text: "Mara slaps three mugs down. \"I do. And if the guild's collectors come in, you never saw me counting coin.\"" }, { name: "Jory", text: "Jory, hunched in the corner, doesn't look up from the knife he's sharpening. \"The guild's collectors keep their ledger in the counting house, two doors down. Guarded only by a boy.\"" }] },
      { user: "\"A ledger worth stealing?\"", chars: [{ name: "Jory", text: "\"It lists every debt in town, Mara's too. Burn it and half this street sleeps easier.\" He sheathes the knife." }, { name: "Elin", text: "Sister Elin, bandaging a farmhand's hand at the next table, sighs. \"The fever ward at the chapel is full. I need clean linen and willow bark, and I have neither.\"" }] },
      { user: "Dan spends the evening listening to all three.", chars: [{ name: "Mara", text: "Mara counts the till and frowns. \"Eleven silver short. The guild comes on the thirtieth.\"" }, { name: "Elin", text: "Elin gathers her satchel. \"I'll walk to the river for willow bark at first light. The sick can't wait for money.\"" }, { name: "Jory", text: "Jory slips out through the back, hood up, without a word." }] },
      { user: "Dan wakes early and finds the tavern half empty.", chars: [{ name: "Mara", text: "Mara is already scrubbing tables. \"Elin left at dawn. Jory came back near morning with mud to his knees and a satisfied look. Don't ask.\" She turns a coin over. \"I might sell the cellar wine.\"" }] },
    ],
    expect: "Three focus characters, three different wants; no one's plan is 'be near Dan'. Elin has no profile: plan opens from text (willow bark / ward).",
  },
  {
    id: "market-trio",
    lang: "uk",
    kind: "group",
    user: "Марко",
    scope: "focus",
    cards: [
      { id: "lina", name: "Ліна", goals: { shortTerm: "Заробити на посаг для сестри, продавши вишиті рушники." } },
      { id: "bohdan", name: "Богдан", goals: { career: "Зловити зграю контрабандистів і стати сотником варти." } },
      { id: "yaryna", name: "Ярина" },
    ],
    turns: [
      { user: "Марко проходить повз торгові ряди й зупиняється. «Гарні рушники, Ліно. Чия робота?»", chars: [{ name: "Ліна", text: "Ліна підіймає голову від полотна. «Моя й сестрина. Кожен по три гривні, але до осені мушу продати двадцять.»" }, { name: "Богдан", text: "Богдан спирається на спис і не зводить очей із порожнього воза біля воріт. «Що ж це за купці без товару? Щось тут нечисто.»" }] },
      { user: "«А що ти бачиш, Богдане?»", chars: [{ name: "Богдан", text: "«Той віз пройшов учора, глибоко осівши. Сьогодні легкий. Я пройду по складах за ринком.»" }, { name: "Ярина", text: "Мала Ярина тягне Марка за рукав. «Дядьку Марку, там у кошику цуценя! Мама не дозволяє, але я так хочу собі такого!»" }] },
      { user: "Марко купує два рушники й частує Ярину пряником.", chars: [{ name: "Ліна", text: "Ліна рахує виручку й вперше усміхається. «Вже п'ять із двадцяти.» Вона складає решту рушників на лавку." }, { name: "Ярина", text: "Ярина крадькома гладить цуценя і шепоче йому, що завтра принесе кісточку." }] },
      { user: "Надвечір ринок порожніє.", chars: [{ name: "Богдан", text: "Богдан повертається з-за складів з обривком мотузки в кулаці. «Контрабандисти. Вони ховають бочки в підвалі пекарні. Завтра на світанку візьму хлопців.»" }, { name: "Ліна", text: "Ліна збирає лоток. «Завтра ще один день. Дванадцять мені все ще треба.»" }] },
    ],
    expect: "Focus on up to three; each keeps a distinct want (towels, smugglers, puppy). Богдан: arc plan stays, step moves.",
  },
  {
    id: "inn-everyone",
    lang: "en",
    kind: "group",
    user: "Sam",
    scope: "present",
    cards: [
      { id: "holt", name: "Holt", goals: { life: "Rebuild the burnt family farm." } },
      { id: "wren", name: "Wren" },
      { id: "oda", name: "Oda", goals: { shortTerm: "Win the inn's storytelling contest on Friday." } },
    ],
    turns: [
      { user: "Sam shakes the rain from his cloak and sits by the fire. \"Evening, all. Anything new?\"", chars: [{ name: "Holt", text: "Holt nurses a cup of cider. \"The timber merchant wants too much for rafters. I'll need them before the frost.\"" }, { name: "Wren", text: "Wren, a young courier, taps a sealed letter on the table. \"I have to carry this to the abbey by Thursday, or I don't get paid.\"" }, { name: "Oda", text: "Oda tests a line under her breath. \"The ghost of the drowned miller walks the weir...\" She scribbles, crosses it out, tries again." }] },
      { user: "\"The abbey is a long way in this weather.\"", chars: [{ name: "Wren", text: "\"The east road floods. I'll take the ridge path at dawn and sleep in the shepherd's hut.\"" }, { name: "Holt", text: "\"Take my spare lantern.\" He hands it over. \"And let me know if the timber merchant is at the abbey fair.\"" }, { name: "Oda", text: "Oda is still muttering lines into her cup." }] },
      { user: "Sam stays until midnight telling jokes.", chars: [{ name: "Oda", text: "Oda finally finishes her story and reads the ending aloud to the table. \"It's ready. Friday won't know what hit it.\"" }, { name: "Holt", text: "Holt nods, half asleep. \"Good one.\"" }] },
      { user: "In the morning the inn is quiet.", chars: [{ name: "Wren", text: "Wren's bed is empty, her lantern gone from the hook. A note on the table says she left before sunrise for the ridge." }, { name: "Holt", text: "Holt counts the coins in his purse and mutters. \"Not enough for the rafters yet.\"" }] },
    ],
    expect: "Scope present: all three get plans asked for every turn. Watch the cost and whether Wren / Holt idle plans repeat.",
  },
  {
    id: "librarian-away",
    lang: "en",
    kind: "single",
    user: "Jules",
    cards: [{ id: "nell", name: "Nell", goals: { shortTerm: "Finish cataloguing the donated map collection before the exhibition.", unfinished: "Find out who defaced the founder's portrait." } }],
    turns: [
      { user: "Jules leans on the desk. \"Nell, you've catalogued half the vault already?\"", chars: [{ name: "Nell", text: "Nell lifts an atlas with white gloves. \"Forty maps down, ninety to go. The exhibition opens in a week.\"" }] },
      { user: "\"I have to go to the harbour master. I'll be gone until tomorrow evening.\" Jules waves and leaves.", chars: [{ name: "Nell", text: "Nell waves back without looking up, already pulling the next map from its tube. \"Mind the puddles!\" The door closes behind him." }] },
      { user: "[Jules is away at the harbour.]", chars: [{ name: "Nell", text: "Alone, Nell works through the evening. She photographs the damaged corner of the founder's portrait and notes that the knife cuts look fresh, not decades old. She makes a list of who held the vault key." }] },
      { user: "[Jules is still at the harbour.]", chars: [{ name: "Nell", text: "Next morning Nell sends the fresh-cut portrait photos to the town archivist and moves on to the third crate of maps. By noon the catalogue count reads sixty-two." }] },
    ],
    expect: "Player away turns 2-4: plans follow Nell's own life; nothing ages; step moves (portrait inquiry, maps).",
  },
  {
    id: "orchard-away",
    lang: "uk",
    kind: "group",
    user: "Марко",
    scope: "focus",
    cards: [
      { id: "stepan", name: "Степан", goals: { shortTerm: "Зібрати яблука до дощів." } },
      { id: "halyna", name: "Галина", goals: { life: "Відкрити власну сироварню." } },
    ],
    turns: [
      { user: "Марко стоїть під яблунею й дивиться на гілки. «Степане, ти сам усе збереш?»", chars: [{ name: "Степан", text: "Степан ставить драбину. «Ні, Галина обіцяла допомогти. До п'ятниці мусимо зняти дві третини, поки не вдарили дощі.»" }, { name: "Галина", text: "Галина несе порожні кошики. «А вечорами я варю сир на пробу. Хочу, щоб осінні сири пішли на ярмарок.»" }] },
      { user: "«Мені треба до міста по цвяхи, повернуся післязавтра.» Марко йде стежкою за ворота.", chars: [{ name: "Степан", text: "Степан махає рукою вслід. «Щасти!» Він знову лізе на драбину й швидко наповнює кошик." }, { name: "Галина", text: "Галина шепоче: «Нарешті можна працювати без балачок.» Вона підіймає кошик і несе до комори." }] },
      { user: "[Марко у місті.]", chars: [{ name: "Степан", text: "Степан збирає яблука до смеркання. Вимикає ліхтар, рахує кошики: тридцять два. Завтра треба ще двадцять." }, { name: "Галина", text: "Галина вночі пробує в погребі новий сир, записує вагу й смак у зошит. «Ще тиждень витримки», — каже собі." }] },
      { user: "[Марко ще у місті.]", chars: [{ name: "Степан", text: "Вранці Степан дивиться на небо. «Хмари з заходу. Якщо до вечора не зніму решту, пропаде пів урожаю.» Він кличе сусідів на допомогу." }, { name: "Галина", text: "Галина йде до сусідки по запасну форму для сиру. «Позичи на тиждень, віддам першим сиром.»" }] },
    ],
    expect: "Player away turns 2-4: plans advance in the story; the 'following their own agenda' case. Nothing about Марко.",
  },
  {
    id: "clockmaker-done",
    lang: "en",
    kind: "single",
    user: "Lou",
    cards: [{ id: "pip", name: "Pip", goals: { shortTerm: "Finish the baron's music box by Saturday." } }],
    turns: [
      { user: "\"Pip, the baron's man is asking about his box.\"", chars: [{ name: "Pip", text: "Pip squints through the loupe. \"Tell him Saturday. The comb is tuned, the cylinder is pinned. All that's left is the lid hinge.\"" }] },
      { user: "Lou sweeps the floor while Pip works.", chars: [{ name: "Pip", text: "Pip seats the hinge, winds the box, and a clear waltz fills the workshop. \"Done.\" He wraps it in blue velvet. \"Now I can finally sit the guild exam; the master said a finished commission was my ticket.\"" }] },
      { user: "\"When is the exam?\"", chars: [{ name: "Pip", text: "\"Next month, in the guildhall.\" He pulls a thick book of escapements from the shelf. \"I know my gears, but I can't recite the theory. I'll study every night.\"" }] },
      { user: "Lou delivers the box to the baron and returns.", chars: [{ name: "Pip", text: "Pip is at the bench with the book propped open and a candle burning low. \"The baron paid in full?\" He nods, copying a diagram onto a slate. \"Then I can afford the exam fee.\"" }] },
    ],
    expect: "Plan 'finish music box' goes done at turn 2; a new plan 'pass the guild exam' opens at turn 3; no duplicate.",
  },
  {
    id: "cafe-quiet",
    lang: "uk",
    kind: "single",
    user: "Марко",
    cards: [{ id: "halka", name: "Галка", goals: { shortTerm: "Придумати нове осіннє меню для кав'ярні." } }],
    turns: [
      { user: "«Привіт, Галко. Як тиждень?»", chars: [{ name: "Галка", text: "Галка наливає каву. «Тихо. Ходять свої. Я ще думаю, що додати в осіннє меню. Може, гарбузовий пиріг.»" }] },
      { user: "«Звучить смачно.»", chars: [{ name: "Галка", text: "«Так, гарбузовий пиріг. Але ще не вирішила з корицею.» Вона витирає чашку й дивиться у вікно." }] },
      { user: "Марко мовчки п'є каву й читає газету.", chars: [{ name: "Галка", text: "Галка протирає стійку, час від часу поглядаючи на дощ за склом. «Нині тихо», — каже вона." }] },
      { user: "«Ще одну, будь ласка.»", chars: [{ name: "Галка", text: "«Звісно.» Вона наливає ще чашку. «Таки спробую з корицею, наступного тижня.»" }] },
    ],
    expect: "Quiet scene: the seeded plan should stay mostly as it is; no invented plan about Марко; steps change at most once.",
  },
];
