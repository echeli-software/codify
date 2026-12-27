import {
  aiPrompt,
  capstone,
  closing,
  code,
  course,
  end,
  go,
  h2,
  info,
  module,
  node,
  ol,
  p,
  quiz,
  quizLesson,
  quote,
  reading,
  rubric,
  scenario,
  scenarioLesson,
  table,
  tip,
  ul,
  warn,
} from '../lib/blocks.mjs';

// ─── Module 1 — Clear communication ────────────────────────────────────────

const clearCommunication = module(
  'Clear communication',
  'Messages that are understood the first time: how to write, how to ask for help and how to keep a remote team informed.',

  reading({
    title: 'Write to be understood',
    minutes: 5,
    teaches: ['comm.clear-writing'],
    content: [
      h2('The first line decides everything'),
      p(
        'In the team chat, your message competes with dozens of others. The reader decides in seconds whether they understand it, answer now or leave it for later. Look at this one, sent to the tech lead (the person who leads the team on technical matters):',
      ),
      quote(
        "Hi Priya, how are you? So, I was looking at that sign-up thing we talked about and noticed some weird stuff, so I started changing things and I'm not sure it was meant to be like that. What do you think? Oh, and is Thursday's meeting still on?",
      ),
      p(
        'Priya has to guess: which thing? What weird stuff? What exactly is she supposed to think about? Now the same situation, rewritten:',
      ),
      quote(
        'Priya, I need a decision from you by noon tomorrow to close the sign-up task.',
        'The form accepts an email that is already registered. I can block the submission (half a day of work) or just show a warning (1 hour).',
        "Which do you prefer? If I don't hear back by noon, I'll go with the warning.",
      ),
      h2('Four rules'),
      ol(
        '**Start with the main point.** The first sentence says what you want or what happened. The story of how you got there comes later, or not at all.',
        '**Give the minimum context.** Only what the person needs to answer without asking you questions back: which task, which screen, which number.',
        '**Make an explicit request, with a deadline.** "What do you think?" is not a request. "Which of the two options, by noon tomorrow?" is.',
        "**One message, one subject.** Thursday's meeting goes in another message. Mixed subjects get an answer to only one of them.",
      ),
      tip(
        'Before you hit send, run the first-line test: if the person reads only that line, do they already know what you need? If not, rewrite it.',
      ),
      p(
        'Being direct is not being cold. A "good morning" and a "thank you" fit in any message. What doesn\'t fit is making the reader dig for the request.',
      ),
      quiz({
        question:
          "You need Sam to review the copy on the login screen before Wednesday's deploy (the release of the new version of the system). Which message is best?",
        options: [
          "Sam, how's it going? When you have a minute I'd like to show you something on the login screen.",
          "Sam, can you review the error text on the login screen by Tuesday, 5 pm? It's 4 sentences, the link is in task 231. It ships in Wednesday's deploy.",
          'Sam, the login screen has some copy that I think needs a review before the deploy. I also wanted to talk about onboarding and my vacation.',
          'Review the login copy.',
        ],
        correct: 1,
        hint: 'Sam will read only this message, between other tasks. Which one is enough to act on, with no question sent back?',
        explanation:
          "The second one opens with the request, gives the minimum context (what, how much, where) and the deadline with its reason. The first hides the subject, the third mixes three topics, and the fourth is short but doesn't say which copy or by when.",
      }),
      quiz({
        kind: 'multiple',
        question:
          'What is missing from this message? "Hey all, the report has a problem, can someone take a look?"',
        options: [
          'Which report and what problem',
          'An explicit request: who needs to do what',
          'The urgency or a deadline',
          'A longer greeting before getting to the subject',
        ],
        correct: [0, 1, 2],
        hint: 'Imagine you received this message and want to help. For each item, ask whether having it would change what you do next.',
        explanation:
          'Without context nobody knows whether they can help, "can someone" leaves everyone waiting for somebody else to answer, and without a deadline the message gets left for later. A longer greeting only pushes the subject further away.',
      }),
    ],
  }),

  reading({
    title: 'How to ask for help',
    minutes: 6,
    teaches: ['comm.asking-for-help'],
    requires: ['comm.clear-writing'],
    content: [
      h2('A good question is half the answer'),
      p(
        'Getting stuck is part of the job, and nobody expects you to know everything. What matters is how you ask. Compare:',
      ),
      quote("Can someone help me? The tests won't run."),
      p(
        'Anyone willing to help has to ask five questions before they can start. Now like this:',
      ),
      quote(
        "I'm trying to run the tests for the orders module on my machine.",
        'I get `Error: connect ECONNREFUSED 127.0.0.1:5432`. I expected the tests to run, like they did yesterday.',
        "I've already tried restarting the terminal and reinstalling the dependencies. This morning I pulled the team's latest changes.",
        'Does anyone know if something changed in the test database setup?',
      ),
      h2('The five ingredients'),
      ol(
        "**What I'm trying to do**: the goal, not just the step where you got stuck.",
        '**What happened**: the actual behavior.',
        '**What I expected**: the clue is often in the difference.',
        "**What I've already tried**: it avoids repeated suggestions and shows you investigated.",
        '**The full error**, copied as text. "I got an error" doesn\'t help; the exact message does.',
      ),
      h2('When to ask'),
      p(
        "Use the **15 to 30 minute rule**: try on your own for that long, writing down what you tested. Past that with no progress? Ask. Asking sooner spends your teammate's time; staying stuck in silence for three hours spends yours and the team's deadline.",
      ),
      warn(
        'Don\'t send "can I ask a question?" and wait. The person replies "sure", you start typing, and by then they\'re in a meeting. Send the whole question at once.',
      ),
      h2('The XY problem'),
      p(
        'You want to solve X, you imagine the way there is Y, you get stuck on Y and ask only about Y. Example: "how do I get the last 3 letters of a file name?". The real goal was to find out the file type, and that idea fails with `photo.jpeg`. Had you shared the goal, someone would have pointed to the right path in a minute. That is why the first ingredient is what you are trying to do.',
      ),
      quiz({
        question:
          'You have spent 40 minutes unable to start the project on your machine. Which message is most likely to get a useful answer?',
        options: [
          'Hi, can I ask someone a quick question?',
          "The project won't start here. Has anyone been through this?",
          "I've been stuck since this morning, this project is really hard to set up. Can someone jump on a call with me now?",
          'I want to start the project to test task 88. The command fails with "Port 3000 is already in use". I restarted my computer and it still happens. What else could be using that port?',
        ],
        correct: 3,
        hint: 'Imagine answering each message. In which ones would you have to ask something before you could suggest anything?',
        explanation:
          'The last one has the goal, the exact error, what was already tried and a specific question: it can be answered without asking anything back. The others force the helper to pull that information out before they can start.',
      }),
      quiz({
        question:
          'A teammate asks in the channel: "How do I keep the Save button disabled for 5 seconds after the click?" Which first reply helps the most?',
        options: [
          '"What are you trying to prevent? If it\'s the order being sent twice, there\'s a safer way than waiting 5 seconds."',
          '"Use a 5-second timer and re-enable the button when it ends."',
          '"That\'s bad practice, don\'t do it."',
          '"Check the docs, it\'s all there."',
        ],
        correct: 0,
        hint: 'The 5 seconds are the solution your teammate imagined. Do you already know which problem it is meant to solve?',
        explanation:
          'Their question is about the path (Y), not the goal (X). Answering only Y may help them build the wrong solution; asking about the goal reveals the real problem. Saying "don\'t do it" with no reason and no alternative teaches nothing.',
      }),
    ],
  }),

  aiPrompt({
    title: 'Ask for help the right way',
    minutes: 8,
    practices: ['comm.asking-for-help', 'comm.clear-writing'],
    content: [
      h2('The situation'),
      p(
        "You are stuck. This morning you updated a dependency (a third-party library the project uses) and, since then, the app's login screen opens **blank** in the browser.",
      ),
      p('The browser console shows:'),
      code(
        'text',
        "TypeError: Cannot read properties of undefined (reading 'token')",
      ),
      ul(
        'You already cleared the browser cache.',
        "You already reinstalled the project's dependencies.",
        "On your teammate Sam's machine, with the same code, login works.",
      ),
      p(
        'Thirty minutes have gone by. Time to write in the team channel. Remember that whoever reads it saw none of this happen.',
      ),
    ],
    aiPrompt: {
      promptText:
        'Write the message you would post in the team channel to ask for help with this problem. Someone who followed none of it must be able to answer it.',
      graderNotes:
        'A good answer has 50 to 150 words and contains: what the person was doing (updated a dependency; login screen), what happened versus what was expected (a blank screen instead of the form), the error text (TypeError ... reading token), what was already tried (clearing the cache, reinstalling dependencies), the fact that it works on a teammate\'s machine, and a specific question at the end. It must not open with "can I ask a question?" or be just "login is broken, can anyone help?".',
      passThreshold: 60,
      rubric: [
        rubric.minWords('Has enough information (40+ words)', 40),
        rubric.maxWords('Fits in one chat message (up to 200 words)', 200),
        rubric.any('Says what you were doing', [
          'dependenc',
          'updat',
          'upgrad',
          'library',
          'package',
        ]),
        rubric.any(
          'Includes the error text',
          ['typeerror', 'cannot read', 'undefined', "reading 'token'"],
          2,
        ),
        rubric.any(
          'Says what was already tried',
          ['cache', 'reinstall', 'already tried', 'i tried', "i've tried"],
          2,
        ),
        rubric.any('Compares what was expected with what happened', [
          'blank',
          'white screen',
          'white page',
          'expected',
          'should',
        ]),
        rubric.llm(
          'Ends with a specific question and can be answered without questions back',
          'Assess whether the message is self-sufficient for someone who did not follow the problem: it starts with the main point, names the dependency update as a possible cause, mentions that it works on a teammate\'s machine, and closes with a specific question or request (not just "can anyone help?"). Fail messages that are vague, that ask permission to ask, or that leave out the facts.',
          ['updat', 'dependenc', 'reinstall', 'works', 'version', '?'],
          3,
        ),
      ],
      samples: {
        good: "Hi all, I need help with the login screen. After I updated the project's dependencies this morning, the login screen opens blank in the browser. I expected the form to show up, as it did before the update. The console shows: TypeError: Cannot read properties of undefined (reading 'token'). I already tried clearing the browser cache and reinstalling the dependencies, and the error is still there. On Sam's machine, with the same code, it works. Does anyone know if a dependency changed the way the token is read, or which version you are on so I can compare?",
        weak: "Guys, login is broken here and everything is blank. Can someone help me with this, it's urgent",
      },
    },
  }),

  reading({
    title: 'Asynchronous communication',
    minutes: 6,
    teaches: ['comm.async'],
    requires: ['comm.clear-writing'],
    content: [
      h2('The reader is not sitting next to you'),
      p(
        'On a remote or hybrid team, most of the conversation is **asynchronous**: you write now and the person reads three hours from now, after a meeting, maybe on their phone. They can\'t raise an eyebrow and ask "what do you mean?". Whatever is missing from the message turns into another half day of waiting.',
      ),
      p(
        'Here is a status update (the summary of how your task is going) in the team channel:',
      ),
      quote('Still working on the report.'),
      p('And the version that answers before anyone asks:'),
      quote(
        '**Done:** date filter on the sales report.',
        '**Doing:** export to spreadsheet, I finish tomorrow.',
        '**Blocked:** I need read access to the test database. Priya, can you grant it today?',
      ),
      p(
        'Done, doing, blocked: the same format works for the **daily standup**, the short meeting where each person says how their work is going.',
      ),
      h2('Each subject in its own channel'),
      table(
        ['Channel', 'Use it for', 'Example'],
        [
          'Chat',
          'A quick question, a heads-up, arranging something',
          '"The test environment is down, I\'m already on it."',
        ],
        [
          'Task (ticket)',
          'What must be found later: requirements, decisions, progress',
          '"Decided with Julia: a repeated email only shows a warning."',
        ],
        [
          'Meeting',
          'A lot of back and forth, disagreement or a sensitive topic',
          'Ten replies in the chat and nobody understood each other.',
        ],
      ),
      p(
        "A **ticket** is the task recorded in the team's tool. Chat scrolls away; the ticket stays.",
      ),
      h2('Record decisions'),
      p(
        "Decided something on a call? Whoever wasn't there doesn't know, and in a month nobody remembers. Write two lines in the task: what was decided, by whom and why.",
      ),
      h2('Report a delay early'),
      p(
        "Realized on Tuesday that Thursday's delivery won't make it? Say so on Tuesday. With two days the team can still reorganize; on Thursday all that is left is the surprise. Give the cause, the new estimate and what you need.",
      ),
      quiz({
        question:
          'On a call, you and the product manager decided that sign-up will no longer ask for a phone number. Where should that be recorded?',
        options: [
          'Nowhere: it was agreed live and you both remember',
          'In a private message from you to the product manager',
          'In the sign-up task, with what was decided and why',
          'In a new meeting with the whole team to pass the decision along',
        ],
        correct: 2,
        hint: 'Think of someone who was not on the call and will change the sign-up months from now. What will that person be able to find?',
        explanation:
          "The decision has to be where whoever touches sign-up will look for it, including people who were not on the call. Nobody else can find a private message, and a meeting just to pass it along spends everyone's time on something two lines can settle.",
      }),
      quiz({
        question: 'Which status update leaves the team best informed?',
        options: [
          '"Done: search screen. Doing: pagination, I finish tomorrow. Blocked: nothing."',
          '"All moving along, nothing new."',
          '"I worked on search all day, it was pretty rough."',
          '"Search is almost ready, just a few details left."',
        ],
        correct: 0,
        hint: "Try to plan the team's next day using only that sentence. Does it give you facts or an impression of how the work is going?",
        explanation:
          'The first says what is finished, what is in progress with a forecast, and that nothing is blocking. "All moving along" and "almost ready" don\'t let anyone plan, and effort ("it was rough") is not status.',
      }),
    ],
  }),

  scenarioLesson({
    title: 'The standup and the delay',
    minutes: 7,
    practices: ['comm.async'],
    content: [
      h2('The situation'),
      p(
        'You are a junior dev on a remote team. Last week you said the card payment integration would be ready on **Thursday**. On Thursday at 3 pm there is a demo for the client.',
      ),
      p(
        "Today is **Tuesday**. The payment provider's test environment has been unstable, you lost a whole day and you are halfway through. By your math, Monday is realistic. The standup has started and the tech lead, Priya, has just reached your name.",
      ),
    ],
    scenario: scenario(
      node(
        'start',
        'Priya, tech lead',
        "How's the payment integration going? Are we still good for Thursday?",
        go('"All good, it\'s moving along."', 'wednesday'),
        go(
          '"It\'s going. I hit a few small problems with the provider, but I think I\'ll make it."',
          'vague',
        ),
        go(
          '"Thursday won\'t happen. The provider\'s test environment was unstable and I lost a day. Realistically: Monday."',
          'options',
        ),
      ),
      node(
        'vague',
        'Priya, tech lead',
        "Small problems of what size? Today I confirm Thursday's demo with the client, and I need to know if I can.",
        go(
          '"To be direct: I\'m halfway. Thursday won\'t cover everything; Monday is realistic."',
          'options',
        ),
        go('"Go ahead and confirm. I\'ll make it work."', 'wednesday'),
      ),
      node(
        'wednesday',
        'Narrator',
        'Wednesday, 4 pm. Priya has confirmed the demo with the client. You worked late last night, you are still far from done and now you are sure: it won\'t make it. She writes in the chat: "Tomorrow, 3 pm, demo. All set on your side?"',
        end(
          '"All set." And pull an all-nighter trying to finish',
          'Surprise in front of the client',
          'endSurprise',
          'bad',
        ),
        go(
          '"Priya, I should have told you yesterday: it won\'t be ready for tomorrow."',
          'late',
        ),
      ),
      node(
        'late',
        'Priya, tech lead',
        'Wednesday afternoon... I already confirmed with the client. What can we save by 3 pm tomorrow?',
        end(
          "Say what works today, what doesn't, and propose showing only the part that is ready",
          'Saved part of it, at a cost',
          'endLate',
          'ok',
        ),
        end(
          "Explain in detail everything that went wrong with the provider, so she sees it wasn't your fault",
          'Justification without a plan',
          'endJustify',
          'bad',
        ),
      ),
      node(
        'options',
        'Priya, tech lead',
        'Hmm. The client demo is Thursday at 3 pm. That makes it tricky. What can we do?',
        go(
          '"By Thursday I can have paying by card working. Refunds would come on Monday. Is that enough for the demo?"',
          'plan',
        ),
        end(
          '"If I work through both nights, I can deliver everything on Thursday. Keep the plan."',
          'A new promise with no basis',
          'endHero',
          'ok',
        ),
        end(
          '"There isn\'t much to do. The problem is the provider\'s, not mine."',
          'Problem handed back',
          'endDefensive',
          'bad',
        ),
      ),
      node(
        'plan',
        'Priya, tech lead',
        "That works, refunds weren't even in the script. But what if the provider's environment goes down again tomorrow?",
        end(
          '"Tomorrow at 2 pm I\'ll confirm whether we\'re on. Sam knows this provider: an hour of his help would cut the risk."',
          'A plan with a checkpoint',
          'endPlan',
          'good',
        ),
        end(
          '"Then there\'s nothing we can do. We\'ll see when we get there."',
          'Good cut, open risk',
          'endNoPlan',
          'ok',
        ),
      ),
      closing(
        'endSurprise',
        'Narrator',
        'At 3 pm on Thursday the payment fails in front of the client. Priya finds out about the delay at the same moment the client does. The technical problem was small; what cost so much was the wrong information: she planned two days on top of an "all good". A delay reported on Tuesday is a planning problem. A delay discovered on Thursday is a trust problem.',
      ),
      closing(
        'endLate',
        'Narrator',
        'You show only the card payment and Priya tells the client at the last minute that the rest comes later. It worked, but she had to undo a confirmation, and there were fewer ways out than there would have been on Tuesday. You did the right thing in the end: you admitted it without stalling and came with the real state of things. The same warning, a day earlier, would have cost almost nothing.',
      ),
      closing(
        'endJustify',
        'Narrator',
        "After ten minutes about the provider, Priya still doesn't know what to show tomorrow and asks again. Someone who hears about a delay wants three things: the cause in one sentence, the new estimate and the options. A long explanation to prove it wasn't your fault answers a question nobody asked.",
      ),
      closing(
        'endHero',
        'Narrator',
        "You spoke up early, and that was the most important part. But you swapped one shaky promise for another: the provider is still unstable, and that doesn't depend on your nights. Priya keeps the whole plan resting on a risk that you know about and she doesn't. When a deadline gets tight, it is almost always better to offer less scope with certainty than everything with hope.",
      ),
      closing(
        'endDefensive',
        'Narrator',
        'You spoke up early, but you handed the whole problem back to Priya, and she is the one who knows the least about the details of the task. The cause may be external; the task is still yours. Someone reporting a delay really helps when they arrive with options: what can be cut, what can be brought forward, whose help they need.',
      ),
      closing(
        'endPlan',
        'Narrator',
        "The demo happens with card payments, the client doesn't even miss refunds, and the complete delivery ships on Monday. You did the three things that make a delay manageable: you reported it as soon as you knew, with a cause and a new estimate; you proposed a cut that served the real goal (the demo); and you set the time of the next update, asking for the right help. Priya had two days to decide with good information.",
      ),
      closing(
        'endNoPlan',
        'Narrator',
        'The cut was a good proposal and Priya accepted it. But "we\'ll see when we get there" leaves a known risk without an owner: if the provider goes down on Thursday morning, she finds out at 3 pm. All it took was agreeing on a time to confirm and a fallback. Speaking up early applies to risk too, not only to a delay that has already happened.',
      ),
    ),
  }),

  quizLesson({
    title: 'Review: clear communication',
    minutes: 6,
    practices: ['comm.clear-writing', 'comm.asking-for-help', 'comm.async'],
    content: [
      p(
        'Six everyday situations. In several of them you will compare messages: read each one as if you were the person receiving it.',
      ),
      quiz({
        question:
          'You need a new icon from Lina, the designer, for a screen that goes live on Friday. Which message is best?',
        options: [
          '"Good morning, Lina! Could you send me the empty-cart icon by Thursday noon? It\'s for the orders screen (task 412), which goes live on Friday. Same size as the other icons on the screen."',
          '"Good morning, Lina! How are you? I have a request for you, ping me when you can."',
          '"Lina, I need an icon."',
          '"Lina, about the orders screen: an icon is missing, the button colors look odd and I\'d like your opinion on the font. Can you take a look?"',
        ],
        correct: 0,
        hint: 'Could Lina start drawing right after reading? Count the subjects in each message and what she would still have to ask.',
        explanation:
          "The first has the request, the deadline with its reason and the context Lina needs to start without asking anything. The second forces an extra exchange just to find out the subject, the third doesn't say which icon or by when, and the fourth bundles three subjects with no clear request.",
      }),
      quiz({
        question:
          'What is the most important thing missing from this request for help? "I\'m generating the sales report and I get Error 500: Internal Server Error. Does anyone know what it is?"',
        options: [
          'An apology for interrupting the team',
          'What the person already tried and since when it has been happening',
          'The name of whoever wrote the report code',
          'More exclamation marks, to show urgency',
        ],
        correct: 1,
        hint: 'The goal and the error are already there. What else would you need to know so as not to suggest something useless?',
        explanation:
          "The message has the goal and the error, but whoever answers doesn't know what was already ruled out or whether it worked before, and will suggest what the person already tested. Culprits and apologies don't help solve it.",
      }),
      quiz({
        kind: 'match',
        question: 'Match each situation with the most suitable channel.',
        pairs: [
          ['Letting people know the test environment is working again', 'Chat'],
          ['Keeping the reason for a rule change in sign-up', 'Task (ticket)'],
          [
            'Settling a disagreement that has already produced 30 messages',
            'Short meeting',
          ],
        ],
        hint: 'Ask how long the information has to last and how much back-and-forth it needs. What scrolls away is no good for looking things up later.',
        explanation:
          'A quick heads-up goes in the chat. What must be found a month from now goes in the task. And when text is not settling it, ten minutes of conversation are worth more than another 30 messages (with the outcome recorded afterwards).',
      }),
      quiz({
        kind: 'multiple',
        question:
          "On Wednesday you realize that Friday's delivery will be late. What does your message need to contain?",
        options: [
          'The cause, in one sentence',
          'The new estimate',
          'What you need or which options exist',
          'An hour-by-hour account of everything you did since Monday',
          'A request that nobody tell the client',
        ],
        correct: [0, 1, 2],
        hint: 'For each item, ask whether it helps the people who depend on the delivery to replan, and whether that decision is yours to make.',
        explanation:
          'Cause, new estimate and options let the team replan. The hour-by-hour account buries the information that matters, and hiding it from the client is not your call: whoever looks after the client is exactly the person who needs the early warning.',
      }),
      quiz({
        question:
          'You send "Hi Mei, are you around?" at 10 am. She replies "Hi, go ahead" at 11:30. You only see it at 1 pm. What would have avoided those three hours?',
        options: [
          'Calling Mei without warning',
          'Tagging Mei in every team channel',
          'Resending the same message every 15 minutes',
          'Sending the complete question in the very first message',
        ],
        correct: 3,
        hint: 'Count the round trips. When Mei read the message for the first time, what could she already do with it?',
        explanation:
          'In asynchronous communication each round trip can cost hours. With the whole question in the first message, the 11:30 reply would already have been the solution. Insisting or calling turns something simple into an interruption.',
      }),
      quiz({
        question:
          'Which of these questions avoids the XY problem, that is, asks about the goal and not only about the imagined path?',
        options: [
          '"How do I delete all the spaces from a text?"',
          '"What\'s the command to delete spaces?"',
          '"I want to compare the phone number someone typed with the one on file, and sometimes it comes with spaces and dashes. What\'s the safest way to compare them?"',
          '"Does anyone here know about strings?"',
        ],
        correct: 2,
        hint: 'In each question, look for the reason behind the request. Would someone answering have enough to suggest a different path?',
        explanation:
          'The third shares the goal (comparing phone numbers) along with the difficulty. That way the person answering can point to something better than deleting spaces, such as stripping everything that is not a digit. The first two only ask about the imagined path.',
      }),
    ],
  }),
);

