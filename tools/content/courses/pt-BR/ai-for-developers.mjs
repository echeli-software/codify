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
} from '../../lib/blocks.mjs';

// ─── Módulo 1 — Como a IA escreve código ───────────────────────────────────

const comoAIaEscreve = module(
  'Como a IA escreve código',
  'O que um modelo de linguagem faz de verdade, o que ele enxerga, onde costuma errar e para que tipo de tarefa vale usá-lo.',

  reading({
    title: 'O que é um modelo de linguagem',
    minutes: 5,
    teaches: ['ai.llm'],
    requires: ['prog.algorithm'],
    content: [
      h2('Um autocompletar muito treinado'),
      p(
        'Você digita "Bom dia, tudo" no celular e o teclado sugere "bem". Ele não entendeu a sua manhã: apenas viu, em muitos textos, que "bem" costuma vir depois dessas palavras.',
      ),
      p(
        'Um **modelo de linguagem** (em inglês *large language model*, ou **LLM**) é a mesma ideia em escala enorme. Ele foi treinado com uma quantidade gigantesca de textos e de código e aprendeu padrões: que palavra costuma seguir qual, como uma função em JavaScript começa e termina, como se responde a uma pergunta. É ele que está por trás dos assistentes de IA, tanto os de chat quanto os que ficam dentro do editor de código.',
      ),
      h2('Um pedaço de cada vez'),
      p(
        'O modelo não trabalha com palavras inteiras, e sim com **tokens**: pedaços de texto, que podem ser uma palavra, parte dela ou um símbolo como `{`. Para responder, ele calcula quais tokens são mais prováveis depois de tudo o que já foi escrito, escolhe um, acrescenta ao texto e repete. A resposta inteira nasce assim, token por token.',
      ),
      code('javascript', 'function somar(a, b) {\n  return a'),
      p(
        'Depois desse trecho, o token mais provável é `+`, seguido de `b`. O modelo chega a isso sem executar nada: é um padrão que apareceu inúmeras vezes no treinamento.',
      ),
      p(
        'Compare com um programa comum, que segue o algoritmo que alguém escreveu e por isso dá sempre a mesma resposta. O modelo não segue passos escritos para o seu problema: ele produz a continuação mais plausível.',
      ),
      h2('O que isso muda para você'),
      ul(
        'Por padrão, o modelo **não consulta** nada: não abre a documentação, não roda o código, não pesquisa. Algumas ferramentas acrescentam busca ou execução de código em volta dele, mas o modelo em si só gera texto.',
        'Ele **não verifica** se o que escreveu é verdade. Texto provável e texto correto coincidem muitas vezes, mas não sempre.',
        'Ele **soa confiante** sempre, porque aprendeu com textos escritos em tom seguro. O tom da resposta não diz nada sobre ela estar certa.',
      ),
      info(
        'Isso não faz do modelo um brinquedo. Padrões aprendidos em tanto código resolvem muita coisa de verdade. Só define o seu papel: quem confere é você.',
      ),
      quiz({
        question:
          'Você pergunta a um assistente de IA quanto é 3847 × 219 e ele responde na hora, com um número e muita segurança. Sem nenhuma ferramenta de cálculo acoplada, o que aconteceu por dentro?',
        options: [
          'Ele executou a multiplicação como uma calculadora',
          'Ele gerou, token por token, os dígitos que pareciam mais prováveis',
          'Ele buscou o resultado em uma tabela guardada durante o treinamento',
          'Ele pesquisou a conta na internet',
        ],
        correct: 1,
        hint: 'O modelo tem um único jeito de produzir uma resposta, seja uma frase ou uma conta. O que ele faz a cada passo?',
        explanation:
          'O modelo gera texto provável, e um número é só mais uma sequência de tokens. Em contas pequenas e comuns o padrão costuma levar ao resultado certo; em contas grandes, alguns dígitos podem sair errados com o mesmo tom seguro. Por isso contas importantes se conferem em uma calculadora ou rodando código.',
      }),
      quiz({
        question:
          'Um assistente escreve "Com certeza! A solução correta é esta:" antes de mostrar um código. O que essa frase indica sobre o código?',
        options: [
          'Que o código foi testado antes de ser exibido',
          'Que o modelo encontrou a resposta na documentação oficial',
          'Nada: o tom seguro é um padrão de escrita, não um sinal de verificação',
          'Que a chance de erro é menor do que em respostas sem essa frase',
        ],
        correct: 2,
        hint: 'Como essa frase foi produzida? Procure o momento em que algo poderia ter sido executado ou consultado.',
        explanation:
          'A frase foi gerada do mesmo jeito que o resto: como texto provável. O modelo não testou nem consultou nada para escrevê-la, então ela aparece igual antes de um código certo e antes de um código errado.',
      }),
    ],
  }),

  reading({
    title: 'Contexto: o que o modelo enxerga',
    minutes: 5,
    teaches: ['ai.context'],
    requires: ['ai.llm'],
    content: [
      h2('Mesmo modelo, respostas opostas'),
      p(
        'A Lia pergunta ao assistente: "por que minha função não funciona?". Recebe uma lista genérica com dez causas possíveis. O Davi cola a função, a mensagem de erro e o que esperava que acontecesse. Recebe a causa exata na primeira resposta.',
      ),
      p(
        'O modelo é o mesmo. A diferença está no que cada um colocou na frente dele.',
      ),
      h2('A janela de contexto'),
      p(
        'Tudo o que o modelo usa para gerar a resposta precisa estar no **contexto**: o texto da conversa até aqui, mais os arquivos e trechos que a ferramenta enviar junto. O tamanho máximo desse texto, medido em tokens, é a **janela de contexto**.',
      ),
      p(
        'O que está fora da janela não existe para o modelo. Ele não vê o resto do seu projeto, o seu terminal, o banco de dados nem a tela do navegador, a menos que isso tenha sido colocado na conversa por você ou pela ferramenta.',
      ),
      ul(
        'Em um **chat**, entram as suas mensagens, as respostas anteriores e o que você colar ou anexar.',
        'Em um **assistente no editor**, além do seu pedido, a ferramenta costuma enviar o arquivo aberto, trechos de outros arquivos e, às vezes, a saída do terminal. Vale descobrir o que a sua envia.',
      ),
      h2('Memória e conversas longas'),
      p(
        'O modelo não guarda lembrança de uma conversa para outra. Se uma ferramenta "lembra" de você, é porque ela salva anotações e as coloca de volta no contexto. Em uma conversa nova, parta do princípio de que o assistente não sabe nada do seu projeto.',
      ),
      p(
        'Em conversas muito longas, o começo pode ser resumido ou cortado para caber na janela, e detalhes combinados lá atrás se perdem. Se o assistente "esquecer" uma regra, repita-a.',
      ),
      tip(
        'Antes de enviar, pergunte-se: uma pessoa que nunca viu o meu projeto conseguiria responder só com o que está nesta mensagem? Se não, falta contexto.',
      ),
      quiz({
        question:
          'Ontem você explicou a um assistente de chat todas as regras do seu projeto. Hoje abre uma conversa nova e pede "continue de onde paramos". A ferramenta não tem recurso de memória. O que esperar?',
        options: [
          'Ele continua, porque o modelo aprende com cada conversa',
          'Ele continua, mas só com as regras mais importantes',
          'Ele se recusa a responder até você reabrir a conversa antiga',
          'Ele não tem as regras de ontem: você precisa colocá-las de novo no contexto',
        ],
        correct: 3,
        hint: 'Liste o que o modelo enxerga ao escrever a primeira resposta de hoje. Por onde entraria a conversa de ontem?',
        explanation:
          'O modelo não muda nem guarda nada por causa de uma conversa. Tudo o que ele usa está no contexto atual, e uma conversa nova começa vazia. Provavelmente ele vai responder mesmo assim, inventando uma continuação plausível, o que é pior do que admitir que não sabe.',
      }),
      quiz({
        kind: 'multiple',
        question:
          'Seu código lança um erro ao ler um arquivo de configuração. O que vale colocar na mensagem para o assistente?',
        options: [
          'A mensagem de erro completa',
          'O trecho de código que lê o arquivo',
          'O projeto inteiro, por garantia',
          'Um exemplo do conteúdo do arquivo, sem senhas nem chaves',
        ],
        correct: [0, 1, 3],
        hint: 'Para cada item, pergunte: alguém que nunca viu o seu projeto precisaria disso para entender este erro em particular?',
        explanation:
          'O assistente precisa do que é relevante para o problema: o erro, o código envolvido e o formato do dado. Despejar o projeto inteiro ocupa a janela com texto que não ajuda e dilui o que importa.',
      }),
    ],
  }),

  reading({
    title: 'Onde a IA erra',
    minutes: 5,
    teaches: ['ai.limits'],
    requires: ['ai.llm'],
    content: [
      h2('O método que nunca existiu'),
      p(
        'O Téo pediu uma função para remover itens repetidos de uma lista. A resposta veio limpa, usando `lista.unique()`. Ele colou, rodou e recebeu: `TypeError: lista.unique is not a function`.',
      ),
      p(
        'Esse método não existe nos arrays do JavaScript. Mas *parece* que deveria existir, e foi por isso que o modelo o escreveu.',
      ),
      h2('Alucinação'),
      p(
        'Quando o modelo gera algo plausível e falso, chamamos de **alucinação**. Não é mentira nem defeito passageiro: é consequência de gerar o texto mais provável sem conferir. Em código, as mais comuns são:',
      ),
      ul(
        'funções e métodos que não existem;',
        'bibliotecas inventadas, ou com o nome quase certo;',
        'parâmetros e opções que a função real não aceita;',
        'links para páginas de documentação que não existem.',
      ),
      h2('Outros limites'),
      ul(
        '**Data de corte.** O treinamento termina em uma data. O que mudou depois (versões novas, funções descontinuadas) o modelo desconhece, e ele tende a sugerir o jeito antigo.',
        '**Erros sutis de lógica.** O código roda, mas erra em um caso: usa `<` onde deveria ser `<=`, esquece a lista vazia, começa o laço no índice errado.',
        '**Excesso de confiança.** Resposta certa e resposta errada chegam com o mesmo tom. E, se você disser "está errado", ele pode concordar e trocar uma resposta que estava certa.',
        '**Variação.** A escolha de cada token envolve um sorteio entre os mais prováveis. A mesma pergunta pode render respostas diferentes, e só uma delas estar certa.',
      ),
      warn(
        'O erro que quebra na hora é o menos perigoso: você vê. O que custa caro é o código que roda e devolve um resultado errado em silêncio.',
      ),
      quiz({
        question:
          'Um assistente sugere instalar uma biblioteca que você não conhece e mostra um exemplo de uso bem escrito. Qual é o primeiro passo sensato?',
        options: [
          'Conferir, na fonte oficial, se a biblioteca existe e faz o que foi dito',
          'Instalar: um exemplo tão completo mostra que a biblioteca existe',
          'Perguntar ao assistente se ele tem certeza',
          'Fazer o mesmo pedido de novo e ver se o nome se repete',
        ],
        correct: 0,
        hint: 'O assistente conseguiria escrever um exemplo tão bom quanto esse para uma biblioteca que não existe? Teste cada passo com esse caso em mente.',
        explanation:
          'Um exemplo bem escrito é tão fácil de gerar para uma biblioteca inventada quanto para uma real. Perguntar "tem certeza?" ou repetir o pedido só produz mais texto provável; quem confirma a existência é uma fonte fora do modelo.',
      }),
      quiz({
        question:
          'Você pergunta duas vezes como usar uma função de uma biblioteca e recebe duas listas de parâmetros diferentes. O que concluir?',
        options: [
          'A segunda resposta é a certa, por ser a mais recente',
          'As duas estão certas: cada uma vale para uma versão',
          'O assistente está com defeito e não serve para programar',
          'Pelo menos uma está errada, e a documentação da versão que você usa é que decide',
        ],
        correct: 3,
        hint: 'A ordem em que as respostas chegam diz algo sobre serem verdadeiras? Pense no que poderia resolver a dúvida.',
        explanation:
          'Respostas diferentes para a mesma pergunta são esperadas, porque a geração envolve sorteio. A ordem em que vieram não diz qual é a boa, e pode ser que nenhuma seja. O desempate vem de fora: a documentação, ou rodar o código.',
      }),
    ],
  }),

  reading({
    title: 'Quando usar e quando não usar',
    minutes: 5,
    teaches: ['ai.use-cases'],
    requires: ['ai.limits'],
    content: [
      h2('A mesma ferramenta, duas tardes'),
      p(
        'A Nina pediu ao assistente que explicasse uma função antiga, de 40 linhas, que ela precisava alterar. Leu a explicação, conferiu com o código e fez a mudança em meia hora.',
      ),
      p(
        'O Beto pediu um módulo de pagamentos inteiro, assunto que ele não domina, e entregou sem ler. Na semana seguinte, um cliente foi cobrado duas vezes.',
      ),
      p(
        'O que mudou foi a tarefa e, principalmente, a capacidade de cada um de **avaliar** a resposta.',
      ),
      h2('Onde costuma ajudar'),
      ul(
        'Explicar um código que você não escreveu.',
        'Gerar código repetitivo e previsível, o chamado *boilerplate*.',
        'Sugerir casos de teste.',
        'Fazer um primeiro rascunho, que você vai revisar.',
        'Traduzir um trecho de uma linguagem de programação para outra.',
        'Investigar um erro, quando você fornece o contexto.',
      ),
      p(
        'O que esses usos têm em comum: você consegue conferir o resultado com pouco esforço.',
      ),
      h2('Onde costuma atrapalhar'),
      ul(
        '**Decidir o que o sistema deve fazer.** As regras vêm de pessoas: clientes, time, leis. O modelo não as conhece e as substitui por suposições razoáveis.',
        '**Código que você não consegue avaliar.** Se você não saberia dizer se está certo, não tem como assumir a entrega.',
        '**Dados sensíveis.** Senhas, chaves e dados de clientes não devem ir para a conversa. O último módulo trata disso.',
      ),
      h2('A regra que resume tudo'),
      p(
        '**Você responde pelo código que entrega.** Não importa quem digitou. "Foi a IA que escreveu" não explica um defeito para o cliente nem para o seu time.',
      ),
      tip(
        'Um teste rápido antes de pedir: "eu saberia conferir essa resposta?". Se sim, peça. Se não, peça algo menor, ou peça primeiro uma explicação.',
      ),
      quiz({
        question:
          'Qual destas tarefas é a aposta mais segura para delegar a um assistente de IA?',
        options: [
          'Definir qual desconto os clientes antigos devem receber',
          'Escrever a parte de criptografia do sistema, que ninguém do time domina',
          'Gerar o esqueleto de dez funções parecidas, que você vai ler e testar',
          'Analisar a planilha real de salários da empresa',
        ],
        correct: 2,
        hint: 'Para cada tarefa, pergunte quem perceberia um resultado errado e o que está sendo exposto ou decidido no caminho.',
        explanation:
          'Código repetitivo é fácil de conferir, e é isso que torna a delegação segura. As outras opções falham cada uma por um motivo: o desconto é decisão do negócio, a criptografia ninguém conseguiria avaliar, e a planilha de salários é dado sensível.',
      }),
      quiz({
        kind: 'match',
        question: 'Ligue cada pedido ao que o torna uma boa ou má ideia.',
        pairs: [
          [
            'Explicar uma função antiga do projeto',
            'Dá para conferir lendo o próprio código',
          ],
          [
            'Decidir o prazo de devolução da loja',
            'É regra de negócio: quem decide são pessoas',
          ],
          [
            'Colar a tabela de clientes para achar um defeito',
            'Expõe dados sensíveis',
          ],
        ],
        distractors: ['É impossível para um modelo de linguagem'],
        hint: 'Pergunte o que está em jogo em cada pedido: o que sai das suas mãos, quem tem direito de escolher ou como você verificaria a resposta.',
        explanation:
          'Nenhum dos três é impossível para o modelo; o que muda é o risco. Explicação se confere, regra de negócio o modelo só pode supor, e dados de clientes não devem sair da empresa.',
      }),
    ],
  }),

  quizLesson({
    title: 'Revisão: como a IA funciona',
    minutes: 6,
    practices: ['ai.llm', 'ai.context', 'ai.limits', 'ai.use-cases'],
    content: [
      p(
        'Seis situações do dia a dia. Em cada uma, pense no que o modelo tem na frente dele e no que você consegue conferir.',
      ),
      quiz({
        question:
          'Você pede a um assistente a capital de um país e, depois, o modo de usar uma função de uma biblioteca lançada no mês passado. De qual resposta desconfiar mais?',
        options: [
          'Da capital, porque geografia não é assunto de programação',
          'Da biblioteca: ela pode ser posterior à data de corte, e o modelo preenche a lacuna com algo plausível',
          'De nenhuma: o modelo sempre avisa quando não conhece um assunto',
          'Das duas igualmente, porque toda resposta é sorteada ao acaso',
        ],
        correct: 1,
        hint: 'Para cada um dos dois assuntos, pergunte quanto o modelo pode ter lido sobre ele durante o treinamento.',
        explanation:
          'O que surgiu depois do treinamento não está nos padrões que o modelo aprendeu. Em vez de dizer "não conheço", ele costuma montar uma resposta com cara de certa a partir de bibliotecas parecidas. A capital aparece em incontáveis textos e é muito menos arriscada, embora nenhuma resposta venha com garantia.',
      }),
      quiz({
        question:
          'No início de uma conversa longa você combinou: "use sempre `const`". Cinquenta mensagens depois, o assistente passa a usar `let` em tudo. Qual leitura faz sentido?',
        options: [
          'O início da conversa pode ter saído da janela de contexto; vale repetir a regra',
          'O modelo concluiu que `let` é melhor para o seu projeto',
          'Regras combinadas valem só para a resposta seguinte',
          'O modelo está testando a sua atenção',
        ],
        correct: 0,
        hint: 'O que o modelo recebe junto com cada mensagem nova, e isso tem limite de tamanho?',
        explanation:
          'O modelo só usa o que está no contexto. Em conversas longas, o começo pode ser cortado ou resumido, e a regra some junto. Ele não tem opinião sobre o seu projeto nem intenção de testar ninguém; repetir a regra a coloca de volta na janela.',
      }),
      quiz({
        kind: 'multiple',
        question:
          'Quais afirmações sobre modelos de linguagem são verdadeiras?',
        options: [
          'Geram a resposta token por token, escolhendo entre os mais prováveis',
          'Sem ferramentas extras, não executam o código que escrevem',
          'Avisam sempre que estão inventando algo',
          'Podem dar respostas diferentes para a mesma pergunta',
        ],
        correct: [0, 1, 3],
        hint: 'Imagine o modelo escolhendo um pedaço da resposta após o outro. Cada afirmação combina com o que ele faz, e pode saber, nesse momento?',
        explanation:
          'O modelo gera texto provável, com um sorteio que faz as respostas variarem, e por si só não roda nada. Ele não tem como avisar que está inventando, porque não distingue o que conferiu do que apenas soa certo.',
      }),
      quiz({
        question:
          'A Júlia precisa entregar uma função que calcula um imposto. Ela não conhece a regra do imposto e pretende pedir a função ao assistente e entregar se "rodar sem erro". Qual é o problema principal?',
        options: [
          'Assistentes de IA não conseguem escrever funções com contas',
          'Nenhum: se roda sem erro, a regra foi aplicada corretamente',
          'Rodar sem erro não mostra que a regra está certa, e ela não tem como conferir',
          'O código gerado é sempre mais lento do que o escrito à mão',
        ],
        correct: 2,
        hint: 'Suponha que a função devolva 120 quando o imposto deveria ser 150. O que a Júlia veria na tela?',
        explanation:
          'Um código pode rodar perfeitamente e calcular o valor errado. Sem conhecer a regra, a Júlia não distingue um resultado certo de um plausível, e mesmo assim responde pelo que entregar. O caminho é obter a regra com quem a conhece antes de pedir o código.',
      }),
      quiz({
        kind: 'order',
        question:
          'Você recebeu do assistente uma função que usa um método que você nunca viu. Coloque em ordem um caminho sensato.',
        options: [
          'Ler a função e localizar o método desconhecido',
          'Conferir na documentação oficial se o método existe',
          'Rodar a função com alguns valores, inclusive os menos comuns',
          'Incorporar a função ao projeto',
        ],
        hint: 'Pense no que você faria se cada passo desse errado. Quais deles vale fazer antes de qualquer código rodar?',
        explanation:
          'Primeiro você descobre o que não conhece, depois confirma em uma fonte fora do modelo, depois vê o código funcionando. Incorporar ao projeto vem por último, porque desfazer depois custa mais do que conferir antes.',
      }),
      quiz({
        question:
          'O Caio pergunta a um assistente de chat "por que meu laço não para?" sem colar nenhum código. O que o assistente consegue fazer?',
        options: [
          'Abrir o arquivo do Caio e apontar a linha do problema',
          'Nada: sem código ele não gera resposta',
          'Dar a causa exata, pois esse erro tem sempre a mesma origem',
          'Listar causas comuns de laços que não param, sem saber qual é a do Caio',
        ],
        correct: 3,
        hint: 'O que o assistente tem à frente quando responde ao Caio? Separe o que ele enxerga do que só pode supor.',
        explanation:
          'O código do Caio não está no contexto, então o modelo responde com o que é típico para essa pergunta. Pode até ajudar, mas é uma lista genérica. Com o laço colado na mensagem, a resposta trata do caso dele.',
      }),
    ],
  }),
);

