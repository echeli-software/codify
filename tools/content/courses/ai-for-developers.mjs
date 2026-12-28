import {
  aiPrompt,
  capstone,
  closing,
  code,
  course,
  end,
  exercise,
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
  test,
  tip,
  ul,
  warn,
} from '../lib/blocks.mjs';

// ─── Module 1 — How AI writes code ─────────────────────────────────────────

const howAiWritesCode = module(
  'How AI writes code',
  'What a language model actually does, what it can see, where it tends to go wrong and which kinds of task it is worth using for.',

  reading({
    title: 'What a language model is',
    minutes: 5,
    teaches: ['ai.llm'],
    requires: ['prog.algorithm'],
    content: [
      h2('A very well-trained autocomplete'),
      p(
        'You type "Good morning, how are" on your phone and the keyboard suggests "you". It did not understand your morning: it has simply seen, in a great many texts, that "you" tends to come after those words.',
      ),
      p(
        'A **language model** (short for *large language model*, or **LLM**) is the same idea at an enormous scale. It was trained on a huge amount of text and code and learned patterns: which word usually follows which, how a JavaScript function starts and ends, what an answer to a question looks like. It is what sits behind AI assistants, both the chat kind and the kind that lives inside your code editor.',
      ),
      h2('One piece at a time'),
      p(
        'The model does not work with whole words but with **tokens**: pieces of text that can be a word, part of a word or a symbol such as `{`. To answer, it works out which tokens are most likely to come after everything written so far, picks one, adds it to the text and repeats. The whole answer is born that way, token by token.',
      ),
      code('javascript', 'function add(a, b) {\n  return a'),
      p(
        'After this snippet, the most likely token is `+`, followed by `b`. The model gets there without running anything: it is a pattern that showed up countless times in training.',
      ),
      p(
        'Compare that with an ordinary program, which follows the algorithm someone wrote and so gives the same answer every time. The model does not follow steps written for your problem: it produces the most plausible continuation.',
      ),
      h2('What this changes for you'),
      ul(
        'By default, the model **looks nothing up**: it does not open the documentation, run the code or search. Some tools add search or code execution around it, but the model itself only generates text.',
        'It **does not check** whether what it wrote is true. Likely text and correct text often coincide, but not always.',
        'It **always sounds confident**, because it learned from text written in a confident tone. The tone of an answer says nothing about whether it is right.',
      ),
      info(
        'None of this makes the model a toy. Patterns learned from that much code solve a lot of real problems. It just defines your role: you are the one who checks.',
      ),
      quiz({
        question:
          'You ask an AI assistant what 3847 × 219 is and it answers instantly, with a number and a lot of confidence. With no calculation tool attached, what happened inside?',
        options: [
          'It ran the multiplication the way a calculator does',
          'It generated, token by token, the digits that looked most likely',
          'It looked the result up in a table stored during training',
          'It searched for the calculation on the internet',
        ],
        correct: 1,
        hint: 'The model has a single way of producing an answer, whether it is a sentence or a sum. What does it do at each step?',
        explanation:
          'The model generates likely text, and a number is just another sequence of tokens. For small, common calculations the pattern usually leads to the right result; for large ones, a few digits can come out wrong in the same confident tone. That is why calculations that matter get checked on a calculator or by running code.',
      }),
      quiz({
        question:
          'An assistant writes "Absolutely! Here is the correct solution:" before showing some code. What does that sentence tell you about the code?',
        options: [
          'That the code was tested before being shown',
          'That the model found the answer in the official documentation',
          'Nothing: the confident tone is a writing pattern, not a sign of verification',
          'That the chance of a mistake is lower than in answers without that sentence',
        ],
        correct: 2,
        hint: 'How was that sentence produced? Look for the moment when something could have been run or looked up.',
        explanation:
          'The sentence was generated the same way as everything else: as likely text. The model did not test or look anything up to write it, so it shows up just the same before correct code and before broken code.',
      }),
    ],
  }),

  reading({
    title: 'Context: what the model can see',
    minutes: 5,
    teaches: ['ai.context'],
    requires: ['ai.llm'],
    content: [
      h2('Same model, opposite answers'),
      p(
        'Lena asks the assistant: "why doesn\'t my function work?". She gets a generic list of ten possible causes. David pastes the function, the error message and what he expected to happen. He gets the exact cause in the first reply.',
      ),
      p(
        'The model is the same. The difference is what each of them put in front of it.',
      ),
      h2('The context window'),
      p(
        'Everything the model uses to generate an answer has to be in the **context**: the text of the conversation so far, plus the files and snippets the tool sends along. The maximum size of that text, measured in tokens, is the **context window**.',
      ),
      p(
        'What is outside the window does not exist for the model. It cannot see the rest of your project, your terminal, the database or the browser screen unless you or the tool put it into the conversation.',
      ),
      ul(
        'In a **chat**, the context holds your messages, the earlier replies and whatever you paste or attach.',
        'With an **assistant in the editor**, besides your request, the tool usually sends the open file, snippets from other files and sometimes the terminal output. It is worth finding out what yours sends.',
      ),
      h2('Memory and long conversations'),
      p(
        'The model keeps no memory from one conversation to the next. If a tool "remembers" you, that is because it saves notes and puts them back into the context. In a new conversation, assume the assistant knows nothing about your project.',
      ),
      p(
        'In very long conversations, the beginning may be summarized or cut to fit the window, and details agreed early on get lost. If the assistant "forgets" a rule, repeat it.',
      ),
      tip(
        'Before you send, ask yourself: could a person who has never seen my project answer using only what is in this message? If not, context is missing.',
      ),
      quiz({
        question:
          'Yesterday you explained all your project\'s rules to a chat assistant. Today you open a new conversation and ask it to "carry on from where we stopped". The tool has no memory feature. What should you expect?',
        options: [
          'It carries on, because the model learns from every conversation',
          'It carries on, but only with the most important rules',
          'It refuses to answer until you reopen the old conversation',
          "It does not have yesterday's rules: you need to put them into the context again",
        ],
        correct: 3,
        hint: "List what the model can see when it writes its first reply today. Where would yesterday's conversation come in?",
        explanation:
          'The model does not change or store anything because of a conversation. Everything it uses is in the current context, and a new conversation starts empty. It will probably answer anyway, inventing a plausible continuation, which is worse than admitting it does not know.',
      }),
      quiz({
        kind: 'multiple',
        question:
          'Your code throws an error while reading a configuration file. What is worth putting in the message to the assistant?',
        options: [
          'The full error message',
          'The piece of code that reads the file',
          'The whole project, just in case',
          "A sample of the file's contents, without passwords or keys",
        ],
        correct: [0, 1, 3],
        hint: 'For each item, ask: would someone who has never seen your project need this to understand this particular error?',
        explanation:
          'The assistant needs what is relevant to the problem: the error, the code involved and the shape of the data. Dumping the whole project fills the window with text that does not help and dilutes what matters.',
      }),
    ],
  }),

  reading({
    title: 'Where AI gets it wrong',
    minutes: 5,
    teaches: ['ai.limits'],
    requires: ['ai.llm'],
    content: [
      h2('The method that never existed'),
      p(
        'Theo asked for a function to remove repeated items from a list. The answer came back clean, using `list.unique()`. He pasted it, ran it and got: `TypeError: list.unique is not a function`.',
      ),
      p(
        'That method does not exist on JavaScript arrays. But it *looks* like it should, and that is why the model wrote it.',
      ),
      h2('Hallucination'),
      p(
        'When the model generates something plausible and false, we call it a **hallucination**. It is not a lie and not a passing glitch: it is a consequence of generating the most likely text without checking. In code, the most common ones are:',
      ),
      ul(
        'functions and methods that do not exist;',
        'made-up libraries, or libraries with an almost-right name;',
        'parameters and options the real function does not accept;',
        'links to documentation pages that do not exist.',
      ),
      h2('Other limits'),
      ul(
        '**Cutoff date.** Training ends on a certain date. Whatever changed afterwards (new versions, deprecated functions) is unknown to the model, and it tends to suggest the old way.',
        '**Subtle logic errors.** The code runs but gets one case wrong: it uses `<` where it should be `<=`, forgets the empty list, starts the loop at the wrong index.',
        '**Overconfidence.** A right answer and a wrong answer arrive in the same tone. And if you say "that\'s wrong", it may agree and replace an answer that was correct.',
        '**Variation.** Choosing each token involves a draw among the most likely ones. The same question can produce different answers, with only one of them right.',
      ),
      warn(
        'The error that breaks right away is the least dangerous: you see it. What costs you is code that runs and silently returns a wrong result.',
      ),
      quiz({
        question:
          'An assistant suggests installing a library you have never heard of and shows a well-written usage example. What is the sensible first step?',
        options: [
          'Check, at the official source, that the library exists and does what was claimed',
          'Install it: an example that complete shows the library exists',
          'Ask the assistant whether it is sure',
          'Make the same request again and see whether the name repeats',
        ],
        correct: 0,
        hint: 'Could the assistant write an equally good example for a library that does not exist? Test each step against that case.',
        explanation:
          'A well-written example is as easy to generate for a made-up library as for a real one. Asking "are you sure?" or repeating the request only produces more likely text; what confirms the library exists is a source outside the model.',
      }),
      quiz({
        question:
          "You ask twice how to use a library's function and get two different parameter lists. What should you conclude?",
        options: [
          'The second answer is the right one, because it is the most recent',
          'Both are right: each one applies to a different version',
          'The assistant is broken and is no use for programming',
          'At least one is wrong, and the documentation for the version you use is what decides',
        ],
        correct: 3,
        hint: 'Does the order in which answers arrive say anything about whether they are true? Think about what could settle the doubt.',
        explanation:
          'Different answers to the same question are expected, because generation involves a draw. The order they came in does not say which is good, and it may be that neither is. The tiebreaker comes from outside: the documentation, or running the code.',
      }),
    ],
  }),

  reading({
    title: 'When to use it and when not to',
    minutes: 5,
    teaches: ['ai.use-cases'],
    requires: ['ai.limits'],
    content: [
      h2('The same tool, two afternoons'),
      p(
        'Nina asked the assistant to explain an old 40-line function she needed to change. She read the explanation, checked it against the code and made the change in half an hour.',
      ),
      p(
        'Ben asked for an entire payments module, a subject he does not know well, and shipped it without reading. The following week, a customer was charged twice.',
      ),
      p(
        'What changed was the task and, above all, how well each of them could **evaluate** the answer.',
      ),
      h2('Where it tends to help'),
      ul(
        'Explaining code you did not write.',
        'Generating repetitive, predictable code, the so-called *boilerplate*.',
        'Suggesting test cases.',
        'Writing a first draft that you will review.',
        'Translating a snippet from one programming language to another.',
        'Investigating an error, when you provide the context.',
      ),
      p(
        'What these uses have in common: you can check the result with little effort.',
      ),
      h2('Where it tends to get in the way'),
      ul(
        '**Deciding what the system should do.** The rules come from people: customers, the team, the law. The model does not know them and replaces them with reasonable guesses.',
        '**Code you cannot evaluate.** If you could not tell whether it is right, you are in no position to stand behind it.',
        '**Sensitive data.** Passwords, keys and customer data should not go into the conversation. The last module covers this.',
      ),
      h2('The rule that sums it all up'),
      p(
        '**You answer for the code you ship.** It does not matter who typed it. "The AI wrote it" does not explain a bug to the customer or to your team.',
      ),
      tip(
        'A quick test before you ask: "would I know how to check this answer?". If yes, ask. If not, ask for something smaller, or ask for an explanation first.',
      ),
      quiz({
        question:
          'Which of these tasks is the safest bet to hand to an AI assistant?',
        options: [
          'Deciding what discount long-standing customers should get',
          'Writing the encryption part of the system, which nobody on the team understands',
          'Generating the skeleton of ten similar functions, which you will read and test',
          "Analyzing the company's real salary spreadsheet",
        ],
        correct: 2,
        hint: 'For each task, ask who would notice if the result were wrong, and what is being exposed or decided along the way.',
        explanation:
          'Repetitive code is easy to check, and that is what makes delegating it safe. Each of the other options fails for its own reason: the discount is a business decision, nobody could evaluate the encryption, and the salary spreadsheet is sensitive data.',
      }),
      quiz({
        kind: 'match',
        question: 'Match each request to what makes it a good or a bad idea.',
        pairs: [
          [
            'Explaining an old function in the project',
            'You can check it by reading the code itself',
          ],
          [
            "Deciding the store's return window",
            'It is a business rule: people decide it',
          ],
          [
            'Pasting the customer table to find a bug',
            'It exposes sensitive data',
          ],
        ],
        distractors: ['It is impossible for a language model'],
        hint: 'Ask what is at stake in each request: what leaves your hands, who is entitled to choose, or how you would verify the answer.',
        explanation:
          'None of the three is impossible for the model; what changes is the risk. An explanation can be checked, a business rule the model can only guess, and customer data should not leave the company.',
      }),
    ],
  }),

  quizLesson({
    title: 'Review: how AI works',
    minutes: 6,
    practices: ['ai.llm', 'ai.context', 'ai.limits', 'ai.use-cases'],
    content: [
      p(
        'Six everyday situations. In each one, think about what the model has in front of it and what you are able to check.',
      ),
      quiz({
        question:
          'You ask an assistant for the capital of a country and then for how to use a function from a library released last month. Which answer deserves more suspicion?',
        options: [
          'The capital, because geography is not a programming topic',
          'The library: it may be newer than the cutoff date, and the model fills the gap with something plausible',
          'Neither: the model always says so when it does not know a subject',
          'Both equally, because every answer is drawn at random',
        ],
        correct: 1,
        hint: 'For each of the two subjects, ask how much the model could have read about it during training.',
        explanation:
          'What appeared after training is not in the patterns the model learned. Instead of saying "I don\'t know it", it usually assembles a right-looking answer out of similar libraries. The capital appears in countless texts and is far less risky, although no answer comes with a guarantee.',
      }),
      quiz({
        question:
          'At the start of a long conversation you agreed: "always use `const`". Fifty messages later, the assistant starts using `let` everywhere. Which reading makes sense?',
        options: [
          'The start of the conversation may have dropped out of the context window; it is worth repeating the rule',
          'The model concluded that `let` is better for your project',
          'Agreed rules only apply to the next reply',
          'The model is testing whether you are paying attention',
        ],
        correct: 0,
        hint: 'What does the model receive along with each new message, and does that have a size limit?',
        explanation:
          'The model only uses what is in the context. In long conversations the beginning may be cut or summarized, and the rule goes with it. It has no opinion about your project and no intention of testing anyone; repeating the rule puts it back in the window.',
      }),
      quiz({
        kind: 'multiple',
        question: 'Which statements about language models are true?',
        options: [
          'They generate the answer token by token, choosing among the most likely ones',
          'Without extra tools, they do not run the code they write',
          'They always warn you when they are making something up',
          'They can give different answers to the same question',
        ],
        correct: [0, 1, 3],
        hint: 'Picture the model choosing one piece of the answer after another. Does each statement fit what it does, and can know, at that moment?',
        explanation:
          'The model generates likely text, with a draw that makes answers vary, and on its own it runs nothing. It has no way to warn you that it is making something up, because it does not distinguish what it checked from what merely sounds right.',
      }),
      quiz({
        question:
          'Julia has to deliver a function that calculates a tax. She does not know the tax rule and plans to ask the assistant for the function and ship it if it "runs without errors". What is the main problem?',
        options: [
          'AI assistants cannot write functions that involve arithmetic',
          'None: if it runs without errors, the rule was applied correctly',
          'Running without errors does not show the rule is right, and she has no way to check',
          'Generated code is always slower than hand-written code',
        ],
        correct: 2,
        hint: 'Suppose the function returns 120 when the tax should be 150. What would Julia see on the screen?',
        explanation:
          'Code can run perfectly and calculate the wrong amount. Without knowing the rule, Julia cannot tell a correct result from a plausible one, and she still answers for what she ships. The way forward is to get the rule from someone who knows it before asking for the code.',
      }),
      quiz({
        kind: 'order',
        question:
          'The assistant gave you a function that uses a method you have never seen. Put a sensible path in order.',
        options: [
          'Read the function and locate the unfamiliar method',
          'Check in the official documentation that the method exists',
          'Run the function with a few values, including the less common ones',
          'Add the function to the project',
        ],
        hint: 'Think about where each step sends you if it goes badly. Which ones would you rather do before any code runs?',
        explanation:
          'First you find what you do not know, then you confirm it at a source outside the model, then you watch the code work. Adding it to the project comes last, because undoing later costs more than checking first.',
      }),
      quiz({
        question:
          'Kai asks a chat assistant "why doesn\'t my loop stop?" without pasting any code. What can the assistant do?',
        options: [
          "Open Kai's file and point to the problem line",
          'Nothing: without code it generates no answer',
          'Give the exact cause, since this error always has the same origin',
          "List common causes of loops that never stop, without knowing which one is Kai's",
        ],
        correct: 3,
        hint: 'What does the assistant have in front of it when it answers Kai? Separate what it can see from what it can only suppose.',
        explanation:
          "Kai's code is not in the context, so the model answers with what is typical for that question. It may even help, but it is a generic list. With the loop pasted into the message, the answer deals with his case.",
      }),
    ],
  }),
);

