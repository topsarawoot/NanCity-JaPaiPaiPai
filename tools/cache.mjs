// Regenerate after changing any runtime file. No package installation needed.
import {readdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const assets=['index.html',...['assets','icons','fonts','vendor','js','data'].flatMap(d=>
  readdirSync(d,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>f.parentPath+'/'+f.name))].sort();
const hash=createHash('sha256');
for(const f of assets)hash.update(f).update(readFileSync(f));
const template=readFileSync('tools/sw-template.txt','utf8');
writeFileSync('sw.js',template.replace('VERSION',hash.update(template).digest('hex').slice(0,16)).replace('PRECACHE',JSON.stringify(assets,null,2)));
