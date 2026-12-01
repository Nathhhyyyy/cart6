const $ = (s, r = document) => r.querySelector(s);
function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e[k] = v;
  }
  kids.flat().forEach(c => e.append(c instanceof Node ? c : document.createTextNode(c ?? '')));
  return e;
}
const money = n => new Intl.NumberFormat(undefined, { style: 'currency', currency: 'PHP' }).format(n);
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2800); }

// Data storage using localStorage
const DB = {
  get(key) {
    const data = localStorage.getItem('campusmart_' + key);
    return data ? JSON.parse(data) : null;
  },
  set(key, value) {
    localStorage.setItem('campusmart_' + key, JSON.stringify(value));
  },
  getUsers() { return this.get('users') || []; },
  setUsers(users) { this.set('users', users); },
  getBusinesses() { return this.get('businesses') || []; },
  setBusinesses(biz) { this.set('businesses', biz); },
  getProducts() { return this.get('products') || []; },
  setProducts(prods) { this.set('products', prods); },
  getAdmins() { return this.get('admins') || []; },
  setAdmins(admins) { this.set('admins', admins); },
  getMapData() { return this.get('map') || this.getDefaultMap(); },
  setMapData(data) { this.set('map', data); },
  getDefaultMap() {
    return {
      width: 600,
      height: 720,
      buildings: [
        ['Admin', 50, 50, 100, 80],
        ['Library', 200, 50, 120, 100],
        ['Engineering', 350, 50, 150, 120],
        ['Gymnasium', 50, 200, 100, 100],
        ['Quadrangle', 200, 200, 200, 200],
        ['Canteen', 450, 200, 100, 80]
      ],
      nodes: {
        'main': [300, 680, 'Main Gate'],
        'side': [50, 350, 'Side Gate'],
        'back': [550, 350, 'Back Gate'],
        'center': [300, 300, 'Center'],
        'quad_nw': [200, 200, 'Quad NW'],
        'quad_ne': [400, 200, 'Quad NE'],
        'quad_sw': [200, 400, 'Quad SW'],
        'quad_se': [400, 400, 'Quad SE'],
        'admin_front': [100, 130, 'Admin Front'],
        'lib_front': [260, 150, 'Library Front'],
        'eng_front': [425, 170, 'Engineering Front'],
        'gym_front': [100, 300, 'Gym Front'],
        'canteen_front': [500, 280, 'Canteen Front']
      },
      paths: [
        ['main', 'center'],
        ['side', 'center'],
        ['back', 'center'],
        ['center', 'quad_nw'],
        ['center', 'quad_ne'],
        ['center', 'quad_sw'],
        ['center', 'quad_se'],
        ['quad_nw', 'quad_ne'],
        ['quad_ne', 'quad_se'],
        ['quad_se', 'quad_sw'],
        ['quad_sw', 'quad_nw'],
        ['admin_front', 'quad_nw'],
        ['lib_front', 'quad_nw'],
        ['eng_front', 'quad_ne'],
        ['gym_front', 'quad_sw'],
        ['canteen_front', 'quad_se']
      ],
      gates: ['main', 'side', 'back']
    };
  }
};

// Auth helpers
function getUser() {
  return JSON.parse(localStorage.getItem('campusmart_user') || 'null');
}
function setUser(user) {
  localStorage.setItem('campusmart_user', JSON.stringify(user));
}
function clearUser() {
  localStorage.removeItem('campusmart_user');
}
function isAdmin() {
  const user = getUser();
  if (!user) return false;
  const admins = DB.getAdmins();
  return admins.includes(user.id);
}

// Generate ID
function generateId() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0;
    return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
  });
}

// Hash password
function hashPassword(password) {
  let hash = 0;
  for (let i = 0; i < password.length; i++) {
    const char = password.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return hash.toString(16);
}

// Check if business is open now (Asia/Manila timezone)
function isOpenNow(business) {
  if (!business.open_time || !business.close_time || !business.days) return false;
  const now = new Date();
  const options = { timeZone: 'Asia/Manila', hour: '2-digit', minute: '2-digit', hour12: false };
  const currentTime = new Intl.DateTimeFormat('en-US', options).format(now);
  const currentDay = now.getDay();
  
  const [currentHour, currentMin] = currentTime.split(':').map(Number);
  const [openHour, openMin] = business.open_time.split(':').map(Number);
  const [closeHour, closeMin] = business.close_time.split(':').map(Number);
  
  const currentMinutes = currentHour * 60 + currentMin;
  const openMinutes = openHour * 60 + openMin;
  const closeMinutes = closeHour * 60 + closeMin;
  
  const isOpenTime = currentMinutes >= openMinutes && currentMinutes <= closeMinutes;
  const isDayOpen = business.days.includes(currentDay);
  
  return isOpenTime && isDayOpen;
}