// ─── Módulo 2 — Prompts que funcionam ──────────────────────────────────────

const prompts = module(
  'Prompts que funcionam',
  'Como pedir: as partes de um bom prompt, o poder dos exemplos, a conversa como ciclo de ajustes e o pedido de explicação.',

  reading({
    title: 'Anatomia de um bom prompt',
    minutes: 6,
    teaches: ['ai.prompt-structure'],
    requires: ['ai.context'],
    content: [
      h2('Dois pedidos, a mesma necessidade'),
      p(
        '**Prompt** é o texto que você envia ao assistente. Veja um pedido bem comum:',
      ),
      quote('faz uma função de desconto'),
      p(
        'Para responder, o modelo precisa adivinhar a linguagem, os parâmetros, a regra do desconto, o que fazer com valores inválidos e o formato do retorno. Ele vai adivinhar tudo, com a confiança de sempre, e a chance de acertar todas as apostas é pequena. Agora compare:',
      ),
      code(
        'text',
        'Escreva uma função em JavaScript chamada\nprecoComDesconto(preco, percentual).\n\nContexto: é para o carrinho de uma loja. Os preços são\nnúmeros inteiros, em centavos.\n\nRegras:\n- percentual vai de 0 a 100; fora disso, devolva null.\n- arredonde o resultado para baixo.\n\nExemplo: precoComDesconto(1000, 15) devolve 850.\n\nResponda só com a função, sem bibliotecas externas.',
      ),
      h2('As cinco partes'),
      table(
        ['Parte', 'Pergunta que responde', 'No exemplo'],
        [
          '**Objetivo**',
          'O que eu quero?',
          'Uma função com nome e parâmetros definidos',
        ],
        [
          '**Contexto**',
          'Onde isso vai ser usado?',
          'Carrinho de loja, preços em centavos',
        ],
        [
          '**Restrições**',
          'Que regras e limites valem?',
          'Faixa do percentual, arredondamento, sem bibliotecas',
        ],
        ['**Formato**', 'Como quero receber a resposta?', 'Só a função'],
        [
          '**Exemplo**',
          'Como é um resultado certo?',
          '1000 com 15% devolve 850',
        ],
      ),
      p(
        'Nem todo pedido precisa das cinco. Mas, quando uma resposta vier torta, quase sempre uma delas estava faltando.',
      ),
      tip(
        'Escrever um bom prompt obriga você a decidir o que quer. É comum perceber, no meio da escrita, que você ainda não tinha pensado no valor inválido. Metade do ganho está aí, antes mesmo da resposta.',
      ),
      quiz({
        question:
          'Você pede "crie uma função que valida idade" e recebe uma função em outra linguagem, que lança um erro para menores de 18. Você queria JavaScript e um retorno `true` ou `false` para idades de 0 a 120. O que explica o resultado?',
        options: [
          'O assistente não entende pedidos escritos em português',
          'Faltou repetir o pedido para ele acertar na segunda tentativa',
          'O prompt não trazia linguagem, regras nem formato de retorno, e o modelo preencheu as lacunas com suposições',
          'Validar idade é uma tarefa difícil demais para um assistente',
        ],
        correct: 2,
        hint: 'Releia o pedido como se você fosse outra pessoa. Quais dos seus desejos estão mesmo escritos ali, e quem decidiu o resto?',
        explanation:
          'O modelo respondeu ao que estava escrito e completou o resto com o que é comum em pedidos parecidos. Cada lacuna do prompt vira uma aposta. Dizer a linguagem, a faixa válida e o tipo de retorno elimina três apostas de uma vez.',
      }),
      quiz({
        kind: 'match',
        question: 'Ligue cada trecho de um prompt à parte que ele representa.',
        pairs: [
          [
            '"É para um app de entregas; as distâncias vêm em metros"',
            'Contexto',
          ],
          ['"Não use bibliotecas externas"', 'Restrição'],
          [
            '"Responda com a função e uma linha sobre cada parâmetro"',
            'Formato',
          ],
          ['"Para 1500, o resultado é 1.5 km"', 'Exemplo'],
        ],
        hint: 'Cada trecho fala do código, da situação em que ele será usado ou da resposta que você vai receber? Um deles mostra em vez de descrever.',
        explanation:
          'Contexto diz onde o código vai viver, restrição diz o que não pode, formato diz como a resposta deve chegar e exemplo mostra um resultado certo. Separar as partes ajuda a notar qual delas ficou de fora.',
      }),
    ],
  }),

  aiPrompt({
    title: 'Escreva um prompt para gerar uma função',
    minutes: 8,
    practices: ['ai.prompt-structure'],
    content: [
      p(
        'Agora quem escreve o prompt é você. Você **não** vai escrever a função: vai escrever o pedido que enviaria a um assistente de IA.',
      ),
      h2('A necessidade'),
      p(
        'O formulário de cadastro de uma loja precisa conferir o CEP digitado. Um CEP válido tem **8 dígitos**, com um **hífen opcional** depois do quinto:',
      ),
      table(
        ['Entrada', 'É válido?'],
        ['`"01310-100"`', 'Sim'],
        ['`"01310100"`', 'Sim'],
        ['`"0131-0100"`', 'Não: hífen no lugar errado'],
        ['`"1234"`', 'Não: faltam dígitos'],
        ['`"01310-10a"`', 'Não: tem uma letra'],
      ),
      p('A função recebe uma string e devolve `true` ou `false`.'),
      tip(
        'Passe pelas cinco partes: objetivo, contexto, restrições, formato e exemplo. Lembre que o assistente não viu esta tabela: o que não estiver no seu prompt, ele vai supor.',
      ),
    ],
    aiPrompt: {
      promptText:
        'Escreva o prompt que você enviaria a um assistente de IA para obter uma função em JavaScript que valida um CEP brasileiro (8 dígitos, com hífen opcional depois do quinto). Escreva o pedido, não a função.',
      graderNotes:
        'O aluno acabou de aprender as partes de um prompt (objetivo, contexto, restrições, formato, exemplo). Uma boa resposta é um prompt de 50 a 150 palavras que: diz a linguagem (JavaScript); descreve a entrada (uma string) e o retorno (true ou false); explica a regra do hífen opcional depois do quinto dígito; traz ao menos um exemplo de entrada e saída ou um caso de borda; e declara alguma restrição ou formato de resposta (sem bibliotecas, só a função, com comentários etc.). Se o aluno escrever a função em vez do prompt, a resposta não atende à tarefa.',
      passThreshold: 60,
      rubric: [
        rubric.minWords('Tem detalhe suficiente (40 palavras ou mais)', 40),
        rubric.any('Diz a linguagem', ['javascript']),
        rubric.any('Descreve o que a função devolve', [
          'retorn',
          'devolv',
          'boolean',
        ]),
        rubric.any('Explica a regra do hífen', [
          'hífen',
          'hifen',
          'traço',
          'traco',
        ]),
        rubric.llm(
          'Inclui exemplos de entrada e saída ou casos de borda',
          'O prompt traz pelo menos um exemplo concreto de entrada com o resultado esperado, ou cita casos de borda (string vazia, letras, hífen no lugar errado, dígitos a menos)? Não basta dizer "trate os casos de borda" sem citar nenhum.',
          ['exemplo', 'true', 'false', 'vazi'],
        ),
        rubric.llm(
          'Declara restrições ou o formato da resposta',
          'O prompt diz como a resposta deve vir ou o que não pode ser usado (por exemplo: apenas a função, sem bibliotecas externas, com comentários, com ou sem explicação)?',
          ['bibliotec', 'apenas', 'format', 'coment'],
        ),
      ],
      samples: {
        good: 'Escreva uma função em JavaScript chamada validarCep(cep). Contexto: ela será usada no formulário de cadastro de uma loja, para conferir o que a pessoa digitou. A função recebe uma string e devolve true quando o CEP é válido e false quando não é. Regras: um CEP válido tem exatamente 8 dígitos e pode ter um hífen, mas apenas depois do quinto dígito. Qualquer outro caractere torna o CEP inválido. Exemplos: validarCep("01310-100") devolve true; validarCep("01310100") devolve true; validarCep("0131-0100") devolve false; validarCep("1234") devolve false; uma string vazia devolve false. Restrições: não use bibliotecas externas. Formato da resposta: apenas a função, com um comentário curto explicando cada verificação.',
        weak: 'Faz uma função em JavaScript que valida CEP, por favor. Tem que funcionar direito.',
      },
    },
  }),

  reading({
    title: 'Exemplos valem mais que adjetivos',
    minutes: 5,
    teaches: ['ai.few-shot'],
    requires: ['ai.prompt-structure'],
    content: [
      h2('Três tentativas'),
      p(
        'A Marina pediu: "gere um identificador amigável para o título de cada artigo do blog". Recebeu `Artigo_Como_Usar_Arrays`. Tentou de novo com mais adjetivos: "amigável, limpo e moderno". Recebeu `como.usar.arrays`. Na terceira tentativa, parou de descrever e mostrou:',
      ),
      code(
        'text',
        'Converta títulos em identificadores, seguindo os exemplos:\n\n"Como usar arrays"      -> "como-usar-arrays"\n"Olá, mundo!"           -> "ola-mundo"\n"  10 dicas de   JS  "  -> "10-dicas-de-js"\n\nAgora converta: "O que é uma função?"',
      ),
      p(
        'Veio `o-que-e-uma-funcao`, de primeira. Três exemplos disseram o que nenhum adjetivo conseguiu: minúsculas, hífen no lugar dos espaços, sem acentos, sem pontuação, sem espaços sobrando.',
      ),
      h2('Por que funciona'),
      p(
        'Um modelo de linguagem é bom em continuar padrões. "Limpo" e "moderno" significam coisas diferentes para cada pessoa; um par **entrada → saída** tem um significado só. Dar alguns exemplos dentro do próprio prompt é uma técnica conhecida como *few-shot*.',
      ),
      h2('Como escolher os exemplos'),
      ul(
        '**De dois a cinco** costumam bastar. Com um só, o modelo pode se prender aos detalhes dele.',
        '**Varie os casos.** Se todos forem parecidos, não dá para saber onde está a regra.',
        '**Inclua os casos de borda:** a entrada vazia, o valor no limite, o texto com acento. É onde o código gerado mais erra.',
        '**Mostre o formato da saída.** Se quer um objeto com certos campos, escreva um objeto de exemplo em vez de descrevê-lo.',
      ),
      warn(
        'Exemplo errado ensina errado. O modelo segue o que você mostrou, inclusive o engano. Confira cada par antes de enviar.',
      ),
      quiz({
        question:
          'Você quer que o assistente classifique mensagens de clientes como `"duvida"`, `"reclamacao"` ou `"elogio"`, mas ele responde com parágrafos inteiros. O que tende a resolver melhor?',
        options: [
          'Escrever "SEJA OBJETIVO" em letras maiúsculas',
          'Mostrar três mensagens de exemplo, cada uma seguida apenas da sua categoria',
          'Repetir o mesmo pedido até a resposta vir curta',
          'Explicar em mais detalhes o que é uma reclamação',
        ],
        correct: 1,
        hint: 'O que está faltando ao assistente: esforço, o significado das palavras ou uma noção clara de como é uma resposta?',
        explanation:
          'Os exemplos mostram ao mesmo tempo o critério e o formato: uma mensagem, uma palavra. O modelo continua o padrão que vê. Maiúsculas e repetição não acrescentam informação sobre como a resposta deve ser.',
      }),
      quiz({
        question:
          'Para pedir uma função que formata nomes, você separou estes exemplos: "ana" vira "Ana", "bia" vira "Bia", "leo" vira "Leo". O que está fraco nesse conjunto?',
        options: [
          'São exemplos demais para um pedido simples',
          'Os exemplos deveriam estar em inglês',
          'Falta um adjetivo dizendo o estilo desejado',
          'São todos do mesmo tipo: nenhum mostra nome composto, espaço sobrando ou texto vazio',
        ],
        correct: 3,
        hint: 'Imagine pessoas reais digitando o nome em um formulário. Para o que elas digitam, esses exemplos diriam à função o que fazer?',
        explanation:
          'Três exemplos iguais informam o mesmo que um. O modelo fica sem saber o que fazer com "ana maria", com "  ana " ou com uma string vazia, e vai supor. Exemplos variados, com os casos de borda, são os que definem a regra.',
      }),
    ],
  }),

  reading({
    title: 'Conversar é iterar',
    minutes: 5,
    teaches: ['ai.iteration'],
    requires: ['ai.prompt-structure', 'prog.decomposition'],
    content: [
      h2('Cinco versões, nenhuma boa'),
      p(
        'O Igor pediu uma função que ordena produtos por preço. Testou e viu que os produtos sem preço apareciam no começo da lista. Escreveu: "não funcionou, tenta de novo". Recebeu outra versão, com outro problema. Repetiu. Vinte minutos depois, tinha cinco versões e nenhuma boa.',
      ),
      p(
        'Não faltou paciência. Faltou **informação**: a cada rodada, o modelo recebia o mesmo contexto e produzia outra resposta plausível.',
      ),
      h2('A primeira resposta é um rascunho'),
      p(
        'Trate a conversa como um ciclo: pedir, testar, contar o que observou, pedir de novo. Cada volta deve acrescentar algo que o modelo ainda não tinha.',
      ),
      table(
        ['Em vez de', 'Escreva'],
        [
          '"Não funcionou."',
          '"Com um item de preço `null` na lista, ele veio primeiro. Itens sem preço devem ir para o fim."',
        ],
        ['"Deu erro."', 'A mensagem de erro inteira, colada como apareceu'],
        [
          '"Melhora isso."',
          '"Mostre duas alternativas e diga a vantagem e o custo de cada uma."',
        ],
      ),
      h2('Divida tarefas grandes'),
      p(
        'Pedir "um cadastro completo" de uma vez gera muito código e pouca chance de revisão. Decomponha, como faria ao programar sozinho: primeiro a validação, depois o salvamento, depois as mensagens. Confira cada parte antes de seguir, para que um erro do início não contamine o resto.',
      ),
      h2('Quando recomeçar'),
      p(
        'Às vezes a conversa azeda: o assistente repete o mesmo erro, mistura versões antigas ou ignora o que foi combinado. Insistir raramente ajuda, porque as tentativas ruins continuam no contexto e influenciam as próximas. Abra uma conversa nova com um resumo: o objetivo, o que já funciona e o ponto exato do problema.',
      ),
      quiz({
        question:
          'O assistente gerou uma função que falha quando a lista está vazia. Qual mensagem tem mais chance de trazer a correção certa?',
        options: [
          '"Com `[]`, a função devolve `NaN`. Nesse caso ela deve devolver `0`."',
          '"Está errado, corrija."',
          '"Você tem certeza de que isso funciona?"',
          '"Reescreva tudo de um jeito melhor."',
        ],
        correct: 0,
        hint: 'Coloque-se no lugar do assistente. Só com a mensagem, você saberia o que testar e a qual resultado chegar?',
        explanation:
          'A primeira mensagem traz a entrada, o que aconteceu e o que deveria acontecer. As outras não dizem onde está o problema, e o modelo fica livre para mudar qualquer coisa, inclusive o que já estava certo.',
      }),
      quiz({
        question:
          'Depois de quinze mensagens, o assistente volta a propor uma solução que você já descartou duas vezes. O que fazer?',
        options: [
          'Repetir a mesma instrução, agora em maiúsculas',
          'Aceitar: se ele insiste, a solução deve ser boa',
          'Começar uma conversa nova com um resumo do objetivo, do que funciona e do problema',
          'Colar o projeto inteiro para ele entender melhor',
        ],
        correct: 2,
        hint: 'O que o modelo lê toda vez que responde? Pergunte o que cada opção acrescenta a esse texto ou retira dele.',
        explanation:
          'A solução descartada continua no contexto e segue influenciando as respostas. Uma conversa nova, com um resumo enxuto, tira esse peso. A insistência do modelo não é sinal de qualidade: ele não tem convicção, só continua o texto que tem à frente.',
      }),
    ],
  }),

  aiPrompt({
    title: 'Melhore um prompt ruim',
    minutes: 8,
    practices: ['ai.prompt-structure', 'ai.few-shot'],
    content: [
      p(
        'Um colega enviou este pedido a um assistente e reclamou que "a IA só devolve bobagem":',
      ),
      quote('faz um código de login aí'),
      p('Conversando com ele, você descobre o que ele realmente precisa:'),
      ul(
        'Uma função em JavaScript chamada `validarLogin(email, senha)`.',
        'Ela devolve um objeto `{ ok, erro }`: `ok` é `true` ou `false`, e `erro` é uma mensagem, ou `null` quando está tudo certo.',
        'O e-mail precisa ter um `@`, com texto antes e depois.',
        'A senha precisa ter pelo menos 8 caracteres.',
        'A função só confere o formato dos dados: não consulta banco de dados nem cria sessão.',
      ),
      tip(
        'Mostrar vale mais que descrever: inclua pelo menos dois exemplos de chamada com o retorno esperado, um válido e um inválido.',
      ),
    ],
    aiPrompt: {
      promptText:
        'Reescreva o prompt "faz um código de login aí" para que um assistente de IA consiga gerar a função de que o seu colega precisa. Use as partes de um bom prompt e inclua exemplos de entrada e saída.',
      graderNotes:
        'O aluno conhece as partes de um prompt (objetivo, contexto, restrições, formato, exemplo) e a técnica de dar exemplos de entrada e saída. Uma boa resposta é um prompt de 60 a 180 palavras que: nomeia a função validarLogin(email, senha) e a linguagem JavaScript; descreve o objeto de retorno { ok, erro }; traz as duas regras (e-mail com @ e texto antes e depois; senha com pelo menos 8 caracteres); deixa claro que é só validação de formato; e inclui pelo menos dois exemplos de chamada com o retorno esperado, de preferência um válido e um inválido. Se o aluno escrever a função em vez do prompt, a resposta não atende à tarefa.',
      passThreshold: 60,
      rubric: [
        rubric.minWords('Tem detalhe suficiente (45 palavras ou mais)', 45),
        rubric.all('Nomeia a função e os parâmetros', [
          'validarlogin',
          'email',
          'senha',
        ]),
        rubric.any('Descreve o que a função devolve', [
          'retorn',
          'devolv',
          'objeto',
        ]),
        rubric.any('Traz a regra do tamanho da senha', [
          'pelo menos 8',
          'ao menos 8',
          'mínimo de 8',
          'minimo de 8',
          'no mínimo 8',
          'no minimo 8',
          '8 caracteres',
          'oito caracteres',
        ]),
        rubric.llm(
          'Inclui exemplos de entrada e saída',
          'O prompt traz pelo menos dois exemplos concretos de chamada da função com o retorno esperado (por exemplo, um login válido que devolve ok true e um inválido que devolve ok false com mensagem de erro)?',
          ['exemplo', 'ok: true', 'ok: false', '@'],
        ),
        rubric.llm(
          'Dá contexto, restrições ou formato da resposta',
          'O prompt diz a linguagem, onde a função será usada ou o que ela não deve fazer (não consulta banco, só valida formato), e declara alguma restrição ou formato de resposta (apenas a função, sem bibliotecas etc.)?',
          ['javascript', 'bibliotec', 'apenas', 'format'],
        ),
      ],
      samples: {
        good: 'Escreva uma função em JavaScript chamada validarLogin(email, senha). Contexto: ela confere apenas o formato dos dados de um formulário de login, antes do envio ao servidor; não consulta banco de dados nem cria sessão. A função devolve um objeto { ok, erro }. Regras: o email precisa ter um @ com texto antes e depois; a senha precisa ter pelo menos 8 caracteres. Quando tudo está certo, devolva { ok: true, erro: null }. Quando algo falha, devolva ok: false e uma mensagem curta em erro. Exemplos: validarLogin("ana@exemplo.com", "segredo123") devolve { ok: true, erro: null }; validarLogin("ana.exemplo.com", "segredo123") devolve { ok: false, erro: "E-mail inválido" }; validarLogin("ana@exemplo.com", "123") devolve { ok: false, erro: "Senha curta demais" }. Restrições: não use bibliotecas externas. Formato: apenas a função, sem texto de explicação.',
        weak: 'Faça um código de login completo em JavaScript, com e-mail e senha, bem feito, seguro e sem erros.',
      },
    },
  }),

  reading({
    title: 'Peça explicações, não só respostas',
    minutes: 5,
    teaches: ['ai.explain-code'],
    requires: ['ai.iteration', 'js.map-filter', 'prog.tracing'],
    content: [
      h2('Uma linha que ninguém explicou'),
      p('A Paula encontrou esta linha em um projeto que acabou de assumir:'),
      code(
        'javascript',
        'const nomes = usuarios.filter((u) => u.ativo).map((u) => u.nome);',
      ),
      p(
        'Ela poderia pedir "reescreve isso de um jeito mais simples" e seguir em frente sem entender. Preferiu pedir: "explique esta linha passo a passo e mostre o que ela devolve para uma lista com dois usuários, um ativo e um inativo". Dois minutos depois, sabia ler aquela linha e todas as parecidas do projeto.',
      ),
      h2('Pedidos que ensinam'),
      ul(
        '**Linha a linha.** "Explique o que cada linha faz e por que ela é necessária."',
        '**Com valores concretos.** "Mostre o valor de cada variável, passo a passo, para a entrada `[3, 0, 5]`." É um teste de mesa feito pelo assistente, que você acompanha e confere.',
        '**Comparando abordagens.** "Mostre a versão com `for` e a versão com `filter`. Quando cada uma é melhor?"',
        '**No seu nível.** "Explique para quem conhece `for` e `if`, mas nunca usou esse método."',
        '**Com perguntas de checagem.** "Faça três perguntas para eu verificar se entendi. Só mostre as respostas depois que eu responder."',
      ),
      h2('Explicação também se confere'),
      p(
        'A explicação é gerada do mesmo jeito que o código: como texto provável. Ela pode descrever, com toda a segurança, algo que o código não faz. Por isso confira a parte que importa: rode o trecho com o exemplo e veja se o resultado bate com o que foi explicado.',
      ),
      info(
        'A meta é sair da conversa sabendo mais do que quando entrou. Se você copiou a resposta e não saberia explicá-la, o problema foi resolvido, mas o entendimento ficou com a ferramenta.',
      ),
      quiz({
        question:
          'O assistente entregou uma função de 12 linhas que funciona, mas há duas linhas que você não entende. Qual pedido aproveita melhor a ferramenta?',
        options: [
          '"Deixe o código mais curto."',
          '"Explique essas duas linhas e mostre o valor das variáveis para uma entrada de exemplo."',
          '"Confirme que o código está correto."',
          '"Troque os nomes das variáveis por nomes melhores."',
        ],
        correct: 1,
        hint: 'A função já funciona. O que ainda falta a você antes de aceitá-la, e qual resposta traria isso?',
        explanation:
          'Uma explicação com valores concretos transforma as linhas obscuras em algo que você consegue acompanhar e conferir rodando. Encurtar ou renomear não aumenta o seu entendimento, e pedir uma confirmação só gera um "sim" sem verificação.',
      }),
      quiz({
        question:
          'O assistente explica: "essa função devolve a lista em ordem crescente". Você roda com `[3, 1, 2]` e recebe `[3, 2, 1]`. O que isso mostra?',
        options: [
          'Que o seu ambiente de execução está com defeito',
          'Que, na dúvida, vale a explicação, por ser mais detalhada',
          'Que a função se comporta de um jeito diferente a cada chamada',
          'Que a explicação também pode estar errada, e que a execução é o que decide',
        ],
        correct: 3,
        hint: 'Compare as duas fontes: como o assistente chegou àquela frase, e como você chegou a [3, 2, 1]?',
        explanation:
          'O modelo descreveu o que uma função assim normalmente faria, sem executá-la. Entre o que o texto diz e o que o código faz ao rodar, vale o que o código faz. A explicação serve como guia de leitura, não como prova.',
      }),
    ],
  }),
);

