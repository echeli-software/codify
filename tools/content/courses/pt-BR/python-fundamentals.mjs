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
} from '../../lib/blocks.mjs';

// ─── Módulo 1 — Do JavaScript ao Python ────────────────────────────────────

const doJavascriptAoPython = module(
  'Do JavaScript ao Python',
  'As ideias que você já conhece (variáveis, tipos, funções e textos) escritas do jeito do Python: indentação, def e f-strings.',

  reading({
    title: 'Por que Python e como ele se parece',
    minutes: 5,
    teaches: ['py.basic-syntax'],
    requires: ['prog.algorithm', 'js.functions'],
    content: [
      h2('Você já sabe programar; agora muda o sotaque'),
      p(
        'Variáveis, condições, laços e funções continuam sendo as mesmas ideias que você aprendeu com JavaScript. O que muda no Python é a forma de escrever. Compare a mesma função nas duas linguagens:',
      ),
      code(
        'javascript',
        `function saudacao(nome) {
  if (nome === "") {
    return "Olá, visitante!";
  }
  return "Olá, " + nome + "!";
}

console.log(saudacao("Bia")); // Olá, Bia!`,
      ),
      code(
        'python',
        `def saudacao(nome):
    if nome == "":
        return "Olá, visitante!"
    return "Olá, " + nome + "!"

print(saudacao("Bia"))  # Olá, Bia!`,
      ),
      p(
        'Dá para ler a versão em Python sem nunca ter visto a linguagem, e essa é a fama dela: código que parece texto. É um dos motivos de o Python ser tão usado em análise de dados, automação de tarefas, inteligência artificial e no back-end de sites.',
      ),
      h2('O que mudou'),
      ul(
        'Não há chaves. Um bloco começa depois de **dois-pontos** e é formado pelas linhas **indentadas**, isto é, recuadas para a direita.',
        'Não há ponto e vírgula. Cada instrução termina no fim da linha.',
        'A condição do `if` dispensa os parênteses.',
        '`print` faz o papel do `console.log`.',
        'Comentários começam com `#` em vez de `//`.',
      ),
      h2('Indentação é regra, não enfeite'),
      p(
        'No JavaScript o recuo é só organização: quem manda são as chaves. No Python o recuo **é** a estrutura. A convenção é usar **4 espaços** por nível, e todas as linhas de um mesmo bloco precisam ter o mesmo recuo.',
      ),
      code(
        'python',
        `idade = 20
if idade >= 18:
    print("Pode entrar")
    print("Bom show!")
print("Próximo!")`,
      ),
      p(
        'As duas linhas recuadas só rodam quando a condição é verdadeira. A última voltou para a margem, então está fora do `if` e roda sempre.',
      ),
      warn(
        'Recuo faltando ou sobrando interrompe o programa com `IndentationError`. Já uma linha recuada no bloco errado não dá erro nenhum: só muda o que o programa faz. Confira a margem esquerda com atenção.',
      ),
      h2('Nomes em snake_case'),
      p(
        'Em vez do camelCase (`precoTotal`), a convenção do Python é o **snake_case**: tudo em minúsculas, com as palavras separadas por sublinhado, como `preco_total` e `calcular_frete`.',
      ),
      code(
        'python',
        `saldo = 50
if saldo > 100:
    print("Cliente ouro")
print("Obrigado!")`,
      ),
      quiz({
        question: 'O que o código acima mostra?',
        options: [
          'Cliente ouro e, na linha seguinte, Obrigado!',
          'Nada',
          'Obrigado!',
          'Um IndentationError',
        ],
        correct: 2,
        hint: 'Quais linhas de print pertencem ao if? Olhe a margem esquerda de cada uma e depois teste a condição com o saldo dado.',
        explanation:
          'A condição é falsa (50 não é maior que 100), então a linha recuada é pulada. O último `print` está na margem, fora do `if`, e roda de qualquer jeito.',
      }),
      quiz({
        kind: 'multiple',
        question: 'Quais afirmações sobre a escrita do Python são verdadeiras?',
        options: [
          'O bloco de um `if` é definido pelo recuo das linhas',
          'Toda instrução precisa terminar com ponto e vírgula',
          'Comentários começam com `#`',
          'A convenção para nomes é o snake_case, como `valor_total`',
        ],
        correct: [0, 2, 3],
        hint: 'Confronte cada afirmação com os códigos da lição: como as linhas terminam, o que mostra onde um bloco acaba, como se escrevem anotações e nomes?',
        explanation:
          'O recuo delimita os blocos, `#` abre um comentário e os nomes seguem o snake_case. O ponto e vírgula não é usado: a instrução acaba no fim da linha.',
      }),
    ],
  }),

  reading({
    title: 'Tipos e variáveis',
    minutes: 6,
    teaches: ['py.types'],
    requires: [
      'py.basic-syntax',
      'js.basic-types',
      'js.variables',
      'js.arithmetic-operators',
    ],
    content: [
      h2('Criar uma variável é só atribuir'),
      p(
        'No Python não existe `let` nem `const`. A variável nasce na primeira vez que recebe um valor e pode receber outro depois:',
      ),
      code(
        'python',
        `produto = "Pão de queijo"
preco = 4.5
quantidade = 3
quantidade = quantidade + 1
print(quantidade)  # 4`,
      ),
      p(
        'Como não há `const`, quem avisa que um valor não deve mudar é o nome: por convenção, constantes são escritas em maiúsculas, como `TAXA_DE_ENTREGA = 8`.',
      ),
      h2('Os tipos básicos'),
      table(
        ['Tipo', 'O que guarda', 'Exemplos'],
        ['`int`', 'Números inteiros', '`42`, `-7`'],
        ['`float`', 'Números com casas decimais', '`4.5`, `0.25`'],
        ['`str`', 'Texto', '`"Recife"`'],
        ['`bool`', 'Verdadeiro ou falso', '`True`, `False`'],
        ['`NoneType`', 'Ausência de valor', '`None`'],
      ),
      p(
        "Três diferenças para o JavaScript: o `number` se divide em `int` e `float`; `True` e `False` começam com **maiúscula**; e `None` ocupa o lugar de `null` e `undefined`. Para descobrir o tipo de um valor, use `type`: `type(4.5)` responde `<class 'float'>`.",
      ),
      h2('O Python não converte por conta própria'),
      p(
        'No JavaScript, `"5" + 2` vira `"52"`. No Python a mesma conta para o programa com `TypeError`: texto e número não se misturam sem você pedir. A conversão é explícita, com `int()`, `float()` e `str()`:',
      ),
      code(
        'python',
        `idade = int("18")       # 18
altura = float("1.75")  # 1.75
texto = str(2026)       # "2026"
print(int(9.99))        # 9: int() corta a parte decimal, não arredonda`,
      ),
      h2('Três operadores novos'),
      p(
        'Soma, subtração, multiplicação e resto (`%`) funcionam como você conhece. As novidades estão na divisão e na potência:',
      ),
      code(
        'python',
        `print(7 / 2)    # 3.5   divisão: o resultado é sempre float
print(8 / 2)    # 4.0
print(7 // 2)   # 3     divisão inteira: quantas vezes o 2 cabe no 7
print(7 % 2)    # 1     resto: quanto sobra
print(2 ** 10)  # 1024  potência`,
      ),
      tip(
        'O par `//` e `%` resolve os problemas de "quantos cabem e quanto sobra": 135 minutos são `135 // 60` horas e `135 % 60` minutos, ou seja, 2 horas e 15 minutos.',
      ),
      quiz({
        question: 'Quanto valem `17 // 5` e `17 / 5`, nessa ordem?',
        options: ['3 e 3.4', '3.4 e 3', '2 e 3.4', '3 e 3'],
        correct: 0,
        hint: 'Um operador conta quantas vezes inteiras o 5 cabe no 17; o outro mantém as casas decimais. Veja qual é qual e respeite a ordem pedida.',
        explanation:
          '`//` é a divisão inteira: o 5 cabe 3 vezes no 17. `/` é a divisão comum, que sempre devolve um float: 3.4. O 2 seria o resto, calculado com `%`.',
      }),
      quiz({
        kind: 'match',
        question: 'Ligue cada expressão ao tipo do seu resultado.',
        pairs: [
          ['10 / 2', 'float'],
          ['10 // 2', 'int'],
          ['str(10)', 'str'],
          ['10 > 2', 'bool'],
        ],
        distractors: ['number'],
        hint: 'Olhe para o operador, não para o fato de a conta ser exata: uma barra e duas barras não devolvem o mesmo tipo. E uma comparação, responde o quê?',
        explanation:
          'A divisão com `/` sempre devolve float (5.0), mesmo quando a conta é exata; `//` entre inteiros devolve int (5); `str()` converte para texto; e uma comparação resulta em `True` ou `False`. O tipo `number` é do JavaScript.',
      }),
    ],
  }),

  reading({
    title: 'Funções com def',
    minutes: 6,
    teaches: ['py.functions'],
    requires: ['py.types', 'js.functions'],
    content: [
      h2('De function para def'),
      code(
        'javascript',
        `function calcularFrete(distancia) {
  return 5 + distancia * 2;
}`,
      ),
      code(
        'python',
        `def calcular_frete(distancia):
    return 5 + distancia * 2

print(calcular_frete(10))  # 25`,
      ),
      p(
        'A palavra `function` vira `def`, as chaves viram dois-pontos e recuo, e o nome segue o snake_case. Parâmetros, argumentos e `return` funcionam do jeito que você já conhece.',
      ),
      h2('Parâmetros com valor padrão'),
      p(
        'Um parâmetro pode nascer com um valor de reserva, usado quando a chamada não informa aquele argumento:',
      ),
      code(
        'python',
        `def calcular_frete(distancia, taxa_fixa=5):
    return taxa_fixa + distancia * 2

print(calcular_frete(10))     # 25: taxa_fixa ficou com o padrão
print(calcular_frete(10, 0))  # 20: o 0 substituiu o padrão`,
      ),
      p(
        'Os parâmetros com padrão ficam sempre **depois** dos obrigatórios. Na chamada, você também pode passar um argumento pelo nome, o que deixa claro o que cada valor significa:',
      ),
      code('python', 'print(calcular_frete(3, taxa_fixa=8))  # 14'),
      h2('Sem return, a função devolve None'),
      code(
        'python',
        `def avisar(nome):
    print("Pedido pronto, " + nome)

resultado = avisar("Leo")  # mostra: Pedido pronto, Leo
print(resultado)           # None`,
      ),
      p(
        'A função mostrou a mensagem, mas não entregou valor nenhum para quem chamou. No JavaScript o resultado seria `undefined`; no Python é `None`. Quando um `None` aparecer onde você esperava um número, procure o `return` que faltou.',
      ),
      info(
        'Nos exercícios deste curso você completa uma função. Os testes comparam o valor **devolvido** com `return`; o que é mostrado com `print` não conta. O código inicial traz a palavra `pass`, que não faz nada: ela só ocupa o lugar do corpo, porque um bloco vazio é erro no Python. Apague-a ao escrever a sua solução.',
      ),
      code(
        'python',
        `def preco_final(preco, desconto=10):
    return preco - desconto

print(preco_final(80) + preco_final(50, 5))`,
      ),
      quiz({
        question: 'O que o código acima mostra?',
        options: ['110', '115', '130', 'Um TypeError'],
        correct: 1,
        hint: 'Resolva cada chamada separadamente. Quanto é descontado quando só o preço é informado, e quanto quando chega um segundo argumento?',
        explanation:
          'Na primeira chamada o desconto fica com o padrão: 80 − 10 = 70. Na segunda, o 5 substitui o padrão: 50 − 5 = 45. A soma é 115.',
      }),
      code(
        'python',
        `def dobro(n):
    n * 2

print(dobro(4))`,
      ),
      quiz({
        question: 'E este código, o que mostra?',
        options: ['8', '4', 'Um erro de sintaxe', 'None'],
        correct: 3,
        hint: 'Pense no que dobro(4) entrega para o print, não no que ela calcula por dentro. O que acontece com o resultado da linha do corpo?',
        explanation:
          'A função calcula `n * 2`, mas não devolve o resultado: falta o `return`. Toda função que termina sem `return` devolve `None`.',
      }),
    ],
  }),

  exercise({
    title: 'O troco da máquina',
    minutes: 6,
    practices: ['py.functions', 'py.types'],
    content: [
      p(
        'Uma máquina de salgadinhos devolve o troco com o **menor número de peças**: primeiro notas de 5 reais, depois moedas de 1 real para o que sobrar.',
      ),
      p(
        'Complete `change_pieces` para devolver quantas peças a máquina entrega (notas mais moedas). O parâmetro `nota` permite trocar o valor da nota e vale 5 quando não é informado. O troco é sempre um número inteiro de reais.',
      ),
      code(
        'python',
        `change_pieces(13)      # 5  (2 notas de 5 + 3 moedas)
change_pieces(13, 10)  # 4  (1 nota de 10 + 3 moedas)`,
      ),
      tip(
        '`//` conta quantas notas cabem; `%` diz quanto sobra para as moedas.',
      ),
    ],
    exercise: {
      language: 'python',
      entryFunction: 'change_pieces',
      starterCode: `def change_pieces(change, bill=5):
    # devolva o total de notas e moedas de 1 real que formam o troco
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
        test('troco de 13 reais: 2 notas e 3 moedas', [13], 5),
        test('troco de 13 reais com notas de 10', [13, 10], 4),
      ],
      hiddenTests: [
        test('troco exato em notas', [20], 4),
        test('troco menor que uma nota', [4], 4),
        test('sem troco', [0], 0),
        test('notas de 2 reais', [7, 2], 4),
        test('troco grande', [99], 23),
      ],
    },
  }),

  reading({
    title: 'Textos e f-strings',
    minutes: 6,
    teaches: ['py.strings'],
    requires: ['py.types', 'js.strings'],
    content: [
      h2('Aspas simples ou duplas'),
      p(
        'No Python, `"Bia"` e `\'Bia\'` são a mesma string. Escolha um estilo e deixe o outro para quando o texto tiver aspas dentro: `"copo d\'água"`.',
      ),
      h2('f-strings: o texto com lacunas'),
      p(
        'Montar frases com `+` cansa, e no Python ainda exige converter cada número com `str()`. A **f-string** resolve: coloque um `f` antes das aspas e escreva variáveis ou contas dentro de chaves.',
      ),
      code(
        'python',
        `nome = "Bia"
itens = 3
preco = 4.5

print(f"{nome} pediu {itens} pães de queijo")
# Bia pediu 3 pães de queijo

print(f"Total: R$ {itens * preco:.2f}")
# Total: R$ 13.50`,
      ),
      p(
        'Tudo o que está entre chaves é calculado e encaixado no texto, sem conversão manual. O `:.2f` depois da conta é um formato opcional: mostra o número com duas casas decimais, ótimo para valores em dinheiro.',
      ),
      h2('Tamanho e métodos'),
      p(
        'O tamanho não é uma propriedade como o `.length` do JavaScript: é a função `len`. Já as transformações são métodos, chamados com ponto:',
      ),
      code(
        'python',
        `cidade = "  são paulo "
print(len(cidade))             # 12
print(cidade.strip())          # "são paulo": sem espaços nas pontas
print(cidade.strip().upper())  # "SÃO PAULO"
print("BIA".lower())           # "bia"
print("30-11-2026".replace("-", "/"))  # "30/11/2026"`,
      ),
      warn(
        'Strings são imutáveis: os métodos devolvem um texto **novo** e o original continua igual. Para ficar com o resultado, guarde-o: `cidade = cidade.strip()`.',
      ),
      h2('Esse trecho está no texto?'),
      p(
        'O operador `in` responde `True` ou `False` conforme um texto apareça dentro de outro. A negação é `not in`.',
      ),
      code(
        'python',
        `email = "bia@exemplo.com"
print("@" in email)      # True
print("gmail" in email)  # False
print(" " not in email)  # True`,
      ),
      code(
        'python',
        `produto = "café"
qtd = 2
print(f"{qtd} x {produto.upper()} = {qtd * 6} reais")`,
      ),
      quiz({
        question: 'O que o código acima mostra?',
        options: [
          '{qtd} x {produto.upper()} = {qtd * 6} reais',
          '2 x café = 12 reais',
          '2 x CAFÉ = 12 reais',
          '2 x CAFÉ = 26 reais',
        ],
        correct: 2,
        hint: 'Resolva um par de chaves por vez: o que o f antes das aspas faz com elas, o que upper() devolve e o que o * faz com dois números?',
        explanation:
          'Em uma f-string, cada par de chaves é calculado: `qtd` vale 2, `produto.upper()` devolve "CAFÉ" e `qtd * 6` é a conta 2 × 6 = 12. Sem o `f` antes das aspas, as chaves apareceriam no texto como estão.',
      }),
      code(
        'python',
        `nome = "  Ana "
nome.strip()
print(len(nome))`,
      ),
      quiz({
        question: 'E este código, o que mostra?',
        options: ['3', '6', '5', 'Um erro'],
        correct: 1,
        hint: 'Strings são imutáveis. Para onde foi o resultado de strip() na segunda linha? Conte os caracteres do que nome guarda no final.',
        explanation:
          '`strip()` devolve um texto novo, mas a segunda linha não guarda esse resultado. `nome` continua com os 6 caracteres originais: dois espaços, "Ana" e mais um espaço.',
      }),
    ],
  }),

  exercise({
    title: 'Crachá do evento',
    minutes: 6,
    practices: ['py.strings', 'py.functions'],
    content: [
      p(
        'Os crachás de um evento são impressos a partir de um formulário em que cada pessoa digita do seu jeito. Complete `badge` para devolver o texto no formato `NOME - Cargo`:',
      ),
      ul(
        'o nome em maiúsculas;',
        'o cargo como foi digitado;',
        'nome e cargo sem espaços sobrando no começo e no fim.',
      ),
      code('python', 'badge("  Ana Silva ", "Dev")  # "ANA SILVA - Dev"'),
      tip(
        'Entre o nome e o cargo vai um hífen com um espaço de cada lado. Uma f-string monta isso em uma linha.',
      ),
    ],
    exercise: {
      language: 'python',
      entryFunction: 'badge',
      starterCode: `def badge(name, role):
    # devolva o texto no formato "NOME - Cargo"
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
          'nome com espaços nas pontas',
          ['  Ana Silva ', 'Dev'],
          'ANA SILVA - Dev',
        ),
        test('nome já em maiúsculas', ['CAIO', 'Designer'], 'CAIO - Designer'),
      ],
      hiddenTests: [
        test(
          'nome com acento',
          ['joão conceição', 'Data Analyst'],
          'JOÃO CONCEIÇÃO - Data Analyst',
        ),
        test('cargo com espaços nas pontas', ['Bia', '  QA  '], 'BIA - QA'),
        test(
          'o cargo mantém maiúsculas e minúsculas',
          ['li', 'Tech Lead'],
          'LI - Tech Lead',
        ),
        test(
          'espaços nas pontas do nome e do cargo',
          [' maria clara ', ' Product Owner'],
          'MARIA CLARA - Product Owner',
        ),
      ],
    },
  }),

  quizLesson({
    title: 'Revisão: JavaScript x Python',
    minutes: 6,
    practices: ['py.basic-syntax', 'py.types', 'py.functions', 'py.strings'],
    content: [
      p(
        'Seis perguntas para conferir se a troca de sotaque está firme. Nas que têm código, acompanhe linha por linha antes de responder.',
      ),
      quiz({
        kind: 'match',
        question: 'Ligue cada trecho de JavaScript ao equivalente em Python.',
        pairs: [
          ['console.log(x)', 'print(x)'],
          ['texto.length', 'len(texto)'],
          ['null', 'None'],
          ['// revisar depois', '# revisar depois'],
          ['function somar(a, b) { … }', 'def somar(a, b):'],
        ],
        distractors: ['texto.len()'],
        hint: 'Para o tamanho, pense se o Python usa uma função que recebe o texto ou um método chamado nele. Para os demais, lembre os símbolos e as palavras-chave das lições.',
        explanation:
          '`print` mostra valores, o tamanho vem da função `len` (não de uma propriedade nem de um método), a ausência de valor é `None`, comentários usam `#` e funções nascem com `def` e dois-pontos.',
      }),
      code(
        'python',
        `def total(preco, quantidade=1):
    return preco * quantidade

print(total(8) + total(5, 2))`,
      ),
      quiz({
        question: 'O que o código acima mostra?',
        options: ['13', '26', '18', 'Um TypeError'],
        correct: 2,
        hint: 'Uma das duas chamadas informa só o preço. Que quantidade a função usa nesse caso? Resolva cada chamada e depois some.',
        explanation:
          '`total(8)` usa a quantidade padrão: 8 × 1 = 8. `total(5, 2)` substitui o padrão: 5 × 2 = 10. A soma é 18.',
      }),
      quiz({
        question:
          'Em uma van cabem 9 pessoas. Qual expressão diz quantas vans saem lotadas com 40 pessoas?',
        options: ['40 / 9', '40 % 9', '40 ** 9', '40 // 9'],
        correct: 3,
        hint: 'Só contam as vans cheias. Lembre o que cada operador devolve: uma potência, uma sobra, um número com casas decimais ou uma contagem inteira.',
        explanation:
          '`//` é a divisão inteira: o 9 cabe 4 vezes no 40. `40 % 9` daria as 4 pessoas que sobram, `/` daria um float com casas decimais e `**` é potência.',
      }),
      code(
        'python',
        `def boas_vindas(nome):
print(f"Oi, {nome}!")`,
      ),
      quiz({
        question: 'Por que o código acima não roda?',
        options: [
          'Falta ponto e vírgula no fim das linhas',
          'O corpo da função precisa estar indentado',
          'Uma f-string não aceita variáveis entre chaves',
          'Faltou o `return`',
        ],
        correct: 1,
        hint: 'A primeira linha está certa e termina com dois-pontos. A partir dali, como o Python sabe quais linhas pertencem à função?',
        explanation:
          'Depois dos dois-pontos, o Python espera um bloco recuado. Com o `print` na margem, a função fica sem corpo e o programa para com `IndentationError`. Função sem `return` é permitida: ela só devolve `None`.',
      }),
      quiz({
        kind: 'multiple',
        question: 'Quais expressões resultam em `True`?',
        options: [
          '"sol" in "girassol"',
          'len("oi ") == 2',
          '" Rio ".strip() == "Rio"',
          '"Ana".upper() == "ana"',
        ],
        correct: [0, 2],
        hint: 'Resolva cada expressão caractere por caractere. Um espaço conta como caractere? Maiúsculas fazem diferença em uma comparação?',
        explanation:
          '"sol" aparece dentro de "girassol" e `strip()` remove os espaços das pontas. Já `len("oi ")` é 3, porque o espaço conta, e `upper()` devolve "ANA", que é diferente de "ana".',
      }),
      quiz({
        question:
          'Sendo `idade = 30`, qual linha mostra `Tenho 30 anos` sem dar erro?',
        options: [
          'print(f"Tenho {idade} anos")',
          'print("Tenho " + idade + " anos")',
          'print("Tenho {idade} anos")',
          'print(f"Tenho idade anos")',
        ],
        correct: 0,
        hint: 'Confira duas coisas em cada linha: o que faz o Python trocar um nome dentro das aspas pelo seu valor, e se o + consegue juntar texto e número.',
        explanation:
          'A f-string precisa do `f` antes das aspas e da variável entre chaves. Juntar texto e número com `+` dá `TypeError`, porque o Python não converte tipos por conta própria.',
      }),
    ],
  }),
);

