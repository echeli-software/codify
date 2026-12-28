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
} from '../../lib/blocks.mjs';

// ─── Módulo 1 — O mapa da área ─────────────────────────────────────────────

const mapaDaArea = module(
  'O mapa da área',
  'Antes de estudar qualquer coisa: quais áreas existem, o que se espera de quem está começando e como montar um plano de estudos que você consegue cumprir.',

  reading({
    title: 'As áreas de tecnologia',
    minutes: 6,
    teaches: ['career.areas'],
    content: [
      h2('"Trabalhar com TI" não diz quase nada'),
      p(
        'Imagine um aplicativo de delivery. Alguém fez a tela onde você escolhe o lanche. Outra pessoa fez o sistema que calcula o frete e cobra o cartão. Outra garante que nada cai na sexta à noite. Todas "trabalham com TI", mas os dias delas são bem diferentes.',
      ),
      p('Compare duas frases de quem está começando:'),
      quote('**Antes:** "Quero trabalhar com programação."'),
      quote(
        '**Depois:** "Quero começar por front-end: gosto de ver o resultado na tela e de pensar em como as pessoas usam o produto."',
      ),
      p(
        'A segunda frase já diz o que estudar, que projetos fazer e a quais vagas se candidatar. Para chegar nela, você precisa conhecer o mapa.',
      ),
      h2('O que cada área faz no dia a dia'),
      table(
        ['Área', 'No dia a dia'],
        [
          '**Front-end**',
          'Constrói o que a pessoa vê e toca: telas, botões, formulários.',
        ],
        [
          '**Back-end**',
          'Cuida das regras e dos dados por trás da tela: cadastro, pagamento, banco de dados.',
        ],
        ['**Full stack**', 'Atua nas duas pontas, front-end e back-end.'],
        ['**Mobile**', 'Faz aplicativos para celular.'],
        [
          '**Dados**',
          'Coleta, organiza e analisa dados para responder perguntas do negócio.',
        ],
        [
          '**QA / testes**',
          'Procura falhas antes do usuário e automatiza testes.',
        ],
        [
          '**DevOps / infra**',
          'Mantém o sistema no ar e automatiza a publicação de novas versões.',
        ],
        [
          '**Segurança**',
          'Encontra e corrige brechas antes que alguém as explore.',
        ],
      ),
      p(
        'Ao redor do código existem papéis vizinhos: **produto** decide qual problema resolver e em que ordem; **design** (UX/UI) define como a solução funciona e aparece para o usuário. Você vai trabalhar com essas pessoas todos os dias, seja qual for a sua área.',
      ),
      h2('Escolher não é casar'),
      p(
        'As fronteiras variam de empresa para empresa, e muita gente muda de área ao longo da carreira. Lógica, leitura de código e trabalho em equipe valem em todas. Escolha um ponto de partida pelo que você gosta de fazer e pelas vagas que existem ao seu alcance, e não pela promessa de que uma área "paga mais".',
      ),
      tip(
        'Em dúvida entre duas áreas? Faça um projeto pequeno de cada uma, de um fim de semana. Em qual deles você perdeu a noção do tempo?',
      ),
      quiz({
        kind: 'match',
        question: 'Ligue cada atividade à área que costuma cuidar dela.',
        pairs: [
          [
            'Ajustar o formulário de cadastro para funcionar bem no celular',
            'Front-end',
          ],
          ['Criar a regra que calcula o frete de um pedido', 'Back-end'],
          [
            'Escrever testes automáticos que simulam uma compra do início ao fim',
            'QA / testes',
          ],
          [
            'Automatizar a publicação de uma nova versão do sistema',
            'DevOps / infra',
          ],
        ],
        distractors: ['Design'],
        hint: 'Para cada atividade, imagine que ela saiu malfeita. Quem perceberia primeiro: o time que publica o sistema, as contas da loja ou quem usa a tela?',
        explanation:
          'Front-end cuida do que o usuário vê; back-end, das regras e dos dados; QA procura falhas antes do usuário; DevOps mantém o sistema no ar e automatiza a publicação.',
      }),
      quiz({
        question:
          'Bruna gosta de planilhas e de descobrir padrões em números, mas ouviu dizer que "front-end tem mais vaga". Qual é o melhor próximo passo para ela?',
        options: [
          'Estudar front-end, porque a quantidade de vagas é o único critério que importa',
          'Estudar todas as áreas ao mesmo tempo para não fechar nenhuma porta',
          'Fazer um projeto pequeno de dados e um de front-end, olhar as vagas ao seu alcance e então escolher um ponto de partida',
          'Esperar ter certeza absoluta antes de começar, já que a escolha é definitiva',
        ],
        correct: 2,
        hint: 'O que Bruna sabe de cada área por experiência própria? Pense em qual passo ensinaria mais a ela com o menor custo.',
        explanation:
          'Gosto e mercado entram juntos na conta, e um teste pequeno mostra mais do que opinião alheia. A escolha é um ponto de partida: não é definitiva, e estudar tudo ao mesmo tempo só atrasa.',
      }),
    ],
  }),

  reading({
    title: 'Estágio, júnior, pleno, sênior',
    minutes: 5,
    teaches: ['career.levels'],
    requires: ['career.areas'],
    content: [
      h2('O que muda de um nível para o outro'),
      p(
        'É comum pensar que nível é tempo de casa: dois anos, pleno; cinco anos, sênior. Tempo ajuda, mas o que muda de verdade é o **tamanho do problema** que a pessoa resolve e **quanta ajuda** ela precisa para isso.',
      ),
      p('Veja a mesma demanda chegando para pessoas diferentes:'),
      quote(
        '**Para um júnior:** "O botão Salvar precisa ficar desabilitado enquanto o formulário está sendo enviado. O código fica neste arquivo."',
      ),
      quote(
        '**Para um sênior:** "Os clientes estão abandonando o cadastro no meio. Descubra por quê e proponha o que fazer."',
      ),
      p(
        'A primeira tarefa é pequena e bem definida. A segunda é aberta: a pessoa precisa descobrir qual é o problema antes de resolvê-lo.',
      ),
      table(
        ['Nível', 'Escopo típico', 'Autonomia'],
        [
          'Estágio',
          'Tarefas de aprendizado',
          'Acompanhamento próximo; o foco é aprender',
        ],
        [
          'Júnior',
          'Tarefas pequenas e bem definidas',
          'Precisa de orientação e revisão frequentes',
        ],
        [
          'Pleno',
          'Funcionalidades inteiras',
          'Resolve a maior parte sozinho e sabe quando pedir ajuda',
        ],
        [
          'Sênior',
          'Problemas abertos, que envolvem vários times',
          'Define o caminho e ajuda os outros a crescer',
        ],
      ),
      info(
        'Os nomes e as fronteiras variam de empresa para empresa. Use a tabela como referência, não como regra.',
      ),
      h2('O que se espera de um júnior'),
      ul(
        '**Aprender rápido**: o que você não sabia na segunda, já tentou na quarta.',
        '**Perguntar bem**: mostrar o que já tentou antes de pedir a resposta.',
        '**Entregar tarefas pequenas com qualidade**: testadas, revisadas por você, no padrão do time.',
      ),
      h2('O que não se espera'),
      p(
        'Ninguém espera que um júnior saiba tudo, desenhe o sistema inteiro, nunca erre ou resolva tudo sozinho. Ler um anúncio de vaga júnior e pensar "preciso dominar tudo isso antes" é um engano comum: a empresa está contratando alguém para aprender ali dentro.',
      ),
      quiz({
        question:
          'Qual é a principal diferença entre uma pessoa júnior e uma sênior?',
        options: [
          'O tamanho e a abertura dos problemas que resolve e a autonomia com que trabalha',
          'A quantidade de linguagens de programação que conhece',
          'O tempo de empresa, contado em anos',
          'A velocidade com que digita código',
        ],
        correct: 0,
        hint: 'Imagine duas pessoas contratadas no mesmo dia, há dez anos, que usam as mesmas ferramentas. O que ainda poderia colocá-las em níveis diferentes?',
        explanation:
          'Nível é escopo e autonomia. Tempo e tecnologias ajudam a chegar lá, mas alguém com muitos anos fazendo só tarefas pequenas e guiadas continua trabalhando como júnior.',
      }),
      quiz({
        kind: 'multiple',
        question:
          'Na sua primeira semana como júnior, quais atitudes estão dentro do que o time espera?',
        options: [
          'Entregar uma correção pequena, testada antes de pedir revisão',
          'Propor reescrever o sistema inteiro em outra tecnologia',
          'Fazer uma pergunta contando o que você já tentou',
          'Esconder que não entendeu uma parte do código para não parecer fraco',
        ],
        correct: [0, 2],
        hint: 'Para cada atitude, pergunte: ela tem o tamanho certo para quem acabou de chegar e deixa o time ver em que ponto você está?',
        explanation:
          'De um júnior se espera entrega pequena com qualidade e boas perguntas. Reescrever o sistema é uma decisão de escopo muito maior, e esconder dúvidas só atrasa o aprendizado que o time quer ver.',
      }),
    ],
  }),

  reading({
    title: 'Monte seu plano de estudos',
    minutes: 6,
    teaches: ['career.study-plan'],
    requires: ['career.levels'],
    content: [
      h2('Dois planos para a mesma semana'),
      quote('**Antes:** "Esta semana vou estudar JavaScript."'),
      quote(
        '**Depois:** "Até domingo: terminar o módulo de arrays e publicar uma lista de tarefas que adiciona, marca e remove itens."',
      ),
      p(
        'No domingo, o primeiro plano não diz se você cumpriu. O segundo diz: ou a lista está publicada, ou não está. Uma **meta verificável** é aquela que qualquer pessoa conseguiria conferir.',
      ),
      h2('Use as vagas como bússola'),
      p(
        'Para decidir o que estudar, abra dez vagas de estágio ou júnior da área que você escolheu e anote o que cada uma pede. O que aparece em sete ou mais é o seu núcleo. O que aparece em uma ou duas é "diferencial": fica para depois.',
      ),
      p(
        'Assim, quem decide o seu plano é o mercado ao seu alcance, e não a lista de "tecnologias do momento".',
      ),
      h2('Fundamentos antes de frameworks'),
      p(
        'Um framework é uma ferramenta construída em cima de uma linguagem. Quem pula a base decora receitas e trava no primeiro erro diferente. Para a web, por exemplo, a ordem costuma ser lógica de programação, HTML, CSS e JavaScript, e só depois um framework. Além disso, ferramentas saem de moda; a base continua valendo.',
      ),
      h2('Saia do inferno dos tutoriais'),
      p(
        'O "inferno dos tutoriais" é quando você assiste a um curso atrás do outro, entende tudo enquanto assiste e não consegue começar nada sozinho diante de um arquivo em branco. Acompanhar alguém programando dá sensação de progresso, mas quem tomou as decisões foi a outra pessoa.',
      ),
      p(
        'A saída: a cada tutorial concluído, feche o vídeo e faça um **projeto seu**, sem roteiro. Pode ser parecido, mas com uma mudança que obrigue você a decidir: outro tema, uma função a mais.',
      ),
      h2('Uma rotina que você aguenta'),
      p(
        'Uma hora por dia, cinco dias por semana, durante meses, rende mais do que dez horas num sábado seguidas de três semanas sem abrir o computador. Monte o plano para a sua vida real, com trabalho, família e cansaço, e não para a semana ideal.',
      ),
      warn(
        'Desconfie de qualquer promessa de prazo para a primeira vaga. O tempo depende das suas horas disponíveis, do ponto de partida e do mercado. O que está na sua mão é a constância.',
      ),
      quiz({
        question: 'Qual destas é uma meta semanal verificável?',
        options: [
          'Melhorar minha lógica de programação',
          'Estudar bastante CSS',
          'Assistir a aulas sempre que sobrar um tempo',
          'Publicar uma página de perfil com HTML e CSS e resolver cinco exercícios de laços',
        ],
        correct: 3,
        hint: 'Imagine que é domingo à noite. Para qual meta você conseguiria responder cumpri ou não cumpri, sem margem para discussão?',
        explanation:
          'Só a última permite conferir no fim da semana se foi cumprida: a página está no ar e os cinco exercícios estão resolvidos, ou não. "Melhorar" e "estudar bastante" não têm linha de chegada.',
      }),
      quiz({
        question:
          'Leandro concluiu quatro cursos de JavaScript em vídeo, mas trava quando tenta criar algo do zero. O que mais deve ajudar?',
        options: [
          'Fazer um quinto curso, mais avançado',
          'Construir um projeto pequeno sem roteiro, pesquisando só quando travar',
          'Trocar de linguagem, porque JavaScript não é para ele',
          'Começar a estudar um framework para ganhar produtividade',
        ],
        correct: 1,
        hint: 'Compare o que Leandro praticou nos quatro cursos com o momento em que ele trava. Que habilidade ele ainda não treinou?',
        explanation:
          'O problema não é falta de conteúdo: é falta de prática tomando decisões sozinho. Outro curso ou outra ferramenta repetem o ciclo; um projeto próprio, mesmo pequeno, quebra o ciclo.',
      }),
    ],
  }),

  quizLesson({
    title: 'Revisão: o mapa',
    minutes: 5,
    practices: ['career.areas', 'career.levels', 'career.study-plan'],
    content: [
      p(
        'Cinco situações sobre áreas, níveis e plano de estudos. Em cada uma, pense no que você faria antes de olhar as opções.',
      ),
      quiz({
        kind: 'match',
        question: 'Ligue cada atividade à área ou ao papel correspondente.',
        pairs: [
          [
            'Analisar as vendas do ano para descobrir quais produtos encalham',
            'Dados',
          ],
          ['Publicar o aplicativo nas lojas de Android e iOS', 'Mobile'],
          [
            'Investigar se é possível acessar a conta de outro usuário trocando um número no endereço',
            'Segurança',
          ],
          [
            'Decidir qual funcionalidade o time vai construir primeiro',
            'Produto',
          ],
        ],
        distractors: ['Front-end'],
        hint: 'Para cada atividade, pergunte o que a pessoa entrega no final: uma decisão, uma lista de riscos, um aplicativo ou um relatório. Que área vive disso?',
        explanation:
          'Dados responde perguntas do negócio com números; mobile faz aplicativos de celular; segurança procura brechas; produto decide qual problema resolver e em que ordem.',
      }),
      quiz({
        question:
          'Uma vaga júnior lista oito tecnologias. Você conhece bem quatro, viu duas por cima e nunca usou as outras duas. O que essa lista significa para o seu plano?',
        options: [
          'Que você só deve voltar a pensar nessa área quando dominar as oito',
          'Que vagas não servem de referência, porque sempre pedem demais',
          'Que você precisa estudar as duas desconhecidas a fundo antes de qualquer outra coisa',
          'Que o seu núcleo está encaminhado; compare com outras vagas para ver quais das que faltam se repetem',
        ],
        correct: 3,
        hint: 'Quanto uma única vaga consegue dizer? Pense na diferença entre o que é essencial em uma área e o que uma empresa gostaria de ter.',
        explanation:
          'Uma vaga sozinha mistura o essencial com o desejável. O que se repete em várias vagas é o núcleo; o que aparece em uma só pode esperar. E de um júnior se espera capacidade de aprender, não domínio de tudo.',
      }),
      quiz({
        question:
          'Camila tem uma hora livre por dia nos dias úteis. Qual plano tem mais chance de durar três meses?',
        options: [
          'Dez horas seguidas todo sábado, para compensar a semana',
          'Uma hora por dia de segunda a sexta, com uma meta pequena para conferir no domingo',
          'Estudar só quando estiver motivada, para render mais',
          'Dormir menos durante a semana para estudar três horas por noite',
        ],
        correct: 1,
        hint: 'Compare cada plano com o tempo que Camila tem de verdade e com uma semana cansativa. Qual ainda estaria de pé na décima semana?',
        explanation:
          'O plano que cabe na vida real é o que sobrevive. Blocos curtos e frequentes mantêm o conteúdo fresco, e a meta de domingo mostra se a semana funcionou. Depender de motivação ou de sono cortado costuma acabar em semanas paradas.',
      }),
      quiz({
        kind: 'order',
        question:
          'Coloque em ordem um caminho de estudos coerente para quem quer começar em front-end.',
        options: [
          'HTML e CSS',
          'JavaScript que altera a página',
          'Um framework de front-end',
          'Um app completo feito com esse framework',
        ],
        hint: 'Para cada etapa, pergunte em quais das outras ela se apoia. Por exemplo: dá para alterar uma página por código sem saber como uma página é montada?',
        explanation:
          'Cada etapa se apoia na anterior: o framework é construído sobre JavaScript, que manipula o HTML e o CSS, e o app coloca tudo em uso. A lógica de programação acompanha o caminho inteiro, então pode começar antes do HTML ou junto com ele. Inverter a ordem leva a decorar receitas sem entender.',
      }),
      quiz({
        question:
          'Em uma equipe, quem recebe a demanda "os relatórios estão lentos; descubra a causa e proponha uma solução" está sendo tratado como que nível?',
        options: [
          'Estágio, porque é uma tarefa de investigação',
          'Júnior, porque envolve só uma parte do sistema',
          'Pleno ou sênior, porque o problema é aberto e exige definir o caminho',
          'Qualquer nível, porque o nível depende só do tempo de empresa',
        ],
        correct: 2,
        hint: 'O que a demanda já define e o que ela deixa para a pessoa descobrir? O nível vem daí.',
        explanation:
          'Ninguém disse onde está o problema nem qual é a solução: a pessoa precisa investigar, decidir e propor. Esse grau de abertura e autonomia é o que caracteriza os níveis mais altos.',
      }),
    ],
  }),
);

