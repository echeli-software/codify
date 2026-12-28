import {
  code,
  course,
  exercise,
  h2,
  info,
  module,
  p,
  quiz,
  quizLesson,
  reading,
  table,
  test,
  tip,
  ul,
  warn,
} from '../lib/blocks.mjs';

// ─── Module 1 — From JavaScript to Python ──────────────────────────────────

const fromJavascriptToPython = module(
  'From JavaScript to Python',
  'The ideas you already know (variables, types, functions and text) written the Python way: indentation, def and f-strings.',

  reading({
    title: 'Why Python, and what it looks like',
    minutes: 5,
    teaches: ['py.basic-syntax'],
    requires: ['prog.algorithm', 'js.functions'],
    content: [
      h2('You already know how to program; only the accent changes'),
      p(
        'Variables, conditions, loops and functions are still the same ideas you learned with JavaScript. What changes in Python is how you write them. Compare the same function in both languages:',
      ),
      code(
        'javascript',
        `function greeting(name) {
  if (name === "") {
    return "Hello, guest!";
  }
  return "Hello, " + name + "!";
}

console.log(greeting("Mia")); // Hello, Mia!`,
      ),
      code(
        'python',
        `def greeting(name):
    if name == "":
        return "Hello, guest!"
    return "Hello, " + name + "!"

print(greeting("Mia"))  # Hello, Mia!`,
      ),
      p(
        'You can read the Python version without ever having seen the language, and that is what it is famous for: code that reads like plain text. It is one of the reasons Python is so widely used in data analysis, task automation, artificial intelligence and the back end of websites.',
      ),
      h2('What changed'),
      ul(
        'There are no braces. A block starts after a **colon** and is made of the **indented** lines, the ones pushed to the right.',
        'There are no semicolons. Each statement ends at the end of the line.',
        'The `if` condition needs no parentheses.',
        '`print` does the job of `console.log`.',
        'Comments start with `#` instead of `//`.',
      ),
      h2('Indentation is a rule, not decoration'),
      p(
        'In JavaScript, indentation is just tidiness: the braces are in charge. In Python, indentation **is** the structure. The convention is **4 spaces** per level, and every line of the same block must have the same indentation.',
      ),
      code(
        'python',
        `age = 20
if age >= 18:
    print("Come in")
    print("Enjoy the show!")
print("Next!")`,
      ),
      p(
        'The two indented lines only run when the condition is true. The last one is back at the margin, so it is outside the `if` and always runs.',
      ),
      warn(
        'Missing or extra indentation stops the program with an `IndentationError`. A line indented into the wrong block, on the other hand, raises no error at all: it just changes what the program does. Keep a close eye on the left margin.',
      ),
      h2('Names in snake_case'),
      p(
        'Instead of camelCase (`totalPrice`), the Python convention is **snake_case**: all lowercase, with words separated by underscores, as in `total_price` and `shipping_cost`.',
      ),
      code(
        'python',
        `balance = 50
if balance > 100:
    print("Gold customer")
print("Thank you!")`,
      ),
      quiz({
        question: 'What does the code above print?',
        options: [
          'Gold customer and, on the next line, Thank you!',
          'Nothing',
          'Thank you!',
          'An IndentationError',
        ],
        correct: 2,
        hint: 'Which of the print lines belong to the if? Look at the left margin of each one, then test the condition with the balance given.',
        explanation:
          'The condition is false (50 is not greater than 100), so the indented line is skipped. The last `print` is at the margin, outside the `if`, and runs either way.',
      }),
      quiz({
        kind: 'multiple',
        question: 'Which statements about how Python is written are true?',
        options: [
          'The block of an `if` is defined by the indentation of its lines',
          'Every statement must end with a semicolon',
          'Comments start with `#`',
          'The naming convention is snake_case, as in `total_value`',
        ],
        correct: [0, 2, 3],
        hint: 'Test each statement against the code in this lesson: how do its lines end, what shows where a block stops, how are notes and names written?',
        explanation:
          'Indentation marks the blocks, `#` starts a comment and names follow snake_case. Semicolons are not used: a statement ends at the end of the line.',
      }),
    ],
  }),

  reading({
    title: 'Types and variables',
    minutes: 6,
    teaches: ['py.types'],
    requires: [
      'py.basic-syntax',
      'js.basic-types',
      'js.variables',
      'js.arithmetic-operators',
    ],
    content: [
      h2('Creating a variable is just assigning'),
      p(
        'Python has no `let` and no `const`. A variable is born the first time it receives a value, and it can receive another one later:',
      ),
      code(
        'python',
        `product = "Blueberry muffin"
price = 4.5
quantity = 3
quantity = quantity + 1
print(quantity)  # 4`,
      ),
      p(
        'Since there is no `const`, the name is what tells readers a value should not change: by convention, constants are written in uppercase, as in `DELIVERY_FEE = 8`.',
      ),
      h2('The basic types'),
      table(
        ['Type', 'What it holds', 'Examples'],
        ['`int`', 'Whole numbers', '`42`, `-7`'],
        ['`float`', 'Numbers with decimals', '`4.5`, `0.25`'],
        ['`str`', 'Text', '`"Lisbon"`'],
        ['`bool`', 'True or false', '`True`, `False`'],
        ['`NoneType`', 'No value', '`None`'],
      ),
      p(
        "Three differences from JavaScript: `number` splits into `int` and `float`; `True` and `False` start with a **capital letter**; and `None` takes the place of both `null` and `undefined`. To find out the type of a value, use `type`: `type(4.5)` answers `<class 'float'>`.",
      ),
      h2('Python does not convert on its own'),
      p(
        'In JavaScript, `"5" + 2` becomes `"52"`. In Python the same expression stops the program with a `TypeError`: text and numbers do not mix unless you ask. Conversion is explicit, with `int()`, `float()` and `str()`:',
      ),
      code(
        'python',
        `age = int("18")         # 18
height = float("1.75")  # 1.75
text = str(2026)        # "2026"
print(int(9.99))        # 9: int() cuts off the decimals, it does not round`,
      ),
      h2('Three new operators'),
      p(
        'Addition, subtraction, multiplication and remainder (`%`) work the way you know. The news is in division and powers:',
      ),
      code(
        'python',
        `print(7 / 2)    # 3.5   division: the result is always a float
print(8 / 2)    # 4.0
print(7 // 2)   # 3     floor division: how many times 2 fits in 7
print(7 % 2)    # 1     remainder: what is left over
print(2 ** 10)  # 1024  power`,
      ),
      tip(
        'The pair `//` and `%` solves every "how many fit and how much is left" problem: 135 minutes are `135 // 60` hours and `135 % 60` minutes, that is, 2 hours and 15 minutes.',
      ),
      quiz({
        question:
          'What are the values of `17 // 5` and `17 / 5`, in that order?',
        options: ['3 and 3.4', '3.4 and 3', '2 and 3.4', '3 and 3'],
        correct: 0,
        hint: 'One operator counts how many whole times 5 fits in 17; the other keeps the decimals. Check which is which, and mind the order asked.',
        explanation:
          '`//` is floor division: 5 fits 3 times in 17. `/` is regular division, which always returns a float: 3.4. The 2 would be the remainder, calculated with `%`.',
      }),
      quiz({
        kind: 'match',
        question: 'Match each expression to the type of its result.',
        pairs: [
          ['10 / 2', 'float'],
          ['10 // 2', 'int'],
          ['str(10)', 'str'],
          ['10 > 2', 'bool'],
        ],
        distractors: ['number'],
        hint: 'Look at the operator, not at whether the division comes out even: one slash and two slashes do not return the same type. And what does a comparison answer?',
        explanation:
          'Division with `/` always returns a float (5.0), even when the result is exact; `//` between integers returns an int (5); `str()` converts to text; and a comparison results in `True` or `False`. The `number` type belongs to JavaScript.',
      }),
    ],
  }),

  reading({
    title: 'Functions with def',
    minutes: 6,
    teaches: ['py.functions'],
    requires: ['py.types', 'js.functions'],
    content: [
      h2('From function to def'),
      code(
        'javascript',
        `function shippingCost(distance) {
  return 5 + distance * 2;
}`,
      ),
      code(
        'python',
        `def shipping_cost(distance):
    return 5 + distance * 2

print(shipping_cost(10))  # 25`,
      ),
      p(
        'The word `function` becomes `def`, the braces become a colon plus indentation, and the name follows snake_case. Parameters, arguments and `return` work just the way you already know.',
      ),
      h2('Parameters with a default value'),
      p(
        'A parameter can come with a fallback value, used when the call does not pass that argument:',
      ),
      code(
        'python',
        `def shipping_cost(distance, base_fee=5):
    return base_fee + distance * 2

print(shipping_cost(10))     # 25: base_fee kept its default
print(shipping_cost(10, 0))  # 20: the 0 replaced the default`,
      ),
      p(
        'Parameters with a default always come **after** the required ones. In the call, you can also pass an argument by name, which makes clear what each value means:',
      ),
      code('python', 'print(shipping_cost(3, base_fee=8))  # 14'),
      h2('Without return, a function gives back None'),
      code(
        'python',
        `def notify(name):
    print("Order ready, " + name)

result = notify("Leo")  # prints: Order ready, Leo
print(result)           # None`,
      ),
      p(
        'The function printed the message but handed no value back to the caller. In JavaScript the result would be `undefined`; in Python it is `None`. When a `None` shows up where you expected a number, look for the missing `return`.',
      ),
      info(
        'In the exercises of this course you complete a function. The tests compare the value **returned** with `return`; whatever is shown with `print` does not count. The starter code contains the word `pass`, which does nothing: it only fills the place of the body, because an empty block is an error in Python. Delete it when you write your solution.',
      ),
      code(
        'python',
        `def final_price(price, discount=10):
    return price - discount

print(final_price(80) + final_price(50, 5))`,
      ),
      quiz({
        question: 'What does the code above print?',
        options: ['110', '115', '130', 'A TypeError'],
        correct: 1,
        hint: 'Solve each call on its own first. How much is taken off when only the price is given, and how much when a second argument arrives?',
        explanation:
          'In the first call the discount keeps its default: 80 − 10 = 70. In the second, the 5 replaces the default: 50 − 5 = 45. The sum is 115.',
      }),
      code(
        'python',
        `def double(n):
    n * 2

print(double(4))`,
      ),
      quiz({
        question: 'And this code, what does it print?',
        options: ['8', '4', 'A syntax error', 'None'],
        correct: 3,
        hint: 'Think about what double(4) hands back to print, not about what it calculates inside. What happens to the result of the line in the body?',
        explanation:
          'The function calculates `n * 2` but does not hand the result back: the `return` is missing. Every function that ends without a `return` gives back `None`.',
      }),
    ],
  }),

  exercise({
    title: 'Change from the machine',
    minutes: 6,
    practices: ['py.functions', 'py.types'],
    content: [
      p(
        'A vending machine gives change using the **fewest pieces** possible: first 5-dollar bills, then 1-dollar coins for whatever is left.',
      ),
      p(
        'Complete `change_pieces` so it returns how many pieces the machine hands out (bills plus coins). The `bill` parameter lets you switch the value of the bill and is 5 when it is not passed. The change is always a whole number of dollars.',
      ),
      code(
        'python',
        `change_pieces(13)      # 5  (2 bills of 5 + 3 coins)
change_pieces(13, 10)  # 4  (1 bill of 10 + 3 coins)`,
      ),
      tip(
        '`//` counts how many bills fit; `%` tells you how much is left for the coins.',
      ),
    ],
    exercise: {
      language: 'python',
      entryFunction: 'change_pieces',
      starterCode: `def change_pieces(change, bill=5):
    # return the total number of bills and 1-dollar coins that make up the change
    pass
`,
      solutionCode: `def change_pieces(change, bill=5):
    bills = change // bill
    coins = change % bill
    return bills + coins
`,
      wrongCode: `def change_pieces(change, bill=5):
    bills = change / bill
    coins = change % bill
    return bills + coins
`,
      visibleTests: [
        test('change of 13: 2 bills and 3 coins', [13], 5),
        test('change of 13 with 10-dollar bills', [13, 10], 4),
      ],
      hiddenTests: [
        test('change paid exactly in bills', [20], 4),
        test('change smaller than one bill', [4], 4),
        test('no change', [0], 0),
        test('2-dollar bills', [7, 2], 4),
        test('large change', [99], 23),
      ],
    },
  }),

  reading({
    title: 'Text and f-strings',
    minutes: 6,
    teaches: ['py.strings'],
    requires: ['py.types', 'js.strings'],
    content: [
      h2('Single or double quotes'),
      p(
        'In Python, `"Mia"` and `\'Mia\'` are the same string. Pick one style and keep the other for text that has quotes inside it: `"it\'s ready"`.',
      ),
      h2('f-strings: text with blanks to fill'),
      p(
        'Building sentences with `+` gets tiring, and in Python it also forces you to convert every number with `str()`. The **f-string** fixes that: put an `f` before the quotes and write variables or calculations inside braces.',
      ),
      code(
        'python',
        `name = "Mia"
items = 3
price = 4.5

print(f"{name} ordered {items} muffins")
# Mia ordered 3 muffins

print(f"Total: {items * price:.2f} dollars")
# Total: 13.50 dollars`,
      ),
      p(
        'Everything between braces is calculated and slotted into the text, with no manual conversion. The `:.2f` after the calculation is an optional format: it shows the number with two decimal places, perfect for money.',
      ),
      h2('Length and methods'),
      p(
        'Length is not a property like `.length` in JavaScript: it is the `len` function. Transformations, on the other hand, are methods, called with a dot:',
      ),
      code(
        'python',
        `city = "  new york "
print(len(city))             # 11
print(city.strip())          # "new york": no spaces at the ends
print(city.strip().upper())  # "NEW YORK"
print("MIA".lower())         # "mia"
print("2026-11-30".replace("-", "/"))  # "2026/11/30"`,
      ),
      warn(
        'Strings are immutable: methods return a **new** text and the original stays the same. To keep the result, store it: `city = city.strip()`.',
      ),
      h2('Is this piece in the text?'),
      p(
        'The `in` operator answers `True` or `False` depending on whether one text appears inside another. The negation is `not in`.',
      ),
      code(
        'python',
        `email = "mia@example.com"
print("@" in email)      # True
print("gmail" in email)  # False
print(" " not in email)  # True`,
      ),
      code(
        'python',
        `product = "latte"
qty = 2
print(f"{qty} x {product.upper()} = {qty * 6} dollars")`,
      ),
      quiz({
        question: 'What does the code above print?',
        options: [
          '{qty} x {product.upper()} = {qty * 6} dollars',
          '2 x latte = 12 dollars',
          '2 x LATTE = 12 dollars',
          '2 x LATTE = 26 dollars',
        ],
        correct: 2,
        hint: 'Go through the braces one pair at a time: what does the f before the quotes do to them, what does upper() return, and what does * do with two numbers?',
        explanation:
          'In an f-string, each pair of braces is calculated: `qty` is 2, `product.upper()` returns "LATTE" and `qty * 6` is the calculation 2 × 6 = 12. Without the `f` before the quotes, the braces would show up in the text as they are.',
      }),
      code(
        'python',
        `name = "  Ana "
name.strip()
print(len(name))`,
      ),
      quiz({
        question: 'And this code, what does it print?',
        options: ['3', '6', '5', 'An error'],
        correct: 1,
        hint: 'Strings are immutable. Where did the result of strip() go on the second line? Count the characters of what name holds at the end.',
        explanation:
          '`strip()` returns a new text, but the second line does not store that result. `name` still has its 6 original characters: two spaces, "Ana" and one more space.',
      }),
    ],
  }),

  exercise({
    title: 'Event badge',
    minutes: 6,
    practices: ['py.strings', 'py.functions'],
    content: [
      p(
        'The badges for an event are printed from a form where everyone types in their own way. Complete `badge` so it returns the text in the format `NAME - Role`:',
      ),
      ul(
        'the name in uppercase;',
        'the role as it was typed;',
        'name and role with no extra spaces at the start or the end.',
      ),
      code('python', 'badge("  Ana Silva ", "Dev")  # "ANA SILVA - Dev"'),
      tip(
        'Between the name and the role goes a hyphen with one space on each side. An f-string builds that in a single line.',
      ),
    ],
    exercise: {
      language: 'python',
      entryFunction: 'badge',
      starterCode: `def badge(name, role):
    # return the text in the format "NAME - Role"
    pass
`,
      solutionCode: `def badge(name, role):
    return f"{name.strip().upper()} - {role.strip()}"
`,
      wrongCode: `def badge(name, role):
    return f"{name.strip().upper()} - {role}"
`,
      visibleTests: [
        test(
          'name with spaces at the ends',
          ['  Ana Silva ', 'Dev'],
          'ANA SILVA - Dev',
        ),
        test(
          'name already in uppercase',
          ['CAIO', 'Designer'],
          'CAIO - Designer',
        ),
      ],
      hiddenTests: [
        test(
          'name with accents',
          ['joão conceição', 'Data Analyst'],
          'JOÃO CONCEIÇÃO - Data Analyst',
        ),
        test('role with spaces at the ends', ['Bia', '  QA  '], 'BIA - QA'),
        test(
          'the role keeps its uppercase and lowercase letters',
          ['li', 'Tech Lead'],
          'LI - Tech Lead',
        ),
        test(
          'spaces at the ends of both name and role',
          [' maria clara ', ' Product Owner'],
          'MARIA CLARA - Product Owner',
        ),
      ],
    },
  }),

  quizLesson({
    title: 'Review: JavaScript vs. Python',
    minutes: 6,
    practices: ['py.basic-syntax', 'py.types', 'py.functions', 'py.strings'],
    content: [
      p(
        'Six questions to check that the new accent has settled in. For the ones with code, follow it line by line before you answer.',
      ),
      quiz({
        kind: 'match',
        question: 'Match each piece of JavaScript to its Python equivalent.',
        pairs: [
          ['console.log(x)', 'print(x)'],
          ['text.length', 'len(text)'],
          ['null', 'None'],
          ['// review later', '# review later'],
          ['function add(a, b) { … }', 'def add(a, b):'],
        ],
        distractors: ['text.len()'],
        hint: 'For the length, ask whether Python uses a function that receives the text or a method called on it. For the others, recall the symbols and keywords of the lessons.',
        explanation:
          '`print` shows values, length comes from the `len` function (not from a property or a method), the absence of a value is `None`, comments use `#` and functions are created with `def` and a colon.',
      }),
      code(
        'python',
        `def total(price, quantity=1):
    return price * quantity

print(total(8) + total(5, 2))`,
      ),
      quiz({
        question: 'What does the code above print?',
        options: ['13', '26', '18', 'A TypeError'],
        correct: 2,
        hint: 'One of the two calls gives only the price. Which quantity does the function use there? Solve each call, then add the results.',
        explanation:
          '`total(8)` uses the default quantity: 8 × 1 = 8. `total(5, 2)` replaces the default: 5 × 2 = 10. The sum is 18.',
      }),
      quiz({
        question:
          'A van seats 9 people. Which expression tells you how many vans leave full with 40 people?',
        options: ['40 / 9', '40 % 9', '40 ** 9', '40 // 9'],
        correct: 3,
        hint: 'Only full vans count. Recall what each operator returns: a power, a leftover, a number with decimals or a whole count.',
        explanation:
          '`//` is floor division: 9 fits 4 times in 40. `40 % 9` would give the 4 people left over, `/` would give a float with decimals and `**` is the power operator.',
      }),
      code(
        'python',
        `def welcome(name):
print(f"Hi, {name}!")`,
      ),
      quiz({
        question: 'Why does the code above not run?',
        options: [
          'The lines are missing a semicolon at the end',
          'The body of the function must be indented',
          'An f-string does not accept variables between braces',
          'The `return` is missing',
        ],
        correct: 1,
        hint: 'The first line is fine and ends with a colon. From there on, how does Python know which lines belong to the function?',
        explanation:
          'After the colon, Python expects an indented block. With the `print` at the margin, the function has no body and the program stops with an `IndentationError`. A function without `return` is allowed: it simply gives back `None`.',
      }),
      quiz({
        kind: 'multiple',
        question: 'Which expressions result in `True`?',
        options: [
          '"sun" in "sunflower"',
          'len("hi ") == 2',
          '" Rio ".strip() == "Rio"',
          '"Ana".upper() == "ana"',
        ],
        correct: [0, 2],
        hint: 'Work out each expression character by character. Does a space count as a character? Do capital letters matter in a comparison?',
        explanation:
          '"sun" appears inside "sunflower" and `strip()` removes the spaces at the ends. But `len("hi ")` is 3, because the space counts, and `upper()` returns "ANA", which is different from "ana".',
      }),
      quiz({
        question:
          'Given `age = 30`, which line prints `I am 30 years old` without an error?',
        options: [
          'print(f"I am {age} years old")',
          'print("I am " + age + " years old")',
          'print("I am {age} years old")',
          'print(f"I am age years old")',
        ],
        correct: 0,
        hint: 'Check two things in each line: what makes Python swap a name inside the quotes for its value, and whether + can join text and a number.',
        explanation:
          'The f-string needs the `f` before the quotes and the variable between braces. Joining text and a number with `+` raises a `TypeError`, because Python does not convert types on its own.',
      }),
    ],
  }),
);

