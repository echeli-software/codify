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
  reading,
  rubric,
  scenario,
  scenarioLesson,
  table,
  tip,
  ul,
  warn,
} from '../../lib/blocks.mjs';

// ─── Módulo 1 — Controle de versão do zero ─────────────────────────────────

const controleDeVersao = module(
  'Controle de versão do zero',
  'Por que versionar, como o Git organiza o seu projeto e o ciclo que você vai repetir todo dia: editar, preparar, commitar e conferir o histórico.',

  reading({
    title: 'Por que versionar código',
    minutes: 5,
    teaches: ['git.version-control'],
    content: [
      h2('A pasta que todo mundo já teve'),
      p(
        'Você está fazendo o trabalho final da disciplina. Na sexta, com medo de estragar o que funciona, compacta tudo em `projeto_final.zip`. No sábado nasce o `projeto_final_v2.zip`. No domingo à noite, o `projeto_final_v2_agora_vai.zip`.',
      ),
      p(
        'Na segunda, o login parou de funcionar e ninguém sabe dizer em qual zip ele ainda estava certo, nem o que mudou de um para o outro. Para piorar, sua colega mexeu no mesmo arquivo e mandou a versão dela pelo WhatsApp.',
      ),
      h2('O que um controle de versão resolve'),
      p(
        'Um **sistema de controle de versão** guarda a evolução do projeto para você. Em vez de cópias da pasta, ele registra cada mudança, com data, autor e uma explicação. Isso dá três coisas que o zip não dá:',
      ),
      ul(
        '**Histórico**: dá para ver o que mudou, quando, por quem e por quê.',
        '**Voltar no tempo**: se algo quebrou, você recupera a versão de ontem, de um arquivo ou do projeto inteiro.',
        '**Trabalho em paralelo**: duas pessoas alteram o mesmo projeto ao mesmo tempo e depois juntam o resultado, sem uma apagar o trabalho da outra.',
      ),
      h2('Git não é GitHub'),
      p(
        'O **Git** é o controle de versão mais usado do mundo. É um programa que roda **no seu computador**, funciona sem internet e não exige conta em lugar nenhum.',
      ),
      p(
        'O **GitHub** é um site que hospeda projetos versionados com Git, para você guardar uma cópia fora da sua máquina e trabalhar em equipe. Existem outros parecidos, como GitLab e Bitbucket. Dá para usar Git sem GitHub; o contrário não faz sentido.',
      ),
      p('Para conferir se o Git está instalado, abra o terminal e rode:'),
      code(
        'bash',
        `git --version
git version 2.47.0`,
      ),
      info(
        'Se aparecer um número de versão, está tudo pronto. Se o comando não for reconhecido, instale o Git pelo site oficial, git-scm.com, antes de continuar.',
      ),
      quiz({
        question:
          'Qual frase descreve corretamente a relação entre Git e GitHub?',
        options: [
          'São dois nomes para o mesmo programa',
          'O Git é a versão antiga do GitHub',
          'O Git é o programa de controle de versão; o GitHub é um site que hospeda projetos que usam Git',
          'O Git só funciona se você estiver conectado ao GitHub',
        ],
        correct: 2,
        hint: 'Pense em onde cada um dos dois roda e no que você ainda conseguiria fazer com a internet desligada.',
        explanation:
          'O Git roda na sua máquina e guarda o histórico sozinho, até sem internet. O GitHub é um serviço construído em volta dele, para hospedar e compartilhar esses projetos.',
      }),
      quiz({
        kind: 'multiple',
        question:
          'Quais destes problemas da pasta cheia de zips um controle de versão resolve?',
        options: [
          'Descobrir o que mudou entre duas versões',
          'Recuperar uma versão anterior que funcionava',
          'Escrever o código mais rápido',
          'Juntar o trabalho de duas pessoas no mesmo projeto',
        ],
        correct: [0, 1, 3],
        hint: 'Para cada item, pergunte: um registro de cada mudança, com data e autor, ajudaria nisso?',
        explanation:
          'Histórico, volta no tempo e trabalho em paralelo são o que o controle de versão entrega. Ele não escreve código por você: só garante que nada do que foi registrado se perca.',
      }),
    ],
  }),

  reading({
    title: 'Repositório e as três áreas',
    minutes: 6,
    teaches: ['git.areas'],
    requires: ['git.version-control'],
    content: [
      h2('Transformando uma pasta em repositório'),
      p(
        'Imagine uma pasta `lista-de-compras` com um único arquivo, `index.html`. Para o Git começar a cuidar dela, entre na pasta pelo terminal e rode:',
      ),
      code(
        'bash',
        `git init
Initialized empty Git repository in /home/ana/lista-de-compras/.git/`,
      ),
      p(
        'O comando cria uma pasta oculta chamada `.git`. É nela que o histórico fica guardado. A partir de agora, `lista-de-compras` é um **repositório**. Seus arquivos continuam exatamente onde estavam.',
      ),
      h2('As três áreas'),
      p(
        'Pense em alguém que vende pela internet e embala os pedidos em casa. Os produtos ficam espalhados na mesa. O que vai no próximo envio é colocado em uma caixa aberta. Quando a caixa está certa, ela é lacrada, etiquetada e vai para a prateleira. O Git trabalha do mesmo jeito:',
      ),
      table(
        ['Área', 'Na analogia', 'O que é'],
        [
          '**Working directory**',
          'A mesa',
          'A pasta do projeto, com os arquivos que você edita',
        ],
        [
          '**Staging area**',
          'A caixa aberta',
          'As mudanças escolhidas para entrar no próximo registro',
        ],
        [
          '**Repositório**',
          'A prateleira',
          'O histórico já gravado, dentro de `.git`',
        ],
      ),
      p(
        'A área do meio parece burocracia, mas é ela que deixa você escolher: de cinco arquivos alterados, registrar só os dois que pertencem à mesma ideia.',
      ),
      h2('git status: onde está cada coisa'),
      p('O comando que você mais vai digitar é o que mostra a situação atual:'),
      code(
        'bash',
        `git status
On branch main

No commits yet

Untracked files:
  (use "git add <file>..." to include in what will be committed)
        index.html

nothing added to commit but untracked files present (use "git add" to track)`,
      ),
      p(
        '**Untracked** quer dizer que o arquivo está na mesa, mas o Git ainda não o acompanha. O próprio `git status` costuma sugerir o próximo comando, então vale ler a saída inteira. A primeira linha fala de *branch*, assunto do próximo módulo.',
      ),
      tip(
        'Rode `git status` antes e depois de qualquer comando do Git. Ele não altera nada e evita a maior parte dos sustos.',
      ),
      quiz({
        kind: 'match',
        question: 'Ligue cada área do Git ao que ela guarda.',
        pairs: [
          ['Working directory', 'Os arquivos como estão agora na pasta'],
          ['Staging area', 'As mudanças separadas para o próximo registro'],
          ['Repositório', 'O histórico gravado dentro de .git'],
        ],
        distractors: ['Uma cópia do projeto no site do GitHub'],
        hint: 'Siga o caminho de uma edição: onde ela nasce, onde ela espera e onde fica guardada de vez?',
        explanation:
          'Você edita no working directory, escolhe o que entra na staging area e grava no repositório. As três áreas ficam na sua máquina; o GitHub não participa desse ciclo.',
      }),
      quiz({
        question:
          'O que acontece com os arquivos da pasta quando você roda `git init`?',
        options: [
          'Nada muda neles; o Git apenas cria a pasta oculta `.git` para guardar o histórico',
          'Eles são enviados para o GitHub',
          'Eles são movidos para dentro da pasta `.git`',
          'Eles passam a ser acompanhados e registrados automaticamente a cada vez que você salva',
        ],
        correct: 0,
        hint: 'Imagine rodar git status logo depois do git init. Onde os arquivos estariam e em qual lista apareceriam?',
        explanation:
          '`git init` só prepara o repositório. Os arquivos continuam no lugar e aparecem como untracked: o Git só registra o que você mandar registrar.',
      }),
    ],
  }),

  reading({
    title: 'Seu primeiro commit',
    minutes: 6,
    teaches: ['git.commit'],
    requires: ['git.areas'],
    content: [
      h2('Antes de tudo: quem é você'),
      p(
        'Todo registro no Git leva o nome de quem fez. Configure isso uma única vez por computador:',
      ),
      code(
        'bash',
        `git config --global user.name "Ana Souza"
git config --global user.email "ana@exemplo.com"`,
      ),
      h2('Da mesa para a caixa: git add'),
      p(
        'O `index.html` da lista de compras ainda está untracked. Para colocá-lo na staging area:',
      ),
      code(
        'bash',
        `git add index.html
git status
On branch main

No commits yet

Changes to be committed:
  (use "git rm --cached <file>..." to unstage)
        new file:   index.html`,
      ),
      h2('Lacrando a caixa: git commit'),
      code(
        'bash',
        `git commit -m "Adiciona página inicial da lista de compras"
[main (root-commit) 3f2a9c1] Adiciona página inicial da lista de compras
 1 file changed, 12 insertions(+)
 create mode 100644 index.html`,
      ),
      p(
        'Um **commit** é uma foto do projeto inteiro naquele momento, acompanhada de uma **mensagem** (o texto depois de `-m`), do **autor** e da data. Cada commit aponta para o anterior, e essa corrente de fotos é o histórico.',
      ),
      h2('O ciclo se repete'),
      p(
        'Depois do commit, a mesa e a prateleira estão iguais. Ao editar o arquivo de novo, o `git status` passa a mostrá-lo como **modified**, e a mudança só entra no próximo commit se você rodar `git add` outra vez.',
      ),
      warn(
        'O `git add` copia para a staging area a versão do arquivo **naquele instante**. Se você editar o arquivo depois do `add`, a edição nova fica de fora do commit até um novo `add`.',
      ),
      p(
        'Para preparar tudo o que mudou na pasta atual de uma vez, existe o `git add .` (com um ponto no final). É prático, mas confira o `git status` antes para não levar junto o que não devia.',
      ),
      h2('Commits pequenos'),
      p(
        'Faça um commit para cada ideia completa: "adiciona campo de quantidade", "corrige título da página". Commits pequenos são fáceis de entender, de revisar e de desfazer. Um commit gigante de fim de dia mistura tudo e não ajuda ninguém, nem você daqui a um mês.',
      ),
      quiz({
        question:
          'Você alterou `index.html` e `estilo.css`, rodou `git add index.html` e depois `git commit -m "Ajusta título"`. O que o commit registra de novo?',
        options: [
          'As mudanças dos dois arquivos, porque o commit sempre leva tudo o que foi alterado',
          'Só a mudança de `index.html`; a de `estilo.css` continua na pasta, fora do histórico',
          'Nenhuma mudança, porque faltou adicionar o segundo arquivo',
          'Só a mudança de `estilo.css`, que ficou para trás',
        ],
        correct: 1,
        hint: 'O commit é montado a partir de uma só das três áreas. Qual delas, e o que havia nela quando você rodou git commit?',
        explanation:
          'O commit grava o que está na staging area, e só `index.html` foi colocado lá. A mudança de `estilo.css` não se perde: continua como modified, esperando um `git add`.',
      }),
      quiz({
        question:
          'Você rodou `git add lista.js`, depois corrigiu mais uma linha de `lista.js` e fez o commit sem outro `add`. Qual versão do arquivo entrou no commit?',
        options: [
          'A versão mais recente, com a linha corrigida',
          'Nenhuma: o Git recusa o commit quando o arquivo mudou',
          'As duas versões, uma em cada commit',
          'A versão do momento do `git add`, sem a última correção',
        ],
        correct: 3,
        hint: 'Coloque as três ações em uma linha do tempo. O git add guarda um atalho para o arquivo ou uma cópia dele?',
        explanation:
          'A staging area guarda uma cópia do arquivo feita na hora do `add`. A correção posterior ficou só no working directory; o `git status` mostraria o mesmo arquivo como preparado e como modificado ao mesmo tempo.',
      }),
    ],
  }),

  reading({
    title: 'Lendo o histórico',
    minutes: 6,
    teaches: ['git.history'],
    requires: ['git.commit'],
    content: [
      h2('O que já foi feito aqui?'),
      p(
        'Alguns commits depois, você quer rever o caminho do projeto. O `git log` lista os commits com autor, data e mensagem. Na maior parte das vezes a versão resumida basta:',
      ),
      code(
        'bash',
        `git log --oneline
9b1d4e7 Adiciona campo de quantidade
c81a0f2 Corrige título da página
3f2a9c1 Adiciona página inicial da lista de compras`,
      ),
      p(
        'O commit mais recente vem primeiro. O código no início de cada linha é o **hash**: a identidade do commit, calculada a partir do seu conteúdo. O hash completo tem 40 caracteres, mas os 7 primeiros costumam ser suficientes para apontar um commit em qualquer comando.',
      ),
      h2('O que eu mudei desde então?'),
      p(
        'O `git diff` mostra, linha por linha, o que você alterou no working directory e **ainda não colocou** na staging area:',
      ),
      code(
        'diff',
        `diff --git a/index.html b/index.html
index 5d3c1a2..8e4f7b9 100644
--- a/index.html
+++ b/index.html
@@ -5,3 +5,4 @@
   <ul>
     <li>Arroz</li>
+    <li>Feijão</li>
   </ul>`,
      ),
      ul(
        'Linhas com `+` foram adicionadas; linhas com `-` foram removidas.',
        'Linhas sem sinal são contexto, para você se localizar.',
        'Uma linha alterada aparece como uma remoção seguida de uma adição.',
      ),
      p(
        'Para ver o que **já está** na staging area, esperando o commit, use `git diff --staged`.',
      ),
      h2('O que este commit fez?'),
      p(
        'O `git show` seguido de um hash exibe os dados daquele commit e o diff que ele introduziu:',
      ),
      code('bash', 'git show c81a0f2'),
      tip(
        'Quando a saída é longa, o Git abre um leitor de páginas. Use as setas para rolar e a tecla `q` para sair.',
      ),
      quiz({
        question:
          'Você editou dois arquivos e rodou `git add .`. Em seguida, rodou `git diff` e não apareceu nada. Por quê?',
        options: [
          'Porque o `git add .` desfez as edições',
          'Porque o `git diff` só funciona depois do primeiro commit do dia',
          'Porque o `git diff` puro mostra apenas o que ainda não foi para a staging area, e tudo já está lá',
          'Porque as mudanças já foram gravadas no histórico',
        ],
        correct: 2,
        hint: 'O git diff compara duas áreas. Quais são elas, e o que cada uma contém depois do git add .?',
        explanation:
          'Depois do `add`, o working directory e a staging area estão iguais, então não há diferença a mostrar. As mudanças ainda não viraram commit: para vê-las, use `git diff --staged`.',
      }),
      quiz({
        kind: 'match',
        question: 'Ligue cada pergunta ao comando que responde.',
        pairs: [
          ['Quais foram os últimos commits?', 'git log --oneline'],
          ['O que mudei e ainda não preparei?', 'git diff'],
          ['O que vai entrar no próximo commit?', 'git diff --staged'],
          ['O que o commit c81a0f2 alterou?', 'git show c81a0f2'],
        ],
        hint: 'Cada pergunta trata de uma lista, de um único commit ou de uma comparação? Nas comparações, descubra quais são as duas áreas envolvidas.',
        explanation:
          '`log` lista commits, `diff` compara o que está na pasta com o que está preparado, `diff --staged` compara o que está preparado com o último commit, e `show` detalha um commit específico.',
      }),
    ],
  }),

  quizLesson({
    title: 'Revisão: o ciclo básico',
    minutes: 6,
    practices: ['git.areas', 'git.commit', 'git.history'],
    content: [
      p(
        'Seis perguntas sobre o ciclo que você vai repetir muitas vezes por dia. Em cada uma, imagine onde a mudança está: na pasta, na staging area ou no histórico.',
      ),
      quiz({
        kind: 'order',
        question:
          'Você vai corrigir um erro de digitação em um projeto que já tem commits. Coloque os passos em ordem.',
        options: [
          'Editar o arquivo e salvar',
          'Rodar `git status` para conferir o que mudou',
          'Rodar `git add` no arquivo corrigido',
          'Rodar `git commit -m` com uma mensagem',
          'Rodar `git log --oneline` para confirmar o novo commit',
        ],
        hint: 'Acompanhe a mudança pelas três áreas. Uma conferência só faz sentido quando já existe algo para ela mostrar.',
        explanation:
          'A mudança nasce no working directory, passa pela staging area com o `add` e só então é gravada pelo `commit`. O `status` antes e o `log` depois são as conferências que evitam surpresas.',
      }),
      quiz({
        kind: 'match',
        question: 'Ligue cada comando ao que ele faz.',
        pairs: [
          ['git init', 'Transforma a pasta atual em um repositório'],
          ['git status', 'Mostra em que área está cada mudança'],
          ['git add', 'Copia mudanças para a staging area'],
          ['git commit -m', 'Grava no histórico o que está preparado'],
        ],
        distractors: ['Envia o projeto para o GitHub'],
        hint: 'Para cada comando, pergunte se ele altera alguma coisa e, se altera, qual área fica diferente depois.',
        explanation:
          'Nenhum desses quatro comandos usa internet: todos trabalham no repositório local. Enviar para o GitHub é outro passo, que você vê no módulo 3.',
      }),
      quiz({
        question:
          'O `git status` mostra `notas.txt` em "Untracked files". O que isso significa?',
        options: [
          'O arquivo foi apagado do histórico',
          'O arquivo está preparado para o próximo commit',
          'O arquivo tem um erro que impede o commit',
          'O arquivo existe na pasta, mas o Git ainda não o acompanha',
        ],
        correct: 3,
        hint: 'Imagine que você acabou de criar um arquivo e não rodou nenhum outro comando com ele. Como o git status o listaria?',
        explanation:
          'Untracked é um arquivo que nunca passou por `git add`. Ele não faz parte de nenhum commit e só entra no histórico quando você o adicionar.',
      }),
      code(
        'bash',
        `git log --oneline
a41c9d0 Remove item duplicado
77e2b15 Adiciona botão de limpar lista
3f2a9c1 Adiciona página inicial da lista de compras`,
      ),
      quiz({
        question: 'No histórico acima, qual é o commit mais recente?',
        options: [
          '`a41c9d0`, porque o log mostra os commits do mais novo para o mais antigo',
          '`3f2a9c1`, porque o log segue a ordem em que os commits foram criados',
          '`77e2b15`, porque o hash dele começa com o maior número',
          'Não dá para saber sem ver as datas',
        ],
        correct: 0,
        hint: 'Leia as mensagens: uma delas descreve o começo do projeto. Em que posição da lista ela está?',
        explanation:
          'O `git log` começa pelo commit mais recente e desce até o primeiro. O hash é uma identidade calculada a partir do conteúdo e não indica ordem.',
      }),
      quiz({
        kind: 'multiple',
        question: 'O que um commit guarda?',
        options: [
          'Uma foto do projeto naquele momento',
          'A mensagem escrita por quem commitou',
          'O autor e a data',
          'As mudanças que ficaram fora da staging area',
        ],
        correct: [0, 1, 2],
        hint: 'Pense no que você separa, no que você digita e no que o Git preenche sozinho. Cada item vem de um desses lugares?',
        explanation:
          'Um commit é a foto do que estava preparado, com mensagem, autor e data. O que não passou pelo `git add` fica de fora e continua só na sua pasta.',
      }),
      quiz({
        question:
          'Você quer revisar exatamente o que vai entrar no commit que está prestes a fazer. Qual comando usar?',
        options: [
          '`git log --oneline`',
          '`git diff --staged`',
          '`git init`',
          '`git show`',
        ],
        correct: 1,
        hint: 'Esse commit ainda não existe, então o conteúdo dele está esperando em uma das áreas. Qual comando olha para essa área?',
        explanation:
          '`git diff --staged` compara a staging area com o último commit, ou seja, mostra o conteúdo do commit que você está montando. O `git show` sem hash mostra o último commit já feito.',
      }),
    ],
  }),
);