// ─── Módulo 2 — Sua vitrine ────────────────────────────────────────────────

const suaVitrine = module(
  'Sua vitrine',
  'Como mostrar o que você sabe para quem nunca viu você trabalhar: portfólio, README, currículo, perfil online e networking.',

  reading({
    title: 'Portfólio: poucos projetos, bem feitos',
    minutes: 5,
    teaches: ['career.portfolio'],
    requires: ['career.study-plan'],
    content: [
      h2('Dois portfólios'),
      quote(
        '**Antes:** doze repositórios chamados "aula-03", "teste2" e "clone-de-streaming", iguais aos dos tutoriais, sem descrição, metade sem funcionar.',
      ),
      quote(
        '**Depois:** três projetos. Um deles é uma agenda de horários feita para o salão da tia, que está no ar e é usada toda semana.',
      ),
      p(
        'Quem avalia um portfólio de iniciante quer responder a uma pergunta: **essa pessoa consegue levar algo do começo ao fim?** O segundo portfólio responde que sim. O primeiro mostra apenas que você assistiu a aulas.',
      ),
      h2('Resolva um problema de verdade'),
      p(
        'Não precisa ser um problema grande. Pode ser a escala do futebol de quinta, o controle de fiado da padaria do bairro, a lista de estudos de um amigo que vai prestar concurso. Um problema real traz o que nenhum tutorial traz: um usuário que reclama, pede mudança e usa de um jeito que você não previu.',
      ),
      h2('Terminado e no ar vale mais'),
      p(
        'Uma rede social "completa" que nunca saiu do seu computador perde para uma calculadora de churrasco publicada, com link para abrir. Projeto pela metade obriga o avaliador a imaginar o resto, e ele não tem tempo para isso. Corte o escopo até caber, termine e publique.',
      ),
      h2('Mostre as decisões'),
      p(
        'Clones idênticos de tutorial existem aos milhares, e quem avalia reconhece o código. Se você partiu de um tutorial, mude algo relevante e conte o que mudou. O que diferencia o seu projeto são as suas escolhas: por que guardou os dados daquele jeito, o que deixou de fora, o que faria diferente hoje.',
      ),
      h2('Código público e arrumado'),
      ul(
        'Repositório público, com um nome que diz o que o projeto é.',
        'Pastas e arquivos organizados, sem sobras de teste.',
        'Nenhuma senha ou chave de acesso no código.',
        'Dois ou três projetos fixados no topo do seu perfil.',
      ),
      tip(
        'Na dúvida sobre incluir um projeto, pergunte: "eu conseguiria explicar cada parte dele em uma entrevista?" Se a resposta for não, ele ainda não está pronto para a vitrine.',
      ),
      quiz({
        question:
          'Qual destes projetos fortalece mais um portfólio de iniciante?',
        options: [
          'Um clone de um site famoso, igual ao do tutorial, linha por linha',
          'Um controle de estoque simples usado pela loja de um conhecido, publicado e com as decisões explicadas',
          'Um sistema ambicioso com dez funcionalidades planejadas e duas funcionando',
          'Quinze exercícios de aula em repositórios separados',
        ],
        correct: 1,
        hint: 'Quem avalia quer saber se você termina as coisas e quais escolhas foram suas. Faça essas duas perguntas a cada projeto.',
        explanation:
          'Ele prova o que o avaliador procura: você terminou, publicou e tomou decisões para um usuário real. O clone mostra só que você seguiu passos; o ambicioso está pela metade; exercícios de aula não são projetos.',
      }),
      quiz({
        question:
          'Faltam duas semanas para você começar a se candidatar, e seu projeto principal tem seis funcionalidades planejadas, com duas prontas. O que fazer?',
        options: [
          'Adiar as candidaturas até as seis ficarem prontas',
          'Publicar como está, com os botões das funções que faltam à mostra',
          'Começar um projeto novo, mais simples, do zero',
          'Reduzir o escopo: polir as duas prontas, talvez concluir mais uma, publicar e listar o restante como próximos passos',
        ],
        correct: 3,
        hint: 'Imagine um recrutador clicando pelo projeto daqui a duas semanas. O que ele encontraria em cada caso, e que impressão ficaria?',
        explanation:
          'Um projeto pequeno e acabado vale mais do que um grande e quebrado. Cortar o escopo deixa o que existe funcionando de verdade, e os "próximos passos" mostram que você sabe para onde o projeto vai.',
      }),
    ],
  }),

  reading({
    title: 'README: a porta de entrada do projeto',
    minutes: 5,
    teaches: ['career.readme'],
    requires: ['career.portfolio'],
    content: [
      h2('O primeiro arquivo que alguém lê'),
      p(
        'O README é o texto que aparece na página inicial do repositório. Para quem está avaliando candidatos, ele costuma ser a única parte do projeto que será lida, e em poucos segundos. Se esses segundos não explicam o que o projeto faz, o código nem chega a ser aberto.',
      ),
      quote(
        '**Antes:** "projeto-final. Feito com React. Para rodar: npm start."',
      ),
      quote(
        '**Depois:** "**Agenda do Salão** é um site para clientes marcarem horário sem precisar ligar. Mostra os horários livres da semana, confirma a reserva e avisa a dona do salão. Acesse a versão publicada pelo link abaixo."',
      ),
      p(
        'O primeiro só serve para quem já conhece o projeto, ou seja, você. O segundo funciona para um recrutador que não programa e para uma pessoa desenvolvedora que quer saber se vale a pena olhar o código.',
      ),
      h2('O que não pode faltar'),
      ol(
        '**O que é**, em uma ou duas frases, sem jargão.',
        '**Para quem é** e que problema resolve.',
        '**Uma imagem ou um link de demonstração**: ver o projeto funcionando convence mais do que qualquer descrição.',
        '**Principais funcionalidades**, em lista curta.',
        '**Tecnologias** usadas.',
        '**Como acessar ou rodar**: o link publicado ou os comandos, passo a passo.',
        '**Decisões e próximos passos**: o que você escolheu, por quê, e o que ainda falta.',
      ),
      h2('A ordem importa'),
      p(
        'Coloque no topo o que serve para todo mundo: o que é, para quem e a demonstração. Detalhes de instalação e decisões técnicas vêm depois, para quem decidiu continuar lendo.',
      ),
      p(
        'Seja específico. "Sistema de gerenciamento completo e moderno" não informa nada. "Registra gastos por categoria e mostra o total do mês" informa.',
      ),
      tip(
        'Teste o seu README com alguém que não programa. Dê trinta segundos e pergunte: "o que esse projeto faz?" Se a pessoa não souber responder, reescreva o começo.',
      ),
      quiz({
        question:
          'Qual abertura de README funciona melhor para quem tem trinta segundos?',
        options: [
          '"Projeto desenvolvido durante meus estudos de programação."',
          '"Para instalar, clone o repositório e rode os comandos abaixo."',
          '"Quadro de Estudos: organize suas matérias em cartões e veja quantas horas estudou na semana. Demonstração no link abaixo."',
          '"Aplicação moderna, robusta e escalável feita com as melhores tecnologias."',
        ],
        correct: 2,
        hint: 'Depois de ler só essa abertura, a pessoa conseguiria explicar o projeto a alguém? A mesma frase serviria para qualquer outro projeto?',
        explanation:
          'Ela diz o que o projeto é, o que a pessoa consegue fazer com ele e onde ver funcionando. As outras falam da origem do projeto, pulam direto para a instalação ou usam adjetivos que servem para qualquer projeto.',
      }),
      quiz({
        kind: 'multiple',
        question:
          'O que deve aparecer logo no começo de um README de portfólio?',
        options: [
          'O que o projeto faz, em uma ou duas frases',
          'Para quem ele foi feito',
          'A lista completa de todos os arquivos do repositório',
          'Uma imagem ou um link para ver funcionando',
        ],
        correct: [0, 1, 3],
        hint: 'Imagine um visitante que nunca ouviu falar do projeto. Para cada item, pergunte se ele responde a uma das primeiras dúvidas dessa pessoa.',
        explanation:
          'O topo responde às perguntas de qualquer leitor: o que é, para quem e como ver. A estrutura de arquivos interessa a poucos e já aparece no próprio repositório.',
      }),
    ],
  }),

  aiPrompt({
    title: 'Escreva a abertura do seu README',
    minutes: 8,
    practices: ['career.readme'],
    content: [
      h2('O projeto'),
      p(
        'Você terminou um projeto e vai colocá-lo no portfólio. Estas são as suas anotações sobre ele:',
      ),
      ul(
        '**Nome:** Controle de Gastos.',
        '**O que faz:** aplicativo web para registrar gastos por categoria (mercado, transporte, lazer...) e ver o total do mês.',
        '**Feito com:** HTML, CSS e JavaScript.',
        '**Dados:** ficam salvos no próprio navegador; não precisa criar conta.',
        '**Situação:** publicado na internet; basta abrir o link.',
      ),
      p(
        'Escreva a **seção de abertura** do README: o que o projeto é, para quem serve, as principais funcionalidades, as tecnologias e como acessar ou rodar.',
      ),
      tip(
        'Escreva para alguém que nunca viu o projeto e vai ler por trinta segundos. Não é preciso inventar um link de verdade: escreva "link do projeto" onde ele entraria.',
      ),
    ],
    aiPrompt: {
      promptText:
        'Escreva a seção de abertura do README do projeto "Controle de Gastos": o que é, para quem serve, principais funcionalidades, tecnologias usadas e como acessar ou rodar. Use entre 50 e 250 palavras.',
      graderNotes:
        'O projeto é um aplicativo web para registrar gastos por categoria e ver o total do mês, feito com HTML, CSS e JavaScript, com dados salvos no navegador e publicado online. Uma boa resposta abre dizendo o que o projeto faz em linguagem simples, diz para quem ele serve, lista 2 a 4 funcionalidades concretas, cita as tecnologias e explica como acessar (link) ou rodar (abrir o arquivo no navegador). Deve ser específica, sem adjetivos vazios como "moderno" ou "completo", e ter entre 50 e 250 palavras. O link pode ser um marcador como "link do projeto".',
      passThreshold: 60,
      rubric: [
        rubric.minWords('Tem conteúdo suficiente (50 palavras ou mais)', 50),
        rubric.maxWords(
          'É uma abertura, não o manual inteiro (até 250 palavras)',
          250,
        ),
        rubric.any('Cita as tecnologias usadas', ['html', 'css', 'javascript']),
        rubric.any('Explica como acessar ou rodar', [
          'acess',
          'rodar',
          'abrir',
          'abra',
          'link',
          'http',
          'clone',
          'clonar',
          'index.html',
          'instal',
        ]),
        rubric.any('Diz para quem o projeto serve', [
          'para quem',
          'quem quer',
          'quem precisa',
          'pessoas',
          'usuário',
          'usuario',
          'ideal para',
          'feito para',
          'voltado',
          'você',
          'voce',
        ]),
        rubric.llm(
          'Clareza e especificidade',
          'A abertura deixa claro, para alguém que nunca viu o projeto, o que ele faz e quais são as funcionalidades concretas (registrar gastos, separar por categoria, ver o total do mês, dados salvos no navegador)? Penalize adjetivos vazios ("moderno", "completo", "robusto") e textos que só citam o nome e as tecnologias.',
          ['categoria', 'total', 'registr', 'naveg', 'salv', 'public'],
          2,
        ),
      ],
      samples: {
        good: 'Controle de Gastos\n\nO Controle de Gastos é um aplicativo web simples para quem quer saber para onde o dinheiro está indo sem precisar de planilha. Você registra cada gasto, escolhe uma categoria e acompanha o total do mês.\n\nFuncionalidades:\n- Registrar um gasto com descrição, valor e categoria (mercado, transporte, lazer)\n- Ver o total do mês e o total por categoria\n- Os dados ficam salvos no próprio navegador: não precisa criar conta\n\nTecnologias: HTML, CSS e JavaScript, sem bibliotecas externas.\n\nComo acessar: o projeto está publicado, basta abrir o link do projeto no navegador. Para rodar na sua máquina, baixe os arquivos e abra o index.html.',
        weak: 'Controle de Gastos. Projeto feito em HTML, CSS e JavaScript durante meus estudos. É um sistema moderno e completo.',
      },
    },
  }),

  reading({
    title: 'Currículo de quem está começando',
    minutes: 6,
    teaches: ['career.resume'],
    requires: ['career.portfolio'],
    content: [
      h2('Uma linha, duas versões'),
      quote('**Antes:** "Responsável pelo estoque de uma farmácia."'),
      quote(
        '**Depois:** "Reorganizei o controle de estoque de uma farmácia com 3 mil itens, reduzindo as faltas de produto no balcão."',
      ),
      p(
        'A primeira linha descreve um cargo. A segunda mostra uma pessoa que enxerga um problema, age e consegue um resultado. A fórmula é **verbo de ação + o que você fez + resultado**, de preferência com um número. Se não tiver o número exato, use uma estimativa honesta ("cerca de").',
      ),
      h2('Sem experiência em TI? Você tem projetos'),
      p(
        'Crie uma seção **Projetos** e trate cada um como experiência: nome, link, o que faz, tecnologias e o que você decidiu. Para quem está começando, ela costuma vir antes da experiência profissional.',
      ),
      h2('Sua experiência anterior conta'),
      p(
        'Quem vem de outra área tem o que muito iniciante não tem: já lidou com cliente, prazo, chefe e imprevisto. O trabalho é traduzir isso em **habilidades transferíveis**. Atendimento mostra comunicação e calma sob pressão; logística mostra organização de processo; sala de aula mostra capacidade de explicar. Não esconda esse histórico: reescreva os itens destacando o que serve para um time de tecnologia.',
      ),
      h2('O formato'),
      ul(
        '**Uma página.** Quem faz a triagem lê muitos currículos por dia; o segundo papel quase nunca é lido.',
        '**Resumo objetivo no topo**, em duas ou três linhas: quem você é, o que sabe fazer e o que busca.',
        '**Contato e links**: e-mail, cidade, LinkedIn e GitHub. Foto, documentos, estado civil e endereço completo são desnecessários.',
        '**PDF**, com um nome de arquivo que identifica você, como `nome-sobrenome-curriculo.pdf`.',
      ),
      h2('Adapte às palavras da vaga'),
      p(
        'Se a vaga pede "JavaScript" e "testes automatizados" e você tem essas habilidades, use exatamente essas palavras. A triagem, feita por pessoas ou por sistemas, procura os termos do anúncio.',
      ),
      warn(
        'Adaptar é escolher o que destacar, nunca inventar. Tudo o que está no currículo pode virar pergunta na entrevista.',
      ),
      quiz({
        question:
          'Qual item descreve melhor a experiência de alguém que trabalhou em um restaurante e está migrando para tecnologia?',
        options: [
          '"Garçom em restaurante por 3 anos."',
          '"Responsável por diversas atividades no restaurante."',
          '"Profissional dedicado, proativo e apaixonado por desafios."',
          '"Criei um formulário online de reservas que substituiu o caderno e acabou com as marcações duplicadas no fim de semana."',
        ],
        correct: 3,
        hint: 'Procure evidências em cada item. Qualquer outra pessoa no mesmo cargo poderia copiar a frase sem mudar uma palavra?',
        explanation:
          'Tem verbo de ação, o que foi feito e o resultado, e ainda mostra alguém que resolve problema com ferramenta. As outras citam só o cargo, são vagas ou listam adjetivos que qualquer pessoa pode escrever.',
      }),
      quiz({
        question:
          'Seu currículo tem duas páginas: experiências antigas detalhadas, três projetos e uma lista de vinte cursos. A vaga é de front-end júnior. O que cortar primeiro?',
        options: [
          'O detalhamento das experiências sem relação com a vaga e os cursos que não acrescentam, mantendo os projetos',
          'Os projetos, porque não são experiência profissional',
          'O resumo do topo, porque ocupa espaço',
          'Nada: diminuir a letra até caber em uma página',
        ],
        correct: 0,
        hint: 'Leia cada parte como quem contrata para esta vaga. Quais linhas ajudam a provar que você dá conta do trabalho, e quais não fariam falta?',
        explanation:
          'Para um iniciante, os projetos são a prova mais forte e ficam. Experiências antigas resumem-se a uma ou duas linhas com o que é transferível, e uma lista longa de cursos pesa menos do que um projeto pronto. Letra miúda só torna a leitura mais difícil.',
      }),
    ],
  }),

  aiPrompt({
    title: 'Transforme uma tarefa em resultado',
    minutes: 7,
    practices: ['career.resume'],
    content: [
      h2('A linha fraca'),
      p(
        'Marina está migrando para tecnologia. No currículo dela, dois anos de trabalho viraram uma linha:',
      ),
      quote('"Trabalhei no atendimento de uma loja."'),
      p('Conversando com ela, você descobre os fatos:'),
      ul(
        'Ficou **2 anos** na loja.',
        'Atendia cerca de **40 clientes por dia**.',
        'Criou uma **planilha** que reduziu o tempo para localizar pedidos.',
        '**Treinou 2 funcionários** novos.',
      ),
      p(
        'Reescreva essa linha como **2 ou 3 itens de currículo** para alguém que busca a primeira vaga em tecnologia.',
      ),
      tip(
        'Use só os fatos acima. Um item de currículo é curto: uma linha, no máximo duas.',
      ),
    ],
    aiPrompt: {
      promptText:
        'Reescreva "Trabalhei no atendimento de uma loja" como 2 ou 3 itens de currículo para quem está migrando para tecnologia, usando os fatos do briefing. Máximo de 70 palavras.',
      graderNotes:
        'Fatos disponíveis: 2 anos na loja, cerca de 40 clientes atendidos por dia, criou uma planilha que reduziu o tempo para localizar pedidos, treinou 2 funcionários novos. Uma boa resposta tem 2 ou 3 itens curtos, cada um começando com um verbo de ação no passado (atendi, criei, treinei), traz pelo menos um número e um resultado, e destaca o que é relevante para um time de tecnologia: organização de processo, criação de uma ferramenta (a planilha) e capacidade de ensinar. Não deve inventar fatos nem números que não estão no briefing, nem passar de 70 palavras.',
      passThreshold: 60,
      rubric: [
        rubric.minWords(
          'Desenvolve pelo menos dois itens (15 palavras ou mais)',
          15,
        ),
        rubric.maxWords('É conciso (até 70 palavras)', 70),
        rubric.any('Usa verbos de ação', [
          'atendi',
          'criei',
          'treinei',
          'organizei',
          'desenvolvi',
          'reduzi',
          'implementei',
          'capacitei',
          'orientei',
          'elaborei',
          'montei',
          'ensinei',
        ]),
        rubric.any('Traz um número do briefing', [
          '40',
          '2 novos',
          'dois novos',
          '2 funcion',
          'dois funcion',
          '2 colegas',
          'dois colegas',
          '2 pessoas',
          'duas pessoas',
          'duas novas',
          '2 novas',
        ]),
        rubric.any('Mostra um resultado', [
          'reduz',
          'diminu',
          'agiliz',
          'aceler',
          'menos tempo',
          'mais rápid',
          'mais rapid',
          'encurt',
          'cort',
        ]),
        rubric.llm(
          'Relevância para uma vaga de tecnologia',
          'Os itens destacam o que é transferível para um time de tecnologia (melhoria de processo com uma ferramenta, organização, treinamento de colegas) em vez de só descrever o cargo? Penalize fatos ou números inventados que não estão no briefing e adjetivos genéricos ("proativa", "dedicada").',
          ['planilha', 'trein', 'pedido', 'tempo', 'process', 'organiz'],
          2,
        ),
      ],
      samples: {
        good: '- Atendi cerca de 40 clientes por dia durante 2 anos, resolvendo dúvidas e problemas com pedidos.\n- Criei uma planilha de controle que reduziu o tempo para localizar pedidos no balcão.\n- Treinei 2 novos funcionários nos processos de atendimento da loja.',
        weak: 'Trabalhei no atendimento de uma loja por 2 anos, sempre com muita dedicação, proatividade e vontade de aprender coisas novas.',
      },
    },
  }),

  reading({
    title: 'Perfil online e networking',
    minutes: 6,
    teaches: ['career.online-profile', 'career.networking'],
    requires: ['career.resume'],
    content: [
      h2('Seu perfil trabalha enquanto você dorme'),
      p(
        'Recrutadores buscam candidatos por palavras-chave, e a primeira coisa que aparece na busca é o **título** do seu perfil no LinkedIn.',
      ),
      quote('**Antes:** "Estudante | Em busca de uma oportunidade"'),
      quote(
        '**Depois:** "Desenvolvedora front-end júnior | HTML, CSS e JavaScript | Em busca da primeira vaga"',
      ),
      p(
        'O segundo título diz o que você faz e o que procura, com as palavras que alguém digitaria na busca. Complete com:',
      ),
      ul(
        '**Sobre**: três ou quatro frases em primeira pessoa. De onde você vem, o que constrói hoje, o que busca.',
        '**Projetos**: os mesmos do currículo, com link.',
        '**GitHub**: foto, uma bio curta e os melhores repositórios fixados no topo.',
      ),
      h2('Networking é participar'),
      p(
        'Muitas vagas são preenchidas por indicação, e ninguém indica quem não conhece. Networking é fazer parte de uma comunidade até que as pessoas saibam quem você é e o que você faz. Isso é bem diferente de pedir favor a desconhecidos.',
      ),
      p(
        'Onde: comunidades online da sua tecnologia, eventos e meetups da sua cidade, grupos de estudo. Como: **contribua antes de pedir**. Responda à dúvida de alguém que está um passo atrás de você, compartilhe o que aprendeu no seu projeto, ajude na organização de um encontro.',
      ),
      h2('Como abordar alguém'),
      quote(
        '**Antes:** "Oi, tudo bem? Vi que você trabalha com tecnologia. Tem alguma vaga aí? Segue meu currículo."',
      ),
      quote(
        '**Depois:** "Oi, Renata! Vi sua palestra sobre acessibilidade no meetup de quinta e apliquei a dica de contraste no meu projeto. Posso te fazer uma pergunta rápida sobre como você começou em front-end?"',
      ),
      p(
        'A segunda mensagem é **curta**, **específica** (mostra por que você escolheu aquela pessoa) e pede algo pequeno, que se responde em dois minutos. Ela não pede emprego. Quando existe uma relação, a indicação vem como consequência.',
      ),
      info(
        'Nem todo mundo responde, e isso não é pessoal: as pessoas estão ocupadas. Agradeça quando responderem e conte depois o que você fez com a dica.',
      ),
      quiz({
        question:
          'Qual título de perfil ajuda mais um recrutador a encontrar e entender você?',
        options: [
          '"Apaixonado por tecnologia e inovação"',
          '"Estudante"',
          '"Analista de dados júnior | SQL, Python e planilhas | Aberto a oportunidades"',
          '"Em transição de carreira | Buscando recolocação"',
        ],
        correct: 2,
        hint: 'Recrutadores acham perfis digitando palavras em uma busca. Que palavras eles usariam, e o que cada título contaria sobre você?',
        explanation:
          'Ele traz a área, o nível e as ferramentas, que são as palavras usadas na busca, e ainda diz o que você procura. Os outros não informam o que você sabe fazer.',
      }),
      quiz({
        question:
          'Você quer se aproximar de uma pessoa desenvolvedora que admira e que não conhece você. Qual primeira mensagem tem mais chance de resposta?',
        options: [
          'Seu currículo em anexo e um pedido de indicação para a empresa dela',
          'Uma mensagem curta citando um conteúdo dela que ajudou você e uma pergunta específica',
          '"Oi, tudo bem?", para esperar a resposta antes de dizer o que quer',
          'Um texto longo contando toda a sua trajetória e pedindo mentoria semanal',
        ],
        correct: 1,
        hint: 'Coloque-se no lugar da pessoa: quanto trabalho dá responder, e como ela saberia que a mensagem foi escrita para ela?',
        explanation:
          'Ser específico mostra que a mensagem não foi copiada para cem pessoas, e uma pergunta pequena é fácil de responder. Pedir indicação ou mentoria a quem não conhece você exige uma confiança que ainda não existe, e um "oi" sozinho obriga a pessoa a adivinhar.',
      }),
    ],
  }),

  quizLesson({
    title: 'Revisão: vitrine',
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
        'Seis comparações. Em cada uma, coloque-se no lugar de quem avalia: o que essa pessoa precisa descobrir em poucos segundos?',
      ),
      quiz({
        question:
          'Dois candidatos têm o mesmo tempo de estudo. Ana tem 14 repositórios de exercícios de curso. Davi tem 2 projetos publicados, cada um com README e link. Quem mostra melhor que consegue entregar?',
        options: [
          'Davi, porque projetos terminados e acessíveis provam que ele leva algo do começo ao fim',
          'Ana, porque quantidade mostra dedicação',
          'Ana, porque exercícios de curso seguem boas práticas',
          'Os dois igualmente, porque o que conta é o tempo de estudo',
        ],
        correct: 0,
        hint: 'A pergunta é sobre entregar, não sobre estudar. O que cada conjunto de repositórios prova a esse respeito?',
        explanation:
          'Quem avalia quer evidência de entrega. Dois projetos prontos, explicados e no ar respondem a isso; uma lista longa de exercícios guiados mostra apenas que as aulas foram assistidas.',
      }),
      quiz({
        question:
          'O README de um projeto começa com "Instalação: clone o repositório, instale as dependências e rode o servidor". O que falta antes disso?',
        options: [
          'A licença do projeto',
          'A lista de todos os arquivos',
          'A história de como você aprendeu a programar',
          'O que o projeto é, para quem serve e onde ver funcionando',
        ],
        correct: 3,
        hint: 'Imagine alguém que abre o repositório por acaso. O que essa pessoa precisaria descobrir antes de decidir se vale a pena instalar?',
        explanation:
          'Ninguém instala algo sem saber o que é. O topo do README responde primeiro "o que é isto e por que me interessa"; a instalação é para quem já decidiu continuar.',
      }),
      quiz({
        question: 'Qual item de currículo está mais forte?',
        options: [
          '"Auxiliar administrativo em escritório de contabilidade."',
          '"Automatizei com fórmulas o relatório mensal do escritório, que passou de um dia de trabalho para cerca de uma hora."',
          '"Excelente comunicação, proatividade e trabalho em equipe."',
          '"Fiz vários relatórios e outras atividades administrativas."',
        ],
        correct: 1,
        hint: 'Depois de cada item, pergunte: e que diferença isso fez? Veja qual frase já traz a resposta.',
        explanation:
          'Verbo de ação, o que foi feito e um resultado com número. Além disso, mostra alguém que automatiza trabalho repetitivo, o que interessa a qualquer time de tecnologia.',
      }),
      quiz({
        kind: 'multiple',
        question:
          'O que pode sair de um currículo de primeira vaga sem prejuízo?',
        options: [
          'Foto e estado civil',
          'O link do GitHub',
          'Número de documentos e endereço completo',
          'A seção de projetos',
        ],
        correct: [0, 2],
        hint: 'Para cada item, pergunte se ele ajuda alguém a avaliar o seu trabalho ou se só diz quem você é no papel.',
        explanation:
          'Foto, estado civil, documentos e endereço completo não ajudam a avaliar o seu trabalho e ocupam espaço. O link do GitHub e os projetos são justamente a sua prova.',
      }),
      quiz({
        question:
          'Você entrou há um mês em uma comunidade online de Python. Qual atitude constrói mais relacionamento?',
        options: [
          'Postar seu currículo no canal geral toda segunda-feira',
          'Ficar só lendo, para não escrever nada errado',
          'Responder a dúvidas de quem está começando e compartilhar o que você aprendeu no seu projeto',
          'Enviar mensagem privada a todos os membros pedindo indicação',
        ],
        correct: 2,
        hint: 'Pense em alguém de quem você se lembra em um grupo. O que essa pessoa tinha feito ali antes de precisar de algo dos outros?',
        explanation:
          'As pessoas lembram de quem ajuda. Contribuir torna você conhecido pelo que sabe fazer; pedir sem ter participado, ou não aparecer, não cria a relação da qual as indicações nascem.',
      }),
      quiz({
        question:
          'Um recrutador abre seu GitHub e vê, no topo, os repositórios "teste", "aula1" e "novo-projeto-2". O que resolve o problema?',
        options: [
          'Deixar o perfil privado até ter mais projetos',
          'Criar mais repositórios para os antigos descerem na lista',
          'Apagar a conta e criar outra',
          'Fixar os dois ou três melhores projetos, com nomes e descrições claras',
        ],
        correct: 3,
        hint: 'O problema é a primeira impressão. Depois de cada opção, o que o recrutador veria ao abrir o perfil de novo?',
        explanation:
          'Os repositórios fixados são a vitrine do perfil: você escolhe o que a pessoa vê primeiro. Esconder o perfil elimina a evidência, e mais repositórios sem critério só aumentam o ruído.',
      }),
    ],
  }),
);

