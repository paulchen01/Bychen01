import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {runtimeFiles} from '../site/build.mjs';
import {APP_VERSION,PLATFORMS} from '../site/lib/platforms.mjs';
import {PRICING_VERSION} from '../site/lib/pricing.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const source=path.join(root,'site');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'releases/manual-always-visible-20261205.json'),'utf8'));
const gitBlob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const files=[...runtimeFiles(source),...['build.mjs','vercel.json','package-lock.json'].map(file=>({file,data:fs.readFileSync(path.join(source,file))}))];
const current=Object.fromEntries(files.map(f=>[f.file,gitBlob(f.data)]));
assert.equal(APP_VERSION,manifest.version);
assert.equal(PRICING_VERSION,manifest.pricingVersion);
assert.deepEqual(current,manifest.files,'runtime files must match the pinned release');
for(const [file,hash] of Object.entries(manifest.protected))assert.equal(current[file],hash,'protected logic changed: '+file);
assert.deepEqual(PLATFORMS.map(p=>p.id),['bunjang','fruits','zigzag','naver','poca','x']);
for(const f of files){
 if(/\.(?:html|js|mjs|css|svg|txt|xml)$/.test(f.file))assert.doesNotMatch(f.data.toString('utf8'),/\bLINE\b|line\.me|lin\.ee|oaMessage|fatfatpig_kr|line-qr\.png|brand\.webp|lib\/inquiry\.mjs|instagram\.com|threads\.net|wa\.me|t\.me\//,'Forbidden external contact content in '+f.file);
 if(/\.(?:html|xml|txt)$/.test(f.file))assert.doesNotMatch(f.data.toString('utf8'),/musinsa|olive[ -]?young|무신사|올리브영|id="version"|v2026-\d{2}-\d{2}\.\d+/i,'Retired platform or visible version in '+f.file);
}
console.log(JSON.stringify({version:APP_VERSION,sourceFiles:files.length,protected:Object.keys(manifest.protected).length,checked:'pinned runtime, paused platforms, no contact links'}));
