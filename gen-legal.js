const fs=require('fs');
const src=fs.readFileSync(__dirname+'/public/app.js','utf8');
const m=src.match(/const P = (\{[\s\S]*?\n  \});\n  const \[t, h\]/);
const P=eval('('+m[1]+')');
for(const k of Object.keys(P)){
const [t,h]=P[k];
fs.writeFileSync(__dirname+`/public/${k}.html`,`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${t} - سوقنا</title><link rel="stylesheet" href="/style.css"></head><body>
<header class="hdr"><div class="wrap hdr-in"><a class="brand" href="/">سوقنا<i></i></a><nav class="hact"><a href="/" class="btn btn-sm btn-accent">الرئيسية</a></nav></div></header>
<main class="wrap"><div class="formw" style="max-width:800px;margin:0"><h1 class="pt">${t}</h1><div class="panel prose">${h}</div></div></main>
<footer class="foot"><div class="wrap"><div class="cols"><div><h4>سوقنا</h4><div>إعلانات مجانية للبيع والشراء في مصر.</div></div><div><h4>روابط</h4><a href="/about">عن سوقنا</a><a href="/">الرئيسية</a></div><div><h4>قانوني</h4><a href="/privacy">سياسة الخصوصية</a><a href="/terms">شروط الاستخدام</a></div></div></div></footer></body></html>`);
}