// ─── Módulo 3 — O processo seletivo ────────────────────────────────────────

const processoSeletivo = module(
  'O processo seletivo',
  'Da candidatura à proposta: como os processos costumam funcionar, como se preparar para as entrevistas comportamental e técnica e como avaliar e negociar uma oferta.',

  reading({
    title: 'Como funciona um processo seletivo',
    minutes: 6,
    teaches: ['career.hiring-process'],
    requires: ['career.resume'],
    content: [
      h2('As etapas mais comuns'),
      ol(
        '**Triagem**: alguém, ou um sistema, compara seu currículo com a vaga.',
        '**Conversa com RH**: sua trajetória, seu interesse, expectativas e disponibilidade.',
        '**Teste técnico ou desafio**: uma prova online ou um pequeno projeto para fazer em casa.',
        '**Entrevista técnica**: você resolve um problema ou explica o que fez no desafio.',
        '**Entrevista com a gestão**: como você trabalha e se combina com o time.',
        '**Proposta**.',
      ),
      info(
        'Isso varia bastante. Há empresas com duas etapas e outras com seis; algumas não aplicam teste, outras começam por ele. Na primeira conversa, pergunte: "quais são as próximas etapas e os prazos?"',
      ),
      h2('Candidate-se sem ter 100% dos requisitos'),
      p(
        'A lista de requisitos descreve um candidato ideal, que raramente existe. Se você atende ao núcleo da vaga, ou seja, à maior parte dos itens principais, candidate-se. Decidir quem está apto é trabalho da empresa. Quando você desiste antes de enviar, a resposta já é "não".',
      ),
      h2('Organize-se com uma planilha'),
      quote(
        '**Antes:** "Mandei currículo para um monte de lugar e ninguém respondeu."',
      ),
      quote(
        '**Depois:** uma planilha com empresa, vaga, link, data de envio, etapa atual, contato e próximo passo.',
      ),
      p(
        'Com a planilha você sabe quando retomar um contato, não é pego de surpresa por uma ligação e enxerga padrões. Se vinte candidaturas não geraram nenhuma conversa, o problema provavelmente está no currículo. Se você chega às entrevistas técnicas e não passa delas, é ali que precisa treinar.',
      ),
      h2('Rejeição faz parte'),
      p(
        'A maioria das candidaturas termina em "não" ou em silêncio, inclusive para gente experiente. O "não" quase sempre diz respeito àquela vaga naquele momento: havia alguém com mais experiência, o orçamento mudou, a vaga foi fechada.',
      ),
      p('Quando a recusa vier depois de uma entrevista, peça retorno:'),
      quote(
        '"Obrigada pelo aviso e pelo tempo de vocês. Se for possível, gostaria de saber em que pontos posso melhorar para as próximas oportunidades."',
      ),
      p(
        'Nem sempre respondem. Quando respondem, você ganha uma informação que nenhum curso dá, e deixa a porta aberta para uma próxima vaga.',
      ),
      quiz({
        question:
          'Uma vaga júnior pede seis itens. Você domina quatro, incluindo os principais, e nunca usou dois, marcados como "desejáveis". O que fazer?',
        options: [
          'Não se candidatar, para não desperdiçar o tempo da empresa',
          'Candidatar-se dizendo que domina os seis',
          'Candidatar-se destacando os quatro que domina, sem esconder o que ainda está aprendendo',
          'Esperar alguns meses até aprender os dois que faltam',
        ],
        correct: 2,
        hint: 'Repare em quais itens você já atende e em como os outros dois estão marcados. Depois imagine cada escolha chegando à entrevista técnica.',
        explanation:
          'Você atende ao núcleo, e a lista descreve um ideal. Avaliar é papel da empresa. Mentir sobre os outros dois aparece na entrevista técnica, e esperar garante apenas que essa vaga terá sido preenchida.',
      }),
      quiz({
        question:
          'Depois de 25 candidaturas registradas na planilha, Otávio não recebeu nenhum convite para conversa. O que os dados sugerem revisar primeiro?',
        options: [
          'O currículo e a escolha das vagas, já que ele não está passando da triagem',
          'A preparação para a entrevista técnica',
          'A resposta sobre pretensão salarial',
          'Nada: é só continuar enviando o mesmo currículo',
        ],
        correct: 0,
        hint: 'Encontre o ponto exato em que o processo para. Até aquele momento, o que as empresas tinham visto de Otávio?',
        explanation:
          'O funil mostra onde ele para: na triagem, antes de falar com alguém. Nessa etapa só o currículo e a aderência à vaga foram avaliados. Entrevista e negociação vêm depois e ainda não foram testadas.',
      }),
    ],
  }),

  reading({
    title: 'Entrevista comportamental e o método STAR',
    minutes: 6,
    teaches: ['career.behavioral-interview'],
    requires: ['career.hiring-process'],
    content: [
      h2('"Conte sobre uma vez em que..."'),
      p(
        'Na entrevista comportamental, a empresa quer saber como você age: sob pressão, em equipe, diante de um erro. Por isso as perguntas pedem histórias. Veja duas respostas para "conte sobre um problema difícil que você resolveu":',
      ),
      quote(
        '**Antes:** "Eu sou muito persistente. Quando aparece um problema, não desisto até resolver."',
      ),
      quote(
        '**Depois:** "No meu projeto de agenda, os horários apareciam uma hora adiantados para alguns usuários. Eu precisava corrigir antes de o salão começar a usar, na segunda. Reproduzi o erro mudando o fuso do meu computador, li a documentação de datas e passei a guardar os horários em um formato único. Os agendamentos voltaram a bater, e incluí um teste para esse caso."',
      ),
      p(
        'A primeira é uma opinião sobre si mesmo. A segunda é uma evidência. Ela segue o método **STAR**:',
      ),
      ul(
        '**S**ituação: o contexto, em uma frase.',
        '**T**arefa: o que cabia a você resolver.',
        '**A**ção: o que **você** fez, passo a passo. É a parte mais longa.',
        '**R**esultado: o que mudou e o que você aprendeu.',
      ),
      h2('Prepare quatro ou cinco histórias'),
      p(
        'Não dá para improvisar boas histórias na hora. Prepare antes: um problema difícil, um erro seu e o que fez depois, um trabalho em grupo, algo que aprendeu rápido, uma ideia sua que deu certo. Elas podem vir dos estudos, de projetos ou de empregos anteriores, e cada uma serve para várias perguntas.',
      ),
      h2('"Fale sobre você"'),
      p(
        'Não recite o currículo. Em um ou dois minutos: de onde você vem, o que faz hoje (estudos e projetos) e por que essa vaga. Passado, presente e futuro.',
      ),
      h2('Você também pergunta'),
      p(
        'Leve duas ou três perguntas: "como é o dia a dia de quem entra nessa vaga?", "como o time acompanha quem está começando?", "o que diferencia quem vai bem nos primeiros meses?". Elas mostram interesse e ajudam você a decidir se quer trabalhar ali.',
      ),
      warn(
        'Não invente histórias. Se nunca viveu a situação, diga isso e conte a mais parecida que tiver, ou explique como agiria. Uma história inventada desmonta na segunda pergunta de aprofundamento.',
      ),
      quiz({
        kind: 'order',
        question: 'Coloque as partes de uma resposta STAR na ordem.',
        options: [
          'Situação: o contexto em que aconteceu',
          'Tarefa: o que cabia a você',
          'Ação: o que você fez',
          'Resultado: o que mudou e o que aprendeu',
        ],
        hint: 'Pense em alguém que não sabe nada da história. O que essa pessoa precisa ouvir para que cada parte faça sentido quando chegar?',
        explanation:
          'O contexto e a sua responsabilidade preparam o ouvinte; a ação mostra como você trabalha; o resultado fecha a história e prova que a ação fez diferença.',
      }),
      quiz({
        question:
          'Perguntam: "Conte sobre uma vez em que você errou." Qual resposta funciona melhor?',
        options: [
          '"Sinceramente, não lembro de nenhum erro importante."',
          '"Meu maior defeito é ser perfeccionista demais."',
          '"No trabalho em grupo da faculdade, um colega não fez a parte dele e o projeto atrasou."',
          '"Publiquei meu projeto sem testar no celular e o menu ficou inutilizável. Um amigo avisou, corrigi no mesmo dia e hoje testo em três tamanhos de tela antes de publicar."',
        ],
        correct: 3,
        hint: 'A pergunta quer ver como você lida com as próprias falhas. Em cada resposta, veja de quem é o erro e o que mudou depois.',
        explanation:
          'Ela assume um erro real, mostra a ação tomada e o hábito que ficou: é isso que a pergunta quer descobrir. Negar erros, disfarçar qualidade de defeito ou culpar um colega mostra pouca disposição para aprender com o que dá errado.',
      }),
    ],
  }),

  aiPrompt({
    title: 'Responda com STAR',
    minutes: 8,
    practices: ['career.behavioral-interview'],
    content: [
      h2('A pergunta'),
      p('Você está em uma entrevista e a pessoa do outro lado pergunta:'),
      quote(
        '"Conte sobre uma vez em que você teve que aprender algo novo rapidamente."',
      ),
      p(
        'Escreva a sua resposta no formato **STAR**. A história pode vir dos estudos, de um projeto pessoal ou de um trabalho anterior, em qualquer área.',
      ),
      ul(
        '**Situação e tarefa**: uma ou duas frases. Onde você estava e o que precisava aprender, e até quando.',
        '**Ação**: o que você fez para aprender, em primeira pessoa.',
        '**Resultado**: o que conseguiu e o que leva dessa experiência.',
      ),
      tip(
        'Falada, uma boa resposta dura de um a dois minutos. Escrita, isso dá entre 60 e 220 palavras.',
      ),
    ],
    aiPrompt: {
      promptText:
        'Responda em formato STAR à pergunta: "Conte sobre uma vez em que você teve que aprender algo novo rapidamente." Use uma história real sua (estudos, projeto ou trabalho anterior), em primeira pessoa, com 60 a 220 palavras.',
      graderNotes:
        'A resposta deve contar UMA história específica, não descrever qualidades em geral. Deve conter: o contexto (onde e quando, o que precisava ser aprendido e o prazo ou a pressão envolvida), as ações que a própria pessoa tomou para aprender (em primeira pessoa: estudei, pratiquei, perguntei, montei), e um resultado concreto com um aprendizado. A história pode ser de qualquer área, não precisa ser de tecnologia. Tamanho esperado: 60 a 220 palavras, o equivalente a um ou dois minutos de fala.',
      passThreshold: 60,
      rubric: [
        rubric.minWords('Desenvolve a história (60 palavras ou mais)', 60),
        rubric.maxWords('Cabe em dois minutos de fala (até 220 palavras)', 220),
        rubric.any('Apresenta a situação', [
          'quando',
          'na época',
          'na epoca',
          'durante',
          'no meu',
          'na minha',
          'no ano',
          'trabalhava',
          'estudava',
          'estava',
          'precisei',
          'precisava',
          'tive que',
          'tive de',
        ]),
        rubric.any('Descreve as próprias ações em primeira pessoa', [
          'estudei',
          'pesquisei',
          'pratiquei',
          'montei',
          'dividi',
          'assisti',
          'fiz',
          'criei',
          'perguntei',
          'pedi',
          'organizei',
          'separei',
          'testei',
          'anotei',
          'refiz',
          'li a',
          'li o',
          'comecei',
          'reservei',
          'procurei',
        ]),
        rubric.any('Fecha com resultado ou aprendizado', [
          'resultado',
          'consegui',
          'entreguei',
          'aprendi',
          'no fim',
          'no final',
          'funcionou',
          'desde então',
          'desde entao',
          'hoje',
          'passei a',
        ]),
        rubric.llm(
          'Estrutura STAR e especificidade',
          'A resposta conta uma única história concreta seguindo situação, tarefa, ação e resultado? Há detalhes verificáveis (o que precisava aprender, prazo, o que a pessoa fez em cada passo, o que conseguiu no fim)? Penalize respostas genéricas que só afirmam qualidades ("aprendo rápido", "sou dedicado") sem um episódio específico, e respostas em que as ações são do grupo ("a gente fez") e não da pessoa.',
          [
            'prazo',
            'semana',
            'dia',
            'result',
            'aprendi',
            'consegui',
            'entreg',
            'primeir',
          ],
          2,
        ),
      ],
      samples: {
        good: 'No meu emprego anterior, em uma papelaria, a dona decidiu começar a vender pela internet e me pediu para cuidar do cadastro dos produtos. Eu nunca tinha usado uma plataforma de loja virtual e tínhamos duas semanas até a volta às aulas, que era o prazo que importava. Primeiro reservei uma hora por dia para seguir a documentação oficial e cadastrei cinco produtos de teste. Depois anotei as dúvidas que sobraram e perguntei no suporte da plataforma. Por último, montei uma planilha modelo para cadastrar os outros produtos em lote. No fim, entreguei a loja com cerca de 200 produtos três dias antes do prazo. O que aprendi é que, com tempo curto, vale mais praticar em um caso pequeno logo no primeiro dia do que tentar ler tudo antes de começar.',
        weak: 'Eu aprendo muito rápido. Sempre que aparece algo novo eu me dedico bastante e corro atrás, porque sou uma pessoa esforçada, focada e que gosta de desafios.',
      },
    },
  }),

  reading({
    title: 'Entrevista técnica: pense em voz alta',
    minutes: 6,
    teaches: ['career.technical-interview'],
    requires: ['career.hiring-process'],
    content: [
      h2('O que está sendo avaliado'),
      p(
        'O enunciado: "escreva uma função que conte quantas vezes cada palavra aparece em um texto". Dois candidatos:',
      ),
      quote(
        '**Antes:** lê, fica quatro minutos em silêncio, digita, apaga, digita de novo. No fim diz "acho que é isso".',
      ),
      quote(
        '**Depois:** "Deixa eu ver se entendi: recebo um texto e devolvo cada palavra com a sua contagem. Maiúsculas e minúsculas contam como a mesma palavra? E a pontuação, eu ignoro?"',
      ),
      p(
        'Mesmo que os dois cheguem ao mesmo código, quem entrevista só consegue avaliar o segundo. Em uma entrevista técnica o raciocínio pesa tanto quanto a resposta, porque trabalhar com você vai ser acompanhar esse raciocínio todos os dias.',
      ),
      h2('Um roteiro para qualquer problema'),
      ol(
        '**Entenda antes de codar.** Repita o problema com suas palavras e pergunte sobre os casos estranhos: entrada vazia, valores repetidos, tamanho dos dados.',
        '**Crie um exemplo.** "Para `"oi, oi tchau"`, a resposta seria oi: 2 e tchau: 1. Certo?"',
        '**Comece pela solução simples.** Diga qual é e escreva. Uma solução simples que funciona vale mais do que uma elegante pela metade; depois você comenta como melhoraria.',
        '**Narre o que está fazendo.** "Vou percorrer as palavras e guardar a contagem em um objeto."',
        '**Teste com casos.** Rode o seu exemplo linha por linha, em voz alta, e depois um caso de borda.',
      ),
      h2('Quando travar'),
      p(
        'Travar é normal e quem entrevista já viu isso acontecer muitas vezes. Diga onde você está: "sei separar as palavras, mas estou em dúvida sobre como guardar as contagens. Vou pensar em voz alta." Se oferecerem uma dica, aceite: saber usar uma dica também é uma habilidade avaliada.',
      ),
      p(
        'Se a pergunta for sobre algo que você nunca viu, responda "não sei, mas eu investigaria assim" e descreva por onde começaria. Fingir que sabe costuma terminar mal na pergunta seguinte.',
      ),
      h2('Desafio para fazer em casa'),
      ul(
        'Leia o enunciado inteiro e tire as dúvidas logo no começo do prazo.',
        'Faça primeiro o que foi pedido; os extras só entram se sobrar tempo.',
        'Inclua um README com o modo de rodar, as suas decisões e o que faria com mais tempo.',
        'Mantenha um histórico de commits que conte a evolução do trabalho, em vez de um único envio gigante.',
        'Entregue no prazo. Se algo ficou de fora, diga o que foi e por quê.',
      ),
      quiz({
        question:
          'Você acabou de ler o enunciado de um problema em uma entrevista ao vivo. Qual é o melhor primeiro movimento?',
        options: [
          'Começar a digitar imediatamente para mostrar agilidade',
          'Repetir o problema com suas palavras e perguntar sobre os casos que o enunciado não cobre',
          'Pensar em silêncio até ter a solução ideal',
          'Avisar que nunca viu esse problema e pedir outro',
        ],
        correct: 1,
        hint: 'Neste momento, o que poderia fazer você perder mais tempo depois? Lembre que quem entrevista também avalia como você raciocina.',
        explanation:
          'Confirmar o entendimento evita resolver o problema errado e já mostra como você trabalha. Digitar sem entender gera retrabalho, e o silêncio esconde justamente o raciocínio que está sendo avaliado.',
      }),
      quiz({
        question:
          'No desafio para casa, você terminou o que foi pedido, mas não conseguiu fazer a parte opcional. O prazo acaba hoje. O que fazer?',
        options: [
          'Entregar no prazo, com um README dizendo o que ficou de fora e como você faria',
          'Não entregar, porque um desafio incompleto elimina',
          'Entregar dois dias depois, com tudo pronto, sem avisar',
          'Entregar sem comentar, torcendo para não notarem',
        ],
        correct: 0,
        hint: 'O obrigatório está pronto. Se um colega estivesse nessa situação com uma tarefa sua, o que você gostaria que ele fizesse?',
        explanation:
          'O obrigatório está pronto, e o README transforma o que faltou em uma demonstração de clareza e planejamento. Atrasar sem avisar ou esconder a falta passa a impressão de que você faria o mesmo no trabalho.',
      }),
    ],
  }),

  scenarioLesson({
    title: 'Deu branco na entrevista',
    minutes: 7,
    practices: ['career.technical-interview'],
    content: [
      h2('A situação'),
      p(
        'Você está na entrevista técnica para uma vaga júnior, por videochamada, com a tela compartilhada. Paula, a entrevistadora, foi simpática até aqui. Então ela cola o enunciado no editor, você lê, e não vem nenhuma ideia.',
      ),
      p(
        'Restam 25 minutos. As suas escolhas a partir de agora definem o que Paula vai conseguir avaliar.',
      ),
    ],
    scenario: scenario(
      node(
        'start',
        'Paula, entrevistadora',
        '"O problema é este: dada uma lista de números, escreva uma função que devolva o segundo maior valor. Pode usar a linguagem que preferir. Fique à vontade."',
        go(
          'Dizer o que entendeu e perguntar: "A lista pode ter números repetidos? E se tiver menos de dois valores?"',
          'clarify',
        ),
        go(
          'Começar a digitar um laço imediatamente, para não parecer parado',
          'typing',
        ),
        end(
          'Ficar em silêncio, pensando, até ter a solução completa na cabeça',
          'Silêncio longo',
          'endSilence',
          'bad',
        ),
      ),
      node(
        'clarify',
        'Paula, entrevistadora',
        '"Boas perguntas. Números repetidos contam como um só: em [9, 9, 4], o segundo maior é 4. E pode supor que há pelo menos dois valores diferentes." Você entendeu o problema, mas ainda não enxerga uma solução elegante.',
        go(
          'Propor o caminho simples: "Posso ordenar do maior para o menor e pegar o primeiro valor diferente do maior."',
          'simple',
        ),
        go(
          'Comentar que "deve ter um jeito mais eficiente" e tentar lembrar dele em silêncio',
          'stuck',
        ),
        end(
          'Dizer "ah, esse é fácil, já fiz" e escrever depressa um código de memória',
          'Blefe exposto',
          'endBluff',
          'bad',
        ),
      ),
      node(
        'typing',
        'Paula, entrevistadora',
        'Depois de alguns minutos há um laço, duas variáveis e um `if` que você mesmo já não sabe para que serve. Paula interrompe: "Me conta o que você está tentando fazer?"',
        go(
          'Parar e admitir: "Comecei sem entender direito. Posso voltar um passo e confirmar o que o problema pede?"',
          'clarify',
        ),
        end(
          'Responder "calma, já vai funcionar" e continuar mexendo no código',
          'Código sem rumo',
          'endNoDirection',
          'bad',
        ),
      ),
      node(
        'stuck',
        'Paula, entrevistadora',
        'Dois minutos sem uma palavra. Paula diz: "Vejo que você está pensando. Uma dica: não precisa ser a solução ótima de primeira."',
        go(
          'Aceitar a dica: "Faz sentido. Então começo ordenando a lista e pegando o primeiro valor diferente do maior."',
          'simple',
        ),
        end(
          'Agradecer, mas continuar buscando a versão eficiente em silêncio',
          'Dica desperdiçada',
          'endHint',
          'bad',
        ),
      ),
      node(
        'simple',
        'Paula, entrevistadora',
        '"Pode ser, vamos por aí." Você escreve a solução narrando cada linha: ordena, guarda o maior, percorre até achar um valor diferente. Parece certo. Restam seis minutos.',
        end(
          'Testar em voz alta com [9, 9, 4] e com [1, 2], e depois comentar como evitaria a ordenação',
          'Raciocínio à mostra',
          'endGood',
          'good',
        ),
        end(
          'Dizer "pronto, terminei" e esperar o que Paula vai dizer',
          'Faltou testar',
          'endNoTest',
          'ok',
        ),
        end(
          'Apagar tudo e tentar a versão mais eficiente nos minutos que restam',
          'Trocou o certo pelo incerto',
          'endDeleted',
          'bad',
        ),
      ),
      closing(
        'endGood',
        'Narrador',
        'Ao testar com [9, 9, 4], você percebeu que precisava pular os repetidos e confirmou que o código já fazia isso. Paula anotou: "entende o problema antes de codar, comunica bem, testa o próprio código, sabe onde melhorar". Você não apresentou a solução mais eficiente, e isso não foi necessário: ela viu como você pensa do início ao fim, que é o que uma entrevista para júnior procura.',
      ),
      closing(
        'endNoTest',
        'Narrador',
        'A solução estava certa, e Paula gostou das perguntas do início. Mas foi ela quem precisou perguntar "e se a lista for [9, 9, 4]?", e você só então foi conferir. Entregar sem testar deixa para o outro o trabalho de achar seus erros. Da próxima vez, rode um exemplo comum e um caso de borda antes de dizer "terminei".',
      ),
      closing(
        'endDeleted',
        'Narrador',
        'O tempo acabou com metade de uma ideia na tela e nenhuma função que rodasse. Paula tinha visto uma solução correta e, no fim, não havia mais nada para avaliar. Uma solução simples funcionando é um resultado; a melhoria pode ser explicada em palavras. Guarde o que funciona e fale sobre o próximo passo, sem apagar o que já está certo.',
      ),
      closing(
        'endSilence',
        'Narrador',
        'Passaram-se seis minutos sem uma palavra. Paula não sabia se você estava perto da resposta ou perdido, e ela não tinha como ajudar. Quando você começou a escrever, o tempo já era curto. Em silêncio, o seu raciocínio fica invisível, e é ele que está sendo avaliado. Dizer "entendi isto, estou em dúvida naquilo" já teria sido um começo.',
      ),
      closing(
        'endBluff',
        'Narrador',
        'O código de memória devolvia o maior valor em vez do segundo. Quando Paula perguntou "por que essa linha?", você não soube explicar. O erro de código era fácil de corrigir. O que pesou foi a combinação de excesso de confiança com um código que você não sabia justificar. Quem diz "nunca resolvi este, vou pensar em voz alta" sai melhor do que quem finge domínio.',
      ),
      closing(
        'endNoDirection',
        'Narrador',
        'Você seguiu ajustando condições até o tempo acabar, sem conseguir dizer qual era o plano. A pergunta de Paula era um convite para organizar as ideias em voz alta, e você o recusou. Quando alguém pergunta "o que você está tentando fazer?", parar e reformular o problema quase sempre é o caminho mais curto.',
      ),
      closing(
        'endHint',
        'Narrador',
        'O tempo terminou sem código na tela. Paula tinha dito com todas as letras que uma solução simples bastava. Recusar uma dica não demonstra autonomia: demonstra dificuldade de mudar de rota quando recebe uma informação nova, e isso faz falta no trabalho em equipe.',
      ),
    ),
  }),

  reading({
    title: 'Proposta e negociação',
    minutes: 6,
    teaches: ['career.negotiation'],
    requires: ['career.hiring-process'],
    content: [
      h2('"Qual é a sua pretensão salarial?"'),
      quote('**Antes:** "Ah, não sei... o que vocês costumam pagar está bom."'),
      quote(
        '**Depois:** "Pelo que pesquisei para vagas júnior parecidas na minha região, busco algo entre X e Y. Mas quero entender o pacote completo antes de fechar um número."',
      ),
      p(
        'A segunda resposta se apoia em dados e deixa espaço para conversar. Para chegar à sua faixa, consulte **fontes públicas**: pesquisas salariais divulgadas por consultorias e comunidades, sites em que profissionais informam salários, anúncios que publicam a remuneração e conversas com pessoas da área. Considere nível, região e modelo de trabalho. Leve uma faixa em que o piso já seja um valor que você aceitaria.',
      ),
      h2('Olhe o pacote inteiro'),
      p('O salário é uma parte da proposta. Compare também:'),
      ul(
        '**Benefícios**: plano de saúde, vale-refeição ou alimentação, auxílio para home office, apoio a estudos.',
        '**Modelo de trabalho**: presencial, híbrido ou remoto. O deslocamento custa tempo e dinheiro.',
        '**Regime de contratação**: CLT, PJ, estágio ou outro.',
        '**Aprendizado**: haverá alguém para orientar você? Na primeira vaga isso pesa muito.',
      ),
      h2('CLT × PJ: compare o que cada um inclui'),
      p(
        'Dois valores mensais iguais não significam a mesma coisa em regimes diferentes. No **CLT**, o vínculo costuma trazer férias remuneradas, 13º salário, FGTS e contribuição para a previdência, além dos benefícios da empresa, e há regras para o desligamento. Como **PJ**, você presta serviço por meio de uma empresa sua: paga os próprios impostos e a contabilidade, e férias, 13º e benefícios só existem se estiverem no contrato. A estabilidade costuma ser menor.',
      ),
      warn(
        'Antes de comparar uma proposta PJ com uma CLT, coloque na ponta do lápis tudo o que cada uma inclui ao longo de um ano. As regras e os impostos mudam de caso para caso: para os detalhes, consulte um contador.',
      ),
      h2('Quando a proposta chegar'),
      ol(
        '**Agradeça e peça tempo**: "Fico feliz com a proposta. Posso dar um retorno até quinta-feira?"',
        '**Peça por escrito**: salário, benefícios, regime, modelo de trabalho e data de início.',
        '**Se for negociar, use educação e dados**: "Tenho muito interesse. Pelo que pesquisei, a faixa para a função fica um pouco acima. Existe margem para chegarmos a X?"',
        '**Saiba quando aceitar**: se o pacote atende ao que você precisa e a vaga ensina, aceitar é uma ótima decisão. Você não é obrigado a negociar.',
      ),
      p(
        'Uma proposta séria dificilmente é retirada porque você fez uma pergunta educada. Ultimatos e blefes sobre outras ofertas, esses sim, costumam custar caro.',
      ),
      quiz({
        question:
          'Você recebe duas propostas com o mesmo valor mensal: uma CLT e uma PJ. O que fazer antes de decidir?',
        options: [
          'Escolher a PJ, porque sempre sobra mais dinheiro no fim do mês',
          'Escolher a CLT, porque PJ nunca compensa',
          'Tanto faz: se o valor é igual, as propostas são equivalentes',
          'Listar o que cada uma inclui (férias, 13º, benefícios, impostos por sua conta, estabilidade), fazer as contas do ano e tirar as dúvidas com um contador',
        ],
        correct: 3,
        hint: 'O valor mensal é igual, mas ele é tudo? Pense no que acontece em cada caso quando você descansa, adoece ou paga impostos.',
        explanation:
          'O mesmo número mensal esconde pacotes diferentes: em um regime há itens garantidos pelo vínculo; no outro, o que não está no contrato sai do seu bolso. Só a conta completa, com as regras do seu caso, mostra qual é melhor para você.',
      }),
      quiz({
        question:
          'A recrutadora liga e diz: "Queremos você no time! A proposta é esta. Podemos fechar agora?" Você gostou, mas ainda não viu os benefícios. Qual é a melhor resposta?',
        options: [
          '"Fechado!", antes que mudem de ideia',
          '"Só aceito se aumentarem 30%."',
          '"Fico muito feliz! Você pode me enviar a proposta completa por escrito? Dou um retorno até depois de amanhã."',
          'Dizer que tem outra oferta melhor, mesmo sem ter, para pressionar',
        ],
        correct: 2,
        hint: 'Você gostou, mas há algo que ainda não viu. Qual resposta cuida disso e mantém o bom clima da ligação?',
        explanation:
          'Mostrar entusiasmo, pedir os detalhes por escrito e combinar um prazo curto é normal e esperado. Aceitar sem ver o pacote pode trazer surpresas; um ultimato ou um blefe quebra a confiança antes mesmo de você começar.',
      }),
    ],
  }),

  scenarioLesson({
    title: 'Qual é a sua pretensão salarial?',
    minutes: 7,
    practices: ['career.negotiation'],
    content: [
      h2('A situação'),
      p(
        'Você está na conversa com o RH para uma vaga de desenvolvimento júnior. Antes da ligação, pesquisou em fontes públicas quanto pagam vagas parecidas na sua região e chegou a uma faixa, com um piso que você aceitaria.',
      ),
      p(
        'A conversa com Rui, o recrutador, está indo bem. Então chega a pergunta que você temia.',
      ),
    ],
    scenario: scenario(
      node(
        'start',
        'Rui, recrutador',
        '"Gostei bastante do seu perfil. Para alinharmos as expectativas: qual é a sua pretensão salarial?"',
        go(
          'Dar a faixa pesquisada: "Para vagas júnior parecidas na região, busco entre X e Y, dependendo do pacote."',
          'range',
        ),
        go(
          'Dizer um valor bem abaixo da sua pesquisa, para não correr o risco de ser cortado',
          'low',
        ),
        go(
          'Responder: "Prefiro não falar de valores. Quem tem que dizer quanto paga é a empresa."',
          'refuse',
        ),
      ),
      node(
        'range',
        'Rui, recrutador',
        'Uma semana e duas entrevistas depois, Rui liga: "Temos uma proposta! O salário ficou um pouco abaixo do piso que você mencionou, mas o pacote de benefícios é bom. Podemos fechar?"',
        go(
          'Agradecer, pedir a proposta completa por escrito e combinar um retorno em dois dias',
          'evaluate',
        ),
        end(
          'Aceitar na hora, com medo de perder a vaga se demorar',
          'Aceitou sem avaliar',
          'endOnTheSpot',
          'ok',
        ),
        end(
          'Responder: "Ou vocês chegam ao piso que eu informei, ou eu estou fora."',
          'Ultimato',
          'endUltimatum',
          'bad',
        ),
      ),
      node(
        'evaluate',
        'Narrador',
        'A proposta chega por e-mail: regime CLT, salário um pouco abaixo do seu piso, plano de saúde, vale-refeição e trabalho remoto. Você faz as contas: sem gasto com transporte, o pacote fica perto do que você buscava. Rui aguarda o seu retorno.',
        end(
          'Reafirmar o interesse, citar a pesquisa e perguntar se há margem para chegar ao piso ou combinar uma revisão em seis meses',
          'Negociou com dados',
          'endGood',
          'good',
        ),
        end(
          'Aceitar a proposta como veio, já que as contas mostram que o pacote atende você',
          'Aceite consciente',
          'endAccept',
          'good',
        ),
        end(
          'Não responder no prazo combinado, esperando que eles melhorem a oferta sozinhos',
          'Silêncio que custa',
          'endVanished',
          'bad',
        ),
      ),
      node(
        'low',
        'Rui, recrutador',
        '"Perfeito, cabe com folga no nosso orçamento." Dias depois, a proposta chega exatamente no valor que você disse. Só então você pesquisa e descobre que vagas parecidas costumam pagar mais.',
        end(
          'Aceitar sem comentar: afinal, foi o número que você mesmo deu',
          'Âncora baixa',
          'endAnchor',
          'bad',
        ),
        end(
          'Dizer com franqueza que pesquisou melhor depois e perguntar se existe margem para rever o valor',
          'Correção tardia',
          'endCorrection',
          'ok',
        ),
      ),
      node(
        'refuse',
        'Rui, recrutador',
        'Rui hesita um instante. "Entendo, mas preciso de alguma referência para seguir com o processo. Nós temos uma faixa aprovada para a vaga."',
        end(
          'Mudar o tom: "Desculpe a secura. Qual é a faixa prevista? Assim digo se está dentro do que pesquisei."',
          'Devolveu a pergunta',
          'endTurned',
          'ok',
        ),
        end(
          'Manter a posição: "Então me digam a faixa. Eu não vou falar número nenhum."',
          'Processo travado',
          'endStalled',
          'bad',
        ),
      ),
      closing(
        'endGood',
        'Narrador',
        'Rui respondeu no dia seguinte: o salário inicial não podia mudar, mas a empresa colocou por escrito uma revisão ao fim de seis meses. Você aceitou. Funcionou porque você mostrou interesse, apresentou dados no lugar de exigências e ofereceu duas saídas possíveis. Nem sempre vem um "sim", mas uma pergunta educada e fundamentada dificilmente derruba uma proposta séria.',
      ),
      closing(
        'endAccept',
        'Narrador',
        'Você aceitou sabendo o que estava aceitando: comparou o pacote inteiro, e não só o salário, e concluiu que ele atendia ao que você precisava. Negociar é uma opção, e ninguém é obrigado a usá-la. A diferença para um "sim" dado na hora está no caminho: você pediu a proposta por escrito, fez as contas e decidiu com informação.',
      ),
      closing(
        'endOnTheSpot',
        'Narrador',
        'A vaga é sua, e pode até ser uma boa vaga. Mas você só descobriu os benefícios, o regime de contratação e o modelo de trabalho depois de dizer "sim", e ficou sem saber se havia margem para ajustar algo. Pedir um ou dois dias e a proposta por escrito é uma prática normal, que dificilmente custa a vaga a alguém.',
      ),
      closing(
        'endUltimatum',
        'Narrador',
        'Rui respondeu que ia verificar e voltou dois dias depois: a empresa seguiu com outra pessoa. A diferença era pequena e talvez houvesse espaço para conversar, mas um ultimato não deixa saída para o outro lado e mostra como você reagiria a um desacordo dentro do time. O mesmo pedido, feito como pergunta, teria mantido a conversa aberta.',
      ),
      closing(
        'endVanished',
        'Narrador',
        'O prazo que você mesmo propôs passou. Rui escreveu uma vez, não teve resposta e chamou o segundo colocado. Para a empresa, silêncio significa desinteresse ou desorganização. Se você precisa de mais tempo ou quer negociar, diga isso: quem pede prazo e depois some perde a credibilidade que tinha construído.',
      ),
      closing(
        'endAnchor',
        'Narrador',
        'Você começou a trabalhar ganhando menos do que a própria empresa estava disposta a pagar. O primeiro número dito em uma negociação vira a referência de tudo o que vem depois, e os reajustes futuros costumam partir dele. Por isso a pesquisa vem antes da conversa: um chute para baixo não aumenta as suas chances e reduz o que você recebe.',
      ),
      closing(
        'endCorrection',
        'Narrador',
        'Rui foi cordial e conseguiu um ajuste pequeno, bem abaixo do que a sua pesquisa indicava. Como o primeiro número tinha sido seu, ficou difícil sair de perto dele. Ser franco foi melhor do que aceitar calado, mas o momento de pesquisar era antes da primeira conversa. Subir um número que você mesmo deu é muito mais difícil do que começar pela faixa certa.',
      ),
      closing(
        'endTurned',
        'Narrador',
        'Rui informou a faixa da vaga, e ela estava dentro do que você tinha pesquisado; o processo seguiu. Perguntar pela faixa da empresa é legítimo, e muitas a informam. O problema foi o tom da primeira resposta, que quase encerrou a conversa. Dava para chegar ao mesmo lugar dizendo: "Tenho uma faixa em mente. Vocês podem me dizer qual é a prevista para a vaga?"',
      ),
      closing(
        'endStalled',
        'Narrador',
        'Rui agradeceu, encerrou a ligação e o processo parou ali. Você tinha uma faixa pesquisada e não a usou. A pessoa do RH precisa de uma referência para levar você adiante; tratá-la como adversária, em uma conversa que era de alinhamento, fez uma pergunta rotineira virar um impasse.',
      ),
    ),
  }),

  quizLesson({
    title: 'Revisão: processo seletivo',
    minutes: 6,
    practices: [
      'career.hiring-process',
      'career.behavioral-interview',
      'career.technical-interview',
      'career.negotiation',
    ],
    content: [
      p(
        'Seis situações, da candidatura à proposta. Algumas têm mais de uma resposta certa: leia o enunciado com atenção.',
      ),
      quiz({
        kind: 'order',
        question:
          'Coloque em ordem as etapas de um processo seletivo típico (lembrando que a sequência varia entre empresas).',
        options: [
          'Triagem de currículos',
          'Conversa com RH',
          'Teste técnico ou desafio',
          'Entrevista técnica',
          'Entrevista com a gestão',
          'Proposta',
        ],
        hint: 'As empresas gastam pouco com muitos candidatos e muito com poucos. Em cada etapa, pergunte quantas pessoas chegam até ela e de quem é o tempo gasto.',
        explanation:
          'O funil vai do mais barato para a empresa (ler currículos) ao mais caro (tempo de quem lidera o time). Saber em que etapa você está ajuda a se preparar para a seguinte.',
      }),
      quiz({
        kind: 'order',
        question:
          'Ordene os trechos desta resposta para que ela siga o método STAR.',
        options: [
          '"No último semestre, meu grupo ia apresentar um site em uma feira da faculdade."',
          '"Fiquei responsável pelo formulário de inscrição, que precisava funcionar no celular."',
          '"Testei em três aparelhos, corrigi o teclado que cobria o botão e pedi a dois colegas que tentassem se inscrever."',
          '"Na feira, 80 pessoas se inscreveram pelo celular sem erro, e hoje testo em aparelho de verdade antes de qualquer entrega."',
        ],
        hint: 'Marque cada trecho com uma letra do STAR. Ser responsável por algo não é o mesmo que já ter feito.',
        explanation:
          'Situação (a feira), tarefa (o formulário era seu), ação (o que você fez, passo a passo) e resultado (o número e o hábito que ficou). Nessa ordem, quem ouve entende o contexto antes de avaliar o que você fez.',
      }),
      quiz({
        question:
          'Na entrevista técnica perguntam: "Como você faria a paginação dessa lista?" Você nunca implementou paginação. Qual é a melhor resposta?',
        options: [
          '"Nunca implementei, mas eu começaria entendendo quantos itens vêm por vez e buscaria na documentação como pedir só uma parte dos dados."',
          '"Já fiz várias vezes, é tranquilo", torcendo para não pedirem detalhes',
          '"Não sei."',
          'Mudar de assunto e falar de uma tecnologia que você domina',
        ],
        correct: 0,
        hint: 'Quem entrevista quer ver como você pensa. Qual resposta continuaria de pé se a pergunta seguinte pedisse detalhes?',
        explanation:
          'Ela é honesta sobre o limite e mostra como você atacaria o desconhecido, que é o que um júnior faz todos os dias. Blefar desmorona na pergunta seguinte; um "não sei" seco encerra a conversa sem mostrar raciocínio.',
      }),
      quiz({
        question:
          'Você recebeu um e-mail de recusa depois da entrevista final. Qual resposta aproveita melhor a situação?',
        options: [
          'Não responder, porque o processo já acabou',
          'Perguntar por que escolheram alguém pior do que você',
          'Agradecer, pedir pontos de melhoria se for possível e registrar na planilha o que aprendeu',
          'Responder dizendo que a empresa vai se arrepender',
        ],
        correct: 2,
        hint: 'O que esse processo ainda pode render a você, agora e daqui a um ano? Veja o que cada resposta faz com essa possibilidade.',
        explanation:
          'O retorno, quando vem, é uma informação valiosa para as próximas entrevistas, e uma resposta educada mantém a porta aberta para outras vagas na mesma empresa. As demais opções fecham essa porta ou jogam a experiência fora.',
      }),
      quiz({
        kind: 'multiple',
        question:
          'Quais itens fazem parte do "pacote" que você compara ao receber uma proposta?',
        options: [
          'Benefícios, como plano de saúde e vale-refeição',
          'O regime de contratação e o que ele inclui',
          'A cor do logotipo da empresa',
          'O modelo de trabalho: presencial, híbrido ou remoto',
        ],
        correct: [0, 1, 3],
        hint: 'Para cada item, pergunte se ele muda o que você recebe, o que você gasta ou como serão os seus dias.',
        explanation:
          'Benefícios, regime e modelo de trabalho mudam quanto você de fato recebe e gasta e como será o seu dia a dia. Duas propostas com o mesmo salário podem ser bem diferentes quando esses itens entram na conta.',
      }),
      quiz({
        question:
          'Para a pergunta "fale sobre você", qual estrutura funciona melhor em um ou dois minutos?',
        options: [
          'Ler o currículo em ordem cronológica, do primeiro emprego ao último curso',
          'De onde você vem, o que estuda e constrói hoje, e por que essa vaga',
          'Contar a vida pessoal em detalhes para criar proximidade',
          'Dizer só o nome e a área, para não tomar tempo',
        ],
        correct: 1,
        hint: 'Quem entrevista já está com o seu currículo na mão. O que ajudaria essa pessoa a ligar a sua história à posição e a escolher a próxima pergunta?',
        explanation:
          'Passado, presente e futuro, ligados à vaga, dão a quem entrevista um fio para puxar nas próximas perguntas. Recitar o currículo repete o que a pessoa já leu, e uma resposta curta demais desperdiça a pergunta mais previsível do processo.',
      }),
    ],
  }),
);

