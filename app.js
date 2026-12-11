'use strict';

const EDITOR_EMAIL = 'mokshin10@gmail.com';

/* ================= Каталог размеров (из каталогNEW.xlsx) ================= */

function cross(dias, longs, heights) {
  const out = [];
  dias.forEach(function (d) {
    longs.forEach(function (L) {
      heights.forEach(function (h) { out.push(d + '/' + L + '/' + h); });
    });
  });
  return out;
}

var CONDOLE = ['2#L', '2#R', '4#L', '4#R', '6#L', '6#R', '8#L', '8#R', '10#L', '10#R'];
var TRAY = ['2#', '4#', '6#', '8#', '10#'];
var LINER = (function () {
  var out = [];
  ['2', '4', '6', '8', '10'].forEach(function (s) {
    ['8.5', '11.5', '14.5', '17.5'].forEach(function (t) { out.push(s + '#-' + t + 'mm'); });
  });
  return out;
})();
var EXT = ['φ24-40mm', 'φ24-50mm', 'φ24-60mm', 'φ24-70mm', 'φ24-80mm', 'φ24-90mm', 'φ24-100mm', 'φ24-110mm', 'φ24-120mm'];

const MODULES = {
  femProx: {
    name: 'Проксимальный бедренный компонент',
    groups: [{ name: '', sizes: ['φ24-50mm', 'φ24-65mm L', 'φ24-65mm R'] }]
  },
  femDistRepl: {
    name: 'Дистальный бедренный компонент (замещающий)',
    groups: [{ name: '', sizes: CONDOLE }]
  },
  femDistStd: {
    name: 'Дистальный бедренный компонент (стандартный)',
    groups: [{ name: '', sizes: CONDOLE }]
  },
  liner: {
    name: 'Вкладыш тибиальный',
    groups: [{ name: '', sizes: LINER }]
  },
  tibProxStd: {
    name: 'Проксимальный тибиальный компонент (стандартный)',
    groups: [{ name: '', sizes: TRAY }]
  },
  tibProxRepl: {
    name: 'Проксимальный тибиальный компонент (замещающий)',
    groups: [{ name: '', sizes: TRAY }]
  },
  udlin: {
    name: 'Удлинитель диафизарный',
    groups: [{ name: '', sizes: EXT }]
  },
  stemStraight: {
    name: 'Ножка интрамедуллярная прямая',
    groups: [
      { name: 'Цементная, Ø11 мм', sizes: cross(['11'], [105, 115, 125, 135, 145, 155, 165], [30, 40, 50, 60]) },
      { name: 'Цементная, Ø12 мм', sizes: cross(['12'], [115, 125, 135, 145, 155, 165], [30, 40, 50, 60]) },
      { name: 'Цементная, Ø13 мм', sizes: cross(['13'], [125, 135, 145, 155, 165], [30, 40, 50, 60]) },
      { name: 'Бесцементная, Ø11–15 мм', sizes: cross(['11', '12', '13', '14', '15'], [100], [30, 40, 50, 60]) }
    ]
  },
  stemCurved: {
    name: 'Ножка интрамедуллярная изогнутая',
    groups: [
      { name: 'Цементная, Ø11 мм', sizes: ['11/135/50', '11/145/30', '11/145/50', '11/145/60', '11/165/30'] },
      { name: 'Цементная, Ø12 мм', sizes: cross(['12'], [135, 165], [30, 40, 50, 60]).concat(['12/155/50']) },
      { name: 'Цементная, Ø13 мм', sizes: cross(['13'], [135, 155, 165], [30, 40, 50, 60]) },
      { name: 'Цементная, Ø14 мм', sizes: ['14/155/60', '14/165/40', '14/165/60'] },
      { name: 'Бесцементная, Ø11–15 мм', sizes: cross(['11', '12', '13', '14', '15'], [100], [30, 40, 50, 60]) }
    ]
  }
};

const LOCALIZATIONS = {
  femurProx: {
    name: 'Проксимальное бедро',
    modules: ['femProx', 'udlin', 'stemStraight', 'stemCurved']
  },
  femurDist: {
    name: 'Дистальное бедро',
    modules: ['stemStraight', 'stemCurved', 'udlin', 'femDistRepl', 'liner', 'tibProxStd']
  },
  tibiaProx: {
    name: 'Проксимальная голень',
    modules: ['femDistStd', 'liner', 'tibProxRepl', 'udlin', 'stemStraight', 'stemCurved']
  }
};

/* ================= Firebase ================= */

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();

/* ================= Состояние ================= */

const data = {}; // data[loc][mod][size] = количество (отсутствующий размер = 0)
let currentLoc = localStorage.getItem('loc') || 'femurProx';
if (!LOCALIZATIONS[currentLoc]) currentLoc = 'femurProx';
let canEdit = false;
let loaded = false;

