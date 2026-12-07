import fs from 'node:fs';
const [mode, ...args] = process.argv.slice(2);
if (mode === 'html') {
  for (const name of args) {
    const html = fs.readFileSync(`audit-evidence/${name}.html`, 'utf8');
    const body = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
    const links = [...new Set([...body.matchAll(/href="([^"]+)"/g)].map(m => m[1]))];
    const images = [...body.matchAll(/<img\b[^>]*>/g)].map(m => m[0]);
    const text = body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    fs.writeFileSync(`audit-evidence/${name}.text.txt`, text);
    fs.writeFileSync(`audit-evidence/${name}.links.json`, JSON.stringify(links, null, 2));
    console.log(JSON.stringify({name, text: text.slice(0, 17000), links, images: images.length, imagesWithoutAlt: images.filter(t=>!t.includes('alt=')).length}));
  }
} else if (mode === 'lines') {
  const [file, first, last] = args;
  console.log(fs.readFileSync(file,'utf8').split('\n').slice(Number(first)-1,Number(last)).map((s,i)=>`${Number(first)+i}: ${s}`).join('\n'));
} else if (mode === 'find') {
  const [pattern, ...paths] = args;
  const re = new RegExp(pattern, 'i');
  function walk(p) {
    if(fs.statSync(p).isDirectory()) {
      for(const name of fs.readdirSync(p)) if(!['node_modules','.next','dist','.git'].includes(name)) walk(`${p}/${name}`);
    } else if (/\.(ts|tsx|prisma|yml|json|sql)$/.test(p)) {
      fs.readFileSync(p,'utf8').split('\n').forEach((s,i)=>{if(re.test(s))console.log(`${p}:${i+1}:${s.trim()}`);});
    }
  }
  paths.forEach(walk);
}
