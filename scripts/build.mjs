import fs from 'node:fs';
const root=new URL('../',import.meta.url);
const read=path=>fs.readFileSync(new URL(path,root),'utf8');
const text=JSON.parse(read('scripts/locales.json'));
const legacy=read('scripts/original-overview.html').trim();
const css=read('scripts/style.css').trim();
const base='https://ziontechgroup.com/forecast-accuracy-ai/';
const pilotBase='https://ziontechgroup.com/zion-app-network/app-to-pilot-paths-2026';
const names={en:'English','pt-br':'Português (Brasil)',es:'Español',fr:'Français',de:'Deutsch'};
const lang=k=>k==='pt-br'?'pt-BR':k;
const filename=k=>k==='en'?'index.html':`index-${k}.html`;
const route=k=>k==='en'?'':filename(k);
for(const [k,arr] of Object.entries(text)){
 const {title,intro,caption,period,forecast,actual,err,a,b,note,check,back,overview,picker,pilotIntro,pilotLink,discoveryLink,discoveryNote}=arr;
 const html=`<!doctype html>
<html lang="${lang(k)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} | Forecast Accuracy AI | Zion Tech Group</title>
<meta name="description" content="${intro}">
<link rel="canonical" href="${base+route(k)}">
${Object.keys(names).map(l=>`<link rel="alternate" hreflang="${lang(l)}" href="${base+route(l)}">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${base}">
<style>${css}</style>
</head>
<body>
<header><h1>Forecast Accuracy AI</h1>
<nav class="languages" aria-label="${picker}">${Object.keys(names).map(l=>`<a hreflang="${lang(l)}" lang="${lang(l)}" href="./${route(l)}#accuracy-example"${l===k?' aria-current="page"':''}>${names[l]}</a>`).join('')}</nav>
</header>
<main>
<section aria-labelledby="accuracy-example">
<h2 id="accuracy-example" tabindex="-1">${title}</h2>
<p class="example-note">${intro}</p>
<table>
<caption>${caption}</caption>
<thead><tr><th scope="col">${period}</th><th scope="col">${forecast}</th><th scope="col">${actual}</th><th scope="col">${err}</th></tr></thead>
<tbody><tr><th scope="row">${a}</th><td>100</td><td>80</td><td>+20</td></tr><tr><th scope="row">${b}</th><td>120</td><td>140</td><td>−20</td></tr></tbody>
</table>
<p id="worked-metrics">${note}</p>
<p id="interpretation">${check}</p>
<p><a id="directory-return" href="https://ziontechgroup.com/zion-app-network/directory-${k==='pt-br'?'pt':k}.html" hreflang="${lang(k)}">${back}</a></p>
<p>${pilotIntro} <a id="pilot-comparison" href="${pilotBase+(k==='en'?'':'-'+k)}.html#pilot-case-mix" hreflang="${lang(k)}">${pilotLink}</a>.</p>
<p id="discovery-handoff"><a id="free-discovery" href="https://ziontechgroup.com/${k==='pt-br'?'pt':k}/discovery/#dq" lang="${lang(k)}" hreflang="${lang(k)}">${discoveryLink}</a>. ${discoveryNote}</p>
</section>
<details id="original-overview"${k==='en'?' open':''}><summary>${overview}</summary>
<div lang="en">${legacy}</div>
</details>
</main>
</body>
</html>
`;
 const file=new URL(filename(k),root);
 if(process.argv.includes('--check')){if(fs.readFileSync(file,'utf8')!==html)throw Error(filename(k)+' is stale');}
 else fs.writeFileSync(file,html);
}