// ─── Módulo 3 — Programando com IA ─────────────────────────────────────────

const programando = module(
  'Programando com IA',
  'Do código gerado ao código confiável: revisar com um checklist, usar testes como especificação e depurar fornecendo o contexto certo.',

  reading({
    title: 'Código gerado é código não revisado',
    minutes: 6,
    teaches: ['ai.reviewing-generated-code'],
    requires: ['ai.limits', 'prog.tracing', 'js.for-of'],
    content: [
      h2('Roda, não dá erro e está errado'),
      p(
        'O pedido era uma função que diz se alguém pode se inscrever em um evento "para pessoas a partir de 18 anos". O assistente gerou:',
      ),
      code(
        'javascript',
        'function podeSeInscrever(idade) {\n  if (idade > 18) {\n    return true;\n  }\n  return false;\n}',
      ),
      p(
        'Parece certa, e `podeSeInscrever(30)` devolve `true`. Agora faça o teste de mesa com `18`: `18 > 18` é falso, e quem tem exatamente 18 anos fica de fora. O pedido dizia "a partir de 18".',
      ),
      h2('O rascunho de um colega apressado'),
      p(
        'Trate todo código gerado como o rascunho de alguém rápido, que não rodou nada e não conhece o seu projeto. Antes de aceitar, passe por seis perguntas:',
      ),
      ol(
        '**Faz o que foi pedido?** Releia o pedido e compare, regra por regra.',
        '**E nos casos de borda?** Lista vazia, zero, número negativo, texto vazio, o valor exato do limite.',
        '**Os nomes existem?** Confira métodos, funções e bibliotecas que você não conhece.',
        '**E com entrada inválida?** O que acontece se chegar `null`, um texto no lugar de um número, um campo faltando?',
        '**Eu entendo cada linha?** Se não, peça a explicação antes de aceitar.',
        '**Eu rodei?** Ler não substitui executar com valores reais.',
      ),
      tip(
        'Os limites são o primeiro lugar para olhar. Sempre que vir `<`, `>`, `<=` ou `>=`, teste o valor exato da fronteira.',
      ),
      p(
        'Pode parecer trabalho demais para um código que "já veio pronto". Mas revisar leva minutos: bem menos do que escrever do zero, e muito menos do que caçar o defeito depois que ele chegou aos usuários.',
      ),
      code(
        'javascript',
        '// Pedido: devolver o maior número da lista.\nfunction maior(lista) {\n  let resultado = 0;\n  for (const n of lista) {\n    if (n > resultado) {\n      resultado = n;\n    }\n  }\n  return resultado;\n}',
      ),
      quiz({
        question:
          'O assistente gerou a função acima. Com qual entrada ela devolve um resultado errado?',
        options: ['`[3, 9, 4]`', '`[7]`', '`[-5, -2, -8]`', '`[0, 1]`'],
        correct: 2,
        hint: 'Anote o valor de resultado antes do laço e acompanhe item por item. O valor devolvido sempre veio da lista?',
        explanation:
          '`resultado` começa em 0. Em uma lista só de negativos, nenhum número é maior que 0, e a função devolve 0, que nem está na lista (o certo seria -2). Com valores positivos o defeito não aparece, e é por isso que os casos de borda fazem parte da revisão.',
      }),
      quiz({
        kind: 'multiple',
        question:
          'Um código gerado passou no único teste que você fez, com valores "normais". O que ainda falta conferir antes de aceitar?',
        options: [
          'Os casos de borda, como lista vazia e valores no limite',
          'Se os métodos e bibliotecas usados existem de verdade',
          'Se há um comentário em cada linha',
          'Se você entende o que cada linha faz',
        ],
        correct: [0, 1, 3],
        hint: 'Para cada item, pergunte: se você pulasse essa conferência, um erro poderia chegar ao projeto sem ninguém notar?',
        explanation:
          'Um teste com valores comuns cobre só o caminho mais fácil. Bordas, nomes inventados e trechos que você não entende são onde os erros de código gerado se escondem. Quantidade de comentários não diz se o código está certo.',
      }),
    ],
  }),

  exercise({
    title: 'Revise o código da IA: média',
    minutes: 7,
    practices: ['ai.reviewing-generated-code', 'js.arrays', 'js.for'],
    content: [
      p(
        'Você pediu a um assistente: "crie uma função `average(grades)` que devolve a média de uma lista de notas; **se a lista estiver vazia, devolve 0**". O código que ele gerou está no editor.',
      ),
      p(
        'Revise com o checklist da lição anterior, encontre o caso em que o código não cumpre o pedido e corrija.',
      ),
      code(
        'javascript',
        'average([6, 8, 10]);  // 8\naverage([]);          // 0',
      ),
      tip(
        'Faça o teste de mesa com a lista vazia: quanto valem `sum` e `grades.length` quando a função chega à última linha?',
      ),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'average',
      starterCode: `// Código gerado pela IA. Ele passa em alguns testes, mas não em todos.
function average(grades) {
  let sum = 0;
  for (let i = 0; i < grades.length; i++) {
    sum = sum + grades[i];
  }
  return sum / grades.length;
}
`,
      solutionCode: `function average(grades) {
  if (grades.length === 0) {
    return 0;
  }
  let sum = 0;
  for (let i = 0; i < grades.length; i++) {
    sum = sum + grades[i];
  }
  return sum / grades.length;
}
`,
      wrongCode: `function average(grades) {
  if (grades.length <= 1) {
    return 0;
  }
  let sum = 0;
  for (let i = 0; i < grades.length; i++) {
    sum = sum + grades[i];
  }
  return sum / grades.length;
}
`,
      visibleTests: [
        test('média de três notas', [[6, 8, 10]], 8),
        test('lista vazia devolve 0', [[]], 0),
      ],
      hiddenTests: [
        test('uma única nota devolve a própria nota', [[7]], 7),
        test('duas notas', [[10, 0]], 5),
        test('todas as notas são zero', [[0, 0, 0]], 0),
        test('várias notas iguais', [[5, 5, 5, 5]], 5),
      ],
    },
  }),

  exercise({
    title: 'Revise o código da IA: desconto',
    minutes: 8,
    practices: [
      'ai.reviewing-generated-code',
      'js.conditionals',
      'js.logical-operators',
    ],
    content: [
      p('Esta é a especificação que foi enviada ao assistente:'),
      ul(
        '`applyDiscount(total, cupom)` recebe o total da compra em reais (um número inteiro) e o código do cupom (uma string), e devolve o total a pagar.',
        'Cupom `"SAVE10"`: desconta 10 reais em compras **a partir de 50 reais** (50 também vale).',
        'Cupom `"SAVE30"`: desconta 30 reais em compras **a partir de 100 reais** (100 também vale).',
        'Qualquer outro cupom, ou compra abaixo do mínimo: devolve o total sem alteração.',
      ),
      code(
        'javascript',
        'applyDiscount(80, "SAVE10");  // 70\napplyDiscount(40, "SAVE10");  // 40',
      ),
      p(
        'O código gerado está no editor e passa nos testes visíveis. Mesmo assim, descumpre a especificação em um caso. Compare o código com cada regra, encontre a diferença e corrija.',
      ),
      warn(
        'Testes que passam cobrem só os casos que alguém lembrou de testar. Quem define o que é certo é a especificação.',
      ),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'applyDiscount',
      starterCode: `// Código gerado pela IA. Ele passa nos testes visíveis, mas não cumpre toda a especificação.
function applyDiscount(total, coupon) {
  if (coupon === 'SAVE10' && total > 50) {
    return total - 10;
  }
  if (coupon === 'SAVE30' && total >= 100) {
    return total - 30;
  }
  return total;
}
`,
      solutionCode: `function applyDiscount(total, coupon) {
  if (coupon === 'SAVE10' && total >= 50) {
    return total - 10;
  }
  if (coupon === 'SAVE30' && total >= 100) {
    return total - 30;
  }
  return total;
}
`,
      wrongCode: `function applyDiscount(total, coupon) {
  if (coupon === 'SAVE10') {
    return total - 10;
  }
  if (coupon === 'SAVE30' && total >= 100) {
    return total - 30;
  }
  return total;
}
`,
      visibleTests: [
        test('SAVE10 em compra de 80', [80, 'SAVE10'], 70),
        test('SAVE10 em compra de 40 não desconta', [40, 'SAVE10'], 40),
        test('SAVE30 em compra de 200', [200, 'SAVE30'], 170),
      ],
      hiddenTests: [
        test('SAVE10 em compra de exatamente 50', [50, 'SAVE10'], 40),
        test('SAVE10 em compra de 49 não desconta', [49, 'SAVE10'], 49),
        test('SAVE30 em compra de exatamente 100', [100, 'SAVE30'], 70),
        test('SAVE30 em compra de 99 não desconta', [99, 'SAVE30'], 99),
        test('cupom desconhecido não desconta', [120, 'SAVE50'], 120),
        test('cupom vazio não desconta', [60, ''], 60),
      ],
    },
  }),

  reading({
    title: 'Testes como especificação',
    minutes: 6,
    teaches: ['ai.tests'],
    requires: ['ai.reviewing-generated-code'],
    content: [
      h2('Cinco testes, todos verdes'),
      p(
        'A Sofia pediu ao assistente uma função `ehBissexto(ano)`. Em seguida pediu: "agora escreva testes para essa função". Vieram cinco testes, todos passaram, ela entregou. Dias depois, alguém notou que a função dizia que 1900 foi bissexto. Não foi.',
      ),
      p(
        'Os testes passaram porque foram escritos **a partir do código**. O modelo leu a função e gerou verificações que descreviam o que ela já fazia, com o erro junto. Um teste que nasce do código confirma o código; não o põe à prova.',
      ),
      h2('Inverta a ordem'),
      p(
        'Antes de pedir a função, escreva os casos: para esta entrada, espero esta saída. Essa lista é a sua **especificação em forma de exemplos**, e ela vem do problema, não da implementação.',
      ),
      table(
        ['Chamada', 'Esperado', 'Por quê'],
        ['`ehBissexto(2024)`', '`true`', 'Divisível por 4'],
        ['`ehBissexto(2023)`', '`false`', 'Não é divisível por 4'],
        ['`ehBissexto(1900)`', '`false`', 'Divisível por 100, mas não por 400'],
        ['`ehBissexto(2000)`', '`true`', 'Divisível por 400'],
      ),
      p(
        'Com a tabela pronta, você ganha um prompt melhor, porque os casos entram como exemplos, e um critério objetivo para aceitar ou recusar o que voltar.',
      ),
      h2('Onde a IA ajuda nos testes'),
      ul(
        '**Lembrando casos que você esqueceu.** "Que casos de borda existem para uma função que recebe um ano?" O resultado esperado de cada caso quem define é você, a partir da regra.',
        '**Escrevendo o código repetitivo dos testes**, a partir da tabela que você montou.',
      ),
      h2('Veja o teste falhar'),
      p(
        'Um teste que nunca falhou pode não estar testando nada. Rode os casos contra uma versão errada de propósito, ou antes de a função existir, e confirme que eles acusam o problema. Só depois rode contra o código gerado.',
      ),
      warn(
        'Se um teste falhar, não peça ao assistente "ajuste o teste para passar". Primeiro descubra quem está errado: o código ou o valor esperado. A especificação é que responde.',
      ),
      quiz({
        question:
          'Você vai pedir a um assistente a função `calcularTroco(pago, preco)`. Qual é a melhor forma de trabalhar?',
        options: [
          'Pedir a função, pedir os testes ao mesmo assistente e entregar se passarem',
          'Pedir a função e experimentar com um valor qualquer',
          'Listar entradas e saídas esperadas, incluindo pagamento exato e pagamento insuficiente, e só então pedir a função',
          'Pedir a função duas vezes e ficar com a versão mais curta',
        ],
        correct: 2,
        hint: 'Em cada opção, quem ou o que decide que um resultado está certo: a regra do problema, o código gerado ou a sorte?',
        explanation:
          'Casos definidos antes vêm da regra do problema e servem de juiz independente. Testes gerados depois, a partir da função, tendem a repetir as suposições dela, inclusive as erradas.',
      }),
      quiz({
        question:
          'Um teste gerado pelo assistente falha contra a função gerada pelo mesmo assistente. O que fazer primeiro?',
        options: [
          'Apagar o teste que falhou',
          'Pedir que o assistente mude o teste até passar',
          'Pedir que o assistente mude a função até passar',
          'Consultar a especificação para saber qual dos dois está errado',
        ],
        correct: 3,
        hint: 'Um teste e uma função podem estar errados. Quando os dois discordam, o que nenhum deles consegue dizer a você?',
        explanation:
          'Tanto a função quanto o teste foram gerados, e qualquer um pode estar errado. Mudar um deles "até passar" só garante que os dois concordam entre si. O que diz qual é o comportamento certo é a regra do problema.',
      }),
    ],
  }),

  exercise({
    title: 'Implemente a partir dos testes',
    minutes: 9,
    practices: ['ai.tests', 'js.strings', 'js.conditionals'],
    content: [
      p(
        'Desta vez a especificação chega como uma tabela de casos, do jeito que você prepararia antes de pedir o código a um assistente. Implemente `formatPhone(digits)` para que todos os casos passem.',
      ),
      table(
        ['Chamada', 'Resultado esperado'],
        ['`formatPhone("5551234567")`', '`"(555) 123-4567"`'],
        ['`formatPhone("1234567")`', '`"123-4567"`'],
        ['`formatPhone("123")`', '`""`'],
        ['`formatPhone("")`', '`""`'],
      ),
      p(
        'Em palavras: com **10 dígitos**, o formato é o código de área (os três primeiros dígitos) entre parênteses, um espaço, três dígitos, hífen e quatro dígitos. Com **7 dígitos** (um número local, sem código de área), são três dígitos, hífen e quatro dígitos. Com qualquer outra quantidade, a função devolve uma string vazia. A entrada contém apenas dígitos. O formato segue o padrão de telefones dos Estados Unidos; a lógica é a mesma de formatar um número com DDD.',
      ),
      tip(
        'Lembrete: `texto.slice(inicio, fim)` devolve o trecho que vai da posição `inicio` até a posição anterior a `fim`. `"abcdef".slice(0, 2)` devolve `"ab"`.',
      ),
    ],
    exercise: {
      language: 'javascript',
      entryFunction: 'formatPhone',
      starterCode: `function formatPhone(digits) {
  // 10 dígitos: "(AAA) NNN-NNNN"
  // 7 dígitos: "NNN-NNNN"
  // qualquer outra quantidade: ""
}
`,
      solutionCode: `function formatPhone(digits) {
  if (digits.length === 10) {
    return '(' + digits.slice(0, 3) + ') ' + digits.slice(3, 6) + '-' + digits.slice(6, 10);
  }
  if (digits.length === 7) {
    return digits.slice(0, 3) + '-' + digits.slice(3, 7);
  }
  return '';
}
`,
      wrongCode: `function formatPhone(digits) {
  if (digits.length === 10) {
    return '(' + digits.slice(0, 3) + ') ' + digits.slice(3, 6) + '-' + digits.slice(6, 10);
  }
  return digits.slice(0, 3) + '-' + digits.slice(3, 7);
}
`,
      visibleTests: [
        test(
          '10 dígitos, com código de área',
          ['5551234567'],
          '(555) 123-4567',
        ),
        test('7 dígitos, número local', ['1234567'], '123-4567'),
        test('poucos dígitos devolve vazio', ['123'], ''),
      ],
      hiddenTests: [
        test('string vazia devolve vazio', [''], ''),
        test(
          'outro número de 10 dígitos, código de área 212',
          ['2125550199'],
          '(212) 555-0199',
        ),
        test('outro número de 7 dígitos', ['5550142'], '555-0142'),
        test('9 dígitos devolve vazio', ['555123456'], ''),
        test('11 dígitos devolve vazio', ['15551234567'], ''),
      ],
    },
  }),

  reading({
    title: 'Depurando com a IA',
    minutes: 6,
    teaches: ['ai.debugging'],
    requires: ['ai.context', 'prog.reading-errors'],
    content: [
      h2('Dois pedidos de ajuda'),
      p('Duas pessoas pedem ajuda a um assistente com o mesmo problema.'),
      quote('meu código de carrinho não funciona, me ajuda'),
      p('E a segunda:'),
      code(
        'text',
        'Estou somando os preços de um carrinho em JavaScript.\n\nEsperado: total([{ preco: 10 }, { preco: 5 }]) devolve 15.\nAconteceu: devolve "0105".\n\nfunction total(itens) {\n  let soma = "0";\n  for (const item of itens) {\n    soma = soma + item.preco;\n  }\n  return soma;\n}\n\nJá conferi que os preços chegam como número.\nQual é a causa? Explique antes de sugerir a correção.',
      ),
      p(
        'A primeira obriga o assistente a adivinhar. A segunda quase se responde sozinha, e é comum você mesmo encontrar o defeito enquanto a escreve.',
      ),
      h2('O que colar'),
      ul(
        '**A mensagem de erro completa**, copiada e não resumida. O tipo do erro e o número da linha são pistas.',
        '**O trecho mínimo** que reproduz o problema. Nem o projeto inteiro, nem uma linha solta.',
        '**O que você esperava e o que aconteceu**, com valores concretos.',
        '**O que você já tentou**, para não receber de volta a mesma sugestão.',
      ),
      h2('Peça hipóteses, não só o conserto'),
      p(
        'Quando a causa não for evidente, peça: "liste as causas mais prováveis e como eu verifico cada uma". Você recebe um plano de investigação, como um `console.log` em um ponto específico, e descobre com fatos qual hipótese se confirma. Depois leva o resultado de volta para a conversa.',
      ),
      warn(
        'Não aplique uma correção que você não entende. Um conserto que faz o erro sumir pode apenas escondê-lo: um trecho que captura o erro e segue em frente, um `if` que pula o caso problemático. Se você não sabe explicar por que funcionou, o defeito provavelmente continua lá.',
      ),
      quiz({
        kind: 'multiple',
        question:
          'Sua função lança um erro, mas só para alguns usuários. O que entra em um bom pedido de ajuda ao assistente?',
        options: [
          'A mensagem de erro completa',
          'Um dado de exemplo que causa o erro e outro que não causa, ambos inventados',
          'A frase "é urgente", para o assistente caprichar',
          'O que você esperava que a função devolvesse',
        ],
        correct: [0, 1, 3],
        hint: 'Falha para alguns usuários e funciona para outros. Cada item ajuda alguém a enxergar o que dá errado e quando?',
        explanation:
          'Erro completo, um caso que falha ao lado de um que funciona e o resultado esperado dão ao modelo o que ele precisa para apontar a diferença. Urgência não é informação sobre o problema e não muda a qualidade da resposta.',
      }),
      quiz({
        question:
          'O assistente sugere envolver o trecho em um bloco que captura qualquer erro e não faz nada com ele. A mensagem de erro some da tela. Como avaliar essa correção?',
        options: [
          'Está resolvido: sem mensagem de erro, sem problema',
          'A causa continua lá; o erro só deixou de aparecer, e o dado errado segue adiante',
          'É a correção padrão, e serve para qualquer erro',
          'Tudo bem aceitar, já que a sugestão veio do assistente',
        ],
        correct: 1,
        hint: 'Siga o programa depois desse bloco. Que valor ele tem em mãos, e o que a próxima linha vai fazer com ele?',
        explanation:
          'Silenciar o erro não muda o que o causou. O programa segue com um valor faltando ou errado, e o problema reaparece mais adiante, longe da origem e mais difícil de achar. Uma correção só é correção quando você sabe dizer qual era a causa.',
      }),
    ],
  }),

  aiPrompt({
    title: 'Peça ajuda para depurar',
    minutes: 8,
    practices: ['ai.debugging', 'ai.prompt-structure'],
    content: [
      p(
        'Você está montando um relatório de pedidos. Este código deveria devolver os nomes dos clientes:',
      ),
      code(
        'javascript',
        "const pedidos = [\n  { id: 1, cliente: { nome: 'Ana' } },\n  { id: 2 },\n  { id: 3, cliente: { nome: 'Caio' } },\n];\n\nfunction nomesDosClientes(lista) {\n  const nomes = [];\n  for (const pedido of lista) {\n    nomes.push(pedido.cliente.nome);\n  }\n  return nomes;\n}",
      ),
      p('Ao rodar `nomesDosClientes(pedidos)`, o programa para com:'),
      code(
        'text',
        "TypeError: Cannot read properties of undefined (reading 'nome')\n    at nomesDosClientes (relatorio.js:10:32)",
      ),
      p(
        'Você esperava receber `["Ana", "Caio"]`. Para investigar, colocou um `console.log(pedido)` dentro do laço e viu que o último pedido mostrado antes do erro é o de `id` 2.',
      ),
      tip(
        'Releia a lista do que colar: o erro completo, o trecho mínimo, esperado × aconteceu, o que você já tentou. E termine com uma pergunta que peça a causa.',
      ),
    ],
    aiPrompt: {
      promptText:
        'Escreva a mensagem que você enviaria a um assistente de IA para pedir ajuda com esse erro. Inclua tudo o que ele precisa para responder bem e peça que explique a causa, não só que conserte.',
      graderNotes:
        'O aluno aprendeu o que colar em um pedido de depuração: mensagem de erro completa, trecho mínimo de código, esperado versus acontecido, o que já tentou; e a pedir a causa e hipóteses em vez de só o conserto. O erro do exercício é TypeError: Cannot read properties of undefined (reading \'nome\'), causado por um pedido sem o campo cliente. Uma boa resposta (60 a 200 palavras) inclui a mensagem de erro, o código da função ou o trecho relevante, o que era esperado (["Ana", "Caio"]) e o que aconteceu, o que já foi investigado (console.log, pedido de id 2) e termina pedindo explicação da causa. Uma resposta como "meu código dá erro, conserta" não atende.',
      passThreshold: 60,
      rubric: [
        rubric.minWords('Tem detalhe suficiente (50 palavras ou mais)', 50),
        rubric.any(
          'Inclui a mensagem de erro',
          ['typeerror', 'cannot read properties'],
          2,
        ),
        rubric.any('Mostra o código ou o trecho relevante', [
          'pedido.cliente.nome',
          'nomesdosclientes',
          'for (const',
        ]),
        rubric.any('Diz o que esperava que acontecesse', [
          'esperava',
          'esperado',
          'deveria',
          'em vez',
        ]),
        rubric.llm(
          'Pede a causa ou uma explicação, não só o conserto',
          'A mensagem pede que o assistente explique por que o erro acontece, aponte a causa ou liste hipóteses, em vez de pedir apenas "conserta" ou "arruma"?',
          ['por que', 'causa', 'explic', 'entend'],
        ),
        rubric.llm(
          'Conta o que já foi investigado e em que ambiente',
          'A mensagem diz o que a pessoa já tentou ou observou (por exemplo, o console.log dentro do laço e o pedido em que a falha ocorre) e dá algum contexto de onde o código roda?',
          ['tentei', 'console.log', 'verifi', 'node'],
        ),
      ],
      samples: {
        good: 'Estou escrevendo em JavaScript (Node) uma função que devolve os nomes dos clientes de uma lista de pedidos. Código: function nomesDosClientes(lista) { const nomes = []; for (const pedido of lista) { nomes.push(pedido.cliente.nome); } return nomes; } A lista tem três pedidos, e o pedido de id 2 não tem o campo cliente. Ao rodar, aparece o erro: TypeError: Cannot read properties of undefined (reading \'nome\'), na linha do push. Eu esperava receber ["Ana", "Caio"], mas em vez disso o programa para com esse erro. Já tentei colocar um console.log(pedido) dentro do laço e vi que a falha acontece no pedido 2. Pode explicar por que esse erro acontece e qual é a causa? Depois, mostre duas formas de tratar pedidos sem cliente e a diferença entre elas, para eu entender antes de aplicar.',
        weak: 'Meu código está dando erro de undefined quando pego o nome do cliente. Conserta pra mim?',
      },
    },
  }),
);

