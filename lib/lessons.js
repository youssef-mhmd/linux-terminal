// Each lesson teaches one idea. ok(e) looks at what really happened in the shell:
// e.cmds (what ran), e.text (what was printed), e.sh (the file system).
const H = '/home/user/';
const ran = (e, name, flags = '', test = () => true) => e.cmds.some(c => c.name === name && c.code === 0 && [...flags].every(f => c.fl.has(f)) && test(c.args.filter(a => a[0] !== '-'), c));
const has = (e, p) => !!e.sh.get(H + p), text = (e, p) => e.sh.get(H + p)?.d ?? '', at = (e, p) => e.sh.cwd === p;
const line = (e, re) => re.test(e.text), order = (e, ...n) => n.every((x, i) => e.cmds[i]?.name === x) && e.cmds.length === n.length;
const T = (say, sol, ok, hint) => ({ say, sol, ok, hint });
export const CHAPTERS = [
  ['Find your way around', [
    { id: 'pwd', cmd: 'pwd', title: 'Where am I?', tasks: [T('Ask the terminal which folder you are in.', 'pwd', e => ran(e, 'pwd'), 'Three letters: print working directory.')] },
    { id: 'ls', cmd: 'ls', title: 'Look around', tasks: [
      T('List what is in this folder.', 'ls', e => ran(e, 'ls')),
      T('Now list it with details, using the long format.', 'ls -l', e => ran(e, 'ls', 'l'), 'Add the flag for "long".'),
      T('Show hidden files too, with readable sizes.', 'ls -lah', e => ran(e, 'ls', 'lah'), 'Combine three flags: long, all, human-readable.')] },
    { id: 'cd', cmd: 'cd', title: 'Move between folders', tasks: [
      T('Go into the `projects` folder.', 'cd projects', e => at(e, H + 'projects'), 'Type `cd pro` and press Tab.'),
      T('Go up one level.', 'cd ..', e => ran(e, 'cd', '', a => a[0]?.startsWith('..')), 'Two dots mean "the folder above".'),
      T('Go to the root, the top of the system, then list what is there.', 'cd /\nls', e => at(e, '/') && ran(e, 'ls'), 'The root is a single slash. Then use `ls`.'),
      T('Return home.', 'cd ~', e => at(e, '/home/user') && ran(e, 'cd'), 'The tilde ~ means home.')] },
    { id: 'ctrl-c', cmd: 'ping', name: 'Ctrl+C', title: 'Stop a command', what: 'Stops whatever is running', use: 'The emergency brake. Use it when a command never ends, or when you started the wrong one.', ex: 'ping localhost', tasks: [
      T('Run `ping localhost`. It never stops by itself, so press Ctrl+C to end it.', 'ping localhost', e => e.interrupted, 'Hold Ctrl and press C. On a phone, use the Ctrl+C button below the terminal.')] },
    { id: 'clear', cmd: 'clear', title: 'Clear the screen', tasks: [T('Clean up the screen.', 'clear', e => ran(e, 'clear'))] }]],
  ['Files and folders', [
    { id: 'mkdir', cmd: 'mkdir', title: 'Create folders', tasks: [
      T('Create a folder called `photos`.', 'mkdir photos', e => has(e, 'photos')),
      T('Create `shop/css/themes`, all three levels, in one command.', 'mkdir -p shop/css/themes', e => has(e, 'shop/css/themes'), 'You need the flag for "parents".')] },
    { id: 'touch', cmd: 'touch', title: 'Create files', tasks: [T('Create `index.html` and `app.js` with one command.', 'touch index.html app.js', e => has(e, 'index.html') && has(e, 'app.js'), 'Put both names after the command, with a space between them.')] },
    { id: 'mv', cmd: 'mv', title: 'Move and rename', tasks: [
      T('Rename `old_file.txt` to `archive.txt`.', 'mv old_file.txt archive.txt', e => has(e, 'archive.txt') && !has(e, 'old_file.txt'), 'Old name first, new name second.'),
      T('Move `archive.txt` into the `Documents` folder.', 'mv archive.txt Documents/', e => has(e, 'Documents/archive.txt') && !has(e, 'archive.txt'))] },
    { id: 'cp', cmd: 'cp', title: 'Copy', tasks: [
      T('Back up `server.log` as `server_backup.log`.', 'cp server.log server_backup.log', e => has(e, 'server_backup.log') && has(e, 'server.log')),
      T('Copy the whole `projects` folder to `projects_backup`.', 'cp -r projects projects_backup', e => has(e, 'projects_backup/website/main.js') && has(e, 'projects'), 'Folders need the "recursive" flag.')] },
    { id: 'rm', cmd: 'rm', title: 'Delete, carefully', tasks: [
      T('Delete `old_file.txt`, but make `rm` ask you first. Answer `y`.', 'rm -i old_file.txt', e => ran(e, 'rm', 'i') && !has(e, 'old_file.txt'), 'The flag is `-i`, for interactive.'),
      T('Delete the empty folder `empty_folder` with the command that refuses if something is inside.', 'rmdir empty_folder', e => ran(e, 'rmdir') && !has(e, 'empty_folder'), 'It is `rm` and `dir` joined together.'),
      T('See for yourself: try to delete the whole system with `rm -r /`. It is safe here.', 'rm -r /', e => e.cmds.some(c => c.name === 'rm' && c.fl.has('r') && c.args.includes('/')), 'Type it exactly as shown. This is a simulation.')] },
    { id: 'trash', cmd: 'trash', title: 'Delete with a way back', tasks: [
      T('Install the `trash-cli` package.', 'sudo apt install trash-cli', e => e.sh.pkgs.has('trash-cli'), 'Installing needs `sudo` and `apt install`.'),
      T('Send `old_file.txt` to the Trash.', 'trash old_file.txt', e => ran(e, 'trash') && !has(e, 'old_file.txt'))] }]],
  ['Read and write', [
    { id: 'cat', cmd: 'cat', title: 'Read a file', tasks: [
      T('Print `file1.txt`.', 'cat file1.txt', e => ran(e, 'cat', '', a => a.includes('file1.txt'))),
      T('Print `file1.txt` and `file2.txt` together.', 'cat file1.txt file2.txt', e => ran(e, 'cat', '', a => a.length > 1 && a.includes('file1.txt') && a.includes('file2.txt')))] },
    { id: 'head-tail', cmd: 'head', name: 'head, tail', docs: ['head', 'tail'], title: 'Only the start or the end', tasks: [
      T('Show the first 5 lines of `numbers.txt`.', 'head -n 5 numbers.txt', e => ran(e, 'head') && e.text === '1\n2\n3\n4\n5\n', 'Use `-n` followed by how many lines.'),
      T('Show the last 3 lines of `server.log`.', 'tail -n 3 server.log', e => ran(e, 'tail', '', (a, c) => c.args.includes('server.log')) && e.text.trim().split('\n').length === 3)] },
    { id: 'less', cmd: 'less', title: 'Read long files', tasks: [T('Open `projects/website/main.js` in the viewer. Scroll, search with `/score`, then press q to quit.', 'less projects/website/main.js', e => ran(e, 'less'), 'Use Tab to type the long path quickly.')] },
    { id: 'echo', cmd: 'echo', title: 'Write to a file', tasks: [
      T('Create `diary.txt` containing any line of text.', 'echo "I learned echo" > diary.txt', e => ran(e, 'echo') && !!text(e, 'diary.txt').trim(), 'Print the text with `echo`, then send it to the file with one `>`.'),
      T('Add a second line without losing the first.', 'echo "And redirection" >> diary.txt', e => ran(e, 'echo') && text(e, 'diary.txt').trim().split('\n').length > 1, 'Two arrows add, one replaces.'),
      T('Read it back.', 'cat diary.txt', e => ran(e, 'cat', '', a => a.includes('diary.txt')))] },
    { id: 'nano', cmd: 'nano', title: 'Edit a file', tasks: [T('Open `Documents/todo.txt` in the editor, add a line, and save it.', 'nano Documents/todo.txt', e => e.saved === H + 'Documents/todo.txt', 'After typing your line, press Save in the editor window, or Ctrl+S.')] },
    { id: 'diff', cmd: 'diff', title: 'Spot the difference', tasks: [T('Compare `file1.txt` with `file2.txt`.', 'diff file1.txt file2.txt', e => e.cmds.some(c => c.name === 'diff') && line(e, /^2c2/m))] }]],
  ['Combine and sort', [
    { id: 'pipes', cmd: 'wc', name: '| and wc', title: 'Your first pipe', what: 'A pipe sends the output of one command into the next. `wc` counts what arrives.', use: 'Building exactly the tool you need out of small ones. "How many files are here?" becomes `ls | wc -l`.', ex: 'ls | wc -l', tasks: [
      T('Count the lines, words and bytes in `names.txt`.', 'wc names.txt', e => ran(e, 'wc', '', a => a.includes('names.txt'))),
      T('Count how many items are in this folder by piping `ls` into `wc -l`.', 'ls | wc -l', e => order(e, 'ls', 'wc') && ran(e, 'wc', 'l'), 'The pipe character | goes between the two commands.')] },
    { id: 'sort', cmd: 'sort', title: 'Put lines in order', tasks: [
      T('Sort `names.txt`.', 'sort names.txt', e => ran(e, 'sort') && line(e, /^Ahmed\nMohamed/)),
      T('Sort it in reverse, without repeats.', 'sort -ru names.txt', e => ran(e, 'sort', 'ru'), 'You need the flags for reverse and unique.')] },
    { id: 'uniq', cmd: 'uniq', title: 'Count repeats', tasks: [
      T('Count how often each name appears in `names.txt`.', 'sort names.txt | uniq -c', e => ran(e, 'uniq', 'c') && line(e, /2 Mohamed/), 'Sort first, then pipe into `uniq` with the count flag.'),
      T('Show only the names that repeat.', 'sort names.txt | uniq -d', e => ran(e, 'uniq', 'd') && e.text === 'Mohamed\n', 'd is for duplicates.')] }]],
  ['Search', [
    { id: 'grep', cmd: 'grep', title: 'Search inside files', tasks: [
      T('Find the lines containing `ERROR` in `server.log`.', 'grep "ERROR" server.log', e => ran(e, 'grep', '', a => a.includes('server.log')) && line(e, /ERROR/) && !line(e, /INFO/)),
      T('Find `sifo` in `emails.txt`, ignoring case and showing line numbers.', 'grep -ni "sifo" emails.txt', e => ran(e, 'grep', 'ni') && line(e, /8:Sifo/)),
      T('Find the word `TODO` in every file inside `projects`.', 'grep -r "TODO" projects', e => ran(e, 'grep') && line(e, /main\.js:.*TODO/), 'The flag for "every file in a folder" is `-r`.')] },
    { id: 'find', cmd: 'find', title: 'Search for files', tasks: [
      T('Find every file whose name ends in `.txt`.', 'find -name "*.txt"', e => ran(e, 'find') && line(e, /notes\.txt/) && !line(e, /main\.js/), 'Use `-name` and a pattern in quotes. * stands for any text.'),
      T('Find anything with `nabil` in its name, whatever the case.', 'find -iname "*nabil*"', e => ran(e, 'find') && line(e, /Nabil_Notes/) && !line(e, /todo/), 'The i in `-iname` means ignore case.'),
      T('List only the folders.', 'find -type d', e => ran(e, 'find') && line(e, /projects\/website/) && !line(e, /\.txt/))] },
    { id: 'wildcards', cmd: 'ls', name: '* and ?', title: 'Wildcards', what: '`*` stands for any text. `?` stands for exactly one character. The shell fills in the matching names.', use: 'Acting on many files at once. Always test a pattern with `ls` before giving it to `rm`.', ex: 'ls *.txt', tasks: [
      T('List every `.txt` file here.', 'ls *.txt', e => ran(e, 'ls') && line(e, /names\.txt/) && !line(e, /server\.log/)),
      T('List `file1.txt` and `file2.txt` using `?`.', 'ls file?.txt', e => ran(e, 'ls') && /\?/.test(e.line) && line(e, /file1\.txt\s+file2\.txt/), 'Put ? where the number is.')] }]],
  ['Help and shortcuts', [
    { id: 'man', cmd: 'man', title: 'Read the manual', tasks: [T('Open the manual for `ls`, then press q to leave.', 'man ls', e => ran(e, 'man', '', a => a.includes('ls')))] },
    { id: 'history', cmd: 'history', title: 'Look back', tasks: [
      T('Run any command, then list your history.', 'pwd\nhistory', e => ran(e, 'history')),
      T('Press the Up key to bring back an earlier command, then run it again.', 'history', e => e.recalled, 'Up shows the previous command. Press Enter to run it.')] },
    { id: 'alias', cmd: 'alias', title: 'Make your own command', tasks: [
      T('Create a shortcut called `list` that runs `ls -la`.', 'alias list="ls -la"', e => /^ls\s+-\w*(la|al|l\s+-a|a\s+-l)/.test(e.sh.alias.list || ''), 'No spaces around the = sign, and quotes around the command.'),
      T('Use your new command.', 'list', e => /^list\b/.test(e.line) && ran(e, 'ls'))] }]],
  ['Users and permissions', [
    { id: 'whoami', cmd: 'whoami', name: 'whoami, who', docs: ['whoami', 'who'], title: 'Who is here?', tasks: [T('Show your own username.', 'whoami', e => ran(e, 'whoami')), T('Show who is logged in.', 'who', e => ran(e, 'who'))] },
    { id: 'sudo', cmd: 'sudo', title: 'Act as administrator', tasks: [
      T('Try to read the protected file `/etc/shadow`. You will be refused.', 'cat /etc/shadow', e => e.cmds[0]?.name === 'cat' && line(e, /Permission denied/)),
      T('Now read it as the administrator.', 'sudo cat /etc/shadow', e => ran(e, 'sudo') && line(e, /encrypted/), 'Put `sudo` in front of the same command.')] },
    { id: 'chmod', cmd: 'chmod', title: 'Run your own script', tasks: [
      T('Try to run `./script.sh`. It fails because it has no permission to run.', './script.sh', e => line(e, /script\.sh: Permission denied/) || (e.sh.get(H + 'script.sh')?.m & 0o100 && line(e, /Hello from/))),
      T('Give it execute permission.', 'chmod +x script.sh', e => !!(e.sh.get(H + 'script.sh')?.m & 0o100), 'x is for execute. Add it with +.'),
      T('Run it again.', './script.sh', e => line(e, /Hello from a script/))] }]],
  ['Disk and processes', [
    { id: 'disk', cmd: 'df', name: 'df, du', docs: ['df', 'du'], title: 'Check your space', tasks: [
      T('Show free space on every drive, in readable sizes.', 'df -h', e => ran(e, 'df', 'h')),
      T('Show the total size of the `projects` folder.', 'du -sh projects', e => ran(e, 'du', 's', a => a.some(x => /^projects\/?$/.test(x))), 's is for summary, h for human-readable.')] },
    { id: 'kill', firefox: 1, cmd: 'kill', name: 'ps, kill', docs: ['ps', 'kill'], title: 'Stop a runaway program', tasks: [
      T('Something is eating the CPU. List every running process.', 'ps aux', e => ran(e, 'ps', '', a => /a/.test(a[0] || '')), 'Look at the %CPU column in the result.'),
      T('Stop the process that uses 97% of the CPU.', 'kill 4633', e => !e.sh.procs.some(p => p.pid === 4633) && e.sh.procs.some(p => p.pid === 4512), 'Its PID is in the second column. Give that number to `kill`.')] },
    { id: 'killall', firefox: 2, cmd: 'killall', title: 'Stop by name', tasks: [T('The Firefox window is frozen. Force it to stop using its name, `firefox-bin`.', 'killall -KILL firefox-bin', e => !e.sh.procs.some(p => /firefox/.test(p.c)))] },
    { id: 'top', cmd: 'top', title: 'Watch it live', tasks: [T('Open the process monitor, then press q to leave.', 'top', e => ran(e, 'top') || ran(e, 'htop') || ran(e, 'btop'))] }]],
  ['Put it together', [
    { id: 'python', cmd: 'python3', title: 'Leave with Ctrl+D', tasks: [T('Start Python, work out `7 * 6`, then leave with Ctrl+D.', 'python3', e => ran(e, 'python3') && line(e, /^42$/m), 'At the >>> prompt, type the sum and press Enter.')] },
    { id: 'final', cmd: 'date', name: '&& and >>', title: 'Final: write a report', what: 'You now know enough to build something useful. `&&` runs the next command only if the last one worked.', use: 'Small reports and routine jobs. Once it works, save the lines in a script and never do it by hand again.', ex: 'date > report.txt && echo "Saved"', tasks: [
      T('Put today\'s date in `report.txt`.', 'date > report.txt', e => ran(e, 'date') && /\d\d:\d\d/.test(text(e, 'report.txt'))),
      T('Add every `ERROR` line from `server.log` to the end of it.', 'grep "ERROR" server.log >> report.txt', e => /\d\d:\d\d:\d\d/.test(text(e, 'report.txt').split('\n')[0]) && (text(e, 'report.txt').match(/ERROR/g) || []).length >= 4, 'Use `grep`, and `>>` so the date is kept.'),
      T('Count how many errors the report contains.', 'grep -c "ERROR" report.txt', e => /^\s*4(\s+report\.txt)?\s*$/.test(e.text), 'Either `grep -c`, or a pipe into `wc -l`.')] }]]
];
