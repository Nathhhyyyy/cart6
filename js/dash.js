const app = $('#app'); let user = null, biz = null;
const field = (label, input) => h('div', {}, h('label', {}, label), input);
const CATS = ['Food & Drinks', 'Uniforms', 'School Supplies', 'Services', 'Other'];

function authView() {
  const email = h('input', { type: 'email', autocomplete: 'email' }), pw = h('input', { type: 'password', autocomplete: 'current-password' });
  const login = async () => {
    try {
      const users = DB.getUsers();
      const found = users.find(u => u.email === email.value && u.password === hashPassword(pw.value));
      if (!found) throw new Error('Invalid email or password');
      setUser({ id: found.id, email: found.email });
      load();
    } catch (e) { toast(e.message); }
  };
  const reg = async () => {
    try {
      if (pw.value.length < 6) throw new Error('Password must be at least 6 characters');
      const users = DB.getUsers();
      if (users.find(u => u.email === email.value)) throw new Error('Email already registered');
      const newUser = { id: generateId(), email: email.value, password: hashPassword(pw.value), created_at: new Date().toISOString() };
      users.push(newUser);
      DB.setUsers(users);
      setUser({ id: newUser.id, email: newUser.email });
      toast('Account created!');
      load();
    } catch (e) { toast(e.message); }
  };
  app.replaceChildren(h('div', { class: 'panel' }, h('h2', {}, 'Sell on CampusMart'), h('p', { class: 's' }, 'Log in or create a seller account.'),
    field('Email', email), field('Password (min 6 chars)', pw),
    h('div', { class: 'row' }, h('button', { class: 'p', onclick: login }, 'Log in'), h('button', { onclick: reg }, 'Register'))));
}

function bizView() {
  const name = h('input', { value: biz?.name || '' }), desc = h('textarea', { value: biz?.description || '' }),
    cat = h('select', {}, CATS.map(c => h('option', { value: c, selected: c === biz?.category }, c))), contact = h('input', { value: biz?.contact || '', placeholder: 'Phone, Messenger or booth location' }),
    openTime = h('input', { type: 'time', value: biz?.open_time || '08:00' }),
    closeTime = h('input', { type: 'time', value: biz?.close_time || '17:00' }),
    mapX = h('input', { type: 'number', value: biz?.map_x || '', placeholder: 'X coordinate' }),
    mapY = h('input', { type: 'number', value: biz?.map_y || '', placeholder: 'Y coordinate' }),
    nearNode = h('select', {}, Object.entries(DB.getMapData().nodes).map(([id, [,,name]]) => h('option', { value: id, selected: biz?.near_node === id }, name))),
    where = h('input', { value: biz?.where || '', placeholder: 'Location description (e.g., "Near the canteen entrance")' }),
    daysCheckboxes = [];
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const existingDays = biz?.days || [1, 2, 3, 4, 5]; // Default Mon-Fri
  dayNames.forEach((day, idx) => {
    daysCheckboxes.push(h('label', {}, h('input', { type: 'checkbox', checked: existingDays.includes(idx) }), day));
  });
  return h('div', { class: 'panel' }, h('h2', {}, biz ? 'Your business ' : 'Register your business'),
    biz ? h('span', { class: 'badge ' + biz.status }, biz.status === 'pending' ? 'Awaiting school approval' : biz.status) : '',
    field('Business name', name), field('Category', cat), field('Description', desc), field('Contact', contact),
    h('div', {}, h('label', {}, 'Operating Hours'), h('div', { class: 'row' }, openTime, closeTime)),
    h('div', {}, h('label', {}, 'Operating Days'), h('div', { class: 'row' }, ...daysCheckboxes)),
    h('div', {}, h('label', {}, 'Map Location'), h('div', { class: 'row' }, field('X', mapX), field('Y', mapY))),
    h('div', {}, h('label', {}, 'Nearest Walkway Node'), nearNode),
    field('Location Description', where),
    h('div', { class: 'row' }, h('button', { class: 'p', onclick: async () => {
      if (!name.value.trim()) return toast('Name is required');
      const row = { name: name.value.trim(), description: desc.value, category: cat.value, contact: contact.value, open_time: openTime.value, close_time: closeTime.value };
      const selectedDays = daysCheckboxes.map((cb, idx) => cb.querySelector('input').checked ? idx : -1).filter(d => d >= 0);
      row.days = selectedDays;
      row.map_x = mapX.value ? Number(mapX.value) : null;
      row.map_y = mapY.value ? Number(mapY.value) : null;
      row.near_node = nearNode.value;
      row.where = where.value;
      const businesses = DB.getBusinesses();
      if (biz) {
        const idx = businesses.findIndex(b => b.id === biz.id);
        if (idx !== -1) {
          businesses[idx] = { ...businesses[idx], ...row };
          DB.setBusinesses(businesses);
        }
      } else {
        const newBiz = { ...row, id: generateId(), owner_id: user.id, status: 'pending', created_at: new Date().toISOString() };
        businesses.push(newBiz);
        DB.setBusinesses(businesses);
      }
      toast('Saved'); load();
    } }, 'Save')));
}

