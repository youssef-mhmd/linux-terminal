import { expect, test, type Page } from '@playwright/test';
import { CHAPTERS } from '../lib/lessons';
import { PART2 } from '../lib/part2';

const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('/'); await expect(page.locator('#term-input')).toBeVisible();
});
test.afterEach(() => expect(errors).toEqual([]));
const run = async (p: Page, line: string) => { await p.locator('#term-input').fill(line); await p.locator('#term-input').press('Enter'); };
const shot = (p: Page, n: string) => p.waitForTimeout(500).then(() => p.screenshot({ path: `test-results/shots/${n}.png` }));

const finishPart1 = async (p: Page) => { await p.evaluate(ids => localStorage.setItem('desk-done', JSON.stringify(ids)), CHAPTERS.flatMap(c => c[1]).map(l => l.id)); await p.reload(); await expect(p.locator('#term-input')).toBeVisible(); };

test('Part 1 can be completed, and opens Part 2', async ({ page: p }) => {
  await p.getByRole('button', { name: 'All lessons' }).click(); await expect(p.locator('.shut')).toContainText('Finish Part 1 to unlock. 0 of 35 done.'); await p.locator('.shut').scrollIntoViewIfNeeded(); await shot(p, 'locked'); await p.getByRole('button', { name: 'Back to lesson' }).click();
  const input = p.locator('#term-input'), lessons = CHAPTERS.flatMap(c => c[1]);
  for (const [n, l] of lessons.entries()) {
    await expect(p.locator('.hero h3')).toHaveText(l.title);
    if (l.id === 'killall') await shot(p, 'frozen');
    for (const [i, t] of l.tasks.entries()) {
      if (l.id === 'history' && i === 1) { await input.press('ArrowUp'); await input.press('Enter'); } else for (const s of t.sol.split('\n')) await run(p, s);
      if (l.id === 'ctrl-c') { await expect(p.locator('.log')).toContainText('icmp_seq'); await input.press('Control+c'); }
      if (l.id === 'rm' && i === 0) await run(p, 'y');
      if (['less', 'man', 'top'].includes(l.id)) { await expect(p.locator('.page')).toBeVisible(); await input.pressSequentially('q'); }
      if (l.id === 'python') { await run(p, '7 * 6'); await input.press('Control+d'); }
      if (l.id === 'nano') { await p.locator('textarea').press('Control+End'); await p.locator('textarea').pressSequentially('learn nano'); await p.locator('textarea').press('Control+s'); }
      await expect(p.locator('.tasks .done'), `${l.id} task ${i + 1}`).toHaveCount(i + 1);
    }
    if (l.id === 'killall') await expect(p.locator('.win.browser')).toHaveCount(0);
    if (n < lessons.length - 1) await p.locator('.fin .go').click();
  }
  await expect(p.locator('.lbar')).toContainText(`${lessons.length} of ${lessons.length} done`); await expect(p.locator('.fin')).toContainText('Part 1 finished'); await shot(p, 'part1-finished');
  await p.getByRole('button', { name: 'Start Part 2' }).or(p.locator('.fin .go')).first().click(); await expect(p.locator('.lbar')).toContainText('Part 2: 0 of'); await shot(p, 'part2');
  await p.getByRole('button', { name: 'All lessons' }).click(); await expect(p.locator('.shut')).toHaveCount(0);
});

