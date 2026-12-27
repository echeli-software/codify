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
} from '../../lib/blocks.mjs';

// ─── Módulo 1 — Primeiros passos ───────────────────────────────────────────

const primeirosPassos = module(
  'Primeiros passos',
  'Do "o que é programar" até escrever e testar a primeira função: valores, variáveis, operadores e funções.',

  reading({
    title: 'O que é programar',
    minutes: 5,
    teaches: ['prog.algorithm', 'prog.program'],
    content: [
      h2('Um computador só segue instruções'),
      p(
        'Um computador é rápido e obediente, mas não adivinha nada. Ele faz exatamente o que você mandar, na ordem em que mandar. **Programar** é escrever essas instruções.',
      ),
      p(
        'Antes do código vem o **algoritmo**: a sequência de passos que resolve um problema. Você já segue algoritmos todo dia. Veja um para fazer café:',
      ),
      ol(
        'Ferva a água.',
        'Coloque o pó no filtro.',
        'Despeje a água sobre o pó.',
        'Sirva.',
      ),
      p(
        'Repare em duas coisas: cada passo é **claro** (não dá margem a dúvida) e a **ordem importa** (servir antes de ferver não funciona).',
      ),
      h2('Do algoritmo ao programa'),
      p(
        'Um **programa** é um algoritmo escrito em uma linguagem que o computador entende. Neste curso a linguagem é o **JavaScript**, que roda em todo navegador e também em servidores.',
      ),
      code('javascript', 'console.log("Olá, mundo!");'),
      p(
        'Essa linha é um programa completo: ela manda o computador mostrar um texto. `console.log` é a instrução que exibe algo na tela, e você vai usá-la muito para enxergar o que o seu código está fazendo.',
      ),
      tip(
        'Quando travar em um problema, largue o código e escreva os passos em português. Se você não consegue explicar a solução com palavras, ainda não dá para programá-la.',
      ),
      quiz({
        question: 'O que é um algoritmo?',
        options: [
          'Uma linguagem de programação',
          'Uma sequência de passos claros e ordenados que resolve um problema',
          'Um programa que já está pronto para rodar',
          'A peça do computador que executa os cálculos',
        ],
        correct: 1,
        hint: 'O que uma receita de café e a solução de um problema de matemática têm em comum, antes de alguém abrir o computador?',
        explanation:
          'Algoritmo é a ideia da solução: os passos, na ordem certa. O programa é esse algoritmo escrito em uma linguagem como o JavaScript.',
      }),
      quiz({
        kind: 'order',
        question:
          'Coloque em ordem os passos de um algoritmo para atravessar a rua.',
        options: [
          'Parar na calçada',
          'Olhar para os dois lados',
          'Esperar até não vir nenhum carro',
          'Atravessar',
        ],
        hint: 'Para cada passo, pergunte o que você já precisa ter feito ou verificado para ele ser seguro. Dá para esperar por algo que você ainda não olhou?',
        explanation:
          'A ordem faz parte do algoritmo: os mesmos passos em outra sequência dão outro resultado, e aqui um resultado perigoso.',
      }),
    ],
  }),

  reading({
    title: 'Valores e tipos',
    minutes: 5,
    teaches: ['js.basic-types'],
    requires: ['prog.program'],
    content: [
      h2('Todo dado tem um tipo'),
      p(
        'Programas trabalham com **valores**: o preço de um produto, o nome de uma pessoa, se o usuário está logado ou não. Cada valor tem um **tipo**, e o tipo define o que dá para fazer com ele.',
      ),
      table(
        ['Tipo', 'Para que serve', 'Exemplos'],
        [
          '`number`',
          'Números, inteiros ou com casas decimais',
          '`42`, `3.14`, `-7`',
        ],
        ['`string`', 'Texto, sempre entre aspas', '`"Ana"`, `"Olá!"`'],
        ['`boolean`', 'Verdadeiro ou falso', '`true`, `false`'],
      ),
      p(
        'No JavaScript o separador decimal é o **ponto**: escreva `3.14`, não `3,14`.',
      ),
      h2('Aspas mudam tudo'),
      p(
        '`7` é um número. `"7"` é um texto que por acaso contém o caractere 7. Parecem iguais, mas se comportam de jeitos diferentes:',
      ),
      code(
        'javascript',
        'console.log(7 + 7);     // 14   (soma de números)\nconsole.log("7" + "7"); // "77" (junção de textos)',
      ),
      p(
        'O texto depois de `//` é um **comentário**: o computador ignora, serve para quem lê o código.',
      ),
      info(
        'Na dúvida sobre o tipo de um valor, pergunte ao JavaScript: `typeof 42` responde `"number"` e `typeof "42"` responde `"string"`.',
      ),
      quiz({
        kind: 'match',
        question: 'Ligue cada valor ao seu tipo.',
        pairs: [
          ['"Recife"', 'string'],
          ['19.9', 'number'],
          ['false', 'boolean'],
        ],
        hint: 'Observe como cada valor está escrito: tem aspas, algarismos ou só uma palavra solta? As aspas pesam mais do que o conteúdo.',
        explanation:
          'Aspas indicam texto (string), números se escrevem sem aspas e com ponto decimal, e true/false são os dois únicos valores booleanos.',
      }),
      quiz({
        question: 'Qual é o resultado de `"10" + "5"`?',
        options: ['15', '"105"', '105 como número', 'Um erro'],
        correct: 1,
        hint: 'Repare nas aspas em volta de cada valor. O que o + faz quando recebe textos?',
        explanation:
          'Os dois valores estão entre aspas, então são strings. Com strings, o `+` junta os textos em vez de somar: "10" seguido de "5" vira "105".',
      }),
    ],
  }),

  reading({
    title: 'Variáveis: let e const',
    minutes: 6,
    teaches: ['js.variables'],
    requires: ['js.basic-types'],
    content: [
      h2('Dando nome aos valores'),
      p(
        'Uma **variável** é um nome que guarda um valor para você usar depois. Pense em uma etiqueta colada em uma caixa: o nome é a etiqueta, o valor é o que está dentro.',
      ),
      code(
        'javascript',
        'const nome = "Bia";\nlet pontos = 10;\n\nconsole.log(nome);   // Bia\nconsole.log(pontos); // 10',
      ),
      p(
        'O sinal `=` aqui não quer dizer "é igual a". Ele quer dizer **"guarde"**: guarde `"Bia"` em `nome`. Isso se chama **atribuição**.',
      ),
      h2('const ou let?'),
      ul(
        '`const` cria uma variável que **não pode** receber outro valor depois.',
        '`let` cria uma variável que **pode** ser alterada.',
      ),
      code(
        'javascript',
        'let pontos = 10;\npontos = 15;        // ok: let permite trocar\npontos = pontos + 5; // usa o valor atual (15) e guarda 20\n\nconst nome = "Bia";\nnome = "Caio";      // erro: const não permite trocar',
      ),
      tip(
        'Comece sempre com `const`. Troque para `let` só quando perceber que o valor precisa mudar. Assim o próprio código avisa o que muda e o que não muda.',
      ),
      h2('Bons nomes'),
      p(
        'Nomes não podem ter espaços nem começar com número. A convenção do JavaScript é o **camelCase**: primeira palavra minúscula e as seguintes com inicial maiúscula, como `precoTotal` ou `nomeDoUsuario`. Prefira nomes que explicam o conteúdo: `idade` diz muito mais do que `x`.',
      ),
      code(
        'javascript',
        'let total = 8;\ntotal = total + 2;\ntotal = total + 2;',
      ),
      quiz({
        question: 'Depois de executar o código acima, quanto vale `total`?',
        options: ['8', '10', '12', 'O código dá erro'],
        correct: 2,
        hint: 'Siga uma linha por vez: cada uma parte do valor que a anterior guardou. E total foi criada com let ou com const?',
        explanation:
          'Cada linha usa o valor atual de `total` e guarda o resultado de volta: 8 vira 10, e 10 vira 12. Funciona porque `total` foi criada com `let`.',
      }),
      quiz({
        question:
          'Qual declaração é a mais adequada para o CPF de um usuário, que não muda durante o programa?',
        options: [
          'const cpf = "123.456.789-00";',
          'let cpf = "123.456.789-00";',
          'const 1cpf = "123.456.789-00";',
          'let c = "123.456.789-00";',
        ],
        correct: 0,
        hint: 'Duas coisas decidem: o valor vai ser trocado em algum momento? E o nome respeita as regras e diz o que guarda?',
        explanation:
          'O valor não muda, então `const` é a escolha certa. `1cpf` é inválido porque nomes não começam com número, e `c` não explica o que guarda.',
      }),
    ],
  }),

  reading({
    title: 'Operadores e expressões',
    minutes: 5,
    teaches: ['js.arithmetic-operators'],
    requires: ['js.variables'],
    content: [
      h2('Fazendo contas'),
      p(
        'Uma **expressão** é qualquer trecho de código que resulta em um valor. `2 + 3` é uma expressão que resulta em `5`. Os operadores aritméticos montam essas expressões:',
      ),
      table(
        ['Operador', 'O que faz', 'Exemplo', 'Resultado'],
        ['`+`', 'Soma', '`7 + 2`', '`9`'],
        ['`-`', 'Subtração', '`7 - 2`', '`5`'],
        ['`*`', 'Multiplicação', '`7 * 2`', '`14`'],
        ['`/`', 'Divisão', '`7 / 2`', '`3.5`'],
        ['`%`', 'Resto da divisão', '`7 % 2`', '`1`'],
      ),
      h2('O resto da divisão'),
      p(
        'O `%` é o menos conhecido e um dos mais úteis. `7 % 2` vale `1` porque 7 dividido por 2 dá 3 e **sobra 1**. Ele responde perguntas como "esse número é par?" (o resto da divisão por 2 é zero) ou "quantos minutos sobram depois de formar horas inteiras?".',
      ),
      h2('Ordem das operações'),
      p(
        'Vale a regra da matemática: multiplicação e divisão antes de soma e subtração. Use parênteses para mudar a ordem ou só para deixar a intenção clara.',
      ),
      code(
        'javascript',
        'const preco = 50;\nconst quantidade = 3;\nconst frete = 20;\n\nconst total = preco * quantidade + frete;     // 170\nconst errado = preco * (quantidade + frete);  // 1150',
      ),
      warn(
        'Cuidado ao misturar número e texto: `"5" + 2` resulta em `"52"`, porque com uma string o `+` junta em vez de somar.',
      ),
      quiz({
        question: 'Quanto vale `17 % 5`?',
        options: ['3.4', '3', '2', '12'],
        correct: 2,
        hint: 'Divida 17 em grupos inteiros de 5. O operador % não se interessa por quantos grupos deu.',
        explanation:
          '17 dividido por 5 dá 3 e sobram 2 (3 × 5 = 15, e 17 − 15 = 2). O `%` devolve essa sobra.',
      }),
      quiz({
        question: 'Quanto vale `2 + 3 * 4`?',
        options: ['14', '20', '24', '9'],
        correct: 0,
        hint: 'Não há parênteses aqui, então a conta não segue simplesmente da esquerda para a direita. Qual operador é resolvido primeiro?',
        explanation:
          'A multiplicação vem primeiro: 3 × 4 = 12, depois 2 + 12 = 14. Para somar antes, seria preciso escrever `(2 + 3) * 4`.',
      }),
    ],
  }),

  reading({
    title: 'Funções: uma receita com nome',
    minutes: 7,
    teaches: ['js.functions'],
    requires: ['js.arithmetic-operators', 'prog.algorithm'],
    content: [
      h2('Escreva uma vez, use sempre'),
      p(
        'Uma **função** é um algoritmo com nome. Você escreve os passos uma vez e depois **chama** a função sempre que precisar, em vez de repetir o código.',
      ),
      code(
        'javascript',
        'function calcularDesconto(preco, percentual) {\n  const desconto = preco * percentual / 100;\n  return preco - desconto;\n}',
      ),
      p('As partes de uma função:'),
      ul(
        '**Nome** (`calcularDesconto`): como você vai chamá-la. Um verbo ajuda a dizer o que ela faz.',
        '**Parâmetros** (`preco`, `percentual`): os dados de que ela precisa para trabalhar. São variáveis que só existem dentro da função.',
        '**Corpo**: o código entre `{` e `}`.',
        '`return`: o resultado que a função devolve. Ao chegar no `return`, a função termina.',
      ),
      h2('Chamando a função'),
      p(
        'Declarar uma função não a executa. Ela só roda quando é chamada, com os valores entre parênteses. Esses valores são os **argumentos**, e cada um entra no parâmetro da mesma posição.',
      ),
      code(
        'javascript',
        'const precoFinal = calcularDesconto(200, 10);\nconsole.log(precoFinal); // 180\n\nconsole.log(calcularDesconto(80, 50)); // 40',
      ),
      warn(
        '`return` e `console.log` não são a mesma coisa. `console.log` só **mostra** um valor na tela. `return` **entrega** o valor para quem chamou a função, que pode guardá-lo ou usá-lo em outra conta. Uma função sem `return` devolve `undefined`.',
      ),
      info(
        'Nos exercícios deste curso você sempre completa uma função. "Executar" roda os testes visíveis; "Enviar" roda também testes ocultos, com casos que você não vê.',
      ),
      code(
        'javascript',
        'function triplo(n) {\n  return n * 3;\n}\nconsole.log(triplo(4) + 1);',
      ),
      quiz({
        question: 'O que o código acima mostra?',
        options: ['12', '13', '15', 'undefined'],
        correct: 1,
        hint: 'Resolva de dentro para fora: o que triplo(4) devolve, e o que acontece com esse valor antes de aparecer na tela?',
        explanation:
          '`triplo(4)` devolve 12. Como a função usa `return`, esse valor pode entrar em outra conta: 12 + 1 = 13.',
      }),
      quiz({
        kind: 'match',
        question:
          'Em `function somar(a, b) { return a + b; }` seguido de `somar(2, 5)`, ligue cada trecho ao seu nome.',
        pairs: [
          ['somar', 'Nome da função'],
          ['a, b', 'Parâmetros'],
          ['2, 5', 'Argumentos'],
          ['a + b', 'Valor devolvido'],
        ],
        hint: 'Repare onde cada trecho aparece: na declaração ou na chamada. Os nomes que esperam os dados e os dados em si são chamados de formas diferentes.',
        explanation:
          'Parâmetros são os nomes na declaração; argumentos são os valores reais passados na chamada. O `return` entrega o resultado da expressão `a + b`.',
      }),
    ],
  }),

  exercise({
    title: 'Sua primeira função: o dobro',
    minutes: 5,
    practices: ['js.functions', 'js.arithmetic-operators'],
    content: [
      p(
        'Complete a função `doubleOf` para que ela **devolva** o dobro do número recebido.',
      ),
      code('javascript', 'doubleOf(4);   // 8\ndoubleOf(-3);  // -6'),
      tip('Lembre: devolver é com `return`, não com `console.log`.'),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'doubleOf',
      starterCode: `function doubleOf(number) {
  // devolva o dobro de number
}
`,
      solutionCode: `function doubleOf(number) {
  return number * 2;
}
`,
      wrongCode: `function doubleOf(number) {
  return number + 2;
}
`,
      visibleTests: [
        test('dobro de 4 é 8', [4], 8),
        test('dobro de 10 é 20', [10], 20),
      ],
      hiddenTests: [
        test('dobro de zero', [0], 0),
        test('número negativo', [-3], -6),
        test('número decimal', [2.5], 5),
      ],
    },
  }),

  exercise({
    title: 'Dividindo a conta',
    minutes: 6,
    practices: ['js.functions', 'js.arithmetic-operators', 'js.variables'],
    content: [
      p(
        'Um grupo pediu comida por aplicativo. Complete `costPerPerson` para devolver quanto cada um paga: o valor do pedido **mais a taxa de entrega**, dividido igualmente entre as pessoas.',
      ),
      code(
        'javascript',
        'costPerPerson(90, 10, 4);  // 25  (100 dividido por 4)\ncostPerPerson(120, 0, 3);  // 40',
      ),
      tip(
        'Resolva em duas etapas e guarde o resultado da primeira em uma variável: primeiro o total com a entrega, depois a divisão. Se fizer tudo em uma linha, lembre que a divisão acontece antes da soma.',
      ),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'costPerPerson',
      starterCode: `function costPerPerson(order, delivery, people) {
  // 1. some o pedido e a entrega
  // 2. divida o total pelo número de pessoas
}
`,
      solutionCode: `function costPerPerson(order, delivery, people) {
  const total = order + delivery;
  return total / people;
}
`,
      wrongCode: `function costPerPerson(order, delivery, people) {
  return order + delivery / people;
}
`,
      visibleTests: [
        test('pedido de 90 com entrega de 10 para 4', [90, 10, 4], 25),
        test('entrega grátis', [120, 0, 3], 40),
      ],
      hiddenTests: [
        test('uma pessoa paga tudo', [70, 8, 1], 78),
        test('resultado com centavos', [45, 6, 2], 25.5),
        test('grupo grande', [300, 20, 8], 40),
      ],
    },
  }),

  quizLesson({
    title: 'Revisão: primeiros passos',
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
        'Cinco perguntas sobre o módulo. Leia o código com calma e acompanhe o valor de cada variável, linha por linha.',
      ),
      quiz({
        question: 'Qual destes valores é uma string?',
        options: ['true', '3.5', '"3.5"', 'total'],
        correct: 2,
        hint: 'Uma palavra solta pode ser nome de variável ou um valor especial. O que precisa estar em volta de um valor para o JavaScript tratá-lo como texto?',
        explanation:
          'Só `"3.5"` está entre aspas. `true` é boolean, `3.5` é number e `total` (sem aspas) é o nome de uma variável.',
      }),
      code('javascript', 'let x = 5;\nx = x * 2;\nx = x - 3;'),
      quiz({
        question: 'No código acima, quanto vale `x` no final?',
        options: ['7', '10', '2', '5'],
        correct: 0,
        hint: 'Cada linha troca o valor de x. Anote quanto ele vale depois da multiplicação e comece a subtração a partir daí.',
        explanation: '5 × 2 = 10, e depois 10 − 3 = 7.',
      }),
      quiz({
        kind: 'multiple',
        question: 'Quais afirmações sobre `const` e `let` são verdadeiras?',
        options: [
          'Uma variável `const` não pode receber outro valor',
          'Uma variável `let` pode receber outro valor',
          '`let` só guarda números',
          'É boa prática começar por `const`',
        ],
        correct: [0, 1, 3],
        hint: 'Teste cada afirmação: o que acontece ao usar = de novo na variável, a palavra limita o tipo do valor, e o que o código comunica a quem lê?',
        explanation:
          '`const` trava a atribuição e `let` permite trocar. As duas guardam qualquer tipo de valor. Começar por `const` deixa claro o que muda no código.',
      }),
      quiz({
        question:
          'Um relógio marca 135 minutos. Qual expressão calcula os minutos que sobram depois de formar horas inteiras?',
        options: ['135 / 60', '135 - 60', '135 * 60', '135 % 60'],
        correct: 3,
        hint: 'Faça a conta de cada expressão. O resultado precisa ser menor que uma hora, e precisa estar em minutos, não em horas.',
        explanation:
          '`%` devolve o resto da divisão: 135 minutos são 2 horas (120 minutos) e sobram 15. `135 % 60` vale 15.',
      }),
      code(
        'javascript',
        'function area(largura, altura) {\n  return largura * altura;\n}\nconsole.log(area(3, 4));',
      ),
      quiz({
        question: 'O que o código acima mostra?',
        options: ['7', '34', '12', 'undefined'],
        correct: 2,
        hint: 'Os argumentos entram pela posição. Que operação a função faz com eles, e ela devolve o resultado?',
        explanation:
          'Os argumentos entram na ordem: `largura` recebe 3 e `altura` recebe 4. A função devolve 3 × 4 = 12.',
      }),
    ],
  }),
);