function productForm(onDone) {
  const name = h('input'), price = h('input', { type: 'number', min: 0, step: '0.01', inputMode: 'decimal' }), desc = h('textarea'), tags = h('input', { placeholder: 'comma, separated' }),
    file = h('input', { type: 'file', accept: 'image/*' }), stock = h('input', { type: 'checkbox', checked: true, style: 'width:auto;min-height:0' });
  return h('div', { class: 'panel' }, h('h3', {}, 'Add a product'), field('Name', name), field('Price (₱)', price), field('Description', desc),
    field('Tags', tags), field('Photo', file), h('label', {}, stock, ' In stock'),
    h('div', { class: 'row' }, h('button', { class: 'p', onclick: async e => {
      if (!name.value.trim()) return toast('Name is required'); e.target.disabled = true;
      let image_url = null;
      if (file.files[0]) {
        const f = file.files[0]; if (f.size > 5e6) { e.target.disabled = false; return toast('Image must be under 5 MB'); }
        const reader = new FileReader();
        reader.onload = async () => {
          image_url = reader.result;
          const products = DB.getProducts();
          const newProd = { id: generateId(), business_id: biz.id, name: name.value.trim(), price: +price.value || 0, description: desc.value, tags: tags.value, image_url, in_stock: stock.checked, created_at: new Date().toISOString() };
          products.push(newProd);
          DB.setProducts(products);
          e.target.disabled = false; toast('Product added'); onDone();
        };
        reader.readAsDataURL(f);
        return;
      }
      const products = DB.getProducts();
      const newProd = { id: generateId(), business_id: biz.id, name: name.value.trim(), price: +price.value || 0, description: desc.value, tags: tags.value, image_url, in_stock: stock.checked, created_at: new Date().toISOString() };
      products.push(newProd);
      DB.setProducts(products);
      e.target.disabled = false; toast('Product added'); onDone();
    } }, 'Add product')));
}

async function productList() {
  const box = h('div', { class: 'panel' }, h('h3', {}, 'Your products'));
  const products = DB.getProducts().filter(p => p.business_id === biz.id);
  if (!products.length) box.append(h('div', { class: 'empty' }, 'No products yet.'));
  products.forEach(p => box.append(h('div', { class: 'item' }, p.image_url ? h('img', { src: p.image_url, alt: '' }) : h('div', { class: 'ph' }),
    h('div', { class: 't' }, h('b', {}, p.name), h('div', { class: 's' }, money(p.price) + (p.in_stock ? '' : ' · out of stock'))),
    h('button', { onclick: () => {
      const allProducts = DB.getProducts();
      const idx = allProducts.findIndex(x => x.id === p.id);
      if (idx !== -1) {
        allProducts[idx].in_stock = !allProducts[idx].in_stock;
        DB.setProducts(allProducts);
        load();
      }
    } }, p.in_stock ? 'Mark sold out' : 'Restock'),
    h('button', { class: 'danger', onclick: () => {
      if (confirm('Delete this product?')) {
        const allProducts = DB.getProducts().filter(x => x.id !== p.id);
        DB.setProducts(allProducts);
        load();
      }
    } }, 'Delete'))));
  return box;
}

async function load() {
  user = getUser(); $('#out').hidden = !user;
  if (!user) return authView();
  const businesses = DB.getBusinesses();
  biz = businesses.find(b => b.owner_id === user.id) || null;
  app.replaceChildren(bizView());
  if (biz) { app.append(productForm(load), await productList()); }
}
$('#out').onclick = () => { clearUser(); load(); };
load();
