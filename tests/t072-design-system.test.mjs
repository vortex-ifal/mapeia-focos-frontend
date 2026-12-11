import assert from "node:assert/strict";
import {readFileSync,readdirSync} from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {test} from "node:test";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const css=readFileSync(path.join(root,"src/app/globals.css"),"utf8");
const layout=readFileSync(path.join(root,"src/app/layout.tsx"),"utf8");
const allTsx=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>
 e.isDirectory()?allTsx(path.join(dir,e.name)):
 e.name.endsWith(".tsx")?[path.join(dir,e.name)]:[]);
const files=allTsx(path.join(root,"src"));
const linear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
const luminosity=h=>[.2126,.7152,.0722].reduce((acc,w,i)=>
 acc+w*linear(parseInt(h.slice(i*2+1,i*2+3),16)/255),0);
const contrast=(a,b)=>{
 const [hi,lo]=[luminosity(a),luminosity(b)].sort((x,y)=>y-x);
 return (hi+.05)/(lo+.05);
};
test("T072 — Atkinson Hyperlegible Next aplicada via next/font",()=>{
 assert.match(layout,/Atkinson_Hyperlegible_Next/);
 assert.match(layout,/variable:\s*"--font-atkinson"/);
 assert.match(layout,/atkinson\.variable/);
 assert.match(css,/--font-sans:\s*var\(--font-atkinson\)/);
});
test("T072 — escala oficial inclui tamanho e line-height",()=>{
 for(const [name,size,line] of [["display",40,48],["h1",32,38],["h2",26,32],
  ["h3",20,26],["body",16,24],["body-sm",14,20],["label",13,18],["caption",12,16]]){
  assert.ok(css.includes(`--text-mf-${name}: ${size}px;`),name);
  assert.ok(css.includes(`--text-mf-${name}--line-height: ${line}px;`),name);
 }
 assert.match(css,/--text-mf-h4: 16px/);
 assert.match(css,/\.mf-protocol/);
});
test("T072 — tokens e primitivas compartilhadas registrados",()=>{
 for(const key of ["canvas","surface","subtle","border","ink","primary",
  "primary-hover","info","warning","warning-text","danger","success"])
  assert.ok(css.includes("--color-mf-"+key+":"),key);
 for(const key of ["mf-button","mf-field","mf-card","mf-badge",
  "mf-banner","mf-empty-state","mf-skeleton"])
  assert.ok(css.includes("."+key),key);
});
test("T072 — contraste de texto igual ou superior a 4,5:1",()=>{
 for(const [a,b] of [["#FFFFFF","#C94F32"],["#171717","#FBF8F2"],
  ["#716B67","#FBF8F2"],["#81540D","#FAEBC8"],
  ["#584A57","#EEE8ED"],["#9D352D","#F8E3E0"]])
  assert.ok(contrast(a,b)>=4.5,`${a}/${b}: ${contrast(a,b).toFixed(2)}`);
});
test("T072 — evitar classes inválidas e cores oficiais duplicadas",()=>{
 const legacy=/#(?:C94F32|B9472E|E9E0D4|171717|FBF8F2|F4EFE6)\]/i;
 for(const file of files){
  const source=readFileSync(file,"utf8");
  assert.ok(!source.includes("--mf-"),"Duplo hífen: "+file);
  assert.ok(!legacy.test(source),"Cor oficial repetida: "+file);
 }
});