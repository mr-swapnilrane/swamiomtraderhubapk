const cfg=window.SWAMI_CONFIG||{};let adminKey='',editing=null;
const $=id=>document.getElementById(id);
function message(s){$('adminMessage').textContent=s;$('adminMessage').classList.remove('hidden')}
async function api(action,data={}){if(!cfg.API_URL)throw new Error('Apps Script URL is not configured.');const r=await fetch(cfg.API_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action,adminKey,...data})});const j=await r.json();if(!j.ok)throw new Error(j.error||'Request failed');return j}
$('loginBtn').onclick=async()=>{adminKey=$('adminKey').value.trim();if(!adminKey)return alert('Enter admin key');try{await api('adminLogin');$('loginBox').classList.add('hidden');$('adminApp').classList.remove('hidden');$('logoutBtn').classList.remove('hidden');await loadAdmin();await loadLearningAdmin()}catch(e){alert(e.message)}};
$('logoutBtn').onclick=()=>{adminKey='';$('adminApp').classList.add('hidden');$('loginBox').classList.remove('hidden');$('logoutBtn').classList.add('hidden')};
$('newTradeBtn').onclick=()=>showForm();
$('cancelEdit').onclick=()=>{$('tradeForm').classList.add('hidden');editing=null};
function showForm(t=null){editing=t;$('tradeForm').classList.remove('hidden');$('formTitle').textContent=t?'Edit Trade':'New Trade';$('tradeId').value=t?.id||'';['instrument','direction','tradeDate','entryTime','entry','stopLoss','target1','target2','status','result','summary'].forEach(k=>{$(k).value=t?.[k]??(k==='tradeDate'?new Date().toISOString().slice(0,10):k==='status'?'Running':k==='instrument'?'NIFTY':k==='direction'?'BUY':'')});$('beforeFiles').value='';$('currentFiles').value='';$('afterFiles').value='';window.scrollTo({top:$('tradeForm').offsetTop-100,behavior:'smooth'})}
async function loadAdmin(){const j=await api('listAll');const arr=j.trades||[];$('adminList').innerHTML=arr.map(t=>`<div class="admin-row"><div><b>${t.instrument} · ${t.direction}</b><br><small>${t.date} · ${t.status} · ${t.published?'Published':'Draft'}</small></div><div><button class="view-btn" data-edit="${t.id}">Edit</button><button class="view-btn" data-delete="${t.id}">Delete</button></div></div>`).join('')||'<p>No trades yet.</p>';$('adminList').querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>showForm(arr.find(t=>t.id===b.dataset.edit)));$('adminList').querySelectorAll('[data-delete]').forEach(b=>b.onclick=async()=>{if(confirm('Delete this trade and its record?')){try{await api('deleteTrade',{id:b.dataset.delete});await loadAdmin();await loadLearningAdmin()}catch(e){alert(e.message)}}})}
async function filesToData(input){const list=[];for(const f of input.files){if(!f.type.startsWith('image/'))continue;if(f.size>8*1024*1024)throw new Error(`${f.name} is larger than 8 MB. Please resize it.`);list.push({name:f.name,mimeType:f.type,base64:await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.onerror=reject;r.readAsDataURL(f)})})}return list}
async function save(published){const data={id:$('tradeId').value||'',instrument:$('instrument').value,direction:$('direction').value,date:$('tradeDate').value,entryTime:$('entryTime').value,entry:$('entry').value,stopLoss:$('stopLoss').value,target1:$('target1').value,target2:$('target2').value,status:$('status').value,result:$('result').value,summary:$('summary').value,published,images:{before:await filesToData($('beforeFiles')),current:await filesToData($('currentFiles')),after:await filesToData($('afterFiles'))}};const j=await api('saveTrade',{trade:data});message(published?'Trade published successfully.':'Draft saved successfully.');$('tradeForm').classList.add('hidden');await loadAdmin()}
$('tradeForm').onsubmit=async e=>{e.preventDefault();try{$('publishBtn').disabled=true;await save(true)}catch(err){alert(err.message)}finally{$('publishBtn').disabled=false}};
$('saveDraft').onclick=async()=>{try{await save(false)}catch(err){alert(err.message)}};

// Learning PDF management
async function loadLearningAdmin(){
  const j=await api('listLearning');const arr=j.items||[];const host=$('learningAdminList');
  host.innerHTML=arr.map(x=>`<div class="admin-row"><div><b>${escapeHtml(x.title)}</b><br><small>${escapeHtml(x.category)} · ${x.published?'Published':'Draft'}</small></div><div><a class="view-btn" href="${escapeHtml(x.previewUrl)}" target="_blank" rel="noopener">Preview</a><button class="view-btn" data-learning-delete="${escapeHtml(x.id)}">Delete</button></div></div>`).join('')||'<p>No learning PDFs uploaded yet.</p>';
  host.querySelectorAll('[data-learning-delete]').forEach(b=>b.onclick=async()=>{if(confirm('Delete this learning PDF?')){try{await api('deleteLearning',{id:b.dataset.learningDelete});await loadLearningAdmin()}catch(e){alert(e.message)}}});
}
function escapeHtml(value){return String(value||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
async function pdfToData(file){
  if(!file)throw new Error('Please choose a PDF file.');
  if(file.type!=='application/pdf'&&!file.name.toLowerCase().endsWith('.pdf'))throw new Error('Only PDF files are allowed.');
  if(file.size>8*1024*1024)throw new Error('PDF is larger than 8 MB. Please compress it.');
  return {name:file.name,mimeType:'application/pdf',base64:await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.onerror=reject;r.readAsDataURL(file);})};
}
$('learningForm').onsubmit=async e=>{
  e.preventDefault();const btn=$('uploadLearningBtn');
  try{btn.disabled=true;btn.textContent='Uploading PDF...';
    const file=await pdfToData($('learningPdf').files[0]);
    await api('saveLearning',{item:{title:$('learningTitle').value.trim(),category:$('learningCategory').value,description:$('learningDescription').value.trim(),file}});
    $('learningForm').reset();message('Learning PDF uploaded and published successfully.');await loadLearningAdmin();
  }catch(err){alert(err.message)}finally{btn.disabled=false;btn.textContent='Upload & Publish PDF';}
};