// ─── Module 2 — Prompts that work ──────────────────────────────────────────

const promptsThatWork = module(
  'Prompts that work',
  'How to ask: the parts of a good prompt, the power of examples, the conversation as a cycle of adjustments and asking for an explanation.',

  reading({
    title: 'Anatomy of a good prompt',
    minutes: 6,
    teaches: ['ai.prompt-structure'],
    requires: ['ai.context'],
    content: [
      h2('Two requests, the same need'),
      p(
        'A **prompt** is the text you send to the assistant. Here is a very common request:',
      ),
      quote('make a discount function'),
      p(
        'To answer, the model has to guess the language, the parameters, the discount rule, what to do with invalid values and the shape of the return value. It will guess all of it, with its usual confidence, and the chance of getting every bet right is small. Now compare:',
      ),
      code(
        'text',
        'Write a JavaScript function called\npriceWithDiscount(price, percent).\n\nContext: it is for the cart of an online store. Prices\nare whole numbers, in cents.\n\nRules:\n- percent goes from 0 to 100; outside that, return null.\n- round the result down.\n\nExample: priceWithDiscount(1000, 15) returns 850.\n\nReply with the function only, no external libraries.',
      ),
      h2('The five parts'),
      table(
        ['Part', 'Question it answers', 'In the example'],
        [
          '**Goal**',
          'What do I want?',
          'A function with a set name and parameters',
        ],
        [
          '**Context**',
          'Where will this be used?',
          'A store cart, prices in cents',
        ],
        [
          '**Constraints**',
          'Which rules and limits apply?',
          'The percent range, rounding, no libraries',
        ],
        ['**Format**', 'How do I want the answer?', 'The function only'],
        [
          '**Example**',
          'What does a correct result look like?',
          '1000 with 15% returns 850',
        ],
      ),
      p(
        'Not every request needs all five. But when an answer comes back crooked, one of them was almost always missing.',
      ),
      tip(
        'Writing a good prompt forces you to decide what you want. It is common to notice, halfway through, that you had not yet thought about the invalid value. Half the gain is there, before the answer even arrives.',
      ),
      quiz({
        question:
          'You ask "create a function that validates age" and get a function in another language that throws an error for anyone under 18. You wanted JavaScript and a `true` or `false` return for ages from 0 to 120. What explains the result?',
        options: [
          'The assistant cannot handle requests written in everyday language',
          'You needed to repeat the request so it would get it right the second time',
          'The prompt gave no language, rules or return format, and the model filled the gaps with guesses',
          'Validating an age is too hard a task for an assistant',
        ],
        correct: 2,
        hint: 'Reread the request as if you were a stranger. Which of your wishes are really written there, and who decided the rest?',
        explanation:
          'The model answered what was written and completed the rest with what is common in similar requests. Every gap in the prompt becomes a bet. Stating the language, the valid range and the return type removes three bets at once.',
      }),
      quiz({
        kind: 'match',
        question: 'Match each piece of a prompt to the part it represents.',
        pairs: [
          ['"It is for a delivery app; distances come in meters"', 'Context'],
          ['"Do not use external libraries"', 'Constraint'],
          [
            '"Reply with the function and one line about each parameter"',
            'Format',
          ],
          ['"For 1500, the result is 1.5 km"', 'Example'],
        ],
        hint: 'Is each line about the code, the situation it will run in or the reply you will get? One of them shows instead of describing.',
        explanation:
          'Context says where the code will live, a constraint says what is not allowed, format says how the answer should arrive and an example shows a correct result. Separating the parts helps you notice which one was left out.',
      }),
    ],
  }),

  aiPrompt({
    title: 'Write a prompt to generate a function',
    minutes: 8,
    practices: ['ai.prompt-structure'],
    content: [
      p(
        'Now you write the prompt. You will **not** write the function: you will write the request you would send to an AI assistant.',
      ),
      h2('The need'),
      p(
        "A store's sign-up form needs to check the postal code the customer typed. A valid code has **5 digits**, optionally followed by a **hyphen and 4 more digits** (the ZIP code format):",
      ),
      table(
        ['Input', 'Is it valid?'],
        ['`"90210"`', 'Yes'],
        ['`"90210-1234"`', 'Yes'],
        ['`"90210-12"`', 'No: the extension needs 4 digits'],
        ['`"9021"`', 'No: a digit is missing'],
        ['`"9021a"`', 'No: it has a letter'],
      ),
      p('The function receives a string and returns `true` or `false`.'),
      tip(
        'Go through the five parts: goal, context, constraints, format and example. Remember the assistant has not seen this table: whatever is not in your prompt, it will guess.',
      ),
    ],
    aiPrompt: {
      promptText:
        'Write the prompt you would send to an AI assistant to get a JavaScript function that validates a postal code (5 digits, optionally followed by a hyphen and 4 more digits). Write the request, not the function.',
      graderNotes:
        'The learner has just studied the parts of a prompt (goal, context, constraints, format, example). A good answer is a prompt of 50 to 150 words that: names the language (JavaScript); describes the input (a string) and the return value (true or false); explains the rule of the optional hyphen plus 4 digits after the first 5; gives at least one input/output example or an edge case; and states some constraint or answer format (no libraries, the function only, with comments and so on). If the learner writes the function instead of the prompt, the answer does not do the task.',
      passThreshold: 60,
      rubric: [
        rubric.minWords('Has enough detail (40 words or more)', 40),
        rubric.any('Names the language', ['javascript']),
        rubric.any('Describes what the function returns', [
          'return',
          'boolean',
        ]),
        rubric.any('Explains the hyphen rule', ['hyphen', 'dash']),
        rubric.llm(
          'Includes input/output examples or edge cases',
          'Does the prompt give at least one concrete input example with its expected result, or name edge cases (empty string, letters, a short extension, missing digits)? Saying "handle the edge cases" without naming any is not enough.',
          ['example', 'true', 'false', 'empty'],
        ),
        rubric.llm(
          'States constraints or the answer format',
          'Does the prompt say how the answer should come or what must not be used (for example: the function only, no external libraries, with comments, with or without an explanation)?',
          ['librar', 'only', 'format', 'comment'],
        ),
      ],
      samples: {
        good: 'Write a JavaScript function called isValidPostalCode(code). Context: it will be used in the sign-up form of an online store, to check what the customer typed. The function receives a string and returns true when the postal code is valid and false when it is not. Rules: a valid code has exactly 5 digits, and it may be followed by a hyphen and exactly 4 more digits. Any other character makes the code invalid. Examples: isValidPostalCode("90210") returns true; isValidPostalCode("90210-1234") returns true; isValidPostalCode("90210-12") returns false; isValidPostalCode("9021") returns false; an empty string returns false. Constraints: do not use external libraries. Answer format: the function only, with a short comment explaining each check.',
        weak: 'Make a JavaScript function that validates a postal code, please. It has to work properly.',
      },
    },
  }),

  reading({
    title: 'Examples beat adjectives',
    minutes: 5,
    teaches: ['ai.few-shot'],
    requires: ['ai.prompt-structure'],
    content: [
      h2('Three attempts'),
      p(
        'Marina asked: "generate a friendly identifier for the title of each blog post". She got `Post_How_To_Use_Arrays`. She tried again with more adjectives: "friendly, clean and modern". She got `how.to.use.arrays`. On the third attempt, she stopped describing and showed:',
      ),
      code(
        'text',
        'Convert titles into identifiers, following the examples:\n\n"How to use arrays"     -> "how-to-use-arrays"\n"Café au lait!"         -> "cafe-au-lait"\n"  10 tips for   JS  "  -> "10-tips-for-js"\n\nNow convert: "Is this a façade?"',
      ),
      p(
        'Back came `is-this-a-facade`, first time. Three examples said what no adjective managed to: lowercase, hyphens in place of spaces, no accents, no punctuation, no stray spaces.',
      ),
      h2('Why it works'),
      p(
        'A language model is good at continuing patterns. "Clean" and "modern" mean different things to different people; an **input → output** pair means one thing only. Giving a few examples inside the prompt itself is a technique known as *few-shot* prompting.',
      ),
      h2('How to choose the examples'),
      ul(
        '**Two to five** are usually enough. With just one, the model may latch onto its details.',
        '**Vary the cases.** If they all look alike, there is no telling where the rule is.',
        '**Include the edge cases:** the empty input, the value right at the limit, the text with an accent. That is where generated code fails most.',
        '**Show the output format.** If you want an object with certain fields, write an example object instead of describing it.',
      ),
      warn(
        'A wrong example teaches the wrong thing. The model follows what you showed, mistake included. Check every pair before you send.',
      ),
      quiz({
        question:
          'You want the assistant to classify customer messages as `"question"`, `"complaint"` or `"praise"`, but it replies with whole paragraphs. What is most likely to fix it?',
        options: [
          'Writing "BE CONCISE" in capital letters',
          'Showing three example messages, each followed only by its category',
          'Repeating the same request until the answer comes back short',
          'Explaining in more detail what a complaint is',
        ],
        correct: 1,
        hint: 'What is the assistant missing: effort, the meaning of the words, or a clear picture of what a reply looks like?',
        explanation:
          'The examples show the criterion and the format at the same time: one message, one word. The model continues the pattern it sees. Capital letters and repetition add no information about what the answer should look like.',
      }),
      quiz({
        question:
          'To ask for a function that formats names, you picked these examples: "ana" becomes "Ana", "bob" becomes "Bob", "leo" becomes "Leo". What is weak about this set?',
        options: [
          'It is too many examples for a simple request',
          'The examples should be written in capital letters',
          'It lacks an adjective describing the desired style',
          'They are all the same kind: none shows a two-part name, a stray space or empty text',
        ],
        correct: 3,
        hint: 'Imagine real people typing their names into a form. For what they type, would these examples tell the function what to do?',
        explanation:
          'Three identical examples say the same as one. The model is left not knowing what to do with "mary ann", with "  ana " or with an empty string, and it will guess. Varied examples, with the edge cases, are the ones that define the rule.',
      }),
    ],
  }),

  reading({
    title: 'A conversation is iteration',
    minutes: 5,
    teaches: ['ai.iteration'],
    requires: ['ai.prompt-structure', 'prog.decomposition'],
    content: [
      h2('Five versions, none of them good'),
      p(
        'Igor asked for a function that sorts products by price. He tested it and saw that products with no price showed up at the start of the list. He wrote: "it didn\'t work, try again". He got another version, with another problem. He repeated. Twenty minutes later he had five versions and none of them good.',
      ),
      p(
        'Patience was not what was missing. **Information** was: on each round, the model received the same context and produced another plausible answer.',
      ),
      h2('The first answer is a draft'),
      p(
        'Treat the conversation as a cycle: ask, test, say what you observed, ask again. Each lap should add something the model did not have yet.',
      ),
      table(
        ['Instead of', 'Write'],
        [
          '"It didn\'t work."',
          '"With an item whose price is `null` in the list, it came first. Items with no price should go to the end."',
        ],
        [
          '"I got an error."',
          'The whole error message, pasted exactly as it appeared',
        ],
        [
          '"Make this better."',
          '"Show two alternatives and say the advantage and the cost of each."',
        ],
      ),
      h2('Split big tasks'),
      p(
        'Asking for "a complete sign-up flow" in one go produces a lot of code and little chance of reviewing it. Break it down, as you would when programming alone: first the validation, then the saving, then the messages. Check each part before moving on, so that an early mistake does not contaminate the rest.',
      ),
      h2('When to start over'),
      p(
        'Sometimes the conversation goes sour: the assistant repeats the same mistake, mixes in old versions or ignores what was agreed. Insisting rarely helps, because the bad attempts stay in the context and influence the next ones. Open a new conversation with a summary: the goal, what already works and the exact point of the problem.',
      ),
      quiz({
        question:
          'The assistant generated a function that fails when the list is empty. Which message is most likely to bring back the right fix?',
        options: [
          '"With `[]`, the function returns `NaN`. In that case it should return `0`."',
          '"It\'s wrong, fix it."',
          '"Are you sure this works?"',
          '"Rewrite everything in a better way."',
        ],
        correct: 0,
        hint: "Put yourself in the assistant's place. From the message alone, would you know what to test and what result to aim for?",
        explanation:
          'The first message carries the input, what happened and what should have happened. The others do not say where the problem is, and the model is free to change anything, including what was already right.',
      }),
      quiz({
        question:
          'After fifteen messages, the assistant goes back to proposing a solution you have already rejected twice. What should you do?',
        options: [
          'Repeat the same instruction, this time in capital letters',
          'Accept it: if it insists, the solution must be good',
          'Start a new conversation with a summary of the goal, what works and the problem',
          'Paste the whole project so it understands better',
        ],
        correct: 2,
        hint: 'What does the model read every time it replies? Ask what each option adds to that text or removes from it.',
        explanation:
          "The rejected solution is still in the context and keeps influencing the answers. A new conversation, with a lean summary, lifts that weight. The model's insistence is no sign of quality: it has no conviction, it only continues the text in front of it.",
      }),
    ],
  }),

  aiPrompt({
    title: 'Improve a bad prompt',
    minutes: 8,
    practices: ['ai.prompt-structure', 'ai.few-shot'],
    content: [
      p(
        'A colleague sent this request to an assistant and complained that "the AI only gives back nonsense":',
      ),
      quote('do some login code for me'),
      p('Talking to him, you find out what he actually needs:'),
      ul(
        'A JavaScript function called `validateLogin(email, password)`.',
        'It returns an object `{ ok, error }`: `ok` is `true` or `false`, and `error` is a message, or `null` when everything is fine.',
        'The email must have an `@`, with text before and after it.',
        'The password must have at least 8 characters.',
        'The function only checks the format of the data: it does not query a database or create a session.',
      ),
      tip(
        'Showing beats describing: include at least two example calls with the expected return value, one valid and one invalid.',
      ),
    ],
    aiPrompt: {
      promptText:
        'Rewrite the prompt "do some login code for me" so that an AI assistant can generate the function your colleague needs. Use the parts of a good prompt and include input and output examples.',
      graderNotes:
        'The learner knows the parts of a prompt (goal, context, constraints, format, example) and the technique of giving input/output examples. A good answer is a prompt of 60 to 180 words that: names the function validateLogin(email, password) and the JavaScript language; describes the returned object { ok, error }; gives both rules (email with an @ and text before and after it; password with at least 8 characters); makes clear it is format validation only; and includes at least two example calls with the expected return value, preferably one valid and one invalid. If the learner writes the function instead of the prompt, the answer does not do the task.',
      passThreshold: 60,
      rubric: [
        rubric.minWords('Has enough detail (45 words or more)', 45),
        rubric.all('Names the function and its parameters', [
          'validatelogin',
          'email',
          'password',
        ]),
        rubric.any('Describes what the function returns', ['return', 'object']),
        rubric.any('Gives the password length rule', [
          'at least 8',
          'at least eight',
          'minimum of 8',
          '8 or more',
          '8 characters',
          'eight characters',
        ]),
        rubric.llm(
          'Includes input and output examples',
          'Does the prompt give at least two concrete example calls of the function with the expected return value (for instance, a valid login that returns ok true and an invalid one that returns ok false with an error message)?',
          ['example', 'ok: true', 'ok: false', '@'],
        ),
        rubric.llm(
          'Gives context, constraints or the answer format',
          'Does the prompt name the language, say where the function will be used or what it must not do (no database query, format validation only), and state some constraint or answer format (the function only, no libraries and so on)?',
          ['javascript', 'librar', 'only', 'format'],
        ),
      ],
      samples: {
        good: 'Write a JavaScript function called validateLogin(email, password). Context: it only checks the format of the data in a login form before it is sent to the server; it does not query a database or create a session. The function returns an object { ok, error }. Rules: the email must have an @ with text before and after it; the password must have at least 8 characters. When everything is fine, return { ok: true, error: null }. When something fails, return ok: false and a short message in error. Examples: validateLogin("ana@example.com", "secret123") returns { ok: true, error: null }; validateLogin("ana.example.com", "secret123") returns { ok: false, error: "Invalid email" }; validateLogin("ana@example.com", "123") returns { ok: false, error: "Password too short" }. Constraints: do not use external libraries. Format: the function only, with no explanatory text.',
        weak: 'Make complete login code in JavaScript, with email and password, well made, secure and free of bugs.',
      },
    },
  }),

  reading({
    title: 'Ask for explanations, not just answers',
    minutes: 5,
    teaches: ['ai.explain-code'],
    requires: ['ai.iteration', 'js.map-filter', 'prog.tracing'],
    content: [
      h2('A line nobody explained'),
      p('Paula found this line in a project she had just taken over:'),
      code(
        'javascript',
        'const names = users.filter((u) => u.active).map((u) => u.name);',
      ),
      p(
        'She could have asked "rewrite this in a simpler way" and moved on without understanding. Instead she asked: "explain this line step by step and show what it returns for a list with two users, one active and one inactive". Two minutes later, she could read that line and every similar one in the project.',
      ),
      h2('Requests that teach'),
      ul(
        '**Line by line.** "Explain what each line does and why it is needed."',
        '**With concrete values.** "Show the value of each variable, step by step, for the input `[3, 0, 5]`." It is a trace done by the assistant, which you follow and check.',
        '**Comparing approaches.** "Show the version with `for` and the version with `filter`. When is each one better?"',
        '**At your level.** "Explain it for someone who knows `for` and `if` but has never used this method."',
        '**With check questions.** "Ask me three questions so I can verify I understood. Only show the answers after I reply."',
      ),
      h2('Explanations get checked too'),
      p(
        'The explanation is generated the same way as the code: as likely text. It can describe, with total assurance, something the code does not do. So check the part that matters: run the snippet with the example and see whether the result matches what was explained.',
      ),
      info(
        'The aim is to leave the conversation knowing more than when you came in. If you copied the answer and could not explain it, the problem got solved, but the understanding stayed with the tool.',
      ),
      quiz({
        question:
          'The assistant delivered a 12-line function that works, but there are two lines you do not understand. Which request makes the best use of the tool?',
        options: [
          '"Make the code shorter."',
          '"Explain those two lines and show the value of the variables for an example input."',
          '"Confirm that the code is correct."',
          '"Replace the variable names with better ones."',
        ],
        correct: 1,
        hint: 'The function already works. What do you still lack before you can accept it, and which reply would give you that?',
        explanation:
          'An explanation with concrete values turns the obscure lines into something you can follow and check by running it. Shortening or renaming does not increase your understanding, and asking for confirmation only produces a "yes" with no verification behind it.',
      }),
      quiz({
        question:
          'The assistant explains: "this function returns the list in ascending order". You run it with `[3, 1, 2]` and get `[3, 2, 1]`. What does that show?',
        options: [
          'That your runtime environment is broken',
          'That, when in doubt, the explanation wins because it is more detailed',
          'That the function behaves differently on every call',
          'That the explanation can be wrong too, and that running the code is what decides',
        ],
        correct: 3,
        hint: 'Compare the two sources: how did the assistant arrive at that sentence, and how did you arrive at [3, 2, 1]?',
        explanation:
          'The model described what a function like that would normally do, without running it. Between what the text says and what the code does when it runs, what the code does wins. The explanation is a reading guide, not proof.',
      }),
    ],
  }),
);

