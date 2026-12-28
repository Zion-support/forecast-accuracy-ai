const http=require('node:http');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const langs=[['en','en',''],['pt-BR','pt','index-pt-br.html'],['es','es','index-es.html'],['fr','fr','index-fr.html'],['de','de','index-de.html']];
const publicBase='https://ziontechgroup.com/forecast-accuracy-ai/';
const legacyLinks=["https://ziontechgroup.com/","https://ziontechgroup.com/zion-app-network/","https://ziontechgroup.com/en/discovery/#dq","https://github.com/Zion-support/forecast-accuracy-ai","https://github.com/Zion-support/forecast-accuracy-ai","https://ziontechgroup.com/zion-app-network/app/network-restored-f-2026-showcase.html","https://ziontechgroup.com/zion-app-network/app/network-master-directory-2026.html","https://ziontechgroup.com/zion-app-network/","https://ziontechgroup.com/","https://ziontechgroup.com/en/discovery/#dq","https://ziontechgroup.com","mailto:commercial@ziontechgroup.com"];
const readme=fs.readFileSync('README.md','utf8');
assert.doesNotMatch(readme,/per-rep over\/under-call|learns each rep|one-click forecast summaries|probability bands on every category/);
assert.match(readme,/does not generate forecasts, run AI, assess individuals/);
async function main(){
 const server=http.createServer((req,res)=>{
  const path=req.url.slice(1);
  if(!langs.some(x=>x[2]===path)){res.writeHead(404).end();return;}
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(fs.readFileSync(path||'index.html'));
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({headless:true});
 try{
  const site='http://127.0.0.1:'+server.address().port+'/';
  for(const width of [390,1366]){
   for(const [lang,dir,file] of langs){
    const page=await browser.newPage({viewport:{width,height:900}});
    const traffic=[];
    const discovery='https://ziontechgroup.com/'+dir+'/discovery/#dq';
    const discoveryRequest=discovery.split('#')[0];
    assert.ok(readme.includes(discovery));
    await page.route('**/*',route=>{
     const request=route.request(),url=request.url();
     if(url.startsWith(site))return route.continue();
     if(url===discoveryRequest){
      assert.equal(request.method(),'GET');
      assert.equal(request.postData(),null);
      return route.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html><html lang="'+lang+'"><h1 id="dq">Free Discovery fixture</h1></html>'});
     }
     return route.abort();
    });
    page.on('request',request=>traffic.push(request.url()));
    assert.equal((await page.goto(site+file+'#accuracy-example')).status(),200);
    // WHATWG HTML's "scroll to the fragment" algorithm focuses the indicated
    // focusable element and sets the sequential focus navigation starting point.
    // https://html.spec.whatwg.org/multipage/browsing-the-web.html#scroll-to-the-fragment
    // Keep both observations native: do not call focus() on this heading.
    await page.locator('#accuracy-example:focus').waitFor();
    const fragmentFocus=await page.evaluate(()=>document.activeElement.id);
    assert.equal(fragmentFocus,'accuracy-example');
    assert.equal(await page.locator('html').getAttribute('lang'),lang);
    assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),publicBase+file);
    assert.deepEqual(await page.locator('table tbody tr').evaluateAll(rows=>rows.map(row=>Array.from(row.querySelectorAll('td'),cell=>cell.textContent))),[['100','80','+20'],['120','140','−20']]);
    assert.equal(await page.locator('table caption').isVisible(),true);
    assert.match(await page.locator('#worked-metrics').textContent(),/0.*\(\+20 − 20\) ÷ 2.*20.*\(20 \+ 20\) ÷ 2/);
    assert.equal(await page.locator('table th[scope=col]').count(),4);
    assert.equal(await page.locator('table th[scope=row]').count(),2);
    assert.equal(await page.locator('input,form,select,button,iframe,script').count(),0);
    assert.deepEqual(await page.locator('#original-overview a').evaluateAll(els=>els.map(e=>e.getAttribute('href'))),legacyLinks);
    assert.equal(await page.locator('#original-overview').evaluate(e=>e.open),lang==='en');
    assert.equal(await page.locator('#original-overview div[lang=en]').count(),1);
    assert.match(await page.locator('#original-overview').textContent(),/does not generate forecasts, run AI, assess individuals, score commitments/);
    assert.doesNotMatch(await page.locator('#original-overview').textContent(),/bias detection and commit confidence|2-minute Discovery/);
    const legacyDiscovery=page.locator('#original-overview a[href="https://ziontechgroup.com/en/discovery/#dq"]');
    assert.equal(await legacyDiscovery.count(),2);
    for(const link of await legacyDiscovery.all()){
     assert.equal(await link.getAttribute('lang'),'en');
     assert.equal(await link.getAttribute('hreflang'),'en');
    }
    assert.equal(await page.locator('nav.languages a[aria-current=page]').getAttribute('hreflang'),lang);
    assert.equal(await page.locator('nav.languages a').count(),5);
    for(const [target,_,next] of langs){
     const link=page.locator('nav.languages a[hreflang="'+target+'"]');
     assert.equal(await link.getAttribute('href'),'./'+next+'#accuracy-example');
    }
    assert.equal(await page.locator('#directory-return').getAttribute('href'),'https://ziontechgroup.com/zion-app-network/directory-'+dir+'.html');
    assert.equal(await page.locator('#directory-return').getAttribute('hreflang'),lang);
    await page.keyboard.press('Tab');
    // Fragment navigation starts forward Tab at the heading, not at top-of-page.
    // The language selector precedes the heading in document order.
    await page.locator('#directory-return:focus').waitFor();
    const firstTabFocus=await page.evaluate(()=>document.activeElement.id);
    assert.equal(firstTabFocus,'directory-return');
    const comparison=page.locator('#pilot-comparison');
    const suffix=lang==='en'?'':'-'+lang.toLowerCase();
    assert.equal(await comparison.getAttribute('href'),'https://ziontechgroup.com/zion-app-network/app-to-pilot-paths-2026'+suffix+'.html#pilot-case-mix');
    assert.equal(await comparison.getAttribute('hreflang'),lang);
    assert.ok((await comparison.innerText()).trim());
    await page.keyboard.press('Tab');
    await page.locator('#pilot-comparison:focus').waitFor();
    await page.keyboard.press('Tab');
    const discoveryLink=page.locator('#free-discovery');
    await page.locator('#free-discovery:focus').waitFor();
    assert.equal(await discoveryLink.getAttribute('href'),discovery);
    assert.equal(await discoveryLink.getAttribute('hreflang'),lang);
    assert.equal(await discoveryLink.getAttribute('lang'),lang);
    await page.keyboard.press('Tab');
    await page.locator('#original-overview summary:focus').waitFor();
    await page.keyboard.press('Space');
    assert.equal(await page.locator('#original-overview').evaluate(e=>e.open),lang!=='en');
    await page.keyboard.press('Space');
    assert.equal(await page.locator('#original-overview').evaluate(e=>e.open),lang==='en');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= document.documentElement.clientWidth),true);
    assert.deepEqual(traffic,[site+file]);
    // Fresh native entry preserves the existing no-interaction branch above.
    await page.goto('about:blank');
    assert.equal((await page.goto(site+file+'#accuracy-example')).status(),200);
    await page.locator('#accuracy-example:focus').waitFor();
    for(const id of ['directory-return','pilot-comparison','free-discovery']){
     await page.keyboard.press('Tab');
     await page.locator('#'+id+':focus').waitFor();
    }
    const before=traffic.length;
    await Promise.all([page.waitForURL(discovery),page.keyboard.press('Enter')]);
    assert.equal(await page.locator('html').getAttribute('lang'),lang);
    assert.equal(await page.locator('#dq').count(),1);
    assert.deepEqual(traffic.slice(before),[discoveryRequest]);
    await page.goBack();
    assert.equal(page.url(),site+file+'#accuracy-example');
    assert.deepEqual(await page.locator('table tbody tr').evaluateAll(rows=>rows.map(row=>Array.from(row.querySelectorAll('td'),cell=>cell.textContent))),[['100','80','+20'],['120','140','−20']]);
    assert.equal(await page.locator('input,form,select,button,iframe,script').count(),0);
    console.log(lang+' '+width+'px: native Discovery GET-only keyboard roundtrip, original fictional table and no controls preserved');
    await page.close();
    console.log(lang+' '+width+'px: native '+fragmentFocus+' -> Tab '+firstTabFocus+' -> Tab pilot-comparison -> Tab Discovery -> Tab/Space, locale and directory paths, 12 legacy hrefs, no interaction requests');
   }
  }
 }finally{await browser.close();server.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
