import {readFileSync,writeFileSync} from 'node:fs'
const file='arcade/docs/TASKS.md'
const lines=readFileSync(file,'utf8').trimEnd().split('\n')
const rows=lines.filter(l=>/^\| [A-Z]+-\d+ /.test(l)).map(l=>l.split('|').map(s=>s.trim()))
const ids=new Set(rows.map(r=>r[1]))
if(ids.size!==rows.length) throw Error('Duplicated task ID')
const [id,state,proof]=process.argv.slice(2)
const options=['Backlog','Ready','In progress','Review','Verified','Complete','Blocked']
for (const row of rows) {
  if(!options.includes(row[4]) || (row[5]!=='-' && !ids.has(row[5])) || !row[7])throw Error(row.join('|'))
}
if (id) {
  if(!ids.has(id)||!options.includes(state)||!proof||/[|\n]/.test(proof))throw Error('Expected ID, state and evidence')
  const n=lines.findIndex(l=>l.startsWith('| '+id+' |'))
  const row=lines[n].split('|')
  row[4]=' '+state+' '
  row[7]=' '+proof+' '
  lines[n]=row.join('|')
  writeFileSync(file,lines.join('\n')+'\n')
} else {
  for (const key of options)console.log(key,rows.filter(r=>r[4]===key).map(r=>r[1]).join(' '))
}
