const fs=require('fs');
const F='/tmp/t/node_modules/@fontsource/';
const pick=[['permanent-marker','400'],['mountains-of-christmas','700'],['im-fell-english','400'],['orbitron','500'],['orbitron','700'],['barlow','400'],['barlow','500'],['barlow','600'],['barlow','700'],['barlow-condensed','600'],['barlow-condensed','700']];
let css='';
for(const [p,w] of pick){css+=fs.readFileSync(F+p+'/'+w+'.css','utf8').replace(/url\(\.\/files\//g,`url(https://fonts.gstatic.com/local/${p}/files/`)}
module.exports=async page=>{
  await page.route(/fonts\.googleapis\.com/,r=>r.fulfill({status:200,contentType:'text/css',body:css}));
  await page.route(/fonts\.gstatic\.com\/local\//,r=>{const u=new URL(r.request().url());const f=F+u.pathname.replace('/local/','');
    r.fulfill({status:200,headers:{'Access-Control-Allow-Origin':'*','Content-Type':f.endsWith('woff2')?'font/woff2':'font/woff'},body:fs.readFileSync(f)})});
  await page.route(/gstatic\.com\/firebasejs/,r=>r.abort());
};
