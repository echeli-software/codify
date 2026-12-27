import {
  capstone,
  code,
  course,
  danger,
  exercise,
  h2,
  info,
  module,
  ol,
  p,
  quiz,
  quizLesson,
  reading,
  rubric,
  table,
  test,
  tip,
  ul,
  warn,
} from '../lib/blocks.mjs';

// ─── Module 1 — First steps ────────────────────────────────────────────────

const firstSteps = module(
  'First steps',
  'From "what is programming" to writing and testing your first function: values, variables, operators and functions.',

  reading({
    title: 'What programming is',
    minutes: 5,
    teaches: ['prog.algorithm', 'prog.program'],
    content: [
      h2('A computer only follows instructions'),
      p(
        'A computer is fast and obedient, but it never guesses. It does exactly what you tell it, in the order you tell it. **Programming** is writing those instructions.',
      ),
      p(
        'Before the code comes the **algorithm**: the sequence of steps that solves a problem. You already follow algorithms every day. Here is one for making coffee:',
      ),
      ol(
        'Boil the water.',
        'Put the ground coffee in the filter.',
        'Pour the water over the coffee.',
        'Serve.',
      ),
      p(
        'Notice two things: each step is **clear** (it leaves no room for doubt) and the **order matters** (serving before boiling does not work).',
      ),
      h2('From algorithm to program'),
      p(
        'A **program** is an algorithm written in a language the computer understands. In this course that language is **JavaScript**, which runs in every browser and on servers too.',
      ),
      code('javascript', 'console.log("Hello, world!");'),
      p(
        'That line is a complete program: it tells the computer to show a piece of text. `console.log` is the instruction that displays something on the screen, and you will use it a lot to see what your code is doing.',
      ),
      tip(
        'When you get stuck on a problem, put the code aside and write the steps in plain words. If you cannot explain the solution in words, you cannot program it yet.',
      ),
      quiz({
        question: 'What is an algorithm?',
        options: [
          'A programming language',
          'A sequence of clear, ordered steps that solves a problem',
          'A program that is ready to run',
          'The part of the computer that does the calculations',
        ],
        correct: 1,
        hint: 'What do a coffee recipe and the solution to a math problem have in common, before anyone opens a computer?',
        explanation:
          'An algorithm is the idea of the solution: the steps, in the right order. A program is that algorithm written in a language such as JavaScript.',
      }),
      quiz({
        kind: 'order',
        question:
          'Put the steps of an algorithm for crossing the street in order.',
        options: [
          'Stop at the curb',
          'Look both ways',
          'Wait until no car is coming',
          'Cross',
        ],
        hint: 'For each step, ask what you need to have done or checked for it to be safe. Can you wait for something you have not looked at yet?',
        explanation:
          'Order is part of the algorithm: the same steps in another sequence give another result, and here a dangerous one.',
      }),
    ],
  }),

  reading({
    title: 'Values and types',
    minutes: 5,
    teaches: ['js.basic-types'],
    requires: ['prog.program'],
    content: [
      h2('Every piece of data has a type'),
      p(
        'Programs work with **values**: the price of a product, the name of a person, whether the user is logged in or not. Every value has a **type**, and the type defines what you can do with it.',
      ),
      table(
        ['Type', 'What it is for', 'Examples'],
        ['`number`', 'Numbers, whole or with decimals', '`42`, `3.14`, `-7`'],
        ['`string`', 'Text, always inside quotes', '`"Ana"`, `"Hi!"`'],
        ['`boolean`', 'True or false', '`true`, `false`'],
      ),
      p(
        'In JavaScript the decimal separator is the **period**: write `3.14`, never `3,14`.',
      ),
      h2('Quotes change everything'),
      p(
        '`7` is a number. `"7"` is a piece of text that happens to contain the character 7. They look alike, but they behave differently:',
      ),
      code(
        'javascript',
        'console.log(7 + 7);     // 14   (adding numbers)\nconsole.log("7" + "7"); // "77" (joining text)',
      ),
      p(
        'The text after `//` is a **comment**: the computer ignores it. It is there for whoever reads the code.',
      ),
      info(
        'Not sure about the type of a value? Ask JavaScript: `typeof 42` answers `"number"` and `typeof "42"` answers `"string"`.',
      ),
      quiz({
        kind: 'match',
        question: 'Match each value to its type.',
        pairs: [
          ['"London"', 'string'],
          ['19.9', 'number'],
          ['false', 'boolean'],
        ],
        hint: 'Look at how each value is written: does it have quotes, digits or just a bare word? Quotes weigh more than the content.',
        explanation:
          'Quotes mean text (string), numbers are written without quotes and with a decimal point, and true/false are the only two boolean values.',
      }),
      quiz({
        question: 'What is the result of `"10" + "5"`?',
        options: ['15', '"105"', '105 as a number', 'An error'],
        correct: 1,
        hint: 'Look at the quotes around each value. What does + do when it receives text?',
        explanation:
          'Both values are inside quotes, so they are strings. With strings, `+` joins the text instead of adding: "10" followed by "5" becomes "105".',
      }),
    ],
  }),

  reading({
    title: 'Variables: let and const',
    minutes: 6,
    teaches: ['js.variables'],
    requires: ['js.basic-types'],
    content: [
      h2('Giving values a name'),
      p(
        'A **variable** is a name that holds a value so you can use it later. Think of a label stuck on a box: the name is the label, the value is what is inside.',
      ),
      code(
        'javascript',
        'const name = "Bea";\nlet points = 10;\n\nconsole.log(name);   // Bea\nconsole.log(points); // 10',
      ),
      p(
        'The `=` sign here does not mean "is equal to". It means **"store"**: store `"Bea"` in `name`. This is called **assignment**.',
      ),
      h2('const or let?'),
      ul(
        '`const` creates a variable that **cannot** receive another value later.',
        '`let` creates a variable that **can** be changed.',
      ),
      code(
        'javascript',
        'let points = 10;\npoints = 15;         // ok: let allows the change\npoints = points + 5; // uses the current value (15) and stores 20\n\nconst name = "Bea";\nname = "Cal";        // error: const does not allow the change',
      ),
      tip(
        'Always start with `const`. Switch to `let` only when you notice the value needs to change. That way the code itself tells you what changes and what does not.',
      ),
      h2('Good names'),
      p(
        'Names cannot contain spaces or start with a digit. The JavaScript convention is **camelCase**: the first word in lowercase and the following ones starting with a capital, like `totalPrice` or `userName`. Prefer names that explain the content: `age` says far more than `x`.',
      ),
      code(
        'javascript',
        'let total = 8;\ntotal = total + 2;\ntotal = total + 2;',
      ),
      quiz({
        question: 'After the code above runs, what is the value of `total`?',
        options: ['8', '10', '12', 'The code throws an error'],
        correct: 2,
        hint: 'Follow one line at a time: each one starts from the value the previous line stored. And was total created with let or const?',
        explanation:
          'Each line uses the current value of `total` and stores the result back: 8 becomes 10, and 10 becomes 12. It works because `total` was created with `let`.',
      }),
      quiz({
        question:
          'Which declaration is the best fit for a user ID that does not change while the program runs?',
        options: [
          'const userId = "A-1042";',
          'let userId = "A-1042";',
          'const 1userId = "A-1042";',
          'let u = "A-1042";',
        ],
        correct: 0,
        hint: 'Two things decide it: will the value ever be replaced, and does the name follow the naming rules and say what it holds?',
        explanation:
          'The value does not change, so `const` is the right choice. `1userId` is invalid because names cannot start with a digit, and `u` does not explain what it holds.',
      }),
    ],
  }),

  reading({
    title: 'Operators and expressions',
    minutes: 5,
    teaches: ['js.arithmetic-operators'],
    requires: ['js.variables'],
    content: [
      h2('Doing the math'),
      p(
        'An **expression** is any piece of code that results in a value. `2 + 3` is an expression that results in `5`. The arithmetic operators build those expressions:',
      ),
      table(
        ['Operator', 'What it does', 'Example', 'Result'],
        ['`+`', 'Addition', '`7 + 2`', '`9`'],
        ['`-`', 'Subtraction', '`7 - 2`', '`5`'],
        ['`*`', 'Multiplication', '`7 * 2`', '`14`'],
        ['`/`', 'Division', '`7 / 2`', '`3.5`'],
        ['`%`', 'Remainder of the division', '`7 % 2`', '`1`'],
      ),
      h2('The remainder'),
      p(
        '`%` is the least known and one of the most useful. `7 % 2` is `1` because 7 divided by 2 is 3 with **1 left over**. It answers questions such as "is this number even?" (the remainder of dividing by 2 is zero) or "how many minutes are left after making whole hours?".',
      ),
      h2('Order of operations'),
      p(
        'The rule from math class applies: multiplication and division before addition and subtraction. Use parentheses to change the order, or just to make your intention clear.',
      ),
      code(
        'javascript',
        'const price = 50;\nconst quantity = 3;\nconst shipping = 20;\n\nconst total = price * quantity + shipping;   // 170\nconst wrong = price * (quantity + shipping); // 1150',
      ),
      warn(
        'Be careful when mixing a number and text: `"5" + 2` results in `"52"`, because with a string `+` joins instead of adding.',
      ),
      quiz({
        question: 'What is the value of `17 % 5`?',
        options: ['3.4', '3', '2', '12'],
        correct: 2,
        hint: 'Split 17 into whole groups of 5. The % operator is not interested in how many groups there are.',
        explanation:
          '17 divided by 5 is 3 with 2 left over (3 × 5 = 15, and 17 − 15 = 2). `%` returns that leftover.',
      }),
      quiz({
        question: 'What is the value of `2 + 3 * 4`?',
        options: ['14', '20', '24', '9'],
        correct: 0,
        hint: 'There are no parentheses here, so the calculation does not simply go from left to right. Which operator is resolved first?',
        explanation:
          'Multiplication comes first: 3 × 4 = 12, then 2 + 12 = 14. To add first you would have to write `(2 + 3) * 4`.',
      }),
    ],
  }),

  reading({
    title: 'Functions: a recipe with a name',
    minutes: 7,
    teaches: ['js.functions'],
    requires: ['js.arithmetic-operators', 'prog.algorithm'],
    content: [
      h2('Write once, use every time'),
      p(
        'A **function** is an algorithm with a name. You write the steps once and then **call** the function whenever you need it, instead of repeating the code.',
      ),
      code(
        'javascript',
        'function applyDiscount(price, percent) {\n  const discount = price * percent / 100;\n  return price - discount;\n}',
      ),
      p('The parts of a function:'),
      ul(
        '**Name** (`applyDiscount`): how you will call it. A verb helps say what it does.',
        '**Parameters** (`price`, `percent`): the data it needs to do its job. They are variables that only exist inside the function.',
        '**Body**: the code between `{` and `}`.',
        '`return`: the result the function gives back. When it reaches `return`, the function ends.',
      ),
      h2('Calling the function'),
      p(
        'Declaring a function does not run it. It only runs when it is called, with the values in parentheses. Those values are the **arguments**, and each one goes into the parameter in the same position.',
      ),
      code(
        'javascript',
        'const finalPrice = applyDiscount(200, 10);\nconsole.log(finalPrice); // 180\n\nconsole.log(applyDiscount(80, 50)); // 40',
      ),
      warn(
        '`return` and `console.log` are not the same thing. `console.log` only **shows** a value on the screen. `return` **hands** the value to whoever called the function, who can store it or use it in another calculation. A function without `return` gives back `undefined`.',
      ),
      info(
        'In the exercises of this course you always complete a function. "Run" checks it against the visible tests; "Submit" also runs hidden tests, with cases you do not see.',
      ),
      code(
        'javascript',
        'function triple(n) {\n  return n * 3;\n}\nconsole.log(triple(4) + 1);',
      ),
      quiz({
        question: 'What does the code above show?',
        options: ['12', '13', '15', 'undefined'],
        correct: 1,
        hint: 'Solve it from the inside out: what does triple(4) give back, and what happens to that value before it is displayed?',
        explanation:
          '`triple(4)` returns 12. Because the function uses `return`, that value can go into another calculation: 12 + 1 = 13.',
      }),
      quiz({
        kind: 'match',
        question:
          'In `function add(a, b) { return a + b; }` followed by `add(2, 5)`, match each piece to its name.',
        pairs: [
          ['add', 'Function name'],
          ['a, b', 'Parameters'],
          ['2, 5', 'Arguments'],
          ['a + b', 'Returned value'],
        ],
        hint: 'Notice where each piece appears: in the declaration or in the call. The names waiting for data and the data itself are called different things.',
        explanation:
          'Parameters are the names in the declaration; arguments are the actual values passed in the call. `return` hands back the result of the expression `a + b`.',
      }),
    ],
  }),

  exercise({
    title: 'Your first function: double',
    minutes: 5,
    practices: ['js.functions', 'js.arithmetic-operators'],
    content: [
      p(
        'Complete the function `doubleOf` so that it **returns** twice the number it receives.',
      ),
      code('javascript', 'doubleOf(4);   // 8\ndoubleOf(-3);  // -6'),
      tip('Remember: giving a value back is `return`, not `console.log`.'),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'doubleOf',
      starterCode:
        'function doubleOf(number) {\n  // return twice the number\n}\n',
      solutionCode: 'function doubleOf(number) {\n  return number * 2;\n}\n',
      wrongCode: 'function doubleOf(number) {\n  return number + 2;\n}\n',
      visibleTests: [
        test('double of 4 is 8', [4], 8),
        test('double of 10 is 20', [10], 20),
      ],
      hiddenTests: [
        test('double of zero', [0], 0),
        test('negative number', [-3], -6),
        test('decimal number', [2.5], 5),
      ],
    },
  }),

  exercise({
    title: 'Splitting the bill',
    minutes: 6,
    practices: ['js.functions', 'js.arithmetic-operators', 'js.variables'],
    content: [
      p(
        'A group ordered food through a delivery app. Complete `costPerPerson` so it returns how much each one pays: the order **plus the delivery fee**, split equally among the people.',
      ),
      code(
        'javascript',
        'costPerPerson(90, 10, 4);  // 25  (100 divided by 4)\ncostPerPerson(120, 0, 3);  // 40',
      ),
      tip(
        'Solve it in two steps and store the result of the first one in a variable: first the total with delivery, then the division. If you do it all on one line, remember that division happens before addition.',
      ),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'costPerPerson',
      starterCode:
        'function costPerPerson(order, delivery, people) {\n  // 1. add the order and the delivery fee\n  // 2. divide the total by the number of people\n}\n',
      solutionCode:
        'function costPerPerson(order, delivery, people) {\n  const total = order + delivery;\n  return total / people;\n}\n',
      wrongCode:
        'function costPerPerson(order, delivery, people) {\n  return order + delivery / people;\n}\n',
      visibleTests: [
        test('order of 90 with a delivery fee of 10 for 4', [90, 10, 4], 25),
        test('free delivery', [120, 0, 3], 40),
      ],
      hiddenTests: [
        test('one person pays it all', [70, 8, 1], 78),
        test('result with cents', [45, 6, 2], 25.5),
        test('large group', [300, 20, 8], 40),
      ],
    },
  }),

  quizLesson({
    title: 'Review: first steps',
    minutes: 5,
    practices: [
      'prog.algorithm',
      'js.basic-types',
      'js.variables',
      'js.arithmetic-operators',
      'js.functions',
    ],
    content: [
      p(
        'Five questions about the module. Read the code calmly and follow the value of each variable, line by line.',
      ),
      quiz({
        question: 'Which of these values is a string?',
        options: ['true', '3.5', '"3.5"', 'total'],
        correct: 2,
        hint: 'A bare word can be a variable name or a special value. What has to surround a value for JavaScript to treat it as text?',
        explanation:
          'Only `"3.5"` is inside quotes. `true` is a boolean, `3.5` is a number and `total` (no quotes) is the name of a variable.',
      }),
      code('javascript', 'let x = 5;\nx = x * 2;\nx = x - 3;'),
      quiz({
        question: 'In the code above, what is the value of `x` at the end?',
        options: ['7', '10', '2', '5'],
        correct: 0,
        hint: 'Each line replaces x with a new value. Write down what it holds after the multiplication, and start the subtraction from there.',
        explanation: '5 × 2 = 10, and then 10 − 3 = 7.',
      }),
      quiz({
        kind: 'multiple',
        question: 'Which statements about `const` and `let` are true?',
        options: [
          'A `const` variable cannot receive another value',
          'A `let` variable can receive another value',
          '`let` only holds numbers',
          'Starting with `const` is good practice',
        ],
        correct: [0, 1, 3],
        hint: 'Test each statement: what happens when you use = on the variable again, does the keyword limit the type, and what does the code tell the reader?',
        explanation:
          '`const` locks the assignment and `let` allows the change. Both hold any type of value. Starting with `const` makes clear what changes in the code.',
      }),
      quiz({
        question:
          'A clock shows 135 minutes. Which expression calculates the minutes left over after making whole hours?',
        options: ['135 / 60', '135 - 60', '135 * 60', '135 % 60'],
        correct: 3,
        hint: 'Work out each expression. The result has to be less than one hour, and it has to be in minutes, not in hours.',
        explanation:
          '`%` returns the remainder of the division: 135 minutes are 2 hours (120 minutes) with 15 left over. `135 % 60` is 15.',
      }),
      code(
        'javascript',
        'function area(width, height) {\n  return width * height;\n}\nconsole.log(area(3, 4));',
      ),
      quiz({
        question: 'What does the code above show?',
        options: ['7', '34', '12', 'undefined'],
        correct: 2,
        hint: 'The arguments go in by position. Which operation does the function do with them, and does it give the result back?',
        explanation:
          'The arguments go in order: `width` receives 3 and `height` receives 4. The function returns 3 × 4 = 12.',
      }),
    ],
  }),
);

