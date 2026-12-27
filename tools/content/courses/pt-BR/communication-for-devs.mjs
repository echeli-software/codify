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
} from '../../lib/blocks.mjs';

// ─── Módulo 1 — Comunicação clara ──────────────────────────────────────────

const comunicacaoClara = module(
  'Comunicação clara',
  'Mensagens que são entendidas de primeira: como escrever, como pedir ajuda e como manter um time remoto informado.',

  reading({
    title: 'Escreva para ser entendido',
    minutes: 5,
    teaches: ['comm.clear-writing'],
    content: [
      h2('A primeira linha decide tudo'),
      p(
        'No chat do time, sua mensagem disputa atenção com dezenas de outras. Quem lê decide em segundos se entende, se responde agora ou se deixa para depois. Veja esta, enviada para a tech lead (a pessoa que lidera tecnicamente o time):',
      ),
      quote(
        'Oi Marina, tudo bem? Então, eu estava olhando aquela parte do cadastro que a gente conversou e vi umas coisas estranhas, aí fui mexer e não sei se era para ser assim. O que você acha? Ah, e a reunião de quinta, ainda vai ter?',
      ),
      p(
        'Marina precisa adivinhar: que parte? Que coisas estranhas? O que exatamente ela tem que achar? Agora a mesma situação, reescrita:',
      ),
      quote(
        'Marina, preciso de uma decisão sua até amanhã, 12h, para fechar a tarefa do cadastro.',
        'O formulário aceita CPF repetido. Posso bloquear o envio (meio dia de trabalho) ou só mostrar um aviso (1 hora).',
        'Qual você prefere? Sem resposta até 12h, sigo com o aviso.',
      ),
      h2('Quatro regras'),
      ol(
        '**Comece pelo ponto principal.** A primeira frase diz o que você quer ou o que aconteceu. A história de como você chegou ali vem depois, ou não vem.',
        '**Dê o contexto mínimo.** Só o que a pessoa precisa para responder sem te fazer perguntas de volta: qual tarefa, qual tela, qual número.',
        '**Faça um pedido explícito, com prazo.** "O que você acha?" não é pedido. "Qual das duas opções, até amanhã 12h?" é.',
        '**Uma mensagem, um assunto.** A reunião de quinta vai em outra mensagem. Assuntos misturados recebem resposta para só um deles.',
      ),
      tip(
        'Antes de enviar, faça o teste da primeira linha: se a pessoa ler só ela, já sabe o que você precisa? Se não, reescreva.',
      ),
      p(
        'Escrever direto não é ser seco. Um "bom dia" e um "obrigado" cabem em qualquer mensagem. O que não cabe é fazer o leitor garimpar o pedido.',
      ),
      quiz({
        question:
          'Você precisa que o Caio revise um texto da tela de login antes do deploy (a publicação da nova versão do sistema) de quarta. Qual mensagem é a melhor?',
        options: [
          'Caio, tudo bem? Quando tiver um tempinho queria te mostrar uma coisa da tela de login.',
          'Caio, consegue revisar o texto de erro da tela de login até terça, 17h? São 4 frases, o link está na tarefa 231. Entra no deploy de quarta.',
          'Caio, a tela de login tem uns textos que acho que precisam de revisão antes do deploy. Também queria falar do onboarding e das minhas férias.',
          'Revisa o texto do login.',
        ],
        correct: 1,
        hint: 'O Caio vai ler só esta mensagem, entre outras tarefas. Com qual delas ele consegue agir sem te mandar nenhuma pergunta?',
        explanation:
          'A segunda abre com o pedido, dá o contexto mínimo (o que, quanto, onde) e o prazo com o motivo. A primeira esconde o assunto, a terceira mistura três temas e a quarta é curta mas não diz qual texto nem até quando.',
      }),
      quiz({
        kind: 'multiple',
        question:
          'O que falta nesta mensagem? "Pessoal, o relatório está com problema, alguém vê?"',
        options: [
          'Qual relatório e qual problema',
          'Um pedido explícito: quem precisa fazer o quê',
          'A urgência ou um prazo',
          'Um cumprimento mais longo antes do assunto',
        ],
        correct: [0, 1, 2],
        hint: 'Imagine que você recebeu essa mensagem e quer ajudar. Para cada item, pergunte se tê-lo mudaria o que você faz em seguida.',
        explanation:
          'Sem contexto ninguém sabe se consegue ajudar, "alguém vê?" deixa todo mundo esperando que outro responda, e sem prazo a mensagem fica para depois. Alongar o cumprimento só empurra o assunto para mais longe.',
      }),
    ],
  }),

  reading({
    title: 'Como pedir ajuda',
    minutes: 6,
    teaches: ['comm.asking-for-help'],
    requires: ['comm.clear-writing'],
    content: [
      h2('Uma boa pergunta já é metade da resposta'),
      p(
        'Travar faz parte do trabalho, e ninguém espera que você saiba tudo. O que pesa é o jeito de pedir. Compare:',
      ),
      quote('Alguém pode me ajudar? O teste não roda.'),
      p(
        'Quem quiser ajudar precisa fazer cinco perguntas antes de começar. Agora assim:',
      ),
      quote(
        'Estou tentando rodar os testes do módulo de pedidos na minha máquina.',
        'Aparece `Error: connect ECONNREFUSED 127.0.0.1:5432`. Eu esperava que os testes executassem, como ontem.',
        'Já tentei reiniciar o terminal e reinstalar as dependências. Hoje cedo baixei as mudanças do time.',
        'Alguém sabe se mudou algo na configuração do banco de testes?',
      ),
      h2('Os cinco ingredientes'),
      ol(
        '**O que estou tentando fazer**: o objetivo, não só o passo em que travou.',
        '**O que aconteceu**: o comportamento real.',
        '**O que eu esperava**: muitas vezes a pista está na diferença.',
        '**O que já tentei**: evita sugestões repetidas e mostra que você investigou.',
        '**O erro completo**, copiado como texto. "Deu um erro" não ajuda; a mensagem exata, sim.',
      ),
      h2('Quando pedir'),
      p(
        'Use a **regra dos 15 a 30 minutos**: tente sozinho por esse tempo, anotando o que testou. Passou disso sem avançar? Peça. Pedir antes gasta o tempo do colega; ficar três horas travado em silêncio gasta o seu e o prazo do time.',
      ),
      warn(
        'Não mande "posso fazer uma pergunta?" e fique esperando. A pessoa responde "pode", você começa a digitar, ela já entrou em reunião. Mande a pergunta inteira de uma vez.',
      ),
      h2('O problema XY'),
      p(
        'Você quer resolver X, imagina que o caminho é Y, trava em Y e pergunta só sobre Y. Exemplo: "como pego as 3 últimas letras do nome de um arquivo?". O objetivo real era descobrir o tipo do arquivo, e essa ideia falha com `foto.jpeg`. Contando o objetivo, alguém indicaria o caminho certo em um minuto. Por isso o primeiro ingrediente é o que você está tentando fazer.',
      ),
      quiz({
        question:
          'Você está há 40 minutos sem conseguir iniciar o projeto na sua máquina. Qual mensagem tem mais chance de receber uma resposta útil?',
        options: [
          'Oi, posso tirar uma dúvida rápida com alguém?',
          'O projeto não inicia aqui. Alguém já passou por isso?',
          'Estou travado desde cedo, esse projeto é muito difícil de configurar. Alguém entra em uma chamada comigo agora?',
          'Quero iniciar o projeto para testar a tarefa 88. O comando falha com "Port 3000 is already in use". Já reiniciei o computador e continua. O que mais pode estar usando essa porta?',
        ],
        correct: 3,
        hint: 'Imagine que é você quem vai responder. Em quais mensagens você teria de perguntar algo antes de sugerir qualquer coisa?',
        explanation:
          'A última traz objetivo, erro exato, o que já foi tentado e uma pergunta específica: dá para responder sem perguntar nada de volta. As outras obrigam quem ajuda a arrancar essas informações antes de começar.',
      }),
      quiz({
        question:
          'Um colega pergunta no canal: "Como faço o botão Salvar ficar desabilitado por 5 segundos depois do clique?" Qual primeira resposta ajuda mais?',
        options: [
          '"O que você quer evitar com isso? Se for o pedido ser enviado duas vezes, tem um jeito mais seguro do que esperar 5 segundos."',
          '"Usa um temporizador de 5 segundos e reabilita o botão no final."',
          '"Isso é má prática, não faça."',
          '"Procura na documentação, tem tudo lá."',
        ],
        correct: 0,
        hint: 'Os 5 segundos são a solução que o colega imaginou. Você já sabe qual problema ela deveria resolver?',
        explanation:
          'A pergunta dele é sobre o caminho (Y), não sobre o objetivo (X). Responder só ao Y pode ajudá-lo a construir a solução errada; perguntar pelo objetivo revela o problema real. Dizer "não faça" sem motivo nem alternativa não ensina nada.',
      }),
    ],
  }),

  aiPrompt({
    title: 'Peça ajuda do jeito certo',
    minutes: 8,
    practices: ['comm.asking-for-help', 'comm.clear-writing'],
    content: [
      h2('A situação'),
      p(
        'Você está travado. Hoje cedo atualizou uma dependência (uma biblioteca de terceiros que o projeto usa) e, desde então, a tela de login do aplicativo abre **em branco** no navegador.',
      ),
      p('O console do navegador mostra:'),
      code(
        'text',
        "TypeError: Cannot read properties of undefined (reading 'token')",
      ),
      ul(
        'Você já limpou o cache do navegador.',
        'Você já reinstalou as dependências do projeto.',
        'Na máquina do seu colega Caio, com o mesmo código, o login funciona.',
      ),
      p(
        'Já se passaram 30 minutos. Hora de escrever no canal do time. Lembre que quem vai ler não viu nada disso acontecer.',
      ),
    ],
    aiPrompt: {
      promptText:
        'Escreva a mensagem que você publicaria no canal do time para pedir ajuda com esse problema. Ela precisa ser respondível por alguém que não acompanhou nada.',
      graderNotes:
        'Uma boa resposta tem de 50 a 150 palavras e contém: o que a pessoa estava fazendo (atualizou uma dependência; tela de login), o que aconteceu contra o que era esperado (tela em branco em vez do formulário), o texto do erro (TypeError ... reading token), o que já tentou (limpar cache, reinstalar dependências), o fato de funcionar na máquina do colega e uma pergunta específica no final. Não deve começar com "posso perguntar?" nem ser só "o login quebrou, alguém ajuda?".',
      passThreshold: 60,
      rubric: [
        rubric.minWords('Tem informação suficiente (40+ palavras)', 40),
        rubric.maxWords('Cabe em uma mensagem de chat (até 200 palavras)', 200),
        rubric.any('Diz o que estava fazendo', [
          'dependência',
          'dependencia',
          'atualiz',
          'biblioteca',
          'pacote',
        ]),
        rubric.any(
          'Inclui o texto do erro',
          ['typeerror', 'cannot read', 'undefined', "reading 'token'"],
          2,
        ),
        rubric.any(
          'Conta o que já tentou',
          ['cache', 'reinstal', 'já tentei', 'ja tentei', 'tentei'],
          2,
        ),
        rubric.any('Compara o esperado com o que aconteceu', [
          'em branco',
          'tela branca',
          'página branca',
          'pagina branca',
          'esperava',
          'esperado',
          'deveria',
        ]),
        rubric.llm(
          'Termina com uma pergunta específica e pode ser respondida sem perguntas de volta',
          'Avalie se a mensagem é autossuficiente para alguém que não acompanhou o problema: começa pelo ponto principal, cita a atualização da dependência como possível causa, menciona que funciona na máquina do colega e fecha com uma pergunta ou pedido específico (não apenas "alguém ajuda?"). Reprove mensagens vagas, que pedem permissão para perguntar ou que não trazem os fatos.',
          ['atualiz', 'depend', 'reinstal', 'funciona', 'vers', '?'],
          3,
        ),
      ],
      samples: {
        good: "Pessoal, preciso de ajuda com a tela de login. Depois que atualizei as dependências do projeto hoje cedo, a tela de login abre em branco no navegador. O esperado era aparecer o formulário, como antes da atualização. No console aparece: TypeError: Cannot read properties of undefined (reading 'token'). Já tentei limpar o cache do navegador e reinstalar as dependências, e o erro continua. Na máquina do Caio, com o mesmo código, funciona. Alguém sabe se alguma dependência mudou a forma de ler o token, ou qual versão vocês estão usando para eu comparar?",
        weak: 'Gente, o login quebrou aqui e está tudo em branco. Alguém pode me ajudar com isso urgente',
      },
    },
  }),

  reading({
    title: 'Comunicação assíncrona',
    minutes: 6,
    teaches: ['comm.async'],
    requires: ['comm.clear-writing'],
    content: [
      h2('Quem lê não está ao seu lado'),
      p(
        'Em time remoto ou híbrido, a maior parte da conversa é **assíncrona**: você escreve agora e a pessoa lê daqui a três horas, depois de uma reunião, talvez pelo celular. Ela não pode levantar a sobrancelha e perguntar "como assim?". O que faltar na mensagem vira mais meio dia de espera.',
      ),
      p(
        'Veja uma atualização de status (o resumo de como anda a sua tarefa) no canal do time:',
      ),
      quote('Ainda mexendo no relatório.'),
      p('E a versão que responde antes de perguntarem:'),
      quote(
        '**Feito:** filtro por data do relatório de vendas.',
        '**Fazendo:** exportação para planilha, termino amanhã.',
        '**Bloqueio:** preciso de acesso de leitura ao banco de testes. Marina, consegue liberar hoje?',
      ),
      p(
        'Feito, fazendo, bloqueios: o mesmo formato serve para a **daily**, a reunião curta em que cada pessoa conta como está o trabalho.',
      ),
      h2('Cada assunto no seu canal'),
      table(
        ['Canal', 'Use para', 'Exemplo'],
        [
          'Chat',
          'Dúvida rápida, aviso, combinar algo',
          '"O ambiente de testes caiu, já estou vendo."',
        ],
        [
          'Tarefa (ticket)',
          'O que precisa ser encontrado depois: requisitos, decisões, andamento',
          '"Decidido com a Júlia: CPF repetido só gera aviso."',
        ],
        [
          'Reunião',
          'Muita ida e volta, discordância ou tema delicado',
          'Dez respostas no chat e ninguém se entendeu.',
        ],
      ),
      p(
        'Um **ticket** é a tarefa registrada na ferramenta do time. O chat rola e some; o ticket fica.',
      ),
      h2('Registre decisões'),
      p(
        'Decidiram algo em uma chamada? Quem não estava lá não sabe, e em um mês ninguém lembra. Escreva duas linhas na tarefa: o que foi decidido, por quem e por quê.',
      ),
      h2('Atraso se avisa cedo'),
      p(
        'Percebeu na terça que a entrega de quinta não fecha? Avise na terça. Com dois dias o time ainda consegue reorganizar; na quinta só resta a surpresa. Diga a causa, a nova estimativa e o que você precisa.',
      ),
      quiz({
        question:
          'Em uma chamada, você e a gerente de produto decidiram que o cadastro não vai mais pedir telefone. Onde isso deve ficar registrado?',
        options: [
          'Em lugar nenhum: foi combinado ao vivo e os dois lembram',
          'Em uma mensagem privada sua para a gerente',
          'Na tarefa do cadastro, com o que foi decidido e o motivo',
          'Em uma nova reunião com o time inteiro para repassar a decisão',
        ],
        correct: 2,
        hint: 'Pense em alguém que não estava na chamada e vai mexer no cadastro daqui a meses. O que essa pessoa vai conseguir encontrar?',
        explanation:
          'A decisão precisa estar onde quem for mexer no cadastro vai procurar, inclusive quem não estava na chamada. Mensagem privada ninguém mais encontra, e uma reunião só para repassar gasta o tempo de todos com algo que duas linhas resolvem.',
      }),
      quiz({
        question: 'Qual atualização de status deixa o time mais bem informado?',
        options: [
          '"Feito: tela de busca. Fazendo: paginação, fecho amanhã. Bloqueio: nenhum."',
          '"Tudo andando, sem novidades."',
          '"Trabalhei o dia inteiro na busca, foi bem puxado."',
          '"Busca quase pronta, faltam uns detalhes."',
        ],
        correct: 0,
        hint: 'Tente planejar o dia seguinte do time só com essa frase. Ela traz fatos ou uma impressão de como o trabalho está indo?',
        explanation:
          'A primeira diz o que terminou, o que está em andamento com previsão e que não há bloqueio. "Tudo andando" e "quase pronta" não permitem a ninguém planejar, e esforço ("foi puxado") não é status.',
      }),
    ],
  }),

  scenarioLesson({
    title: 'A daily e o atraso',
    minutes: 7,
    practices: ['comm.async'],
    content: [
      h2('A situação'),
      p(
        'Você é dev júnior em um time remoto. Na semana passada disse que a integração de pagamento por Pix ficaria pronta na **quinta**. Na quinta, às 15h, há uma demonstração para o cliente.',
      ),
      p(
        'Hoje é **terça**. O ambiente de testes do provedor de pagamento ficou instável, você perdeu um dia inteiro e está na metade. Pela sua conta, o realista é segunda. A daily começou e a tech lead, Marina, chegou no seu nome.',
      ),
    ],
    scenario: scenario(
      node(
        'start',
        'Marina, tech lead',
        'E a integração do Pix, como está? Quinta continua de pé?',
        go('"Tudo certo, está andando."', 'wednesday'),
        go(
          '"Está indo. Peguei uns probleminhas com o provedor, mas acho que dá."',
          'vague',
        ),
        go(
          '"Quinta não fecha. O ambiente de testes do provedor ficou instável, perdi um dia. Minha estimativa realista é segunda."',
          'options',
        ),
      ),
      node(
        'vague',
        'Marina, tech lead',
        'Probleminhas de que tamanho? Hoje eu confirmo com o cliente a demonstração de quinta, preciso saber se posso.',
        go(
          '"Sendo direto: estou na metade. Quinta não fecha com tudo; segunda é o realista."',
          'options',
        ),
        go('"Pode confirmar. Eu dou um jeito."', 'wednesday'),
      ),
      node(
        'wednesday',
        'Narrador',
        'Quarta, 16h. Marina confirmou a demonstração com o cliente. Você trabalhou até tarde ontem, continua longe do fim e agora tem certeza: não fecha. Ela escreve no chat: "Amanhã, 15h, demonstração. Tudo pronto do seu lado?"',
        end(
          '"Tudo pronto sim." E virar a noite tentando terminar',
          'Surpresa na frente do cliente',
          'endSurprise',
          'bad',
        ),
        go(
          '"Marina, eu devia ter avisado ontem: não fica pronto para amanhã."',
          'late',
        ),
      ),
      node(
        'late',
        'Marina, tech lead',
        'Quarta à tarde... Eu já confirmei com o cliente. O que dá para salvar até amanhã, às 15h?',
        end(
          'Dizer o que funciona hoje, o que não funciona, e propor mostrar só a parte pronta',
          'Salvou parte, com custo',
          'endLate',
          'ok',
        ),
        end(
          'Explicar em detalhe tudo o que deu errado no provedor, para ela ver que a culpa não foi sua',
          'Justificativa sem plano',
          'endJustify',
          'bad',
        ),
      ),
      node(
        'options',
        'Marina, tech lead',
        'Hum. A demonstração para o cliente é quinta, 15h. Isso complica. O que dá para fazer?',
        go(
          '"Até quinta consigo o pagamento por QR code funcionando. O estorno fica para segunda. Serve para a demonstração?"',
          'plan',
        ),
        end(
          '"Se eu virar as duas noites, entrego tudo na quinta. Pode manter."',
          'Nova promessa sem base',
          'endHero',
          'ok',
        ),
        end(
          '"Não tem muito o que fazer. O problema é do provedor, não meu."',
          'Problema devolvido',
          'endDefensive',
          'bad',
        ),
      ),
      node(
        'plan',
        'Marina, tech lead',
        'Serve, o estorno nem estava no roteiro. Mas e se o ambiente do provedor cair de novo amanhã?',
        end(
          '"Amanhã, 14h, te confirmo se está de pé. O Caio conhece esse provedor: se ele puder me ajudar por uma hora, o risco cai."',
          'Plano com ponto de checagem',
          'endPlan',
          'good',
        ),
        end(
          '"Aí não tem jeito. A gente vê na hora."',
          'Recorte bom, risco aberto',
          'endNoPlan',
          'ok',
        ),
      ),
      closing(
        'endSurprise',
        'Narrador',
        'Às 15h de quinta o pagamento falha na frente do cliente. Marina descobre o atraso junto com ele. O problema técnico era pequeno; o que custou caro foi a informação errada: ela planejou dois dias em cima de um "tudo certo". Atraso avisado na terça é um problema de planejamento. Atraso descoberto na quinta é um problema de confiança.',
      ),
      closing(
        'endLate',
        'Narrador',
        'Vocês mostram só o QR code e Marina avisa o cliente em cima da hora que o resto vem depois. Funcionou, mas ela teve que desfazer uma confirmação, e sobraram menos saídas do que haveria na terça. Você fez o certo no fim: admitiu sem enrolar e veio com o estado real. O mesmo aviso, um dia antes, teria custado quase nada.',
      ),
      closing(
        'endJustify',
        'Narrador',
        'Depois de dez minutos sobre o provedor, Marina continua sem saber o que mostrar amanhã e pergunta de novo. Quem recebe a notícia de um atraso quer três coisas: a causa em uma frase, a nova estimativa e as opções. Explicação longa para provar que a culpa não foi sua responde uma pergunta que ninguém fez.',
      ),
      closing(
        'endHero',
        'Narrador',
        'Você avisou cedo, e isso foi o mais importante. Mas trocou uma promessa furada por outra: o provedor continua instável, e isso não depende das suas noites. Marina mantém o plano inteiro apoiada em um risco que você conhece e ela não. Quando o prazo aperta, quase sempre é melhor oferecer menos escopo com certeza do que tudo com esperança.',
      ),
      closing(
        'endDefensive',
        'Narrador',
        'Você avisou cedo, mas devolveu o problema inteiro para a Marina, e ela é quem menos conhece os detalhes da tarefa. A causa pode ser externa; a tarefa continua sendo sua. Quem avisa um atraso ajuda de verdade quando chega com opções: o que dá para cortar, o que dá para adiantar, de quem precisa de ajuda.',
      ),
      closing(
        'endPlan',
        'Narrador',
        'A demonstração acontece com o QR code, o cliente nem sente falta do estorno e a entrega completa sai na segunda. Você fez as três coisas que tornam um atraso administrável: avisou assim que soube, com causa e nova estimativa; propôs um recorte que atendia ao objetivo real (a demonstração); e marcou a hora do próximo aviso, pedindo a ajuda certa. Marina teve dois dias para decidir com informação boa.',
      ),
      closing(
        'endNoPlan',
        'Narrador',
        'O recorte foi uma boa proposta e a Marina aceitou. Mas "a gente vê na hora" deixa o risco conhecido sem dono: se o provedor cair na quinta de manhã, ela descobre às 15h. Bastava combinar um horário para confirmar e uma saída reserva. Avisar cedo vale também para o risco, não só para o atraso já consumado.',
      ),
    ),
  }),

  quizLesson({
    title: 'Revisão: comunicação clara',
    minutes: 6,
    practices: ['comm.clear-writing', 'comm.asking-for-help', 'comm.async'],
    content: [
      p(
        'Seis situações do dia a dia. Em várias delas você vai comparar mensagens: leia cada uma como se fosse quem recebe.',
      ),
      quiz({
        question:
          'Você precisa de um ícone novo da designer Lia para uma tela que entra em produção na sexta. Qual mensagem é a melhor?',
        options: [
          '"Lia, bom dia! Consegue me passar o ícone de carrinho vazio até quinta, 12h? É para a tela de pedidos (tarefa 412), que entra no ar na sexta. Tamanho igual aos outros da tela."',
          '"Lia, bom dia! Tudo bem? Tenho uma demanda para você, me chama quando puder."',
          '"Lia, preciso de um ícone."',
          '"Lia, sobre a tela de pedidos: faltou um ícone, as cores do botão estão estranhas e queria sua opinião sobre a fonte. Dá uma olhada?"',
        ],
        correct: 0,
        hint: 'A Lia conseguiria começar a desenhar logo depois de ler? Conte os assuntos de cada mensagem e o que ela ainda teria de perguntar.',
        explanation:
          'A primeira tem pedido, prazo com motivo e o contexto para a Lia começar sem perguntar nada. A segunda obriga a uma troca extra só para descobrir o assunto, a terceira não diz qual ícone nem para quando, e a quarta junta três assuntos sem pedido claro.',
      }),
      quiz({
        question:
          'O que falta de mais importante neste pedido de ajuda? "Estou gerando o relatório de vendas e aparece Erro 500: Internal Server Error. Alguém sabe o que é?"',
        options: [
          'Um pedido de desculpas por interromper o time',
          'O que a pessoa já tentou e desde quando acontece',
          'O nome de quem programou o relatório',
          'Mais pontos de exclamação, para mostrar urgência',
        ],
        correct: 1,
        hint: 'O objetivo e o erro já estão lá. O que mais você precisaria saber para não sugerir algo inútil?',
        explanation:
          'A mensagem tem objetivo e erro, mas quem responde não sabe o que já foi descartado nem se funcionava antes, e vai sugerir o que a pessoa já testou. Culpados e desculpas não ajudam a resolver.',
      }),
      quiz({
        kind: 'match',
        question: 'Ligue cada situação ao canal mais adequado.',
        pairs: [
          ['Avisar que o ambiente de testes voltou a funcionar', 'Chat'],
          [
            'Guardar o motivo de uma mudança de regra no cadastro',
            'Tarefa (ticket)',
          ],
          [
            'Resolver uma discordância que já rendeu 30 mensagens',
            'Reunião curta',
          ],
        ],
        hint: 'Pergunte quanto tempo a informação precisa durar e quanta ida e volta ela exige. O que rola e some não serve para consultar depois.',
        explanation:
          'Aviso rápido vai no chat. O que precisa ser encontrado daqui a um mês vai na tarefa. E quando o texto não está resolvendo, dez minutos de conversa valem mais do que outras 30 mensagens (com o resultado registrado depois).',
      }),
      quiz({
        kind: 'multiple',
        question:
          'Na quarta você percebe que a entrega de sexta vai atrasar. O que o aviso precisa conter?',
        options: [
          'A causa, em uma frase',
          'A nova estimativa',
          'O que você precisa ou quais opções existem',
          'O relato, hora a hora, de tudo o que você fez desde segunda',
          'Um pedido para que ninguém conte ao cliente',
        ],
        correct: [0, 1, 2],
        hint: 'Para cada item, pergunte se ele ajuda quem depende da entrega a replanejar, e se aquela decisão cabe mesmo a você.',
        explanation:
          'Causa, nova estimativa e opções permitem que o time replaneje. O relato hora a hora enterra a informação que importa, e esconder do cliente não é decisão sua: quem cuida do cliente precisa justamente do aviso cedo.',
      }),
      quiz({
        question:
          'Você manda "Oi, Bia, está por aí?" às 10h. Ela responde "Oi, diga" às 11h30. Você só vê às 13h. O que teria evitado essas três horas?',
        options: [
          'Ligar para a Bia sem avisar',
          'Marcar a Bia em todos os canais do time',
          'Reenviar a mesma mensagem a cada 15 minutos',
          'Mandar a pergunta completa já na primeira mensagem',
        ],
        correct: 3,
        hint: 'Conte as idas e voltas. Quando a Bia leu a mensagem pela primeira vez, o que ela já podia fazer com ela?',
        explanation:
          'Em comunicação assíncrona cada ida e volta pode custar horas. Com a pergunta inteira na primeira mensagem, a resposta das 11h30 já seria a solução. Insistir ou ligar transforma algo simples em interrupção.',
      }),
      quiz({
        question:
          'Qual destas perguntas evita o problema XY, isto é, pergunta pelo objetivo e não só pelo caminho imaginado?',
        options: [
          '"Como eu apago todos os espaços de um texto?"',
          '"Qual é o comando para apagar espaços?"',
          '"Quero comparar o CPF digitado com o do cadastro, e às vezes ele vem com espaços e pontos. Qual é o jeito mais seguro de comparar?"',
          '"Alguém entende de textos aí?"',
        ],
        correct: 2,
        hint: 'Em cada pergunta, procure o motivo por trás do pedido. Quem responde teria base para sugerir um caminho diferente?',
        explanation:
          'A terceira conta o objetivo (comparar CPFs) junto com a dificuldade. Assim quem responde pode indicar algo melhor do que apagar espaços, como limpar tudo o que não é número. As duas primeiras só perguntam pelo caminho imaginado.',
      }),
    ],
  }),
);

