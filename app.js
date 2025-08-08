// Simple coupon codes prototype - uses localStorage
const STORAGE_KEY = "coupon_site_prototype_v1";
let isAdmin = false;

const els = {
  codes: document.getElementById("codes"),
  addForm: document.getElementById("addForm"),
  store: document.getElementById("store"),
  code: document.getElementById("code"),
  discount: document.getElementById("discount"),
  link: document.getElementById("link"),
  category: document.getElementById("category"),
  notes: document.getElementById("notes"),
  submitAsUser: document.getElementById("submitAsUser"),
  toggleAdmin: document.getElementById("toggleAdmin"),
  search: document.getElementById("search"),
  filterCategory: document.getElementById("filterCategory"),
  filterSort: document.getElementById("filterSort")
};

function load() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    const initial = {
      codes: [
        {id: genId(), store:"نماذج ستور", code:"WELCOME10", discount:10, link:"https://example.com", category:"عام", notes:"تجريبي", approved:true, votes:{good:3,bad:0}, created:Date.now()},
        {id: genId(), store:"الكترونيات", code:"ELECTRO25", discount:25, link:"https://example.com", category:"إلكترونيات", notes:"خصم محدود", approved:true, votes:{good:5,bad:1}, created:Date.now()-1000*60*60*24}
      ]
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
    return initial;
  }
  try {
    return JSON.parse(raw);
  } catch(e){
    console.error("خطأ بقراءة التخزين", e);
    return {codes:[]};
  }
}