test('Part 2 can be completed', async ({ page: p }) => {
  await finishPart1(p); const input = p.locator('#term-input'), lessons = PART2.flatMap(c => c[1]), label = p.locator('.row label');
  const enter = async (s: string) => { await expect(label).not.toHaveText(''); await run(p, s); };
  for (const [n, l] of lessons.entries()) {
    await expect(p.locator('.hero h3')).toHaveText(l.title);
    for (const [i, t] of l.tasks.entries()) {
      for (const s of t.sol.split('\n')) await enter(s);
      if ((l.id === 'ssh' && i === 0) || (l.id === 'ssh-keys' && i === 1)) { await expect(label).toContainText('yes/no'); await run(p, 'yes'); await expect(label).toContainText('password'); await run(p, 'penguin'); }
      if (l.id === 'ssh-keys' && i === 0) { await expect(label).toContainText('passphrase'); await run(p, ''); }
      if (l.id === 'jobs' && i === 0) await input.press('Control+z');
      if (l.id === 'logs' && i === 2) { await expect(p.locator('.log')).toContainText('198.51.100.'); await input.press('Control+c'); }
      if (l.id === 'vim') { const v = p.locator('.vim textarea'); await expect(v).toBeFocused(); await p.keyboard.type('oLearn vim'); await expect(v).toHaveValue('buy milk\nLearn vim\nlearn pipes\ncall Sara\n'); await shot(p, 'vim'); await p.keyboard.press('Escape'); await p.keyboard.type(':wq'); await p.keyboard.press('Enter'); await expect(v).toHaveCount(0); }
      await expect(p.locator('.tasks .done'), `${l.id} task ${i + 1}`).toHaveCount(i + 1);
    }
    if (l.id === 'ssh') await expect(p.locator('.log')).not.toContainText('penguin');
    if (['awk', 'm-disk', 'git'].includes(l.id)) await shot(p, l.id);
    if (n < lessons.length - 1) await p.locator('.fin .go').click();
  }
  await expect(p.locator('.lbar')).toContainText(`${lessons.length} of ${lessons.length} done`); await expect(p.locator('.fin')).toContainText('Course finished');
  await p.getByRole('button', { name: 'All lessons' }).click(); await shot(p, 'all-done');
});

test('servers, scripts over several lines, and vim', async ({ page: p }) => {
  await finishPart1(p); await p.getByRole('button', { name: 'Close Lessons' }).click(); const label = p.locator('.row label'), log = p.locator('.log');
  await run(p, 'for i in 1 2; do'); await expect(label).toHaveText('> '); await run(p, 'echo "round $i"'); await run(p, 'done'); await expect(log).toContainText('round 2'); await expect(label).toContainText('user@linux');
  await run(p, 'ssh web01'); await run(p, 'yes'); await run(p, 'penguin'); await expect(label).toContainText('user@web01'); await expect(p.locator('.win.files h2')).toHaveText('Files on web01'); await expect(p.locator('.grid')).toContainText('readme.txt'); await expect(p.locator('.icons')).not.toBeEmpty(); await shot(p, 'server');
  await run(p, 'sudo nano /etc/nginx/nginx.conf'); await p.locator('textarea').press('Control+End'); await p.locator('textarea').pressSequentially('# mine'); await p.locator('textarea').press('Control+s'); await expect(p.locator('.editor .tools')).toContainText('Saved');
  await run(p, 'exit'); await expect(label).toContainText('user@linux'); await expect(p.locator('.win.editor')).toHaveCount(0);
  await run(p, 'vim names.txt'); await expect(p.locator('.vim textarea')).toBeFocused(); await p.keyboard.type('ddjx'); await p.keyboard.type(':q'); await p.keyboard.press('Enter'); await expect(p.locator('.vimbar')).toContainText('E37'); await p.keyboard.type('u'); await p.keyboard.type('Gofinal'); await p.keyboard.press('Escape'); await p.keyboard.type(':wq'); await p.keyboard.press('Enter');
  await run(p, 'cat names.txt'); await expect(log).toContainText('Sara\nAhmed\nMohamed\nfinal'); await p.reload(); await run(p, 'ssh web01 tail -n 1 /etc/nginx/nginx.conf'); await run(p, 'penguin'); await expect(log).toContainText('# mine');
});

