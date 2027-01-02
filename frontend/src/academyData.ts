export type Lesson = {id:string;category:string;title:string;concept:string;example:string;prompt:string;target:number;checklist:string[];quiz:{question:string;choices:string[];answer:number;explanation:string};reference?:string;listen?:string};
function lesson(id:string,category:string,title:string,concept:string,example:string,prompt:string,checklist:string[],question:string,choices:string[],answer:number,explanation:string,reference?:string,listen?:string):Lesson {
 return {id,category,title,concept,example,prompt,target:25,checklist,quiz:{question,choices,answer,explanation},reference,listen};
}
export const LESSONS:Lesson[]=[
lesson("past","Grammar","Tell a story in the past","Use the simple past for completed events, and past continuous for an ongoing background event. Connect events in chronological order.","While I was waiting, a volunteer introduced herself. Later, we worked together.","Describe an event you attended, from the beginning to what you learned.",["Past time marker","Events in sequence","Clear lesson"],"Choose the completed action.",["Yesterday I attend.","Yesterday I attended.","Yesterday I will attend."],1,"Attended is the simple past."),
lesson("present","Grammar","Present, future and plans","Use present simple for habits, present continuous for ongoing actions, and will or going to for plans. Choose a time marker that fits.","I practise every day. Today I am rehearsing. Tomorrow I will present.","Explain a skill you practise and one future goal.",["Habit stated","Current action","Future plan"],"Which expresses a habit?",["I practise every day.","I am practising tomorrow.","I practised yesterday."],0,"Present simple fits repeated habits."),
lesson("agreement","Grammar","Subject–verb agreement","Singular third-person subjects take -s in the present simple. Plural subjects take the base form. After can or should, use the base form.","She explains clearly. They explain clearly. She can explain clearly.","Describe the work of a team using singular and plural subjects.",["Singular example","Plural example","Modal example"],"Choose the correct sentence.",["She explain the topic.","She explains the topic.","She can explains the topic."],1,"She explains; after can, use explain."),
lesson("prepositions","Grammar","Prepositions in context","Use on for a surface, off for departure, over for above or across. Made of often describes recognizable material; made from often describes transformed material.","The speaker is on stage. The microphone is off the stand. Paper is made from wood.","Explain how a classroom or stage is arranged.",["Use on or off","Use above or over","Use of or from"],"Which is natural?",["Paper is made from wood.","Paper is made on wood.","Paper is made off wood."],0,"From describes the source material."),
lesson("connectors","Grammar","Connect ideas naturally","Use first and next for sequence; however for contrast; for example for evidence; therefore for a result. Do not insert connectors just to sound formal.","First, define the problem. For example, a short rehearsal can reveal unclear ideas. Therefore, practise again.","Explain one benefit of learning a new skill using two logical transitions.",["Clear main idea","Relevant example","Logical conclusion"],"Which connector introduces evidence?",["However","For example","In conclusion"],1,"For example introduces an illustration."),
lesson("precise","Vocabulary","Precise words, not difficult words","Robust means strong or reliable; scrutinize means examine carefully; trivial means minor; exaggerate means overstate. Choose vocabulary by meaning, not complexity.","A robust plan includes a backup. Scrutinize the evidence before making a claim.","Explain a project idea and use two of these words naturally.",["Words fit meaning","Clear examples","No unnecessary jargon"],"What does scrutinize mean?",["Examine carefully","Ignore","Praise"],0,"Scrutinize means examine closely."),
lesson("advancedwords","Vocabulary","Advanced words in context","Archaic means very old-fashioned; incessant means continuing without stopping; proliferation means rapid increase; alter ego means an alternative identity or persona. Use these sparingly.","The rapid proliferation of apps has changed how people learn.","Describe a change in technology using one precise term and explain it.",["Correct meaning","Accessible explanation","Concrete example"],"Which word means old-fashioned?",["Incessant","Archaic","Robust"],1,"Archaic describes something out of date."),
lesson("idioms","Vocabulary","Idioms and natural speech","An idiom has a meaning beyond its individual words. Break the ice means ease tension; on the same page means share an understanding; get the ball rolling means start an activity.","We broke the ice by asking everyone a simple question.","Describe a group activity using one appropriate idiom.",["Accurate idiom","Natural sentence","Clear meaning"],"Get the ball rolling means:",["Start an activity","Finish the work","Play a sport"],0,"It means start making progress."),
lesson("pace","Voice","Pace and strategic pauses","Choose a pace your audience can follow. Pause after important points, at transitions, or before a conclusion. Use comparable recordings to review estimated WPM.","One idea. [Pause.] One clear example. [Pause.] One practical takeaway.","Explain why practice matters; deliberately pause between key ideas.",["Purposeful pauses","Complete sentences","Listen back for rushing"],"What is a useful reason to pause?",["To emphasize a key point","To hide every mistake","To maximize WPM"],0,"A pause can help a listener process an idea."),
lesson("modulation","Voice","Emphasis and voice modulation","Vary emphasis, rhythm and phrasing to support meaning. Loudness or pitch alone cannot tell whether a speaker is confident or effective.","The goal is not perfection. The goal is progress.","Say the example naturally twice. Emphasize a different key word each time.",["Intentional emphasis","Easy-to-follow phrasing","Compare the two recordings"],"What should emphasis serve?",["A louder voice at all times","The meaning of the message","A fixed pitch target"],1,"Emphasis supports meaning.", "The goal is not perfection. The goal is progress. A small improvement today can become a valuable habit tomorrow."),
lesson("clear","Pronunciation","Word clarity and stress","Listen to a model sentence and then read it aloud. Compare your reviewed transcript to the passage. Check unfamiliar words using a dictionary and avoid rushing.","Practice clearly at a comfortable pace; different English accents are valid.","Listen and read the original passage aloud. Review each word against the model.",["Review missed words","Repeat difficult phrases","Focus on intelligibility"],"What is the goal of pronunciation practice?",["Identical accents","Clear communication","Never pausing"],1,"Being understood matters more than copying an accent.","Clear communication connects ideas. Practice regularly, listen carefully, and explain your message in a simple and thoughtful way."),
lesson("shadow","Pronunciation","Listening and shadowing","Listen to a short phrase, pause, then repeat its rhythm and wording. Repeat in small chunks before trying the whole passage.","A clear example makes a complex idea easier to remember.","Listen to the passage, repeat one phrase at a time, then record the complete passage.",["Listen first","Repeat in chunks","Review actual words"],"What is the first shadowing step?",["Record without listening","Listen to the reference","Speak as fast as possible"],1,"Start by listening.","Every audience deserves a clear message. Start with one idea, support it with an example, and end with a useful takeaway."),
lesson("connection","Audience","Audience connection","Identify what your listeners need. Use a relevant question or example and explain why the point matters. Avoid relying on eye contact alone as a measure of engagement.","Imagine a student who has an idea but does not know how to express it.","Open a talk with an audience-focused question and explain why the topic matters.",["Audience relevance","Specific example","Clear benefit"],"Which opening connects with listeners?",["A relevant question","An unrelated fact","A list of jargon"],0,"A relevant question invites attention."),
lesson("humour","Audience","Respectful humour","Use a brief, relevant observation that does not target someone or rely on stereotypes. Humour is optional: a simple story can be just as effective.","I planned a five-minute introduction. My slides apparently planned a semester.","Tell a short light-hearted observation and connect it to your main point.",["Respectful","Related to message","Transition back to idea"],"Good speech humour should be:",["Related and respectful","At someone's expense","Required in every sentence"],0,"Humour should serve the audience and message."),
lesson("structure","Audience","Build a complete message","Use a clear opening, main point, supporting example and concise closing. For a complete longer speech, record several short takes if the cloud limit applies.","Today I want to explain one habit. For example... My takeaway is...","Deliver a complete short message with a beginning, example and ending.",["Clear opening","Specific support","Action or takeaway"],"What makes a closing useful?",["An unrelated new topic","A concise takeaway","A long apology"],1,"The takeaway makes the message memorable."),
lesson("prepared","Audience","Preparedness and confidence practice","Choose one skill to practise, rehearse in small steps, reflect on your own readiness, and try again. A recording cannot objectively measure your internal confidence.","I can explain my first point clearly, then practise the transition.","Deliver a mini introduction. Afterwards, describe one thing you did and one thing to rehearse next.",["Specific practice goal","Self reflection","One next step"],"What gives useful evidence of progress?",["Comparing similar practice attempts","Guessing feelings from appearance","An AI confidence number"],0,"Compare relevant performance evidence and personal reflection."),
lesson("podcast","Arenas","Podcast studio","A good audio segment introduces a topic, tells a short story or shares an explanation, and gives the listener a takeaway.","Welcome to a short reflection on learning. Today, let's explore why small habits matter.","Record a 25-second opening segment of your own educational podcast.",["Welcoming opening","One focused topic","Listener takeaway"],"What is a useful podcast opening?",["A clear topic and promise","An unrelated list","A long silent pause"],0,"Orient the listener.","","Welcome to a short episode about learning. Have you ever struggled to explain an idea you understood? One useful habit is to rehearse it aloud. Start small, listen back, and strengthen one part at a time."),
lesson("lecture","Arenas","Mini lecture","Teach one concept with an accessible definition, concrete example and quick recap. Use original words rather than reading slides.","A queue follows first-in, first-out. Think of people waiting in line.","Teach a beginner one concept from your studies.",["Simple definition","Concrete example","Recap"],"What helps learners follow a complex idea?",["One clear example","More unexplained terms","A fast delivery"],0,"Examples make abstract concepts easier to understand.","","Today we will learn one idea: a queue. The first item added is the first item removed. Imagine people waiting at a counter. That example shows why the order matters."),
lesson("club","Arenas","Speech club: impromptu round","Use point, reason, example, point to organise an unexpected topic. This is independent practice inspired by general speech-club formats, not an official club evaluation.","Point: learning is a habit. Reason: repetition supports understanding. Example: daily revision. Point: start small.","Impromptu topic: What makes a good teammate? Use the four-part structure.",["Point","Reason and example","Return to point"],"Which sequence fits this drill?",["Point, reason, example, point","Example only","Closing, closing, closing"],0,"Returning to the point helps the audience remember."),
lesson("keynote","Arenas","Keynote and storytelling","Link a meaningful story to a clear central idea. Open with relevance, develop evidence, and end with an action. Use several short takes to build a longer keynote.","What if one small habit could change how we approach a challenge?","Record the opening of a keynote on learning through practice.",["Relevant hook","Central idea","Promise to audience"],"What should the hook do?",["Connect to the main idea","Introduce unrelated facts","Replace the entire speech"],0,"The hook leads into the message."),
lesson("debate","Arenas","Debate and Q&A","Give a clear position, support it, acknowledge a counterpoint, and respond respectfully. Don't invent sources or statistics.","Practical projects are useful, but theory also helps students understand why solutions work.","Should education include more practical projects? Give a reason, counterpoint and reply.",["Clear position","Reason or example","Respectful response"],"How should you handle a counterpoint?",["Ignore it","Acknowledge and respond","Attack the person"],1,"Respond to the argument, not the person.")
];