function save(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function genId(){ return "c_"+Math.random().toString(36).slice(2,9); }

function render() {
  const data = load();
  const q = els.search.value.trim().toLowerCase();
  const categoryFilter = els.filterCategory.value;
  let list = data.codes.slice();

  if (q) {
    list = list.filter(c=> (c.store+" "+c.code+" "+(c.notes||"")).toLowerCase().includes(q));
  }
  if (categoryFilter) list = list.filter(c=> c.category===categoryFilter);

  const sort = els.filterSort.value;
  if (sort==="new") list.sort((a,b)=>b.created-a.created);
  if (sort==="popular") list.sort((a,b)=>(b.votes.good - b.votes.bad) - (a.votes.good - a.votes.bad));
  if (sort==="discount_desc") list.sort((a,b)=> (b.discount||0) - (a.discount||0));

  els.codes.innerHTML = "";
  list.forEach(c=>{
    if (!c.approved && !isAdmin) return;
    const card = document.createElement("div");
    card.className = "code-card";
    const meta = document.createElement("div");
    meta.className = "code-meta";
    meta.innerHTML = `<div>
      <strong>${escapeHtml(c.store)}</strong> <span class="small"> - ${escapeHtml(c.category||"عام")}</span><br/>
      <span class="small">نسبة: ${c.discount||0}% · <span class="small">${new Date(c.created).toLocaleString()}</span></span>
    </div>
    <div>
      <div class="badge">${escapeHtml(c.code)}</div>
    </div>`;
    const notes = document.createElement("div");
    notes.className = "small";
    notes.textContent = c.notes || "";
    const actions = document.createElement("div");
    actions.className = "actions";
    const copyBtn = document.createElement("button");
    copyBtn.className = "action-btn";
    copyBtn.textContent = "انسخ الكود";
    copyBtn.onclick = ()=> {
      navigator.clipboard.writeText(c.code).then(()=> {
        copyBtn.classList.add("copy-ok");
        copyBtn.textContent = "تم النسخ";
        setTimeout(()=>{ copyBtn.classList.remove("copy-ok"); copyBtn.textContent = "انسخ الكود"; },1500);
      });
    };
    const openBtn = document.createElement("a");
    openBtn.className = "action-btn";
    openBtn.textContent = "فتح المتجر";
    openBtn.href = c.link || "#";
    openBtn.target = "_blank";
    const voteGood = document.createElement("button");
    voteGood.className = "action-btn";
    voteGood.textContent = `شغال (${c.votes.good||0})`;
    voteGood.onclick = ()=>{
      c.votes.good = (c.votes.good||0)+1; updateCode(c);
    };
    const voteBad = document.createElement("button");
    voteBad.className = "action-btn";
    voteBad.textContent = `مو شغال (${c.votes.bad||0})`;
    voteBad.onclick = ()=>{
      c.votes.bad = (c.votes.bad||0)+1; updateCode(c);
    };
    actions.appendChild(copyBtn);
    actions.appendChild(openBtn);
    actions.appendChild(voteGood);
    actions.appendChild(voteBad);

    if (isAdmin) {
      const approveBtn = document.createElement("button");
      approveBtn.className="action-btn";
      approveBtn.textContent = c.approved ? "معتمد" : "اعتماد";
      approveBtn.onclick = ()=>{
        c.approved = !c.approved; updateCode(c);
      };
      const delBtn = document.createElement("button");
      delBtn.className="action-btn";
      delBtn.textContent="حذف";
      delBtn.onclick = ()=>{
        if(confirm("تأكيد حذف الكود؟")) { removeCode(c.id); }
      };
      actions.appendChild(approveBtn);
      actions.appendChild(delBtn);
    } else {
      if (!c.approved) {
        const pending = document.createElement("div");
        pending.className = "status-user small";
        pending.textContent = "بانتظار المراجعة";
        actions.appendChild(pending);
      }
    }

    card.appendChild(meta);
    card.appendChild(notes);
    card.appendChild(actions);
    els.codes.appendChild(card);
  });

  populateCategories();
}

function escapeHtml(str){ return String(str||"").replace(/[&<>"']/g, function(m){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]; }); }

function updateCode(obj){
  const data = load();
  const ix = data.codes.findIndex(x=>x.id===obj.id);
  if (ix!==-1) data.codes[ix]=obj;
  save(data); render();
}

function removeCode(id){
  const data=load();
  data.codes = data.codes.filter(x=>x.id!==id);
  save(data); render();
}

function addCodeFromForm(e){
  e.preventDefault();
  const obj = {
    id: genId(),
    store: els.store.value.trim()||"غير معروف",
    code: els.code.value.trim()||"",
    discount: Number(els.discount.value)||0,
    link: els.link.value.trim()||"",
    category: els.category.value.trim()||"عام",
    notes: els.notes.value.trim()||"",
    approved: !els.submitAsUser.checked,
    votes: {good:0,bad:0},
    created: Date.now()
  };
  const data = load();
  data.codes.push(obj);
  save(data);
  els.addForm.reset();
  render();
}

function removeAllForDemo(){
  if(confirm("مسح كل البيانات المحلية؟")){ localStorage.removeItem(STORAGE_KEY); render(); }
}

els.addForm.addEventListener("submit", addCodeFromForm);
els.toggleAdmin.addEventListener("click", ()=>{
  isAdmin = !isAdmin;
  els.toggleAdmin.textContent = isAdmin ? "خروج من وضع المسؤول" : "دخول كمسؤول";
  render();
});
els.search.addEventListener("input", render);
els.filterCategory.addEventListener("change", render);
els.filterSort.addEventListener("change", render);

function populateCategories(){
  const data = load();
  const cats = Array.from(new Set(data.codes.map(c=>c.category||"عام")));
  els.filterCategory.innerHTML = '<option value="">كل الفئات</option>';
  cats.forEach(cat=>{
    const o = document.createElement("option"); o.value=cat; o.textContent=cat; els.filterCategory.appendChild(o);
  });
}

function removeCodeById(id){ removeCode(id); }

function bootstrap(){
  render();
  // add keyboard shortcut: Ctrl+Shift+R to reset demo
  window.addEventListener("keydown", (e)=>{
    if (e.ctrlKey && e.shiftKey && e.key.toLowerCase()==="r") removeAllForDemo();
  });
}

bootstrap();
