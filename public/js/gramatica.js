// Registro gramatical de la lectura con gramática (::: lectura).
//
// En una nota se marca un pedazo de texto con [texto]{etiquetas: nota}:
//   [has been raining]{present-perfect-continuous}
//   [If I [had known]{past-perfect}, I [would have called]{modal}]{third-conditional: regret}
// Las etiquetas son ids de TAGS (o sus alias), separadas por espacios; lo que
// va después de ":" es una nota libre para esa aparición. Los corchetes se
// pueden anidar.
//
// Cada etiqueta pertenece a una categoría, y cada categoría usa un "canal"
// visual distinto (fondo, subrayado, corchetes…), para que varias marcas
// sobre el mismo texto se sigan distinguiendo sin perder legibilidad.
// El texto que se muestra (nombres, forma, uso) está en inglés, como el
// contenido de estudio. No importa nada: lo usan render.js (Node y navegador)
// y los datos viajan en la nota para enhance.js.

export const CATEGORIES = {
  tense: { name: "Verb tenses", channel: "background" },
  cond: { name: "Conditionals", channel: "brackets ⟦ ⟧" },
  modal: { name: "Modal verbs", channel: "double underline" },
  passive: { name: "Passive voice", channel: "wavy underline" },
  phrasal: { name: "Phrasal verbs", channel: "underline" },
  verbform: { name: "Gerunds & infinitives", channel: "dashed underline" },
  clause: { name: "Clauses", channel: "brackets ⟨ ⟩" },
  subject: { name: "Subjects & objects", channel: "overline" },
  adverb: { name: "Adverbs", channel: "dotted underline" },
  linker: { name: "Linking words", channel: "colored text" },
  compare: { name: "Comparisons", channel: "bar below" },
  idiom: { name: "Idioms & collocations", channel: "dashed frame" },
  vocab: { name: "Vocabulary", channel: "dotted frame" },
  other: { name: "Other", channel: "dotted frame" },
};