// ─── Módulo 2 — Controlando o fluxo ────────────────────────────────────────

const controlandoOFluxo = module(
  'Controlando o fluxo',
  'Decisões e repetições com a escrita do Python, e a primeira ferramenta que o JavaScript não tem igual: o fatiamento.',

  reading({
    title: 'if, elif e else',
    minutes: 6,
    teaches: ['py.conditionals'],
    requires: ['py.basic-syntax', 'js.conditionals', 'js.logical-operators'],
    content: [
      h2('A mesma decisão, outra escrita'),
      code(
        'javascript',
        `if (nota >= 9) {
  conceito = "A";
} else if (nota >= 7) {
  conceito = "B";
} else {
  conceito = "C";
}`,
      ),
      code(
        'python',
        `nota = 7.5

if nota >= 9:
    conceito = "A"
elif nota >= 7:
    conceito = "B"
else:
    conceito = "C"

print(conceito)  # B`,
      ),
      p(
        '`else if` encolhe para `elif` e cada ramo termina em dois-pontos. Como no JavaScript, o teste vai de cima para baixo e só o **primeiro** ramo verdadeiro é executado.',
      ),
      p(
        'Os comparadores são `==`, `!=`, `<`, `<=`, `>` e `>=`. Não existe `===`: como o Python não converte tipos por conta própria, `"7" == 7` já é `False`.',
      ),
      h2('and, or, not'),
      p(
        'Os operadores lógicos são palavras: `&&` vira `and`, `||` vira `or` e `!` vira `not`.',
      ),
      code(
        'python',
        `idade = 16
com_responsavel = True

if idade >= 18 or com_responsavel:
    print("Entrada liberada")

if not com_responsavel:
    print("Chame um responsável")`,
      ),
      h2('Comparação encadeada'),
      p(
        'Para saber se um valor está em um intervalo, o Python aceita a escrita da matemática:',
      ),
      code(
        'python',
        `temperatura = 24
if 18 <= temperatura <= 26:
    print("Clima agradável")`,
      ),
      p(
        'É o mesmo que `18 <= temperatura and temperatura <= 26`, só que mais fácil de ler.',
      ),
      h2('Valores que contam como falso'),
      p(
        'Uma condição não precisa ser um `bool`. O Python trata como falsos: `False`, `None`, o número `0`, o texto vazio `""` e qualquer coleção vazia. Todo o resto conta como verdadeiro.',
      ),
      code(
        'python',
        `nome = ""
if not nome:
    print("Preencha o seu nome")`,
      ),
      warn(
        'Pegadinha para quem vem do JavaScript: lá um array vazio conta como verdadeiro; no Python uma lista vazia conta como **falso**.',
      ),
      code(
        'python',
        `pontos = 85
if pontos >= 50:
    nivel = "bronze"
elif pontos >= 80:
    nivel = "ouro"
else:
    nivel = "iniciante"
print(nivel)`,
      ),
      quiz({
        question: 'O que o código acima mostra?',
        options: ['ouro', 'iniciante', 'bronze e depois ouro', 'bronze'],
        correct: 3,
        hint: 'Siga os testes de cima para baixo com 85. O que acontece com o resto da cadeia quando um deles é verdadeiro?',
        explanation:
          'Só o primeiro ramo verdadeiro roda. Como 85 já passa em `pontos >= 50`, o `elif` nem é testado. Para o código funcionar como esperado, o teste mais exigente (80) deveria vir primeiro.',
      }),
      quiz({
        question:
          'Qual condição é verdadeira apenas quando `hora` está entre 8 e 18, incluindo o 8 e o 18?',
        options: [
          '8 < hora < 18',
          '8 <= hora or hora <= 18',
          '8 <= hora <= 18',
          'hora >= 8 and <= 18',
        ],
        correct: 2,
        hint: 'Experimente 8, 18 e também 20 em cada condição: quais deveriam passar e quais não? Depois veja se toda comparação tem algo dos dois lados.',
        explanation:
          'A comparação encadeada com `<=` inclui as duas pontas. Com `<` o 8 e o 18 ficariam de fora; com `or` qualquer hora passaria, porque todo número é maior que 8 ou menor que 18; e a última opção é erro de sintaxe, pois falta repetir `hora`.',
      }),
    ],
  }),

  exercise({
    title: 'Fila da vacinação',
    minutes: 6,
    practices: ['py.conditionals', 'py.functions'],
    content: [
      p(
        'Um posto de saúde organiza a fila da vacinação por faixa etária. Complete `age_group` para devolver, a partir da idade em anos:',
      ),
      ul(
        '`"criança"` para menos de 12 anos;',
        '`"adolescente"` de 12 a 17 anos;',
        '`"adulto"` de 18 a 59 anos;',
        '`"idoso"` a partir de 60 anos.',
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
    # devolva "child", "teen", "adult" ou "senior"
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
        test('8 anos é criança', [8], 'child'),
        test('35 anos é adulto', [35], 'adult'),
      ],
      hiddenTests: [
        test('recém-nascido é criança', [0], 'child'),
        test('12 anos já é adolescente', [12], 'teen'),
        test('17 anos ainda é adolescente', [17], 'teen'),
        test('18 anos já é adulto', [18], 'adult'),
        test('59 anos ainda é adulto', [59], 'adult'),
        test('60 anos já é idoso', [60], 'senior'),
      ],
    },
  }),

  reading({
    title: 'for, range e while',
    minutes: 6,
    teaches: ['py.loops'],
    requires: ['py.conditionals', 'js.for', 'js.while'],
    content: [
      h2('O for percorre uma sequência'),
      p(
        'O `for` do Python entrega um item da sequência a cada volta. Um texto, por exemplo, é uma sequência de caracteres:',
      ),
      code(
        'python',
        `for letra in "Oi!":
    print(letra)
# O
# i
# !`,
      ),
      h2('range: uma sequência de números'),
      p(
        'E o `for (let i = 0; i < 5; i++)` do JavaScript? Não existe aqui. Para contar, você percorre um `range`:',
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
        '`range(fim)` começa em 0 e para **antes** de `fim`.',
        '`range(inicio, fim)` começa em `inicio`; o `fim` continua de fora.',
        '`range(inicio, fim, passo)` anda de `passo` em `passo`. Com passo negativo, conta para trás.',
      ),
      h2('Acumulando um resultado'),
      code(
        'python',
        `total = 0
for numero in range(1, 101):
    total += numero
print(total)  # 5050`,
      ),
      p(
        '`total += numero` é o atalho de `total = total + numero`. Os atalhos `++` e `--` não existem no Python: escreva `+= 1` e `-= 1`.',
      ),
      h2('while, break e continue'),
      p(
        'O `while` repete enquanto a condição for verdadeira, como no JavaScript. `break` encerra o laço na hora e `continue` pula para a próxima volta; os dois valem também dentro do `for`.',
      ),
      code(
        'python',
        `saldo = 100
meses = 0
while saldo < 150:
    saldo += 20
    meses += 1
print(meses)  # 3

for numero in range(1, 10):
    if numero % 2 == 0:
        continue   # pula os pares
    if numero > 5:
        break      # encerra ao passar de 5
    print(numero)  # mostra 1, 3 e 5`,
      ),
      quiz({
        question: 'Quais números `range(2, 11, 3)` produz?',
        options: [
          '2, 5, 8, 11',
          '2, 5, 8',
          '3, 6, 9',
          '2, 3, 4 e assim até 10',
        ],
        correct: 1,
        hint: 'Os três números são início, fim e passo. Escreva a sequência e pergunte-se se o próprio fim pode fazer parte dela.',
        explanation:
          'Começa em 2 e anda de 3 em 3: 2, 5, 8. O próximo seria 11, mas o fim nunca entra na sequência.',
      }),
      code(
        'python',
        `soma = 0
for n in range(1, 5):
    if n == 3:
        continue
    soma += n
print(soma)`,
      ),
      quiz({
        question: 'O que o código acima mostra?',
        options: ['7', '10', '3', '12'],
        correct: 0,
        hint: 'Anote os valores que n assume em range(1, 5). Depois veja o que o continue faz com o resto da volta quando o if é verdadeiro.',
        explanation:
          '`range(1, 5)` produz 1, 2, 3 e 4. Quando `n` vale 3, o `continue` pula a soma daquela volta. Sobram 1 + 2 + 4 = 7.',
      }),
    ],
  }),

  exercise({
    title: 'Soma dos múltiplos',
    minutes: 7,
    practices: ['py.loops', 'py.conditionals'],
    content: [
      p(
        'Complete `sum_of_multiples` para devolver a soma de todos os números inteiros positivos **menores que** `n` que são múltiplos de 3 ou de 5.',
      ),
      code(
        'python',
        `sum_of_multiples(10)  # 23  (3 + 5 + 6 + 9)
sum_of_multiples(6)   # 8   (3 + 5)`,
      ),
      tip(
        'Um número é múltiplo de 3 quando o resto da divisão por 3 é zero. Um número que é múltiplo dos dois, como o 15, entra na soma uma vez só.',
      ),
    ],
    exercise: {
      language: 'python',
      entryFunction: 'sum_of_multiples',
      starterCode: `def sum_of_multiples(n):
    # some os múltiplos de 3 ou de 5 que são menores que n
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
        test('abaixo de 10: 3 + 5 + 6 + 9', [10], 23),
        test('abaixo de 6: 3 + 5', [6], 8),
      ],
      hiddenTests: [
        test('o próprio n fica de fora', [15], 45),
        test('múltiplo de 3 e de 5 conta uma vez só', [16], 60),
        test('n igual a zero', [0], 0),
        test('nenhum múltiplo abaixo de 3', [3], 0),
        test('n negativo', [-5], 0),
        test('abaixo de 1000', [1000], 233168),
      ],
    },
  }),

  reading({
    title: 'Fatiamento de textos',
    minutes: 7,
    teaches: ['py.slicing'],
    requires: ['py.strings', 'py.loops'],
    content: [
      h2('Índices, inclusive negativos'),
      code(
        'python',
        `fruta = "abacaxi"
print(fruta[0])   # a
print(fruta[-1])  # i: o último
print(fruta[-2])  # x: o penúltimo`,
      ),
      p(
        'O índice começa em 0, como no JavaScript. A novidade é o índice negativo, que conta a partir do fim e aposenta o `texto[texto.length - 1]`.',
      ),
      h2('Fatias: início e fim'),
      p(
        'Com dois-pontos dentro dos colchetes você recorta um trecho. Como no `range`, o fim fica de fora:',
      ),
      code(
        'python',
        `print(fruta[0:3])  # aba
print(fruta[:3])   # aba: sem início, vale "desde o começo"
print(fruta[3:])   # caxi: sem fim, vale "até o final"
print(fruta[-3:])  # axi: os três últimos`,
      ),
      p(
        'Um jeito de não errar: imagine os números **entre** as letras. `fruta[2:5]` corta nas posições 2 e 5 e sobra `"aca"`, com 5 − 2 = 3 letras.',
      ),
      h2('O terceiro número é o passo'),
      code(
        'python',
        `codigo = "12345678900"
print(codigo[::2])   # 135790: um caractere sim, um não
print(codigo[::-1])  # 00987654321: de trás para frente`,
      ),
      p(
        '`[::-1]` é o jeito idiomático de inverter um texto: passo −1, do fim ao começo.',
      ),
      info(
        'Uma fatia não dá erro quando passa do tamanho: `"oi"[:10]` devolve `"oi"`. Já o acesso direto, `"oi"[10]`, para o programa com `IndexError`.',
      ),
      h2('split e join: do texto aos pedaços e de volta'),
      p(
        '`split` quebra um texto e devolve uma **lista** com os pedaços. A lista é o array do Python e é o assunto do próximo módulo; por enquanto, basta saber que dá para percorrê-la com `for` e acessar os itens por índice. Sem argumento, `split` separa por espaços e ignora os que sobram; com argumento, separa por aquele texto.',
      ),
      p(
        '`join` faz o caminho de volta. Repare que ele é chamado no **separador** e recebe a lista:',
      ),
      code(
        'python',
        `palavras = "  bom dia   Brasil ".split()
print(palavras)     # ['bom', 'dia', 'Brasil']
print(palavras[0])  # bom

partes = "30/11/2026".split("/")
print(partes)            # ['30', '11', '2026']
print("-".join(partes))  # 30-11-2026`,
      ),
      quiz({
        question: 'Sendo `placa = "BRA2E19"`, quanto vale `placa[3:5]`?',
        options: ['A2E', '2E', 'A2', '2E1'],
        correct: 1,
        hint: 'Numere os caracteres a partir do zero. A fatia começa no primeiro índice dado; ela inclui o caractere que está no segundo?',
        explanation:
          'A fatia começa no índice 3 (o caractere "2") e para antes do índice 5, pegando os índices 3 e 4: "2E". O tamanho da fatia é sempre fim menos início: 5 − 3 = 2 caracteres.',
      }),
      quiz({
        question:
          'Qual expressão devolve os 4 últimos dígitos de `cartao = "5502123498761234"`?',
        options: ['cartao[4:]', 'cartao[:-4]', 'cartao[-4]', 'cartao[-4:]'],
        correct: 3,
        hint: 'Um índice negativo conta a partir do fim. Qual lado dos dois-pontos diz onde a fatia começa, e o que se obtém com um índice sem dois-pontos?',
        explanation:
          '`[-4:]` começa no quarto caractere contando do fim e vai até o final. `[:-4]` faz o contrário (tudo menos os 4 últimos), `[-4]` pega um único caractere e `[4:]` descarta só os 4 primeiros.',
      }),
    ],
  }),

  exercise({
    title: 'É palíndromo?',
    minutes: 7,
    practices: ['py.slicing', 'py.strings'],
    content: [
      p(
        'Um palíndromo é um texto que fica igual quando lido de trás para frente, como "radar" e "ovo". Em frases, a brincadeira ignora os espaços e a diferença entre maiúsculas e minúsculas: "Never odd or even" também vale.',
      ),
      p(
        'Complete `is_palindrome` para devolver `True` quando o texto for um palíndromo e `False` quando não for. Um texto vazio conta como palíndromo.',
      ),
      code(
        'python',
        `is_palindrome("radar")              # True
is_palindrome("Never odd or even")  # True
is_palindrome("python")             # False`,
      ),
      tip(
        'Primeiro "limpe" o texto (tudo em minúsculas, sem espaços); depois compare a versão limpa com ela mesma invertida.',
      ),
    ],
    exercise: {
      language: 'python',
      entryFunction: 'is_palindrome',
      starterCode: `def is_palindrome(text):
    # devolva True se o texto for igual de trás para frente,
    # ignorando espaços e maiúsculas/minúsculas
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
        test('"arara" é palíndromo', ['radar'], true),
        test('"python" não é palíndromo', ['python'], false),
        test('frase com espaços e maiúscula', ['Never odd or even'], true),
      ],
      hiddenTests: [
        test('palavra com inicial maiúscula', ['Ana'], true),
        test('texto vazio', [''], true),
        test('uma letra só', ['x'], true),
        test('frase em minúsculas', ['step on no pets'], true),
        test('quase palíndromo', ['radio'], false),
        test('maiúsculas no meio da frase', ['Was It A Rat I Saw'], true),
        test('frase que não é palíndromo', ['Good morning world'], false),
      ],
    },
  }),

  exercise({
    title: 'Iniciais do nome',
    minutes: 7,
    practices: ['py.slicing', 'py.loops'],
    content: [
      p(
        'Complete `initials` para devolver as iniciais de um nome completo: a primeira letra de **cada palavra**, em maiúscula e seguida de ponto.',
      ),
      code(
        'python',
        `initials("ada lovelace")        # "A.L."
initials("Martin Luther King")  # "M.L.K."`,
      ),
      p(
        'O nome pode chegar com espaços sobrando no começo, no fim ou entre as palavras. Para um texto vazio, devolva um texto vazio.',
      ),
      tip(
        'Quebre o nome em palavras e monte o resultado aos poucos, acumulando em uma variável de texto dentro do laço.',
      ),
    ],
    exercise: {
      language: 'python',
      entryFunction: 'initials',
      starterCode: `def initials(full_name):
    # devolva a primeira letra de cada palavra, em maiúscula e com ponto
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
        test('nome e sobrenome', ['ada lovelace'], 'A.L.'),
        test('três nomes', ['Martin Luther King'], 'M.L.K.'),
      ],
      hiddenTests: [
        test('espaços sobrando', ['  joão   pedro '], 'J.P.'),
        test('um nome só', ['Madonna'], 'M.'),
        test('texto vazio', [''], ''),
        test('iniciais com acento', ['érica ávila'], 'É.Á.'),
        test('toda palavra conta', ['vincent van gogh'], 'V.V.G.'),
      ],
    },
  }),
);

// ─── Módulo 3 — Coleções ───────────────────────────────────────────────────

const colecoes = module(
  'Coleções',
  'As quatro coleções do Python e quando usar cada uma: listas, tuplas, dicionários e conjuntos.',

  reading({
    title: 'Listas',
    minutes: 6,
    teaches: ['py.lists'],
    requires: ['py.slicing', 'js.arrays'],
    content: [
      h2('O array do Python'),
      code(
        'python',
        `compras = ["arroz", "feijão", "café"]
print(compras[0])         # arroz
print(compras[-1])        # café
print(compras[:2])        # ['arroz', 'feijão']
print(len(compras))       # 3
print("café" in compras)  # True`,
      ),
      p(
        'Uma **lista** é o que o JavaScript chama de array. Índices, índices negativos, fatias, `len` e `in` funcionam exatamente como nos textos, e o `for` percorre os itens um a um.',
      ),
      h2('Listas mudam'),
      p(
        'Diferente das strings, uma lista pode ser alterada depois de criada: ganhar itens, perder itens, trocar um item por outro.',
      ),
      code(
        'python',
        `compras.append("leite")        # entra no final, como o push
compras[0] = "arroz integral"  # troca um item
ultimo = compras.pop()         # remove e devolve o último
print(ultimo)                  # leite
compras.remove("feijão")       # remove pelo valor
print(compras)                 # ['arroz integral', 'café']`,
      ),
      p(
        'Uma lista vazia se escreve `[]`. É muito comum começar com ela e ir enchendo com `append` dentro de um laço.',
      ),
      h2('sorted ou sort?'),
      p('Há dois jeitos de ordenar, e a diferença entre eles importa:'),
      code(
        'python',
        `notas = [7, 10, 4]

em_ordem = sorted(notas)  # devolve uma lista NOVA
print(em_ordem)           # [4, 7, 10]
print(notas)              # [7, 10, 4]: a original não mudou

notas.sort()              # ordena a PRÓPRIA lista e devolve None
print(notas)              # [4, 7, 10]`,
      ),
      p(
        'Números são ordenados pelo valor; textos, em ordem alfabética, com as maiúsculas antes das minúsculas. Para a ordem decrescente, os dois jeitos aceitam `reverse=True`, como em `sorted(notas, reverse=True)`.',
      ),
      warn(
        'O erro clássico é escrever `notas = notas.sort()`. Como `sort` devolve `None`, você acaba de trocar a sua lista por `None`.',
      ),
      h2('Contas prontas'),
      code(
        'python',
        `notas = [7, 10, 4]
print(sum(notas))               # 21
print(min(notas), max(notas))   # 4 10
print(sum(notas) / len(notas))  # 7.0: a média`,
      ),
      p(
        '`sum`, `min` e `max` dispensam o laço nas contas mais comuns. Repare também que o `print` aceita vários valores separados por vírgula e os mostra com um espaço entre eles.',
      ),
      code(
        'python',
        `fila = ["Ana", "Bia"]
fila.append("Caio")
fila.pop()
fila.append("Duda")
print(fila[-1], len(fila))`,
      ),
      quiz({
        question: 'O que o código acima mostra?',
        options: ['Caio 3', 'Duda 4', 'Duda 3', 'Bia 2'],
        correct: 2,
        hint: 'Reescreva a lista depois de cada comando. Quem sai quando o pop é chamado sem índice? Só então olhe a última posição e o tamanho.',
        explanation:
          'Caio entra e logo sai com o `pop`, que remove o último. Depois entra Duda: a lista fica com Ana, Bia e Duda. O último item é "Duda" e o tamanho é 3.',
      }),
      code(
        'python',
        `precos = [30, 12, 25]
precos = precos.sort()
print(precos[0])`,
      ),
      quiz({
        question:
          'O código acima deveria mostrar o menor preço, mas dá erro. Por quê?',
        options: [
          '`sort` devolve `None`, e a segunda linha guardou esse `None` em `precos`',
          'Uma lista não pode ser ordenada depois de criada',
          '`sort` só funciona com listas de textos',
          'O índice do primeiro item é 1, não 0',
        ],
        correct: 0,
        hint: 'Leia a segunda linha em duas etapas: o que o sort faz com a lista e o que ele entrega para a variável à esquerda.',
        explanation:
          '`sort` ordena a própria lista e não devolve nada. Ao atribuir o resultado, `precos` passa a valer `None`, e `None[0]` é um erro. O certo é chamar só `precos.sort()` ou usar `precos = sorted(precos)`.',
      }),
    ],
  }),

  exercise({
    title: 'Lista de presença sem repetição',
    minutes: 7,
    practices: ['py.lists', 'py.loops'],
    content: [
      p(
        'Na lista de presença de um evento, algumas pessoas assinaram mais de uma vez. Complete `unique_items` para devolver uma **nova lista** com cada item uma vez só, na ordem em que apareceu pela **primeira** vez.',
      ),
      code(
        'python',
        `unique_items(["Ana", "Ben", "Ana", "Cal", "Ben"])
# ["Ana", "Ben", "Cal"]`,
      ),
      tip(
        'Comece com uma lista vazia e vá passando os itens para ela, um a um. Antes de incluir, pergunte se o item já está lá.',
      ),
    ],
    exercise: {
      language: 'python',
      entryFunction: 'unique_items',
      starterCode: `def unique_items(items):
    # devolva uma nova lista sem itens repetidos, mantendo a ordem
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
          'nomes repetidos',
          [['Ana', 'Ben', 'Ana', 'Cal', 'Ben']],
          ['Ana', 'Ben', 'Cal'],
        ),
        test('números repetidos em sequência', [[1, 1, 2, 2, 3]], [1, 2, 3]),
      ],
      hiddenTests: [
        test('lista vazia', [[]], []),
        test('lista sem repetições fica igual', [[5, 3, 9]], [5, 3, 9]),
        test('todos os itens iguais', [[7, 7, 7]], [7]),
        test(
          'repetição longe da primeira aparição',
          [[3, 1, 3, 2, 1]],
          [3, 1, 2],
        ),
        test(
          'maiúsculas e minúsculas são itens diferentes',
          [['ana', 'Ana', 'ana']],
          ['ana', 'Ana'],
        ),
      ],
    },
  }),

  reading({
    title: 'Tuplas e desempacotamento',
    minutes: 6,
    teaches: ['py.tuples'],
    requires: ['py.lists'],
    content: [
      h2('Uma sequência que não muda'),
      code(
        'python',
        `ponto = (-23.55, -46.63)  # latitude e longitude de São Paulo
print(ponto[0])           # -23.55
print(len(ponto))         # 2
ponto[0] = 0              # TypeError: a tupla não aceita alteração`,
      ),
      p(
        'Uma **tupla** se escreve com parênteses e, para leitura, funciona como uma lista: índices, fatias, `len`, `in` e `for`. A diferença é que ela é **imutável**: não tem `append`, `pop` nem troca de item.',
      ),
      p(
        'Use tupla para um grupo fixo de valores que andam juntos (uma coordenada, um dia e um mês) e lista para coleções que crescem e encolhem.',
      ),
      h2('Desempacotamento'),
      p(
        'Os itens de uma tupla podem ser distribuídos em variáveis em uma linha só:',
      ),
      code(
        'python',
        `latitude, longitude = ponto
print(longitude)  # -46.63

a = 1
b = 2
a, b = b, a       # troca os valores sem variável auxiliar
print(a, b)       # 2 1`,
      ),
      p(
        'A quantidade de variáveis precisa bater com a de itens; se não bater, o programa para com `ValueError`.',
      ),
      h2('Devolvendo mais de um valor'),
      code(
        'python',
        `def dividir(total, pessoas):
    return total // pessoas, total % pessoas

cada_um, sobra = dividir(100, 3)
print(cada_um, sobra)  # 33 1`,
      ),
      p(
        'A vírgula no `return` monta uma tupla (os parênteses são opcionais), e quem chama desempacota. No JavaScript você precisaria devolver um array ou um objeto para conseguir o mesmo.',
      ),
      h2('enumerate e zip'),
      p(
        'Duas funções entregam tuplas prontas para desempacotar no `for`. `enumerate` dá a posição junto com o item; `zip` percorre duas sequências em paralelo:',
      ),
      code(
        'python',
        `nomes = ["Ana", "Bia", "Caio"]
notas = [9, 7, 8]

for posicao, nome in enumerate(nomes):
    print(posicao, nome)
# 0 Ana
# 1 Bia
# 2 Caio

for nome, nota in zip(nomes, notas):
    print(f"{nome}: {nota}")
# Ana: 9
# Bia: 7
# Caio: 8`,
      ),
      code(
        'python',
        `def extremos(numeros):
    return min(numeros), max(numeros)

menor, maior = extremos([8, 3, 5])
print(maior - menor)`,
      ),
      quiz({
        question: 'O que o código acima mostra?',
        options: ['3', '8', '(3, 8)', '5'],
        correct: 3,
        hint: 'A função devolve dois números de uma vez. Que nome recebe cada um, e o que a última linha faz com os dois?',
        explanation:
          'A função devolve a tupla `(3, 8)`. O desempacotamento põe 3 em `menor` e 8 em `maior`, e a conta 8 − 3 dá 5.',
      }),
      quiz({
        question: 'Sendo `t = (10, 20, 30)`, qual destas linhas dá erro?',
        options: [
          'print(t[-1])',
          'print(t[1:])',
          't.append(40)',
          'print(20 in t)',
        ],
        correct: 2,
        hint: 'Para cada linha, pergunte o que ela faz com t. Que propriedade diferencia as tuplas das listas?',
        explanation:
          'Tuplas são imutáveis e não têm `append`. Ler por índice, fatiar e perguntar com `in` são operações de leitura, permitidas em qualquer sequência.',
      }),
    ],
  }),

  exercise({
    title: 'Quem tirou a maior nota',
    minutes: 7,
    practices: ['py.tuples', 'py.lists'],
    content: [
      p(
        'Uma professora tem duas listas do mesmo tamanho: os nomes dos alunos e, na mesma ordem, a nota de cada um. Complete `top_score` para devolver uma **tupla** com o nome e a nota de quem foi melhor.',
      ),
      code(
        'python',
        `top_score(["Ana", "Ben", "Cal"], [7, 9, 8])  # ("Ben", 9)`,
      ),
      ul(
        'Em caso de empate, vale quem aparece **primeiro** na lista.',
        'As listas têm sempre pelo menos um aluno.',
      ),
      info(
        'Nos testes, a tupla aparece com colchetes, como `["Bia", 9]`. É só a forma como o corretor exibe o resultado.',
      ),
    ],
    exercise: {
      language: 'python',
      entryFunction: 'top_score',
      starterCode: `def top_score(names, scores):
    # devolva a tupla (nome, nota) de quem tem a maior nota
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
          'a maior nota está no meio da lista',
          [
            ['Ana', 'Ben', 'Cal'],
            [7, 9, 8],
          ],
          ['Ben', 9],
        ),
        test('turma de uma pessoa só', [['Dee'], [6]], ['Dee', 6]),
      ],
      hiddenTests: [
        test(
          'a maior nota é a última',
          [
            ['Ana', 'Ben', 'Cal'],
            [5, 6, 10],
          ],
          ['Cal', 10],
        ),
        test(
          'a maior nota é a primeira',
          [
            ['Gil', 'Hugo', 'Iara'],
            [10, 4, 7],
          ],
          ['Gil', 10],
        ),
        test(
          'empate fica com quem aparece primeiro',
          [
            ['Ana', 'Ben', 'Cal'],
            [8, 9, 9],
          ],
          ['Ben', 9],
        ),
        test(
          'todas as notas são zero',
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
    title: 'Dicionários',
    minutes: 6,
    teaches: ['py.dictionaries'],
    requires: ['py.tuples', 'js.objects'],
    content: [
      h2('Pares de chave e valor'),
      code(
        'javascript',
        `const aluno = { nome: "Ana", idade: 20 };
console.log(aluno.nome); // Ana`,
      ),
      code(
        'python',
        `aluno = {"nome": "Ana", "idade": 20}
print(aluno["nome"])  # Ana`,
      ),
      p(
        'O **dicionário** (`dict`) faz o papel do objeto do JavaScript, com duas diferenças na escrita: as chaves de texto **levam aspas** e o acesso é sempre com colchetes. `aluno.nome` não funciona.',
      ),
      h2('Alterar, criar e remover'),
      code(
        'python',
        `estoque = {"caneta": 12, "caderno": 5}

estoque["caneta"] = 10  # altera
estoque["lápis"] = 30   # a chave não existia: é criada
del estoque["caderno"]  # remove
print(estoque)          # {'caneta': 10, 'lápis': 30}
print(len(estoque))     # 2`,
      ),
      p(
        'Um dicionário vazio se escreve `{}`. Os valores podem ser de qualquer tipo, inclusive listas e outros dicionários: `{"nome": "Ana", "notas": [8, 6]}` é um formato muito comum para representar um registro, como um aluno ou um pedido.',
      ),
      h2('E quando a chave não existe?'),
      p(
        'No JavaScript, ler uma propriedade que não existe devolve `undefined` e o programa segue. No Python, `estoque["borracha"]` para o programa com `KeyError`. Há duas saídas: perguntar antes com `in`, que olha as **chaves**, ou usar `get`, que devolve um valor padrão no lugar do erro.',
      ),
      code(
        'python',
        `print("caneta" in estoque)         # True
print(estoque.get("borracha"))     # None
print(estoque.get("borracha", 0))  # 0`,
      ),
      h2('Percorrendo'),
      code(
        'python',
        `for produto, quantidade in estoque.items():
    print(f"{produto}: {quantidade}")
# caneta: 10
# lápis: 30

print(sum(estoque.values()))  # 40`,
      ),
      p(
        '`items()` entrega tuplas de chave e valor, prontas para desempacotar. `keys()` e `values()` entregam só um dos lados. Um `for` direto no dicionário percorre as chaves, na ordem em que foram inseridas.',
      ),
      code(
        'python',
        `precos = {"pastel": 8, "caldo": 6}
precos["caldo"] = 7
total = precos.get("pastel", 0) + precos.get("suco", 0) + precos["caldo"]
print(total)`,
      ),
      quiz({
        question: 'O que o código acima mostra?',
        options: ['14', '15', '21', 'Um KeyError'],
        correct: 1,
        hint: 'Dois detalhes decidem a soma: quanto custa o caldo no momento da conta e o que get devolve para uma chave que não está lá.',
        explanation:
          'O caldo foi alterado para 7. `get("pastel", 0)` encontra 8; `get("suco", 0)` não encontra a chave e devolve o padrão, 0, sem erro. A soma é 8 + 0 + 7 = 15.',
      }),
      quiz({
        question:
          'Sendo `cores = {"céu": "azul"}`, qual expressão resulta em `True`?',
        options: [
          '"azul" in cores',
          'cores.get("mar") == "azul"',
          'len(cores) == 2',
          '"céu" in cores',
        ],
        correct: 3,
        hint: 'Quando você usa in com um dicionário, qual lado de cada par é pesquisado? Conte também os pares e lembre o que get devolve para uma chave ausente.',
        explanation:
          'Em um dicionário, `in` procura entre as chaves: "céu" é chave, "azul" é valor. `get("mar")` devolve `None`, e o dicionário tem um único par, então `len` é 1.',
      }),
    ],
  }),

  exercise({
    title: 'Contador de palavras',
    minutes: 8,
    practices: ['py.dictionaries', 'py.loops'],
    content: [
      p(
        'Complete `count_words` para devolver um dicionário em que cada chave é uma palavra da frase e o valor é quantas vezes ela aparece.',
      ),
      code(
        'python',
        `count_words("the cat and the hat")
# {"the": 2, "cat": 1, "and": 1, "hat": 1}`,
      ),
      ul(
        'Maiúsculas e minúsculas contam juntas: as chaves ficam em **minúsculas**.',
        'As palavras são separadas por espaços, e pode haver espaços sobrando.',
        'Uma frase vazia devolve um dicionário vazio.',
      ),
      tip(
        'Para cada palavra, o novo valor é "o que já estava contado, ou zero, mais um". O `get` com valor padrão faz a primeira parte.',
      ),
    ],
    exercise: {
      language: 'python',
      entryFunction: 'count_words',
      starterCode: `def count_words(sentence):
    # devolva um dicionário {palavra: quantidade}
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
        test('palavra repetida', ['the cat and the hat'], {
          the: 2,
          cat: 1,
          and: 1,
          hat: 1,
        }),
        test('maiúsculas e minúsculas contam juntas', ['Yes yes YES'], {
          yes: 3,
        }),
      ],
      hiddenTests: [
        test('frase vazia', [''], {}),
        test('espaços sobrando', ['  goal   goal  '], { goal: 2 }),
        test('palavras com acento', ['Café café jalapeño'], {
          café: 2,
          jalapeño: 1,
        }),
        test('nenhuma repetição', ['one two three'], {
          one: 1,
          two: 1,
          three: 1,
        }),
        test(
          'frase com inicial maiúscula',
          ['Coffee with milk and coffee black'],
          { coffee: 2, with: 1, milk: 1, and: 1, black: 1 },
        ),
      ],
    },
  }),

  reading({
    title: 'Conjuntos',
    minutes: 5,
    teaches: ['py.sets'],
    requires: ['py.lists', 'py.dictionaries'],
    content: [
      h2('Uma coleção sem repetição'),
      code(
        'python',
        `visitas = ["Ana", "Bia", "Ana", "Caio", "Bia"]
pessoas = set(visitas)
print(pessoas)       # {'Caio', 'Ana', 'Bia'} (a ordem pode variar)
print(len(pessoas))  # 3`,
      ),
      p(
        'Um **conjunto** (`set`) guarda cada valor **uma vez só**. Converter uma lista com `set()` é o jeito mais curto de eliminar repetições.',
      ),
      p(
        'O preço: um conjunto **não tem ordem** nem índice, então `pessoas[0]` dá erro. Já `len`, `in` e o `for` funcionam como nas outras coleções. Quando a ordem importar, volte para uma lista com `sorted(pessoas)`.',
      ),
      h2('Criar e alterar'),
      code(
        'python',
        `frutas = {"manga", "caju"}
frutas.add("goiaba")
frutas.add("manga")     # já existe: nada muda
frutas.discard("caju")  # remove, se existir
print(len(frutas))      # 2: manga e goiaba

vazio = set()           # cuidado: {} cria um dicionário vazio`,
      ),
      h2('Operações entre conjuntos'),
      p(
        'Conjuntos trazem prontas as operações que você viu nas aulas de matemática. Cada uma devolve um conjunto novo, sem alterar os originais:',
      ),
      code(
        'python',
        `futebol = {"Ana", "Bia", "Caio"}
volei = {"Bia", "Duda"}

print(futebol | volei)  # união: quem joga pelo menos um dos dois
# {'Ana', 'Bia', 'Caio', 'Duda'}

print(futebol & volei)  # interseção: quem joga os dois
# {'Bia'}

print(futebol - volei)  # diferença: joga futebol e não joga vôlei
# {'Ana', 'Caio'}`,
      ),
      h2('Um in muito rápido'),
      p(
        'Para responder `x in lista`, o Python olha item por item. Em um conjunto a resposta sai praticamente na hora, não importa o tamanho. Se o seu programa pergunta muitas vezes se um valor "está na coleção" (CPFs já cadastrados, palavras proibidas), guarde essa coleção em um `set`.',
      ),
      code(
        'python',
        `a = {1, 2, 3, 4}
b = {3, 4, 5}
print(len(a | b), len(a & b), len(a - b))`,
      ),
      quiz({
        question: 'O que o código acima mostra?',
        options: ['7 2 2', '5 2 1', '5 3 2', '5 2 2'],
        correct: 3,
        hint: 'Escreva os itens de cada resultado: | junta, & fica com o que é comum, - fica com o que só está em a. Um conjunto conta duas vezes um item repetido?',
        explanation:
          'A união tem 5 itens (1, 2, 3, 4, 5), porque o 3 e o 4 não se repetem. A interseção tem os 2 que estão nos dois conjuntos (3 e 4). A diferença tem os 2 que só estão em `a` (1 e 2).',
      }),
      quiz({
        kind: 'multiple',
        question: 'Quais afirmações sobre conjuntos são verdadeiras?',
        options: [
          '`set([1, 1, 2])` tem 2 itens',
          '`{}` cria um conjunto vazio',
          'Não dá para acessar um item por índice',
          'Os itens ficam na ordem em que foram adicionados',
        ],
        correct: [0, 2],
        hint: 'Para cada afirmação, pense no que um conjunto garante sobre os itens e no que não garante. Que outra coleção também se escreve com chaves?',
        explanation:
          'O conjunto descarta repetições e não tem posições, então não aceita índice nem garante ordem. `{}` sozinho é um dicionário vazio; o conjunto vazio se cria com `set()`.',
      }),
    ],
  }),

  exercise({
    title: 'Gostos em comum',
    minutes: 6,
    practices: ['py.sets', 'py.lists'],
    content: [
      p(
        'Dois amigos querem escolher um filme e cada um listou os gêneros de que gosta. Complete `common_items` para devolver uma **lista** com os itens que aparecem nas duas listas:',
      ),
      ul(
        'sem repetições, mesmo que as listas de entrada tenham itens repetidos;',
        'em ordem crescente (alfabética, no caso de textos).',
      ),
      code(
        'python',
        `common_items(["horror", "comedy", "drama"], ["drama", "action", "comedy"])
# ["comedy", "drama"]`,
      ),
      warn(
        'Devolva uma lista, não um conjunto: o corretor compara o resultado em ordem.',
      ),
    ],
    exercise: {
      language: 'python',
      entryFunction: 'common_items',
      starterCode: `def common_items(a, b):
    # devolva a lista ordenada dos itens que estão em a e em b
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
          'gêneros em comum, em ordem alfabética',
          [
            ['horror', 'comedy', 'drama'],
            ['drama', 'action', 'comedy'],
          ],
          ['comedy', 'drama'],
        ),
        test(
          'números em comum, em ordem crescente',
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

// ─── Módulo 4 — Código idiomático e robusto ────────────────────────────────

const codigoIdiomatico = module(
  'Código idiomático e robusto',
  'Escreva Python como a comunidade escreve: compreensões de lista, tratamento de erros e a biblioteca padrão. No fim, um projeto que junta tudo.',

  reading({
    title: 'Compreensões de lista',
    minutes: 6,
    teaches: ['py.comprehensions'],
    requires: ['py.lists', 'js.map-filter'],
    content: [
      h2('Uma lista a partir de outra, em uma linha'),
      code(
        'python',
        `precos = [10, 25, 40]

# com laço
com_taxa = []
for preco in precos:
    com_taxa.append(preco + 5)

# com compreensão
com_taxa = [preco + 5 for preco in precos]
print(com_taxa)  # [15, 30, 45]`,
      ),
      p(
        'As duas versões fazem o mesmo. A segunda é uma **compreensão de lista** (*list comprehension*): entre colchetes, primeiro a **expressão** que gera cada item, depois o `for` que percorre a origem. Leia como uma frase: "preço mais 5, para cada preço em preços".',
      ),
      h2('Filtrando com if'),
      code(
        'python',
        `caros = [preco for preco in precos if preco > 20]
print(caros)  # [25, 40]

dobro_dos_caros = [preco * 2 for preco in precos if preco > 20]
print(dobro_dos_caros)  # [50, 80]`,
      ),
      p(
        'O `if` no final decide quais itens entram. A ordem para ler é: de onde vem (`for`), quem passa (`if`) e o que entra na lista (a expressão do começo).',
      ),
      h2('O map e o filter do Python'),
      code(
        'javascript',
        'const dobroDosCaros = precos.filter((p) => p > 20).map((p) => p * 2);',
      ),
      code('python', 'dobro_dos_caros = [p * 2 for p in precos if p > 20]'),
      p(
        'A compreensão junta em uma construção só o que no JavaScript você faz encadeando `filter` e `map`. Ela aceita qualquer sequência como origem: um texto, um `range`, os `items()` de um dicionário. E, trocando os colchetes por chaves, o resultado é um conjunto ou um dicionário, como em `{nome: len(nome) for nome in nomes}`.',
      ),
      h2('Quando não usar'),
      ul(
        'Quando o objetivo não é montar uma coleção. Para só mostrar ou gravar algo a cada volta, use o `for` comum.',
        'Quando a linha não cabe na cabeça: vários `for`, condições longas, contas grandes. Se você precisa ler três vezes para entender, o laço tradicional é a melhor escolha.',
      ),
      tip(
        'Uma boa compreensão se lê como uma frase. Legibilidade vem antes de esperteza.',
      ),
      code(
        'python',
        `nomes = ["Ana", "Roberto", "Lia", "Fernanda"]
print([n.upper() for n in nomes if len(n) <= 3])`,
      ),
      quiz({
        question: 'O que o código acima mostra?',
        options: [
          "['ANA', 'LIA']",
          "['Ana', 'Lia']",
          "['ROBERTO', 'FERNANDA']",
          "['ANA', 'ROBERTO', 'LIA', 'FERNANDA']",
        ],
        correct: 0,
        hint: 'Há dois trabalhos aqui: o if do fim decide quais nomes ficam, e a expressão do começo decide como eles aparecem.',
        explanation:
          'O `if` deixa passar só os nomes com até 3 letras (Ana e Lia), e a expressão do começo transforma cada um deles em maiúsculas.',
      }),
      quiz({
        question:
          'Qual compreensão equivale ao JavaScript `numeros.filter((n) => n > 0).map((n) => n * n)`?',
        options: [
          '[n > 0 for n in numeros if n * n]',
          '[for n in numeros if n > 0: n * n]',
          '[n * n for n in numeros if n > 0]',
          '[n * n if n > 0 for n in numeros]',
        ],
        correct: 2,
        hint: 'Encontre o papel do map e o papel do filter em cada opção. Em que posição a compreensão espera cada um deles?',
        explanation:
          'A ordem é fixa: a expressão que gera o item (`n * n`), o `for` e, por último, o filtro com `if`. O filtro faz o papel do `filter` e a expressão, o do `map`.',
      }),
    ],
  }),

  exercise({
    title: 'Quadrados dos pares',
    minutes: 5,
    practices: ['py.comprehensions'],
    content: [
      p(
        'Complete `even_squares` para devolver uma lista com o **quadrado** de cada número **par** da lista recebida, na mesma ordem. Os ímpares ficam de fora.',
      ),
      code(
        'python',
        `even_squares([1, 2, 3, 4])  # [4, 16]
even_squares([1, 3, 5])     # []`,
      ),
      tip(
        'Zero e os negativos pares também são pares. Tente resolver com uma compreensão de lista.',
      ),
    ],
    exercise: {
      language: 'python',
      entryFunction: 'even_squares',
      starterCode: `def even_squares(numbers):
    # devolva a lista com o quadrado de cada número par
    pass
`,
      solutionCode: `def even_squares(numbers):
    return [n**2 for n in numbers if n % 2 == 0]
`,
      wrongCode: `def even_squares(numbers):
    return [n * 2 for n in numbers if n % 2 == 0]
`,
      visibleTests: [
        test('pares entre 1 e 4', [[1, 2, 3, 4]], [4, 16]),
        test('só ímpares devolve lista vazia', [[1, 3, 5]], []),
      ],
      hiddenTests: [
        test('lista vazia', [[]], []),
        test('zero é par', [[0, 7]], [0]),
        test('pares negativos', [[-2, -3, -4]], [4, 16]),
        test('pares repetidos', [[10, 10, 6]], [100, 100, 36]),
        test('mantém a ordem original', [[8, 2, 6]], [64, 4, 36]),
      ],
    },
  }),

  reading({
    title: 'Erros e exceções',
    minutes: 7,
    teaches: ['py.exceptions'],
    requires: ['py.dictionaries', 'prog.reading-errors'],
    content: [
      h2('Lendo um traceback'),
      code(
        'python',
        `def media(notas):
    return sum(notas) / len(notas)

print(media([]))`,
      ),
      code(
        'text',
        `Traceback (most recent call last):
  File "boletim.py", line 4, in <module>
    print(media([]))
  File "boletim.py", line 2, in media
    return sum(notas) / len(notas)
ZeroDivisionError: division by zero`,
      ),
      p(
        'Quando algo dá errado, o Python interrompe o programa e mostra um **traceback**. Leia **de baixo para cima**: a última linha traz o tipo do erro e a mensagem; logo acima vem a linha onde ele aconteceu; mais acima, o caminho de chamadas que levou até lá. Aqui: divisão por zero, na linha 2, dentro de `media`, que foi chamada na linha 4.',
      ),
      h2('As exceções que você mais vai ver'),
      p(
        'Cada tipo de erro é uma **exceção**, e o nome já é uma pista da causa:',
      ),
      table(
        ['Exceção', 'Quando acontece', 'Exemplo'],
        [
          '`ValueError`',
          'O tipo está certo, mas o valor não serve',
          '`int("abc")`',
        ],
        ['`TypeError`', 'Operação entre tipos que não combinam', '`"5" + 2`'],
        ['`KeyError`', 'Chave que não existe no dicionário', '`{"a": 1}["b"]`'],
        ['`IndexError`', 'Índice fora da sequência', '`[1, 2][5]`'],
        ['`ZeroDivisionError`', 'Divisão por zero', '`10 / 0`'],
      ),
      h2('try e except'),
      p(
        'Alguns erros são previsíveis: a pessoa digita "doze" onde você esperava um número. Para esses casos, coloque o trecho arriscado em um `try` e diga no `except` o que fazer se aquela exceção acontecer:',
      ),
      code(
        'python',
        `def ler_idade(texto):
    try:
        return int(texto)
    except ValueError:
        return None

print(ler_idade("31"))    # 31
print(ler_idade("doze"))  # None`,
      ),
      p(
        'Se nada falhar, o `except` é ignorado. Um `try` pode ter vários `except`, um para cada exceção esperada.',
      ),
      warn(
        'Diga sempre **qual** exceção você espera. Um `except:` sem nome engole qualquer erro, inclusive um nome de variável digitado errado, e esconde o bug em vez de resolvê-lo.',
      ),
      h2('raise: avisando que algo está errado'),
      p(
        'A sua função também pode levantar uma exceção quando recebe algo que não faz sentido. É melhor parar com uma mensagem clara do que devolver um resultado errado em silêncio.',
      ),
      code(
        'python',
        `def sacar(saldo, valor):
    if valor > saldo:
        raise ValueError("Saldo insuficiente")
    return saldo - valor`,
      ),
      code(
        'text',
        `Traceback (most recent call last):
  File "loja.py", line 9, in <module>
    total = calcular_total(carrinho)
  File "loja.py", line 5, in calcular_total
    soma += precos[item]
KeyError: 'pamonha'`,
      ),
      quiz({
        question: 'Segundo o traceback acima, o que aconteceu?',
        options: [
          'A linha 9 tem um erro de digitação',
          'A lista `carrinho` está vazia',
          'O dicionário `precos` não tem a chave "pamonha"',
          'A função `calcular_total` não existe',
        ],
        correct: 2,
        hint: 'Comece pela última linha do traceback: ela traz o tipo do erro e um detalhe. Que tipo de acesso levanta esse erro?',
        explanation:
          'A última linha diz o tipo e o detalhe: `KeyError` com a chave "pamonha". A linha logo acima mostra onde foi: no acesso `precos[item]`, dentro de `calcular_total`. A linha 9 apenas chamou a função.',
      }),
      code(
        'python',
        `try:
    numero = int("3.5")
    print("ok")
except KeyError:
    print("chave")
except ValueError:
    print("valor")`,
      ),
      quiz({
        question: 'O que o código acima mostra?',
        options: ['ok', 'chave', 'ok e depois valor', 'valor'],
        correct: 3,
        hint: 'O int() consegue converter o texto 3.5? Descubra em que linha o try para e, depois, qual except tem o tipo desse erro.',
        explanation:
          '`int("3.5")` levanta `ValueError`, porque o texto não representa um inteiro. O `try` é interrompido naquela linha (o "ok" nunca é mostrado) e roda só o `except` do tipo correspondente.',
      }),
    ],
  }),

  exercise({
    title: 'Conversão à prova de erro',
    minutes: 6,
    practices: ['py.exceptions', 'py.functions'],
    content: [
      p(
        'Formulários entregam tudo como texto. Complete `to_int` para converter `texto` em um número inteiro. Quando a conversão não for possível, devolva `default` em vez de deixar o programa parar. Se `default` não for informado, ele vale 0.',
      ),
      code(
        'python',
        `to_int("42")          # 42
to_int("twelve")      # 0
to_int("twelve", -1)  # -1`,
      ),
      tip(
        'Deixe o próprio `int()` decidir o que é um número válido: ele já aceita sinal de menos e espaços nas pontas. O seu trabalho é tratar a exceção.',
      ),
    ],
    exercise: {
      language: 'python',
      entryFunction: 'to_int',
      starterCode: `def to_int(text, default=0):
    # devolva o texto convertido em inteiro, ou default se não der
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
        test('texto com um número', ['42'], 42),
        test('texto sem número devolve o padrão informado', ['twelve', -1], -1),
      ],
      hiddenTests: [
        test('sem padrão informado devolve zero', ['abc'], 0),
        test('número negativo', ['-7'], -7),
        test('espaços em volta do número', [' 15 '], 15),
        test('texto vazio', ['', 99], 99),
        test('número com casas decimais não é inteiro', ['3.5', -1], -1),
        test('o padrão pode ser None', ['x', null], null),
      ],
    },
  }),

  reading({
    title: 'Módulos e a biblioteca padrão',
    minutes: 6,
    teaches: ['py.modules'],
    requires: ['py.functions', 'py.tuples', 'py.dictionaries'],
    content: [
      h2('Baterias inclusas'),
      p(
        'O Python vem com uma **biblioteca padrão** enorme: centenas de **módulos** prontos para matemática, datas, sorteios, arquivos e muito mais. A comunidade chama isso de "baterias inclusas": instalou o Python, já pode usar. Um módulo é um arquivo com funções e valores; para usá-lo, você o **importa**.',
      ),
      code(
        'python',
        `import math

print(math.sqrt(49))    # 7.0: raiz quadrada
print(math.ceil(4.1))   # 5: arredonda para cima
print(math.floor(4.9))  # 4: arredonda para baixo
print(math.pi)          # 3.141592653589793`,
      ),
      p(
        'Depois de `import math`, tudo o que é do módulo é acessado com `math.` na frente.',
      ),
      h2('Importando só o que precisa'),
      code(
        'python',
        `from math import sqrt, pi

print(sqrt(81))  # 9.0`,
      ),
      p(
        'Com `from ... import`, os nomes escolhidos ficam disponíveis direto, sem prefixo. Por convenção, os `import` ficam no topo do arquivo.',
      ),
      h2('Counter: contando sem laço'),
      code(
        'python',
        `from collections import Counter

votos = ["pizza", "sushi", "pizza", "pizza", "sushi", "pastel"]
contagem = Counter(votos)

print(contagem["pizza"])        # 3
print(contagem["lasanha"])      # 0: chave ausente não dá erro
print(contagem.most_common(2))  # [('pizza', 3), ('sushi', 2)]`,
      ),
      p(
        'O `Counter` é um dicionário especializado em contar. `most_common(n)` devolve uma lista com as `n` tuplas de item e quantidade mais frequentes, da maior para a menor; em caso de empate, vem antes o item que apareceu primeiro.',
      ),
      h2('Outros módulos para conhecer'),
      ul(
        '`random`: sorteios, como `random.choice(lista)` e `random.randint(1, 6)`.',
        '`datetime`: datas e horas, como `datetime.date.today()`.',
        '`json`: leitura e escrita de dados no formato JSON.',
      ),
      tip(
        'Antes de escrever uma função utilitária, pesquise se a biblioteca padrão já tem uma. Quase sempre tem, testada e documentada em docs.python.org.',
      ),
      code(
        'python',
        `from math import sqrt

print(math.sqrt(16))`,
      ),
      quiz({
        question: 'O que acontece ao rodar o código acima?',
        options: [
          'Mostra 4.0',
          'Dá erro: o nome `math` não foi importado, só `sqrt`',
          'Mostra 4',
          'Dá erro: `sqrt` não faz parte do módulo `math`',
        ],
        correct: 1,
        hint: 'Que nome a primeira linha traz para o programa? Compare com os nomes usados na última linha.',
        explanation:
          '`from math import sqrt` traz apenas o nome `sqrt`. O nome `math` não existe no programa, e usá-lo levanta `NameError`. O certo seria chamar `sqrt(16)` ou trocar a primeira linha por `import math`.',
      }),
      code(
        'python',
        `from collections import Counter

letras = Counter("banana")
print(letras.most_common(1))`,
      ),
      quiz({
        question: 'E este código, o que mostra?',
        options: ["[('a', 3)]", "('a', 3)", 'a', "[('b', 1)]"],
        correct: 0,
        hint: 'O que o Counter conta quando recebe um texto? Depois lembre o tipo que most_common devolve, seja qual for o número passado.',
        explanation:
          'Um texto é uma sequência de caracteres, então o `Counter` conta as letras: "a" aparece 3 vezes. `most_common(1)` devolve sempre uma lista de tuplas, mesmo quando você pede um item só.',
      }),
    ],
  }),

  exercise({
    title: 'O pedido mais popular',
    minutes: 7,
    practices: ['py.modules', 'py.tuples'],
    content: [
      p(
        'Uma lanchonete quer saber qual item mais sai. Complete `most_popular` para devolver o item que mais aparece na lista de pedidos.',
      ),
      code(
        'python',
        `most_popular(["pizza", "taco", "pizza", "juice"])  # "pizza"`,
      ),
      ul(
        'Em caso de empate, vale o item que apareceu **primeiro** na lista.',
        'Para uma lista vazia, devolva `None`.',
      ),
      tip(
        'O `Counter` já resolve o empate do jeito pedido. Lembre que `most_common(1)` devolve uma lista com uma tupla dentro: você quer só o item.',
      ),
    ],
    exercise: {
      language: 'python',
      entryFunction: 'most_popular',
      starterCode: `from collections import Counter


def most_popular(items):
    # devolva o item mais frequente (ou None para uma lista vazia)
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
          'o item mais pedido',
          [['pizza', 'taco', 'pizza', 'juice']],
          'pizza',
        ),
        test('lista vazia devolve None', [[]], null),
      ],
      hiddenTests: [
        test('funciona com números', [[3, 1, 3, 2, 3, 1]], 3),
        test('um único pedido', [['açaí']], 'açaí'),
        test(
          'empate fica com quem apareceu primeiro',
          [['juice', 'café', 'café', 'juice']],
          'juice',
        ),
        test('o mais comum aparece no fim', [['a', 'b', 'b', 'b']], 'b'),
        test('todos aparecem uma vez', [['x', 'y', 'z']], 'x'),
      ],
    },
  }),

  quizLesson({
    title: 'Revisão final',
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
        'Oito perguntas que passam pelo curso inteiro. Elas preparam você para o projeto final, que vem logo depois.',
      ),
      code(
        'python',
        `texto = "Programar"
print(texto[:3] + texto[-2:])`,
      ),
      quiz({
        question: 'O que o código acima mostra?',
        options: ['Proar', 'Progar', 'Prar', 'Proa'],
        correct: 0,
        hint: 'Resolva as duas fatias separadamente e depois junte. Onde a primeira para, e a partir de onde conta um início -2?',
        explanation:
          '`texto[:3]` pega os três primeiros caracteres ("Pro") e `texto[-2:]` os dois últimos ("ar"). Juntos: "Proar".',
      }),
      quiz({
        kind: 'match',
        question: 'Ligue cada necessidade à coleção mais adequada.',
        pairs: [
          ['Fila de pedidos, em ordem e com repetição', 'Lista'],
          ['Latitude e longitude de um ponto fixo', 'Tupla'],
          ['Preço de cada produto, consultado pelo nome', 'Dicionário'],
          ['CPFs já cadastrados, sem repetição', 'Conjunto'],
        ],
        hint: 'Para cada necessidade, pergunte: ela vai crescer ou fica fixa, os itens podem se repetir, existe um nome pelo qual buscar?',
        explanation:
          'Lista para sequências que mudam e podem repetir; tupla para um grupo fixo de valores; dicionário para buscar um valor por uma chave; conjunto para itens únicos e perguntas rápidas com `in`.',
      }),
      code(
        'python',
        `for i in range(3, 0, -1):
    print(i)`,
      ),
      quiz({
        question: 'Quais números o código acima mostra, na ordem?',
        options: ['3, 2, 1, 0', '2, 1, 0', '3, 2', '3, 2, 1'],
        correct: 3,
        hint: 'Identifique início, fim e passo. O passo é negativo, mas a regra sobre o fim do range é a mesma de sempre.',
        explanation:
          'O `range` começa em 3 e anda de −1 em −1. O fim (0) nunca entra, então a contagem para no 1.',
      }),
      code(
        'python',
        `estoque = {"arroz": 2, "feijão": 0, "café": 5}
em_falta = [nome for nome, qtd in estoque.items() if qtd == 0]
print(em_falta)`,
      ),
      quiz({
        question: 'O que o código acima mostra?',
        options: ["{'feijão': 0}", "['arroz', 'café']", "['feijão']", '[0]'],
        correct: 2,
        hint: 'O if escolhe os pares, e a expressão antes do for escolhe o que fica de cada um. O que os colchetes criam?',
        explanation:
          '`items()` entrega tuplas de chave e valor, desempacotadas em `nome` e `qtd`. O filtro deixa passar só o par com quantidade zero, e a expressão do começo guarda apenas o nome.',
      }),
      quiz({
        kind: 'order',
        question:
          'Coloque em ordem as linhas de uma função que devolve a média de uma lista de notas, ou 0 quando a lista está vazia.',
        options: [
          'def media(notas):',
          'if not notas:',
          'return 0',
          'return sum(notas) / len(notas)',
        ],
        hint: 'Qual conta falha com uma lista vazia? A função precisa testar esse caso, e responder a ele, antes de chegar lá.',
        explanation:
          'Primeiro o `def`; depois o caso especial: uma lista vazia conta como falso, então `not notas` detecta a turma sem notas e a função devolve 0 antes de chegar à divisão, que daria `ZeroDivisionError`.',
      }),
      quiz({
        kind: 'multiple',
        question: 'Quais expressões levantam uma exceção?',
        options: [
          'int("12a")',
          '{"a": 1}.get("b")',
          '[1, 2, 3][3]',
          '"abc"[1:10]',
        ],
        correct: [0, 2],
        hint: 'Em cada uma, pergunte se o Python ainda tem algo para devolver. Um índice reage como uma fatia quando passa do fim? E o get, como os colchetes?',
        explanation:
          '`int("12a")` levanta `ValueError` e o índice 3 não existe em uma lista de três itens (`IndexError`). Já `get` devolve `None` para uma chave ausente, e uma fatia que passa do tamanho apenas devolve o que existe.',
      }),
      code(
        'python',
        `def analisar(numeros):
    return min(numeros), max(numeros), len(set(numeros))

a, b, c = analisar([4, 9, 4, 1])
print(a + b + c)`,
      ),
      quiz({
        question: 'O que o código acima mostra?',
        options: ['14', '13', '10', '(1, 9, 3)'],
        correct: 1,
        hint: 'Encontre os três números devolvidos antes de somar. O que o set faz com a lista antes de o len contar?',
        explanation:
          'A função devolve uma tupla com o menor (1), o maior (9) e a quantidade de valores distintos (3, porque o conjunto descarta o 4 repetido). Depois do desempacotamento, 1 + 9 + 3 = 13.',
      }),
      quiz({
        question:
          'Qual linha guarda os nomes em ordem alfabética sem alterar a lista `nomes`?',
        options: [
          'nomes.sort()',
          'ordenados = nomes.sort()',
          'ordenados = sorted(nomes)',
          'ordenados = set(nomes)',
        ],
        correct: 2,
        hint: 'São duas exigências: nomes fica como está, e a nova variável recebe os nomes em ordem. Em cada linha, pergunte o que ela altera e o que devolve.',
        explanation:
          '`sorted` devolve uma lista nova e deixa a original como está. `sort` altera a própria lista e devolve `None`, e um conjunto não tem ordem.',
      }),
    ],
  }),

  exercise({
    title: 'Projeto final: boletim da turma',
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
        'Hora de juntar tudo. A coordenação de um curso guarda as notas de cada turma em uma lista de dicionários:',
      ),
      code(
        'python',
        `students = [
    {"name": "Bia", "scores": [8, 6, 10]},
    {"name": "Ana", "scores": [9, 9, 9]},
    {"name": "Caio", "scores": [5, 4, 6]},
]`,
      ),
      p(
        'Complete `class_summary` para devolver um dicionário com três chaves:',
      ),
      ul(
        '`"passed"` (aprovados): lista com os nomes de quem tem **média 6 ou mais**, em ordem alfabética.',
        '`"failed"` (reprovados): lista com os nomes dos demais, em ordem alfabética.',
        '`"best"` (melhor): o nome de quem tem a maior média. Em caso de empate, vale quem aparece primeiro na lista de alunos. Para uma turma vazia, `None`.',
      ),
      code(
        'python',
        `class_summary(students)
# {"passed": ["Ana", "Bia"], "failed": ["Caio"], "best": "Ana"}`,
      ),
      p(
        'Todo aluno tem pelo menos uma nota, e as notas vão de 0 a 10. A média é a soma das notas dividida pela quantidade.',
      ),
      tip(
        'Decomponha antes de escrever. Uma função auxiliar `average(scores)`, declarada acima da principal, resolve a conta que se repete; depois, cada chave do resultado vira um problema pequeno.',
      ),
    ],
    exercise: {
      language: 'python',
      entryFunction: 'class_summary',
      starterCode: `def class_summary(students):
    # 1. calcule a média de cada aluno
    # 2. separe aprovados e reprovados, em ordem alfabética
    # 3. descubra quem tem a maior média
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
          'turma com aprovados e reprovados',
          [
            [
              { name: 'Bia', scores: [8, 6, 10] },
              { name: 'Ana', scores: [9, 9, 9] },
              { name: 'Caio', scores: [5, 4, 6] },
            ],
          ],
          { passed: ['Ana', 'Bia'], failed: ['Caio'], best: 'Ana' },
        ),
        test('turma vazia', [[]], { passed: [], failed: [], best: null }),
      ],
      hiddenTests: [
        test(
          'média exatamente 6 aprova',
          [
            [
              { name: 'Davi', scores: [5, 7] },
              { name: 'Eva', scores: [6, 5] },
            ],
          ],
          { passed: ['Davi'], failed: ['Eva'], best: 'Davi' },
        ),
        test(
          'empate na maior média fica com quem aparece primeiro',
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
          'todos reprovados ainda têm um melhor',
          [
            [
              { name: 'Rui', scores: [2, 3] },
              { name: 'Nina', scores: [5] },
            ],
          ],
          { passed: [], failed: ['Nina', 'Rui'], best: 'Nina' },
        ),
        test('um aluno com uma nota só', [[{ name: 'Zeca', scores: [10] }]], {
          passed: ['Zeca'],
          failed: [],
          best: 'Zeca',
        }),
        test(
          'todas as notas são zero',
          [
            [
              { name: 'Tom', scores: [0, 0] },
              { name: 'Bel', scores: [0] },
            ],
          ],
          { passed: [], failed: ['Bel', 'Tom'], best: 'Tom' },
        ),
        test(
          'alunos com quantidades diferentes de notas',
          [
            [
              { name: 'Iva', scores: [10, 2] },
              { name: 'Otto', scores: [7, 7, 7, 7] },
              { name: 'Caco', scores: [9] },
            ],
          ],
          { passed: ['Caco', 'Iva', 'Otto'], failed: [], best: 'Caco' },
        ),
      ],
    },
  }),
);

export default course({
  slug: 'python-fundamentals',
  title: 'Python: Fundamentos',
  description:
    'Você já sabe o que são variáveis, condições, laços e funções. Agora aprenda a escrevê-los em Python e domine o que a linguagem tem de próprio: indentação, f-strings, fatiamento, tuplas, dicionários, conjuntos, compreensões de lista, exceções e a biblioteca padrão. Lições curtas, com exercícios corrigidos na hora.',
  difficulty: 2,
  categories: ['programming'],
  prerequisites: ['programming-logic-with-javascript'],
  audience:
    'Quem concluiu Lógica de Programação com JavaScript, ou já programa em outra linguagem, e quer escrever Python do jeito que a comunidade escreve.',
  outcomes: [
    'Ler e escrever Python idiomático: indentação, snake_case, def e f-strings.',
    'Manipular textos e sequências com fatiamento, split e join.',
    'Escolher entre lista, tupla, dicionário e conjunto conforme o problema.',
    'Transformar e filtrar coleções com compreensões de lista.',
    'Ler um traceback, tratar exceções com try/except e aproveitar a biblioteca padrão.',
  ],
  modules: [
    doJavascriptAoPython,
    controlandoOFluxo,
    colecoes,
    codigoIdiomatico,
  ],
});
