const app = $('#app');
const field = (label, input) => h('div', {}, h('label', {}, label), input);

// Initialize default admin if none exists
function initDefaultAdmin() {
  const admins = DB.getAdmins();
  if (!admins.length) {
    const users = DB.getUsers();
    const defaultAdmin = { id: generateId(), email: 'admin', password: hashPassword('admin123'), created_at: new Date().toISOString() };
    users.push(defaultAdmin);
    DB.setUsers(users);
    DB.setAdmins([defaultAdmin.id]);
  }
}

function adminLoginView() {
  const email = h('input', { type: 'email', autocomplete: 'email', value: 'admin' }), pw = h('input', { type: 'password', autocomplete: 'current-password' });
  const login = async () => {
    try {
      const users = DB.getUsers();
      const found = users.find(u => u.email === email.value && u.password === hashPassword(pw.value));
      if (!found) throw new Error('Invalid email or password');
      const admins = DB.getAdmins();
      if (!admins.includes(found.id)) throw new Error('Not an admin account');
      setUser({ id: found.id, email: found.email, isAdmin: true });
      load();
    } catch (e) { toast(e.message); }
  };
  app.replaceChildren(h('div', { class: 'panel' }, h('h2', {}, 'Admin Login'), h('p', { class: 's' }, 'Log in to approve businesses.'),
    field('Email', email), field('Password', pw),
    h('div', { class: 'row' }, h('button', { class: 'p', onclick: login }, 'Log in'))));
}

function adminDashboard() {
  const businesses = DB.getBusinesses().filter(b => b.status === 'pending');
  const box = h('div', { class: 'panel' }, h('h2', {}, 'Pending Business Approvals'));
  
  if (!businesses.length) {
    box.append(h('div', { class: 'empty' }, 'No pending businesses.'));
  } else {
    businesses.forEach(b => {
      box.append(h('div', { class: 'item' },
        h('div', { class: 't' }, h('b', {}, b.name), h('div', { class: 's' }, b.category), h('div', {}, b.description || '')),
        h('div', { class: 'row' },
          h('button', { class: 'p', onclick: () => {
            const allBiz = DB.getBusinesses();
            const idx = allBiz.findIndex(x => x.id === b.id);
            if (idx !== -1) {
              allBiz[idx].status = 'approved';
              DB.setBusinesses(allBiz);
              toast('Approved');
              load();
            }
          } }, 'Approve'),
          h('button', { class: 'danger', onclick: () => {
            if (confirm('Reject this business?')) {
              const allBiz = DB.getBusinesses();
              const idx = allBiz.findIndex(x => x.id === b.id);
              if (idx !== -1) {
                allBiz[idx].status = 'rejected';
                DB.setBusinesses(allBiz);
                toast('Rejected');
                load();
              }
            }
          } }, 'Reject')
        )
      ));
    });
  }
  
  return box;
}

function changePasswordView() {
  const currentPw = h('input', { type: 'password' }), newPw = h('input', { type: 'password' });
  return h('div', { class: 'panel' }, h('h3', {}, 'Change Password'),
    field('Current Password', currentPw), field('New Password (min 6 chars)', newPw),
    h('button', { class: 'p', onclick: () => {
      const user = getUser();
      const users = DB.getUsers();
      const found = users.find(u => u.id === user.id);
      if (!found || found.password !== hashPassword(currentPw.value)) return toast('Current password incorrect');
      if (newPw.value.length < 6) return toast('Password must be at least 6 characters');
      const idx = users.findIndex(u => u.id === user.id);
      users[idx].password = hashPassword(newPw.value);
      DB.setUsers(users);
      toast('Password changed');
      currentPw.value = '';
      newPw.value = '';
    } }, 'Change Password'));
}

async function load() {
  initDefaultAdmin();
  const user = getUser();
  $('#out').hidden = !user;
  
  if (!user) return adminLoginView();
  
  const admins = DB.getAdmins();
  if (!admins.includes(user.id)) {
    clearUser();
    return adminLoginView();
  }
  
  app.replaceChildren(adminDashboard(), changePasswordView());
}

$('#out').onclick = () => { clearUser(); load(); };
load();
