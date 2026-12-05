import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {normalize,PLATFORMS} from '../lib/platforms.mjs';
import handler,{lookup,fetchProduct,publicPage} from '../api/quote.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const urls=['https://www.musinsa.com/products/4838210','https://musinsa.com/order/cart','https://m.musinsa.com/app/goods/1234567','https://store.musinsa.com/goods/1234567','https://global.musinsa.com/products/1234567','https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000260412','https://m.oliveyoung.co.kr/m/goods/getGoodsDetail.do?goodsNo=A000000260412','https://oliveyoung.co.kr/','https://global.oliveyoung.com/product/detail'];
const blocked=e=>e.code==='PLATFORM_DISABLED';
test('public platform list excludes both retired platforms',()=>assert.deepEqual(PLATFORMS.map(p=>p.id),['bunjang','fruits','zigzag','naver','poca','x']));
for(const url of urls)test('reject before fetch or rate lookup: '+url,async()=>{
 assert.throws(()=>normalize(url),blocked);
 const noFetch=()=>assert.fail('Retired platform must not be fetched');
 await assert.rejects(lookup(url,noFetch),blocked);
 await assert.rejects(fetchProduct(url,noFetch),blocked);
 let status,body; const res={setHeader(){},status(n){status=n;return this;},json(v){body=v;return v;}};
 await handler({method:'GET',headers:{'x-forwarded-for':'test-'+url},url:'/api/quote?url='+encodeURIComponent(url)},res);
 assert.equal(status,422);assert.equal(body.ok,false);assert.equal(body.code,'PLATFORM_DISABLED');assert.equal(body.quote,undefined);
});
test('a supported short link cannot redirect to a retired platform',async()=>{
 let calls=0;await assert.rejects(publicPage(normalize('https://naver.me/abc'),async()=>{calls++;return new Response('',{status:302,headers:{location:urls[0]}});}),blocked);assert.equal(calls,1);
});
test('all public HTML and discovery files omit retired platform promotions and footer versions',()=>{
 const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>['tests','node_modules','.vercel'].includes(e.name)||e.name.startsWith('.')?[]:e.isDirectory()?walk(path.join(dir,e.name)):/\.(html|xml|txt)$/.test(e.name)?[path.join(dir,e.name)]:[]);
 assert.equal(fs.existsSync(path.join(root,'musinsa/index.html')),false);assert.equal(fs.existsSync(path.join(root,'olive-young/index.html')),false);
 for(const f of walk(root)){const s=fs.readFileSync(f,'utf8');assert.doesNotMatch(s,/musinsa|olive[ -]?young|무신사|올리브영/i,f);assert.doesNotMatch(s,/id="version"|v2026-\d{2}-\d{2}\.\d+/,f);}
});