// ─── Módulo 2 — Feedback e revisão de código ───────────────────────────────

const feedback = module(
  'Feedback e revisão de código',
  'Dar e receber feedback sem ferir nem se ferir, e aplicar isso onde devs mais trocam críticas: a revisão de código.',

  reading({
    title: 'Como dar feedback',
    minutes: 6,
    teaches: ['comm.giving-feedback'],
    requires: ['comm.clear-writing'],
    content: [
      h2('Do rótulo ao fato'),
      p(
        'Feedback é informação para a pessoa repetir o que funciona ou mudar o que atrapalha. Este não entrega informação nenhuma:',
      ),
      quote('Você é muito desorganizado. Assim não dá.'),
      p(
        '"Desorganizado" é um rótulo sobre quem a pessoa é. Ela não sabe o que fez nem o que mudar, e a reação natural é se defender. Agora com o modelo **situação, comportamento, impacto**:',
      ),
      quote(
        'No planejamento de ontem, você entrou 20 minutos depois e pediu para repetirmos o que já estava decidido. A reunião estourou e duas tarefas ficaram sem estimativa.',
        'O que aconteceu do seu lado? Como a gente evita na próxima?',
      ),
      ul(
        '**Situação**: quando e onde ("no planejamento de ontem"). Ancora a conversa em algo que os dois lembram.',
        '**Comportamento**: o que a pessoa fez ou disse, como uma câmera registraria. Sem "sempre", "nunca" ou adjetivos.',
        '**Impacto**: o que aquilo causou no trabalho, no time ou em você.',
      ),
      p(
        'A pergunta no fim pesa tanto quanto o resto. Você conhece só o seu lado: talvez a pessoa estivesse resolvendo uma falha urgente. Pedir a visão dela transforma bronca em conversa.',
      ),
      h2('Quando e onde'),
      ul(
        '**Perto do fato.** Em um ou dois dias, não na avaliação do semestre, quando ninguém lembra mais.',
        '**Crítica em privado.** Em público a pessoa gasta energia protegendo a imagem, não ouvindo.',
        '**De cabeça fria.** Se está com raiva, espere uma hora. Não uma semana.',
      ),
      h2('Elogio também é específico'),
      p(
        '"Mandou bem!" é agradável e esquecível. Compare: "A descrição do bug (o defeito) que você registrou ontem tinha os passos para reproduzir; corrigi em dez minutos em vez de uma hora". Agora a pessoa sabe exatamente o que repetir.',
      ),
      quiz({
        question:
          'Um colega respondeu a um cliente no grupo com "isso não é problema nosso". Qual feedback segue o modelo situação, comportamento, impacto?',
        options: [
          '"Você foi muito grosso com o cliente. Precisa melhorar sua postura."',
          '"Você sempre responde atravessado, todo mundo já reparou."',
          '"Cuidado com o jeito de falar com cliente, tá?"',
          '"Hoje no grupo do cliente você respondeu que não era problema nosso. Ele abriu uma reclamação com a Júlia meia hora depois. O que você quis dizer ali?"',
        ],
        correct: 3,
        hint: 'Confira cada frase: uma câmera poderia ter registrado aquilo ou é um julgamento sobre a pessoa? E dá para saber o que aquilo causou?',
        explanation:
          'A última ancora no momento (hoje, no grupo), descreve a frase dita, mostra a consequência e pede a visão do colega. "Grosso" e "postura" são rótulos, "sempre" e "todo mundo" generalizam, e "cuidado" não diz o que aconteceu nem o que mudar.',
      }),
      quiz({
        kind: 'match',
        question: 'Ligue cada trecho à parte do modelo que ele representa.',
        pairs: [
          ['"Na daily de hoje..."', 'Situação'],
          ['"...você falou por 12 dos 15 minutos..."', 'Comportamento'],
          ['"...e três pessoas ficaram sem dar o status."', 'Impacto'],
        ],
        distractors: ['Rótulo'],
        hint: 'Pergunte o que cada trecho responde. O que uma câmera registraria e a consequência disso são partes diferentes.',
        explanation:
          'A situação localiza o fato, o comportamento descreve o que foi feito de um jeito que dá para observar, e o impacto mostra por que aquilo importa. Nenhum dos trechos julga a pessoa, por isso "rótulo" sobra.',
      }),
    ],
  }),

  aiPrompt({
    title: 'Dê um feedback difícil',
    minutes: 8,
    practices: ['comm.giving-feedback'],
    content: [
      h2('A situação'),
      p(
        'Ontem à noite seu colega Léo juntou uma alteração ao código principal do time (a branch principal) **sem rodar os testes**. O código principal quebrou e, hoje, você e mais duas pessoas ficaram **a manhã inteira bloqueados**, sem conseguir trabalhar.',
      ),
      p(
        'É a **terceira vez** neste mês. Nas outras duas ninguém falou nada com ele. Você decidiu conversar hoje, em privado.',
      ),
      info(
        'Você está irritado, e com razão. O desafio é o Léo terminar de ler sabendo o que fez, o que isso causou e o que vocês combinam daqui para a frente, sem ser xingado.',
      ),
    ],
    aiPrompt: {
      promptText:
        'Escreva o que você diria ou mandaria para o Léo em privado. Use situação, comportamento e impacto, e termine com um próximo passo ou uma pergunta.',
      graderNotes:
        'Uma boa resposta tem de 50 a 150 palavras. Descreve o fato concreto (alteração enviada sem rodar os testes, código principal quebrado, terceira vez no mês), o impacto (três pessoas bloqueadas por uma manhã), não usa rótulos sobre a pessoa (descuidado, irresponsável, preguiçoso) nem "sempre/nunca", pede a visão do Léo e propõe ou pede um combinado para evitar a repetição. Tom firme e respeitoso.',
      passThreshold: 60,
      rubric: [
        rubric.minWords('Desenvolve o feedback (40+ palavras)', 40),
        rubric.maxWords('É direto (até 220 palavras)', 220),
        rubric.any(
          'Descreve o comportamento concreto',
          ['teste', 'sem testar', 'sem rodar'],
          2,
        ),
        rubric.any(
          'Mostra o impacto',
          [
            'bloque',
            'parad',
            'travad',
            'manhã',
            'manha',
            'três pessoas',
            'tres pessoas',
            '3 pessoas',
            'sem conseguir',
            'atras',
          ],
          2,
        ),
        rubric.any('Propõe um próximo passo ou pede a visão do Léo', [
          '?',
          'combinar',
          'combinado',
          'proponho',
          'que tal',
          'daqui para a frente',
          'daqui pra frente',
        ]),
        rubric.llm(
          'Fala do comportamento, não da pessoa, em tom firme e respeitoso',
          'Avalie se o feedback descreve fatos observáveis (o que aconteceu, quando, quantas vezes) e o impacto no time, sem rótulos ou ataques pessoais (descuidado, irresponsável, incompetente), sem "sempre" ou "nunca", e se abre espaço para o Léo explicar o lado dele e combinar uma mudança. Reprove broncas, ironias e mensagens que só mandam "prestar atenção".',
          ['test', 'bloque', 'aconteceu', 'combin', 'ajud', 'vez'],
          3,
        ),
      ],
      samples: {
        good: 'Léo, queria falar com você sobre o que aconteceu hoje cedo. A alteração de ontem à noite entrou sem rodar os testes e o código principal quebrou. É a terceira vez neste mês. Por causa disso, a Bia, o Caio e eu ficamos bloqueados a manhã inteira, sem conseguir avançar nas nossas tarefas. Queria entender o que aconteceu do seu lado: os testes estão demorando demais, ou tem algo no processo que atrapalha? Podemos combinar que ninguém envia alteração sem os testes passarem? Se ajudar, eu configuro com você a checagem automática.',
        weak: 'Léo, de novo você quebrou tudo. Você é muito descuidado e irresponsável, presta mais atenção antes de subir as coisas.',
      },
    },
  }),

  reading({
    title: 'Como receber feedback',
    minutes: 5,
    teaches: ['comm.receiving-feedback'],
    requires: ['comm.giving-feedback'],
    content: [
      h2('A primeira reação quase sempre é defesa'),
      p(
        'A tech lead chama você: "Suas três últimas tarefas voltaram dos testes com erros simples, como botão que não responde". A resposta que sai sozinha:',
      ),
      quote(
        'Mas o prazo estava apertado, ninguém me passou os critérios direito, e a tarefa do Caio também voltou.',
      ),
      p(
        'Tudo isso pode até ser verdade. Só que quem ouve entende "não vou mudar nada" e pensa duas vezes antes de te dar feedback de novo. Você perde a fonte de informação mais barata que existe sobre o seu trabalho. Outra resposta:',
      ),
      quote(
        'Entendi. Pode me mostrar um dos casos, para eu ver o padrão?',
        '(depois de ouvir) Obrigado por falar direto. Vou olhar as três tarefas e na sexta te conto o que vou mudar no meu jeito de testar.',
      ),
      h2('Cinco passos'),
      ol(
        '**Ouça até o fim.** Não interrompa, nem para concordar.',
        '**Não se justifique na hora.** O contexto que falta pode ser dado depois, com calma, e muitas vezes deixa de parecer necessário.',
        '**Peça exemplos.** "Pode me dar um caso recente?" troca impressão por fato.',
        '**Agradeça.** Dar feedback custa. Agradecer não significa concordar.',
        '**Decida depois.** Você não é obrigado a aceitar tudo. Reflita, escolha o que muda e conte para a pessoa.',
      ),
      h2('Quando o feedback vem torto'),
      p(
        'Nem todo mundo descreve situação e impacto. Se alguém diz "seu código é uma bagunça", o tom é ruim, mas pode haver um fato embaixo. Cave com uma pergunta: "Qual parte te deu mais trabalho para ler?". Separe a embalagem do conteúdo: aproveite o conteúdo e, se o tom incomodou, trate disso à parte.',
      ),
      h2('Não espere: peça'),
      p(
        '"Tem algum feedback para mim?" costuma render "não, tudo certo". Pergunta específica rende resposta específica: "Na minha apresentação de ontem, o que você cortaria?".',
      ),
      quiz({
        question:
          'Na conversa mensal, sua líder diz: "Tenho sentido você pouco participativo nas reuniões". Qual é a melhor primeira resposta?',
        options: [
          '"Eu participo, sim. Só não falo quando não tenho nada a acrescentar."',
          '"É que as reuniões são longas e nem sempre são sobre as minhas tarefas."',
          '"Pode me dar um exemplo de reunião em que você esperava que eu falasse? Quero entender o que você observou."',
          '"Tá bom, vou falar mais."',
        ],
        correct: 2,
        hint: 'Imagine que a conversa termine logo depois da sua resposta. Você saberia o que sua líder viu, e em qual reunião?',
        explanation:
          '"Pouco participativo" é uma impressão; pedir um exemplo traz o fato por trás dela e mostra abertura. As duas primeiras respostas se justificam antes de entender, e "vou falar mais" promete uma mudança sem saber qual é o problema.',
      }),
      quiz({
        question:
          'Você terminou sua primeira tarefa grande e quer feedback de um colega experiente. Qual pedido tende a render a resposta mais útil?',
        options: [
          '"E aí, o que achou do meu trabalho?"',
          '"Na tarefa do relatório, o que você teria feito diferente na forma como dividi o trabalho em etapas?"',
          '"Tem algum feedback para mim?"',
          '"Ficou bom, né?"',
        ],
        correct: 1,
        hint: 'Tente responder a cada pedido só com "ficou legal". Em quais deles isso bastaria para encerrar a conversa?',
        explanation:
          'A pergunta delimita o assunto (a divisão em etapas daquela tarefa) e convida à crítica ("o que faria diferente"). As abertas demais recebem "ficou legal", e "ficou bom, né?" pede aprovação, não informação.',
      }),
    ],
  }),

  reading({
    title: 'Revisão de código entre pessoas',
    minutes: 6,
    teaches: ['comm.code-review'],
    requires: ['comm.giving-feedback', 'comm.receiving-feedback'],
    content: [
      h2('Um texto sobre o código, lido por uma pessoa'),
      p(
        'Na **revisão de código** (code review), um colega lê a sua alteração antes de ela entrar no código do time. A alteração chega como um **pull request**, ou PR: o pedido para juntar o seu trabalho ao de todos. Tudo acontece por escrito, sem tom de voz, e é aí que o feedback mais escorrega.',
      ),
      h2('Como revisor'),
      table(
        ['Em vez de', 'Escreva'],
        [
          '"Você esqueceu de validar o e-mail."',
          '"dúvida: o que acontece aqui se o e-mail vier vazio?"',
        ],
        [
          '"Não faça assim."',
          '"bloqueante: isso grava a senha no registro de erros, que o suporte lê. Precisa sair antes de aprovar."',
        ],
        [
          '"Eu faria diferente."',
          '"sugestão, não bloqueia: extrair esse trecho para uma função deixaria o teste mais simples."',
        ],
        [
          '(nada)',
          '"Gostei de como o cálculo do desconto ficou separado, fácil de testar."',
        ],
      ),
      ul(
        '**Comente o código, não a pessoa.** "Essa função" em vez de "você".',
        '**Pergunte antes de afirmar.** Pode existir um motivo que você não viu.',
        '**Explique o porquê.** Sem motivo, o autor obedece hoje e repete amanhã.',
        '**Separe bloqueio de sugestão.** Diga o que impede a aprovação e o que é preferência sua.',
        '**Elogie o que está bom.** Revisão também serve para reforçar acertos.',
      ),
      h2('Como autor'),
      ul(
        '**Peça pouco de cada vez.** Alteração pequena recebe revisão atenta; alteração gigante recebe "parece ok".',
        '**Ajude quem revisa.** Diga na descrição o que mudou, por quê e onde olhar com mais cuidado.',
        '**Não leve para o lado pessoal.** O comentário é sobre aquelas linhas, não sobre o seu valor. Responda a todos, nem que seja "feito" ou "prefiro manter, porque...".',
      ),
      tip(
        'Três idas e voltas no mesmo comentário e ninguém cedeu? Saia do texto: cinco minutos de chamada resolvem. Depois registre no PR o que ficou decidido.',
      ),
      quiz({
        question:
          'Ao revisar um PR, você encontra uma variável chamada `x` que guarda o valor total do pedido. Qual comentário é o melhor?',
        options: [
          '"sugestão: renomear `x` para `totalDoPedido`? Na linha 40 demorei para entender o que estava sendo somado."',
          '"Nome de variável péssimo."',
          '"Você nunca capricha nos nomes."',
          '"x??"',
        ],
        correct: 0,
        hint: 'O autor vai ler isso sem ouvir o seu tom. Depois de cada comentário, ele saberia o que mudar e por quê?',
        explanation:
          'O primeiro diz que é sugestão, propõe uma alternativa e explica o porquê com um efeito concreto na leitura. Os outros julgam o código ou a pessoa sem dizer o que mudar, e "x??" obriga o autor a adivinhar.',
      }),
      quiz({
        kind: 'multiple',
        question:
          'Você é o autor e recebeu o comentário "sugestão: usar um nome mais curto aqui", mas prefere o nome atual. Quais atitudes são adequadas?',
        options: [
          'Responder "prefiro manter, porque o nome curto se confunde com outra variável" e seguir',
          'Ignorar o comentário, já que é só sugestão',
          'Perguntar "isso bloqueia a aprovação?" se não ficou claro',
          'Responder "meu código, minhas regras"',
        ],
        correct: [0, 2],
        hint: 'Você pode discordar, mas o revisor não lê pensamentos. Cada atitude deixa claro em que pé ficou o assunto e mantém a conversa no código?',
        explanation:
          'Sugestão pode ser recusada, mas com resposta e motivo: comentário sem resposta deixa o revisor sem saber se foi lido. Checar se bloqueia evita mal-entendido. O código é do time, não de quem escreveu.',
      }),
    ],
  }),

  aiPrompt({
    title: 'Reescreva o comentário de revisão',
    minutes: 8,
    practices: ['comm.code-review'],
    content: [
      h2('A situação'),
      p(
        'Uma colega nova abriu um PR com uma função que monta a lista de pedidos com o nome de cada cliente. Para **cada pedido**, o código percorre a **lista inteira de usuários** até achar o dono do pedido: um loop (repetição) dentro de outro.',
      ),
      code(
        'javascript',
        'for (const pedido of pedidos) {\n  for (const usuario of usuarios) {\n    if (usuario.id === pedido.usuarioId) {\n      pedido.nomeDoCliente = usuario.nome;\n    }\n  }\n}',
      ),
      p(
        'Funciona, mas com 2 mil pedidos e 5 mil usuários são 10 milhões de comparações, e a tela pode ficar lenta. Um caminho comum é organizar antes os usuários por id e, para cada pedido, buscar direto o usuário certo.',
      ),
      p('Outro revisor deixou este comentário:'),
      quote(
        'Isso está horrível. Quem escreve um loop dentro de loop assim? Refaz.',
      ),
      p(
        'O problema técnico que ele viu é real. O comentário é que não ajuda ninguém.',
      ),
    ],
    aiPrompt: {
      promptText:
        'Reescreva o comentário de revisão para que seja respeitoso, específico e útil para a autora: qual é o problema, por que importa e o que ela pode fazer.',
      graderNotes:
        'Uma boa resposta tem de 30 a 120 palavras. Fala do código e não da autora, explica o problema (para cada pedido percorre toda a lista de usuários) e o impacto (lentidão com listas grandes, ou leitura mais difícil), sugere uma alternativa (por exemplo organizar os usuários por id antes e buscar direto) ou faz uma pergunta genuína, e indica se é bloqueio ou sugestão. Não contém insulto, ironia nem ordens secas como "refaz".',
      passThreshold: 60,
      rubric: [
        rubric.minWords('Explica em vez de só mandar (25+ palavras)', 25),
        rubric.maxWords(
          'Cabe em um comentário de revisão (até 150 palavras)',
          150,
        ),
        rubric.any(
          'Explica o problema ou o impacto',
          [
            'lent',
            'desempenho',
            'performance',
            'percorre',
            'compara',
            'lista grande',
            'cresce',
            'legib',
            'leitura',
            'demor',
          ],
          2,
        ),
        rubric.any(
          'Sugere uma alternativa ou faz uma pergunta',
          [
            '?',
            'que tal',
            'sugiro',
            'uma opção',
            'uma opcao',
            'alternativa',
            'buscar direto',
            'por id',
          ],
          2,
        ),
        rubric.any('Marca o tipo ou o tom do comentário', [
          'sugestão',
          'sugestao',
          'dúvida',
          'duvida',
          'bloqueante',
          'bloqueia',
          'o que acha',
          'faz sentido',
          'talvez',
          'me conta',
        ]),
        rubric.llm(
          'Comenta o código, não a pessoa, e deixa a autora sabendo o que fazer',
          'Avalie se o comentário é respeitoso (sem insulto, ironia ou julgamento da autora), descreve o problema do loop dentro de loop de forma específica, explica por que isso importa (desempenho com listas grandes ou legibilidade) e oferece um caminho concreto ou uma pergunta genuína. Reprove comentários que só trocam o insulto por uma ordem ("refaça isso") ou que elogiam sem apontar o problema.',
          ['lista', 'usu', 'percorr', 'lent', 'vez', 'acha'],
          3,
        ),
      ],
      samples: {
        good: 'sugestão: do jeito que está, para cada pedido o código percorre a lista inteira de usuários de novo. Com poucos usuários funciona, mas com alguns milhares essa tela pode ficar lenta. Que tal organizar antes os usuários por id e buscar direto dentro do loop de pedidos? Assim a lista de usuários é percorrida uma vez só. Se existir um motivo para manter os dois loops que eu não vi, me conta. O que acha?',
        weak: 'Esse loop dentro de loop está péssimo. Refaz isso direito.',
      },
    },
  }),

  scenarioLesson({
    title: 'A revisão que doeu',
    minutes: 7,
    practices: ['comm.receiving-feedback', 'comm.code-review'],
    content: [
      h2('A situação'),
      p(
        'Você abriu um PR que adiciona o cupom de desconto ao cálculo do pedido. Meia hora depois, Otávio, dev sênior, escreve no **canal aberto** do time, onde todos leem.',
      ),
      p(
        'O que você sabe: os testes existem, estão em outra pasta. A função longa já existia antes; você acrescentou 12 linhas. Já as variáveis `d` e `tmp2` são suas.',
      ),
    ],
    scenario: scenario(
      node(
        'start',
        'Otávio, dev sênior',
        'Esse PR do cupom está uma bagunça. Função de 80 linhas, variável com nome sem sentido e nem teste tem. Não dá para aprovar. Parece feito com pressa.',
        go(
          'Responder no canal: "Os testes estão no PR, é só olhar. E a função de 80 linhas já existia antes de mim."',
          'public',
        ),
        go(
          'Não responder. Pegar outra tarefa e deixar o PR parado até a raiva passar',
          'silence',
        ),
        go(
          'Esperar 20 minutos, reler o comentário e separar o que é sobre o código do que é tom',
          'separate',
        ),
      ),
      node(
        'public',
        'Otávio, dev sênior',
        'Se estivesse fácil de achar, eu tinha achado. E se a função já era ruim, por que você aumentou? (Duas pessoas reagiram à mensagem. O canal inteiro está lendo.)',
        end(
          'Rebater de novo, ponto a ponto, ali mesmo no canal',
          'Briga pública',
          'endFight',
          'bad',
        ),
        go(
          '"Vou olhar os pontos com calma e respondo no PR." E sair do canal',
          'separate',
        ),
      ),
      node(
        'silence',
        'Narrador',
        'Dois dias depois o PR continua aberto, sem resposta sua. Na daily, Marina pergunta por que o cupom parou.',
        end(
          '"Está aguardando revisão." E não tocar no assunto',
          'PR parado, mágoa crescendo',
          'endStalled',
          'bad',
        ),
        go(
          '"Recebi uma revisão que ainda não respondi. Respondo hoje." E reler os comentários agora',
          'separate',
        ),
      ),
      node(
        'separate',
        'Narrador',
        'Relendo com calma, você separa. Nomes `d` e `tmp2`: ele tem razão. Testes: existem, mas você não disse onde. Função longa: já era assim, você só somou 12 linhas. "Bagunça" e "feito com pressa": julgamento, não informação. E agora?',
        go(
          'Renomear as variáveis e responder no PR: "Renomeei. Os testes estão em tests/pedido. Divido a função aqui ou em outro PR?"',
          'tone',
        ),
        end(
          'Fazer tudo o que ele citou, inclusive reescrever a função inteira, sem responder nada',
          'Obedeceu sem conversar',
          'endObey',
          'ok',
        ),
        end(
          'Responder só onde ele errou (os testes e a função antiga), para deixar registrado',
          'Ganhou o ponto, perdeu o resto',
          'endScore',
          'bad',
        ),
      ),
      node(
        'tone',
        'Otávio, dev sênior',
        'Boa, não tinha visto a pasta de testes. Dividir a função pode ficar para outro PR. Aprovado.',
        end(
          'Em privado: "Os pontos técnicos ajudaram. Só que ler bagunça e feito com pressa no canal aberto pesou. Pode comentar no PR da próxima vez?"',
          'Código e tom resolvidos',
          'endTalk',
          'good',
        ),
        end(
          'Deixar para lá: o PR foi aprovado, não vale criar clima',
          'Resolveu o código, não o tom',
          'endLetGo',
          'ok',
        ),
        end(
          'Desabafar com dois colegas no privado: "O Otávio é sempre grosso assim?"',
          'Conversa pelas costas',
          'endGossip',
          'bad',
        ),
      ),
      closing(
        'endFight',
        'Narrador',
        'A discussão rende 25 mensagens e termina com a Marina pedindo para os dois pararem. O PR segue aberto, as variáveis seguem com nomes ruins e agora o time lembra da briga, não do cupom. Você tinha razão em dois pontos, mas em público, e de cabeça quente, cada resposta vira defesa de imagem para os dois lados. Sem tirar o assunto do canal, nenhum dos dois consegue ceder.',
      ),
      closing(
        'endStalled',
        'Narrador',
        'O cupom atrasa uma semana e o Otávio conclui que você não liga para revisão. Esperar a raiva passar foi sensato; não voltar foi o erro. Um comentário mal dado continua tendo conteúdo, e ele não some por ser ignorado. Dar um tempo ajuda quando ele tem hora para acabar: vinte minutos, não dois dias.',
      ),
      closing(
        'endObey',
        'Narrador',
        'O PR triplica de tamanho, leva mais três dias e o Otávio segue achando que não havia testes. Você tratou toda a crítica como ordem, quando parte dela estava errada e parte era opcional. Receber bem um feedback não é acatar tudo: é responder a cada ponto, corrigir o que procede e esclarecer o que não procede.',
      ),
      closing(
        'endScore',
        'Narrador',
        'Otávio lê sua resposta como "não aceito crítica" e endurece. As variáveis `d` e `tmp2`, o único ponto em que ele estava certo, ficam sem resposta. Quando você responde só ao que o outro errou, a conversa deixa de ser sobre o código e vira disputa de quem tem razão. Começar pelo que procede ("renomeei") faz o resto da resposta ser ouvido.',
      ),
      closing(
        'endTalk',
        'Narrador',
        'Otávio responde: "Justo. Escrevi no meio de um incêndio e descontei no texto. Vou comentar no PR". As revisões seguintes dele vêm duras no conteúdo e limpas no tom. Você separou conteúdo de embalagem: primeiro aproveitou o que era válido e esclareceu o resto no lugar certo (o PR); depois tratou do tom em privado, descrevendo o que leu e o efeito, sem chamá-lo de grosso. Com o código já resolvido, a conversa sobre o tom não soa como desculpa.',
      ),
      closing(
        'endLetGo',
        'Narrador',
        'O PR entrou e você respondeu à revisão com maturidade. Mas o Otávio não sabe o efeito que as palavras dele tiveram, e na próxima vez provavelmente escreve igual, para você ou para alguém mais novo. Nem todo incômodo exige conversa. Um que se repete em canal aberto costuma valer os dois minutos de uma mensagem privada.',
      ),
      closing(
        'endGossip',
        'Narrador',
        'Um dos colegas comenta com outro, e em uma semana chega ao Otávio que você "anda falando dele". Agora existe um problema de relacionamento maior do que o comentário original, e ele ainda não ouviu de você o que incomodou. Falar sobre a pessoa em vez de falar com a pessoa alivia na hora e cobra depois.',
      ),
    ),
  }),

  quizLesson({
    title: 'Revisão: feedback',
    minutes: 6,
    practices: [
      'comm.giving-feedback',
      'comm.receiving-feedback',
      'comm.code-review',
    ],
    content: [
      p(
        'Seis situações com mensagens e comentários reais de time. Em cada uma, pergunte: quem recebe isso sabe o que fazer depois?',
      ),
      quiz({
        question:
          'A Bia documentou a instalação do projeto. Qual elogio mais ajuda a repetir o acerto?',
        options: [
          '"Bia, você é demais!"',
          '"Parabéns pela documentação, ficou top."',
          '"Bia, segui seu guia de instalação hoje: em 15 minutos estava tudo rodando, sem perguntar nada a ninguém. A seção de erros comuns me salvou."',
          '"Finalmente alguém documentou isso."',
        ],
        correct: 2,
        hint: 'Um elogio pode ser agradável e não ensinar nada. Depois de cada um, a Bia saberia o que exatamente funcionou no guia?',
        explanation:
          'O terceiro diz o que foi feito, quando foi usado e o efeito concreto (15 minutos, sem ajuda), e ainda aponta a parte que mais valeu. Os dois primeiros são agradáveis mas não dizem o que repetir, e o último soa como crítica ao time.',
      }),
      quiz({
        question:
          'Depois da sua apresentação, um colega diz só: "Achei meio confusa". Qual resposta aproveita melhor esse feedback?',
        options: [
          '"Confusa como? Eu ensaiei três vezes."',
          '"Obrigado por falar. Em que parte você se perdeu?"',
          '"É que o tema é complexo mesmo."',
          '"Ok." E não tocar mais no assunto',
        ],
        correct: 1,
        hint: 'O comentário veio vago. Depois de cada resposta, o colega teria vontade de contar mais, e sobre algo específico?',
        explanation:
          'O feedback veio vago, mas pode ter informação útil: agradecer e pedir o ponto específico transforma impressão em fato. Citar os ensaios e a complexidade do tema é se justificar, e o "ok" encerra a conversa sem aprender nada.',
      }),
      quiz({
        kind: 'match',
        question: 'Ligue cada comentário de revisão ao tipo dele.',
        pairs: [
          [
            '"Aqui o cartão do cliente é gravado sem proteção. Precisa mudar antes de entrar."',
            'Bloqueio',
          ],
          [
            '"Não bloqueia: dá para trocar esses três ifs por uma lista, se você achar mais claro."',
            'Sugestão',
          ],
          ['"Por que o arredondamento é feito antes da soma?"', 'Dúvida'],
          ['"Essa mensagem de erro ficou ótima, diz o que fazer."', 'Elogio'],
        ],
        hint: 'Imagine que você é o autor. Em qual comentário basta responder, em qual você pode recusar e em qual é obrigatório mudar o código?',
        explanation:
          'Deixar o tipo claro diz ao autor o que é obrigatório (risco com dados de cartão), o que é preferência, o que é pergunta genuína e o que deve ser repetido. Sem isso, todo comentário parece uma exigência.',
      }),
      quiz({
        question:
          'Ao revisar, você vê que a função aceita idade negativa. Qual comentário segue melhor a etiqueta de revisão?',
        options: [
          '"Faltou validar, como sempre."',
          '"Você não pensou em idade negativa?"',
          '"Validação!!!"',
          '"dúvida: o que acontece se a idade vier negativa? Pelo que testei, o cadastro é salvo assim. Vale barrar aqui?"',
        ],
        correct: 3,
        hint: 'Leia cada um como se você fosse o autor: ele fala do que o código faz ou de você? E daria para saber o que o revisor notou?',
        explanation:
          'O último pergunta antes de afirmar, fala do comportamento do código, mostra o efeito observado e propõe um caminho. "Como sempre" e "você não pensou" atacam a pessoa, e "Validação!!!" não diz onde, o quê nem por quê.',
      }),
      quiz({
        kind: 'multiple',
        question:
          'Na reunião de hoje, um colega interrompeu a cliente três vezes. Quais escolhas tornam o seu feedback mais útil?',
        options: [
          'Falar com ele hoje ou amanhã, em privado',
          'Descrever as interrupções e o efeito que você observou na cliente',
          'Comentar no canal do time, para todos aprenderem',
          'Perguntar como ele viu a reunião',
          'Começar por "você tem o costume de..."',
        ],
        correct: [0, 1, 3],
        hint: 'Para cada escolha, pergunte se ela ajuda o colega a ouvir ou o leva a se defender, e se ela fica no que aconteceu hoje.',
        explanation:
          'Perto do fato, em privado, com comportamento e impacto observáveis, e abrindo espaço para a visão dele. Crítica no canal expõe a pessoa, e "você tem o costume" generaliza a partir de uma reunião.',
      }),
      quiz({
        question:
          'Seu PR recebeu 14 comentários de uma revisora cuidadosa. Você sente o estômago afundar. Qual leitura da situação é a mais útil?',
        options: [
          'Ela leu com atenção. Vou responder um por um, começando pelos marcados como bloqueio',
          'Ela não gosta de mim',
          'Meu código é ruim e eu não sirvo para isso',
          'Vou corrigir tudo calado para acabar logo',
        ],
        correct: 0,
        hint: 'O fato são 14 comentários sobre linhas de código. O que cada leitura acrescenta a esse fato, e ela deixa espaço para discutir o código?',
        explanation:
          'Muitos comentários costumam indicar revisão atenta, não desprezo: são sobre aquelas linhas, não sobre o seu valor. Responder a cada um e priorizar os bloqueios mantém a conversa no código. Corrigir calado desperdiça a chance de discutir os pontos em que você tem motivo para discordar.',
      }),
    ],
  }),
);