// ─── Module 2 — Making decisions ───────────────────────────────────────────

const makingDecisions = module(
  'Making decisions',
  'Comparisons, if/else, logical operators and text: the code starts choosing what to do in each situation.',

  reading({
    title: 'Comparisons and booleans',
    minutes: 5,
    teaches: ['js.comparison'],
    requires: ['js.basic-types'],
    content: [
      h2('Yes-or-no questions'),
      p(
        'You have $50 in your account and want to send a payment of $80. Can you? The banking app answers that with a **comparison**:',
      ),
      code(
        'javascript',
        `const balance = 50;
const payment = 80;

console.log(balance >= payment); // false`,
      ),
      p(
        'Every comparison is a yes-or-no question, and the answer is always a **boolean**: `true` (yes) or `false` (no). You can show that result, store it in a variable or return it from a function.',
      ),
      table(
        ['Operator', 'Question', 'Example', 'Result'],
        ['`===`', 'Is it equal to?', '`5 === 5`', '`true`'],
        ['`!==`', 'Is it different from?', '`5 !== 5`', '`false`'],
        ['`>`', 'Is it greater than?', '`7 > 7`', '`false`'],
        ['`<`', 'Is it less than?', '`3 < 7`', '`true`'],
        ['`>=`', 'Is it greater than or equal to?', '`7 >= 7`', '`true`'],
        ['`<=`', 'Is it less than or equal to?', '`8 <= 7`', '`false`'],
      ),
      p(
        'Notice the difference between `>` and `>=`: someone who scored exactly 7 does **not** have a score greater than 7, but does have a score greater than or equal to 7. That boundary is where many bugs come from.',
      ),
      h2('Three equal signs'),
      p(
        'A single `=` you already know: it is assignment, "store". To **ask** whether two values are equal, use `===`.',
      ),
      p(
        'There is also `==`, with two signs, but it tries to convert the types before comparing and gives strange answers:',
      ),
      code(
        'javascript',
        `console.log(7 == "7");  // true  (it converted the text to a number)
console.log(7 === "7"); // false (number and string are different types)`,
      ),
      tip(
        'Always use `===` and `!==`. They only answer `true` when the value **and the type** are equal, with no surprises.',
      ),
      p(
        'Text can be compared too: `"yes" === "yes"` is `true`, but `"Yes" === "yes"` is `false`, because uppercase and lowercase letters are different characters.',
      ),
      code('javascript', `const age = 18;\nconst canDrive = age >= 18;`),
      quiz({
        question: 'In the code above, what is the value of `canDrive`?',
        options: ['18', '"true"', 'false', 'true'],
        correct: 3,
        hint: 'The comparison uses >=, not >. What does it answer when both sides are equal, and what type is that answer?',
        explanation:
          'The comparison `18 >= 18` asks "is it greater than or equal to?". Since it is equal, the answer is the boolean `true` (no quotes: it is not text), and that is the value stored in the variable.',
      }),
      quiz({
        kind: 'multiple',
        question: 'Which comparisons result in `true`?',
        options: ['`10 !== 5`', '`"10" === 10`', '`4 <= 4`', '`3 > 3`'],
        correct: [0, 2],
        hint: 'In each one, check whether the types match. Then, when both sides are the same number, ask whether the operator accepts equality.',
        explanation:
          '10 is different from 5, and 4 is less than or equal to 4. `"10" === 10` compares text with a number (different types give `false`) and 3 is not greater than itself.',
      }),
    ],
  }),

  reading({
    title: 'if, else if and else',
    minutes: 6,
    teaches: ['js.conditionals'],
    requires: ['js.comparison', 'js.functions'],
    content: [
      h2('Different paths'),
      p(
        'Until now your programs always ran the same lines. With `if`, a piece of code only runs when a condition is true:',
      ),
      code(
        'javascript',
        `function invoiceStatus(daysLate) {
  if (daysLate > 0) {
    return "Invoice overdue";
  } else {
    return "Invoice on time";
  }
}

console.log(invoiceStatus(3)); // Invoice overdue
console.log(invoiceStatus(0)); // Invoice on time`,
      ),
      p(
        'Read it like this: **if** the days late are more than zero, return "Invoice overdue"; **otherwise**, return "Invoice on time".',
      ),
      p(
        'The condition goes in parentheses and must result in `true` or `false`. The block in braces after `if` runs when it is `true`; the `else` block runs when it is `false`. The `else` is optional: without it, when the condition is false the program simply moves on to the next line.',
      ),
      h2('More than two paths'),
      p('To test several conditions in sequence, use `else if`:'),
      code(
        'javascript',
        `function shippingCost(orderValue) {
  if (orderValue >= 200) {
    return 0;
  } else if (orderValue >= 100) {
    return 10;
  } else {
    return 25;
  }
}

console.log(shippingCost(250)); // 0
console.log(shippingCost(120)); // 10
console.log(shippingCost(40));  // 25`,
      ),
      p(
        'JavaScript tests the conditions **from top to bottom** and enters only the **first** block whose condition is true. The others are skipped. That is why the $250 order ships for 0: it is also above 100, but the first test already settled it.',
      ),
      warn(
        'Order matters. If the test `orderValue >= 100` came first, the $250 order would enter it and pay 10 for shipping. Start with the most demanding condition.',
      ),
      tip(
        'In the condition, compare with `===`. Writing `if (x = 5)` asks nothing: it stores 5 in `x`.',
      ),
      code(
        'javascript',
        `function size(weight) {
  if (weight > 10) {
    return "large";
  } else if (weight > 5) {
    return "medium";
  } else {
    return "small";
  }
}

console.log(size(5));`,
      ),
      quiz({
        question: 'What does the code above show?',
        options: ['large', 'medium', 'small', 'undefined'],
        correct: 2,
        hint: 'Put 5 in the place of weight in each test, from top to bottom. Does > accept a number equal to the limit?',
        explanation:
          '`5 > 10` is false and so is `5 > 5` (5 is not greater than itself). Since no condition was true, the `else` block runs.',
      }),
      code(
        'javascript',
        `function ageGroup(age) {
  if (age >= 0) {
    return "child";
  } else if (age >= 12) {
    return "teen";
  } else if (age >= 18) {
    return "adult";
  }
}`,
      ),
      quiz({
        question:
          'The function above should classify the age, but `ageGroup(30)` returns "child". Why?',
        options: [
          'An `else` is missing at the end',
          'The first condition is already true for 30, and only the first true block runs',
          '`>=` does not work with numbers greater than 18',
          'A function cannot have more than one `return`',
        ],
        correct: 1,
        hint: 'Follow the code with age at 30, starting from the top. Which tests does JavaScript actually get to evaluate?',
        explanation:
          '30 is greater than or equal to 0, so the first test already passes and the others are never evaluated. The fix is to reverse the order: test `>= 18` first, then `>= 12`, and leave "child" for last.',
      }),
    ],
  }),

  exercise({
    title: 'Even or odd',
    minutes: 5,
    practices: ['js.conditionals', 'js.arithmetic-operators'],
    content: [
      p(
        'Complete `isEven` so it returns `true` when the number is even and `false` when it is odd.',
      ),
      code('javascript', `isEven(4);  // true\nisEven(7);  // false`),
      tip(
        'A number is even when the remainder of dividing it by 2 is zero. You can use `if` and `else`, or remember that a comparison already results in `true` or `false` and return it directly.',
      ),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'isEven',
      starterCode: `function isEven(number) {
  // return true if number is even, false if it is odd
}
`,
      solutionCode: `function isEven(number) {
  return number % 2 === 0;
}
`,
      wrongCode: `function isEven(number) {
  return number / 2 === 0;
}
`,
      visibleTests: [
        test('4 is even', [4], true),
        test('7 is odd', [7], false),
      ],
      hiddenTests: [
        test('zero is even', [0], true),
        test('1 is odd', [1], false),
        test('negative even number', [-2], true),
        test('negative odd number', [-3], false),
        test('large number', [1000], true),
      ],
    },
  }),

  exercise({
    title: 'Grading the score',
    minutes: 6,
    practices: ['js.conditionals', 'js.comparison'],
    content: [
      p(
        'Complete `gradeStatus` so it returns the status of a student from the final score (from 0 to 10):',
      ),
      ul(
        '`"Pass"` for a score of 7 or more',
        '`"Retake"` for a score from 5 up to less than 7',
        '`"Fail"` for a score below 5',
      ),
      code(
        'javascript',
        `gradeStatus(8);  // "Pass"
gradeStatus(6);  // "Retake"
gradeStatus(3);  // "Fail"`,
      ),
      tip(
        'Mind the boundaries: a score of exactly 7 passes, and a score of exactly 5 goes to the retake.',
      ),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'gradeStatus',
      starterCode: `function gradeStatus(score) {
  // return "Pass", "Retake" or "Fail"
}
`,
      solutionCode: `function gradeStatus(score) {
  if (score >= 7) {
    return "Pass";
  } else if (score >= 5) {
    return "Retake";
  } else {
    return "Fail";
  }
}
`,
      wrongCode: `function gradeStatus(score) {
  if (score > 7) {
    return "Pass";
  } else if (score > 5) {
    return "Retake";
  } else {
    return "Fail";
  }
}
`,
      visibleTests: [
        test('a score of 8 passes', [8], 'Pass'),
        test('a score of 6 is a retake', [6], 'Retake'),
        test('a score of 3 fails', [3], 'Fail'),
      ],
      hiddenTests: [
        test('exactly 7 passes', [7], 'Pass'),
        test('exactly 5 is a retake', [5], 'Retake'),
        test('score of zero', [0], 'Fail'),
        test('top score', [10], 'Pass'),
        test('6.9 is still a retake', [6.9], 'Retake'),
        test('4.9 still fails', [4.9], 'Fail'),
      ],
    },
  }),

  reading({
    title: 'Logical operators: &&, || and !',
    minutes: 6,
    teaches: ['js.logical-operators'],
    requires: ['js.conditionals'],
    content: [
      h2('Combining conditions'),
      p(
        'For the subway gate to open, having the card is not enough: you need the card **and** enough balance. One comparison alone does not cover it. The **logical operators** combine booleans:',
      ),
      code(
        'javascript',
        `const hasCard = true;
const balance = 3;
const fare = 5;

console.log(hasCard && balance >= fare); // false`,
      ),
      table(
        ['Operator', 'Name', 'The result is `true` when'],
        ['`&&`', 'AND', 'both sides are `true`'],
        ['`||`', 'OR', 'at least one side is `true`'],
        ['`!`', 'NOT', 'the value was `false` (it inverts)'],
      ),
      p(
        'In the example, `hasCard` is `true`, but `balance >= fare` is `false`. With `&&`, one false side is enough for the result to be `false`.',
      ),
      h2('OR and NOT'),
      code(
        'javascript',
        `const age = 67;
const student = false;
const paysHalf = student || age >= 60;
console.log(paysHalf); // true

const storeOpen = false;
console.log(!storeOpen); // true`,
      ),
      p(
        'With `||`, one true side is enough: the person is not a student, but is 60 or older. And `!` goes in front of a value and inverts it: `!storeOpen` reads "the store is **not** open".',
      ),
      h2('Inside the if'),
      p(
        'The conditions of an `if` are where these operators show up most. To know whether a value is inside a range, for example, you need two comparisons joined by `&&`:',
      ),
      code(
        'javascript',
        `function isRushHour(hour) {
  if (hour >= 17 && hour < 20) {
    return true;
  }
  return false;
}

console.log(isRushHour(18)); // true
console.log(isRushHour(20)); // false`,
      ),
      warn(
        'In math you write `17 <= hour < 20`. In JavaScript that does not work the way you expect: write both comparisons, `hour >= 17 && hour < 20`.',
      ),
      tip(
        'When mixing `&&` and `||` in the same condition, use parentheses to make clear what goes together: `a || (b && c)`. Without parentheses, `&&` is resolved before `||`.',
      ),
      quiz({
        question:
          'An app gives free shipping when the order is over $100 or when the customer is a subscriber. Which condition represents that rule?',
        options: [
          '`value > 100 || subscriber`',
          '`value > 100 && subscriber`',
          '`!(value > 100) || subscriber`',
          '`value > 100 || !subscriber`',
        ],
        correct: 0,
        hint: 'Test each condition with two customers: a subscriber who spends $20 and a non-subscriber who spends $150. What does the rule say about each?',
        explanation:
          'The rule says "or": one of the two being true is enough, and that is what `||` does. With `&&` the customer would have to meet both at once, and the options with `!` invert one of the conditions.',
      }),
      code(
        'javascript',
        `const raining = true;
const hasUmbrella = false;
const getsWet = raining && !hasUmbrella;`,
      ),
      quiz({
        question: 'In the code above, what is the value of `getsWet`?',
        options: ['false', 'undefined', 'true', '"raining"'],
        correct: 2,
        hint: 'Resolve the ! first: what does !hasUmbrella become? Then join it with raining, remembering what && requires.',
        explanation:
          '`!hasUmbrella` inverts `false` into `true`. That leaves `true && true`, which is `true`: it is raining and there is no umbrella.',
      }),
    ],
  }),

  exercise({
    title: 'Can they watch the movie?',
    minutes: 6,
    practices: ['js.logical-operators', 'js.comparison'],
    content: [
      p('A movie is rated 16. The theater follows this rule:'),
      ul(
        'anyone **16 or older** gets in;',
        'anyone **from 12 to 15** only gets in with a guardian;',
        'anyone **under 12** does not get in, even with a guardian.',
      ),
      p(
        'Complete `canWatch`. It receives the age and a boolean saying whether the person is with a guardian, and returns `true` or `false`.',
      ),
      code(
        'javascript',
        `canWatch(18, false); // true
canWatch(14, true);  // true
canWatch(14, false); // false`,
      ),
      tip(
        '`withGuardian` is already `true` or `false`: you can use it directly in a condition, without comparing it to anything.',
      ),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'canWatch',
      starterCode: `function canWatch(age, withGuardian) {
  // return true if the person can enter the screening
}
`,
      solutionCode: `function canWatch(age, withGuardian) {
  return age >= 16 || (age >= 12 && withGuardian);
}
`,
      wrongCode: `function canWatch(age, withGuardian) {
  return age >= 16 || withGuardian;
}
`,
      visibleTests: [
        test('an adult alone gets in', [18, false], true),
        test('age 14 with a guardian gets in', [14, true], true),
        test('age 14 alone does not get in', [14, false], false),
      ],
      hiddenTests: [
        test('exactly 16, alone, gets in', [16, false], true),
        test('exactly 12 with a guardian gets in', [12, true], true),
        test('age 12 alone does not get in', [12, false], false),
        test('age 10 does not get in even with a guardian', [10, true], false),
        test('age 15 with a guardian gets in', [15, true], true),
        test('age 11 alone does not get in', [11, false], false),
        test('an adult with company gets in too', [40, true], true),
      ],
    },
  }),

  reading({
    title: 'Working with text',
    minutes: 6,
    teaches: ['js.strings'],
    requires: ['js.variables'],
    content: [
      h2('Building sentences'),
      p(
        'Almost every program builds messages: "Hello, Ana!", "Your order is out for delivery". You have already seen that `+` joins text. That is called **concatenation**:',
      ),
      code(
        'javascript',
        `const name = "Ana";
const points = 120;

console.log("Hello, " + name + "! You have " + points + " points.");`,
      ),
      p(
        'It works, but with many pieces it gets hard to read and easy to forget a space. The **template literal** solves that: write the text between backticks instead of quotes, and put each value inside `${ }`:',
      ),
      code(
        'javascript',
        `console.log(\`Hello, \${name}! You have \${points} points.\`);
// Hello, Ana! You have 120 points.`,
      ),
      p(
        'Any expression fits inside `${ }`: a variable, a calculation, a function call.',
      ),
      h2('Asking the text questions'),
      p(
        'Every string comes with ready-made tools. You use them by writing a period after the text:',
      ),
      code(
        'javascript',
        `const city = "Portland";

console.log(city.length);            // 8
console.log(city.toUpperCase());     // PORTLAND
console.log(city.toLowerCase());     // portland
console.log(city.includes("land"));  // true
console.log(city.includes("p"));     // false`,
      ),
      ul(
        '`length` is the number of characters. Spaces count too.',
        '`toUpperCase()` and `toLowerCase()` return **a new string**, all in uppercase or all in lowercase. The original does not change.',
        '`includes(piece)` answers `true` or `false`: does the text contain this piece? It tells uppercase from lowercase, which is why it did not find `"p"` in `"Portland"`.',
      ),
      h2('One character at a time'),
      p(
        'Each character has a position, called an **index**, and counting **starts at zero**. Use square brackets to get one of them:',
      ),
      code(
        'javascript',
        `console.log(city[0]); // P
console.log(city[1]); // o
console.log(city[7]); // d (the last one: length - 1)`,
      ),
      info(
        'To turn a number into text, use `String(42)`, which returns `"42"`.',
      ),
      code(
        'javascript',
        `const product = "Coffee";
const price = 18;

console.log(\`\${product}: $\${price * 2}\`);`,
      ),
      quiz({
        question: 'What does the code above show?',
        options: [
          'Coffee: $36',
          'Coffee: $18 * 2',
          'product: $price * 2',
          'Coffee: $182',
        ],
        correct: 0,
        hint: 'Look at what is inside each ${ } and what is outside. What does JavaScript do with an expression before putting it into the text?',
        explanation:
          'Each `${ }` is replaced by the result of the expression inside it: `product` becomes "Coffee" and `price * 2` is calculated before going into the text, giving 36.',
      }),
      quiz({
        kind: 'multiple',
        question: 'For the word `"cat"`, which statements are true?',
        options: [
          '`"cat".length` is 3',
          '`"cat"[1]` is "c"',
          '`"cat".includes("at")` is `true`',
          '`"cat".toUpperCase()` is "Cat"',
        ],
        correct: [0, 2],
        hint: 'Number the letters the way JavaScript does, and ask whether each method acts on one letter or on the whole word.',
        explanation:
          'There are 3 characters and the piece "at" is inside the word. The index starts at zero, so `[1]` is "a" (the "c" is at `[0]`), and `toUpperCase()` turns every letter into uppercase: "CAT".',
      }),
    ],
  }),

  exercise({
    title: 'Good morning, good afternoon, good evening',
    minutes: 7,
    practices: ['js.strings', 'js.conditionals', 'js.logical-operators'],
    content: [
      p(
        'Complete `greeting` to greet a person according to the time of day. The hour is a whole number from 0 to 23.',
      ),
      ul(
        'from 5 to 11: `"Good morning"`',
        'from 12 to 17: `"Good afternoon"`',
        'at the other hours (from 18 to 23 and from 0 to 4): `"Good evening"`',
      ),
      p(
        'The returned text has the greeting, a comma, a space, the name and an exclamation mark.',
      ),
      code(
        'javascript',
        `greeting("Ana", 9);   // "Good morning, Ana!"
greeting("Cal", 20);  // "Good evening, Cal!"`,
      ),
      tip(
        'Do it in two steps: first find the right greeting and store it in a variable; then build the final text just once, with a template literal.',
      ),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'greeting',
      starterCode: `function greeting(name, hour) {
  // 1. find the right greeting for the hour
  // 2. return the text in the format "Good morning, Ana!"
}
`,
      solutionCode: `function greeting(name, hour) {
  let phrase = "Good evening";
  if (hour >= 5 && hour < 12) {
    phrase = "Good morning";
  } else if (hour >= 12 && hour < 18) {
    phrase = "Good afternoon";
  }
  return \`\${phrase}, \${name}!\`;
}
`,
      wrongCode: `function greeting(name, hour) {
  let phrase = "Good evening";
  if (hour < 12) {
    phrase = "Good morning";
  } else if (hour < 18) {
    phrase = "Good afternoon";
  }
  return \`\${phrase}, \${name}!\`;
}
`,
      visibleTests: [
        test("9 o'clock is good morning", ['Ana', 9], 'Good morning, Ana!'),
        test('15 hours is good afternoon', ['Bea', 15], 'Good afternoon, Bea!'),
        test('20 hours is good evening', ['Cal', 20], 'Good evening, Cal!'),
      ],
      hiddenTests: [
        test(
          "5 o'clock is already good morning",
          ['Dee', 5],
          'Good morning, Dee!',
        ),
        test(
          "11 o'clock is still good morning",
          ['Edu', 11],
          'Good morning, Edu!',
        ),
        test('noon is good afternoon', ['Zoë', 12], 'Good afternoon, Zoë!'),
        test(
          '17 hours is still good afternoon',
          ['Gabi', 17],
          'Good afternoon, Gabi!',
        ),
        test(
          '18 hours is already good evening',
          ['Hugo', 18],
          'Good evening, Hugo!',
        ),
        test('midnight is good evening', ['Iris', 0], 'Good evening, Iris!'),
        test(
          '4 in the morning is good evening',
          ['João', 4],
          'Good evening, João!',
        ),
        test('two-word name', ['Mary Ann', 8], 'Good morning, Mary Ann!'),
      ],
    },
  }),
);

