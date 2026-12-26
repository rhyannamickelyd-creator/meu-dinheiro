const $=id=>document.getElementById(id);
const money=n=>Number(n||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const today=()=>new Date().toISOString().slice(0,10);
const monthOf=d=>String(d||today()).slice(0,7);
const KEY='meu-dinheiro-v1';
const defaults={months:{},transactions:[]};
let state=load();
function load(){try{return {...defaults,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{return structuredClone(defaults)}}
function save(){localStorage.setItem(KEY,JSON.stringify(state))}
function currentMonth(){return $('monthPicker').value||monthOf(today())}
function monthData(m=currentMonth()){if(!state.months[m])state.months[m]={income:0,budgets:{Compras:0,Despesas:0,Reserva:0,Lazer:0,Outros:0}};return state.months[m]}
function render(){
 const m=currentMonth(),d=monthData(m),tx=state.transactions.filter(t=>monthOf(t.date)===m);
 const entries=tx.filter(t=>t.kind==='income').reduce((s,t)=>s+t.amount,0);
 const expenses=tx.filter(t=>t.kind==='expense').reduce((s,t)=>s+t.amount,0);
 $('incomeLabel').textContent=money(d.income);$('incomeTotal').textContent=money(entries);$('expenseTotal').textContent=money(expenses);
 $('balance').textContent=money(d.income+entries-expenses);
 const cats=Object.keys(d.budgets);
 $('categoryList').innerHTML=cats.map(c=>{const used=tx.filter(t=>t.kind==='expense'&&t.category===c).reduce((s,t)=>s+t.amount,0),limit=Number(d.budgets[c]||0),pct=limit?Math.min(100,used/limit*100):0;return `<div class="category"><div class="cat-top"><strong>${esc(c)}</strong><span>${money(used)} / ${money(limit)}</span></div><div class="track"><div class="fill ${used>limit&&limit>0?'over':''}" style="width:${pct}%"></div></div></div>`}).join('');
 $('transactions').innerHTML=tx.length?tx.slice().sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id).map(t=>`<div class="transaction"><div><strong>${esc(t.description)}</strong><small>${esc(t.category)} · ${new Date(t.date+'T12:00:00').toLocaleDateString('pt-BR')}</small></div><span class="amount ${t.kind==='income'?'positive':'negative'}">${t.kind==='income'?'+':'−'} ${money(t.amount)}</span></div>`).join(''):'<p class="empty">Nenhuma movimentação neste mês.</p>';
 $('transactionCount').textContent=`${tx.length} registro${tx.length===1?'':'s'}`;
 $('category').innerHTML=cats.map(c=>`<option>${esc(c)}</option>`).join('');
}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
$('monthPicker').value=monthOf(today());$('date').value=today();$('monthPicker').addEventListener('change',render);
$('editIncome').onclick=()=>{$('incomeInput').value=monthData().income||'';$('incomeDialog').showModal()};
$('incomeForm').addEventListener('submit',e=>{if(e.submitter?.value==='cancel')return;e.preventDefault();monthData().income=Math.max(0,Number($('incomeInput').value)||0);save();$('incomeDialog').close();render()});
$('editCategories').onclick=()=>{const d=monthData();$('categoryInputs').innerHTML=Object.entries(d.budgets).map(([c,v])=>`<label class="budget-input">${esc(c)}<input type="number" min="0" step=".01" inputmode="decimal" data-cat="${esc(c)}" value="${Number(v)||0}"></label>`).join('');$('categoryDialog').showModal()};
$('categoryForm').addEventListener('submit',e=>{if(e.submitter?.value==='cancel')return;e.preventDefault();document.querySelectorAll('[data-cat]').forEach(i=>monthData().budgets[i.dataset.cat]=Math.max(0,Number(i.value)||0));save();$('categoryDialog').close();render()});
$('transactionForm').addEventListener('submit',e=>{e.preventDefault();const amount=Number($('amount').value);if(!Number.isFinite(amount)||amount<=0)return;const kind=document.querySelector('input[name="kind"]:checked').value;state.transactions.push({id:Date.now(),kind,description:$('description').value.trim(),amount,category:kind==='income'?'Entrada':$('category').value,date:$('date').value});save();$('description').value='';$('amount').value='';$('date').value=today();render()});
function exportBackup(){const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='meu-dinheiro-backup.json';a.click();URL.revokeObjectURL(url)}
$('backupBtn').onclick=$('exportBtn').onclick=exportBackup;
$('importFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const parsed=JSON.parse(await f.text());if(!parsed.months||!Array.isArray(parsed.transactions))throw Error();state=parsed;save();render();alert('Backup restaurado.')}catch{alert('Não foi possível ler esse backup.')}e.target.value=''};
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
render();