// ─── Módulo 3 — Escuta e conflitos ─────────────────────────────────────────

const conflitos = module(
  'Escuta e conflitos',
  'Entender antes de responder, discordar sem brigar e resolver atritos direto com a pessoa.',

  reading({
    title: 'Escuta ativa',
    minutes: 5,
    teaches: ['comm.active-listening'],
    requires: ['comm.receiving-feedback'],
    content: [
      h2('Responder rápido não é entender'),
      p(
        'Júlia, gerente de produto, diz na reunião: "Os clientes estão reclamando que o relatório mensal é lento". Duas reações:',
      ),
      quote('**Dev A:** Deve ser o banco de dados. Coloco um cache e resolve.'),
      quote(
        '**Dev B:** Deixa eu ver se entendi: lento para abrir na tela ou para chegar até o cliente? Como eles descreveram?',
      ),
      p(
        'Júlia responde ao B: o relatório chega por e-mail no dia 5, e os clientes fecham as contas no dia 1. "Lento" queria dizer "atrasado". O cache do Dev A levaria três dias e não resolveria nada. Ele ouviu para responder; B ouviu para entender.',
      ),
      h2('Três ferramentas'),
      ul(
        '**Parafrasear**: devolver com suas palavras o que entendeu. "Então o problema é a data de envio, não a velocidade da tela. É isso?". Se você errou, a pessoa corrige na hora, e não depois de três dias de trabalho.',
        '**Perguntas abertas**: começam com "como", "o que", "me conta". "Está tudo certo com o prazo?" só rende "sim". "O que pode atrapalhar esse prazo?" rende informação.',
        '**Checar antes de propor**: só ofereça solução depois que a pessoa confirmar que você entendeu o problema. Solução boa para o problema errado é desperdício.',
      ),
      info(
        'Parafrasear não é repetir como um gravador. Depois de "esse deploy me deixou preocupada", responder "você ficou preocupada" não acrescenta nada. "Você está preocupada com o deploy de sexta por causa da falha do último?" mostra que você processou, e pode ser corrigido.',
      ),
      h2('Na reunião remota'),
      ul(
        'Feche o chat e as outras abas. Do outro lado dá para perceber quem está lendo outra coisa.',
        'Silêncio na chamada não é concordância. Pergunte pelo nome: "Bia, você conhece esse módulo: o que estou deixando passar?".',
        'No fim, escreva no chat da reunião o que você entendeu que ficou combinado e peça correções.',
      ),
      quiz({
        question:
          'Um colega diz: "Não aguento mais essa tarefa, toda hora mudam o que é para fazer". Qual resposta é uma boa paráfrase?',
        options: [
          '"Relaxa, toda tarefa é assim."',
          '"Você devia reclamar com a Júlia."',
          '"Você não aguenta mais a tarefa."',
          '"O que mais cansa são as mudanças de requisito no meio do caminho, é isso? Quantas vezes já mudou?"',
        ],
        correct: 3,
        hint: 'Uma paráfrase mostra o que você entendeu e permite que a pessoa corrija. Teste cada resposta com esses dois critérios.',
        explanation:
          'A última devolve o que entendeu com outras palavras, checa ("é isso?") e abre para mais informação. Repetir a frase não mostra entendimento, e as duas primeiras pulam para conselho antes de entender o problema.',
      }),
      quiz({
        question:
          'Você quer saber se a nova pessoa do time entendeu a tarefa que você explicou. Qual pergunta traz mais informação?',
        options: [
          '"Entendeu?"',
          '"Ficou claro, né?"',
          '"Como você pensa em começar? Me conta o primeiro passo."',
          '"Alguma dúvida?"',
        ],
        correct: 2,
        hint: 'Imagine que a pessoa não entendeu nada e tem vergonha de dizer. Quais perguntas deixariam isso passar despercebido?',
        explanation:
          'Perguntas de sim ou não recebem "sim" por educação ou vergonha, principalmente de quem acabou de chegar. Pedir que a pessoa descreva o primeiro passo mostra o que ela de fato entendeu e onde vale explicar de novo.',
      }),
    ],
  }),

  reading({
    title: 'Conflitos no time',
    minutes: 6,
    teaches: ['comm.conflict'],
    requires: ['comm.active-listening', 'comm.giving-feedback'],
    content: [
      h2('Discordar faz parte; brigar, não'),
      p(
        'Bia quer reescrever o módulo de pagamentos. Caio quer corrigir o bug e seguir. A discussão no canal já passou de 40 mensagens:',
      ),
      quote(
        '**Bia:** Remendo em cima de remendo. Você só pensa em entregar rápido.',
        '**Caio:** E você quer reescrever tudo porque não foi você quem fez.',
      ),
      p(
        'Começou como **conflito de tarefa** (qual é a melhor solução?), que é saudável: ideias em choque melhoram o resultado. Virou **conflito de relacionamento** (quem você é), que só desgasta. O sinal da virada: as frases passam a falar da pessoa, não do problema.',
      ),
      h2('Posição e interesse'),
      p(
        '**Posição** é o que a pessoa pede. **Interesse** é o motivo por trás. As posições "reescrever" e "só corrigir" não se encaixam. Os interesses, sim: Bia quer parar de ser acionada de madrugada por falhas nesse módulo; Caio precisa cumprir a entrega do mês. Uma saída: corrigir o bug agora e reservar dois dias do próximo ciclo para a parte mais frágil.',
      ),
      p(
        'Para chegar ao interesse, pergunte: "O que te preocupa se formos pelo outro caminho?".',
      ),
      h2('Como conduzir'),
      ul(
        '**Direto e cedo.** Fale com a pessoa antes de falar sobre a pessoa. Incômodo guardado por um mês explode por causa de uma vírgula.',
        '**Fatos, não intenções presumidas.** "Você me ignorou de propósito" é adivinhação. "Mandei duas mensagens na terça e fiquei sem resposta" é fato, e abre espaço para a explicação.',
        '**Reconheça o que procede.** "Nisso você tem razão" não é perder a discussão. É o que faz o outro baixar a guarda e ouvir o resto.',
      ),
      h2('Quando levar para a liderança'),
      p(
        'Escale quando vocês já conversaram e não chegaram a um acordo, ou quando o impasse está travando uma entrega. De preferência juntos: "Temos duas propostas e não fechamos; precisamos de uma decisão". Desrespeito grave ou assédio são outro caso: não se negocia a dois, leve direto à liderança ou ao RH.',
      ),
      quiz({
        question:
          'Em uma discussão sobre qual ferramenta de testes adotar, qual frase mostra que o conflito de tarefa virou conflito de relacionamento?',
        options: [
          '"Essa ferramenta demora o dobro para rodar no nosso projeto."',
          '"Você sempre quer a novidade da moda para parecer atualizado."',
          '"Não concordo: a migração custaria duas semanas."',
          '"Que critério a gente usa para decidir?"',
        ],
        correct: 1,
        hint: 'Discordar com firmeza não é o sinal. Veja do que cada frase trata: ela ainda fala da escolha que o time precisa fazer?',
        explanation:
          'A segunda deixa de falar da ferramenta e passa a falar da pessoa, atribuindo a ela uma intenção. As outras discordam com força, mas continuam no problema: custo, tempo e critério.',
      }),
      quiz({
        question:
          'Você e um colega discordam há uma semana sobre como dividir uma tarefa. Já conversaram duas vezes sem acordo e a entrega está parada. Qual é o melhor próximo passo?',
        options: [
          'Fazer do seu jeito sem avisar, já que alguém precisa decidir',
          'Reclamar do colega para a tech lead em privado',
          'Esperar: uma hora ele cede',
          'Propor ao colega levarem juntos as duas opções para a tech lead decidir',
        ],
        correct: 3,
        hint: 'A conversa entre vocês dois não resolveu, e a entrega está travada. Qual passo destrava sem transformar o colega em adversário?',
        explanation:
          'Vocês já tentaram direto e o impasse trava a entrega: é hora de escalar. Ir juntos, com as duas opções, mantém o assunto na tarefa. Reclamar pelas costas transforma em conflito de relacionamento, e decidir sozinho ou esperar só adia o problema.',
      }),
    ],
  }),

  scenarioLesson({
    title: 'Mexeram no meu código',
    minutes: 7,
    practices: ['comm.conflict', 'comm.active-listening'],
    content: [
      h2('A situação'),
      p(
        'Sexta, 18h40: um cliente não conseguia fechar pedidos por causa de um erro no cálculo de frete. O módulo de frete é cuidado pela Bia. Você achou o erro, corrigiu três linhas, publicou e foi embora. Não avisou a Bia.',
      ),
      p(
        'Segunda de manhã, ela te chama no privado. Você não sabia, mas ela estava no meio de uma reescrita desse mesmo arquivo.',
      ),
    ],
    scenario: scenario(
      node(
        'start',
        'Bia, colega de time',
        'Vi que você alterou o cálculo de frete na sexta sem falar comigo. Eu estava reescrevendo esse arquivo e perdi a manhã consertando o que se misturou. Por que ninguém me avisa de nada?',
        go(
          '"Era um erro em produção, com cliente parado. Alguém tinha que corrigir. Eu te fiz um favor."',
          'defense',
        ),
        go(
          '"Foi mal. Mas foram só três linhas, nem achei que fosse impactar."',
          'minimize',
        ),
        go(
          '"Você perdeu a manhã por causa disso, entendo a irritação. Me conta o que se misturou do seu lado?"',
          'listen',
        ),
      ),
      node(
        'defense',
        'Bia, colega de time',
        'Favor? Eu perdi quatro horas. E "alguém tinha que corrigir": eu estava online na sexta até as 19h.',
        end(
          '"Então a gente discorda. O cliente estava parado e eu faria de novo."',
          'Impasse',
          'endDeadlock',
          'bad',
        ),
        go(
          '"Nisso você tem razão: eu não te avisei. Me conta o que aconteceu do seu lado?"',
          'listen',
        ),
      ),
      node(
        'minimize',
        'Bia, colega de time',
        'Três linhas no meio de um arquivo que eu estava reescrevendo. Não é o tamanho. É eu descobrir pelo histórico.',
        go(
          '"Então o problema não foi a mudança em si, foi você não ficar sabendo. É isso?"',
          'listen',
        ),
        end(
          '"Tá, desculpa. Não mexo mais no seu código, pode deixar."',
          'Paz fria',
          'endAvoid',
          'ok',
        ),
      ),
      node(
        'listen',
        'Bia, colega de time',
        'Eu estava trocando o cálculo inteiro. Sua correção entrou por cima e tive que refazer na mão. E o pior: se tivesse me chamado, eu te dizia que o erro de verdade está em outro ponto. O seu ajuste só esconde.',
        go(
          '"Então foram duas coisas: o retrabalho na sua reescrita e uma correção que pode estar no lugar errado. Entendi certo?"',
          'agreement',
        ),
        end(
          'Explicar passo a passo o que você viu na sexta, para ela entender por que a correção fazia sentido',
          'Explicou antes de entender',
          'endExplain',
          'ok',
        ),
      ),
      node(
        'agreement',
        'Bia, colega de time',
        'Isso. E eu entendo que cliente parado é urgente, eu também teria corrido. Só não quero descobrir pelo histórico de novo.',
        end(
          '"Proposta: mexeu em módulo de outra pessoa, avisa antes. Se for urgente e ela não responder em 15 minutos, corrige e avisa na hora. Topa?"',
          'Acordo claro para a próxima',
          'endAgreement',
          'good',
        ),
        end(
          '"Combinado. Da próxima vez eu aviso."',
          'Promessa vaga',
          'endPromise',
          'ok',
        ),
        end(
          '"Acho melhor a Marina definir uma regra para o time. Vou falar com ela."',
          'Escalou o que dava para resolver',
          'endEscalate',
          'ok',
        ),
      ),
      closing(
        'endDeadlock',
        'Narrador',
        'A conversa acaba ali, e nas semanas seguintes a Bia revisa seus PRs com lupa. Sua decisão de sexta era defensável: o cliente estava parado. Só que ela não estava reclamando da correção, e sim de não ter sido avisada. Você defendeu uma posição que ninguém atacou e deixou sem resposta o que de fato a incomodava.',
      ),
      closing(
        'endAvoid',
        'Narrador',
        'A Bia responde "ok" e o clima esfria. Um mês depois aparece outro erro urgente no frete, ela está de férias, e você fica sem saber se pode mexer. O pedido de desculpas encerrou a conversa cedo demais: "não mexo mais" não era o que ela queria (ela queria ser avisada) e não serve ao time. Evitar o conflito deixou a regra para a próxima vez sem combinar.',
      ),
      closing(
        'endExplain',
        'Narrador',
        'Sua explicação está correta e a Bia até concorda com o raciocínio. Mas ela tinha acabado de dizer duas coisas importantes (o retrabalho e a correção no lugar errado) e ouviu de volta uma defesa da sexta. Ela encerra com "tá, entendi". Explicar seus motivos faz parte da conversa, só que depois de mostrar que você entendeu os dela. Na ordem inversa, soa como justificativa.',
      ),
      closing(
        'endAgreement',
        'Narrador',
        'A Bia topa e sugere publicar o combinado no canal do time. À tarde vocês olham juntos o ponto em que o erro realmente estava. Você ouviu antes de se explicar, parafraseou para confirmar e reconheceu o impacto sem abrir mão do motivo (cliente parado). Só então propôs uma regra concreta que atende aos dois interesses: urgências resolvidas e ninguém surpreendido. Um conflito bem conduzido termina com um combinado.',
      ),
      closing(
        'endPromise',
        'Narrador',
        'A conversa termina bem e a Bia agradece por você ter ouvido. O ponto fraco é o combinado: "eu aviso" depende da sua memória em uma sexta às 18h40 e não diz o que fazer se ela não responder. Em conflito de tarefa, o final que dura é específico: quem faz o quê, em qual situação, e o que vale como exceção.',
      ),
      closing(
        'endEscalate',
        'Narrador',
        'Marina ouve e devolve: "Vocês dois não conseguem combinar isso?". Você conduziu bem até aqui, mas passou para a liderança uma decisão que estava a uma frase de distância e que a Bia estava pronta para fechar. Escalar faz sentido depois que a conversa direta falhou ou quando a decisão não cabe aos dois. Aqui cabia.',
      ),
    ),
  }),
);

