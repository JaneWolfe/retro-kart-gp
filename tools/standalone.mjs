// Build the double-click edition without requiring any server or installed runtime to play.
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
const bundle=execFileSync(process.env.ESBUILD||'esbuild',
  ['src/main.js','--bundle','--minify','--format=iife','--target=es2022'],{encoding:'utf8',maxBuffer:5000000});
const read=path=>readFileSync(path,'utf8');
const html=read('index.html')
  .replace(/href="(milestones\/[^"]+\/)"/g,'href="$1index.html"')
  .replace(/<link rel="stylesheet".*?>/,()=>'<style>'+read('styles.css')+'</style>')
  .replace(/    if\(location.protocol[\s\S]*?<\/script>/,()=>'</script>\n<script>'+bundle+'</script>');
if(!html.includes(bundle) || html.includes('location.replace('))throw Error('Unexpected loader');
writeFileSync('Play Worlds Unleashed.html',html+'\n<!-- Three.js\n'+read('vendor/three/LICENSE')+'-->\n');
