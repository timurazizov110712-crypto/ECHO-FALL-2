import {build} from 'esbuild';
import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dist=path.join(root,'dist');
const common={absWorkingDir:root,bundle:true,minify:true,write:false,target:['safari16.4','chrome110'],legalComments:'inline',
  loader:{'.efm':'binary','.html':'text','.webp':'dataurl','.woff2':'dataurl'}};
const [js,css,template]=await Promise.all([
  build({...common,entryPoints:['src/main.js'],format:'iife'}),
  build({...common,entryPoints:['src/style.css']}),
  readFile(path.join(root,'index.template.html'),'utf8')
]);
let notices='';
for(const filename of (await readdir(path.join(root,'licenses'))).sort()){
  notices+=filename+'\n\n'+await readFile(path.join(root,'licenses',filename),'utf8')+'\n\n';
}
const html=template.replace('</body>',()=>'<script type="text/plain" id="third-party-notices">'+notices.replace(/<\/script/gi,'<\\/script')+'</script></body>')
  .replace('/*__STYLES__*/',()=>css.outputFiles[0].text)
  .replace('/*__BUNDLE__*/',()=>js.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'));
await mkdir(dist,{recursive:true});await writeFile(path.join(dist,'index.html'),html);
console.log('Built standalone game ('+(Buffer.byteLength(html)/1048576).toFixed(2)+' MiB).');