const content = document.getElementById('content');
const tabs = document.getElementById('tabs');
const filterEl = document.getElementById('filter');
const toastEl = document.getElementById('toast');
const overlay = document.getElementById('loginOverlay');
const authBtn = document.getElementById('authBtn');
const authMsg = document.getElementById('authMsg');

/* ================= Утилиты ================= */

function esc(s) {
  return String(s).replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
  });
}
function toast(t) {
  toastEl.textContent = t;
  toastEl.style.opacity = 1;
  clearTimeout(toastEl._t);
  toastEl._t = setTimeout(function () { toastEl.style.opacity = 0; }, 2600);
}
function qty(loc, mod, size) {
  const m = data[loc] && data[loc][mod];
  return m && m[size] !== undefined ? Number(m[size]) || 0 : 0;
}
function allSizes(mod) {
  return mod.groups.reduce(function (a, g) { return a.concat(g.sizes); }, []);
}

/* ================= Загрузка данных ================= */

db.collection('inventory').onSnapshot(function (snap) {
  snap.forEach(function (d) {
    const incoming = d.data().data || {};
    data[d.id] = data[d.id] || {};
    Object.keys(incoming).forEach(function (mk) {
      data[d.id][mk] = Object.assign({}, data[d.id][mk], incoming[mk]);
    });
  });
  loaded = true;
  render();
}, function (err) {
  loaded = true;
  toast('Ошибка загрузки: ' + err.code);
  render();
});

const saveTimers = {};
function save(loc) {
  clearTimeout(saveTimers[loc]);
  saveTimers[loc] = setTimeout(function () {
    db.collection('inventory').doc(loc).set({ data: data[loc] })
      .catch(function (e) { toast('Не удалось сохранить: ' + e.code); });
  }, 400);
}

function setQty(mod, size, v) {
  data[currentLoc] = data[currentLoc] || {};
  data[currentLoc][mod] = data[currentLoc][mod] || {};
  data[currentLoc][mod][size] = Math.max(0, v);
  save(currentLoc);
}

/* ================= Авторизация ================= */

auth.onAuthStateChanged(function (u) {
  canEdit = !!(u && u.email && u.email.toLowerCase() === EDITOR_EMAIL);
  if (canEdit) overlay.classList.remove('show');
  renderAuth();
  render();
});

authBtn.addEventListener('click', function () {
  if (canEdit) {
    auth.signOut();
  } else {
    overlay.classList.add('show');
    authMsg.textContent = '';
  }
});
document.getElementById('btnCancel').onclick = function () { overlay.classList.remove('show'); };
document.getElementById('btnLogin').onclick = function () {
  auth.signInWithEmailAndPassword(document.getElementById('emailIn').value.trim(), document.getElementById('passIn').value)
    .catch(function (e) { authMsg.textContent = authErr(e.code); });
};
document.getElementById('btnSignup').onclick = function () {
  auth.createUserWithEmailAndPassword(document.getElementById('emailIn').value.trim(), document.getElementById('passIn').value)
    .catch(function (e) { authMsg.textContent = authErr(e.code); });
};
function authErr(code) {
  const m = {
    'auth/wrong-password': 'Неверный пароль.',
    'auth/user-not-found': 'Пользователь не найден. Нажмите «Создать аккаунт».',
    'auth/invalid-credential': 'Неверная почта или пароль.',
    'auth/email-already-in-use': 'Аккаунт уже создан — войдите.',
    'auth/weak-password': 'Пароль должен быть не короче 6 символов.',
    'auth/invalid-email': 'Некорректная почта.'
  };
  return m[code] || 'Ошибка входа: ' + code;
}
function renderAuth() {
  const u = auth.currentUser;
  if (canEdit) {
    authBtn.textContent = 'Выйти';
  } else if (u) {
    authBtn.textContent = 'Войти редактору';
    toast('Этот аккаунт не имеет прав редактора — только просмотр.');
  } else {
    authBtn.textContent = 'Войти редактору';
  }
}

/* ================= Рендер ================= */

function renderTabs() {
  let html = '';
  Object.keys(LOCALIZATIONS).forEach(function (k) {
    html += '<button data-loc="' + k + '" class="' + (k === currentLoc ? 'active' : '') + '">'
      + esc(LOCALIZATIONS[k].name) + '</button>';
  });
  tabs.innerHTML = html;
}

tabs.addEventListener('click', function (e) {
  const b = e.target.closest('button[data-loc]');
  if (!b) return;
  currentLoc = b.dataset.loc;
  localStorage.setItem('loc', currentLoc);
  render();
});
filterEl.addEventListener('input', render);