// ─── Módulo 4 — Prazos, clientes e projeto final ───────────────────────────

const prazosEClientes = module(
  'Prazos, clientes e projeto final',
  'Negociar escopo e prazo sem dizer um não seco, explicar problemas técnicos para quem não é da área e juntar tudo em uma semana difícil.',

  reading({
    title: 'Dizer não e negociar prazos',
    minutes: 6,
    teaches: ['comm.negotiating-deadlines'],
    requires: ['comm.async'],
    content: [
      h2('Sim ou não é a pergunta errada'),
      p(
        'Júlia, gerente de produto, pergunta: "Dá para incluir a exportação em PDF até sexta?". Duas respostas comuns:',
      ),
      quote('Dá sim.'),
      quote('Não dá.'),
      p(
        'A primeira, dita sem avaliar, vira atraso ou gambiarra na sexta. A segunda fecha a porta sem ajudar a Júlia a resolver o problema dela. Existe uma terceira:',
      ),
      quote(
        'Dá, e isso significa que o filtro por data sai da entrega de sexta. Ou mantemos tudo e a entrega vai para terça. Qual atende melhor?',
      ),
      h2('O triângulo'),
      p(
        'Todo trabalho tem três lados: **escopo** (o que será feito), **prazo** (quando fica pronto) e **qualidade** (quão bem feito e testado). Se um lado cresce, outro precisa ceder. Quando o escopo aumenta e ninguém fala em prazo, quem cede em silêncio é a qualidade: testes pulados, falha em produção, e o tempo "economizado" volta em dobro.',
      ),
      p(
        'Seu papel não é decidir sozinho qual lado cede. É **tornar a troca visível** para quem define a prioridade.',
      ),
      h2('Ferramentas'),
      ul(
        '**"Sim, e isso significa..."**: aceite mostrando o custo.',
        '**Ofereça opções.** Duas ou três, cada uma com o que entra e o que sai.',
        '**Estime com faixa e premissas.** "Entre 3 e 5 dias, supondo que o sistema do parceiro esteja documentado" é mais honesto do que "4 dias" e mostra o que pode mudar a conta.',
        '**Refaça a conta quando a premissa cair.** Descobriu que a documentação não existe? A estimativa mudou hoje, e a conversa sobre opções também é hoje.',
      ),
      warn(
        'Aceitar em silêncio para falhar depois é a pior saída: a pessoa planejou em cima do seu "sim". Um "não cabe tudo, mas veja o que cabe" na segunda vale mais do que um pedido de desculpas na sexta.',
      ),
      p(
        'Pediram um número na hora? "Me dá uma hora para olhar e eu volto com uma faixa" é uma resposta profissional.',
      ),
      quiz({
        question:
          'Seu líder pergunta no corredor: "Quanto tempo para integrar o novo meio de pagamento?". Você nunca viu a documentação. Qual é a melhor resposta?',
        options: [
          '"Uns 3 dias."',
          '"Impossível dizer."',
          '"Depende de muita coisa."',
          '"Ainda não vi a documentação. Olho hoje e até as 16h te passo uma faixa, com o que pode fazê-la mudar."',
        ],
        correct: 3,
        hint: 'Seu líder precisa de algo para planejar, e você ainda não tem base para um número. Com o que você pode se comprometer agora, sendo honesto?',
        explanation:
          'Um número solto vira compromisso sem base, e "impossível" ou "depende" não ajudam ninguém a planejar. A última resposta diz o que falta para estimar, quando a estimativa vem e que ela virá com faixa e premissas.',
      }),
      quiz({
        question:
          'Na quarta, pedem para incluir login com conta do Google na entrega de sexta, que já está cheia. Qual resposta torna a troca visível?',
        options: [
          '"Consigo incluir, e para caber na sexta a tela de perfil fica para a semana seguinte. Ou entrego tudo junto na quarta que vem. O que é mais importante?"',
          '"Tudo bem, eu me viro."',
          '"Não, a entrega já está fechada."',
          '"Dá, mas vai ficar sem teste."',
        ],
        correct: 0,
        hint: 'A entrega está cheia, então algo precisa ceder. Em cada resposta, quem fica sabendo o que cede, e quem decide isso?',
        explanation:
          'A primeira mostra duas trocas possíveis (escopo ou prazo) e devolve a decisão de prioridade a quem pediu. "Eu me viro" esconde o custo, o "não" seco não oferece saída, e cortar testes decide sozinho que a qualidade é o lado que cede.',
      }),
    ],
  }),

  scenarioLesson({
    title: 'Só mais uma coisinha até sexta',
    minutes: 7,
    practices: ['comm.negotiating-deadlines'],
    content: [
      h2('A situação'),
      p(
        'Terça-feira. Seu time está no meio de um ciclo de duas semanas (o sprint) e a sua tarefa é a nova tela de pagamento, com entrega na **sexta**. Você está no ritmo certo, sem folga.',
      ),
      p('Júlia, gerente de produto, te chama no chat.'),
    ],
    scenario: scenario(
      node(
        'start',
        'Júlia, gerente de produto',
        'Preciso de um favorzinho: um relatório de vendas por região, até sexta também. É simples, só uma tabelinha. Consegue encaixar?',
        go('"Consigo sim, deixa comigo."', 'accepted'),
        go('"Não dá, Júlia. O sprint já está fechado."', 'flatNo'),
        go(
          '"Antes de responder: para que é o relatório e quem vai usar na sexta?"',
          'understand',
        ),
      ),
      node(
        'accepted',
        'Narrador',
        'Quinta, 19h. A "tabelinha" pedia dados de três lugares diferentes. A tela de pagamento está 80% pronta e o relatório, 50%. Os dois não fecham até amanhã.',
        end(
          'Entregar os dois como estiverem, pulando os testes da tela de pagamento',
          'Falha em produção',
          'endBug',
          'bad',
        ),
        end(
          'Escrever já para a Júlia: "Errei ao aceitar sem avaliar. Amanhã só um dos dois fica pronto. Qual é o mais importante?"',
          'Aviso tardio, mas honesto',
          'endLate',
          'ok',
        ),
        end(
          'Terminar a tela de pagamento e avisar na sexta à tarde que o relatório ficou para depois',
          'Surpresa na sexta',
          'endSurprise',
          'bad',
        ),
      ),
      node(
        'flatNo',
        'Júlia, gerente de produto',
        'Poxa. É para a reunião com a diretoria na sexta. Não tem nenhum jeito?',
        end(
          '"Regra é regra: abre uma tarefa e entra no próximo sprint."',
          'Sprint protegido, porta fechada',
          'endWall',
          'ok',
        ),
        go(
          '"Me conta mais dessa reunião: o que a diretoria precisa ver?"',
          'understand',
        ),
      ),
      node(
        'understand',
        'Júlia, gerente de produto',
        'A diretoria decide na sexta se abre operação no Nordeste. Querem ver quanto cada região vendeu no último trimestre.',
        go(
          '"Entendi. O relatório completo leva uns 3 dias, não cabe junto com a tela de pagamento. Mas vejo algumas opções."',
          'options',
        ),
        end(
          '"Ah, sendo para a diretoria, eu dou um jeito de fazer os dois."',
          'Sim sob pressão',
          'endHero',
          'bad',
        ),
        end(
          '"Entendi a importância. Mesmo assim não cabe nesta semana, sinto muito."',
          'Não educado, sem saída',
          'endPoliteNo',
          'ok',
        ),
      ),
      node(
        'options',
        'Júlia, gerente de produto',
        'Quais opções?',
        end(
          '"A: planilha com os números hoje, em 2h. B: relatório completo na quarta. C: completo na sexta, e o pagamento atrasa. Qual atende?"',
          'Troca visível, decisão dela',
          'endOptions',
          'good',
        ),
        end(
          '"Faço uma planilha com os números hoje e pronto, resolvido."',
          'Boa ideia, decidida sozinho',
          'endDecide',
          'ok',
        ),
        end(
          '"Consigo o relatório até sexta se eu pular os testes da tela de pagamento."',
          'Qualidade como moeda',
          'endQuality',
          'bad',
        ),
      ),
      closing(
        'endBug',
        'Narrador',
        'Na segunda, a tela de pagamento falha com cartões de uma bandeira que você não testou. O relatório saiu, mas com números que ninguém conferiu, e foram eles que a diretoria viu. Ao aceitar sem avaliar, o escopo cresceu e o prazo ficou igual. O lado do triângulo que cedeu foi a qualidade, em silêncio, e isso aparece depois, para mais gente e custando mais caro.',
      ),
      closing(
        'endLate',
        'Narrador',
        'Júlia escolhe a tela de pagamento e vai para a reunião de sexta com números montados às pressas por ela mesma. Você fez o certo ao admitir e devolver a decisão de prioridade a quem cabe. Mas na quinta à noite as opções eram só duas, ambas ruins. A mesma conversa, na terça, teria muito mais saídas: a troca precisa aparecer antes do sim.',
      ),
      closing(
        'endSurprise',
        'Narrador',
        'Júlia descobre às 15h de sexta, uma hora antes da reunião, que não tem relatório. Você priorizou o certo (a tela de pagamento), mas escolheu sozinho e avisou tarde: ela planejou a semana em cima do seu "deixa comigo". Um sim dado na terça precisa ser desfeito assim que você percebe que não cabe, não no dia da entrega.',
      ),
      closing(
        'endWall',
        'Narrador',
        'Você protegeu a entrega, e isso tem valor. Só que a Júlia continua com o problema: vai até a Marina, que te pede para "ver o que dá para fazer", e a negociação acontece do mesmo jeito, agora sem você conduzir. O "não" pode até ser a resposta certa. Sozinho, sem entender a necessidade e sem oferecer opção, ele só empurra o problema para outra mesa.',
      ),
      closing(
        'endHero',
        'Narrador',
        'Você perguntou o motivo, o que foi ótimo, e depois deixou a importância da reunião decidir por você. É o mesmo sim sem avaliação, com mais pressão em cima. A diretoria ser importante não aumenta as horas até sexta. Quanto mais importante o pedido, mais a pessoa precisa de uma resposta em que possa confiar.',
      ),
      closing(
        'endPoliteNo',
        'Narrador',
        'Júlia agradece a sinceridade e sai sem nada. Você entendeu a necessidade (números por região para uma decisão), só não usou o que descobriu: a diretoria não precisa de um relatório dentro do sistema, precisa de números. Perguntar "para quê?" serve justamente para encontrar uma versão menor que resolve.',
      ),
      closing(
        'endOptions',
        'Narrador',
        'Júlia escolhe a opção A na hora: "Planilha serve, é isso que eles querem ver". Você gasta duas horas, a tela de pagamento sai na sexta, testada, e o relatório completo entra planejado no ciclo seguinte. Funcionou porque você descobriu o interesse por trás do pedido, mostrou o custo de cada caminho e deixou a escolha de prioridade com quem responde por ela. Ninguém ouviu um não.',
      ),
      closing(
        'endDecide',
        'Narrador',
        'A planilha resolve, e era mesmo a melhor ideia. O risco está no "pronto, resolvido": você escolheu por ela. Se a diretoria esperasse um relatório navegável, a Júlia só descobriria na sexta. Custava dez segundos apresentar a planilha como uma opção entre outras e confirmar: "isso atende?".',
      ),
      closing(
        'endQuality',
        'Narrador',
        'Júlia, que não é técnica, responde "ótimo, pode ser". Ela não tem como avaliar o que significa uma tela de pagamento sem testes, e você sabe disso. Oferecer a qualidade como moeda de troca parece transparência, mas passa uma decisão de risco para quem não consegue medi-la. As opções honestas mexem em escopo ou em prazo.',
      ),
    ),
  }),

  reading({
    title: 'Falando com quem não é técnico',
    minutes: 6,
    teaches: ['comm.non-technical'],
    requires: ['comm.clear-writing'],
    content: [
      h2('O que mudou na vida de quem lê'),
      p(
        'O sistema de agendamento de uma clínica parou de enviar lembretes de consulta. O dev escreve para a gerente da clínica:',
      ),
      quote(
        'O deploy de ontem introduziu uma regressão no job de notificações por causa de um timeout na fila. Já fizemos rollback.',
      ),
      p(
        'Para ela, isso é ruído. O que ela quer saber: meus pacientes foram avisados? Preciso fazer alguma coisa? De novo:',
      ),
      quote(
        'Ontem, das 14h às 18h, o sistema não enviou os lembretes de consulta. Cerca de 60 pacientes com consulta hoje ficaram sem o aviso.',
        'O envio já voltou ao normal e esses 60 lembretes saíram hoje, às 7h.',
        'Se ajudar, mando até as 10h a lista desses pacientes para a recepção confirmar por telefone. Amanhã cedo te confirmo que os lembretes do dia saíram.',
      ),
      h2('Quatro respostas, nessa ordem'),
      ol(
        '**O que aconteceu**, em termos do que a pessoa enxerga: tela, cliente, dinheiro, prazo.',
        '**O que isso significa para você**: quem foi afetado, quanto, e se ela precisa agir.',
        '**O que estamos fazendo**: já corrigido, em andamento, ou qual é o plano.',
        '**Quando há novidade**: a hora da próxima atualização, mesmo que seja "ainda investigando".',
      ),
      h2('Jargão: traduza ou corte'),
      p(
        'Deploy, rollback, API: se a palavra não muda a decisão de quem lê, corte. Se precisar dela, traduza na mesma frase: "voltamos para a versão anterior do sistema".',
      ),
      p(
        'Analogias ajudam. Uma API é como o garçom que leva o pedido do salão para a cozinha: se o garçom muda o jeito de anotar sem avisar, os pedidos chegam errados.',
      ),
      warn(
        'Simplificar não é esconder. Dizer "tivemos uma instabilidade" quando 60 pacientes ficaram sem aviso destrói a confiança no dia em que a pessoa descobre o tamanho real. Diga o número, e diga também o que você ainda não sabe.',
      ),
      quiz({
        question:
          'O site de uma escola de idiomas ficou fora do ar por duas horas durante as matrículas. Qual mensagem para a diretora é a melhor?',
        options: [
          '"O servidor atingiu o limite de memória e o serviço reiniciou em loop. Aumentamos a instância."',
          '"Tivemos uma pequena instabilidade, já normalizada."',
          '"Hoje, das 9h às 11h, o site ficou fora do ar e ninguém conseguiu se matricular. Já voltou. Aumentamos a capacidade para aguentar o movimento desta semana e até as 15h te envio quantas pessoas tentaram entrar nesse período."',
          '"Problemas técnicos acontecem. Estamos trabalhando para melhorar."',
        ],
        correct: 2,
        hint: 'Leia como a diretora, que não trabalha com servidores. Depois de cada mensagem, o que ela ainda teria de perguntar a você?',
        explanation:
          'A terceira responde, na ordem, o que aconteceu no mundo dela (matrículas), que já voltou, o que foi feito e quando vem a próxima informação. A primeira é jargão sem impacto, a segunda esconde o tamanho do problema e a quarta não informa nada.',
      }),
      quiz({
        kind: 'order',
        question:
          'Coloque na ordem recomendada as partes de uma mensagem sobre um problema para alguém não técnico.',
        options: [
          'O que aconteceu, em termos do que a pessoa enxerga',
          'O que isso significa para ela: quem foi afetado e se precisa agir',
          'O que o time está fazendo',
          'Quando ela terá a próxima atualização',
        ],
        hint: 'Pense nas perguntas que surgem na cabeça de quem recebe a notícia. Quais só fazem sentido depois que outra foi respondida?',
        explanation:
          'A ordem segue as perguntas de quem recebe a notícia: primeiro "o que houve?" e "isso me afeta?", depois "vocês estão cuidando?" e por fim "quando eu fico sabendo mais?". Começar pela causa técnica adia a resposta que mais importa para ela.',
      }),
    ],
  }),

  aiPrompt({
    title: 'Explique o bug para o cliente',
    minutes: 9,
    practices: ['comm.non-technical', 'comm.clear-writing'],
    content: [
      h2('A situação'),
      p(
        'Você trabalha no time que mantém a loja virtual de Sandra, dona de uma loja de plantas. Ela não é técnica. O que aconteceu:',
      ),
      ul(
        'Um bug na atualização publicada ontem fez o fechamento da compra cobrar o **frete duas vezes**.',
        'Durou cerca de **3 horas** e atingiu aproximadamente **40 pedidos**.',
        'O erro **já foi corrigido**.',
        'Os clientes afetados terão o valor a mais **reembolsado em até 2 dias úteis**.',
      ),
      p(
        'Sandra ainda não sabe de nada. Cabe a você contar, antes que um cliente dela conte.',
      ),
    ],
    aiPrompt: {
      promptText:
        'Escreva a mensagem para a Sandra. Ela precisa terminar de ler sabendo o que aconteceu, se já acabou, o que acontece com os clientes afetados e quando.',
      graderNotes:
        'Uma boa resposta tem de 60 a 140 palavras e é escrita para uma pessoa não técnica: diz o impacto em termos do negócio (frete cobrado duas vezes, cerca de 40 pedidos, durante umas 3 horas), afirma que já foi corrigido, informa o reembolso e o prazo (até 2 dias úteis), assume a responsabilidade ou pede desculpas e, de preferência, oferece um próximo contato (lista dos pedidos, confirmação dos reembolsos). Não usa jargão sem tradução (deploy, endpoint, hotfix, rollback, regressão) nem minimiza ("pequena instabilidade").',
      passThreshold: 60,
      rubric: [
        rubric.minWords('Dá as informações necessárias (40+ palavras)', 40),
        rubric.maxWords(
          'É curta o bastante para ser lida (até 160 palavras)',
          160,
        ),
        rubric.any(
          'Diz o que aconteceu em termos do negócio',
          ['duas vezes', '2 vezes', 'em dobro', 'dobro', 'duplicad', 'a mais'],
          2,
        ),
        rubric.any('Informa que já foi corrigido', [
          'corrigid',
          'resolvid',
          'consertad',
          'normalizad',
          'voltou ao normal',
          'não acontece mais',
          'nao acontece mais',
        ]),
        rubric.any(
          'Informa o reembolso',
          ['reembols', 'estorn', 'devolv', 'ressarc'],
          2,
        ),
        rubric.any('Informa o prazo', [
          'dias úteis',
          'dias uteis',
          '2 dias',
          'dois dias',
        ]),
        rubric.any('Assume a responsabilidade', [
          'desculp',
          'lamento',
          'lamentamos',
          'sinto muito',
          'sentimos muito',
          'falha nossa',
          'erro nosso',
          'nossa falha',
          'nosso erro',
          'responsab',
        ]),
        rubric.llm(
          'É clara para quem não é técnico e não esconde o tamanho do problema',
          'Avalie se uma dona de loja sem conhecimento técnico entenderia a mensagem inteira: começa pelo impacto (o que os clientes dela sofreram), dá os números (cerca de 40 pedidos, 3 horas), não usa jargão sem tradução (deploy, endpoint, hotfix, rollback, regressão), não minimiza o ocorrido e deixa claro o próximo passo. Reprove mensagens técnicas, vagas ou que escondem a cobrança duplicada.',
          ['pedido', 'frete', 'reembols', 'dias', 'client', 'vezes'],
          3,
        ),
      ],
      samples: {
        good: 'Olá, Sandra. Ontem, depois de uma atualização da loja, tivemos uma falha nossa no fechamento da compra: durante cerca de 3 horas, o frete foi cobrado duas vezes em aproximadamente 40 pedidos. Peço desculpas pelo transtorno. O problema já foi corrigido, e as compras feitas desde então estão com o valor certo. Os clientes afetados vão receber o reembolso do frete cobrado a mais em até 2 dias úteis, sem precisar pedir. Hoje, até as 16h, envio a lista desses pedidos, caso você queira avisar os clientes. Amanhã confirmo por aqui quando os reembolsos forem concluídos.',
        weak: 'Oi Sandra, houve uma regressão no deploy de ontem que afetou o endpoint do checkout, mas já subimos um hotfix. Qualquer coisa avise.',
      },
    },
  }),

  quizLesson({
    title: 'Revisão final',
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
        'Sete situações que misturam o curso inteiro. Em cada uma, pense no que a outra pessoa precisa para agir.',
      ),
      quiz({
        question:
          'O cliente diz na reunião: "O sistema de vocês é muito complicado". Antes de propor qualquer mudança, qual é a melhor resposta?',
        options: [
          '"Vamos refazer o menu principal, então."',
          '"Em que momento do seu dia ele mais atrapalha? Me conta a última vez em que isso aconteceu."',
          '"É que ele tem muitas funções, com o tempo você se acostuma."',
          '"Podemos marcar um treinamento para a sua equipe."',
        ],
        correct: 1,
        hint: 'Suponha que a dificuldade do cliente esteja em uma tela que nem passou pela sua cabeça. Depois de qual resposta você descobriria isso?',
        explanation:
          '"Complicado" pode significar dezenas de coisas. Uma pergunta aberta sobre um caso concreto revela o problema real antes de alguém gastar dias na solução errada. Refazer o menu e marcar treinamento são soluções para um problema que ainda ninguém entendeu.',
      }),
      quiz({
        question:
          'Na segunda-feira você estimou uma tarefa em "3 a 5 dias, supondo que o parceiro libere o acesso até terça". Na quarta o acesso ainda não chegou. O que fazer?',
        options: [
          'Avisar hoje que a premissa caiu, dizer como a estimativa muda e o que pode ser adiantado enquanto isso',
          'Esperar o acesso chegar; a estimativa já deixava claro que dependia dele',
          'Manter o prazo e compensar no fim de semana',
          'Avisar na sexta, quando o atraso estiver confirmado',
        ],
        correct: 0,
        hint: 'A estimativa se apoiava em uma condição com data. Essa data já passou? E quem ainda está planejando com os números antigos?',
        explanation:
          'A premissa existe para isso: quando ela cai, a estimativa muda no mesmo dia e quem planeja precisa saber. Ter avisado da dependência não substitui avisar que ela falhou, e esperar até sexta tira do time dois dias de reação.',
      }),
      quiz({
        kind: 'match',
        question: 'Ligue cada situação à técnica que mais ajuda.',
        pairs: [
          [
            'Pedem um relatório extra com o mesmo prazo',
            'Mostrar a troca e oferecer opções',
          ],
          [
            'Um colega reclama de algo que você fez',
            'Parafrasear antes de se explicar',
          ],
          [
            'Um cliente leigo pergunta por que o site caiu',
            'Começar pelo impacto para ele, sem jargão',
          ],
          [
            'Você está há 40 minutos travado em um erro',
            'Objetivo, erro completo, o que já tentou',
          ],
        ],
        hint: 'Em cada situação, imagine a próxima pergunta ou reação da outra pessoa. Qual técnica responde a isso antes que ela precise falar?',
        explanation:
          'Cada situação pede uma ferramenta diferente: negociar tornando o custo visível, ouvir antes de responder, traduzir para o mundo de quem lê e pedir ajuda com as informações que permitem ajudar.',
      }),
      quiz({
        question:
          'Qual frase descreve um fato, em vez de presumir uma intenção?',
        options: [
          '"Você deixou meu PR parado de propósito."',
          '"Você não liga para o meu trabalho."',
          '"Você quer me atrasar."',
          '"Meu PR está aguardando sua revisão desde segunda, e a entrega é amanhã."',
        ],
        correct: 3,
        hint: 'Para cada frase, pergunte como você a comprovaria. Seria preciso saber o que se passa na cabeça da outra pessoa?',
        explanation:
          'Só a última descreve algo que os dois conseguem verificar (desde quando, qual prazo). As outras adivinham o que se passa na cabeça do colega, e ele responde se defendendo da acusação em vez de revisar o PR.',
      }),
      quiz({
        kind: 'multiple',
        question:
          'Um pagamento duplicado afetou 12 clientes de uma academia. Quais itens devem estar na mensagem para a dona da academia?',
        options: [
          'Quantos clientes foram afetados e o que aconteceu com eles',
          'O nome do colega que escreveu o código com erro',
          'O que já foi feito e como o valor será devolvido',
          'Quando ela recebe a próxima atualização',
          'A explicação detalhada da falha no banco de dados',
        ],
        correct: [0, 2, 3],
        hint: 'Para cada item, pergunte se a dona da academia o usaria para cuidar dos clientes dela ou para decidir alguma coisa.',
        explanation:
          'Ela precisa do impacto, da ação e do próximo contato para cuidar dos clientes dela. O detalhe técnico não muda nenhuma decisão que ela vá tomar, e apontar um colega para alguém de fora só expõe a pessoa: quem responde é o time.',
      }),
      quiz({
        question:
          'Sua líder diz: "Seus avisos de atraso têm chegado em cima da hora". Você acha que em um dos casos avisou cedo. Qual é a melhor resposta?',
        options: [
          '"Isso não é verdade, na tarefa do Pix eu avisei dois dias antes."',
          '"Desculpa, sou péssimo com prazo mesmo."',
          '"Obrigado por falar. Em quais entregas você sentiu isso? Quero entender quando eu deveria ter avisado."',
          '"Os prazos é que são sempre irreais."',
        ],
        correct: 2,
        hint: 'Teste cada resposta: se ela pensou em três entregas e você só se lembra de uma, você sairia da conversa sabendo o que mudar?',
        explanation:
          'Agradecer e pedir exemplos mostra onde a percepção dela e a sua divergem; o caso do Pix pode entrar depois, com calma. Rebater na hora encerra a conversa, colar um rótulo em si mesmo ("sou péssimo") não muda nada, e culpar os prazos devolve o problema.',
      }),
      quiz({
        question:
          'Dois colegas discutem há dias, no canal do time, sobre o formato das datas no sistema. As mensagens começaram a ficar ácidas. Você é um deles. Qual é o melhor passo?',
        options: [
          'Escrever uma mensagem longa e definitiva provando o seu ponto',
          'Chamar o colega para dez minutos de conversa, perguntar o que o preocupa na outra opção e registrar na tarefa o que for decidido',
          'Parar de responder e fazer do seu jeito',
          'Pedir no canal para o time votar em quem tem razão',
        ],
        correct: 1,
        hint: 'Dias de mensagens não resolveram, e o tom está piorando. Cada passo ajuda a entender o outro lado ou só tenta vencer?',
        explanation:
          'O texto já mostrou que não resolve e o tom indica que está virando conflito de relacionamento. Uma conversa curta, buscando o interesse por trás da posição do outro, costuma destravar, e registrar a decisão evita reabrir o assunto. Votar "quem tem razão" transforma a questão em disputa pública.',
      }),
    ],
  }),

  capstone({
    title: 'Projeto final: a semana difícil',
    minutes: 15,
    practices: [
      'comm.negotiating-deadlines',
      'comm.async',
      'comm.giving-feedback',
      'comm.clear-writing',
    ],
    content: [
      h2('Duas mensagens na mesma semana'),
      p(
        'É quarta-feira e você tem duas mensagens difíceis para escrever. Elas pedem habilidades diferentes; é isso que este projeto avalia.',
      ),
      h2('1. O prazo'),
      p(
        'Você prometeu para **sexta** a integração com a transportadora, que calcula o frete dos pedidos. Na terça, a transportadora mudou sem aviso a forma de acesso à API dela (o canal por onde os dois sistemas conversam), e o que estava pronto parou de funcionar. Você já adaptou parte; falta refazer a consulta de preços e os testes.',
      ),
      ul(
        'Estimativa realista: **terça que vem**, dois dias úteis depois do combinado.',
        'Daria para entregar na sexta uma versão reduzida: frete calculado só para as capitais e valor fixo para as outras cidades.',
        'Sua tech lead, Marina, ainda acha que está tudo no prazo.',
      ),
      h2('2. A revisão'),
      p(
        'No seu PR de segunda, o colega Otávio deixou comentários que ajudaram em um ponto (o tratamento de erros) e outros dois assim:',
      ),
      quote('Isso não faz sentido nenhum.', 'Você testou isso pelo menos?'),
      p(
        'Você já corrigiu o que era válido. Mas os dois comentários te deixaram na defensiva, e você quer que as próximas revisões sejam diferentes.',
      ),
      tip(
        'Releia cada mensagem como quem vai recebê-la. A Marina consegue decidir algo só com o que está escrito? O Otávio termina de ler sabendo o que fez, que efeito teve e o que você pede?',
      ),
    ],
    aiPrompt: {
      promptText:
        'Escreva as duas mensagens, identificando cada uma. Mensagem 1, para a Marina, sobre o prazo. Mensagem 2, para o Otávio, em privado, sobre os comentários da revisão.',
      graderNotes:
        'Resposta esperada: de 120 a 300 palavras, com as duas mensagens separadas. Mensagem 1 (Marina): começa pelo ponto principal (sexta não fecha), dá a causa em uma frase (a transportadora mudou o acesso à API), a nova estimativa (terça), pelo menos uma opção (versão reduzida na sexta ou tudo na terça), pede uma decisão e, de preferência, marca o próximo aviso. Não é longa nem defensiva. Mensagem 2 (Otávio): reconhece o que ajudou, descreve o comportamento concreto (cita ou descreve os comentários), o impacto em você, sem rótulos como "grosso" ou "arrogante", e faz um pedido claro para as próximas revisões ou pergunta a visão dele.',
      passThreshold: 60,
      rubric: [
        rubric.minWords('Desenvolve as duas mensagens (90+ palavras)', 90),
        rubric.maxWords('Mantém as mensagens enxutas (até 350 palavras)', 350),
        rubric.any('Mensagem 1: dá a causa do atraso', [
          'api',
          'transportadora',
          'autentica',
          'acesso',
        ]),
        rubric.any(
          'Mensagem 1: dá a nova estimativa',
          [
            'terça',
            'terca',
            'dois dias',
            '2 dias',
            'nova estimativa',
            'novo prazo',
            'nova data',
          ],
          2,
        ),
        rubric.any(
          'Mensagem 1: oferece opções ou pede uma decisão',
          [
            'opções',
            'opcoes',
            'opção',
            'opcao',
            'alternativa',
            'versão reduzida',
            'versao reduzida',
            'capitais',
            'prefere',
            'qual das',
          ],
          2,
        ),
        rubric.any('Mensagem 2: descreve o comportamento concreto', [
          'comentário',
          'comentario',
          'não faz sentido',
          'nao faz sentido',
          'você testou',
          'voce testou',
        ]),
        rubric.any('Mensagem 2: faz um pedido ou uma pergunta', [
          '?',
          'gostaria',
          'prefiro',
          'peço',
          'peco',
          'queria pedir',
        ]),
        rubric.llm(
          'Mensagem 1: avisa cedo, com causa, estimativa e troca visível',
          'Avalie a mensagem para a tech lead: o ponto principal vem primeiro, a causa é dita em uma frase sem tom de desculpa ou de culpa, há uma nova estimativa, há pelo menos uma opção que mexe em escopo ou prazo (não em qualidade), e a decisão de prioridade é devolvida a ela. Reprove mensagens vagas ("vai atrasar um pouco"), defensivas ou sem nova data.',
          [
            'estimativa',
            'transportadora',
            'autentic',
            'prefere',
            'causa',
            'avis',
          ],
          3,
        ),
        rubric.llm(
          'Mensagem 2: feedback sobre o comportamento, respeitoso e com pedido claro',
          'Avalie a mensagem para o colega: reconhece o que foi útil na revisão, descreve os comentários de forma observável, diz o efeito que tiveram, não usa rótulos nem ironia, e pede algo concreto para as próximas revisões ou pergunta a visão dele. Reprove acusações ("você foi grosso"), ordens ("para com isso") e mensagens que fingem que nada aconteceu.',
          ['obrigad', 'ajud', 'motivo', 'privado', 'explica', 'prefiro'],
          3,
        ),
      ],
      samples: {
        good: 'Mensagem 1 (para a Marina): Marina, a integração de frete não fica pronta na sexta; minha nova estimativa é terça. Causa: na terça a transportadora mudou a forma de autenticação da API deles, sem aviso, e o que estava pronto parou de funcionar. Já adaptei o acesso; falta refazer a consulta de preços e os testes. Vejo duas opções: A) entrego tudo na terça; B) entrego na sexta só o cálculo para as capitais, com valor fixo para as outras cidades, e completo na terça. Qual você prefere? Aviso amanhã, às 14h, se a estimativa mudar.\n\nMensagem 2 (para o Otávio, em privado): Otávio, obrigado pela revisão do meu PR. O ponto sobre o tratamento de erros ajudou e já ajustei. Queria falar de outra coisa: dois comentários, "isso não faz sentido nenhum" e "você testou isso pelo menos?", me deixaram na defensiva, e demorei para enxergar a parte técnica. Quando você aponta o trecho e explica o motivo, eu corrijo bem mais rápido. Pode escrever assim nas próximas? E se eu estiver errando algo básico, prefiro que me fale direto, em privado.',
        weak: 'Marina, vai atrasar um pouco, a culpa é da API que mudou. Otávio, você foi grosso nos comentários do meu PR, para com isso.',
      },
    },
  }),
);