// ─── Module 3 — Repeating tasks ────────────────────────────────────────────

const repeatingTasks = module(
  'Repeating tasks',
  'while and for loops, the accumulator pattern and how to follow by hand what the code does.',

  reading({
    title: 'while: repeat as long as',
    minutes: 6,
    teaches: ['js.while'],
    requires: ['js.conditionals', 'js.variables'],
    content: [
      h2('Do it again, and again'),
      p(
        'You want to buy $300 headphones and can save $80 a month. How many months until you have the money? In your head you would do this: add 80 and check whether you got there; add 80 again and check again. You **repeat** the same step as long as money is missing. `while` does exactly that:',
      ),
      code(
        'javascript',
        `let saved = 0;
let months = 0;

while (saved < 300) {
  saved = saved + 80;
  months = months + 1;
}

console.log(months); // 4`,
      ),
      p(
        '`while` looks like an `if`, with one difference: when the block ends, JavaScript **goes back to the top** and tests the condition again. As long as it is `true`, the block runs again. When it is `false`, the program moves on to the line after the closing brace.',
      ),
      p(
        'Each pass through the block is an **iteration**, and the whole structure is a **loop**. Here `saved` is 80, 160, 240 and 320. On the fourth iteration, `320 < 300` is false and the loop stops.',
      ),
      h2('Counting the laps'),
      p(
        'Another common use is repeating something a fixed number of times, with a **counter** variable:',
      ),
      code(
        'javascript',
        `let counter = 1;

while (counter <= 3) {
  console.log("Lap " + counter);
  counter = counter + 1;
}
// Lap 1
// Lap 2
// Lap 3`,
      ),
      p(
        'Three pieces make this loop work: the counter **starts** with a value, the **condition** says how long to continue and, inside the block, the counter **changes**.',
      ),
      danger(
        'If nothing inside the block changes the condition, it never becomes `false` and the loop runs forever. That is an **infinite loop**, which freezes the program. Delete the line `counter = counter + 1` from the example and that is what happens. Always check: what, inside the block, makes the condition false at some point?',
      ),
      info('If the condition starts out false, the block never runs at all.'),
      code(
        'javascript',
        `let n = 10;
let laps = 0;

while (n > 0) {
  n = n - 4;
  laps = laps + 1;
}`,
      ),
      quiz({
        question: 'In the code above, what is the value of `laps` at the end?',
        options: ['2', '3', '4', 'The loop never ends'],
        correct: 1,
        hint: 'Make a table with n and laps, testing n > 0 before each iteration. What does the condition say once n drops below zero?',
        explanation:
          '`n` is 10, then 6, 2 and -2. With 6 and with 2 the condition `n > 0` is still true; with -2 it becomes false. That makes 3 iterations.',
      }),
      code(
        'javascript',
        `let i = 0;

while (i < 5) {
  console.log(i);
}`,
      ),
      quiz({
        question: 'What is wrong with the code above?',
        options: [
          'The condition should use `<=`',
          '`console.log` cannot go inside a loop',
          '`i` should be created with `const`',
          '`i` never changes, so the condition is always true and the loop never ends',
        ],
        correct: 3,
        hint: 'Trace the first two iterations, writing down the value of i and the result of the condition each time.',
        explanation:
          'Nothing inside the block changes `i`, which stays at 0 forever, and `0 < 5` is always `true`: an infinite loop. A line such as `i = i + 1` is missing inside the block.',
      }),
    ],
  }),

  reading({
    title: 'for: repeat a number of times',
    minutes: 6,
    teaches: ['js.for'],
    requires: ['js.while'],
    content: [
      h2('The counter on a single line'),
      p(
        'In a loop with a counter, the three pieces are spread out: the start before the `while`, the condition in the parentheses and the change at the end of the block. It is easy to forget one. `for` puts all three on the first line:',
      ),
      code(
        'javascript',
        `for (let i = 1; i <= 3; i++) {
  console.log("Lap " + i);
}
// Lap 1
// Lap 2
// Lap 3`,
      ),
      p('Inside the parentheses, separated by semicolons, you have:'),
      ol(
        'The **start** (`let i = 1`): runs once, before everything else.',
        'The **condition** (`i <= 3`): tested before each iteration. When it gives `false`, the loop ends.',
        'The **step** (`i++`): runs at the end of each iteration.',
      ),
      p(
        'The name `i` is a habit for counters, but it can be anything. And `i++` is a shortcut:',
      ),
      table(
        ['Shortcut', 'Is the same as'],
        ['`i++`', '`i = i + 1`'],
        ['`i--`', '`i = i - 1`'],
        ['`total += 5`', '`total = total + 5`'],
        ['`total -= 5`', '`total = total - 5`'],
      ),
      h2('Accumulating a result'),
      p(
        'Often the loop is there to build a value little by little. Create a variable **before** the loop and update it on each iteration. It is called an **accumulator**:',
      ),
      code(
        'javascript',
        `// Savings challenge: $10 in week 1, $20 in week 2...
let saved = 0;

for (let week = 1; week <= 4; week++) {
  saved += week * 10;
}

console.log(saved); // 100`,
      ),
      p(
        'The accumulator has to be born outside the loop. If it were created inside the block, it would go back to zero on every iteration.',
      ),
      h2('Other steps'),
      p('The counter does not have to move one by one, or forward:'),
      code(
        'javascript',
        `for (let i = 10; i >= 0; i -= 5) {
  console.log(i);
}
// 10
// 5
// 0`,
      ),
      tip(
        'Use `for` when you know how many times to repeat. Use `while` when you only know the stopping condition, as in the saving-money example.',
      ),
      code(
        'javascript',
        `let sum = 0;

for (let i = 1; i <= 3; i++) {
  sum += i * 2;
}`,
      ),
      quiz({
        question: 'In the code above, what is the value of `sum` at the end?',
        options: ['6', '8', '18', '12'],
        correct: 3,
        hint: 'Write down i and sum on each iteration. What gets added is not i itself, and <= decides whether the limit takes part.',
        explanation:
          '`i` is 1, 2 and 3. On each iteration the accumulator receives twice `i`: 2, then 4, then 6. In total, 2 + 4 + 6 = 12.',
      }),
      quiz({
        question:
          'How many times does the block of `for (let i = 0; i < 5; i++)` run?',
        options: ['5', '4', '6', 'None'],
        correct: 0,
        hint: 'List the values i takes, beginning with the one in let i = 0. With <, does the limit itself get in?',
        explanation:
          '`i` goes through the values 0, 1, 2, 3 and 4: five iterations. When `i` reaches 5, the condition `i < 5` is false and the loop ends. Starting at 0 and using `<` is the most common way to repeat N times.',
      }),
    ],
  }),

  exercise({
    title: 'Sum from 1 to n',
    minutes: 6,
    practices: ['js.for'],
    content: [
      p(
        'Complete `sumUpTo` so it returns the sum of all whole numbers from 1 to `n`.',
      ),
      code(
        'javascript',
        `sumUpTo(4);  // 10  (1 + 2 + 3 + 4)
sumUpTo(1);  // 1`,
      ),
      p('When `n` is 0, there is nothing to add and the result is 0.'),
      tip(
        'Create an accumulator before the loop and use a `for` that goes from 1 to `n`. Check the condition: `n` itself has to go into the sum.',
      ),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'sumUpTo',
      starterCode: `function sumUpTo(n) {
  // add 1 + 2 + ... + n and return the result
}
`,
      solutionCode: `function sumUpTo(n) {
  let sum = 0;
  for (let i = 1; i <= n; i++) {
    sum += i;
  }
  return sum;
}
`,
      wrongCode: `function sumUpTo(n) {
  let sum = 0;
  for (let i = 1; i < n; i++) {
    sum += i;
  }
  return sum;
}
`,
      visibleTests: [
        test('sum up to 4 is 10', [4], 10),
        test('sum up to 1 is 1', [1], 1),
      ],
      hiddenTests: [
        test('sum up to 0 is 0', [0], 0),
        test('sum up to 2 is 3', [2], 3),
        test('sum up to 10 is 55', [10], 55),
        test('sum up to 100 is 5050', [100], 5050),
      ],
    },
  }),

  reading({
    title: 'Tracing: following the code by hand',
    minutes: 6,
    teaches: ['prog.tracing'],
    requires: ['js.for'],
    content: [
      h2('Be the computer'),
      p(
        'Your code ran and gave a result you did not expect. Guessing the reason does not help. What helps is **tracing**: running the code by hand, line by line, writing down the value of each variable, as if you were the computer.',
      ),
      p(
        'This function should count how many numbers from 1 to `limit` are multiples of 3. Up to 6 there are two (3 and 6), but it answers 1:',
      ),
      code(
        'javascript',
        `function countMultiplesOf3(limit) {
  let count = 0;
  for (let i = 1; i < limit; i++) {
    if (i % 3 === 0) {
      count++;
    }
  }
  return count;
}

console.log(countMultiplesOf3(6)); // 1`,
      ),
      p(
        'Draw a table with one column for each variable or condition, and fill in one row per iteration:',
      ),
      table(
        ['`i`', '`i < 6`', '`i % 3 === 0`', '`count`'],
        ['1', 'true', 'false', '0'],
        ['2', 'true', 'false', '0'],
        ['3', 'true', 'true', '1'],
        ['4', 'true', 'false', '1'],
        ['5', 'true', 'false', '1'],
        ['6', 'false: the loop stops', 'never tested', '1'],
      ),
      p(
        'The last row shows the problem: when `i` reaches 6, the condition `i < 6` is already false and 6 is never examined. The right condition is `i <= limit`. This "one too few" mistake at the edge of a loop is so common it has a name: *off-by-one*.',
      ),
      h2('How to do it'),
      ol(
        'Pick a **small** input for which you know the right answer.',
        'Write down the starting value of each variable.',
        'Run one line at a time, without skipping. Did a variable change? Update the table.',
        'Do what the code **says**, not what you think it should do.',
      ),
      h2('Let the computer help'),
      p(
        'A `console.log` placed inside the loop writes the same table for you:',
      ),
      code(
        'javascript',
        `for (let i = 1; i < limit; i++) {
  console.log(\`i: \${i}, count: \${count}\`);
  // ...
}`,
      ),
      p(
        'Compare what shows up with what you expected: the first different line points to where the mistake is. Once it is solved, delete those `console.log` lines.',
      ),
      code(
        'javascript',
        `let a = 1;
let b = 0;

for (let i = 0; i < 3; i++) {
  b = a + b;
  a = a + 1;
}`,
      ),
      quiz({
        question:
          'Trace the code above. What are the values of `a` and `b` at the end?',
        options: [
          'a = 3, b = 3',
          'a = 4, b = 6',
          'a = 4, b = 10',
          'a = 3, b = 6',
        ],
        correct: 1,
        hint: 'The order of the two lines inside the loop matters: when b is calculated, has a already increased? Make a table with one row per iteration.',
        explanation:
          'There are three iterations. In the first, `b` becomes 1 and `a` becomes 2. In the second, `b` becomes 3 and `a` becomes 3. In the third, `b` becomes 6 and `a` becomes 4. On each line, `b` uses the value `a` had before the increase.',
      }),
      code(
        'javascript',
        `let balance = 100;

for (let month = 1; month <= 3; month++) {
  balance = balance - 30;
  console.log(\`month \${month}: \${balance}\`);
}`,
      ),
      quiz({
        question: 'What is the second line the code above shows?',
        options: ['month 2: 70', 'month 1: 70', 'month 2: 10', 'month 2: 40'],
        correct: 3,
        hint: 'On each iteration, what runs first: the subtraction or the console.log? Write down the balance at the moment each line appears.',
        explanation:
          'The `console.log` comes after the subtraction. On the first iteration the balance drops to 70 and "month 1: 70" appears; on the second it drops to 40 and "month 2: 40" appears.',
      }),
    ],
  }),

  exercise({
    title: 'Counting vowels',
    minutes: 7,
    practices: ['js.for', 'js.strings', 'js.conditionals'],
    content: [
      p(
        'Complete `countVowels` so it returns how many vowels (a, e, i, o, u) a text has. Uppercase vowels count too. The texts in the tests have no accents.',
      ),
      code(
        'javascript',
        `countVowels("banana");  // 3
countVowels("Orange");  // 3`,
      ),
      tip(
        'Go through the text with a `for`, from index 0 to the last one, taking one character at a time with `text[i]`. To know whether a character is a vowel, ask whether the text `"aeiou"` contains it, with `includes`. And the uppercase ones? Turn the text into lowercase before you start.',
      ),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'countVowels',
      starterCode: `function countVowels(text) {
  // go through the text and count the characters that are vowels
}
`,
      solutionCode: `function countVowels(text) {
  const lower = text.toLowerCase();
  let count = 0;
  for (let i = 0; i < lower.length; i++) {
    if ("aeiou".includes(lower[i])) {
      count++;
    }
  }
  return count;
}
`,
      wrongCode: `function countVowels(text) {
  let count = 0;
  for (let i = 0; i < text.length; i++) {
    if ("aeiou".includes(text[i])) {
      count++;
    }
  }
  return count;
}
`,
      visibleTests: [
        test('banana has 3 vowels', ['banana'], 3),
        test('the capital O of Orange counts', ['Orange'], 3),
      ],
      hiddenTests: [
        test('an empty text has 0 vowels', [''], 0),
        test('text with no vowels', ['rtmp'], 0),
        test('all the vowels in uppercase', ['AEIOU'], 5),
        test('sentence with a space', ['Good idea'], 5),
        test('vowel in the last position', ['pixe'], 2),
      ],
    },
  }),

  exercise({
    title: 'FizzBuzz',
    minutes: 7,
    practices: [
      'js.conditionals',
      'js.arithmetic-operators',
      'js.logical-operators',
    ],
    content: [
      p(
        'FizzBuzz is a counting game that became a classic of job interviews. Complete `fizzBuzz` so that, for **one** number, it returns:',
      ),
      ul(
        '`"FizzBuzz"` if it is a multiple of both 3 and 5;',
        '`"Fizz"` if it is a multiple of 3 only;',
        '`"Buzz"` if it is a multiple of 5 only;',
        'the number itself, **as text**, in the other cases.',
      ),
      code(
        'javascript',
        `fizzBuzz(9);   // "Fizz"
fizzBuzz(10);  // "Buzz"
fizzBuzz(30);  // "FizzBuzz"
fizzBuzz(7);   // "7"`,
      ),
      tip(
        'Think about the order of the tests: 30 is a multiple of 3, but the answer is not "Fizz". And notice that the last case returns the text `"7"`, not the number 7: use `String(number)`.',
      ),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'fizzBuzz',
      starterCode: `function fizzBuzz(number) {
  // return "Fizz", "Buzz", "FizzBuzz" or the number as text
}
`,
      solutionCode: `function fizzBuzz(number) {
  if (number % 3 === 0 && number % 5 === 0) {
    return "FizzBuzz";
  } else if (number % 3 === 0) {
    return "Fizz";
  } else if (number % 5 === 0) {
    return "Buzz";
  }
  return String(number);
}
`,
      wrongCode: `function fizzBuzz(number) {
  if (number % 3 === 0) {
    return "Fizz";
  } else if (number % 5 === 0) {
    return "Buzz";
  } else if (number % 3 === 0 && number % 5 === 0) {
    return "FizzBuzz";
  }
  return String(number);
}
`,
      visibleTests: [
        test('9 is Fizz', [9], 'Fizz'),
        test('10 is Buzz', [10], 'Buzz'),
        test('30 is FizzBuzz', [30], 'FizzBuzz'),
        test('7 becomes the text "7"', [7], '7'),
      ],
      hiddenTests: [
        test('15 is FizzBuzz', [15], 'FizzBuzz'),
        test('3 is Fizz', [3], 'Fizz'),
        test('5 is Buzz', [5], 'Buzz'),
        test('1 becomes the text "1"', [1], '1'),
        test('98 becomes the text "98"', [98], '98'),
        test('100 is Buzz', [100], 'Buzz'),
      ],
    },
  }),

  exercise({
    title: 'Countdown',
    minutes: 7,
    practices: ['js.for', 'js.strings'],
    content: [
      p(
        'Before a race everyone counts down together. Complete `countdown` so it returns **a text** with the numbers from `n` down to 1, each followed by a space, ending with `"Go!"`.',
      ),
      code(
        'javascript',
        `countdown(3);  // "3 2 1 Go!"
countdown(1);  // "1 Go!"`,
      ),
      p('When `n` is 0, the result is just `"Go!"`.'),
      tip(
        'The accumulator can be text too: start with `""` (an empty text) and add a piece on each iteration. The loop has to move backward, from `n` down to 1.',
      ),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'countdown',
      starterCode: `function countdown(n) {
  // build and return a text such as "3 2 1 Go!"
}
`,
      solutionCode: `function countdown(n) {
  let text = "";
  for (let i = n; i >= 1; i--) {
    text += \`\${i} \`;
  }
  return text + "Go!";
}
`,
      wrongCode: `function countdown(n) {
  let text = "";
  for (let i = 1; i <= n; i++) {
    text += \`\${i} \`;
  }
  return text + "Go!";
}
`,
      visibleTests: [
        test('countdown from 3', [3], '3 2 1 Go!'),
        test('countdown from 1', [1], '1 Go!'),
      ],
      hiddenTests: [
        test('from 0 only the ending is left', [0], 'Go!'),
        test('countdown from 2', [2], '2 1 Go!'),
        test('countdown from 5', [5], '5 4 3 2 1 Go!'),
        test(
          'countdown from 10, with a two-digit number',
          [10],
          '10 9 8 7 6 5 4 3 2 1 Go!',
        ),
      ],
    },
  }),

  quizLesson({
    title: 'Review: decisions and loops',
    minutes: 7,
    practices: [
      'js.comparison',
      'js.conditionals',
      'js.logical-operators',
      'js.strings',
      'js.while',
      'js.for',
      'prog.tracing',
    ],
    content: [
      p(
        'Seven questions about the last two modules. Several ask you to predict the result of some code: trace it, with no hurry.',
      ),
      code(
        'javascript',
        `const age = 15;
const hasTicket = true;

console.log(age >= 16 || !hasTicket);`,
      ),
      quiz({
        question: 'What does the code above show?',
        options: ['false', 'true', '15', 'undefined'],
        correct: 0,
        hint: 'Resolve each side separately: the comparison with age, and the ! applied to hasTicket. Then ask what || needs from the two sides.',
        explanation:
          '`15 >= 16` is false, and `!hasTicket` inverts `true` into `false`. With `||`, at least one side has to be true; since both are false, the result is `false`.',
      }),
      code(
        'javascript',
        `function discount(value) {
  if (value > 100) {
    return 20;
  } else if (value > 50) {
    return 10;
  }
  return 0;
}

console.log(discount(100));`,
      ),
      quiz({
        question: 'What does the code above show?',
        options: ['0', '20', '100', '10'],
        correct: 3,
        hint: 'Put the value from the call into each test, in order. What does > answer when both sides are equal?',
        explanation:
          '100 is not greater than 100, so the first test fails. The second, `100 > 50`, is true and the function returns 10. For 100 to fall in the first range, the condition would have to be `>=`.',
      }),
      code(
        'javascript',
        `let text = "";

for (let i = 0; i < 3; i++) {
  text += "ab"[i % 2];
}`,
      ),
      quiz({
        question: 'In the code above, what is the value of `text` at the end?',
        options: ['"ab"', '"abab"', '"aab"', '"aba"'],
        correct: 3,
        hint: 'Make a table with i and i % 2 for each iteration. The remainder chooses which letter of "ab" joins the text.',
        explanation:
          '`i % 2` is 0, 1 and 0 on the three iterations. `"ab"[0]` is "a" and `"ab"[1]` is "b", so the text receives "a", then "b", then "a".',
      }),
      quiz({
        kind: 'match',
        question: 'Match each situation to the best tool for it.',
        pairs: [
          ['Repeat a block exactly 10 times', 'for'],
          [
            'Repeat while there is balance, without knowing how many times',
            'while',
          ],
          ['Run a block only if the password is correct', 'if'],
          ['Require two conditions at the same time', '&&'],
        ],
        distractors: ['||'],
        hint: 'Two pairs look alike. In one, ask whether the number of repetitions is known; in the other, whether both sides are needed or one is enough.',
        explanation:
          '`for` fits when the number of repetitions is known and `while` when only the stopping condition is. `if` decides whether a block runs or not, and `&&` only gives `true` when both sides are true (`||` is satisfied with one).',
      }),
      code(
        'javascript',
        `let total = 0;
let i = 1;

while (i < 10) {
  total += i;
  i = i * 2;
}`,
      ),
      quiz({
        question: 'In the code above, what is the value of `total` at the end?',
        options: ['7', '10', '15', '31'],
        correct: 2,
        hint: 'Here i does not go up one by one. Write down i and total on each iteration, and stop when the condition fails.',
        explanation:
          '`i` doubles on each iteration: 1, 2, 4, 8. All are less than 10 and go into the sum: 1 + 2 + 4 + 8 = 15. The next value, 16, makes the condition false.',
      }),
      quiz({
        kind: 'multiple',
        question: 'Which expressions result in `true`?',
        options: [
          '`"Cat".toLowerCase() === "cat"`',
          '`"banana".length === 5`',
          '`"notebook".includes("book")`',
          '`"7" === 7`',
        ],
        correct: [0, 2],
        hint: 'Work out the left side of each one first. Then remember that === compares the type too, and that length counts every character.',
        explanation:
          '`toLowerCase()` turns "Cat" into "cat", and "book" is a piece of "notebook". "banana" has 6 characters, and `"7" === 7` compares text with a number: different types give `false`.',
      }),
      quiz({
        kind: 'order',
        question:
          'In `for (let i = 0; i < 2; i++) { ... }`, in what order do things happen from the start of the loop?',
        options: [
          'Runs `let i = 0`',
          'Tests `i < 2`',
          'Runs the block in braces',
          'Runs `i++`',
        ],
        hint: 'Separate what happens a single time from what repeats. And does the block use the value of i from before or after the increase?',
        explanation:
          'The start runs only once. After that the cycle is always the same: test the condition, run the block, apply the step and go back to the condition.',
      }),
    ],
  }),
);