// ─── Módulo 2 — Ramificações e desfazer ────────────────────────────────────

const ramificacoes = module(
  'Ramificações e desfazer',
  'Branches para experimentar sem medo, merge para juntar o trabalho, conflitos resolvidos com calma e os comandos certos para desfazer cada tipo de erro.',

  reading({
    title: 'Branches: linhas do tempo paralelas',
    minutes: 6,
    teaches: ['git.branch'],
    requires: ['git.commit'],
    content: [
      h2('Experimentar sem quebrar'),
      p(
        'A lista de compras funciona e seus amigos já usam. Você quer testar um layout novo, que vai levar alguns dias e pode dar errado. Se fizer isso direto na versão que funciona, ela fica quebrada no meio do caminho.',
      ),
      p(
        'Uma **branch** (ramificação) é uma linha do tempo paralela: você cria uma, faz commits nela e a linha principal continua intacta. A linha principal se chama `main`.',
      ),
      h2('Criando e trocando'),
      code(
        'bash',
        `git switch -c novo-layout
Switched to a new branch 'novo-layout'

git branch
  main
* novo-layout`,
      ),
      ul(
        '`git switch -c nome` cria a branch a partir de onde você está e já muda para ela.',
        '`git branch` lista as branches; o asterisco marca a atual.',
        '`git switch main` volta para a principal.',
      ),
      p(
        'Ao trocar de branch, os arquivos da pasta mudam para refletir aquela linha do tempo. O layout novo some quando você volta para a `main` e reaparece quando retorna para `novo-layout`.',
      ),
      h2('Uma branch é só uma etiqueta'),
      p(
        'Por dentro, uma branch é uma etiqueta colada em um commit. Quando você faz um commit, a etiqueta da branch atual avança para ele; as outras ficam onde estavam. Por isso criar uma branch é instantâneo: nada é copiado.',
      ),
      p(
        'E como o Git sabe qual é a atual? Por um marcador chamado **HEAD**, o "você está aqui" do repositório. O log mostra os dois:',
      ),
      code(
        'bash',
        `git log --oneline
e5a7d10 (HEAD -> novo-layout) Troca cores do cabeçalho
9b1d4e7 (main) Adiciona campo de quantidade
c81a0f2 Corrige título da página`,
      ),
      h2('Por que não trabalhar direto na main'),
      p(
        'A `main` é a versão em que todos confiam. Com cada tarefa em sua branch, a principal continua funcionando, você pode largar um experimento sem deixar rastro e consegue pausar uma tarefa para cuidar de outra.',
      ),
      info(
        'Em tutoriais antigos você vai ver `git checkout -b nome` e `git checkout main`. Fazem o mesmo que `git switch -c nome` e `git switch main`. Outra herança: se a sua principal se chamar `master`, rode `git branch -M main` para renomeá-la.',
      ),
      quiz({
        question:
          'Você está na `main`, roda `git switch -c teste` e faz um commit. Para qual commit a `main` aponta agora?',
        options: [
          'Para o commit novo, porque `teste` nasceu da `main`',
          'Para o mesmo commit de antes; só a etiqueta `teste` avançou',
          'Para nenhum, porque a `main` fica bloqueada enquanto existir outra branch',
          'Para o primeiro commit do repositório',
        ],
        correct: 1,
        hint: 'Uma branch é uma etiqueta em um commit. Para qual etiqueta o HEAD apontava no momento em que você fez o commit?',
        explanation:
          'O commit move apenas a branch em que você está, aquela para a qual o HEAD aponta. A `main` continua no commit em que estava quando você saiu dela.',
      }),
      quiz({
        question: 'O que é o HEAD?',
        options: [
          'O primeiro commit do repositório',
          'A branch mais importante do projeto',
          'A cópia do repositório no GitHub',
          'O marcador que indica em qual branch (e commit) você está agora',
        ],
        correct: 3,
        hint: 'Lembre da saída do log, em que HEAD aparece ao lado de um nome. O que muda ali quando você roda git switch?',
        explanation:
          'O HEAD é o "você está aqui". Ele aponta para a branch atual, e é por ele que o Git sabe qual etiqueta avançar quando você faz um commit.',
      }),
    ],
  }),

  reading({
    title: 'Juntando o trabalho com merge',
    minutes: 6,
    teaches: ['git.merge'],
    requires: ['git.branch'],
    content: [
      h2('O layout ficou pronto'),
      p(
        'A branch `novo-layout` tem dois commits e o resultado ficou bom. Falta levar esse trabalho para a `main`. Isso é o **merge**. A regra para não se confundir: você fica na branch que vai **receber** e diz de qual branch o trabalho vem.',
      ),
      code(
        'bash',
        `git switch main
git merge novo-layout
Updating 9b1d4e7..e5a7d10
Fast-forward
 estilo.css | 24 ++++++++++++++++++++++++
 1 file changed, 24 insertions(+)`,
      ),
      h2('Fast-forward: só avançar a etiqueta'),
      p(
        'Repare na palavra **Fast-forward**. Desde que você criou `novo-layout`, a `main` não ganhou commit nenhum. Não havia o que combinar: bastou o Git avançar a etiqueta `main` até o último commit da outra branch. O histórico continua uma linha reta.',
      ),
      h2('Merge commit: juntar dois caminhos'),
      p(
        'Agora imagine que, enquanto o layout era feito, você voltou à `main` e commitou uma correção urgente. As duas branches têm commits que a outra não tem. Nesse caso o Git combina as duas e cria um **merge commit**, um commit com dois pais, que marca o ponto em que os caminhos se encontraram.',
      ),
      code(
        'bash',
        `git merge novo-layout
Merge made by the 'ort' strategy.
 estilo.css | 24 ++++++++++++++++++++++++
 1 file changed, 24 insertions(+)`,
      ),
      p(
        'Antes de criar o merge commit, o Git abre o editor com uma mensagem pronta; basta salvar e fechar. Para enxergar os caminhos se encontrando, rode `git log --oneline --graph`.',
      ),
      h2('Apagando a branch depois'),
      p(
        'Com o trabalho na `main`, a etiqueta `novo-layout` não serve mais. Apagar a branch remove só a etiqueta; os commits já fazem parte da principal.',
      ),
      code(
        'bash',
        `git branch -d novo-layout
Deleted branch novo-layout (was e5a7d10).`,
      ),
      tip(
        'O `-d` minúsculo é seguro: ele se recusa a apagar uma branch cujo trabalho ainda não foi mesclado. Para descartar de propósito um experimento que não deu certo, use `-D` maiúsculo.',
      ),
      quiz({
        question:
          'Você criou a branch `rodape` a partir da `main`, fez três commits nela e a `main` não mudou nesse período. O que `git merge rodape`, rodado na `main`, faz?',
        options: [
          'Um fast-forward: a etiqueta `main` avança até o último commit de `rodape`, sem commit novo',
          'Cria um merge commit com dois pais',
          'Apaga a branch `rodape` e copia os arquivos',
          'Falha, porque a `main` precisa ter commits novos para aceitar o merge',
        ],
        correct: 0,
        hint: 'Desenhe as duas branches a partir do ponto em que se separaram. Existe algo na main que rodape não tenha?',
        explanation:
          'Sem commits novos na `main`, não há dois caminhos para combinar. O Git só move a etiqueta para a frente. O merge commit aparece quando as duas branches avançaram.',
      }),
      quiz({
        question:
          'Você quer levar o trabalho da branch `login` para a `main`. O que fazer?',
        options: [
          'Ficar em `login` e rodar `git merge main`',
          'Ficar em `login` e rodar `git branch -d main`',
          'Ir para a `main` com `git switch main` e rodar `git merge login`',
          'Rodar `git switch -c main` para recriar a principal',
        ],
        correct: 2,
        hint: 'O merge altera só uma das duas branches. É a que você cita no comando ou aquela em que você está?',
        explanation:
          'O merge altera a branch em que você está. Para a `main` receber o trabalho, é nela que você precisa estar. `git merge main` dentro de `login` faria o contrário: traria a `main` para `login`.',
      }),
    ],
  }),

  reading({
    title: 'Conflitos sem pânico',
    minutes: 7,
    teaches: ['git.conflicts'],
    requires: ['git.merge'],
    content: [
      h2('Quando o Git pede a sua ajuda'),
      p(
        'Na branch `novo-titulo` você trocou o título da página. Na `main`, sem lembrar disso, mexeu no mesmo título de outro jeito. Na hora do merge:',
      ),
      code(
        'bash',
        `git merge novo-titulo
Auto-merging index.html
CONFLICT (content): Merge conflict in index.html
Automatic merge failed; fix conflicts and then commit the result.`,
      ),
      p(
        'Isso é um **conflito**. Não é um erro seu nem um defeito do Git. Quando as branches mudam arquivos diferentes, ou trechos diferentes do mesmo arquivo, o Git combina tudo sozinho. Quando as duas mudam **as mesmas linhas**, ele não tem como adivinhar qual versão vale e passa a decisão para você.',
      ),
      h2('Lendo os marcadores'),
      p(
        'O Git para o merge no meio e marca o trecho disputado dentro do arquivo:',
      ),
      code(
        'text',
        `<<<<<<< HEAD
    <h1>Lista de compras da semana</h1>
=======
    <h1>Minha lista de compras</h1>
>>>>>>> novo-titulo`,
      ),
      ul(
        'Entre `<<<<<<< HEAD` e `=======` está a versão da branch em que você está (aqui, a `main`).',
        'Entre `=======` e `>>>>>>> novo-titulo` está a versão que vem da outra branch.',
      ),
      h2('Resolvendo'),
      ol(
        'Rode `git status`: os arquivos em conflito aparecem como *both modified*.',
        'Abra cada um e deixe o trecho como ele deve ficar: um lado, o outro ou uma combinação dos dois.',
        'Apague as três linhas de marcadores.',
        'Rode `git add` no arquivo para avisar que ele está resolvido.',
        'Rode `git commit` para concluir o merge; a mensagem já vem preenchida.',
      ),
      warn(
        'Resolver não é escolher um lado no automático. Entenda o que cada versão queria fazer, e teste o resultado antes do commit. Marcadores esquecidos no arquivo quebram o código.',
      ),
      h2('A saída de emergência'),
      p(
        'Se o conflito apareceu em má hora, ou você se perdeu na resolução, dá para desistir do merge e voltar ao estado de antes:',
      ),
      code('bash', 'git merge --abort'),
      p(
        'Nada se perde: as duas branches ficam como estavam e você tenta de novo depois.',
      ),
      quiz({
        question: 'Em qual situação o Git gera um conflito no merge?',
        options: [
          'Sempre que as duas branches têm commits novos',
          'Quando uma branch criou um arquivo que a outra não tem',
          'Quando as branches alteraram arquivos diferentes',
          'Quando as duas branches alteraram as mesmas linhas do mesmo arquivo de formas diferentes',
        ],
        correct: 3,
        hint: 'O Git combina a maioria das mudanças sozinho. Em cada situação, pergunte se ele teria que adivinhar o que você quer.',
        explanation:
          'Mudanças em arquivos ou trechos diferentes são combinadas automaticamente. O conflito só aparece quando há duas versões para o mesmo trecho e o Git não tem como decidir qual é a certa.',
      }),
      quiz({
        kind: 'order',
        question:
          'O merge parou com um conflito em `index.html`. Coloque os passos da resolução em ordem.',
        options: [
          'Rodar `git status` para ver quais arquivos estão em conflito',
          'Editar o arquivo, deixar o trecho final e apagar os marcadores',
          'Rodar `git add index.html`',
          'Rodar `git commit` para concluir o merge',
        ],
        hint: 'Um destes comandos avisa ao Git que o arquivo está resolvido. O que precisa ser verdade antes desse aviso, e o que depende dele?',
        explanation:
          'O `add` é o aviso de que o arquivo está resolvido, então só vem depois da edição. O `commit` final cria o merge commit que ficou pendente quando o Git parou.',
      }),
    ],
  }),

  reading({
    title: 'Desfazendo coisas',
    minutes: 7,
    teaches: ['git.undo'],
    requires: ['git.history'],
    content: [
      h2('Primeiro: o erro está em qual área?'),
      p(
        'Uma hora você vai editar o arquivo errado, preparar o que não devia ou commitar com a mensagem trocada. O comando para desfazer depende de onde o erro está.',
      ),
      table(
        ['Situação', 'Comando', 'O que acontece'],
        [
          'Editei um arquivo e quero jogar a edição fora',
          '`git restore arquivo`',
          'O arquivo volta ao que estava. A edição se perde de vez',
        ],
        [
          'Rodei `git add` no arquivo errado',
          '`git restore --staged arquivo`',
          'Sai da staging area; a edição continua na pasta',
        ],
        [
          'Errei a mensagem ou esqueci um arquivo no último commit',
          '`git commit --amend`',
          'Troca o último commit por um novo, corrigido',
        ],
      ),
      p(
        'Para incluir um arquivo esquecido, rode `git add` nele e depois `git commit --amend`. O commit corrigido ganha **outro hash**: para o Git, é um commit diferente.',
      ),
      h2('Desfazer um commit: revert ou reset'),
      p(
        'Para commits que já estão no histórico há dois caminhos bem diferentes.',
      ),
      p(
        'O `git revert` cria um **commit novo** que faz o inverso do commit indicado. Nada é apagado: o histórico mostra o erro e a correção.',
      ),
      code('bash', 'git revert 9b1d4e7'),
      p(
        'O `git reset` **move a etiqueta** da branch atual para trás, como se os últimos commits não tivessem existido. `HEAD~1` significa "um commit antes do atual"; `HEAD~2`, dois antes.',
      ),
      code(
        'bash',
        `git reset --soft HEAD~1   # desfaz o commit, mantém as mudanças preparadas
git reset --hard HEAD~1   # desfaz o commit e descarta as mudanças`,
      ),
      warn(
        'O `--hard` também apaga edições que ainda não foram commitadas, e essas não têm volta. Rode `git status` antes.',
      ),
      h2('A regra que evita dor de cabeça'),
      p(
        '`--amend` e `reset` **reescrevem o histórico**. Em commits que só existem na sua máquina, isso é inofensivo. Em commits que outras pessoas já receberam, é um problema: o histórico delas passa a não bater com o seu.',
      ),
      p(
        'Por isso: **não reescreva histórico que já foi compartilhado**. Se o commit já saiu da sua máquina, desfaça com `git revert`.',
      ),
      quiz({
        kind: 'match',
        question: 'Ligue cada situação ao comando adequado.',
        pairs: [
          [
            'Quero descartar a edição de um arquivo que ainda não preparei',
            'git restore arquivo',
          ],
          [
            'Preparei um arquivo por engano, mas quero manter a edição',
            'git restore --staged arquivo',
          ],
          [
            'A mensagem do commit que acabei de fazer saiu errada',
            'git commit --amend',
          ],
          [
            'Um commit que a equipe já recebeu precisa ser desfeito',
            'git revert',
          ],
        ],
        distractors: ['git init'],
        hint: 'Em cada situação, pergunte onde o erro está agora (pasta, staging area ou histórico) e se mais alguém já o recebeu.',
        explanation:
          '`restore` cuida da pasta e da staging area. `--amend` conserta o último commit enquanto ele é só seu. Para o que já foi compartilhado, o `revert` desfaz sem reescrever o histórico de ninguém.',
      }),
      quiz({
        question:
          'Você rodou `git restore --staged notas.txt`. O que aconteceu com as edições que tinha feito em `notas.txt`?',
        options: [
          'Foram descartadas, e o arquivo voltou ao último commit',
          'Continuam no arquivo; ele só saiu da staging area',
          'Foram gravadas em um commit novo',
          'Foram movidas para outra branch',
        ],
        correct: 1,
        hint: 'Sua edição estava em duas áreas ao mesmo tempo. Qual delas a opção --staged indica, e o que acontece com a outra?',
        explanation:
          'Com `--staged`, o `restore` mexe apenas na staging area. O arquivo na pasta fica intacto e volta a aparecer como modified. Quem descarta a edição é o `git restore` sem `--staged`.',
      }),
    ],
  }),

  scenarioLesson({
    title: 'Commitei na branch errada',
    minutes: 6,
    practices: ['git.branch', 'git.undo'],
    content: [
      p(
        'Você é dev júnior em uma loja virtual de materiais de construção. Passou a tarde corrigindo o cálculo do frete e fez dois commits caprichados. Só então olhou o terminal e viu: estava na `main` o tempo todo. A regra da equipe é clara: cada tarefa em sua branch.',
      ),
      p(
        'Nada foi enviado para o GitHub ainda. Você chama no chat a Carla, dev sênior da equipe. Ela não vai dar a resposta pronta: vai fazer perguntas.',
      ),
    ],
    scenario: scenario(
      node(
        'start',
        'Carla, dev sênior',
        'Respira. Você ainda não enviou nada, então esses dois commits só existem na sua máquina, e isso é a melhor notícia possível. Antes de digitar qualquer coisa: qual é o seu primeiro movimento?',
        go(
          'Rodar git status e git log --oneline para ver exatamente onde estou e o que commitei',
          'looked',
        ),
        end(
          'Apagar a pasta do projeto e baixar tudo de novo do GitHub; depois refaço a correção',
          'Uma tarde de trabalho perdida',
          'endDeleted',
          'bad',
        ),
        end(
          'Enviar a main para o GitHub do jeito que está, antes que eu perca o trabalho',
          'Código sem revisão na main',
          'endPushed',
          'bad',
        ),
      ),
      node(
        'looked',
        'Carla, dev sênior',
        'Boa. O status diz que você está na main, sem nada pendente, e o log mostra seus dois commits no topo, logo acima do último commit da equipe. O trabalho está certo, só está com a etiqueta errada. O que você faz primeiro?',
        go(
          'git switch -c corrige-frete: crio a branch aqui mesmo, apontando para os meus commits',
          'branchCreated',
        ),
        end(
          'git reset --hard HEAD~2 para limpar a main, e depois crio a branch corrige-frete',
          'Commits fora de qualquer branch',
          'endResetFirst',
          'bad',
        ),
      ),
      node(
        'branchCreated',
        'Carla, dev sênior',
        'Isso. Agora main e corrige-frete são duas etiquetas no mesmo commit, e o seu trabalho está guardado na branch nova. Falta a main: ela ainda aponta para os seus commits. Como você a devolve para o lugar?',
        end(
          'git switch main e git reset --hard HEAD~2: a main volta dois commits e a corrige-frete continua com eles',
          'Cada commit no seu lugar',
          'endGood',
          'good',
        ),
        end(
          'git switch main e git revert nos dois commits, para não reescrever histórico',
          'Main com quatro commits a mais',
          'endRevert',
          'ok',
        ),
        end(
          'Deixo a main como está e sigo trabalhando só na corrige-frete',
          'Main local fora de sincronia',
          'endLeft',
          'ok',
        ),
      ),
      closing(
        'endGood',
        'Carla, dev sênior',
        'Perfeito. Você primeiro colou uma etiqueta nova nos commits e só depois moveu a main para trás, então em nenhum momento o trabalho ficou solto. E o reset era a ferramenta certa aqui porque esses commits nunca saíram da sua máquina: reescrever histórico que ninguém recebeu não atrapalha ninguém. Agora é seguir na corrige-frete normalmente.',
      ),
      closing(
        'endDeleted',
        'Carla, dev sênior',
        'Funcionou no sentido de que a main ficou limpa, mas você jogou fora uma tarde inteira para resolver algo que pedia dois comandos. Commits feitos quase nunca precisam ser refeitos: uma branch é só uma etiqueta, e mudar etiquetas de lugar é barato. Da próxima vez, antes de apagar qualquer coisa, rode git status e git log e pergunte.',
      ),
      closing(
        'endPushed',
        'Carla, dev sênior',
        'O medo de perder o trabalho é compreensível, mas ele não estava em risco: commit feito é commit guardado. Ao enviar, a correção do frete foi parar na main de todo mundo sem revisão, e o que era um engano local virou histórico compartilhado. Agora não dá mais para simplesmente mover a etiqueta: desfazer exige um revert visível para a equipe inteira. Enquanto o erro é só seu, resolva antes de enviar.',
      ),
      closing(
        'endResetFirst',
        'Carla, dev sênior',
        'A ordem importava. Quando você rodou o reset, a main era a única etiqueta apontando para os seus commits. Ao recuá-la, eles ficaram sem branch nenhuma, e a corrige-frete nasceu vazia, no commit antigo. Dessa vez eu consegui recuperá-los com você, porque o Git ainda guarda por um tempo um registro dos lugares por onde o HEAD passou. Mas foi um susto desnecessário. Primeiro cole a etiqueta nova no trabalho, depois mova a antiga.',
      ),
      closing(
        'endRevert',
        'Carla, dev sênior',
        'A intenção foi boa, mas a regra de não reescrever vale para histórico compartilhado, e esses commits nunca saíram da sua máquina. O revert não tira commits da branch, ele acrescenta: sua main agora tem os dois originais e mais dois desfazendo, quatro commits que o GitHub não tem. O conteúdo voltou ao normal, a main local continua diferente da main da equipe, e esses reverts ainda vão confundir o merge da corrige-frete depois. Aqui o reset era mais limpo.',
      ),
      closing(
        'endLeft',
        'Carla, dev sênior',
        'O trabalho está salvo na branch certa, e isso é o principal. Mas a sua main local continua com dois commits que a main da equipe não tem. A próxima branch que você criar a partir dela vai carregar a correção do frete de carona, misturando duas tarefas. Faltou o último passo: voltar para a main e recuá-la com git reset --hard HEAD~2.',
      ),
    ),
  }),

  quizLesson({
    title: 'Revisão: branches e desfazer',
    minutes: 7,
    practices: ['git.branch', 'git.merge', 'git.conflicts', 'git.undo'],
    content: [
      p(
        'Seis perguntas sobre o módulo. A primeira pede que você leia um conflito de verdade, com os marcadores.',
      ),
      p(
        'Você está na `main` e rodou `git merge frete-gratis-150`. O merge parou e o arquivo `frete.js` ficou assim:',
      ),
      code(
        'text',
        `function calcularFrete(valor) {
<<<<<<< HEAD
  if (valor >= 200) return 0;
=======
  if (valor >= 150) return 0;
>>>>>>> frete-gratis-150
  return 25;
}`,
      ),
      quiz({
        question:
          'A equipe confirmou que o frete grátis agora vale a partir de 150. Como o trecho deve ficar antes do `git add`?',
        options: [
          'Como está: o Git remove os marcadores sozinho na hora do commit',
          'Com as duas linhas de `if`, apenas sem os marcadores',
          'Só com a linha `if (valor >= 150) return 0;`, sem nenhum marcador',
          'Sem nada entre `<<<<<<<` e `>>>>>>>`, apagando o bloco inteiro',
        ],
        correct: 2,
        hint: 'Leia o trecho como código pronto: o JavaScript entenderia todas as linhas, e cada uma ainda tem motivo para estar ali?',
        explanation:
          'Resolver é deixar o arquivo como ele deve existir. A regra válida é a de 150, que veio da branch `frete-gratis-150`. Os marcadores não são removidos pelo Git, e manter os dois `if` deixaria a regra antiga no código sem necessidade.',
      }),
      quiz({
        question:
          'Você roda `git branch -d rascunho` e o Git se recusa, avisando que a branch não foi totalmente mesclada. O que isso quer dizer?',
        options: [
          'A branch `rascunho` tem commits que não estão na branch atual, e apagá-la poderia deixar esse trabalho para trás',
          'A branch `rascunho` está corrompida',
          'Só é possível apagar branches pelo GitHub',
          'Você precisa estar dentro de `rascunho` para apagá-la',
        ],
        correct: 0,
        hint: 'Repare na palavra mesclada do aviso. O que ela diz sobre o trabalho em rascunho, e por que o -d minúsculo se importaria?',
        explanation:
          'O `-d` protege trabalho não mesclado. Se o conteúdo ainda importa, faça o merge antes; se era um experimento para descartar, o `-D` maiúsculo apaga mesmo assim.',
      }),
      quiz({
        kind: 'multiple',
        question: 'Quais afirmações sobre branches são verdadeiras?',
        options: [
          'Criar uma branch não copia os arquivos do projeto; é só uma nova etiqueta em um commit',
          'Um commit feito em uma branch avança todas as branches do repositório',
          'Apagar uma branch já mesclada não apaga os commits que foram para a `main`',
          'Ao trocar de branch, os arquivos da pasta mudam para a versão daquela branch',
        ],
        correct: [0, 2, 3],
        hint: 'Imagine o log com duas branches e simule cada afirmação: o que se move, o que fica no lugar e o que a pasta mostra?',
        explanation:
          'Branch é etiqueta: barata de criar e de apagar. O commit avança apenas a branch atual, aquela para a qual o HEAD aponta, e a pasta sempre reflete a branch em que você está.',
      }),
      quiz({
        kind: 'order',
        question:
          'Você vai adicionar um rodapé ao site sem mexer direto na `main`. Coloque os passos em ordem.',
        options: [
          'Rodar `git switch -c rodape`',
          'Editar os arquivos e fazer os commits',
          'Rodar `git switch main`',
          'Rodar `git merge rodape`',
          'Rodar `git branch -d rodape`',
        ],
        hint: 'Em cada passo, pergunte em qual branch você precisa estar e o que já tem que existir para o comando fazer sentido.',
        explanation:
          'O trabalho acontece na branch. Para a `main` receber o resultado, você precisa estar nela na hora do merge. A branch só é apagada depois, quando os commits já fazem parte da principal.',
      }),
      quiz({
        question: 'O que `git commit --amend` faz com o último commit?',
        options: [
          'Cria um segundo commit que desfaz o primeiro',
          'Apaga o commit e descarta as mudanças',
          'Envia o commit para outra branch',
          'Substitui o commit por um novo, com outro hash, contendo a correção',
        ],
        correct: 3,
        hint: 'Compare o git log --oneline antes e depois do comando. O número de commits muda? A linha do topo continua idêntica?',
        explanation:
          'O `--amend` reescreve o último commit: o antigo sai do histórico da branch e entra um novo no lugar. Por mudar o hash, só deve ser usado em commits que ainda não foram compartilhados.',
      }),
      quiz({
        question:
          'No meio da resolução de um conflito você percebe que precisa falar com um colega antes de decidir. Como voltar ao estado anterior ao merge?',
        options: [
          '`git restore --staged .`',
          '`git merge --abort`',
          '`git branch -D main`',
          '`git commit --amend`',
        ],
        correct: 1,
        hint: 'Em que estado o repositório está agora: algo preparado por engano, um commit pronto ou uma operação que parou no meio?',
        explanation:
          '`git merge --abort` cancela o merge em andamento e devolve a branch ao ponto em que estava antes dele. As duas branches ficam intactas para uma nova tentativa.',
      }),
    ],
  }),
);