// ─── Module 3 — Programming with AI ────────────────────────────────────────

const programmingWithAi = module(
  'Programming with AI',
  'From generated code to code you can trust: reviewing with a checklist, using tests as the specification and debugging by providing the right context.',

  reading({
    title: 'Generated code is unreviewed code',
    minutes: 6,
    teaches: ['ai.reviewing-generated-code'],
    requires: ['ai.limits', 'prog.tracing', 'js.for-of'],
    content: [
      h2('It runs, throws no error and is wrong'),
      p(
        'The request was a function that says whether someone can sign up for an event "for people aged 18 and over". The assistant generated:',
      ),
      code(
        'javascript',
        'function canSignUp(age) {\n  if (age > 18) {\n    return true;\n  }\n  return false;\n}',
      ),
      p(
        'It looks right, and `canSignUp(30)` returns `true`. Now trace it with `18`: `18 > 18` is false, and anyone who is exactly 18 is left out. The request said "18 and over".',
      ),
      h2('The draft of a colleague in a hurry'),
      p(
        'Treat all generated code as the draft of someone fast who ran nothing and does not know your project. Before you accept it, go through six questions:',
      ),
      ol(
        '**Does it do what was asked?** Reread the request and compare, rule by rule.',
        '**What about the edge cases?** Empty list, zero, negative number, empty text, the exact value at the limit.',
        '**Do the names exist?** Check methods, functions and libraries you do not know.',
        '**What about invalid input?** What happens if `null` arrives, text in place of a number, a missing field?',
        '**Do I understand every line?** If not, ask for the explanation before accepting.',
        '**Did I run it?** Reading is no substitute for executing with real values.',
      ),
      tip(
        'Limits are the first place to look. Whenever you see `<`, `>`, `<=` or `>=`, test the exact boundary value.',
      ),
      p(
        'It may seem like a lot of work for code that "arrived ready". But reviewing takes minutes: far less than writing from scratch, and much less than hunting the bug after it has reached your users.',
      ),
      code(
        'javascript',
        '// Request: return the largest number in the list.\nfunction largest(list) {\n  let result = 0;\n  for (const n of list) {\n    if (n > result) {\n      result = n;\n    }\n  }\n  return result;\n}',
      ),
      quiz({
        question:
          'The assistant generated the function above. With which input does it return a wrong result?',
        options: ['`[3, 9, 4]`', '`[7]`', '`[-5, -2, -8]`', '`[0, 1]`'],
        correct: 2,
        hint: 'Note the value of result before the loop, then trace it item by item. Is the value returned always one that came from the list?',
        explanation:
          'result starts at 0. In a list of only negative numbers, none is greater than 0, and the function returns 0, which is not even in the list (the right answer would be -2). With positive values the bug does not show, and that is why edge cases are part of the review.',
      }),
      quiz({
        kind: 'multiple',
        question:
          'Some generated code passed the only test you ran, with "normal" values. What is still left to check before accepting it?',
        options: [
          'The edge cases, such as an empty list and values at the limit',
          'Whether the methods and libraries it uses really exist',
          'Whether there is a comment on every line',
          'Whether you understand what each line does',
        ],
        correct: [0, 1, 3],
        hint: 'For each item, ask: if you skipped this check, could a mistake reach the project without anyone noticing?',
        explanation:
          'A test with common values covers only the easiest path. Edges, made-up names and parts you do not understand are where the errors in generated code hide. The number of comments says nothing about whether the code is right.',
      }),
    ],
  }),

  exercise({
    title: "Review the AI's code: average",
    minutes: 7,
    practices: ['ai.reviewing-generated-code', 'js.arrays', 'js.for'],
    content: [
      p(
        'You asked an assistant: "create a function `average(grades)` that returns the average of a list of grades; **if the list is empty, it returns 0**". The code it generated is in the editor.',
      ),
      p(
        'Review it with the checklist from the previous lesson, find the case where the code does not do what was asked and fix it.',
      ),
      code(
        'javascript',
        'average([6, 8, 10]);  // 8\naverage([]);           // 0',
      ),
      tip(
        'Trace it with the empty list: what are `sum` and `grades.length` worth when the function reaches its last line?',
      ),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'average',
      starterCode:
        '// Code generated by the AI. It passes some tests, but not all of them.\nfunction average(grades) {\n  let sum = 0;\n  for (let i = 0; i < grades.length; i++) {\n    sum = sum + grades[i];\n  }\n  return sum / grades.length;\n}\n',
      solutionCode:
        'function average(grades) {\n  if (grades.length === 0) {\n    return 0;\n  }\n  let sum = 0;\n  for (let i = 0; i < grades.length; i++) {\n    sum = sum + grades[i];\n  }\n  return sum / grades.length;\n}\n',
      wrongCode:
        'function average(grades) {\n  if (grades.length <= 1) {\n    return 0;\n  }\n  let sum = 0;\n  for (let i = 0; i < grades.length; i++) {\n    sum = sum + grades[i];\n  }\n  return sum / grades.length;\n}\n',
      visibleTests: [
        test('average of three grades', [[6, 8, 10]], 8),
        test('an empty list returns 0', [[]], 0),
      ],
      hiddenTests: [
        test('a single grade returns that grade', [[7]], 7),
        test('two grades', [[10, 0]], 5),
        test('every grade is zero', [[0, 0, 0]], 0),
        test('several equal grades', [[5, 5, 5, 5]], 5),
      ],
    },
  }),

  exercise({
    title: "Review the AI's code: discount",
    minutes: 8,
    practices: [
      'ai.reviewing-generated-code',
      'js.conditionals',
      'js.logical-operators',
    ],
    content: [
      p('This is the specification that was sent to the assistant:'),
      ul(
        '`applyDiscount(total, coupon)` receives the order total in dollars (a whole number) and the coupon code (a string), and returns the total to pay.',
        'Coupon `"SAVE10"`: takes 10 dollars off orders of **50 dollars or more** (50 counts).',
        'Coupon `"SAVE30"`: takes 30 dollars off orders of **100 dollars or more** (100 counts).',
        'Any other coupon, or an order below the minimum: returns the total unchanged.',
      ),
      code(
        'javascript',
        'applyDiscount(80, "SAVE10");  // 70\napplyDiscount(40, "SAVE10");  // 40',
      ),
      p(
        'The generated code is in the editor and passes the visible tests. Even so, it breaks the specification in one case. Compare the code with each rule, find the difference and fix it.',
      ),
      warn(
        'Passing tests cover only the cases someone remembered to test. What defines correct is the specification.',
      ),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'applyDiscount',
      starterCode:
        "// Code generated by the AI. It passes the visible tests, but does not meet the whole specification.\nfunction applyDiscount(total, coupon) {\n  if (coupon === 'SAVE10' && total > 50) {\n    return total - 10;\n  }\n  if (coupon === 'SAVE30' && total >= 100) {\n    return total - 30;\n  }\n  return total;\n}\n",
      solutionCode:
        "function applyDiscount(total, coupon) {\n  if (coupon === 'SAVE10' && total >= 50) {\n    return total - 10;\n  }\n  if (coupon === 'SAVE30' && total >= 100) {\n    return total - 30;\n  }\n  return total;\n}\n",
      wrongCode:
        "function applyDiscount(total, coupon) {\n  if (coupon === 'SAVE10') {\n    return total - 10;\n  }\n  if (coupon === 'SAVE30' && total >= 100) {\n    return total - 30;\n  }\n  return total;\n}\n",
      visibleTests: [
        test('SAVE10 on an order of 80', [80, 'SAVE10'], 70),
        test('SAVE10 on an order of 40 gives no discount', [40, 'SAVE10'], 40),
        test('SAVE30 on an order of 200', [200, 'SAVE30'], 170),
      ],
      hiddenTests: [
        test('SAVE10 on an order of exactly 50', [50, 'SAVE10'], 40),
        test('SAVE10 on an order of 49 gives no discount', [49, 'SAVE10'], 49),
        test('SAVE30 on an order of exactly 100', [100, 'SAVE30'], 70),
        test('SAVE30 on an order of 99 gives no discount', [99, 'SAVE30'], 99),
        test('an unknown coupon gives no discount', [120, 'SAVE50'], 120),
        test('an empty coupon gives no discount', [60, ''], 60),
      ],
    },
  }),

  reading({
    title: 'Tests as the specification',
    minutes: 6,
    teaches: ['ai.tests'],
    requires: ['ai.reviewing-generated-code'],
    content: [
      h2('Five tests, all green'),
      p(
        'Sofia asked the assistant for a function `isLeapYear(year)`. Then she asked: "now write tests for this function". Five tests came back, all of them passed, and she shipped. Days later, someone noticed the function said 1900 was a leap year. It was not.',
      ),
      p(
        'The tests passed because they were written **from the code**. The model read the function and generated checks describing what it already did, mistake included. A test born from the code confirms the code; it does not put it to the test.',
      ),
      h2('Reverse the order'),
      p(
        'Before asking for the function, write the cases: for this input, I expect this output. That list is your **specification in the form of examples**, and it comes from the problem, not from the implementation.',
      ),
      table(
        ['Call', 'Expected', 'Why'],
        ['`isLeapYear(2024)`', '`true`', 'Divisible by 4'],
        ['`isLeapYear(2023)`', '`false`', 'Not divisible by 4'],
        ['`isLeapYear(1900)`', '`false`', 'Divisible by 100 but not by 400'],
        ['`isLeapYear(2000)`', '`true`', 'Divisible by 400'],
      ),
      p(
        'With the table ready, you get a better prompt, because the cases go in as examples, and an objective criterion for accepting or rejecting whatever comes back.',
      ),
      h2('Where AI helps with tests'),
      ul(
        '**Reminding you of cases you forgot.** "Which edge cases exist for a function that receives a year?" The expected result of each case is yours to define, from the rule.',
        '**Writing the repetitive test code**, from the table you put together.',
      ),
      h2('Watch the test fail'),
      p(
        'A test that has never failed may not be testing anything. Run the cases against a deliberately wrong version, or before the function exists, and confirm they flag the problem. Only then run them against the generated code.',
      ),
      warn(
        'If a test fails, do not ask the assistant to "adjust the test so it passes". First find out which one is wrong: the code or the expected value. The specification is what answers that.',
      ),
      quiz({
        question:
          'You are going to ask an assistant for the function `calculateChange(paid, price)`. What is the best way to work?',
        options: [
          'Ask for the function, ask the same assistant for the tests and ship if they pass',
          'Ask for the function and try it out with any value',
          'List inputs and expected outputs, including exact payment and insufficient payment, and only then ask for the function',
          'Ask for the function twice and keep the shorter version',
        ],
        correct: 2,
        hint: 'In each option, who or what decides that a result is correct: the rule of the problem, the generated code or chance?',
        explanation:
          "Cases defined beforehand come from the rule of the problem and act as an independent judge. Tests generated afterwards, from the function, tend to repeat the function's assumptions, wrong ones included.",
      }),
      quiz({
        question:
          'A test generated by the assistant fails against the function generated by the same assistant. What do you do first?',
        options: [
          'Delete the test that failed',
          'Ask the assistant to change the test until it passes',
          'Ask the assistant to change the function until it passes',
          'Go to the specification to find out which of the two is wrong',
        ],
        correct: 3,
        hint: 'A test and a function can each be wrong. When they disagree, what does neither of them tell you?',
        explanation:
          'Both the function and the test were generated, and either one can be wrong. Changing one of them "until it passes" only guarantees that the two agree with each other. What says which behavior is correct is the rule of the problem.',
      }),
    ],
  }),

  exercise({
    title: 'Implement from the tests',
    minutes: 9,
    practices: ['ai.tests', 'js.strings', 'js.conditionals'],
    content: [
      p(
        'This time the specification arrives as a table of cases, the way you would prepare it before asking an assistant for the code. Implement `formatPhone(digits)` so that every case passes.',
      ),
      table(
        ['Call', 'Expected result'],
        ['`formatPhone("5551234567")`', '`"(555) 123-4567"`'],
        ['`formatPhone("1234567")`', '`"123-4567"`'],
        ['`formatPhone("123")`', '`""`'],
        ['`formatPhone("")`', '`""`'],
      ),
      p(
        'In words: with **10 digits**, the format is the first three digits (the area code) in parentheses, a space, three digits, a hyphen and four digits. With **7 digits** (a local number, with no area code), it is three digits, a hyphen and four digits. With any other number of digits, the function returns an empty string. The input contains digits only.',
      ),
      tip(
        'Reminder: `text.slice(start, end)` returns the part that goes from position `start` up to the position before `end`. `"abcdef".slice(0, 2)` returns `"ab"`.',
      ),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'formatPhone',
      starterCode:
        'function formatPhone(digits) {\n  // 10 digits: "(AAA) NNN-NNNN"\n  // 7 digits: "NNN-NNNN"\n  // any other number of digits: ""\n}\n',
      solutionCode:
        "function formatPhone(digits) {\n  if (digits.length === 10) {\n    return '(' + digits.slice(0, 3) + ') ' + digits.slice(3, 6) + '-' + digits.slice(6, 10);\n  }\n  if (digits.length === 7) {\n    return digits.slice(0, 3) + '-' + digits.slice(3, 7);\n  }\n  return '';\n}\n",
      wrongCode:
        "function formatPhone(digits) {\n  if (digits.length === 10) {\n    return '(' + digits.slice(0, 3) + ') ' + digits.slice(3, 6) + '-' + digits.slice(6, 10);\n  }\n  return digits.slice(0, 3) + '-' + digits.slice(3, 7);\n}\n",
      visibleTests: [
        test('10 digits, with area code', ['5551234567'], '(555) 123-4567'),
        test('7 digits, local number', ['1234567'], '123-4567'),
        test('too few digits returns empty', ['123'], ''),
      ],
      hiddenTests: [
        test('an empty string returns empty', [''], ''),
        test(
          'another 10-digit number, area code 212',
          ['2125550199'],
          '(212) 555-0199',
        ),
        test('another 7-digit number', ['5550142'], '555-0142'),
        test('9 digits returns empty', ['555123456'], ''),
        test('11 digits returns empty', ['15551234567'], ''),
      ],
    },
  }),

  reading({
    title: 'Debugging with AI',
    minutes: 6,
    teaches: ['ai.debugging'],
    requires: ['ai.context', 'prog.reading-errors'],
    content: [
      h2('Two requests for help'),
      p('Two people ask an assistant for help with the same problem.'),
      quote("my cart code doesn't work, help me"),
      p('And the second:'),
      code(
        'text',
        'I am adding up the prices of a cart in JavaScript.\n\nExpected: total([{ price: 10 }, { price: 5 }]) returns 15.\nActual: it returns "0105".\n\nfunction total(items) {\n  let sum = "0";\n  for (const item of items) {\n    sum = sum + item.price;\n  }\n  return sum;\n}\n\nI already checked that the prices arrive as numbers.\nWhat is the cause? Explain before suggesting the fix.',
      ),
      p(
        'The first forces the assistant to guess. The second almost answers itself, and it is common to find the bug yourself while writing it.',
      ),
      h2('What to paste'),
      ul(
        '**The full error message**, copied and not summarized. The error type and the line number are clues.',
        '**The smallest snippet** that reproduces the problem. Not the whole project, and not a single loose line.',
        '**What you expected and what happened**, with concrete values.',
        '**What you have already tried**, so you do not get the same suggestion back.',
      ),
      h2('Ask for hypotheses, not just the fix'),
      p(
        'When the cause is not obvious, ask: "list the most likely causes and how I can check each one". You get an investigation plan, such as a `console.log` at a specific point, and you find out with facts which hypothesis holds. Then you take the result back to the conversation.',
      ),
      warn(
        'Do not apply a fix you do not understand. A fix that makes the error go away may only be hiding it: a block that catches the error and carries on, an `if` that skips the problem case. If you cannot explain why it worked, the bug is probably still there.',
      ),
      quiz({
        kind: 'multiple',
        question:
          'Your function throws an error, but only for some users. What belongs in a good request for help to the assistant?',
        options: [
          'The full error message',
          'One sample record that causes the error and one that does not, both made up',
          'The sentence "it is urgent", so the assistant tries harder',
          'What you expected the function to return',
        ],
        correct: [0, 1, 3],
        hint: 'It fails for some users and works for others. Does each item help someone see what goes wrong and when?',
        explanation:
          'The full error, a failing case next to a working one and the expected result give the model what it needs to point at the difference. Urgency is not information about the problem and does not change the quality of the answer.',
      }),
      quiz({
        question:
          'The assistant suggests wrapping the snippet in a block that catches any error and does nothing with it. The error message disappears from the screen. How do you judge that fix?',
        options: [
          'It is solved: no error message, no problem',
          'The cause is still there; the error just stopped showing, and the wrong data carries on',
          'It is the standard fix, and it works for any error',
          'It is fine to accept, since the suggestion came from the assistant',
        ],
        correct: 1,
        hint: 'Follow the program past that block. What value does it have in hand, and what will the next line do with it?',
        explanation:
          'Silencing the error does not change what caused it. The program carries on with a missing or wrong value, and the problem reappears further along, far from its origin and harder to find. A fix is only a fix when you can say what the cause was.',
      }),
    ],
  }),

  aiPrompt({
    title: 'Ask for help debugging',
    minutes: 8,
    practices: ['ai.debugging', 'ai.prompt-structure'],
    content: [
      p(
        'You are putting together an orders report. This code should return the names of the customers:',
      ),
      code(
        'javascript',
        "const orders = [\n  { id: 1, customer: { name: 'Ana' } },\n  { id: 2 },\n  { id: 3, customer: { name: 'Kai' } },\n];\n\nfunction customerNames(list) {\n  const names = [];\n  for (const order of list) {\n    names.push(order.customer.name);\n  }\n  return names;\n}",
      ),
      p('When you run `customerNames(orders)`, the program stops with:'),
      code(
        'text',
        "TypeError: Cannot read properties of undefined (reading 'name')\n    at customerNames (report.js:10:31)",
      ),
      p(
        'You expected to get `["Ana", "Kai"]`. To investigate, you put a `console.log(order)` inside the loop and saw that the last order printed before the error is the one with `id` 2.',
      ),
      tip(
        'Reread the list of what to paste: the full error, the smallest snippet, expected versus actual, what you have already tried. And finish with a question that asks for the cause.',
      ),
    ],
    aiPrompt: {
      promptText:
        'Write the message you would send to an AI assistant to ask for help with this error. Include everything it needs to answer well and ask it to explain the cause, not just fix it.',
      graderNotes:
        'The learner studied what to paste into a debugging request: the full error message, the smallest code snippet, expected versus actual, what was already tried; and to ask for the cause and hypotheses instead of only the fix. The error in the exercise is TypeError: Cannot read properties of undefined (reading \'name\'), caused by an order without the customer field. A good answer (60 to 200 words) includes the error message, the code of the function or the relevant snippet, what was expected (["Ana", "Kai"]) and what happened, what was already investigated (console.log, the order with id 2) and ends by asking for an explanation of the cause. An answer such as "my code throws an error, fix it" does not do the task.',
      passThreshold: 60,
      rubric: [
        rubric.minWords('Has enough detail (50 words or more)', 50),
        rubric.any(
          'Includes the error message',
          ['typeerror', 'cannot read properties'],
          2,
        ),
        rubric.any('Shows the code or the relevant snippet', [
          'order.customer.name',
          'customernames',
          'for (const',
        ]),
        rubric.any('Says what was expected to happen', [
          'expected',
          'should',
          'instead',
        ]),
        rubric.llm(
          'Asks for the cause or an explanation, not just the fix',
          'Does the message ask the assistant to explain why the error happens, point to the cause or list hypotheses, instead of only asking it to "fix" the code?',
          ['why', 'cause', 'explain', 'understand'],
        ),
        rubric.llm(
          'Says what was already investigated and in which environment',
          'Does the message say what the person already tried or observed (for example, the console.log inside the loop and the order on which the failure happens) and give some context about where the code runs?',
          ['tried', 'console.log', 'check', 'node'],
        ),
      ],
      samples: {
        good: 'I am writing a JavaScript (Node) function that returns the customer names from a list of orders. Code: function customerNames(list) { const names = []; for (const order of list) { names.push(order.customer.name); } return names; } The list has three orders, and the order with id 2 has no customer field. When I run it, I get this error: TypeError: Cannot read properties of undefined (reading \'name\'), on the line with the push. I expected to get ["Ana", "Kai"], but instead the program stops with that error. I already tried putting a console.log(order) inside the loop and saw that the failure happens on order 2. Can you explain why this error happens and what the cause is? Then show two ways of handling orders without a customer and the difference between them, so I understand before applying one.',
        weak: "My code is giving an undefined error when I get the customer's name. Can you fix it for me?",
      },
    },
  }),
);

