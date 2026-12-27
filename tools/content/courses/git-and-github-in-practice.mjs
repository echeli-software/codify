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
} from '../lib/blocks.mjs';

// ─── Module 1 — Version control from scratch ───────────────────────────────

const versionControl = module(
  'Version control from scratch',
  'Why version your code, how Git organizes your project, and the cycle you will repeat every day: edit, stage, commit and check the history.',

  reading({
    title: 'Why version your code',
    minutes: 5,
    teaches: ['git.version-control'],
    content: [
      h2('The folder everyone has had'),
      p(
        'You are building the final project for a class. On Friday, afraid of breaking what works, you zip everything into `final_project.zip`. On Saturday `final_project_v2.zip` is born. On Sunday night, `final_project_v2_really_final.zip`.',
      ),
      p(
        'On Monday the login stops working, and nobody can say which zip still had it right or what changed from one to the next. To make things worse, your teammate edited the same file and sent you her version in a chat message.',
      ),
      h2('What version control solves'),
      p(
        'A **version control system** keeps track of how the project evolves, so you do not have to. Instead of copies of the folder, it records each change with a date, an author and an explanation. That gives you three things a zip never will:',
      ),
      ul(
        '**History**: you can see what changed, when, who changed it and why.',
        '**Going back in time**: if something broke, you recover yesterday’s version of one file or of the whole project.',
        '**Parallel work**: two people change the same project at the same time and combine the result later, without one erasing the other’s work.',
      ),
      h2('Git is not GitHub'),
      p(
        '**Git** is the most widely used version control system in the world. It is a program that runs **on your computer**, works without an internet connection and needs no account anywhere.',
      ),
      p(
        '**GitHub** is a website that hosts projects versioned with Git, so you can keep a copy outside your machine and work as a team. There are similar services, such as GitLab and Bitbucket. You can use Git without GitHub; the other way around makes no sense.',
      ),
      p('To check whether Git is installed, open a terminal and run:'),
      code(
        'bash',
        `git --version
git version 2.47.0`,
      ),
      info(
        'If you see a version number, you are ready. If the command is not recognized, install Git from the official site, git-scm.com, before you continue.',
      ),
      quiz({
        question:
          'Which sentence correctly describes the relationship between Git and GitHub?',
        options: [
          'They are two names for the same program',
          'Git is the old version of GitHub',
          'Git is the version control program; GitHub is a website that hosts projects that use Git',
          'Git only works while you are connected to GitHub',
        ],
        correct: 2,
        hint: 'Think about where each of the two runs, and what you could still do with the internet switched off.',
        explanation:
          'Git runs on your machine and keeps the history by itself, even offline. GitHub is a service built around it, for hosting and sharing those projects.',
      }),
      quiz({
        kind: 'multiple',
        question:
          'Which of these problems of the folder full of zips does version control solve?',
        options: [
          'Finding out what changed between two versions',
          'Recovering an earlier version that worked',
          'Writing the code faster',
          'Combining the work of two people on the same project',
        ],
        correct: [0, 1, 3],
        hint: 'For each item, ask: would a record of every change, with its date and author, help with this?',
        explanation:
          'History, going back in time and parallel work are what version control delivers. It does not write code for you: it only guarantees that nothing you recorded gets lost.',
      }),
    ],
  }),

  reading({
    title: 'The repository and the three areas',
    minutes: 6,
    teaches: ['git.areas'],
    requires: ['git.version-control'],
    content: [
      h2('Turning a folder into a repository'),
      p(
        'Picture a folder called `shopping-list` with a single file, `index.html`. For Git to start looking after it, go into the folder in the terminal and run:',
      ),
      code(
        'bash',
        `git init
Initialized empty Git repository in /home/maya/shopping-list/.git/`,
      ),
      p(
        'The command creates a hidden folder called `.git`. That is where the history is stored. From now on, `shopping-list` is a **repository**. Your files stay exactly where they were.',
      ),
      h2('The three areas'),
      p(
        'Think of someone who sells online and packs the orders at home. The products are spread out on the table. Whatever goes in the next shipment is placed in an open box. When the box is right, it is sealed, labeled and put on the shelf. Git works the same way:',
      ),
      table(
        ['Area', 'In the analogy', 'What it is'],
        [
          '**Working directory**',
          'The table',
          'The project folder, with the files you edit',
        ],
        [
          '**Staging area**',
          'The open box',
          'The changes chosen to go into the next record',
        ],
        [
          '**Repository**',
          'The shelf',
          'The history already saved, inside `.git`',
        ],
      ),
      p(
        'The middle area looks like bureaucracy, but it is what lets you choose: out of five changed files, record only the two that belong to the same idea.',
      ),
      h2('git status: where everything is'),
      p(
        'The command you will type most often is the one that shows the current situation:',
      ),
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
        '**Untracked** means the file is on the table, but Git is not following it yet. `git status` usually suggests the next command itself, so it pays to read the whole output. The first line mentions a *branch*, which is the subject of the next module.',
      ),
      tip(
        'Run `git status` before and after any Git command. It changes nothing and prevents most scares.',
      ),
      quiz({
        kind: 'match',
        question: 'Match each Git area with what it holds.',
        pairs: [
          ['Working directory', 'The files as they are in the folder now'],
          ['Staging area', 'The changes set aside for the next record'],
          ['Repository', 'The history saved inside .git'],
        ],
        distractors: ['A copy of the project on the GitHub website'],
        hint: 'Follow one edit on its journey: where is it born, where does it wait, and where is it kept for good?',
        explanation:
          'You edit in the working directory, choose what goes into the staging area and save to the repository. All three areas live on your machine; GitHub takes no part in this cycle.',
      }),
      quiz({
        question:
          'What happens to the files in the folder when you run `git init`?',
        options: [
          'Nothing changes in them; Git only creates the hidden `.git` folder to store the history',
          'They are sent to GitHub',
          'They are moved into the `.git` folder',
          'They start being tracked and recorded automatically every time you save',
        ],
        correct: 0,
        hint: 'Imagine running git status right after git init. Where would the files be, and under which heading would they appear?',
        explanation:
          '`git init` only prepares the repository. The files stay in place and show up as untracked: Git records only what you tell it to record.',
      }),
    ],
  }),

  reading({
    title: 'Your first commit',
    minutes: 6,
    teaches: ['git.commit'],
    requires: ['git.areas'],
    content: [
      h2('First of all: who are you'),
      p(
        'Every record in Git carries the name of whoever made it. Set this up once per computer:',
      ),
      code(
        'bash',
        `git config --global user.name "Maya Chen"
git config --global user.email "maya@example.com"`,
      ),
      h2('From the table to the box: git add'),
      p(
        'The shopping list’s `index.html` is still untracked. To put it in the staging area:',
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
      h2('Sealing the box: git commit'),
      code(
        'bash',
        `git commit -m "Add shopping list home page"
[main (root-commit) 3f2a9c1] Add shopping list home page
 1 file changed, 12 insertions(+)
 create mode 100644 index.html`,
      ),
      p(
        'A **commit** is a snapshot of the whole project at that moment, together with a **message** (the text after `-m`), the **author** and the date. Each commit points to the one before it, and that chain of snapshots is the history.',
      ),
      h2('The cycle repeats'),
      p(
        'After the commit, the table and the shelf match. When you edit the file again, `git status` shows it as **modified**, and the change only goes into the next commit if you run `git add` once more.',
      ),
      warn(
        '`git add` copies into the staging area the version of the file **at that instant**. If you edit the file after the `add`, the new edit stays out of the commit until you `add` again.',
      ),
      p(
        'To stage everything that changed in the current folder at once, there is `git add .` (with a dot at the end). It is handy, but check `git status` first so you do not take along something you should not.',
      ),
      h2('Small commits'),
      p(
        'Make one commit per complete idea: "add quantity field", "fix page title". Small commits are easy to understand, to review and to undo. One giant end-of-day commit mixes everything together and helps nobody, including you a month from now.',
      ),
      quiz({
        question:
          'You changed `index.html` and `style.css`, ran `git add index.html` and then `git commit -m "Adjust title"`. What does the new commit record?',
        options: [
          'The changes in both files, because a commit always takes everything that was changed',
          'Only the change in `index.html`; the one in `style.css` stays in the folder, outside the history',
          'No change at all, because the second file was not added',
          'Only the change in `style.css`, which was left behind',
        ],
        correct: 1,
        hint: 'A commit is built from only one of the three areas. Which one, and what was in it when you ran git commit?',
        explanation:
          'A commit saves what is in the staging area, and only `index.html` was put there. The change in `style.css` is not lost: it remains as modified, waiting for a `git add`.',
      }),
      quiz({
        question:
          'You ran `git add list.js`, then fixed one more line of `list.js` and committed without another `add`. Which version of the file went into the commit?',
        options: [
          'The most recent version, with the fixed line',
          'None: Git refuses the commit when the file has changed',
          'Both versions, one in each commit',
          'The version from the moment of `git add`, without the last fix',
        ],
        correct: 3,
        hint: 'Put the three actions on a timeline. Does git add keep a link to the file or a copy of it?',
        explanation:
          'The staging area holds a copy of the file made at the time of the `add`. The later fix stayed only in the working directory; `git status` would show the same file as both staged and modified.',
      }),
    ],
  }),

  reading({
    title: 'Reading the history',
    minutes: 6,
    teaches: ['git.history'],
    requires: ['git.commit'],
    content: [
      h2('What has been done here?'),
      p(
        'A few commits later, you want to look back at the path the project took. `git log` lists the commits with author, date and message. Most of the time the short version is enough:',
      ),
      code(
        'bash',
        `git log --oneline
9b1d4e7 Add quantity field
c81a0f2 Fix page title
3f2a9c1 Add shopping list home page`,
      ),
      p(
        'The most recent commit comes first. The code at the start of each line is the **hash**: the identity of the commit, computed from its contents. The full hash has 40 characters, but the first 7 are usually enough to point at a commit in any command.',
      ),
      h2('What have I changed since then?'),
      p(
        '`git diff` shows, line by line, what you changed in the working directory and **have not yet put** in the staging area:',
      ),
      code(
        'diff',
        `diff --git a/index.html b/index.html
index 5d3c1a2..8e4f7b9 100644
--- a/index.html
+++ b/index.html
@@ -5,3 +5,4 @@
   <ul>
     <li>Rice</li>
+    <li>Beans</li>
   </ul>`,
      ),
      ul(
        'Lines with `+` were added; lines with `-` were removed.',
        'Lines with no sign are context, to help you find your place.',
        'A changed line shows up as a removal followed by an addition.',
      ),
      p(
        'To see what **is already** in the staging area, waiting for the commit, use `git diff --staged`.',
      ),
      h2('What did this commit do?'),
      p(
        '`git show` followed by a hash displays the details of that commit and the diff it introduced:',
      ),
      code('bash', 'git show c81a0f2'),
      tip(
        'When the output is long, Git opens a pager. Use the arrow keys to scroll and the `q` key to quit.',
      ),
      quiz({
        question:
          'You edited two files and ran `git add .`. Then you ran `git diff` and nothing appeared. Why?',
        options: [
          'Because `git add .` undid the edits',
          'Because `git diff` only works after the first commit of the day',
          'Because plain `git diff` shows only what has not gone to the staging area yet, and everything is already there',
          'Because the changes have already been saved in the history',
        ],
        correct: 2,
        hint: 'git diff compares two areas. Which two are they, and what does each one contain after git add . has run?',
        explanation:
          'After the `add`, the working directory and the staging area are identical, so there is no difference to show. The changes are not a commit yet: to see them, use `git diff --staged`.',
      }),
      quiz({
        kind: 'match',
        question: 'Match each question with the command that answers it.',
        pairs: [
          ['What were the latest commits?', 'git log --oneline'],
          ['What did I change and not stage yet?', 'git diff'],
          ['What will go into the next commit?', 'git diff --staged'],
          ['What did commit c81a0f2 change?', 'git show c81a0f2'],
        ],
        hint: 'Is each question about a list, a single commit or a comparison? For the comparisons, work out which two areas are involved.',
        explanation:
          '`log` lists commits, `diff` compares what is in the folder with what is staged, `diff --staged` compares what is staged with the last commit, and `show` details one specific commit.',
      }),
    ],
  }),

  quizLesson({
    title: 'Review: the basic cycle',
    minutes: 6,
    practices: ['git.areas', 'git.commit', 'git.history'],
    content: [
      p(
        'Six questions about the cycle you will repeat many times a day. In each one, picture where the change is: in the folder, in the staging area or in the history.',
      ),
      quiz({
        kind: 'order',
        question:
          'You are going to fix a typo in a project that already has commits. Put the steps in order.',
        options: [
          'Edit the file and save',
          'Run `git status` to check what changed',
          'Run `git add` on the fixed file',
          'Run `git commit -m` with a message',
          'Run `git log --oneline` to confirm the new commit',
        ],
        hint: 'Follow the change through the three areas. A check only makes sense once there is something for it to show.',
        explanation:
          'The change is born in the working directory, goes through the staging area with `add` and only then is saved by `commit`. The `status` before and the `log` after are the checks that prevent surprises.',
      }),
      quiz({
        kind: 'match',
        question: 'Match each command with what it does.',
        pairs: [
          ['git init', 'Turns the current folder into a repository'],
          ['git status', 'Shows which area each change is in'],
          ['git add', 'Copies changes into the staging area'],
          ['git commit -m', 'Saves what is staged to the history'],
        ],
        distractors: ['Sends the project to GitHub'],
        hint: 'For each command, ask whether it changes anything and, if it does, which area is different afterwards.',
        explanation:
          'None of these four commands uses the internet: they all work on the local repository. Sending to GitHub is a separate step, which you will see in module 3.',
      }),
      quiz({
        question:
          '`git status` shows `notes.txt` under "Untracked files". What does that mean?',
        options: [
          'The file was deleted from the history',
          'The file is staged for the next commit',
          'The file has an error that blocks the commit',
          'The file exists in the folder, but Git is not tracking it yet',
        ],
        correct: 3,
        hint: 'Imagine you have just created a file and have not run any other command on it. How would git status list it?',
        explanation:
          'An untracked file is one that never went through `git add`. It is not part of any commit and only enters the history once you add it.',
      }),
      code(
        'bash',
        `git log --oneline
a41c9d0 Remove duplicate item
77e2b15 Add clear list button
3f2a9c1 Add shopping list home page`,
      ),
      quiz({
        question: 'In the history above, which is the most recent commit?',
        options: [
          '`a41c9d0`, because the log shows commits from newest to oldest',
          '`3f2a9c1`, because the log follows the order in which the commits were created',
          '`77e2b15`, because its hash starts with the highest number',
          'There is no way to know without seeing the dates',
        ],
        correct: 0,
        hint: 'Read the messages: one of them describes the start of the project. Where does it sit in the list?',
        explanation:
          '`git log` starts at the most recent commit and goes down to the first one. A hash is an identity computed from the contents and says nothing about order.',
      }),
      quiz({
        kind: 'multiple',
        question: 'What does a commit store?',
        options: [
          'A snapshot of the project at that moment',
          'The message written by whoever committed',
          'The author and the date',
          'The changes that were left out of the staging area',
        ],
        correct: [0, 1, 2],
        hint: 'Think of what you set aside, what you type and what Git fills in by itself. Does each item come from one of these?',
        explanation:
          'A commit is the snapshot of what was staged, with a message, an author and a date. Whatever did not go through `git add` is left out and stays only in your folder.',
      }),
      quiz({
        question:
          'You want to review exactly what will go into the commit you are about to make. Which command do you use?',
        options: [
          '`git log --oneline`',
          '`git diff --staged`',
          '`git init`',
          '`git show`',
        ],
        correct: 1,
        hint: 'This commit does not exist yet, so its contents are waiting in one of the areas. Which command looks at that area?',
        explanation:
          '`git diff --staged` compares the staging area with the last commit, which means it shows the contents of the commit you are putting together. `git show` without a hash shows the last commit already made.',
      }),
    ],
  }),
);