// ─── Module 4 — Lists and objects ──────────────────────────────────────────

const listsAndObjects = module(
  'Lists and objects',
  'Arrays, for...of, objects and the map and filter functions: how to store and transform a lot of data at once.',

  reading({
    title: 'Arrays: lists of values',
    minutes: 6,
    teaches: ['js.arrays'],
    requires: ['js.variables', 'js.for'],
    content: [
      h2('Many values, one name'),
      p(
        'Storing the scores of one student in `score1`, `score2` and `score3` sort of works. But what about the scores of a class of 40? An **array** (or list) holds several values, in order, inside a single variable:',
      ),
      code(
        'javascript',
        `const scores = [7, 9, 5];
const groceries = ["rice", "beans", "coffee"];

console.log(scores.length); // 3`,
      ),
      p(
        'The values go inside square brackets, separated by commas. Each one is an **element**. As with strings, `length` says how many there are and each element has an **index that starts at zero**:',
      ),
      code(
        'javascript',
        `console.log(groceries[0]); // rice
console.log(groceries[2]); // coffee
console.log(groceries[3]); // undefined

console.log(groceries[groceries.length - 1]); // coffee`,
      ),
      p(
        'Because counting starts at zero, the last element is always at `length - 1`. Asking for an index that does not exist is not an error: it gives back `undefined`.',
      ),
      h2('Changing the list'),
      code(
        'javascript',
        `groceries[0] = "pasta";  // replaces the first element
groceries.push("milk");  // adds an element at the end

console.log(groceries);        // ["pasta", "beans", "coffee", "milk"]
console.log(groceries.length); // 4`,
      ),
      info(
        'The list was created with `const` and it still changed. `const` stops the variable from receiving **another** list with `=`, but the content of the list can be changed.',
      ),
      p('A list can also start empty, `[]`, and be filled with `push`.'),
      h2('Going through it with for'),
      p(
        'The counter of a `for` works as the index. Going from `0` to `length - 1`, you visit every element:',
      ),
      code(
        'javascript',
        `const prices = [12, 30, 8];
let total = 0;

for (let i = 0; i < prices.length; i++) {
  total += prices[i];
}

console.log(total); // 50`,
      ),
      warn(
        'The condition is `i < prices.length`, with `<`. With `<=` the loop would go around once more and read `prices[3]`, which is `undefined`.',
      ),
      code(
        'javascript',
        `const line = ["Ana", "Bea"];
line.push("Cal");
line[0] = "Dee";

console.log(line[line.length - 1]);`,
      ),
      quiz({
        question: 'What does the code above show?',
        options: ['Dee', 'Bea', 'Cal', 'undefined'],
        correct: 2,
        hint: 'Write out the list after each line. Which position does push use, and which one does line[0] change?',
        explanation:
          'After the `push` the line has 3 elements, so `line.length - 1` is 2, the index of the last one: "Cal". The change at `line[0]` only touches the first.',
      }),
      quiz({
        kind: 'multiple',
        question: 'A list has 5 elements. Which statements are true?',
        options: [
          'The index of the first element is 0',
          'The index of the last element is 5',
          '`length` is 5',
          'After a `push`, `length` is 6',
        ],
        correct: [0, 2, 3],
        hint: 'Draw five boxes and number them the way JavaScript does. How many boxes there are and the number on each one are different things.',
        explanation:
          'The indexes go from 0 to 4: the last one is always `length - 1`, not `length`. `push` adds an element at the end, and the list then has 6.',
      }),
    ],
  }),

  exercise({
    title: 'The largest number in the list',
    minutes: 7,
    practices: ['js.arrays', 'js.for', 'js.conditionals'],
    content: [
      p(
        'Complete `largestNumber` so it returns the largest number in a list. The list always has at least one element.',
      ),
      code(
        'javascript',
        `largestNumber([3, 9, 4]);     // 9
largestNumber([-5, -2, -8]);  // -2`,
      ),
      tip(
        'Keep "the largest I have seen so far" in a variable and go through the list: whenever a larger number shows up, update the variable. What value should it start with? Think of a list with only negative numbers.',
      ),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'largestNumber',
      starterCode: `function largestNumber(numbers) {
  // go through the list and return the largest value
}
`,
      solutionCode: `function largestNumber(numbers) {
  let largest = numbers[0];
  for (let i = 1; i < numbers.length; i++) {
    if (numbers[i] > largest) {
      largest = numbers[i];
    }
  }
  return largest;
}
`,
      wrongCode: `function largestNumber(numbers) {
  let largest = 0;
  for (let i = 0; i < numbers.length; i++) {
    if (numbers[i] > largest) {
      largest = numbers[i];
    }
  }
  return largest;
}
`,
      visibleTests: [
        test('largest in the middle of the list', [[3, 9, 4]], 9),
        test('largest at the start of the list', [[10, 2]], 10),
      ],
      hiddenTests: [
        test('list with only negatives', [[-5, -2, -8]], -2),
        test('list with a single element', [[7]], 7),
        test('largest at the end of the list', [[1, 2, 3, 50]], 50),
        test('repeated values', [[4, 4, 4]], 4),
        test('zero and negatives', [[-1, 0, -3]], 0),
      ],
    },
  }),

  reading({
    title: 'Going through lists with for...of',
    minutes: 5,
    teaches: ['js.for-of'],
    requires: ['js.arrays'],
    content: [
      h2('When the index does not matter'),
      p(
        'To add up the prices of a list with `for`, you need a counter `i`, a condition with `length` and `prices[i]`. The index is only there to reach the element. `for...of` hands you the element directly:',
      ),
      code(
        'javascript',
        `const prices = [12, 30, 8];
let total = 0;

for (const price of prices) {
  total += price;
}

console.log(total); // 50`,
      ),
      p(
        'Read it like this: "for each `price` of `prices`". On each iteration the variable `price` receives the next element, from first to last, and the loop ends by itself when the list runs out. There is no counter to start, no condition to get wrong and no `i++` to forget.',
      ),
      p(
        'A good convention: the list gets a plural name, the loop variable a singular one. `score of scores`, `student of students`.',
      ),
      info(
        'If the list is empty, the block never runs. And `for...of` also goes through text, one character at a time: `for (const letter of "cat")`.',
      ),
      h2('Loop, decision and accumulator'),
      p(
        'A pattern you will use a lot combines the three things: go through the list, test each element and keep the ones that matter.',
      ),
      code(
        'javascript',
        `const ages = [15, 22, 17, 30];
const adults = [];

for (const age of ages) {
  if (age >= 18) {
    adults.push(age);
  }
}

console.log(adults); // [22, 30]`,
      ),
      h2('Which one to use?'),
      table(
        ['Situation', 'Loop'],
        ['I only need each element', '`for...of`'],
        ['I need to know the position of the element', '`for` with an index'],
        ['I want to go from the end to the start', '`for` with an index'],
        [
          'I want to repeat N times, with no list at all',
          '`for` with an index',
        ],
      ),
      code(
        'javascript',
        `const numbers = [4, 7, 10];
let result = 0;

for (const n of numbers) {
  if (n % 2 === 0) {
    result += n;
  }
}`,
      ),
      quiz({
        question:
          'In the code above, what is the value of `result` at the end?',
        options: ['21', '2', '7', '14'],
        correct: 3,
        hint: 'For each number in the list, work out n % 2 and see whether it gets past the if. Only then update result.',
        explanation:
          'The `if` only lets the even numbers through: 4 and 10. The 7 is skipped because `7 % 2` is 1. The sum of the ones that got through is 14.',
      }),
      quiz({
        question:
          'You need to show "1: Ana", "2: Bea" and so on, with the position of each person in the list. Which loop is the most direct?',
        options: [
          '`for...of`, because it gives you the index automatically',
          '`for` with an index, because the position is part of the result',
          '`while`, because the size of the list is unknown',
          'None: lists do not keep the position of their elements',
        ],
        correct: 1,
        hint: 'Each line of the output has two pieces of information: the name and the position. What does each loop hand you directly?',
        explanation:
          '`for...of` gives you only the element, without saying what position it is in. When the position goes into the result, a `for` with an index already has that number in the counter `i`.',
      }),
    ],
  }),

  exercise({
    title: 'Average score',
    minutes: 6,
    practices: ['js.for-of', 'js.arrays', 'js.conditionals'],
    content: [
      p(
        'Complete `averageScore` so it returns the average of a list of scores: the sum of all of them divided by how many there are.',
      ),
      code(
        'javascript',
        `averageScore([8, 6, 10]);  // 8
averageScore([]);          // 0`,
      ),
      p('If the list is empty, return 0.'),
      tip(
        'Deal with the empty list right at the start of the function, with an `if` and a `return`. Dividing by zero does not give the result you want.',
      ),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'averageScore',
      starterCode: `function averageScore(scores) {
  // add up the scores and divide by how many there are
  // empty list: return 0
}
`,
      solutionCode: `function averageScore(scores) {
  if (scores.length === 0) {
    return 0;
  }
  let sum = 0;
  for (const score of scores) {
    sum += score;
  }
  return sum / scores.length;
}
`,
      wrongCode: `function averageScore(scores) {
  let sum = 0;
  for (const score of scores) {
    sum += score;
  }
  return sum / scores.length;
}
`,
      visibleTests: [
        test('the average of 8, 6 and 10 is 8', [[8, 6, 10]], 8),
        test('the average of 7 and 8 is 7.5', [[7, 8]], 7.5),
      ],
      hiddenTests: [
        test('an empty list has an average of 0', [[]], 0),
        test('a single score', [[10]], 10),
        test('all scores are zero', [[0, 0, 0]], 0),
        test('equal scores', [[5, 5, 5, 5]], 5),
        test('a zero counts', [[10, 0]], 5),
      ],
    },
  }),

  reading({
    title: 'Objects: data with names',
    minutes: 7,
    teaches: ['js.objects'],
    requires: ['js.arrays'],
    content: [
      h2('Data that belongs together'),
      p(
        'A product in a shopping cart has a name, a price and a quantity. In a list, `["Coffee", 18, 2]`, you would have to remember that position 1 is the price. An **object** gives each piece of data a name:',
      ),
      code(
        'javascript',
        `const product = {
  name: "Coffee",
  price: 18,
  quantity: 2,
};

console.log(product.name);                     // Coffee
console.log(product.price * product.quantity); // 36`,
      ),
      p(
        'An object is written inside braces, with pairs of **key** and **value** separated by commas. Each pair is a **property**. To read a value, write the object, a period and the key.',
      ),
      h2('Changing and adding'),
      code(
        'javascript',
        `product.quantity = 3;   // changes the value
product.onSale = true;  // the key did not exist: it is created

console.log(product.color); // undefined (a key that does not exist)`,
      ),
      h2('Brackets: the key in a variable'),
      p(
        'The period requires you to write the name of the key in the code. When the name is stored in a variable, use square brackets:',
      ),
      code(
        'javascript',
        `const stock = { coffee: 10, milk: 4 };
const item = "milk";

console.log(stock[item]); // 4 (looks for the key "milk")
console.log(stock.item);  // undefined (looks for a key called "item")

stock[item] = stock[item] - 1; // milk is now 3`,
      ),
      h2('List of objects'),
      p(
        'The most common combination in real programs is an array in which each element is an object: a list of products, of students, of messages.',
      ),
      code(
        'javascript',
        `const students = [
  { name: "Ana", score: 9 },
  { name: "Cal", score: 6 },
];

console.log(students[1].name); // Cal

for (const student of students) {
  console.log(\`\${student.name} scored \${student.score}\`);
}
// Ana scored 9
// Cal scored 6`,
      ),
      p(
        'Read `students[1].name` from left to right: from the list `students`, take the element at index 1; from that object, take the property `name`.',
      ),
      code(
        'javascript',
        `const account = { owner: "Bea", balance: 100 };
account.balance = account.balance - 30;
account.limit = 500;`,
      ),
      quiz({
        kind: 'multiple',
        question: 'After the code above, which statements are true?',
        options: [
          '`account.balance` is 70',
          '`account.limit` is 500',
          'Reading `account.email` causes an error',
          'The object has 3 properties',
        ],
        correct: [0, 1, 3],
        hint: "Write down the object's keys and values after the last line. And what does JavaScript give back when you read a key that was never created?",
        explanation:
          'The balance was changed to 70 and the assignment to `account.limit` created a third property. Reading a key that does not exist, such as `account.email`, is not an error: it gives back `undefined`.',
      }),
      code(
        'javascript',
        `const prices = { taco: 8, soup: 6 };
const order = "soup";`,
      ),
      quiz({
        question:
          'Which expression returns the price of the item stored in the variable `order`?',
        options: [
          '`prices.order`',
          '`prices["order"]`',
          '`order.prices`',
          '`prices[order]`',
        ],
        correct: 3,
        hint: 'The key you want is the content of order, not the word itself. In each option, which key does JavaScript look for, and in which object?',
        explanation:
          'Brackets without quotes use the value of the variable: `prices[order]` looks for the key "soup" and returns 6. Both `prices.order` and `prices["order"]` look for a key literally called "order", which does not exist.',
      }),
    ],
  }),

  exercise({
    title: 'Cart total',
    minutes: 7,
    practices: ['js.objects', 'js.for-of'],
    content: [
      p(
        'Complete `cartTotal` so it returns the total value of a shopping cart. Each item in the list is an object with `name`, `price` (of one unit) and `quantity`.',
      ),
      code(
        'javascript',
        `cartTotal([
  { name: "Coffee", price: 18, quantity: 2 },
  { name: "Bread", price: 5, quantity: 4 },
]); // 56  (36 for the coffee + 20 for the bread)`,
      ),
      p('An empty cart costs 0.'),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'cartTotal',
      starterCode: `function cartTotal(items) {
  // add up the value of each item, taking the quantity into account
}
`,
      solutionCode: `function cartTotal(items) {
  let total = 0;
  for (const item of items) {
    total += item.price * item.quantity;
  }
  return total;
}
`,
      wrongCode: `function cartTotal(items) {
  let total = 0;
  for (const item of items) {
    total += item.price;
  }
  return total;
}
`,
      visibleTests: [
        test(
          'two items with different quantities',
          [
            [
              { name: 'Coffee', price: 18, quantity: 2 },
              { name: 'Bread', price: 5, quantity: 4 },
            ],
          ],
          56,
        ),
        test(
          'one item with one unit',
          [[{ name: 'Milk', price: 6, quantity: 1 }]],
          6,
        ),
      ],
      hiddenTests: [
        test('an empty cart costs 0', [[]], 0),
        test(
          'an item with quantity zero adds nothing',
          [
            [
              { name: 'Rice', price: 30, quantity: 0 },
              { name: 'Beans', price: 9, quantity: 2 },
            ],
          ],
          18,
        ),
        test(
          'several items',
          [
            [
              { name: 'Soap', price: 4, quantity: 3 },
              { name: 'Oil', price: 8, quantity: 1 },
              { name: 'Salt', price: 3, quantity: 2 },
              { name: 'Pasta', price: 5, quantity: 10 },
            ],
          ],
          76,
        ),
        test(
          'many units of the same item',
          [[{ name: 'Water', price: 2, quantity: 24 }]],
          48,
        ),
      ],
    },
  }),

  reading({
    title: 'Arrow functions, map and filter',
    minutes: 7,
    teaches: ['js.arrow-functions', 'js.map-filter'],
    requires: ['js.arrays', 'js.functions'],
    content: [
      h2('A short way to write functions'),
      p('These two functions do the same thing:'),
      code(
        'javascript',
        `function double(n) {
  return n * 2;
}

const shortDouble = (n) => n * 2;

console.log(shortDouble(4)); // 8`,
      ),
      p(
        'The second one is an **arrow function**: the parameters in parentheses, the arrow `=>` and the expression whose result is returned. When the body is a single expression, it needs neither braces nor `return`. It is stored in a variable and called the same way.',
      ),
      p(
        'Arrow functions are handy when you need to **hand a function to another function**. That is how `map` and `filter` work.',
      ),
      h2('map: transform each element'),
      code(
        'javascript',
        `const prices = [10, 20, 30];
const discounted = prices.map((price) => price - 5);

console.log(discounted); // [5, 15, 25]`,
      ),
      p(
        '`map` calls the function you passed once for each element and builds a **new list** with the results. The new list always has the same size as the original.',
      ),
      h2('filter: keep only some'),
      code(
        'javascript',
        `const scores = [4, 8, 7, 5];
const passing = scores.filter((score) => score >= 7);

console.log(passing); // [8, 7]`,
      ),
      p(
        'In `filter`, the function answers `true` or `false` for each element. The new list keeps only those for which the answer was `true`.',
      ),
      p(
        'Neither of them changes the original list. And both do, in one line, what you already know how to do with `for...of`, `if` and `push`.',
      ),
      h2('One after the other'),
      p(
        'Since both return a list, you can apply one to the result of the other:',
      ),
      code(
        'javascript',
        `const products = [
  { name: "Coffee", price: 18 },
  { name: "Rice", price: 30 },
  { name: "Salt", price: 4 },
];

const cheap = products
  .filter((product) => product.price < 20)
  .map((product) => product.name);

console.log(cheap); // ["Coffee", "Salt"]`,
      ),
      code(
        'javascript',
        `const numbers = [1, 2, 3, 4];
const result = numbers.filter((n) => n > 2).map((n) => n * 10);`,
      ),
      quiz({
        question: 'In the code above, what is the value of `result`?',
        options: [
          '[30, 40]',
          '[10, 20, 30, 40]',
          '[3, 4]',
          '[false, false, true, true]',
        ],
        correct: 0,
        hint: 'Go in two steps, from left to right: which numbers get past n > 2, and what does map do with the list it receives?',
        explanation:
          'First `filter` keeps only the numbers greater than 2: `[3, 4]`. Then `map` multiplies each of them by 10.',
      }),
      quiz({
        kind: 'match',
        question: 'Match each need to the right tool.',
        pairs: [
          ['Get the names of all the students from a list of objects', 'map'],
          ['Keep only the orders above $100', 'filter'],
          ['Add up all the values of a list', 'for...of with an accumulator'],
        ],
        hint: 'How many items does the result have in each case, compared with the list you started with? Then recall what each tool returns.',
        explanation:
          '`map` swaps each element for another (the student for their name) and `filter` selects some. Both return lists; to reduce a list to a single value, such as a sum, the way is a loop with an accumulator.',
      }),
    ],
  }),

  exercise({
    title: 'Names of those who passed',
    minutes: 7,
    practices: ['js.map-filter', 'js.arrow-functions', 'js.objects'],
    content: [
      p(
        'Complete `passingNames`. It receives a list of students, each with `name` and `score`, and returns a list with only the **names** of those who scored 7 or more, in the same order they appear.',
      ),
      code(
        'javascript',
        `passingNames([
  { name: "Ana", score: 9 },
  { name: "Cal", score: 6 },
  { name: "Bea", score: 7 },
]); // ["Ana", "Bea"]`,
      ),
      p('If nobody passed, return an empty list.'),
      tip(
        'There are two steps: first keep only those who passed, then swap each student for their name. If you prefer, a `for...of` with `if` and `push` works too.',
      ),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'passingNames',
      starterCode: `function passingNames(students) {
  // return a list with the names of those who scored 7 or more
}
`,
      solutionCode: `function passingNames(students) {
  return students
    .filter((student) => student.score >= 7)
    .map((student) => student.name);
}
`,
      wrongCode: `function passingNames(students) {
  return students
    .filter((student) => student.score > 7)
    .map((student) => student.name);
}
`,
      visibleTests: [
        test(
          'class with students who passed and who did not',
          [
            [
              { name: 'Ana', score: 9 },
              { name: 'Cal', score: 6 },
              { name: 'Bea', score: 8 },
            ],
          ],
          ['Ana', 'Bea'],
        ),
        test(
          'a single student who passed',
          [[{ name: 'Dee', score: 10 }]],
          ['Dee'],
        ),
      ],
      hiddenTests: [
        test('an empty list returns an empty list', [[]], []),
        test(
          'nobody passed returns an empty list',
          [
            [
              { name: 'Edu', score: 3 },
              { name: 'Gabi', score: 6.5 },
            ],
          ],
          [],
        ),
        test(
          'a score of exactly 7 passes',
          [
            [
              { name: 'Hugo', score: 7 },
              { name: 'Iris', score: 6 },
            ],
          ],
          ['Hugo'],
        ),
        test(
          'the original order is kept',
          [
            [
              { name: 'Zeke', score: 8 },
              { name: 'Lia', score: 2 },
              { name: 'Ari', score: 10 },
              { name: 'Malu', score: 7.5 },
            ],
          ],
          ['Zeke', 'Ari', 'Malu'],
        ),
      ],
    },
  }),
);