// id: [categoría, nombre, forma, uso, palabras señal, ejemplo, alias]
const T = {
  // ---------- tiempos verbales ----------
  "present-simple": ["tense", "Present simple", "base verb (+ -s/-es with he, she, it); do/does in questions and negatives", "Habits and routines, general truths, permanent states, timetables.", "always, usually, often, every day, never", "She works in a bakery.", "pres-simple"],
  "present-continuous": ["tense", "Present continuous", "am/is/are + verb-ing", "Actions happening now, temporary situations, changing trends, and fixed future arrangements.", "now, right now, at the moment, currently, these days", "They are waiting for the bus.", "pres-cont present-progressive"],
  "present-perfect": ["tense", "Present perfect", "have/has + past participle", "Past actions with a result now, life experiences, unfinished time periods, and recent news. The exact time isn't said.", "already, yet, just, ever, never, since, for, so far", "I have lost my keys.", "pres-perf"],
  "present-perfect-continuous": ["tense", "Present perfect continuous", "have/has been + verb-ing", "An activity that started in the past and is still going on, or has just stopped with visible results. It stresses duration.", "for, since, all day, lately, recently, how long", "She has been studying for hours.", "pres-perf-cont"],
  "past-simple": ["tense", "Past simple", "verb + -ed (or the irregular form); did in questions and negatives", "Finished actions at a specific time in the past; the main events of a story, one after another.", "yesterday, last week, ago, in 2010, when", "He opened the door and walked in.", ""],
  "past-continuous": ["tense", "Past continuous", "was/were + verb-ing", "An action in progress at a moment in the past; the background of a story; an action interrupted by another (past simple).", "while, when, as, at that moment, all evening", "I was reading when the phone rang.", "past-cont past-progressive"],
  "past-perfect": ["tense", "Past perfect", "had + past participle", "An action completed before another past action or time: the \"past of the past\".", "before, after, by the time, already, when", "The train had left when we arrived.", "past-perf"],
  "past-perfect-continuous": ["tense", "Past perfect continuous", "had been + verb-ing", "How long an activity had been going on up to a moment in the past, often explaining a past situation.", "for, since, before, how long", "Her eyes were red: she had been crying.", "past-perf-cont"],
  "future-simple": ["tense", "Future simple (will)", "will + base verb", "Predictions, decisions made at the moment of speaking, promises, offers and threats.", "tomorrow, soon, I think, probably, I'm sure", "I'll help you with that.", "will fut-simple"],
  "going-to": ["tense", "Future with going to", "am/is/are going to + base verb", "Plans and intentions decided before speaking; predictions based on what you can see now.", "tomorrow, next week, look!", "Look at those clouds: it's going to rain.", ""],
  "future-continuous": ["tense", "Future continuous", "will be + verb-ing", "An action that will be in progress at a specific time in the future.", "at this time tomorrow, this time next week", "This time tomorrow I'll be flying to Rome.", "fut-cont future-progressive"],
  "future-perfect": ["tense", "Future perfect", "will have + past participle", "An action that will be completed before a certain time in the future.", "by then, by tomorrow, by the time, before", "By June, she will have finished the course.", "fut-perf"],
  "future-perfect-continuous": ["tense", "Future perfect continuous", "will have been + verb-ing", "How long an activity will have been going on at a certain point in the future.", "for, by the time, by then", "By May, I will have been working here for a year.", "fut-perf-cont"],
  "used-to": ["tense", "Used to", "used to + base verb", "Past habits or states that are no longer true.", "when I was a child, back then", "We used to live by the sea.", ""],
  "imperative": ["tense", "Imperative", "base verb; don't + base verb", "Orders, instructions, warnings, advice and invitations. There's no visible subject.", "please, never, always", "Close the door, please.", ""],

  // ---------- condicionales ----------
  "zero-conditional": ["cond", "Zero conditional", "If + present simple, present simple", "General truths and facts: whenever the condition happens, the result happens.", "if, when, whenever", "If you heat ice, it melts.", "zero"],
  "first-conditional": ["cond", "First conditional", "If + present simple, will + base verb", "Real or likely situations in the future and their result.", "if, unless, as long as, provided that", "If it rains, we will stay home.", "first"],
  "second-conditional": ["cond", "Second conditional", "If + past simple, would + base verb", "Unreal or unlikely situations in the present or future. The past form doesn't mean past time. With \"be\", careful English uses \"were\" for every person: If I were you…", "if, unless, even if, I wish", "If I had more time, I would travel.", "second"],
  "third-conditional": ["cond", "Third conditional", "If + past perfect, would have + past participle", "Unreal situations in the past: imagining a different past and its result. Typical of regrets and criticism.", "if, if only, had I known (inversion)", "If she had left earlier, she would have caught the train.", "third"],
  "mixed-conditional": ["cond", "Mixed conditional", "If + past perfect, would + base verb (past → present); or If + past simple, would have + past participle (present → past)", "A different past with a result now, or a present fact that would have changed the past.", "if, now, today", "If I had studied medicine, I would be a doctor now.", "mixed"],
  "wish": ["cond", "Wish / if only", "wish + past simple (present) · wish + past perfect (past) · wish + would (annoyance)", "Regrets and desires about situations that aren't real.", "I wish, if only", "I wish I knew the answer.", "if-only"],

  // ---------- modales ----------
  "modal": ["modal", "Modal verb", "modal + base verb (no -s, no \"to\")", "Adds the speaker's attitude: ability, possibility, permission, obligation, advice or deduction.", "can, could, may, might, must, should, would, will, shall", "You should see a doctor.", ""],
  "modal-ability": ["modal", "Modal: ability", "can / could / be able to + base verb", "What someone is (or was) able to do. Could is general past ability; was able to is a specific past achievement.", "can, could, be able to", "She could swim when she was four.", "ability"],
  "modal-permission": ["modal", "Modal: permission", "can / could / may + base verb", "Asking for and giving permission. May is the most formal; could is a polite request.", "can, could, may", "Could I open the window?", "permission"],
  "modal-obligation": ["modal", "Modal: obligation", "must / have to / need to + base verb", "Necessity. Must usually comes from the speaker; have to, from outside rules. Mustn't = it's forbidden; don't have to = it isn't necessary.", "must, have to, need to, mustn't, don't have to", "You must wear a helmet.", "obligation"],
  "modal-advice": ["modal", "Modal: advice", "should / ought to / had better + base verb", "Recommendations and opinions about the right thing to do. Had better adds a warning.", "should, ought to, had better", "You'd better leave now.", "advice"],
  "modal-possibility": ["modal", "Modal: possibility", "may / might / could + base verb", "Something that is possible but not certain. Might is a little less sure than may.", "may, might, could, perhaps", "It might snow tonight.", "possibility"],
  "modal-polite": ["modal", "Modal: politeness", "would / could + base verb; would like + noun or to + verb; I'd say / I'd rather", "Softer, more polite requests, offers and opinions. Very common in interviews and at work: would like sounds better than want.", "would like, would you, could you, I'd say, I'd rather", "I'd like to ask you a few questions.", "polite would-polite"],
  "modal-deduction": ["modal", "Modal: deduction", "must / can't / might + base verb (present) · + have + past participle (past)", "Conclusions based on evidence: must = I'm sure it's true; can't = I'm sure it's false.", "must, can't, might, must have, can't have", "He must have forgotten.", "deduction"],

  // ---------- voz pasiva ----------
  "passive": ["passive", "Passive voice", "be (in any tense) + past participle (+ by + agent)", "When the action or its result matters more than who does it, or the agent is unknown or obvious. Common in news, science and formal writing.", "by, was made, has been, is being", "The bridge was built in 1890.", "pass"],

  // ---------- phrasal verbs ----------
  "phrasal": ["phrasal", "Phrasal verb", "verb + particle (an adverb and/or a preposition)", "The particle changes the meaning, often idiomatically. Very common in spoken and informal English; there's usually a more formal one-word synonym.", "up, out, off, on, down, away, back, over", "She gave up smoking.", "pv"],
  "phrasal-separable": ["phrasal", "Phrasal verb (separable)", "verb + object + particle, or verb + particle + object", "The object can go in the middle or after; a pronoun must go in the middle: turn it off, not turn off it.", "", "Turn the music down. / Turn it down.", "pv-sep"],
  "phrasal-inseparable": ["phrasal", "Phrasal verb (inseparable)", "verb + particle + object", "The object always goes after the particle.", "", "Who looks after the kids?", "pv-insep"],
  "phrasal-intransitive": ["phrasal", "Phrasal verb (no object)", "verb + particle", "It doesn't take an object.", "", "The car broke down.", "pv-intrans"],

  // ---------- gerundios e infinitivos ----------
  "gerund": ["verbform", "Gerund", "verb-ing used as a noun", "As a subject, after prepositions, and after verbs like enjoy, avoid, finish, mind, suggest, keep.", "enjoy, avoid, finish, mind, without, before, after", "I enjoy reading before bed.", ""],
  "infinitive": ["verbform", "Infinitive (to + verb)", "to + base verb", "Purpose, after adjectives, and after verbs like want, decide, hope, plan, agree, refuse.", "want, decide, hope, plan, in order to", "She went out to buy bread.", "to-infinitive"],
  "bare-infinitive": ["verbform", "Bare infinitive", "base verb without \"to\"", "After modals, after make and let, and (optionally) after help.", "can, must, make, let, help", "They made me wait.", ""],

  // ---------- oraciones subordinadas ----------
  "relative-clause": ["clause", "Relative clause", "who / which / that / whose / where / when + clause", "Adds information about a noun. Defining: it says which one (no commas). Non-defining: it adds extra information (between commas, never with \"that\").", "who, which, that, whose, where, when", "The man who called you is here.", "relative rel"],
  "reported-speech": ["clause", "Reported speech", "say / tell / ask + (that) + clause, usually one tense back", "Reporting what someone said. Tenses move back (am → was, will → would), and pronouns and time words change.", "said, told, asked, explained, that", "She said she was tired.", "reported"],
  "direct-question": ["clause", "Direct question", "(question word) + auxiliary + subject + verb", "Asking something directly. The auxiliary (do, does, did, have, be, a modal) goes before the subject; with be, be itself moves.", "what, how, where, why, which, do/does/did", "How has your day been?", "question wh-question"],
  "indirect-question": ["clause", "Indirect question", "Could you tell me / Do you know / I'd like to know + question word (or if) + subject + verb", "A more polite question inside another sentence. No inversion and no do/does/did: the word order is the same as in a statement.", "could you tell me, do you know, I wonder, I'd like to know, if, whether", "Could you tell me where the station is?", "embedded-question"],
  "reported-question": ["clause", "Reported question", "asked (me) + question word (or if/whether) + subject + verb, usually one tense back", "Telling someone later what you were asked. No inversion, no question mark, and the tenses move back: \"How has your day been?\" → they asked me how my day had been.", "asked, wanted to know, wondered, if, whether", "She asked me what the weather was like.", ""],
  "time-clause": ["clause", "Time clause", "when / while / as soon as / before / after / until + clause", "Says when something happens. In future time clauses, use the present, not will: When I arrive, I'll call you.", "when, while, as soon as, until, before, after", "As soon as she arrived, it started to rain.", ""],

  // ---------- sujetos y objetos ----------
  "subject": ["subject", "Subject", "a noun phrase or pronoun before the verb", "Who or what does the action. English always needs an explicit subject, and the verb agrees with it (she works).", "", "My older brother lives in Madrid.", "subj"],
  "dummy-subject": ["subject", "Dummy subject (it / there)", "it / there + verb", "A subject with no real meaning, used because English can't leave the subject out: weather, time, existence.", "it is, there is, there are", "It's raining. There are three cats.", "dummy"],
  "object": ["subject", "Object", "a noun phrase or pronoun after the verb", "Who or what receives the action. Object pronouns: me, you, him, her, it, us, them.", "", "She called her mother.", "obj"],

  // ---------- adverbios ----------
  "adverb": ["adverb", "Adverb", "often adjective + -ly", "Modifies a verb, an adjective, another adverb or the whole sentence.", "", "He spoke softly.", "adv"],
  "adverb-manner": ["adverb", "Adverb of manner", "usually adjective + -ly (slowly, carefully); irregular: well, fast, hard", "How something happens. It usually goes after the verb or after the object.", "", "She drives carefully.", "manner"],
  "adverb-frequency": ["adverb", "Adverb of frequency", "always, usually, often, sometimes, rarely, never", "How often. It goes before the main verb, but after \"be\".", "", "He is always late.", "frequency"],
  "adverb-time": ["adverb", "Adverb of time", "now, then, soon, yesterday, already, still, yet", "When something happens.", "", "I'll call you later.", "adv-time"],
  "adverb-place": ["adverb", "Adverb of place", "here, there, outside, upstairs, everywhere", "Where something happens.", "", "The kids are playing outside.", "adv-place"],
  "adverb-degree": ["adverb", "Adverb of degree", "very, quite, rather, too, enough, extremely", "How much. It goes before adjectives and adverbs; enough goes after.", "", "It's too cold to swim.", "degree"],

  // ---------- conectores ----------
  "linker-contrast": ["linker", "Linker: contrast", "but, however, although, even though, despite, whereas", "Introduces an idea that contrasts with the previous one. Despite / in spite of + noun or -ing.", "", "Although it was late, we kept talking.", "contrast"],
  "linker-cause": ["linker", "Linker: cause and result", "because, since, as, so, therefore, as a result", "Connects a cause with its effect.", "", "It was raining, so we stayed in.", "cause"],
  "linker-addition": ["linker", "Linker: addition", "and, also, moreover, in addition, besides, as well", "Adds a similar idea.", "", "It's cheap. Moreover, it's fast.", "addition"],
  "discourse-marker": ["linker", "Discourse marker", "well, actually, to be honest, I mean, you know, let me think", "Small words that organize spoken English: they give you time to think, soften an answer, correct yourself or show your attitude. They don't change the grammar of the sentence.", "", "Well, to be honest, I'm not sure.", "filler"],
  "linker-sequence": ["linker", "Linker: sequence", "first, then, next, after that, finally, meanwhile", "Orders events or steps in time.", "", "First, boil the water. Then add the pasta.", "sequence"],

  // ---------- comparaciones ----------
  "comparative": ["compare", "Comparative", "short adjective + -er (than) · more / less + long adjective (than) · irregular: better, worse, further", "Comparing two things. Than introduces the second one. Much, a lot, far and a bit go before it to say how big the difference is.", "than, much, a lot, a bit, even", "Online classes are more flexible than face-to-face ones.", "comp"],
  "superlative": ["compare", "Superlative", "the + adjective + -est · the most / the least + long adjective · irregular: the best, the worst", "Saying which one is at the top or bottom of a group. Usually with the, and often followed by in / of / that I've ever…", "the most, the best, of all, ever", "It was the most useful course I've ever taken.", "sup"],
  "as-as": ["compare", "As … as", "(not) as + adjective/adverb + as", "Saying that two things are equal, or with not, that the first is less. Not as … as is a softer way to say less … than.", "as … as, not as … as, just as", "Online classes aren't as social as face-to-face ones.", "equality"],

  // ---------- expresiones ----------
  "idiom": ["idiom", "Idiom", "a fixed expression", "Its meaning isn't the sum of its words, so it has to be learned as a whole.", "", "It's raining cats and dogs.", ""],
  "collocation": ["idiom", "Collocation", "words that naturally go together", "Combinations that native speakers use (make a decision, heavy rain, take a photo). Other combinations sound wrong even if they're understandable.", "", "She made a mistake.", ""],

  // ---------- vocabulario ----------
  "vocab": ["vocab", "Vocabulary", "", "A word or expression worth learning. The note explains it.", "", "", "word"],
};