// ─── Module 2 — Branching and undoing ──────────────────────────────────────

const branching = module(
  'Branching and undoing',
  'Branches to experiment without fear, merge to bring the work together, conflicts resolved calmly and the right command to undo each kind of mistake.',

  reading({
    title: 'Branches: parallel timelines',
    minutes: 6,
    teaches: ['git.branch'],
    requires: ['git.commit'],
    content: [
      h2('Experimenting without breaking things'),
      p(
        'The shopping list works and your friends already use it. You want to try a new layout, which will take a few days and might not work out. If you do that directly on the version that works, it will be broken along the way.',
      ),
      p(
        'A **branch** is a parallel timeline: you create one, make commits on it, and the main line stays intact. The main line is called `main`.',
      ),
      h2('Creating and switching'),
      code(
        'bash',
        `git switch -c new-layout
Switched to a new branch 'new-layout'

git branch
  main
* new-layout`,
      ),
      ul(
        '`git switch -c name` creates the branch from where you are and switches to it right away.',
        '`git branch` lists the branches; the asterisk marks the current one.',
        '`git switch main` goes back to the main one.',
      ),
      p(
        'When you switch branches, the files in the folder change to reflect that timeline. The new layout disappears when you go back to `main` and reappears when you return to `new-layout`.',
      ),
      h2('A branch is just a label'),
      p(
        'Under the hood, a branch is a label stuck on a commit. When you make a commit, the label of the current branch moves forward to it; the others stay where they were. That is why creating a branch is instant: nothing is copied.',
      ),
      p(
        'And how does Git know which one is current? Through a marker called **HEAD**, the "you are here" of the repository. The log shows both:',
      ),
      code(
        'bash',
        `git log --oneline
e5a7d10 (HEAD -> new-layout) Change header colors
9b1d4e7 (main) Add quantity field
c81a0f2 Fix page title`,
      ),
      h2('Why not work directly on main'),
      p(
        '`main` is the version everyone trusts. With each task on its own branch, the main line keeps working, you can drop an experiment without leaving a trace, and you can pause one task to take care of another.',
      ),
      info(
        'In older tutorials you will see `git checkout -b name` and `git checkout main`. They do the same as `git switch -c name` and `git switch main`. Another leftover: if your main branch is called `master`, run `git branch -M main` to rename it.',
      ),
      quiz({
        question:
          'You are on `main`, run `git switch -c test` and make a commit. Which commit does `main` point to now?',
        options: [
          'The new commit, because `test` was created from `main`',
          'The same commit as before; only the `test` label moved forward',
          'None, because `main` is locked while another branch exists',
          'The first commit of the repository',
        ],
        correct: 1,
        hint: 'A branch is a label on a commit. Which label was HEAD pointing to at the moment you made the commit?',
        explanation:
          'A commit moves only the branch you are on, the one HEAD points to. `main` stays at the commit it was on when you left it.',
      }),
      quiz({
        question: 'What is HEAD?',
        options: [
          'The first commit of the repository',
          'The most important branch of the project',
          'The copy of the repository on GitHub',
          'The marker that shows which branch (and commit) you are on right now',
        ],
        correct: 3,
        hint: 'Remember the log output, where HEAD appears next to a name. What changes there when you run git switch?',
        explanation:
          'HEAD is the "you are here". It points to the current branch, and that is how Git knows which label to move forward when you make a commit.',
      }),
    ],
  }),

  reading({
    title: 'Bringing work together with merge',
    minutes: 6,
    teaches: ['git.merge'],
    requires: ['git.branch'],
    content: [
      h2('The layout is ready'),
      p(
        'The `new-layout` branch has two commits and the result looks good. What is left is taking that work to `main`. That is a **merge**. The rule that keeps you from getting confused: you stand on the branch that will **receive** the work and say which branch it comes from.',
      ),
      code(
        'bash',
        `git switch main
git merge new-layout
Updating 9b1d4e7..e5a7d10
Fast-forward
 style.css | 24 ++++++++++++++++++++++++
 1 file changed, 24 insertions(+)`,
      ),
      h2('Fast-forward: just moving the label'),
      p(
        'Notice the word **Fast-forward**. Since you created `new-layout`, `main` has not gained a single commit. There was nothing to combine: Git only had to move the `main` label forward to the last commit of the other branch. The history is still a straight line.',
      ),
      h2('Merge commit: joining two paths'),
      p(
        'Now imagine that, while the layout was being built, you went back to `main` and committed an urgent fix. Each branch has commits the other does not have. In that case Git combines the two and creates a **merge commit**, a commit with two parents that marks the point where the paths met.',
      ),
      code(
        'bash',
        `git merge new-layout
Merge made by the 'ort' strategy.
 style.css | 24 ++++++++++++++++++++++++
 1 file changed, 24 insertions(+)`,
      ),
      p(
        'Before creating the merge commit, Git opens the editor with a ready-made message; just save and close. To see the paths meeting, run `git log --oneline --graph`.',
      ),
      h2('Deleting the branch afterwards'),
      p(
        'With the work on `main`, the `new-layout` label is no longer needed. Deleting the branch removes only the label; the commits are already part of the main line.',
      ),
      code(
        'bash',
        `git branch -d new-layout
Deleted branch new-layout (was e5a7d10).`,
      ),
      tip(
        'Lowercase `-d` is safe: it refuses to delete a branch whose work has not been merged yet. To throw away an experiment on purpose, use uppercase `-D`.',
      ),
      quiz({
        question:
          'You created the `footer` branch from `main`, made three commits on it, and `main` did not change in the meantime. What does `git merge footer`, run on `main`, do?',
        options: [
          'A fast-forward: the `main` label moves to the last commit of `footer`, with no new commit',
          'It creates a merge commit with two parents',
          'It deletes the `footer` branch and copies the files',
          'It fails, because `main` needs new commits to accept the merge',
        ],
        correct: 0,
        hint: 'Draw the two branches from the point where they split. Is there anything on main that footer does not have?',
        explanation:
          'With no new commits on `main`, there are no two paths to combine. Git only moves the label forward. A merge commit appears when both branches have moved on.',
      }),
      quiz({
        question:
          'You want to take the work from the `login` branch to `main`. What do you do?',
        options: [
          'Stay on `login` and run `git merge main`',
          'Stay on `login` and run `git branch -d main`',
          'Go to `main` with `git switch main` and run `git merge login`',
          'Run `git switch -c main` to recreate the main branch',
        ],
        correct: 2,
        hint: 'A merge changes only one of the two branches. Is it the one you name in the command or the one you are on?',
        explanation:
          'A merge changes the branch you are on. For `main` to receive the work, that is where you need to be. `git merge main` inside `login` would do the opposite: bring `main` into `login`.',
      }),
    ],
  }),

  reading({
    title: 'Conflicts without panic',
    minutes: 7,
    teaches: ['git.conflicts'],
    requires: ['git.merge'],
    content: [
      h2('When Git asks for your help'),
      p(
        'On the `new-title` branch you changed the page title. On `main`, having forgotten about that, you changed the same title in a different way. When you merge:',
      ),
      code(
        'bash',
        `git merge new-title
Auto-merging index.html
CONFLICT (content): Merge conflict in index.html
Automatic merge failed; fix conflicts and then commit the result.`,
      ),
      p(
        'This is a **conflict**. It is not a mistake of yours or a defect in Git. When the branches change different files, or different parts of the same file, Git combines everything by itself. When both change **the same lines**, it has no way of guessing which version should win, and it hands the decision to you.',
      ),
      h2('Reading the markers'),
      p(
        'Git stops the merge halfway and marks the disputed part inside the file:',
      ),
      code(
        'text',
        `<<<<<<< HEAD
    <h1>Shopping list for the week</h1>
=======
    <h1>My shopping list</h1>
>>>>>>> new-title`,
      ),
      ul(
        'Between `<<<<<<< HEAD` and `=======` is the version from the branch you are on (here, `main`).',
        'Between `=======` and `>>>>>>> new-title` is the version coming from the other branch.',
      ),
      h2('Resolving'),
      ol(
        'Run `git status`: the files in conflict are listed as *both modified*.',
        'Open each one and leave the passage the way it should be: one side, the other, or a combination of the two.',
        'Delete the three marker lines.',
        'Run `git add` on the file to say it is resolved.',
        'Run `git commit` to conclude the merge; the message is already filled in.',
      ),
      warn(
        'Resolving is not picking a side on autopilot. Understand what each version was trying to do, and test the result before you commit. Markers forgotten in the file break the code.',
      ),
      h2('The emergency exit'),
      p(
        'If the conflict showed up at a bad time, or you got lost while resolving it, you can give up on the merge and go back to where you were:',
      ),
      code('bash', 'git merge --abort'),
      p(
        'Nothing is lost: both branches stay as they were and you try again later.',
      ),
      quiz({
        question: 'In which situation does Git report a merge conflict?',
        options: [
          'Whenever both branches have new commits',
          'When one branch created a file the other does not have',
          'When the branches changed different files',
          'When both branches changed the same lines of the same file in different ways',
        ],
        correct: 3,
        hint: 'Git combines most changes on its own. In each situation, ask whether it would have to guess what you want.',
        explanation:
          'Changes in different files or different passages are combined automatically. A conflict only appears when there are two versions of the same passage and Git cannot decide which one is right.',
      }),
      quiz({
        kind: 'order',
        question:
          'The merge stopped with a conflict in `index.html`. Put the steps to resolve it in order.',
        options: [
          'Run `git status` to see which files are in conflict',
          'Edit the file, leave the final passage and delete the markers',
          'Run `git add index.html`',
          'Run `git commit` to conclude the merge',
        ],
        hint: 'One of these commands tells Git that the file is settled. What has to be true before you say that, and what has to wait for it?',
        explanation:
          'The `add` is the signal that the file is resolved, so it only comes after the edit. The final `commit` creates the merge commit that was left pending when Git stopped.',
      }),
    ],
  }),

  reading({
    title: 'Undoing things',
    minutes: 7,
    teaches: ['git.undo'],
    requires: ['git.history'],
    content: [
      h2('First: which area is the mistake in?'),
      p(
        'Sooner or later you will edit the wrong file, stage what you should not, or commit with the wrong message. The command that undoes it depends on where the mistake is.',
      ),
      table(
        ['Situation', 'Command', 'What happens'],
        [
          'I edited a file and want to throw the edit away',
          '`git restore file`',
          'The file goes back to what it was. The edit is lost for good',
        ],
        [
          'I ran `git add` on the wrong file',
          '`git restore --staged file`',
          'It leaves the staging area; the edit stays in the folder',
        ],
        [
          'I got the message wrong or forgot a file in the last commit',
          '`git commit --amend`',
          'Replaces the last commit with a new, corrected one',
        ],
      ),
      p(
        'To include a forgotten file, run `git add` on it and then `git commit --amend`. The corrected commit gets **a different hash**: to Git, it is a different commit.',
      ),
      h2('Undoing a commit: revert or reset'),
      p(
        'For commits that are already in the history there are two very different paths.',
      ),
      p(
        '`git revert` creates a **new commit** that does the opposite of the commit you name. Nothing is erased: the history shows the mistake and the correction.',
      ),
      code('bash', 'git revert 9b1d4e7'),
      p(
        '`git reset` **moves the label** of the current branch backwards, as if the last commits had never existed. `HEAD~1` means "one commit before the current one"; `HEAD~2`, two before.',
      ),
      code(
        'bash',
        `git reset --soft HEAD~1   # undoes the commit, keeps the changes staged
git reset --hard HEAD~1   # undoes the commit and discards the changes`,
      ),
      warn(
        '`--hard` also erases edits that were never committed, and those cannot be recovered. Run `git status` first.',
      ),
      h2('The rule that saves you headaches'),
      p(
        '`--amend` and `reset` **rewrite history**. On commits that exist only on your machine, that is harmless. On commits other people have already received, it is a problem: their history no longer matches yours.',
      ),
      p(
        'So: **do not rewrite history that has been shared**. If the commit has already left your machine, undo it with `git revert`.',
      ),
      quiz({
        kind: 'match',
        question: 'Match each situation with the right command.',
        pairs: [
          [
            'I want to discard the edit to a file I have not staged yet',
            'git restore file',
          ],
          [
            'I staged a file by mistake, but I want to keep the edit',
            'git restore --staged file',
          ],
          [
            'The message of the commit I just made came out wrong',
            'git commit --amend',
          ],
          [
            'A commit the team has already received needs to be undone',
            'git revert',
          ],
        ],
        distractors: ['git init'],
        hint: 'For each situation, ask where the mistake is now (folder, staging area or history) and whether anyone else already has it.',
        explanation:
          '`restore` takes care of the folder and the staging area. `--amend` fixes the last commit while it is yours alone. For what has already been shared, `revert` undoes it without rewriting anyone’s history.',
      }),
      quiz({
        question:
          'You ran `git restore --staged notes.txt`. What happened to the edits you had made to `notes.txt`?',
        options: [
          'They were discarded, and the file went back to the last commit',
          'They are still in the file; it only left the staging area',
          'They were saved in a new commit',
          'They were moved to another branch',
        ],
        correct: 1,
        hint: 'Your edit was in two areas at once. Which one does the --staged option name, and what about the other?',
        explanation:
          'With `--staged`, `restore` touches only the staging area. The file in the folder stays intact and shows up as modified again. What discards the edit is `git restore` without `--staged`.',
      }),
    ],
  }),

  scenarioLesson({
    title: 'I committed to the wrong branch',
    minutes: 6,
    practices: ['git.branch', 'git.undo'],
    content: [
      p(
        'You are a junior developer at an online hardware store. You spent the afternoon fixing the shipping calculation and made two careful commits. Only then did you look at the terminal and see it: you were on `main` the whole time. The team rule is clear: every task on its own branch.',
      ),
      p(
        'Nothing has been pushed to GitHub yet. You message Priya, the senior developer on the team. She is not going to hand you the answer: she is going to ask questions.',
      ),
    ],
    scenario: scenario(
      node(
        'start',
        'Priya, senior developer',
        'Breathe. You have not pushed anything, so those two commits exist only on your machine, and that is the best news possible. Before you type anything: what is your first move?',
        go(
          'Run git status and git log --oneline to see exactly where I am and what I committed',
          'looked',
        ),
        end(
          'Delete the project folder and download everything again from GitHub; I will redo the fix afterwards',
          'An afternoon of work lost',
          'endDeleted',
          'bad',
        ),
        end(
          'Push main to GitHub as it is, before I lose the work',
          'Unreviewed code on main',
          'endPushed',
          'bad',
        ),
      ),
      node(
        'looked',
        'Priya, senior developer',
        'Good. The status says you are on main with nothing pending, and the log shows your two commits at the top, right above the team’s last commit. The work is fine, it just has the wrong label on it. What do you do first?',
        go(
          'git switch -c fix-shipping: I create the branch right here, pointing at my commits',
          'branchCreated',
        ),
        end(
          'git reset --hard HEAD~2 to clean up main, and then I create the fix-shipping branch',
          'Commits outside any branch',
          'endResetFirst',
          'bad',
        ),
      ),
      node(
        'branchCreated',
        'Priya, senior developer',
        'That is it. Now main and fix-shipping are two labels on the same commit, and your work is safe on the new branch. That leaves main: it still points at your commits. How do you put it back where it belongs?',
        end(
          'git switch main and git reset --hard HEAD~2: main goes back two commits and fix-shipping keeps them',
          'Every commit in its place',
          'endGood',
          'good',
        ),
        end(
          'git switch main and git revert on both commits, so I do not rewrite history',
          'Main with four extra commits',
          'endRevert',
          'ok',
        ),
        end(
          'I leave main as it is and keep working only on fix-shipping',
          'Local main out of sync',
          'endLeft',
          'ok',
        ),
      ),
      closing(
        'endGood',
        'Priya, senior developer',
        'Perfect. You first stuck a new label on the commits and only then moved main back, so at no point was the work left loose. And reset was the right tool here because those commits never left your machine: rewriting history nobody has received gets in nobody’s way. Now carry on with fix-shipping as usual.',
      ),
      closing(
        'endDeleted',
        'Priya, senior developer',
        'It worked in the sense that main is clean, but you threw away a whole afternoon to solve something that needed two commands. Commits you have made almost never need to be redone: a branch is just a label, and moving labels around is cheap. Next time, before deleting anything, run git status and git log, and ask.',
      ),
      closing(
        'endPushed',
        'Priya, senior developer',
        'The fear of losing the work is understandable, but it was never at risk: a commit made is a commit saved. By pushing, you put the shipping fix on everyone’s main with no review, and what was a local slip became shared history. Now you cannot simply move the label anymore: undoing it takes a revert the whole team will see. While the mistake is yours alone, fix it before you push.',
      ),
      closing(
        'endResetFirst',
        'Priya, senior developer',
        'The order mattered. When you ran the reset, main was the only label pointing at your commits. By moving it back you left them with no branch at all, and fix-shipping was born empty, on the old commit. This time I managed to recover them with you, because for a while Git keeps a record of the places HEAD has been. But it was an unnecessary scare. First stick the new label on the work, then move the old one.',
      ),
      closing(
        'endRevert',
        'Priya, senior developer',
        'The intention was good, but the rule about not rewriting applies to shared history, and those commits never left your machine. A revert does not take commits off the branch, it adds more: your main now has the two originals plus two undoing them, four commits GitHub does not have. The content is back to normal, your local main still differs from the team’s main, and those reverts will confuse the merge of fix-shipping later on. Here the reset was cleaner.',
      ),
      closing(
        'endLeft',
        'Priya, senior developer',
        'The work is safe on the right branch, and that is the main thing. But your local main still has two commits the team’s main does not have. The next branch you create from it will carry the shipping fix along for the ride, mixing two tasks. You skipped the last step: going back to main and moving it back with git reset --hard HEAD~2.',
      ),
    ),
  }),

  quizLesson({
    title: 'Review: branches and undoing',
    minutes: 7,
    practices: ['git.branch', 'git.merge', 'git.conflicts', 'git.undo'],
    content: [
      p(
        'Six questions about the module. The first one asks you to read a real conflict, markers and all.',
      ),
      p(
        'You are on `main` and ran `git merge free-shipping-150`. The merge stopped and the file `shipping.js` looks like this:',
      ),
      code(
        'text',
        `function calculateShipping(total) {
<<<<<<< HEAD
  if (total >= 200) return 0;
=======
  if (total >= 150) return 0;
>>>>>>> free-shipping-150
  return 25;
}`,
      ),
      quiz({
        question:
          'The team confirmed that free shipping now starts at 150. What should the passage look like before `git add`?',
        options: [
          'As it is: Git removes the markers by itself when you commit',
          'With both `if` lines, just without the markers',
          'With only the line `if (total >= 150) return 0;`, and no markers',
          'With nothing between `<<<<<<<` and `>>>>>>>`, deleting the whole block',
        ],
        correct: 2,
        hint: 'Read the passage as finished code: would JavaScript understand every line, and does each one still have a reason to be there?',
        explanation:
          'Resolving means leaving the file the way it should exist. The valid rule is the 150 one, which came from the `free-shipping-150` branch. Git does not remove the markers, and keeping both `if` lines would leave the old rule in the code for no reason.',
      }),
      quiz({
        question:
          'You run `git branch -d draft` and Git refuses, warning that the branch is not fully merged. What does that mean?',
        options: [
          'The `draft` branch has commits that are not on the current branch, and deleting it could leave that work behind',
          'The `draft` branch is corrupted',
          'Branches can only be deleted through GitHub',
          'You need to be on `draft` to delete it',
        ],
        correct: 0,
        hint: 'Look at the word merged in the warning. What does it say about the work on draft, and why would lowercase -d care?',
        explanation:
          '`-d` protects unmerged work. If the content still matters, merge it first; if it was an experiment to throw away, uppercase `-D` deletes it anyway.',
      }),
      quiz({
        kind: 'multiple',
        question: 'Which statements about branches are true?',
        options: [
          'Creating a branch does not copy the project files; it is just a new label on a commit',
          'A commit made on one branch moves every branch of the repository forward',
          'Deleting a branch that was already merged does not delete the commits that went into `main`',
          'When you switch branches, the files in the folder change to that branch’s version',
        ],
        correct: [0, 2, 3],
        hint: 'Picture the log with two branches and act out each statement: what moves, what stays, and what does the folder show?',
        explanation:
          'A branch is a label: cheap to create and to delete. A commit moves only the current branch, the one HEAD points to, and the folder always reflects the branch you are on.',
      }),
      quiz({
        kind: 'order',
        question:
          'You are going to add a footer to the site without touching `main` directly. Put the steps in order.',
        options: [
          'Run `git switch -c footer`',
          'Edit the files and make the commits',
          'Run `git switch main`',
          'Run `git merge footer`',
          'Run `git branch -d footer`',
        ],
        hint: 'At each step, ask which branch you need to be on and what must already exist for the command to make sense.',
        explanation:
          'The work happens on the branch. For `main` to receive the result, you need to be on it when you merge. The branch is only deleted afterwards, once the commits are part of the main line.',
      }),
      quiz({
        question: 'What does `git commit --amend` do to the last commit?',
        options: [
          'It creates a second commit that undoes the first',
          'It deletes the commit and discards the changes',
          'It sends the commit to another branch',
          'It replaces the commit with a new one, with a different hash, that contains the correction',
        ],
        correct: 3,
        hint: 'Compare git log --oneline before and after the command. Does the number of commits change? Is the top line identical?',
        explanation:
          '`--amend` rewrites the last commit: the old one leaves the branch’s history and a new one takes its place. Because the hash changes, it should only be used on commits that have not been shared yet.',
      }),
      quiz({
        question:
          'Halfway through resolving a conflict you realize you need to talk to a teammate before deciding. How do you go back to the state before the merge?',
        options: [
          '`git restore --staged .`',
          '`git merge --abort`',
          '`git branch -D main`',
          '`git commit --amend`',
        ],
        correct: 1,
        hint: 'What state is the repository in right now: something staged by mistake, a finished commit, or an operation that stopped halfway?',
        explanation:
          '`git merge --abort` cancels the merge in progress and puts the branch back where it was before. Both branches stay intact for another attempt.',
      }),
    ],
  }),
);