// ─── Module 2 — Controlling the flow ───────────────────────────────────────

const controllingTheFlow = module(
  'Controlling the flow',
  'Decisions and repetition written the Python way, plus the first tool JavaScript has no match for: slicing.',

  reading({
    title: 'if, elif and else',
    minutes: 6,
    teaches: ['py.conditionals'],
    requires: ['py.basic-syntax', 'js.conditionals', 'js.logical-operators'],
    content: [
      h2('The same decision, written differently'),
      code(
        'javascript',
        `if (score >= 90) {
  grade = "A";
} else if (score >= 70) {
  grade = "B";
} else {
  grade = "C";
}`,
      ),
      code(
        'python',
        `score = 75

if score >= 90:
    grade = "A"
elif score >= 70:
    grade = "B"
else:
    grade = "C"

print(grade)  # B`,
      ),
      p(
        '`else if` shrinks to `elif` and every branch ends with a colon. As in JavaScript, the tests go from top to bottom and only the **first** true branch runs.',
      ),
      p(
        'The comparison operators are `==`, `!=`, `<`, `<=`, `>` and `>=`. There is no `===`: since Python does not convert types on its own, `"7" == 7` is already `False`.',
      ),
      h2('and, or, not'),
      p(
        'The logical operators are words: `&&` becomes `and`, `||` becomes `or` and `!` becomes `not`.',
      ),
      code(
        'python',
        `age = 16
with_guardian = True

if age >= 18 or with_guardian:
    print("Entry allowed")

if not with_guardian:
    print("Please call a guardian")`,
      ),
      h2('Chained comparison'),
      p(
        'To check whether a value falls within a range, Python accepts the notation you know from math:',
      ),
      code(
        'python',
        `temperature = 24
if 18 <= temperature <= 26:
    print("Pleasant weather")`,
      ),
      p(
        'It is the same as `18 <= temperature and temperature <= 26`, only easier to read.',
      ),
      h2('Values that count as false'),
      p(
        'A condition does not have to be a `bool`. Python treats these as false: `False`, `None`, the number `0`, the empty text `""` and any empty collection. Everything else counts as true.',
      ),
      code(
        'python',
        `name = ""
if not name:
    print("Please fill in your name")`,
      ),
      warn(
        'A trap for people coming from JavaScript: there, an empty array counts as true; in Python, an empty list counts as **false**.',
      ),
      code(
        'python',
        `points = 85
if points >= 50:
    level = "bronze"
elif points >= 80:
    level = "gold"
else:
    level = "beginner"
print(level)`,
      ),
      quiz({
        question: 'What does the code above print?',
        options: ['gold', 'beginner', 'bronze and then gold', 'bronze'],
        correct: 3,
        hint: 'Follow the tests from top to bottom with 85. What happens to the rest of the chain once one of them is true?',
        explanation:
          'Only the first true branch runs. Since 85 already passes `points >= 50`, the `elif` is never even tested. For the code to work as intended, the stricter test (80) should come first.',
      }),
      quiz({
        question:
          'Which condition is true only when `hour` is between 8 and 18, including 8 and 18?',
        options: [
          '8 < hour < 18',
          '8 <= hour or hour <= 18',
          '8 <= hour <= 18',
          'hour >= 8 and <= 18',
        ],
        correct: 2,
        hint: 'Try 8, 18 and also 20 in each condition: which should pass and which should not? Then check that every comparison has something on both sides.',
        explanation:
          'The chained comparison with `<=` includes both ends. With `<`, 8 and 18 would be left out; with `or`, any hour would pass, because every number is greater than 8 or smaller than 18; and the last option is a syntax error, since `hour` must be repeated.',
      }),
    ],
  }),

  exercise({
    title: 'Vaccination line',
    minutes: 6,
    practices: ['py.conditionals', 'py.functions'],
    content: [
      p(
        'A health center organizes its vaccination line by age group. Complete `age_group` so that, given the age in years, it returns:',
      ),
      ul(
        '`"child"` for under 12;',
        '`"teen"` from 12 to 17;',
        '`"adult"` from 18 to 59;',
        '`"senior"` from 60 on.',
      ),
      code(
        'python',
        `age_group(8)   # "child"
age_group(35)  # "adult"`,
      ),
    ],
    exercise: {
      language: 'python',
      entryFunction: 'age_group',
      starterCode: `def age_group(age):
    # return "child", "teen", "adult" or "senior"
    pass
`,
      solutionCode: `def age_group(age):
    if age < 12:
        return "child"
    elif age < 18:
        return "teen"
    elif age < 60:
        return "adult"
    else:
        return "senior"
`,
      wrongCode: `def age_group(age):
    if age <= 12:
        return "child"
    elif age <= 18:
        return "teen"
    elif age <= 60:
        return "adult"
    else:
        return "senior"
`,
      visibleTests: [
        test('age 8 is a child', [8], 'child'),
        test('age 35 is an adult', [35], 'adult'),
      ],
      hiddenTests: [
        test('a newborn is a child', [0], 'child'),
        test('age 12 is already a teen', [12], 'teen'),
        test('age 17 is still a teen', [17], 'teen'),
        test('age 18 is already an adult', [18], 'adult'),
        test('age 59 is still an adult', [59], 'adult'),
        test('age 60 is already a senior', [60], 'senior'),
      ],
    },
  }),

  reading({
    title: 'for, range and while',
    minutes: 6,
    teaches: ['py.loops'],
    requires: ['py.conditionals', 'js.for', 'js.while'],
    content: [
      h2('for walks through a sequence'),
      p(
        'The Python `for` hands you one item of the sequence on each pass. A text, for example, is a sequence of characters:',
      ),
      code(
        'python',
        `for letter in "Hi!":
    print(letter)
# H
# i
# !`,
      ),
      h2('range: a sequence of numbers'),
      p(
        'What about the JavaScript `for (let i = 0; i < 5; i++)`? It does not exist here. To count, you walk through a `range`:',
      ),
      code(
        'python',
        `for i in range(5):          # 0, 1, 2, 3, 4
    print(i)

for i in range(1, 6):       # 1, 2, 3, 4, 5
    print(i)

for i in range(10, 0, -2):  # 10, 8, 6, 4, 2
    print(i)`,
      ),
      ul(
        '`range(stop)` starts at 0 and ends **before** `stop`.',
        '`range(start, stop)` starts at `start`; `stop` is still left out.',
        '`range(start, stop, step)` moves `step` at a time. With a negative step, it counts backwards.',
      ),
      h2('Accumulating a result'),
      code(
        'python',
        `total = 0
for number in range(1, 101):
    total += number
print(total)  # 5050`,
      ),
      p(
        '`total += number` is the shortcut for `total = total + number`. The `++` and `--` shortcuts do not exist in Python: write `+= 1` and `-= 1`.',
      ),
      h2('while, break and continue'),
      p(
        '`while` repeats as long as the condition is true, as in JavaScript. `break` ends the loop right away and `continue` jumps to the next pass; both also work inside a `for`.',
      ),
      code(
        'python',
        `balance = 100
months = 0
while balance < 150:
    balance += 20
    months += 1
print(months)  # 3

for number in range(1, 10):
    if number % 2 == 0:
        continue   # skips the even numbers
    if number > 5:
        break      # ends once it goes past 5
    print(number)  # prints 1, 3 and 5`,
      ),
      quiz({
        question: 'Which numbers does `range(2, 11, 3)` produce?',
        options: [
          '2, 5, 8, 11',
          '2, 5, 8',
          '3, 6, 9',
          '2, 3, 4 and so on up to 10',
        ],
        correct: 1,
        hint: 'The three numbers are start, stop and step. Write the sequence down and ask yourself whether the stop itself can be part of it.',
        explanation:
          'It starts at 2 and moves 3 at a time: 2, 5, 8. The next one would be 11, but the stop value is never part of the sequence.',
      }),
      code(
        'python',
        `total = 0
for n in range(1, 5):
    if n == 3:
        continue
    total += n
print(total)`,
      ),
      quiz({
        question: 'What does the code above print?',
        options: ['7', '10', '3', '12'],
        correct: 0,
        hint: 'Write down the numbers n goes through in range(1, 5). Then see what continue does to the rest of the pass when the if is true.',
        explanation:
          '`range(1, 5)` produces 1, 2, 3 and 4. When `n` is 3, `continue` skips the addition on that pass. What is left is 1 + 2 + 4 = 7.',
      }),
    ],
  }),

  exercise({
    title: 'Sum of the multiples',
    minutes: 7,
    practices: ['py.loops', 'py.conditionals'],
    content: [
      p(
        'Complete `sum_of_multiples` so it returns the sum of all positive whole numbers **smaller than** `n` that are multiples of 3 or of 5.',
      ),
      code(
        'python',
        `sum_of_multiples(10)  # 23  (3 + 5 + 6 + 9)
sum_of_multiples(6)   # 8   (3 + 5)`,
      ),
      tip(
        'A number is a multiple of 3 when the remainder of dividing it by 3 is zero. A number that is a multiple of both, like 15, goes into the sum only once.',
      ),
    ],
    exercise: {
      language: 'python',
      entryFunction: 'sum_of_multiples',
      starterCode: `def sum_of_multiples(n):
    # add up the multiples of 3 or 5 that are smaller than n
    pass
`,
      solutionCode: `def sum_of_multiples(n):
    total = 0
    for number in range(1, n):
        if number % 3 == 0 or number % 5 == 0:
            total += number
    return total
`,
      wrongCode: `def sum_of_multiples(n):
    total = 0
    for number in range(1, n + 1):
        if number % 3 == 0 or number % 5 == 0:
            total += number
    return total
`,
      visibleTests: [
        test('below 10: 3 + 5 + 6 + 9', [10], 23),
        test('below 6: 3 + 5', [6], 8),
      ],
      hiddenTests: [
        test('n itself is left out', [15], 45),
        test('a multiple of both 3 and 5 counts only once', [16], 60),
        test('n equal to zero', [0], 0),
        test('no multiples below 3', [3], 0),
        test('negative n', [-5], 0),
        test('below 1000', [1000], 233168),
      ],
    },
  }),

  reading({
    title: 'Slicing text',
    minutes: 7,
    teaches: ['py.slicing'],
    requires: ['py.strings', 'py.loops'],
    content: [
      h2('Indexes, including negative ones'),
      code(
        'python',
        `fruit = "avocado"
print(fruit[0])   # a
print(fruit[-1])  # o: the last one
print(fruit[-2])  # d: the second to last`,
      ),
      p(
        'Indexes start at 0, as in JavaScript. What is new is the negative index, which counts from the end and retires `text[text.length - 1]`.',
      ),
      h2('Slices: start and stop'),
      p(
        'With a colon inside the brackets you cut out a piece. As with `range`, the stop position is left out:',
      ),
      code(
        'python',
        `print(fruit[0:3])  # avo
print(fruit[:3])   # avo: no start means "from the beginning"
print(fruit[3:])   # cado: no stop means "to the end"
print(fruit[-3:])  # ado: the last three`,
      ),
      p(
        'A way to never get it wrong: picture the numbers **between** the letters. `fruit[2:5]` cuts at positions 2 and 5 and leaves `"oca"`, with 5 − 2 = 3 letters.',
      ),
      h2('The third number is the step'),
      code(
        'python',
        `code = "12345678900"
print(code[::2])   # 135790: every other character
print(code[::-1])  # 00987654321: back to front`,
      ),
      p(
        '`[::-1]` is the idiomatic way to reverse a text: step −1, from the end to the beginning.',
      ),
      info(
        'A slice raises no error when it goes past the length: `"hi"[:10]` returns `"hi"`. Direct access, `"hi"[10]`, stops the program with an `IndexError`.',
      ),
      h2('split and join: from text to pieces and back'),
      p(
        '`split` breaks a text apart and returns a **list** with the pieces. The list is the Python array and the subject of the next module; for now, all you need to know is that you can walk through it with `for` and reach its items by index. With no argument, `split` separates on spaces and ignores the extra ones; with an argument, it separates on that text.',
      ),
      p(
        '`join` goes the other way. Notice that it is called on the **separator** and receives the list:',
      ),
      code(
        'python',
        `words = "  good morning   world ".split()
print(words)     # ['good', 'morning', 'world']
print(words[0])  # good

parts = "2026-11-30".split("-")
print(parts)            # ['2026', '11', '30']
print("/".join(parts))  # 2026/11/30`,
      ),
      quiz({
        question: 'Given `tag = "ABC2D19"`, what is the value of `tag[3:5]`?',
        options: ['C2D', '2D', 'C2', '2D1'],
        correct: 1,
        hint: 'Number the characters starting from zero. The slice begins at the first index given; does it include the character at the second one?',
        explanation:
          'The slice starts at index 3 (the character "2") and stops before index 5, taking indexes 3 and 4: "2D". The length of a slice is always stop minus start: 5 − 3 = 2 characters.',
      }),
      quiz({
        question:
          'Which expression returns the last 4 digits of `card = "5502123498761234"`?',
        options: ['card[4:]', 'card[:-4]', 'card[-4]', 'card[-4:]'],
        correct: 3,
        hint: 'A negative index counts from the end. Which side of the colon says where a slice begins, and what do you get from an index with no colon?',
        explanation:
          '`[-4:]` starts at the fourth character counting from the end and goes to the end. `[:-4]` does the opposite (everything but the last 4), `[-4]` takes a single character and `[4:]` only drops the first 4.',
      }),
    ],
  }),

  exercise({
    title: 'Is it a palindrome?',
    minutes: 7,
    practices: ['py.slicing', 'py.strings'],
    content: [
      p(
        'A palindrome is a text that reads the same backwards, like "radar" and "level". With sentences, the game ignores spaces and the difference between uppercase and lowercase: "Never odd or even" counts too.',
      ),
      p(
        'Complete `is_palindrome` so it returns `True` when the text is a palindrome and `False` when it is not. An empty text counts as a palindrome.',
      ),
      code(
        'python',
        `is_palindrome("radar")              # True
is_palindrome("Never odd or even")  # True
is_palindrome("python")             # False`,
      ),
      tip(
        'First "clean" the text (all lowercase, no spaces); then compare the clean version with itself reversed.',
      ),
    ],
    exercise: {
      language: 'python',
      entryFunction: 'is_palindrome',
      starterCode: `def is_palindrome(text):
    # return True if the text reads the same backwards,
    # ignoring spaces and uppercase/lowercase
    pass
`,
      solutionCode: `def is_palindrome(text):
    clean = text.lower().replace(" ", "")
    return clean == clean[::-1]
`,
      wrongCode: `def is_palindrome(text):
    clean = text.replace(" ", "")
    return clean == clean[::-1]
`,
      visibleTests: [
        test('"radar" is a palindrome', ['radar'], true),
        test('"python" is not a palindrome', ['python'], false),
        test(
          'sentence with spaces and a capital letter',
          ['Never odd or even'],
          true,
        ),
      ],
      hiddenTests: [
        test('word starting with a capital letter', ['Ana'], true),
        test('empty text', [''], true),
        test('a single letter', ['x'], true),
        test('lowercase sentence', ['step on no pets'], true),
        test('almost a palindrome', ['radio'], false),
        test(
          'capital letters in the middle of the sentence',
          ['Was It A Rat I Saw'],
          true,
        ),
        test(
          'sentence that is not a palindrome',
          ['Good morning world'],
          false,
        ),
      ],
    },
  }),

  exercise({
    title: 'Initials of a name',
    minutes: 7,
    practices: ['py.slicing', 'py.loops'],
    content: [
      p(
        'Complete `initials` so it returns the initials of a full name: the first letter of **each word**, in uppercase and followed by a period.',
      ),
      code(
        'python',
        `initials("ada lovelace")        # "A.L."
initials("Martin Luther King")  # "M.L.K."`,
      ),
      p(
        'The name may arrive with extra spaces at the start, at the end or between the words. For an empty text, return an empty text.',
      ),
      tip(
        'Break the name into words and build the result bit by bit, accumulating it in a text variable inside the loop.',
      ),
    ],
    exercise: {
      language: 'python',
      entryFunction: 'initials',
      starterCode: `def initials(full_name):
    # return the first letter of each word, in uppercase and with a period
    pass
`,
      solutionCode: `def initials(full_name):
    result = ""
    for word in full_name.split():
        result += word[0].upper() + "."
    return result
`,
      wrongCode: `def initials(full_name):
    result = ""
    for word in full_name.split(" "):
        result += word[0].upper() + "."
    return result
`,
      visibleTests: [
        test('first and last name', ['ada lovelace'], 'A.L.'),
        test('three names', ['Martin Luther King'], 'M.L.K.'),
      ],
      hiddenTests: [
        test('extra spaces', ['  joão   pedro '], 'J.P.'),
        test('a single name', ['Madonna'], 'M.'),
        test('empty text', [''], ''),
        test('accented initials', ['érica ávila'], 'É.Á.'),
        test('every word counts', ['vincent van gogh'], 'V.V.G.'),
      ],
    },
  }),
);