// ─── Module 2 — Feedback and code review ───────────────────────────────────

const feedback = module(
  'Feedback and code review',
  'Giving and receiving feedback without hurting or getting hurt, and applying it where devs trade the most criticism: code review.',

  reading({
    title: 'How to give feedback',
    minutes: 6,
    teaches: ['comm.giving-feedback'],
    requires: ['comm.clear-writing'],
    content: [
      h2('From label to fact'),
      p(
        'Feedback is information that lets a person repeat what works or change what gets in the way. This one delivers no information at all:',
      ),
      quote("You are so disorganized. This can't go on."),
      p(
        '"Disorganized" is a label about who the person is. They don\'t know what they did or what to change, and the natural reaction is to get defensive. Now with the **situation, behavior, impact** model:',
      ),
      quote(
        "In yesterday's planning meeting, you joined 20 minutes late and asked us to repeat what had already been decided. The meeting ran over and two tasks were left without an estimate.",
        'What happened on your side? How do we avoid it next time?',
      ),
      ul(
        '**Situation**: when and where ("in yesterday\'s planning meeting"). It anchors the conversation in something you both remember.',
        '**Behavior**: what the person did or said, as a camera would record it. No "always", no "never", no adjectives.',
        '**Impact**: what it caused for the work, for the team or for you.',
      ),
      p(
        'The question at the end carries as much weight as the rest. You only know your side: maybe the person was dealing with an urgent outage. Asking for their view turns a scolding into a conversation.',
      ),
      h2('When and where'),
      ul(
        '**Close to the event.** Within a day or two, not at the half-year review, when nobody remembers anymore.',
        '**Criticism in private.** In public the person spends their energy protecting their image, not listening.',
        '**With a cool head.** If you are angry, wait an hour. Not a week.',
      ),
      h2('Praise is specific too'),
      p(
        '"Nice job!" is pleasant and forgettable. Compare: "The bug (the defect) report you filed yesterday had the steps to reproduce it; I fixed it in ten minutes instead of an hour". Now the person knows exactly what to repeat.',
      ),
      quiz({
        question:
          'A teammate answered a client in the group chat with "that\'s not our problem". Which feedback follows the situation, behavior, impact model?',
        options: [
          '"You were really rude to the client. You need to work on your attitude."',
          '"You always answer with an edge, everyone has noticed."',
          '"Watch how you talk to clients, okay?"',
          '"Today in the client\'s group chat you answered that it wasn\'t our problem. He filed a complaint with Julia half an hour later. What did you mean there?"',
        ],
        correct: 3,
        hint: 'Check each sentence: could a camera have recorded it, or is it a judgment about the person? And can you tell what it led to?',
        explanation:
          'The last one anchors in the moment (today, in the group chat), describes the sentence that was said, shows the consequence and asks for the teammate\'s view. "Rude" and "attitude" are labels, "always" and "everyone" generalize, and "watch how you talk" says neither what happened nor what to change.',
      }),
      quiz({
        kind: 'match',
        question:
          'Match each fragment with the part of the model it represents.',
        pairs: [
          ['"In today\'s standup..."', 'Situation'],
          ['"...you spoke for 12 of the 15 minutes..."', 'Behavior'],
          ['"...and three people didn\'t get to give their status."', 'Impact'],
        ],
        distractors: ['Label'],
        hint: 'Ask what each fragment answers. What a camera would record and the consequence of it are different parts.',
        explanation:
          'The situation locates the event, the behavior describes what was done in a way that can be observed, and the impact shows why it matters. None of the fragments judges the person, which is why "label" is left over.',
      }),
    ],
  }),

  aiPrompt({
    title: 'Give difficult feedback',
    minutes: 8,
    practices: ['comm.giving-feedback'],
    content: [
      h2('The situation'),
      p(
        "Last night your teammate Leo merged a change into the team's main code (the main branch) **without running the tests**. The main code broke and, today, you and two other people were **blocked the whole morning**, unable to work.",
      ),
      p(
        'It is the **third time** this month. The other two times nobody said anything to him. You have decided to talk to him today, in private.',
      ),
      info(
        'You are annoyed, and rightly so. The challenge is for Leo to finish reading knowing what he did, what it caused and what the two of you agree on from here, without being insulted.',
      ),
    ],
    aiPrompt: {
      promptText:
        'Write what you would say or send to Leo in private. Use situation, behavior and impact, and end with a next step or a question.',
      graderNotes:
        'A good answer has 50 to 150 words. It describes the concrete fact (a change merged without running the tests, main code broken, third time this month), the impact (three people blocked for a morning), uses no labels about the person (careless, irresponsible, lazy) and no "always/never", asks for Leo\'s view and proposes or asks for an agreement to keep it from happening again. Firm and respectful tone.',
      passThreshold: 60,
      rubric: [
        rubric.minWords('Develops the feedback (40+ words)', 40),
        rubric.maxWords('Gets to the point (up to 220 words)', 220),
        rubric.any('Describes the concrete behavior', ['test', 'untested'], 2),
        rubric.any(
          'Shows the impact',
          [
            'block',
            'stuck',
            'morning',
            'three people',
            'three of us',
            '3 people',
            "couldn't work",
            'unable to',
            'delay',
          ],
          2,
        ),
        rubric.any("Proposes a next step or asks for Leo's view", [
          '?',
          'agree',
          'propose',
          'how about',
          'from now on',
          'going forward',
        ]),
        rubric.llm(
          'Talks about the behavior, not the person, in a firm and respectful tone',
          'Assess whether the feedback describes observable facts (what happened, when, how many times) and the impact on the team, with no labels or personal attacks (careless, irresponsible, incompetent), no "always" or "never", and whether it makes room for Leo to explain his side and agree on a change. Fail scoldings, sarcasm and messages that only tell him to "pay attention".',
          ['test', 'block', 'happened', 'agree', 'help', 'third'],
          3,
        ),
      ],
      samples: {
        good: "Leo, I'd like to talk about what happened this morning. Last night's change was merged without running the tests and the main branch broke. It's the third time this month. Because of that, Mei, Sam and I were blocked the whole morning and couldn't move our tasks forward. I'd like to understand what happened on your side: are the tests taking too long, or is something in the process getting in the way? Can we agree that nobody merges a change before the tests pass? If it helps, I can set up the automatic check with you.",
        weak: 'Leo, you broke everything again. You are so careless and irresponsible, pay more attention before you push stuff.',
      },
    },
  }),

  reading({
    title: 'How to receive feedback',
    minutes: 5,
    teaches: ['comm.receiving-feedback'],
    requires: ['comm.giving-feedback'],
    content: [
      h2('The first reaction is almost always defense'),
      p(
        'The tech lead calls you: "Your last three tasks came back from testing with simple errors, like a button that doesn\'t respond". The answer that comes out by itself:',
      ),
      quote(
        "But the deadline was tight, nobody gave me proper criteria, and Sam's task came back too.",
      ),
      p(
        'All of that may even be true. But what the other person hears is "I\'m not going to change anything", and they will think twice before giving you feedback again. You lose the cheapest source of information there is about your work. Another answer:',
      ),
      quote(
        'Got it. Can you show me one of the cases, so I can see the pattern?',
        "(after listening) Thanks for telling me straight. I'll go through the three tasks and on Friday I'll tell you what I'm changing in the way I test.",
      ),
      h2('Five steps'),
      ol(
        "**Listen to the end.** Don't interrupt, not even to agree.",
        "**Don't justify yourself on the spot.** The missing context can be given later, calmly, and often it stops seeming necessary.",
        '**Ask for examples.** "Can you give me a recent case?" swaps an impression for a fact.',
        '**Say thank you.** Giving feedback costs something. Thanking does not mean agreeing.',
        "**Decide later.** You don't have to accept everything. Think it over, choose what changes and tell the person.",
      ),
      h2('When the feedback comes out crooked'),
      p(
        'Not everyone describes situation and impact. If someone says "your code is a mess", the tone is bad, but there may be a fact underneath. Dig with a question: "Which part was the hardest for you to read?". Separate the wrapping from the content: use the content and, if the tone bothered you, deal with that separately.',
      ),
      h2("Don't wait: ask"),
      p(
        '"Do you have any feedback for me?" usually gets "no, all good". A specific question gets a specific answer: "In my presentation yesterday, what would you cut?".',
      ),
      quiz({
        question:
          'In your monthly one-on-one, your manager says: "I\'ve felt you\'re not very engaged in meetings". What is the best first response?',
        options: [
          '"I do participate. I just don\'t speak when I have nothing to add."',
          '"It\'s just that the meetings are long and not always about my tasks."',
          '"Can you give me an example of a meeting where you expected me to speak? I want to understand what you observed."',
          '"Okay, I\'ll talk more."',
        ],
        correct: 2,
        hint: 'Imagine the conversation ends right after your reply. Would you know what your manager saw, and in which meeting?',
        explanation:
          '"Not very engaged" is an impression; asking for an example brings out the fact behind it and shows openness. The first two answers justify before understanding, and "I\'ll talk more" promises a change without knowing what the problem is.',
      }),
      quiz({
        question:
          'You finished your first big task and want feedback from an experienced teammate. Which request tends to get the most useful answer?',
        options: [
          '"So, what did you think of my work?"',
          '"On the report task, what would you have done differently in the way I split the work into steps?"',
          '"Do you have any feedback for me?"',
          '"It turned out good, right?"',
        ],
        correct: 1,
        hint: 'Try answering each request with just "looks good". In which ones would that be enough to end the conversation?',
        explanation:
          'The question narrows the subject (how that task was split into steps) and invites criticism ("what would you have done differently"). Questions that are too open get "looks fine", and "it turned out good, right?" asks for approval, not information.',
      }),
    ],
  }),

  reading({
    title: 'Code review between people',
    minutes: 6,
    teaches: ['comm.code-review'],
    requires: ['comm.giving-feedback', 'comm.receiving-feedback'],
    content: [
      h2('A text about the code, read by a person'),
      p(
        "In a **code review**, a teammate reads your change before it enters the team's code. The change arrives as a **pull request**, or PR: the request to merge your work with everyone else's. It all happens in writing, with no tone of voice, and that is where feedback slips the most.",
      ),
      h2('As a reviewer'),
      table(
        ['Instead of', 'Write'],
        [
          '"You forgot to validate the email."',
          '"question: what happens here if the email comes in empty?"',
        ],
        [
          '"Don\'t do it like this."',
          '"blocking: this writes the password to the error log, which support reads. It has to go before I approve."',
        ],
        [
          '"I would do it differently."',
          '"suggestion, non-blocking: extracting this part into a function would make the test simpler."',
        ],
        [
          '(nothing)',
          '"I like how the discount calculation is kept separate, easy to test."',
        ],
      ),
      ul(
        '**Comment on the code, not the person.** "This function" instead of "you".',
        "**Ask before you assert.** There may be a reason you didn't see.",
        '**Explain why.** Without a reason, the author obeys today and repeats it tomorrow.',
        '**Separate blocking from suggestion.** Say what prevents approval and what is your preference.',
        '**Praise what is good.** Review is also there to reinforce what went right.',
      ),
      h2('As an author'),
      ul(
        '**Ask for a little at a time.** A small change gets a careful review; a giant change gets "looks ok".',
        '**Help your reviewer.** Say in the description what changed, why, and where to look more carefully.',
        '**Don\'t take it personally.** The comment is about those lines, not about your worth. Reply to every one, even if only "done" or "I\'d rather keep it, because...".',
      ),
      tip(
        'Three rounds on the same comment and nobody has given way? Leave the text: five minutes on a call settle it. Then record in the PR what was decided.',
      ),
      quiz({
        question:
          "While reviewing a PR, you find a variable called `x` that holds the order's total amount. Which comment is best?",
        options: [
          '"suggestion: rename `x` to `orderTotal`? On line 40 it took me a while to understand what was being added up."',
          '"Terrible variable name."',
          '"You never put any care into names."',
          '"x??"',
        ],
        correct: 0,
        hint: 'The author will read this without hearing your tone. After each comment, would they know what to change and why?',
        explanation:
          'The first says it is a suggestion, proposes an alternative and explains why with a concrete effect on reading. The others judge the code or the person without saying what to change, and "x??" forces the author to guess.',
      }),
      quiz({
        kind: 'multiple',
        question:
          'You are the author and received the comment "suggestion: use a shorter name here", but you prefer the current name. Which responses are appropriate?',
        options: [
          'Reply "I\'d rather keep it, because the short name gets confused with another variable" and move on',
          "Ignore the comment, since it's only a suggestion",
          'Ask "is this blocking approval?" if that wasn\'t clear',
          'Reply "my code, my rules"',
        ],
        correct: [0, 2],
        hint: "You may disagree, but the reviewer can't read your mind. Does each response tell them where things stand and keep the talk on the code?",
        explanation:
          'A suggestion can be declined, but with a reply and a reason: a comment with no reply leaves the reviewer not knowing whether it was read. Checking whether it blocks avoids a misunderstanding. The code belongs to the team, not to whoever wrote it.',
      }),
    ],
  }),

  aiPrompt({
    title: 'Rewrite the review comment',
    minutes: 8,
    practices: ['comm.code-review'],
    content: [
      h2('The situation'),
      p(
        "A new teammate opened a PR with a function that builds the list of orders with each customer's name. For **each order**, the code goes through the **entire list of users** until it finds the order's owner: one loop (a repetition) inside another.",
      ),
      code(
        'javascript',
        'for (const order of orders) {\n  for (const user of users) {\n    if (user.id === order.userId) {\n      order.customerName = user.name;\n    }\n  }\n}',
      ),
      p(
        'It works, but with 2 thousand orders and 5 thousand users that is 10 million comparisons, and the screen may get slow. A common way out is to organize the users by id first and, for each order, look up the right user directly.',
      ),
      p('Another reviewer left this comment:'),
      quote(
        'This is horrible. Who writes a loop inside a loop like this? Redo it.',
      ),
      p(
        'The technical problem he saw is real. It is the comment that helps nobody.',
      ),
    ],
    aiPrompt: {
      promptText:
        'Rewrite the review comment so that it is respectful, specific and useful to the author: what the problem is, why it matters and what she can do.',
      graderNotes:
        'A good answer has 30 to 120 words. It talks about the code and not about the author, explains the problem (for each order it goes through the whole list of users) and the impact (slowness with large lists, or harder reading), suggests an alternative (for example organizing the users by id first and looking them up directly) or asks a genuine question, and says whether it is blocking or a suggestion. It contains no insult, sarcasm or curt orders such as "redo it".',
      passThreshold: 60,
      rubric: [
        rubric.minWords('Explains instead of just ordering (25+ words)', 25),
        rubric.maxWords('Fits in one review comment (up to 150 words)', 150),
        rubric.any(
          'Explains the problem or the impact',
          [
            'slow',
            'performance',
            'goes through',
            'loops through',
            'compar',
            'large list',
            'grow',
            'readab',
            'whole list',
            'entire list',
          ],
          2,
        ),
        rubric.any(
          'Suggests an alternative or asks a question',
          [
            '?',
            'how about',
            'suggest',
            'one option',
            'alternative',
            'look up',
            'by id',
          ],
          2,
        ),
        rubric.any('Marks the type or the tone of the comment', [
          'suggestion',
          'question:',
          'blocking',
          'what do you think',
          'does that make sense',
          'maybe',
          'let me know',
        ]),
        rubric.llm(
          'Comments on the code, not the person, and leaves the author knowing what to do',
          'Assess whether the comment is respectful (no insult, sarcasm or judgment of the author), describes the loop-inside-a-loop problem specifically, explains why it matters (performance with large lists, or readability) and offers a concrete path or a genuine question. Fail comments that only swap the insult for an order ("redo this") or that praise without pointing out the problem.',
          ['list', 'user', 'goes through', 'slow', 'once', 'think'],
          3,
        ),
      ],
      samples: {
        good: "suggestion: as it stands, for each order the code goes through the entire list of users again. With a few users that works, but with a few thousand this screen may get slow. How about organizing the users by id first and looking each one up directly inside the orders loop? That way the list of users is walked only once. If there is a reason to keep both loops that I didn't see, let me know. What do you think?",
        weak: 'This loop inside a loop is terrible. Redo it properly.',
      },
    },
  }),

  scenarioLesson({
    title: 'The review that stung',
    minutes: 7,
    practices: ['comm.receiving-feedback', 'comm.code-review'],
    content: [
      h2('The situation'),
      p(
        "You opened a PR that adds the discount coupon to the order calculation. Half an hour later Viktor, a senior dev, writes in the team's **open channel**, where everyone reads.",
      ),
      p(
        'What you know: the tests exist, they are in another folder. The long function was already there; you added 12 lines. The variables `d` and `tmp2`, however, are yours.',
      ),
    ],
    scenario: scenario(
      node(
        'start',
        'Viktor, senior dev',
        "This coupon PR is a mess. An 80-line function, variable names that mean nothing and not even a test. I can't approve this. It looks rushed.",
        go(
          'Reply in the channel: "The tests are in the PR, just look. And the 80-line function was there before me."',
          'public',
        ),
        go(
          "Don't reply. Pick up another task and leave the PR sitting until the anger passes",
          'silence',
        ),
        go(
          'Wait 20 minutes, reread the comment and separate what is about the code from what is tone',
          'separate',
        ),
      ),
      node(
        'public',
        'Viktor, senior dev',
        'If they were easy to find, I would have found them. And if the function was already bad, why did you make it longer? (Two people reacted to the message. The whole channel is reading.)',
        end(
          'Hit back again, point by point, right there in the channel',
          'Public fight',
          'endFight',
          'bad',
        ),
        go(
          '"I\'ll go through the points calmly and reply in the PR." And leave the channel',
          'separate',
        ),
      ),
      node(
        'silence',
        'Narrator',
        'Two days later the PR is still open, with no reply from you. At the standup, Priya asks why the coupon has stalled.',
        end(
          '"It\'s waiting for review." And say nothing more about it',
          'Stalled PR, growing resentment',
          'endStalled',
          'bad',
        ),
        go(
          '"I got a review I haven\'t answered yet. I\'ll answer today." And reread the comments now',
          'separate',
        ),
      ),
      node(
        'separate',
        'Narrator',
        'Rereading calmly, you sort it out. The names `d` and `tmp2`: he is right. Tests: they exist, but you didn\'t say where. Long function: it was already like that, you only added 12 lines. "A mess" and "rushed": judgment, not information. Now what?',
        go(
          'Rename the variables and reply in the PR: "Renamed. Tests are in tests/order. Split the function here or in another PR?"',
          'tone',
        ),
        end(
          'Do everything he mentioned, including rewriting the whole function, without replying at all',
          'Obeyed without talking',
          'endObey',
          'ok',
        ),
        end(
          'Reply only where he was wrong (the tests and the old function), to get it on record',
          'Won the point, lost the rest',
          'endScore',
          'bad',
        ),
      ),
      node(
        'tone',
        'Viktor, senior dev',
        "Nice, I hadn't seen the tests folder. Splitting the function can wait for another PR. Approved.",
        end(
          "In private: \"The technical points helped. But reading 'a mess' and 'rushed' in the open channel stung. Could you comment in the PR?\"",
          'Code and tone both settled',
          'endTalk',
          'good',
        ),
        end(
          "Let it go: the PR was approved, it's not worth making things awkward",
          'Fixed the code, not the tone',
          'endLetGo',
          'ok',
        ),
        end(
          'Vent to two teammates in private: "Is Viktor always this rude?"',
          'Talking behind his back',
          'endGossip',
          'bad',
        ),
      ),
      closing(
        'endFight',
        'Narrator',
        'The argument runs to 25 messages and ends with Priya asking you both to stop. The PR is still open, the variables still have bad names and now the team remembers the fight, not the coupon. You were right on two points, but in public, and with a hot head, every reply becomes a defense of image on both sides. Unless the subject leaves the channel, neither of you can give way.',
      ),
      closing(
        'endStalled',
        'Narrator',
        "The coupon slips a week and Viktor concludes that you don't care about review. Waiting for the anger to pass was sensible; not coming back was the mistake. A badly delivered comment still has content, and it doesn't go away by being ignored. Taking a break helps when it has an end time: twenty minutes, not two days.",
      ),
      closing(
        'endObey',
        'Narrator',
        "The PR triples in size, takes three more days and Viktor still believes there were no tests. You treated all the criticism as an order, when part of it was wrong and part was optional. Taking feedback well is not accepting everything: it is replying to each point, fixing what holds and clearing up what doesn't.",
      ),
      closing(
        'endScore',
        'Narrator',
        'Viktor reads your reply as "I don\'t take criticism" and digs in. The variables `d` and `tmp2`, the one point where he was right, go unanswered. When you answer only what the other person got wrong, the conversation stops being about the code and becomes a contest over who is right. Starting with what holds ("renamed") gets the rest of your reply heard.',
      ),
      closing(
        'endTalk',
        'Narrator',
        'Viktor replies: "Fair. I wrote that in the middle of a fire and took it out on the text. I\'ll comment in the PR". His next reviews come tough on content and clean in tone. You separated content from wrapping: first you used what was valid and cleared up the rest in the right place (the PR); then you dealt with the tone in private, describing what you read and its effect, without calling him rude. With the code already settled, the conversation about tone doesn\'t sound like an excuse.',
      ),
      closing(
        'endLetGo',
        'Narrator',
        "The PR went in and you answered the review maturely. But Viktor doesn't know the effect his words had, and next time he will probably write the same way, to you or to someone newer. Not every annoyance calls for a conversation. One that repeats in an open channel is usually worth the two minutes of a private message.",
      ),
      closing(
        'endGossip',
        'Narrator',
        'One of the teammates mentions it to another, and within a week it reaches Viktor that you "have been talking about him". Now there is a relationship problem bigger than the original comment, and he still hasn\'t heard from you what bothered you. Talking about the person instead of with the person feels good now and charges you later.',
      ),
    ),
  }),

  quizLesson({
    title: 'Review: feedback',
    minutes: 6,
    practices: [
      'comm.giving-feedback',
      'comm.receiving-feedback',
      'comm.code-review',
    ],
    content: [
      p(
        'Six situations with real team messages and comments. In each one, ask: does the person receiving this know what to do next?',
      ),
      quiz({
        question:
          'Mei documented how to install the project. Which praise does the most to help her repeat it?',
        options: [
          '"Mei, you\'re the best!"',
          '"Congrats on the docs, they\'re awesome."',
          '"Mei, I followed your install guide today: in 15 minutes everything was running, without asking anyone anything. The common errors section saved me."',
          '"Finally someone documented this."',
        ],
        correct: 2,
        hint: 'A compliment can be pleasant and still teach nothing. After each one, would Mei know what exactly worked in the guide?',
        explanation:
          "The third says what was done, when it was used and the concrete effect (15 minutes, no help), and even points out the most valuable part. The first two are pleasant but don't say what to repeat, and the last sounds like criticism of the team.",
      }),
      quiz({
        question:
          'After your presentation, a teammate only says: "I found it a bit confusing". Which response makes the most of that feedback?',
        options: [
          '"Confusing how? I rehearsed it three times."',
          '"Thanks for telling me. At which part did you get lost?"',
          '"Well, the topic is complex."',
          '"Ok." And never bring it up again',
        ],
        correct: 1,
        hint: 'The comment came out vague. After each response, would your teammate feel like telling you more, and about something specific?',
        explanation:
          'The feedback came out vague, but it may hold useful information: thanking and asking for the specific point turns an impression into a fact. Mentioning the rehearsals and the complexity of the topic is justifying yourself, and "ok" closes the conversation without learning anything.',
      }),
      quiz({
        kind: 'match',
        question: 'Match each review comment with its type.',
        pairs: [
          [
            '"Here the customer\'s card is stored unprotected. It has to change before this goes in."',
            'Blocking',
          ],
          [
            '"Non-blocking: these three ifs could become a list, if you find that clearer."',
            'Suggestion',
          ],
          ['"Why is the rounding done before the sum?"', 'Question'],
          ['"This error message is great, it says what to do."', 'Praise'],
        ],
        hint: 'Imagine you are the author. After which comment do you only need to reply, after which may you say no, and after which must you change the code?',
        explanation:
          'Making the type clear tells the author what is mandatory (a risk with card data), what is a preference, what is a genuine question and what should be repeated. Without that, every comment looks like a demand.',
      }),
      quiz({
        question:
          'While reviewing, you see that the function accepts a negative age. Which comment best follows review etiquette?',
        options: [
          '"No validation, as usual."',
          '"Didn\'t you think about negative ages?"',
          '"Validation!!!"',
          '"question: what happens if the age comes in negative? From what I tested, the record is saved like that. Worth rejecting it here?"',
        ],
        correct: 3,
        hint: 'Read each one as if you were the author: is it about what the code does or about you? And would you know what the reviewer noticed?',
        explanation:
          'The last one asks before asserting, talks about how the code behaves, shows the observed effect and proposes a path. "As usual" and "didn\'t you think" attack the person, and "Validation!!!" doesn\'t say where, what or why.',
      }),
      quiz({
        kind: 'multiple',
        question:
          "In today's meeting, a teammate interrupted the client three times. Which choices make your feedback more useful?",
        options: [
          'Talking to him today or tomorrow, in private',
          'Describing the interruptions and the effect you observed on the client',
          'Commenting in the team channel, so everyone learns',
          'Asking how he saw the meeting',
          'Opening with "you have a habit of..."',
        ],
        correct: [0, 1, 3],
        hint: 'For each choice, ask whether it helps him listen or makes him defend himself, and whether it stays with what happened today.',
        explanation:
          'Close to the event, in private, with observable behavior and impact, and making room for his view. Criticism in the channel exposes the person, and "you have a habit" generalizes from one meeting.',
      }),
      quiz({
        question:
          'Your PR received 14 comments from a careful reviewer. You feel your stomach drop. Which reading of the situation is the most useful?',
        options: [
          "She read it carefully. I'll reply one by one, starting with the ones marked as blocking",
          "She doesn't like me",
          "My code is bad and I'm not cut out for this",
          "I'll fix everything quietly to get it over with",
        ],
        correct: 0,
        hint: 'The fact is 14 comments about lines of code. What does each reading add to that fact, and does it leave room to discuss the code?',
        explanation:
          'Many comments usually signal a careful review, not contempt: they are about those lines, not about your worth. Replying to each one and prioritizing the blocking ones keeps the conversation on the code. Fixing things quietly wastes the chance to discuss the points where you have a reason to disagree.',
      }),
    ],
  }),
);