test('the desktop follows the terminal', async ({ page: p }) => {
  await shot(p, 'first');
  await p.getByRole('button', { name: 'Close Lessons' }).click();
  await run(p, 'mkdir photos && touch Desktop/hello.txt'); await expect(p.locator('.grid')).toContainText('photos'); await expect(p.locator('.icons')).toContainText('hello.txt');
  await run(p, 'cd projects/website'); await expect(p.locator('.files .tools b')).toHaveText('~/projects/website');
  await run(p, 'firefox index.html'); await expect(p.frameLocator('iframe').locator('h1')).toHaveText('My website');
  await run(p, 'echo "body { background: gold }" > style.css'); await expect(p.frameLocator('iframe').locator('body')).toHaveCSS('background-color', 'rgb(255, 215, 0)');
  await p.locator('.dock').getByRole('button', { name: 'System monitor' }).click(); await expect(p.locator('.load')).toContainText('100%'); const top = (await p.locator('.win.monitor').boundingBox())!, term = (await p.locator('.win.terminal').boundingBox())!; expect(top.y).toBeGreaterThan(term.y + term.height - 60); await shot(p, 'busy');
  await run(p, 'kill 4633'); await expect(p.locator('.load')).not.toHaveClass(/hot/);
  await run(p, 'killall firefox-bin'); await expect(p.locator('.win.browser')).toHaveCount(0);
  await p.reload(); await expect(p.locator('.icons')).toContainText('hello.txt');
});

test('windows start in set places, then drag and resize freely', async ({ page: p }) => {
  await p.waitForTimeout(300); // let the opening animation finish
  const box = async (a: string) => (await p.locator(a).boundingBox())!, near = (x: number, y: number) => expect(Math.abs(x - y)).toBeLessThan(1.5);
  const drag = async (x: number, y: number, dx: number, dy: number) => { await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + dx, y + dy, { steps: 5 }); await p.mouse.up(); };
  await run(p, 'firefox projects/website/index.html'); await p.waitForTimeout(300);
  const wins = await Promise.all(['.dock', '.win.lessons', '.win.terminal', '.win.files', '.win.browser'].map(box)), a = wins[2];
  wins.forEach((v, i) => wins.slice(i + 1).forEach(w => expect(v.x + v.width <= w.x || w.x + w.width <= v.x || v.y + v.height <= w.y || w.y + w.height <= v.y).toBe(true)));
  await drag(a.x + 250, a.y + 20, 60, 230); const b = await box('.win.terminal'); near(b.x - a.x, 60); near(b.y - a.y, 230); near(b.width, a.width); // passes over the web page
  await drag(b.x + b.width - 6, b.y + b.height - 6, -150, -90); const c = await box('.win.terminal'); near(b.width - c.width, 150); near(b.height - c.height, 90); await shot(p, 'dragged');
  await p.locator('.win.terminal > header').dblclick({ position: { x: 250, y: 20 } }); expect((await box('.win.terminal')).width).toBeGreaterThan(1300);
  await p.getByRole('button', { name: /^Restore Terminal/ }).click(); expect(await box('.win.terminal')).toEqual(c);
  await drag(c.x + 250, c.y + 20, 1430 - c.x - 250 - 30, 3000); const d = await box('.win.terminal'); expect(d.x).toBeLessThan(1440 - 100); expect(d.y).toBeLessThan(900 - 40); // cannot be lost off screen
  await p.getByRole('button', { name: 'Tidy windows' }).click(); expect(await box('.win.terminal')).toEqual(a);
  await drag(a.x + 250, a.y + 20, -100, 90); await p.getByRole('button', { name: /^Close Terminal/ }).click(); await p.locator('.dock').getByRole('button', { name: 'Terminal' }).click(); await p.waitForTimeout(300); expect(await box('.win.terminal')).toEqual(a); // reopens in its place
});