export const TAGS = {};
const ALIAS = {};
for (const [id, [cat, name, form, use, signals, example, alias]] of Object.entries(T)) {
  TAGS[id] = { cat, name, form, use, signals, example };
  for (const a of (alias || "").split(/\s+/).filter(Boolean)) ALIAS[a] = id;
}

const norm = (s) => s.trim().toLowerCase().replace(/[\s_]+/g, "-");

// "past-simple passive: a note" → { tags: ["past-simple", "passive"], note: "a note" }
// Las etiquetas que no están en el registro se conservan tal cual (categoría "other").
// "etiquetas: nota". Con " | " cada parte tiene sus etiquetas y su nota:
// "passive: the wind did it | past-perfect: before 11:52". Con una sola
// parte, la nota es de la frase entera (note); con varias, de cada etiqueta (notes).
export function parseGram(spec) {
  const parts = spec.split(/\s+\|\s+/);
  const tags = [];
  const notes = {};
  for (const part of parts) {
    const i = part.indexOf(":");
    const head = i < 0 ? part : part.slice(0, i);
    const n = i < 0 ? "" : part.slice(i + 1).trim();
    for (const raw of head.split(/[\s,]+/).filter(Boolean)) {
      const t = norm(raw);
      const id = TAGS[t] ? t : ALIAS[t] ?? t;
      if (!tags.includes(id)) tags.push(id);
      if (parts.length > 1 && n) notes[id] = n;
    }
  }
  const one = parts.length === 1 && spec.includes(":") ? spec.slice(spec.indexOf(":") + 1).trim() : "";
  return parts.length > 1 ? { tags, note: "", notes } : { tags, note: one };
}

export const tagInfo = (id) => TAGS[id] ?? { cat: "other", name: id.replace(/-/g, " "), form: "", use: "", signals: "", example: "" };

// Lo que viaja en la nota para enhance.js: solo las etiquetas usadas.
export function gramData(ids) {
  const tags = {};
  const cats = {};
  for (const id of ids) {
    const info = tagInfo(id);
    tags[id] = info;
    cats[info.cat] = CATEGORIES[info.cat];
  }
  return { tags, cats, order: Object.keys(CATEGORIES) };
}
