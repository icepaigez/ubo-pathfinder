(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const r of document.querySelectorAll('link[rel="modulepreload"]'))o(r);new MutationObserver(r=>{for(const i of r)if(i.type==="childList")for(const a of i.addedNodes)a.tagName==="LINK"&&a.rel==="modulepreload"&&o(a)}).observe(document,{childList:!0,subtree:!0});function n(r){const i={};return r.integrity&&(i.integrity=r.integrity),r.referrerPolicy&&(i.referrerPolicy=r.referrerPolicy),r.crossOrigin==="use-credentials"?i.credentials="include":r.crossOrigin==="anonymous"?i.credentials="omit":i.credentials="same-origin",i}function o(r){if(r.ep)return;r.ep=!0;const i=n(r);fetch(r.href,i)}})();function F(e){return e/100}function ae(e,t){const n=new Set([t]);for(const o of e)o.ownerType==="company"&&n.add(o.ownerId),(o.ownerType==="company"||o.ownedId===t)&&n.add(o.ownedId);return[...n]}function ce(e,t){return t==="equity"?e.equityPct:e.votingPct}function J(e,t=0){return Array.from({length:e},()=>Array.from({length:e},()=>t))}function se(e,t){return e.map(n=>n.reduce((o,r,i)=>o+r*(t[i]??0),0))}function le(e){var o,r,i,a;const t=e.length,n=e.map((l,s)=>{const f=Array.from({length:t},(y,d)=>d===s?1:0);return[...l,...f]});for(let l=0;l<t;l+=1){let s=l;for(let d=l+1;d<t;d+=1)Math.abs(((o=n[d])==null?void 0:o[l])??0)>Math.abs(((r=n[s])==null?void 0:r[l])??0)&&(s=d);const f=((i=n[s])==null?void 0:i[l])??0;if(Math.abs(f)<1e-10)return null;s!==l&&([n[l],n[s]]=[n[s],n[l]]);const y=n[l].map(d=>d/f);n[l]=y;for(let d=0;d<t;d+=1){if(d===l)continue;const u=((a=n[d])==null?void 0:a[l])??0;Math.abs(u)<1e-12||(n[d]=n[d].map((c,m)=>c-u*(y[m]??0)))}}return n.map(l=>l.slice(t))}function ue(e,t){const n=new Set,o=new Set,r=new Set;function i(a){var l;o.add(a),r.add(a);for(let s=0;s<e.length;s+=1)if(!((((l=t[a])==null?void 0:l[s])??0)<=0)){if(r.has(s)){n.add(e[a]??""),n.add(e[s]??"");continue}o.has(s)||i(s)}r.delete(a)}for(let a=0;a<e.length;a+=1)o.has(a)||i(a);return n}function D(e,t,n){var u;const o=ae(e,t),r=new Map(o.map((c,m)=>[c,m])),i=o.length,a=Array.from({length:i},()=>0),l=J(i);for(const c of e){const m=ce(c,n);if(m<=0)continue;if(c.ownedId===t&&c.ownerType==="company"){const P=r.get(c.ownerId);P!==void 0&&(a[P]=(a[P]??0)+F(m))}if(c.ownerType!=="company")continue;const v=r.get(c.ownerId),I=r.get(c.ownedId);v===void 0||I===void 0||c.ownedId!==t&&(l[v][I]=(l[v][I]??0)+F(m))}const s=J(i);for(let c=0;c<i;c+=1)for(let m=0;m<i;m+=1)s[c][m]=(c===m?1:0)-(((u=l[c])==null?void 0:u[m])??0);const f=le(s);if(!f)return{stakes:new Map,circularCompanies:new Set,warnings:["Circular ownership could not be resolved because the company network is singular."]};const y=se(f,a),d=new Map;return o.forEach((c,m)=>{d.set(c,(y[m]??0)*100)}),{stakes:d,circularCompanies:ue(o,l),warnings:[]}}function V(e){return e/100}function K(e){return e*100}function z(e,t,n){return t&&n&&e>50?{multiplier:1,controlApplied:!0}:{multiplier:V(e),controlApplied:!1}}function U(e,t){return e.filter(n=>n.ownedId===t)}function de(e,t,n,o){const r=new Map;function i(l,s,f,y,d){const u=r.get(l)??[];u.push({path:s,equityContribution:f,votingContribution:y,ruleNotes:d}),r.set(l,u)}function a(l,s,f,y,d,u){for(const c of U(e,l)){const m=[c.ownerName,...y],v=[],I=!u;if(c.ownerType==="person"){const L=z(c.equityPct,o.controlRuleEnabled,I),w=z(c.votingPct,o.controlRuleEnabled,I);(L.controlApplied||w.controlApplied)&&v.push("50% control rule applied"),i(c.ownerId,m,K(s*L.multiplier),K(f*w.multiplier),v);continue}if(d.has(c.ownerId))continue;const P=new Set(d);P.add(c.ownerId),a(c.ownerId,s*V(c.equityPct),f*V(c.votingPct),m,P,!1)}}return a(t,1,1,[n],new Set,!0),r}function G(e,t,n,o,r){const i=new Map;for(const[a,l]of n)if(!(a===t||l<=0))for(const s of U(e,a)){if(s.ownerType!=="person")continue;const f=o==="equity"?s.equityPct:s.votingPct,y=z(f,r.controlRuleEnabled,!0),d=[];y.controlApplied&&d.push("50% control rule applied");const u=l*y.multiplier,c=i.get(s.ownerId)??[];c.push({amount:u,notes:d,companyName:s.ownedName}),i.set(s.ownerId,c)}return i}function pe(e,t,n){var I,P,L;const o=[],r=new Map,i=((I=e.find(w=>w.ownedId===t))==null?void 0:I.ownedName)??t,a=D(e,t,"equity"),l=D(e,t,"voting");o.push(...a.warnings,...l.warnings);const s=new Set([...a.circularCompanies,...l.circularCompanies]);s.size>0&&o.push(`Circular ownership resolved through ${s.size} company node(s) in the network.`);function f(w,g){const q=r.get(w);if(q)return q;const S={ownerId:w,ownerName:g,totalEquity:0,totalVoting:0,paths:[]};return r.set(w,S),S}for(const w of U(e,t)){if(w.ownerType!=="person")continue;const g=f(w.ownerId,w.ownerName);g.totalEquity+=w.equityPct,g.totalVoting+=w.votingPct,g.paths.push({path:[w.ownerName,i],equityContribution:w.equityPct,votingContribution:w.votingPct,ruleNotes:[]})}const y=G(e,t,a.stakes,"equity",n),d=G(e,t,l.stakes,"voting",n),u=new Set([...y.keys(),...d.keys()]);for(const w of u){const g=((P=e.find(h=>h.ownerId===w&&h.ownerType==="person"))==null?void 0:P.ownerName)??w,q=f(w,g),S=y.get(w)??[],T=d.get(w)??[],A=S.reduce((h,k)=>h+k.amount,0),M=T.reduce((h,k)=>h+k.amount,0);q.totalEquity+=A,q.totalVoting+=M;const _=new Set([...S.map(h=>h.companyName),...T.map(h=>h.companyName)]);for(const h of _){const k=S.filter(b=>b.companyName===h).reduce((b,O)=>b+O.amount,0),re=T.filter(b=>b.companyName===h).reduce((b,O)=>b+O.amount,0),B=[...new Set([...S,...T].filter(b=>b.companyName===h).flatMap(b=>b.notes))],ie=((L=e.find(b=>b.ownedName===h))==null?void 0:L.ownedId)??h;s.has(ie)&&B.push("includes circular network resolution"),q.paths.push({path:[g,h,i],equityContribution:k,votingContribution:re,ruleNotes:B})}}const c=de(e,t,i,n);for(const[w,g]of c){const q=r.get(w);if(!q)continue;const S=g.reduce((_,h)=>_+h.equityContribution,0),T=g.reduce((_,h)=>_+h.votingContribution,0),A=q.totalEquity-S,M=q.totalVoting-T;(Math.abs(A)>.01||Math.abs(M)>.01)&&q.paths.push({path:[q.ownerName,"circular network",i],equityContribution:A,votingContribution:M,ruleNotes:["circular network uplift beyond acyclic paths"]})}const m=[...r.values()].sort((w,g)=>g.totalEquity-w.totalEquity);return{ubos:m.filter(w=>w.totalEquity>=n.threshold||w.totalVoting>=n.threshold),allPersons:m,warnings:o}}function me(e){const t=e.trim().split(/\r?\n/).filter(o=>o.trim().length>0);if(t.length===0)return[];const n=Q(t[0]??"").map(we);return t.slice(1).map(o=>{const r=Q(o),i={};return n.forEach((a,l)=>{var s;i[a]=((s=r[l])==null?void 0:s.trim())??""}),i})}function we(e){return e.trim().toLowerCase().replace(/\s+/g,"_")}function Q(e){const t=[];let n="",o=!1;for(let r=0;r<e.length;r+=1){const i=e[r];if(i==='"'){o&&e[r+1]==='"'?(n+='"',r+=1):o=!o;continue}if(i===","&&!o){t.push(n),n="";continue}n+=i}return t.push(n),t}function fe(e,t){const n=i=>i.includes(",")||i.includes('"')||i.includes(`
`)?`"${i.replace(/"/g,'""')}"`:i,o=t.join(","),r=e.map(i=>t.map(a=>n(i[a]??"")).join(","));return[o,...r].join(`
`)}const te="ubo-pathfinder-state";function he(){try{const e=localStorage.getItem(te);return e?JSON.parse(e):null}catch{return null}}function ye(e){localStorage.setItem(te,JSON.stringify(e))}function x(){return{ownerId:"",ownerName:"",ownerType:"person",ownedId:"",ownedName:"",equityPct:0,votingPct:0}}function ge(e){return e.map(t=>{const n=Number(t.equity_pct??t.equity??"0"),o=t.voting_pct??t.voting??"",r=o===""?n:Number(o);return{ownerId:t.owner_id??j(t.owner_name??"owner"),ownerName:t.owner_name??"",ownerType:qe(t.owner_type??"person"),ownedId:t.owned_id??j(t.owned_name??"owned"),ownedName:t.owned_name??"",equityPct:n,votingPct:r}})}function be(e){return e.map(t=>({owner_id:t.ownerId,owner_name:t.ownerName,owner_type:t.ownerType,owned_id:t.ownedId,owned_name:t.ownedName,equity_pct:String(t.equityPct),voting_pct:String(t.votingPct)}))}function ve(e){const t=new Map;for(const n of e)n.ownerType==="company"&&n.ownerId&&t.set(n.ownerId,n.ownerName||n.ownerId),n.ownedId&&t.set(n.ownedId,n.ownedName||n.ownedId);return[...t.entries()].map(([n,o])=>({id:n,name:o})).sort((n,o)=>n.name.localeCompare(o.name))}function qe(e){return e.trim().toLowerCase()==="company"?"company":"person"}function j(e){return e.trim().toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")}function ne(e){return{...e,ownerId:e.ownerId||j(e.ownerName),ownedId:e.ownedId||j(e.ownedName),votingPct:e.votingPct||e.equityPct}}function Ne(e,t){const n=[];return t||n.push("Pick a target company."),e.length===0&&n.push("Add at least one ownership row."),e.forEach((o,r)=>{const i=r+1;o.ownerName.trim()||n.push(`Row ${i}: owner name is required.`),o.ownedName.trim()||n.push(`Row ${i}: owned entity name is required.`),(o.equityPct<0||o.equityPct>100)&&n.push(`Row ${i}: equity % must be between 0 and 100.`),(o.votingPct<0||o.votingPct>100)&&n.push(`Row ${i}: voting % must be between 0 and 100.`),o.ownerId&&o.ownedId&&o.ownerId===o.ownedId&&n.push(`Row ${i}: owner and owned entity cannot be the same.`)}),n}const Ie=["owner_id","owner_name","owner_type","owned_id","owned_name","equity_pct","voting_pct"];let p=he()??{edges:[x()],targetId:"",threshold:25,controlRuleEnabled:!0};const oe=document.querySelector("#app");if(!oe)throw new Error("Missing #app root");const Pe=oe;C();function C(){var t;const e=ve(p.edges);!p.targetId&&e.length>0&&(p.targetId=((t=e[0])==null?void 0:t.id)??""),Pe.innerHTML=`
    <header class="header">
      <div>
        <h1>UBO Pathfinder</h1>
        <p class="subtitle">Find ultimate beneficial owners from corporate ownership chains. All processing runs in your browser.</p>
      </div>
    </header>

    <section class="panel controls">
      <label>
        Target company
        <select id="target-select">
          ${e.map(n=>`<option value="${H(n.id)}" ${n.id===p.targetId?"selected":""}>${E(n.name)}</option>`).join("")}
        </select>
      </label>
      <label>
        UBO threshold (%)
        <input id="threshold-input" type="number" min="0" max="100" step="0.1" value="${p.threshold}" />
      </label>
      <label class="checkbox">
        <input id="control-rule-input" type="checkbox" ${p.controlRuleEnabled?"checked":""} />
        Apply 50% control rule on intermediate companies
      </label>
      <div class="button-row">
        <button id="calculate-btn" class="primary">Calculate UBOs</button>
        <button id="add-row-btn">Add row</button>
        <button id="load-sample-btn">Load sample</button>
        <button id="clear-btn" class="danger">Clear all</button>
      </div>
    </section>

    <section class="tabs">
      <button class="tab active" data-tab="manual">Manual input</button>
      <button class="tab" data-tab="csv">CSV upload</button>
      <button class="tab" data-tab="json">JSON</button>
    </section>

    <section id="tab-manual" class="panel tab-panel active">
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Owner</th>
              <th>Type</th>
              <th>Owns</th>
              <th>Equity %</th>
              <th>Voting %</th>
              <th></th>
            </tr>
          </thead>
          <tbody id="edges-body">
            ${p.edges.map((n,o)=>Ee(n,o)).join("")}
          </tbody>
        </table>
      </div>
    </section>

    <section id="tab-csv" class="panel tab-panel">
      <p>Paste or upload a CSV with columns: owner_id, owner_name, owner_type, owned_id, owned_name, equity_pct, voting_pct</p>
      <textarea id="csv-input" rows="8" placeholder="owner_id,owner_name,owner_type,owned_id,owned_name,equity_pct,voting_pct"></textarea>
      <div class="button-row">
        <input id="csv-file-input" type="file" accept=".csv,text/csv" />
        <button id="import-csv-btn">Import CSV</button>
        <button id="export-csv-btn">Export CSV</button>
      </div>
    </section>

    <section id="tab-json" class="panel tab-panel">
      <p>Save or load your full project state as JSON.</p>
      <div class="button-row">
        <button id="export-json-btn">Download JSON</button>
        <input id="json-file-input" type="file" accept="application/json,.json" />
      </div>
    </section>

    <section id="results" class="panel results hidden"></section>
  `,Se()}function Se(){var e,t,n,o,r,i,a,l,s,f,y,d;document.querySelectorAll(".tab").forEach(u=>{u.addEventListener("click",()=>{var m;const c=u.dataset.tab;document.querySelectorAll(".tab").forEach(v=>v.classList.remove("active")),document.querySelectorAll(".tab-panel").forEach(v=>v.classList.remove("active")),u.classList.add("active"),(m=document.querySelector(`#tab-${c}`))==null||m.classList.add("active")})}),(e=document.querySelector("#target-select"))==null||e.addEventListener("change",u=>{p.targetId=u.target.value,N()}),(t=document.querySelector("#threshold-input"))==null||t.addEventListener("input",u=>{p.threshold=Number(u.target.value),N()}),(n=document.querySelector("#control-rule-input"))==null||n.addEventListener("change",u=>{p.controlRuleEnabled=u.target.checked,N()}),(o=document.querySelector("#add-row-btn"))==null||o.addEventListener("click",()=>{p.edges.push(x()),N(),C()}),(r=document.querySelector("#load-sample-btn"))==null||r.addEventListener("click",()=>{p.edges=[{ownerId:"alice",ownerName:"Alice",ownerType:"person",ownedId:"target",ownedName:"Target Corp",equityPct:15,votingPct:15},{ownerId:"alice",ownerName:"Alice",ownerType:"person",ownedId:"holdco",ownedName:"Holding Co",equityPct:50,votingPct:50},{ownerId:"holdco",ownerName:"Holding Co",ownerType:"company",ownedId:"target",ownedName:"Target Corp",equityPct:30,votingPct:30},{ownerId:"bob",ownerName:"Bob",ownerType:"person",ownedId:"holdco",ownedName:"Holding Co",equityPct:51,votingPct:51},{ownerId:"charlie",ownerName:"Charlie",ownerType:"person",ownedId:"target",ownedName:"Target Corp",equityPct:10,votingPct:60}],p.targetId="target",N(),C(),X()}),(i=document.querySelector("#clear-btn"))==null||i.addEventListener("click",()=>{p={edges:[x()],targetId:"",threshold:25,controlRuleEnabled:!0},N(),C()}),(a=document.querySelector("#calculate-btn"))==null||a.addEventListener("click",X),(l=document.querySelector("#import-csv-btn"))==null||l.addEventListener("click",()=>{var c;const u=((c=document.querySelector("#csv-input"))==null?void 0:c.value)??"";W(u)}),(s=document.querySelector("#csv-file-input"))==null||s.addEventListener("change",async u=>{var m;const c=(m=u.target.files)==null?void 0:m[0];c&&W(await c.text())}),(f=document.querySelector("#export-csv-btn"))==null||f.addEventListener("click",()=>{const u=fe(be(p.edges.map(ne)),Ie);ee("ownership.csv",u,"text/csv")}),(y=document.querySelector("#export-json-btn"))==null||y.addEventListener("click",()=>{ee("ubo-project.json",JSON.stringify(p,null,2),"application/json")}),(d=document.querySelector("#json-file-input"))==null||d.addEventListener("change",async u=>{var m;const c=(m=u.target.files)==null?void 0:m[0];if(c)try{p=JSON.parse(await c.text()),N(),C()}catch{R(["Invalid JSON file."],null)}}),document.querySelectorAll("[data-edge-field]").forEach(u=>{u.addEventListener("input",Y),u.addEventListener("change",Y)}),document.querySelectorAll("[data-remove-row]").forEach(u=>{u.addEventListener("click",()=>{const c=Number(u.dataset.removeRow);p.edges.splice(c,1),p.edges.length===0&&p.edges.push(x()),N(),C()})})}function Y(e){const t=e.target,n=Number(t.dataset.edgeIndex),o=t.dataset.edgeField,r=p.edges[n];!r||!o||(o==="ownerType"?r.ownerType=t.value:o==="equityPct"||o==="votingPct"?r[o]=Number(t.value):r[o]=t.value,(o==="ownerName"||o==="ownedName")&&(o==="ownerName"&&(r.ownerId=r.ownerId||Z(r.ownerName)),o==="ownedName"&&(r.ownedId=r.ownedId||Z(r.ownedName))),N())}function W(e){try{const t=me(e);p.edges=ge(t),p.edges.length===0&&(p.edges=[x()]),N(),C(),R(["CSV imported. Review rows, pick target company, then calculate."],null)}catch{R(["Could not parse CSV. Check column headers and formatting."],null)}}function X(){const e=p.edges.map(ne),t=Ne(e,p.targetId);if(t.length>0){R(t,null);return}const n=pe(e,p.targetId,{threshold:p.threshold,controlRuleEnabled:p.controlRuleEnabled});R(n.warnings,n)}function R(e,t){const n=document.querySelector("#results");if(!n)return;if(n.classList.remove("hidden"),!t){n.innerHTML=`
      <h2>Messages</h2>
      <ul>${e.map(a=>`<li>${E(a)}</li>`).join("")}</ul>
    `;return}const o=t.ubos.map(a=>`
        <tr>
          <td>${E(a.ownerName)}</td>
          <td>${$(a.totalEquity)}</td>
          <td>${$(a.totalVoting)}</td>
          <td>${a.paths.length}</td>
        </tr>
      `).join(""),r=t.ubos.map(a=>{const l=a.paths.map(s=>`
            <li>
              <strong>${E(s.path.join(" → "))}</strong>
              — equity ${$(s.equityContribution)}, voting ${$(s.votingContribution)}
              ${s.ruleNotes.length?`<em>(${E(s.ruleNotes.join(", "))})</em>`:""}
            </li>
          `).join("");return`
        <details>
          <summary>${E(a.ownerName)} (${$(a.totalEquity)} equity / ${$(a.totalVoting)} voting)</summary>
          <ul>${l}</ul>
        </details>
      `}).join(""),i=t.allPersons.length>t.ubos.length?`
        <h3>Below threshold</h3>
        <ul>
          ${t.allPersons.filter(a=>!t.ubos.includes(a)).map(a=>`<li>${E(a.ownerName)} — ${$(a.totalEquity)}% equity, ${$(a.totalVoting)}% voting</li>`).join("")}
        </ul>
      `:"";n.innerHTML=`
    <h2>Results</h2>
    ${e.length?`<ul class="warnings">${e.map(a=>`<li>${E(a)}</li>`).join("")}</ul>`:""}
    ${t.ubos.length?`
          <p class="success">${t.ubos.length} ultimate beneficial owner(s) found at ≥ ${p.threshold}% threshold.</p>
          <div class="table-wrap">
            <table>
              <thead>
                <tr><th>Person</th><th>Total equity %</th><th>Total voting %</th><th>Paths</th></tr>
              </thead>
              <tbody>${o}</tbody>
            </table>
          </div>
          <h3>Path breakdown</h3>
          ${r}
        `:'<p class="warning">No ultimate beneficial owners met the threshold.</p>'}
    ${i}
  `}function Ee(e,t){return`
    <tr>
      <td><input data-edge-index="${t}" data-edge-field="ownerName" value="${H(e.ownerName)}" placeholder="Alice" /></td>
      <td>
        <select data-edge-index="${t}" data-edge-field="ownerType">
          <option value="person" ${e.ownerType==="person"?"selected":""}>Person</option>
          <option value="company" ${e.ownerType==="company"?"selected":""}>Company</option>
        </select>
      </td>
      <td><input data-edge-index="${t}" data-edge-field="ownedName" value="${H(e.ownedName)}" placeholder="Target Corp" /></td>
      <td><input data-edge-index="${t}" data-edge-field="equityPct" type="number" min="0" max="100" step="0.1" value="${e.equityPct}" /></td>
      <td><input data-edge-index="${t}" data-edge-field="votingPct" type="number" min="0" max="100" step="0.1" value="${e.votingPct}" placeholder="same as equity" /></td>
      <td><button data-remove-row="${t}" class="danger" type="button">Remove</button></td>
    </tr>
  `}function N(){ye(p)}function $(e){return`${e.toFixed(2)}%`}function E(e){return e.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function H(e){return E(e).replace(/'/g,"&#39;")}function Z(e){return e.trim().toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")}function ee(e,t,n){const o=new Blob([t],{type:n}),r=URL.createObjectURL(o),i=document.createElement("a");i.href=r,i.download=e,i.click(),URL.revokeObjectURL(r)}
