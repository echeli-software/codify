import {
  aiPrompt,
  capstone,
  closing,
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

// ─── Module 1 — The map of the field ───────────────────────────────────────

const mapOfTheField = module(
  'The map of the field',
  'Before studying anything: which areas exist, what is expected of someone starting out and how to build a study plan you can actually keep.',

  reading({
    title: 'The areas of tech',
    minutes: 6,
    teaches: ['career.areas'],
    content: [
      h2('"Working in tech" says almost nothing'),
      p(
        'Picture a food delivery app. Someone built the screen where you choose your meal. Someone else built the system that calculates the delivery fee and charges the card. Someone else makes sure nothing goes down on a Friday night. They all "work in tech", but their days look very different.',
      ),
      p('Compare two sentences from people who are starting out:'),
      quote('**Before:** "I want to work with programming."'),
      quote(
        '**After:** "I want to start with front-end: I like seeing the result on the screen and thinking about how people use the product."',
      ),
      p(
        'The second sentence already says what to study, which projects to build and which jobs to apply for. To get to it, you need to know the map.',
      ),
      h2('What each area does day to day'),
      table(
        ['Area', 'Day to day'],
        [
          '**Front-end**',
          'Builds what the person sees and touches: screens, buttons, forms.',
        ],
        [
          '**Back-end**',
          'Looks after the rules and the data behind the screen: sign-up, payment, database.',
        ],
        ['**Full stack**', 'Works on both ends, front-end and back-end.'],
        ['**Mobile**', 'Builds apps for phones.'],
        [
          '**Data**',
          'Collects, organizes and analyzes data to answer business questions.',
        ],
        [
          '**QA / testing**',
          'Looks for failures before the user does and automates tests.',
        ],
        [
          '**DevOps / infrastructure**',
          'Keeps the system running and automates the release of new versions.',
        ],
        ['**Security**', 'Finds and fixes holes before someone exploits them.'],
      ),
      p(
        'Around the code there are neighboring roles: **product** decides which problem to solve and in what order; **design** (UX/UI) defines how the solution works and looks to the user. You will work with these people every day, whatever your area.',
      ),
      h2('Choosing is not forever'),
      p(
        'The borders vary from company to company, and many people change areas over their career. Logic, reading code and teamwork count in all of them. Choose a starting point by what you like doing and by the jobs within your reach, not by the promise that an area "pays more".',
      ),
      tip(
        'Torn between two areas? Build one small weekend project in each. In which one did you lose track of time?',
      ),
      quiz({
        kind: 'match',
        question: 'Match each activity to the area that usually handles it.',
        pairs: [
          [
            'Adjusting the sign-up form so it works well on a phone',
            'Front-end',
          ],
          [
            'Creating the rule that calculates the delivery fee of an order',
            'Back-end',
          ],
          [
            'Writing automated tests that simulate a purchase from start to finish',
            'QA / testing',
          ],
          [
            'Automating the release of a new version of the system',
            'DevOps / infrastructure',
          ],
        ],
        distractors: ['Design'],
        hint: "For each activity, imagine it was done badly. Who would notice first: the team shipping the system, the shop's accounts or the person using the screen?",
        explanation:
          'Front-end looks after what the user sees; back-end, the rules and the data; QA looks for failures before the user does; DevOps keeps the system running and automates releases.',
      }),
      quiz({
        question:
          'Bruna likes spreadsheets and finding patterns in numbers, but she heard that "front-end has more jobs". What is her best next step?',
        options: [
          'Study front-end, because the number of jobs is the only criterion that matters',
          'Study every area at the same time so no door closes',
          'Build one small data project and one front-end project, look at the jobs within her reach and then choose a starting point',
          'Wait until she is absolutely sure before starting, since the choice is final',
        ],
        correct: 2,
        hint: 'What does Bruna know about each area from her own experience? Think about which step would teach her the most at the lowest cost.',
        explanation:
          "Taste and market both go into the decision, and a small test shows more than someone else's opinion. The choice is a starting point: it is not final, and studying everything at once only slows you down.",
      }),
    ],
  }),

  reading({
    title: 'Intern, junior, mid-level, senior',
    minutes: 5,
    teaches: ['career.levels'],
    requires: ['career.areas'],
    content: [
      h2('What changes from one level to the next'),
      p(
        'It is common to think a level is time served: two years, mid-level; five years, senior. Time helps, but what really changes is the **size of the problem** the person solves and **how much help** they need to do it.',
      ),
      p('Look at the same request reaching different people:'),
      quote(
        '**To a junior:** "The Save button needs to stay disabled while the form is being sent. The code is in this file."',
      ),
      quote(
        '**To a senior:** "Customers are abandoning the sign-up halfway through. Find out why and propose what to do."',
      ),
      p(
        'The first task is small and well defined. The second is open: the person has to find out what the problem is before solving it.',
      ),
      table(
        ['Level', 'Typical scope', 'Autonomy'],
        [
          'Intern',
          'Learning tasks',
          'Close supervision; the focus is learning',
        ],
        [
          'Junior',
          'Small, well-defined tasks',
          'Needs frequent guidance and review',
        ],
        [
          'Mid-level',
          'Whole features',
          'Solves most things alone and knows when to ask for help',
        ],
        [
          'Senior',
          'Open problems that involve several teams',
          'Sets the direction and helps others grow',
        ],
      ),
      info(
        'The names and the borders vary from company to company. Use the table as a reference, not as a rule.',
      ),
      h2('What is expected of a junior'),
      ul(
        '**Learning fast**: what you did not know on Monday, you have tried by Wednesday.',
        '**Asking well**: showing what you already tried before asking for the answer.',
        "**Delivering small tasks with quality**: tested, reviewed by you, in the team's style.",
      ),
      h2('What is not expected'),
      p(
        'Nobody expects a junior to know everything, design the whole system, never make mistakes or solve everything alone. Reading a junior job ad and thinking "I need to master all of this first" is a common mistake: the company is hiring someone to learn there.',
      ),
      quiz({
        question: 'What is the main difference between a junior and a senior?',
        options: [
          'The size and openness of the problems they solve and the autonomy they work with',
          'The number of programming languages they know',
          'Time at the company, counted in years',
          'How fast they type code',
        ],
        correct: 0,
        hint: 'Picture two people hired on the same day, ten years ago, who use the same tools. What could still put them at different levels?',
        explanation:
          'Level is scope and autonomy. Time and technologies help you get there, but someone with many years doing only small, guided tasks is still working as a junior.',
      }),
      quiz({
        kind: 'multiple',
        question:
          'In your first week as a junior, which attitudes are within what the team expects?',
        options: [
          'Delivering a small fix, tested before asking for review',
          'Proposing to rewrite the whole system in another technology',
          'Asking a question while saying what you already tried',
          'Hiding that you did not understand part of the code so you do not look weak',
        ],
        correct: [0, 2],
        hint: 'For each attitude, ask: is it the right size for someone who has just arrived, and does it let the team see where you are?',
        explanation:
          'A junior is expected to deliver small things with quality and ask good questions. Rewriting the system is a decision of a much larger scope, and hiding doubts only delays the learning the team wants to see.',
      }),
    ],
  }),

  reading({
    title: 'Build your study plan',
    minutes: 6,
    teaches: ['career.study-plan'],
    requires: ['career.levels'],
    content: [
      h2('Two plans for the same week'),
      quote('**Before:** "This week I will study JavaScript."'),
      quote(
        '**After:** "By Sunday: finish the arrays module and publish a to-do list that adds, checks off and removes items."',
      ),
      p(
        'On Sunday, the first plan cannot tell you whether you kept it. The second can: either the list is published or it is not. A **checkable goal** is one anybody could verify.',
      ),
      h2('Use job ads as a compass'),
      p(
        'To decide what to study, open ten internship or junior ads in the area you chose and write down what each one asks for. What shows up in seven or more is your core. What shows up in one or two is a "nice to have": it can wait.',
      ),
      p(
        'That way, what decides your plan is the market within your reach, not the list of "technologies of the moment".',
      ),
      h2('Fundamentals before frameworks'),
      p(
        'A framework is a tool built on top of a language. People who skip the base memorize recipes and get stuck at the first unfamiliar error. For the web, for example, the usual order is programming logic, HTML, CSS and JavaScript, and only then a framework. Besides, tools go out of fashion; the base keeps its value.',
      ),
      h2('Get out of tutorial hell'),
      p(
        '"Tutorial hell" is when you watch one course after another, understand everything while watching and cannot start anything alone in front of a blank file. Following someone who is programming feels like progress, but the other person made the decisions.',
      ),
      p(
        'The way out: after each tutorial, close the video and build a **project of your own**, with no script. It can be similar, but with a change that forces you to decide: another theme, one more feature.',
      ),
      h2('A routine you can sustain'),
      p(
        'One hour a day, five days a week, for months, gets you further than ten hours on a Saturday followed by three weeks without opening the computer. Build the plan for your real life, with work, family and tiredness, not for the ideal week.',
      ),
      warn(
        'Be suspicious of any promised deadline for a first job. The time depends on the hours you have, your starting point and the market. What is in your hands is consistency.',
      ),
      quiz({
        question: 'Which of these is a checkable weekly goal?',
        options: [
          'Improve my programming logic',
          'Study a lot of CSS',
          'Watch lessons whenever I have some time',
          'Publish a profile page with HTML and CSS and solve five loop exercises',
        ],
        correct: 3,
        hint: 'Imagine it is Sunday night. For which goal could you answer done or not done, with no room for debate?',
        explanation:
          'Only the last one lets you check at the end of the week whether it was done: the page is live and the five exercises are solved, or not. "Improve" and "study a lot" have no finish line.',
      }),
      quiz({
        question:
          'Leandro finished four video courses on JavaScript, but freezes when he tries to create something from scratch. What should help most?',
        options: [
          'Taking a fifth, more advanced course',
          'Building a small project with no script, looking things up only when he gets stuck',
          'Switching languages, because JavaScript is not for him',
          'Starting to study a framework to be more productive',
        ],
        correct: 1,
        hint: 'Compare what Leandro has practiced in the four courses with the moment when he freezes. Which skill has he not trained yet?',
        explanation:
          'The problem is not a lack of content: it is a lack of practice making decisions alone. Another course or another tool repeats the cycle; a project of his own, even a small one, breaks it.',
      }),
    ],
  }),

  quizLesson({
    title: 'Review: the map',
    minutes: 5,
    practices: ['career.areas', 'career.levels', 'career.study-plan'],
    content: [
      p(
        'Five situations about areas, levels and the study plan. In each one, think about what you would do before looking at the options.',
      ),
      quiz({
        kind: 'match',
        question: 'Match each activity to the matching area or role.',
        pairs: [
          [
            "Analyzing the year's sales to find out which products do not sell",
            'Data',
          ],
          ['Publishing the app to the Android and iOS stores', 'Mobile'],
          [
            "Checking whether another user's account can be opened by changing a number in the address",
            'Security',
          ],
          ['Deciding which feature the team will build first', 'Product'],
        ],
        distractors: ['Front-end'],
        hint: 'For each activity, ask what the person hands over at the end: a decision, a list of risks, an app or a report. Which area lives from that?',
        explanation:
          'Data answers business questions with numbers; mobile builds phone apps; security looks for holes; product decides which problem to solve and in what order.',
      }),
      quiz({
        question:
          'A junior job ad lists eight technologies. You know four well, have seen two briefly and have never used the other two. What does that list mean for your plan?',
        options: [
          'That you should only think about this area again once you master all eight',
          'That job ads are useless as a reference, because they always ask for too much',
          'That you need to study the two unknown ones in depth before anything else',
          'That your core is on track; compare with other ads to see which of the missing ones keep showing up',
        ],
        correct: 3,
        hint: 'How much can a single ad tell you? Think about the difference between what is essential in an area and what one company would like to have.',
        explanation:
          'One ad alone mixes the essential with the desirable. What repeats across several ads is the core; what shows up in just one can wait. And a junior is expected to be able to learn, not to master everything.',
      }),
      quiz({
        question:
          'Camila has one free hour a day on weekdays. Which plan is most likely to last three months?',
        options: [
          'Ten hours in a row every Saturday, to make up for the week',
          'One hour a day from Monday to Friday, with a small goal to check on Sunday',
          'Studying only when she feels motivated, to get more out of it',
          'Sleeping less during the week to study three hours a night',
        ],
        correct: 1,
        hint: 'Compare each plan with the time Camila really has and with a tiring week. Which one would still be standing in week ten?',
        explanation:
          'The plan that fits real life is the one that survives. Short, frequent blocks keep the content fresh, and the Sunday goal shows whether the week worked. Depending on motivation or on lost sleep usually ends in idle weeks.',
      }),
      quiz({
        kind: 'order',
        question:
          'Put a coherent study path in order for someone who wants to start in front-end.',
        options: [
          'HTML and CSS',
          'JavaScript that changes the page',
          'A front-end framework',
          'A complete app built with that framework',
        ],
        hint: 'For each stage, ask which of the others it relies on. For example, can you change a page through code before you know how a page is built?',
        explanation:
          'Each stage rests on the previous one: the framework is built on JavaScript, which manipulates the HTML and CSS, and the app puts it all to use. Programming logic runs through the whole path, so it can start before or alongside HTML. Reversing the order leads to memorizing recipes without understanding.',
      }),
      quiz({
        question:
          'On a team, whoever receives the request "the reports are slow; find the cause and propose a solution" is being treated as what level?',
        options: [
          'Intern, because it is an investigation task',
          'Junior, because it involves only one part of the system',
          'Mid-level or senior, because the problem is open and requires setting the direction',
          'Any level, because level depends only on time at the company',
        ],
        correct: 2,
        hint: 'What does the request already define, and what does it leave for the person to find out? The level follows from that.',
        explanation:
          'Nobody said where the problem is or what the solution is: the person has to investigate, decide and propose. That degree of openness and autonomy is what marks the higher levels.',
      }),
    ],
  }),
);

// ─── Module 2 — Your showcase ──────────────────────────────────────────────

const yourShowcase = module(
  'Your showcase',
  'How to show what you know to people who have never seen you work: portfolio, README, résumé, online profile and networking.',

  reading({
    title: 'Portfolio: a few projects, done well',
    minutes: 5,
    teaches: ['career.portfolio'],
    requires: ['career.study-plan'],
    content: [
      h2('Two portfolios'),
      quote(
        '**Before:** twelve repositories called "lesson-03", "test2" and "streaming-clone", identical to the tutorials, with no description, half of them not working.',
      ),
      quote(
        "**After:** three projects. One of them is a booking page built for an aunt's hair salon, which is live and used every week.",
      ),
      p(
        "Whoever evaluates a beginner's portfolio wants to answer one question: **can this person take something from start to finish?** The second portfolio says yes. The first only shows that you watched lessons.",
      ),
      h2('Solve a real problem'),
      p(
        'It does not have to be a big problem. It can be the schedule of the Thursday soccer game, the tab list of the corner bakery, the study list of a friend preparing for an exam. A real problem brings what no tutorial does: a user who complains, asks for changes and uses it in a way you did not predict.',
      ),
      h2('Finished and live is worth more'),
      p(
        'A "complete" social network that never left your computer loses to a published tip calculator with a link to open. A half-done project forces the evaluator to imagine the rest, and they have no time for that. Cut the scope until it fits, finish and publish.',
      ),
      h2('Show your decisions'),
      p(
        'Identical tutorial clones exist by the thousands, and evaluators recognize the code. If you started from a tutorial, change something relevant and say what you changed. What sets your project apart are your choices: why you stored the data that way, what you left out, what you would do differently today.',
      ),
      h2('Public, tidy code'),
      ul(
        'A public repository, with a name that says what the project is.',
        'Folders and files organized, with no test leftovers.',
        'No password or access key in the code.',
        'Two or three projects pinned at the top of your profile.',
      ),
      tip(
        'Not sure whether to include a project? Ask: "could I explain every part of it in an interview?" If the answer is no, it is not ready for the showcase yet.',
      ),
      quiz({
        question:
          "Which of these projects strengthens a beginner's portfolio most?",
        options: [
          'A clone of a famous site, identical to the tutorial, line by line',
          "A simple inventory tracker used by an acquaintance's shop, published and with the decisions explained",
          'An ambitious system with ten planned features and two working',
          'Fifteen course exercises in separate repositories',
        ],
        correct: 1,
        hint: 'An evaluator wants to know whether you finish things and which choices were yours. Put those two questions to each project.',
        explanation:
          'It proves what the evaluator is looking for: you finished, published and made decisions for a real user. The clone only shows you followed steps; the ambitious one is half done; course exercises are not projects.',
      }),
      quiz({
        question:
          'You start applying in two weeks, and your main project has six planned features, with two ready. What do you do?',
        options: [
          'Postpone the applications until all six are ready',
          'Publish it as it is, with the buttons of the missing features on display',
          'Start a new, simpler project from scratch',
          'Reduce the scope: polish the two that are ready, maybe finish one more, publish and list the rest as next steps',
        ],
        correct: 3,
        hint: 'Picture a recruiter clicking through the project two weeks from now. What would they find in each case, and what impression would it leave?',
        explanation:
          'A small, finished project is worth more than a big, broken one. Cutting the scope leaves what exists truly working, and the "next steps" show you know where the project is going.',
      }),
    ],
  }),

  reading({
    title: "README: the project's front door",
    minutes: 5,
    teaches: ['career.readme'],
    requires: ['career.portfolio'],
    content: [
      h2('The first file anyone reads'),
      p(
        'The README is the text shown on the home page of the repository. For someone evaluating candidates, it is usually the only part of the project that gets read, and in a few seconds. If those seconds do not explain what the project does, the code is never opened.',
      ),
      quote('**Before:** "final-project. Made with React. To run: npm start."'),
      quote(
        '**After:** "**Salon Booking** is a site where clients book a time without having to call. It shows the free slots of the week, confirms the booking and notifies the salon owner. Open the published version at the link below."',
      ),
      p(
        'The first only works for someone who already knows the project, that is, you. The second works for a recruiter who does not program and for a developer who wants to know whether the code is worth a look.',
      ),
      h2('What cannot be missing'),
      ol(
        '**What it is**, in one or two sentences, with no jargon.',
        '**Who it is for** and what problem it solves.',
        '**An image or a demo link**: seeing the project work convinces more than any description.',
        '**Main features**, in a short list.',
        '**Technologies** used.',
        '**How to open or run it**: the published link or the commands, step by step.',
        '**Decisions and next steps**: what you chose, why, and what is still missing.',
      ),
      h2('Order matters'),
      p(
        'Put at the top what is useful to everyone: what it is, who it is for and the demo. Installation details and technical decisions come later, for those who decided to keep reading.',
      ),
      p(
        'Be specific. "A complete, modern management system" says nothing. "Records expenses by category and shows the total for the month" does.',
      ),
      tip(
        'Test your README on someone who does not program. Give them thirty seconds and ask: "what does this project do?" If they cannot answer, rewrite the beginning.',
      ),
      quiz({
        question:
          'Which README opening works best for someone with thirty seconds?',
        options: [
          '"Project developed during my programming studies."',
          '"To install, clone the repository and run the commands below."',
          '"Study Board: organize your subjects in cards and see how many hours you studied this week. Demo at the link below."',
          '"A modern, robust and scalable application made with the best technologies."',
        ],
        correct: 2,
        hint: 'After reading only that opening, could the person explain the project to someone else? Would the same sentence fit any other project?',
        explanation:
          'It says what the project is, what a person can do with it and where to see it working. The others talk about where the project came from, jump straight to installation or use adjectives that fit any project.',
      }),
      quiz({
        kind: 'multiple',
        question:
          'What should appear right at the start of a portfolio README?',
        options: [
          'What the project does, in one or two sentences',
          'Who it was made for',
          'The complete list of every file in the repository',
          'An image or a link to see it working',
        ],
        correct: [0, 1, 3],
        hint: 'Picture a visitor who has never heard of the project. For each item, ask whether it answers one of their first questions.',
        explanation:
          'The top answers the questions of any reader: what it is, who it is for and how to see it. The file structure interests few people and already shows in the repository itself.',
      }),
    ],
  }),

  aiPrompt({
    title: 'Write the opening of your README',
    minutes: 8,
    practices: ['career.readme'],
    content: [
      h2('The project'),
      p(
        'You finished a project and are going to put it in your portfolio. These are your notes about it:',
      ),
      ul(
        '**Name:** Expense Tracker.',
        '**What it does:** a web app to record expenses by category (groceries, transport, leisure...) and see the total for the month.',
        '**Made with:** HTML, CSS and JavaScript.',
        '**Data:** saved in the browser itself; no account needed.',
        '**Status:** published online; you only need to open the link.',
      ),
      p(
        'Write the **opening section** of the README: what the project is, who it is for, the main features, the technologies and how to open or run it.',
      ),
      tip(
        'Write for someone who has never seen the project and will read for thirty seconds. You do not need to invent a real link: write "project link" where it would go.',
      ),
    ],
    aiPrompt: {
      promptText:
        'Write the opening section of the README of the "Expense Tracker" project: what it is, who it is for, main features, technologies used and how to open or run it. Use between 50 and 250 words.',
      graderNotes:
        'The project is a web app to record expenses by category and see the total for the month, made with HTML, CSS and JavaScript, with data saved in the browser and published online. A good answer opens by saying what the project does in plain language, says who it is for, lists 2 to 4 concrete features, names the technologies and explains how to open it (link) or run it (open the file in the browser). It should be specific, with no empty adjectives such as "modern" or "complete", and have between 50 and 250 words. The link can be a placeholder such as "project link".',
      passThreshold: 60,
      rubric: [
        rubric.minWords('Has enough content (50 words or more)', 50),
        rubric.maxWords(
          'Is an opening, not the whole manual (up to 250 words)',
          250,
        ),
        rubric.any('Names the technologies used', [
          'html',
          'css',
          'javascript',
        ]),
        rubric.any('Explains how to open or run it', [
          'open',
          'run',
          'visit',
          'link',
          'http',
          'clone',
          'index.html',
          'install',
        ]),
        rubric.any('Says who the project is for', [
          'for anyone',
          'for people',
          'who want',
          'who need',
          'users',
          'ideal for',
          'made for',
          'built for',
          'you ',
          'your ',
        ]),
        rubric.llm(
          'Clarity and specificity',
          'Does the opening make clear, to someone who has never seen the project, what it does and what the concrete features are (recording expenses, splitting by category, seeing the total for the month, data saved in the browser)? Penalize empty adjectives ("modern", "complete", "robust") and texts that only give the name and the technologies.',
          ['categor', 'total', 'record', 'browser', 'saved', 'publish'],
          2,
        ),
      ],
      samples: {
        good: 'Expense Tracker\n\nExpense Tracker is a simple web app for anyone who wants to know where their money is going without keeping a spreadsheet. You record each expense, choose a category and follow the total for the month.\n\nFeatures:\n- Record an expense with a description, an amount and a category (groceries, transport, leisure)\n- See the total for the month and the total by category\n- The data is saved in the browser itself: no account needed\n\nTechnologies: HTML, CSS and JavaScript, with no external libraries.\n\nHow to open it: the project is published, so you only need to open the project link in the browser. To run it on your machine, download the files and open index.html.',
        weak: 'Expense Tracker. Project made in HTML, CSS and JavaScript during my studies. It is a modern and complete system.',
      },
    },
  }),

  reading({
    title: 'A résumé for someone starting out',
    minutes: 6,
    teaches: ['career.resume'],
    requires: ['career.portfolio'],
    content: [
      h2('One line, two versions'),
      quote('**Before:** "Responsible for the stock of a pharmacy."'),
      quote(
        '**After:** "Reorganized the stock control of a pharmacy with 3,000 items, reducing the times a product was missing at the counter."',
      ),
      p(
        'The first line describes a job title. The second shows a person who sees a problem, acts and gets a result. The formula is **action verb + what you did + result**, preferably with a number. If you do not have the exact number, use an honest estimate ("about").',
      ),
      h2('No tech experience? You have projects'),
      p(
        'Create a **Projects** section and treat each one as experience: name, link, what it does, technologies and what you decided. For someone starting out, it usually comes before work experience.',
      ),
      h2('Your previous experience counts'),
      p(
        'People coming from another field have what many beginners lack: they have already dealt with customers, deadlines, bosses and the unexpected. The work is translating that into **transferable skills**. Customer service shows communication and calm under pressure; logistics shows process organization; teaching shows the ability to explain. Do not hide that history: rewrite the items to highlight what is useful to a technology team.',
      ),
      h2('The format'),
      ul(
        '**One page.** Whoever screens résumés reads many a day; the second page is almost never read.',
        '**A short summary at the top**, in two or three lines: who you are, what you can do and what you are looking for.',
        '**Contact and links**: email, city, LinkedIn and GitHub. A photo, ID numbers, marital status and a full address are unnecessary.',
        '**PDF**, with a file name that identifies you, such as `first-last-resume.pdf`.',
      ),
      h2("Adapt it to the ad's words"),
      p(
        'If the ad asks for "JavaScript" and "automated tests" and you have those skills, use exactly those words. Screening, done by people or by systems, looks for the terms of the ad.',
      ),
      warn(
        'Adapting is choosing what to highlight, never inventing. Everything on the résumé can become an interview question.',
      ),
      quiz({
        question:
          'Which item best describes the experience of someone who worked in a restaurant and is moving into tech?',
        options: [
          '"Waiter at a restaurant for 3 years."',
          '"Responsible for several activities at the restaurant."',
          '"Dedicated, proactive professional who loves challenges."',
          '"Created an online booking form that replaced the notebook and ended double bookings on weekends."',
        ],
        correct: 3,
        hint: 'Look for evidence in each item. Could anyone else with the same job copy the sentence without changing a word?',
        explanation:
          'It has an action verb, what was done and the result, and it also shows someone who solves a problem with a tool. The others only give the job title, are vague or list adjectives anyone can write.',
      }),
      quiz({
        question:
          'Your résumé has two pages: old jobs in detail, three projects and a list of twenty courses. The job is junior front-end. What do you cut first?',
        options: [
          'The detail of the jobs unrelated to the role and the courses that add nothing, keeping the projects',
          'The projects, because they are not work experience',
          'The summary at the top, because it takes up space',
          'Nothing: shrink the font until it fits on one page',
        ],
        correct: 0,
        hint: 'Read each part as the person hiring for this job. Which lines help prove you can do the work, and which would they not miss?',
        explanation:
          'For a beginner, the projects are the strongest proof and they stay. Old jobs shrink to one or two lines with what is transferable, and a long list of courses weighs less than one finished project. A tiny font only makes it harder to read.',
      }),
    ],
  }),

  aiPrompt({
    title: 'Turn a task into a result',
    minutes: 7,
    practices: ['career.resume'],
    content: [
      h2('The weak line'),
      p(
        'Marina is moving into tech. On her résumé, two years of work became one line:',
      ),
      quote('"I worked in customer service at a store."'),
      p('Talking to her, you find out the facts:'),
      ul(
        'She stayed **2 years** at the store.',
        'She served about **40 customers a day**.',
        'She created a **spreadsheet** that cut the time needed to find orders.',
        'She **trained 2 new employees**.',
      ),
      p(
        'Rewrite that line as **2 or 3 résumé bullet points** for someone looking for a first job in tech.',
      ),
      tip(
        'Use only the facts above. A résumé bullet is short: one line, two at most.',
      ),
    ],
    aiPrompt: {
      promptText:
        'Rewrite "I worked in customer service at a store" as 2 or 3 résumé bullet points for someone moving into tech, using the facts in the briefing. Maximum of 70 words.',
      graderNotes:
        'Facts available: 2 years at the store, about 40 customers served a day, created a spreadsheet that cut the time needed to find orders, trained 2 new employees. A good answer has 2 or 3 short bullets, each starting with an action verb in the past tense (served, created, trained), includes at least one number and one result, and highlights what is relevant to a technology team: organizing a process, building a tool (the spreadsheet) and the ability to teach. It must not invent facts or numbers that are not in the briefing, or go over 70 words.',
      passThreshold: 60,
      rubric: [
        rubric.minWords('Develops at least two bullets (15 words or more)', 15),
        rubric.maxWords('Is concise (up to 70 words)', 70),
        rubric.any('Uses action verbs', [
          'served',
          'created',
          'trained',
          'organized',
          'developed',
          'reduced',
          'implemented',
          'coached',
          'built',
          'designed',
          'taught',
          'onboarded',
        ]),
        rubric.any('Includes a number from the briefing', [
          '40',
          '2 new',
          'two new',
          '2 employees',
          'two employees',
          '2 colleagues',
          'two colleagues',
          '2 people',
          'two people',
        ]),
        rubric.any('Shows a result', [
          'reduc',
          'cut',
          'speed',
          'sped',
          'faster',
          'less time',
          'shorten',
          'saving',
          'saved',
        ]),
        rubric.llm(
          'Relevance to a tech job',
          'Do the bullets highlight what is transferable to a technology team (improving a process with a tool, organization, training colleagues) rather than only describing the job? Penalize invented facts or numbers that are not in the briefing and generic adjectives ("proactive", "dedicated").',
          ['spreadsheet', 'train', 'order', 'time', 'process', 'organiz'],
          2,
        ),
      ],
      samples: {
        good: "- Served about 40 customers a day for 2 years, solving questions and problems with orders.\n- Created a tracking spreadsheet that cut the time needed to find orders at the counter.\n- Trained 2 new employees in the store's service processes.",
        weak: 'I worked in customer service at a store for 2 years, always with great dedication, proactivity and willingness to learn new things.',
      },
    },
  }),

  reading({
    title: 'Online profile and networking',
    minutes: 6,
    teaches: ['career.online-profile', 'career.networking'],
    requires: ['career.resume'],
    content: [
      h2('Your profile works while you sleep'),
      p(
        'Recruiters search for candidates by keywords, and the first thing that shows in the search is the **headline** of your LinkedIn profile.',
      ),
      quote('**Before:** "Student | Looking for an opportunity"'),
      quote(
        '**After:** "Junior front-end developer | HTML, CSS and JavaScript | Looking for a first job"',
      ),
      p(
        'The second headline says what you do and what you are looking for, with the words someone would type in the search. Complete it with:',
      ),
      ul(
        '**About**: three or four sentences in the first person. Where you come from, what you build today, what you are looking for.',
        '**Projects**: the same ones from your résumé, with links.',
        '**GitHub**: a photo, a short bio and your best repositories pinned at the top.',
      ),
      h2('Networking is taking part'),
      p(
        'Many jobs are filled by referral, and nobody refers someone they do not know. Networking is being part of a community until people know who you are and what you do. That is very different from asking strangers for favors.',
      ),
      p(
        'Where: online communities of your technology, events and meetups in your city, study groups. How: **contribute before you ask**. Answer the question of someone one step behind you, share what you learned in your project, help organize a meetup.',
      ),
      h2('How to approach someone'),
      quote(
        '**Before:** "Hi, how are you? I saw you work in tech. Any openings there? Here is my résumé."',
      ),
      quote(
        '**After:** "Hi, Renata! I saw your talk on accessibility at Thursday\'s meetup and applied the contrast tip to my project. May I ask you a quick question about how you started in front-end?"',
      ),
      p(
        'The second message is **short**, **specific** (it shows why you chose that person) and asks for something small that takes two minutes to answer. It does not ask for a job. When there is a relationship, the referral comes as a consequence.',
      ),
      info(
        'Not everyone replies, and it is not personal: people are busy. Say thank you when they do and tell them later what you did with the tip.',
      ),
      quiz({
        question:
          'Which profile headline helps a recruiter find and understand you most?',
        options: [
          '"Passionate about technology and innovation"',
          '"Student"',
          '"Junior data analyst | SQL, Python and spreadsheets | Open to opportunities"',
          '"Changing careers | Looking for a new position"',
        ],
        correct: 2,
        hint: 'Recruiters find profiles by typing words into a search. Which words would they type, and what would they learn about you from each headline?',
        explanation:
          'It has the area, the level and the tools, which are the words used in the search, and it also says what you are looking for. The others do not say what you can do.',
      }),
      quiz({
        question:
          'You want to get closer to a developer you admire who does not know you. Which first message is most likely to get a reply?',
        options: [
          'Your résumé attached and a request for a referral to their company',
          'A short message mentioning something of theirs that helped you and a specific question',
          '"Hi, how are you?", to wait for a reply before saying what you want',
          'A long text telling your whole story and asking for weekly mentoring',
        ],
        correct: 1,
        hint: 'Put yourself in their place: how much work is it to answer, and how would you know the message was written for you?',
        explanation:
          'Being specific shows the message was not copied to a hundred people, and a small question is easy to answer. Asking someone who does not know you for a referral or mentoring takes a trust that does not exist yet, and a lone "hi" forces the person to guess.',
      }),
    ],
  }),

  quizLesson({
    title: 'Review: showcase',
    minutes: 6,
    practices: [
      'career.portfolio',
      'career.readme',
      'career.resume',
      'career.online-profile',
      'career.networking',
    ],
    content: [
      p(
        'Six comparisons. In each one, put yourself in the place of the evaluator: what does this person need to find out in a few seconds?',
      ),
      quiz({
        question:
          'Two candidates have studied for the same time. Ana has 14 repositories of course exercises. Davi has 2 published projects, each with a README and a link. Who shows better that they can deliver?',
        options: [
          'Davi, because finished, accessible projects prove he takes something from start to finish',
          'Ana, because quantity shows dedication',
          'Ana, because course exercises follow good practices',
          'Both equally, because what counts is the time spent studying',
        ],
        correct: 0,
        hint: 'The question is about delivering, not about studying. What does each set of repositories prove about that?',
        explanation:
          'Evaluators want evidence of delivery. Two finished projects, explained and live, answer that; a long list of guided exercises only shows the lessons were watched.',
      }),
      quiz({
        question:
          'The README of a project starts with "Installation: clone the repository, install the dependencies and run the server". What is missing before that?',
        options: [
          'The license of the project',
          'The list of all the files',
          'The story of how you learned to program',
          'What the project is, who it is for and where to see it working',
        ],
        correct: 3,
        hint: 'Imagine someone who opens the repository by chance. What would they need to find out before deciding whether to install anything?',
        explanation:
          'Nobody installs something without knowing what it is. The top of the README first answers "what is this and why should I care"; installation is for those who already decided to continue.',
      }),
      quiz({
        question: 'Which résumé item is the strongest?',
        options: [
          '"Administrative assistant at an accounting office."',
          '"Automated the office\'s monthly report with formulas, taking it from a day of work to about an hour."',
          '"Excellent communication, proactivity and teamwork."',
          '"Did several reports and other administrative activities."',
        ],
        correct: 1,
        hint: 'After each item, ask: and what difference did it make? See which sentence already has the reply.',
        explanation:
          'An action verb, what was done and a result with a number. It also shows someone who automates repetitive work, which interests any technology team.',
      }),
      quiz({
        kind: 'multiple',
        question: 'What can leave a first-job résumé with no loss?',
        options: [
          'Photo and marital status',
          'The GitHub link',
          'ID numbers and full address',
          'The projects section',
        ],
        correct: [0, 2],
        hint: 'For each item, ask whether it helps someone evaluate your work or only says who you are on paper.',
        explanation:
          'A photo, marital status, ID numbers and a full address do not help evaluate your work and take up space. The GitHub link and the projects are precisely your proof.',
      }),
      quiz({
        question:
          'You joined an online Python community a month ago. Which attitude builds the most relationships?',
        options: [
          'Posting your résumé in the general channel every Monday',
          'Only reading, so you never write anything wrong',
          'Answering the questions of people who are starting and sharing what you learned in your project',
          'Sending a private message to every member asking for a referral',
        ],
        correct: 2,
        hint: 'Think of someone you remember from a group. What had that person done there before needing anything from the others?',
        explanation:
          'People remember those who help. Contributing makes you known for what you can do; asking without having taken part, or never showing up, does not create the relationship referrals grow from.',
      }),
      quiz({
        question:
          'A recruiter opens your GitHub and sees, at the top, the repositories "test", "lesson1" and "new-project-2". What fixes the problem?',
        options: [
          'Making the profile private until you have more projects',
          'Creating more repositories so the old ones move down the list',
          'Deleting the account and creating another',
          'Pinning your two or three best projects, with clear names and descriptions',
        ],
        correct: 3,
        hint: 'The problem is the first impression. After each option, what would the recruiter see when opening the profile again?',
        explanation:
          'Pinned repositories are the showcase of the profile: you choose what the person sees first. Hiding the profile removes the evidence, and more repositories with no criteria only add noise.',
      }),
    ],
  }),
);

// ─── Module 3 — The hiring process ─────────────────────────────────────────

const hiringProcess = module(
  'The hiring process',
  'From application to offer: how processes usually work, how to prepare for behavioral and technical interviews and how to evaluate and negotiate an offer.',

  reading({
    title: 'How a hiring process works',
    minutes: 6,
    teaches: ['career.hiring-process'],
    requires: ['career.resume'],
    content: [
      h2('The most common stages'),
      ol(
        '**Screening**: someone, or a system, compares your résumé with the job.',
        '**Conversation with HR**: your path, your interest, expectations and availability.',
        '**Technical test or challenge**: an online test or a small project to do at home.',
        '**Technical interview**: you solve a problem or explain what you did in the challenge.',
        '**Interview with the manager**: how you work and whether you fit the team.',
        '**Offer**.',
      ),
      info(
        'This varies a lot. Some companies have two stages and others six; some give no test, others start with it. In the first conversation, ask: "what are the next stages and the timelines?"',
      ),
      h2('Apply without meeting 100% of the requirements'),
      p(
        'The list of requirements describes an ideal candidate, who rarely exists. If you meet the core of the job, that is, most of the main items, apply. Deciding who is fit is the company\'s job. When you give up before sending, the answer is already "no".',
      ),
      h2('Get organized with a spreadsheet'),
      quote(
        '**Before:** "I sent my résumé to a bunch of places and nobody replied."',
      ),
      quote(
        '**After:** a spreadsheet with company, job, link, date sent, current stage, contact and next step.',
      ),
      p(
        'With the spreadsheet you know when to follow up, a call does not catch you off guard and you see patterns. If twenty applications led to no conversation, the problem is probably the résumé. If you reach the technical interviews and do not get past them, that is where you need to practice.',
      ),
      h2('Rejection is part of it'),
      p(
        'Most applications end in "no" or in silence, even for experienced people. The "no" is almost always about that job at that moment: someone had more experience, the budget changed, the position was closed.',
      ),
      p('When the rejection comes after an interview, ask for feedback:'),
      quote(
        '"Thank you for letting me know and for your time. If possible, I would like to know where I can improve for future opportunities."',
      ),
      p(
        'They do not always reply. When they do, you get information no course gives you, and you leave the door open for another opening.',
      ),
      quiz({
        question:
          'A junior job asks for six items. You are good at four, including the main ones, and have never used two, marked as "nice to have". What do you do?',
        options: [
          "Do not apply, so you do not waste the company's time",
          'Apply saying you are good at all six',
          'Apply highlighting the four you are good at, without hiding what you are still learning',
          'Wait a few months until you learn the two that are missing',
        ],
        correct: 2,
        hint: 'Notice which items you already meet and how the other two are marked. Then imagine each choice reaching the technical interview.',
        explanation:
          "You meet the core, and the list describes an ideal. Evaluating is the company's role. Lying about the other two shows in the technical interview, and waiting only guarantees this position will have been filled.",
      }),
      quiz({
        question:
          'After 25 applications recorded in his spreadsheet, Otto has not received a single invitation to talk. What do the data suggest reviewing first?',
        options: [
          'The résumé and the choice of jobs, since he is not getting past screening',
          'His preparation for the technical interview',
          'His answer about salary expectations',
          'Nothing: just keep sending the same résumé',
        ],
        correct: 0,
        hint: 'Find the exact point where the process stops. Up to that moment, what had the companies seen of Otto?',
        explanation:
          'The funnel shows where he stops: at screening, before talking to anyone. At that stage only the résumé and the fit with the job were evaluated. Interview and negotiation come later and have not been tested yet.',
      }),
    ],
  }),

  reading({
    title: 'Behavioral interviews and the STAR method',
    minutes: 6,
    teaches: ['career.behavioral-interview'],
    requires: ['career.hiring-process'],
    content: [
      h2('"Tell me about a time when..."'),
      p(
        'In a behavioral interview, the company wants to know how you act: under pressure, in a team, when facing a mistake. That is why the questions ask for stories. Look at two answers to "tell me about a hard problem you solved":',
      ),
      quote(
        '**Before:** "I am very persistent. When a problem shows up, I do not give up until I solve it."',
      ),
      quote(
        '**After:** "In my booking project, the times showed up one hour early for some users. I had to fix it before the salon started using it, on Monday. I reproduced the bug by changing the time zone of my computer, read the documentation on dates and started storing the times in a single format. The bookings matched again, and I added a test for that case."',
      ),
      p(
        'The first is an opinion about yourself. The second is evidence. It follows the **STAR** method:',
      ),
      ul(
        '**S**ituation: the context, in one sentence.',
        '**T**ask: what was yours to solve.',
        '**A**ction: what **you** did, step by step. It is the longest part.',
        '**R**esult: what changed and what you learned.',
      ),
      h2('Prepare four or five stories'),
      p(
        'You cannot improvise good stories on the spot. Prepare them beforehand: a hard problem, a mistake of yours and what you did next, a group project, something you learned fast, an idea of yours that worked. They can come from your studies, from projects or from previous jobs, and each one fits several questions.',
      ),
      h2('"Tell me about yourself"'),
      p(
        'Do not recite your résumé. In one or two minutes: where you come from, what you do today (studies and projects) and why this job. Past, present and future.',
      ),
      h2('You ask questions too'),
      p(
        'Bring two or three questions: "what does the day-to-day look like for someone in this role?", "how does the team support people who are starting?", "what sets apart those who do well in the first months?". They show interest and help you decide whether you want to work there.',
      ),
      warn(
        'Do not make up stories. If you never lived the situation, say so and tell the closest one you have, or explain how you would act. A made-up story falls apart at the second follow-up question.',
      ),
      quiz({
        kind: 'order',
        question: 'Put the parts of a STAR answer in order.',
        options: [
          'Situation: the context in which it happened',
          'Task: what was yours to do',
          'Action: what you did',
          'Result: what changed and what you learned',
        ],
        hint: 'Think of someone who knows nothing about the story. What do they need to hear so that each part makes sense when it arrives?',
        explanation:
          'The context and your responsibility prepare the listener; the action shows how you work; the result closes the story and proves the action made a difference.',
      }),
      quiz({
        question:
          'They ask: "Tell me about a time when you made a mistake." Which answer works best?',
        options: [
          '"Honestly, I cannot remember any important mistake."',
          '"My biggest flaw is being too much of a perfectionist."',
          '"In a college group project, a classmate did not do his part and the project was late."',
          '"I published my project without testing it on a phone and the menu was unusable. A friend told me, I fixed it the same day and now I test on three screen sizes before publishing."',
        ],
        correct: 3,
        hint: 'The question looks at how you deal with your own failures. In each answer, check whose mistake it is and what changed afterwards.',
        explanation:
          'It owns a real mistake, shows the action taken and the habit that stayed: that is what the question wants to find out. Denying mistakes, dressing a quality up as a flaw or blaming a classmate shows little willingness to learn from what goes wrong.',
      }),
    ],
  }),

  aiPrompt({
    title: 'Answer with STAR',
    minutes: 8,
    practices: ['career.behavioral-interview'],
    content: [
      h2('The question'),
      p('You are in an interview and the person across from you asks:'),
      quote(
        '"Tell me about a time when you had to learn something new quickly."',
      ),
      p(
        'Write your answer in the **STAR** format. The story can come from your studies, a personal project or a previous job, in any field.',
      ),
      ul(
        '**Situation and task**: one or two sentences. Where you were and what you had to learn, and by when.',
        '**Action**: what you did to learn it, in the first person.',
        '**Result**: what you achieved and what you take from the experience.',
      ),
      tip(
        'Spoken, a good answer lasts one to two minutes. Written, that is between 60 and 220 words.',
      ),
    ],
    aiPrompt: {
      promptText:
        'Answer in STAR format the question: "Tell me about a time when you had to learn something new quickly." Use a real story of yours (studies, project or previous job), in the first person, with 60 to 220 words.',
      graderNotes:
        'The answer must tell ONE specific story, not describe qualities in general. It must contain: the context (where and when, what had to be learned and the deadline or pressure involved), the actions the person took to learn (in the first person: I studied, I practiced, I asked, I built), and a concrete result with something learned. The story can be from any field; it does not have to be about technology. Expected size: 60 to 220 words, the equivalent of one or two minutes of speech.',
      passThreshold: 60,
      rubric: [
        rubric.minWords('Develops the story (60 words or more)', 60),
        rubric.maxWords('Fits in two minutes of speech (up to 220 words)', 220),
        rubric.any('Sets the situation', [
          'when ',
          'at the time',
          'during',
          'at my',
          'in my',
          'last year',
          'was working',
          'was studying',
          'i was',
          'needed to',
          'had to',
        ]),
        rubric.any('Describes their own actions in the first person', [
          'i studied',
          'i searched',
          'i practiced',
          'i built',
          'i split',
          'i watched',
          'i made',
          'i created',
          'i asked',
          'i organized',
          'i set aside',
          'i tested',
          'i wrote down',
          'i read',
          'i started',
          'i followed',
          'i looked',
        ]),
        rubric.any('Closes with a result or a lesson', [
          'result',
          'managed',
          'delivered',
          'learned',
          'in the end',
          'it worked',
          'since then',
          'today',
          'now i',
        ]),
        rubric.llm(
          'STAR structure and specificity',
          'Does the answer tell a single concrete story following situation, task, action and result? Are there verifiable details (what had to be learned, the deadline, what the person did at each step, what they achieved in the end)? Penalize generic answers that only claim qualities ("I learn fast", "I am dedicated") with no specific episode, and answers in which the actions belong to the group ("we did") and not to the person.',
          [
            'deadline',
            'week',
            'day',
            'result',
            'learned',
            'managed',
            'deliver',
            'first',
          ],
          2,
        ),
      ],
      samples: {
        good: "At my previous job, in a stationery store, the owner decided to start selling online and asked me to take care of listing the products. I had never used an online store platform and we had two weeks until back-to-school season, which was the deadline that mattered. First I set aside one hour a day to follow the official documentation and listed five test products. Then I wrote down the questions I still had and asked the platform's support. Finally, I built a template spreadsheet to list the other products in bulk. In the end, I delivered the store with about 200 products three days before the deadline. What I learned is that, with little time, practicing on a small case on the first day is worth more than trying to read everything before starting.",
        weak: 'I learn very fast. Whenever something new shows up I dedicate myself a lot and go after it, because I am a hardworking, focused person who likes challenges.',
      },
    },
  }),

  reading({
    title: 'Technical interviews: think out loud',
    minutes: 6,
    teaches: ['career.technical-interview'],
    requires: ['career.hiring-process'],
    content: [
      h2('What is being evaluated'),
      p(
        'The task: "write a function that counts how many times each word appears in a text". Two candidates:',
      ),
      quote(
        '**Before:** reads it, stays silent for four minutes, types, deletes, types again. At the end says "I think that is it".',
      ),
      quote(
        '**After:** "Let me check I understood: I receive a text and return each word with its count. Do uppercase and lowercase count as the same word? And punctuation, do I ignore it?"',
      ),
      p(
        'Even if both reach the same code, the interviewer can only evaluate the second. In a technical interview the reasoning weighs as much as the answer, because working with you will mean following that reasoning every day.',
      ),
      h2('A script for any problem'),
      ol(
        '**Understand before coding.** Repeat the problem in your own words and ask about the odd cases: empty input, repeated values, size of the data.',
        '**Create an example.** "For `"hi, hi bye"`, the answer would be hi: 2 and bye: 1. Right?"',
        '**Start with the simple solution.** Say what it is and write it. A simple solution that works is worth more than an elegant one that is half done; afterwards you comment on how you would improve it.',
        '**Narrate what you are doing.** "I will go through the words and keep the count in an object."',
        '**Test with cases.** Run your example line by line, out loud, and then an edge case.',
      ),
      h2('When you get stuck'),
      p(
        'Getting stuck is normal and interviewers have seen it many times. Say where you are: "I know how to split the words, but I am unsure how to store the counts. I will think out loud." If they offer a hint, take it: knowing how to use a hint is also a skill being evaluated.',
      ),
      p(
        'If the question is about something you have never seen, answer "I do not know, but this is how I would investigate" and describe where you would start. Pretending to know usually ends badly at the next question.',
      ),
      h2('Take-home challenges'),
      ul(
        'Read the whole brief and ask your questions early in the deadline.',
        'Do what was asked first; extras only go in if there is time left.',
        'Include a README with how to run it, your decisions and what you would do with more time.',
        'Keep a commit history that tells how the work evolved, instead of one giant submission.',
        'Deliver on time. If something was left out, say what and why.',
      ),
      quiz({
        question:
          'You have just read the task of a problem in a live interview. What is the best first move?',
        options: [
          'Start typing immediately to show speed',
          'Repeat the problem in your own words and ask about the cases the task does not cover',
          'Think in silence until you have the ideal solution',
          'Say you have never seen this problem and ask for another one',
        ],
        correct: 1,
        hint: 'At this point, what could make you lose the most time later? Remember that the interviewer is also evaluating how you reason.',
        explanation:
          'Confirming your understanding avoids solving the wrong problem and already shows how you work. Typing without understanding causes rework, and silence hides precisely the reasoning being evaluated.',
      }),
      quiz({
        question:
          'In the take-home challenge, you finished what was asked but could not do the optional part. The deadline is today. What do you do?',
        options: [
          'Deliver on time, with a README saying what was left out and how you would do it',
          'Do not deliver, because an incomplete challenge eliminates you',
          'Deliver two days later, with everything done, without telling anyone',
          'Deliver without comment, hoping they do not notice',
        ],
        correct: 0,
        hint: 'What was required is done. If a coworker were in this situation with a task of yours, what would you like them to do?',
        explanation:
          'The required part is done, and the README turns what is missing into a show of clarity and planning. Being late without warning or hiding the gap gives the impression you would do the same at work.',
      }),
    ],
  }),

  scenarioLesson({
    title: 'My mind went blank in the interview',
    minutes: 7,
    practices: ['career.technical-interview'],
    content: [
      h2('The situation'),
      p(
        'You are in the technical interview for a junior job, on a video call, sharing your screen. Paula, the interviewer, has been friendly so far. Then she pastes the task into the editor, you read it, and no idea comes.',
      ),
      p(
        'There are 25 minutes left. Your choices from now on define what Paula will be able to evaluate.',
      ),
    ],
    scenario: scenario(
      node(
        'start',
        'Paula, interviewer',
        '"The problem is this: given a list of numbers, write a function that returns the second largest value. Use whatever language you prefer. Take your time."',
        go(
          'Say what you understood and ask: "Can the list have repeated numbers? And what if it has fewer than two values?"',
          'clarify',
        ),
        go('Start typing a loop right away, so you do not look idle', 'typing'),
        end(
          'Stay silent, thinking, until you have the complete solution in your head',
          'Long silence',
          'endSilence',
          'bad',
        ),
      ),
      node(
        'clarify',
        'Paula, interviewer',
        '"Good questions. Repeated numbers count as one: in [9, 9, 4], the second largest is 4. And you can assume there are at least two different values." You understood the problem, but you still do not see an elegant solution.',
        go(
          'Propose the simple path: "I can sort from largest to smallest and take the first value different from the largest."',
          'simple',
        ),
        go(
          'Remark that "there must be a more efficient way" and try to remember it in silence',
          'stuck',
        ),
        end(
          'Say "oh, this one is easy, I have done it" and quickly write code from memory',
          'Bluff exposed',
          'endBluff',
          'bad',
        ),
      ),
      node(
        'typing',
        'Paula, interviewer',
        'After a few minutes there is a loop, two variables and an `if` that even you no longer know the purpose of. Paula interrupts: "Can you tell me what you are trying to do?"',
        go(
          'Stop and admit: "I started without really understanding. Can I step back and confirm what the problem asks?"',
          'clarify',
        ),
        end(
          'Answer "hold on, it is about to work" and keep changing the code',
          'Code with no direction',
          'endNoDirection',
          'bad',
        ),
      ),
      node(
        'stuck',
        'Paula, interviewer',
        'Two minutes without a word. Paula says: "I can see you are thinking. A hint: it does not have to be the optimal solution on the first try."',
        go(
          'Take the hint: "That makes sense. Then I will start by sorting the list and taking the first value different from the largest."',
          'simple',
        ),
        end(
          'Thank her, but keep looking for the efficient version in silence',
          'Hint wasted',
          'endHint',
          'bad',
        ),
      ),
      node(
        'simple',
        'Paula, interviewer',
        '"Sure, let us go that way." You write the solution narrating each line: sort, keep the largest, go through until you find a different value. It looks right. Six minutes are left.',
        end(
          'Test out loud with [9, 9, 4] and with [1, 2], and then comment on how you would avoid the sorting',
          'Reasoning on display',
          'endGood',
          'good',
        ),
        end(
          'Say "done, I finished" and wait for what Paula will say',
          'Forgot to test',
          'endNoTest',
          'ok',
        ),
        end(
          'Delete everything and try the more efficient version in the minutes that are left',
          'Traded sure for unsure',
          'endDeleted',
          'bad',
        ),
      ),
      closing(
        'endGood',
        'Narrator',
        'When testing with [9, 9, 4], you noticed you had to skip the repeated values and confirmed the code already did that. Paula wrote down: "understands the problem before coding, communicates well, tests their own code, knows where to improve". You did not present the most efficient solution, and that was not needed: she saw how you think from start to finish, which is what a junior interview looks for.',
      ),
      closing(
        'endNoTest',
        'Narrator',
        'The solution was right, and Paula liked the questions at the start. But she was the one who had to ask "what if the list is [9, 9, 4]?", and only then did you go and check. Delivering without testing leaves others the work of finding your mistakes. Next time, run a common example and an edge case before saying "I finished".',
      ),
      closing(
        'endDeleted',
        'Narrator',
        'Time ran out with half an idea on the screen and no function that ran. Paula had seen a correct solution and, in the end, there was nothing left to evaluate. A simple working solution is a result; the improvement can be explained in words. Keep what works and talk about the next step, without deleting what is already right.',
      ),
      closing(
        'endSilence',
        'Narrator',
        'Six minutes went by without a word. Paula did not know whether you were close to the answer or lost, and she had no way to help. When you started writing, time was already short. In silence, your reasoning is invisible, and it is what is being evaluated. Saying "I understood this, I am unsure about that" would already have been a start.',
      ),
      closing(
        'endBluff',
        'Narrator',
        'The code from memory returned the largest value instead of the second. When Paula asked "why this line?", you could not explain. The coding mistake was easy to fix. What weighed was the mix of overconfidence with code you could not justify. Someone who says "I have never solved this one, I will think out loud" comes out better than someone who fakes mastery.',
      ),
      closing(
        'endNoDirection',
        'Narrator',
        'You kept adjusting conditions until time ran out, unable to say what the plan was. Paula\'s question was an invitation to organize your ideas out loud, and you turned it down. When someone asks "what are you trying to do?", stopping and restating the problem is almost always the shortest path.',
      ),
      closing(
        'endHint',
        'Narrator',
        'Time ended with no code on the screen. Paula had said in so many words that a simple solution was enough. Refusing a hint does not show autonomy: it shows difficulty changing course when new information arrives, and that is missed in teamwork.',
      ),
    ),
  }),

  reading({
    title: 'Offer and negotiation',
    minutes: 6,
    teaches: ['career.negotiation'],
    requires: ['career.hiring-process'],
    content: [
      h2('"What are your salary expectations?"'),
      quote(
        '**Before:** "Oh, I do not know... whatever you usually pay is fine."',
      ),
      quote(
        '**After:** "From what I researched for similar junior jobs in my region, I am looking for something between X and Y. But I would like to understand the full package before settling on a number."',
      ),
      p(
        'The second answer rests on data and leaves room to talk. To reach your range, check **public sources**: salary surveys published by consultancies and communities, sites where professionals report salaries, ads that publish the pay and conversations with people in the field. Consider level, region and work model. Bring a range whose floor is already an amount you would accept.',
      ),
      h2('Look at the whole package'),
      p('The salary is one part of the offer. Compare as well:'),
      ul(
        '**Benefits**: health plan, meal allowance, home office allowance, support for studies.',
        '**Work model**: on-site, hybrid or remote. Commuting costs time and money.',
        '**Type of contract**: employee, independent contractor, internship or another.',
        '**Learning**: will there be someone to guide you? In a first job this weighs a lot.',
      ),
      h2('Employee or contractor: compare what each includes'),
      p(
        "Two equal monthly amounts do not mean the same thing under different contracts. As an **employee**, the job usually comes with paid leave, contributions toward retirement and the company's benefits, and there are rules for ending the contract. As an **independent contractor**, you provide a service on your own account: you handle your own taxes and paperwork, and time off and benefits only exist if they are in the contract. Stability is usually lower.",
      ),
      warn(
        'Before comparing a contractor offer with an employee one, write down everything each includes over a year. The rules and the taxes change from country to country and from case to case: for the details, talk to an accountant.',
      ),
      h2('When the offer arrives'),
      ol(
        '**Say thank you and ask for time**: "I am glad to get the offer. May I get back to you by Thursday?"',
        '**Ask for it in writing**: salary, benefits, type of contract, work model and start date.',
        '**If you negotiate, use politeness and data**: "I am very interested. From what I researched, the range for the role is a little higher. Is there room to get to X?"',
        '**Know when to accept**: if the package covers what you need and the job teaches you, accepting is a great decision. You are not obliged to negotiate.',
      ),
      p(
        'A serious offer is rarely withdrawn because you asked a polite question. Ultimatums and bluffs about other offers, on the other hand, tend to cost a lot.',
      ),
      quiz({
        question:
          'You get two offers with the same monthly amount: one as an employee and one as an independent contractor. What do you do before deciding?',
        options: [
          'Choose the contractor one, because you always keep more money at the end of the month',
          'Choose the employee one, because contracting never pays off',
          'It makes no difference: if the amount is the same, the offers are equivalent',
          'List what each includes (paid leave, benefits, taxes you handle yourself, stability), do the math for the year and take your questions to an accountant',
        ],
        correct: 3,
        hint: 'The monthly amount is equal, but is it everything? Think about what happens in each case when you rest, get sick or pay taxes.',
        explanation:
          'The same monthly number hides different packages: under one contract some items come with the job; under the other, what is not in the contract comes out of your pocket. Only the full calculation, with the rules of your case, shows which is better for you.',
      }),
      quiz({
        question:
          'The recruiter calls and says: "We want you on the team! This is the offer. Can we close now?" You liked it, but you have not seen the benefits yet. What is the best reply?',
        options: [
          '"Deal!", before they change their minds',
          '"I only accept if you raise it by 30%."',
          '"I am very happy! Could you send me the full offer in writing? I will get back to you by the day after tomorrow."',
          'Say you have a better offer, even without one, to put pressure on them',
        ],
        correct: 2,
        hint: 'You liked it, but there is something you have not seen. Which reply deals with that and keeps the good mood of the call?',
        explanation:
          'Showing enthusiasm, asking for the details in writing and agreeing on a short deadline is normal and expected. Accepting without seeing the package can bring surprises; an ultimatum or a bluff breaks trust before you even start.',
      }),
    ],
  }),

  scenarioLesson({
    title: 'What are your salary expectations?',
    minutes: 7,
    practices: ['career.negotiation'],
    content: [
      h2('The situation'),
      p(
        'You are in the conversation with HR for a junior developer job. Before the call, you researched in public sources how much similar jobs pay in your region and reached a range, with a floor you would accept.',
      ),
      p(
        'The conversation with Rui, the recruiter, is going well. Then comes the question you were dreading.',
      ),
    ],
    scenario: scenario(
      node(
        'start',
        'Rui, recruiter',
        '"I really liked your profile. To align expectations: what are your salary expectations?"',
        go(
          'Give the researched range: "For similar junior jobs in the region, I am looking for between X and Y, depending on the package."',
          'range',
        ),
        go(
          'Say an amount well below your research, to avoid the risk of being cut',
          'low',
        ),
        go(
          'Answer: "I would rather not talk about amounts. The company is the one that has to say how much it pays."',
          'refuse',
        ),
      ),
      node(
        'range',
        'Rui, recruiter',
        'A week and two interviews later, Rui calls: "We have an offer! The salary came out a little below the floor you mentioned, but the benefits package is good. Can we close?"',
        go(
          'Say thank you, ask for the full offer in writing and agree to reply in two days',
          'evaluate',
        ),
        end(
          'Accept on the spot, afraid of losing the job if you take too long',
          'Accepted without evaluating',
          'endOnTheSpot',
          'ok',
        ),
        end(
          'Answer: "Either you reach the floor I gave you, or I am out."',
          'Ultimatum',
          'endUltimatum',
          'bad',
        ),
      ),
      node(
        'evaluate',
        'Narrator',
        'The offer arrives by email: an employee contract, a salary a little below your floor, a health plan, a meal allowance and remote work. You do the math: with no commuting costs, the package comes close to what you were looking for. Rui is waiting for your reply.',
        end(
          'Restate your interest, mention your research and ask whether there is room to reach the floor or to agree on a review in six months',
          'Negotiated with data',
          'endGood',
          'good',
        ),
        end(
          'Accept the offer as it came, since the math shows the package works for you',
          'Informed acceptance',
          'endAccept',
          'good',
        ),
        end(
          'Do not reply by the agreed date, hoping they improve the offer on their own',
          'Costly silence',
          'endVanished',
          'bad',
        ),
      ),
      node(
        'low',
        'Rui, recruiter',
        '"Perfect, that fits our budget with room to spare." Days later, the offer arrives at exactly the amount you said. Only then do you research and find out that similar jobs usually pay more.',
        end(
          'Accept without comment: after all, it was the number you gave yourself',
          'Low anchor',
          'endAnchor',
          'bad',
        ),
        end(
          'Say frankly that you researched better afterwards and ask whether there is room to review the amount',
          'Late correction',
          'endCorrection',
          'ok',
        ),
      ),
      node(
        'refuse',
        'Rui, recruiter',
        'Rui hesitates for a moment. "I understand, but I need some reference to move forward with the process. We have an approved range for the job."',
        end(
          'Change your tone: "Sorry for being curt. What is the planned range? Then I can tell you whether it is within what I researched."',
          'Turned the question around',
          'endTurned',
          'ok',
        ),
        end(
          'Hold your position: "Then tell me the range. I am not going to say any number."',
          'Process stalled',
          'endStalled',
          'bad',
        ),
      ),
      closing(
        'endGood',
        'Narrator',
        'Rui replied the next day: the starting salary could not change, but the company put in writing a review at the end of six months. You accepted. It worked because you showed interest, presented data instead of demands and offered two possible ways out. A "yes" does not always come, but a polite, well-founded question rarely brings down a serious offer.',
      ),
      closing(
        'endAccept',
        'Narrator',
        'You accepted knowing what you were accepting: you compared the whole package, not only the salary, and concluded it covered what you needed. Negotiating is an option, and nobody is obliged to use it. The difference from a "yes" given on the spot is the path: you asked for the offer in writing, did the math and decided with information.',
      ),
      closing(
        'endOnTheSpot',
        'Narrator',
        'The job is yours, and it may even be a good job. But you only found out about the benefits, the type of contract and the work model after saying "yes", and you never learned whether there was room to adjust anything. Asking for a day or two and for the offer in writing is normal practice, which rarely costs anyone the job.',
      ),
      closing(
        'endUltimatum',
        'Narrator',
        'Rui said he would check and came back two days later: the company went with someone else. The difference was small and there might have been room to talk, but an ultimatum leaves the other side no way out and shows how you would react to a disagreement inside the team. The same request, made as a question, would have kept the conversation open.',
      ),
      closing(
        'endVanished',
        'Narrator',
        'The deadline you proposed yourself went by. Rui wrote once, got no reply and called the runner-up. To the company, silence means lack of interest or disorganization. If you need more time or want to negotiate, say so: someone who asks for time and then disappears loses the credibility they had built.',
      ),
      closing(
        'endAnchor',
        'Narrator',
        'You started working for less than the company itself was willing to pay. The first number said in a negotiation becomes the reference for everything that comes after, and future raises usually start from it. That is why the research comes before the conversation: guessing low does not raise your chances and reduces what you get.',
      ),
      closing(
        'endCorrection',
        'Narrator',
        'Rui was courteous and got a small adjustment, well below what your research indicated. Since the first number had been yours, it was hard to move far from it. Being frank was better than accepting in silence, but the time to research was before the first conversation. Raising a number you gave yourself is much harder than starting from the right range.',
      ),
      closing(
        'endTurned',
        'Narrator',
        'Rui gave the range for the job, and it was within what you had researched; the process went on. Asking for the company\'s range is legitimate, and many share it. The problem was the tone of the first answer, which almost ended the conversation. You could have reached the same place by saying: "I have a range in mind. Could you tell me what is planned for the job?"',
      ),
      closing(
        'endStalled',
        'Narrator',
        'Rui thanked you, ended the call and the process stopped there. You had a researched range and did not use it. The person in HR needs a reference to move you forward; treating them as an opponent, in a conversation that was about alignment, turned a routine question into a deadlock.',
      ),
    ),
  }),

  quizLesson({
    title: 'Review: hiring process',
    minutes: 6,
    practices: [
      'career.hiring-process',
      'career.behavioral-interview',
      'career.technical-interview',
      'career.negotiation',
    ],
    content: [
      p(
        'Six situations, from application to offer. Some have more than one right answer: read each question carefully.',
      ),
      quiz({
        kind: 'order',
        question:
          'Put the stages of a typical hiring process in order (remembering that the sequence varies between companies).',
        options: [
          'Résumé screening',
          'Conversation with HR',
          'Technical test or challenge',
          'Technical interview',
          'Interview with the manager',
          'Offer',
        ],
        hint: 'Companies spend little on many candidates and a lot on few. For each stage, ask how many people reach it and whose time it takes.',
        explanation:
          'The funnel goes from what is cheapest for the company (reading résumés) to what is most expensive (the time of whoever leads the team). Knowing which stage you are in helps you prepare for the next.',
      }),
      quiz({
        kind: 'order',
        question:
          'Order the pieces of this answer so it follows the STAR method.',
        options: [
          '"Last semester, my group was going to present a site at a college fair."',
          '"I was in charge of the sign-up form, which had to work on phones."',
          '"I tested on three devices, fixed the keyboard that covered the button and asked two classmates to try signing up."',
          '"At the fair, 80 people signed up by phone with no errors, and today I test on a real device before any delivery."',
        ],
        hint: 'Label each piece with a letter of STAR. Being in charge of something is not the same as having already done it.',
        explanation:
          'Situation (the fair), task (the form was yours), action (what you did, step by step) and result (the number and the habit that stayed). In that order, the listener understands the context before judging what you did.',
      }),
      quiz({
        question:
          'In the technical interview they ask: "How would you paginate this list?" You have never implemented pagination. What is the best answer?',
        options: [
          '"I have never implemented it, but I would start by understanding how many items come at a time and look in the documentation for how to request only part of the data."',
          '"I have done it several times, it is easy", hoping they do not ask for details',
          '"I do not know."',
          'Change the subject and talk about a technology you are good at',
        ],
        correct: 0,
        hint: 'The interviewer wants to see how you think. Which answer would still hold up if the next question asked for details?',
        explanation:
          'It is honest about the limit and shows how you would attack the unknown, which is what a junior does every day. Bluffing collapses at the next question; a bare "I do not know" ends the conversation without showing any reasoning.',
      }),
      quiz({
        question:
          'You received a rejection email after the final interview. Which reply makes the most of the situation?',
        options: [
          'Not replying, because the process is over',
          'Asking why they chose someone worse than you',
          'Saying thank you, asking for points to improve if possible and recording in the spreadsheet what you learned',
          'Replying that the company will regret it',
        ],
        correct: 2,
        hint: 'What can this process still give you, now and a year from now? See what each reply does to that possibility.',
        explanation:
          'Feedback, when it comes, is valuable information for the next interviews, and a polite reply keeps the door open for other openings at the same company. The other options close that door or throw the experience away.',
      }),
      quiz({
        kind: 'multiple',
        question:
          'Which items are part of the "package" you compare when you get an offer?',
        options: [
          'Benefits, such as a health plan and a meal allowance',
          'The type of contract and what it includes',
          "The color of the company's logo",
          'The work model: on-site, hybrid or remote',
        ],
        correct: [0, 1, 3],
        hint: 'For each item, ask whether it changes what you receive, what you spend or what your days will be like.',
        explanation:
          'Benefits, contract and work model change how much you actually receive and spend and what your day-to-day will be like. Two offers with the same salary can be very different once these items go into the calculation.',
      }),
      quiz({
        question:
          'For the question "tell me about yourself", which structure works best in one or two minutes?',
        options: [
          'Reading your résumé in chronological order, from the first job to the last course',
          'Where you come from, what you study and build today, and why this job',
          'Telling your personal life in detail to create closeness',
          'Saying only your name and your area, so you do not take up time',
        ],
        correct: 1,
        hint: 'The interviewer already has your résumé in hand. What would help them connect your story to the position and choose the next question?',
        explanation:
          'Past, present and future, tied to the job, give the interviewer a thread to pull in the next questions. Reciting the résumé repeats what they already read, and an answer that is too short wastes the most predictable question of the process.',
      }),
    ],
  }),
);

// ─── Module 4 — The first 90 days ──────────────────────────────────────────

const first90Days = module(
  'The first 90 days',
  'You were hired. How to start well, deal with the feeling of not being good enough and grow on purpose in your first year.',

  reading({
    title: 'Getting off to a good start',
    minutes: 6,
    teaches: ['career.first-days'],
    requires: ['career.levels'],
    content: [
      h2('Two first fortnights'),
      quote(
        '**Before:** Jonas wants to prove his worth fast. He does not ask so as not to bother anyone, tries to understand the whole system alone and, on day ten, has still delivered nothing.',
      ),
      quote(
        '**After:** Tania writes everything down, asks how the team works and asks for a small task. On day ten, she fixed a wrong label on a screen, and the fix is already in use.',
      ),
      p(
        "Tania's fix was tiny, but to deliver it she had to set up the environment, find the code, go through review and see the change released. She walked the whole path once. Jonas still does not know how that path works.",
      ),
      h2('30, 60, 90 days'),
      table(
        ['Period', 'Focus', 'Sign it is going well'],
        [
          'Up to 30 days',
          'Learning the context: product, people, tools, how the team works',
          'A working environment and a first small delivery',
        ],
        [
          'Up to 60 days',
          'Delivering small tasks regularly',
          'You pick up a task and know where to start',
        ],
        [
          'Up to 90 days',
          'Gaining autonomy in one part of the system',
          'Your questions get more specific and less frequent',
        ],
      ),
      p(
        'It is a guide, and the pace varies with the company and the size of the system.',
      ),
      h2('Write everything down'),
      p(
        'In the first weeks you receive more information than you can keep: names, acronyms, commands, where each thing lives. Keep a notes file. It stops you from asking the same thing twice, and it becomes a guide for whoever joins after you.',
      ),
      h2('Understand how the team works'),
      p(
        'Every team has its agreements: where tasks are recorded, which meetings exist and what they are for, how code is reviewed, where questions are asked. Observe and ask before suggesting changes.',
      ),
      h2('Align expectations with your manager'),
      p(
        'In the first week, ask whoever leads you: "What would a good first month look like for you?" and "How do you prefer I let you know when I am stuck?". Without that conversation, you work to meet expectations you imagined.',
      ),
      info(
        'Asking is part of the job for someone who has just arrived. The team already counts on it: an hour from someone experienced now saves you days later.',
      ),
      quiz({
        question:
          'It is your third day. Your environment is set up and you still have no task. What makes the most sense?',
        options: [
          'Waiting in silence until someone remembers you',
          'Studying on your own a framework the team does not use',
          'Asking for a small, real task, such as a simple fix, to walk the complete path of a delivery',
          "Proposing a reorganization of the project's folders",
        ],
        correct: 2,
        hint: 'What do you still not know about how this team works? Compare how much each option would teach you about it this week.',
        explanation:
          'A small delivery teaches the whole process of the team (code, review, release) at low risk. Waiting or studying something out of context postpones that learning, and suggesting changes before understanding why things are the way they are usually goes down badly.',
      }),
      quiz({
        question:
          'Why ask your manager "what would a good first month look like?" right at the start?',
        options: [
          'To show that you are insecure',
          'To work from what the team actually expects, not from what you imagine',
          'To secure a promotion at the end of the month',
          'Because it is a formality required by HR',
        ],
        correct: 1,
        hint: 'Think about how you would know, at the end of the month, whether you did well. Where would that criterion come from if you did not ask?',
        explanation:
          'People who are starting tend to imagine expectations larger than, or different from, the real ones. Hearing the answer gives you a concrete target and a criterion to judge for yourself how you are doing.',
      }),
    ],
  }),

  reading({
    title: 'Impostor syndrome',
    minutes: 5,
    teaches: ['career.impostor-syndrome'],
    requires: ['career.first-days'],
    content: [
      h2('"They will find out I know nothing"'),
      p(
        'You were hired, and still a voice insists: "it was luck", "everyone here knows more", "sooner or later they will notice the mistake". This pattern has a name, **impostor syndrome**: the persistent feeling of being a fraud, despite the evidence that you are capable.',
      ),
      p(
        'The name is misleading: it is not an illness or a diagnosis. It is a very common pattern of thought, which shows up in experienced people too.',
      ),
      h2('Why it hits beginners so hard'),
      ul(
        "You see your colleagues' **results**, but not their doubts, searches and mistakes. Of yourself, you see everything.",
        'The field is too big to fit in one head. There will always be something you do not know.',
        'The more you learn, the more you see what is left to learn.',
      ),
      h2('Compare yourself with your earlier self'),
      quote(
        '**Before:** "Carla solves in ten minutes what takes me an afternoon. I will never get there."',
      ),
      quote(
        '**After:** "Three months ago I could not run the project. Today I delivered a fix on my own."',
      ),
      p(
        'Carla has six more years on the road, and measuring yourself against her is unfair to you. The ruler that works is your own progress.',
      ),
      h2('"I do not know yet" is not "I am not capable"'),
      p(
        'When the thought comes, swap the sentence. "I do not know how to work with databases" describes a fact about today and points to the next thing to study. "I am not cut out for this" is a verdict on who you are, drawn from one hard afternoon. The first sentence leads to an action. The second only paralyzes.',
      ),
      h2('Talk to someone'),
      p(
        'Kept secret, the feeling grows. Tell a colleague you trust, a mentor or someone else who is also starting. The most frequent reply is: "I feel that way too".',
      ),
      warn(
        'If anxiety is costing you sleep, blocking your work or lasting for weeks without getting better, look for a psychologist or another mental health professional. Taking care of this is health care like any other.',
      ),
      quiz({
        question:
          'After a whole day stuck on a bug, which thought helps you move forward?',
        options: [
          '"Everyone here is better than me."',
          '"I was hired by mistake."',
          '"If I were any good, I would have solved it in ten minutes."',
          '"I do not understand how this part works yet; tomorrow I start with it."',
        ],
        correct: 3,
        hint: 'Separate a verdict about yourself from a description of the problem. After each thought, would you know what to do in the morning?',
        explanation:
          'It describes a gap in knowledge, which is solved by studying, and already points to the next step. The others turn a hard day into a verdict on your ability, which discourages you and teaches nothing.',
      }),
      quiz({
        question:
          'A colleague who started with you says: "I do not think I am good enough to be here". Based on the lesson, what is true?',
        options: [
          'The feeling is common in people who are starting and does not prove he is incapable; talking about it usually helps',
          'He is probably right, because good people do not feel that',
          'He had better not tell anyone, so he is not seen badly',
          'The feeling goes away forever after the first promotion',
        ],
        correct: 0,
        hint: 'Is a feeling a measure of ability? Recall who the lesson says goes through this, and what happens when it is kept secret.',
        explanation:
          "The feeling shows up in many competent people, experienced ones included, and it measures nobody's ability. Talking helps because it shows other people feel the same; keeping it secret makes it grow.",
      }),
    ],
  }),

  reading({
    title: 'Growing on purpose',
    minutes: 5,
    teaches: ['career.growth'],
    requires: ['career.first-days'],
    content: [
      h2('What did you do this semester?'),
      p(
        'In the review conversation, your manager asks: "What would you highlight from your semester?"',
      ),
      quote(
        '**Before:** "Well... I did several tasks. I helped on the checkout project."',
      ),
      quote(
        '**After:** "I delivered 14 checkout tasks. I fixed the coupon bug that caused complaints every week. I wrote the setup guide the two new people used. And I learned to write automated tests."',
      ),
      p(
        'Both people may have worked the same. The second one **recorded** what they did. Memory fails, and your manager follows many people at once: if you do not remember what you delivered, nobody else will.',
      ),
      h2('A record of achievements'),
      p(
        'Create a document that is only yours. It is known as a **brag document**. Every Friday, in five minutes, write down:',
      ),
      ul(
        'what you delivered and what effect it had;',
        'a problem you solved or helped solve;',
        'what you learned;',
        'a compliment or thanks you received.',
      ),
      p(
        'It is useful for reviews, promotion requests, updating your résumé and also for the days when it feels like you are not improving.',
      ),
      h2('Regular conversations with your manager'),
      p(
        'If the company has regular one-on-one meetings, use that time to talk about your growth as well as the progress of your tasks. If it does not, ask for half an hour a month. Bring two questions: "what is expected of me in the next months?" and "what am I missing for the next level?". Then write down the answer.',
      ),
      h2('Feedback as a habit'),
      p(
        'Do not wait for the formal review to know how you are doing. After a delivery, ask whoever followed it: "what could I have done better on this one?". A small, frequent question avoids surprises at the end of the semester.',
      ),
      h2('Learn from the work'),
      p(
        'The list of what you could study has no end. To choose, look at your last few weeks: where did you get stuck? What do your colleagues use that you still do not understand? Study that solves a Monday problem is applied right away, and so it sticks better.',
      ),
      h2('Mentoring'),
      p(
        'A mentor is someone a few steps ahead, willing to talk from time to time. They can be inside or outside the company. Bring one concrete question to each conversation, such as "I am torn between going deeper into tests or into databases", and tell them later what you did with the advice.',
      ),
      quiz({
        question: 'Which note is the most useful in a record of achievements?',
        options: [
          '"Productive week."',
          '"Fixed the shipping calculation for rural addresses; the support tickets about it stopped."',
          '"Took part in the team meetings."',
          '"Worked a lot on the project."',
        ],
        correct: 1,
        hint: 'Imagine rereading the note eight months later, just before a review. What could you tell your manager from it?',
        explanation:
          'It says what was done and what effect it had, with enough detail to be used months later in a review or on a résumé. The others let you neither remember nor demonstrate anything.',
      }),
      quiz({
        question:
          'You have two hours a week to study and are in your third month at work. How do you choose the topic?',
        options: [
          'The technology most talked about on social media this week',
          'A different topic every week, to know a bit of everything',
          'A language the team does not use, to stand out',
          'Something you recently got stuck on at work and will need again',
        ],
        correct: 3,
        hint: 'With two hours a week, what you study only sticks if you use it. Which topic would you put into practice soonest?',
        explanation:
          'Study tied to a real problem gets applied soon, which makes the content stick and improves your deliveries. Following trends or changing topics every week spreads thin a time that is already short.',
      }),
    ],
  }),

  scenarioLesson({
    title: 'The first task that is too big',
    minutes: 7,
    practices: ['career.first-days', 'career.impostor-syndrome'],
    content: [
      h2('The situation'),
      p(
        'It is your second week at your first job. On Monday, Livia, the tech lead, gave you a task: "add CSV export to the orders report". You said "leave it with me".',
      ),
      p(
        'Today is Wednesday. You have read the report code several times, did not understand where the data comes from and have not written a single line that works. The voice in your head says anyone else would have finished by now. In the daily meeting, your turn to speak comes.',
      ),
    ],
    scenario: scenario(
      node(
        'start',
        'Livia, tech lead',
        '"And the report export, how is it going?"',
        go(
          'Tell the truth: what you understood of the task, what you have tried and the exact point where you got stuck',
          'tell',
        ),
        go(
          'Say "it is moving along" and decide to solve it alone, working at night',
          'night',
        ),
        go('Say "almost done", to buy one more day', 'almost'),
      ),
      node(
        'tell',
        'Livia, tech lead',
        '"Thanks for telling me. New system, second week: getting stuck on that report is expected, it really is confusing. What do you need to get unstuck?"',
        go(
          'Ask for half an hour of pairing to understand where the report data comes from',
          'pair',
        ),
        end(
          'Say "nothing, I just wanted to let you know" and go back to trying alone',
          'A warning with no request',
          'endNoRequest',
          'ok',
        ),
        end(
          'Suggest she give the task to someone else, because you think you are not capable',
          'Gave up too soon',
          'endGaveUp',
          'ok',
        ),
      ),
      node(
        'pair',
        'Narrator',
        'In half an hour next to Livia, you understand where the data comes from and write it all down. The task is still big: fetch the orders, build the file, create the button and handle the filters. It is Wednesday afternoon.',
        end(
          'Break the task into three small deliveries, agree on the first one for tomorrow and report at each finished step',
          'Task under control',
          'endGood',
          'good',
        ),
        end(
          'Keep everything to deliver at once on Friday, making up for the idle days',
          'Delivery in the dark',
          'endAllAtOnce',
          'ok',
        ),
      ),
      node(
        'night',
        'Livia, tech lead',
        'You worked late two nights in a row. You made a little progress, but the file comes out empty and tiredness is already getting in the way. On Friday: "Is the export going out today? The product team is asking."',
        go(
          'Admit it now: "It is not. I understood what needs to be done, but I got stuck on where the data comes from."',
          'tell',
        ),
        end(
          'Answer "I just need one more day" and spend the weekend trying',
          'A lost week',
          'endLostWeek',
          'bad',
        ),
      ),
      node(
        'almost',
        'Livia, tech lead',
        'Thursday morning: "Great that it was almost there! I told the product team the export goes out today. Can you show me how it turned out?"',
        end(
          'Show the little you have and admit that "almost done" was not true',
          'Trust dented',
          'endDented',
          'ok',
        ),
        end(
          'Say your environment broke last night and that is why it is late',
          'Trust broken',
          'endBroken',
          'bad',
        ),
      ),
      closing(
        'endGood',
        'Narrator',
        'On Thursday, the order fetching was reviewed; on Friday, the file; on Monday, the button and the filters. Livia knew where the task stood each day and could update the product team with confidence. What solved it was making the problem visible early and splitting the work into parts that fit in a day. Speed had little to do with it. The voice saying "anyone else would have finished by now" was wrong: you needed a piece of information you did not have yet.',
      ),
      closing(
        'endAllAtOnce',
        'Narrator',
        'You delivered on Friday night, but the review found a problem in the filters, and it was only fixed on Tuesday. Between Wednesday and Friday, Livia did not know how the task was going. One big delivery puts all the risk at the end. Small pieces would have shown the filter problem earlier, and nobody was asking you to "make up" for the idle days.',
      ),
      closing(
        'endNoRequest',
        'Narrator',
        'Livia now knows about the risk and can warn those who depend on the task, and that is already better than hiding it. But you turned down the help she offered and spent another day and a half at the same point. Saying you are stuck solves half the problem; the other half is saying what would unblock you. When someone asks "what do you need?", have a concrete request.',
      ),
      closing(
        'endGaveUp',
        'Narrator',
        'Livia did not accept it: "You are not incapable, you just do not know the report yet. Let us sit down for half an hour." The task went out the following week. You confused "I do not know yet" with "I am not capable" and almost gave away a task that was within your reach. Two weeks in, not knowing the system is expected and says nothing about your ability.',
      ),
      closing(
        'endLostWeek',
        'Narrator',
        'On Monday, the file still came out empty and you were exhausted. Livia found out the size of the delay a week late and had to explain herself to the product team. The delay itself was understandable. What worried her was having been left without information. Hiding the problem and working at night felt like extra effort, but it took from the team the chance to solve in half an hour what consumed your week.',
      ),
      closing(
        'endDented',
        'Narrator',
        "It was uncomfortable. Livia had to take back what she told the product team and said, calmly: \"I would take a 'stuck' a thousand times over an 'almost done' that is not.\" You sat down together and the task moved. Correcting the information the next day limited the damage, but from now on she will double-check your status reports for a while. Trust is rebuilt with several accurate reports in a row.",
      ),
      closing(
        'endBroken',
        'Narrator',
        'Livia asked to see what existed before the environment "broke", and there was almost nothing. A delay from someone in their second week would be forgotten in a month; the made-up excuse stuck. A team can plan around "I am stuck". It cannot plan around false information, and from then on everything you say will be checked.',
      ),
    ),
  }),

  quizLesson({
    title: 'Final review',
    minutes: 7,
    practices: [
      'career.areas',
      'career.portfolio',
      'career.hiring-process',
      'career.technical-interview',
      'career.negotiation',
      'career.first-days',
      'career.impostor-syndrome',
      'career.growth',
    ],
    content: [
      p(
        'Seven situations that go through the whole course, from choosing an area to the first year at work.',
      ),
      quiz({
        question:
          'A friend says: "I will study front-end, back-end, data and security at the same time to raise my chances." What is the problem with that plan?',
        options: [
          'None: the more areas, the more jobs',
          'Security is not an area of tech',
          'By splitting his time among four areas, he takes longer to be ready for the jobs of any of them',
          'Changing areas after choosing is forbidden',
        ],
        correct: 2,
        hint: 'Think about what a junior job asks for in one area. Following this plan, when would your friend reach that point?',
        explanation:
          'Each area has its core of knowledge, and junior jobs ask for that core. Choosing a starting point concentrates the effort; changing areas later is still possible.',
      }),
      quiz({
        kind: 'match',
        question:
          'Match each problem to the tool from the course that solves it.',
        pairs: [
          [
            'I do not know what stage each application I sent is at',
            'Application spreadsheet',
          ],
          [
            'I cannot remember what I delivered in the last six months',
            'Record of achievements',
          ],
          [
            'Nobody understands what my project does when they open the repository',
            'README with a clear opening',
          ],
          [
            'My interview answers are vague and have no examples',
            'Stories prepared in STAR',
          ],
        ],
        distractors: ['One more video course'],
        hint: 'In each problem, find what information is missing and who needs it: you, a visitor or an interviewer. Keep what you sent apart from what you delivered.',
        explanation:
          'Each tool attacks a different lack of information: the spreadsheet organizes the funnel, the record keeps your deliveries, the README explains the project and STAR gives your answers structure and evidence.',
      }),
      quiz({
        question:
          'In a live interview, you finished a simple solution that works and five minutes are left. What do you do with them?',
        options: [
          'Test the solution with an example and an edge case and comment on what you would improve with more time',
          'Rewrite everything in a more sophisticated way',
          'Stay silent so you do not ruin what you already did',
          'Ask to end the interview early',
        ],
        correct: 0,
        hint: 'You already have something that works. What could still show the interviewer how you work, without putting that at risk?',
        explanation:
          'Testing shows care for your own work, and talking about improvements shows you see beyond the first version, without risking what already works. Rewriting in five minutes can leave you with no solution on the screen.',
      }),
      quiz({
        question:
          'You are in your second month at work and did not understand a decision made in a meeting that affects your task. Which attitude matches what is expected of someone starting out?',
        options: [
          'Going with your interpretation and seeing what happens',
          'Waiting for the next meeting, two weeks from now',
          'Concluding that you are not able to keep up with the team',
          'Asking someone on the team today, saying what you understood and what is still open',
        ],
        correct: 3,
        hint: 'The decision affects your task: what does each day of doubt cost? And what does a team expect from someone in their second month?',
        explanation:
          'Asking is part of the job in the first months, and a doubt cleared up early avoids days in the wrong direction. Not understanding a decision shows that context is missing, which is expected in the second month, and says nothing about your ability.',
      }),
      quiz({
        kind: 'multiple',
        question: 'Which habits help you grow on purpose in your first year?',
        options: [
          'Writing down every week what you delivered and learned',
          'Waiting for the annual review to find out how you are doing',
          'Asking your manager what is expected of you in the next months',
          'Choosing what to study from the difficulties of the work',
        ],
        correct: [0, 2, 3],
        hint: 'For each habit, ask: does it give you direction while there is still time to adjust the course?',
        explanation:
          'A record, aligned expectations and study tied to the work give your growth a direction. Waiting for the annual review leaves you a whole year without knowing what to adjust.',
      }),
      quiz({
        question:
          'The recruiter asks about your salary expectations and you have researched nothing. Which way out is the safest?',
        options: [
          'Saying the first number that comes to mind',
          'Asking what range is planned for the job and asking to confirm your number after evaluating the package',
          'Saying you accept any amount',
          'Ending the conversation, because the question is invasive',
        ],
        correct: 1,
        hint: 'The first number spoken tends to become the reference. What would you need to know before saying one you can defend?',
        explanation:
          'Without data, any number is a guess that becomes the reference of the negotiation. Politely asking for the range gives you information and time to research. "Any amount" hands the whole decision to the other side.',
      }),
      quiz({
        question:
          'You have time for a single portfolio project before you start applying. Which choice is the best?',
        options: [
          'A complete clone of a social network, following a 40-hour tutorial',
          'A large system, with login, payments and an admin panel, delivered in whatever state it is in',
          'A small tool that solves a problem for someone you know, finished, published and with a README',
          'None: a résumé with no project is enough for a junior job',
        ],
        correct: 2,
        hint: 'What should this single project prove to someone who has never seen you work? Check whether each choice would prove it on the day you apply.',
        explanation:
          'Small, real, finished and explained is what proves you take something from start to finish. The clone shows no decisions of yours, the large system tends to stay half done and, with no project, someone without experience in the field has no evidence to show.',
      }),
    ],
  }),

  capstone({
    title: 'Final project: your 90-day plan for a first job',
    minutes: 15,
    practices: [
      'career.study-plan',
      'career.portfolio',
      'career.resume',
      'career.networking',
    ],
    content: [
      h2('From the course to your calendar'),
      p(
        'You got to know the map of the field, saw how to build your showcase and how hiring processes work. Now turn that into a plan of your own, for the next 90 days.',
      ),
      p('The plan has to answer six questions:'),
      ol(
        '**Target area**: which one did you choose and why?',
        '**Studies**: what will you study, and in what order?',
        '**Project**: which project (or projects) will you build or finish and publish?',
        '**Showcase**: what will you improve on your résumé and online profile?',
        '**Pace**: how many hours of study, applications and networking actions a week?',
        '**Measuring**: how and when will you check whether you are on track?',
      ),
      p('Compare two pieces of a plan:'),
      quote('**Vague:** "I will study a lot and send many résumés."'),
      quote(
        '**Concrete:** "Six hours of study a week, Monday to Thursday. From the second month on, five applications a week, recorded in the spreadsheet. Every Sunday I check what I kept."',
      ),
      tip(
        'Plan for your real week. A modest plan you keep is worth more than a heroic plan abandoned on day ten. And remember: the plan controls your actions, not the result. Do not promise yourself a date for being hired.',
      ),
    ],
    aiPrompt: {
      promptText:
        'Write your plan for the next 90 days in search of a first job: target area and why, what you will study, which project you will build or finish, how you will improve your résumé and profile, how many applications and networking actions you will do a week and how you will measure progress. Minimum of 120 words.',
      graderNotes:
        'Final assignment of the "Tech Career" course. A good answer: (1) chooses ONE target area (front-end, back-end, data, mobile, QA, DevOps, security...) and justifies it with personal taste and/or jobs observed; (2) lists what to study in a coherent order, fundamentals before frameworks; (3) describes one or two specific projects, small in scope, with the intention of finishing, publishing and writing the README; (4) includes actions for the résumé, LinkedIn/GitHub and networking (communities, events, messages); (5) sets weekly goals with numbers (hours, applications, contacts); (6) explains how and when progress will be checked (weekly review, application spreadsheet). It must be realistic for the routine the person describes and must not promise a deadline for being hired. It can be organized by month or by topic. Minimum of 120 words.',
      passThreshold: 60,
      rubric: [
        rubric.minWords('Developed plan (120 words or more)', 120),
        rubric.any('Sets a target area', [
          'front',
          'back',
          'full stack',
          'fullstack',
          'mobile',
          'data',
          'qa',
          'testing',
          'devops',
          'infrastructure',
          'security',
        ]),
        rubric.any('Includes a portfolio project', [
          'project',
          'portfolio',
          'app',
          'site',
          'system',
          'tool',
        ]),
        rubric.any('Has a weekly pace', [
          'a week',
          'per week',
          'weekly',
          'every week',
          'each week',
          'a day',
          'per day',
          'every day',
        ]),
        rubric.any('Includes résumé, profile or networking', [
          'résumé',
          'resume',
          'cv',
          'linkedin',
          'github',
          'networking',
          'community',
          'event',
          'meetup',
          'profile',
        ]),
        rubric.llm(
          'The plan is concrete',
          'Does the plan bring specific, checkable actions (what to study, which project with a defined scope, numbers per week for hours, applications and contacts) instead of generic intentions such as "study a lot" or "build several projects"? Does the project described solve an identifiable problem, and is there an intention to finish and publish it?',
          [
            'hour',
            'application',
            'publish',
            'readme',
            'finish',
            'message',
            'job',
            'fundamental',
          ],
          2,
        ),
        rubric.llm(
          'The plan is realistic and measurable',
          'Does the plan fit the routine the person describes, have a clear way to measure progress (a regular review, a spreadsheet, checkable goals) and allow for adjustments? Penalize heroic plans (studying all day, dozens of applications a day), promises of a deadline for being hired and the absence of any way of tracking.',
          [
            'measure',
            'review',
            'spreadsheet',
            'sunday',
            'goal',
            'adjust',
            'record',
            'check',
          ],
          2,
        ),
      ],
      samples: {
        good: "Target area: front-end. I chose it because I like seeing the result on the screen and because, of the ten junior job ads I read in my region, seven ask for HTML, CSS and JavaScript.\n\nStudies: I have 6 hours a week (one hour from Monday to Thursday and two on Saturday). In the first month, I strengthen the fundamentals of JavaScript and responsive CSS. In the second, I start a framework, only after finishing the project below.\n\nProject: finish and publish the booking page I started for my aunt's salon. Scope: see free slots, book and cancel. I write the README with an image and a link by the end of the first month.\n\nShowcase: redo my résumé on one page, with the projects section and my customer service experience rewritten with results. Update my LinkedIn headline and pin two repositories on GitHub.\n\nPace: from the second month on, 5 applications a week, recorded in a spreadsheet, and 2 networking actions a week: one message to someone in the field and one answer to a question in the front-end community I follow.\n\nHow I will measure: every Sunday I do a 15-minute review: hours studied, applications sent, replies received. If in a month I have had no conversation with HR, I adjust the résumé before sending more.",
        weak: 'I want to be a programmer and I will study a lot every day until I get a job. I will build several projects and send my résumé to every company I find. I am sure that in three months I will be hired.',
      },
    },
  }),
);

export default course({
  slug: 'tech-career',
  title: 'Tech Career: From Your First Job to Your First Year',
  description:
    'An honest guide to landing your first job in software development and starting well. Understand the areas and the levels, build a study plan, a portfolio and a résumé that show what you can do, practice interviews and negotiation in simulations and arrive prepared for your first 90 days at work.',
  difficulty: 1,
  categories: ['career'],
  audience:
    'Students and career changers looking for a first job in software development, and people in their first year working in the field. No professional experience in technology is required.',
  outcomes: [
    'Choose a starting area and build a study plan with checkable weekly goals.',
    'Put together a lean portfolio with a README, a one-page résumé and an online profile that show what you can do.',
    'Organize your applications and answer behavioral interviews with the STAR method.',
    'Get through a technical interview thinking out loud, even when you get stuck.',
    'Evaluate an offer by the whole package and negotiate with politeness and data.',
    'Go through your first 90 days at work with small deliveries, aligned expectations and growth habits.',
  ],
  modules: [mapOfTheField, yourShowcase, hiringProcess, first90Days],
});