// ─── Módulo 2 — Tomando decisões ───────────────────────────────────────────

const tomandoDecisoes = module(
  'Tomando decisões',
  'Comparações, if/else, operadores lógicos e textos: o código passa a escolher o que fazer em cada situação.',

  reading({
    title: 'Comparações e booleanos',
    minutes: 5,
    teaches: ['js.comparison'],
    requires: ['js.basic-types'],
    content: [
      h2('Perguntas de sim ou não'),
      p(
        'Você tem R$ 50 na conta e quer fazer um pix de R$ 80. Dá? O aplicativo do banco responde isso com uma **comparação**:',
      ),
      code(
        'javascript',
        `const saldo = 50;
const valorDoPix = 80;

console.log(saldo >= valorDoPix); // false`,
      ),
      p(
        'Toda comparação é uma pergunta de sim ou não, e a resposta é sempre um **boolean**: `true` (sim) ou `false` (não). Você pode mostrar esse resultado, guardar em uma variável ou devolver em uma função.',
      ),
      table(
        ['Operador', 'Pergunta', 'Exemplo', 'Resultado'],
        ['`===`', 'É igual a?', '`5 === 5`', '`true`'],
        ['`!==`', 'É diferente de?', '`5 !== 5`', '`false`'],
        ['`>`', 'É maior que?', '`7 > 7`', '`false`'],
        ['`<`', 'É menor que?', '`3 < 7`', '`true`'],
        ['`>=`', 'É maior ou igual a?', '`7 >= 7`', '`true`'],
        ['`<=`', 'É menor ou igual a?', '`8 <= 7`', '`false`'],
      ),
      p(
        'Repare na diferença entre `>` e `>=`: quem tirou exatamente 7 **não** tem nota maior que 7, mas tem nota maior ou igual a 7. Essa fronteira é a origem de muitos erros.',
      ),
      h2('Três sinais de igual'),
      p(
        'Um `=` sozinho você já conhece: é atribuição, "guarde". Para **perguntar** se dois valores são iguais, use `===`.',
      ),
      p(
        'Existe também o `==`, com dois sinais, mas ele tenta converter os tipos antes de comparar e dá respostas estranhas:',
      ),
      code(
        'javascript',
        `console.log(7 == "7");  // true  (converteu o texto em número)
console.log(7 === "7"); // false (number e string são tipos diferentes)`,
      ),
      tip(
        'Use sempre `===` e `!==`. Eles só respondem `true` quando o valor **e o tipo** são iguais, sem surpresas.',
      ),
      p(
        'Textos também podem ser comparados: `"sim" === "sim"` é `true`, mas `"Sim" === "sim"` é `false`, porque maiúsculas e minúsculas são caracteres diferentes.',
      ),
      code('javascript', `const idade = 18;\nconst podeDirigir = idade >= 18;`),
      quiz({
        question: 'No código acima, quanto vale `podeDirigir`?',
        options: ['18', '"true"', 'false', 'true'],
        correct: 3,
        hint: 'A comparação usa >=, e não >. O que ela responde quando os dois lados são iguais, e de que tipo é essa resposta?',
        explanation:
          'A comparação `18 >= 18` pergunta "é maior ou igual?". Como é igual, a resposta é o boolean `true` (sem aspas: não é um texto), e é esse valor que fica guardado na variável.',
      }),
      quiz({
        kind: 'multiple',
        question: 'Quais comparações resultam em `true`?',
        options: ['`10 !== 5`', '`"10" === 10`', '`4 <= 4`', '`3 > 3`'],
        correct: [0, 2],
        hint: 'Em cada uma, veja se os tipos são iguais. Depois, quando os dois lados são o mesmo número, pergunte se o operador aceita a igualdade.',
        explanation:
          '10 é diferente de 5, e 4 é menor ou igual a 4. Já `"10" === 10` compara um texto com um número (tipos diferentes dão `false`) e 3 não é maior que ele mesmo.',
      }),
    ],
  }),

  reading({
    title: 'if, else if e else',
    minutes: 6,
    teaches: ['js.conditionals'],
    requires: ['js.comparison', 'js.functions'],
    content: [
      h2('Caminhos diferentes'),
      p(
        'Até aqui seus programas executavam sempre as mesmas linhas. Com o `if` ("se"), um trecho só roda quando uma condição é verdadeira:',
      ),
      code(
        'javascript',
        `function situacaoDoBoleto(diasDeAtraso) {
  if (diasDeAtraso > 0) {
    return "Boleto vencido";
  } else {
    return "Boleto em dia";
  }
}

console.log(situacaoDoBoleto(3)); // Boleto vencido
console.log(situacaoDoBoleto(0)); // Boleto em dia`,
      ),
      p(
        'Leia assim: **se** os dias de atraso forem mais que zero, devolva "Boleto vencido"; **senão**, devolva "Boleto em dia".',
      ),
      p(
        'A condição fica entre parênteses e precisa resultar em `true` ou `false`. O bloco entre chaves depois do `if` roda quando ela é `true`; o bloco do `else` roda quando é `false`. O `else` é opcional: sem ele, quando a condição é falsa o programa simplesmente segue para a próxima linha.',
      ),
      h2('Mais de dois caminhos'),
      p('Para testar várias condições em sequência, use `else if`:'),
      code(
        'javascript',
        `function calcularFrete(valorDaCompra) {
  if (valorDaCompra >= 200) {
    return 0;
  } else if (valorDaCompra >= 100) {
    return 10;
  } else {
    return 25;
  }
}

console.log(calcularFrete(250)); // 0
console.log(calcularFrete(120)); // 10
console.log(calcularFrete(40));  // 25`,
      ),
      p(
        'O JavaScript testa as condições **de cima para baixo** e entra só no **primeiro** bloco cuja condição for verdadeira. Os outros são ignorados. Por isso a compra de R$ 250 tem frete 0: ela também passa de 100, mas o primeiro teste já resolveu.',
      ),
      warn(
        'A ordem importa. Se o teste `valorDaCompra >= 100` viesse primeiro, a compra de R$ 250 entraria nele e pagaria 10 de frete. Comece pela condição mais exigente.',
      ),
      tip(
        'Na condição, compare com `===`. Escrever `if (x = 5)` não pergunta nada: guarda 5 em `x`.',
      ),
      code(
        'javascript',
        `function tamanho(peso) {
  if (peso > 10) {
    return "grande";
  } else if (peso > 5) {
    return "médio";
  } else {
    return "pequeno";
  }
}

console.log(tamanho(5));`,
      ),
      quiz({
        question: 'O que o código acima mostra?',
        options: ['grande', 'médio', 'pequeno', 'undefined'],
        correct: 2,
        hint: 'Coloque 5 no lugar de peso em cada teste, de cima para baixo. O > aceita um número igual ao limite?',
        explanation:
          '`5 > 10` é falso e `5 > 5` também (5 não é maior que ele mesmo). Como nenhuma condição foi verdadeira, roda o bloco do `else`.',
      }),
      code(
        'javascript',
        `function faixa(idade) {
  if (idade >= 0) {
    return "criança";
  } else if (idade >= 12) {
    return "adolescente";
  } else if (idade >= 18) {
    return "adulto";
  }
}`,
      ),
      quiz({
        question:
          'A função acima deveria classificar a idade, mas `faixa(30)` devolve "criança". Por quê?',
        options: [
          'Falta um `else` no final',
          'A primeira condição já é verdadeira para 30, e só o primeiro bloco verdadeiro é executado',
          '`>=` não funciona com números maiores que 18',
          'Uma função não pode ter mais de um `return`',
        ],
        correct: 1,
        hint: 'Siga o código com idade valendo 30, começando de cima. Quais testes o JavaScript chega de fato a avaliar?',
        explanation:
          '30 é maior ou igual a 0, então o primeiro teste já passa e os outros nem são avaliados. O conserto é inverter a ordem: testar primeiro `>= 18`, depois `>= 12`, e deixar "criança" por último.',
      }),
    ],
  }),

  exercise({
    title: 'Par ou ímpar',
    minutes: 5,
    practices: ['js.conditionals', 'js.arithmetic-operators'],
    content: [
      p(
        'Complete `isEven` para devolver `true` quando o número for par e `false` quando for ímpar.',
      ),
      code('javascript', `isEven(4);  // true\nisEven(7);  // false`),
      tip(
        'Um número é par quando o resto da divisão dele por 2 é zero. Você pode usar `if` e `else`, ou lembrar que uma comparação já resulta em `true` ou `false` e devolvê-la direto.',
      ),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'isEven',
      starterCode: `function isEven(number) {
  // devolva true se number for par, false se for ímpar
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
      visibleTests: [test('4 é par', [4], true), test('7 é ímpar', [7], false)],
      hiddenTests: [
        test('zero é par', [0], true),
        test('1 é ímpar', [1], false),
        test('par negativo', [-2], true),
        test('ímpar negativo', [-3], false),
        test('número grande', [1000], true),
      ],
    },
  }),

  exercise({
    title: 'Classificando a nota',
    minutes: 6,
    practices: ['js.conditionals', 'js.comparison'],
    content: [
      p(
        'Complete `gradeStatus` para devolver a situação de um aluno a partir da nota final (de 0 a 10):',
      ),
      ul(
        '`"Pass"` (aprovado) para nota 7 ou mais',
        '`"Retake"` (recuperação) para nota de 5 até menos de 7',
        '`"Fail"` (reprovado) para nota abaixo de 5',
      ),
      code(
        'javascript',
        `gradeStatus(8);  // "Pass"
gradeStatus(6);  // "Retake"
gradeStatus(3);  // "Fail"`,
      ),
      tip(
        'Atenção às fronteiras: quem tirou exatamente 7 está aprovado, e quem tirou exatamente 5 vai para a recuperação.',
      ),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'gradeStatus',
      starterCode: `function gradeStatus(score) {
  // devolva "Pass", "Retake" ou "Fail"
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
        test('nota 8 é aprovado', [8], 'Pass'),
        test('nota 6 é recuperação', [6], 'Retake'),
        test('nota 3 é reprovado', [3], 'Fail'),
      ],
      hiddenTests: [
        test('exatamente 7 é aprovado', [7], 'Pass'),
        test('exatamente 5 é recuperação', [5], 'Retake'),
        test('nota zero', [0], 'Fail'),
        test('nota máxima', [10], 'Pass'),
        test('6.9 ainda é recuperação', [6.9], 'Retake'),
        test('4.9 ainda é reprovado', [4.9], 'Fail'),
      ],
    },
  }),

  reading({
    title: 'Operadores lógicos: &&, || e !',
    minutes: 6,
    teaches: ['js.logical-operators'],
    requires: ['js.conditionals'],
    content: [
      h2('Juntando condições'),
      p(
        'Para a catraca do ônibus liberar, não basta ter o cartão: é preciso ter o cartão **e** ter saldo. Uma comparação só não resolve. Os **operadores lógicos** combinam booleanos:',
      ),
      code(
        'javascript',
        `const temCartao = true;
const saldo = 3;
const tarifa = 5;

console.log(temCartao && saldo >= tarifa); // false`,
      ),
      table(
        ['Operador', 'Nome', 'O resultado é `true` quando'],
        ['`&&`', 'E', 'os dois lados são `true`'],
        ['`||`', 'OU', 'pelo menos um dos lados é `true`'],
        ['`!`', 'NÃO', 'o valor era `false` (ele inverte)'],
      ),
      p(
        'No exemplo, `temCartao` é `true`, mas `saldo >= tarifa` é `false`. Com `&&`, basta um lado falso para o resultado ser `false`.',
      ),
      h2('OU e NÃO'),
      code(
        'javascript',
        `const idade = 67;
const estudante = false;
const pagaMeia = estudante || idade >= 60;
console.log(pagaMeia); // true

const lojaAberta = false;
console.log(!lojaAberta); // true`,
      ),
      p(
        'Com `||`, basta um lado verdadeiro: a pessoa não é estudante, mas tem 60 anos ou mais. Já o `!` vem na frente de um valor e o inverte: `!lojaAberta` se lê "a loja **não** está aberta".',
      ),
      h2('Dentro do if'),
      p(
        'É nas condições do `if` que esses operadores mais aparecem. Para saber se um valor está dentro de uma faixa, por exemplo, são duas comparações ligadas por `&&`:',
      ),
      code(
        'javascript',
        `function emHorarioDePico(hora) {
  if (hora >= 17 && hora < 20) {
    return true;
  }
  return false;
}

console.log(emHorarioDePico(18)); // true
console.log(emHorarioDePico(20)); // false`,
      ),
      warn(
        'Na matemática se escreve `17 <= hora < 20`. No JavaScript isso não funciona como você espera: escreva as duas comparações, `hora >= 17 && hora < 20`.',
      ),
      tip(
        'Ao misturar `&&` e `||` na mesma condição, use parênteses para deixar claro o que vai junto: `a || (b && c)`. Sem parênteses, o `&&` é resolvido antes do `||`.',
      ),
      quiz({
        question:
          'Um aplicativo libera o frete grátis quando a compra passa de R$ 100 ou quando o cliente é assinante. Qual condição representa essa regra?',
        options: [
          '`valor > 100 || assinante`',
          '`valor > 100 && assinante`',
          '`!(valor > 100) || assinante`',
          '`valor > 100 || !assinante`',
        ],
        correct: 0,
        hint: 'Teste cada condição com dois clientes: um assinante que gasta R$ 20 e um não assinante que gasta R$ 150. O que a regra diz sobre cada um?',
        explanation:
          'A regra diz "ou": basta uma das duas coisas ser verdadeira, e é isso que o `||` faz. Com `&&` o cliente precisaria cumprir as duas ao mesmo tempo, e as opções com `!` invertem uma das condições.',
      }),
      code(
        'javascript',
        `const chovendo = true;
const temGuardaChuva = false;
const vaiSeMolhar = chovendo && !temGuardaChuva;`,
      ),
      quiz({
        question: 'No código acima, quanto vale `vaiSeMolhar`?',
        options: ['false', 'undefined', 'true', '"chovendo"'],
        correct: 2,
        hint: 'Resolva primeiro o !: em que !temGuardaChuva se transforma? Depois junte com chovendo, lembrando o que o && exige.',
        explanation:
          '`!temGuardaChuva` inverte `false` e vira `true`. Sobra `true && true`, que é `true`: está chovendo e não há guarda-chuva.',
      }),
    ],
  }),

  exercise({
    title: 'Pode ver o filme?',
    minutes: 6,
    practices: ['js.logical-operators', 'js.comparison'],
    content: [
      p(
        'Um filme tem classificação indicativa de 16 anos. O cinema segue esta regra:',
      ),
      ul(
        'quem tem **16 anos ou mais** entra;',
        'quem tem **de 12 a 15 anos** só entra acompanhado de um responsável;',
        'quem tem **menos de 12** não entra, nem acompanhado.',
      ),
      p(
        'Complete `canWatch`. Ela recebe a idade e um boolean que diz se a pessoa está com um responsável, e devolve `true` ou `false`.',
      ),
      code(
        'javascript',
        `canWatch(18, false); // true
canWatch(14, true);  // true
canWatch(14, false); // false`,
      ),
      tip(
        '`withGuardian` já é `true` ou `false`: dá para usá-lo direto em uma condição, sem comparar com nada.',
      ),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'canWatch',
      starterCode: `function canWatch(age, withGuardian) {
  // devolva true se a pessoa pode entrar na sessão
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
        test('adulto sozinho entra', [18, false], true),
        test('14 anos com responsável entra', [14, true], true),
        test('14 anos sozinho não entra', [14, false], false),
      ],
      hiddenTests: [
        test('exatamente 16 anos, sozinho, entra', [16, false], true),
        test('exatamente 12 anos com responsável entra', [12, true], true),
        test('12 anos sozinho não entra', [12, false], false),
        test('10 anos não entra nem com responsável', [10, true], false),
        test('15 anos com responsável entra', [15, true], true),
        test('11 anos sozinho não entra', [11, false], false),
        test('adulto acompanhado também entra', [40, true], true),
      ],
    },
  }),

  reading({
    title: 'Trabalhando com textos',
    minutes: 6,
    teaches: ['js.strings'],
    requires: ['js.variables'],
    content: [
      h2('Montando frases'),
      p(
        'Quase todo programa monta mensagens: "Olá, Ana!", "Seu pedido saiu para entrega". Você já viu que o `+` junta textos. Isso se chama **concatenação**:',
      ),
      code(
        'javascript',
        `const nome = "Ana";
const pontos = 120;

console.log("Olá, " + nome + "! Você tem " + pontos + " pontos.");`,
      ),
      p(
        'Funciona, mas com muitos pedaços fica difícil de ler e fácil de esquecer um espaço. O **template literal** resolve: escreva o texto entre crases (o acento grave), no lugar das aspas, e coloque cada valor dentro de `${ }`:',
      ),
      code(
        'javascript',
        `console.log(\`Olá, \${nome}! Você tem \${pontos} pontos.\`);
// Olá, Ana! Você tem 120 pontos.`,
      ),
      p(
        'Dentro de `${ }` cabe qualquer expressão: uma variável, uma conta, uma chamada de função.',
      ),
      h2('Perguntando coisas ao texto'),
      p(
        'Toda string vem com ferramentas prontas. Você as usa escrevendo um ponto depois do texto:',
      ),
      code(
        'javascript',
        `const cidade = "Salvador";

console.log(cidade.length);            // 8
console.log(cidade.toUpperCase());     // SALVADOR
console.log(cidade.toLowerCase());     // salvador
console.log(cidade.includes("vador")); // true
console.log(cidade.includes("s"));     // false`,
      ),
      ul(
        '`length` é a quantidade de caracteres. Espaços também contam.',
        '`toUpperCase()` e `toLowerCase()` devolvem **uma nova string**, toda em maiúsculas ou em minúsculas. A original não muda.',
        '`includes(trecho)` responde `true` ou `false`: o texto contém esse trecho? Ele diferencia maiúsculas de minúsculas, por isso não achou `"s"` em `"Salvador"`.',
      ),
      h2('Um caractere por vez'),
      p(
        'Cada caractere tem uma posição, chamada **índice**, e a contagem **começa do zero**. Use colchetes para pegar um deles:',
      ),
      code(
        'javascript',
        `console.log(cidade[0]); // S
console.log(cidade[1]); // a
console.log(cidade[7]); // r (o último: length - 1)`,
      ),
      info(
        'Para transformar um número em texto, use `String(42)`, que devolve `"42"`.',
      ),
      code(
        'javascript',
        `const produto = "Café";
const preco = 18;

console.log(\`\${produto}: R$ \${preco * 2}\`);`,
      ),
      quiz({
        question: 'O que o código acima mostra?',
        options: [
          'Café: R$ 36',
          'Café: R$ 18 * 2',
          'produto: R$ preco * 2',
          'Café: R$ 182',
        ],
        correct: 0,
        hint: 'Veja o que está dentro de cada ${ } e o que está fora. O que o JavaScript faz com uma expressão antes de colocá-la no texto?',
        explanation:
          'Cada `${ }` é trocado pelo resultado da expressão que está dentro: `produto` vira "Café" e a conta `preco * 2` é feita antes de entrar no texto, dando 36.',
      }),
      quiz({
        kind: 'multiple',
        question: 'Para a palavra `"pix"`, quais afirmações são verdadeiras?',
        options: [
          '`"pix".length` vale 3',
          '`"pix"[1]` vale "p"',
          '`"pix".includes("ix")` vale `true`',
          '`"pix".toUpperCase()` vale "Pix"',
        ],
        correct: [0, 2],
        hint: 'Numere as letras do jeito que o JavaScript faz, e pergunte se cada método age sobre uma letra ou sobre a palavra inteira.',
        explanation:
          'São 3 caracteres e o trecho "ix" está dentro da palavra. O índice começa em zero, então `[1]` é "i" (o "p" está em `[0]`), e `toUpperCase()` passa todas as letras para maiúsculas: "PIX".',
      }),
    ],
  }),

  exercise({
    title: 'Bom dia, boa tarde, boa noite',
    minutes: 7,
    practices: ['js.strings', 'js.conditionals', 'js.logical-operators'],
    content: [
      p(
        'Complete `greeting` para cumprimentar uma pessoa de acordo com a hora do dia. A hora é um número inteiro de 0 a 23.',
      ),
      ul(
        'das 5 às 11: `"Good morning"`',
        'das 12 às 17: `"Good afternoon"`',
        'nas outras horas (das 18 às 23 e da 0 às 4): `"Good evening"`',
      ),
      p(
        'O texto devolvido tem o cumprimento, uma vírgula, um espaço, o nome e um ponto de exclamação.',
      ),
      code(
        'javascript',
        `greeting("Ana", 9);   // "Good morning, Ana!"
greeting("Cal", 20);  // "Good evening, Cal!"`,
      ),
      tip(
        'Faça em duas etapas: primeiro descubra o cumprimento e guarde em uma variável; depois monte o texto final uma vez só, com um template literal.',
      ),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'greeting',
      starterCode: `function greeting(name, hour) {
  // 1. descubra o cumprimento certo para a hora
  // 2. devolva o texto no formato "Good morning, Ana!"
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
        test('9 horas é bom dia', ['Ana', 9], 'Good morning, Ana!'),
        test('15 horas é boa tarde', ['Bea', 15], 'Good afternoon, Bea!'),
        test('20 horas é boa noite', ['Cal', 20], 'Good evening, Cal!'),
      ],
      hiddenTests: [
        test('5 horas já é bom dia', ['Dee', 5], 'Good morning, Dee!'),
        test('11 horas ainda é bom dia', ['Edu', 11], 'Good morning, Edu!'),
        test('meio-dia é boa tarde', ['Zoë', 12], 'Good afternoon, Zoë!'),
        test(
          '17 horas ainda é boa tarde',
          ['Gabi', 17],
          'Good afternoon, Gabi!',
        ),
        test('18 horas já é boa noite', ['Hugo', 18], 'Good evening, Hugo!'),
        test('meia-noite é boa noite', ['Iris', 0], 'Good evening, Iris!'),
        test('4 da madrugada é boa noite', ['João', 4], 'Good evening, João!'),
        test('nome composto', ['Mary Ann', 8], 'Good morning, Mary Ann!'),
      ],
    },
  }),
);

// ─── Módulo 3 — Repetindo tarefas ──────────────────────────────────────────

const repetindoTarefas = module(
  'Repetindo tarefas',
  'Laços while e for, o padrão do acumulador e como acompanhar à mão o que o código faz.',

  reading({
    title: 'while: repita enquanto',
    minutes: 6,
    teaches: ['js.while'],
    requires: ['js.conditionals', 'js.variables'],
    content: [
      h2('Fazer de novo, e de novo'),
      p(
        'Você quer comprar um fone de R$ 300 e consegue guardar R$ 80 por mês. Em quantos meses junta o dinheiro? De cabeça, você faria assim: some 80 e veja se chegou; some 80 de novo e veja se chegou. Você **repete** o mesmo passo enquanto falta dinheiro. O `while` ("enquanto") faz exatamente isso:',
      ),
      code(
        'javascript',
        `let guardado = 0;
let meses = 0;

while (guardado < 300) {
  guardado = guardado + 80;
  meses = meses + 1;
}

console.log(meses); // 4`,
      ),
      p(
        'O `while` parece um `if`, com uma diferença: quando o bloco termina, o JavaScript **volta lá em cima** e testa a condição outra vez. Enquanto ela for `true`, o bloco roda de novo. Quando for `false`, o programa segue para a linha depois da chave.',
      ),
      p(
        'Cada passada pelo bloco é uma **iteração**, e a estrutura inteira é um **laço** (ou *loop*). Aqui, `guardado` vale 80, 160, 240 e 320. Na quarta iteração, `320 < 300` é falso e o laço para.',
      ),
      h2('Contando as voltas'),
      p(
        'Outro uso comum é repetir algo um número certo de vezes, com uma variável **contadora**:',
      ),
      code(
        'javascript',
        `let contador = 1;

while (contador <= 3) {
  console.log("Volta " + contador);
  contador = contador + 1;
}
// Volta 1
// Volta 2
// Volta 3`,
      ),
      p(
        'Três peças fazem esse laço funcionar: o contador **começa** com um valor, a **condição** diz até quando continuar e, dentro do bloco, o contador **muda**.',
      ),
      danger(
        'Se nada dentro do bloco mudar a condição, ela nunca vira `false` e o laço roda para sempre. É o **laço infinito**, que trava o programa. Apague a linha `contador = contador + 1` do exemplo e é isso que acontece. Sempre confira: o que, dentro do bloco, faz a condição ficar falsa em algum momento?',
      ),
      info('Se a condição já começa falsa, o bloco não roda nenhuma vez.'),
      code(
        'javascript',
        `let n = 10;
let voltas = 0;

while (n > 0) {
  n = n - 4;
  voltas = voltas + 1;
}`,
      ),
      quiz({
        question: 'No código acima, quanto vale `voltas` no final?',
        options: ['2', '3', '4', 'O laço nunca termina'],
        correct: 1,
        hint: 'Monte uma tabela com n e voltas, testando n > 0 antes de cada iteração. O que a condição diz quando n fica abaixo de zero?',
        explanation:
          '`n` vale 10, depois 6, 2 e -2. Com 6 e com 2 a condição `n > 0` ainda é verdadeira; com -2 ela fica falsa. Foram 3 iterações.',
      }),
      code(
        'javascript',
        `let i = 0;

while (i < 5) {
  console.log(i);
}`,
      ),
      quiz({
        question: 'O que há de errado com o código acima?',
        options: [
          'A condição deveria usar `<=`',
          '`console.log` não pode ficar dentro de um laço',
          '`i` deveria ser criada com `const`',
          '`i` nunca muda, então a condição é sempre verdadeira e o laço não termina',
        ],
        correct: 3,
        hint: 'Faça o teste de mesa das duas primeiras iterações, anotando o valor de i e o resultado da condição em cada uma.',
        explanation:
          'Nada dentro do bloco altera `i`, que fica em 0 para sempre, e `0 < 5` é sempre `true`: um laço infinito. Falta uma linha como `i = i + 1` dentro do bloco.',
      }),
    ],
  }),

  reading({
    title: 'for: repita um número de vezes',
    minutes: 6,
    teaches: ['js.for'],
    requires: ['js.while'],
    content: [
      h2('O contador em uma linha só'),
      p(
        'No laço com contador, as três peças ficam espalhadas: o início antes do `while`, a condição nos parênteses e a mudança no fim do bloco. É fácil esquecer uma. O `for` junta as três na primeira linha:',
      ),
      code(
        'javascript',
        `for (let i = 1; i <= 3; i++) {
  console.log("Volta " + i);
}
// Volta 1
// Volta 2
// Volta 3`,
      ),
      p('Entre os parênteses, separadas por ponto e vírgula, ficam:'),
      ol(
        'O **início** (`let i = 1`): roda uma única vez, antes de tudo.',
        'A **condição** (`i <= 3`): é testada antes de cada iteração. Quando dá `false`, o laço acaba.',
        'O **passo** (`i++`): roda no fim de cada iteração.',
      ),
      p(
        'O nome `i` é um costume para contadores, mas pode ser qualquer um. E `i++` é um atalho:',
      ),
      table(
        ['Atalho', 'É o mesmo que'],
        ['`i++`', '`i = i + 1`'],
        ['`i--`', '`i = i - 1`'],
        ['`total += 5`', '`total = total + 5`'],
        ['`total -= 5`', '`total = total - 5`'],
      ),
      h2('Acumulando um resultado'),
      p(
        'Muitas vezes o laço serve para construir um valor aos poucos. Crie uma variável **antes** do laço e atualize-a a cada iteração. Ela é chamada de **acumulador**:',
      ),
      code(
        'javascript',
        `// Desafio da poupança: R$ 10 na semana 1, R$ 20 na semana 2...
let guardado = 0;

for (let semana = 1; semana <= 4; semana++) {
  guardado += semana * 10;
}

console.log(guardado); // 100`,
      ),
      p(
        'O acumulador precisa nascer fora do laço. Se fosse criado dentro do bloco, voltaria a zero a cada iteração.',
      ),
      h2('Outros passos'),
      p('O contador não precisa andar de um em um, nem para a frente:'),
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
        'Use `for` quando souber quantas vezes repetir. Use `while` quando só souber a condição de parada, como no exemplo de juntar dinheiro.',
      ),
      code(
        'javascript',
        `let soma = 0;

for (let i = 1; i <= 3; i++) {
  soma += i * 2;
}`,
      ),
      quiz({
        question: 'No código acima, quanto vale `soma` no final?',
        options: ['6', '8', '18', '12'],
        correct: 3,
        hint: 'Anote i e soma a cada iteração. O que é somado não é o próprio i, e o <= decide se o limite participa.',
        explanation:
          '`i` vale 1, 2 e 3. A cada iteração o acumulador recebe o dobro de `i`: 2, depois 4, depois 6. No total, 2 + 4 + 6 = 12.',
      }),
      quiz({
        question:
          'Quantas vezes o bloco de `for (let i = 0; i < 5; i++)` é executado?',
        options: ['5', '4', '6', 'Nenhuma'],
        correct: 0,
        hint: 'Liste os valores que i assume, começando pelo que está em let i = 0. Com <, o próprio limite entra?',
        explanation:
          '`i` passa pelos valores 0, 1, 2, 3 e 4: cinco iterações. Quando `i` chega a 5, a condição `i < 5` é falsa e o laço termina. Começar em 0 e usar `<` é o jeito mais comum de repetir N vezes.',
      }),
    ],
  }),

  exercise({
    title: 'Soma de 1 até n',
    minutes: 6,
    practices: ['js.for'],
    content: [
      p(
        'Complete `sumUpTo` para devolver a soma de todos os números inteiros de 1 até `n`.',
      ),
      code(
        'javascript',
        `sumUpTo(4);  // 10  (1 + 2 + 3 + 4)
sumUpTo(1);  // 1`,
      ),
      p('Quando `n` for 0, não há nada para somar e o resultado é 0.'),
      tip(
        'Crie um acumulador antes do laço e use um `for` que vai de 1 até `n`. Confira a condição: o próprio `n` precisa entrar na soma.',
      ),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'sumUpTo',
      starterCode: `function sumUpTo(n) {
  // some 1 + 2 + ... + n e devolva o resultado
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
        test('soma até 4 é 10', [4], 10),
        test('soma até 1 é 1', [1], 1),
      ],
      hiddenTests: [
        test('soma até 0 é 0', [0], 0),
        test('soma até 2 é 3', [2], 3),
        test('soma até 10 é 55', [10], 55),
        test('soma até 100 é 5050', [100], 5050),
      ],
    },
  }),

  reading({
    title: 'Teste de mesa: seguindo o código à mão',
    minutes: 6,
    teaches: ['prog.tracing'],
    requires: ['js.for'],
    content: [
      h2('Seja o computador'),
      p(
        'Seu código rodou e deu um resultado que você não esperava. Adivinhar o motivo não ajuda. O que ajuda é o **teste de mesa**: executar o código à mão, linha por linha, anotando o valor de cada variável, como se você fosse o computador.',
      ),
      p(
        'Esta função deveria contar quantos números de 1 até `limite` são múltiplos de 3. Até 6 existem dois (o 3 e o 6), mas ela responde 1:',
      ),
      code(
        'javascript',
        `function contarMultiplosDe3(limite) {
  let quantidade = 0;
  for (let i = 1; i < limite; i++) {
    if (i % 3 === 0) {
      quantidade++;
    }
  }
  return quantidade;
}

console.log(contarMultiplosDe3(6)); // 1`,
      ),
      p(
        'Monte uma tabela com uma coluna para cada variável ou condição, e preencha uma linha por iteração:',
      ),
      table(
        ['`i`', '`i < 6`', '`i % 3 === 0`', '`quantidade`'],
        ['1', 'true', 'false', '0'],
        ['2', 'true', 'false', '0'],
        ['3', 'true', 'true', '1'],
        ['4', 'true', 'false', '1'],
        ['5', 'true', 'false', '1'],
        ['6', 'false: o laço para', 'nem é testado', '1'],
      ),
      p(
        'A última linha mostra o problema: quando `i` chega a 6, a condição `i < 6` já é falsa e o 6 nunca é examinado. O certo é `i <= limite`. Esse erro de "um a menos" na fronteira de um laço é tão comum que tem nome: *off-by-one*.',
      ),
      h2('Como fazer'),
      ol(
        'Escolha uma entrada **pequena**, para a qual você sabe a resposta certa.',
        'Anote o valor inicial de cada variável.',
        'Execute uma linha por vez, sem pular. Mudou uma variável? Atualize a tabela.',
        'Faça o que o código **diz**, não o que você acha que ele deveria fazer.',
      ),
      h2('Deixe o computador ajudar'),
      p(
        'Um `console.log` colocado dentro do laço escreve a mesma tabela para você:',
      ),
      code(
        'javascript',
        `for (let i = 1; i < limite; i++) {
  console.log(\`i: \${i}, quantidade: \${quantidade}\`);
  // ...
}`,
      ),
      p(
        'Compare o que aparece com o que você esperava: a primeira linha diferente aponta onde está o erro. Depois de resolver, apague esses `console.log`.',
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
          'Faça o teste de mesa do código acima. Quanto valem `a` e `b` no final?',
        options: [
          'a = 3, b = 3',
          'a = 4, b = 6',
          'a = 4, b = 10',
          'a = 3, b = 6',
        ],
        correct: 1,
        hint: 'A ordem das duas linhas dentro do laço importa: quando b é calculado, a já aumentou? Monte uma tabela com uma linha por iteração.',
        explanation:
          'São três iterações. Na primeira, `b` vira 1 e `a` vira 2. Na segunda, `b` vira 3 e `a` vira 3. Na terceira, `b` vira 6 e `a` vira 4. Em cada linha, `b` usa o valor de `a` de antes do aumento.',
      }),
      code(
        'javascript',
        `let saldo = 100;

for (let mes = 1; mes <= 3; mes++) {
  saldo = saldo - 30;
  console.log(\`mês \${mes}: \${saldo}\`);
}`,
      ),
      quiz({
        question: 'Qual é a segunda linha que o código acima mostra?',
        options: ['mês 2: 70', 'mês 1: 70', 'mês 2: 10', 'mês 2: 40'],
        correct: 3,
        hint: 'Em cada iteração, o que roda primeiro: a subtração ou o console.log? Anote o saldo no momento em que cada linha aparece.',
        explanation:
          'O `console.log` vem depois da subtração. Na primeira iteração o saldo cai para 70 e aparece "mês 1: 70"; na segunda cai para 40 e aparece "mês 2: 40".',
      }),
    ],
  }),

  exercise({
    title: 'Contando vogais',
    minutes: 7,
    practices: ['js.for', 'js.strings', 'js.conditionals'],
    content: [
      p(
        'Complete `countVowels` para devolver quantas vogais (a, e, i, o, u) existem em um texto. Vogais maiúsculas também contam. Os textos dos testes não têm acentos.',
      ),
      code(
        'javascript',
        `countVowels("banana");  // 3
countVowels("Orange");  // 3`,
      ),
      tip(
        'Percorra o texto com um `for`, do índice 0 até o último, pegando um caractere por vez com `text[i]`. Para saber se um caractere é vogal, pergunte se o texto `"aeiou"` o contém, com `includes`. E as maiúsculas? Passe o texto para minúsculas antes de começar.',
      ),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'countVowels',
      starterCode: `function countVowels(text) {
  // percorra o texto e conte os caracteres que são vogais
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
        test('banana tem 3 vogais', ['banana'], 3),
        test('o O maiúsculo de Orange conta', ['Orange'], 3),
      ],
      hiddenTests: [
        test('texto vazio tem 0 vogais', [''], 0),
        test('texto sem vogais', ['rtmp'], 0),
        test('todas as vogais em maiúsculas', ['AEIOU'], 5),
        test('frase com espaço', ['Good idea'], 5),
        test('vogal na última posição', ['pixe'], 2),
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
        'FizzBuzz é uma brincadeira de contar em roda que virou um clássico das entrevistas de emprego. Complete `fizzBuzz` para devolver, para **um** número:',
      ),
      ul(
        '`"FizzBuzz"` se ele for múltiplo de 3 e também de 5;',
        '`"Fizz"` se for múltiplo só de 3;',
        '`"Buzz"` se for múltiplo só de 5;',
        'o próprio número, **em forma de texto**, nos outros casos.',
      ),
      code(
        'javascript',
        `fizzBuzz(9);   // "Fizz"
fizzBuzz(10);  // "Buzz"
fizzBuzz(30);  // "FizzBuzz"
fizzBuzz(7);   // "7"`,
      ),
      tip(
        'Pense na ordem dos testes: 30 é múltiplo de 3, mas a resposta não é "Fizz". E repare que o último caso devolve o texto `"7"`, não o número 7: use `String(number)`.',
      ),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'fizzBuzz',
      starterCode: `function fizzBuzz(number) {
  // devolva "Fizz", "Buzz", "FizzBuzz" ou o número como texto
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
        test('9 é Fizz', [9], 'Fizz'),
        test('10 é Buzz', [10], 'Buzz'),
        test('30 é FizzBuzz', [30], 'FizzBuzz'),
        test('7 vira o texto "7"', [7], '7'),
      ],
      hiddenTests: [
        test('15 é FizzBuzz', [15], 'FizzBuzz'),
        test('3 é Fizz', [3], 'Fizz'),
        test('5 é Buzz', [5], 'Buzz'),
        test('1 vira o texto "1"', [1], '1'),
        test('98 vira o texto "98"', [98], '98'),
        test('100 é Buzz', [100], 'Buzz'),
      ],
    },
  }),

  exercise({
    title: 'Contagem regressiva',
    minutes: 7,
    practices: ['js.for', 'js.strings'],
    content: [
      p(
        'Antes da largada de uma corrida todo mundo conta junto. Complete `countdown` para devolver **um texto** com os números de `n` até 1, cada um seguido de um espaço, terminando com `"Go!"`.',
      ),
      code(
        'javascript',
        `countdown(3);  // "3 2 1 Go!"
countdown(1);  // "1 Go!"`,
      ),
      p('Quando `n` for 0, o resultado é só `"Go!"`.'),
      tip(
        'O acumulador também pode ser um texto: comece com `""` (um texto vazio) e junte um pedaço a cada iteração. O laço precisa andar para trás, de `n` até 1.',
      ),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'countdown',
      starterCode: `function countdown(n) {
  // monte e devolva um texto como "3 2 1 Go!"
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
        test('contagem a partir de 3', [3], '3 2 1 Go!'),
        test('contagem a partir de 1', [1], '1 Go!'),
      ],
      hiddenTests: [
        test('a partir de 0 sobra só o final', [0], 'Go!'),
        test('contagem a partir de 2', [2], '2 1 Go!'),
        test('contagem a partir de 5', [5], '5 4 3 2 1 Go!'),
        test(
          'contagem a partir de 10, com número de dois dígitos',
          [10],
          '10 9 8 7 6 5 4 3 2 1 Go!',
        ),
      ],
    },
  }),

  quizLesson({
    title: 'Revisão: decisões e repetições',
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
        'Sete perguntas sobre os dois últimos módulos. Várias pedem para prever o resultado de um código: faça o teste de mesa, sem pressa.',
      ),
      code(
        'javascript',
        `const idade = 15;
const temIngresso = true;

console.log(idade >= 16 || !temIngresso);`,
      ),
      quiz({
        question: 'O que o código acima mostra?',
        options: ['false', 'true', '15', 'undefined'],
        correct: 0,
        hint: 'Resolva cada lado em separado: a comparação com idade e o ! aplicado a temIngresso. Depois pergunte o que o || precisa dos dois lados.',
        explanation:
          '`15 >= 16` é falso, e `!temIngresso` inverte `true` para `false`. Com `||`, pelo menos um lado precisa ser verdadeiro; como os dois são falsos, o resultado é `false`.',
      }),
      code(
        'javascript',
        `function desconto(valor) {
  if (valor > 100) {
    return 20;
  } else if (valor > 50) {
    return 10;
  }
  return 0;
}

console.log(desconto(100));`,
      ),
      quiz({
        question: 'O que o código acima mostra?',
        options: ['0', '20', '100', '10'],
        correct: 3,
        hint: 'Coloque o valor da chamada em cada teste, na ordem. O que o > responde quando os dois lados são iguais?',
        explanation:
          '100 não é maior que 100, então o primeiro teste falha. O segundo, `100 > 50`, é verdadeiro e a função devolve 10. Para 100 entrar na primeira faixa, a condição teria de ser `>=`.',
      }),
      code(
        'javascript',
        `let texto = "";

for (let i = 0; i < 3; i++) {
  texto += "ab"[i % 2];
}`,
      ),
      quiz({
        question: 'No código acima, quanto vale `texto` no final?',
        options: ['"ab"', '"abab"', '"aab"', '"aba"'],
        correct: 3,
        hint: 'Monte uma tabela com i e i % 2 em cada iteração. O resto escolhe qual letra de "ab" entra no texto.',
        explanation:
          '`i % 2` vale 0, 1 e 0 nas três iterações. `"ab"[0]` é "a" e `"ab"[1]` é "b", então o texto recebe "a", depois "b", depois "a".',
      }),
      quiz({
        kind: 'match',
        question: 'Ligue cada situação à ferramenta mais adequada.',
        pairs: [
          ['Repetir um bloco exatamente 10 vezes', 'for'],
          ['Repetir enquanto houver saldo, sem saber quantas vezes', 'while'],
          ['Executar um bloco só se a senha estiver correta', 'if'],
          ['Exigir duas condições ao mesmo tempo', '&&'],
        ],
        distractors: ['||'],
        hint: 'Dois pares se parecem. Em um, pergunte se o número de repetições é conhecido; no outro, se os dois lados são necessários ou se basta um.',
        explanation:
          'O `for` serve quando o número de repetições é conhecido e o `while` quando só se conhece a condição de parada. O `if` decide se um bloco roda ou não, e o `&&` só dá `true` quando os dois lados são verdadeiros (o `||` se contenta com um).',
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
        question: 'No código acima, quanto vale `total` no final?',
        options: ['7', '10', '15', '31'],
        correct: 2,
        hint: 'Aqui i não sobe de um em um. Anote i e total a cada iteração, e pare quando a condição falhar.',
        explanation:
          '`i` dobra a cada iteração: 1, 2, 4, 8. Todos são menores que 10 e entram na soma: 1 + 2 + 4 + 8 = 15. O próximo valor, 16, torna a condição falsa.',
      }),
      quiz({
        kind: 'multiple',
        question: 'Quais expressões resultam em `true`?',
        options: [
          '`"Pix".toLowerCase() === "pix"`',
          '`"boleto".length === 5`',
          '`"onibus".includes("bus")`',
          '`"7" === 7`',
        ],
        correct: [0, 2],
        hint: 'Resolva primeiro o lado esquerdo de cada uma. Depois lembre que o === também compara o tipo, e que length conta todos os caracteres.',
        explanation:
          '`toLowerCase()` transforma "Pix" em "pix", e "bus" é um trecho de "onibus". Já "boleto" tem 6 caracteres, e `"7" === 7` compara um texto com um número: tipos diferentes dão `false`.',
      }),
      quiz({
        kind: 'order',
        question:
          'Em `for (let i = 0; i < 2; i++) { ... }`, em que ordem as coisas acontecem a partir do início do laço?',
        options: [
          'Roda `let i = 0`',
          'Testa `i < 2`',
          'Executa o bloco entre chaves',
          'Roda `i++`',
        ],
        hint: 'Separe o que acontece uma única vez do que se repete. E o bloco usa o valor de i de antes ou de depois do aumento?',
        explanation:
          'O início roda uma única vez. Depois o ciclo é sempre o mesmo: testa a condição, executa o bloco, aplica o passo e volta para a condição.',
      }),
    ],
  }),
);

// ─── Módulo 4 — Listas e objetos ───────────────────────────────────────────

const listasEObjetos = module(
  'Listas e objetos',
  'Arrays, for...of, objetos e as funções map e filter: como guardar e transformar muitos dados de uma vez.',

  reading({
    title: 'Arrays: listas de valores',
    minutes: 6,
    teaches: ['js.arrays'],
    requires: ['js.variables', 'js.for'],
    content: [
      h2('Muitos valores, um nome só'),
      p(
        'Guardar as notas de um aluno em `nota1`, `nota2` e `nota3` até funciona. Mas e as notas de uma turma de 40? Um **array** (ou lista) guarda vários valores, em ordem, dentro de uma variável só:',
      ),
      code(
        'javascript',
        `const notas = [7, 9, 5];
const compras = ["arroz", "feijão", "café"];

console.log(notas.length); // 3`,
      ),
      p(
        'Os valores ficam entre colchetes, separados por vírgula. Cada um é um **elemento**. Como nas strings, `length` diz quantos são e cada elemento tem um **índice que começa em zero**:',
      ),
      code(
        'javascript',
        `console.log(compras[0]); // arroz
console.log(compras[2]); // café
console.log(compras[3]); // undefined

console.log(compras[compras.length - 1]); // café`,
      ),
      p(
        'Como a contagem começa em zero, o último elemento está sempre em `length - 1`. Pedir um índice que não existe não dá erro: devolve `undefined`.',
      ),
      h2('Alterando a lista'),
      code(
        'javascript',
        `compras[0] = "macarrão"; // troca o primeiro elemento
compras.push("leite");    // adiciona um elemento no final

console.log(compras);        // ["macarrão", "feijão", "café", "leite"]
console.log(compras.length); // 4`,
      ),
      info(
        'A lista foi criada com `const` e mesmo assim mudou. O `const` impede que a variável receba **outra** lista com `=`, mas o conteúdo da lista pode ser alterado.',
      ),
      p(
        'Uma lista também pode começar vazia, `[]`, e ser preenchida com `push`.',
      ),
      h2('Percorrendo com for'),
      p(
        'O contador do `for` serve de índice. Indo de `0` até `length - 1`, você visita todos os elementos:',
      ),
      code(
        'javascript',
        `const precos = [12, 30, 8];
let total = 0;

for (let i = 0; i < precos.length; i++) {
  total += precos[i];
}

console.log(total); // 50`,
      ),
      warn(
        'A condição é `i < precos.length`, com `<`. Com `<=` o laço daria uma volta a mais e leria `precos[3]`, que é `undefined`.',
      ),
      code(
        'javascript',
        `const fila = ["Ana", "Bia"];
fila.push("Caio");
fila[0] = "Duda";

console.log(fila[fila.length - 1]);`,
      ),
      quiz({
        question: 'O que o código acima mostra?',
        options: ['Duda', 'Bia', 'Caio', 'undefined'],
        correct: 2,
        hint: 'Escreva como fica a lista depois de cada linha. Que posição o push usa, e qual delas fila[0] altera?',
        explanation:
          'Depois do `push` a fila tem 3 elementos, então `fila.length - 1` vale 2, o índice do último: "Caio". A troca em `fila[0]` só mexe no primeiro.',
      }),
      quiz({
        kind: 'multiple',
        question:
          'Uma lista tem 5 elementos. Quais afirmações são verdadeiras?',
        options: [
          'O índice do primeiro elemento é 0',
          'O índice do último elemento é 5',
          '`length` vale 5',
          'Depois de um `push`, `length` vale 6',
        ],
        correct: [0, 2, 3],
        hint: 'Desenhe cinco caixas e numere-as do jeito que o JavaScript faz. Quantas caixas existem e o número de cada uma são coisas diferentes.',
        explanation:
          'Os índices vão de 0 a 4: o último é sempre `length - 1`, e não `length`. O `push` acrescenta um elemento no final, e a lista passa a ter 6.',
      }),
    ],
  }),

  exercise({
    title: 'O maior número da lista',
    minutes: 7,
    practices: ['js.arrays', 'js.for', 'js.conditionals'],
    content: [
      p(
        'Complete `largestNumber` para devolver o maior número de uma lista. A lista sempre tem pelo menos um elemento.',
      ),
      code(
        'javascript',
        `largestNumber([3, 9, 4]);     // 9
largestNumber([-5, -2, -8]);  // -2`,
      ),
      tip(
        'Guarde em uma variável "o maior que vi até agora" e percorra a lista: sempre que aparecer um número maior, atualize a variável. Com qual valor ela deve começar? Pense em uma lista só com números negativos.',
      ),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'largestNumber',
      starterCode: `function largestNumber(numbers) {
  // percorra a lista e devolva o maior valor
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
        test('maior no meio da lista', [[3, 9, 4]], 9),
        test('maior no começo da lista', [[10, 2]], 10),
      ],
      hiddenTests: [
        test('lista só com negativos', [[-5, -2, -8]], -2),
        test('lista com um único elemento', [[7]], 7),
        test('maior no final da lista', [[1, 2, 3, 50]], 50),
        test('valores repetidos', [[4, 4, 4]], 4),
        test('zero e negativos', [[-1, 0, -3]], 0),
      ],
    },
  }),

  reading({
    title: 'Percorrendo listas com for...of',
    minutes: 5,
    teaches: ['js.for-of'],
    requires: ['js.arrays'],
    content: [
      h2('Quando o índice não interessa'),
      p(
        'Para somar os preços de uma lista com o `for`, você precisa de um contador `i`, de uma condição com `length` e de `precos[i]`. O índice só serve para chegar ao elemento. O `for...of` entrega o elemento direto:',
      ),
      code(
        'javascript',
        `const precos = [12, 30, 8];
let total = 0;

for (const preco of precos) {
  total += preco;
}

console.log(total); // 50`,
      ),
      p(
        'Leia assim: "para cada `preco` de `precos`". A cada iteração a variável `preco` recebe o próximo elemento, do primeiro ao último, e o laço termina sozinho quando a lista acaba. Não há contador para iniciar, condição para errar nem `i++` para esquecer.',
      ),
      p(
        'Uma boa convenção: lista com nome no plural, variável do laço no singular. `nota of notas`, `aluno of alunos`.',
      ),
      info(
        'Se a lista estiver vazia, o bloco não roda nenhuma vez. E o `for...of` também percorre textos, um caractere por vez: `for (const letra of "pix")`.',
      ),
      h2('Laço, decisão e acumulador'),
      p(
        'Um padrão que você vai usar muito combina as três coisas: percorrer a lista, testar cada elemento e guardar os que interessam.',
      ),
      code(
        'javascript',
        `const idades = [15, 22, 17, 30];
const adultos = [];

for (const idade of idades) {
  if (idade >= 18) {
    adultos.push(idade);
  }
}

console.log(adultos); // [22, 30]`,
      ),
      h2('Qual dos dois usar?'),
      table(
        ['Situação', 'Laço'],
        ['Só preciso de cada elemento', '`for...of`'],
        ['Preciso saber a posição do elemento', '`for` com índice'],
        ['Quero percorrer de trás para a frente', '`for` com índice'],
        ['Quero repetir N vezes, sem lista nenhuma', '`for` com índice'],
      ),
      code(
        'javascript',
        `const numeros = [4, 7, 10];
let resultado = 0;

for (const n of numeros) {
  if (n % 2 === 0) {
    resultado += n;
  }
}`,
      ),
      quiz({
        question: 'No código acima, quanto vale `resultado` no final?',
        options: ['21', '2', '7', '14'],
        correct: 3,
        hint: 'Para cada número da lista, calcule n % 2 e veja se ele passa pelo if. Só então atualize resultado.',
        explanation:
          'O `if` só deixa passar os números pares: 4 e 10. O 7 é ignorado porque `7 % 2` vale 1. A soma dos que passaram é 14.',
      }),
      quiz({
        question:
          'Você precisa mostrar "1: Ana", "2: Bia" e assim por diante, com a posição de cada pessoa da lista. Qual laço é o mais direto?',
        options: [
          '`for...of`, porque ele entrega o índice automaticamente',
          '`for` com índice, porque a posição faz parte do resultado',
          '`while`, porque não se sabe o tamanho da lista',
          'Nenhum: listas não guardam a posição dos elementos',
        ],
        correct: 1,
        hint: 'Cada linha da saída tem duas informações: o nome e a posição. O que cada laço entrega a você diretamente?',
        explanation:
          'O `for...of` entrega só o elemento, sem dizer em que posição ele está. Quando a posição entra no resultado, o `for` com índice já tem esse número no contador `i`.',
      }),
    ],
  }),

  exercise({
    title: 'Média das notas',
    minutes: 6,
    practices: ['js.for-of', 'js.arrays', 'js.conditionals'],
    content: [
      p(
        'Complete `averageScore` para devolver a média de uma lista de notas: a soma de todas dividida pela quantidade.',
      ),
      code(
        'javascript',
        `averageScore([8, 6, 10]);  // 8
averageScore([]);          // 0`,
      ),
      p('Se a lista estiver vazia, devolva 0.'),
      tip(
        'Trate a lista vazia logo no início da função, com um `if` e um `return`. Dividir por zero não dá o resultado que você quer.',
      ),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'averageScore',
      starterCode: `function averageScore(scores) {
  // some as notas e divida pela quantidade
  // lista vazia: devolva 0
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
        test('média de 8, 6 e 10 é 8', [[8, 6, 10]], 8),
        test('média de 7 e 8 é 7.5', [[7, 8]], 7.5),
      ],
      hiddenTests: [
        test('lista vazia tem média 0', [[]], 0),
        test('uma única nota', [[10]], 10),
        test('todas as notas zero', [[0, 0, 0]], 0),
        test('notas iguais', [[5, 5, 5, 5]], 5),
        test('zero entra na conta', [[10, 0]], 5),
      ],
    },
  }),

  reading({
    title: 'Objetos: dados com nome',
    minutes: 7,
    teaches: ['js.objects'],
    requires: ['js.arrays'],
    content: [
      h2('Dados que andam juntos'),
      p(
        'Um produto do carrinho tem nome, preço e quantidade. Em uma lista, `["Café", 18, 2]`, você teria de lembrar que a posição 1 é o preço. Um **objeto** dá nome a cada dado:',
      ),
      code(
        'javascript',
        `const produto = {
  nome: "Café",
  preco: 18,
  quantidade: 2,
};

console.log(produto.nome);                       // Café
console.log(produto.preco * produto.quantidade); // 36`,
      ),
      p(
        'Um objeto se escreve entre chaves, com pares de **chave** e **valor** separados por vírgula. Cada par é uma **propriedade**. Para ler um valor, escreva o objeto, um ponto e a chave.',
      ),
      h2('Alterando e adicionando'),
      code(
        'javascript',
        `produto.quantidade = 3;    // altera o valor
produto.emPromocao = true; // a chave não existia: é criada

console.log(produto.cor);  // undefined (chave que não existe)`,
      ),
      h2('Colchetes: a chave em uma variável'),
      p(
        'O ponto exige que você escreva o nome da chave no código. Quando o nome está guardado em uma variável, use colchetes:',
      ),
      code(
        'javascript',
        `const estoque = { cafe: 10, leite: 4 };
const item = "leite";

console.log(estoque[item]); // 4 (procura a chave "leite")
console.log(estoque.item);  // undefined (procura uma chave chamada "item")

estoque[item] = estoque[item] - 1; // leite agora vale 3`,
      ),
      h2('Lista de objetos'),
      p(
        'A combinação mais comum em programas de verdade é um array em que cada elemento é um objeto: uma lista de produtos, de alunos, de mensagens.',
      ),
      code(
        'javascript',
        `const alunos = [
  { nome: "Ana", nota: 9 },
  { nome: "Caio", nota: 6 },
];

console.log(alunos[1].nome); // Caio

for (const aluno of alunos) {
  console.log(\`\${aluno.nome} tirou \${aluno.nota}\`);
}
// Ana tirou 9
// Caio tirou 6`,
      ),
      p(
        'Leia `alunos[1].nome` da esquerda para a direita: da lista `alunos`, pegue o elemento de índice 1; desse objeto, pegue a propriedade `nome`.',
      ),
      code(
        'javascript',
        `const conta = { titular: "Bia", saldo: 100 };
conta.saldo = conta.saldo - 30;
conta.limite = 500;`,
      ),
      quiz({
        kind: 'multiple',
        question: 'Depois do código acima, quais afirmações são verdadeiras?',
        options: [
          '`conta.saldo` vale 70',
          '`conta.limite` vale 500',
          'Ler `conta.cpf` causa um erro',
          'O objeto tem 3 propriedades',
        ],
        correct: [0, 1, 3],
        hint: 'Anote as chaves e os valores do objeto depois da última linha. E o que o JavaScript devolve quando você lê uma chave que nunca foi criada?',
        explanation:
          'O saldo foi alterado para 70 e a atribuição em `conta.limite` criou uma terceira propriedade. Ler uma chave que não existe, como `conta.cpf`, não dá erro: devolve `undefined`.',
      }),
      code(
        'javascript',
        `const precos = { pastel: 8, caldo: 6 };
const pedido = "caldo";`,
      ),
      quiz({
        question:
          'Qual expressão devolve o preço do item guardado na variável `pedido`?',
        options: [
          '`precos.pedido`',
          '`precos["pedido"]`',
          '`pedido.precos`',
          '`precos[pedido]`',
        ],
        correct: 3,
        hint: 'A chave que interessa é o conteúdo de pedido, não a palavra em si. Em cada opção, que chave o JavaScript procura, e em qual objeto?',
        explanation:
          'Colchetes sem aspas usam o valor da variável: `precos[pedido]` procura a chave "caldo" e devolve 6. Tanto `precos.pedido` quanto `precos["pedido"]` procuram uma chave chamada literalmente "pedido", que não existe.',
      }),
    ],
  }),

  exercise({
    title: 'Total do carrinho',
    minutes: 7,
    practices: ['js.objects', 'js.for-of'],
    content: [
      p(
        'Complete `cartTotal` para devolver o valor total de um carrinho de compras. Cada item da lista é um objeto com `name` (nome), `price` (preço de uma unidade) e `quantity` (quantidade).',
      ),
      code(
        'javascript',
        `cartTotal([
  { name: "Coffee", price: 18, quantity: 2 },
  { name: "Bread", price: 5, quantity: 4 },
]); // 56  (36 do café + 20 do pão)`,
      ),
      p('Um carrinho vazio custa 0.'),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'cartTotal',
      starterCode: `function cartTotal(items) {
  // some o valor de cada item, considerando a quantidade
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
          'dois itens com quantidades diferentes',
          [
            [
              { name: 'Coffee', price: 18, quantity: 2 },
              { name: 'Bread', price: 5, quantity: 4 },
            ],
          ],
          56,
        ),
        test(
          'um item com uma unidade',
          [[{ name: 'Milk', price: 6, quantity: 1 }]],
          6,
        ),
      ],
      hiddenTests: [
        test('carrinho vazio custa 0', [[]], 0),
        test(
          'item com quantidade zero não soma nada',
          [
            [
              { name: 'Rice', price: 30, quantity: 0 },
              { name: 'Beans', price: 9, quantity: 2 },
            ],
          ],
          18,
        ),
        test(
          'vários itens',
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
          'muitas unidades do mesmo item',
          [[{ name: 'Water', price: 2, quantity: 24 }]],
          48,
        ),
      ],
    },
  }),

  reading({
    title: 'Funções de seta, map e filter',
    minutes: 7,
    teaches: ['js.arrow-functions', 'js.map-filter'],
    requires: ['js.arrays', 'js.functions'],
    content: [
      h2('Um jeito curto de escrever funções'),
      p('Estas duas funções fazem a mesma coisa:'),
      code(
        'javascript',
        `function doubleOf(n) {
  return n * 2;
}

const dobroCurto = (n) => n * 2;

console.log(dobroCurto(4)); // 8`,
      ),
      p(
        'A segunda é uma **função de seta** (*arrow function*): os parâmetros entre parênteses, a seta `=>` e a expressão cujo resultado é devolvido. Quando o corpo é uma expressão só, não precisa de chaves nem de `return`. Ela fica guardada em uma variável e é chamada do mesmo jeito.',
      ),
      p(
        'Funções de seta são práticas quando você precisa **entregar uma função para outra função**. É assim que `map` e `filter` trabalham.',
      ),
      h2('map: transformar cada elemento'),
      code(
        'javascript',
        `const precos = [10, 20, 30];
const comDesconto = precos.map((preco) => preco - 5);

console.log(comDesconto); // [5, 15, 25]`,
      ),
      p(
        'O `map` chama a função que você passou uma vez para cada elemento e monta uma **nova lista** com os resultados. A lista nova tem sempre o mesmo tamanho da original.',
      ),
      h2('filter: ficar só com alguns'),
      code(
        'javascript',
        `const notas = [4, 8, 7, 5];
const aprovadas = notas.filter((nota) => nota >= 7);

console.log(aprovadas); // [8, 7]`,
      ),
      p(
        'No `filter`, a função responde `true` ou `false` para cada elemento. A nova lista fica só com aqueles para os quais a resposta foi `true`.',
      ),
      p(
        'Nenhum dos dois altera a lista original. E os dois fazem, em uma linha, o que você já sabe fazer com `for...of`, `if` e `push`.',
      ),
      h2('Um depois do outro'),
      p(
        'Como os dois devolvem uma lista, dá para aplicar um sobre o resultado do outro:',
      ),
      code(
        'javascript',
        `const produtos = [
  { nome: "Café", preco: 18 },
  { nome: "Arroz", preco: 30 },
  { nome: "Sal", preco: 4 },
];

const baratos = produtos
  .filter((produto) => produto.preco < 20)
  .map((produto) => produto.nome);

console.log(baratos); // ["Café", "Sal"]`,
      ),
      code(
        'javascript',
        `const numeros = [1, 2, 3, 4];
const resultado = numeros.filter((n) => n > 2).map((n) => n * 10);`,
      ),
      quiz({
        question: 'No código acima, quanto vale `resultado`?',
        options: [
          '[30, 40]',
          '[10, 20, 30, 40]',
          '[3, 4]',
          '[false, false, true, true]',
        ],
        correct: 0,
        hint: 'Vá em duas etapas, da esquerda para a direita: quais números passam por n > 2, e o que o map faz com a lista que recebe?',
        explanation:
          'Primeiro o `filter` fica só com os números maiores que 2: `[3, 4]`. Depois o `map` multiplica cada um deles por 10.',
      }),
      quiz({
        kind: 'match',
        question: 'Ligue cada necessidade à ferramenta certa.',
        pairs: [
          ['Ter os nomes de todos os alunos de uma lista de objetos', 'map'],
          ['Ficar só com os pedidos acima de R$ 100', 'filter'],
          ['Somar todos os valores de uma lista', 'for...of com acumulador'],
        ],
        hint: 'Quantos itens tem o resultado em cada caso, comparado com a lista do começo? Depois lembre o que cada ferramenta devolve.',
        explanation:
          'O `map` troca cada elemento por outro (o aluno pelo seu nome) e o `filter` seleciona alguns. Os dois devolvem listas; para reduzir a lista a um único valor, como uma soma, o caminho é um laço com acumulador.',
      }),
    ],
  }),

  exercise({
    title: 'Nomes dos aprovados',
    minutes: 7,
    practices: ['js.map-filter', 'js.arrow-functions', 'js.objects'],
    content: [
      p(
        'Complete `passingNames`. Ela recebe uma lista de alunos, cada um com `name` (nome) e `score` (nota), e devolve uma lista só com os **nomes** de quem tirou 7 ou mais, na mesma ordem em que aparecem.',
      ),
      code(
        'javascript',
        `passingNames([
  { name: "Ana", score: 9 },
  { name: "Cal", score: 6 },
  { name: "Bea", score: 7 },
]); // ["Ana", "Bea"]`,
      ),
      p('Se ninguém foi aprovado, devolva uma lista vazia.'),
      tip(
        'São duas etapas: primeiro ficar só com os aprovados, depois trocar cada aluno pelo seu nome. Se preferir, um `for...of` com `if` e `push` também resolve.',
      ),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'passingNames',
      starterCode: `function passingNames(students) {
  // devolva uma lista com os nomes de quem tem nota 7 ou mais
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
          'turma com aprovados e reprovados',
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
          'um único aluno aprovado',
          [[{ name: 'Dee', score: 10 }]],
          ['Dee'],
        ),
      ],
      hiddenTests: [
        test('lista vazia devolve lista vazia', [[]], []),
        test(
          'ninguém aprovado devolve lista vazia',
          [
            [
              { name: 'Edu', score: 3 },
              { name: 'Gabi', score: 6.5 },
            ],
          ],
          [],
        ),
        test(
          'nota exatamente 7 é aprovado',
          [
            [
              { name: 'Hugo', score: 7 },
              { name: 'Iris', score: 6 },
            ],
          ],
          ['Hugo'],
        ),
        test(
          'a ordem original é mantida',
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

// ─── Módulo 5 — Pensando como dev ──────────────────────────────────────────

const pensandoComoDev = module(
  'Pensando como dev',
  'Dividir problemas em funções pequenas, ler mensagens de erro, consertar código e planejar uma solução do início ao fim.',

  reading({
    title: 'Dividir para conquistar',
    minutes: 6,
    teaches: ['prog.decomposition'],
    requires: ['js.functions', 'prog.algorithm'],
    content: [
      h2('Um problema grande são vários pequenos'),
      p(
        'Imagine escrever, de uma vez só, um programa que recebe os alunos de uma turma e monta o boletim: a média de cada um, a situação e o texto final. Parece muito. Agora veja o mesmo problema em pedaços:',
      ),
      ol(
        'Calcular a média de uma lista de notas.',
        'Dizer a situação a partir de uma média.',
        'Montar o texto do boletim de um aluno, usando os passos 1 e 2.',
        'Repetir o passo 3 para a turma toda.',
      ),
      p(
        'Cada pedaço, sozinho, é um exercício do tamanho dos que você já fez. Isso é **decomposição**: quebrar um problema em partes pequenas o bastante para você saber resolver, e depois juntá-las.',
      ),
      h2('Uma função, uma tarefa'),
      p('No código, cada parte vira uma função:'),
      code(
        'javascript',
        `function calcularMedia(notas) {
  let soma = 0;
  for (const nota of notas) {
    soma += nota;
  }
  return soma / notas.length;
}

function situacao(media) {
  if (media >= 7) {
    return "Aprovado";
  }
  return "Recuperação";
}

function boletim(aluno) {
  const media = calcularMedia(aluno.notas);
  return \`\${aluno.nome}: \${media} (\${situacao(media)})\`;
}

console.log(boletim({ nome: "Ana", notas: [8, 10] }));
// Ana: 9 (Aprovado)`,
      ),
      p(
        'Repare em `boletim`: ela quase não faz conta. Ela **coordena** as outras, e dá para ler como uma frase. O que você ganha com isso:',
      ),
      ul(
        '**Testar em separado.** Se a média sai errada, o problema está em `calcularMedia`, e você nem precisa olhar para o resto.',
        '**Reaproveitar.** `calcularMedia` serve para qualquer lista de números, em qualquer programa.',
        '**Ler.** Um bom nome de função explica o que o trecho faz, sem precisar de comentário.',
      ),
      h2('Onde cortar'),
      p(
        'Descreva em uma frase o que a função faz. Se a frase precisar de "e" ("calcula a média **e** monta o texto **e** conta os aprovados"), ela está fazendo coisas demais: cada "e" é candidato a virar outra função.',
      ),
      tip(
        'Comece pelas funções menores, que não dependem de nenhuma outra, e teste cada uma antes de seguir. Quando chegar à função principal, as peças já funcionam.',
      ),
      quiz({
        question:
          'Uma função `processarPedido` soma os itens, aplica o cupom de desconto, calcula o frete e monta a mensagem de confirmação, tudo em 60 linhas. Qual é a melhor mudança?',
        options: [
          'Trocar todos os `let` por `const`',
          'Mudar o nome para `processarPedidoCompleto`',
          'Encurtar os nomes das variáveis para caber em menos linhas',
          'Criar funções como `somarItens`, `aplicarCupom` e `calcularFrete`, e fazer `processarPedido` chamá-las',
        ],
        correct: 3,
        hint: 'Descreva em uma frase o que processarPedido faz e conte quantas vezes você diz "e". Qual mudança mexe nesse número?',
        explanation:
          'A função faz quatro tarefas, e cada uma pode ser testada e entendida em separado se virar uma função com nome próprio. Mudar nomes ou encurtar linhas não reduz a quantidade de coisas que ela faz.',
      }),
      quiz({
        kind: 'order',
        question:
          'Você vai escrever um programa que diz quanto cada amigo deve pagar em um churrasco. Ordene um bom caminho de trabalho.',
        options: [
          'Escrever em português os passos e as partes do problema',
          'Escrever e testar uma função pequena, como a que soma os gastos',
          'Escrever e testar as outras funções pequenas',
          'Escrever a função principal, que chama as demais',
        ],
        hint: 'Pergunte do que cada etapa depende: dá para testar uma parte que você ainda não identificou, ou coordenar peças que não existem?',
        explanation:
          'Primeiro vem o plano, porque é ele que revela quais são as partes. Depois as funções pequenas, testadas uma a uma, e por último a função que só coordena peças que já funcionam.',
      }),
    ],
  }),

  reading({
    title: 'Lendo mensagens de erro',
    minutes: 6,
    teaches: ['prog.reading-errors'],
    requires: ['prog.tracing'],
    content: [
      h2('O erro é uma pista'),
      p(
        'Texto vermelho na tela assusta, mas uma mensagem de erro é o computador dizendo o que encontrou e onde. Veja uma:',
      ),
      code(
        'text',
        `ReferenceError: totl is not defined
    at calcularTotal (carrinho.js:4:10)`,
      ),
      p('Leia em três partes:'),
      ol(
        'O **nome** (`ReferenceError`): o tipo do problema.',
        'A **mensagem** (`totl is not defined`): o detalhe. Aqui, o nome `totl` não foi definido.',
        'O **lugar** (`carrinho.js:4`): o arquivo e a linha. Neste caso, linha 4, dentro da função `calcularTotal`.',
      ),
      p(
        'Indo até a linha 4, você encontra `totl` onde deveria estar `total`. Um erro de digitação, resolvido em segundos por quem leu a mensagem.',
      ),
      h2('Os três mais comuns'),
      table(
        ['Erro', 'O que significa', 'Causas típicas'],
        [
          '`SyntaxError`',
          'O código está mal escrito e nem chega a rodar',
          'Chave, parêntese ou aspas sem fechar',
        ],
        [
          '`ReferenceError`',
          'Você usou um nome que não existe',
          'Erro de digitação; variável usada fora do bloco em que foi criada',
        ],
        [
          '`TypeError`',
          'Você tentou algo que aquele valor não permite',
          'Ler uma propriedade de `undefined`; chamar algo que não é função; alterar uma `const`',
        ],
      ),
      code(
        'javascript',
        `const alunos = [{ nome: "Ana" }];
console.log(alunos[1].nome);
// TypeError: Cannot read properties of undefined (reading 'nome')`,
      ),
      p(
        'Traduzindo: "não consigo ler `nome` de `undefined`". O problema não está em `nome`: é `alunos[1]` que não existe, então não há de onde ler. Esse é o `TypeError` que você mais vai encontrar.',
      ),
      tip(
        'Se aparecerem vários erros, comece pelo **primeiro**: muitas vezes os seguintes são consequência dele. As mensagens vêm em inglês, e copiar e traduzir faz parte do trabalho.',
      ),
      h2('Quando não aparece erro nenhum'),
      p(
        'Os três acima são **erros de execução**: o programa para e avisa. Mais traiçoeiro é o **erro de lógica**: o código roda até o fim, sem mensagem, e devolve a resposta errada. Um `>` no lugar de `>=`, um laço que para uma volta antes. O computador não reclama porque fez exatamente o que você escreveu. Para esses, a ferramenta é o teste de mesa.',
      ),
      quiz({
        kind: 'match',
        question: 'Ligue cada situação ao tipo de problema.',
        pairs: [
          [
            '`console.log(nmoe)` quando a variável se chama `nome`',
            'ReferenceError',
          ],
          ['`const x = 1;` seguido de `x = 2;`', 'TypeError'],
          ['`if (idade > 18 {`', 'SyntaxError'],
          [
            'Uma função de média que roda sem mensagens, mas divide pela quantidade errada',
            'Erro de lógica',
          ],
        ],
        hint: 'O código chega a começar, para no meio ou vai até o fim? Se para no meio, o nome é desconhecido ou a operação não é permitida?',
        explanation:
          'Um nome que não existe dá ReferenceError; tentar trocar o valor de uma `const` é algo que ela não permite (TypeError); o parêntese sem fechar impede o código de rodar (SyntaxError). Quando nada é avisado e o resultado sai errado, o erro é de lógica.',
      }),
      code(
        'text',
        `TypeError: Cannot read properties of undefined (reading 'preco')
    at cartTotal (loja.js:12:25)`,
      ),
      quiz({
        question: 'O que a mensagem acima está dizendo?',
        options: [
          'A propriedade `preco` foi escrita com erro de digitação',
          'Na linha 12, o código tentou ler `preco` de um valor que é `undefined`',
          'O arquivo `loja.js` tem 12 erros',
          'Falta fechar uma chave na função `cartTotal`',
        ],
        correct: 1,
        hint: 'Separe as partes: a palavra depois de reading, a palavra depois de of e os números depois do nome do arquivo. O que cada uma informa?',
        explanation:
          'A mensagem diz que não foi possível ler a propriedade `preco` de `undefined`, e o lugar aponta a linha 12 de `loja.js`. O que investigar é o valor que vem antes do ponto: por que ele está `undefined`? Um caso comum é um índice que passou do fim da lista.',
      }),
    ],
  }),

  exercise({
    title: 'Conserte o código',
    minutes: 8,
    practices: ['prog.reading-errors', 'prog.tracing', 'js.arrays'],
    content: [
      p(
        'A função `countPassing` deveria devolver quantas notas de uma lista são **7 ou mais**. Alguém a escreveu com pressa e ela tem **dois problemas**: um faz o programa parar com uma mensagem de erro, o outro faz a resposta sair errada.',
      ),
      code(
        'javascript',
        `countPassing([7, 5, 9]);  // 2
countPassing([4, 6]);     // 0`,
      ),
      p('Um caminho para investigar:'),
      ol(
        'Execute o código como está e leia a mensagem de erro: o nome, a mensagem e a linha.',
        'Depois de corrigir o primeiro problema, um teste ainda vai falhar. Faça o teste de mesa com a lista `[7, 5, 9]`, anotando `i` e `scores[i]` a cada iteração.',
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
        test('duas notas aprovadas em três', [[7, 5, 9]], 2),
        test('nenhuma nota aprovada', [[4, 6]], 0),
      ],
      hiddenTests: [
        test('lista vazia tem 0 aprovados', [[]], 0),
        test('uma única nota, aprovada', [[10]], 1),
        test('todas as notas exatamente 7', [[7, 7, 7]], 3),
        test('só a primeira nota é aprovada', [[8, 2, 3]], 1),
        test('só a última nota é aprovada', [[1, 6.9, 7]], 1),
      ],
    },
  }),

  exercise({
    title: 'Senha forte',
    minutes: 8,
    practices: [
      'prog.decomposition',
      'js.strings',
      'js.for-of',
      'js.logical-operators',
    ],
    content: [
      p(
        'Um site de cadastro só aceita senhas fortes. Complete `strongPassword` para devolver `true` quando a senha cumprir as **três** regras, e `false` quando falhar em qualquer uma:',
      ),
      ul(
        'tem pelo menos 8 caracteres;',
        'tem pelo menos um dígito (de 0 a 9);',
        'tem pelo menos uma letra maiúscula (de A a Z, sem acento).',
      ),
      code(
        'javascript',
        `strongPassword("Carnival2025");  // true
strongPassword("carnival2025");  // false (sem letra maiúscula)`,
      ),
      tip(
        'Decomponha: o código inicial já traz duas funções auxiliares para você completar, cada uma com uma única tarefa. Para saber se um caractere é um dígito, pergunte se `"0123456789"` o contém; a mesma ideia serve para as maiúsculas, com `"ABCDEFGHIJKLMNOPQRSTUVWXYZ"`. Assim que encontrar um caractere que serve, já pode devolver `true`.',
      ),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'strongPassword',
      starterCode: `function hasDigit(text) {
  // devolva true se algum caractere de text for um dígito
}

function hasUppercase(text) {
  // devolva true se algum caractere de text for uma letra maiúscula
}

function strongPassword(password) {
  // combine o tamanho da senha com as duas funções acima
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
        test('senha que cumpre as três regras', ['Carnival2025'], true),
        test('senha sem letra maiúscula', ['carnival2025'], false),
        test('senha curta demais', ['Ab1'], false),
      ],
      hiddenTests: [
        test('exatamente 8 caracteres é aceita', ['Secret12'], true),
        test('7 caracteres é recusada', ['Secret1'], false),
        test('senha sem dígito', ['StrongPass'], false),
        test('senha vazia', [''], false),
        test('só dígitos', ['1234567890'], false),
        test('só maiúsculas', ['ABCDEFGHIJ'], false),
        test('maiúscula só no último caractere', ['123456789Z'], true),
        test('dígito só no último caractere', ['Brazilian7'], true),
      ],
    },
  }),

  exercise({
    title: 'Apuração dos votos',
    minutes: 8,
    practices: ['js.objects', 'js.for-of', 'js.conditionals'],
    content: [
      p(
        'A turma votou para escolher o representante de classe. Complete `countVotes`: ela recebe a lista com o nome escrito em cada voto e devolve um objeto em que cada chave é um nome e o valor é quantos votos esse nome recebeu.',
      ),
      code(
        'javascript',
        `countVotes(["Ana", "Bea", "Ana"]);  // { Ana: 2, Bea: 1 }
countVotes([]);                     // {}`,
      ),
      tip(
        'Comece com um objeto vazio, `{}`, e percorra os votos. Para cada nome há dois casos: se ele ainda não é uma chave do objeto (o valor lido é `undefined`), este é o primeiro voto e a contagem começa em 1; se já é, some 1. Como o nome está em uma variável, use colchetes.',
      ),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'countVotes',
      starterCode: `function countVotes(votes) {
  const tally = {};
  // para cada voto, crie ou aumente a contagem daquele nome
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
        test('dois votos para Ana e um para Bea', [['Ana', 'Bea', 'Ana']], {
          Ana: 2,
          Bea: 1,
        }),
        test('um único voto', [['Cal']], { Cal: 1 }),
      ],
      hiddenTests: [
        test('nenhum voto devolve um objeto vazio', [[]], {}),
        test('todos os votos para a mesma pessoa', [['Bea', 'Bea', 'Bea']], {
          Bea: 3,
        }),
        test('cada pessoa com um voto', [['Ana', 'Bea', 'Cal']], {
          Ana: 1,
          Bea: 1,
          Cal: 1,
        }),
        test(
          'nomes com acento e espaço',
          [['José', 'Mary Ann', 'José', 'Mary Ann', 'José']],
          { José: 3, 'Mary Ann': 2 },
        ),
        test('votos alternados', [['Dee', 'Edu', 'Dee', 'Edu']], {
          Dee: 2,
          Edu: 2,
        }),
      ],
    },
  }),

  quizLesson({
    title: 'Revisão final',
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
        'Sete perguntas que passam pelo curso inteiro. Nas que têm código, acompanhe os valores linha por linha antes de responder.',
      ),
      code(
        'javascript',
        `function aplicarCupom(preco, cupom) {
  if (cupom === "PROMO10") {
    return preco - 10;
  }
  return preco;
}

const total = aplicarCupom(50, "promo10") + aplicarCupom(30, "PROMO10");`,
      ),
      quiz({
        question: 'No código acima, quanto vale `total`?',
        options: ['60', '80', '70', '90'],
        correct: 2,
        hint: 'Resolva cada chamada em separado, comparando os cupons caractere por caractere. O === ignora a diferença entre maiúsculas e minúsculas?',
        explanation:
          'O `===` diferencia maiúsculas de minúsculas: "promo10" não é igual a "PROMO10", então a primeira chamada devolve 50, sem desconto. A segunda devolve 20. No total, 50 + 20 = 70.',
      }),
      quiz({
        kind: 'multiple',
        question:
          'Para `const lista = [3, 6, 9];`, quais afirmações são verdadeiras?',
        options: [
          '`lista[lista.length]` vale 9',
          '`lista.map((n) => n / 3)` devolve `[1, 2, 3]`',
          '`lista.filter((n) => n > 5).length` vale 2',
          '`lista.push(12)` causa erro, porque a lista é `const`',
        ],
        correct: [1, 2],
        hint: 'Avalie cada expressão com esta lista. Dois detalhes pesam: qual é o índice do último elemento e o que exatamente o const impede.',
        explanation:
          'O `map` divide cada elemento por 3 e o `filter` fica com 6 e 9, dois elementos. Já `lista[lista.length]` é `lista[3]`, que não existe (o último está em `length - 1`), e o `const` não impede o `push`: ele só impede trocar a lista inteira com `=`.',
      }),
      quiz({
        kind: 'match',
        question: 'Ligue cada expressão ao seu resultado.',
        pairs: [
          ['`"7" + 1`', '"71"'],
          ['`7 % 2`', '1'],
          ['`7 > 7 || 7 === 7`', 'true'],
          ['`[7, 8].length`', '2'],
        ],
        distractors: ['8'],
        hint: 'Veja se há aspas antes de usar o +, e lembre o que o || precisa. O length olha para quantos elementos existem ou para o que eles guardam?',
        explanation:
          'Com uma string, o `+` junta em vez de somar: "71". O resto de 7 por 2 é 1. No `||` basta um lado verdadeiro, e `7 === 7` é. E a lista tem dois elementos.',
      }),
      code(
        'javascript',
        `const pedidos = [
  { cliente: "Ana", valor: 40 },
  { cliente: "Bia", valor: 25 },
  { cliente: "Ana", valor: 10 },
];
let total = 0;

for (const pedido of pedidos) {
  if (pedido.cliente === "Ana") {
    total += pedido.valor;
  }
}`,
      ),
      quiz({
        question: 'No código acima, quanto vale `total` no final?',
        options: ['75', '40', '10', '50'],
        correct: 3,
        hint: 'Confira o cliente de cada pedido antes de somar qualquer coisa, e anote total depois de cada iteração.',
        explanation:
          'O laço passa pelos três pedidos, mas o `if` só deixa somar os da Ana: 40 + 10 = 50. O pedido da Bia é ignorado.',
      }),
      code(
        'javascript',
        `function ultimoItem(lista) {
  return lista[lista.length];
}`,
      ),
      quiz({
        question:
          'A função acima deveria devolver o último elemento da lista, mas sempre devolve `undefined`. Qual linha conserta o problema?',
        options: [
          '`return lista[lista.length - 1];`',
          '`return lista.length;`',
          '`return lista[0];`',
          '`return lista.length - 1;`',
        ],
        correct: 0,
        hint: 'Escreva os índices de uma lista com três elementos. Depois veja o que cada linha devolve: um elemento ou só um número sobre a lista?',
        explanation:
          'Os índices começam em zero, então uma lista de 3 elementos vai de 0 a 2 e o índice 3 (`length`) não existe. O último elemento está sempre em `length - 1`. As outras opções devolvem o tamanho, o primeiro elemento ou um índice, não o elemento.',
      }),
      quiz({
        question:
          'Um código roda sem nenhuma mensagem de erro, mas `media([6, 8])` devolve 14 em vez de 7. Que tipo de problema é esse e como investigar?',
        options: [
          'Erro de lógica; fazer o teste de mesa com uma entrada pequena',
          'SyntaxError; procurar uma chave sem fechar',
          'ReferenceError; procurar um nome digitado errado',
          'TypeError; conferir se `media` é mesmo uma função',
        ],
        correct: 0,
        hint: 'Olhe a pista da pergunta: o JavaScript reclamou de alguma coisa ou o programa chegou ao fim? O que isso diz sobre o problema?',
        explanation:
          'Se o programa rodou até o fim e não avisou nada, não é um erro de execução: o código fez o que estava escrito, e o que estava escrito é que está errado. Seguir as variáveis à mão mostra em que linha o valor se afasta do esperado (aqui, provavelmente falta a divisão).',
      }),
      quiz({
        kind: 'order',
        question:
          'Seu programa parou com uma mensagem de erro. Ordene um bom jeito de investigar.',
        options: [
          'Ler o nome e a mensagem do primeiro erro',
          'Ir até a linha indicada na mensagem',
          'Entender por que aquela linha causa o erro',
          'Corrigir e rodar os testes de novo',
        ],
        hint: 'Cada passo usa algo descoberto em um anterior. O que você precisa saber antes de mexer no código?',
        explanation:
          'A mensagem diz o que aconteceu e onde, então ela vem antes de qualquer mudança no código. Corrigir sem entender a causa costuma trocar um erro por outro, e rodar os testes no final confirma que o conserto funcionou.',
      }),
    ],
  }),

  capstone({
    title: 'Projeto final: planeje antes de programar',
    minutes: 15,
    practices: ['prog.algorithm', 'prog.decomposition'],
    content: [
      h2('Seu último desafio não tem código'),
      p(
        'Você chegou ao fim do curso sabendo escrever funções, decisões, laços, listas e objetos. Falta praticar o que vem **antes** de tudo isso: entender o problema e planejar a solução. Quem planeja bem escreve o código quase sem travar.',
      ),
      h2('O problema'),
      p(
        'O cinema do bairro quer um programa para o caixa. Um grupo chega para comprar ingressos e o atendente informa a **idade de cada pessoa**, o **preço do ingresso inteiro** e o **dia da semana**. O programa responde o valor total que o grupo deve pagar. As regras:',
      ),
      ul(
        'quem tem menos de 12 anos ou 60 anos ou mais paga meia-entrada (metade do preço inteiro);',
        'as outras pessoas pagam o ingresso inteiro;',
        'às quartas-feiras, todo mundo paga meia-entrada, com qualquer idade.',
      ),
      h2('O que escrever'),
      p(
        'Explique em português, com as suas palavras e **sem código**, como o programa funcionaria. Sua resposta precisa ter:',
      ),
      ol(
        'As **entradas**: que dados o programa recebe e de que tipo é cada um (número, texto, lista).',
        'Os **passos em ordem**, do começo até o valor final.',
        'As **decisões** (o que depende de um "se") e a **repetição** (o que é feito para cada pessoa).',
        'As **funções** que você criaria, dizendo o que cada uma recebe e o que devolve.',
      ),
      tip(
        'Teste o seu plano com um exemplo antes de enviar: idades 8, 30 e 65, ingresso a R$ 40, em um sábado. O total certo é R$ 80. Se o seu passo a passo chega a esse valor, ele está no caminho.',
      ),
    ],
    aiPrompt: {
      promptText:
        'Descreva em português, sem escrever código, o algoritmo do caixa do cinema. O programa recebe a idade de cada pessoa de um grupo, o preço do ingresso inteiro e o dia da semana, e responde o valor total a pagar. Regras: menores de 12 anos e pessoas com 60 anos ou mais pagam meia-entrada (metade do preço); as demais pagam inteira; às quartas-feiras todos pagam meia. Sua resposta deve dizer: (1) quais são as entradas e o tipo de cada uma; (2) os passos em ordem até o valor final; (3) onde há decisões e onde há repetição; (4) que funções você criaria, com o que cada uma recebe e devolve.',
      graderNotes:
        'Quem responde é um iniciante concluindo um curso introdutório de lógica de programação com JavaScript (variáveis, condicionais, laços, arrays, objetos e funções). Espera-se um texto de 80 a 250 palavras, corrido ou em lista numerada, sem código. Não se exige vocabulário técnico preciso: importa que os passos sejam claros, estejam em uma ordem que funciona e cheguem ao valor correto. Exemplo de conferência: idades 8, 30 e 65, ingresso de R$ 40, em um sábado, total de R$ 80 (20 + 40 + 20); em uma quarta-feira, total de R$ 60.',
      passThreshold: 60,
      rubric: [
        rubric.minWords('Resposta desenvolvida (pelo menos 60 palavras)', 60),
        rubric.any('Diz quais são as entradas do programa', [
          'entradas',
          'parâmetro',
          'parametro',
          'parâmetros',
          'parametros',
          'recebe',
          'dados de entrada',
        ]),
        rubric.any('Aponta as decisões', [
          'se ',
          ' if ',
          'senão',
          'senao',
          'caso contrário',
          'caso contrario',
          'decisão',
          'decisao',
          'condição',
          'condicao',
        ]),
        rubric.any('Aponta a repetição', [
          'para cada',
          'repet',
          'laço',
          'laco',
          'percorr',
          'for...of',
          ' for ',
        ]),
        rubric.any('Propõe funções', [
          'função',
          'funcao',
          'funções',
          'funcoes',
        ]),
        rubric.llm(
          'Os passos estão em ordem e chegam ao valor correto',
          'Avalie se os passos descritos, na ordem apresentada, chegam ao total correto: para cada pessoa, decidir o preço pela idade (meia para menores de 12 e para quem tem 60 ou mais, inteira para os demais), tratar a quarta-feira (meia para todos), somar os valores e devolver o total. Aceite formas diferentes de organizar a solução, desde que o resultado esteja certo para o exemplo de conferência do contexto. Não aprove passos vagos, como "calcular o preço" sem dizer como, nem regras trocadas (por exemplo, meia para menores de 18).',
          ['idade', 'meia', 'quarta', 'soma', 'total', 'metade'],
          3,
        ),
        rubric.llm(
          'Divide a solução em funções pequenas, cada uma com uma tarefa',
          'Avalie se a resposta propõe pelo menos duas funções com tarefas diferentes (por exemplo, uma que decide o preço de uma pessoa e outra que soma os preços do grupo) e se diz o que cada uma recebe e o que devolve. Não aprove uma única função que faz tudo, nem uma lista de nomes de funções sem explicar o papel de cada uma.',
          ['func', 'receb', 'devolv', 'calcul'],
          2,
        ),
      ],
      samples: {
        good: `Entradas: o programa recebe uma lista com as idades das pessoas do grupo (números), o preço do ingresso inteiro (número) e o dia da semana (texto).

Passos:
1. Começo com um total igual a zero.
2. Para cada idade da lista, descubro quanto aquela pessoa paga.
3. Se o dia for quarta, a pessoa paga meia, que é a metade do preço inteiro.
4. Senão, se a idade for menor que 12 ou maior ou igual a 60, ela também paga meia.
5. Caso contrário, paga o preço inteiro.
6. Somo o valor dessa pessoa ao total.
7. Quando a lista acabar, devolvo o total.

Funções: eu criaria duas. A função precoDoIngresso recebe a idade, o preço inteiro e o dia, e devolve quanto aquela pessoa paga. É nela que ficam as decisões. A função totalDoGrupo recebe a lista de idades, o preço inteiro e o dia, faz a repetição chamando precoDoIngresso para cada pessoa e devolve a soma.

Conferindo com idades 8, 30 e 65 e ingresso de 40 em um sábado: 20 + 40 + 20 = 80.`,
        weak: 'Eu faria um if para ver a idade da pessoa e dar o desconto de meia. Na quarta todo mundo paga meia também. No final mostro o total.',
      },
    },
  }),
);

export default course({
  slug: 'programming-logic-with-javascript',
  title: 'Lógica de Programação com JavaScript',
  description:
    'Aprenda a programar do zero. Em lições curtas você entende como um computador segue instruções e escreve suas primeiras funções em JavaScript: variáveis, decisões, repetições, listas e objetos, sempre praticando com exercícios corrigidos na hora.',
  difficulty: 1,
  categories: ['programming'],
  audience:
    'Quem nunca programou, ou tentou e travou. Não exige conhecimento prévio além de usar um computador ou celular.',
  outcomes: [
    'Transformar um problema em uma sequência de passos (algoritmo) antes de escrever código.',
    'Escrever funções em JavaScript com variáveis, condicionais e laços.',
    'Trabalhar com textos, listas (arrays) e objetos.',
    'Ler mensagens de erro e investigar por que um código não faz o que deveria.',
  ],
  modules: [
    primeirosPassos,
    tomandoDecisoes,
    repetindoTarefas,
    listasEObjetos,
    pensandoComoDev,
  ],
});