// ─── Module 3 — Listening and conflict ─────────────────────────────────────

const conflict = module(
  'Listening and conflict',
  'Understanding before answering, disagreeing without fighting and settling friction directly with the person.',

  reading({
    title: 'Active listening',
    minutes: 5,
    teaches: ['comm.active-listening'],
    requires: ['comm.receiving-feedback'],
    content: [
      h2('Answering fast is not understanding'),
      p(
        'Julia, the product manager, says in a meeting: "Customers are complaining that the monthly report is slow". Two reactions:',
      ),
      quote(
        "**Dev A:** It must be the database. I'll add a cache and that fixes it.",
      ),
      quote(
        '**Dev B:** Let me check I understood: slow to open on screen or slow to reach the customer? How did they describe it?',
      ),
      p(
        'Julia answers B: the report arrives by email on the 5th, and the customers close their books on the 1st. "Slow" meant "late". Dev A\'s cache would take three days and fix nothing. A listened to reply; B listened to understand.',
      ),
      h2('Three tools'),
      ul(
        '**Paraphrasing**: giving back what you understood in your own words. "So the problem is the send date, not the speed of the screen. Is that it?". If you got it wrong, the person corrects you right there, not after three days of work.',
        '**Open questions**: they start with "how", "what", "tell me about". "Is everything fine with the deadline?" only gets a "yes". "What could get in the way of this deadline?" gets information.',
        '**Checking before proposing**: only offer a solution once the person confirms you understood the problem. A good solution to the wrong problem is waste.',
      ),
      info(
        'Paraphrasing is not repeating like a recorder. After "that deploy got me worried", answering "you got worried" adds nothing. "You\'re worried about Friday\'s deploy because of the failure in the last one?" shows you processed it, and it can be corrected.',
      ),
      h2('In a remote meeting'),
      ul(
        'Close the chat and the other tabs. The other side can tell who is reading something else.',
        'Silence on a call is not agreement. Ask by name: "Mei, you know this module: what am I missing?".',
        'At the end, write in the meeting chat what you understood was agreed and ask for corrections.',
      ),
      quiz({
        question:
          'A teammate says: "I can\'t take this task anymore, they keep changing what I\'m supposed to build". Which response is a good paraphrase?',
        options: [
          '"Relax, every task is like that."',
          '"You should complain to Julia."',
          '"You can\'t take the task anymore."',
          '"So what wears you down most is the requirements changing midway, is that it? How many times has it changed?"',
        ],
        correct: 3,
        hint: 'A paraphrase shows what you understood and lets the other person correct you. Test each response against those two things.',
        explanation:
          'The last one gives back what was understood in other words, checks ("is that it?") and opens the door to more information. Repeating the sentence shows no understanding, and the first two jump to advice before understanding the problem.',
      }),
      quiz({
        question:
          'You want to know whether the new person on the team understood the task you explained. Which question brings the most information?',
        options: [
          '"Got it?"',
          '"That was clear, right?"',
          '"How are you thinking of starting? Tell me the first step."',
          '"Any questions?"',
        ],
        correct: 2,
        hint: 'Imagine the person understood nothing and is embarrassed to say so. Which questions would let that go unnoticed?',
        explanation:
          'Yes-or-no questions get a "yes" out of politeness or embarrassment, especially from someone who has just arrived. Asking the person to describe the first step shows what they actually understood and where it is worth explaining again.',
      }),
    ],
  }),

  reading({
    title: 'Conflict on the team',
    minutes: 6,
    teaches: ['comm.conflict'],
    requires: ['comm.active-listening', 'comm.giving-feedback'],
    content: [
      h2('Disagreeing is part of the job; fighting is not'),
      p(
        'Mei wants to rewrite the payments module. Sam wants to fix the bug and move on. The discussion in the channel has passed 40 messages:',
      ),
      quote(
        '**Mei:** Patch on top of patch. All you think about is shipping fast.',
        "**Sam:** And you want to rewrite everything because you weren't the one who wrote it.",
      ),
      p(
        'It started as **task conflict** (which solution is best?), which is healthy: clashing ideas improve the result. It turned into **relationship conflict** (who you are), which only wears people down. The sign of the turn: the sentences start talking about the person, not the problem.',
      ),
      h2('Position and interest'),
      p(
        'A **position** is what the person asks for. An **interest** is the reason behind it. The positions "rewrite" and "just fix it" don\'t fit together. The interests do: Mei wants to stop being paged in the middle of the night for failures in this module; Sam needs to hit this month\'s delivery. One way out: fix the bug now and set aside two days of the next cycle for the most fragile part.',
      ),
      p(
        'To get to the interest, ask: "What worries you if we go the other way?".',
      ),
      h2('How to handle it'),
      ul(
        '**Directly and early.** Talk to the person before talking about the person. An annoyance kept for a month blows up over a comma.',
        '**Facts, not assumed intentions.** "You ignored me on purpose" is guessing. "I sent two messages on Tuesday and got no reply" is a fact, and it makes room for the explanation.',
        '**Acknowledge what holds.** "You\'re right about that" is not losing the argument. It is what makes the other person lower their guard and hear the rest.',
      ),
      h2('When to take it to leadership'),
      p(
        'Escalate when you have already talked and reached no agreement, or when the deadlock is holding up a delivery. Preferably together: "We have two proposals and couldn\'t settle; we need a decision". Serious disrespect or harassment is a different case: it is not negotiated between the two of you, take it straight to leadership or HR.',
      ),
      quiz({
        question:
          'In a discussion about which testing tool to adopt, which sentence shows that task conflict has turned into relationship conflict?',
        options: [
          '"This tool takes twice as long to run on our project."',
          '"You always want the latest trendy thing just to look up to date."',
          '"I disagree: the migration would cost two weeks."',
          '"What criteria do we use to decide?"',
        ],
        correct: 1,
        hint: 'Disagreeing firmly is not the sign. Look at what each sentence is about: is it still about the choice the team has to make?',
        explanation:
          'The second stops talking about the tool and starts talking about the person, assigning them an intention. The others disagree strongly but stay on the problem: cost, time and criteria.',
      }),
      quiz({
        question:
          'You and a teammate have disagreed for a week about how to split a task. You have talked twice without agreement and the delivery is stalled. What is the best next step?',
        options: [
          'Do it your way without telling anyone, since somebody has to decide',
          'Complain about the teammate to the tech lead in private',
          'Wait: sooner or later he will give in',
          'Propose to the teammate that you take both options together to the tech lead for a decision',
        ],
        correct: 3,
        hint: 'Talking between the two of you has not worked, and the delivery is stuck. Which step unblocks it without turning the teammate into an opponent?',
        explanation:
          'You already tried directly and the deadlock is holding up the delivery: it is time to escalate. Going together, with both options, keeps the subject on the task. Complaining behind their back turns it into relationship conflict, and deciding alone or waiting only postpones the problem.',
      }),
    ],
  }),

  scenarioLesson({
    title: 'Someone touched my code',
    minutes: 7,
    practices: ['comm.conflict', 'comm.active-listening'],
    content: [
      h2('The situation'),
      p(
        "Friday, 6:40 pm: a customer couldn't complete orders because of an error in the shipping calculation. The shipping module is looked after by Mei. You found the error, fixed three lines, deployed and went home. You didn't tell Mei.",
      ),
      p(
        "On Monday morning she messages you in private. You didn't know it, but she was in the middle of rewriting that very file.",
      ),
    ],
    scenario: scenario(
      node(
        'start',
        'Mei, teammate',
        'I saw you changed the shipping calculation on Friday without talking to me. I was rewriting that file and lost my morning untangling what got mixed up. Why does nobody ever tell me anything?',
        go(
          '"It was an error in production, with a customer stuck. Somebody had to fix it. I did you a favor."',
          'defense',
        ),
        go(
          '"My bad. But it was only three lines, I didn\'t think it would affect anything."',
          'minimize',
        ),
        go(
          '"You lost your morning over this, I get why you\'re annoyed. Tell me what got mixed up on your side?"',
          'listen',
        ),
      ),
      node(
        'defense',
        'Mei, teammate',
        'A favor? I lost four hours. And "somebody had to fix it": I was online on Friday until 7 pm.',
        end(
          '"Then we disagree. The customer was stuck and I would do it again."',
          'Deadlock',
          'endDeadlock',
          'bad',
        ),
        go(
          '"You\'re right about that: I didn\'t tell you. Tell me what happened on your side?"',
          'listen',
        ),
      ),
      node(
        'minimize',
        'Mei, teammate',
        "Three lines in the middle of a file I was rewriting. It's not the size. It's me finding out from the history.",
        go(
          '"So the problem wasn\'t the change itself, it was you not being told. Is that it?"',
          'listen',
        ),
        end(
          '"Fine, sorry. I won\'t touch your code again, don\'t worry."',
          'Cold peace',
          'endAvoid',
          'ok',
        ),
      ),
      node(
        'listen',
        'Mei, teammate',
        'I was replacing the whole calculation. Your fix landed on top and I had to redo it by hand. And the worst part: if you had called me, I would have told you the real error is somewhere else. Your change only hides it.',
        go(
          '"So it was two things: the rework on your rewrite and a fix that may be in the wrong place. Did I get that right?"',
          'agreement',
        ),
        end(
          'Explain step by step what you saw on Friday, so she understands why the fix made sense',
          'Explained before understanding',
          'endExplain',
          'ok',
        ),
      ),
      node(
        'agreement',
        'Mei, teammate',
        "Exactly. And I get that a stuck customer is urgent, I would have rushed too. I just don't want to find out from the history again.",
        end(
          '"Proposal: tell the module\'s owner before touching it. If it\'s urgent and no reply in 15 minutes, fix it and tell them right away. Deal?"',
          'A clear agreement for next time',
          'endAgreement',
          'good',
        ),
        end(
          '"Deal. Next time I\'ll let you know."',
          'Vague promise',
          'endPromise',
          'ok',
        ),
        end(
          '"I think it\'s better if Priya sets a rule for the team. I\'ll talk to her."',
          'Escalated what could be solved',
          'endEscalate',
          'ok',
        ),
      ),
      closing(
        'endDeadlock',
        'Narrator',
        "The conversation ends there, and in the following weeks Mei reviews your PRs with a magnifying glass. Your Friday decision was defensible: the customer was stuck. But she wasn't complaining about the fix; she was complaining about not being told. You defended a position nobody attacked and left unanswered what was actually bothering her.",
      ),
      closing(
        'endAvoid',
        'Narrator',
        'Mei replies "ok" and things cool down. A month later another urgent shipping error shows up, she is on vacation, and you don\'t know whether you may touch it. The apology closed the conversation too soon: "I won\'t touch it again" was not what she wanted (she wanted to be told) and it doesn\'t serve the team. Avoiding the conflict left the rule for next time unsettled.',
      ),
      closing(
        'endExplain',
        'Narrator',
        'Your explanation is correct and Mei even agrees with the reasoning. But she had just said two important things (the rework and the fix in the wrong place) and heard back a defense of Friday. She ends with "fine, got it". Explaining your reasons is part of the conversation, but after showing that you understood hers. In the reverse order, it sounds like an excuse.',
      ),
      closing(
        'endAgreement',
        'Narrator',
        'Mei agrees and suggests posting the agreement in the team channel. In the afternoon you look together at the spot where the error really was. You listened before explaining yourself, paraphrased to confirm and acknowledged the impact without giving up the reason (a stuck customer). Only then did you propose a concrete rule that serves both interests: urgent problems solved and nobody surprised. A well-handled conflict ends with an agreement.',
      ),
      closing(
        'endPromise',
        'Narrator',
        "The conversation ends well and Mei thanks you for listening. The weak spot is the agreement: \"I'll let you know\" depends on your memory on a Friday at 6:40 pm and doesn't say what to do if she doesn't answer. In task conflict, the ending that lasts is specific: who does what, in which situation, and what counts as an exception.",
      ),
      closing(
        'endEscalate',
        'Narrator',
        'Priya listens and hands it back: "Can\'t the two of you agree on this?". You handled it well up to here, but you passed to leadership a decision that was one sentence away and that Mei was ready to close. Escalating makes sense after the direct conversation has failed or when the decision is not yours to make. Here it was.',
      ),
    ),
  }),
);

