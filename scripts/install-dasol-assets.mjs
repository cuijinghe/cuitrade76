import {readFile, writeFile, mkdir, readdir} from 'node:fs/promises';
import {resolve, join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

// Usage: node scripts/install-dasol-assets.mjs <directory-of-owner-originals>
// Only byte-for-byte copies of the four supplied WebP files are installed.
const sourceArg=process.argv[2];
if(!sourceArg) throw new Error('Provide the directory containing the four owner-supplied DASOL WebP images.');
const source=resolve(sourceArg);
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const names=await readdir(source);
const photos=[];
for(let i=1;i<=4;i++){
  const accepted=names.filter(name=>['dasol '+i+'.webp','dasol '+i+'(1).webp'].includes(name.toLowerCase()));
  if(accepted.length!==1) throw new Error('Expected exactly one original DASOL image number '+i+'. Found '+accepted.length);
  const bytes=await readFile(join(source,accepted[0]));
  if(bytes.length<12||bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP') throw new Error('Invalid WebP file: '+accepted[0]);
  photos.push({filename:'dasol-'+i+'.webp',bytes});
}
const directory=join(root,'public','trade');
await mkdir(directory,{recursive:true});
for(const photo of photos) await writeFile(join(directory,photo.filename),photo.bytes);
const ordered=[1,2,3,4].map(i=>'/trade/dasol-'+i+'.webp');
await writeFile(join(root,'src','trade','assets.ts'),'// Four original owner-supplied DASOL WebP files, byte-for-byte copies.\nexport const dasolPhotos: readonly string[] = '+JSON.stringify(ordered)+';\n');
console.log('Installed four original DASOL WebP files without modifying the image bytes.');