test('windows snap to edges and corners, and the dock hides', async ({ page: p }) => {
  await p.waitForTimeout(300); const box = async (a: string) => (await p.locator(a).boundingBox())!, T = '.win.terminal', start = await box(T);
  // Drag the title bar to a point. With hold, stay there so the preview can be seen.
  const to = async (x: number, y: number, hold = false) => { const b = await box(T); await p.mouse.move(b.x + 250, b.y + 20); await p.mouse.down(); await p.mouse.move(700, 400, { steps: 3 }); await p.mouse.move(x, y, { steps: 5 }); if (!hold) await p.mouse.up(); };
  const is = async (a: string, x: number, y: number, w: number, h: number) => { const b = await box(a); [b.x - x, b.y - y, b.width - w, b.height - h].forEach(d => expect(Math.abs(d)).toBeLessThan(1.5)); };
  await to(1438, 450, true); await p.waitForTimeout(250); await is('.ghost', 762, 36, 678, 864); await shot(p, 'snapping'); await p.mouse.up();
  await is(T, 762, 36, 678, 864); await expect(p.locator('.ghost')).toHaveCount(0);
  await to(2, 450); await is(T, 84, 36, 678, 864);
  await to(1438, 60); await is(T, 762, 36, 678, 432);
  await to(2, 890); await is(T, 84, 468, 678, 432);
  await to(700, 38); await is(T, 84, 36, 1356, 864);
  await to(700, 300); const free = await box(T); expect(Math.abs(free.width - start.width)).toBeLessThan(1.5); expect(Math.abs(free.height - start.height)).toBeLessThan(1.5);
  await to(2, 450); await p.getByRole('button', { name: 'Hide dock' }).click(); await p.mouse.move(700, 850); await p.waitForTimeout(350);
  await expect(p.locator('.dock')).toBeHidden(); await is(T, 0, 36, 720, 864);
  await p.mouse.move(2, 400); await expect(p.locator('.dock')).toBeVisible(); await p.waitForTimeout(300); await p.locator('.dock').getByRole('button', { name: 'Commands' }).click(); await expect(p.locator('.win.manual')).toBeVisible();
  await p.mouse.move(700, 850); await expect(p.locator('.dock')).toBeHidden(); await p.getByRole('button', { name: 'Tidy windows' }).click(); await p.waitForTimeout(300); expect((await box('.win.lessons')).x).toBe(16); await shot(p, 'dockless');
  await p.reload(); await expect(p.locator('#term-input')).toBeVisible(); await expect(p.locator('.dock')).toBeHidden(); await p.getByRole('button', { name: 'Show dock' }).click(); await expect(p.locator('.dock')).toBeVisible();
});

test('a lesson teaches first, then checks', async ({ page: p }) => {
  await p.getByRole('button', { name: 'Next lesson: Look around' }).click();
  const step = p.locator('.step', { hasText: 'Show details with -l' }); await expect(step.locator('pre')).toContainText('notes.txt');
  await run(p, 'cd projects'); await step.getByRole('button', { name: 'Try it yourself' }).click();
  await expect(p.locator('.log')).toContainText('ls -l Documents'); await expect(p.locator('.log')).toContainText('Nabil_Notes.txt'); await expect(p.locator('.tasks .done')).toHaveCount(0); await step.scrollIntoViewIfNeeded(); await shot(p, 'teach');
  const ask = p.locator('.lesson .ask'); await ask.getByRole('button', { name: 'ls -h' }).click(); await expect(ask.getByRole('status')).toContainText('Not quite'); await ask.getByRole('button', { name: 'ls -a' }).click(); await expect(ask.getByRole('status')).toContainText('stands for all'); await p.waitForTimeout(200); await shot(p, 'check');
  await run(p, 'ls'); await expect(p.locator('.tasks .done')).toHaveCount(1);
  await p.getByRole('button', { name: 'All lessons' }).click(); await shot(p, 'list'); await p.getByRole('button', { name: /Take a quiz/ }).click();
  for (let i = 0; i < 10; i++) { for (const b of await p.locator('.quiz .answers button').all()) { if (await p.locator('.quiz .right').count()) break; await b.click(); } await p.locator('.quiz .go').click(); }
  await expect(p.locator('.score b')).toHaveText(/^\d+\/10$/); await shot(p, 'score');
});