// ─── Módulo 3 — Do seu computador para o GitHub ────────────────────────────

const paraOGitHub = module(
  'Do seu computador para o GitHub',
  'Repositórios remotos, o que deve ficar fora do repositório e mensagens de commit que ajudam quem lê o histórico.',

  reading({
    title: 'Repositórios remotos',
    minutes: 7,
    teaches: ['git.remote'],
    requires: ['git.branch'],
    content: [
      h2('Uma cópia fora da sua máquina'),
      p(
        'Você entrou na equipe do Mercadinho da Vila, que mantém uma loja virtual. O código está no GitHub. Esse repositório hospedado é um **remoto**: uma cópia do projeto, com todo o histórico, que serve de ponto de encontro da equipe.',
      ),
      p('Para ter a sua cópia local:'),
      code(
        'bash',
        `git clone https://github.com/mercadinho-da-vila/loja.git
cd loja
git remote -v
origin  https://github.com/mercadinho-da-vila/loja.git (fetch)
origin  https://github.com/mercadinho-da-vila/loja.git (push)`,
      ),
      p(
        'O `git clone` baixa o repositório completo e já registra de onde ele veio com o apelido **origin**. Se o projeto nasceu na sua máquina com `git init`, você liga os dois com `git remote add origin` seguido do endereço.',
      ),
      h2('Enviar e receber'),
      table(
        ['Comando', 'O que faz'],
        ['`git push`', 'Envia os commits da branch atual para o remoto'],
        [
          '`git fetch`',
          'Baixa as novidades do remoto, sem mexer nas suas branches nem nos seus arquivos',
        ],
        [
          '`git pull`',
          'Faz o `fetch` e em seguida o merge das novidades na branch atual',
        ],
      ),
      p(
        'Depois de um `fetch`, a posição da principal no remoto aparece como `origin/main`, e dá para espiar o que chegou com `git log --oneline origin/main` antes de mesclar.',
      ),
      p(
        'Uma branch criada na sua máquina ainda não existe no remoto. No primeiro envio, diga para onde ela vai:',
      ),
      code('bash', 'git push -u origin cupom-desconto'),
      p(
        'O `-u` liga a branch local à do remoto. Dali em diante, `git push` e `git pull` sem mais nada já sabem com quem conversar.',
      ),
      h2('Push rejeitado'),
      code(
        'bash',
        `git push
 ! [rejected]        main -> main (fetch first)
error: failed to push some refs to 'https://github.com/mercadinho-da-vila/loja.git'
hint: Updates were rejected because the remote contains work that you do
hint: not have locally.`,
      ),
      p(
        'Alguém enviou commits depois da última vez que você atualizou. O Git recusa o push para não passar por cima deles. A saída é trazer o que falta e tentar de novo: `git pull`, resolver conflitos se aparecerem, e `git push`.',
      ),
      warn(
        'Você vai encontrar na internet a sugestão de usar `git push --force`. Ele manda o remoto ficar igual à sua máquina, **apagando os commits que você não tem**. Em branch compartilhada, isso destrói o trabalho de colegas.',
      ),
      tip(
        'Se o `git pull` reclamar que precisa saber como reconciliar as branches, rode uma vez `git config --global pull.rebase false`. Isso define que o pull usa o merge que você já conhece.',
      ),
      quiz({
        question: 'Qual é a diferença entre `git fetch` e `git pull`?',
        options: [
          'O `fetch` envia commits; o `pull` recebe',
          'O `fetch` só baixa as novidades; o `pull` baixa e já faz o merge na branch atual',
          'O `fetch` funciona com o GitHub; o `pull`, com outros sites',
          'Não há diferença: são dois nomes para o mesmo comando',
        ],
        correct: 1,
        hint: 'Depois de cada comando, os arquivos da sua pasta estariam diferentes? Pense em origin/main e na sua branch separadamente.',
        explanation:
          'O `fetch` atualiza o que você sabe sobre o remoto (como `origin/main`) sem tocar no seu trabalho. O `pull` é um `fetch` seguido de merge, por isso pode até gerar conflito.',
      }),
      quiz({
        question:
          'Seu `git push` foi rejeitado porque o remoto tem commits que você não tem. Qual é o próximo passo?',
        options: [
          'Rodar `git push --force` para o remoto aceitar a sua versão',
          'Apagar a pasta e clonar o repositório de novo',
          'Rodar `git pull` para trazer e mesclar os commits que faltam, e então `git push` outra vez',
          'Rodar `git init` para reiniciar o repositório',
        ],
        correct: 2,
        hint: 'Existe trabalho no remoto e trabalho na sua máquina. Para cada opção, pergunte o que sobraria dos dois.',
        explanation:
          'A rejeição é uma proteção: há trabalho no remoto que a sua cópia desconhece. O `pull` junta esse trabalho ao seu, e aí o push passa. Forçar apagaria os commits dos colegas, e clonar de novo faria você perder os seus.',
      }),
    ],
  }),

  reading({
    title: 'O que não vai para o repositório',
    minutes: 6,
    teaches: ['git.gitignore'],
    requires: ['git.commit'],
    content: [
      h2('Doze mil arquivos untracked'),
      p(
        'Você instalou as dependências do projeto e rodou `git status`. A lista de arquivos novos não acaba mais: é a pasta `node_modules`, com milhares de arquivos que você não escreveu. Um `git add .` agora levaria tudo isso para o histórico.',
      ),
      p(
        'Nem tudo o que está na pasta pertence ao repositório. Para dizer ao Git o que ignorar, crie na raiz do projeto um arquivo chamado `.gitignore`, com um padrão por linha:',
      ),
      code(
        'text',
        `node_modules/
dist/
.env
*.log
.DS_Store`,
      ),
      p(
        'Arquivos que casam com esses padrões deixam de aparecer no `git status` e não entram no `git add .`. O próprio `.gitignore` é commitado, para valer para a equipe inteira.',
      ),
      h2('O que costuma ficar de fora'),
      ul(
        '**Dependências** (`node_modules/`): são baixadas de novo a partir da lista que já está no projeto.',
        '**Arquivos gerados** (`dist/`, `build/`): o resultado de compilar o código.',
        '**Logs e arquivos do sistema ou do editor** (como `.DS_Store`).',
        '**Segredos**: senhas, tokens e chaves de API, normalmente guardados em um arquivo `.env`.',
      ),
      info(
        'O `.gitignore` só vale para arquivos que o Git ainda não acompanha. Se o arquivo já foi commitado, rode `git rm --cached arquivo` e faça um commit: o Git para de acompanhá-lo e ele continua na sua pasta.',
      ),
      h2('Se um segredo vazou'),
      p(
        'Acontece: alguém commita o `.env` com a senha do banco e dá push. O reflexo é apagar o arquivo e fazer outro commit. **Não resolve.** A senha continua no histórico, em um commit anterior que qualquer pessoa com acesso consegue abrir. Em repositórios públicos, robôs vasculham commits novos atrás de chaves em questão de minutos.',
      ),
      ol(
        '**Troque o segredo** no serviço de origem: gere outra senha ou revogue a chave. Considere a antiga comprometida.',
        'Tire o arquivo do repositório e inclua-o no `.gitignore`.',
        'Avise a equipe.',
      ),
      tip(
        'Deixe no repositório um `.env.example` com os nomes das variáveis e sem os valores. Quem clonar o projeto sabe o que precisa configurar.',
      ),
      quiz({
        question:
          'Um colega commitou a chave de API do serviço de pagamentos e fez push. Qual deve ser a primeira providência?',
        options: [
          'Apagar a chave do arquivo e fazer um commit novo',
          'Adicionar o arquivo ao `.gitignore`',
          'Tornar o repositório privado',
          'Revogar a chave no serviço de pagamentos e gerar outra',
        ],
        correct: 3,
        hint: 'Suponha que alguém copiou a chave um minuto depois do push. Após cada uma destas ações, essa cópia ainda funcionaria?',
        explanation:
          'Depois do push, a chave está no histórico e pode já ter sido copiada. Só a troca no serviço de origem a torna inútil. As outras medidas ajudam a não repetir o erro, mas não desfazem o vazamento.',
      }),
      quiz({
        kind: 'multiple',
        question:
          'Quais destes itens devem estar no `.gitignore` de um projeto JavaScript?',
        options: [
          'A pasta `node_modules/`',
          'O arquivo `.env` com as senhas',
          'O arquivo `index.js` com o código da aplicação',
          'Os arquivos de log, com o padrão `*.log`',
        ],
        correct: [0, 1, 3],
        hint: 'Para cada item, pergunte: dá para gerar ou baixar de novo, é segredo ou só interessa a esta máquina?',
        explanation:
          'Fica fora o que pode ser gerado ou baixado de novo, o que é específico da sua máquina e o que é segredo. O código-fonte é justamente o que o repositório existe para guardar.',
      }),
    ],
  }),

  reading({
    title: 'Mensagens de commit que ajudam',
    minutes: 6,
    teaches: ['git.commit-messages'],
    requires: ['git.commit'],
    content: [
      h2('Um histórico que não diz nada'),
      code(
        'bash',
        `git log --oneline
f3a91c2 agora vai
8d02e7b ajustes
41bc9e0 fix
0a7d3f5 mudanças no carrinho`,
      ),
      p(
        'O total do carrinho está errado em produção e você precisa descobrir qual commit mexeu nisso. Esse histórico não ajuda: seria preciso abrir os commits um por um. A mensagem é a única parte do commit escrita para pessoas, e quem mais lê é você, meses depois.',
      ),
      h2('O título'),
      ul(
        'Comece por um **verbo de ação** que diga o que o commit faz: "Adiciona", "Corrige", "Remove".',
        'Seja específico e curto: até uns 50 caracteres, sem ponto final.',
        'Evite o diário pessoal ("arrumei", "tentando de novo") e palavras que servem para qualquer commit ("ajustes", "melhorias").',
      ),
      info(
        'Em inglês a convenção é o imperativo: "Add", "Fix". Em português, as equipes costumam escrever "Adiciona" ou "Adicionar". Siga o padrão do repositório em que você está.',
      ),
      h2('O corpo: o quê e por quê'),
      p(
        'Quando o título não basta, pule uma linha e escreva um corpo curto. O *como* já está no diff. O que o diff não conta é o **porquê**: qual era o problema, o que motivou a mudança.',
      ),
      code(
        'text',
        `Corrige total do carrinho com itens repetidos

O total somava cada produto uma única vez, mesmo quando a
quantidade era maior que 1. Agora multiplica preço por quantidade.`,
      ),
      p(
        'Para escrever título e corpo, rode `git commit` sem o `-m`: o Git abre o editor. Ou use o `-m` duas vezes, a primeira para o título e a segunda para o corpo.',
      ),
      h2('Um assunto por commit'),
      p(
        'Se a mensagem honesta precisa de um "e" ("Corrige o total **e** troca a cor do botão"), eram dois commits. Separados, cada um pode ser entendido, revisado e desfeito sem levar o outro junto.',
      ),
      table(
        ['Ruim', 'Bom'],
        ['`fix`', '`Corrige frete grátis para pedidos de exatamente R$ 200`'],
        ['`ajustes`', '`Remove campo de fax do cadastro`'],
        ['`agora vai`', '`Adiciona validação de CEP no checkout`'],
      ),
      h2('Conventional Commits'),
      p(
        'Muitas equipes adotam a convenção **Conventional Commits**, que põe um tipo antes do título: `fix: corrige total do carrinho`, `feat: adiciona cupom de desconto`, `docs: atualiza instruções de instalação`. Não é obrigatório, mas é comum; se o projeto usa, use também.',
      ),
      quiz({
        question:
          'Qual destas mensagens é a mais útil para quem ler o histórico daqui a seis meses?',
        options: [
          '`Corrige cálculo de parcelas quando o valor tem centavos`',
          '`Correção de bug`',
          '`Arrumei aquele problema que o Paulo falou`',
          '`Atualiza pagamento.js`',
        ],
        correct: 0,
        hint: 'Imagine ter só a mensagem, sem o diff e sem ninguém para perguntar. Você saberia o que o commit fez?',
        explanation:
          'Ela diz o que foi feito e em qual situação, sem exigir que o leitor abra o diff. "Correção de bug" serve para qualquer commit, a terceira depende de uma conversa que ninguém vai lembrar, e a última só repete o nome do arquivo, que o Git já mostra.',
      }),
      quiz({
        question:
          'Você corrigiu um bug no login e, no embalo, renomeou variáveis do carrinho. Como registrar?',
        options: [
          'Um commit só, com a mensagem "Vários ajustes"',
          'Um commit só, com a mensagem "Corrige login e renomeia variáveis do carrinho"',
          'Dois commits, um para cada assunto, cada um com a própria mensagem',
          'Nenhum commit até acumular mais mudanças',
        ],
        correct: 2,
        hint: 'Imagine que na semana que vem você precise desfazer a renomeação. Em cada opção, o que aconteceria com a correção do login?',
        explanation:
          'São duas mudanças sem relação entre si. Em commits separados, dá para reverter a renomeação sem perder a correção do login, e cada mensagem descreve exatamente o que o commit contém. Use o `git add` arquivo por arquivo para montar cada um.',
      }),
    ],
  }),

  aiPrompt({
    title: 'Escreva a mensagem do commit',
    minutes: 6,
    practices: ['git.commit-messages'],
    content: [
      p(
        'Clientes da loja reclamaram: o cupom de desconto não funciona para quem compra **uma única unidade** de um produto. Com duas ou mais, funciona. Você encontrou a causa e corrigiu. Este é o resultado de `git diff --staged`:',
      ),
      code(
        'diff',
        `diff --git a/src/carrinho.js b/src/carrinho.js
index 7c1e2aa..b94d0f3 100644
--- a/src/carrinho.js
+++ b/src/carrinho.js
@@ -12,6 +12,6 @@ function calcularTotal(item, cupom) {
   const subtotal = item.preco * item.quantidade;
-  if (cupom && item.quantidade > 1) {
+  if (cupom && item.quantidade >= 1) {
     return subtotal - (subtotal * cupom.percentual) / 100;
   }
   return subtotal;
 }`,
      ),
      p(
        'Falta só o commit. Escreva a mensagem como se fosse para o histórico da equipe: quem ler daqui a meses deve entender o que mudou e por quê, sem abrir o diff.',
      ),
      tip(
        'Estrutura: um título curto começando por um verbo de ação, uma linha em branco e um corpo de uma ou duas linhas com o porquê.',
      ),
    ],
    aiPrompt: {
      promptText:
        'Escreva a mensagem de commit para a mudança mostrada no diff: um título curto e, depois de uma linha em branco, um corpo de 1 ou 2 linhas explicando o problema que existia e o que passa a acontecer.',
      graderNotes:
        'Quem responde é iniciante em Git e acabou de estudar boas mensagens de commit (verbo de ação no início do título, título curto, corpo com o porquê, um assunto por commit; Conventional Commits é opcional e aceito). O diff troca `item.quantidade > 1` por `item.quantidade >= 1` na função calcularTotal: o desconto do cupom era ignorado quando a quantidade do item era 1. Resposta esperada: de 15 a 60 palavras, em português. Não exija um formato único de verbo: "Corrige", "Corrigir", "Corrija" e "fix:" são aceitáveis. Mensagens vagas ("corrige bug", "ajustes") ou que apenas repetem o diff ("troca > por >=") sem dizer o efeito não atendem.',
      passThreshold: 60,
      rubric: [
        rubric.minWords('Tem título e corpo (pelo menos 12 palavras)', 12),
        rubric.maxWords('É enxuta (no máximo 80 palavras)', 80),
        rubric.any('Diz o que foi afetado: o desconto do cupom', [
          'desconto',
          'cupom',
        ]),
        rubric.any('Cita a condição em que o erro acontecia', [
          'quantidade',
          'unidade',
          'um item',
          '1 item',
          'único item',
          'unico item',
        ]),
        rubric.llm(
          'Título específico com verbo de ação e corpo que explica o porquê',
          'Avalie se a mensagem tem um título curto e específico, iniciado por um verbo de ação (não no passado em primeira pessoa nem no gerúndio), e um corpo que explica o problema (o cupom era ignorado quando a quantidade era 1) e o novo comportamento. Reprove mensagens genéricas ou que só descrevem a troca de operador sem dizer o efeito para o cliente.',
          [
            'corrig',
            'desconto',
            'cupom',
            'quantidade',
            'ignor',
            'aplic',
            'agora',
            'compra',
          ],
          2,
        ),
      ],
      samples: {
        good: 'Corrige desconto do cupom em compras de 1 unidade\n\nA condição exigia quantidade maior que 1, então o cupom era ignorado quando o cliente comprava um único item. Agora o desconto é aplicado para qualquer quantidade a partir de 1.',
        weak: 'arrumei o bug do carrinho',
      },
    },
  }),
);