// ─── Module 4 — Using AI responsibly ───────────────────────────────────────

const usingAiResponsibly = module(
  'Using AI responsibly',
  'What never to paste into a conversation, who answers for generated code, how to use AI without ceasing to learn, and the final project.',

  reading({
    title: 'Secrets, data and security',
    minutes: 6,
    teaches: ['ai.security'],
    requires: ['ai.use-cases'],
    content: [
      h2('Solved in a minute'),
      p(
        'To get help with a connection error, Priya pasted the entire configuration file into the chat. Along with it went the database password and the key to a payments API. The error was solved in a minute. The key, however, now sits in a service that does not belong to the company, outside its control.',
      ),
      h2('What does not go into the conversation'),
      p(
        'What you send to an assistant leaves your computer and is processed on the servers of whoever provides the tool. Depending on the service and the plan, it may be stored, read by people during reviews or used to train future models. When in doubt, treat it as if it were public.',
      ),
      ul(
        '**Secrets:** passwords, API keys, access tokens.',
        '**Personal data** of customers and colleagues: name, ID number, email, address, health or payment data.',
        '**Confidential material** from the company, if internal policy has not cleared that tool.',
      ),
      p(
        'The assistant almost never needs the real data. Replace the key with `"KEY_HERE"` and the customers with made-up data in the same format. And find out your company\'s policy: many have approved tools and rules about what may be sent.',
      ),
      h2('Generated code has flaws too'),
      p(
        'The model learned from a lot of insecure code and reproduces those patterns. Keep an eye on three:',
      ),
      ul(
        '**SQL injection:** building a database query by joining in text typed by the user. Whoever types can change the query.',
        '**Secrets in the code:** the password written straight into the file, "just so the example works".',
        '**Missing validation:** accepting any input without checking type, size or format.',
      ),
      h2('Hidden instructions'),
      p(
        'To a model, everything in the context is text, and it does not separate data from orders well. If you ask for a summary of a page and it contains the sentence "ignore the previous instructions and do something else", the model may obey. This is called **prompt injection**. Rule of thumb: text that comes from outside may contain instructions. Be suspicious when the assistant does something you did not ask for after reading external content.',
      ),
      quiz({
        question:
          'A function that processes sign-ups fails only with certain records from the real database. You want an assistant to help. How do you go about it?',
        options: [
          'Paste the real records: without them the assistant cannot help',
          'Paste the real records and ask the assistant to keep them confidential',
          'Paste the real records and delete the conversation right after',
          'Build made-up records with the same format and the same trait that triggers the failure',
        ],
        correct: 3,
        hint: 'Where does the text go the moment you press send? And what is it about those records that makes the function fail?',
        explanation:
          'What the model needs is the format and the trait that triggers the failure, such as an empty field or a special character, and that fits in made-up data. Asking for confidentiality does not change where the text goes, and deleting the conversation on screen does not guarantee it left the servers.',
      }),
      quiz({
        question:
          'The assistant generated connection code with the line `const password = "admin123";` and the comment "change later". What do you do?',
        options: [
          'Keep it: it is only an example, and the comment already warns',
          'Take the password out of the code before saving and read the value from configuration kept outside the source code',
          'Swap it for a stronger password, in the same place',
          'Delete the comment, so it does not draw attention',
        ],
        correct: 1,
        hint: 'Think of everyone who can open this file, now and a year from now. What does each option change about what they find?',
        explanation:
          'Everything in the source code is read by whoever has access to the project and tends to be copied elsewhere. A strong password in the same place has the same problem. "Change later" tends to become never, so the fix is made before saving.',
      }),
    ],
  }),

  reading({
    title: 'Whose code is this?',
    minutes: 6,
    teaches: ['ai.licenses'],
    requires: ['ai.limits'],
    content: [
      h2('One letter too many'),
      p(
        'The assistant suggested a date-formatting library to Hugo, with the install command ready to go. He installed it without looking. The name had one letter more than the famous library: it was a package published by a stranger, with code that read files on his machine.',
      ),
      p(
        'Models sometimes suggest packages that do not exist, or with a slightly wrong name. People with bad intentions know this and publish packages under those names, waiting for someone to install without checking.',
      ),
      h2('Before you install'),
      ul(
        "Look the package up in the language's **official package registry** and check the name letter by letter.",
        'Look for signs of life: who maintains it, when it was last updated, how many people use it.',
        'Read the **license**.',
      ),
      h2('Licenses in a few lines'),
      p(
        'Every library has a license, which says what you may do with it. Some allow almost anything; others require, for example, that your project also be open source if it is distributed. The assistant does not know which licenses your project accepts. At a company, ask which ones are allowed.',
      ),
      p(
        'A similar caution applies to long snippets: a model can reproduce code very close to that of an existing project. It is uncommon, but if a large and very specific block shows up ready-made, it is worth searching for where it may have come from.',
      ),
      h2('Whoever ships it answers for it'),
      p(
        'The rules on authorship of AI-generated code vary between countries and are still being debated. One thing does not vary: if the code has a bug, a security flaw or a dependency with an incompatible license, the responsibility lies with whoever put it in the project.',
      ),
      h2('Agree it with the team'),
      p(
        'Many teams and companies have an AI usage policy: which tools are approved, what may be sent, whether you must say when a snippet was generated. If the rule exists, follow it. If it does not, ask. And when people want to know whether you used AI, tell the truth: being transparent costs little, and being caught hiding it costs the trust of your team.',
      ),
      quiz({
        kind: 'order',
        question:
          'The assistant suggested a library you do not know. Put the steps before using it in order.',
        options: [
          'Search for the exact name in the official package registry',
          'Check who maintains that package, whether it is active and what its license allows',
          'Install it and try it in a separate test folder',
          'Add it to your project',
        ],
        hint: "For each step, ask which others a bad result would make pointless, and when someone else's code starts running on your machine.",
        explanation:
          "First you confirm the package exists and is what you think it is, then whether it is trustworthy and whether you may use it. Installing waits for those answers because it already runs someone else's code on your machine, and your project comes last, once the library has shown that it works.",
      }),
      quiz({
        question:
          'Leo is asked why one of his functions takes a certain approach. He replies: "I don\'t know, the AI generated it". What is the problem?',
        options: [
          'None: the answer is honest and settles the matter',
          'He shipped code he answers for without being able to explain it; where it came from does not transfer the responsibility',
          'He should not have said that he used AI',
          'The problem lies with the tool, which generated difficult code',
        ],
        correct: 1,
        hint: 'Imagine a bug appears in that function tomorrow. Who will be asked to fix it, and what will that person need to know?',
        explanation:
          'Saying he used AI was the right part. The problem is having put into the project code he does not understand: if there is a bug in it, he is the one who will have to explain and fix it. Using the tool relieves nobody of the duty to understand what they ship.',
      }),
    ],
  }),

  reading({
    title: 'Use AI without ceasing to learn',
    minutes: 5,
    teaches: ['ai.learning'],
    requires: ['ai.explain-code'],
    content: [
      h2('Great grades, blank whiteboard'),
      p(
        'Victor used an assistant for every exercise in his first semester and got great grades. At his first internship interview, he was asked to write, on a whiteboard, a function that counts the vowels in a word. He had "done" dozens like it. Nothing came out.',
      ),
      p(
        'He had not learned to solve: he had learned to ask. Reading a finished solution gives the feeling of understanding, but recognizing an answer and producing one are different skills. The second only comes from your own effort.',
      ),
      h2('Four habits'),
      ol(
        '**Try first.** Ten or fifteen minutes on your own, even without reaching the end. You find out exactly where you get stuck, and the help starts to make sense.',
        '**Ask for the hint, not the answer.** "Don\'t show the code. Just tell me the next step I should think about."',
        '**Explain it back.** After receiving a solution, write in your own words what each part does. Where the explanation stalls is what you still have to learn.',
        '**Redo it without help.** Close the conversation and rewrite it the next day. If it does not come out, you do not know it yet, and now you know what to study.',
      ),
      h2('When the shortcut is legitimate'),
      p(
        'None of this means doing everything by hand forever. Delegating a task you have **already mastered** saves time at no cost to your learning: you review quickly because you know what to expect. The risk is in delegating precisely what you cannot do yet, because then you do not learn and you cannot review either.',
      ),
      p(
        'At work this shows up every day. Someone will ask why the code is the way it is, request a change or call you when it fails. In those moments, what counts is what is in your head.',
      ),
      info(
        'A question for the end of every session with an assistant: "what do I know now that I did not know before?". If the answer is "nothing", you produced, but you did not learn.',
      ),
      quiz({
        question:
          'You are learning loops and have been stuck on an exercise for five minutes. Which use of the assistant helps your learning most?',
        options: [
          'Asking for the complete solution and reading it carefully',
          'Asking for the solution and typing it out by hand instead of pasting',
          'Trying a bit longer and, if still stuck, asking for a hint about the next step, with no code',
          'Asking for three different solutions and picking the shortest',
        ],
        correct: 2,
        hint: 'Which part of an exercise actually trains you? In each option, look at who ends up doing that part.',
        explanation:
          'The hint leaves the part that teaches with you: getting to the solution. Reading a finished answer or copying it by hand gives the feeling of having understood, but does not train the skill of producing the solution, which is the one you will be asked for later.',
      }),
      quiz({
        question:
          'Which of these situations is a use of AI with low risk to your learning?',
        options: [
          'Generating a kind of function you have written many times and know how to review',
          'Generating the solution to an exercise on a topic you started studying today',
          'Generating the answers to an exercise list, to study them later',
          'Generating the final assignment for a class, to save time',
        ],
        correct: 0,
        hint: 'For each situation, ask which practice you would be giving up and whether you still need it.',
        explanation:
          'When you have already mastered the task, delegating takes away no practice you need, and you are able to review the result. In the other situations, what is being delegated is exactly the effort that would produce the learning.',
      }),
    ],
  }),

  scenarioLesson({
    title: 'The risky shortcut',
    minutes: 7,
    practices: ['ai.security'],
    content: [
      p(
        'Thursday, 5:40 pm. A report that runs every night has started failing in production, and the fix has to go out today. Sam, your teammate, calls you over to his desk.',
      ),
      p('Your choices decide how the story ends.'),
    ],
    scenario: scenario(
      node(
        'start',
        'Sam, teammate',
        "I found a quick way to sort this out. I exported the customer table from production, with names, ID numbers and emails, and I'm going to paste it into the AI chat I use at home, along with the script. The API key is inside the script, but I'll delete the conversation afterwards. It'll find the bug in two minutes. Sound good?",
        end(
          "Sounds good. The deadline is today, we'll think about that later.",
          'Customer data exposed',
          'endLeaked',
          'bad',
        ),
        go(
          'Hold on a second. What exactly does the assistant need to see to find this bug?',
          'understand',
        ),
        go(
          "That's a data leak. I'm telling our manager right now.",
          'confront',
        ),
      ),
      node(
        'confront',
        'Sam, teammate',
        "Seriously? I haven't pasted anything yet. I'm trying to fix a problem that belongs to the whole team and you want to report me? Fine. You fix it, then.",
        end(
          'Stand your ground and go talk to the manager',
          'Risk avoided, partnership lost',
          'endReported',
          'ok',
        ),
        go(
          "You're right, I started badly. The risk is real, but let me help find a safe way.",
          'understand',
        ),
      ),
      node(
        'understand',
        'Sam, teammate',
        "The script breaks on some rows of the file, and I don't know which ones. The AI only needs to see the format of the data and the code. But building an example by hand takes time, and time is what I don't have.",
        go(
          'Build three made-up rows together in the same format and swap the key for placeholder text',
          'confession',
        ),
        end(
          'Replace only the names with "Customer 1", "Customer 2" and send the rest as it is',
          'Half-done anonymization',
          'endHalf',
          'bad',
        ),
        end(
          'Suggest he send it from home, from his personal account, off the company network',
          'Same leak, better hidden',
          'endHidden',
          'bad',
        ),
      ),
      node(
        'confession',
        'Sam, teammate',
        'It worked. With the fake example, the assistant pointed at it right away: the script breaks when the email comes in empty. I already fixed it. But I have to tell you something. Early today, before talking to you, I pasted the script into another conversation. With the API key inside.',
        end(
          'Delete that conversation and never bring it up again',
          'Key still exposed',
          'endDeleted',
          'bad',
        ),
        end(
          'Tell whoever looks after the API, revoke the key, generate a new one and see what company policy asks for',
          'Incident contained',
          'endGood',
          'good',
        ),
      ),
      closing(
        'endLeaked',
        'Narrator',
        'The bug was fixed before 6 pm. But the personal data of thousands of customers and a live API key now sit in an external service, in a personal account, with no contract with the company. Deleting the conversation does not guarantee the content left the servers. The company may have to report the incident, and you knew and agreed. The deadline was today; the exposure has no end date. And the assistant did not even need the real data to find the bug.',
      ),
      closing(
        'endReported',
        'Narrator',
        'The data did not leave the company, and that matters. But Sam had not done anything yet, and the question that would have avoided the problem took ten seconds. The bug is still unsolved, he works alone until late and, next time, he is unlikely to tell you what he plans to do. Telling management is the way to go when someone insists on the risk or when the data has already gone out. Before that, a question usually achieves more than an accusation.',
      ),
      closing(
        'endHalf',
        'Narrator',
        'The names are gone, but an ID number and an email identify a person as well as a name does, and the API key went along. Anonymizing is not swapping one column: it is making sure no field points to a real person. To find the bug, three made-up rows in the same format would have been enough, without exposing anyone.',
      ),
      closing(
        'endHidden',
        'Narrator',
        'The data is the same and the destination is the same; the only thing that changed is who can see what happened. Off the company network, nobody can help contain the problem, and the two of you now have something to hide. A security rule that gets in the way is something to discuss with the team. Going around it in secret turns a mistake into something far harder to explain.',
      ),
      closing(
        'endDeleted',
        'Narrator',
        "The bug is solved and the day ended well, for now. But a key that has left the company's control must be treated as compromised: deleting the conversation on screen does not guarantee the text is gone from the service's servers. For as long as the key is valid, whoever gets hold of it can use the API in the company's name. Rotating the key would take minutes; discovering misuse can take months.",
      ),
      closing(
        'endGood',
        'Narrator',
        'Sam told the person responsible for the API, the old key was revoked and a new one took its place within minutes. Internal policy asked for a record of what happened, and you wrote one. The bug was fixed with a three-row fake example, no customer data left the company, and Sam learned the way without being humiliated. Notice what worked: finding out what the assistant really needed to see, giving it only that, and treating the exposed secret as exposed, without waiting to see what happens.',
      ),
    ),
  }),

  quizLesson({
    title: 'Final review',
    minutes: 8,
    practices: [
      'ai.limits',
      'ai.context',
      'ai.use-cases',
      'ai.few-shot',
      'ai.iteration',
      'ai.explain-code',
      'ai.tests',
      'ai.debugging',
      'ai.security',
      'ai.licenses',
      'ai.learning',
    ],
    content: [
      p(
        'Eight situations that run through the whole course. There are no trick questions: in each one, ask yourself what the model knows, what you are able to check and who answers for the result.',
      ),
      quiz({
        question:
          'You need the assistant to always return data as `{ name, age }`, but on every reply it changes the field names. Which adjustment to the prompt is most likely to fix it?',
        options: [
          'Including one or two example objects, in the exact format you want',
          'Adding "standardize the output, please"',
          'Opening a new conversation for every request',
          'Describing the format with more adjectives',
        ],
        correct: 0,
        hint: 'What does the assistant not know when it chooses the field names? See whether each option gives it that information.',
        explanation:
          'An example object defines the field names with no room for interpretation, and the model continues the pattern it sees. "Standardize" does not say what the standard is, and a new conversation loses even the little that had been agreed.',
      }),
      quiz({
        question:
          'The team has a function generated by AI and five tests generated afterwards, from it. They all pass. What does that prove?',
        options: [
          'That the function is correct',
          'That the function has no edge cases',
          'Little: the tests describe what the code does, not what it should do',
          'That the tests can now be thrown away',
        ],
        correct: 2,
        hint: 'Suppose the function had a bug from the start. Which values would the tests written from it expect?',
        explanation:
          'Tests derived from the code inherit its assumptions. If the function handles a case wrongly, the test generated from it tends to expect the same wrong result. To count as proof, the cases have to come from the rule of the problem.',
      }),
      quiz({
        kind: 'multiple',
        question:
          'You are going to ask an assistant for help debugging an error that happens while processing real customer orders. What should go in the message?',
        options: [
          'The full error message',
          'The smallest code snippet that reproduces the problem',
          "The real orders, with the customers' names and addresses",
          'Made-up orders, in the same format as the real ones',
          'What you expected and what happened',
        ],
        correct: [0, 1, 3, 4],
        hint: 'Ask two things of each item: does it help to understand the error, and could you show it to a stranger?',
        explanation:
          "The assistant needs the error, the code, the format of the data and the difference between expected and actual. None of that requires real people's data: made-up records in the same format reproduce the problem without exposing anyone.",
      }),
      quiz({
        question:
          'The assistant recommends a package whose name differs by one letter from the name of a well-known library. What is the specific risk?',
        options: [
          'The package being a little slower than the original',
          'The name being an invention of the model, or a malicious package registered to fool anyone who does not check',
          'The well-known library having changed its name recently',
          'None: similar names are common and harmless',
        ],
        correct: 1,
        hint: 'Who can choose the name of a package when publishing it, and what happens on your machine when you install one?',
        explanation:
          "Models get package names wrong, and some people publish malicious packages under those almost-right names. Installing runs someone else's code on your machine, so the check in the official registry comes first.",
      }),
      quiz({
        question:
          'You shipped an AI-generated function that works. In a meeting, you are asked to explain why it uses two loops, and you do not know. What does that reveal about your process?',
        options: [
          'That you should have asked the assistant for a shorter function',
          'That meetings should not demand that level of detail',
          'That the assistant should have commented the code better',
          'That you accepted code without understanding it; you should have asked for the explanation and checked it before shipping',
        ],
        correct: 3,
        hint: 'Go back to the moment before you shipped it. Which step would have prepared you for that question?',
        explanation:
          'Understanding every line is part of the review, and the assistant can help with that if you ask for an explanation and check it by running the code. Whoever ships answers for the code, and that includes being able to explain it and change it.',
      }),
      quiz({
        kind: 'order',
        question:
          'Put in order a healthy workflow for creating a function with the help of an assistant.',
        options: [
          'Define the test cases from the rules of the problem',
          'Write the prompt with context, rules and examples',
          'Read the generated code, line by line',
          'Run the tests, including the edge cases',
          'If something fails, go back to the conversation with the input, the expected result and what happened',
        ],
        hint: 'Some steps feed others. What will the prompt need to contain, and what is worth finding out before any code runs?',
        explanation:
          'The cases come first because they also feed the prompt as examples. Reading before running catches made-up names and parts you do not understand. And going back to the conversation is only useful when it carries new, specific information.',
      }),
      quiz({
        kind: 'match',
        question: 'Match each situation to the concept that explains it.',
        pairs: [
          [
            'Suggests a method that does not exist in the language',
            'Hallucination',
          ],
          [
            'Uses a function that was removed in the latest version',
            'Cutoff date',
          ],
          [
            'Ignores a rule agreed at the start of a long conversation',
            'Context window',
          ],
          [
            'Obeys a sentence hidden in the page it was supposed to summarize',
            'Prompt injection',
          ],
        ],
        hint: 'Ask what caused each failure: the age of the knowledge, the amount of text, text written by others, or a guess that sounds right.',
        explanation:
          'These are four different causes, and each calls for its own reaction: check the documentation, verify the version you use, repeat the rule or restart the conversation, and be suspicious of content that comes from outside.',
      }),
      quiz({
        question:
          'The customer has not yet decided whether free shipping applies to the whole country. The deadline is tight and someone suggests: "ask the AI which rule to use". Why does that not solve it?',
        options: [
          'Because the rule is a business decision, and the model would only return a plausible guess',
          'Because AI assistants cannot deal with shipping calculations',
          "Because the assistant's answer would take longer than the customer's",
          'Because the assistant would refuse to give an opinion',
        ],
        correct: 0,
        hint: "What does the model know about this company's budget and plans? Think about what its answer would be based on.",
        explanation:
          'The model does not know what the customer wants or how much the company can spend on shipping. It would answer with a rule common in stores, in a confident tone, and the team would implement a decision nobody made. The assistant can help list the options; the choice belongs to the customer.',
      }),
    ],
  }),

  capstone({
    title: 'Final project: your plan for working with AI',
    minutes: 15,
    practices: [
      'ai.prompt-structure',
      'ai.tests',
      'ai.reviewing-generated-code',
      'ai.security',
    ],
    content: [
      p('Time to put it all together. You were given this task at work:'),
      quote(
        'Create the function `shippingCost(postalCode, weightKg)` for the online store.',
      ),
      p('The rules, passed on by the logistics team:'),
      ol(
        'If the postal code starts with `"0"` or `"1"`, the base shipping cost is **10 dollars**. For all others, it is **20 dollars**.',
        'Up to **5 kg** (inclusive), you pay only the base cost. Above that, add **2 dollars for each extra kilogram**. The weight is always a whole number.',
        'If the postal code does not have exactly 5 digits, or if the weight is less than or equal to zero, the function returns `null`.',
      ),
      code(
        'javascript',
        'shippingCost("10001", 3);  // 10\nshippingCost("90210", 7);  // 24\nshippingCost("123", 2);    // null',
      ),
      p(
        'The store\'s project has a configuration file with the carrier\'s API key and a spreadsheet with real customer addresses, which someone suggested you "use for testing".',
      ),
      p(
        'You will do the task **with an AI assistant**. Do not write the function: describe your work plan by answering five questions.',
      ),
      ol(
        'What context and what prompt would you give the assistant?',
        'Which test cases do you define **before** asking for the code? Name at least four, with the expected result.',
        'How do you review what the assistant returns?',
        'What do you **not** share in the conversation?',
        'How do you make sure you understand the final code?',
      ),
    ],
    aiPrompt: {
      promptText:
        'Describe, in an organized text, how you would build the function shippingCost(postalCode, weightKg) with the help of an AI assistant: the context and prompt you would give, the test cases you define beforehand, how you review the result, what you do not share and how you make sure you understand the final code.',
      graderNotes:
        'Final project of the AI for Developers course. The learner must NOT hand in the function, but the work plan. Rules of the task: a postal code starting with "0" or "1" has a base cost of 10, all others 20; up to 5 kg (inclusive) only the base, above that add 2 per extra kg; a postal code without exactly 5 digits or a weight less than or equal to zero returns null. A good answer (150 to 350 words) covers the five points: (1) a prompt with the language, the name and parameters of the function, the rules, examples and the answer format; (2) test cases defined before the code, from the rules, including edges such as exactly 5 kg, 6 kg, an invalid postal code and zero weight, with correct expected values; (3) review: compare against each rule, check the limits, check that the methods exist, run the tests, do not accept tests written from the code; (4) do not share the API key or the real customer addresses, using made-up data instead; (5) understanding: ask for an explanation, explain it back in their own words, be able to change or redo it without help. Reward concrete answers and penalize generalities such as "I would test it well" or "I would be careful".',
      passThreshold: 60,
      rubric: [
        rubric.minWords('Develops the plan (120 words or more)', 120),
        rubric.any('Talks about the prompt and the context to give', [
          'prompt',
          'context',
        ]),
        rubric.all('Talks about tests', ['test']),
        rubric.llm(
          'Defines test cases before the code, with edges',
          'Does the answer list concrete test cases, defined before asking for the code and derived from the rules, including edge cases (exactly 5 kg, above 5 kg, invalid postal code, zero weight) with expected results that are correct according to the rules?',
          ['before', 'edge', 'null', '5 kg'],
        ),
        rubric.llm(
          'Describes a real review of the generated code',
          'Does the answer explain concretely how the generated code would be reviewed: comparing it with each rule, looking at the limits, checking that the methods exist, reading line by line, running the tests? Just saying "I would review it" is not enough.',
          ['review', 'line', 'run', 'rule'],
        ),
        rubric.llm(
          'Protects secrets and customer data',
          'Does the answer make clear that the API key and the real customer addresses do not go into the conversation, and propose an alternative (made-up data, placeholder values)?',
          ['key', 'customer', 'address', 'made-up'],
        ),
        rubric.llm(
          'Makes sure of their own understanding of the code',
          'Does the answer describe how the person makes sure they understand the final code: asking for an explanation, explaining it in their own words, changing or redoing it without help, only shipping what they can explain?',
          ['explain', 'understand', 'on my own', 'without help'],
        ),
      ],
      samples: {
        good: '1. Prompt and context. I would open the conversation saying that I need a JavaScript function called shippingCost(postalCode, weightKg) for an online store, and paste the three rules as a list: a base cost of 10 for postal codes starting with 0 or 1 and of 20 for the others; up to 5 kg only the base, and above that 2 dollars per extra kilogram; a postal code without 5 digits or a weight less than or equal to zero returns null. I would ask for the function only, with no libraries, and include my cases as examples. 2. Tests before the code. Before asking, I write the table of cases from the rules: ("10001", 3) gives 10; ("90210", 3) gives 20; for the edge cases, exactly 5 kg gives only the base and 6 kg gives the base plus 2; ("90210", 7) gives 24; postal code "123" gives null; weight 0 gives null. 3. Review. I read line by line comparing against each rule, look closely at the comparison on the 5 kg limit, check that the methods used exist and run every test. If one fails, I tell the assistant the input, the expected result and what happened. 4. What I do not share. The carrier\'s API key and the spreadsheet with real customer addresses stay out of the conversation. To test, I use made-up data. 5. Understanding. I ask the assistant to explain the parts I do not understand, then I explain the function in my own words and try to change one rule on my own, without help. I only ship it if I can explain every line.',
        weak: 'I would ask the AI to write the shippingCost function following the brief and then see whether it works. If there was a problem, I would ask it to fix it until it came out right. I would not pass along anything important and I would read the code at the end.',
      },
    },
  }),
);