test('command guide follows edits and keeps the prompt visible', async ({ page }) => {
  const input = page.locator('#term-input');
  const guide = page.getByRole('button', { name: 'Command guide' });
  await guide.click();
  await expect(guide).toHaveAttribute('aria-expanded', 'false');
  await run(page, 'ls -l');
  await expect(page.locator('#guide')).toBeHidden();
  await guide.click();
  await expect(page.locator('#guide')).toContainText('Long format');
  await expect(input).toBeInViewport({ ratio: 0.99 });
  await input.fill('pwd');
  await expect(page.locator('#guide .cmd b')).toHaveText('pwd');
  await input.clear();
  await expect(page.locator('#guide')).toContainText('Start typing');
});

test('resizing follows the prompt unless reading earlier output', async ({ page }) => {
  const input = page.locator('#term-input');
  await run(page, 'ls -l');
  await expect(input).toBeInViewport({ ratio: 0.99 });
  await page.setViewportSize({ width: 960, height: 900 });
  await expect(input).toBeInViewport({ ratio: 0.99 });
  await page.locator('.scroller').evaluate(el => el.scrollTo(0, 0));
  await expect(input).not.toBeInViewport();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(input).not.toBeInViewport();
});

test('reset asks first and preserves completed lessons', async ({ page }) => {
  const reset = page.getByRole('button', { name: 'Reset files' });
  const dialog = page.getByRole('dialog', { name: 'Reset files?' });
  await run(page, 'pwd');
  await run(page, 'touch draft.txt');
  await reset.click();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.locator('.grid')).toContainText('draft.txt');
  await page.setViewportSize({ width: 1280, height: 460 });
  await page.locator('.scroller').evaluate(el => el.scrollTo(0, 0));
  await reset.click();
  await dialog.getByRole('button', { name: 'Reset files' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('#term-input')).toBeInViewport({ ratio: 0.99 });
  await expect(page.locator('.grid')).not.toContainText('draft.txt');
  await expect(page.getByRole('progressbar')).toHaveJSProperty('value', 1);
  await expect(page.locator('.tasks .done')).toHaveCount(0);
});

test('skipping to the end of Part 1 leads back to unfinished work', async ({ page }) => {
  await page.getByRole('button', { name: /^Close Terminal/ }).click();
  await page.getByRole('button', { name: 'All lessons' }).click();
  await page.locator('.toc section button').last().click();
  await expect(page.locator('#term-input')).toBeVisible();
  await page.getByRole('button', { name: 'Next lesson: Where am I?' }).click();
  await expect(page.locator('.hero h3')).toHaveText('Where am I?');
  await expect(page.locator('#term-input')).toBeFocused();
});

test('wiping the system shows a panic, and restart repairs it', async ({ page: p }) => {
  await p.getByRole('button', { name: 'Close Lessons' }).click();
  await run(p, 'sudo rm -rf / --no-preserve-root'); await expect(p.locator('.panic')).toBeVisible(); await shot(p, 'panic');
  await p.getByRole('button', { name: 'Restart' }).click(); await expect(p.locator('.panic')).toHaveCount(0); await run(p, 'ls'); await expect(p.locator('.log')).toContainText('names.txt');
});

test('command search and right-click menu', async ({ page: p }) => {
  await p.locator('.dock').getByRole('button', { name: 'Commands' }).click(); await p.getByLabel('Search commands').fill('delete'); await shot(p, 'manual');
  await p.locator('.manual article button').first().click(); await expect(p.locator('#term-input')).toHaveValue('rm -vi old_file.txt');
  await p.mouse.click(1200, 700, { button: 'right' }); await p.getByRole('button', { name: /New folder/ }).click(); await expect(p.locator('.icons')).toContainText('new-folder');
});