// ─── Módulo 4 — Os primeiros 90 dias ───────────────────────────────────────

const primeiros90Dias = module(
  'Os primeiros 90 dias',
  'Você foi contratado. Como começar bem, lidar com a sensação de não ser bom o bastante e crescer com intenção no primeiro ano.',

  reading({
    title: 'Começando com o pé direito',
    minutes: 6,
    teaches: ['career.first-days'],
    requires: ['career.levels'],
    content: [
      h2('Duas primeiras semanas'),
      quote(
        '**Antes:** Jonas quer provar valor depressa. Não pergunta para não incomodar, tenta entender o sistema inteiro sozinho e, no décimo dia, ainda não entregou nada.',
      ),
      quote(
        '**Depois:** Tainá anota tudo, pergunta como o time trabalha e pede uma tarefa pequena. No décimo dia, corrigiu um texto errado em uma tela, e a correção já está em uso.',
      ),
      p(
        'A correção de Tainá era minúscula, mas para entregá-la ela precisou configurar o ambiente, achar o código, passar pela revisão e ver a mudança ser publicada. Ela percorreu o caminho inteiro uma vez. Jonas ainda não sabe como esse caminho funciona.',
      ),
      h2('30, 60, 90 dias'),
      table(
        ['Período', 'Foco', 'Sinal de que está indo bem'],
        [
          'Até 30 dias',
          'Aprender o contexto: produto, pessoas, ferramentas, como o time trabalha',
          'Ambiente funcionando e uma primeira entrega pequena',
        ],
        [
          'Até 60 dias',
          'Entregar tarefas pequenas com regularidade',
          'Você pega uma tarefa e sabe por onde começar',
        ],
        [
          'Até 90 dias',
          'Ganhar autonomia em uma parte do sistema',
          'As dúvidas ficam mais específicas e menos frequentes',
        ],
      ),
      p(
        'É um roteiro, e o ritmo varia conforme a empresa e o tamanho do sistema.',
      ),
      h2('Anote tudo'),
      p(
        'Nas primeiras semanas você recebe mais informação do que consegue guardar: nomes, siglas, comandos, onde fica cada coisa. Mantenha um arquivo de anotações. Ele evita perguntar a mesma coisa duas vezes, e serve de guia para quem entrar depois de você.',
      ),
      h2('Entenda como o time trabalha'),
      p(
        'Cada time tem os seus combinados: onde as tarefas ficam registradas, quais reuniões existem e para que servem, como o código é revisado, por onde se tiram dúvidas. Observe e pergunte antes de sugerir mudanças.',
      ),
      h2('Alinhe expectativas com a liderança'),
      p(
        'Na primeira semana, pergunte a quem lidera você: "O que seria um bom primeiro mês para vocês?" e "Como prefere que eu avise quando estiver travado?". Sem essa conversa, você trabalha para atender expectativas que imaginou.',
      ),
      info(
        'Perguntar faz parte do trabalho de quem acabou de chegar. O time já conta com isso: uma hora de alguém experiente agora economiza dias seus depois.',
      ),
      quiz({
        question:
          'É o seu terceiro dia. O ambiente está configurado e você ainda não tem tarefa. O que faz mais sentido?',
        options: [
          'Esperar em silêncio até alguém lembrar de você',
          'Estudar por conta própria um framework que o time não usa',
          'Pedir uma tarefa pequena e real, como uma correção simples, para percorrer o caminho completo de uma entrega',
          'Propor uma reorganização das pastas do projeto',
        ],
        correct: 2,
        hint: 'O que você ainda não sabe sobre como esse time trabalha? Compare quanto cada opção ensinaria sobre isso ainda nesta semana.',
        explanation:
          'Uma entrega pequena ensina o processo inteiro do time (código, revisão, publicação) com baixo risco. Esperar ou estudar algo fora do contexto adia esse aprendizado, e sugerir mudanças antes de entender o porquê das coisas costuma cair mal.',
      }),
      quiz({
        question:
          'Por que perguntar à liderança "o que seria um bom primeiro mês?" logo no começo?',
        options: [
          'Para mostrar que você está inseguro',
          'Para trabalhar com base no que o time de fato espera, e não no que você imagina',
          'Para garantir uma promoção ao fim do mês',
          'Porque é uma formalidade exigida pelo RH',
        ],
        correct: 1,
        hint: 'Pense em como você saberia, no fim do mês, se foi bem. De onde viria esse critério se você não perguntasse?',
        explanation:
          'Quem começa costuma imaginar expectativas maiores, ou diferentes, das reais. Ouvir a resposta dá um alvo concreto e um critério para você mesmo avaliar como está indo.',
      }),
    ],
  }),

  reading({
    title: 'Síndrome do impostor',
    minutes: 5,
    teaches: ['career.impostor-syndrome'],
    requires: ['career.first-days'],
    content: [
      h2('"Vão descobrir que eu não sei nada"'),
      p(
        'Você foi contratado, e mesmo assim uma voz insiste: "foi sorte", "todo mundo aqui sabe mais", "uma hora percebem o engano". Esse padrão tem um nome, **síndrome do impostor**: a sensação persistente de ser uma fraude, apesar das evidências de que você é capaz.',
      ),
      p(
        'O nome engana: não se trata de uma doença nem de um diagnóstico. É um padrão de pensamento muito comum, que aparece também em gente experiente.',
      ),
      h2('Por que pega tanto quem começa'),
      ul(
        'Você vê o **resultado** dos colegas, mas não as dúvidas, as buscas e os erros deles. De si mesmo, vê tudo.',
        'A área é grande demais para caber em uma cabeça só. Sempre haverá algo que você não sabe.',
        'Quanto mais você aprende, mais enxerga o que falta aprender.',
      ),
      h2('Compare-se com você de antes'),
      quote(
        '**Antes:** "A Carla resolve em dez minutos o que eu levo uma tarde. Nunca vou chegar lá."',
      ),
      quote(
        '**Depois:** "Há três meses eu não sabia rodar o projeto. Hoje entreguei uma correção sozinho."',
      ),
      p(
        'Carla tem seis anos a mais de estrada, e medir-se por ela é injusto com você. A régua que funciona é o seu próprio progresso.',
      ),
      h2('"Não sei ainda" não é "não sou capaz"'),
      p(
        'Quando o pensamento vier, troque a frase. "Não sei mexer com banco de dados" descreve um fato de hoje e aponta o próximo estudo. "Não sirvo para isso" é uma sentença sobre quem você é, tirada de uma tarde difícil. A primeira frase leva a uma ação. A segunda só paralisa.',
      ),
      h2('Fale com alguém'),
      p(
        'Guardada em segredo, a sensação cresce. Conte a um colega em quem confia, a um mentor ou a outra pessoa que também esteja começando. A resposta mais frequente é: "eu também me sinto assim".',
      ),
      warn(
        'Se a ansiedade está tirando o seu sono, travando o seu trabalho ou durando semanas sem melhorar, procure um psicólogo ou outro profissional de saúde mental. Cuidar disso é um cuidado de saúde como qualquer outro.',
      ),
      quiz({
        question:
          'Depois de um dia inteiro travado em um erro, qual pensamento ajuda você a seguir em frente?',
        options: [
          '"Todo mundo aqui é melhor do que eu."',
          '"Fui contratado por engano."',
          '"Se eu fosse bom, teria resolvido em dez minutos."',
          '"Ainda não entendo como essa parte funciona; amanhã começo por ela."',
        ],
        correct: 3,
        hint: 'Separe um veredito sobre você de uma descrição do problema. Depois de cada pensamento, você saberia o que fazer de manhã?',
        explanation:
          'Ela descreve uma lacuna de conhecimento, que se resolve estudando, e já indica o próximo passo. As outras transformam um dia difícil em um veredito sobre a sua capacidade, o que desanima e não ensina nada.',
      }),
      quiz({
        question:
          'Um colega que começou junto com você diz: "acho que não sou bom o bastante para estar aqui". Com base na lição, o que é verdade?',
        options: [
          'Essa sensação é comum em quem começa e não prova que ele seja incapaz; conversar sobre ela costuma aliviar',
          'Ele provavelmente tem razão, porque quem é bom não sente isso',
          'É melhor ele não contar a ninguém, para não ser malvisto',
          'A sensação desaparece para sempre depois da primeira promoção',
        ],
        correct: 0,
        hint: 'Uma sensação mede a capacidade de alguém? Lembre quem, segundo a lição, passa por isso e o que acontece quando se guarda segredo.',
        explanation:
          'A sensação aparece em muita gente competente, inclusive experiente, e não mede a capacidade de ninguém. Falar ajuda porque mostra que outras pessoas sentem o mesmo; guardar em segredo faz crescer.',
      }),
    ],
  }),

  reading({
    title: 'Crescendo de propósito',
    minutes: 5,
    teaches: ['career.growth'],
    requires: ['career.first-days'],
    content: [
      h2('O que você fez este semestre?'),
      p(
        'Na conversa de avaliação, a líder pergunta: "O que você destacaria do seu semestre?"',
      ),
      quote(
        '**Antes:** "Ah... fiz várias tarefas. Ajudei no projeto do checkout."',
      ),
      quote(
        '**Depois:** "Entreguei 14 tarefas do checkout. Corrigi o erro de cupom que gerava reclamações toda semana. Escrevi o guia de instalação que as duas pessoas novas usaram. E aprendi a escrever testes automatizados."',
      ),
      p(
        'As duas pessoas podem ter trabalhado igual. A segunda **registrou** o que fez. Memória falha, e a sua liderança acompanha muita gente ao mesmo tempo: se você não lembra do que entregou, ninguém mais vai lembrar.',
      ),
      h2('Registro de conquistas'),
      p(
        'Crie um documento só seu. Em inglês, ele é conhecido como **brag document**. Toda sexta-feira, em cinco minutos, anote:',
      ),
      ul(
        'o que você entregou e qual foi o efeito;',
        'um problema que resolveu ou ajudou a resolver;',
        'o que aprendeu;',
        'um elogio ou agradecimento que recebeu.',
      ),
      p(
        'Ele serve para avaliações, pedidos de promoção, atualização do currículo e também para os dias em que parece que você não evolui.',
      ),
      h2('Conversas regulares com a liderança'),
      p(
        'Se a empresa tem reuniões individuais periódicas, use esse tempo para falar da sua evolução, além do andamento das tarefas. Se não tem, peça meia hora por mês. Leve duas perguntas: "o que se espera de mim nos próximos meses?" e "o que me falta para o próximo nível?". Depois, registre a resposta.',
      ),
      h2('Feedback como hábito'),
      p(
        'Não espere a avaliação formal para saber como está indo. Depois de uma entrega, pergunte a quem acompanhou: "o que eu poderia ter feito melhor nessa?". Uma pergunta pequena e frequente evita surpresas no fim do semestre.',
      ),
      h2('Aprenda a partir do trabalho'),
      p(
        'A lista do que dá para estudar não tem fim. Para escolher, olhe para as suas últimas semanas: onde você travou? O que os colegas usam e você ainda não entende? O estudo que resolve um problema de segunda-feira é aplicado na hora, e por isso fixa melhor.',
      ),
      h2('Mentoria'),
      p(
        'Um mentor é alguém alguns passos à frente, disposto a conversar de tempos em tempos. Pode ser de dentro ou de fora da empresa. Leve uma dúvida concreta a cada conversa, como "estou em dúvida entre me aprofundar em testes ou em banco de dados", e conte depois o que fez com o conselho.',
      ),
      quiz({
        question: 'Qual anotação é a mais útil em um registro de conquistas?',
        options: [
          '"Semana produtiva."',
          '"Corrigi o cálculo de frete para CEPs do interior; os chamados sobre isso no suporte pararam."',
          '"Participei das reuniões do time."',
          '"Trabalhei bastante no projeto."',
        ],
        correct: 1,
        hint: 'Imagine reler a anotação oito meses depois, pouco antes de uma avaliação. O que você conseguiria contar à liderança a partir dela?',
        explanation:
          'Ela diz o que foi feito e qual foi o efeito, com detalhe suficiente para ser usada meses depois em uma avaliação ou no currículo. As outras não permitem lembrar nem demonstrar nada.',
      }),
      quiz({
        question:
          'Você tem duas horas por semana para estudar e está no terceiro mês de trabalho. Como escolher o tema?',
        options: [
          'A tecnologia mais comentada nas redes sociais nesta semana',
          'Um tema diferente a cada semana, para conhecer um pouco de tudo',
          'Uma linguagem que o time não usa, para se diferenciar',
          'Algo em que você travou recentemente no trabalho e de que vai precisar de novo',
        ],
        correct: 3,
        hint: 'Com duas horas por semana, o que você estuda só se fixa se for usado. Qual tema você colocaria em prática mais cedo?',
        explanation:
          'O estudo ligado a um problema real é aplicado logo, o que fixa o conteúdo e melhora as suas entregas. Seguir a moda ou trocar de tema toda semana espalha um tempo que já é curto.',
      }),
    ],
  }),

  scenarioLesson({
    title: 'A primeira tarefa grande demais',
    minutes: 7,
    practices: ['career.first-days', 'career.impostor-syndrome'],
    content: [
      h2('A situação'),
      p(
        'É a sua segunda semana no primeiro emprego. Na segunda-feira, Lívia, a líder técnica, passou a você uma tarefa: "adicionar exportação em CSV ao relatório de pedidos". Você disse "pode deixar".',
      ),
      p(
        'Hoje é quarta-feira. Você leu o código do relatório várias vezes, não entendeu de onde vêm os dados e não escreveu uma linha que funcione. A voz na sua cabeça diz que qualquer outra pessoa já teria terminado. Na reunião diária, chega a sua vez de falar.',
      ),
    ],
    scenario: scenario(
      node(
        'start',
        'Lívia, líder técnica',
        '"E a exportação do relatório, como está indo?"',
        go(
          'Contar a verdade: o que entendeu da tarefa, o que já tentou e o ponto exato em que travou',
          'tell',
        ),
        go(
          'Dizer "está andando" e decidir resolver sozinho, trabalhando à noite',
          'night',
        ),
        go('Dizer "quase pronto", para ganhar mais um dia', 'almost'),
      ),
      node(
        'tell',
        'Lívia, líder técnica',
        '"Obrigada por me contar. Sistema novo, segunda semana: travar nesse relatório é esperado, ele é confuso mesmo. Do que você precisa para destravar?"',
        go(
          'Pedir meia hora de trabalho em par para entender de onde vêm os dados do relatório',
          'pair',
        ),
        end(
          'Dizer "nada, eu só queria avisar" e voltar a tentar sozinho',
          'Aviso sem pedido',
          'endNoRequest',
          'ok',
        ),
        end(
          'Sugerir que ela passe a tarefa a outra pessoa, porque você acha que não é capaz',
          'Desistiu cedo demais',
          'endGaveUp',
          'ok',
        ),
      ),
      node(
        'pair',
        'Narrador',
        'Em meia hora ao lado de Lívia, você entende de onde vêm os dados e anota tudo. A tarefa continua grande: buscar os pedidos, montar o arquivo, criar o botão e tratar os filtros. É quarta-feira à tarde.',
        end(
          'Quebrar a tarefa em três entregas pequenas, combinar a primeira para amanhã e avisar a cada etapa concluída',
          'Tarefa sob controle',
          'endGood',
          'good',
        ),
        end(
          'Guardar tudo para entregar de uma vez na sexta, compensando os dias parados',
          'Entrega no escuro',
          'endAllAtOnce',
          'ok',
        ),
      ),
      node(
        'night',
        'Lívia, líder técnica',
        'Você trabalhou até tarde duas noites seguidas. Avançou um pouco, mas o arquivo sai vazio e o cansaço já atrapalha. Na sexta-feira: "A exportação sai hoje? O time de produto está perguntando."',
        go(
          'Admitir agora: "Não sai. Entendi o que precisa ser feito, mas travei na origem dos dados."',
          'tell',
        ),
        end(
          'Responder "só preciso de mais um dia" e passar o fim de semana tentando',
          'Semana perdida',
          'endLostWeek',
          'bad',
        ),
      ),
      node(
        'almost',
        'Lívia, líder técnica',
        'Quinta-feira de manhã: "Que bom que estava quase! Avisei o time de produto que a exportação sai hoje. Pode me mostrar como ficou?"',
        end(
          'Mostrar o pouco que tem e admitir que "quase pronto" não era verdade',
          'Confiança arranhada',
          'endDented',
          'ok',
        ),
        end(
          'Dizer que o seu ambiente quebrou ontem à noite e que por isso atrasou',
          'Confiança quebrada',
          'endBroken',
          'bad',
        ),
      ),
      closing(
        'endGood',
        'Narrador',
        'Na quinta-feira, a busca dos pedidos estava revisada; na sexta, o arquivo; na segunda, o botão e os filtros. Lívia soube em que ponto a tarefa estava a cada dia e pôde avisar o time de produto com segurança. O que resolveu foi tornar o problema visível cedo e dividir o trabalho em partes que cabiam em um dia. A velocidade teve pouco a ver com isso. A voz que dizia "qualquer um já teria terminado" estava errada: você precisava de uma informação que ainda não tinha.',
      ),
      closing(
        'endAllAtOnce',
        'Narrador',
        'Você entregou na sexta-feira à noite, mas a revisão encontrou um problema nos filtros, e ele só foi corrigido na terça. Entre quarta e sexta, Lívia não soube como a tarefa estava. Uma entrega grande concentra todo o risco no final. Pedaços pequenos teriam mostrado o problema dos filtros mais cedo, e ninguém estava cobrando que você "compensasse" os dias parados.',
      ),
      closing(
        'endNoRequest',
        'Narrador',
        'Lívia agora sabe do risco e pode avisar quem depende da tarefa, e isso já é melhor do que esconder. Mas você recusou a ajuda que ela ofereceu e passou mais um dia e meio no mesmo ponto. Avisar que travou resolve metade do problema; a outra metade é dizer o que destravaria você. Quando alguém perguntar "do que você precisa?", tenha um pedido concreto.',
      ),
      closing(
        'endGaveUp',
        'Narrador',
        'Lívia não aceitou: "Você não é incapaz, só não conhece o relatório ainda. Vamos sentar meia hora." A tarefa saiu na semana seguinte. Você confundiu "não sei ainda" com "não sou capaz" e quase abriu mão de uma tarefa que estava ao seu alcance. Com duas semanas de casa, não conhecer o sistema é o esperado e não diz nada sobre a sua capacidade.',
      ),
      closing(
        'endLostWeek',
        'Narrador',
        'Na segunda-feira, o arquivo ainda saía vazio e você estava exausto. Lívia descobriu o tamanho do atraso com uma semana de demora e precisou se explicar ao time de produto. O atraso em si era compreensível. O que preocupou foi ela ter ficado sem informação. Esconder o problema e trabalhar à noite pareceu um esforço extra, mas tirou do time a chance de resolver em meia hora o que consumiu a sua semana.',
      ),
      closing(
        'endDented',
        'Narrador',
        "Foi desconfortável. Lívia precisou desfazer o aviso ao time de produto e disse, com calma: \"Prefiro mil vezes um 'travei' a um 'quase pronto' que não é.\" Vocês sentaram juntos e a tarefa andou. Corrigir a informação no dia seguinte limitou o estrago, mas a partir de agora ela vai conferir os seus relatos de andamento por um tempo. Confiança se recupera com vários relatos precisos em sequência.",
      ),
      closing(
        'endBroken',
        'Narrador',
        'Lívia pediu para ver o que existia antes de o ambiente "quebrar", e não havia quase nada. O atraso de uma pessoa na segunda semana seria esquecido em um mês; a desculpa inventada ficou na memória. Um time consegue planejar em torno de "estou travado". Não consegue planejar em torno de informação falsa, e a partir dali tudo o que você disser será verificado.',
      ),
    ),
  }),

  quizLesson({
    title: 'Revisão final',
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
        'Sete situações que percorrem o curso inteiro, da escolha da área ao primeiro ano de trabalho.',
      ),
      quiz({
        question:
          'Um amigo diz: "Vou estudar front-end, back-end, dados e segurança ao mesmo tempo para aumentar minhas chances." Qual é o problema desse plano?',
        options: [
          'Nenhum: quanto mais áreas, mais vagas',
          'Segurança não é uma área de tecnologia',
          'Ao dividir o tempo entre quatro áreas, ele demora a ficar pronto para as vagas de qualquer uma delas',
          'É proibido mudar de área depois de escolher',
        ],
        correct: 2,
        hint: 'Pense no que uma vaga júnior pede em uma área. Seguindo esse plano, quando o seu amigo chegaria a esse ponto?',
        explanation:
          'Cada área tem o seu núcleo de conhecimentos, e vagas júnior pedem esse núcleo. Escolher um ponto de partida concentra o esforço; trocar de área depois continua sendo possível.',
      }),
      quiz({
        kind: 'match',
        question: 'Ligue cada problema à ferramenta do curso que o resolve.',
        pairs: [
          [
            'Não sei em que etapa está cada candidatura que enviei',
            'Planilha de candidaturas',
          ],
          [
            'Não lembro o que entreguei nos últimos seis meses',
            'Registro de conquistas',
          ],
          [
            'Ninguém entende o que o meu projeto faz ao abrir o repositório',
            'README com abertura clara',
          ],
          [
            'Minhas respostas em entrevista ficam vagas e sem exemplos',
            'Histórias preparadas em STAR',
          ],
        ],
        distractors: ['Mais um curso em vídeo'],
        hint: 'Em cada problema, veja que informação falta e quem precisa dela: você, um visitante ou quem entrevista. Separe o que você enviou do que você entregou.',
        explanation:
          'Cada ferramenta ataca uma falta de informação diferente: a planilha organiza o funil, o registro guarda as suas entregas, o README explica o projeto e o STAR dá estrutura e evidência às respostas.',
      }),
      quiz({
        question:
          'Em uma entrevista ao vivo, você terminou uma solução simples que funciona e restam cinco minutos. O que fazer com eles?',
        options: [
          'Testar a solução com um exemplo e um caso de borda e comentar o que melhoraria com mais tempo',
          'Reescrever tudo de um jeito mais sofisticado',
          'Ficar em silêncio para não estragar o que já fez',
          'Pedir para encerrar a entrevista antes da hora',
        ],
        correct: 0,
        hint: 'Você já tem algo que funciona. O que ainda poderia mostrar a quem entrevista como você trabalha, sem colocar isso em risco?',
        explanation:
          'Testar mostra cuidado com o próprio trabalho, e falar das melhorias mostra que você enxerga além da primeira versão, sem arriscar o que já funciona. Reescrever em cinco minutos pode deixar você sem nenhuma solução na tela.',
      }),
      quiz({
        question:
          'Você está no segundo mês de trabalho e não entendeu uma decisão tomada em uma reunião que afeta a sua tarefa. Qual atitude combina com o que se espera de alguém no começo?',
        options: [
          'Seguir com a sua interpretação e ver o que acontece',
          'Esperar a próxima reunião, daqui a duas semanas',
          'Concluir que você não tem capacidade para acompanhar o time',
          'Perguntar ainda hoje a alguém do time, contando o que entendeu e o que ficou em aberto',
        ],
        correct: 3,
        hint: 'A decisão afeta a sua tarefa: quanto custa cada dia de dúvida? E o que um time espera de alguém no segundo mês?',
        explanation:
          'Perguntar faz parte do trabalho nos primeiros meses, e uma dúvida esclarecida cedo evita dias na direção errada. Não ter entendido uma decisão mostra que falta contexto, o que é esperado no segundo mês, e não diz nada sobre a sua capacidade.',
      }),
      quiz({
        kind: 'multiple',
        question:
          'Quais hábitos ajudam você a crescer com intenção no primeiro ano?',
        options: [
          'Anotar toda semana o que entregou e aprendeu',
          'Esperar a avaliação anual para descobrir como está indo',
          'Perguntar à liderança o que se espera de você nos próximos meses',
          'Escolher o que estudar a partir das dificuldades do trabalho',
        ],
        correct: [0, 2, 3],
        hint: 'Para cada hábito, pergunte: ele dá direção a você enquanto ainda há tempo de corrigir o rumo?',
        explanation:
          'Registro, alinhamento de expectativas e estudo ligado ao trabalho dão direção ao seu crescimento. Esperar a avaliação anual deixa você um ano inteiro sem saber o que ajustar.',
      }),
      quiz({
        question:
          'O recrutador pergunta a sua pretensão salarial e você não pesquisou nada. Qual saída é a mais segura?',
        options: [
          'Dizer o primeiro número que vier à cabeça',
          'Perguntar qual é a faixa prevista para a vaga e pedir para confirmar o seu número depois de avaliar o pacote',
          'Dizer que aceita qualquer valor',
          'Encerrar a conversa, porque a pergunta é invasiva',
        ],
        correct: 1,
        hint: 'O primeiro número dito costuma virar a referência. O que você precisaria saber antes de dizer um que consiga defender?',
        explanation:
          'Sem dados, qualquer número é um chute que vira a referência da negociação. Perguntar a faixa com educação dá a você uma informação e tempo para pesquisar. "Qualquer valor" entrega a decisão inteira ao outro lado.',
      }),
      quiz({
        question:
          'Você tem tempo para um único projeto de portfólio antes de começar a se candidatar. Qual escolha é a melhor?',
        options: [
          'Um clone completo de uma rede social, acompanhando um tutorial de 40 horas',
          'Um sistema grande, com login, pagamentos e painel administrativo, entregue no estado em que estiver',
          'Uma ferramenta pequena que resolve um problema de alguém que você conhece, terminada, publicada e com README',
          'Nenhum: currículo sem projeto basta para uma vaga júnior',
        ],
        correct: 2,
        hint: 'O que esse único projeto precisa provar a quem nunca viu você trabalhar? Veja se cada escolha provaria isso no dia da candidatura.',
        explanation:
          'Pequeno, real, terminado e explicado é o que prova que você leva algo do começo ao fim. O clone não mostra decisões suas, o sistema grande tende a ficar pela metade e, sem projeto, quem não tem experiência na área fica sem nenhuma evidência para apresentar.',
      }),
    ],
  }),

  capstone({
    title: 'Projeto final: seu plano de 90 dias para a primeira vaga',
    minutes: 15,
    practices: [
      'career.study-plan',
      'career.portfolio',
      'career.resume',
      'career.networking',
    ],
    content: [
      h2('Do curso para a sua agenda'),
      p(
        'Você conheceu o mapa da área, viu como montar a sua vitrine e como funcionam os processos seletivos. Agora transforme isso em um plano seu, para os próximos 90 dias.',
      ),
      p('O plano precisa responder a seis perguntas:'),
      ol(
        '**Área-alvo**: qual você escolheu e por quê?',
        '**Estudos**: o que vai estudar, e em que ordem?',
        '**Projeto**: qual projeto (ou quais) vai construir ou terminar e publicar?',
        '**Vitrine**: o que vai melhorar no currículo e no perfil online?',
        '**Ritmo**: quantas horas de estudo, candidaturas e ações de networking por semana?',
        '**Medição**: como e quando você vai conferir se está no caminho?',
      ),
      p('Compare dois trechos de plano:'),
      quote('**Vago:** "Vou estudar bastante e mandar muitos currículos."'),
      quote(
        '**Concreto:** "Seis horas de estudo por semana, de segunda a quinta. A partir do segundo mês, cinco candidaturas por semana, registradas na planilha. Todo domingo confiro o que cumpri."',
      ),
      tip(
        'Planeje para a sua semana real. Um plano modesto que você cumpre vale mais do que um plano heroico abandonado no décimo dia. E lembre-se: o plano controla as suas ações, e não o resultado. Não prometa a si mesmo uma data para a contratação.',
      ),
    ],
    aiPrompt: {
      promptText:
        'Escreva o seu plano para os próximos 90 dias em busca da primeira vaga: área-alvo e por quê, o que vai estudar, qual projeto vai construir ou terminar, como vai melhorar currículo e perfil, quantas candidaturas e ações de networking fará por semana e como vai medir o progresso. Mínimo de 120 palavras.',
      graderNotes:
        'Trabalho final do curso "Carreira em TI". Uma boa resposta: (1) escolhe UMA área-alvo (front-end, back-end, dados, mobile, QA, DevOps, segurança...) e justifica com gosto pessoal e/ou vagas observadas; (2) lista o que estudar em ordem coerente, fundamentos antes de frameworks; (3) descreve um ou dois projetos específicos, de escopo pequeno, com intenção de terminar, publicar e escrever o README; (4) traz ações para currículo, LinkedIn/GitHub e networking (comunidades, eventos, mensagens); (5) define metas semanais com números (horas, candidaturas, contatos); (6) explica como e quando vai conferir o progresso (revisão semanal, planilha de candidaturas). Deve ser realista para a rotina descrita pela pessoa e não prometer prazo para ser contratada. Pode ser organizada por meses ou por tópicos. Mínimo de 120 palavras.',
      passThreshold: 60,
      rubric: [
        rubric.minWords('Plano desenvolvido (120 palavras ou mais)', 120),
        rubric.any('Define uma área-alvo', [
          'front',
          'back',
          'full stack',
          'fullstack',
          'mobile',
          'dados',
          'qa',
          'testes',
          'devops',
          'infra',
          'segurança',
          'seguranca',
        ]),
        rubric.any('Inclui um projeto de portfólio', [
          'projeto',
          'portfólio',
          'portfolio',
          'aplicativo',
          'aplicação',
          'aplicacao',
          'site',
          'sistema',
        ]),
        rubric.any('Tem ritmo semanal', [
          'por semana',
          'semanal',
          'semanais',
          'toda semana',
          'cada semana',
          'por dia',
          'todo dia',
          'todos os dias',
        ]),
        rubric.any('Inclui currículo, perfil ou networking', [
          'currículo',
          'curriculo',
          'linkedin',
          'github',
          'networking',
          'comunidade',
          'evento',
          'meetup',
          'perfil',
        ]),
        rubric.llm(
          'O plano é concreto',
          'O plano traz ações específicas e verificáveis (o que estudar, qual projeto com escopo definido, números por semana para horas, candidaturas e contatos) em vez de intenções genéricas como "estudar muito" ou "fazer vários projetos"? O projeto descrito resolve um problema identificável e há intenção de terminar e publicar?',
          [
            'hora',
            'candidatura',
            'public',
            'readme',
            'termin',
            'mensag',
            'vaga',
            'fundament',
          ],
          2,
        ),
        rubric.llm(
          'O plano é realista e mensurável',
          'O plano cabe na rotina que a pessoa descreve, tem uma forma clara de medir o progresso (revisão periódica, planilha, metas conferíveis) e prevê ajustes? Penalize planos heroicos (estudar o dia inteiro, dezenas de candidaturas por dia), promessas de prazo para a contratação e a ausência de qualquer forma de acompanhamento.',
          [
            'medir',
            'revis',
            'planilha',
            'domingo',
            'meta',
            'ajust',
            'registr',
            'conferi',
          ],
          2,
        ),
      ],
      samples: {
        good: 'Área-alvo: front-end. Escolhi porque gosto de ver o resultado na tela e porque, das dez vagas júnior que li na minha região, sete pedem HTML, CSS e JavaScript.\n\nEstudos: tenho 6 horas por semana (uma hora de segunda a quinta e duas no sábado). No primeiro mês, reforço os fundamentos de JavaScript e CSS responsivo. No segundo, começo um framework, só depois de terminar o projeto abaixo.\n\nProjeto: terminar e publicar a agenda de horários que comecei para o salão da minha tia. Escopo: ver horários livres, marcar e cancelar. Escrevo o README com imagem e link até o fim do primeiro mês.\n\nVitrine: refazer meu currículo em uma página, com a seção de projetos e minha experiência em atendimento reescrita com resultados. Atualizar o título do LinkedIn e fixar dois repositórios no GitHub.\n\nRitmo: a partir do segundo mês, 5 candidaturas por semana, registradas em uma planilha, e 2 ações de networking por semana: uma mensagem para alguém da área e uma resposta a dúvidas na comunidade de front-end que acompanho.\n\nComo vou medir: todo domingo faço uma revisão de 15 minutos: horas estudadas, candidaturas enviadas, respostas recebidas. Se em um mês não tiver nenhuma conversa com RH, ajusto o currículo antes de enviar mais.',
        weak: 'Quero ser programador e vou estudar muito todos os dias até conseguir uma vaga. Vou fazer vários projetos e mandar currículo para todas as empresas que encontrar. Tenho certeza de que em três meses estarei contratado.',
      },
    },
  }),
);

