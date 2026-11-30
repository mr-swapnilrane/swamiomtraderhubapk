(()=>{
  const cfg=window.SWAMI_CONFIG||{};
  const list=document.getElementById('learningList');
  const empty=document.getElementById('learningEmpty');
  const search=document.getElementById('learningSearch');
  let items=[];
  const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function render(){
    const q=(search.value||'').trim().toLowerCase();
    const filtered=items.filter(x=>[x.title,x.category,x.description].join(' ').toLowerCase().includes(q));
    list.innerHTML=filtered.map(x=>`<article class="learning-card"><span class="eyebrow">${esc(x.category)}</span><h2>${esc(x.title)}</h2><p>${esc(x.description||'Educational PDF resource.')}</p><div class="learning-actions"><a class="btn btn-outline" href="${esc(x.previewUrl)}" target="_blank" rel="noopener">Preview PDF</a><a class="btn btn-purple" href="${esc(x.downloadUrl)}" target="_blank" rel="noopener">Download PDF</a></div></article>`).join('');
    empty.classList.toggle('hidden',filtered.length!==0);
    if(!filtered.length&&q)empty.textContent='No PDFs match your search.';
    else empty.textContent='No learning PDFs have been published yet. Please check back soon.';
  }
  search.addEventListener('input',render);
  if(!cfg.API_URL){list.innerHTML='<p>Learning library is temporarily unavailable.</p>';return;}
  fetch(cfg.API_URL+'?action=listLearning').then(r=>r.json()).then(j=>{if(!j.ok)throw new Error(j.error||'Unable to load PDFs');items=j.items||[];render();}).catch(()=>{list.innerHTML='<p>Unable to load learning materials right now. Please refresh the page.</p>';});
})();