for (const [n, width, height] of [['phone', 390, 844], ['laptop', 1366, 680], ['tablet', 1024, 768], ['wide', 1920, 1080]] as const)
  test(`fits ${n}`, async ({ page: p }) => {
    await p.setViewportSize({ width, height }); await p.reload(); await expect(p.locator('#term-input')).toBeVisible(); await run(p, 'ls -l | grep txt'); await shot(p, n);
    if (n === 'phone') { await run(p, 'vim names.txt'); await expect(p.locator('.vim textarea')).toBeVisible(); await shot(p, 'phone-vim'); }
    expect(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  });

const pickScale = async (p: Page, n: number) => {
  await p.getByRole('button', { name: 'Display' }).click();
  await p.getByRole('dialog', { name: 'Display scale' }).getByRole('button', { name: `${n}%` }).click();
  await expect(p.locator('html')).toHaveAttribute('data-scale', String(n));
};
const deskZoom = (p: Page) => p.locator('.desk').evaluate(el => Number.parseFloat(getComputedStyle(el).zoom));

test('display scale presets apply instantly and persist', async ({ page: p }) => {
  await expect(p.locator('html')).toHaveAttribute('data-scale', '100');
  expect(await deskZoom(p)).toBeCloseTo(1, 2);
  expect((await p.locator('.bar').boundingBox())!.height).toBeCloseTo(36, 0);
  await pickScale(p, 75);
  expect(await deskZoom(p)).toBeCloseTo(0.75, 2);
  expect((await p.locator('.bar').boundingBox())!.height).toBeCloseTo(27, 0);
  await shot(p, 'scale-75');
  await pickScale(p, 125);
  expect(await deskZoom(p)).toBeCloseTo(1.25, 2);
  expect((await p.locator('.bar').boundingBox())!.height).toBeCloseTo(45, 0);
  await shot(p, 'scale-125');
  await pickScale(p, 100);
  await shot(p, 'scale-100');
  await pickScale(p, 85);
  await p.reload();
  await expect(p.locator('#term-input')).toBeVisible();
  await expect(p.locator('html')).toHaveAttribute('data-scale', '85');
  expect(await deskZoom(p)).toBeCloseTo(0.85, 2);
  expect(await p.evaluate(() => localStorage.getItem('desk-scale'))).toBe('85');
  await p.evaluate(() => localStorage.setItem('desk-scale', JSON.stringify(90)));
  await p.reload();
  await expect(p.locator('#term-input')).toBeVisible();
  await expect(p.locator('html')).toHaveAttribute('data-scale', '100');
  expect(await deskZoom(p)).toBeCloseTo(1, 2);
});

for (const n of [75, 125] as const)
  test(`windows and the terminal still work at ${n}%`, async ({ page: p }) => {
    await pickScale(p, n);
    await p.waitForTimeout(300);
    const box = async (a: string) => (await p.locator(a).boundingBox())!;
    const drag = async (x: number, y: number, dx: number, dy: number) => { await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + dx, y + dy, { steps: 5 }); await p.mouse.up(); };
    const a = await box('.win.terminal');
    await drag(a.x + Math.min(180, a.width / 2), a.y + 16, 50, 40);
    const b = await box('.win.terminal');
    expect(Math.abs(b.x - a.x - 50)).toBeLessThan(3);
    expect(Math.abs(b.y - a.y - 40)).toBeLessThan(3);
    await run(p, 'echo scale-ok');
    await expect(p.locator('.log')).toContainText('scale-ok');
    await expect(p.locator('#term-input')).toBeVisible();
    await run(p, 'man ls');
    await expect(p.locator('.page')).toBeVisible();
    await p.locator('#term-input').pressSequentially('q');
    await expect(p.locator('.page')).toBeHidden();
    expect(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  });

test('custom cursor assets resolve from the stylesheet', async ({ page: p }) => {
  const urls = await p.evaluate(() => {
    const found = new Set<string>();
    const take = (text: string, base: string) => {
      for (const m of text.matchAll(/url\(["']?([^"')]+)["']?\)/g)) if (/arrow|pointer|text|grab|nwse|move/i.test(m[1])) found.add(new URL(m[1], base).href);
    };
    for (const sheet of document.styleSheets) {
      let rules: CSSRuleList;
      try { rules = sheet.cssRules; } catch { continue; }
      const base = sheet.href || location.href;
      for (const rule of rules) take('cssRules' in rule ? [...(rule as CSSMediaRule).cssRules].map(r => r.cssText).join('\n') : rule.cssText, base);
    }
    take(getComputedStyle(document.body).cursor, location.href);
    return [...found];
  });
  expect(urls.length).toBeGreaterThan(3);
  expect(await p.evaluate(() => getComputedStyle(document.body).cursor)).toMatch(/url\(/);
  for (const url of urls) {
    const res = await p.request.get(url);
    expect(res.ok(), url).toBeTruthy();
    expect(await res.text()).toContain('<svg');
  }
  await p.mouse.move(40, 80);
});

// Text under 4.5:1, and icons or control outlines under 3:1, against the colour painted behind them. Disabled outlines are meant to be faint.
const lowContrast = (p: Page, root = 'body') => p.waitForTimeout(450).then(() => p.evaluate(root => {
  const parse = (s: string) => { const m = s.match(/[\d.]+/g)!.map(Number); return [m[0], m[1], m[2], m[3] ?? 1]; };
  const over = (f: number[], g: number[]) => [0, 1, 2].map(i => f[i] * f[3] + g[i] * (1 - f[3]));
  const lum = (c: number[]) => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const bad: string[] = [];
  const check = (e: Element, name: string, colour: string, need: number) => {
    const box = e.getBoundingClientRect(); if (box.width < 2 || e.closest('.sr') || !e.checkVisibility({ visibilityProperty: true })) return;
    let opacity = 1, base: number[][] = []; const layers: number[][] = [];
    for (let n: Element | null = e; n && !base.length; n = n.parentElement) {
      const c = getComputedStyle(n), back = parse(c.backgroundColor), stops = c.backgroundImage.includes('gradient') ? c.backgroundImage.match(/rgba?\([^)]+\)/g)!.map(parse) : [];
      opacity *= Number(c.opacity);
      if (stops.length && stops.every(s => s[3] === 1)) base = stops; else if (back[3] === 1) base = [back]; else if (back[3]) layers.unshift(back);
    }
    if (!opacity) return;
    for (let back of base) {
      for (const l of layers) back = over(l, back);
      const f = parse(colour), [x, y] = [lum(over([f[0], f[1], f[2], f[3] * opacity], back)), lum(back)].sort((a, b) => b - a), ratio = (x + 0.05) / (y + 0.05);
      if (ratio < need) { bad.push(`${name.trim().slice(0, 40)}: ${ratio.toFixed(2)}`); break; }
    }
  };
  for (const e of document.querySelectorAll(`${root}, ${root} *`)) {
    const c = getComputedStyle(e);
    if (!/^(SCRIPT|STYLE)$/.test(e.tagName) && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent!.trim())) check(e, e.textContent!, c.color, 4.5);
    if (e.matches('button svg') && !e.closest('.appicon')) check(e, `icon in ${e.closest('button')!.ariaLabel ?? e.closest('button')!.textContent}`, c.color, 3);
    if (e.matches('button:enabled, .find') && parseFloat(c.borderTopWidth)) check(e, `outline of ${e.textContent}`, c.borderTopColor, 3);
  }
  return bad;
}, root));

