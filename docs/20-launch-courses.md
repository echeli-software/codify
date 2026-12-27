# 20 — Launch courses

> Generated from `tools/content/courses/*.mjs` by `node tools/scripts/seed-launch-courses.mjs --plan`. Do not edit by hand: change the course files and regenerate. `--check` fails when this file is stale.

The first courses of the catalog. They are written in English (en-US, the source) and translated to pt-BR; this plan shows the English source. They are created through the admin API by `tools/scripts/seed-launch-courses.mjs`; see [How it is checked](#how-it-is-checked) and [Running the seed](#running-the-seed).

## Catalog

| #   | Course                                                                    | Category                | Level | Lessons | Time       | Needs first                       |
| --- | ------------------------------------------------------------------------- | ----------------------- | ----- | ------- | ---------- | --------------------------------- |
| 1   | [Programming Logic with JavaScript](#1-programming-logic-with-javascript) | Programming             | 1/5   | 39      | 4 h 14 min | —                                 |
| 2   | [Python Fundamentals](#2-python-fundamentals)                             | Programming             | 2/5   | 30      | 3 h 18 min | Programming Logic with JavaScript |
| 3   | [Git and GitHub in Practice](#3-git-and-github-in-practice)               | Programming             | 1/5   | 20      | 2 h 16 min | —                                 |
| 4   | [AI for Developers](#4-ai-for-developers)                                 | Artificial Intelligence | 2/5   | 24      | 2 h 40 min | Programming Logic with JavaScript |
| 5   | [Communication and Teamwork for Devs](#5-communication-for-devs)          | People Skills           | 1/5   | 22      | 2 h 32 min | —                                 |
| 6   | [Tech Career: From Your First Job to Your First Year](#6-tech-career)     | Career                  | 1/5   | 25      | 2 h 42 min | —                                 |

### Learning paths

- **Starting from zero** — people who have never programmed: Programming Logic with JavaScript → Git and GitHub in Practice → Python Fundamentals
- **Programming with AI** — people who already write code and want to use AI with judgement: Programming Logic with JavaScript → AI for Developers
- **First job** — people getting ready for the job market: Git and GitHub in Practice → Tech Career: From Your First Job to Your First Year → Communication and Teamwork for Devs

### What each course owns

Each concept is taught in exactly one lesson of the catalog. Where two courses touch the same subject, this is the split:

- **What a variable, a condition, a loop and a function are** is taught once, in Programming Logic with JavaScript. Python Fundamentals assumes it and teaches how Python writes them, plus what is specific to Python (slicing, tuples, dictionaries, sets, comprehensions, exceptions, modules).
- **Commit messages and pull-request mechanics** belong to Git and GitHub in Practice. **Reviewing code and giving or receiving feedback** belong to Communication and Teamwork for Devs.
- **Writing prompts and judging generated code** belong to AI for Developers. The other courses use AI-graded answers as an assessment format but do not teach prompting.
- **Asking for help, async writing, conflict and negotiation of deadlines** belong to Communication. Tech Career covers the hiring process, the offer negotiation and the first 90 days, and points to feedback as a habit without teaching the technique.
- **Portfolio and README** belong to Tech Career; the Git course teaches the repository mechanics they rely on.

## 1. Programming Logic with JavaScript

<a id="1-programming-logic-with-javascript"></a>

`programming-logic-with-javascript` · level 1/5 · 39 lessons · 4 h 14 min

Learn to program from scratch. In short lessons you will understand how a computer follows instructions and write your first functions in JavaScript: variables, decisions, loops, lists and objects, always practicing with exercises that are graded on the spot.

**For whom:** People who have never programmed, or who tried and got stuck. No prior knowledge is needed beyond using a computer or a phone.

**Needs first:** nothing — starts from zero.

**By the end the learner can:**

- Turn a problem into a sequence of steps (an algorithm) before writing code.
- Write JavaScript functions with variables, conditionals and loops.
- Work with text, lists (arrays) and objects.
- Read error messages and investigate why some code does not do what it should.

**Lesson mix:** 18 × Reading, 17 × Exercise, 3 × Quiz, 1 × Final project. Free preview: the first module.

### 1.1 First steps (free)

From "what is programming" to writing and testing your first function: values, variables, operators and functions.

| Lesson                          | Type     | Min | Teaches                         | Practises / builds on                                                                     |
| ------------------------------- | -------- | --- | ------------------------------- | ----------------------------------------------------------------------------------------- |
| What programming is             | Reading  | 5   | `prog.algorithm` `prog.program` | —                                                                                         |
| Values and types                | Reading  | 5   | `js.basic-types`                | `prog.program`                                                                            |
| Variables: let and const        | Reading  | 6   | `js.variables`                  | `js.basic-types`                                                                          |
| Operators and expressions       | Reading  | 5   | `js.arithmetic-operators`       | `js.variables`                                                                            |
| Functions: a recipe with a name | Reading  | 7   | `js.functions`                  | `js.arithmetic-operators` `prog.algorithm`                                                |
| Your first function: double     | Exercise | 5   | —                               | `js.functions` `js.arithmetic-operators`                                                  |
| Splitting the bill              | Exercise | 6   | —                               | `js.functions` `js.arithmetic-operators` `js.variables`                                   |
| Review: first steps             | Quiz     | 5   | —                               | `prog.algorithm` `js.basic-types` `js.variables` `js.arithmetic-operators` `js.functions` |

### 1.2 Making decisions

Comparisons, if/else, logical operators and text: the code starts choosing what to do in each situation.

| Lesson                                     | Type     | Min   | Teaches           | Practises / builds on                                 |
| ------------------------------------------ | -------- | ----- | ----------------- | ----------------------------------------------------- | ---------------------- | ----------------- |
| Comparisons and booleans                   | Reading  | 5     | `js.comparison`   | `js.basic-types`                                      |
| if, else if and else                       | Reading  | 6     | `js.conditionals` | `js.comparison` `js.functions`                        |
| Even or odd                                | Exercise | 5     | —                 | `js.conditionals` `js.arithmetic-operators`           |
| Grading the score                          | Exercise | 6     | —                 | `js.conditionals` `js.comparison`                     |
| Logical operators: &&,                     |          | and ! | Reading           | 6                                                     | `js.logical-operators` | `js.conditionals` |
| Can they watch the movie?                  | Exercise | 6     | —                 | `js.logical-operators` `js.comparison`                |
| Working with text                          | Reading  | 6     | `js.strings`      | `js.variables`                                        |
| Good morning, good afternoon, good evening | Exercise | 7     | —                 | `js.strings` `js.conditionals` `js.logical-operators` |

### 1.3 Repeating tasks

while and for loops, the accumulator pattern and how to follow by hand what the code does.

| Lesson                              | Type     | Min | Teaches        | Practises / builds on                                                                                    |
| ----------------------------------- | -------- | --- | -------------- | -------------------------------------------------------------------------------------------------------- |
| while: repeat as long as            | Reading  | 6   | `js.while`     | `js.conditionals` `js.variables`                                                                         |
| for: repeat a number of times       | Reading  | 6   | `js.for`       | `js.while`                                                                                               |
| Sum from 1 to n                     | Exercise | 6   | —              | `js.for`                                                                                                 |
| Tracing: following the code by hand | Reading  | 6   | `prog.tracing` | `js.for`                                                                                                 |
| Counting vowels                     | Exercise | 7   | —              | `js.for` `js.strings` `js.conditionals`                                                                  |
| FizzBuzz                            | Exercise | 7   | —              | `js.conditionals` `js.arithmetic-operators` `js.logical-operators`                                       |
| Countdown                           | Exercise | 7   | —              | `js.for` `js.strings`                                                                                    |
| Review: decisions and loops         | Quiz     | 7   | —              | `js.comparison` `js.conditionals` `js.logical-operators` `js.strings` `js.while` `js.for` `prog.tracing` |

### 1.4 Lists and objects

Arrays, for...of, objects and the map and filter functions: how to store and transform a lot of data at once.

| Lesson                            | Type     | Min | Teaches                              | Practises / builds on                             |
| --------------------------------- | -------- | --- | ------------------------------------ | ------------------------------------------------- |
| Arrays: lists of values           | Reading  | 6   | `js.arrays`                          | `js.variables` `js.for`                           |
| The largest number in the list    | Exercise | 7   | —                                    | `js.arrays` `js.for` `js.conditionals`            |
| Going through lists with for...of | Reading  | 5   | `js.for-of`                          | `js.arrays`                                       |
| Average score                     | Exercise | 6   | —                                    | `js.for-of` `js.arrays` `js.conditionals`         |
| Objects: data with names          | Reading  | 7   | `js.objects`                         | `js.arrays`                                       |
| Cart total                        | Exercise | 7   | —                                    | `js.objects` `js.for-of`                          |
| Arrow functions, map and filter   | Reading  | 7   | `js.arrow-functions` `js.map-filter` | `js.arrays` `js.functions`                        |
| Names of those who passed         | Exercise | 7   | —                                    | `js.map-filter` `js.arrow-functions` `js.objects` |

### 1.5 Thinking like a developer

Splitting problems into small functions, reading error messages, fixing code and planning a solution from start to finish.

| Lesson                              | Type          | Min | Teaches               | Practises / builds on                                                                                                      |
| ----------------------------------- | ------------- | --- | --------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Divide and conquer                  | Reading       | 6   | `prog.decomposition`  | `js.functions` `prog.algorithm`                                                                                            |
| Reading error messages              | Reading       | 6   | `prog.reading-errors` | `prog.tracing`                                                                                                             |
| Fix the code                        | Exercise      | 8   | —                     | `prog.reading-errors` `prog.tracing` `js.arrays`                                                                           |
| Strong password                     | Exercise      | 8   | —                     | `prog.decomposition` `js.strings` `js.for-of` `js.logical-operators`                                                       |
| Counting the votes                  | Exercise      | 8   | —                     | `js.objects` `js.for-of` `js.conditionals`                                                                                 |
| Final review                        | Quiz          | 8   | —                     | `js.functions` `js.conditionals` `js.arrays` `js.objects` `js.for-of` `js.map-filter` `prog.reading-errors` `prog.tracing` |
| Final project: plan before you code | Final project | 15  | —                     | `prog.algorithm` `prog.decomposition`                                                                                      |

## 2. Python Fundamentals

<a id="2-python-fundamentals"></a>

`python-fundamentals` · level 2/5 · 30 lessons · 3 h 18 min

You already know what variables, conditions, loops and functions are. Now learn to write them in Python and master what is unique to the language: indentation, f-strings, slicing, tuples, dictionaries, sets, list comprehensions, exceptions and the standard library. Short lessons, with exercises graded on the spot.

**For whom:** People who have finished Programming Logic with JavaScript, or who already program in another language, and want to write Python the way the community writes it.

**Needs first:** Programming Logic with JavaScript

**By the end the learner can:**

- Read and write idiomatic Python: indentation, snake_case, def and f-strings.
- Work with text and sequences using slicing, split and join.
- Choose between a list, a tuple, a dictionary and a set depending on the problem.
- Transform and filter collections with list comprehensions.
- Read a traceback, handle exceptions with try/except and make the most of the standard library.

**Lesson mix:** 14 × Reading, 14 × Exercise, 2 × Quiz. Free preview: the first module.

### 2.1 From JavaScript to Python (free)

The ideas you already know (variables, types, functions and text) written the Python way: indentation, def and f-strings.

| Lesson                             | Type     | Min | Teaches           | Practises / builds on                                                       |
| ---------------------------------- | -------- | --- | ----------------- | --------------------------------------------------------------------------- |
| Why Python, and what it looks like | Reading  | 5   | `py.basic-syntax` | `prog.algorithm` `js.functions`                                             |
| Types and variables                | Reading  | 6   | `py.types`        | `py.basic-syntax` `js.basic-types` `js.variables` `js.arithmetic-operators` |
| Functions with def                 | Reading  | 6   | `py.functions`    | `py.types` `js.functions`                                                   |
| Change from the machine            | Exercise | 6   | —                 | `py.functions` `py.types`                                                   |
| Text and f-strings                 | Reading  | 6   | `py.strings`      | `py.types` `js.strings`                                                     |
| Event badge                        | Exercise | 6   | —                 | `py.strings` `py.functions`                                                 |
| Review: JavaScript vs. Python      | Quiz     | 6   | —                 | `py.basic-syntax` `py.types` `py.functions` `py.strings`                    |

### 2.2 Controlling the flow

Decisions and repetition written the Python way, plus the first tool JavaScript has no match for: slicing.

| Lesson               | Type     | Min | Teaches           | Practises / builds on                                      |
| -------------------- | -------- | --- | ----------------- | ---------------------------------------------------------- |
| if, elif and else    | Reading  | 6   | `py.conditionals` | `py.basic-syntax` `js.conditionals` `js.logical-operators` |
| Vaccination line     | Exercise | 6   | —                 | `py.conditionals` `py.functions`                           |
| for, range and while | Reading  | 6   | `py.loops`        | `py.conditionals` `js.for` `js.while`                      |
| Sum of the multiples | Exercise | 7   | —                 | `py.loops` `py.conditionals`                               |
| Slicing text         | Reading  | 7   | `py.slicing`      | `py.strings` `py.loops`                                    |
| Is it a palindrome?  | Exercise | 7   | —                 | `py.slicing` `py.strings`                                  |
| Initials of a name   | Exercise | 7   | —                 | `py.slicing` `py.loops`                                    |

### 2.3 Collections

The four Python collections and when to use each one: lists, tuples, dictionaries and sets.

| Lesson                          | Type     | Min | Teaches           | Practises / builds on        |
| ------------------------------- | -------- | --- | ----------------- | ---------------------------- |
| Lists                           | Reading  | 6   | `py.lists`        | `py.slicing` `js.arrays`     |
| Attendance list without repeats | Exercise | 7   | —                 | `py.lists` `py.loops`        |
| Tuples and unpacking            | Reading  | 6   | `py.tuples`       | `py.lists`                   |
| Who got the top score           | Exercise | 7   | —                 | `py.tuples` `py.lists`       |
| Dictionaries                    | Reading  | 6   | `py.dictionaries` | `py.tuples` `js.objects`     |
| Word counter                    | Exercise | 8   | —                 | `py.dictionaries` `py.loops` |
| Sets                            | Reading  | 5   | `py.sets`         | `py.lists` `py.dictionaries` |
| Tastes in common                | Exercise | 6   | —                 | `py.sets` `py.lists`         |

### 2.4 Idiomatic, robust code

Write Python the way the community writes it: list comprehensions, error handling and the standard library. At the end, a project that brings it all together.

| Lesson                           | Type     | Min | Teaches             | Practises / builds on                                                                                          |
| -------------------------------- | -------- | --- | ------------------- | -------------------------------------------------------------------------------------------------------------- |
| List comprehensions              | Reading  | 6   | `py.comprehensions` | `py.lists` `js.map-filter`                                                                                     |
| Squares of the even numbers      | Exercise | 5   | —                   | `py.comprehensions`                                                                                            |
| Errors and exceptions            | Reading  | 7   | `py.exceptions`     | `py.dictionaries` `prog.reading-errors`                                                                        |
| Error-proof conversion           | Exercise | 6   | —                   | `py.exceptions` `py.functions`                                                                                 |
| Modules and the standard library | Reading  | 6   | `py.modules`        | `py.functions` `py.tuples` `py.dictionaries`                                                                   |
| The most popular order           | Exercise | 7   | —                   | `py.modules` `py.tuples`                                                                                       |
| Final review                     | Quiz     | 8   | —                   | `py.slicing` `py.loops` `py.lists` `py.tuples` `py.dictionaries` `py.sets` `py.comprehensions` `py.exceptions` |
| Final project: class report      | Exercise | 15  | —                   | `py.dictionaries` `py.comprehensions` `py.lists` `prog.decomposition`                                          |

## 3. Git and GitHub in Practice

<a id="3-git-and-github-in-practice"></a>

`git-and-github-in-practice` · level 1/5 · 20 lessons · 2 h 16 min

Stop keeping your project in zip files. In short lessons you learn to record your code with Git, create branches, resolve conflicts without panic and undo mistakes, and to work as a team on GitHub with pull requests, practicing on real situations from a programmer’s day-to-day.

**For whom:** People who already write some code and have never used Git, or who use it by memorizing commands without understanding what they do. No terminal experience is needed beyond opening a folder and typing commands.

**Needs first:** nothing — starts from zero.

**By the end the learner can:**

- Version a project from scratch: create the repository, make small commits and read the history.
- Work with branches, merge them and resolve conflicts safely.
- Undo mistakes with the right command for each situation, without losing work or rewriting shared history.
- Sync with GitHub and keep dependencies and secrets out of the repository.
- Write useful commit messages and take a change from branch to merge through a pull request.

**Lesson mix:** 13 × Reading, 3 × Quiz, 2 × Scenario, 1 × AI-graded answer, 1 × Final project. Free preview: the first module.

### 3.1 Version control from scratch (free)

Why version your code, how Git organizes your project, and the cycle you will repeat every day: edit, stage, commit and check the history.

| Lesson                             | Type    | Min | Teaches               | Practises / builds on                  |
| ---------------------------------- | ------- | --- | --------------------- | -------------------------------------- |
| Why version your code              | Reading | 5   | `git.version-control` | —                                      |
| The repository and the three areas | Reading | 6   | `git.areas`           | `git.version-control`                  |
| Your first commit                  | Reading | 6   | `git.commit`          | `git.areas`                            |
| Reading the history                | Reading | 6   | `git.history`         | `git.commit`                           |
| Review: the basic cycle            | Quiz    | 6   | —                     | `git.areas` `git.commit` `git.history` |

### 3.2 Branching and undoing

Branches to experiment without fear, merge to bring the work together, conflicts resolved calmly and the right command to undo each kind of mistake.

| Lesson                            | Type     | Min | Teaches         | Practises / builds on                               |
| --------------------------------- | -------- | --- | --------------- | --------------------------------------------------- |
| Branches: parallel timelines      | Reading  | 6   | `git.branch`    | `git.commit`                                        |
| Bringing work together with merge | Reading  | 6   | `git.merge`     | `git.branch`                                        |
| Conflicts without panic           | Reading  | 7   | `git.conflicts` | `git.merge`                                         |
| Undoing things                    | Reading  | 7   | `git.undo`      | `git.history`                                       |
| I committed to the wrong branch   | Scenario | 6   | —               | `git.branch` `git.undo`                             |
| Review: branches and undoing      | Quiz     | 7   | —               | `git.branch` `git.merge` `git.conflicts` `git.undo` |

### 3.3 From your computer to GitHub

Remote repositories, what should stay out of the repository, and commit messages that help whoever reads the history.

| Lesson                           | Type             | Min | Teaches               | Practises / builds on |
| -------------------------------- | ---------------- | --- | --------------------- | --------------------- |
| Remote repositories              | Reading          | 7   | `git.remote`          | `git.branch`          |
| What stays out of the repository | Reading          | 6   | `git.gitignore`       | `git.commit`          |
| Commit messages that help        | Reading          | 6   | `git.commit-messages` | `git.commit`          |
| Write the commit message         | AI-graded answer | 6   | —                     | `git.commit-messages` |

### 3.4 Working as a team

Pull requests, a complete workflow for everyday use, a conflict the night before a deadline and the final project.

| Lesson                                   | Type          | Min | Teaches            | Practises / builds on                                                                     |
| ---------------------------------------- | ------------- | --- | ------------------ | ----------------------------------------------------------------------------------------- |
| Pull requests                            | Reading       | 7   | `git.pull-request` | `git.remote` `git.merge`                                                                  |
| A workflow for everyday use              | Reading       | 6   | `git.workflow`     | `git.pull-request`                                                                        |
| A conflict the night before the deadline | Scenario      | 7   | —                  | `git.conflicts` `git.remote` `git.workflow`                                               |
| Final review                             | Quiz          | 8   | —                  | `git.conflicts` `git.undo` `git.remote` `git.gitignore` `git.pull-request` `git.workflow` |
| Final project: from bug to merge         | Final project | 15  | —                  | `git.workflow` `git.commit-messages` `git.pull-request`                                   |

## 4. AI for Developers

<a id="4-ai-for-developers"></a>

`ai-for-developers` · level 2/5 · 24 lessons · 2 h 40 min

Program with AI assistants without giving up your critical judgment. You will understand how a language model generates code and where it goes wrong, write prompts that work, review and test what you get back, debug by providing context and protect data and secrets. With code exercises and answers graded on the spot.

**For whom:** People who already read and write basic JavaScript (functions, conditionals, loops, arrays and objects) and want to use AI assistants, in a chat or in the editor, to program better and with good judgment.

**Needs first:** Programming Logic with JavaScript

**By the end the learner can:**

- Explain how a language model generates code and recognize its typical mistakes, such as hallucinations and outdated versions.
- Write prompts with a goal, context, constraints, format and examples, and improve the answer on every round of the conversation.
- Review generated code with a checklist, find errors in edge cases and use tests as the specification.
- Ask for debugging help by providing the error, the smallest snippet and the difference between expected and actual.
- Use AI without exposing secrets or personal data, checking dependencies and answering for the code you ship.
- Use the assistant to learn more instead of outsourcing your thinking.

**Lesson mix:** 14 × Reading, 2 × Quiz, 3 × AI-graded answer, 3 × Exercise, 1 × Scenario, 1 × Final project. Free preview: the first module.

### 4.1 How AI writes code (free)

What a language model actually does, what it can see, where it tends to go wrong and which kinds of task it is worth using for.

| Lesson                          | Type    | Min | Teaches        | Practises / builds on                            |
| ------------------------------- | ------- | --- | -------------- | ------------------------------------------------ |
| What a language model is        | Reading | 5   | `ai.llm`       | `prog.algorithm`                                 |
| Context: what the model can see | Reading | 5   | `ai.context`   | `ai.llm`                                         |
| Where AI gets it wrong          | Reading | 5   | `ai.limits`    | `ai.llm`                                         |
| When to use it and when not to  | Reading | 5   | `ai.use-cases` | `ai.limits`                                      |
| Review: how AI works            | Quiz    | 6   | —              | `ai.llm` `ai.context` `ai.limits` `ai.use-cases` |

### 4.2 Prompts that work

How to ask: the parts of a good prompt, the power of examples, the conversation as a cycle of adjustments and asking for an explanation.

| Lesson                                 | Type             | Min | Teaches               | Practises / builds on                         |
| -------------------------------------- | ---------------- | --- | --------------------- | --------------------------------------------- |
| Anatomy of a good prompt               | Reading          | 6   | `ai.prompt-structure` | `ai.context`                                  |
| Write a prompt to generate a function  | AI-graded answer | 8   | —                     | `ai.prompt-structure`                         |
| Examples beat adjectives               | Reading          | 5   | `ai.few-shot`         | `ai.prompt-structure`                         |
| A conversation is iteration            | Reading          | 5   | `ai.iteration`        | `ai.prompt-structure` `prog.decomposition`    |
| Improve a bad prompt                   | AI-graded answer | 8   | —                     | `ai.prompt-structure` `ai.few-shot`           |
| Ask for explanations, not just answers | Reading          | 5   | `ai.explain-code`     | `ai.iteration` `js.map-filter` `prog.tracing` |

### 4.3 Programming with AI

From generated code to code you can trust: reviewing with a checklist, using tests as the specification and debugging by providing the right context.

| Lesson                            | Type             | Min | Teaches                       | Practises / builds on                                                  |
| --------------------------------- | ---------------- | --- | ----------------------------- | ---------------------------------------------------------------------- |
| Generated code is unreviewed code | Reading          | 6   | `ai.reviewing-generated-code` | `ai.limits` `prog.tracing` `js.for-of`                                 |
| Review the AI's code: average     | Exercise         | 7   | —                             | `ai.reviewing-generated-code` `js.arrays` `js.for`                     |
| Review the AI's code: discount    | Exercise         | 8   | —                             | `ai.reviewing-generated-code` `js.conditionals` `js.logical-operators` |
| Tests as the specification        | Reading          | 6   | `ai.tests`                    | `ai.reviewing-generated-code`                                          |
| Implement from the tests          | Exercise         | 9   | —                             | `ai.tests` `js.strings` `js.conditionals`                              |
| Debugging with AI                 | Reading          | 6   | `ai.debugging`                | `ai.context` `prog.reading-errors`                                     |
| Ask for help debugging            | AI-graded answer | 8   | —                             | `ai.debugging` `ai.prompt-structure`                                   |

### 4.4 Using AI responsibly

What never to paste into a conversation, who answers for generated code, how to use AI without ceasing to learn, and the final project.

| Lesson                                       | Type          | Min | Teaches       | Practises / builds on                                                                                                                                      |
| -------------------------------------------- | ------------- | --- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Secrets, data and security                   | Reading       | 6   | `ai.security` | `ai.use-cases`                                                                                                                                             |
| Whose code is this?                          | Reading       | 6   | `ai.licenses` | `ai.limits`                                                                                                                                                |
| Use AI without ceasing to learn              | Reading       | 5   | `ai.learning` | `ai.explain-code`                                                                                                                                          |
| The risky shortcut                           | Scenario      | 7   | —             | `ai.security`                                                                                                                                              |
| Final review                                 | Quiz          | 8   | —             | `ai.limits` `ai.context` `ai.use-cases` `ai.few-shot` `ai.iteration` `ai.explain-code` `ai.tests` `ai.debugging` `ai.security` `ai.licenses` `ai.learning` |
| Final project: your plan for working with AI | Final project | 15  | —             | `ai.prompt-structure` `ai.tests` `ai.reviewing-generated-code` `ai.security`                                                                               |

## 5. Communication and Teamwork for Devs

<a id="5-communication-for-devs"></a>

`communication-for-devs` · level 1/5 · 22 lessons · 2 h 32 min

Good code is not enough if nobody understands your message. Learn to write clearly, ask for help, report delays, give and receive feedback, review code without hurting anyone, settle conflicts and negotiate deadlines, practicing in scenarios from a software team and in writing graded by AI.

**For whom:** Students, career changers and early-career devs who work (or will work) on remote or hybrid teams. You don't need to know how to program: it is enough to recognize terms such as bug, deploy and pull request, which are explained when they appear.

**Needs first:** nothing — starts from zero.

**By the end the learner can:**

- Write messages that start with the main point and get answered the first time.
- Ask for help with the goal, the full error and what was already tried, without staying stuck for hours or interrupting for nothing.
- Keep a remote team informed: status, recorded decisions and delays reported early.
- Give feedback about behavior using situation, behavior and impact, and receive feedback without getting defensive.
- Write and answer code review comments in a specific and respectful way.
- Handle conflict, negotiate scope and deadline with options, and explain technical problems to non-technical clients.

**Lesson mix:** 10 × Reading, 4 × AI-graded answer, 4 × Scenario, 3 × Quiz, 1 × Final project. Free preview: the first module.

### 5.1 Clear communication (free)

Messages that are understood the first time: how to write, how to ask for help and how to keep a remote team informed.

| Lesson                      | Type             | Min | Teaches                | Practises / builds on                                    |
| --------------------------- | ---------------- | --- | ---------------------- | -------------------------------------------------------- |
| Write to be understood      | Reading          | 5   | `comm.clear-writing`   | —                                                        |
| How to ask for help         | Reading          | 6   | `comm.asking-for-help` | `comm.clear-writing`                                     |
| Ask for help the right way  | AI-graded answer | 8   | —                      | `comm.asking-for-help` `comm.clear-writing`              |
| Asynchronous communication  | Reading          | 6   | `comm.async`           | `comm.clear-writing`                                     |
| The standup and the delay   | Scenario         | 7   | —                      | `comm.async`                                             |
| Review: clear communication | Quiz             | 6   | —                      | `comm.clear-writing` `comm.asking-for-help` `comm.async` |

### 5.2 Feedback and code review

Giving and receiving feedback without hurting or getting hurt, and applying it where devs trade the most criticism: code review.

| Lesson                     | Type             | Min | Teaches                   | Practises / builds on                                               |
| -------------------------- | ---------------- | --- | ------------------------- | ------------------------------------------------------------------- |
| How to give feedback       | Reading          | 6   | `comm.giving-feedback`    | `comm.clear-writing`                                                |
| Give difficult feedback    | AI-graded answer | 8   | —                         | `comm.giving-feedback`                                              |
| How to receive feedback    | Reading          | 5   | `comm.receiving-feedback` | `comm.giving-feedback`                                              |
| Code review between people | Reading          | 6   | `comm.code-review`        | `comm.giving-feedback` `comm.receiving-feedback`                    |
| Rewrite the review comment | AI-graded answer | 8   | —                         | `comm.code-review`                                                  |
| The review that stung      | Scenario         | 7   | —                         | `comm.receiving-feedback` `comm.code-review`                        |
| Review: feedback           | Quiz             | 6   | —                         | `comm.giving-feedback` `comm.receiving-feedback` `comm.code-review` |

### 5.3 Listening and conflict

Understanding before answering, disagreeing without fighting and settling friction directly with the person.

| Lesson                  | Type     | Min | Teaches                 | Practises / builds on                          |
| ----------------------- | -------- | --- | ----------------------- | ---------------------------------------------- |
| Active listening        | Reading  | 5   | `comm.active-listening` | `comm.receiving-feedback`                      |
| Conflict on the team    | Reading  | 6   | `comm.conflict`         | `comm.active-listening` `comm.giving-feedback` |
| Someone touched my code | Scenario | 7   | —                       | `comm.conflict` `comm.active-listening`        |

### 5.4 Deadlines, clients and final project

Negotiating scope and deadline without a flat no, explaining technical problems to people outside tech and putting it all together in one hard week.

| Lesson                               | Type             | Min | Teaches                      | Practises / builds on                                                                                                                                   |
| ------------------------------------ | ---------------- | --- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Saying no and negotiating deadlines  | Reading          | 6   | `comm.negotiating-deadlines` | `comm.async`                                                                                                                                            |
| Just one more little thing by Friday | Scenario         | 7   | —                            | `comm.negotiating-deadlines`                                                                                                                            |
| Talking to non-technical people      | Reading          | 6   | `comm.non-technical`         | `comm.clear-writing`                                                                                                                                    |
| Explain the bug to the client        | AI-graded answer | 9   | —                            | `comm.non-technical` `comm.clear-writing`                                                                                                               |
| Final review                         | Quiz             | 7   | —                            | `comm.asking-for-help` `comm.async` `comm.receiving-feedback` `comm.active-listening` `comm.conflict` `comm.negotiating-deadlines` `comm.non-technical` |
| Final project: the hard week         | Final project    | 15  | —                            | `comm.negotiating-deadlines` `comm.async` `comm.giving-feedback` `comm.clear-writing`                                                                   |

## 6. Tech Career: From Your First Job to Your First Year

<a id="6-tech-career"></a>

`tech-career` · level 1/5 · 25 lessons · 2 h 42 min

An honest guide to landing your first job in software development and starting well. Understand the areas and the levels, build a study plan, a portfolio and a résumé that show what you can do, practice interviews and negotiation in simulations and arrive prepared for your first 90 days at work.

**For whom:** Students and career changers looking for a first job in software development, and people in their first year working in the field. No professional experience in technology is required.

**Needs first:** nothing — starts from zero.

**By the end the learner can:**

- Choose a starting area and build a study plan with checkable weekly goals.
- Put together a lean portfolio with a README, a one-page résumé and an online profile that show what you can do.
- Organize your applications and answer behavioral interviews with the STAR method.
- Get through a technical interview thinking out loud, even when you get stuck.
- Evaluate an offer by the whole package and negotiate with politeness and data.
- Go through your first 90 days at work with small deliveries, aligned expectations and growth habits.

**Lesson mix:** 14 × Reading, 4 × Quiz, 3 × AI-graded answer, 3 × Scenario, 1 × Final project. Free preview: the first module.

### 6.1 The map of the field (free)

Before studying anything: which areas exist, what is expected of someone starting out and how to build a study plan you can actually keep.

| Lesson                            | Type    | Min | Teaches             | Practises / builds on                              |
| --------------------------------- | ------- | --- | ------------------- | -------------------------------------------------- |
| The areas of tech                 | Reading | 6   | `career.areas`      | —                                                  |
| Intern, junior, mid-level, senior | Reading | 5   | `career.levels`     | `career.areas`                                     |
| Build your study plan             | Reading | 6   | `career.study-plan` | `career.levels`                                    |
| Review: the map                   | Quiz    | 5   | —                   | `career.areas` `career.levels` `career.study-plan` |

### 6.2 Your showcase

How to show what you know to people who have never seen you work: portfolio, README, résumé, online profile and networking.

| Lesson                               | Type             | Min | Teaches                                     | Practises / builds on                                                                          |
| ------------------------------------ | ---------------- | --- | ------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Portfolio: a few projects, done well | Reading          | 5   | `career.portfolio`                          | `career.study-plan`                                                                            |
| README: the project's front door     | Reading          | 5   | `career.readme`                             | `career.portfolio`                                                                             |
| Write the opening of your README     | AI-graded answer | 8   | —                                           | `career.readme`                                                                                |
| A résumé for someone starting out    | Reading          | 6   | `career.resume`                             | `career.portfolio`                                                                             |
| Turn a task into a result            | AI-graded answer | 7   | —                                           | `career.resume`                                                                                |
| Online profile and networking        | Reading          | 6   | `career.online-profile` `career.networking` | `career.resume`                                                                                |
| Review: showcase                     | Quiz             | 6   | —                                           | `career.portfolio` `career.readme` `career.resume` `career.online-profile` `career.networking` |

### 6.3 The hiring process

From application to offer: how processes usually work, how to prepare for behavioral and technical interviews and how to evaluate and negotiate an offer.

| Lesson                                    | Type             | Min | Teaches                       | Practises / builds on                                                                                   |
| ----------------------------------------- | ---------------- | --- | ----------------------------- | ------------------------------------------------------------------------------------------------------- |
| How a hiring process works                | Reading          | 6   | `career.hiring-process`       | `career.resume`                                                                                         |
| Behavioral interviews and the STAR method | Reading          | 6   | `career.behavioral-interview` | `career.hiring-process`                                                                                 |
| Answer with STAR                          | AI-graded answer | 8   | —                             | `career.behavioral-interview`                                                                           |
| Technical interviews: think out loud      | Reading          | 6   | `career.technical-interview`  | `career.hiring-process`                                                                                 |
| My mind went blank in the interview       | Scenario         | 7   | —                             | `career.technical-interview`                                                                            |
| Offer and negotiation                     | Reading          | 6   | `career.negotiation`          | `career.hiring-process`                                                                                 |
| What are your salary expectations?        | Scenario         | 7   | —                             | `career.negotiation`                                                                                    |
| Review: hiring process                    | Quiz             | 6   | —                             | `career.hiring-process` `career.behavioral-interview` `career.technical-interview` `career.negotiation` |

### 6.4 The first 90 days

You were hired. How to start well, deal with the feeling of not being good enough and grow on purpose in your first year.

| Lesson                                          | Type          | Min | Teaches                    | Practises / builds on                                                                                                                                                      |
| ----------------------------------------------- | ------------- | --- | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Getting off to a good start                     | Reading       | 6   | `career.first-days`        | `career.levels`                                                                                                                                                            |
| Impostor syndrome                               | Reading       | 5   | `career.impostor-syndrome` | `career.first-days`                                                                                                                                                        |
| Growing on purpose                              | Reading       | 5   | `career.growth`            | `career.first-days`                                                                                                                                                        |
| The first task that is too big                  | Scenario      | 7   | —                          | `career.first-days` `career.impostor-syndrome`                                                                                                                             |
| Final review                                    | Quiz          | 7   | —                          | `career.areas` `career.portfolio` `career.hiring-process` `career.technical-interview` `career.negotiation` `career.first-days` `career.impostor-syndrome` `career.growth` |
| Final project: your 90-day plan for a first job | Final project | 15  | —                          | `career.study-plan` `career.portfolio` `career.resume` `career.networking`                                                                                                 |

## How it is checked

`node tools/scripts/seed-launch-courses.mjs --check` runs in CI and needs no API. It fails on any of these:

- **Redundancy:** a concept taught by two lessons anywhere in the catalog.
- **Gaps:** a lesson that practises or requires a concept not taught earlier in the same course or in a declared prerequisite course.
- **Thin teaching:** a reading without a quiz, a module without a graded lesson or not opening with a reading, a lesson teaching more than four concepts, readings under 90 or over 520 words.
- **Weak assessment:** quizzes without an explanation or with the right answer mostly in one position; exercises whose reference solution fails a test, whose starter code already passes, or whose `wrongCode` survives the hidden tests; AI-graded answers whose good sample fails or weak sample passes; scenarios without a good and a bad ending or with fewer than two decisions.
- **Shape:** anything the API would reject (lengths, ids, block nesting), and this document being out of date.
- **Translation drift:** a translation that is not the same course as its English source: a different number of modules, lessons, blocks, quiz options or tests, another answer key, test data, rubric shape or scenario graph. Every check above also runs on the translated text.

It warns, without failing, about a quiz without a hint for a wrong answer and a hint that contains the right answer.

Concepts that are taught but never used again are listed as warnings. The seed then repeats the authoritative checks through the API: lesson schema, scenario graph, rubric rules, every reference solution on the code runner, and the two sample answers through the grader.

## Running the seed

```sh
# check only (no API needed)
node tools/scripts/seed-launch-courses.mjs --check

# local dev API (dev admin token)
node tools/scripts/seed-launch-courses.mjs

# staging / production: an ADMIN session token, never committed
API_URL=https://api.staging.codify.app/api SEED_TOKEN=… node tools/scripts/seed-launch-courses.mjs

# one course, or leave everything as a draft for review
node tools/scripts/seed-launch-courses.mjs --only python-fundamentals
node tools/scripts/seed-launch-courses.mjs --draft
```

The seed is idempotent: courses are found by slug, modules and lessons by title; running it again brings existing content back to the spec and re-verifies it. Renaming a lesson in a course file creates a new lesson and reports the old one as an extra to remove in the admin. Python exercises need the API to run with `JUDGE0_URL`; without it, seed the other courses with `--only`.

## Not covered yet

- **Cover images.** Courses are created without a cover; upload them in the admin.
- **Video lessons** (post-launch backlog, docs/15).
- **More locales.** Adding one means a `courses/<locale>/` folder with a translation of each course file and the locale in `TRANSLATION_LOCALES`.
- **Next courses:** TypeScript, HTML/CSS, SQL and APIs with Node.js are the natural follow-ups of the paths above.
