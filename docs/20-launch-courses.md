# 20 — Launch courses

> Generated from `tools/content/courses/*.mjs` by `node tools/scripts/seed-launch-courses.mjs --plan`. Do not edit by hand: change the course files and regenerate. `--check` fails when this file is stale.

The first courses of the catalog, authored in pt-BR (the primary locale, docs/00). They are created through the admin API by `tools/scripts/seed-launch-courses.mjs`; see [How it is checked](#how-it-is-checked) and [Running the seed](#running-the-seed).

## Catalog

| #   | Course                                                                          | Category                  | Level | Lessons | Time       | Needs first                          |
| --- | ------------------------------------------------------------------------------- | ------------------------- | ----- | ------- | ---------- | ------------------------------------ |
| 1   | [Lógica de Programação com JavaScript](#1-logica-de-programacao-com-javascript) | Programação               | 1/5   | 39      | 4 h 14 min | —                                    |
| 2   | [Python: Fundamentos](#2-python-fundamentos)                                    | Programação               | 2/5   | 30      | 3 h 18 min | Lógica de Programação com JavaScript |
| 3   | [Git e GitHub na Prática](#3-git-e-github-na-pratica)                           | Programação               | 1/5   | 20      | 2 h 16 min | —                                    |
| 4   | [IA para Desenvolvedores](#4-ia-para-desenvolvedores)                           | Inteligência Artificial   | 2/5   | 24      | 2 h 40 min | Lógica de Programação com JavaScript |
| 5   | [Comunicação e Trabalho em Equipe para Devs](#5-comunicacao-para-devs)          | Habilidades Interpessoais | 1/5   | 22      | 2 h 32 min | —                                    |
| 6   | [Carreira em TI: da Primeira Vaga ao Primeiro Ano](#6-carreira-em-ti)           | Carreira                  | 1/5   | 25      | 2 h 42 min | —                                    |

### Learning paths

- **Começando do zero** — quem nunca programou: Lógica de Programação com JavaScript → Git e GitHub na Prática → Python: Fundamentos
- **Programar com IA** — quem já escreve código e quer usar IA com critério: Lógica de Programação com JavaScript → IA para Desenvolvedores
- **Primeira vaga** — quem está se preparando para o mercado: Git e GitHub na Prática → Carreira em TI: da Primeira Vaga ao Primeiro Ano → Comunicação e Trabalho em Equipe para Devs

### What each course owns

Each concept is taught in exactly one lesson of the catalog. Where two courses touch the same subject, this is the split:

- **What a variable, a condition, a loop and a function are** is taught once, in Lógica de Programação com JavaScript. Python: Fundamentos assumes it and teaches how Python writes them, plus what is specific to Python (slicing, tuples, dictionaries, sets, comprehensions, exceptions, modules).
- **Commit messages and pull-request mechanics** belong to Git e GitHub na Prática. **Reviewing code and giving or receiving feedback** belong to Comunicação e Trabalho em Equipe para Devs.
- **Writing prompts and judging generated code** belong to IA para Desenvolvedores. The other courses use AI-graded answers as an assessment format but do not teach prompting.
- **Asking for help, async writing, conflict and negotiation of deadlines** belong to Comunicação. Carreira em TI covers the hiring process, the offer negotiation and the first 90 days, and points to feedback as a habit without teaching the technique.
- **Portfolio and README** belong to Carreira em TI; the Git course teaches the repository mechanics they rely on.

## 1. Lógica de Programação com JavaScript

<a id="1-logica-de-programacao-com-javascript"></a>

`logica-de-programacao-com-javascript` · level 1/5 · 39 lessons · 4 h 14 min

Aprenda a programar do zero. Em lições curtas você entende como um computador segue instruções e escreve suas primeiras funções em JavaScript: variáveis, decisões, repetições, listas e objetos, sempre praticando com exercícios corrigidos na hora.

**For whom:** Quem nunca programou, ou tentou e travou. Não exige conhecimento prévio além de usar um computador ou celular.

**Needs first:** nothing — starts from zero.

**By the end the learner can:**

- Transformar um problema em uma sequência de passos (algoritmo) antes de escrever código.
- Escrever funções em JavaScript com variáveis, condicionais e laços.
- Trabalhar com textos, listas (arrays) e objetos.
- Ler mensagens de erro e investigar por que um código não faz o que deveria.

**Lesson mix:** 18 × Leitura, 17 × Exercício, 3 × Quiz, 1 × Projeto final. Free preview: the first module.

### 1.1 Primeiros passos (free)

Do "o que é programar" até escrever e testar a primeira função: valores, variáveis, operadores e funções.

| Lesson                        | Type      | Min | Teaches                          | Practises / builds on                                                                       |
| ----------------------------- | --------- | --- | -------------------------------- | ------------------------------------------------------------------------------------------- |
| O que é programar             | Leitura   | 5   | `prog.algoritmo` `prog.programa` | —                                                                                           |
| Valores e tipos               | Leitura   | 5   | `js.tipos-basicos`               | `prog.programa`                                                                             |
| Variáveis: let e const        | Leitura   | 6   | `js.variaveis`                   | `js.tipos-basicos`                                                                          |
| Operadores e expressões       | Leitura   | 5   | `js.operadores-aritmeticos`      | `js.variaveis`                                                                              |
| Funções: uma receita com nome | Leitura   | 7   | `js.funcoes`                     | `js.operadores-aritmeticos` `prog.algoritmo`                                                |
| Sua primeira função: o dobro  | Exercício | 5   | —                                | `js.funcoes` `js.operadores-aritmeticos`                                                    |
| Dividindo a conta             | Exercício | 6   | —                                | `js.funcoes` `js.operadores-aritmeticos` `js.variaveis`                                     |
| Revisão: primeiros passos     | Quiz      | 5   | —                                | `prog.algoritmo` `js.tipos-basicos` `js.variaveis` `js.operadores-aritmeticos` `js.funcoes` |

### 1.2 Tomando decisões

Comparações, if/else, operadores lógicos e textos: o código passa a escolher o que fazer em cada situação.

| Lesson                        | Type      | Min | Teaches           | Practises / builds on                                  |
| ----------------------------- | --------- | --- | ----------------- | ------------------------------------------------------ | ----------------------- | ----------------- |
| Comparações e booleanos       | Leitura   | 5   | `js.comparacao`   | `js.tipos-basicos`                                     |
| if, else if e else            | Leitura   | 6   | `js.condicionais` | `js.comparacao` `js.funcoes`                           |
| Par ou ímpar                  | Exercício | 5   | —                 | `js.condicionais` `js.operadores-aritmeticos`          |
| Classificando a nota          | Exercício | 6   | —                 | `js.condicionais` `js.comparacao`                      |
| Operadores lógicos: &&,       |           | e ! | Leitura           | 6                                                      | `js.operadores-logicos` | `js.condicionais` |
| Pode ver o filme?             | Exercício | 6   | —                 | `js.operadores-logicos` `js.comparacao`                |
| Trabalhando com textos        | Leitura   | 6   | `js.strings`      | `js.variaveis`                                         |
| Bom dia, boa tarde, boa noite | Exercício | 7   | —                 | `js.strings` `js.condicionais` `js.operadores-logicos` |

### 1.3 Repetindo tarefas

Laços while e for, o padrão do acumulador e como acompanhar à mão o que o código faz.

| Lesson                                 | Type      | Min | Teaches              | Practises / builds on                                                                                           |
| -------------------------------------- | --------- | --- | -------------------- | --------------------------------------------------------------------------------------------------------------- |
| while: repita enquanto                 | Leitura   | 6   | `js.while`           | `js.condicionais` `js.variaveis`                                                                                |
| for: repita um número de vezes         | Leitura   | 6   | `js.for`             | `js.while`                                                                                                      |
| Soma de 1 até n                        | Exercício | 6   | —                    | `js.for`                                                                                                        |
| Teste de mesa: seguindo o código à mão | Leitura   | 6   | `prog.teste-de-mesa` | `js.for`                                                                                                        |
| Contando vogais                        | Exercício | 7   | —                    | `js.for` `js.strings` `js.condicionais`                                                                         |
| FizzBuzz                               | Exercício | 7   | —                    | `js.condicionais` `js.operadores-aritmeticos` `js.operadores-logicos`                                           |
| Contagem regressiva                    | Exercício | 7   | —                    | `js.for` `js.strings`                                                                                           |
| Revisão: decisões e repetições         | Quiz      | 7   | —                    | `js.comparacao` `js.condicionais` `js.operadores-logicos` `js.strings` `js.while` `js.for` `prog.teste-de-mesa` |

### 1.4 Listas e objetos

Arrays, for...of, objetos e as funções map e filter: como guardar e transformar muitos dados de uma vez.

| Lesson                          | Type      | Min | Teaches                              | Practises / builds on                             |
| ------------------------------- | --------- | --- | ------------------------------------ | ------------------------------------------------- |
| Arrays: listas de valores       | Leitura   | 6   | `js.arrays`                          | `js.variaveis` `js.for`                           |
| O maior número da lista         | Exercício | 7   | —                                    | `js.arrays` `js.for` `js.condicionais`            |
| Percorrendo listas com for...of | Leitura   | 5   | `js.for-of`                          | `js.arrays`                                       |
| Média das notas                 | Exercício | 6   | —                                    | `js.for-of` `js.arrays` `js.condicionais`         |
| Objetos: dados com nome         | Leitura   | 7   | `js.objetos`                         | `js.arrays`                                       |
| Total do carrinho               | Exercício | 7   | —                                    | `js.objetos` `js.for-of`                          |
| Funções de seta, map e filter   | Leitura   | 7   | `js.arrow-functions` `js.map-filter` | `js.arrays` `js.funcoes`                          |
| Nomes dos aprovados             | Exercício | 7   | —                                    | `js.map-filter` `js.arrow-functions` `js.objetos` |

### 1.5 Pensando como dev

Dividir problemas em funções pequenas, ler mensagens de erro, consertar código e planejar uma solução do início ao fim.

| Lesson                                    | Type          | Min | Teaches                 | Practises / builds on                                                                                                            |
| ----------------------------------------- | ------------- | --- | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Dividir para conquistar                   | Leitura       | 6   | `prog.decomposicao`     | `js.funcoes` `prog.algoritmo`                                                                                                    |
| Lendo mensagens de erro                   | Leitura       | 6   | `prog.leitura-de-erros` | `prog.teste-de-mesa`                                                                                                             |
| Conserte o código                         | Exercício     | 8   | —                       | `prog.leitura-de-erros` `prog.teste-de-mesa` `js.arrays`                                                                         |
| Senha forte                               | Exercício     | 8   | —                       | `prog.decomposicao` `js.strings` `js.for-of` `js.operadores-logicos`                                                             |
| Apuração dos votos                        | Exercício     | 8   | —                       | `js.objetos` `js.for-of` `js.condicionais`                                                                                       |
| Revisão final                             | Quiz          | 8   | —                       | `js.funcoes` `js.condicionais` `js.arrays` `js.objetos` `js.for-of` `js.map-filter` `prog.leitura-de-erros` `prog.teste-de-mesa` |
| Projeto final: planeje antes de programar | Projeto final | 15  | —                       | `prog.algoritmo` `prog.decomposicao`                                                                                             |

## 2. Python: Fundamentos

<a id="2-python-fundamentos"></a>

`python-fundamentos` · level 2/5 · 30 lessons · 3 h 18 min

Você já sabe o que são variáveis, condições, laços e funções. Agora aprenda a escrevê-los em Python e domine o que a linguagem tem de próprio: indentação, f-strings, fatiamento, tuplas, dicionários, conjuntos, compreensões de lista, exceções e a biblioteca padrão. Lições curtas, com exercícios corrigidos na hora.

**For whom:** Quem concluiu Lógica de Programação com JavaScript, ou já programa em outra linguagem, e quer escrever Python do jeito que a comunidade escreve.

**Needs first:** Lógica de Programação com JavaScript

**By the end the learner can:**

- Ler e escrever Python idiomático: indentação, snake_case, def e f-strings.
- Manipular textos e sequências com fatiamento, split e join.
- Escolher entre lista, tupla, dicionário e conjunto conforme o problema.
- Transformar e filtrar coleções com compreensões de lista.
- Ler um traceback, tratar exceções com try/except e aproveitar a biblioteca padrão.

**Lesson mix:** 14 × Leitura, 14 × Exercício, 2 × Quiz. Free preview: the first module.

### 2.1 Do JavaScript ao Python (free)

As ideias que você já conhece (variáveis, tipos, funções e textos) escritas do jeito do Python: indentação, def e f-strings.

| Lesson                              | Type      | Min | Teaches             | Practises / builds on                                                             |
| ----------------------------------- | --------- | --- | ------------------- | --------------------------------------------------------------------------------- |
| Por que Python e como ele se parece | Leitura   | 5   | `py.sintaxe-basica` | `prog.algoritmo` `js.funcoes`                                                     |
| Tipos e variáveis                   | Leitura   | 6   | `py.tipos`          | `py.sintaxe-basica` `js.tipos-basicos` `js.variaveis` `js.operadores-aritmeticos` |
| Funções com def                     | Leitura   | 6   | `py.funcoes`        | `py.tipos` `js.funcoes`                                                           |
| O troco da máquina                  | Exercício | 6   | —                   | `py.funcoes` `py.tipos`                                                           |
| Textos e f-strings                  | Leitura   | 6   | `py.strings`        | `py.tipos` `js.strings`                                                           |
| Crachá do evento                    | Exercício | 6   | —                   | `py.strings` `py.funcoes`                                                         |
| Revisão: JavaScript x Python        | Quiz      | 6   | —                   | `py.sintaxe-basica` `py.tipos` `py.funcoes` `py.strings`                          |

### 2.2 Controlando o fluxo

Decisões e repetições com a escrita do Python, e a primeira ferramenta que o JavaScript não tem igual: o fatiamento.

| Lesson               | Type      | Min | Teaches           | Practises / builds on                                         |
| -------------------- | --------- | --- | ----------------- | ------------------------------------------------------------- |
| if, elif e else      | Leitura   | 6   | `py.condicionais` | `py.sintaxe-basica` `js.condicionais` `js.operadores-logicos` |
| Fila da vacinação    | Exercício | 6   | —                 | `py.condicionais` `py.funcoes`                                |
| for, range e while   | Leitura   | 6   | `py.lacos`        | `py.condicionais` `js.for` `js.while`                         |
| Soma dos múltiplos   | Exercício | 7   | —                 | `py.lacos` `py.condicionais`                                  |
| Fatiamento de textos | Leitura   | 7   | `py.fatiamento`   | `py.strings` `py.lacos`                                       |
| É palíndromo?        | Exercício | 7   | —                 | `py.fatiamento` `py.strings`                                  |
| Iniciais do nome     | Exercício | 7   | —                 | `py.fatiamento` `py.lacos`                                    |

### 2.3 Coleções

As quatro coleções do Python e quando usar cada uma: listas, tuplas, dicionários e conjuntos.

| Lesson                          | Type      | Min | Teaches          | Practises / builds on        |
| ------------------------------- | --------- | --- | ---------------- | ---------------------------- |
| Listas                          | Leitura   | 6   | `py.listas`      | `py.fatiamento` `js.arrays`  |
| Lista de presença sem repetição | Exercício | 7   | —                | `py.listas` `py.lacos`       |
| Tuplas e desempacotamento       | Leitura   | 6   | `py.tuplas`      | `py.listas`                  |
| Quem tirou a maior nota         | Exercício | 7   | —                | `py.tuplas` `py.listas`      |
| Dicionários                     | Leitura   | 6   | `py.dicionarios` | `py.tuplas` `js.objetos`     |
| Contador de palavras            | Exercício | 8   | —                | `py.dicionarios` `py.lacos`  |
| Conjuntos                       | Leitura   | 5   | `py.conjuntos`   | `py.listas` `py.dicionarios` |
| Gostos em comum                 | Exercício | 6   | —                | `py.conjuntos` `py.listas`   |

### 2.4 Código idiomático e robusto

Escreva Python como a comunidade escreve: compreensões de lista, tratamento de erros e a biblioteca padrão. No fim, um projeto que junta tudo.

| Lesson                          | Type      | Min | Teaches             | Practises / builds on                                                                                                |
| ------------------------------- | --------- | --- | ------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Compreensões de lista           | Leitura   | 6   | `py.comprehensions` | `py.listas` `js.map-filter`                                                                                          |
| Quadrados dos pares             | Exercício | 5   | —                   | `py.comprehensions`                                                                                                  |
| Erros e exceções                | Leitura   | 7   | `py.excecoes`       | `py.dicionarios` `prog.leitura-de-erros`                                                                             |
| Conversão à prova de erro       | Exercício | 6   | —                   | `py.excecoes` `py.funcoes`                                                                                           |
| Módulos e a biblioteca padrão   | Leitura   | 6   | `py.modulos`        | `py.funcoes` `py.tuplas` `py.dicionarios`                                                                            |
| O pedido mais popular           | Exercício | 7   | —                   | `py.modulos` `py.tuplas`                                                                                             |
| Revisão final                   | Quiz      | 8   | —                   | `py.fatiamento` `py.lacos` `py.listas` `py.tuplas` `py.dicionarios` `py.conjuntos` `py.comprehensions` `py.excecoes` |
| Projeto final: boletim da turma | Exercício | 15  | —                   | `py.dicionarios` `py.comprehensions` `py.listas` `prog.decomposicao`                                                 |

## 3. Git e GitHub na Prática

<a id="3-git-e-github-na-pratica"></a>

`git-e-github-na-pratica` · level 1/5 · 20 lessons · 2 h 16 min

Pare de guardar o projeto em zips. Em lições curtas você aprende a registrar o seu código com Git, criar branches, resolver conflitos sem pânico e desfazer erros, e a trabalhar em equipe no GitHub com pull requests, treinando em situações reais do dia a dia de quem programa.

**For whom:** Quem já escreve algum código e nunca usou Git, ou usa decorando comandos sem entender o que eles fazem. Não exige experiência com terminal além de abrir uma pasta e digitar comandos.

**Needs first:** nothing — starts from zero.

**By the end the learner can:**

- Versionar um projeto do zero: criar o repositório, fazer commits pequenos e ler o histórico.
- Trabalhar com branches, fazer merge e resolver conflitos com segurança.
- Desfazer erros com o comando certo para cada situação, sem perder trabalho nem reescrever histórico compartilhado.
- Sincronizar com o GitHub e manter dependências e segredos fora do repositório.
- Escrever mensagens de commit úteis e levar uma mudança da branch ao merge por um pull request.

**Lesson mix:** 13 × Leitura, 3 × Quiz, 2 × Cenário, 1 × Resposta avaliada por IA, 1 × Projeto final. Free preview: the first module.

### 3.1 Controle de versão do zero (free)

Por que versionar, como o Git organiza o seu projeto e o ciclo que você vai repetir todo dia: editar, preparar, commitar e conferir o histórico.

| Lesson                      | Type    | Min | Teaches             | Practises / builds on                    |
| --------------------------- | ------- | --- | ------------------- | ---------------------------------------- |
| Por que versionar código    | Leitura | 5   | `git.versionamento` | —                                        |
| Repositório e as três áreas | Leitura | 6   | `git.areas`         | `git.versionamento`                      |
| Seu primeiro commit         | Leitura | 6   | `git.commit`        | `git.areas`                              |
| Lendo o histórico           | Leitura | 6   | `git.historico`     | `git.commit`                             |
| Revisão: o ciclo básico     | Quiz    | 6   | —                   | `git.areas` `git.commit` `git.historico` |

### 3.2 Ramificações e desfazer

Branches para experimentar sem medo, merge para juntar o trabalho, conflitos resolvidos com calma e os comandos certos para desfazer cada tipo de erro.

| Lesson                              | Type    | Min | Teaches         | Practises / builds on                                   |
| ----------------------------------- | ------- | --- | --------------- | ------------------------------------------------------- |
| Branches: linhas do tempo paralelas | Leitura | 6   | `git.branch`    | `git.commit`                                            |
| Juntando o trabalho com merge       | Leitura | 6   | `git.merge`     | `git.branch`                                            |
| Conflitos sem pânico                | Leitura | 7   | `git.conflitos` | `git.merge`                                             |
| Desfazendo coisas                   | Leitura | 7   | `git.desfazer`  | `git.historico`                                         |
| Commitei na branch errada           | Cenário | 6   | —               | `git.branch` `git.desfazer`                             |
| Revisão: branches e desfazer        | Quiz    | 7   | —               | `git.branch` `git.merge` `git.conflitos` `git.desfazer` |

### 3.3 Do seu computador para o GitHub

Repositórios remotos, o que deve ficar fora do repositório e mensagens de commit que ajudam quem lê o histórico.

| Lesson                           | Type                     | Min | Teaches                   | Practises / builds on     |
| -------------------------------- | ------------------------ | --- | ------------------------- | ------------------------- |
| Repositórios remotos             | Leitura                  | 7   | `git.remoto`              | `git.branch`              |
| O que não vai para o repositório | Leitura                  | 6   | `git.gitignore`           | `git.commit`              |
| Mensagens de commit que ajudam   | Leitura                  | 6   | `git.mensagens-de-commit` | `git.commit`              |
| Escreva a mensagem do commit     | Resposta avaliada por IA | 6   | —                         | `git.mensagens-de-commit` |

### 3.4 Trabalho em equipe

Pull requests, um fluxo completo para o dia a dia, um conflito na véspera da entrega e o projeto final.

| Lesson                                | Type          | Min | Teaches                 | Practises / builds on                                                                                  |
| ------------------------------------- | ------------- | --- | ----------------------- | ------------------------------------------------------------------------------------------------------ |
| Pull requests                         | Leitura       | 7   | `git.pull-request`      | `git.remoto` `git.merge`                                                                               |
| Um fluxo de trabalho para o dia a dia | Leitura       | 6   | `git.fluxo-de-trabalho` | `git.pull-request`                                                                                     |
| Conflito na véspera da entrega        | Cenário       | 7   | —                       | `git.conflitos` `git.remoto` `git.fluxo-de-trabalho`                                                   |
| Revisão final                         | Quiz          | 8   | —                       | `git.conflitos` `git.desfazer` `git.remoto` `git.gitignore` `git.pull-request` `git.fluxo-de-trabalho` |
| Projeto final: do bug ao merge        | Projeto final | 15  | —                       | `git.fluxo-de-trabalho` `git.mensagens-de-commit` `git.pull-request`                                   |

## 4. IA para Desenvolvedores

<a id="4-ia-para-desenvolvedores"></a>

`ia-para-desenvolvedores` · level 2/5 · 24 lessons · 2 h 40 min

Programe com assistentes de IA sem abrir mão do senso crítico. Você entende como um modelo de linguagem gera código e onde ele erra, escreve prompts que funcionam, revisa e testa o que recebe, depura fornecendo contexto e protege dados e segredos. Com exercícios de código e respostas avaliadas na hora.

**For whom:** Quem já lê e escreve JavaScript básico (funções, condicionais, laços, arrays e objetos) e quer usar assistentes de IA, no chat ou no editor, para programar melhor e com critério.

**Needs first:** Lógica de Programação com JavaScript

**By the end the learner can:**

- Explicar como um modelo de linguagem gera código e reconhecer seus erros típicos, como alucinações e versões desatualizadas.
- Escrever prompts com objetivo, contexto, restrições, formato e exemplos, e melhorar a resposta a cada rodada da conversa.
- Revisar código gerado com um checklist, encontrar erros em casos de borda e usar testes como especificação.
- Pedir ajuda para depurar fornecendo o erro, o trecho mínimo e a diferença entre o esperado e o que aconteceu.
- Usar IA sem expor segredos nem dados pessoais, conferindo dependências e respondendo pelo código que entrega.
- Usar o assistente para aprender mais, em vez de terceirizar o raciocínio.

**Lesson mix:** 14 × Leitura, 2 × Quiz, 3 × Resposta avaliada por IA, 3 × Exercício, 1 × Cenário, 1 × Projeto final. Free preview: the first module.

### 4.1 Como a IA escreve código (free)

O que um modelo de linguagem faz de verdade, o que ele enxerga, onde costuma errar e para que tipo de tarefa vale usá-lo.

| Lesson                           | Type    | Min | Teaches           | Practises / builds on                                 |
| -------------------------------- | ------- | --- | ----------------- | ----------------------------------------------------- |
| O que é um modelo de linguagem   | Leitura | 5   | `ia.llm`          | `prog.algoritmo`                                      |
| Contexto: o que o modelo enxerga | Leitura | 5   | `ia.contexto`     | `ia.llm`                                              |
| Onde a IA erra                   | Leitura | 5   | `ia.limites`      | `ia.llm`                                              |
| Quando usar e quando não usar    | Leitura | 5   | `ia.casos-de-uso` | `ia.limites`                                          |
| Revisão: como a IA funciona      | Quiz    | 6   | —                 | `ia.llm` `ia.contexto` `ia.limites` `ia.casos-de-uso` |

### 4.2 Prompts que funcionam

Como pedir: as partes de um bom prompt, o poder dos exemplos, a conversa como ciclo de ajustes e o pedido de explicação.

| Lesson                                  | Type                     | Min | Teaches               | Practises / builds on                              |
| --------------------------------------- | ------------------------ | --- | --------------------- | -------------------------------------------------- |
| Anatomia de um bom prompt               | Leitura                  | 6   | `ia.prompt-estrutura` | `ia.contexto`                                      |
| Escreva um prompt para gerar uma função | Resposta avaliada por IA | 8   | —                     | `ia.prompt-estrutura`                              |
| Exemplos valem mais que adjetivos       | Leitura                  | 5   | `ia.few-shot`         | `ia.prompt-estrutura`                              |
| Conversar é iterar                      | Leitura                  | 5   | `ia.iteracao`         | `ia.prompt-estrutura` `prog.decomposicao`          |
| Melhore um prompt ruim                  | Resposta avaliada por IA | 8   | —                     | `ia.prompt-estrutura` `ia.few-shot`                |
| Peça explicações, não só respostas      | Leitura                  | 5   | `ia.explicar-codigo`  | `ia.iteracao` `js.map-filter` `prog.teste-de-mesa` |

### 4.3 Programando com IA

Do código gerado ao código confiável: revisar com um checklist, usar testes como especificação e depurar fornecendo o contexto certo.

| Lesson                              | Type                     | Min | Teaches                       | Practises / builds on                                                   |
| ----------------------------------- | ------------------------ | --- | ----------------------------- | ----------------------------------------------------------------------- |
| Código gerado é código não revisado | Leitura                  | 6   | `ia.revisao-de-codigo-gerado` | `ia.limites` `prog.teste-de-mesa` `js.for-of`                           |
| Revise o código da IA: média        | Exercício                | 7   | —                             | `ia.revisao-de-codigo-gerado` `js.arrays` `js.for`                      |
| Revise o código da IA: desconto     | Exercício                | 8   | —                             | `ia.revisao-de-codigo-gerado` `js.condicionais` `js.operadores-logicos` |
| Testes como especificação           | Leitura                  | 6   | `ia.testes`                   | `ia.revisao-de-codigo-gerado`                                           |
| Implemente a partir dos testes      | Exercício                | 9   | —                             | `ia.testes` `js.strings` `js.condicionais`                              |
| Depurando com a IA                  | Leitura                  | 6   | `ia.depuracao`                | `ia.contexto` `prog.leitura-de-erros`                                   |
| Peça ajuda para depurar             | Resposta avaliada por IA | 8   | —                             | `ia.depuracao` `ia.prompt-estrutura`                                    |

### 4.4 Usando IA com responsabilidade

O que nunca colar em uma conversa, quem responde pelo código gerado, como usar IA sem parar de aprender, e o projeto final.

| Lesson                                      | Type          | Min | Teaches          | Practises / builds on                                                                                                                                                  |
| ------------------------------------------- | ------------- | --- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Segredos, dados e segurança                 | Leitura       | 6   | `ia.seguranca`   | `ia.casos-de-uso`                                                                                                                                                      |
| De quem é esse código?                      | Leitura       | 6   | `ia.licencas`    | `ia.limites`                                                                                                                                                           |
| Use IA sem parar de aprender                | Leitura       | 5   | `ia.aprendizado` | `ia.explicar-codigo`                                                                                                                                                   |
| O atalho arriscado                          | Cenário       | 7   | —                | `ia.seguranca`                                                                                                                                                         |
| Revisão final                               | Quiz          | 8   | —                | `ia.limites` `ia.contexto` `ia.casos-de-uso` `ia.few-shot` `ia.iteracao` `ia.explicar-codigo` `ia.testes` `ia.depuracao` `ia.seguranca` `ia.licencas` `ia.aprendizado` |
| Projeto final: seu plano de trabalho com IA | Projeto final | 15  | —                | `ia.prompt-estrutura` `ia.testes` `ia.revisao-de-codigo-gerado` `ia.seguranca`                                                                                         |

## 5. Comunicação e Trabalho em Equipe para Devs

<a id="5-comunicacao-para-devs"></a>

`comunicacao-para-devs` · level 1/5 · 22 lessons · 2 h 32 min

Código bom não basta se ninguém entende a sua mensagem. Aprenda a escrever com clareza, pedir ajuda, avisar atrasos, dar e receber feedback, revisar código sem ferir, resolver conflitos e negociar prazos, praticando em cenários de um time de software e em textos corrigidos por IA.

**For whom:** Estudantes, pessoas em transição de carreira e devs em início de carreira que trabalham (ou vão trabalhar) em times remotos ou híbridos. Não exige saber programar: basta reconhecer termos como bug, deploy e pull request, que são explicados quando aparecem.

**Needs first:** nothing — starts from zero.

**By the end the learner can:**

- Escrever mensagens que começam pelo ponto principal e são respondidas de primeira.
- Pedir ajuda com objetivo, erro completo e o que já foi tentado, sem travar por horas nem interromper à toa.
- Manter um time remoto informado: status, decisões registradas e atrasos avisados cedo.
- Dar feedback sobre o comportamento com situação, comportamento e impacto, e receber feedback sem se defender.
- Escrever e responder comentários de revisão de código de forma específica e respeitosa.
- Conduzir conflitos, negociar escopo e prazo com opções e explicar problemas técnicos para clientes não técnicos.

**Lesson mix:** 10 × Leitura, 4 × Resposta avaliada por IA, 4 × Cenário, 3 × Quiz, 1 × Projeto final. Free preview: the first module.

### 5.1 Comunicação clara (free)

Mensagens que são entendidas de primeira: como escrever, como pedir ajuda e como manter um time remoto informado.

| Lesson                     | Type                     | Min | Teaches             | Practises / builds on                                  |
| -------------------------- | ------------------------ | --- | ------------------- | ------------------------------------------------------ |
| Escreva para ser entendido | Leitura                  | 5   | `com.escrita-clara` | —                                                      |
| Como pedir ajuda           | Leitura                  | 6   | `com.pedir-ajuda`   | `com.escrita-clara`                                    |
| Peça ajuda do jeito certo  | Resposta avaliada por IA | 8   | —                   | `com.pedir-ajuda` `com.escrita-clara`                  |
| Comunicação assíncrona     | Leitura                  | 6   | `com.assincrona`    | `com.escrita-clara`                                    |
| A daily e o atraso         | Cenário                  | 7   | —                   | `com.assincrona`                                       |
| Revisão: comunicação clara | Quiz                     | 6   | —                   | `com.escrita-clara` `com.pedir-ajuda` `com.assincrona` |

### 5.2 Feedback e revisão de código

Dar e receber feedback sem ferir nem se ferir, e aplicar isso onde devs mais trocam críticas: a revisão de código.

| Lesson                            | Type                     | Min | Teaches                | Practises / builds on                                       |
| --------------------------------- | ------------------------ | --- | ---------------------- | ----------------------------------------------------------- |
| Como dar feedback                 | Leitura                  | 6   | `com.dar-feedback`     | `com.escrita-clara`                                         |
| Dê um feedback difícil            | Resposta avaliada por IA | 8   | —                      | `com.dar-feedback`                                          |
| Como receber feedback             | Leitura                  | 5   | `com.receber-feedback` | `com.dar-feedback`                                          |
| Revisão de código entre pessoas   | Leitura                  | 6   | `com.code-review`      | `com.dar-feedback` `com.receber-feedback`                   |
| Reescreva o comentário de revisão | Resposta avaliada por IA | 8   | —                      | `com.code-review`                                           |
| A revisão que doeu                | Cenário                  | 7   | —                      | `com.receber-feedback` `com.code-review`                    |
| Revisão: feedback                 | Quiz                     | 6   | —                      | `com.dar-feedback` `com.receber-feedback` `com.code-review` |

### 5.3 Escuta e conflitos

Entender antes de responder, discordar sem brigar e resolver atritos direto com a pessoa.

| Lesson                | Type    | Min | Teaches            | Practises / builds on                 |
| --------------------- | ------- | --- | ------------------ | ------------------------------------- |
| Escuta ativa          | Leitura | 5   | `com.escuta-ativa` | `com.receber-feedback`                |
| Conflitos no time     | Leitura | 6   | `com.conflitos`    | `com.escuta-ativa` `com.dar-feedback` |
| Mexeram no meu código | Cenário | 7   | —                  | `com.conflitos` `com.escuta-ativa`    |

### 5.4 Prazos, clientes e projeto final

Negociar escopo e prazo sem dizer um não seco, explicar problemas técnicos para quem não é da área e juntar tudo em uma semana difícil.

| Lesson                          | Type                     | Min | Teaches               | Practises / builds on                                                                                                                 |
| ------------------------------- | ------------------------ | --- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Dizer não e negociar prazos     | Leitura                  | 6   | `com.negociar-prazos` | `com.assincrona`                                                                                                                      |
| Só mais uma coisinha até sexta  | Cenário                  | 7   | —                     | `com.negociar-prazos`                                                                                                                 |
| Falando com quem não é técnico  | Leitura                  | 6   | `com.nao-tecnicos`    | `com.escrita-clara`                                                                                                                   |
| Explique o bug para o cliente   | Resposta avaliada por IA | 9   | —                     | `com.nao-tecnicos` `com.escrita-clara`                                                                                                |
| Revisão final                   | Quiz                     | 7   | —                     | `com.pedir-ajuda` `com.assincrona` `com.receber-feedback` `com.escuta-ativa` `com.conflitos` `com.negociar-prazos` `com.nao-tecnicos` |
| Projeto final: a semana difícil | Projeto final            | 15  | —                     | `com.negociar-prazos` `com.assincrona` `com.dar-feedback` `com.escrita-clara`                                                         |

## 6. Carreira em TI: da Primeira Vaga ao Primeiro Ano

<a id="6-carreira-em-ti"></a>

`carreira-em-ti` · level 1/5 · 25 lessons · 2 h 42 min

Um guia honesto para conquistar a primeira vaga em desenvolvimento e começar bem. Entenda as áreas e os níveis, monte um plano de estudos, um portfólio e um currículo que mostram o que você sabe, treine entrevistas e negociação em simulações e chegue preparado aos seus primeiros 90 dias de trabalho.

**For whom:** Estudantes e pessoas em transição de carreira que buscam a primeira vaga em desenvolvimento de software, e quem está no primeiro ano de trabalho na área. Não exige experiência profissional em tecnologia.

**Needs first:** nothing — starts from zero.

**By the end the learner can:**

- Escolher uma área de partida e montar um plano de estudos com metas semanais verificáveis.
- Montar um portfólio enxuto, com README, currículo de uma página e perfil online que mostram o que você sabe fazer.
- Organizar as candidaturas e responder a entrevistas comportamentais com o método STAR.
- Conduzir uma entrevista técnica pensando em voz alta, mesmo quando travar.
- Avaliar uma proposta pelo pacote completo e negociar com educação e dados.
- Atravessar os primeiros 90 dias de trabalho com entregas pequenas, expectativas alinhadas e hábitos de crescimento.

**Lesson mix:** 14 × Leitura, 4 × Quiz, 3 × Resposta avaliada por IA, 3 × Cenário, 1 × Projeto final. Free preview: the first module.

### 6.1 O mapa da área (free)

Antes de estudar qualquer coisa: quais áreas existem, o que se espera de quem está começando e como montar um plano de estudos que você consegue cumprir.

| Lesson                         | Type    | Min | Teaches                | Practises / builds on                           |
| ------------------------------ | ------- | --- | ---------------------- | ----------------------------------------------- |
| As áreas de tecnologia         | Leitura | 6   | `car.areas`            | —                                               |
| Estágio, júnior, pleno, sênior | Leitura | 5   | `car.niveis`           | `car.areas`                                     |
| Monte seu plano de estudos     | Leitura | 6   | `car.plano-de-estudos` | `car.niveis`                                    |
| Revisão: o mapa                | Quiz    | 5   | —                      | `car.areas` `car.niveis` `car.plano-de-estudos` |

### 6.2 Sua vitrine

Como mostrar o que você sabe para quem nunca viu você trabalhar: portfólio, README, currículo, perfil online e networking.

| Lesson                                 | Type                     | Min | Teaches                              | Practises / builds on                                                             |
| -------------------------------------- | ------------------------ | --- | ------------------------------------ | --------------------------------------------------------------------------------- |
| Portfólio: poucos projetos, bem feitos | Leitura                  | 5   | `car.portfolio`                      | `car.plano-de-estudos`                                                            |
| README: a porta de entrada do projeto  | Leitura                  | 5   | `car.readme`                         | `car.portfolio`                                                                   |
| Escreva a abertura do seu README       | Resposta avaliada por IA | 8   | —                                    | `car.readme`                                                                      |
| Currículo de quem está começando       | Leitura                  | 6   | `car.curriculo`                      | `car.portfolio`                                                                   |
| Transforme uma tarefa em resultado     | Resposta avaliada por IA | 7   | —                                    | `car.curriculo`                                                                   |
| Perfil online e networking             | Leitura                  | 6   | `car.perfil-online` `car.networking` | `car.curriculo`                                                                   |
| Revisão: vitrine                       | Quiz                     | 6   | —                                    | `car.portfolio` `car.readme` `car.curriculo` `car.perfil-online` `car.networking` |

### 6.3 O processo seletivo

Da candidatura à proposta: como os processos costumam funcionar, como se preparar para as entrevistas comportamental e técnica e como avaliar e negociar uma oferta.

| Lesson                                    | Type                     | Min | Teaches                         | Practises / builds on                                                                             |
| ----------------------------------------- | ------------------------ | --- | ------------------------------- | ------------------------------------------------------------------------------------------------- |
| Como funciona um processo seletivo        | Leitura                  | 6   | `car.processo-seletivo`         | `car.curriculo`                                                                                   |
| Entrevista comportamental e o método STAR | Leitura                  | 6   | `car.entrevista-comportamental` | `car.processo-seletivo`                                                                           |
| Responda com STAR                         | Resposta avaliada por IA | 8   | —                               | `car.entrevista-comportamental`                                                                   |
| Entrevista técnica: pense em voz alta     | Leitura                  | 6   | `car.entrevista-tecnica`        | `car.processo-seletivo`                                                                           |
| Deu branco na entrevista                  | Cenário                  | 7   | —                               | `car.entrevista-tecnica`                                                                          |
| Proposta e negociação                     | Leitura                  | 6   | `car.negociacao`                | `car.processo-seletivo`                                                                           |
| Qual é a sua pretensão salarial?          | Cenário                  | 7   | —                               | `car.negociacao`                                                                                  |
| Revisão: processo seletivo                | Quiz                     | 6   | —                               | `car.processo-seletivo` `car.entrevista-comportamental` `car.entrevista-tecnica` `car.negociacao` |

### 6.4 Os primeiros 90 dias

Você foi contratado. Como começar bem, lidar com a sensação de não ser bom o bastante e crescer com intenção no primeiro ano.

| Lesson                                                   | Type          | Min | Teaches                    | Practises / builds on                                                                                                                                           |
| -------------------------------------------------------- | ------------- | --- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Começando com o pé direito                               | Leitura       | 6   | `car.primeiros-dias`       | `car.niveis`                                                                                                                                                    |
| Síndrome do impostor                                     | Leitura       | 5   | `car.sindrome-do-impostor` | `car.primeiros-dias`                                                                                                                                            |
| Crescendo de propósito                                   | Leitura       | 5   | `car.crescimento`          | `car.primeiros-dias`                                                                                                                                            |
| A primeira tarefa grande demais                          | Cenário       | 7   | —                          | `car.primeiros-dias` `car.sindrome-do-impostor`                                                                                                                 |
| Revisão final                                            | Quiz          | 7   | —                          | `car.areas` `car.portfolio` `car.processo-seletivo` `car.entrevista-tecnica` `car.negociacao` `car.primeiros-dias` `car.sindrome-do-impostor` `car.crescimento` |
| Projeto final: seu plano de 90 dias para a primeira vaga | Projeto final | 15  | —                          | `car.plano-de-estudos` `car.portfolio` `car.curriculo` `car.networking`                                                                                         |

## How it is checked

`node tools/scripts/seed-launch-courses.mjs --check` runs in CI and needs no API. It fails on any of these:

- **Redundancy:** a concept taught by two lessons anywhere in the catalog.
- **Gaps:** a lesson that practises or requires a concept not taught earlier in the same course or in a declared prerequisite course.
- **Thin teaching:** a reading without a quiz, a module without a graded lesson or not opening with a reading, a lesson teaching more than four concepts, readings under 90 or over 520 words.
- **Weak assessment:** quizzes without an explanation or with the right answer mostly in one position; exercises whose reference solution fails a test, whose starter code already passes, or whose `wrongCode` survives the hidden tests; AI-graded answers whose good sample fails or weak sample passes; scenarios without a good and a bad ending or with fewer than two decisions.
- **Shape:** anything the API would reject (lengths, ids, block nesting), and this document being out of date.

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
node tools/scripts/seed-launch-courses.mjs --only python-fundamentos
node tools/scripts/seed-launch-courses.mjs --draft
```

The seed is idempotent: courses are found by slug, modules and lessons by title; running it again brings existing content back to the spec and re-verifies it. Renaming a lesson in a course file creates a new lesson and reports the old one as an extra to remove in the admin. Python exercises need the API to run with `JUDGE0_URL`; without it, seed the other courses with `--only`.

## Not covered yet

- **en-US translations.** The courses are authored in pt-BR; en-US learners get the pt-BR text through the source-locale fallback (docs/11 §3) until the translations are written in the admin Translations page.
- **Cover images.** Courses are created without a cover; upload them in the admin.
- **Video lessons** (post-launch backlog, docs/15).
- **Next courses:** TypeScript, HTML/CSS, SQL and APIs with Node.js are the natural follow-ups of the two paths above.