for (const [width, height] of [[1440, 900], [390, 844]] as const)
  test(`display scale menu is a readable list at ${width}px`, async ({ page: p }) => {
    await p.setViewportSize({ width, height });
    const trigger = p.getByRole('button', { name: 'Display', exact: true }), menu = p.getByRole('dialog', { name: 'Display scale' });
    for (const n of [75, 100, 125]) {
      await pickScale(p, n); await expect(menu).toHaveCount(0); await expect(trigger).toBeFocused();
      await trigger.click(); await p.mouse.move(5, height - 5);
      const outer = (await menu.boundingBox())!, rows = await Promise.all((await menu.getByRole('button').all()).map(async b => (await b.boundingBox())!));
      expect(outer.x).toBeGreaterThanOrEqual(0); expect(outer.x + outer.width).toBeLessThanOrEqual(width); expect(outer.y + outer.height).toBeLessThanOrEqual(height);
      expect(rows).toHaveLength(5);
      rows.forEach((r, i) => { expect(r.width).toBeGreaterThan(outer.width * 0.8); expect(r.height).toBeGreaterThanOrEqual(24); if (i) expect(r.y).toBeGreaterThanOrEqual(rows[i - 1].y + rows[i - 1].height - 1); });
      await expect(menu.locator('[aria-pressed="true"]')).toHaveText(`${n}%`);
      expect(await lowContrast(p, '.display')).toEqual([]);
      await menu.getByRole('button', { name: '85%' }).hover(); expect(await lowContrast(p, '.display')).toEqual([]);
      await shot(p, `display-menu-${width}-${n}`);
      await p.keyboard.press('Escape'); await expect(menu).toHaveCount(0); await expect(trigger).toBeFocused();
    }
  });