// ─── Module 4 — Deadlines, clients and final project ───────────────────────

const deadlinesAndClients = module(
  'Deadlines, clients and final project',
  'Negotiating scope and deadline without a flat no, explaining technical problems to people outside tech and putting it all together in one hard week.',

  reading({
    title: 'Saying no and negotiating deadlines',
    minutes: 6,
    teaches: ['comm.negotiating-deadlines'],
    requires: ['comm.async'],
    content: [
      h2('Yes or no is the wrong question'),
      p(
        'Julia, the product manager, asks: "Can we include the PDF export by Friday?". Two common answers:',
      ),
      quote('Sure.'),
      quote('No way.'),
      p(
        'The first, said without assessing, turns into a delay or a hack on Friday. The second shuts the door without helping Julia solve her problem. There is a third:',
      ),
      quote(
        "Yes, and that means the date filter comes out of Friday's delivery. Or we keep everything and the delivery moves to Tuesday. Which works better?",
      ),
      h2('The triangle'),
      p(
        'Every piece of work has three sides: **scope** (what will be done), **deadline** (when it is ready) and **quality** (how well built and tested). If one side grows, another has to give. When scope grows and nobody mentions the deadline, the side that gives in silence is quality: skipped tests, a failure in production, and the time you "saved" comes back doubled.',
      ),
      p(
        'Your role is not to decide alone which side gives. It is to **make the trade-off visible** to whoever sets the priority.',
      ),
      h2('Tools'),
      ul(
        '**"Yes, and that means..."**: accept while showing the cost.',
        '**Offer options.** Two or three, each with what goes in and what comes out.',
        '**Estimate with a range and assumptions.** "Between 3 and 5 days, assuming the partner\'s system is documented" is more honest than "4 days" and shows what could change the math.',
        "**Redo the math when an assumption falls.** Found out the documentation doesn't exist? The estimate changed today, and the conversation about options is today too.",
      ),
      warn(
        'Accepting in silence and failing later is the worst way out: the person planned on top of your "yes". "Not everything fits, but here is what does" on Monday is worth more than an apology on Friday.',
      ),
      p(
        'Asked for a number on the spot? "Give me an hour to look and I\'ll come back with a range" is a professional answer.',
      ),
      quiz({
        question:
          'Your manager asks in the hallway: "How long to integrate the new payment method?". You have never seen the documentation. What is the best answer?',
        options: [
          '"About 3 days."',
          '"Impossible to say."',
          '"It depends on a lot of things."',
          "\"I haven't seen the documentation yet. I'll look today and by 4 pm I'll give you a range, with what could make it change.\"",
        ],
        correct: 3,
        hint: 'Your manager needs something to plan with, and you still have no basis for a number. What can you honestly commit to now?',
        explanation:
          'A loose number becomes a commitment with no basis, and "impossible" or "it depends" don\'t help anyone plan. The last answer says what is missing to estimate, when the estimate will come and that it will come with a range and assumptions.',
      }),
      quiz({
        question:
          "On Wednesday, you are asked to include sign-in with a Google account in Friday's delivery, which is already full. Which answer makes the trade-off visible?",
        options: [
          '"I can include it, and to fit Friday the profile screen moves to the following week. Or I deliver everything together next Wednesday. Which matters more?"',
          '"All right, I\'ll manage."',
          '"No, the delivery is already closed."',
          '"I can, but it will go out untested."',
        ],
        correct: 0,
        hint: 'The delivery is full, so something has to give. In each answer, who finds out what gives, and who decides it?',
        explanation:
          'The first shows two possible trades (scope or deadline) and hands the priority decision back to whoever asked. "I\'ll manage" hides the cost, the flat "no" offers no way out, and cutting tests decides alone that quality is the side that gives.',
      }),
    ],
  }),

  scenarioLesson({
    title: 'Just one more little thing by Friday',
    minutes: 7,
    practices: ['comm.negotiating-deadlines'],
    content: [
      h2('The situation'),
      p(
        'Tuesday. Your team is in the middle of a two-week cycle (the sprint) and your task is the new payment screen, due on **Friday**. You are right on pace, with no slack.',
      ),
      p('Julia, the product manager, pings you in the chat.'),
    ],
    scenario: scenario(
      node(
        'start',
        'Julia, product manager',
        "I need a small favor: a sales report by region, also by Friday. It's simple, just a little table. Can you squeeze it in?",
        go('"Sure, leave it with me."', 'accepted'),
        go('"Can\'t do it, Julia. The sprint is already closed."', 'flatNo'),
        go(
          '"Before I answer: what is the report for, and who will use it on Friday?"',
          'understand',
        ),
      ),
      node(
        'accepted',
        'Narrator',
        'Thursday, 7 pm. The "little table" needed data from three different places. The payment screen is 80% done and the report, 50%. The two won\'t both be finished by tomorrow.',
        end(
          'Deliver both as they are, skipping the tests on the payment screen',
          'Failure in production',
          'endBug',
          'bad',
        ),
        end(
          'Write to Julia now: "I was wrong to accept without assessing. Only one will be ready tomorrow. Which matters more?"',
          'Late warning, but honest',
          'endLate',
          'ok',
        ),
        end(
          'Finish the payment screen and tell her on Friday afternoon that the report was left for later',
          'Surprise on Friday',
          'endSurprise',
          'bad',
        ),
      ),
      node(
        'flatNo',
        'Julia, product manager',
        "Ouch. It's for the meeting with the board on Friday. Is there really no way?",
        end(
          '"Rules are rules: open a task and it goes into the next sprint."',
          'Sprint protected, door closed',
          'endWall',
          'ok',
        ),
        go(
          '"Tell me more about that meeting: what does the board need to see?"',
          'understand',
        ),
      ),
      node(
        'understand',
        'Julia, product manager',
        'On Friday the board decides whether we expand into a new region. They want to see how much each region sold last quarter.',
        go(
          '"Got it. The full report takes about 3 days, so it doesn\'t fit alongside the payment screen. But I see a few options."',
          'options',
        ),
        end(
          '"Oh, if it\'s for the board, I\'ll find a way to do both."',
          'A yes under pressure',
          'endHero',
          'bad',
        ),
        end(
          '"I understand how important it is. It still doesn\'t fit this week, I\'m sorry."',
          'A polite no, with no way out',
          'endPoliteNo',
          'ok',
        ),
      ),
      node(
        'options',
        'Julia, product manager',
        'Which options?',
        end(
          '"A: a spreadsheet with the numbers today, in 2h. B: full report on Wednesday. C: full on Friday, and payment slips. Which works?"',
          'Visible trade-off, her decision',
          'endOptions',
          'good',
        ),
        end(
          '"I\'ll make a spreadsheet with the numbers today and that\'s it, solved."',
          'Good idea, decided alone',
          'endDecide',
          'ok',
        ),
        end(
          '"I can get the report done by Friday if I skip the tests on the payment screen."',
          'Quality as currency',
          'endQuality',
          'bad',
        ),
      ),
      closing(
        'endBug',
        'Narrator',
        "On Monday, the payment screen fails with one card brand you didn't test. The report went out, but with numbers nobody checked, and those were the numbers the board saw. When you accepted without assessing, scope grew and the deadline stayed the same. The side of the triangle that gave was quality, in silence, and that shows up later, for more people and at a higher cost.",
      ),
      closing(
        'endLate',
        'Narrator',
        "Julia picks the payment screen and goes to Friday's meeting with numbers she threw together herself. You did the right thing by admitting it and handing the priority decision back to its owner. But on Thursday night there were only two options, both bad. The same conversation on Tuesday would have had many more ways out: the trade-off has to show up before the yes.",
      ),
      closing(
        'endSurprise',
        'Narrator',
        'Julia finds out at 3 pm on Friday, an hour before the meeting, that there is no report. You prioritized the right thing (the payment screen), but you chose alone and spoke up late: she planned her week on top of your "leave it with me". A yes given on Tuesday has to be undone as soon as you see it doesn\'t fit, not on delivery day.',
      ),
      closing(
        'endWall',
        'Narrator',
        'You protected the delivery, and that has value. But Julia still has her problem: she goes to Priya, who asks you to "see what can be done", and the negotiation happens anyway, now without you leading it. "No" may even be the right answer. On its own, without understanding the need and without offering an option, it only pushes the problem to another desk.',
      ),
      closing(
        'endHero',
        'Narrator',
        "You asked about the reason, which was great, and then let the importance of the meeting decide for you. It is the same unassessed yes, with more pressure on top. The board being important doesn't add hours before Friday. The more important the request, the more the person needs an answer they can trust.",
      ),
      closing(
        'endPoliteNo',
        'Narrator',
        'Julia thanks you for your honesty and leaves with nothing. You understood the need (numbers by region for a decision); you just didn\'t use what you found out: the board doesn\'t need a report inside the system, it needs numbers. Asking "what for?" exists precisely to find a smaller version that solves it.',
      ),
      closing(
        'endOptions',
        'Narrator',
        'Julia picks option A on the spot: "A spreadsheet works, that\'s what they want to see". You spend two hours, the payment screen ships on Friday, tested, and the full report goes into the next cycle, planned. It worked because you found the interest behind the request, showed the cost of each path and left the priority choice with the person who answers for it. Nobody heard a no.',
      ),
      closing(
        'endDecide',
        'Narrator',
        'The spreadsheet does the job, and it really was the best idea. The risk is in "that\'s it, solved": you chose for her. If the board expected a report they could browse, Julia would only find out on Friday. It would have cost ten seconds to present the spreadsheet as one option among others and confirm: "does that work?".',
      ),
      closing(
        'endQuality',
        'Narrator',
        'Julia, who is not technical, answers "great, go ahead". She has no way of judging what a payment screen without tests means, and you know that. Offering quality as a bargaining chip looks like transparency, but it passes a risk decision to someone who can\'t measure it. The honest options move scope or deadline.',
      ),
    ),
  }),

  reading({
    title: 'Talking to non-technical people',
    minutes: 6,
    teaches: ['comm.non-technical'],
    requires: ['comm.clear-writing'],
    content: [
      h2("What changed in the reader's life"),
      p(
        "A clinic's scheduling system stopped sending appointment reminders. The dev writes to the clinic manager:",
      ),
      quote(
        "Yesterday's deploy introduced a regression in the notifications job because of a queue timeout. We have already rolled back.",
      ),
      p(
        'To her, that is noise. What she wants to know: were my patients notified? Do I need to do anything? Again:',
      ),
      quote(
        'Yesterday, from 2 pm to 6 pm, the system did not send appointment reminders. About 60 patients with an appointment today did not get theirs.',
        'Sending is back to normal and those 60 reminders went out today at 7 am.',
        "If it helps, by 10 am I'll send the list of those patients so the front desk can confirm by phone. Tomorrow morning I'll confirm that the day's reminders went out.",
      ),
      h2('Four answers, in this order'),
      ol(
        '**What happened**, in terms of what the person can see: screen, customer, money, deadline.',
        '**What it means for you**: who was affected, how much, and whether they need to act.',
        '**What we are doing**: already fixed, in progress, or what the plan is.',
        '**When there is news**: the time of the next update, even if it is "still investigating".',
      ),
      h2('Jargon: translate it or cut it'),
      p(
        'Deploy, rollback, API: if the word doesn\'t change the reader\'s decision, cut it. If you need it, translate it in the same sentence: "we went back to the previous version of the system".',
      ),
      p(
        'Analogies help. An API is like the waiter who carries the order from the dining room to the kitchen: if the waiter changes how he writes things down without telling anyone, the orders arrive wrong.',
      ),
      warn(
        'Simplifying is not hiding. Saying "we had some instability" when 60 patients went without a reminder destroys trust on the day the person finds out the real size. Give the number, and also say what you don\'t know yet.',
      ),
      quiz({
        question:
          "A language school's website was down for two hours during enrollment. Which message to the director is best?",
        options: [
          '"The server hit its memory limit and the service restarted in a loop. We scaled up the instance."',
          '"We had a brief instability, now back to normal."',
          '"Today, from 9 am to 11 am, the website was down and nobody could enroll. It is back. We increased capacity to handle this week\'s traffic, and by 3 pm I\'ll send you how many people tried to get in during that time."',
          '"Technical problems happen. We are working to improve."',
        ],
        correct: 2,
        hint: 'Read it as the director, who does not work with servers. After each message, what would she still have to ask you?',
        explanation:
          'The third answers, in order, what happened in her world (enrollment), that it is back, what was done and when the next piece of information comes. The first is jargon with no impact, the second hides the size of the problem and the fourth says nothing.',
      }),
      quiz({
        kind: 'order',
        question:
          'Put the parts of a message about a problem, written for a non-technical person, in the recommended order.',
        options: [
          'What happened, in terms of what the person can see',
          'What it means for them: who was affected and whether they need to act',
          'What the team is doing',
          'When they will get the next update',
        ],
        hint: "Think of the questions in the reader's head as the news arrives. Which ones only make sense after another has been answered?",
        explanation:
          'The order follows the questions of the person receiving the news: first "what happened?" and "does it affect me?", then "are you handling it?" and finally "when will I know more?". Starting with the technical cause delays the answer that matters most to them.',
      }),
    ],
  }),

  aiPrompt({
    title: 'Explain the bug to the client',
    minutes: 9,
    practices: ['comm.non-technical', 'comm.clear-writing'],
    content: [
      h2('The situation'),
      p(
        'You work on the team that maintains the online store of Sandra, who owns a plant shop. She is not technical. What happened:',
      ),
      ul(
        'A bug in the update released yesterday made checkout charge **shipping twice**.',
        'It lasted about **3 hours** and hit roughly **40 orders**.',
        'The error **has already been fixed**.',
        'The affected customers will have the extra amount **refunded within 2 business days**.',
      ),
      p(
        "Sandra doesn't know any of this yet. It is up to you to tell her, before one of her customers does.",
      ),
    ],
    aiPrompt: {
      promptText:
        'Write the message to Sandra. She needs to finish reading knowing what happened, whether it is over, what happens to the affected customers and when.',
      graderNotes:
        'A good answer has 60 to 140 words and is written for a non-technical person: it states the impact in business terms (shipping charged twice, about 40 orders, for around 3 hours), says it has already been fixed, gives the refund and its timing (within 2 business days), takes responsibility or apologizes and, preferably, offers a next contact (the list of orders, confirmation of the refunds). It uses no untranslated jargon (deploy, endpoint, hotfix, rollback, regression) and does not play it down ("a brief instability").',
      passThreshold: 60,
      rubric: [
        rubric.minWords('Gives the necessary information (40+ words)', 40),
        rubric.maxWords('Is short enough to be read (up to 160 words)', 160),
        rubric.any(
          'Says what happened in business terms',
          ['twice', 'two times', 'double', 'duplicate', 'extra'],
          2,
        ),
        rubric.any('Says it has already been fixed', [
          'fixed',
          'resolved',
          'corrected',
          'solved',
          'back to normal',
          'no longer happen',
        ]),
        rubric.any(
          'Mentions the refund',
          ['refund', 'reimburs', 'money back', 'pay back', 'paid back'],
          2,
        ),
        rubric.any('Gives the timing', [
          'business days',
          'working days',
          '2 days',
          'two days',
        ]),
        rubric.any('Takes responsibility', [
          'sorry',
          'apolog',
          'our mistake',
          'our error',
          'our fault',
          'our side',
          'responsib',
        ]),
        rubric.llm(
          'Is clear to a non-technical reader and does not hide the size of the problem',
          'Assess whether a shop owner with no technical knowledge would understand the whole message: it starts with the impact (what her customers went through), gives the numbers (about 40 orders, 3 hours), uses no untranslated jargon (deploy, endpoint, hotfix, rollback, regression), does not play down what happened and makes the next step clear. Fail messages that are technical, vague or that hide the double charge.',
          ['order', 'shipping', 'refund', 'days', 'customer', 'twice'],
          3,
        ),
      ],
      samples: {
        good: "Hello, Sandra. Yesterday, after an update to the store, we had a failure on our side at checkout: for about 3 hours, shipping was charged twice on roughly 40 orders. I apologize for the trouble. The problem has already been fixed, and purchases made since then have the right amount. The affected customers will be refunded the extra shipping within 2 business days, without having to ask. Today, by 4 pm, I'll send you the list of those orders, in case you want to let the customers know. Tomorrow I'll confirm here once the refunds are complete.",
        weak: "Hi Sandra, there was a regression in yesterday's deploy that affected the checkout endpoint, but we already pushed a hotfix. Let me know if anything comes up.",
      },
    },
  }),

  quizLesson({
    title: 'Final review',
    minutes: 7,
    practices: [
      'comm.asking-for-help',
      'comm.async',
      'comm.receiving-feedback',
      'comm.active-listening',
      'comm.conflict',
      'comm.negotiating-deadlines',
      'comm.non-technical',
    ],
    content: [
      p(
        'Seven situations that mix the whole course. In each one, think about what the other person needs in order to act.',
      ),
      quiz({
        question:
          'The client says in a meeting: "Your system is too complicated". Before proposing any change, what is the best response?',
        options: [
          '"Let\'s redo the main menu, then."',
          '"At what point in your day does it get in the way the most? Tell me about the last time that happened."',
          '"It\'s just that it has a lot of features, you get used to it over time."',
          '"We can schedule a training session for your team."',
        ],
        correct: 1,
        hint: "Suppose the client's trouble is on a screen you never thought of. After which response would you find that out?",
        explanation:
          '"Complicated" can mean dozens of things. An open question about a concrete case reveals the real problem before anyone spends days on the wrong solution. Redoing the menu and scheduling training are solutions to a problem nobody has understood yet.',
      }),
      quiz({
        question:
          'On Monday you estimated a task at "3 to 5 days, assuming the partner grants access by Tuesday". On Wednesday the access still hasn\'t arrived. What should you do?',
        options: [
          'Say today that the assumption fell, how the estimate changes and what can be brought forward in the meantime',
          'Wait for the access to arrive; the estimate already made clear that it depended on it',
          'Keep the deadline and make up for it over the weekend',
          'Say so on Friday, when the delay is confirmed',
        ],
        correct: 0,
        hint: 'The estimate rested on a condition with a date. Has that date passed, and who is still planning with the old numbers?',
        explanation:
          'That is what the assumption is for: when it falls, the estimate changes the same day and whoever plans needs to know. Having flagged the dependency does not replace saying that it failed, and waiting until Friday takes two days of reaction time away from the team.',
      }),
      quiz({
        kind: 'match',
        question:
          'Match each situation with the technique that helps the most.',
        pairs: [
          [
            'You are asked for an extra report with the same deadline',
            'Show the trade-off and offer options',
          ],
          [
            'A teammate complains about something you did',
            'Paraphrase before explaining yourself',
          ],
          [
            'A non-technical client asks why the website went down',
            'Start with the impact on them, no jargon',
          ],
          [
            'You have been stuck on an error for 40 minutes',
            'Goal, full error, what you already tried',
          ],
        ],
        hint: "For each situation, picture the other person's next question or reaction. Which technique answers it before they have to say it?",
        explanation:
          "Each situation calls for a different tool: negotiating by making the cost visible, listening before answering, translating into the reader's world, and asking for help with the information that makes helping possible.",
      }),
      quiz({
        question:
          'Which sentence describes a fact, instead of assuming an intention?',
        options: [
          '"You left my PR sitting there on purpose."',
          '"You don\'t care about my work."',
          '"You want to slow me down."',
          '"My PR has been waiting for your review since Monday, and the delivery is tomorrow."',
        ],
        correct: 3,
        hint: "For each sentence, ask how you would prove it. Would you need to know what goes on in the other person's head?",
        explanation:
          "Only the last one describes something you can both verify (since when, which deadline). The others guess what is going on in the teammate's head, and he will answer by defending himself against the accusation instead of reviewing the PR.",
      }),
      quiz({
        kind: 'multiple',
        question:
          "A duplicate payment affected 12 customers of a gym. Which items should be in the message to the gym's owner?",
        options: [
          'How many customers were affected and what happened to them',
          'The name of the teammate who wrote the faulty code',
          'What has already been done and how the amount will be returned',
          'When she gets the next update',
          'A detailed explanation of the database failure',
        ],
        correct: [0, 2, 3],
        hint: 'For each item, ask whether the owner would use it to look after her customers or to decide something.',
        explanation:
          'She needs the impact, the action and the next contact to look after her customers. The technical detail changes no decision she will make, and pointing at a teammate in front of an outsider only exposes that person: the team is the one that answers.',
      }),
      quiz({
        question:
          'Your manager says: "Your delay warnings have been arriving at the last minute". You believe that in one of the cases you spoke up early. What is the best response?',
        options: [
          '"That\'s not true, on the payments task I spoke up two days ahead."',
          '"Sorry, I really am terrible with deadlines."',
          '"Thanks for telling me. In which deliveries did you feel that? I want to understand when I should have spoken up."',
          '"The deadlines are the ones that are always unrealistic."',
        ],
        correct: 2,
        hint: 'Test each reply: if she had three deliveries in mind and you only remember one, would you leave the conversation knowing what to change?',
        explanation:
          'Thanking and asking for examples shows where her perception and yours diverge; the payments case can come in later, calmly. Pushing back on the spot closes the conversation, sticking a label on yourself ("I\'m terrible") changes nothing, and blaming the deadlines hands the problem back.',
      }),
      quiz({
        question:
          'Two teammates have been arguing for days, in the team channel, about the date format in the system. The messages have started to turn sour. You are one of them. What is the best step?',
        options: [
          'Write one long, definitive message proving your point',
          'Invite your teammate to a ten-minute call, ask what worries them about the other option and record in the task whatever is decided',
          'Stop replying and do it your way',
          'Ask the team in the channel to vote on who is right',
        ],
        correct: 1,
        hint: 'Days of messages have not settled it, and the tone is getting worse. Does each step help understand the other side or only try to win?',
        explanation:
          'Text has already shown it won\'t settle this, and the tone signals it is turning into relationship conflict. A short conversation, looking for the interest behind the other person\'s position, usually unblocks it, and recording the decision keeps the subject from reopening. Voting on "who is right" turns the question into a public contest.',
      }),
    ],
  }),

  capstone({
    title: 'Final project: the hard week',
    minutes: 15,
    practices: [
      'comm.negotiating-deadlines',
      'comm.async',
      'comm.giving-feedback',
      'comm.clear-writing',
    ],
    content: [
      h2('Two messages in the same week'),
      p(
        'It is Wednesday and you have two difficult messages to write. They call for different skills; that is what this project assesses.',
      ),
      h2('1. The deadline'),
      p(
        'You promised the integration with the shipping carrier, which calculates shipping for orders, for **Friday**. On Tuesday, the carrier changed without notice how its API is accessed (the API is the channel through which the two systems talk), and what was ready stopped working. You have already adapted part of it; the price lookup and the tests still have to be redone.',
      ),
      ul(
        'Realistic estimate: **next Tuesday**, two business days after what was agreed.',
        'A reduced version could ship on Friday: shipping calculated only for major cities and a flat rate everywhere else.',
        'Your tech lead, Priya, still believes everything is on schedule.',
      ),
      h2('2. The review'),
      p(
        'On your PR from Monday, your teammate Viktor left comments that helped on one point (the error handling) and two others like these:',
      ),
      quote('This makes no sense at all.', 'Did you even test this?'),
      p(
        'You have already fixed what was valid. But those two comments put you on the defensive, and you want the next reviews to be different.',
      ),
      tip(
        'Reread each message as the person who will receive it. Can Priya decide something with only what is written? Does Viktor finish reading knowing what he did, what effect it had and what you are asking for?',
      ),
    ],
    aiPrompt: {
      promptText:
        'Write both messages, labeling each one. Message 1, to Priya, about the deadline. Message 2, to Viktor, in private, about the review comments.',
      graderNotes:
        'Expected answer: 120 to 300 words, with the two messages separated. Message 1 (Priya): starts with the main point (Friday won\'t happen), gives the cause in one sentence (the carrier changed how its API is accessed), the new estimate (Tuesday), at least one option (a reduced version on Friday or everything on Tuesday), asks for a decision and, preferably, sets the next update. It is neither long nor defensive. Message 2 (Viktor): acknowledges what helped, describes the concrete behavior (quotes or describes the comments), the impact on you, with no labels such as "rude" or "arrogant", and makes a clear request for the next reviews or asks for his view.',
      passThreshold: 60,
      rubric: [
        rubric.minWords('Develops both messages (90+ words)', 90),
        rubric.maxWords('Keeps the messages lean (up to 350 words)', 350),
        rubric.any('Message 1: gives the cause of the delay', [
          'api',
          'carrier',
          'authentic',
          'access',
        ]),
        rubric.any(
          'Message 1: gives the new estimate',
          [
            'tuesday',
            'two days',
            '2 days',
            'two business days',
            'new estimate',
            'new deadline',
            'new date',
          ],
          2,
        ),
        rubric.any(
          'Message 1: offers options or asks for a decision',
          [
            'option',
            'alternative',
            'reduced version',
            'major cities',
            'flat rate',
            'prefer',
            'which one',
            'which of',
          ],
          2,
        ),
        rubric.any('Message 2: describes the concrete behavior', [
          'comment',
          'makes no sense',
          'did you even test',
        ]),
        rubric.any('Message 2: makes a request or asks a question', [
          '?',
          'i would like',
          "i'd like",
          "i'd rather",
          'could you',
          'can you',
        ]),
        rubric.llm(
          'Message 1: speaks up early, with cause, estimate and a visible trade-off',
          'Assess the message to the tech lead: the main point comes first, the cause is stated in one sentence with no tone of excuse or blame, there is a new estimate, there is at least one option that moves scope or deadline (not quality), and the priority decision is handed back to her. Fail messages that are vague ("it will be a bit late"), defensive or without a new date.',
          ['estimate', 'carrier', 'authentic', 'prefer', 'cause', 'option'],
          3,
        ),
        rubric.llm(
          'Message 2: feedback about the behavior, respectful and with a clear request',
          'Assess the message to the teammate: it acknowledges what was useful in the review, describes the comments in an observable way, says the effect they had, uses no labels or sarcasm, and asks for something concrete for the next reviews or asks for his view. Fail accusations ("you were rude"), orders ("cut it out") and messages that pretend nothing happened.',
          ['thank', 'help', 'reason', 'private', 'explain', "i'd rather"],
          3,
        ),
      ],
      samples: {
        good: "Message 1 (to Priya): Priya, the shipping integration won't be ready on Friday; my new estimate is Tuesday. Cause: on Tuesday the carrier changed how their API handles authentication, without notice, and what was ready stopped working. I've already adapted the access; the price lookup and the tests still have to be redone. I see two options: A) I deliver everything on Tuesday; B) on Friday I deliver the calculation for major cities only, with a flat rate everywhere else, and complete it on Tuesday. Which do you prefer? I'll let you know tomorrow at 2 pm if the estimate changes.\n\nMessage 2 (to Viktor, in private): Viktor, thank you for reviewing my PR. The point about error handling helped and I've already fixed it. I wanted to raise something else: two comments, \"this makes no sense at all\" and \"did you even test this?\", put me on the defensive, and it took me a while to see the technical part. When you point to the lines and explain the reason, I fix things much faster. Could you write them that way next time? And if I'm getting something basic wrong, I'd rather you tell me straight, in private.",
        weak: "Priya, it's going to be a bit late, blame the API that changed. Viktor, you were rude in the comments on my PR, cut it out.",
      },
    },
  }),
);

export default course({
  slug: 'communication-for-devs',
  title: 'Communication and Teamwork for Devs',
  description:
    'Good code is not enough if nobody understands your message. Learn to write clearly, ask for help, report delays, give and receive feedback, review code without hurting anyone, settle conflicts and negotiate deadlines, practicing in scenarios from a software team and in writing graded by AI.',
  difficulty: 1,
  categories: ['people-skills'],
  audience:
    "Students, career changers and early-career devs who work (or will work) on remote or hybrid teams. You don't need to know how to program: it is enough to recognize terms such as bug, deploy and pull request, which are explained when they appear.",
  outcomes: [
    'Write messages that start with the main point and get answered the first time.',
    'Ask for help with the goal, the full error and what was already tried, without staying stuck for hours or interrupting for nothing.',
    'Keep a remote team informed: status, recorded decisions and delays reported early.',
    'Give feedback about behavior using situation, behavior and impact, and receive feedback without getting defensive.',
    'Write and answer code review comments in a specific and respectful way.',
    'Handle conflict, negotiate scope and deadline with options, and explain technical problems to non-technical clients.',
  ],
  modules: [clearCommunication, feedback, conflict, deadlinesAndClients],
});