// ─── Módulo 4 — Trabalho em equipe ─────────────────────────────────────────

const trabalhoEmEquipe = module(
  'Trabalho em equipe',
  'Pull requests, um fluxo completo para o dia a dia, um conflito na véspera da entrega e o projeto final.',

  reading({
    title: 'Pull requests',
    minutes: 7,
    teaches: ['git.pull-request'],
    requires: ['git.remote', 'git.merge'],
    content: [
      h2('Um merge com conversa antes'),
      p(
        'Sua branch `cupom-desconto` está pronta e já foi enviada com `git push`. Na sua máquina, o próximo passo seria um merge na `main`. Em equipe, quase ninguém faz isso direto: você abre um **pull request** (PR), um pedido para que a sua branch seja mesclada, em uma página do GitHub onde a mudança pode ser vista, discutida e testada antes de entrar.',
      ),
      h2('Branch ou fork?'),
      ul(
        'Se você **tem permissão de escrita** no repositório, como no projeto da sua equipe, envia a branch para ele e abre o PR ali mesmo.',
        'Se **não tem**, como em um projeto de código aberto, faz um **fork**: uma cópia do repositório na sua conta do GitHub. Você envia a branch para o fork e abre o PR dele para o repositório original.',
      ),
      h2('Abrindo o PR'),
      p(
        'Depois do push, o GitHub mostra o botão **Compare & pull request**. Confira a direção, sua branch entrando na `main`, e preencha:',
      ),
      ul(
        '**Título**: o que o PR faz, no mesmo espírito de um bom título de commit.',
        '**Descrição**: o que mudou, por quê e como testar. Se resolve uma tarefa registrada, escreva `Closes #42` para o GitHub fechá-la quando o PR entrar.',
      ),
      h2('Revisão e verificações'),
      p(
        'Colegas leem o diff, comentam e aprovam ou pedem mudanças. Para atender a um pedido, não abra outro PR: faça novos commits na mesma branch e dê push. O PR se atualiza sozinho.',
      ),
      p(
        'Muitos repositórios também rodam verificações automáticas a cada push, como testes e análise do código. Isso é a **CI** (integração contínua). Um X vermelho indica que algo falhou; clique para ver o motivo antes de pedir a revisão.',
      ),
      h2('O merge'),
      p(
        'Com aprovação e verificações verdes, o botão de merge oferece opções:',
      ),
      ul(
        '**Create a merge commit**: leva todos os commits da branch e cria um merge commit.',
        '**Squash and merge**: junta todos os commits da branch em um só na `main`. Útil quando a branch tem muitos commits de vaivém.',
      ),
      p(
        'Qual usar é combinado da equipe. Depois do merge, apague a branch pelo botão que o GitHub oferece.',
      ),
      tip(
        'Mantenha o PR pequeno: uma tarefa por PR. Trinta linhas são revisadas hoje; um PR de mil linhas espera dias e acumula conflitos.',
      ),
      quiz({
        question:
          'Você quer corrigir um erro em um projeto de código aberto no qual não tem permissão de escrita. Como enviar a contribuição?',
        options: [
          'Dar `git push` direto na `main` do projeto',
          'Pedir a senha de um dos mantenedores',
          'Fazer um fork, enviar a branch para ele e abrir um PR para o repositório original',
          'Não é possível contribuir sem permissão de escrita',
        ],
        correct: 2,
        hint: 'Separe duas perguntas: onde o seu push seria aceito, e quem decide se a mudança entra no projeto?',
        explanation:
          'Sem permissão de escrita, o push no repositório original é recusado. O fork é uma cópia sua, na qual você pode enviar o que quiser; o PR leva a proposta de volta para quem mantém o projeto decidir.',
      }),
      quiz({
        question: 'O que a opção "Squash and merge" faz?',
        options: [
          'Junta todos os commits do PR em um único commit na `main`',
          'Apaga o PR sem mesclar',
          'Resolve os conflitos automaticamente',
          'Faz o merge sem precisar de aprovação',
        ],
        correct: 0,
        hint: 'Imagine um PR com seis commits, dois deles chamados "corrige digitação". O que você gostaria de ver depois no log da main?',
        explanation:
          'O squash condensa a branch em um commit só, deixando o histórico da `main` com uma entrada por PR. Ele não dispensa revisão nem resolve conflitos: só muda a forma como os commits chegam.',
      }),
    ],
  }),

  reading({
    title: 'Um fluxo de trabalho para o dia a dia',
    minutes: 6,
    teaches: ['git.workflow'],
    requires: ['git.pull-request'],
    content: [
      h2('Juntando as peças'),
      p(
        'Você já conhece cada comando. O que falta é a ordem em que eles se encaixam em uma tarefa real. O fluxo mais usado em equipes é o **GitHub flow**, e ele cabe em duas regras: a `main` está sempre funcionando, e toda mudança chega a ela por uma branch curta e um pull request.',
      ),
      p(
        'Chegou uma tarefa: o total do carrinho ignora o cupom. Do começo ao fim:',
      ),
      code(
        'bash',
        `# 1. Comece de uma main atualizada
git switch main
git pull

# 2. Crie a branch da tarefa
git switch -c fix/total-com-cupom

# 3. Trabalhe em commits pequenos
git add src/carrinho.js
git commit -m "Corrige total do carrinho com cupom"

# 4. Envie a branch e abra o PR no GitHub
git push -u origin fix/total-com-cupom

# 5. Depois da revisão e do merge no GitHub
git switch main
git pull
git branch -d fix/total-com-cupom`,
      ),
      h2('Por que cada passo existe'),
      ul(
        '**Atualizar a main antes**: sua branch nasce do código mais recente, o que reduz conflitos lá na frente.',
        '**Uma branch por tarefa**: o que está pela metade não atrapalha ninguém.',
        '**Push cedo**: seu trabalho ganha uma cópia fora da sua máquina e o PR pode ser aberto.',
        '**Revisão e merge pelo PR**: nada entra na `main` sem passar por outra pessoa e pelas verificações.',
        '**Atualizar a main e apagar a branch no final**: você começa a próxima tarefa do ponto certo, sem etiquetas velhas acumulando.',
      ),
      info(
        'Se o PR foi mesclado com squash, o `git branch -d` pode se recusar a apagar a branch local, porque o commit que entrou na `main` não é um dos seus. Tendo confirmado no GitHub que o PR entrou, use `git branch -D`.',
      ),
      h2('Nomes de branch'),
      p(
        'O nome deve dizer qual é a tarefa: letras minúsculas, palavras separadas por hífen, sem espaços nem acentos. Muitas equipes usam um prefixo com o tipo do trabalho:',
      ),
      table(
        ['Evite', 'Prefira'],
        ['`teste2`', '`feat/cupom-desconto`'],
        ['`branch-da-ana`', '`fix/total-com-cupom`'],
        ['`Correção Final`', '`docs/instrucoes-de-instalacao`'],
      ),
      tip(
        'Branches que vivem semanas se afastam da `main` e os conflitos crescem. Prefira tarefas que cabem em poucos dias; se a tarefa é grande, divida em PRs menores.',
      ),
      quiz({
        kind: 'order',
        question: 'Coloque em ordem o começo de uma tarefa no GitHub flow.',
        options: [
          'Rodar `git switch main`',
          'Rodar `git pull`',
          'Rodar `git switch -c feat/busca-por-nome`',
          'Editar, `git add` e `git commit`',
          'Rodar `git push -u origin feat/busca-por-nome`',
        ],
        hint: 'Uma branch nasce do ponto em que você está. Em que estado esse ponto deve estar, e o que faz valer a pena enviar uma branch?',
        explanation:
          'A branch precisa nascer de uma `main` atualizada, por isso o `pull` vem antes do `switch -c`. O push só faz sentido quando já existem commits para enviar.',
      }),
      quiz({
        question:
          'Qual destes nomes de branch segue as boas práticas para uma tarefa de corrigir o cálculo do frete?',
        options: [
          '`minha branch nova`',
          '`fix/calculo-do-frete`',
          '`teste`',
          '`Correção_do_Frete_FINAL`',
        ],
        correct: 1,
        hint: 'Imagine o nome em uma lista de trinta branches e depois digitado no terminal. Ele conta qual é a tarefa? É fácil de digitar?',
        explanation:
          'O nome descreve a tarefa, usa minúsculas e hífens, e o prefixo `fix/` indica o tipo de trabalho. Espaços e acentos dão problema no terminal, e `teste` não diz nada a quem vê a lista de branches.',
      }),
    ],
  }),

  scenarioLesson({
    title: 'Conflito na véspera da entrega',
    minutes: 7,
    practices: ['git.conflicts', 'git.remote', 'git.workflow'],
    content: [
      p(
        'Quinta-feira, 18h. Você trabalha na loja virtual do Mercadinho da Vila e o cupom de desconto, na sua branch `feat/cupom-desconto`, precisa estar na `main` até sexta às 10h. O PR está aberto desde ontem.',
      ),
      p(
        'Você faz o último commit, roda `git push` e recebe um `rejected`: o remoto tem trabalho que você não tem. Antes que você decida o que fazer, a Bia, da sua equipe, aparece no chat.',
      ),
    ],
    scenario: scenario(
      node(
        'start',
        'Bia, colega de equipe',
        'Oi! Acho que sei o que houve: hoje à tarde o revisor pediu para trocar o texto do botão do cupom e, como você estava em reunião, eu mesma fiz um commit na sua branch e dei push. Devia ter avisado, desculpa. O que você vai fazer com esse push rejeitado?',
        go(
          'Rodar git pull na minha branch para trazer o commit da Bia e juntar com o meu',
          'pulled',
        ),
        end(
          'git push --force: a branch é minha e a versão da minha máquina é a mais completa',
          'Commit da colega apagado',
          'endForce',
          'bad',
        ),
        end(
          'Copiar meus arquivos para outra pasta, clonar o repositório de novo e colar por cima',
          'Ajuste do botão sumiu sem aviso',
          'endCopied',
          'bad',
        ),
      ),
      node(
        'pulled',
        'Bia, colega de equipe',
        'Deu certo: mexemos em arquivos diferentes, o pull fez o merge sozinho e o seu push passou. Só que olhei a página do PR e apareceu outro aviso: a branch tem conflitos com a main. O PR do Diego, de frete grátis, entrou na main há uma hora e mexeu no mesmo trecho do carrinho.js. E agora?',
        go(
          'Atualizar minha main local, voltar para a minha branch e fazer git merge main para resolver o conflito aqui',
          'conflict',
        ),
        end(
          'Deixar para amanhã cedo: aviso no chat e peço para alguém resolver antes das 10h',
          'Entrega no sufoco',
          'endPostponed',
          'ok',
        ),
      ),
      node(
        'conflict',
        'Bia, colega de equipe',
        'O merge parou em carrinho.js, na função que calcula o total. Do seu lado, o total aplica o desconto do cupom. Do lado do Diego, a mesma linha compara o total com 200 para decidir o frete grátis. Não está óbvio se o frete grátis olha o valor antes ou depois do cupom. O Diego ainda está online. Como você resolve?',
        end(
          'Fico com a minha versão inteira do trecho: o cupom é a entrega de amanhã, o frete o Diego reaplica depois',
          'Frete grátis removido da main',
          'endMySide',
          'bad',
        ),
        end(
          'Chamo o Diego, confirmo a regra, combino os dois lados, rodo os testes e só então git add, git commit e git push',
          'Conflito resolvido com segurança',
          'endGood',
          'good',
        ),
        end(
          'Combino os dois lados do jeito que me parece lógico, git add, git commit e git push; a CI avisa se quebrar',
          'Resolvido no escuro',
          'endGuess',
          'ok',
        ),
      ),
      closing(
        'endGood',
        'Bia, colega de equipe',
        'Foram dez minutos de conversa: o Diego explicou que o frete grátis considera o valor já com o cupom, vocês montaram o trecho juntos e os testes passaram. O aviso de conflito sumiu do PR e a entrega ficou tranquila. Conflito é uma pergunta que o Git não sabe responder, e quem sabe é quem escreveu cada lado. Trazer a main para a sua branch, perguntar e testar antes do commit é o caminho inteiro.',
      ),
      closing(
        'endForce',
        'Bia, colega de equipe',
        'O push passou, e o meu commit com o texto novo do botão deixou de existir no remoto. O revisor abriu o PR, viu o texto antigo de volta e achou que o pedido tinha sido ignorado. Perdemos a manhã de sexta descobrindo o que houve. A rejeição do push era o Git avisando que havia trabalho ali que você não tinha visto. Force só em branch que é comprovadamente só sua, e nunca como resposta a um rejected que você não entendeu.',
      ),
      closing(
        'endCopied',
        'Bia, colega de equipe',
        'Colar por cima é um force push feito à mão: seus arquivos antigos sobrescreveram o meu ajuste no botão, e dessa vez nem houve aviso, porque para o Git foi só mais uma edição sua. O texto antigo voltou e ninguém percebeu até o revisor reclamar. O pull existe para isso: ele junta os dois trabalhos linha a linha e só para quando há um conflito real para você decidir.',
      ),
      closing(
        'endPostponed',
        'Bia, colega de equipe',
        'Não quebrou nada, mas você trocou um problema de quinta à noite por um de sexta às 9h, com o prazo em cima e dependendo de alguém estar disponível. Conflito não melhora com o tempo: cada PR que entra na main pode aumentá-lo. E quem resolve melhor é quem conhece um dos lados, ou seja, você. Se a hora fosse ruim, valia ao menos trazer a main para a branch e medir o tamanho do conflito antes de sair.',
      ),
      closing(
        'endMySide',
        'Bia, colega de equipe',
        'O conflito sumiu, o PR foi aprovado às pressas e entrou. Na sexta à tarde o suporte avisou: pedidos acima de R$ 200 estavam pagando frete. Ao ficar só com o seu lado, você apagou a regra do Diego, que já estava na main, e o Git registrou isso como uma decisão sua. Os dois lados de um conflito são trabalho de alguém. Escolher um inteiro só está certo quando você sabe que o outro não vale mais.',
      ),
      closing(
        'endGuess',
        'Bia, colega de equipe',
        'Dessa vez a sua leitura estava certa e a CI passou. Mas a CI só pega o que tem teste, e a regra do frete com cupom não tinha. Se o palpite estivesse errado, o erro iria para produção com o seu nome no merge. O Diego estava online: uma pergunta de dois minutos e rodar os testes na sua máquina trocariam sorte por certeza.',
      ),
    ),
  }),

  quizLesson({
    title: 'Revisão final',
    minutes: 8,
    practices: [
      'git.conflicts',
      'git.undo',
      'git.remote',
      'git.gitignore',
      'git.pull-request',
      'git.workflow',
    ],
    content: [
      p(
        'Sete perguntas que atravessam o curso inteiro, do primeiro commit ao pull request mesclado.',
      ),
      quiz({
        kind: 'order',
        question:
          'Coloque em ordem o caminho completo de uma tarefa no GitHub flow.',
        options: [
          'Atualizar a `main` local com `git switch main` e `git pull`',
          'Criar a branch da tarefa com `git switch -c`',
          'Fazer commits pequenos com `git add` e `git commit`',
          'Enviar a branch com `git push -u origin`',
          'Abrir o pull request no GitHub',
          'Passar pela revisão e fazer o merge do PR',
          'Atualizar a `main` local e apagar a branch',
        ],
        hint: 'Acompanhe onde o trabalho está a cada momento: só na sua máquina, no GitHub ou na main. Um pull request precisa ter o que mostrar.',
        explanation:
          'A branch nasce de uma `main` atualizada, o trabalho vai para o remoto pelo push, e só chega à `main` pelo PR, depois da revisão. Atualizar e limpar no final deixa tudo pronto para a próxima tarefa.',
      }),
      quiz({
        question:
          'Você colocou `config.local.json` no `.gitignore`, mas o `git status` continua mostrando o arquivo como modified. Por quê?',
        options: [
          'Porque o `.gitignore` só passa a valer depois de um push',
          'Porque arquivos `.json` não podem ser ignorados',
          'Porque faltou reiniciar o repositório com `git init`',
          'Porque o arquivo já foi commitado antes, e o `.gitignore` só vale para arquivos que o Git ainda não acompanha',
        ],
        correct: 3,
        hint: 'Repare na palavra modified. O que o Git já precisa ter para poder dizer que um arquivo mudou?',
        explanation:
          'O `.gitignore` impede que arquivos novos entrem; não tira os que já estão no histórico. Para o Git parar de acompanhá-lo, rode `git rm --cached config.local.json` e faça um commit.',
      }),
      quiz({
        question:
          'Seu PR está aberto e a revisora pediu uma mudança. Você faz um commit novo na mesma branch e roda `git push`. O que acontece com o PR?',
        options: [
          'Ele é fechado, e você precisa abrir outro',
          'Ele é atualizado automaticamente com o commit novo',
          'Nada: o PR fica congelado no estado em que foi aberto',
          'Ele é mesclado na hora, sem nova revisão',
        ],
        correct: 1,
        hint: 'Ao abrir o PR, o que você escolheu no GitHub: uma branch ou uma lista fixa de commits?',
        explanation:
          'O PR acompanha a branch, não uma foto dela. Cada push na mesma branch aparece na página, as verificações rodam de novo e a conversa da revisão continua no mesmo lugar.',
      }),
      quiz({
        kind: 'match',
        question: 'Ligue cada necessidade ao comando.',
        pairs: [
          ['Baixar um repositório do GitHub pela primeira vez', 'git clone'],
          [
            'Enviar pela primeira vez uma branch recém-criada',
            'git push -u origin nome-da-branch',
          ],
          ['Trazer e mesclar o que os colegas enviaram', 'git pull'],
          ['Ver o que chegou sem mexer na minha branch', 'git fetch'],
        ],
        distractors: ['git push --force'],
        hint: 'Pergunte se você já tem o repositório, em que direção os commits viajam e se a sua branch muda no final.',
        explanation:
          '`clone` cria a cópia local, `push -u` publica a branch e a liga ao remoto, `pull` baixa e mescla, e `fetch` só baixa. Nenhuma dessas necessidades pede `--force`.',
      }),
      quiz({
        kind: 'multiple',
        question: 'Quais práticas ajudam a evitar conflitos grandes?',
        options: [
          'Atualizar a `main` antes de criar a branch',
          'Manter branches curtas e PRs pequenos',
          'Guardar todos os commits para enviar só no fim do mês',
          'Trazer a `main` para a sua branch quando ela receber mudanças importantes',
        ],
        correct: [0, 1, 3],
        hint: 'Conflitos crescem com a distância entre a sua branch e a main. Cada prática aumenta ou diminui essa distância?',
        explanation:
          'Conflito cresce com a distância entre a sua branch e a `main`. Começar atualizado, mesclar cedo e sincronizar com frequência mantêm essa distância pequena. Acumular trabalho por semanas faz o contrário.',
      }),
      quiz({
        question:
          'Um commit que já está na `main` do GitHub, e que a equipe inteira já baixou, quebrou o cadastro. Como desfazer?',
        options: [
          '`git reset --hard HEAD~1` e `git push --force`',
          '`git commit --amend` e `git push`',
          '`git revert` no commit, seguido do fluxo normal de push e PR',
          'Apagar o repositório e criar outro',
        ],
        correct: 2,
        hint: 'Todo mundo já tem esse commit. Para cada opção, pergunte o que um colega encontraria no próximo git pull.',
        explanation:
          'O histórico já foi compartilhado, então não deve ser reescrito: `reset` e `--amend` deixariam a cópia de cada colega em desacordo com o remoto. O `revert` cria um commit novo que desfaz a mudança e todos recebem com um `pull` comum.',
      }),
      quiz({
        question:
          'Por que o GitHub flow começa com `git switch main` e `git pull`?',
        options: [
          'Para a branch nova nascer do código mais recente da equipe, o que reduz conflitos depois',
          'Porque o Git não permite criar branches sem internet',
          'Para enviar os commits pendentes da `main`',
          'Porque o `git pull` apaga as branches antigas',
        ],
        correct: 0,
        hint: 'Suponha que você pule os dois comandos depois de uma semana fora. O que faltaria na sua próxima branch?',
        explanation:
          'Uma branch criada de uma `main` desatualizada já nasce atrasada em relação ao trabalho dos colegas. Começar atualizado custa dois comandos e evita conflitos na hora do PR.',
      }),
    ],
  }),

  capstone({
    title: 'Projeto final: do bug ao merge',
    minutes: 15,
    practices: ['git.workflow', 'git.commit-messages', 'git.pull-request'],
    content: [
      h2('A situação'),
      p(
        'Você faz parte da equipe do repositório `mercadinho-da-vila/loja` e tem permissão de escrita. O repositório já está clonado na sua máquina, mas faz uma semana que você não o atualiza.',
      ),
      p(
        'Um cliente avisou: no arquivo `src/carrinho.html`, o botão de finalizar o pedido está escrito **"Finalizar comrpa"**. O certo é "Finalizar compra". A correção é de uma palavra, mas a equipe segue o GitHub flow: nada entra na `main` sem pull request.',
      ),
      h2('Sua tarefa'),
      p(
        'Descreva, passo a passo e **com os comandos**, tudo o que você faria: de uma `main` atualizada até o pull request mesclado e a sua máquina pronta para a próxima tarefa. Inclua:',
      ),
      ul(
        'o nome que daria à branch;',
        'a mensagem de commit que escreveria;',
        'o que colocaria no título e na descrição do pull request;',
        'o que faz depois que o PR é mesclado.',
      ),
      tip(
        'Escreva como se estivesse explicando para alguém que entrou na equipe hoje. Para cada comando, uma frase curta dizendo para que ele serve.',
      ),
    ],
    aiPrompt: {
      promptText:
        'Descreva passo a passo, com os comandos do Git, o fluxo completo para corrigir o texto "Finalizar comrpa" em src/carrinho.html: de uma main atualizada até o pull request mesclado e a limpeza final. Inclua o nome da branch, a mensagem de commit e o que escreveria no pull request.',
      graderNotes:
        'Projeto final de um curso de Git e GitHub para iniciantes. O aluno aprendeu o GitHub flow: git switch main, git pull, git switch -c <branch>, editar, git status/diff, git add, git commit -m, git push -u origin <branch>, abrir o PR no GitHub (título, descrição, revisão, CI), merge do PR, e depois git switch main, git pull, git branch -d. Também aprendeu boas mensagens de commit (verbo de ação, título curto e específico, o porquê). Aceite git checkout -b no lugar de git switch -c e variações razoáveis de ordem. Resposta esperada: de 100 a 300 palavras. Não exija formato único; avalie se o fluxo está completo, na ordem certa e se cada passo tem uma justificativa. Reprove respostas que commitam direto na main, que pulam o pull request ou que usam push --force.',
      passThreshold: 60,
      rubric: [
        rubric.minWords(
          'Desenvolve o passo a passo (pelo menos 80 palavras)',
          80,
        ),
        rubric.all(
          'Usa os comandos centrais do ciclo',
          ['git pull', 'git add', 'git commit', 'git push'],
          2,
        ),
        rubric.any('Cria uma branch para a tarefa', [
          'switch -c',
          'checkout -b',
          'git branch ',
        ]),
        rubric.any('Abre um pull request', ['pull request', 'pull-request']),
        rubric.llm(
          'Fluxo completo e na ordem certa',
          'Avalie se a resposta cobre, em ordem: atualizar a main, criar uma branch com nome descritivo, commitar a correção, enviar a branch, abrir o pull request, passar por revisão e merge, e por fim atualizar a main local e apagar a branch. Cada passo deve ter uma explicação curta do motivo. Reprove se o commit for feito direto na main ou se o pull request for pulado.',
          [
            'main',
            'branch',
            'pull request',
            'revis',
            'merge',
            'apag',
            'atualiz',
            'status',
          ],
          3,
        ),
        rubric.llm(
          'Mensagem de commit e descrição do PR claras',
          'Avalie se a mensagem de commit proposta começa por um verbo de ação e diz especificamente o que foi corrigido (o texto do botão de finalizar compra no carrinho), e se o pull request tem título e descrição que explicam o que mudou e por quê. Reprove mensagens genéricas como "correção" ou "ajustes".',
          ['corrig', 'mensagem', 'carrinho', 'digita', 'texto', 'bot'],
          2,
        ),
      ],
      samples: {
        good: 'Primeiro atualizo a main, porque minha cópia está uma semana atrasada: git switch main e git pull. A partir dela crio a branch da tarefa com git switch -c fix/texto-botao-finalizar, para não trabalhar direto na principal. Abro src/carrinho.html, troco "Finalizar comrpa" por "Finalizar compra" e confiro com git status e git diff que só essa linha mudou. Depois git add src/carrinho.html e git commit -m "Corrige texto do botão de finalizar compra no carrinho". A mensagem diz o que foi corrigido e onde. Envio a branch com git push -u origin fix/texto-botao-finalizar e abro o pull request no GitHub, da minha branch para a main. Título: "Corrige erro de digitação no botão de finalizar compra". Descrição: o botão exibia "comrpa"; a mudança altera só esse texto; para testar, basta abrir o carrinho. Espero a CI passar e a revisão aprovar; se pedirem mudanças, faço novos commits na mesma branch e dou push. Depois do merge do PR, volto para a main com git switch main, atualizo com git pull e apago a branch local com git branch -d fix/texto-botao-finalizar.',
        weak: 'Eu faria git add, git commit e git push e depois abriria um pull request no GitHub para alguém aprovar.',
      },
    },
  }),
);

export default course({
  slug: 'git-and-github-in-practice',
  title: 'Git e GitHub na Prática',
  description:
    'Pare de guardar o projeto em zips. Em lições curtas você aprende a registrar o seu código com Git, criar branches, resolver conflitos sem pânico e desfazer erros, e a trabalhar em equipe no GitHub com pull requests, treinando em situações reais do dia a dia de quem programa.',
  difficulty: 1,
  categories: ['programming'],
  audience:
    'Quem já escreve algum código e nunca usou Git, ou usa decorando comandos sem entender o que eles fazem. Não exige experiência com terminal além de abrir uma pasta e digitar comandos.',
  outcomes: [
    'Versionar um projeto do zero: criar o repositório, fazer commits pequenos e ler o histórico.',
    'Trabalhar com branches, fazer merge e resolver conflitos com segurança.',
    'Desfazer erros com o comando certo para cada situação, sem perder trabalho nem reescrever histórico compartilhado.',
    'Sincronizar com o GitHub e manter dependências e segredos fora do repositório.',
    'Escrever mensagens de commit úteis e levar uma mudança da branch ao merge por um pull request.',
  ],
  modules: [controleDeVersao, ramificacoes, paraOGitHub, trabalhoEmEquipe],
});