// ─── Module 3 — Collections ────────────────────────────────────────────────

const collections = module(
  'Collections',
  'The four Python collections and when to use each one: lists, tuples, dictionaries and sets.',

  reading({
    title: 'Lists',
    minutes: 6,
    teaches: ['py.lists'],
    requires: ['py.slicing', 'js.arrays'],
    content: [
      h2('The Python array'),
      code(
        'python',
        `groceries = ["rice", "beans", "coffee"]
print(groceries[0])           # rice
print(groceries[-1])          # coffee
print(groceries[:2])          # ['rice', 'beans']
print(len(groceries))         # 3
print("coffee" in groceries)  # True`,
      ),
      p(
        'A **list** is what JavaScript calls an array. Indexes, negative indexes, slices, `len` and `in` work exactly as they do with text, and `for` walks through the items one by one.',
      ),
      h2('Lists change'),
      p(
        'Unlike strings, a list can be changed after it is created: it can gain items, lose items, or have one item swapped for another.',
      ),
      code(
        'python',
        `groceries.append("milk")     # goes to the end, like push
groceries[0] = "brown rice"  # swaps an item
last = groceries.pop()       # removes and returns the last one
print(last)                  # milk
groceries.remove("beans")    # removes by value
print(groceries)             # ['brown rice', 'coffee']`,
      ),
      p(
        'An empty list is written `[]`. It is very common to start with one and fill it up with `append` inside a loop.',
      ),
      h2('sorted or sort?'),
      p('There are two ways to sort, and the difference between them matters:'),
      code(
        'python',
        `scores = [7, 10, 4]

in_order = sorted(scores)  # returns a NEW list
print(in_order)            # [4, 7, 10]
print(scores)              # [7, 10, 4]: the original did not change

scores.sort()              # sorts the list ITSELF and returns None
print(scores)              # [4, 7, 10]`,
      ),
      p(
        'Numbers are sorted by value; text, alphabetically, with uppercase letters before lowercase ones. For descending order, both ways accept `reverse=True`, as in `sorted(scores, reverse=True)`.',
      ),
      warn(
        'The classic mistake is writing `scores = scores.sort()`. Since `sort` returns `None`, you have just replaced your list with `None`.',
      ),
      h2('Ready-made calculations'),
      code(
        'python',
        `scores = [7, 10, 4]
print(sum(scores))                # 21
print(min(scores), max(scores))   # 4 10
print(sum(scores) / len(scores))  # 7.0: the average`,
      ),
      p(
        '`sum`, `min` and `max` spare you the loop for the most common calculations. Notice too that `print` accepts several values separated by commas and shows them with a space in between.',
      ),
      code(
        'python',
        `line = ["Ana", "Ben"]
line.append("Cal")
line.pop()
line.append("Dee")
print(line[-1], len(line))`,
      ),
      quiz({
        question: 'What does the code above print?',
        options: ['Cal 3', 'Dee 4', 'Dee 3', 'Ben 2'],
        correct: 2,
        hint: 'Rewrite the list after each command. Who leaves when pop is called with no index? Only then look at the last position and the length.',
        explanation:
          'Cal comes in and leaves right away with `pop`, which removes the last item. Then Dee comes in: the list ends up with Ana, Ben and Dee. The last item is "Dee" and the length is 3.',
      }),
      code(
        'python',
        `prices = [30, 12, 25]
prices = prices.sort()
print(prices[0])`,
      ),
      quiz({
        question:
          'The code above was supposed to print the lowest price, but it raises an error. Why?',
        options: [
          '`sort` returns `None`, and the second line stored that `None` in `prices`',
          'A list cannot be sorted after it is created',
          '`sort` only works with lists of text',
          'The index of the first item is 1, not 0',
        ],
        correct: 0,
        hint: 'Read the second line in two steps: what sort does to the list, and what it hands back to the variable on the left.',
        explanation:
          '`sort` sorts the list itself and returns nothing. By assigning the result, `prices` becomes `None`, and `None[0]` is an error. The right way is to call just `prices.sort()` or to use `prices = sorted(prices)`.',
      }),
    ],
  }),

  exercise({
    title: 'Attendance list without repeats',
    minutes: 7,
    practices: ['py.lists', 'py.loops'],
    content: [
      p(
        'On the attendance list of an event, some people signed more than once. Complete `unique_items` so it returns a **new list** with each item only once, in the order in which it appeared for the **first** time.',
      ),
      code(
        'python',
        `unique_items(["Ana", "Ben", "Ana", "Cal", "Ben"])
# ["Ana", "Ben", "Cal"]`,
      ),
      tip(
        'Start with an empty list and move the items into it, one by one. Before adding an item, ask whether it is already there.',
      ),
    ],
    exercise: {
      language: 'python',
      entryFunction: 'unique_items',
      starterCode: `def unique_items(items):
    # return a new list without repeated items, keeping the order
    pass
`,
      solutionCode: `def unique_items(items):
    result = []
    for item in items:
        if item not in result:
            result.append(item)
    return result
`,
      wrongCode: `def unique_items(items):
    result = []
    for item in items:
        if len(result) == 0 or item != result[-1]:
            result.append(item)
    return result
`,
      visibleTests: [
        test(
          'repeated names',
          [['Ana', 'Ben', 'Ana', 'Cal', 'Ben']],
          ['Ana', 'Ben', 'Cal'],
        ),
        test('numbers repeated in a row', [[1, 1, 2, 2, 3]], [1, 2, 3]),
      ],
      hiddenTests: [
        test('empty list', [[]], []),
        test('a list without repeats stays the same', [[5, 3, 9]], [5, 3, 9]),
        test('all items are equal', [[7, 7, 7]], [7]),
        test(
          'repeat far from the first appearance',
          [[3, 1, 3, 2, 1]],
          [3, 1, 2],
        ),
        test(
          'uppercase and lowercase are different items',
          [['ana', 'Ana', 'ana']],
          ['ana', 'Ana'],
        ),
      ],
    },
  }),

  reading({
    title: 'Tuples and unpacking',
    minutes: 6,
    teaches: ['py.tuples'],
    requires: ['py.lists'],
    content: [
      h2('A sequence that does not change'),
      code(
        'python',
        `point = (48.86, 2.35)  # latitude and longitude of Paris
print(point[0])        # 48.86
print(len(point))      # 2
point[0] = 0           # TypeError: a tuple does not accept changes`,
      ),
      p(
        'A **tuple** is written with parentheses and, for reading, works like a list: indexes, slices, `len`, `in` and `for`. The difference is that it is **immutable**: it has no `append`, no `pop` and no item swapping.',
      ),
      p(
        'Use a tuple for a fixed group of values that travel together (a coordinate, a day and a month) and a list for collections that grow and shrink.',
      ),
      h2('Unpacking'),
      p(
        'The items of a tuple can be spread across variables in a single line:',
      ),
      code(
        'python',
        `latitude, longitude = point
print(longitude)  # 2.35

a = 1
b = 2
a, b = b, a       # swaps the values with no helper variable
print(a, b)       # 2 1`,
      ),
      p(
        'The number of variables must match the number of items; if it does not, the program stops with a `ValueError`.',
      ),
      h2('Returning more than one value'),
      code(
        'python',
        `def split_bill(total, people):
    return total // people, total % people

each, left_over = split_bill(100, 3)
print(each, left_over)  # 33 1`,
      ),
      p(
        'The comma in the `return` builds a tuple (the parentheses are optional), and the caller unpacks it. In JavaScript you would need to return an array or an object to get the same effect.',
      ),
      h2('enumerate and zip'),
      p(
        'Two functions hand you tuples ready to unpack in a `for`. `enumerate` gives the position along with the item; `zip` walks through two sequences in parallel:',
      ),
      code(
        'python',
        `names = ["Ana", "Ben", "Cal"]
scores = [9, 7, 8]

for position, name in enumerate(names):
    print(position, name)
# 0 Ana
# 1 Ben
# 2 Cal

for name, score in zip(names, scores):
    print(f"{name}: {score}")
# Ana: 9
# Ben: 7
# Cal: 8`,
      ),
      code(
        'python',
        `def extremes(numbers):
    return min(numbers), max(numbers)

lowest, highest = extremes([8, 3, 5])
print(highest - lowest)`,
      ),
      quiz({
        question: 'What does the code above print?',
        options: ['3', '8', '(3, 8)', '5'],
        correct: 3,
        hint: 'The function returns two numbers at once. Which name receives each of them, and what does the last line do with the two?',
        explanation:
          'The function returns the tuple `(3, 8)`. Unpacking puts 3 in `lowest` and 8 in `highest`, and 8 − 3 gives 5.',
      }),
      quiz({
        question:
          'Given `t = (10, 20, 30)`, which of these lines raises an error?',
        options: [
          'print(t[-1])',
          'print(t[1:])',
          't.append(40)',
          'print(20 in t)',
        ],
        correct: 2,
        hint: 'For each line, ask what it does to t. Which property sets tuples apart from lists?',
        explanation:
          'Tuples are immutable and have no `append`. Reading by index, slicing and asking with `in` are read operations, allowed on any sequence.',
      }),
    ],
  }),

  exercise({
    title: 'Who got the top score',
    minutes: 7,
    practices: ['py.tuples', 'py.lists'],
    content: [
      p(
        'A teacher has two lists of the same length: the names of the students and, in the same order, the score of each one. Complete `top_score` so it returns a **tuple** with the name and the score of the student who did best.',
      ),
      code(
        'python',
        `top_score(["Ana", "Ben", "Cal"], [7, 9, 8])  # ("Ben", 9)`,
      ),
      ul(
        'In case of a tie, the one who appears **first** in the list wins.',
        'The lists always have at least one student.',
      ),
      info(
        'In the tests, the tuple is shown with square brackets, as in `["Ben", 9]`. That is just how the grader displays the result.',
      ),
    ],
    exercise: {
      language: 'python',
      entryFunction: 'top_score',
      starterCode: `def top_score(names, scores):
    # return the tuple (name, score) of the student with the highest score
    pass
`,
      solutionCode: `def top_score(names, scores):
    best_name, highest = names[0], scores[0]
    for name, score in zip(names, scores):
        if score > highest:
            best_name, highest = name, score
    return best_name, highest
`,
      wrongCode: `def top_score(names, scores):
    best_name, highest = names[0], scores[0]
    for name, score in zip(names, scores):
        if score >= highest:
            best_name, highest = name, score
    return best_name, highest
`,
      visibleTests: [
        test(
          'the highest score is in the middle of the list',
          [
            ['Ana', 'Ben', 'Cal'],
            [7, 9, 8],
          ],
          ['Ben', 9],
        ),
        test('a class of one', [['Dee'], [6]], ['Dee', 6]),
      ],
      hiddenTests: [
        test(
          'the highest score is the last one',
          [
            ['Ana', 'Ben', 'Cal'],
            [5, 6, 10],
          ],
          ['Cal', 10],
        ),
        test(
          'the highest score is the first one',
          [
            ['Gil', 'Hugo', 'Iara'],
            [10, 4, 7],
          ],
          ['Gil', 10],
        ),
        test(
          'a tie goes to whoever appears first',
          [
            ['Ana', 'Ben', 'Cal'],
            [8, 9, 9],
          ],
          ['Ben', 9],
        ),
        test(
          'all scores are zero',
          [
            ['Edu', 'Fay'],
            [0, 0],
          ],
          ['Edu', 0],
        ),
      ],
    },
  }),

  reading({
    title: 'Dictionaries',
    minutes: 6,
    teaches: ['py.dictionaries'],
    requires: ['py.tuples', 'js.objects'],
    content: [
      h2('Key and value pairs'),
      code(
        'javascript',
        `const student = { name: "Ana", age: 20 };
console.log(student.name); // Ana`,
      ),
      code(
        'python',
        `student = {"name": "Ana", "age": 20}
print(student["name"])  # Ana`,
      ),
      p(
        'The **dictionary** (`dict`) plays the role of the JavaScript object, with two differences in how you write it: text keys **take quotes** and access is always with square brackets. `student.name` does not work.',
      ),
      h2('Changing, creating and removing'),
      code(
        'python',
        `stock = {"pen": 12, "notebook": 5}

stock["pen"] = 10      # changes
stock["pencil"] = 30   # the key did not exist: it is created
del stock["notebook"]  # removes
print(stock)           # {'pen': 10, 'pencil': 30}
print(len(stock))      # 2`,
      ),
      p(
        'An empty dictionary is written `{}`. Values can be of any type, including lists and other dictionaries: `{"name": "Ana", "scores": [8, 6]}` is a very common shape for a record, such as a student or an order.',
      ),
      h2('What if the key does not exist?'),
      p(
        'In JavaScript, reading a property that does not exist returns `undefined` and the program carries on. In Python, `stock["eraser"]` stops the program with a `KeyError`. There are two ways out: ask first with `in`, which looks at the **keys**, or use `get`, which returns a default value instead of the error.',
      ),
      code(
        'python',
        `print("pen" in stock)          # True
print(stock.get("eraser"))     # None
print(stock.get("eraser", 0))  # 0`,
      ),
      h2('Walking through'),
      code(
        'python',
        `for product, quantity in stock.items():
    print(f"{product}: {quantity}")
# pen: 10
# pencil: 30

print(sum(stock.values()))  # 40`,
      ),
      p(
        '`items()` hands you tuples of key and value, ready to unpack. `keys()` and `values()` hand you only one side. A `for` directly over the dictionary walks through the keys, in the order in which they were inserted.',
      ),
      code(
        'python',
        `prices = {"taco": 8, "soup": 6}
prices["soup"] = 7
total = prices.get("taco", 0) + prices.get("juice", 0) + prices["soup"]
print(total)`,
      ),
      quiz({
        question: 'What does the code above print?',
        options: ['14', '15', '21', 'A KeyError'],
        correct: 1,
        hint: 'Two details decide the sum: how much the soup costs at the moment of the calculation, and what get returns for a key that is not there.',
        explanation:
          'The soup was changed to 7. `get("taco", 0)` finds 8; `get("juice", 0)` does not find the key and returns the default, 0, with no error. The sum is 8 + 0 + 7 = 15.',
      }),
      quiz({
        question:
          'Given `colors = {"sky": "blue"}`, which expression results in `True`?',
        options: [
          '"blue" in colors',
          'colors.get("sea") == "blue"',
          'len(colors) == 2',
          '"sky" in colors',
        ],
        correct: 3,
        hint: 'When you use in with a dictionary, which side of each pair is searched? Also count the pairs, and recall what get returns for a missing key.',
        explanation:
          'In a dictionary, `in` searches the keys: "sky" is a key, "blue" is a value. `get("sea")` returns `None`, and the dictionary has a single pair, so `len` is 1.',
      }),
    ],
  }),

  exercise({
    title: 'Word counter',
    minutes: 8,
    practices: ['py.dictionaries', 'py.loops'],
    content: [
      p(
        'Complete `count_words` so it returns a dictionary in which each key is a word of the sentence and the value is how many times it appears.',
      ),
      code(
        'python',
        `count_words("the cat and the hat")
# {"the": 2, "cat": 1, "and": 1, "hat": 1}`,
      ),
      ul(
        'Uppercase and lowercase count together: the keys are in **lowercase**.',
        'Words are separated by spaces, and there may be extra spaces.',
        'An empty sentence returns an empty dictionary.',
      ),
      tip(
        'For each word, the new value is "what was already counted, or zero, plus one". `get` with a default value takes care of the first part.',
      ),
    ],
    exercise: {
      language: 'python',
      entryFunction: 'count_words',
      starterCode: `def count_words(sentence):
    # return a dictionary {word: count}
    pass
`,
      solutionCode: `def count_words(sentence):
    counts = {}
    for word in sentence.lower().split():
        counts[word] = counts.get(word, 0) + 1
    return counts
`,
      wrongCode: `def count_words(sentence):
    counts = {}
    for word in sentence.split():
        counts[word] = counts.get(word, 0) + 1
    return counts
`,
      visibleTests: [
        test('repeated word', ['the cat and the hat'], {
          the: 2,
          cat: 1,
          and: 1,
          hat: 1,
        }),
        test('uppercase and lowercase count together', ['Yes yes YES'], {
          yes: 3,
        }),
      ],
      hiddenTests: [
        test('empty sentence', [''], {}),
        test('extra spaces', ['  goal   goal  '], { goal: 2 }),
        test('accented words', ['Café café jalapeño'], {
          café: 2,
          jalapeño: 1,
        }),
        test('no repeats', ['one two three'], {
          one: 1,
          two: 1,
          three: 1,
        }),
        test(
          'sentence starting with a capital letter',
          ['Coffee with milk and coffee black'],
          {
            coffee: 2,
            with: 1,
            milk: 1,
            and: 1,
            black: 1,
          },
        ),
      ],
    },
  }),

  reading({
    title: 'Sets',
    minutes: 5,
    teaches: ['py.sets'],
    requires: ['py.lists', 'py.dictionaries'],
    content: [
      h2('A collection without repeats'),
      code(
        'python',
        `visits = ["Ana", "Ben", "Ana", "Cal", "Ben"]
people = set(visits)
print(people)       # {'Cal', 'Ana', 'Ben'} (the order may vary)
print(len(people))  # 3`,
      ),
      p(
        'A **set** keeps each value **only once**. Converting a list with `set()` is the shortest way to get rid of repeats.',
      ),
      p(
        'The price: a set has **no order** and no indexes, so `people[0]` raises an error. `len`, `in` and `for`, though, work as in the other collections. When order matters, go back to a list with `sorted(people)`.',
      ),
      h2('Creating and changing'),
      code(
        'python',
        `fruits = {"mango", "kiwi"}
fruits.add("guava")
fruits.add("mango")     # already there: nothing changes
fruits.discard("kiwi")  # removes it, if it exists
print(len(fruits))      # 2: mango and guava

empty = set()           # careful: {} creates an empty dictionary`,
      ),
      h2('Operations between sets'),
      p(
        'Sets come with the operations you saw in math class built in. Each one returns a new set, leaving the originals untouched:',
      ),
      code(
        'python',
        `soccer = {"Ana", "Ben", "Cal"}
volleyball = {"Ben", "Dee"}

print(soccer | volleyball)  # union: plays at least one of the two
# {'Ana', 'Ben', 'Cal', 'Dee'}

print(soccer & volleyball)  # intersection: plays both
# {'Ben'}

print(soccer - volleyball)  # difference: plays soccer but not volleyball
# {'Ana', 'Cal'}`,
      ),
      h2('A very fast in'),
      p(
        'To answer `x in a_list`, Python looks at the items one by one. In a set the answer comes practically at once, no matter the size. If your program asks many times whether a value "is in the collection" (emails already registered, banned words), keep that collection in a `set`.',
      ),
      code(
        'python',
        `a = {1, 2, 3, 4}
b = {3, 4, 5}
print(len(a | b), len(a & b), len(a - b))`,
      ),
      quiz({
        question: 'What does the code above print?',
        options: ['7 2 2', '5 2 1', '5 3 2', '5 2 2'],
        correct: 3,
        hint: 'Write out the items of each result: | joins, & keeps what is shared, - keeps what is only in a. Does a set count a repeated item twice?',
        explanation:
          'The union has 5 items (1, 2, 3, 4, 5), because 3 and 4 are not repeated. The intersection has the 2 that are in both sets (3 and 4). The difference has the 2 that are only in `a` (1 and 2).',
      }),
      quiz({
        kind: 'multiple',
        question: 'Which statements about sets are true?',
        options: [
          '`set([1, 1, 2])` has 2 items',
          '`{}` creates an empty set',
          'You cannot reach an item by index',
          'Items stay in the order in which they were added',
        ],
        correct: [0, 2],
        hint: 'For each statement, think about what a set promises about its items and what it does not. Which other collection is also written with braces?',
        explanation:
          'A set throws away repeats and has no positions, so it accepts no index and guarantees no order. `{}` on its own is an empty dictionary; an empty set is created with `set()`.',
      }),
    ],
  }),

  exercise({
    title: 'Tastes in common',
    minutes: 6,
    practices: ['py.sets', 'py.lists'],
    content: [
      p(
        'Two friends want to pick a movie, and each one listed the genres they like. Complete `common_items` so it returns a **list** with the items that appear in both lists:',
      ),
      ul(
        'with no repeats, even if the input lists have repeated items;',
        'in ascending order (alphabetical, in the case of text).',
      ),
      code(
        'python',
        `common_items(["horror", "comedy", "drama"], ["drama", "action", "comedy"])
# ["comedy", "drama"]`,
      ),
      warn(
        'Return a list, not a set: the grader compares the result in order.',
      ),
    ],
    exercise: {
      language: 'python',
      entryFunction: 'common_items',
      starterCode: `def common_items(a, b):
    # return the sorted list of the items that are in both a and b
    pass
`,
      solutionCode: `def common_items(a, b):
    return sorted(set(a) & set(b))
`,
      wrongCode: `def common_items(a, b):
    common = []
    for item in a:
        if item in b:
            common.append(item)
    return common
`,
      visibleTests: [
        test(
          'genres in common, in alphabetical order',
          [
            ['horror', 'comedy', 'drama'],
            ['drama', 'action', 'comedy'],
          ],
          ['comedy', 'drama'],
        ),
        test(
          'numbers in common, in ascending order',
          [
            [5, 1, 9, 3],
            [3, 5, 7],
          ],
          [3, 5],
        ),
      ],
      hiddenTests: [
        test(
          'nothing in common',
          [
            [1, 2],
            [3, 4],
          ],
          [],
        ),
        test(
          'repeats in the input are not repeated in the output',
          [
            [2, 2, 3, 3],
            [3, 2, 2],
          ],
          [2, 3],
        ),
        test('first list empty', [[], [1, 2]], []),
        test('both lists empty', [[], []], []),
        test(
          'equal lists in a different order',
          [
            ['c', 'a', 'b'],
            ['b', 'c', 'a'],
          ],
          ['a', 'b', 'c'],
        ),
        test(
          'accented words',
          [
            ['chá', 'café', 'açaí'],
            ['mate', 'chá', 'café'],
          ],
          ['café', 'chá'],
        ),
      ],
    },
  }),
);

