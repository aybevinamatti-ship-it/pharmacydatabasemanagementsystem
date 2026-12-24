const $ = s => document.querySelector(s);
let modules=[], currentModule=null, currentRows=[], currentDefinition=null, editing=null, queries=[], selectedQuery=null;

async function api(url, options={}) {
  const res=await fetch(url,{headers:{"Content-Type":"application/json"},...options});
  const data=await res.json().catch(()=>({message:"Invalid server response"}));
  if(!res.ok) throw new Error(data.message||"Request failed");
  return data;
}
function showNotice(message,type="success"){const n=$("#notice");n.textContent=message;n.className=`notice ${type}`;setTimeout(()=>n.classList.add("hidden"),5000)}
function titleCase(s){return s.replaceAll("_"," ").replace(/\b\w/g,c=>c.toUpperCase())}
async function init(){
  try{
    const health=await api("/api/health");
    $(".db-pill").innerHTML=`<i></i> Connected: ${health.db}`;
    modules=await api("/api/modules");
    $("#moduleNav").innerHTML=modules.map(m=>`<button class="nav" data-module="${m.key}">▧ <span>${m.label}</span></button>`).join("");
    document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.page)));
    document.querySelectorAll("[data-module]").forEach(b=>b.addEventListener("click",()=>openModule(b.dataset.module)));
    document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>openModule(b.dataset.go)));
    $("#refreshDashboard").onclick=loadDashboard;
    $("#addRecord").onclick=()=>openForm();
    $("#searchBox").oninput=renderRows;
    $("#closeModal").onclick=closeForm;$("#cancelModal").onclick=closeForm;
    $("#recordForm").onsubmit=saveForm;
    await loadDashboard();
  }catch(e){showNotice("Cannot connect to MySQL: "+e.message+". Check .env and run the SQL setup script.","error");}
}
function navigate(page){
  $("#dashboardPage").classList.toggle("hidden",page!=="dashboard");
  $("#dataPage").classList.toggle("hidden",page!=="data");
  $("#sqlPage").classList.toggle("hidden",page!=="sql");
  document.querySelectorAll(".nav").forEach(b=>b.classList.toggle("active",b.dataset.page===page || (page==="data"&&b.dataset.module===currentModule)));
  $("#pageTitle").textContent=page==="dashboard"?"Dashboard":page==="sql"?"SQL Lab":(modules.find(m=>m.key===currentModule)?.label||"Records");
  if(page==="sql")loadQueries();
}
async function loadDashboard(){
  try{
    const d=await api("/api/dashboard");
    const labels={pharmaceutical_company:"Companies",drug:"Drugs",pharmacy:"Pharmacies",doctor:"Doctors",patient:"Patients",sells:"Drug price entries",contract:"Contracts",prescription:"Prescriptions"};
    $("#stats").innerHTML=Object.entries(labels).map(([k,v],i)=>`<div class="stat"><div class="stat-top"><span>${v}</span><span class="stat-icon">${["▣","✚","⌂","⚕","♙","₹","▤","▧"][i]}</span></div><strong>${d.counts[k]??0}</strong></div>`).join("");
    $("#recentRows").innerHTML=d.recent.length?d.recent.map(r=>`<tr><td>${r.Prescription_ID}</td><td>${esc(r.Doctor_Name)}</td><td>${esc(r.Patient_Name)}</td><td>${esc(r.Trade_Name)}</td><td>${r.Quantity}</td><td>${fmtDate(r.Prescription_Date)}</td></tr>`).join(""):`<tr><td colspan="6" class="empty">No prescriptions yet.</td></tr>`;
  }catch(e){showNotice(e.message,"error")}
}
async function openModule(key){
  currentModule=key;navigate("data");$("#pageTitle").textContent=modules.find(m=>m.key===key)?.label||"Records";
  $("#moduleHeading").textContent=$("#pageTitle").textContent;$("#moduleDescription").textContent="Add, view, edit and delete database records.";
  $("#searchBox").value="";
  try{const d=await api(`/api/data/${key}`);currentRows=d.rows;currentDefinition=d.definition;renderRows();}
  catch(e){showNotice(e.message,"error")}
}
function renderRows(){
  const q=($("#searchBox").value||"").toLowerCase();
  const cols=currentDefinition?.columns||[];
  $("#dataHead").innerHTML=`<tr>${cols.map(c=>`<th>${titleCase(c)}</th>`).join("")}<th>Actions</th></tr>`;
  const rows=currentRows.filter(r=>JSON.stringify(r).toLowerCase().includes(q));
  $("#recordCount").textContent=`${rows.length} record(s)`;
  $("#dataRows").innerHTML=rows.length?rows.map((r,i)=>`<tr>${cols.map(c=>`<td>${esc(r[c]??"")}</td>`).join("")}<td><div class="actions"><button class="small-btn" data-edit="${i}">Edit</button><button class="small-btn delete" data-delete="${i}">Delete</button></div></td></tr>`).join(""):`<tr><td colspan="${cols.length+1}" class="empty">No records found.</td></tr>`;
  $("#dataRows").querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>openForm(rows[Number(b.dataset.edit)]));
  $("#dataRows").querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>deleteRow(rows[Number(b.dataset.delete)]));
}
function openForm(row=null){
  editing=row?{...row}:null;
  $("#modalTitle").textContent=row?"Edit record":"Add record";
  $("#formFields").innerHTML=currentDefinition.fields.map(([name,label,type])=>{
    const isPK=currentDefinition.pk.includes(name);
    const value=row?.[name]??"";
    return `<div class="field"><label>${label}${isPK?" (key)":""}</label><input name="${name}" type="${type}" value="${esc(value)}" ${row&&isPK?"readonly":""} ${!row&&isPK?"required":""}></div>`;
  }).join("");
  $("#recordModal").classList.remove("hidden");
}
function closeForm(){$("#recordModal").classList.add("hidden");editing=null}
async function saveForm(e){
  e.preventDefault();
  const values=Object.fromEntries(new FormData(e.target).entries());
  try{
    if(editing){
      const key=Object.fromEntries(currentDefinition.pk.map(k=>[k,editing[k]]));
      await api(`/api/data/${currentModule}`,{method:"PUT",body:JSON.stringify({key,values})});
      showNotice("Record updated successfully.");
    }else{
      await api(`/api/data/${currentModule}`,{method:"POST",body:JSON.stringify(values)});
      showNotice("Record added successfully.");
    }
    closeForm();await openModule(currentModule);await loadDashboard();
  }catch(err){showNotice(err.message,"error")}
}
async function deleteRow(row){
  if(!confirm("Delete this record? Related records may prevent deletion because of foreign-key constraints."))return;
  const key=Object.fromEntries(currentDefinition.pk.map(k=>[k,row[k]]));
  try{await api(`/api/data/${currentModule}`,{method:"DELETE",body:JSON.stringify(key)});showNotice("Record deleted.");await openModule(currentModule);await loadDashboard();}
  catch(e){showNotice(e.message,"error")}
}
async function loadQueries(){
  if(queries.length)return;
  try{
    queries=await api("/api/queries");
    let html="",last="";
    for(const q of queries){if(q.category!==last){html+=`<div class="query-category">${esc(q.category)}</div>`;last=q.category}
      html+=`<button class="query-item" data-query="${q.id}"><b>${esc(q.title)}</b><span>${esc(q.category)}</span></button>`}
    $("#queryList").innerHTML=html;
    $("#queryList").querySelectorAll("[data-query]").forEach(b=>b.onclick=()=>selectQuery(b.dataset.query));
  }catch(e){showNotice(e.message,"error")}
}
async function selectQuery(id){
  selectedQuery=id;const q=queries.find(x=>x.id===id);
  const full=await api("/api/query-meta/"+id).catch(()=>null);
  $("#queryTitle").textContent=q.title;$("#queryCode").textContent=full?.sql||"Query is ready to run using the server-side query library.";
  $("#runQuery").disabled=false;$("#queryStatus").textContent=q.category;
  $("#queryList").querySelectorAll(".query-item").forEach(b=>b.classList.toggle("selected",b.dataset.query===id));
  // Load the exact SQL text through the safe catalog detail endpoint.
  try{const meta=await api(`/api/query/${id}`);$("#queryCode").textContent=meta.sql;}catch(_){}
}
$("#runQuery").onclick=async()=>{
  if(!selectedQuery)return;
  $("#runQuery").disabled=true;$("#queryStatus").textContent="Running...";
  try{
    const r=await api(`/api/queries/${selectedQuery}/run`,{method:"POST",body:"{}"});
    $("#queryCode").textContent=r.sql||$("#queryCode").textContent;
    const rows=r.rows||[];
    if(rows.length){
      const cols=Object.keys(rows[0]);
      $("#resultHead").innerHTML=`<tr>${cols.map(c=>`<th>${esc(c)}</th>`).join("")}</tr>`;
      $("#resultRows").innerHTML=rows.map(row=>`<tr>${cols.map(c=>`<td>${esc(row[c]??"")}</td>`).join("")}</tr>`).join("");
    }else{$("#resultHead").innerHTML="";$("#resultRows").innerHTML=`<tr><td class="empty">${esc(r.message||"Statement executed. No rows returned.")}</td></tr>`}
    $("#resultCount").textContent=r.message||`${rows.length} row(s)`;
    $("#queryStatus").textContent="Completed";
  }catch(e){$("#queryStatus").textContent="Failed";showNotice(e.message,"error")}
  finally{$("#runQuery").disabled=false}
};
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function fmtDate(v){if(!v)return"";return new Date(v).toLocaleDateString("en-IN")}
init();