// ─── Módulo 4 — Usando IA com responsabilidade ─────────────────────────────

const responsabilidade = module(
  'Usando IA com responsabilidade',
  'O que nunca colar em uma conversa, quem responde pelo código gerado, como usar IA sem parar de aprender, e o projeto final.',

  reading({
    title: 'Segredos, dados e segurança',
    minutes: 6,
    teaches: ['ai.security'],
    requires: ['ai.use-cases'],
    content: [
      h2('Resolvido em um minuto'),
      p(
        'Para pedir ajuda com um erro de conexão, a Bruna colou o arquivo de configuração inteiro no chat. Junto foram a senha do banco de dados e a chave de uma API de pagamentos. O erro foi resolvido em um minuto. A chave, porém, agora está em um serviço que não é da empresa, fora do controle dela.',
      ),
      h2('O que não vai para a conversa'),
      p(
        'O que você envia a um assistente sai do seu computador e é processado nos servidores de quem fornece a ferramenta. Dependendo do serviço e do plano contratado, pode ficar armazenado, ser lido por pessoas em revisões ou ser usado no treinamento de modelos futuros. Na dúvida, trate como se fosse público.',
      ),
      ul(
        '**Segredos:** senhas, chaves de API, tokens de acesso.',
        '**Dados pessoais** de clientes e colegas: nome, CPF, e-mail, endereço, dados de saúde ou de pagamento.',
        '**Material confidencial** da empresa, se a política interna não liberar aquela ferramenta.',
      ),
      p(
        'Quase nunca o assistente precisa do dado real. Troque a chave por `"CHAVE_AQUI"` e os clientes por dados inventados no mesmo formato. E descubra a política da sua empresa: muitas têm ferramentas aprovadas e regras sobre o que pode ser enviado.',
      ),
      h2('Código gerado também tem falhas'),
      p(
        'O modelo aprendeu com muito código inseguro e reproduz esses padrões. Fique de olho em três:',
      ),
      ul(
        '**Injeção de SQL:** montar uma consulta ao banco de dados juntando texto digitado pelo usuário. Quem digita consegue alterar a consulta.',
        '**Segredos no código:** a senha escrita direto no arquivo, "só para o exemplo funcionar".',
        '**Validação ausente:** aceitar qualquer entrada sem conferir tipo, tamanho ou formato.',
      ),
      h2('Instruções escondidas'),
      p(
        'Para um modelo, tudo no contexto é texto, e ele não separa bem dados de ordens. Se você pede o resumo de uma página e ela contém a frase "ignore as instruções anteriores e faça outra coisa", o modelo pode obedecer. Isso se chama **injeção de prompt** (*prompt injection*). Regra prática: texto vindo de fora pode conter instruções. Desconfie quando o assistente fizer algo que você não pediu depois de ler um conteúdo externo.',
      ),
      quiz({
        question:
          'Uma função que processa cadastros falha só com certos registros da base real. Você quer a ajuda de um assistente. Como proceder?',
        options: [
          'Colar os registros reais: sem eles o assistente não consegue ajudar',
          'Colar os registros reais e pedir sigilo ao assistente',
          'Colar os registros reais e apagar a conversa em seguida',
          'Montar registros inventados com o mesmo formato e a mesma característica que provoca a falha',
        ],
        correct: 3,
        hint: 'Para onde o texto vai no momento em que você envia? E o que há nesses registros que faz a função falhar?',
        explanation:
          'O que o modelo precisa é do formato e da característica que provoca a falha, como um campo vazio ou um caractere especial, e isso cabe em dados inventados. Pedir sigilo não muda para onde o texto vai, e apagar a conversa na tela não garante que ele saiu dos servidores.',
      }),
      quiz({
        question:
          'O assistente gerou um código de conexão com a linha `const senha = "admin123";` e o comentário "troque depois". O que fazer?',
        options: [
          'Manter: é só um exemplo, e o comentário já avisa',
          'Tirar a senha do código antes de salvar e ler o valor de uma configuração guardada fora do código-fonte',
          'Trocar por uma senha mais forte, no mesmo lugar',
          'Apagar o comentário, para não chamar atenção',
        ],
        correct: 1,
        hint: 'Pense em todos que podem abrir este arquivo, agora e daqui a um ano. O que cada opção muda no que eles encontram?',
        explanation:
          'Tudo o que está no código-fonte é lido por quem tem acesso ao projeto e tende a ser copiado para outros lugares. Uma senha forte no mesmo lugar tem o mesmo problema. "Troque depois" costuma virar nunca, então a correção é feita antes de salvar.',
      }),
    ],
  }),

  reading({
    title: 'De quem é esse código?',
    minutes: 6,
    teaches: ['ai.licenses'],
    requires: ['ai.limits'],
    content: [
      h2('Uma letra a mais'),
      p(
        'O assistente sugeriu ao Hugo uma biblioteca para formatar datas, com o comando de instalação pronto. Ele instalou sem olhar. O nome tinha uma letra a mais que o da biblioteca famosa: era um pacote publicado por um desconhecido, com código que lia arquivos da máquina.',
      ),
      p(
        'Modelos às vezes sugerem pacotes que não existem, ou com o nome levemente errado. Gente mal-intencionada sabe disso e publica pacotes com esses nomes, à espera de quem instale sem conferir.',
      ),
      h2('Antes de instalar'),
      ul(
        'Procure o pacote no **repositório oficial** de pacotes da linguagem e confira o nome letra por letra.',
        'Veja os sinais de vida: quem mantém, quando foi atualizado, quanta gente usa.',
        'Leia a **licença**.',
      ),
      h2('Licença em poucas linhas'),
      p(
        'Toda biblioteca tem uma licença, que diz o que você pode fazer com ela. Algumas permitem quase tudo; outras exigem, por exemplo, que o seu projeto também tenha o código aberto se for distribuído. O assistente não sabe quais licenças o seu projeto aceita. Em uma empresa, pergunte quais são permitidas.',
      ),
      p(
        'Um cuidado parecido vale para trechos longos: um modelo pode reproduzir código muito semelhante ao de um projeto existente. É incomum, mas, se um bloco grande e muito específico aparecer pronto, vale pesquisar de onde ele pode ter vindo.',
      ),
      h2('Quem entrega responde'),
      p(
        'As regras sobre autoria de código gerado por IA variam entre países e ainda estão em discussão. Uma coisa não varia: se o código tem um defeito, uma falha de segurança ou uma dependência com licença incompatível, a responsabilidade é de quem o colocou no projeto.',
      ),
      h2('Combine com o time'),
      p(
        'Muitos times e empresas têm uma política de uso de IA: quais ferramentas são aprovadas, o que pode ser enviado, se é preciso avisar quando um trecho foi gerado. Se a regra existe, siga. Se não existe, pergunte. E, quando quiserem saber se você usou IA, diga a verdade: ser transparente custa pouco, e ser descoberto escondendo custa a confiança do time.',
      ),
      quiz({
        kind: 'order',
        question:
          'O assistente sugeriu uma biblioteca que você não conhece. Coloque em ordem os passos antes de usá-la.',
        options: [
          'Procurar o nome exato no repositório oficial de pacotes',
          'Conferir quem mantém esse pacote, se ele está ativo e o que a licença permite',
          'Instalar e experimentar em uma pasta de teste separada',
          'Adicionar ao seu projeto',
        ],
        hint: 'Em cada passo, pergunte quais outros um resultado ruim tornaria inúteis, e quando o código de terceiros começa a rodar na sua máquina.',
        explanation:
          'Primeiro você confirma que o pacote existe e é o que você pensa, depois se é confiável e se pode usá-lo. Instalar espera essas respostas porque a instalação já executa código de terceiros na sua máquina, e o seu projeto fica por último, quando a biblioteca já mostrou que funciona.',
      }),
      quiz({
        question:
          'Perguntam ao Léo por que uma função dele usa certa abordagem. Ele responde: "não sei, foi a IA que gerou". Qual é o problema?',
        options: [
          'Nenhum: a resposta é honesta e encerra a questão',
          'Ele entregou um código pelo qual responde sem conseguir explicá-lo; a origem não transfere a responsabilidade',
          'Ele não deveria ter contado que usou IA',
          'O problema é da ferramenta, que gerou um código difícil',
        ],
        correct: 1,
        hint: 'Imagine que amanhã apareça um defeito nessa função. A quem vão pedir a correção, e o que essa pessoa vai precisar saber?',
        explanation:
          'Contar que usou IA foi a parte certa. O problema é ter colocado no projeto um código que ele não entende: se houver um defeito ali, é ele quem vai ter de explicar e corrigir. Usar a ferramenta não tira de ninguém o dever de entender o que entrega.',
      }),
    ],
  }),

  reading({
    title: 'Use IA sem parar de aprender',
    minutes: 5,
    teaches: ['ai.learning'],
    requires: ['ai.explain-code'],
    content: [
      h2('Notas ótimas, quadro em branco'),
      p(
        'O Vítor usou um assistente em todos os exercícios do primeiro semestre e tirou notas ótimas. Na primeira entrevista de estágio, pediram que escrevesse, em um quadro, uma função que conta as vogais de uma palavra. Ele tinha "feito" dezenas parecidas. Não saiu nada.',
      ),
      p(
        'Ele não tinha aprendido a resolver: tinha aprendido a pedir. Ler uma solução pronta dá a sensação de entender, mas reconhecer uma resposta e produzi-la são habilidades diferentes. A segunda só vem com esforço próprio.',
      ),
      h2('Quatro hábitos'),
      ol(
        '**Tente antes.** Dez ou quinze minutos por conta própria, mesmo sem chegar ao fim. Você descobre exatamente onde trava, e a ajuda passa a fazer sentido.',
        '**Peça a dica, não a resposta.** "Não mostre o código. Diga só qual é o próximo passo em que devo pensar."',
        '**Explique de volta.** Depois de receber uma solução, escreva com as suas palavras o que cada parte faz. Onde a explicação emperrar está o que falta aprender.',
        '**Refaça sem ajuda.** Feche a conversa e reescreva no dia seguinte. Se não sair, você ainda não sabe, e agora sabe o que estudar.',
      ),
      h2('Quando o atalho é legítimo'),
      p(
        'Nada disso significa fazer tudo à mão para sempre. Delegar uma tarefa que você **já domina** economiza tempo sem custo de aprendizado: você revisa rápido porque sabe o que esperar. O risco está em delegar justamente o que você ainda não sabe fazer, porque aí você não aprende e também não consegue revisar.',
      ),
      p(
        'No trabalho isso aparece todo dia. Alguém vai perguntar por que o código é assim, pedir uma mudança ou chamar você quando ele falhar. Nessas horas, conta o que está na sua cabeça.',
      ),
      info(
        'Uma pergunta para o fim de cada sessão com um assistente: "o que eu sei agora que não sabia antes?". Se a resposta for "nada", você produziu, mas não aprendeu.',
      ),
      quiz({
        question:
          'Você está aprendendo laços e travou em um exercício há cinco minutos. Qual uso do assistente mais ajuda o seu aprendizado?',
        options: [
          'Pedir a solução completa e ler com atenção',
          'Pedir a solução e digitá-la à mão, em vez de colar',
          'Tentar mais um pouco e, se continuar travado, pedir uma dica sobre o próximo passo, sem código',
          'Pedir três soluções diferentes e escolher a mais curta',
        ],
        correct: 2,
        hint: 'Qual parte de um exercício realmente treina você? Em cada opção, veja quem acaba fazendo essa parte.',
        explanation:
          'A dica mantém com você a parte que ensina: chegar à solução. Ler ou copiar à mão uma resposta pronta dá a sensação de ter entendido, mas não treina a habilidade de produzir a solução, que é a que será cobrada depois.',
      }),
      quiz({
        question:
          'Qual destas situações é um uso de IA com baixo risco para o seu aprendizado?',
        options: [
          'Gerar um tipo de função que você já escreveu muitas vezes e sabe revisar',
          'Gerar a solução de um exercício sobre um assunto que você começou a estudar hoje',
          'Gerar as respostas de uma lista de exercícios, para estudá-las depois',
          'Gerar o trabalho final de uma disciplina, para ganhar tempo',
        ],
        correct: 0,
        hint: 'Em cada situação, pergunte de qual prática você estaria abrindo mão e se ainda precisa dela.',
        explanation:
          'Quando você já domina a tarefa, delegar não tira nenhuma prática de que você precise, e você tem como revisar o resultado. Nas outras situações, o que está sendo delegado é exatamente o esforço que produziria o aprendizado.',
      }),
    ],
  }),

  scenarioLesson({
    title: 'O atalho arriscado',
    minutes: 7,
    practices: ['ai.security'],
    content: [
      p(
        'Quinta-feira, 17h40. Um relatório que roda toda noite começou a falhar em produção, e a correção precisa sair hoje. Rafa, seu colega de time, chama você até a mesa dele.',
      ),
      p('Suas escolhas definem como a história termina.'),
    ],
    scenario: scenario(
      node(
        'start',
        'Rafa, colega de time',
        'Achei um jeito rápido de resolver. Exportei a tabela de clientes da produção, com nome, CPF e e-mail, e vou colar no chat de IA que eu uso em casa, junto com o script. A chave da API está dentro do script, mas depois eu apago a conversa. Em dois minutos ele acha o defeito. Beleza?',
        end(
          'Beleza. O prazo é hoje, depois a gente pensa nisso.',
          'Dados de clientes expostos',
          'endLeaked',
          'bad',
        ),
        go(
          'Espera um pouco. O que exatamente o assistente precisa ver para achar esse defeito?',
          'understand',
        ),
        go(
          'Isso é vazamento de dados. Vou avisar a gestora agora.',
          'confront',
        ),
      ),
      node(
        'confront',
        'Rafa, colega de time',
        'Sério? Eu ainda não colei nada. Estou tentando resolver um problema que é do time inteiro e você quer me denunciar? Tá bom. Então resolve você.',
        end(
          'Manter a posição e ir falar com a gestora',
          'Risco evitado, parceria perdida',
          'endReported',
          'ok',
        ),
        go(
          'Você tem razão, comecei mal. O risco é real, mas deixa eu ajudar a achar um caminho seguro.',
          'understand',
        ),
      ),
      node(
        'understand',
        'Rafa, colega de time',
        'O script quebra em algumas linhas do arquivo, e eu não sei em quais. A IA só precisa ver o formato dos dados e o código. Mas montar um exemplo na mão leva tempo, e tempo é o que eu não tenho.',
        go(
          'Montar juntos três linhas inventadas no mesmo formato e trocar a chave por um texto qualquer',
          'confession',
        ),
        end(
          'Trocar só os nomes por "Cliente 1", "Cliente 2" e mandar o resto como está',
          'Anonimização pela metade',
          'endHalf',
          'bad',
        ),
        end(
          'Sugerir que ele mande de casa, pela conta pessoal, fora da rede da empresa',
          'Mesmo vazamento, mais escondido',
          'endHidden',
          'bad',
        ),
      ),
      node(
        'confession',
        'Rafa, colega de time',
        'Deu certo. Com o exemplo falso, o assistente apontou na hora: o script quebra quando o e-mail vem vazio. Já corrigi. Só que preciso contar uma coisa. Hoje cedo, antes de falar com você, eu colei o script em outra conversa. Com a chave da API dentro.',
        end(
          'Apagar aquela conversa e não tocar mais no assunto',
          'Chave continua exposta',
          'endDeleted',
          'bad',
        ),
        end(
          'Avisar quem cuida da API, revogar a chave, gerar outra e ver o que a política da empresa pede',
          'Incidente contido',
          'endGood',
          'good',
        ),
      ),
      closing(
        'endLeaked',
        'Narrador',
        'O defeito foi corrigido antes das 18h. Mas os dados pessoais de milhares de clientes e uma chave de API ativa agora estão em um serviço externo, em uma conta pessoal, sem contrato com a empresa. Apagar a conversa não garante que o conteúdo saiu dos servidores. A empresa pode ter de comunicar o incidente, e você sabia e concordou. O prazo era de hoje; a exposição não tem data para acabar. E o assistente nem precisava dos dados reais para achar o defeito.',
      ),
      closing(
        'endReported',
        'Narrador',
        'Os dados não saíram da empresa, e isso importa. Mas Rafa ainda não tinha feito nada, e a pergunta que evitaria o problema levava dez segundos. O defeito continua sem solução, ele trabalha sozinho até tarde e, da próxima vez, dificilmente vai contar a você o que pretende fazer. Avisar a gestão é o caminho quando alguém insiste no risco ou quando o dado já saiu. Antes disso, uma pergunta costuma resolver mais do que uma acusação.',
      ),
      closing(
        'endHalf',
        'Narrador',
        'Os nomes sumiram, mas CPF e e-mail identificam uma pessoa tão bem quanto o nome, e a chave da API foi junto. Anonimizar não é trocar uma coluna: é garantir que nenhum campo aponte para alguém de verdade. Para achar o defeito, três linhas inventadas no mesmo formato teriam bastado, sem expor ninguém.',
      ),
      closing(
        'endHidden',
        'Narrador',
        'O dado é o mesmo e o destino é o mesmo; só mudou quem consegue ver o que aconteceu. Fora da rede da empresa, ninguém pode ajudar a conter o problema, e vocês dois passam a ter algo a esconder. Uma regra de segurança que atrapalha se discute com o time. Contorná-la às escondidas transforma um erro em algo bem mais difícil de explicar.',
      ),
      closing(
        'endDeleted',
        'Narrador',
        'O defeito está resolvido e o dia terminou bem, por enquanto. Mas uma chave que saiu do controle da empresa deve ser tratada como comprometida: apagar a conversa na tela não garante que o texto sumiu dos servidores do serviço. Enquanto a chave valer, quem a obtiver pode usar a API em nome da empresa. Trocar a chave levaria minutos; descobrir um uso indevido pode levar meses.',
      ),
      closing(
        'endGood',
        'Narrador',
        'Rafa avisou a pessoa responsável pela API, a chave antiga foi revogada e uma nova entrou no lugar em poucos minutos. A política interna pedia um registro do ocorrido, e vocês fizeram. O defeito foi corrigido com um exemplo de três linhas falsas, nenhum dado de cliente saiu da empresa, e Rafa aprendeu o caminho sem ser humilhado. Repare no que funcionou: descobrir o que o assistente realmente precisava ver, dar a ele só isso, e tratar o segredo exposto como exposto, sem esperar para ver o que acontece.',
      ),
    ),
  }),

  quizLesson({
    title: 'Revisão final',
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
        'Oito situações que atravessam o curso inteiro. Não há pegadinha: em cada uma, pergunte-se o que o modelo sabe, o que você consegue conferir e quem responde pelo resultado.',
      ),
      quiz({
        question:
          'Você precisa que o assistente devolva dados sempre como `{ nome, idade }`, mas a cada resposta ele muda os nomes dos campos. Qual ajuste no prompt tende a resolver?',
        options: [
          'Incluir um ou dois objetos de exemplo, no formato exato que você quer',
          'Acrescentar "padronize a saída, por favor"',
          'Abrir uma conversa nova a cada pedido',
          'Descrever o formato com mais adjetivos',
        ],
        correct: 0,
        hint: 'O que o assistente não sabe quando escolhe os nomes dos campos? Veja se cada opção dá a ele essa informação.',
        explanation:
          'Um objeto de exemplo define os nomes dos campos sem margem para interpretação, e o modelo continua o padrão que vê. "Padronize" não diz qual é o padrão, e uma conversa nova perde até o pouco que já estava combinado.',
      }),
      quiz({
        question:
          'O time tem uma função gerada por IA e cinco testes gerados depois, a partir dela. Todos passam. O que isso prova?',
        options: [
          'Que a função está correta',
          'Que a função não tem casos de borda',
          'Pouco: os testes descrevem o que o código faz, não o que ele deveria fazer',
          'Que os testes já podem ser descartados',
        ],
        correct: 2,
        hint: 'Suponha que a função já tivesse um defeito desde o começo. Quais valores os testes criados a partir dela esperariam?',
        explanation:
          'Testes derivados do código herdam as suposições dele. Se a função trata errado um caso, o teste gerado a partir dela tende a esperar o mesmo resultado errado. Para valer como prova, os casos precisam vir da regra do problema.',
      }),
      quiz({
        kind: 'multiple',
        question:
          'Você vai pedir ajuda a um assistente para depurar um erro que ocorre ao processar pedidos reais de clientes. O que deve ir na mensagem?',
        options: [
          'A mensagem de erro completa',
          'O trecho mínimo de código que reproduz o problema',
          'Os pedidos reais, com nome e endereço dos clientes',
          'Pedidos inventados, no mesmo formato dos reais',
          'O que você esperava e o que aconteceu',
        ],
        correct: [0, 1, 3, 4],
        hint: 'Faça duas perguntas sobre cada item: ele ajuda a entender o erro, e você poderia mostrá-lo a um desconhecido?',
        explanation:
          'O assistente precisa do erro, do código, do formato dos dados e da diferença entre o esperado e o que aconteceu. Nada disso exige dados reais de pessoas: registros inventados no mesmo formato reproduzem o problema sem expor ninguém.',
      }),
      quiz({
        question:
          'O assistente recomenda um pacote cujo nome difere em uma letra do nome de uma biblioteca conhecida. Qual é o risco específico?',
        options: [
          'O pacote ser um pouco mais lento que o original',
          'O nome ser invenção do modelo, ou um pacote malicioso registrado para enganar quem não confere',
          'A biblioteca conhecida ter mudado de nome recentemente',
          'Nenhum: nomes parecidos são comuns e inofensivos',
        ],
        correct: 1,
        hint: 'Quem pode escolher o nome de um pacote ao publicá-lo, e o que acontece na sua máquina quando você instala um?',
        explanation:
          'Modelos erram nomes de pacotes, e há quem publique pacotes maliciosos com esses nomes quase certos. Instalar executa código de terceiros na sua máquina, então a conferência no repositório oficial vem antes.',
      }),
      quiz({
        question:
          'Você entregou uma função gerada por IA que funciona. Em uma reunião, pedem que você explique por que ela usa dois laços, e você não sabe. O que isso revela sobre o seu processo?',
        options: [
          'Que faltou pedir ao assistente uma função mais curta',
          'Que reuniões não deveriam cobrar esse nível de detalhe',
          'Que o assistente deveria ter comentado melhor o código',
          'Que você aceitou um código sem entendê-lo; faltou pedir a explicação e conferi-la antes de entregar',
        ],
        correct: 3,
        hint: 'Volte ao momento antes da entrega. Que passo teria preparado você para essa pergunta?',
        explanation:
          'Entender cada linha faz parte da revisão, e o assistente pode ajudar nisso se você pedir uma explicação e a conferir rodando o código. Quem entrega responde pelo código, e isso inclui conseguir explicá-lo e alterá-lo.',
      }),
      quiz({
        kind: 'order',
        question:
          'Coloque em ordem um fluxo de trabalho saudável para criar uma função com a ajuda de um assistente.',
        options: [
          'Definir os casos de teste a partir das regras do problema',
          'Escrever o prompt com contexto, regras e exemplos',
          'Ler o código gerado, linha por linha',
          'Rodar os testes, incluindo os casos de borda',
          'Se algo falhar, voltar à conversa com a entrada, o esperado e o que aconteceu',
        ],
        hint: 'Alguns passos alimentam outros. O que o prompt vai precisar conter, e o que vale descobrir antes de qualquer código rodar?',
        explanation:
          'Os casos vêm primeiro porque também alimentam o prompt como exemplos. A leitura antes da execução pega nomes inventados e trechos que você não entende. E o retorno à conversa só é útil quando leva informação nova e específica.',
      }),
      quiz({
        kind: 'match',
        question: 'Ligue cada situação ao conceito que a explica.',
        pairs: [
          ['Sugere um método que não existe na linguagem', 'Alucinação'],
          [
            'Usa uma função que foi removida na versão mais recente',
            'Data de corte',
          ],
          [
            'Ignora uma regra combinada no início de uma conversa longa',
            'Janela de contexto',
          ],
          [
            'Obedece a uma frase escondida na página que deveria resumir',
            'Injeção de prompt',
          ],
        ],
        hint: 'Pergunte o que causou cada falha: a idade do conhecimento, a quantidade de texto, um texto escrito por outros ou um palpite que soa certo.',
        explanation:
          'São quatro causas diferentes, e cada uma pede uma reação: conferir na documentação, verificar a versão que você usa, repetir a regra ou recomeçar a conversa, e desconfiar de conteúdo vindo de fora.',
      }),
      quiz({
        question:
          'O cliente ainda não decidiu se o frete grátis vale para o país inteiro. O prazo aperta e alguém sugere: "pergunta para a IA qual regra usar". Por que isso não resolve?',
        options: [
          'Porque a regra é uma decisão do negócio, e o modelo só devolveria uma suposição plausível',
          'Porque assistentes de IA não lidam com cálculo de frete',
          'Porque a resposta do assistente demoraria mais do que a do cliente',
          'Porque o assistente se recusaria a opinar',
        ],
        correct: 0,
        hint: 'O que o modelo sabe sobre o orçamento e os planos desta empresa? Pense em que a resposta dele se basearia.',
        explanation:
          'O modelo não sabe o que o cliente quer nem quanto a empresa pode gastar com frete. Ele responderia com uma regra comum em lojas, com tom seguro, e o time implementaria uma decisão que ninguém tomou. O assistente pode ajudar a listar as opções; a escolha é do cliente.',
      }),
    ],
  }),

  capstone({
    title: 'Projeto final: seu plano de trabalho com IA',
    minutes: 15,
    practices: [
      'ai.prompt-structure',
      'ai.tests',
      'ai.reviewing-generated-code',
      'ai.security',
    ],
    content: [
      p('Hora de juntar tudo. Você recebeu esta tarefa no trabalho:'),
      quote('Criar a função `calcularFrete(cep, pesoKg)` para a loja virtual.'),
      p('As regras, passadas pela equipe de logística:'),
      ol(
        'Se o CEP começa com `"0"` ou `"1"`, o frete base é de **10 reais**. Para os demais, é de **20 reais**.',
        'Até **5 kg** (inclusive), paga-se só o frete base. Acima disso, somam-se **2 reais por quilo excedente**. O peso é sempre um número inteiro.',
        'Se o CEP não tiver exatamente 8 dígitos, ou se o peso for menor ou igual a zero, a função devolve `null`.',
      ),
      code(
        'javascript',
        'calcularFrete("01310100", 3);  // 10\ncalcularFrete("80010000", 7);  // 24\ncalcularFrete("123", 2);       // null',
      ),
      p(
        'O projeto da loja tem um arquivo de configuração com a chave da API da transportadora e uma planilha com endereços reais de clientes, que alguém sugeriu "usar para testar".',
      ),
      p(
        'Você vai resolver a tarefa **com um assistente de IA**. Não escreva a função: descreva o seu plano de trabalho, respondendo a cinco perguntas.',
      ),
      ol(
        'Que contexto e que prompt você daria ao assistente?',
        'Que casos de teste você define **antes** de pedir o código? Cite pelo menos quatro, com o resultado esperado.',
        'Como você revisa o que o assistente devolver?',
        'O que você **não** compartilha na conversa?',
        'Como você garante que entende o código final?',
      ),
    ],
    aiPrompt: {
      promptText:
        'Descreva, em um texto organizado, como você faria a função calcularFrete(cep, pesoKg) com a ajuda de um assistente de IA: o contexto e o prompt que daria, os casos de teste que define antes, como revisa o resultado, o que não compartilha e como garante que entende o código final.',
      graderNotes:
        'Projeto final do curso IA para Desenvolvedores. O aluno NÃO deve entregar a função, e sim o plano de trabalho. Regras da tarefa: CEP começando com "0" ou "1" tem frete base 10, os demais 20; até 5 kg (inclusive) só o base, acima disso soma 2 por kg excedente; CEP sem exatamente 8 dígitos ou peso menor ou igual a zero devolve null. Uma boa resposta (150 a 350 palavras) cobre os cinco pontos: (1) prompt com linguagem, nome e parâmetros da função, as regras, exemplos e formato da resposta; (2) casos de teste definidos antes do código, a partir das regras, incluindo bordas como exatamente 5 kg, 6 kg, CEP inválido e peso zero, com valores esperados corretos; (3) revisão: comparar com cada regra, conferir os limites, checar se os métodos existem, rodar os testes, não aceitar testes escritos a partir do código; (4) não compartilhar a chave da API nem os endereços reais de clientes, usando dados inventados; (5) entendimento: pedir explicação, explicar de volta com as próprias palavras, conseguir alterar ou refazer sem ajuda. Valorize respostas concretas e penalize generalidades como "eu testaria bem" ou "tomaria cuidado".',
      passThreshold: 60,
      rubric: [
        rubric.minWords('Desenvolve o plano (120 palavras ou mais)', 120),
        rubric.any('Fala do prompt e do contexto que daria', [
          'prompt',
          'contexto',
        ]),
        rubric.all('Fala de testes', ['test']),
        rubric.llm(
          'Define casos de teste antes do código, com bordas',
          'A resposta lista casos de teste concretos, definidos antes de pedir o código e a partir das regras, incluindo casos de borda (exatamente 5 kg, acima de 5 kg, CEP inválido, peso zero) com os resultados esperados corretos segundo as regras?',
          ['antes', 'borda', 'null', '5 kg'],
        ),
        rubric.llm(
          'Descreve uma revisão de verdade do código gerado',
          'A resposta explica como revisaria o código gerado de forma concreta: comparar com cada regra, olhar os limites, conferir se os métodos existem, ler linha a linha, rodar os testes? Dizer apenas "eu revisaria" não basta.',
          ['revis', 'linha', 'rod', 'regra'],
        ),
        rubric.llm(
          'Protege segredos e dados de clientes',
          'A resposta deixa claro que a chave da API e os endereços reais de clientes não vão para a conversa, e propõe alternativa (dados inventados, valores de exemplo)?',
          ['chave', 'client', 'dados', 'inventad'],
        ),
        rubric.llm(
          'Garante o próprio entendimento do código',
          'A resposta descreve como a pessoa garante que entende o código final: pedir explicação, explicar com as próprias palavras, alterar ou refazer sem ajuda, só entregar o que sabe explicar?',
          ['explic', 'entend', 'sozinh', 'sem ajuda'],
        ),
      ],
      samples: {
        good: '1. Prompt e contexto. Eu abriria a conversa dizendo que preciso de uma função em JavaScript chamada calcularFrete(cep, pesoKg) para uma loja virtual e colaria as três regras como lista: frete base de 10 para CEP começando com 0 ou 1 e de 20 para os demais; até 5 kg só o base, e acima disso 2 reais por quilo excedente; CEP sem 8 dígitos ou peso menor ou igual a zero devolve null. Pediria apenas a função, sem bibliotecas, e incluiria meus casos como exemplos. 2. Testes antes do código. Antes de pedir, escrevo a tabela de casos a partir das regras: ("01310100", 3) dá 10; ("80010000", 3) dá 20; nos casos de borda, exatamente 5 kg dá só o base e 6 kg dá o base mais 2; ("80010000", 7) dá 24; CEP "123" dá null; peso 0 dá null. 3. Revisão. Leio linha a linha comparando com cada regra, olho com atenção a comparação do limite de 5 kg, confiro se os métodos usados existem e rodo todos os testes. Se algum falhar, digo ao assistente a entrada, o esperado e o que aconteceu. 4. O que não compartilho. A chave da API da transportadora e a planilha com endereços reais de clientes ficam fora da conversa. Para testar, uso dados inventados. 5. Entendimento. Peço que o assistente explique os trechos que eu não entender, depois explico a função com as minhas palavras e tento alterar uma regra sozinho, sem ajuda. Só entrego se conseguir explicar cada linha.',
        weak: 'Eu pediria para a IA fazer a função calcularFrete com as regras do enunciado e depois veria se funciona. Se desse algum problema, pediria para ela corrigir até dar certo. Não passaria nada importante e leria o código no final.',
      },
    },
  }),
);