export default course({
  slug: 'tech-career',
  title: 'Carreira em TI: da Primeira Vaga ao Primeiro Ano',
  description:
    'Um guia honesto para conquistar a primeira vaga em desenvolvimento e começar bem. Entenda as áreas e os níveis, monte um plano de estudos, um portfólio e um currículo que mostram o que você sabe, treine entrevistas e negociação em simulações e chegue preparado aos seus primeiros 90 dias de trabalho.',
  difficulty: 1,
  categories: ['career'],
  audience:
    'Estudantes e pessoas em transição de carreira que buscam a primeira vaga em desenvolvimento de software, e quem está no primeiro ano de trabalho na área. Não exige experiência profissional em tecnologia.',
  outcomes: [
    'Escolher uma área de partida e montar um plano de estudos com metas semanais verificáveis.',
    'Montar um portfólio enxuto, com README, currículo de uma página e perfil online que mostram o que você sabe fazer.',
    'Organizar as candidaturas e responder a entrevistas comportamentais com o método STAR.',
    'Conduzir uma entrevista técnica pensando em voz alta, mesmo quando travar.',
    'Avaliar uma proposta pelo pacote completo e negociar com educação e dados.',
    'Atravessar os primeiros 90 dias de trabalho com entregas pequenas, expectativas alinhadas e hábitos de crescimento.',
  ],
  modules: [mapaDaArea, suaVitrine, processoSeletivo, primeiros90Dias],
});