// ─── Module 3 — From your computer to GitHub ───────────────────────────────

const toGitHub = module(
  'From your computer to GitHub',
  'Remote repositories, what should stay out of the repository, and commit messages that help whoever reads the history.',

  reading({
    title: 'Remote repositories',
    minutes: 7,
    teaches: ['git.remote'],
    requires: ['git.branch'],
    content: [
      h2('A copy outside your machine'),
      p(
        'You have joined the team at Corner Market, which runs an online store. The code is on GitHub. That hosted repository is a **remote**: a copy of the project, with its whole history, that serves as the team’s meeting point.',
      ),
      p('To get your local copy:'),
      code(
        'bash',
        `git clone https://github.com/corner-market/store.git
cd store
git remote -v
origin  https://github.com/corner-market/store.git (fetch)
origin  https://github.com/corner-market/store.git (push)`,
      ),
      p(
        '`git clone` downloads the complete repository and records where it came from under the nickname **origin**. If the project was born on your machine with `git init`, you connect the two with `git remote add origin` followed by the address.',
      ),
      h2('Sending and receiving'),
      table(
        ['Command', 'What it does'],
        ['`git push`', 'Sends the commits of the current branch to the remote'],
        [
          '`git fetch`',
          'Downloads what is new on the remote, without touching your branches or your files',
        ],
        [
          '`git pull`',
          'Does a `fetch` and then merges what is new into the current branch',
        ],
      ),
      p(
        'After a `fetch`, the position of the remote’s main branch appears as `origin/main`, and you can peek at what arrived with `git log --oneline origin/main` before merging.',
      ),
      p(
        'A branch created on your machine does not exist on the remote yet. On the first push, say where it goes:',
      ),
      code('bash', 'git push -u origin coupon-discount'),
      p(
        '`-u` links the local branch to the one on the remote. From then on, `git push` and `git pull` with nothing else already know who to talk to.',
      ),
      h2('Push rejected'),
      code(
        'bash',
        `git push
 ! [rejected]        main -> main (fetch first)
error: failed to push some refs to 'https://github.com/corner-market/store.git'
hint: Updates were rejected because the remote contains work that you do
hint: not have locally.`,
      ),
      p(
        'Someone pushed commits after the last time you updated. Git refuses the push so it does not run over them. The way out is to bring in what is missing and try again: `git pull`, resolve conflicts if any appear, and `git push`.',
      ),
      warn(
        'You will find advice online to use `git push --force`. It makes the remote match your machine, **erasing the commits you do not have**. On a shared branch, that destroys your teammates’ work.',
      ),
      tip(
        'If `git pull` complains that it needs to know how to reconcile the branches, run `git config --global pull.rebase false` once. That tells pull to use the merge you already know.',
      ),
      quiz({
        question: 'What is the difference between `git fetch` and `git pull`?',
        options: [
          '`fetch` sends commits; `pull` receives them',
          '`fetch` only downloads what is new; `pull` downloads it and merges it into the current branch',
          '`fetch` works with GitHub; `pull`, with other sites',
          'There is no difference: they are two names for the same command',
        ],
        correct: 1,
        hint: 'After each command, would the files in your folder be different? Think of origin/main and of your own branch separately.',
        explanation:
          '`fetch` updates what you know about the remote (such as `origin/main`) without touching your work. `pull` is a `fetch` followed by a merge, which is why it can even produce a conflict.',
      }),
      quiz({
        question:
          'Your `git push` was rejected because the remote has commits you do not have. What is the next step?',
        options: [
          'Run `git push --force` so the remote accepts your version',
          'Delete the folder and clone the repository again',
          'Run `git pull` to bring in and merge the missing commits, and then `git push` again',
          'Run `git init` to restart the repository',
        ],
        correct: 2,
        hint: 'There is work on the remote and work on your machine. For each option, ask what would be left of both.',
        explanation:
          'The rejection is a safeguard: there is work on the remote that your copy does not know about. `pull` joins that work with yours, and then the push goes through. Forcing would erase your teammates’ commits, and cloning again would make you lose yours.',
      }),
    ],
  }),

  reading({
    title: 'What stays out of the repository',
    minutes: 6,
    teaches: ['git.gitignore'],
    requires: ['git.commit'],
    content: [
      h2('Twelve thousand untracked files'),
      p(
        'You installed the project’s dependencies and ran `git status`. The list of new files never ends: it is the `node_modules` folder, with thousands of files you did not write. A `git add .` now would take all of that into the history.',
      ),
      p(
        'Not everything in the folder belongs in the repository. To tell Git what to ignore, create a file called `.gitignore` in the project root, with one pattern per line:',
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
        'Files that match these patterns stop showing up in `git status` and are not picked up by `git add .`. The `.gitignore` itself is committed, so it applies to the whole team.',
      ),
      h2('What usually stays out'),
      ul(
        '**Dependencies** (`node_modules/`): they are downloaded again from the list that is already in the project.',
        '**Generated files** (`dist/`, `build/`): the result of compiling the code.',
        '**Logs and files from the system or the editor** (such as `.DS_Store`).',
        '**Secrets**: passwords, tokens and API keys, usually kept in a `.env` file.',
      ),
      info(
        '`.gitignore` only applies to files Git is not tracking yet. If the file has already been committed, run `git rm --cached file` and make a commit: Git stops tracking it and it stays in your folder.',
      ),
      h2('If a secret leaked'),
      p(
        'It happens: someone commits the `.env` with the database password and pushes. The reflex is to delete the file and make another commit. **That does not fix it.** The password is still in the history, in an earlier commit anyone with access can open. On public repositories, bots scan new commits for keys within minutes.',
      ),
      ol(
        '**Change the secret** at the service it belongs to: generate another password or revoke the key. Consider the old one compromised.',
        'Take the file out of the repository and add it to `.gitignore`.',
        'Tell the team.',
      ),
      tip(
        'Keep a `.env.example` in the repository with the names of the variables and no values. Whoever clones the project knows what needs to be configured.',
      ),
      quiz({
        question:
          'A teammate committed the payment service’s API key and pushed. What should be done first?',
        options: [
          'Delete the key from the file and make a new commit',
          'Add the file to `.gitignore`',
          'Make the repository private',
          'Revoke the key at the payment service and generate another one',
        ],
        correct: 3,
        hint: 'Assume someone copied the key a minute after the push. After each of these actions, would that copy still work?',
        explanation:
          'After the push, the key is in the history and may already have been copied. Only replacing it at the service it belongs to makes it useless. The other measures help avoid repeating the mistake, but they do not undo the leak.',
      }),
      quiz({
        kind: 'multiple',
        question:
          'Which of these items should be in the `.gitignore` of a JavaScript project?',
        options: [
          'The `node_modules/` folder',
          'The `.env` file with the passwords',
          'The `index.js` file with the application code',
          'The log files, with the pattern `*.log`',
        ],
        correct: [0, 1, 3],
        hint: 'For each item, ask: can it be generated or downloaded again, is it secret, or does it matter only on this machine?',
        explanation:
          'What stays out is whatever can be generated or downloaded again, whatever is specific to your machine and whatever is secret. The source code is exactly what the repository exists to keep.',
      }),
    ],
  }),

  reading({
    title: 'Commit messages that help',
    minutes: 6,
    teaches: ['git.commit-messages'],
    requires: ['git.commit'],
    content: [
      h2('A history that says nothing'),
      code(
        'bash',
        `git log --oneline
f3a91c2 finally works
8d02e7b tweaks
41bc9e0 fix
0a7d3f5 cart changes`,
      ),
      p(
        'The cart total is wrong in production and you need to find out which commit touched it. This history is no help: you would have to open the commits one by one. The message is the only part of a commit written for people, and the person who reads it most is you, months later.',
      ),
      h2('The title'),
      ul(
        'Start with an **imperative verb** that says what the commit does: "Add", "Fix", "Remove".',
        'Be specific and short: up to about 50 characters, with no period at the end.',
        'Avoid the personal diary ("fixed it", "trying again") and words that fit any commit ("tweaks", "improvements").',
      ),
      info(
        'Why "Fix" and not "Fixed" or "Fixes"? The messages Git writes itself are imperative ("Merge branch", "Revert"), and most projects follow suit. A quick test: a good title completes the sentence "If applied, this commit will...". If the repository you are in uses another style, follow the repository.',
      ),
      h2('The body: what and why'),
      p(
        'When the title is not enough, skip a line and write a short body. The *how* is already in the diff. What the diff does not tell is the **why**: what the problem was, what motivated the change.',
      ),
      code(
        'text',
        `Fix cart total for repeated items

The total counted each product only once, even when the
quantity was greater than 1. It now multiplies price by quantity.`,
      ),
      p(
        'To write a title and a body, run `git commit` without `-m`: Git opens the editor. Or use `-m` twice, the first for the title and the second for the body.',
      ),
      h2('One subject per commit'),
      p(
        'If the honest message needs an "and" ("Fix the total **and** change the button color"), those were two commits. Kept apart, each one can be understood, reviewed and undone without dragging the other along.',
      ),
      table(
        ['Bad', 'Good'],
        ['`fix`', '`Fix free shipping for orders of exactly $200`'],
        ['`tweaks`', '`Remove fax field from sign-up form`'],
        ['`finally works`', '`Add postal code validation to checkout`'],
      ),
      h2('Conventional Commits'),
      p(
        'Many teams adopt the **Conventional Commits** convention, which puts a type before the title: `fix: correct cart total`, `feat: add discount coupon`, `docs: update install instructions`. It is not mandatory, but it is common; if the project uses it, use it too.',
      ),
      quiz({
        question:
          'Which of these messages is the most useful to someone reading the history six months from now?',
        options: [
          '`Fix installment calculation when the amount has cents`',
          '`Bug fix`',
          '`Fixed that problem Sam mentioned`',
          '`Update payment.js`',
        ],
        correct: 0,
        hint: 'Imagine having only the message, with no diff and nobody to ask. Would you know what the commit did?',
        explanation:
          'It says what was done and in which situation, without making the reader open the diff. "Bug fix" fits any commit, the third depends on a conversation nobody will remember, and the last one only repeats the file name, which Git already shows.',
      }),
      quiz({
        question:
          'You fixed a bug in the login and, while you were at it, renamed variables in the cart. How do you record it?',
        options: [
          'A single commit, with the message "Several tweaks"',
          'A single commit, with the message "Fix login and rename cart variables"',
          'Two commits, one per subject, each with its own message',
          'No commit until more changes pile up',
        ],
        correct: 2,
        hint: 'Imagine that next week you need to undo the renaming. In each option, what would happen to the login fix?',
        explanation:
          'These are two unrelated changes. In separate commits, you can revert the renaming without losing the login fix, and each message describes exactly what the commit contains. Use `git add` file by file to put each one together.',
      }),
    ],
  }),

  aiPrompt({
    title: 'Write the commit message',
    minutes: 6,
    practices: ['git.commit-messages'],
    content: [
      p(
        'Customers of the store complained: the discount coupon does not work for people who buy **a single unit** of a product. With two or more, it works. You found the cause and fixed it. This is the output of `git diff --staged`:',
      ),
      code(
        'diff',
        `diff --git a/src/cart.js b/src/cart.js
index 7c1e2aa..b94d0f3 100644
--- a/src/cart.js
+++ b/src/cart.js
@@ -12,6 +12,6 @@ function calculateTotal(item, coupon) {
   const subtotal = item.price * item.quantity;
-  if (coupon && item.quantity > 1) {
+  if (coupon && item.quantity >= 1) {
     return subtotal - (subtotal * coupon.percent) / 100;
   }
   return subtotal;
 }`,
      ),
      p(
        'Only the commit is missing. Write the message as if it were for the team’s history: whoever reads it months from now should understand what changed and why, without opening the diff.',
      ),
      tip(
        'Structure: a short title starting with an imperative verb, a blank line and a body of one or two lines with the why.',
      ),
    ],
    aiPrompt: {
      promptText:
        'Write the commit message for the change shown in the diff: a short title and, after a blank line, a body of 1 or 2 lines explaining the problem that existed and what happens now.',
      graderNotes:
        'The learner is a Git beginner who has just studied good commit messages (imperative verb at the start of the title, short title, body with the why, one subject per commit; Conventional Commits is optional and accepted). The diff replaces `item.quantity > 1` with `item.quantity >= 1` in the calculateTotal function: the coupon discount was ignored when the quantity of the item was 1. Expected answer: 15 to 60 words, in English. Do not demand a single verb form: "Fix", "Fixes" and "fix:" are acceptable, although the imperative is preferred. Vague messages ("fix bug", "tweaks") or ones that only repeat the diff ("change > to >=") without stating the effect do not meet the bar.',
      passThreshold: 60,
      rubric: [
        rubric.minWords('Has a title and a body (at least 12 words)', 12),
        rubric.maxWords('Is concise (at most 80 words)', 80),
        rubric.any('Says what was affected: the coupon discount', [
          'discount',
          'coupon',
        ]),
        rubric.any('Names the condition in which the bug happened', [
          'quantity',
          'unit',
          'single',
          'one item',
          '1 item',
          'only one',
        ]),
        rubric.llm(
          'Specific title with an imperative verb and a body that explains the why',
          'Judge whether the message has a short, specific title that starts with an action verb (preferably imperative; not a first-person past tense such as "I fixed" and not a gerund), and a body that explains the problem (the coupon was ignored when the quantity was 1) and the new behavior. Fail generic messages and ones that only describe the operator change without stating the effect for the customer.',
          [
            'fix',
            'discount',
            'coupon',
            'quantity',
            'ignor',
            'appl',
            'now',
            'single',
          ],
          2,
        ),
      ],
      samples: {
        good: 'Fix coupon discount on single-unit purchases\n\nThe condition required a quantity greater than 1, so the coupon was ignored when a customer bought just one item. The discount now applies to any quantity from 1 up.',
        weak: 'fixed the cart bug',
      },
    },
  }),
);

