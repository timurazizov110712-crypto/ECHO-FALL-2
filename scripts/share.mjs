// Produce an offline friends' ZIP with the standard library available on macOS and Linux.
import {execFileSync} from 'node:child_process';
import {mkdir,copyFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('..',import.meta.url)),out=fileURLToPath(new URL('../dist/',import.meta.url));
await mkdir(out,{recursive:true});
await copyFile(out+'index.html',out+'Play ECHO FALL.html');
await writeFile(out+'START HERE.txt',
  'ECHO FALL 2.0 — The Lowwater Relay\n\nExtract this ZIP and open Play ECHO FALL.html in desktop Chrome or another WebGL 2 browser. No install or internet connection is needed.\n\nWASD moves. Left-click shoots, right-click aims, R reloads. B opens inventory. On a trackpad, K shoots and Z aims.\nShift runs. Hold Shift and press Space near a low barrier to vault. E picks up items or ammo from wrecks. Q scans, F sends a decoy, and P pauses.\n\nSaves belong to the browser. Use Pause > Export save to move an expedition between computers.\n');
execFileSync('python3',['-c',[
  'from pathlib import Path','from zipfile import ZipFile, ZIP_DEFLATED','d=Path("dist")',
  'with ZipFile(d/"ECHO FALL - Share.zip","w",compression=ZIP_DEFLATED,compresslevel=7) as z:',
  ' for n in ["Play ECHO FALL.html","START HERE.txt"]: z.write(d/n,n)',
  'with ZipFile(d/"ECHO FALL - Share.zip") as z:',
  ' assert z.testzip() is None and z.read("Play ECHO FALL.html")==(d/"index.html").read_bytes()'
].join('\n')],{cwd:root});
console.log('Created and verified dist/ECHO FALL - Share.zip');
