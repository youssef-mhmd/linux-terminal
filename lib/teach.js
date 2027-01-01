// The teaching part of each lesson, shown before its tasks.
// steps: [heading, explanation, example, output]. The output is normally left out: the page runs the
// example in a spare shell and shows what it really prints. quiz: [question, answers, right index, why].
export const TEACH = {
  pwd: { steps: [
    ['See where you are', 'The terminal is always inside one folder, called the working directory. `pwd` prints its name.', 'pwd'],
    ['Read a path', 'The answer is a path: folders separated by `/`. Go somewhere else and the path changes.', 'cd Documents\npwd']],
    quiz: ['In the path `/home/user/Documents`, where is `Documents`?', ['Inside `user`', 'Beside `user`', 'Above `user`'], 0, 'Each `/` goes one level deeper, so `Documents` is inside `user`.'] },
  ls: { steps: [
    ['List a folder', 'On its own, `ls` shows what is in the folder you are in.', 'ls'],
    ['List another folder', 'Add a folder name to look inside it without going there.', 'ls Documents'],
    ['Show details with -l', 'An option starts with a dash and changes what a command does. `-l` means long: one item per line, with permissions, owner, size and date.', 'ls -l Documents'],
    ['Show hidden files with -a', 'Names that start with a dot are hidden. `-a` means all. Notice `.bashrc` in the result.', 'ls -a'],
    ['Readable sizes with -h', '`-h` means human-readable: 4096 becomes 4.0K. It works together with `-l`, and options can share one dash.', 'ls -lh projects']],
    quiz: ['Which command shows hidden files?', ['`ls -h`', '`ls -a`', '`ls -l`'], 1, '`-a` stands for all. `-h` only changes how sizes are written.'] },
  cd: { steps: [
    ['Go into a folder', 'Type `cd` and the folder name. It prints nothing, but the prompt changes to show where you are.', 'cd Documents\npwd'],
    ['Go up one level', 'Two dots, `..`, always mean the folder above.', 'cd Documents\ncd ..\npwd'],
    ['Go several levels at once', 'Join the names with `/`.', 'cd projects/website\nls'],
    ['Go home, or to the root', '`~` is your home folder. `/` on its own is the root, the top of the whole system.', 'cd /\npwd\ncd ~\npwd']],
    quiz: ['You are in `/home/user/projects`. Where does `cd ..` take you?', ['`/`', '`/home/user/projects/website`', '`/home/user`'], 2, '`..` goes up exactly one level.'] },
  'ctrl-c': { steps: [
    ['Commands that never end', 'Most commands finish by themselves. Some, like `ping`, keep going until you stop them.', 'ping -c 2 localhost'],
    ['The emergency brake', 'Hold Ctrl and press C. The terminal prints `^C`, the command stops, and your prompt comes back. Here `-c 2` made it stop after two; without it you need Ctrl+C.']],
    quiz: ['What does Ctrl+C do in a terminal?', ['Copies the selected text', 'Stops the running command', 'Closes the terminal'], 1, 'Many terminals use Ctrl+Shift+C for copying, because Ctrl+C is taken.'] },
  clear: { steps: [
    ['Start with a clean screen', '`clear` removes the old output. Your files and your history are untouched.', 'clear'],
    ['The quick way', 'Ctrl+L does the same, even while you are halfway through typing a command.']],
    quiz: ['What does `clear` delete?', ['Your files', 'Your command history', 'Only the text on the screen'], 2, 'It only tidies the screen.'] },
  mkdir: { steps: [
    ['Make a folder', 'Write `mkdir` and a name.', 'mkdir music\nls -d music'],
    ['Make several', 'Separate the names with spaces.', 'mkdir red green blue\nls'],
    ['Make nested folders with -p', 'Without `-p`, this fails if `blog` does not exist yet. With it, every missing folder on the way is created.', 'mkdir -p blog/images/small\nls blog']],
    quiz: ['Folder `a` does not exist. Which command creates `a/b`?', ['`mkdir a/b`', '`mkdir -p a/b`', '`mkdir a b`'], 1, '`-p` creates the missing parent `a`. The last one makes two separate folders.'] },
  touch: { steps: [
    ['Create an empty file', 'If the name is new, `touch` creates it.', 'touch idea.txt\nls -l idea.txt'],
    ['Existing files are safe', 'If the file is already there, only its date changes. The contents stay.', 'touch file1.txt\ncat file1.txt']],
    quiz: ['What happens if you `touch` a file that already has text in it?', ['The text is deleted', 'You get an error', 'Only its date changes'], 2, '`touch` never changes the contents.'] },
  mv: { steps: [
    ['Rename', 'Give the old name, then the new one.', 'mv secret.txt private.txt\nls private.txt'],
    ['Move', 'If the second name is a folder, the file goes into it.', 'mv file2.txt Documents\nls Documents'],
    ['Move and rename together', 'Give a folder and a new name.', 'mv names.txt Documents/people.txt\nls Documents']],
    quiz: ['How do you rename `a.txt` to `b.txt`?', ['`mv a.txt b.txt`', '`rename a.txt b.txt`', '`mv b.txt a.txt`'], 0, 'Old name first, new name second.'] },
  cp: { steps: [
    ['Copy a file', 'Original first, copy second. The original stays where it is.', 'cp file1.txt file1_copy.txt\nls'],
    ['Copy into a folder', 'The copy keeps its name.', 'cp file1.txt Documents\nls Documents'],
    ['Copy a folder with -r', '`-r` means recursive: the folder and everything inside it.', 'cp -r Documents Documents_copy\nls Documents_copy']],
    quiz: ['Why does `cp photos backup` fail when `photos` is a folder?', ['Folders cannot be copied', 'It needs `-r`', 'It needs `sudo`'], 1, '`-r` tells `cp` to include everything inside the folder.'] },
  rm: { steps: [
    ['Delete a file', 'It is gone at once, without a question and without a Trash.', 'rm secret.txt\nls'],
    ['Ask first with -i', '`-i` means interactive. Answer `y` to delete, or anything else to keep the file.', 'rm -i file2.txt', "$ rm -i file2.txt\nrm: remove regular file 'file2.txt'? n"],
    ['Delete a folder with -r', '`rm` refuses folders unless you add `-r`, which deletes everything inside too. `-v` lists what was deleted.', 'mkdir junk\nrm -rv junk'],
    ['Delete only empty folders', '`rmdir` refuses if anything is inside, so it can never surprise you.', 'mkdir box\nrmdir box']],
    quiz: ['Which is the safest way to delete one file you are unsure about?', ['`rm -r file`', '`rm file`', '`rm -i file`'], 2, '`-i` asks before deleting.'] },
  trash: { steps: [
    ['When a command is missing', '`trash` does not come with most systems. The terminal tells you how to get it.', 'trash server.log'],
    ['Install a program', '`apt` installs software on Ubuntu, Debian and Kali. It changes the system, so it needs `sudo` in front.', 'sudo apt install tree\ntree projects'],
    ['Then use it like rm', 'Write `trash` and a file name. The file moves to a Trash folder instead of disappearing.']],
    quiz: ['What is the advantage of `trash` over `rm`?', ['It is faster', 'You can get the file back', 'It deletes folders'], 1, 'With `rm` there is no way back.'] },
  cat: { steps: [
    ['Print a file', 'Everything in the file appears in the terminal.', 'cat names.txt'],
    ['Number the lines with -n', 'Useful when you want to point at a line.', 'cat -n names.txt'],
    ['Join files', 'Give more than one name and they are printed one after the other. That is where the name comes from: concatenate.', 'cat Documents/notes.txt Documents/todo.txt']],
    quiz: ['What does `cat a.txt b.txt` do?', ['Copies `a.txt` to `b.txt`', 'Compares the two files', 'Prints both files, one after the other'], 2, 'To copy you would use `cp`, and to compare, `diff`.'] },
  'head-tail': { steps: [
    ['The first lines', '`head` shows the first 10 lines.', 'head server.log'],
    ['Choose how many with -n', 'Write the number after `-n`.', 'head -n 2 server.log'],
    ['The last lines', '`tail` works the same way from the other end.', 'tail -n 2 emails.txt']],
    quiz: ['How do you see the 20 newest lines of a log?', ['`tail -n 20 app.log`', '`head -n 20 app.log`', '`cat -n 20 app.log`'], 0, 'New messages are added at the bottom, so use `tail`.'] },
  less: { steps: [
    ['Open a long file', '`cat` would push a long file off the screen. `less` shows one screen at a time.', 'less numbers.txt', '$ less numbers.txt\n(opens in the viewer, press q to leave)'],
    ['Move around', 'Use the arrows, or `j` for down and `k` for up. The space bar jumps a whole screen.'],
    ['Search', 'Type `/` and a word, then Enter. Press `n` for the next match and `q` to quit.']],
    quiz: ['How do you leave `less`?', ['Press `q`', 'Type `exit`', 'Press Esc'], 0, '`q` for quit. It works in `man` and `top` too.'] },
  echo: { steps: [
    ['Print text', '`echo` repeats what you give it.', 'echo "Hello Linux"'],
    ['Send it to a file with >', '`>` puts the output in a file instead of on the screen. A new file is created if needed.', 'echo "first line" > test.txt\ncat test.txt'],
    ['One > replaces', 'If the file already has text, `>` wipes it first.', 'echo "old" > test.txt\necho "new" > test.txt\ncat test.txt'],
    ['Two >> add', '`>>` keeps what is there and writes at the end.', 'echo "one" > list.txt\necho "two" >> list.txt\ncat list.txt']],
    quiz: ['`notes.txt` has 50 lines. What is in it after `echo "hi" > notes.txt`?', ['51 lines', 'Only `hi`', 'The same 50 lines'], 1, 'A single `>` replaces everything. `>>` would have given 51 lines.'] },
  nano: { steps: [
    ['Open a file to edit', '`nano` opens the file in an editor. Here that is a window of its own.', 'nano Documents/notes.txt', '$ nano Documents/notes.txt\n(opens in the Text editor window)'],
    ['Save and leave', 'Press Save, or Ctrl+S. On a real system `nano` fills the terminal: Ctrl+O saves and Ctrl+X leaves.']],
    quiz: ['What happens if you run `nano new.txt` and that file does not exist?', ['You get an error', 'It is created when you save', 'A random file opens'], 1, 'You start with an empty page, and saving creates the file.'] },
  diff: { steps: [
    ['No news is good news', 'If two files are the same, `diff` prints nothing.', 'cp names.txt same.txt\ndiff names.txt same.txt'],
    ['Read the differences', '`<` marks lines from the first file and `>` lines from the second. `4a5` means that after line 4, line 5 was added.', 'cp names.txt more.txt\necho "Nour" >> more.txt\ndiff names.txt more.txt']],
    quiz: ['`diff` prints nothing. What does that mean?', ['The files are identical', 'The files are empty', 'Something went wrong'], 0, 'Many Linux commands stay silent when there is nothing to report.'] },
  pipes: { steps: [
    ['Count with wc', 'The three numbers are lines, words and bytes.', 'wc emails.txt'],
    ['Only lines with -l', 'This is the one you will use most.', 'wc -l emails.txt'],
    ['Connect commands with |', 'The pipe takes what the left command prints and hands it to the right one. Nothing is saved in between.', 'cat server.log | wc -l'],
    ['Build longer chains', 'You can add as many steps as you like. This one shows line 5 of the file.', 'head -n 5 numbers.txt | tail -n 1']],
    quiz: ['What does `ls | wc -l` tell you?', ['The size of the folder', 'How many items are in the folder', 'The longest file name'], 1, '`ls` prints the names, and `wc -l` counts the lines.'] },
  sort: { steps: [
    ['Alphabetical order', '`sort` prints the lines in order. The file itself does not change.', 'sort Documents/todo.txt'],
    ['Reverse with -r', 'From Z to A.', 'sort -r Documents/todo.txt'],
    ['Numbers need -n', 'Without `-n`, 10 comes before 2, because letters are compared one by one.', 'seq 8 11 | sort\nseq 8 11 | sort -n'],
    ['Drop repeats with -u', 'Each different line appears once.', 'sort -u names.txt']],
    quiz: ['Which command puts 9 before 10?', ['`sort`', '`sort -r`', '`sort -n`'], 2, '`-n` compares whole numbers instead of characters.'] },
  uniq: { steps: [
    ['Only neighbours count', '`uniq` merges repeats that are next to each other. In this file the two Mohameds are apart, so nothing changes.', 'uniq names.txt'],
    ['So sort first', 'Sorting brings repeats together.', 'sort names.txt | uniq'],
    ['Three useful options', '`-c` counts each line, `-d` shows only repeated ones, and `-u` shows only the ones that never repeat.', 'sort names.txt | uniq -u']],
    quiz: ['Why do people write `sort file | uniq`?', ['`uniq` only sees repeats that are neighbours', '`uniq` cannot open files', 'It is faster'], 0, 'Without sorting, repeats that are far apart are missed.'] },
  grep: { steps: [
    ['Find a word in a file', 'Give the text, then the file. Every line that contains it is printed.', 'grep "sara" emails.txt'],
    ['Ignore case with -i', 'Capital and small letters are different, so the first search prints nothing. The second finds Ahmed.', 'grep "ahmed" names.txt\ngrep -i "ahmed" names.txt'],
    ['Line numbers with -n', 'Handy when you want to open the file at that spot.', 'grep -n "WARN" server.log'],
    ['Everything except, with -v', 'Prints the lines that do not match.', 'grep -v "INFO" server.log'],
    ['Search a whole folder with -r', 'Each result starts with the name of the file.', 'grep -r "milk" Documents']],
    quiz: ['You want every line in `log.txt` that does not contain "ok". Which command?', ['`grep -n "ok" log.txt`', '`grep -v "ok" log.txt`', '`grep -i "ok" log.txt`'], 1, '`-v` turns the search around.'] },
  find: { steps: [
    ['Find by name', '`find` looks in this folder and every folder below it.', 'find -name "main.js"'],
    ['Use a pattern', '`*` stands for any text. Keep the quotes.', 'find -name "*.css"'],
    ['Ignore case with -iname', 'Finds README, Readme and readme.', 'find -iname "README*"'],
    ['Files or folders with -type', '`f` means file and `d` means folder. Name a starting folder first to look only there.', 'find Documents -type f']],
    quiz: ['What is the difference between `find` and `grep`?', ['There is none', '`find` is for folders only', '`find` looks for files, `grep` looks inside them'], 2, 'File names: `find`. File contents: `grep`.'] },
  wildcards: { steps: [
    ['* is any text', 'The shell replaces the pattern with every name that matches.', 'ls n*'],
    ['It works in the middle too', 'Anything may stand where the star is.', 'ls s*.sh'],
    ['? is one character', 'Exactly one, no more and no fewer.', 'ls name?.txt'],
    ['Use it with any command', 'The command receives the matching names as if you had typed them all.', 'wc -l n*.txt']],
    quiz: ['Which name does `photo?.jpg` match?', ['`photo.jpg`', '`photo7.jpg`', '`photo12.jpg`'], 1, '`?` needs exactly one character in that place.'] },
  man: { steps: [
    ['Open a manual', 'Nearly every command has a page that lists its options.', 'man grep', '$ man grep\n(opens the manual, press q to leave)'],
    ['A shorter answer', 'Many commands also print a summary with `--help`.', 'pwd --help']],
    quiz: ['You forgot which option of `sort` reverses the order. What is the best first step?', ['Try random letters', '`man sort`', 'Reinstall it'], 1, 'The manual is always there, even without internet.'] },
  history: { steps: [
    ['See what you typed', 'Every command is numbered, oldest first.', 'echo one\necho two\nhistory'],
    ['Search it', 'Pipe it into `grep` to find an old command.', 'history | grep echo'],
    ['Repeat the last one', 'Press Up to bring back earlier commands. `!!` stands for the last one, so `sudo !!` runs it again as administrator.']],
    quiz: ['What does the Up key do?', ['Scrolls the screen', 'Moves up one folder', 'Brings back the previous command'], 2, 'Press it several times to go further back.'] },
  alias: { steps: [
    ['Give a command a short name', 'Name, equals sign, then the command in quotes. No spaces around the `=`.', 'alias docs="ls Documents"\ndocs'],
    ['See your aliases', 'On its own, `alias` lists them.', 'alias'],
    ['Remove one', 'Use `unalias` and the name.', 'alias hi="echo Hello"\nunalias hi']],
    quiz: ['Which one is written correctly?', ['`alias c = "clear"`', '`alias c="clear"`', '`alias "clear"=c`'], 1, 'The shell treats spaces as separators, so there can be none around `=`.'] },
  whoami: { steps: [
    ['Your own account', 'Every file and program on Linux belongs to a user. More about your account is in `id`.', 'id'],
    ['Everyone logged in', 'On a shared server several people can work at once. `who` lists them, with the time they logged in, and `whoami` gives just your name.']],
    quiz: ['Which user is allowed to do everything?', ['`user`', '`admin`', '`root`'], 2, '`root` is the administrator on every Linux system.'] },
  sudo: { steps: [
    ['Borrow root for one command', 'Put `sudo` in front, and only that command runs as root.', 'whoami\nsudo whoami'],
    ['When you need it', 'You need it to install software or change system files. In your own home folder you do not.', 'sudo apt update']],
    quiz: ['A command says "Permission denied" for a file in `/etc`. What does `sudo` change?', ['It runs the command as root', 'It repairs the file', 'It copies the file to your home'], 0, 'Only use it when you know what the command does.'] },
  chmod: { steps: [
    ['See the permissions', 'The first letters show them. `r` is read, `w` is write, `x` is run. They come in threes: you, your group, everyone else.', 'ls -l script.sh'],
    ['Take one away with -', 'This removes write, so the file cannot be changed by accident.', 'chmod -w names.txt\nls -l names.txt'],
    ['Give one with +', '`+w` puts it back.', 'chmod -w emails.txt\nchmod +w emails.txt\nls -l emails.txt'],
    ['Programs need x', 'A script only runs if it has `x`. Start it with `./`, which means "in this folder".']],
    quiz: ['What does `-rw-r--r--` let everyone else do?', ['Read the file', 'Read and change the file', 'Nothing'], 0, 'The last three characters are for everyone else: `r--` is read only.'] },
  disk: { steps: [
    ['Free space with df', 'It lists each drive. The numbers are in kilobytes, so `-h` makes them readable.', 'df'],
    ['Size of a file with du', '`-h` works here too.', 'du -h server.log'],
    ['Total of a folder with -s', 'Without `-s` you get a line for every folder inside.', 'du -sh Documents']],
    quiz: ['Which command tells you what a folder takes up?', ['`df -h`', '`du -sh folder`', '`ls folder`'], 1, '`df` is for drives, `du` is for files and folders.'] },
  kill: { steps: [
    ['Your own programs', 'On its own, `ps` shows only what this terminal started.', 'ps'],
    ['Find one program', '`ps aux` lists everything, and `grep` picks out the one you want. The number in the second column is its PID.', 'ps aux | grep sshd'],
    ['Stop it by number', 'Write `kill` and the PID. The program gets a chance to save and close. If it ignores you, `kill -KILL` forces it.']],
    quiz: ['What is a PID?', ['The program\'s version', 'How much memory it uses', 'The number of a running program'], 2, 'PID is short for process ID.'] },
  killall: { steps: [
    ['No number needed', 'Give the program\'s name, and every copy of it is stopped.', 'sleep 100 &\nkillall sleep'],
    ['When a program is frozen', 'A frozen program may ignore the polite request. Add `-KILL` to force it. Anything not saved is lost.']],
    quiz: ['When should you use `-KILL`?', ['Always, it is faster', 'Only when the normal way does not work', 'Never'], 1, 'The normal way lets the program save its work first.'] },
  top: { steps: [
    ['What is keeping the computer busy?', '`top` lists programs with the hungriest first. On a real system the numbers update every few seconds.'],
    ['Read the columns', '`%CPU` is processor use and `%MEM` is memory. The PID on the left is what you would give to `kill`. Press `q` to leave.'],
    ['Nicer versions', '`htop` and `btop` do the same with colour. They have to be installed first.', 'sudo apt install htop']],
    quiz: ['Your computer is slow. What do you look at first in `top`?', ['The `%CPU` column', 'The user names', 'The clock'], 0, 'The program at the top of the list is usually the cause.'] },
  python: { steps: [
    ['Programs with their own prompt', 'Some programs start a conversation. The prompt changes from `$` to `>>>`, and now you are talking to Python, not to the shell.', 'python3', '$ python3\nPython 3.12.3\n>>> 2 + 2\n4\n>>>'],
    ['Leave with Ctrl+D', 'Ctrl+D means "no more input". It ends Python and brings back the shell. Ctrl+C would only cancel the current line.']],
    quiz: ['The prompt shows `>>>`. Where are you?', ['In the shell', 'In Python', 'In a folder called `>>>`'], 1, 'The shell prompt ends in `$`. Python uses `>>>`.'] },
  final: { steps: [
    ['Chain commands with &&', 'The second command runs only if the first one worked.', 'mkdir reports && echo "Folder created"'],
    ['Collect results in a file', 'Start the file with `>`, then add to it with `>>`.', 'echo "Warnings:" > warnings.txt\ngrep "WARN" server.log >> warnings.txt\ncat warnings.txt'],
    ['Count matches', '`grep -c` prints how many lines match.', 'grep -c "INFO" server.log']],
    quiz: ['In `cd backup && rm old.txt`, what happens if `backup` does not exist?', ['`old.txt` is deleted here', '`rm` does not run', '`backup` is created'], 1, 'That is why `&&` is safer than `;`, which would carry on and delete the wrong file.'] }
};