test('phone or desktop layout follows the scaled width', async ({ page: p }) => {
  for (const [width, n, phone] of [[1000, 125, true], [1000, 100, false], [700, 75, false], [700, 100, true]] as const) {
    await p.setViewportSize({ width, height: 800 }); await p.evaluate(s => { localStorage.clear(); localStorage.setItem('desk-scale', String(s)); }, n); await p.reload(); await expect(p.locator('#term-input')).toBeVisible(); await p.waitForTimeout(300);
    const win = (await p.locator('.win.terminal').boundingBox())!;
    if (phone) { expect(win.width).toBeCloseTo(width, 0); await expect(p.locator('.win.files')).toHaveCount(0); await expect(p.locator('.grip').first()).toBeHidden(); }
    else {
      expect(win.width).toBeLessThan(width * 0.7); await expect(p.locator('.win.files')).toBeVisible();
      await p.mouse.move(win.x + 120, win.y + 16); await p.mouse.down(); await p.mouse.move(win.x + 90, win.y + 56, { steps: 5 }); await p.mouse.up();
      const moved = (await p.locator('.win.terminal').boundingBox())!; expect(Math.abs(moved.x - win.x + 30)).toBeLessThan(3); expect(Math.abs(moved.y - win.y - 40)).toBeLessThan(3);
    }
  }
});

test('text, icons and control outlines have enough contrast', async ({ page: p }) => {
  const dock = (name: string) => p.locator('.dock').getByRole('button', { name }).click(), ok = async (where: string) => expect(await lowContrast(p), where).toEqual([]);
  await ok('lesson');
  await p.getByRole('button', { name: 'Reset files' }).click(); await ok('reset dialog'); await p.getByRole('button', { name: 'Cancel' }).click();
  await run(p, 'ls -l && cat nope.txt'); await p.locator('#term-input').fill('grep -i foo file1.txt | sort > x'); await ok('terminal');
  await p.locator('.lesson .answers button').first().click(); await run(p, 'pwd'); await ok('lesson done');
  await p.getByRole('button', { name: 'All lessons' }).click(); await ok('lesson list'); await p.getByRole('button', { name: /Take a quiz/ }).click(); await ok('quiz');
  await dock('Commands'); await ok('commands'); await dock('System monitor'); await ok('monitor'); await dock('Firefox'); await ok('browser');
  await run(p, 'vim names.txt'); await expect(p.locator('.vim textarea')).toBeVisible(); await ok('vim');
  await p.setViewportSize({ width: 390, height: 844 }); await p.reload(); await expect(p.locator('#term-input')).toBeVisible(); await ok('phone');
});
