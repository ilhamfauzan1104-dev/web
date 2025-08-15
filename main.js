
// Minimal util
const $ = (q, el=document) => el.querySelector(q);
const $$ = (q, el=document) => Array.from(el.querySelectorAll(q));

// Set active nav link based on current page
(function setActiveNav(){
  const path = location.pathname.split('/').pop() || 'index.html';
  $$('.nav .links a').forEach(a => {
    const href = a.getAttribute('href');
    if ((path === '' && href.endsWith('index.html')) || path === href) a.classList.add('active');
  });
})();

// Animate on view
const observer = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.style.transform = 'translateY(0)';
      e.target.style.opacity = 1;
      observer.unobserve(e.target);
    }
  });
}, { threshold: .1 });

$$('.card, .hero').forEach(el => {
  el.style.transform = 'translateY(10px)'; el.style.opacity = .001;
  el.style.transition = 'all .6s cubic-bezier(.2,.8,.2,1)';
  observer.observe(el);
});

// Copy code buttons
$$('pre').forEach(pre => {
  const btn = document.createElement('button');
  btn.textContent = 'Copy';
  btn.className = 'copy-btn';
  btn.addEventListener('click', async () => {
    const code = pre.innerText.replace(/^Copy\n/, '');
    try { await navigator.clipboard.writeText(code); btn.textContent = 'Copied!'; setTimeout(()=>btn.textContent='Copy', 1200); }
    catch { btn.textContent = 'Failed'; setTimeout(()=>btn.textContent='Copy', 1200); }
  });
  pre.appendChild(btn);
});

// TABLE PRO: sorting, filtering, pagination
class TablePro {
  constructor(root) {
    this.root = root;
    this.tbody = root.querySelector('tbody');
    this.rows = Array.from(this.tbody.querySelectorAll('tr'));
    this.pageSize = 8; this.page = 1;
    this.sortKey = null; this.sortDir = 1;
    this.filterText = ''; this.roleFilter = 'all';
    this.bind();
    this.render();
  }
  bind() {
    // Sorting by header click
    this.root.querySelectorAll('thead th').forEach((th, idx) => {
      th.addEventListener('click', () => {
        const key = th.dataset.key || idx;
        if (this.sortKey === key) this.sortDir *= -1; else { this.sortKey = key; this.sortDir = 1; }
        this.render();
      });
    });
    // Toolbar
    const toolbar = this.root.closest('.table-section').querySelector('.table-toolbar');
    if (toolbar){
      const search = toolbar.querySelector('input[type="search"]');
      const roleSel = toolbar.querySelector('select');
      const sizeSel = toolbar.querySelector('[data-pagesize]');
      const exportBtn = toolbar.querySelector('[data-export]');
      search.addEventListener('input', e => { this.filterText = e.target.value.toLowerCase(); this.page=1; this.render(); });
      roleSel.addEventListener('change', e => { this.roleFilter = e.target.value; this.page=1; this.render(); });
      sizeSel.addEventListener('change', e => { this.pageSize = +e.target.value; this.page=1; this.render(); });
      exportBtn.addEventListener('click', () => this.exportCSV());
    }
    // Pagination
    const pager = this.root.closest('.table-section').querySelector('.paginate');
    if (pager){
      pager.querySelector('[data-prev]').addEventListener('click', ()=>{ this.page=Math.max(1, this.page-1); this.render(); });
      pager.querySelector('[data-next]').addEventListener('click', ()=>{ this.page=Math.min(this.totalPages, this.page+1); this.render(); });
    }
  }
  currentData() {
    // Map rows -> array of cell texts + DOM ref
    let data = this.rows.map(tr => ({
      dom: tr,
      cols: Array.from(tr.children).map(td => td.textContent.trim()),
      role: tr.dataset.role || 'other'
    }));
    // Filter
    if (this.filterText) {
      data = data.filter(r => r.cols.join(' ').toLowerCase().includes(this.filterText));
    }
    if (this.roleFilter !== 'all') {
      data = data.filter(r => r.role === this.roleFilter);
    }
    // Sort
    if (this.sortKey !== null) {
      const index = isNaN(this.sortKey) ? 0 : +this.sortKey;
      data.sort((a,b) => (a.cols[index] > b.cols[index] ? 1 : a.cols[index] < b.cols[index] ? -1 : 0) * this.sortDir);
    }
    return data;
  }
  exportCSV() {
    const rows = [['Name','Email','Role','Joined']];
    this.currentData().forEach(r => rows.push(r.cols));
    const csv = rows.map(r => r.map(v => `"${v.replace(/"/g,'""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], {type: 'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'table-export.csv'; a.click();
    URL.revokeObjectURL(url);
  }
  render() {
    const data = this.currentData();
    this.totalPages = Math.max(1, Math.ceil(data.length / this.pageSize));
    this.page = Math.min(this.page, this.totalPages);
    // Clear tbody and append rows for current page
    this.tbody.innerHTML = '';
    const start = (this.page-1)*this.pageSize;
    data.slice(start, start + this.pageSize).forEach(r => this.tbody.appendChild(r.dom));
    // Update count & pager text
    const section = this.root.closest('.table-section');
    section.querySelector('.count').textContent = `${data.length} rows • page ${this.page}/${this.totalPages}`;
  }
}

// Boot tables
window.addEventListener('DOMContentLoaded', () => {
  $$('.table-pro').forEach(tbl => new TablePro(tbl));
});