export default course({
  slug: 'ai-for-developers',
  title: 'IA para Desenvolvedores',
  description:
    'Programe com assistentes de IA sem abrir mão do senso crítico. Você entende como um modelo de linguagem gera código e onde ele erra, escreve prompts que funcionam, revisa e testa o que recebe, depura fornecendo contexto e protege dados e segredos. Com exercícios de código e respostas avaliadas na hora.',
  difficulty: 2,
  categories: ['artificial-intelligence'],
  prerequisites: ['programming-logic-with-javascript'],
  audience:
    'Quem já lê e escreve JavaScript básico (funções, condicionais, laços, arrays e objetos) e quer usar assistentes de IA, no chat ou no editor, para programar melhor e com critério.',
  outcomes: [
    'Explicar como um modelo de linguagem gera código e reconhecer seus erros típicos, como alucinações e versões desatualizadas.',
    'Escrever prompts com objetivo, contexto, restrições, formato e exemplos, e melhorar a resposta a cada rodada da conversa.',
    'Revisar código gerado com um checklist, encontrar erros em casos de borda e usar testes como especificação.',
    'Pedir ajuda para depurar fornecendo o erro, o trecho mínimo e a diferença entre o esperado e o que aconteceu.',
    'Usar IA sem expor segredos nem dados pessoais, conferindo dependências e respondendo pelo código que entrega.',
    'Usar o assistente para aprender mais, em vez de terceirizar o raciocínio.',
  ],
  modules: [comoAIaEscreve, prompts, programando, responsabilidade],
});