export default course({
  slug: 'communication-for-devs',
  title: 'Comunicação e Trabalho em Equipe para Devs',
  description:
    'Código bom não basta se ninguém entende a sua mensagem. Aprenda a escrever com clareza, pedir ajuda, avisar atrasos, dar e receber feedback, revisar código sem ferir, resolver conflitos e negociar prazos, praticando em cenários de um time de software e em textos corrigidos por IA.',
  difficulty: 1,
  categories: ['people-skills'],
  audience:
    'Estudantes, pessoas em transição de carreira e devs em início de carreira que trabalham (ou vão trabalhar) em times remotos ou híbridos. Não exige saber programar: basta reconhecer termos como bug, deploy e pull request, que são explicados quando aparecem.',
  outcomes: [
    'Escrever mensagens que começam pelo ponto principal e são respondidas de primeira.',
    'Pedir ajuda com objetivo, erro completo e o que já foi tentado, sem travar por horas nem interromper à toa.',
    'Manter um time remoto informado: status, decisões registradas e atrasos avisados cedo.',
    'Dar feedback sobre o comportamento com situação, comportamento e impacto, e receber feedback sem se defender.',
    'Escrever e responder comentários de revisão de código de forma específica e respeitosa.',
    'Conduzir conflitos, negociar escopo e prazo com opções e explicar problemas técnicos para clientes não técnicos.',
  ],
  modules: [comunicacaoClara, feedback, conflitos, prazosEClientes],
});
