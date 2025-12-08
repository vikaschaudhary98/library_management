(function(){
  'use strict';
  console.log('[LibraX] app.js loaded');

  function dbg(msg){
    try {
      const dbgEl = document.getElementById('debugConsole');
      if (!dbgEl) return;
      const d = document.createElement('div');
      d.textContent = msg;
      dbgEl.appendChild(d);
      if (dbgEl.childNodes.length > 10) dbgEl.removeChild(dbgEl.firstChild);
    } catch(e){ console.log('[LibraX dbg]', e); }
    console.log('[LibraX]', msg);
  }

  document.addEventListener('DOMContentLoaded', () => {
    try {
      const main = document.getElementById('mainContent');
      if (!main) { dbg('ERROR: mainContent missing'); return; }
      const roleSelect = document.getElementById('roleSelect');
      const btnDashboard = document.getElementById('menuDashboard');
      const btnIssue = document.getElementById('menuIssue');
      const btnReturn = document.getElementById('menuReturn');
      const btnAddBook = document.getElementById('menuAddBook');
      const btnUpdateBook = document.getElementById('menuUpdateBook');
      const btnMaintenance = document.getElementById('menuMaintenance');
      const btnLoginPage = document.getElementById('btnLoginPage');
      const btnRegisterPage = document.getElementById('btnRegisterPage');

      if (!btnMaintenance) dbg('WARNING: menuMaintenance not found in DOM');
      safeAddEvent(btnDashboard,'click', loadDashboard);
      safeAddEvent(btnIssue,'click', ()=> openServiceInBody('issue'));
      safeAddEvent(btnReturn,'click', ()=> openServiceInBody('return'));
      safeAddEvent(btnAddBook,'click', ()=> openServiceInBody('addBook'));
      safeAddEvent(btnUpdateBook,'click', ()=> openServiceInBody('updateBook'));
      safeAddEvent(btnMaintenance,'click', ()=> openServiceInBody('maintenance'));
      safeAddEvent(btnLoginPage,'click', loadLogin);
      safeAddEvent(btnRegisterPage,'click', loadRegister);

      // If user already logged in (localStorage) show dashboard immediately
      if (localStorage.getItem('role')) loadDashboard();
      else loadLogin();

      function safeAddEvent(el,type,fn){
        if (!el) { dbg(`safeAddEvent: element for ${type} not found`); return; }
        el.addEventListener(type, fn);
      }

      window.openServiceInBody = function(type){
        switch(type){
          case 'issue': return renderIssue();
          case 'return': return renderReturn();
          case 'addBook': return renderAddBook();
          case 'updateBook': return renderUpdateBook();
          case 'maintenance': return renderMaintenance();
          default: loadDashboard();
        }
      };

      /* ------------------ LOGIN / REGISTER ------------------ */

      function loadLogin(){
        main.innerHTML = `
          <div class="form-card">
            <h2 class="text-center mb-3">Login</h2>
            <input id="login_username" class="form-control mb-2" placeholder="Email">
            <input id="login_password" type="password" class="form-control mb-3" placeholder="Password">
            <div class="d-grid"><button id="loginBtn" class="btn btn-primary">Login</button></div>
            <div id="login_msg" class="mt-2 small-muted"></div>
          </div>`;
        safeAddEvent(document.getElementById('loginBtn'),'click', doLogin);
      }

      // --- CHANGED: doLogin now saves user details to localStorage ---
      async function doLogin(){
        const u = (document.getElementById('login_username') || {}).value || '';
        const p = (document.getElementById('login_password') || {}).value || '';
        const msg = document.getElementById('login_msg');
        if (!u || !p) { if (msg) { msg.textContent='Enter username and password'; msg.style.color='red'; } return; }

        try {
          dbg('Calling /api/auth/login');
          const resp = await fetch('/api/auth/login', {
            method:'POST', headers:{'Content-Type':'application/json'},
            body: JSON.stringify({ username: u, password: p })
          });

          const bodyText = await resp.text();
          let user = null;
          try { user = JSON.parse(bodyText); } catch(e) { /* not json */ }

          if (!resp.ok) {
            const errMsg = (user && (user.message || user.error)) ? (user.message || user.error) : (bodyText || 'Login failed');
            throw new Error(errMsg);
          }

          if (!user) throw new Error('Invalid server response');

          dbg('Login OK for '+(user.username || user.name || user.email || 'unknown'));

          // Save values so loadDashboard() can read them
          if (user.role) localStorage.setItem('role', user.role);
          if (user.username) localStorage.setItem('username', user.username);
          if (user.email) localStorage.setItem('email', user.email);
          if (user.id) localStorage.setItem('userId', String(user.id));

          // optionally sync role dropdown if present
          if (user && user.role && roleSelect) roleSelect.value = user.role;

          // show dashboard after login
          loadDashboard();

        } catch(err){
          dbg('Login error: '+(err.message||err));
          if (msg) { msg.textContent = err.message || 'Login error'; msg.style.color='red'; }
          console.error(err);
        }
      }

      function loadRegister(){
        main.innerHTML = `
          <div class="form-card">
            <h2 class="text-center mb-3">Register</h2>
            <input id="reg_name" class="form-control mb-2" placeholder="Full name">
            <input id="reg_email" class="form-control mb-2" placeholder="Email">
            <input id="reg_password" type="password" class="form-control mb-3" placeholder="Password">
            <select id="reg_role" class="form-select mb-3"><option value="USER">User</option><option value="ADMIN">Admin</option></select>
            <div class="d-grid"><button id="regBtn" class="btn btn-success">Register</button></div>
            <div id="reg_msg" class="mt-2 small-muted"></div>
          </div>`;
        safeAddEvent(document.getElementById('regBtn'),'click', doRegister);
      }

      async function doRegister(){
        const name = (document.getElementById('reg_name') || {}).value || '';
        const email = (document.getElementById('reg_email') || {}).value || '';
        const pass = (document.getElementById('reg_password') || {}).value || '';
        const role = (document.getElementById('reg_role') || {}).value || 'USER';
        const msg = document.getElementById('reg_msg');
        if (!name || !email || !pass) { if (msg) { msg.textContent='All fields required'; msg.style.color='red'; } return; }

        try {
          dbg('Calling /api/auth/register');
          const resp = await fetch('/api/auth/register', {
            method:'POST', headers:{'Content-Type':'application/json'},
            body: JSON.stringify({ name, email, password: pass, role })
          });
          if (!resp.ok) {
            const t = await resp.text();
            throw new Error(t || 'Register failed');
          }
          const u = await resp.json();
          dbg('Registered user '+(u.email||u.name));
          if (msg) { msg.textContent = 'Registered. Please login.'; msg.style.color='green'; }
          setTimeout(loadLogin, 900);
        } catch(err){
          dbg('Register error: '+(err.message||err));
          if (msg) { msg.textContent = err.message || 'Register error'; msg.style.color='red'; }
          console.error(err);
        }
      }

      /* ------------------ DASHBOARD (keeps original UI templates, adds features) ------------------ */

      // frontend cache for users (so repeated clicks don't refetch every time)
      let __cachedUsers = null;

      async function fetchAllUsersOnce() {
        if (__cachedUsers) return __cachedUsers;
        try {
          const r = await fetch('/api/auth/all-users');
          if (!r.ok) throw new Error('Failed to load users');
          __cachedUsers = await r.json();
          return __cachedUsers;
        } catch(e){
          dbg('fetchAllUsersOnce error: '+e);
          return [];
        }
      }

      async function showAllUsers() {
        const area = document.getElementById('adminDetailsArea') || document.getElementById('userDetailsArea');
        if (!area) return;
        area.innerHTML = 'Loading users...';
        const users = await fetchAllUsersOnce();
        if (!users || users.length===0) { area.innerHTML = '<div class="small-muted">No users found</div>'; return; }
        area.innerHTML = `<table class="table"><thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Role</th></tr></thead><tbody>${users.map(u=>`<tr><td>${u.id}</td><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${esc(u.role)}</td></tr>`).join('')}</tbody></table>`;
      }

      async function showCurrentUserDetails() {
        const area = document.getElementById('userDetailsArea') || document.getElementById('adminDetailsArea');
        if (!area) return;
        const email = localStorage.getItem('email');
        const userId = localStorage.getItem('userId');
        area.innerHTML = 'Loading...';
        // try cached users first
        let users = await fetchAllUsersOnce();
        if (users && users.length) {
          const me = users.find(u => String(u.id) === String(userId) || (u.email && u.email.toLowerCase() === (email||'').toLowerCase()));
          if (me) {
            area.innerHTML = `<div><strong>${esc(me.name)}</strong><div class="small-muted">${esc(me.email)}</div><div>Role: ${esc(me.role)}</div></div>`;
            return;
          }
        }
        // fallback: show minimal info from localStorage
        area.innerHTML = `<div><strong>${esc(localStorage.getItem('username')||'User')}</strong><div class="small-muted">${esc(email)}</div></div>`;
      }

      async function doLogout(){
        const email = localStorage.getItem('email') || '';
        try {
          await fetch('/api/auth/logout', {
            method: 'POST',
            headers: {'Content-Type':'application/json'},
            body: JSON.stringify({ email })
          });
        } catch(e) {
          dbg('Logout request error:'+e);
        }
        // clear local storage and go back to default about/login
        localStorage.removeItem('role');
        localStorage.removeItem('username');
        localStorage.removeItem('email');
        localStorage.removeItem('userId');
        __cachedUsers = null;
        // show original about message (same as your old default)
        main.innerHTML = `
          <div class="form-card">
            <h2>Library Management System — About</h2>
            <p class="small-muted">Use the top-right services to manage books and transactions.</p>
            <p class="small-muted">Maintenance module is enabled — click Maintenance to open Reports & Transactions.</p>
          </div>`;
      }

      // --- REPLACED loadDashboard: uses your original templates and only adds small controls ---
	  // REPLACE your existing loadDashboard() with this (minimal, UI-preserving)
	  async function loadDashboard() {
	    const role = localStorage.getItem("role");
	    const username = localStorage.getItem("username") || 'User';

	    let totalUsers = 35;    
	    let totalAdmins = 3;

	    // If not logged in, show original about (same as older behavior)
	    if (!role) {
	      main.innerHTML = `
	        <div class="form-card">
	          <h2>Library Management System — About</h2>
	          <p class="small-muted">Use the top-right services to manage books and transactions.</p>
	          <p class="small-muted">Maintenance module is enabled — click Maintenance to open Reports & Transactions.</p>
	        </div>`;
	      return;
	    }

	    if (role === "ADMIN") {
	      // dynamic stats fetch (best-effort)
	      try {
	        const r = await fetch('/api/auth/stats');
	        if (r.ok) {
	          const s = await r.json();
	          totalUsers = s.totalUsers ?? totalUsers;
	          totalAdmins = s.totalAdmins ?? totalAdmins;
	        }
	      } catch(e){ dbg('stats fetch error:'+e); }

	      // keep original look; insert small buttons (won't break UI)
	      main.innerHTML = `
	        <div class="form-card">
	          <h2>Welcome Admin — ${esc(username)}</h2>
	          <p class="small-muted">You have full access to manage books, users, and transactions.</p>

	          <div style="margin-bottom:8px;">
	            <button id="btn_view_users_small" class="btn btn-sm btn-outline-primary">View Users</button>
	            <button id="btn_logout_small" class="btn btn-sm btn-outline-secondary">Logout</button>
	          </div>

	          <h3>System Overview</h3>
	          <ul>
	            <li>Total Registered Users: <b>${totalUsers}</b></li>
	            <li>Total Admins: <b>${totalAdmins}</b></li>
	            <li>Currently Logged-in: <b>${esc(username)}</b> (${esc(role)})</li>
	          </ul>

	          <p class="small-muted">Use the Maintenance module for reports.</p>

	          <div id="adminDetailsArea" style="margin-top:12px"></div>
	        </div>
	      `;

	      // wire the buttons
	      safeAddEvent(document.getElementById('btn_view_users_small'),'click', showAllUsers);
	      safeAddEvent(document.getElementById('btn_logout_small'),'click', doLogout);

	      // *** NEW: automatically show current admin's details so they can view their info immediately ***
	      // This will populate #adminDetailsArea using localStorage/cache and will not require re-login
	      try {
	        showCurrentUserDetails();
	      } catch(e){ dbg('auto-show admin details error:'+e); }

	    } else if (role === "USER") {
	      main.innerHTML = `
	        <div class="form-card">
	          <h2>Welcome ${esc(username)}</h2>
	          <p class="small-muted">You can issue books, return books and view your transactions.</p>

	          <div style="margin-bottom:8px;">
	            <button id="btn_view_me_small" class="btn btn-sm btn-outline-primary">My Details</button>
	            <button id="btn_logout_small" class="btn btn-sm btn-outline-secondary">Logout</button>
	          </div>

	          <h3>Your Account Info</h3>
	          <ul>
	            <li>Logged in as: <b>${esc(username)}</b></li>
	            <li>Role: <b>${esc(role)}</b></li>
	          </ul>

	          <p class="small-muted">Need help? Contact admin.</p>

	          <div id="userDetailsArea" style="margin-top:12px"></div>
	        </div>
	      `;

	      safeAddEvent(document.getElementById('btn_view_me_small'),'click', showCurrentUserDetails);
	      safeAddEvent(document.getElementById('btn_logout_small'),'click', doLogout);

	      // *** NEW: automatically show current user's details so they can view their info immediately ***
	      try {
	        showCurrentUserDetails();
	      } catch(e){ dbg('auto-show user details error:'+e); }

	    } else {
	      main.innerHTML = `<div class="form-card"><h2>Welcome ${esc(username)}</h2><p class="small-muted">Role: ${esc(role)}</p></div>`;
	    }
	  }

      /* ------------------ other modules (issue/return/add/update/maintenance) as before ------------------ */

      function toDateInputValue(date){
        const d = new Date(date);
        d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
        return d.toISOString().slice(0,10);
      }
      function esc(s){ if (s==null) return ''; return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'); }

	  async function renderIssue(){
	    main.innerHTML = `
	      <div class="form-card">
	        <h3>Issue Book</h3>
	        <label>Search Book</label>
	        <input id="issue_search" class="form-control mb-2" placeholder="title, author or isbn">
	        <div id="issue_results" style="max-height:260px;overflow:auto" class="mb-2"></div>
	        <label>Select Student</label>
	        <select id="issue_student" class="form-select mb-2"></select>
	        <label>Return Date</label>
	        <input id="issue_return" type="date" class="form-control mb-2">
	        <div class="d-grid"><button id="issue_confirm" class="btn btn-primary">Confirm Issue</button></div>
	        <div id="issue_msg" class="mt-2 small-muted"></div>
	      </div>`;

	    // local cache for books to avoid re-fetch on each keystroke
	    let booksCache = [];

	    // helper to render list of books (array)
	    function renderBookResults(list) {
	      const resDiv = document.getElementById('issue_results');
	      if (!resDiv) return;
	      if (!list || list.length === 0) {
	        resDiv.innerHTML = '<div class="small-muted">No books found</div>';
	        return;
	      }
	      resDiv.innerHTML = list.map(b => {
	        const avail = (b.availableCopies && b.availableCopies > 0) ? '<span class="badge bg-success">Available</span>' : '<span class="badge bg-danger">Not available</span>';
	        const disabled = (b.availableCopies && b.availableCopies > 0) ? '' : 'disabled';
	        return `<div class="result-item" style="align-items:flex-start;">
	                  <div style="max-width:70%">
	                    <strong>${esc(b.title)}</strong>
	                    <div class="small-muted">${esc(b.author)} — ISBN: ${esc(b.isbn||'N/A')}</div>
	                  </div>
	                  <div style="text-align:right">
	                    ${avail}
	                    <div style="margin-top:8px"><input type="radio" name="issue_book_radio" value="${b.id}" ${disabled}></div>
	                  </div>
	                </div>`;
	      }).join('');
	    }

	    // debounce helper
	    function debounce(fn, wait){
	      let t;
	      return function(...args){
	        clearTimeout(t);
	        t = setTimeout(()=> fn.apply(this,args), wait);
	      };
	    }

	    // fetch users & books, then init UI
	    try {
	      const [usersResp, booksResp] = await Promise.all([
	        fetch('/api/users'),
	        fetch('/api/books')
	      ]);
	      const users = usersResp.ok ? await usersResp.json() : [];
	      const books = booksResp.ok ? await booksResp.json() : [];
	      booksCache = Array.isArray(books) ? books : [];

	      // populate students select
	      const sel = document.getElementById('issue_student');
	      if (sel) {
	        sel.innerHTML = (users && users.length) ? users.map(u=>`<option value="${u.id}">${esc(u.name)} (${esc(u.email)})</option>`).join('') : '<option value="">No students</option>';
	      }

	      // initial full render
	      renderBookResults(booksCache);

	    } catch(e){
	      dbg('Issue init error:'+e);
	      const resDiv = document.getElementById('issue_results');
	      if (resDiv) resDiv.innerHTML = '<div class="small-muted text-danger">Unable to load books</div>';
	    }

	    // search input handler (filter title, author, isbn)
	    const searchInput = document.getElementById('issue_search');
	    if (searchInput) {
	      const onSearch = debounce(()=>{
	        const q = (searchInput.value || '').trim().toLowerCase();
	        if (!q) {
	          renderBookResults(booksCache);
	          return;
	        }
	        const filtered = booksCache.filter(b => {
	          const t = (b.title||'').toLowerCase();
	          const a = (b.author||'').toLowerCase();
	          const i = (b.isbn||'').toLowerCase();
	          return t.includes(q) || a.includes(q) || i.includes(q);
	        });
	        renderBookResults(filtered);
	      }, 200);
	      searchInput.addEventListener('input', onSearch);
	    }

	    // issue confirm logic (same as before)
	    const confirmBtn = document.getElementById('issue_confirm');
	    if (confirmBtn) {
	      confirmBtn.addEventListener('click', async ()=>{
	        const radio = document.querySelector('input[name="issue_book_radio"]:checked');
	        const studentId = (document.getElementById('issue_student') || {}).value;
	        const rDate = (document.getElementById('issue_return') || {}).value;
	        const msg = document.getElementById('issue_msg');
	        if (!radio){ if (msg){ msg.textContent='Select a book'; msg.style.color='red'; } return; }
	        try {
	          const resp = await fetch(`/api/loans/issue?bookId=${radio.value}&userId=${studentId}&returnDate=${rDate}`, { method:'POST' });
	          if (!resp.ok){ const t=await resp.text(); throw new Error(t||'Issue failed'); }
	          const loan = await resp.json();
	          if (msg){ msg.textContent = 'Book issued. Serial: ' + (loan.serialNo||'N/A'); msg.style.color='green'; }
	          // update local cache availability (decrement availableCopies if present)
	          const b = booksCache.find(x=>String(x.id)===String(radio.value));
	          if (b && typeof b.availableCopies === 'number') {
	            b.availableCopies = Math.max(0, b.availableCopies - 1);
	            // re-render current results to reflect change
	            const q = (searchInput && searchInput.value) ? searchInput.value.trim().toLowerCase() : '';
	            if (!q) renderBookResults(booksCache);
	            else {
	              const filtered = booksCache.filter(bb => {
	                const t = (bb.title||'').toLowerCase();
	                const a = (bb.author||'').toLowerCase();
	                const i = (bb.isbn||'').toLowerCase();
	                return t.includes(q) || a.includes(q) || i.includes(q);
	              });
	              renderBookResults(filtered);
	            }
	          }
	        } catch(err){
	          dbg('Issue error:'+err);
	          if (msg){ msg.textContent = err.message || 'Issue error'; msg.style.color='red'; }
	        }
	      });
	    }

	    // set default return date to +15 days
	    const retInput = document.getElementById('issue_return');
	    if (retInput) retInput.value = toDateInputValue(new Date(Date.now()+1000*60*60*24*15));
	  }

      async function renderReturn(){
        main.innerHTML = `
          <div class="form-card">
            <h3>Return Book</h3>
            <label>Active Loan</label>
            <select id="return_loan" class="form-select mb-2"></select>
            <label>Serial No</label>
            <input id="return_serial" class="form-control mb-2">
            <label>Return Date</label>
            <input id="return_date" type="date" class="form-control mb-2" value="${toDateInputValue(new Date())}">
            <div class="d-grid"><button id="return_confirm" class="btn btn-success">Confirm Return</button></div>
            <div id="return_msg" class="mt-2 small-muted"></div>
          </div>`;
        try {
          const loans = await fetch('/api/loans').then(r=>r.json());
          const sel = document.getElementById('return_loan');
          sel.innerHTML = loans.map(l=>`<option value="${l.id}">#${l.id} — ${esc(l.book?l.book.title:'')} — ${esc(l.user?l.user.name:'')}</option>`).join('') || '<option value="">No loans</option>';
        } catch(e){ dbg('Return init error:'+e); }
        document.getElementById('return_confirm').addEventListener('click', async ()=>{
          const loanId = (document.getElementById('return_loan')||{}).value;
          const serial = (document.getElementById('return_serial')||{}).value || '';
          const rdate = (document.getElementById('return_date')||{}).value;
          const msg = document.getElementById('return_msg');
          if (!loanId || !serial){ if (msg){ msg.textContent='Loan and serial required'; msg.style.color='red'; } return; }
          try {
            const resp = await fetch(`/api/loans/return?loanId=${loanId}&serialNo=${encodeURIComponent(serial)}&returnDate=${rdate}`, { method:'POST' });
            if (!resp.ok){ const t=await resp.text(); throw new Error(t||'Return failed'); }
            const loan = await resp.json();
            if (loan.fineAmount && loan.fineAmount>0){
              const pay = confirm(`Fine ₹${loan.fineAmount}. Pay?`);
              if (pay) await fetch(`/api/loans/${loan.id}/payFine`, { method:'POST' });
            } else { await fetch(`/api/loans/${loan.id}/payFine`, { method:'POST' }); }
            if (msg){ msg.textContent='Return processed'; msg.style.color='green'; }
          } catch(err){ dbg('Return error:'+err); if (msg){ msg.textContent = err.message||'Return error'; msg.style.color='red'; } }
        });
      }

      function renderAddBook(){
        main.innerHTML = `
          <div class="form-card">
            <h3>Add New Book</h3>
            <input id="add_title" class="form-control mb-2" placeholder="Title">
            <input id="add_author" class="form-control mb-2" placeholder="Author">
            <input id="add_isbn" class="form-control mb-2" placeholder="ISBN">
            <input id="add_copies" type="number" class="form-control mb-2" placeholder="Copies" value="1">
            <div class="d-grid"><button id="add_confirm" class="btn btn-primary">Add Book</button></div>
            <div id="add_msg" class="mt-2 small-muted"></div>
          </div>`;
        safeAddEvent(document.getElementById('add_confirm'),'click', async ()=>{
          const t = (document.getElementById('add_title')||{}).value || '';
          const a = (document.getElementById('add_author')||{}).value || '';
          const i = (document.getElementById('add_isbn')||{}).value || '';
          const c = Number((document.getElementById('add_copies')||{}).value) || 1;
          const msg = document.getElementById('add_msg');
          if (!t || !a){ if (msg){ msg.textContent='Title & Author required'; msg.style.color='red'; } return; }
          try {
            const resp = await fetch('/api/books', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ title:t, author:a, isbn:i, totalCopies:c, availableCopies:c }) });
            if (!resp.ok){ const tx=await resp.text(); throw new Error(tx||'Add failed'); }
            if (msg){ msg.textContent='Book added'; msg.style.color='green'; }
          } catch(err){ dbg('Add book error:'+err); if (msg){ msg.textContent = err.message||'Add error'; msg.style.color='red'; } }
        });
      }

      async function renderUpdateBook(){
        main.innerHTML = `
          <div class="form-card">
            <h3>Update Book</h3>
            <label>Select Book</label>
            <select id="update_select" class="form-select mb-2"></select>
            <input id="update_title" class="form-control mb-2" placeholder="Title">
            <input id="update_author" class="form-control mb-2" placeholder="Author">
            <input id="update_copies" type="number" class="form-control mb-2" placeholder="Available Copies">
            <div class="d-grid"><button id="update_confirm" class="btn btn-info">Save Changes</button></div>
            <div id="update_msg" class="mt-2 small-muted"></div>
          </div>`;
        try {
          const books = await fetch('/api/books').then(r=>r.json());
          const sel = document.getElementById('update_select');
          sel.innerHTML = `<option value="">-- choose --</option>` + books.map(b=>`<option value="${b.id}">${esc(b.title)}</option>`).join('');
          sel.addEventListener('change', ()=> {
            const b = books.find(x=>String(x.id)===sel.value);
            if (b){ document.getElementById('update_title').value=b.title; document.getElementById('update_author').value=b.author; document.getElementById('update_copies').value=b.availableCopies||b.totalCopies||0; }
          });
        } catch(e){ dbg('Update init error:'+e); document.getElementById('update_msg').textContent='Could not load books'; }
        safeAddEvent(document.getElementById('update_confirm'),'click', async ()=>{
          const id = (document.getElementById('update_select')||{}).value;
          const title = (document.getElementById('update_title')||{}).value || '';
          const author = (document.getElementById('update_author')||{}).value || '';
          const copies = Number((document.getElementById('update_copies')||{}).value) || 0;
          const msg = document.getElementById('update_msg');
          if (!id){ if (msg){ msg.textContent='Select a book'; msg.style.color='red'; } return; }
          try {
            const resp = await fetch(`/api/books/${id}`, { method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ title, author, availableCopies: copies }) });
            if (!resp.ok){ const t=await resp.text(); throw new Error(t||'Update failed'); }
            if (msg){ msg.textContent='Book updated'; msg.style.color='green'; }
          } catch(err){ dbg('Update error:'+err); if (msg){ msg.textContent=err.message||'Update error'; msg.style.color='red'; } }
        });
      }
	  async function renderMaintenance(){
	    main.innerHTML = `
	      <div class="form-card">
	        <h3>Maintenance</h3>
	        <div class="mb-3">
	          <button id="btn_overdue" class="btn btn-outline-primary me-2">Overdue Report</button>
	          <button id="btn_inventory" class="btn btn-outline-primary me-2">Inventory Report</button>
	          <button id="btn_fines" class="btn btn-outline-primary">Fines Summary</button>
	        </div>
	        <div id="maintenanceReport" style="margin-top:12px"></div>
	        <hr>
	        <h5>Transactions</h5>
	        <div id="maintenanceTransactions" style="margin-top:12px">Loading...</div>
	      </div>`;

	    const reportBox = document.getElementById('maintenanceReport');
	    const txBox = document.getElementById('maintenanceTransactions');

	    function showError(target, title, err){
	      target.innerHTML = `<div class="small-muted text-danger"><strong>${esc(title)}</strong><div>${esc(String(err))}</div></div>`;
	    }

	    safeAddEvent(document.getElementById('btn_overdue'),'click', async ()=>{
	      reportBox.innerHTML = 'Loading overdue...';
	      dbg('GET /api/reports/overdue');
	      try {
	        const r = await fetch('/api/reports/overdue');
	        if (!r.ok){
	          const t = await r.text().catch(()=>'<no body>');
	          throw new Error(`HTTP ${r.status} ${r.statusText} — ${t}`);
	        }
	        const data = await r.json();
	        if (!Array.isArray(data) || data.length===0){
	          reportBox.innerHTML = '<div class="small-muted">No overdue records</div>';
	          return;
	        }
	        reportBox.innerHTML = data.map(l=>`<div class="result-item"><div><strong>${esc(l.book?.title||'Untitled')}</strong><div class="small-muted">By ${esc(l.user?.name||'Unknown')} on ${esc(l.borrowDate||'N/A')}</div></div><div class="small-muted">Days overdue: ${esc(l.daysOverdue||0)}</div></div>`).join('');
	      } catch(e){
	        dbg('overdue error:'+e);
	        showError(reportBox, 'Unable to fetch overdue', e.message || e);
	      }
	    });

	    safeAddEvent(document.getElementById('btn_inventory'),'click', async ()=>{
	      reportBox.innerHTML = 'Loading inventory...';
	      dbg('GET /api/reports/inventory');
	      try {
	        const r = await fetch('/api/reports/inventory');
	        if (!r.ok){
	          const t = await r.text().catch(()=>'<no body>');
	          throw new Error(`HTTP ${r.status} ${r.statusText} — ${t}`);
	        }
	        const data = await r.json();
	        if (!Array.isArray(data) || data.length===0){
	          reportBox.innerHTML = '<div class="small-muted">No inventory data</div>';
	          return;
	        }
	        reportBox.innerHTML = `<table class="table"><thead><tr><th>Title</th><th>Author</th><th>Total</th><th>Available</th></tr></thead><tbody>${data.map(b=>`<tr><td>${esc(b.title)}</td><td>${esc(b.author)}</td><td>${esc(b.totalCopies)}</td><td>${esc(b.availableCopies)}</td></tr>`).join('')}</tbody></table>`;
	      } catch(e){
	        dbg('inventory error:'+e);
	        showError(reportBox, 'Unable to fetch inventory', e.message || e);
	      }
	    });

	    safeAddEvent(document.getElementById('btn_fines'),'click', async ()=>{
	      reportBox.innerHTML = 'Loading fines summary...';
	      dbg('GET /api/reports/fines');
	      try {
	        const r = await fetch('/api/reports/fines');
	        if (!r.ok){
	          const t = await r.text().catch(()=>'<no body>');
	          throw new Error(`HTTP ${r.status} ${r.statusText} — ${t}`);
	        }
	        const data = await r.json();
	        reportBox.innerHTML = `<div class="small-muted">Total outstanding: ₹${esc(data.totalOutstanding||0)} <br> Collected: ₹${esc(data.totalCollected||0)}</div>`;
	      } catch(e){
	        dbg('fines error:'+e);
	        showError(reportBox, 'Unable to fetch fines summary', e.message || e);
	      }
	    });

	    // ---- CHANGED: fetch /api/reports/transactions (was /api/transactions) ----
	    try {
	      dbg('GET /api/reports/transactions');
	      const r = await fetch('/api/reports/transactions');
	      if (!r.ok){
	        const t = await r.text().catch(()=>'<no body>');
	        throw new Error(`HTTP ${r.status} ${r.statusText} — ${t}`);
	      }
	      const tx = await r.json();
	      if (!Array.isArray(tx) || tx.length===0) {
	        txBox.innerHTML = '<div class="small-muted">No transactions</div>';
	      } else {
	        txBox.innerHTML = tx.map(t=>`<div class="result-item"><div><strong>Loan #${esc(t.id)}</strong><div class="small-muted">${esc(t.book?.title||'')} — ${esc(t.user?.name||'')}</div></div><div class="small-muted">${esc(t.status||'')}</div></div>`).join('');
	      }
	    } catch(e){
	      dbg('transactions error:'+e);
	      showError(txBox, 'Unable to load transactions', e.message || e);
	    }
	  }



    } catch(err){
      dbg('Initialization error: '+(err.message||err));
      console.error(err);
    }
  });
  window.__librax_dbg = dbg;

})();