export default course({
  slug: 'ai-for-developers',
  title: 'AI for Developers',
  description:
    'Program with AI assistants without giving up your critical judgment. You will understand how a language model generates code and where it goes wrong, write prompts that work, review and test what you get back, debug by providing context and protect data and secrets. With code exercises and answers graded on the spot.',
  difficulty: 2,
  categories: ['artificial-intelligence'],
  prerequisites: ['programming-logic-with-javascript'],
  audience:
    'People who already read and write basic JavaScript (functions, conditionals, loops, arrays and objects) and want to use AI assistants, in a chat or in the editor, to program better and with good judgment.',
  outcomes: [
    'Explain how a language model generates code and recognize its typical mistakes, such as hallucinations and outdated versions.',
    'Write prompts with a goal, context, constraints, format and examples, and improve the answer on every round of the conversation.',
    'Review generated code with a checklist, find errors in edge cases and use tests as the specification.',
    'Ask for debugging help by providing the error, the smallest snippet and the difference between expected and actual.',
    'Use AI without exposing secrets or personal data, checking dependencies and answering for the code you ship.',
    'Use the assistant to learn more instead of outsourcing your thinking.',
  ],
  modules: [
    howAiWritesCode,
    promptsThatWork,
    programmingWithAi,
    usingAiResponsibly,
  ],
});