// Additional original V2 lessons; existing saved lesson IDs remain unchanged.
LESSONS.push(...[
  {
    "id": "v2-present-simple",
    "category": "Grammar",
    "title": "Present simple",
    "concept": "Use for habits and general facts. Third-person singular usually adds -s.",
    "example": "I practise every morning.",
    "prompt": "Describe two daily habits.",
    "target": 25,
    "checklist": [
      "Follow the target pattern",
      "Review the recording",
      "Repeat with one change"
    ],
    "quiz": {
      "question": "She ___ every day.",
      "choices": [
        "practise",
        "practises",
        "practising"
      ],
      "answer": 1,
      "explanation": "She practises is present simple."
    }
  },
  {
    "id": "v2-present-continuous",
    "category": "Grammar",
    "title": "Present continuous",
    "concept": "Use am/is/are + -ing for an activity in progress.",
    "example": "We are preparing a presentation.",
    "prompt": "Describe what you are doing today.",
    "target": 25,
    "checklist": [
      "Follow the target pattern",
      "Review the recording",
      "Repeat with one change"
    ],
    "quiz": {
      "question": "They ___ preparing.",
      "choices": [
        "is",
        "are",
        "was"
      ],
      "answer": 1,
      "explanation": "They are preparing."
    }
  },
  {
    "id": "v2-present-perfect",
    "category": "Grammar",
    "title": "Present perfect",
    "concept": "Use have/has + past participle for experience or a result connected to now.",
    "example": "I have completed my first rehearsal.",
    "prompt": "Describe two things you have learned so far.",
    "target": 25,
    "checklist": [
      "Follow the target pattern",
      "Review the recording",
      "Repeat with one change"
    ],
    "quiz": {
      "question": "I ___ finished the lesson.",
      "choices": [
        "have",
        "has",
        "am"
      ],
      "answer": 0,
      "explanation": "I have finished."
    }
  },
  {
    "id": "v2-present-perfect-cont",
    "category": "Grammar",
    "title": "Present perfect continuous",
    "concept": "Use have/has been + -ing for activity continuing into now or recently ending.",
    "example": "I have been practising for a week.",
    "prompt": "Describe a skill you have been developing.",
    "target": 25,
    "checklist": [
      "Follow the target pattern",
      "Review the recording",
      "Repeat with one change"
    ],
    "quiz": {
      "question": "She has been ___ English.",
      "choices": [
        "learn",
        "learned",
        "learning"
      ],
      "answer": 2,
      "explanation": "Been is followed by the -ing form here."
    }
  },
  {
    "id": "v2-past-simple",
    "category": "Grammar",
    "title": "Past simple",
    "concept": "Use the past form for completed past events.",
    "example": "Yesterday, I presented my idea.",
    "prompt": "Tell a short story about yesterday.",
    "target": 25,
    "checklist": [
      "Follow the target pattern",
      "Review the recording",
      "Repeat with one change"
    ],
    "quiz": {
      "question": "Yesterday I ___ a speech.",
      "choices": [
        "gave",
        "give",
        "will give"
      ],
      "answer": 0,
      "explanation": "Gave is the past form of give."
    }
  },
  {
    "id": "v2-past-continuous",
    "category": "Grammar",
    "title": "Past continuous",
    "concept": "Use was/were + -ing for an activity in progress at a past time.",
    "example": "I was preparing when the bell rang.",
    "prompt": "Describe what was happening during an event.",
    "target": 25,
    "checklist": [
      "Follow the target pattern",
      "Review the recording",
      "Repeat with one change"
    ],
    "quiz": {
      "question": "We ___ waiting when the event began.",
      "choices": [
        "was",
        "were",
        "are"
      ],
      "answer": 1,
      "explanation": "We were waiting."
    }
  },
  {
    "id": "v2-past-perfect",
    "category": "Grammar",
    "title": "Past perfect",
    "concept": "Use had + past participle for an earlier past event relative to another past event.",
    "example": "I had rehearsed before the meeting began.",
    "prompt": "Describe what you had prepared before a presentation.",
    "target": 25,
    "checklist": [
      "Follow the target pattern",
      "Review the recording",
      "Repeat with one change"
    ],
    "quiz": {
      "question": "They had ___ before I arrived.",
      "choices": [
        "leave",
        "left",
        "leaving"
      ],
      "answer": 1,
      "explanation": "Had left uses the past participle."
    }
  },
  {
    "id": "v2-past-perfect-cont",
    "category": "Grammar",
    "title": "Past perfect continuous",
    "concept": "Use had been + -ing for an activity continuing up to a past point.",
    "example": "I had been practising for an hour when the class started.",
    "prompt": "Describe what you had been doing before an event.",
    "target": 25,
    "checklist": [
      "Follow the target pattern",
      "Review the recording",
      "Repeat with one change"
    ],
    "quiz": {
      "question": "I had been ___ for an hour.",
      "choices": [
        "work",
        "worked",
        "working"
      ],
      "answer": 2,
      "explanation": "Had been working expresses an earlier ongoing activity."
    }
  },
  {
    "id": "v2-future-simple",
    "category": "Grammar",
    "title": "Future simple",
    "concept": "Use will + base verb for predictions, decisions and promises.",
    "example": "I will practise again tomorrow.",
    "prompt": "Make two realistic plans for tomorrow.",
    "target": 25,
    "checklist": [
      "Follow the target pattern",
      "Review the recording",
      "Repeat with one change"
    ],
    "quiz": {
      "question": "I will ___ the idea.",
      "choices": [
        "explain",
        "explains",
        "explained"
      ],
      "answer": 0,
      "explanation": "After will, use the base verb."
    }
  },
  {
    "id": "v2-future-continuous",
    "category": "Grammar",
    "title": "Future continuous",
    "concept": "Use will be + -ing for an ongoing future action.",
    "example": "At noon, I will be attending a workshop.",
    "prompt": "Describe what you will be doing tomorrow at this time.",
    "target": 25,
    "checklist": [
      "Follow the target pattern",
      "Review the recording",
      "Repeat with one change"
    ],
    "quiz": {
      "question": "I will be ___ at noon.",
      "choices": [
        "speak",
        "speaking",
        "spoke"
      ],
      "answer": 1,
      "explanation": "Will be speaking is future continuous."
    }
  },
  {
    "id": "v2-future-perfect",
    "category": "Grammar",
    "title": "Future perfect",
    "concept": "Use will have + past participle for completion before a future point.",
    "example": "By Friday, I will have finished my draft.",
    "prompt": "Describe something you expect to complete by next week.",
    "target": 25,
    "checklist": [
      "Follow the target pattern",
      "Review the recording",
      "Repeat with one change"
    ],
    "quiz": {
      "question": "By noon, I will have ___ the draft.",
      "choices": [
        "finish",
        "finished",
        "finishing"
      ],
      "answer": 1,
      "explanation": "Will have finished shows expected completion."
    }
  },
  {
    "id": "v2-future-perfect-cont",
    "category": "Grammar",
    "title": "Future perfect continuous",
    "concept": "Use will have been + -ing for the duration of an activity up to a future point.",
    "example": "By June, I will have been practising for six months.",
    "prompt": "Describe how long you expect to have been working on a skill by a future date.",
    "target": 25,
    "checklist": [
      "Follow the target pattern",
      "Review the recording",
      "Repeat with one change"
    ],
    "quiz": {
      "question": "I will have been ___ for two hours.",
      "choices": [
        "study",
        "studied",
        "studying"
      ],
      "answer": 2,
      "explanation": "Will have been studying focuses on duration."
    }
  },
  {
    "id": "v2-pron-v-w",
    "category": "Pronunciation",
    "title": "V and W contrast",
    "concept": "Listen for the distinction between words such as vest and west. Practise both slowly, then in a sentence.",
    "example": "We visited a very welcoming village.",
    "prompt": "Listen to the passage, then read the exact words aloud. Review the recording before analysis.",
    "target": 25,
    "checklist": [
      "Follow the target pattern",
      "Review the recording",
      "Repeat with one change"
    ],
    "quiz": {
      "question": "Which practice method is useful?",
      "choices": [
        "Listen, repeat and compare",
        "Force a different accent",
        "Rush through the passage"
      ],
      "answer": 0,
      "explanation": "Listen and compare meaning, rhythm and clarity."
    },
    "reference": "We visited a very welcoming village. We viewed the wonderful valley from the west."
  },
  {
    "id": "v2-pron-th",
    "category": "Pronunciation",
    "title": "TH sound contrasts",
    "concept": "Listen to the contrast between think and sink, and then between then and den. Repeat carefully without forcing the sound.",
    "example": "Think through the three themes.",
    "prompt": "Listen to the passage, then read the exact words aloud. Review the recording before analysis.",
    "target": 25,
    "checklist": [
      "Follow the target pattern",
      "Review the recording",
      "Repeat with one change"
    ],
    "quiz": {
      "question": "Which practice method is useful?",
      "choices": [
        "Listen, repeat and compare",
        "Force a different accent",
        "Rush through the passage"
      ],
      "answer": 0,
      "explanation": "Listen and compare meaning, rhythm and clarity."
    },
    "reference": "Think through the three themes. Then tell them what you think about those ideas."
  },
  {
    "id": "v2-pron-s-sh",
    "category": "Pronunciation",
    "title": "S and SH contrast",
    "concept": "Listen to words such as see and she. Practise the contrast in a meaningful phrase.",
    "example": "She shared six simple suggestions.",
    "prompt": "Listen to the passage, then read the exact words aloud. Review the recording before analysis.",
    "target": 25,
    "checklist": [
      "Follow the target pattern",
      "Review the recording",
      "Repeat with one change"
    ],
    "quiz": {
      "question": "Which practice method is useful?",
      "choices": [
        "Listen, repeat and compare",
        "Force a different accent",
        "Rush through the passage"
      ],
      "answer": 0,
      "explanation": "Listen and compare meaning, rhythm and clarity."
    },
    "reference": "She shared six simple suggestions. We should select the best suggestion and share it."
  },
  {
    "id": "v2-pron-finals",
    "category": "Pronunciation",
    "title": "Final consonants",
    "concept": "Practise the last consonant in words such as point, asked and helped. Keep the sentence flowing.",
    "example": "We asked for feedback and helped the team.",
    "prompt": "Listen to the passage, then read the exact words aloud. Review the recording before analysis.",
    "target": 25,
    "checklist": [
      "Follow the target pattern",
      "Review the recording",
      "Repeat with one change"
    ],
    "quiz": {
      "question": "Which practice method is useful?",
      "choices": [
        "Listen, repeat and compare",
        "Force a different accent",
        "Rush through the passage"
      ],
      "answer": 0,
      "explanation": "Listen and compare meaning, rhythm and clarity."
    },
    "reference": "We asked for feedback and helped the team. Each point supported the final message."
  },
  {
    "id": "v2-pron-clusters",
    "category": "Pronunciation",
    "title": "Consonant clusters",
    "concept": "Practise groups of consonants in words such as strong, speak and next. Start slowly and then join them in phrases.",
    "example": "Strong speakers practise their next steps.",
    "prompt": "Listen to the passage, then read the exact words aloud. Review the recording before analysis.",
    "target": 25,
    "checklist": [
      "Follow the target pattern",
      "Review the recording",
      "Repeat with one change"
    ],
    "quiz": {
      "question": "Which practice method is useful?",
      "choices": [
        "Listen, repeat and compare",
        "Force a different accent",
        "Rush through the passage"
      ],
      "answer": 0,
      "explanation": "Listen and compare meaning, rhythm and clarity."
    },
    "reference": "Strong speakers practise their next steps. Explain the strengths of the plan and its practical results."
  },
  {
    "id": "v2-pron-word-stress",
    "category": "Pronunciation",
    "title": "Word stress",
    "concept": "Listen to which syllable carries emphasis in each word. Compare the reference with your own playback.",
    "example": "Communication, opportunity and responsibility.",
    "prompt": "Listen to the passage, then read the exact words aloud. Review the recording before analysis.",
    "target": 25,
    "checklist": [
      "Follow the target pattern",
      "Review the recording",
      "Repeat with one change"
    ],
    "quiz": {
      "question": "Which practice method is useful?",
      "choices": [
        "Listen, repeat and compare",
        "Force a different accent",
        "Rush through the passage"
      ],
      "answer": 0,
      "explanation": "Listen and compare meaning, rhythm and clarity."
    },
    "reference": "Communication creates opportunity. Responsibility and curiosity help us develop practical solutions."
  },
  {
    "id": "v2-pron-thought-groups",
    "category": "Pronunciation",
    "title": "Thought groups and pauses",
    "concept": "Divide a long sentence into meaningful phrases. Pause between ideas, not randomly between words.",
    "example": "When we understand a problem, we can create a solution.",
    "prompt": "Listen to the passage, then read the exact words aloud. Review the recording before analysis.",
    "target": 25,
    "checklist": [
      "Follow the target pattern",
      "Review the recording",
      "Repeat with one change"
    ],
    "quiz": {
      "question": "Which practice method is useful?",
      "choices": [
        "Listen, repeat and compare",
        "Force a different accent",
        "Rush through the passage"
      ],
      "answer": 0,
      "explanation": "Listen and compare meaning, rhythm and clarity."
    },
    "reference": "When we understand a problem, we can create a solution. First, explain the problem. Then, offer a useful example."
  },
  {
    "id": "v2-pron-emphasis",
    "category": "Pronunciation",
    "title": "Sentence emphasis",
    "concept": "Try the same line twice, emphasizing a different important word each time, and notice how the meaning changes.",
    "example": "We can make a difference today.",
    "prompt": "Listen to the passage, then read the exact words aloud. Review the recording before analysis.",
    "target": 25,
    "checklist": [
      "Follow the target pattern",
      "Review the recording",
      "Repeat with one change"
    ],
    "quiz": {
      "question": "Which practice method is useful?",
      "choices": [
        "Listen, repeat and compare",
        "Force a different accent",
        "Rush through the passage"
      ],
      "answer": 0,
      "explanation": "Listen and compare meaning, rhythm and clarity."
    },
    "reference": "We can make a difference today. Small actions can create meaningful change. Every person can contribute."
  },
  {
    "id": "v2-pron-intonation",
    "category": "Pronunciation",
    "title": "Questions and intonation",
    "concept": "Listen to the melody of a statement and a question. Experiment with intonation that supports meaning.",
    "example": "What can we learn from this experience?",
    "prompt": "Listen to the passage, then read the exact words aloud. Review the recording before analysis.",
    "target": 25,
    "checklist": [
      "Follow the target pattern",
      "Review the recording",
      "Repeat with one change"
    ],
    "quiz": {
      "question": "Which practice method is useful?",
      "choices": [
        "Listen, repeat and compare",
        "Force a different accent",
        "Rush through the passage"
      ],
      "answer": 0,
      "explanation": "Listen and compare meaning, rhythm and clarity."
    },
    "reference": "What can we learn from this experience? Can we try a different approach? We can learn from each attempt."
  },
  {
    "id": "v2-pron-shadowing",
    "category": "Pronunciation",
    "title": "Listening and shadowing practice",
    "concept": "Listen to a short model, pause, repeat the phrase, and compare rhythm and clarity. Use any comfortable accent.",
    "example": "Clear speech begins with a clear idea.",
    "prompt": "Listen to the passage, then read the exact words aloud. Review the recording before analysis.",
    "target": 25,
    "checklist": [
      "Follow the target pattern",
      "Review the recording",
      "Repeat with one change"
    ],
    "quiz": {
      "question": "Which practice method is useful?",
      "choices": [
        "Listen, repeat and compare",
        "Force a different accent",
        "Rush through the passage"
      ],
      "answer": 0,
      "explanation": "Listen and compare meaning, rhythm and clarity."
    },
    "reference": "Clear speech begins with a clear idea. Take a moment to organize your thoughts, explain one point, and connect it to your audience."
  }
]);
