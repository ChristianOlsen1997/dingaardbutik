const fs=require('node:fs/promises');const sharp=require('sharp');
const shops=require('./shops.json');
const decode=s=>(s||'').replace(/&amp;/g,'&').replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(+n)).replace(/&quot;/g,'"');
const attr=(tag,key)=>decode(tag.match(new RegExp('(?:^|\\s)'+key+'\\s*=\\s*["\']([^"\']*)["\']','i'))?.[1]);
async function get(url){const r=await fetch(url,{signal:AbortSignal.timeout(12000),headers:{'User-Agent':'Mozilla/5.0 (compatible; DinGaardbutik logo directory)'}});if(!r.ok)throw Error('HTTP '+r.status);return r;}
const results=[];let cursor=0;
async function shop(s){
 if(!s.website||/facebook|instagram|visitdenmark|google\.com/.test(s.website))return {id:s.id,name:s.name,status:'no-own-site'};
 try{
 const page=await get(s.website);const html=await page.text();const candidates=[];
 for(const tag of html.match(/<img\b[^>]*>/gi)||[]){
 const src=attr(tag,'data-src')||attr(tag,'src');if(!src||src.startsWith('data:'))continue;
 const desc=[src,attr(tag,'class'),attr(tag,'id'),attr(tag,'alt')].join(' ');
 if(!/logo/i.test(desc)||/payment|visa|mastercard|mobilepay|facebook|instagram|trustpilot|cookie|google|klarna|dankort|smiley|kontrolrapport|woocommerce|wordpress/i.test(desc))continue;
 let score=0;if(/custom-logo|site-logo|header.?logo/i.test(desc))score+=10;if(/logo/i.test(src))score+=5;if(/logo/i.test(attr(tag,'alt')))score+=3;if(/white|hvid|footer/i.test(desc))score-=4;
 candidates.push({url:new URL(src,page.url).href,score,alt:attr(tag,'alt')});
 }
 candidates.sort((a,b)=>b.score-a.score);
 for(const c of candidates.slice(0,3)){
 try{const img=await get(c.url);const buf=Buffer.from(await img.arrayBuffer());if(buf.length>5000000)continue;const meta=await sharp(buf).metadata();if(!meta.width||!meta.height||meta.width<24||meta.height<16||meta.width/meta.height>12||meta.height/meta.width>5)continue;
 const file=s.id+'.png';await sharp(buf,{limitInputPixels:40000000}).resize({width:320,height:240,fit:'inside',withoutEnlargement:true}).png().toFile('research/logos/'+file);
 return {id:s.id,name:s.name,status:'candidate',website:s.website,source:c.url,file,alt:c.alt,width:meta.width,height:meta.height};
 }catch{}}
 return {id:s.id,name:s.name,status:'no-logo',website:s.website};
 }catch(e){return {id:s.id,name:s.name,status:'unavailable',website:s.website,error:e.message};}
}
async function worker(){while(cursor<shops.length){const s=shops[cursor++];results.push(await shop(s));if(results.length%25===0)console.log('Checked',results.length,'logos',results.filter(x=>x.status==='candidate').length);}}
(async()=>{await Promise.all(Array.from({length:10},worker));results.sort((a,b)=>a.id.localeCompare(b.id));await fs.writeFile('research/logos/results.json',JSON.stringify(results,null,2));console.log('DONE',results.reduce((a,x)=>(a[x.status]=(a[x.status]||0)+1,a),{}));})();