function moduleTotal(loc, modKey) {
  return allSizes(MODULES[modKey]).reduce(function (a, s) { return a + qty(loc, modKey, s); }, 0);
}

function render() {
  renderTabs();
  renderAuth();
  if (!loaded) { content.innerHTML = '<p class="empty">Загрузка...</p>'; return; }

  const f = filterEl.value.trim().toLowerCase();
  let html = '';

  // Сначала считаем, что вообще есть в наличии
  const hasStock = {};
  let anyStock = false;
  LOCALIZATIONS[currentLoc].modules.forEach(function (mk) {
    hasStock[mk] = moduleTotal(currentLoc, mk) > 0;
    if (hasStock[mk]) anyStock = true;
  });

  if (!canEdit && !anyStock) {
    content.innerHTML = '<p class="empty big">Нет в наличии</p>';
    return;
  }

  LOCALIZATIONS[currentLoc].modules.forEach(function (mk) {
    const m = MODULES[mk];
    const total = moduleTotal(currentLoc, mk);

    if (!canEdit) {
      if (!hasStock[mk]) {
        html += '<section class="mod"><h3>' + esc(m.name) + '</h3><div class="none">Нет в наличии</div></section>';
        return;
      }
      html += '<section class="mod"><h3>' + esc(m.name) + '</h3><div class="sum">Всего: ' + total + '</div><div class="rows">';
      let shown = 0;
      allSizes(m).forEach(function (s) {
        const q = qty(currentLoc, mk, s);
        if (q <= 0) return;
        if (f && !s.toLowerCase().includes(f)) return;
        shown++;
        html += '<div class="row"><span class="size">' + esc(s) + '</span>'
          + '<span class="badge">' + q + '</span></div>';
      });
      html += '</div>';
      if (!shown) html += '<div class="none">Ничего не найдено по запросу</div>';
      html += '</section>';
      return;
    }

    // Режим редактора: видны все размеры каталога
    html += '<section class="mod" data-mcard="' + esc(mk) + '"><h3>' + esc(m.name) + '</h3>'
      + '<div class="sum" data-total="' + esc(mk) + '">Всего: ' + total + '</div>';
    m.groups.forEach(function (g) {
      const sizes = g.sizes.filter(function (s) {
        return !f || s.toLowerCase().includes(f);
      });
      if (!sizes.length) return;
      if (g.name) html += '<div class="group">' + esc(g.name) + '</div>';
      html += '<div class="rows">';
      sizes.forEach(function (s) {
        const q = qty(currentLoc, mk, s);
        html += '<div class="row' + (q ? '' : ' dim') + '"><span class="size">' + esc(s) + '</span>'
          + '<span class="ctl">'
          + '<button type="button" data-act="dec" data-mod="' + esc(mk) + '" data-size="' + esc(s) + '" aria-label="минус">−</button>'
          + '<input type="number" inputmode="numeric" min="0" value="' + q + '" data-mod="' + esc(mk) + '" data-size="' + esc(s) + '">'
          + '<button type="button" data-act="inc" data-mod="' + esc(mk) + '" data-size="' + esc(s) + '" aria-label="плюс">+</button>'
          + '</span></div>';
      });
      html += '</div>';
    });
    html += '</section>';
  });

  content.innerHTML = html;
}

/* Точечное обновление счётчиков без перерисовки (чтобы не сбивался ввод) */
function refreshTotals() {
  document.querySelectorAll('[data-total]').forEach(function (el) {
    const mk = el.dataset.total;
    el.textContent = 'Всего: ' + moduleTotal(currentLoc, mk);
  });
  document.querySelectorAll('#content .row').forEach(function (row) {
    const inp = row.querySelector('input[data-mod]');
    if (inp) row.classList.toggle('dim', qty(currentLoc, inp.dataset.mod, inp.dataset.size) <= 0);
  });
}

/* ================= Редактирование ================= */

content.addEventListener('click', function (e) {
  const b = e.target.closest('button[data-act]');
  if (!b || !canEdit) return;
  const mod = b.dataset.mod, size = b.dataset.size;
  const cur = qty(currentLoc, mod, size);
  const next = b.dataset.act === 'inc' ? cur + 1 : Math.max(0, cur - 1);
  setQty(mod, size, next);
  const inp = content.querySelector('input[data-mod="' + CSS.escape(mod) + '"][data-size="' + CSS.escape(size) + '"]');
  if (inp) inp.value = next;
  refreshTotals();
});

content.addEventListener('change', function (e) {
  if (!e.target.matches('input[type="number"]') || !canEdit) return;
  let v = parseInt(e.target.value, 10);
  if (isNaN(v) || v < 0) v = 0;
  setQty(e.target.dataset.mod, e.target.dataset.size, v);
  e.target.value = v;
  refreshTotals();
});

/* Первый запуск */
renderTabs();
render();
