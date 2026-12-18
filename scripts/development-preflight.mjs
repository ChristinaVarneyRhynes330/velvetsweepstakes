// Read-only task and branch preflight. No dependencies or automatic writes.
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const register = JSON.parse(readFileSync(resolve(root, 'docs/DEVELOPMENT-REGISTER.json'), 'utf8'));
const tasks = new Map(register.tasks.map(t => [t.id, t]));
const allowed = new Set(['pending','in-progress','implemented','verified','blocked']);
const done = new Set(['implemented','verified']);
function fail(message){ console.error('STOP: '+message); process.exit(1); }
function git(...args){
  try { return execFileSync('git', ['-C', root, ...args], { encoding:'utf8', stdio:['ignore','pipe','pipe'] }).trim(); }
  catch { fail('Git could not resolve '+args.join(' ')+'. Confirm the correct checkout and fetch origin.'); }
}
if(tasks.size !== register.tasks.length) fail('Duplicate task IDs in register.');
for(const t of tasks.values()){
  if(!allowed.has(t.status) || !t.evidence || !t.next || !Array.isArray(t.paths) || !t.paths.length) fail('Invalid task record: '+t.id);
  for(const p of [...(t.requires||[]),...(t.requiresVerified||[])]) if(!tasks.has(p)||p===t.id) fail('Invalid prerequisite for '+t.id+': '+p);
}
const [id, mode='--work', ...extra] = process.argv.slice(2);
if(id==='--list' && mode==='--work' && !extra.length){
  for(const t of tasks.values()) console.log(t.id.padEnd(11), t.status.padEnd(13), t.title);
  process.exit(0);
}
if(!id || !tasks.has(id) || !['--work','--review'].includes(mode) || extra.length) fail('Use: node scripts/development-preflight.mjs --list OR <task-id> [--work|--review].');
const task=tasks.get(id);
console.log(task.id+' | '+task.status+' | '+task.title);
console.log('Evidence: '+task.evidence);
console.log('Inspect: '+task.paths.join(', '));
console.log('Next: '+task.next);
if(git('branch','--show-current') !== register.primaryBranch) fail('Use the canonical branch '+register.primaryBranch+'. Do not create a replacement branch.');
const head=git('rev-parse','HEAD');
const remote=git('rev-parse','--verify','refs/remotes/origin/'+register.primaryBranch);
if(head!==remote) fail('Local HEAD differs from last fetched origin. Fetch and reconcile without force or reset.');
if(git('status','--porcelain')) fail('Working tree is not clean. Preserve and reconcile existing work before starting a new task.');
for(const p of task.paths) if(!existsSync(resolve(root,p))) fail('Expected source/evidence missing: '+p+'. Investigate before recreating it.');
if(mode==='--work'){
  if(done.has(task.status)) fail('Already implemented/verified; use --review for verification, or formally reopen with documented gap before editing.');
  if(task.status==='blocked') fail('Task blocked. Resolve its documented gate before editing.');
  for(const p of task.requires||[]) if(!done.has(tasks.get(p).status)) fail('Unfinished prerequisite: '+p);
  for(const p of task.requiresVerified||[]) if(tasks.get(p).status!=='verified') fail('Verification required: '+p);
}
console.log('PASS: '+(mode==='--review'?'review only':'eligible work')+' at '+head+'. Origin comparison is against last fetched ref; fetch origin immediately before this check. Read the listed evidence and inspect existing source before any edit.');
