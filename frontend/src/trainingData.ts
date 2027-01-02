export type ArenaKind = "podcast" | "interview" | "audience" | "debate" | "lecture" | "speechclub";
export type ArenaRound = {question:string;words:number;duration:number|null;fillers:number};
export type Arena = {kind:ArenaKind;round:number;question:string;answers:ArenaRound[];video:boolean};
export const ARENAS: Record<ArenaKind,{title:string;opening:string;description:string}> = {
 podcast:{title:"Podcast interview",opening:"Welcome to the show. Tell us about a skill you are developing and why it matters.",description:"Practise a host-led interview with follow-up questions."},
 interview:{title:"Mock interview",opening:"Tell me about a project you have worked on and your contribution.",description:"Explain experience, decisions and lessons."},
 audience:{title:"Audience Q&A",opening:"Introduce an idea you would like a community or college audience to understand.",description:"Rehearse responding to listeners' questions."},
 debate:{title:"Debate",opening:"Should education include more hands-on projects? State your position and why.",description:"Practise a reason, counterargument and conclusion."},
 lecture:{title:"Teaching a mini-lecture",opening:"Explain a concept from your studies to someone who has never heard of it.",description:"Teach with an example and check understanding."},
 speechclub:{title:"Speech club practice",opening:"What is one small habit that can lead to meaningful change?",description:"Practise impromptu speaking in an independent speech-club format."}
};
export function topicFor(arena:Arena){return ARENAS[arena.kind].title+" · Round "+arena.round+" — "+arena.question;}
export function nextQuestion(arena:Arena,transcript:string,wordCount:number):string{
 if(arena.round===2){
  const third:Record<ArenaKind,string>={podcast:"What is one practical takeaway listeners can apply this week?",interview:"What would you do differently next time, and why?",audience:"If listeners remember only one thing from this talk, what should it be?",debate:"Summarize your position and acknowledge one reasonable concern from the other side.",lecture:"Recap the concept in one sentence, then give learners one question to check their understanding.",speechclub:"Return to your main point. How would you end with a memorable takeaway?"};
  return third[arena.kind];
 }
 if(wordCount<20)return "Could you expand on that with one specific reason or example?";
 if(arena.kind==="debate")return "A listener disagrees. What is a reasonable objection to your position, and how would you respond respectfully?";
 if(/\b(?:team|teamwork|together)\b/i.test(transcript))return "You mentioned teamwork. What was one concrete example of collaboration, and what did it teach you?";
 if(/\b(?:learn|learning|learned|learnt|skill|practice|practise)\b/i.test(transcript))return "You mentioned learning or practice. Describe one specific challenge and how you approached it.";
 if(/\b(?:technology|software|project|engineering)\b/i.test(transcript))return "You mentioned a project or technology. How could you explain its benefit to a person without technical knowledge?";
 if(arena.kind==="lecture")return "Can you explain the same concept using an everyday example?";
 if(!/\b(?:because|for example|for instance|such as)\b/i.test(transcript))return "Could you support your main point with a reason and a specific example?";
 return "How would you connect this idea to a listener who has a different experience?";
}
export type Day = {id:number;stage:string;skill:string;goal:string;prompt:string;seconds:number};
const goals=[
 ["Clarity","State one clear point before details."],["Pace","Speak in thought groups, with purposeful pauses."],
 ["Tenses","Keep the timeline clear using appropriate verb forms."],["Vocabulary","Use precise words rather than unnecessary jargon."],
 ["Pronunciation rehearsal","Listen back for word clarity and stress; use a comfortable accent."],["Structure","Use an opening, explanation, example and conclusion."],
 ["Audience connection","Explain why the idea matters to your listeners."],["Voice modulation","Experiment with emphasis on key words."],
 ["Storytelling","Connect a short story to its lesson."],["Q&A","Answer the question directly, then explain."],
 ["Grammar","Review agreement and sentence structure."],["Respectful humour","Use a relevant observation if it serves your message; humour is optional."],
 ["Debate","Make a claim, give a reason and acknowledge a counterpoint."],["Preparedness","Choose one delivery goal and reflect after practising."],
 ["Review","Repeat a prior topic and listen for one improvement."]
] as const;
const topics=[
 ["a skill you enjoy","a memorable class or event","why a good daily habit matters","one useful idea from your studies","a challenge you learned from","the importance of teamwork","a helpful technology","a meaningful small decision","a story about learning","one goal for the future","a concept you can teach a beginner","an everyday misunderstanding","whether projects help learning","a short introduction","an earlier practice topic"],
 ["an invention that changed daily life","a lesson from volunteering","a useful idea for a college event","responsible use of technology","a problem and a realistic solution","an experience working in a group","a topic you want students to understand","a change you would make in education","an unexpected lesson","how to explain failure constructively","a practical skill that deserves attention","a light-hearted observation about studying","whether online learning complements classes","a five-point plan for an event","a topic you previously found difficult"],
 ["a community problem and your proposed solution","the role of curiosity in innovation","a decision that requires balancing different needs","how education can become more accessible","why clear communication matters across cultures","how teams can handle disagreement","how responsible engineering can help society","why patience and practice matter","a story with a universal lesson","a challenging audience question about your proposal","how a beginner could understand AI","a relevant story with a memorable ending","a counterargument to your preferred idea","a keynote opening on your chosen topic","your personal progress as a speaker"]
];
export const DAYS:Day[]=Array.from({length:90},(_,i)=>{
 const stage=Math.floor(i/30),position=i%30,idx=position%15;
 const [skill,goal]=goals[idx];
 const context=position<15?"Explain ":"Revisit and strengthen your explanation of ";
 return {id:i+1,stage:["Foundation","Developing","Advanced practice"][stage],skill,goal,prompt:context+topics[stage][idx]+". "+(position<15?goal:"Use a fresh example, then "+goal.charAt(0).toLowerCase()+goal.slice(1)),seconds:[25,45,75][stage]};
});
export function nextDay(completed:number[]){return DAYS.find(d=>!completed.includes(d.id))??null;}
export function courseRecommendation(history:{mode:string;words:number;wpm:number|null;fillers:number;transcriptReviewed?:boolean;durationSeconds?:number|null}[]){
 const latest=history.find(x=>x.mode==="voice"&&x.transcriptReviewed===true);
 if(!latest)return "Start with a short baseline answer. Review the transcript before analysis.";
 if(latest.words<20||(latest.durationSeconds??0)<15)return "Latest reviewed take was short. Collect a 20–25 second sample to obtain more useful feedback.";
 if(latest.fillers>0)return "Latest reviewed transcript includes filler matches. Try pausing briefly instead of using an unnecessary filler.";
 if(latest.wpm!==null&&(latest.wpm>160||latest.wpm<100))return "Experiment with pace and listen back. There is no universal ideal speaking speed.";
 return "Choose one new goal: a clearer example, deliberate emphasis, or a shorter conclusion.";
}
export type NotebookCard={id:string;word:string;meaning:string;example:string;personal?:boolean};
export const SEED_NOTES:NotebookCard[]=[
 ["robust","Robust","मजबूत, विश्वसनीय","A robust plan includes a backup."],
 ["overlook","Overlook","नज़रअंदाज़ करना","Do not overlook the needs of your audience."],
 ["evade","Evade","बचना या टालना","Address the question rather than evade it."],
 ["retaliate","Retaliate","पलटकर जवाब देना","Disagree respectfully instead of retaliating."],
 ["scrutinize","Scrutinize","बारीकी से जाँचना","Scrutinize the evidence before reaching a conclusion."],
 ["exaggerate","Exaggerate","बढ़ा-चढ़ाकर कहना","Give an accurate example without exaggerating."],
 ["trivial","Trivial","मामूली","A seemingly trivial detail can clarify the story."],
 ["archaic","Archaic","पुराना, अप्रचलित","The team replaced an archaic process with a simpler one."],
 ["incessant","Incessant","लगातार","Incessant noise made the discussion difficult to follow."],
 ["proliferation","Proliferation","तेज़ी से वृद्धि","The proliferation of online lessons has changed learning."],
 ["alter-ego","Alter ego","दूसरा व्यक्तित्व","The character has an alter ego in the story."],
 ["awful","Awful","बहुत बुरा","The awful weather delayed the outdoor event."],
 ["arrant","Arrant","पूरी तरह, घोर (अक्सर नकारात्मक)","The claim was arrant nonsense."],
 ["break-ice","Break the ice","शुरुआती झिझक दूर करना","A friendly question can break the ice."],
 ["get-point","Get to the point","मुख्य बात पर आना","Let me get to the point of my presentation."],
 ["on-one-hand","On the one hand","एक पक्ष की ओर से","On the one hand, the idea saves time; on the other, it needs testing."],
 ["in-addition","In addition","इसके अलावा","In addition, the plan supports beginners."],
 ["however","However","हालाँकि, लेकिन","The approach is useful; however, it has limitations."],
 ["therefore","Therefore","इसलिए","The audience needs an example; therefore, I will add one."],
 ["to-sum-up","To sum up","संक्षेप में","To sum up, practice makes a message clearer."]
].map(([id,word,meaning,example])=>({id,word,meaning,example}));