// ─── Module 4 — Idiomatic, robust code ─────────────────────────────────────

const idiomaticCode = module(
  'Idiomatic, robust code',
  'Write Python the way the community writes it: list comprehensions, error handling and the standard library. At the end, a project that brings it all together.',

  reading({
    title: 'List comprehensions',
    minutes: 6,
    teaches: ['py.comprehensions'],
    requires: ['py.lists', 'js.map-filter'],
    content: [
      h2('One list from another, in a single line'),
      code(
        'python',
        `prices = [10, 25, 40]

# with a loop
with_fee = []
for price in prices:
    with_fee.append(price + 5)

# with a comprehension
with_fee = [price + 5 for price in prices]
print(with_fee)  # [15, 30, 45]`,
      ),
      p(
        'Both versions do the same thing. The second one is a **list comprehension**: between square brackets, first the **expression** that produces each item, then the `for` that walks through the source. Read it like a sentence: "price plus 5, for each price in prices".',
      ),
      h2('Filtering with if'),
      code(
        'python',
        `expensive = [price for price in prices if price > 20]
print(expensive)  # [25, 40]

double_expensive = [price * 2 for price in prices if price > 20]
print(double_expensive)  # [50, 80]`,
      ),
      p(
        'The `if` at the end decides which items get in. The order to read it is: where it comes from (`for`), who gets through (`if`) and what goes into the list (the expression at the start).',
      ),
      h2('The Python map and filter'),
      code(
        'javascript',
        'const doubleExpensive = prices.filter((p) => p > 20).map((p) => p * 2);',
      ),
      code('python', 'double_expensive = [p * 2 for p in prices if p > 20]'),
      p(
        'A comprehension packs into one construct what you do in JavaScript by chaining `filter` and `map`. It accepts any sequence as its source: a text, a `range`, the `items()` of a dictionary. And if you swap the square brackets for braces, the result is a set or a dictionary, as in `{name: len(name) for name in names}`.',
      ),
      h2('When not to use one'),
      ul(
        'When the goal is not to build a collection. To just print or save something on each pass, use a regular `for`.',
        'When the line does not fit in your head: several `for` clauses, long conditions, big calculations. If you need to read it three times to understand it, the traditional loop is the better choice.',
      ),
      tip(
        'A good comprehension reads like a sentence. Readability comes before cleverness.',
      ),
      code(
        'python',
        `names = ["Ana", "Roberto", "Lia", "Fernanda"]
print([n.upper() for n in names if len(n) <= 3])`,
      ),
      quiz({
        question: 'What does the code above print?',
        options: [
          "['ANA', 'LIA']",
          "['Ana', 'Lia']",
          "['ROBERTO', 'FERNANDA']",
          "['ANA', 'ROBERTO', 'LIA', 'FERNANDA']",
        ],
        correct: 0,
        hint: 'There are two jobs here: the if at the end decides which names stay, and the expression at the start decides how they appear.',
        explanation:
          'The `if` lets through only the names with up to 3 letters (Ana and Lia), and the expression at the start turns each of them into uppercase.',
      }),
      quiz({
        question:
          'Which comprehension is equivalent to the JavaScript `numbers.filter((n) => n > 0).map((n) => n * n)`?',
        options: [
          '[n > 0 for n in numbers if n * n]',
          '[for n in numbers if n > 0: n * n]',
          '[n * n for n in numbers if n > 0]',
          '[n * n if n > 0 for n in numbers]',
        ],
        correct: 2,
        hint: 'Find the role of map and the role of filter in each option. In which position does a comprehension expect each of them?',
        explanation:
          'The order is fixed: the expression that produces the item (`n * n`), the `for` and, last, the filter with `if`. The filter plays the role of `filter` and the expression plays the role of `map`.',
      }),
    ],
  }),

  exercise({
    title: 'Squares of the even numbers',
    minutes: 5,
    practices: ['py.comprehensions'],
    content: [
      p(
        'Complete `even_squares` so it returns a list with the **square** of each **even** number in the list it receives, in the same order. Odd numbers are left out.',
      ),
      code(
        'python',
        `even_squares([1, 2, 3, 4])  # [4, 16]
even_squares([1, 3, 5])     # []`,
      ),
      tip(
        'Zero and the even negative numbers are even too. Try to solve it with a list comprehension.',
      ),
    ],
    exercise: {
      language: 'python',
      entryFunction: 'even_squares',
      starterCode: `def even_squares(numbers):
    # return the list with the square of each even number
    pass
`,
      solutionCode: `def even_squares(numbers):
    return [n**2 for n in numbers if n % 2 == 0]
`,
      wrongCode: `def even_squares(numbers):
    return [n * 2 for n in numbers if n % 2 == 0]
`,
      visibleTests: [
        test('even numbers between 1 and 4', [[1, 2, 3, 4]], [4, 16]),
        test('only odd numbers returns an empty list', [[1, 3, 5]], []),
      ],
      hiddenTests: [
        test('empty list', [[]], []),
        test('zero is even', [[0, 7]], [0]),
        test('negative even numbers', [[-2, -3, -4]], [4, 16]),
        test('repeated even numbers', [[10, 10, 6]], [100, 100, 36]),
        test('keeps the original order', [[8, 2, 6]], [64, 4, 36]),
      ],
    },
  }),

  reading({
    title: 'Errors and exceptions',
    minutes: 7,
    teaches: ['py.exceptions'],
    requires: ['py.dictionaries', 'prog.reading-errors'],
    content: [
      h2('Reading a traceback'),
      code(
        'python',
        `def average(scores):
    return sum(scores) / len(scores)

print(average([]))`,
      ),
      code(
        'text',
        `Traceback (most recent call last):
  File "report.py", line 4, in <module>
    print(average([]))
  File "report.py", line 2, in average
    return sum(scores) / len(scores)
ZeroDivisionError: division by zero`,
      ),
      p(
        'When something goes wrong, Python stops the program and shows a **traceback**. Read it **from the bottom up**: the last line has the type of the error and the message; right above it comes the line where it happened; further up, the chain of calls that led there. Here: division by zero, on line 2, inside `average`, which was called on line 4.',
      ),
      h2('The exceptions you will see the most'),
      p(
        'Each type of error is an **exception**, and the name is already a clue to the cause:',
      ),
      table(
        ['Exception', 'When it happens', 'Example'],
        [
          '`ValueError`',
          'The type is right, but the value is no good',
          '`int("abc")`',
        ],
        [
          '`TypeError`',
          'Operation between types that do not go together',
          '`"5" + 2`',
        ],
        [
          '`KeyError`',
          'Key that does not exist in the dictionary',
          '`{"a": 1}["b"]`',
        ],
        ['`IndexError`', 'Index outside the sequence', '`[1, 2][5]`'],
        ['`ZeroDivisionError`', 'Division by zero', '`10 / 0`'],
      ),
      h2('try and except'),
      p(
        'Some errors are predictable: a person types "twelve" where you expected a number. For those cases, put the risky part in a `try` and say in the `except` what to do if that exception happens:',
      ),
      code(
        'python',
        `def read_age(text):
    try:
        return int(text)
    except ValueError:
        return None

print(read_age("31"))      # 31
print(read_age("twelve"))  # None`,
      ),
      p(
        'If nothing fails, the `except` is ignored. A `try` can have several `except` clauses, one for each expected exception.',
      ),
      warn(
        'Always say **which** exception you expect. A bare `except:` with no name swallows any error, including a mistyped variable name, and hides the bug instead of fixing it.',
      ),
      h2('raise: signaling that something is wrong'),
      p(
        'Your own function can also raise an exception when it receives something that makes no sense. It is better to stop with a clear message than to silently return a wrong result.',
      ),
      code(
        'python',
        `def withdraw(balance, amount):
    if amount > balance:
        raise ValueError("Insufficient funds")
    return balance - amount`,
      ),
      code(
        'text',
        `Traceback (most recent call last):
  File "shop.py", line 9, in <module>
    total = cart_total(cart)
  File "shop.py", line 5, in cart_total
    total += prices[item]
KeyError: 'mango'`,
      ),
      quiz({
        question: 'According to the traceback above, what happened?',
        options: [
          'Line 9 has a typo',
          'The `cart` list is empty',
          'The `prices` dictionary has no "mango" key',
          'The `cart_total` function does not exist',
        ],
        correct: 2,
        hint: 'Start from the last line of the traceback: it has the type of the error and a detail. What kind of access raises that type?',
        explanation:
          'The last line gives the type and the detail: `KeyError` with the key "mango". The line right above shows where it was: at the access `prices[item]`, inside `cart_total`. Line 9 only called the function.',
      }),
      code(
        'python',
        `try:
    number = int("3.5")
    print("ok")
except KeyError:
    print("key")
except ValueError:
    print("value")`,
      ),
      quiz({
        question: 'What does the code above print?',
        options: ['ok', 'key', 'ok and then value', 'value'],
        correct: 3,
        hint: 'Can int() convert the text 3.5? Decide on which line the try stops, and then which except has the type of that error.',
        explanation:
          '`int("3.5")` raises a `ValueError`, because the text does not represent an integer. The `try` is interrupted on that line (the "ok" is never printed) and only the `except` of the matching type runs.',
      }),
    ],
  }),

  exercise({
    title: 'Error-proof conversion',
    minutes: 6,
    practices: ['py.exceptions', 'py.functions'],
    content: [
      p(
        'Forms deliver everything as text. Complete `to_int` so it converts `text` into a whole number. When the conversion is not possible, return `default` instead of letting the program stop. If `default` is not passed, it is 0.',
      ),
      code(
        'python',
        `to_int("42")          # 42
to_int("twelve")      # 0
to_int("twelve", -1)  # -1`,
      ),
      tip(
        'Let `int()` itself decide what a valid number is: it already accepts a minus sign and spaces at the ends. Your job is to handle the exception.',
      ),
    ],
    exercise: {
      language: 'python',
      entryFunction: 'to_int',
      starterCode: `def to_int(text, default=0):
    # return the text converted to an integer, or default if that fails
    pass
`,
      solutionCode: `def to_int(text, default=0):
    try:
        return int(text)
    except ValueError:
        return default
`,
      wrongCode: `def to_int(text, default=0):
    if text.isdigit():
        return int(text)
    return default
`,
      visibleTests: [
        test('text with a number', ['42'], 42),
        test(
          'text without a number returns the given default',
          ['twelve', -1],
          -1,
        ),
      ],
      hiddenTests: [
        test('with no default given, returns zero', ['abc'], 0),
        test('negative number', ['-7'], -7),
        test('spaces around the number', [' 15 '], 15),
        test('empty text', ['', 99], 99),
        test('a number with decimals is not an integer', ['3.5', -1], -1),
        test('the default can be None', ['x', null], null),
      ],
    },
  }),

  reading({
    title: 'Modules and the standard library',
    minutes: 6,
    teaches: ['py.modules'],
    requires: ['py.functions', 'py.tuples', 'py.dictionaries'],
    content: [
      h2('Batteries included'),
      p(
        'Python ships with a huge **standard library**: hundreds of ready-made **modules** for math, dates, random picks, files and much more. The community calls this "batteries included": once Python is installed, you can use them. A module is a file with functions and values; to use it, you **import** it.',
      ),
      code(
        'python',
        `import math

print(math.sqrt(49))    # 7.0: square root
print(math.ceil(4.1))   # 5: rounds up
print(math.floor(4.9))  # 4: rounds down
print(math.pi)          # 3.141592653589793`,
      ),
      p(
        'After `import math`, everything that belongs to the module is reached with `math.` in front.',
      ),
      h2('Importing only what you need'),
      code(
        'python',
        `from math import sqrt, pi

print(sqrt(81))  # 9.0`,
      ),
      p(
        'With `from ... import`, the chosen names are available directly, with no prefix. By convention, `import` lines go at the top of the file.',
      ),
      h2('Counter: counting without a loop'),
      code(
        'python',
        `from collections import Counter

votes = ["pizza", "sushi", "pizza", "pizza", "sushi", "taco"]
counts = Counter(votes)

print(counts["pizza"])        # 3
print(counts["lasagna"])      # 0: a missing key raises no error
print(counts.most_common(2))  # [('pizza', 3), ('sushi', 2)]`,
      ),
      p(
        '`Counter` is a dictionary specialized in counting. `most_common(n)` returns a list with the `n` most frequent tuples of item and count, from highest to lowest; in case of a tie, the item that appeared first comes first.',
      ),
      h2('Other modules worth knowing'),
      ul(
        '`random`: random picks, such as `random.choice(a_list)` and `random.randint(1, 6)`.',
        '`datetime`: dates and times, such as `datetime.date.today()`.',
        '`json`: reading and writing data in the JSON format.',
      ),
      tip(
        'Before writing a utility function, check whether the standard library already has one. It almost always does, tested and documented at docs.python.org.',
      ),
      code(
        'python',
        `from math import sqrt

print(math.sqrt(16))`,
      ),
      quiz({
        question: 'What happens when you run the code above?',
        options: [
          'It prints 4.0',
          'It raises an error: the name `math` was not imported, only `sqrt`',
          'It prints 4',
          'It raises an error: `sqrt` is not part of the `math` module',
        ],
        correct: 1,
        hint: 'Which name does the first line bring into the program? Compare it with the names used in the last line.',
        explanation:
          '`from math import sqrt` brings in only the name `sqrt`. The name `math` does not exist in the program, and using it raises a `NameError`. The right way would be to call `sqrt(16)` or to change the first line to `import math`.',
      }),
      code(
        'python',
        `from collections import Counter

letters = Counter("banana")
print(letters.most_common(1))`,
      ),
      quiz({
        question: 'And this code, what does it print?',
        options: ["[('a', 3)]", "('a', 3)", 'a', "[('b', 1)]"],
        correct: 0,
        hint: 'What does Counter count when it receives a text? Then recall the type that most_common returns, whatever number you pass to it.',
        explanation:
          'A text is a sequence of characters, so `Counter` counts the letters: "a" appears 3 times. `most_common(1)` always returns a list of tuples, even when you ask for a single item.',
      }),
    ],
  }),

  exercise({
    title: 'The most popular order',
    minutes: 7,
    practices: ['py.modules', 'py.tuples'],
    content: [
      p(
        'A snack bar wants to know which item sells the most. Complete `most_popular` so it returns the item that appears the most in the list of orders.',
      ),
      code(
        'python',
        `most_popular(["pizza", "taco", "pizza", "juice"])  # "pizza"`,
      ),
      ul(
        'In case of a tie, the item that appeared **first** in the list wins.',
        'For an empty list, return `None`.',
      ),
      tip(
        '`Counter` already breaks the tie the way the exercise asks. Remember that `most_common(1)` returns a list with a tuple inside: you want only the item.',
      ),
    ],
    exercise: {
      language: 'python',
      entryFunction: 'most_popular',
      starterCode: `from collections import Counter


def most_popular(items):
    # return the most frequent item (or None for an empty list)
    pass
`,
      solutionCode: `from collections import Counter


def most_popular(items):
    if not items:
        return None
    item, count = Counter(items).most_common(1)[0]
    return item
`,
      wrongCode: `from collections import Counter


def most_popular(items):
    if not items:
        return None
    return Counter(items).most_common(1)[0]
`,
      visibleTests: [
        test(
          'the most ordered item',
          [['pizza', 'taco', 'pizza', 'juice']],
          'pizza',
        ),
        test('an empty list returns None', [[]], null),
      ],
      hiddenTests: [
        test('works with numbers', [[3, 1, 3, 2, 3, 1]], 3),
        test('a single order', [['açaí']], 'açaí'),
        test(
          'a tie goes to whichever appeared first',
          [['juice', 'café', 'café', 'juice']],
          'juice',
        ),
        test(
          'the most common one shows up at the end',
          [['a', 'b', 'b', 'b']],
          'b',
        ),
        test('every item appears once', [['x', 'y', 'z']], 'x'),
      ],
    },
  }),

  quizLesson({
    title: 'Final review',
    minutes: 8,
    practices: [
      'py.slicing',
      'py.loops',
      'py.lists',
      'py.tuples',
      'py.dictionaries',
      'py.sets',
      'py.comprehensions',
      'py.exceptions',
    ],
    content: [
      p(
        'Eight questions that run through the whole course. They get you ready for the final project, which comes right after.',
      ),
      code(
        'python',
        `text = "Programming"
print(text[:3] + text[-2:])`,
      ),
      quiz({
        question: 'What does the code above print?',
        options: ['Prong', 'Progng', 'Prng', 'Prog'],
        correct: 0,
        hint: 'Solve the two slices separately and then join them. Where does the first one stop, and from where does a start of -2 count?',
        explanation:
          '`text[:3]` takes the first three characters ("Pro") and `text[-2:]` the last two ("ng"). Together: "Prong".',
      }),
      quiz({
        kind: 'match',
        question: 'Match each need to the most suitable collection.',
        pairs: [
          ['Line of orders, in order and with repeats', 'List'],
          ['Latitude and longitude of a fixed point', 'Tuple'],
          ['Price of each product, looked up by name', 'Dictionary'],
          ['Emails already registered, with no repeats', 'Set'],
        ],
        hint: 'For each need, ask: will it grow or stay fixed, may items repeat, is there a name to search by?',
        explanation:
          'A list for sequences that change and may repeat; a tuple for a fixed group of values; a dictionary to look up a value by a key; a set for unique items and fast questions with `in`.',
      }),
      code(
        'python',
        `for i in range(3, 0, -1):
    print(i)`,
      ),
      quiz({
        question: 'Which numbers does the code above print, in order?',
        options: ['3, 2, 1, 0', '2, 1, 0', '3, 2', '3, 2, 1'],
        correct: 3,
        hint: 'Identify start, stop and step. The step is negative, but the rule about the stop of a range is the same as always.',
        explanation:
          'The `range` starts at 3 and moves −1 at a time. The stop value (0) is never included, so the count ends at 1.',
      }),
      code(
        'python',
        `stock = {"rice": 2, "beans": 0, "coffee": 5}
sold_out = [name for name, qty in stock.items() if qty == 0]
print(sold_out)`,
      ),
      quiz({
        question: 'What does the code above print?',
        options: ["{'beans': 0}", "['rice', 'coffee']", "['beans']", '[0]'],
        correct: 2,
        hint: 'The if chooses the pairs, and the expression before the for chooses what is kept from each one. What do the square brackets create?',
        explanation:
          '`items()` hands over tuples of key and value, unpacked into `name` and `qty`. The filter lets through only the pair with quantity zero, and the expression at the start keeps just the name.',
      }),
      quiz({
        kind: 'order',
        question:
          'Put in order the lines of a function that returns the average of a list of scores, or 0 when the list is empty.',
        options: [
          'def average(scores):',
          'if not scores:',
          'return 0',
          'return sum(scores) / len(scores)',
        ],
        hint: 'Which calculation fails with an empty list? The function needs to test for that case, and answer it, before getting there.',
        explanation:
          'First the `def`; then the special case: an empty list counts as false, so `not scores` catches the class with no scores and the function returns 0 before reaching the division, which would raise a `ZeroDivisionError`.',
      }),
      quiz({
        kind: 'multiple',
        question: 'Which expressions raise an exception?',
        options: [
          'int("12a")',
          '{"a": 1}.get("b")',
          '[1, 2, 3][3]',
          '"abc"[1:10]',
        ],
        correct: [0, 2],
        hint: 'For each one, ask whether Python still has something to return. Does an index react like a slice when it goes too far? And get, like square brackets?',
        explanation:
          '`int("12a")` raises a `ValueError` and index 3 does not exist in a list of three items (`IndexError`). `get`, on the other hand, returns `None` for a missing key, and a slice that goes past the length just returns what exists.',
      }),
      code(
        'python',
        `def analyze(numbers):
    return min(numbers), max(numbers), len(set(numbers))

a, b, c = analyze([4, 9, 4, 1])
print(a + b + c)`,
      ),
      quiz({
        question: 'What does the code above print?',
        options: ['14', '13', '10', '(1, 9, 3)'],
        correct: 1,
        hint: 'Find the three returned numbers before adding them. What does set do to the list before len counts?',
        explanation:
          'The function returns a tuple with the lowest (1), the highest (9) and the number of distinct values (3, because the set throws away the repeated 4). After unpacking, 1 + 9 + 3 = 13.',
      }),
      quiz({
        question:
          'Which line stores the names in alphabetical order without changing the `names` list?',
        options: [
          'names.sort()',
          'in_order = names.sort()',
          'in_order = sorted(names)',
          'in_order = set(names)',
        ],
        correct: 2,
        hint: 'There are two demands: names stays as it is, and the new variable receives the names in order. For each line, ask what it changes and what it returns.',
        explanation:
          '`sorted` returns a new list and leaves the original as it is. `sort` changes the list itself and returns `None`, and a set has no order.',
      }),
    ],
  }),

  exercise({
    title: 'Final project: class report',
    minutes: 15,
    baseXp: 60,
    baseCoins: 30,
    practices: [
      'py.dictionaries',
      'py.comprehensions',
      'py.lists',
      'prog.decomposition',
    ],
    content: [
      p(
        'Time to bring it all together. A school keeps the scores of each class in a list of dictionaries:',
      ),
      code(
        'python',
        `students = [
    {"name": "Bia", "scores": [8, 6, 10]},
    {"name": "Ana", "scores": [9, 9, 9]},
    {"name": "Caio", "scores": [5, 4, 6]},
]`,
      ),
      p('Complete `class_summary` so it returns a dictionary with three keys:'),
      ul(
        '`"passed"`: a list with the names of those whose **average is 6 or more**, in alphabetical order.',
        '`"failed"`: a list with the names of everyone else, in alphabetical order.',
        '`"best"`: the name of the student with the highest average. In case of a tie, the one who appears first in the list of students wins. For an empty class, `None`.',
      ),
      code(
        'python',
        `class_summary(students)
# {"passed": ["Ana", "Bia"], "failed": ["Caio"], "best": "Ana"}`,
      ),
      p(
        'Every student has at least one score, and scores go from 0 to 10. The average is the sum of the scores divided by how many there are.',
      ),
      tip(
        'Break the problem down before you write. A helper function `average(scores)`, declared above the main one, takes care of the calculation that repeats; after that, each key of the result becomes a small problem.',
      ),
    ],
    exercise: {
      language: 'python',
      entryFunction: 'class_summary',
      starterCode: `def class_summary(students):
    # 1. calculate the average of each student
    # 2. separate passed and failed, in alphabetical order
    # 3. find out who has the highest average
    pass
`,
      solutionCode: `def average(scores):
    return sum(scores) / len(scores)


def class_summary(students):
    passed = [s["name"] for s in students if average(s["scores"]) >= 6]
    failed = [s["name"] for s in students if average(s["scores"]) < 6]

    best = None
    best_average = -1
    for student in students:
        student_average = average(student["scores"])
        if student_average > best_average:
            best = student["name"]
            best_average = student_average

    return {
        "passed": sorted(passed),
        "failed": sorted(failed),
        "best": best,
    }
`,
      wrongCode: `def average(scores):
    return sum(scores) / len(scores)


def class_summary(students):
    passed = [s["name"] for s in students if average(s["scores"]) > 6]
    failed = [s["name"] for s in students if average(s["scores"]) <= 6]

    best = None
    best_average = -1
    for student in students:
        student_average = average(student["scores"])
        if student_average > best_average:
            best = student["name"]
            best_average = student_average

    return {
        "passed": sorted(passed),
        "failed": sorted(failed),
        "best": best,
    }
`,
      visibleTests: [
        test(
          'class with students who passed and who failed',
          [
            [
              { name: 'Bia', scores: [8, 6, 10] },
              { name: 'Ana', scores: [9, 9, 9] },
              { name: 'Caio', scores: [5, 4, 6] },
            ],
          ],
          { passed: ['Ana', 'Bia'], failed: ['Caio'], best: 'Ana' },
        ),
        test('empty class', [[]], {
          passed: [],
          failed: [],
          best: null,
        }),
      ],
      hiddenTests: [
        test(
          'an average of exactly 6 passes',
          [
            [
              { name: 'Davi', scores: [5, 7] },
              { name: 'Eva', scores: [6, 5] },
            ],
          ],
          { passed: ['Davi'], failed: ['Eva'], best: 'Davi' },
        ),
        test(
          'a tie for the highest average goes to whoever appears first',
          [
            [
              { name: 'Lia', scores: [7, 7] },
              { name: 'Gabi', scores: [8, 6] },
              { name: 'Hugo', scores: [6, 8] },
            ],
          ],
          { passed: ['Gabi', 'Hugo', 'Lia'], failed: [], best: 'Lia' },
        ),
        test(
          'when everyone fails there is still a best',
          [
            [
              { name: 'Rui', scores: [2, 3] },
              { name: 'Nina', scores: [5] },
            ],
          ],
          { passed: [], failed: ['Nina', 'Rui'], best: 'Nina' },
        ),
        test(
          'one student with a single score',
          [[{ name: 'Zeca', scores: [10] }]],
          {
            passed: ['Zeca'],
            failed: [],
            best: 'Zeca',
          },
        ),
        test(
          'all scores are zero',
          [
            [
              { name: 'Tom', scores: [0, 0] },
              { name: 'Bel', scores: [0] },
            ],
          ],
          { passed: [], failed: ['Bel', 'Tom'], best: 'Tom' },
        ),
        test(
          'students with different numbers of scores',
          [
            [
              { name: 'Iva', scores: [10, 2] },
              { name: 'Otto', scores: [7, 7, 7, 7] },
              { name: 'Caco', scores: [9] },
            ],
          ],
          {
            passed: ['Caco', 'Iva', 'Otto'],
            failed: [],
            best: 'Caco',
          },
        ),
      ],
    },
  }),
);

export default course({
  slug: 'python-fundamentals',
  title: 'Python Fundamentals',
  description:
    'You already know what variables, conditions, loops and functions are. Now learn to write them in Python and master what is unique to the language: indentation, f-strings, slicing, tuples, dictionaries, sets, list comprehensions, exceptions and the standard library. Short lessons, with exercises graded on the spot.',
  difficulty: 2,
  categories: ['programming'],
  prerequisites: ['programming-logic-with-javascript'],
  audience:
    'People who have finished Programming Logic with JavaScript, or who already program in another language, and want to write Python the way the community writes it.',
  outcomes: [
    'Read and write idiomatic Python: indentation, snake_case, def and f-strings.',
    'Work with text and sequences using slicing, split and join.',
    'Choose between a list, a tuple, a dictionary and a set depending on the problem.',
    'Transform and filter collections with list comprehensions.',
    'Read a traceback, handle exceptions with try/except and make the most of the standard library.',
  ],
  modules: [
    fromJavascriptToPython,
    controllingTheFlow,
    collections,
    idiomaticCode,
  ],
});