// ─── Module 5 — Thinking like a developer ──────────────────────────────────

const thinkingLikeADev = module(
  'Thinking like a developer',
  'Splitting problems into small functions, reading error messages, fixing code and planning a solution from start to finish.',

  reading({
    title: 'Divide and conquer',
    minutes: 6,
    teaches: ['prog.decomposition'],
    requires: ['js.functions', 'prog.algorithm'],
    content: [
      h2('A big problem is several small ones'),
      p(
        'Imagine writing, all at once, a program that receives the students of a class and builds the report card: the average of each one, their status and the final text. It sounds like a lot. Now look at the same problem in pieces:',
      ),
      ol(
        'Calculate the average of a list of scores.',
        'Say the status from an average.',
        'Build the report text for one student, using steps 1 and 2.',
        'Repeat step 3 for the whole class.',
      ),
      p(
        'Each piece, on its own, is an exercise the size of the ones you have already done. That is **decomposition**: breaking a problem into parts small enough that you know how to solve them, and then putting them together.',
      ),
      h2('One function, one job'),
      p('In code, each part becomes a function:'),
      code(
        'javascript',
        `function average(scores) {
  let sum = 0;
  for (const score of scores) {
    sum += score;
  }
  return sum / scores.length;
}

function status(avg) {
  if (avg >= 7) {
    return "Pass";
  }
  return "Retake";
}

function report(student) {
  const avg = average(student.scores);
  return \`\${student.name}: \${avg} (\${status(avg)})\`;
}

console.log(report({ name: "Ana", scores: [8, 10] }));
// Ana: 9 (Pass)`,
      ),
      p(
        'Look at `report`: it does almost no calculation. It **coordinates** the others, and you can read it like a sentence. What you gain from that:',
      ),
      ul(
        '**Testing separately.** If the average comes out wrong, the problem is in `average`, and you do not even need to look at the rest.',
        '**Reusing.** `average` works for any list of numbers, in any program.',
        '**Reading.** A good function name explains what the piece does, with no comment needed.',
      ),
      h2('Where to cut'),
      p(
        'Describe in one sentence what the function does. If the sentence needs "and" ("it calculates the average **and** builds the text **and** counts who passed"), it is doing too much: each "and" is a candidate to become another function.',
      ),
      tip(
        'Start with the smallest functions, the ones that depend on no other, and test each one before moving on. By the time you reach the main function, the pieces already work.',
      ),
      quiz({
        question:
          'A function `processOrder` adds up the items, applies the discount coupon, calculates shipping and builds the confirmation message, all in 60 lines. What is the best improvement?',
        options: [
          'Replace every `let` with `const`',
          'Rename it to `processWholeOrder`',
          'Shorten the variable names so it fits in fewer lines',
          'Create functions such as `sumItems`, `applyCoupon` and `shippingCost`, and have `processOrder` call them',
        ],
        correct: 3,
        hint: 'Describe in one sentence what processOrder does and count the times you say "and". Which change affects that number?',
        explanation:
          'The function does four jobs, and each one can be tested and understood separately if it becomes a function with its own name. Renaming or shortening lines does not reduce the number of things it does.',
      }),
      quiz({
        kind: 'order',
        question:
          'You are going to write a program that says how much each friend owes after a barbecue. Put a good way of working in order.',
        options: [
          'Write the steps and the parts of the problem in plain words',
          'Write and test one small function, such as the one that adds up the expenses',
          'Write and test the other small functions',
          'Write the main function, which calls the others',
        ],
        hint: 'Ask what each stage depends on: can you test a piece you have not identified yet, or coordinate pieces that do not exist?',
        explanation:
          'The plan comes first, because it is what reveals the parts. Then the small functions, tested one by one, and last the function that only coordinates pieces that already work.',
      }),
    ],
  }),

  reading({
    title: 'Reading error messages',
    minutes: 6,
    teaches: ['prog.reading-errors'],
    requires: ['prog.tracing'],
    content: [
      h2('The error is a clue'),
      p(
        'Red text on the screen is scary, but an error message is the computer telling you what it found and where. Here is one:',
      ),
      code(
        'text',
        `ReferenceError: totl is not defined
    at cartTotal (cart.js:4:10)`,
      ),
      p('Read it in three parts:'),
      ol(
        'The **name** (`ReferenceError`): the kind of problem.',
        'The **message** (`totl is not defined`): the detail. Here, the name `totl` was never defined.',
        'The **place** (`cart.js:4`): the file and the line. In this case, line 4, inside the function `cartTotal`.',
      ),
      p(
        'Going to line 4, you find `totl` where `total` should be. A typo, fixed in seconds by someone who read the message.',
      ),
      h2('The three most common'),
      table(
        ['Error', 'What it means', 'Typical causes'],
        [
          '`SyntaxError`',
          'The code is badly written and does not even run',
          'A brace, parenthesis or quote left open',
        ],
        [
          '`ReferenceError`',
          'You used a name that does not exist',
          'A typo; a variable used outside the block where it was created',
        ],
        [
          '`TypeError`',
          'You tried something that value does not allow',
          'Reading a property of `undefined`; calling something that is not a function; changing a `const`',
        ],
      ),
      code(
        'javascript',
        `const students = [{ name: "Ana" }];
console.log(students[1].name);
// TypeError: Cannot read properties of undefined (reading 'name')`,
      ),
      p(
        'In plain words: "I cannot read `name` from `undefined`". The problem is not in `name`: it is `students[1]` that does not exist, so there is nothing to read from. This is the `TypeError` you will meet most often.',
      ),
      tip(
        'If several errors show up, start with the **first**: the following ones are often a consequence of it. Copying the message and searching for it is part of the job.',
      ),
      h2('When no error shows up at all'),
      p(
        'The three above are **runtime errors**: the program stops and tells you. Sneakier is the **logic error**: the code runs to the end, with no message, and returns the wrong answer. A `>` where `>=` should be, a loop that stops one lap early. The computer does not complain because it did exactly what you wrote. For those, the tool is tracing.',
      ),
      quiz({
        kind: 'match',
        question: 'Match each situation to the kind of problem.',
        pairs: [
          [
            '`console.log(nmae)` when the variable is called `name`',
            'ReferenceError',
          ],
          ['`const x = 1;` followed by `x = 2;`', 'TypeError'],
          ['`if (age > 18 {`', 'SyntaxError'],
          [
            'An average function that runs with no messages but divides by the wrong count',
            'Logic error',
          ],
        ],
        hint: 'Does the code even start, does it stop halfway or does it reach the end? If it stops halfway, is the name unknown or the operation not allowed?',
        explanation:
          'A name that does not exist gives a ReferenceError; trying to change the value of a `const` is something it does not allow (TypeError); the parenthesis left open stops the code from running (SyntaxError). When nothing is reported and the result is wrong, it is a logic error.',
      }),
      code(
        'text',
        `TypeError: Cannot read properties of undefined (reading 'price')
    at cartTotal (store.js:12:25)`,
      ),
      quiz({
        question: 'What is the message above saying?',
        options: [
          'The property `price` was written with a typo',
          'On line 12, the code tried to read `price` from a value that is `undefined`',
          'The file `store.js` has 12 errors',
          'A closing brace is missing in the function `cartTotal`',
        ],
        correct: 1,
        hint: 'Separate the parts: the word after reading, the word after of and the numbers after the file name. What does each one tell you?',
        explanation:
          'The message says the property `price` could not be read from `undefined`, and the place points to line 12 of `store.js`. What to investigate is the value that comes before the period: why is it `undefined`? A common case is an index that went past the end of the list.',
      }),
    ],
  }),

  exercise({
    title: 'Fix the code',
    minutes: 8,
    practices: ['prog.reading-errors', 'prog.tracing', 'js.arrays'],
    content: [
      p(
        'The function `countPassing` should return how many scores in a list are **7 or more**. Someone wrote it in a hurry and it has **two problems**: one makes the program stop with an error message, the other makes the answer come out wrong.',
      ),
      code(
        'javascript',
        `countPassing([7, 5, 9]);  // 2
countPassing([4, 6]);     // 0`,
      ),
      p('A way to investigate:'),
      ol(
        'Run the code as it is and read the error message: the name, the message and the line.',
        'After fixing the first problem, one test will still fail. Trace the code with the list `[7, 5, 9]`, writing down `i` and `scores[i]` on each iteration.',
      ),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'countPassing',
      starterCode: `function countPassing(scores) {
  let passing = 0;
  for (let i = 1; i <= scores.length; i++) {
    if (scores[i] >= 7) {
      passing++;
    }
  }
  return pasing;
}
`,
      solutionCode: `function countPassing(scores) {
  let passing = 0;
  for (let i = 0; i < scores.length; i++) {
    if (scores[i] >= 7) {
      passing++;
    }
  }
  return passing;
}
`,
      wrongCode: `function countPassing(scores) {
  let passing = 0;
  for (let i = 1; i <= scores.length; i++) {
    if (scores[i] >= 7) {
      passing++;
    }
  }
  return passing;
}
`,
      visibleTests: [
        test('two passing scores out of three', [[7, 5, 9]], 2),
        test('no passing score', [[4, 6]], 0),
      ],
      hiddenTests: [
        test('an empty list has 0 passing scores', [[]], 0),
        test('a single score, passing', [[10]], 1),
        test('every score exactly 7', [[7, 7, 7]], 3),
        test('only the first score passes', [[8, 2, 3]], 1),
        test('only the last score passes', [[1, 6.9, 7]], 1),
      ],
    },
  }),

  exercise({
    title: 'Strong password',
    minutes: 8,
    practices: [
      'prog.decomposition',
      'js.strings',
      'js.for-of',
      'js.logical-operators',
    ],
    content: [
      p(
        'A sign-up page only accepts strong passwords. Complete `strongPassword` so it returns `true` when the password meets all **three** rules, and `false` when it fails any of them:',
      ),
      ul(
        'it has at least 8 characters;',
        'it has at least one digit (from 0 to 9);',
        'it has at least one uppercase letter (from A to Z, no accents).',
      ),
      code(
        'javascript',
        `strongPassword("Carnival2025");  // true
strongPassword("carnival2025");  // false (no uppercase letter)`,
      ),
      tip(
        'Decompose: the starter code already has two helper functions for you to complete, each with a single job. To know whether a character is a digit, ask whether `"0123456789"` contains it; the same idea works for uppercase letters, with `"ABCDEFGHIJKLMNOPQRSTUVWXYZ"`. As soon as you find a character that fits, you can return `true`.',
      ),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'strongPassword',
      starterCode: `function hasDigit(text) {
  // return true if any character of text is a digit
}

function hasUppercase(text) {
  // return true if any character of text is an uppercase letter
}

function strongPassword(password) {
  // combine the length of the password with the two functions above
}
`,
      solutionCode: `function hasDigit(text) {
  for (const character of text) {
    if ("0123456789".includes(character)) {
      return true;
    }
  }
  return false;
}

function hasUppercase(text) {
  for (const character of text) {
    if ("ABCDEFGHIJKLMNOPQRSTUVWXYZ".includes(character)) {
      return true;
    }
  }
  return false;
}

function strongPassword(password) {
  return password.length >= 8 && hasDigit(password) && hasUppercase(password);
}
`,
      wrongCode: `function hasDigit(text) {
  for (const character of text) {
    if ("0123456789".includes(character)) {
      return true;
    }
  }
  return false;
}

function hasUppercase(text) {
  for (const character of text) {
    if ("ABCDEFGHIJKLMNOPQRSTUVWXYZ".includes(character)) {
      return true;
    }
  }
  return false;
}

function strongPassword(password) {
  return password.length > 8 && hasDigit(password) && hasUppercase(password);
}
`,
      visibleTests: [
        test('a password that meets all three rules', ['Carnival2025'], true),
        test('a password with no uppercase letter', ['carnival2025'], false),
        test('a password that is too short', ['Ab1'], false),
      ],
      hiddenTests: [
        test('exactly 8 characters is accepted', ['Secret12'], true),
        test('7 characters is rejected', ['Secret1'], false),
        test('a password with no digit', ['StrongPass'], false),
        test('an empty password', [''], false),
        test('digits only', ['1234567890'], false),
        test('uppercase letters only', ['ABCDEFGHIJ'], false),
        test('uppercase only in the last character', ['123456789Z'], true),
        test('digit only in the last character', ['Brazilian7'], true),
      ],
    },
  }),

  exercise({
    title: 'Counting the votes',
    minutes: 8,
    practices: ['js.objects', 'js.for-of', 'js.conditionals'],
    content: [
      p(
        'The class voted to choose its representative. Complete `countVotes`: it receives the list with the name written on each vote and returns an object in which each key is a name and the value is how many votes that name received.',
      ),
      code(
        'javascript',
        `countVotes(["Ana", "Bea", "Ana"]);  // { Ana: 2, Bea: 1 }
countVotes([]);                     // {}`,
      ),
      tip(
        'Start with an empty object, `{}`, and go through the votes. For each name there are two cases: if it is not yet a key of the object (the value read is `undefined`), this is the first vote and the count starts at 1; if it already is, add 1. Since the name is in a variable, use square brackets.',
      ),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'countVotes',
      starterCode: `function countVotes(votes) {
  const tally = {};
  // for each vote, create or increase the count of that name
  return tally;
}
`,
      solutionCode: `function countVotes(votes) {
  const tally = {};
  for (const name of votes) {
    if (tally[name] === undefined) {
      tally[name] = 1;
    } else {
      tally[name] += 1;
    }
  }
  return tally;
}
`,
      wrongCode: `function countVotes(votes) {
  const tally = {};
  for (const name of votes) {
    tally[name] = 1;
  }
  return tally;
}
`,
      visibleTests: [
        test('two votes for Ana and one for Bea', [['Ana', 'Bea', 'Ana']], {
          Ana: 2,
          Bea: 1,
        }),
        test('a single vote', [['Cal']], { Cal: 1 }),
      ],
      hiddenTests: [
        test('no votes returns an empty object', [[]], {}),
        test('every vote for the same person', [['Bea', 'Bea', 'Bea']], {
          Bea: 3,
        }),
        test('each person with one vote', [['Ana', 'Bea', 'Cal']], {
          Ana: 1,
          Bea: 1,
          Cal: 1,
        }),
        test(
          'names with an accent and a space',
          [['José', 'Mary Ann', 'José', 'Mary Ann', 'José']],
          { José: 3, 'Mary Ann': 2 },
        ),
        test('alternating votes', [['Dee', 'Edu', 'Dee', 'Edu']], {
          Dee: 2,
          Edu: 2,
        }),
      ],
    },
  }),

  quizLesson({
    title: 'Final review',
    minutes: 8,
    practices: [
      'js.functions',
      'js.conditionals',
      'js.arrays',
      'js.objects',
      'js.for-of',
      'js.map-filter',
      'prog.reading-errors',
      'prog.tracing',
    ],
    content: [
      p(
        'Seven questions that go through the whole course. In the ones with code, follow the values line by line before answering.',
      ),
      code(
        'javascript',
        `function applyCoupon(price, coupon) {
  if (coupon === "PROMO10") {
    return price - 10;
  }
  return price;
}

const total = applyCoupon(50, "promo10") + applyCoupon(30, "PROMO10");`,
      ),
      quiz({
        question: 'In the code above, what is the value of `total`?',
        options: ['60', '80', '70', '90'],
        correct: 2,
        hint: 'Work out each call separately, comparing the coupons character by character. Does === ignore capital letters?',
        explanation:
          '`===` tells uppercase from lowercase: "promo10" is not equal to "PROMO10", so the first call returns 50, with no discount. The second returns 20. In total, 50 + 20 = 70.',
      }),
      quiz({
        kind: 'multiple',
        question: 'For `const list = [3, 6, 9];`, which statements are true?',
        options: [
          '`list[list.length]` is 9',
          '`list.map((n) => n / 3)` returns `[1, 2, 3]`',
          '`list.filter((n) => n > 5).length` is 2',
          '`list.push(12)` causes an error, because the list is `const`',
        ],
        correct: [1, 2],
        hint: 'Evaluate each expression with this list. Two details weigh: which index the last element has and what exactly const prevents.',
        explanation:
          '`map` divides each element by 3 and `filter` keeps 6 and 9, two elements. `list[list.length]` is `list[3]`, which does not exist (the last one is at `length - 1`), and `const` does not stop the `push`: it only stops replacing the whole list with `=`.',
      }),
      quiz({
        kind: 'match',
        question: 'Match each expression to its result.',
        pairs: [
          ['`"7" + 1`', '"71"'],
          ['`7 % 2`', '1'],
          ['`7 > 7 || 7 === 7`', 'true'],
          ['`[7, 8].length`', '2'],
        ],
        distractors: ['8'],
        hint: 'Check for quotes before using +, and remember what || needs. Does length look at how many elements there are or at what they hold?',
        explanation:
          'With a string, `+` joins instead of adding: "71". The remainder of 7 by 2 is 1. With `||` one true side is enough, and `7 === 7` is. And the list has two elements.',
      }),
      code(
        'javascript',
        `const orders = [
  { customer: "Ana", value: 40 },
  { customer: "Bea", value: 25 },
  { customer: "Ana", value: 10 },
];
let total = 0;

for (const order of orders) {
  if (order.customer === "Ana") {
    total += order.value;
  }
}`,
      ),
      quiz({
        question: 'In the code above, what is the value of `total` at the end?',
        options: ['75', '40', '10', '50'],
        correct: 3,
        hint: 'Check the customer of each order before adding anything, and write down total after each iteration.',
        explanation:
          "The loop goes through the three orders, but the `if` only lets Ana's be added: 40 + 10 = 50. Bea's order is skipped.",
      }),
      code(
        'javascript',
        `function lastItem(list) {
  return list[list.length];
}`,
      ),
      quiz({
        question:
          'The function above should return the last element of the list, but it always returns `undefined`. Which line fixes the problem?',
        options: [
          '`return list[list.length - 1];`',
          '`return list.length;`',
          '`return list[0];`',
          '`return list.length - 1;`',
        ],
        correct: 0,
        hint: 'Write down the indexes of a list with three elements. Then see what each line gives back: an element or just a number about the list?',
        explanation:
          'Indexes start at zero, so a list of 3 elements goes from 0 to 2 and index 3 (`length`) does not exist. The last element is always at `length - 1`. The other options return the size, the first element or an index, not the element.',
      }),
      quiz({
        question:
          'Some code runs with no error message at all, but `average([6, 8])` returns 14 instead of 7. What kind of problem is this and how do you investigate it?',
        options: [
          'A logic error; trace the code with a small input',
          'A SyntaxError; look for a brace left open',
          'A ReferenceError; look for a mistyped name',
          'A TypeError; check that `average` really is a function',
        ],
        correct: 0,
        hint: 'Look at the clue in the question: did JavaScript complain about anything, or did the program reach the end? What does that say about the problem?',
        explanation:
          'If the program ran to the end and reported nothing, it is not a runtime error: the code did what was written, and what was written is what is wrong. Following the variables by hand shows on which line the value drifts from what you expected (here, the division is probably missing).',
      }),
      quiz({
        kind: 'order',
        question:
          'Your program stopped with an error message. Put a good way to investigate in order.',
        options: [
          'Read the name and the message of the first error',
          'Go to the line the message points to',
          'Understand why that line causes the error',
          'Fix it and run the tests again',
        ],
        hint: 'Each step uses something learned in an earlier one. What do you need to know before you touch the code?',
        explanation:
          'The message says what happened and where, so it comes before any change to the code. Fixing without understanding the cause tends to swap one error for another, and running the tests at the end confirms the fix worked.',
      }),
    ],
  }),

  capstone({
    title: 'Final project: plan before you code',
    minutes: 15,
    practices: ['prog.algorithm', 'prog.decomposition'],
    content: [
      h2('Your last challenge has no code'),
      p(
        'You have reached the end of the course knowing how to write functions, decisions, loops, lists and objects. What is left to practice is what comes **before** all that: understanding the problem and planning the solution. People who plan well write the code almost without getting stuck.',
      ),
      h2('The problem'),
      p(
        'The neighborhood movie theater wants a program for its ticket booth. A group arrives to buy tickets and the clerk enters the **age of each person**, the **price of a full ticket** and the **day of the week**. The program answers the total the group has to pay. The rules:',
      ),
      ul(
        'anyone under 12 or aged 60 or over pays half price (half the full ticket);',
        'everyone else pays the full ticket;',
        'on Wednesdays, everybody pays half price, at any age.',
      ),
      h2('What to write'),
      p(
        'Explain in plain words, your own, and **with no code**, how the program would work. Your answer needs:',
      ),
      ol(
        'The **inputs**: what data the program receives and what type each one is (number, text, list).',
        'The **steps in order**, from the start to the final amount.',
        'The **decisions** (what depends on an "if") and the **repetition** (what is done for each person).',
        'The **functions** you would create, saying what each one receives and what it returns.',
      ),
      tip(
        'Test your plan with an example before sending it: ages 8, 30 and 65, a $40 ticket, on a Saturday. The right total is $80. If your step-by-step reaches that amount, it is on the right track.',
      ),
    ],
    aiPrompt: {
      promptText:
        'Describe in plain English, without writing code, the algorithm of the movie theater ticket booth. The program receives the age of each person in a group, the price of a full ticket and the day of the week, and answers the total to pay. Rules: people under 12 and people aged 60 or over pay half price; everyone else pays full price; on Wednesdays everybody pays half. Your answer must say: (1) what the inputs are and the type of each one; (2) the steps in order up to the final amount; (3) where there are decisions and where there is repetition; (4) which functions you would create, with what each one receives and returns.',
      graderNotes:
        'The person answering is a beginner finishing an introductory course on programming logic with JavaScript (variables, conditionals, loops, arrays, objects and functions). Expect a text of 80 to 250 words, as prose or a numbered list, with no code. Precise technical vocabulary is not required: what matters is that the steps are clear, come in an order that works and reach the right amount. Check example: ages 8, 30 and 65, a $40 ticket, on a Saturday, total of $80 (20 + 40 + 20); on a Wednesday, total of $60.',
      passThreshold: 60,
      rubric: [
        rubric.minWords('Developed answer (at least 60 words)', 60),
        rubric.any('Says what the inputs of the program are', [
          'input',
          'parameter',
          'receives',
          'takes in',
          'is given',
        ]),
        rubric.any('Points out the decisions', [
          'if ',
          'otherwise',
          'else',
          'decision',
          'condition',
        ]),
        rubric.any('Points out the repetition', [
          'for each',
          'repeat',
          'loop',
          'go through',
          'iterat',
          'for...of',
        ]),
        rubric.any('Proposes functions', ['function']),
        rubric.llm(
          'The steps are in order and reach the right amount',
          'Judge whether the steps described, in the order given, reach the right total: for each person, decide the price by age (half for those under 12 and for those aged 60 or over, full for the rest), handle Wednesday (half for everyone), add up the amounts and return the total. Accept different ways of organizing the solution, as long as the result is right for the check example in the context. Do not pass vague steps, such as "calculate the price" without saying how, or swapped rules (for example, half price for those under 18).',
          ['age', 'half', 'wednesday', 'add', 'total', 'full'],
          3,
        ),
        rubric.llm(
          'Splits the solution into small functions, each with one job',
          'Judge whether the answer proposes at least two functions with different jobs (for example, one that decides the price for one person and another that adds up the prices of the group) and says what each one receives and what it returns. Do not pass a single function that does everything, or a list of function names with no explanation of the role of each.',
          ['function', 'receiv', 'return', 'calculat'],
          2,
        ),
      ],
      samples: {
        good: `Inputs: the program receives a list with the ages of the people in the group (numbers), the price of a full ticket (a number) and the day of the week (text).

Steps:
1. I start with a total equal to zero.
2. For each age in the list, I work out how much that person pays.
3. If the day is Wednesday, the person pays half, which is the full price divided by two.
4. Otherwise, if the age is under 12 or is 60 or more, they also pay half.
5. In every other case they pay the full price.
6. I add that person's amount to the total.
7. When the list runs out, I return the total.

Functions: I would create two. The function ticketPrice receives the age, the full price and the day, and returns how much that person pays. That is where the decisions live. The function groupTotal receives the list of ages, the full price and the day, does the repetition by calling ticketPrice for each person, and returns the sum.

Checking with ages 8, 30 and 65 and a ticket of 40 on a Saturday: 20 + 40 + 20 = 80.`,
        weak: 'I would use an if to look at the age of the person and give the half-price discount. On Wednesday everybody pays half too. At the end I show the total.',
      },
    },
  }),
);

export default course({
  slug: 'programming-logic-with-javascript',
  title: 'Programming Logic with JavaScript',
  description:
    'Learn to program from scratch. In short lessons you will understand how a computer follows instructions and write your first functions in JavaScript: variables, decisions, loops, lists and objects, always practicing with exercises that are graded on the spot.',
  difficulty: 1,
  categories: ['programming'],
  audience:
    'People who have never programmed, or who tried and got stuck. No prior knowledge is needed beyond using a computer or a phone.',
  outcomes: [
    'Turn a problem into a sequence of steps (an algorithm) before writing code.',
    'Write JavaScript functions with variables, conditionals and loops.',
    'Work with text, lists (arrays) and objects.',
    'Read error messages and investigate why some code does not do what it should.',
  ],
  modules: [
    firstSteps,
    makingDecisions,
    repeatingTasks,
    listsAndObjects,
    thinkingLikeADev,
  ],
});
