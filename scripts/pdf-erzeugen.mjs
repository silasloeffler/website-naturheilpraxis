// Erzeugt für jeden Bogen eine leere, druckbare PDF im Ordner "site/fragebogen/pdf/".
// Aufruf aus dem Repo-Root:  node scripts/pdf-erzeugen.mjs
// Nach Änderungen an den Fragen einfach erneut ausführen.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fragebogenDir = path.resolve(__dirname, "../site/fragebogen");

function leer(w){ if(Array.isArray(w))return w.length===0; if(w&&typeof w==="object")return Object.keys(w).length===0; return String(w??"").trim()===""; }
function anzeige(feld, wert){
  if(leer(wert)) return "—";
  if(feld.art==="datum" && /^\d{4}-\d{2}-\d{2}$/.test(wert)){ const [y,m,d]=wert.split("-"); return `${d}.${m}.${y}`; }
  if(Array.isArray(wert)) return wert.join(", ");
  if(typeof wert==="object") return Object.entries(wert).map(([k,v])=>Array.isArray(v)?`${k}: ${v.join(", ")}`:`${k}: ${v}`).join("\n");
  return String(wert);
}
const jsSrc = fs.readFileSync(path.join(fragebogenDir, "bogen.js"), "utf8");
function extract(name){const s=jsSrc.indexOf("function "+name+"(");let i=jsSrc.indexOf("{",s),d=0,e=-1;for(let j=i;j<jsSrc.length;j++){if(jsSrc[j]==="{")d++;else if(jsSrc[j]==="}"){d--;if(d===0){e=j+1;break;}}}return jsSrc.slice(s,e);}
class Blob { constructor(p){ this.parts=p; this.size=p.join("").length; this.type="application/pdf"; } }
const pdfBytes = new Function("anzeige","Blob", extract("pdfBytes") + "; return pdfBytes;")(anzeige, Blob);

function loadConfig(htmlFile){
  const html = fs.readFileSync(path.join(fragebogenDir, htmlFile), "utf8");
  const marker = 'bogen.js"></script>';
  let inline = html.slice(html.indexOf(marker)+marker.length);
  inline = inline.slice(inline.indexOf("<script>")+8);
  inline = inline.slice(0, inline.indexOf("</script>"));
  let CFG, ABS; const Bogen={starten:(c,a)=>{CFG=c;ABS=a;}};
  new Function("Bogen", inline)(Bogen);
  return { CFG, ABS };
}

const dateien = {
  "anamnese.html": "Anamnesebogen.pdf",
  "eltern.html": "Erhebungsbogen-Eltern.pdf",
  "jugendliche.html": "Erhebungsbogen-Jugendliche.pdf",
  "sehtraining.html": "Fragebogen-Augenfunktion.pdf",
  "paedaudiologie.html": "Fragebogen-Hoerwahrnehmung.pdf"
};

const pdfOutDir = path.join(fragebogenDir, "pdf");
fs.mkdirSync(pdfOutDir, { recursive: true });
for (const [html, name] of Object.entries(dateien)) {
  const { CFG, ABS } = loadConfig(html);
  const blob = pdfBytes(CFG, ABS, {}, true);
  fs.writeFileSync(path.join(pdfOutDir, name), blob.parts.join(""), "latin1");
  console.log("erzeugt: site/fragebogen/pdf/" + name, "(" + blob.size + " Bytes)");
}
console.log("Fertig.");
