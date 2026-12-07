import fs from 'node:fs';
import crypto from 'node:crypto';
const root = 'https://makeeshop.in';
const api = 'https://api.makeeshop.in';
const admin = 'https://admin.makeeshop.in';
const demo = 'https://demo.makeeshop.in';
const probes = [
  ['home',root],['admin-login',`${admin}/login`],['pricing',`${root}/pricing`],['demo',demo],
  ['api-health',`${api}/api/v1/health`],['api-me',`${api}/api/v1/auth/me`],
  ['api-ready',`${api}/api/v1/health/ready`],['api-docs',`${api}/api/docs`],
  ['demo-product',`${demo}/products/linen-summer-shirt`],['robots',`${root}/robots.txt`],
  ['sitemap',`${root}/sitemap.xml`],['security',`${root}/security`],
  ['api-storefront',`${api}/api/v1/storefront/shop`],['http-redirect','http://makeeshop.in'],
  ['www-redirect','https://www.makeeshop.in'],['not-found',`${root}/audit-nonexistent-20261206`],
  ['demo-cart',`${demo}/cart`],['legal-privacy',`${root}/legal/privacy`],
  ['legal-grievance',`${root}/legal/grievance`],['admin-platform',`${admin}/platform`],
  ['api-openapi',`${api}/api/openapi.json`],
  ['cors-untrusted',`${api}/api/v1/auth/me`,'OPTIONS',{'Origin':'https://audit.invalid','Access-Control-Request-Method':'GET','Access-Control-Request-Headers':'authorization'}],
  ['prefetch-admin',`${admin}/platform`,'GET',{'next-router-prefetch':'1'}],
  ['demo-search',`${demo}/search?q=linen`],['demo-empty-search',`${demo}/search?q=audit-no-such-product-20261206`],
  ['demo-checkout',`${demo}/checkout`],['admin-signup',`${admin}/signup`],
  ['env-negative',`${root}/.env`],['git-negative',`${root}/.git/HEAD`],['ready-repeat',`${api}/api/v1/health/ready`],
  ['login-validation',`${api}/api/v1/auth/login`,'POST',{'Content-Type':'application/json'},'{}'],
  ['webhook-unsigned',`${api}/api/v1/webhooks/billing/razorpay`,'POST',{'Content-Type':'application/json'},'{}'],
  ['home-compressed',root,'GET',{'Accept-Encoding':'curl --compressed supported encodings'}],
  ['demo-account',`${demo}/account`],['templates',`${root}/templates`],
  ['demo-search-escaping',`${demo}/search?q=%3Caudit-probe%3E%27%22`],
  ['admin-robots',`${admin}/robots.txt`],['api-unknown',`${api}/api/v1/audit-nonexistent-20261206`],
  ['admin-invalid-session',`${admin}/platform`,'GET',{'Cookie':'admin_session=audit-invalid-session'}],
];
const manifest = probes.map(([id,url,method='GET',requestHeaders={},requestBody=null])=>{
  const headersFile=`audit-evidence/${id}.headers.txt`;
  const raw=fs.readFileSync(headersFile,'utf8');
  const headers=Object.fromEntries(raw.split(/\r?\n/).filter(l=>l.includes(': ')).map(l=>[l.slice(0,l.indexOf(':')).toLowerCase(),l.slice(l.indexOf(':')+2)]));
  const bodyFile=['html','json','xml','txt'].map(ext=>`audit-evidence/${id}.${ext}`).find(f=>fs.existsSync(f));
  const bytes=bodyFile ? fs.readFileSync(bodyFile) : Buffer.alloc(0);
  return {id,url,method,requestHeaders,requestBody,status:Number(raw.match(/HTTP\/[^ ]+ (\d+)/)?.[1]),serverDate:headers.date,location:headers.location??null,contentType:headers['content-type'],headersFile,bodyFile,bodyBytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex')};
});
fs.writeFileSync('audit-evidence/http-manifest.json',JSON.stringify(manifest,null,2));
const home=fs.readFileSync('audit-evidence/home.html','utf8');
const escaping=fs.readFileSync('audit-evidence/demo-search-escaping.html','utf8');
const analysis={
  requests:manifest.length,
  statuses:manifest.reduce((o,r)=>(o[r.status]=(o[r.status]??0)+1,o),{}),
  earliestResponse:manifest.map(r=>r.serverDate).sort((a,b)=>Date.parse(a)-Date.parse(b))[0],
  latestResponse:manifest.map(r=>r.serverDate).sort((a,b)=>Date.parse(b)-Date.parse(a))[0],
  searchProbeRawElement:escaping.includes('<audit-probe>'),
  searchProbeEscaped:escaping.includes('&lt;audit-probe&gt;'),
  homeImageTags:[...home.matchAll(/<img\b/g)].length,
  homeHtmlBytes:Buffer.byteLength(home),
  compressedHomeHtmlBytes:fs.statSync('audit-evidence/home-compressed.html').size,
  emptyCheckoutStreamRedirect:fs.readFileSync('audit-evidence/demo-checkout.html','utf8').match(/NEXT_REDIRECT[^"<]*/)?.[0],
  accountStreamRedirect:fs.readFileSync('audit-evidence/demo-account.html','utf8').match(/NEXT_REDIRECT[^"<]*/)?.[0],
};
fs.writeFileSync('audit-evidence/http-analysis.json',JSON.stringify(analysis,null,2));
console.log(JSON.stringify(analysis,null,2));