// ─── Module 4 — Working as a team ──────────────────────────────────────────

const teamwork = module(
  'Working as a team',
  'Pull requests, a complete workflow for everyday use, a conflict the night before a deadline and the final project.',

  reading({
    title: 'Pull requests',
    minutes: 7,
    teaches: ['git.pull-request'],
    requires: ['git.remote', 'git.merge'],
    content: [
      h2('A merge with a conversation first'),
      p(
        'Your `coupon-discount` branch is ready and has been pushed with `git push`. On your own machine, the next step would be a merge into `main`. On a team, almost nobody does that directly: you open a **pull request** (PR), a request for your branch to be merged, on a GitHub page where the change can be seen, discussed and tested before it goes in.',
      ),
      h2('Branch or fork?'),
      ul(
        'If you **have write access** to the repository, as in your team’s project, you push the branch to it and open the PR right there.',
        'If you **do not**, as in an open source project, you make a **fork**: a copy of the repository under your GitHub account. You push the branch to the fork and open the PR from it to the original repository.',
      ),
      h2('Opening the PR'),
      p(
        'After the push, GitHub shows the **Compare & pull request** button. Check the direction, your branch going into `main`, and fill in:',
      ),
      ul(
        '**Title**: what the PR does, in the same spirit as a good commit title.',
        '**Description**: what changed, why, and how to test it. If it resolves a registered issue, write `Closes #42` so GitHub closes it when the PR is merged.',
      ),
      h2('Review and checks'),
      p(
        'Teammates read the diff, comment, and approve or request changes. To address a request, do not open another PR: make new commits on the same branch and push. The PR updates by itself.',
      ),
      p(
        'Many repositories also run automated checks on every push, such as tests and code analysis. That is **CI** (continuous integration). A red X means something failed; click it to see why before you ask for a review.',
      ),
      h2('The merge'),
      p('With approval and green checks, the merge button offers options:'),
      ul(
        '**Create a merge commit**: takes all the commits of the branch and creates a merge commit.',
        '**Squash and merge**: combines all the commits of the branch into a single one on `main`. Useful when the branch has many back-and-forth commits.',
      ),
      p(
        'Which one to use is a team agreement. After the merge, delete the branch with the button GitHub offers.',
      ),
      tip(
        'Keep the PR small: one task per PR. Thirty lines get reviewed today; a thousand-line PR waits for days and piles up conflicts.',
      ),
      quiz({
        question:
          'You want to fix a bug in an open source project where you have no write access. How do you send the contribution?',
        options: [
          'Run `git push` straight to the project’s `main`',
          'Ask one of the maintainers for their password',
          'Make a fork, push the branch to it and open a PR to the original repository',
          'It is not possible to contribute without write access',
        ],
        correct: 2,
        hint: 'Separate two questions: where would your push be accepted, and who decides whether the change goes into the project?',
        explanation:
          'Without write access, a push to the original repository is refused. The fork is your own copy, where you can push whatever you want; the PR takes the proposal back for the maintainers to decide.',
      }),
      quiz({
        question: 'What does the "Squash and merge" option do?',
        options: [
          'It combines all the commits of the PR into a single commit on `main`',
          'It deletes the PR without merging',
          'It resolves conflicts automatically',
          'It merges without needing approval',
        ],
        correct: 0,
        hint: 'Picture a PR with six commits, two of them called "fix typo". What would you want the log of main to show afterwards?',
        explanation:
          'Squash condenses the branch into one commit, leaving the history of `main` with one entry per PR. It does not skip review or resolve conflicts: it only changes the form in which the commits arrive.',
      }),
    ],
  }),

  reading({
    title: 'A workflow for everyday use',
    minutes: 6,
    teaches: ['git.workflow'],
    requires: ['git.pull-request'],
    content: [
      h2('Putting the pieces together'),
      p(
        'You already know each command. What is missing is the order in which they fit into a real task. The workflow most teams use is **GitHub flow**, and it comes down to two rules: `main` is always working, and every change reaches it through a short-lived branch and a pull request.',
      ),
      p(
        'A task has arrived: the cart total ignores the coupon. From start to finish:',
      ),
      code(
        'bash',
        `# 1. Start from an up-to-date main
git switch main
git pull

# 2. Create the branch for the task
git switch -c fix/cart-total-with-coupon

# 3. Work in small commits
git add src/cart.js
git commit -m "Fix cart total when a coupon is applied"

# 4. Push the branch and open the PR on GitHub
git push -u origin fix/cart-total-with-coupon

# 5. After the review and the merge on GitHub
git switch main
git pull
git branch -d fix/cart-total-with-coupon`,
      ),
      h2('Why each step exists'),
      ul(
        '**Updating main first**: your branch starts from the latest code, which reduces conflicts down the road.',
        '**One branch per task**: what is half done gets in nobody’s way.',
        '**Pushing early**: your work gets a copy outside your machine and the PR can be opened.',
        '**Review and merge through the PR**: nothing goes into `main` without passing another person and the checks.',
        '**Updating main and deleting the branch at the end**: you start the next task from the right point, with no old labels piling up.',
      ),
      info(
        'If the PR was merged with squash, `git branch -d` may refuse to delete the local branch, because the commit that went into `main` is not one of yours. Once you have confirmed on GitHub that the PR was merged, use `git branch -D`.',
      ),
      h2('Branch names'),
      p(
        'The name should say what the task is: lowercase letters, words separated by hyphens, no spaces or accented characters. Many teams use a prefix with the type of work:',
      ),
      table(
        ['Avoid', 'Prefer'],
        ['`test2`', '`feat/coupon-discount`'],
        ['`mayas-branch`', '`fix/cart-total-with-coupon`'],
        ['`Final Fix`', '`docs/install-instructions`'],
      ),
      tip(
        'Branches that live for weeks drift away from `main` and the conflicts grow. Prefer tasks that fit in a few days; if the task is big, split it into smaller PRs.',
      ),
      quiz({
        kind: 'order',
        question: 'Put the beginning of a task in GitHub flow in order.',
        options: [
          'Run `git switch main`',
          'Run `git pull`',
          'Run `git switch -c feat/search-by-name`',
          'Edit, `git add` and `git commit`',
          'Run `git push -u origin feat/search-by-name`',
        ],
        hint: 'A branch starts from the point where you are. What state should that point be in, and what makes a branch worth sending?',
        explanation:
          'The branch has to start from an up-to-date `main`, which is why `pull` comes before `switch -c`. The push only makes sense once there are commits to send.',
      }),
      quiz({
        question:
          'Which of these branch names follows good practice for a task that fixes the shipping calculation?',
        options: [
          '`my new branch`',
          '`fix/shipping-calculation`',
          '`test`',
          '`Shipping_Fix_FINAL`',
        ],
        correct: 1,
        hint: 'Imagine the name in a list of thirty branches and then typed in a terminal. Does it tell you the task? Is it easy to type?',
        explanation:
          'The name describes the task, uses lowercase and hyphens, and the `fix/` prefix shows the type of work. Spaces cause trouble in the terminal, mixed capitals and "FINAL" say nothing useful, and `test` tells nothing to someone looking at the list of branches.',
      }),
    ],
  }),

  scenarioLesson({
    title: 'A conflict the night before the deadline',
    minutes: 7,
    practices: ['git.conflicts', 'git.remote', 'git.workflow'],
    content: [
      p(
        'Thursday, 6 p.m. You work on the Corner Market online store, and the discount coupon, on your `feat/coupon-discount` branch, has to be on `main` by Friday at 10 a.m. The PR has been open since yesterday.',
      ),
      p(
        'You make the last commit, run `git push` and get a `rejected`: the remote has work you do not have. Before you decide what to do, Lena, from your team, pops up in the chat.',
      ),
    ],
    scenario: scenario(
      node(
        'start',
        'Lena, teammate',
        'Hi! I think I know what happened: this afternoon the reviewer asked for the text on the coupon button to be changed and, since you were in a meeting, I made a commit on your branch myself and pushed it. I should have told you, sorry. What are you going to do about that rejected push?',
        go(
          'Run git pull on my branch to bring in Lena’s commit and join it with mine',
          'pulled',
        ),
        end(
          'git push --force: the branch is mine and the version on my machine is the most complete one',
          'Teammate’s commit erased',
          'endForce',
          'bad',
        ),
        end(
          'Copy my files to another folder, clone the repository again and paste them over it',
          'Button change vanished silently',
          'endCopied',
          'bad',
        ),
      ),
      node(
        'pulled',
        'Lena, teammate',
        'That worked: we touched different files, the pull merged by itself and your push went through. But I looked at the PR page and another warning showed up: the branch has conflicts with main. Diego’s free shipping PR was merged into main an hour ago and touched the same part of cart.js. Now what?',
        go(
          'Update my local main, go back to my branch and run git merge main to resolve the conflict here',
          'conflict',
        ),
        end(
          'Leave it for tomorrow morning: I post in the chat and ask someone to resolve it before 10',
          'A last-minute scramble',
          'endPostponed',
          'ok',
        ),
      ),
      node(
        'conflict',
        'Lena, teammate',
        'The merge stopped at cart.js, in the function that calculates the total. On your side, the total applies the coupon discount. On Diego’s side, the same line compares the total with 200 to decide on free shipping. It is not obvious whether free shipping looks at the amount before or after the coupon. Diego is still online. How do you resolve it?',
        end(
          'I keep my whole version of the passage: the coupon is what ships tomorrow, Diego can reapply the shipping rule later',
          'Free shipping removed from main',
          'endMySide',
          'bad',
        ),
        end(
          'I call Diego, confirm the rule, combine both sides, run the tests and only then git add, git commit and git push',
          'Conflict resolved safely',
          'endGood',
          'good',
        ),
        end(
          'I combine both sides the way that seems logical to me, git add, git commit and git push; CI will tell me if it breaks',
          'Resolved in the dark',
          'endGuess',
          'ok',
        ),
      ),
      closing(
        'endGood',
        'Lena, teammate',
        'It took ten minutes of conversation: Diego explained that free shipping considers the amount with the coupon already applied, you put the passage together between the two of you and the tests passed. The conflict warning disappeared from the PR and the delivery was calm. A conflict is a question Git cannot answer, and the people who can are the ones who wrote each side. Bringing main into your branch, asking and testing before the commit is the whole path.',
      ),
      closing(
        'endForce',
        'Lena, teammate',
        'The push went through, and my commit with the new button text ceased to exist on the remote. The reviewer opened the PR, saw the old text back and thought the request had been ignored. We lost Friday morning working out what had happened. The rejected push was Git warning you that there was work there you had not seen. Force only on a branch that is provably yours alone, and never as the answer to a rejected push you did not understand.',
      ),
      closing(
        'endCopied',
        'Lena, teammate',
        'Pasting over it is a force push done by hand: your old files overwrote my change to the button, and this time there was not even a warning, because to Git it was just one more edit of yours. The old text came back and nobody noticed until the reviewer complained. This is what pull exists for: it joins the two pieces of work line by line and stops only when there is a real conflict for you to decide.',
      ),
      closing(
        'endPostponed',
        'Lena, teammate',
        'Nothing broke, but you traded a Thursday night problem for a Friday 9 a.m. one, with the deadline looming and depending on someone being available. A conflict does not get better with time: every PR merged into main can make it bigger. And the person best placed to resolve it is someone who knows one of the sides, which means you. If the timing was bad, it was at least worth bringing main into the branch and sizing up the conflict before you left.',
      ),
      closing(
        'endMySide',
        'Lena, teammate',
        'The conflict went away, the PR was approved in a hurry and merged. On Friday afternoon support reported it: orders over $200 were being charged shipping. By keeping only your side, you erased Diego’s rule, which was already on main, and Git recorded that as your decision. Both sides of a conflict are somebody’s work. Picking one whole side is only right when you know the other one no longer applies.',
      ),
      closing(
        'endGuess',
        'Lena, teammate',
        'This time your reading was right and CI passed. But CI only catches what has a test, and the rule for shipping with a coupon had none. If the guess had been wrong, the bug would have gone to production with your name on the merge. Diego was online: a two-minute question and running the tests on your machine would have traded luck for certainty.',
      ),
    ),
  }),

  quizLesson({
    title: 'Final review',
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
        'Seven questions that run through the whole course, from the first commit to the merged pull request.',
      ),
      quiz({
        kind: 'order',
        question: 'Put the complete path of a task in GitHub flow in order.',
        options: [
          'Update the local `main` with `git switch main` and `git pull`',
          'Create the branch for the task with `git switch -c`',
          'Make small commits with `git add` and `git commit`',
          'Push the branch with `git push -u origin`',
          'Open the pull request on GitHub',
          'Go through review and merge the PR',
          'Update the local `main` and delete the branch',
        ],
        hint: 'Track where the work is at each moment: only on your machine, on GitHub or in main. A pull request needs something to show.',
        explanation:
          'The branch starts from an up-to-date `main`, the work goes to the remote with a push, and it only reaches `main` through the PR, after review. Updating and cleaning up at the end leaves everything ready for the next task.',
      }),
      quiz({
        question:
          'You put `config.local.json` in `.gitignore`, but `git status` still shows the file as modified. Why?',
        options: [
          'Because `.gitignore` only takes effect after a push',
          'Because `.json` files cannot be ignored',
          'Because you did not restart the repository with `git init`',
          'Because the file was committed before, and `.gitignore` only applies to files Git is not tracking yet',
        ],
        correct: 3,
        hint: 'Look at the word modified. What must Git already have in order to say that a file changed?',
        explanation:
          '`.gitignore` keeps new files from getting in; it does not remove the ones already in the history. For Git to stop tracking it, run `git rm --cached config.local.json` and make a commit.',
      }),
      quiz({
        question:
          'Your PR is open and the reviewer asked for a change. You make a new commit on the same branch and run `git push`. What happens to the PR?',
        options: [
          'It is closed, and you need to open another one',
          'It is updated automatically with the new commit',
          'Nothing: the PR is frozen in the state it was opened in',
          'It is merged right away, with no new review',
        ],
        correct: 1,
        hint: 'When you opened the PR, what did you choose on GitHub: a branch or a fixed list of commits?',
        explanation:
          'A PR follows the branch, not a snapshot of it. Every push to the same branch shows up on the page, the checks run again and the review conversation continues in the same place.',
      }),
      quiz({
        kind: 'match',
        question: 'Match each need with the command.',
        pairs: [
          ['Download a repository from GitHub for the first time', 'git clone'],
          [
            'Push a newly created branch for the first time',
            'git push -u origin branch-name',
          ],
          ['Bring in and merge what teammates pushed', 'git pull'],
          ['See what arrived without touching my branch', 'git fetch'],
        ],
        distractors: ['git push --force'],
        hint: 'Ask whether you already have the repository, which way the commits travel, and whether your branch changes at the end.',
        explanation:
          '`clone` creates the local copy, `push -u` publishes the branch and links it to the remote, `pull` downloads and merges, and `fetch` only downloads. None of these needs calls for `--force`.',
      }),
      quiz({
        kind: 'multiple',
        question: 'Which practices help avoid big conflicts?',
        options: [
          'Updating `main` before creating the branch',
          'Keeping branches short-lived and PRs small',
          'Holding on to all your commits and pushing only at the end of the month',
          'Bringing `main` into your branch when it receives important changes',
        ],
        correct: [0, 1, 3],
        hint: 'Conflicts grow with the distance between your branch and main. Does each practice increase or reduce that distance?',
        explanation:
          'A conflict grows with the distance between your branch and `main`. Starting up to date, merging early and syncing often keep that distance small. Piling up work for weeks does the opposite.',
      }),
      quiz({
        question:
          'A commit that is already on `main` on GitHub, and that the whole team has already pulled, broke the sign-up form. How do you undo it?',
        options: [
          '`git reset --hard HEAD~1` and `git push --force`',
          '`git commit --amend` and `git push`',
          '`git revert` on the commit, followed by the normal push and PR flow',
          'Delete the repository and create another one',
        ],
        correct: 2,
        hint: 'Everyone already has this commit. For each option, ask what a teammate would find at the next git pull.',
        explanation:
          'The history has already been shared, so it should not be rewritten: `reset` and `--amend` would leave every teammate’s copy at odds with the remote. `revert` creates a new commit that undoes the change, and everyone receives it with an ordinary `pull`.',
      }),
      quiz({
        question:
          'Why does GitHub flow start with `git switch main` and `git pull`?',
        options: [
          'So the new branch starts from the team’s latest code, which reduces conflicts later',
          'Because Git does not allow creating branches without internet',
          'To push the pending commits on `main`',
          'Because `git pull` deletes old branches',
        ],
        correct: 0,
        hint: 'Suppose you skip both commands after a week away. What would your next branch be missing?',
        explanation:
          'A branch created from an outdated `main` is born behind your teammates’ work. Starting up to date costs two commands and avoids conflicts when the PR comes.',
      }),
    ],
  }),

  capstone({
    title: 'Final project: from bug to merge',
    minutes: 15,
    practices: ['git.workflow', 'git.commit-messages', 'git.pull-request'],
    content: [
      h2('The situation'),
      p(
        'You are part of the team behind the `corner-market/store` repository and you have write access. The repository is already cloned on your machine, but you have not updated it for a week.',
      ),
      p(
        'A customer pointed it out: in the file `src/cart.html`, the button that completes the order reads **"Place odrer"**. It should be "Place order". The fix is one word, but the team follows GitHub flow: nothing goes into `main` without a pull request.',
      ),
      h2('Your task'),
      p(
        'Describe, step by step and **with the commands**, everything you would do: from an up-to-date `main` to the merged pull request and your machine ready for the next task. Include:',
      ),
      ul(
        'the name you would give the branch;',
        'the commit message you would write;',
        'what you would put in the title and description of the pull request;',
        'what you do after the PR is merged.',
      ),
      tip(
        'Write as if you were explaining it to someone who joined the team today. For each command, one short sentence saying what it is for.',
      ),
    ],
    aiPrompt: {
      promptText:
        'Describe step by step, with the Git commands, the complete flow to fix the text "Place odrer" in src/cart.html: from an up-to-date main to the merged pull request and the final cleanup. Include the branch name, the commit message and what you would write in the pull request.',
      graderNotes:
        'Final project of a Git and GitHub course for beginners. The learner studied GitHub flow: git switch main, git pull, git switch -c <branch>, edit, git status/diff, git add, git commit -m, git push -u origin <branch>, open the PR on GitHub (title, description, review, CI), merge the PR, and then git switch main, git pull, git branch -d. They also studied good commit messages (imperative verb, short and specific title, the why). Accept git checkout -b in place of git switch -c and reasonable variations in order. Expected answer: 100 to 300 words. Do not demand a single format; judge whether the flow is complete, in the right order, and whether each step has a reason. Fail answers that commit directly to main, skip the pull request or use push --force.',
      passThreshold: 60,
      rubric: [
        rubric.minWords('Develops the step by step (at least 80 words)', 80),
        rubric.all(
          'Uses the core commands of the cycle',
          ['git pull', 'git add', 'git commit', 'git push'],
          2,
        ),
        rubric.any('Creates a branch for the task', [
          'switch -c',
          'checkout -b',
          'git branch ',
        ]),
        rubric.any('Opens a pull request', ['pull request', 'pull-request']),
        rubric.llm(
          'Complete flow in the right order',
          'Judge whether the answer covers, in order: updating main, creating a branch with a descriptive name, committing the fix, pushing the branch, opening the pull request, going through review and merge, and finally updating the local main and deleting the branch. Each step should have a short explanation of the reason. Fail it if the commit is made directly on main or if the pull request is skipped.',
          [
            'main',
            'branch',
            'pull request',
            'review',
            'merge',
            'delet',
            'updat',
            'status',
          ],
          3,
        ),
        rubric.llm(
          'Clear commit message and PR description',
          'Judge whether the proposed commit message starts with an imperative verb and says specifically what was fixed (the text of the button that places the order in the cart), and whether the pull request has a title and a description that explain what changed and why. Fail generic messages such as "fix" or "tweaks".',
          ['fix', 'message', 'cart', 'typo', 'text', 'button'],
          2,
        ),
      ],
      samples: {
        good: 'First I update main, because my copy is a week behind: git switch main and git pull. From there I create the branch for the task with git switch -c fix/place-order-button-text, so I do not work directly on the main branch. I open src/cart.html, change "Place odrer" to "Place order" and check with git status and git diff that only that line changed. Then git add src/cart.html and git commit -m "Fix typo in place order button text in the cart". The message says what was fixed and where. I push the branch with git push -u origin fix/place-order-button-text and open the pull request on GitHub, from my branch into main. Title: "Fix typo in the place order button". Description: the button read "odrer"; the change touches only that text; to test it, just open the cart. I wait for CI to pass and for the review to approve; if changes are requested, I make new commits on the same branch and push. After the PR is merged, I go back to main with git switch main, update it with git pull and delete the local branch with git branch -d fix/place-order-button-text.',
        weak: 'I would run git add, git commit and git push, and then open a pull request on GitHub for someone to approve.',
      },
    },
  }),
);

export default course({
  slug: 'git-and-github-in-practice',
  title: 'Git and GitHub in Practice',
  description:
    'Stop keeping your project in zip files. In short lessons you learn to record your code with Git, create branches, resolve conflicts without panic and undo mistakes, and to work as a team on GitHub with pull requests, practicing on real situations from a programmer’s day-to-day.',
  difficulty: 1,
  categories: ['programming'],
  audience:
    'People who already write some code and have never used Git, or who use it by memorizing commands without understanding what they do. No terminal experience is needed beyond opening a folder and typing commands.',
  outcomes: [
    'Version a project from scratch: create the repository, make small commits and read the history.',
    'Work with branches, merge them and resolve conflicts safely.',
    'Undo mistakes with the right command for each situation, without losing work or rewriting shared history.',
    'Sync with GitHub and keep dependencies and secrets out of the repository.',
    'Write useful commit messages and take a change from branch to merge through a pull request.',
  ],
  modules: [versionControl, branching, toGitHub, teamwork],
});
