'use strict';

const EDITOR_EMAIL = 'mokshin10@gmail.com';
const COMMON_DOC = 'common'; // единый склад в Firestore: inventory/common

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
      { name: 'Цементная, Ø9 мм', sizes: cross(['9'], [105, 115, 125, 135, 145, 155, 165], [30, 40, 50, 60]) },
      { name: 'Цементная, Ø10 мм', sizes: cross(['10'], [105, 115, 125, 135, 145, 155, 165], [30, 40, 50, 60]) },
      { name: 'Цементная, Ø11 мм', sizes: cross(['11'], [105, 115, 125, 135, 145, 155, 165], [30, 40, 50, 60]) },
      { name: 'Цементная, Ø12 мм', sizes: cross(['12'], [115, 125, 135, 145, 155, 165], [30, 40, 50, 60]) },
      { name: 'Цементная, Ø13 мм', sizes: cross(['13'], [125, 135, 145, 155, 165], [30, 40, 50, 60]) },
      { name: 'Цементная, Ø14 мм', sizes: cross(['14'], [125, 135, 145, 155, 165], [30, 40, 50, 60]) },
      { name: 'Цементная, Ø15 мм', sizes: cross(['15'], [125, 135, 145, 155, 165], [30, 40, 50, 60]) },
      { name: 'Цементная, Ø16 мм', sizes: cross(['16'], [125, 135, 145, 155, 165], [30, 40, 50, 60]) },
      { name: 'Бесцементная, Ø11–15 мм', sizes: cross(['11', '12', '13', '14', '15'], [100], [30, 40, 50, 60]) }
    ]
  },
  stemCurved: {
    name: 'Ножка интрамедуллярная изогнутая',
    groups: [
      { name: 'Цементная, Ø11 мм', sizes: cross(['11'], [105, 115, 125, 135, 145, 155, 165], [30, 40, 50, 60]) },
      { name: 'Цементная, Ø12 мм', sizes: cross(['12'], [105, 115, 125, 135, 145, 155, 165], [30, 40, 50, 60]) },
      { name: 'Цементная, Ø13 мм', sizes: cross(['13'], [105, 115, 125, 135, 145, 155, 165], [30, 40, 50, 60]) },
      { name: 'Цементная, Ø14 мм', sizes: cross(['14'], [105, 115, 125, 135, 145, 155, 165], [30, 40, 50, 60]) },
      { name: 'Цементная, Ø15 мм', sizes: cross(['15'], [105, 115, 125, 135, 145, 155, 165], [30, 40, 50, 60]) },
      { name: 'Цементная, Ø16 мм', sizes: cross(['16'], [105, 115, 125, 135, 145, 155, 165], [30, 40, 50, 60]) },
      { name: 'Бесцементная, Ø11–15 мм', sizes: cross(['11', '12', '13', '14', '15'], [100], [30, 40, 50, 60]) }
    ]
  }
};

/* ---- Сортировка: d/длина/высота по возрастанию (ножки и всё похожего вида) ---- */

function stemKey(s) {
  const m = /^(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/.exec(String(s));
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}
function sortSizes(arr) {
  return arr
    .map(function (s, i) { return { s: s, k: stemKey(s), i: i }; })
    .sort(function (x, y) {
      if (x.k && y.k) {
        for (let i = 0; i < 3; i++) if (x.k[i] !== y.k[i]) return x.k[i] - y.k[i];
        return x.i - y.i;
      }
      if (x.k) return -1;   // размеры вида d/L/h — вперёд
      if (y.k) return 1;
      return x.i - y.i;     // остальные — в исходном порядке
    })
    .map(function (o) { return o.s; });
}
Object.keys(MODULES).forEach(function (mk) {
  MODULES[mk].groups.forEach(function (g) { g.sizes = sortSizes(g.sizes); });
});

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

let data = {};        // data[mod][size] = количество — ЕДИНЫЙ склад для всех вкладок
let currentLoc = localStorage.getItem('loc') || 'femurProx';
if (!LOCALIZATIONS[currentLoc]) currentLoc = 'femurProx';
let canEdit = false;
let loaded = false;
let migrated = false; // склад собран из старых документов локализаций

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
function qty(mod, size) {
  const m = data[mod];
  return m && m[size] !== undefined ? Number(m[size]) || 0 : 0;
}
function allSizes(mod) {
  return mod.groups.reduce(function (a, g) { return a.concat(g.sizes); }, []);
}

/* ================= Загрузка и сохранение (общий склад) ================= */

db.collection('inventory').onSnapshot(function (snap) {
  const docs = {};
  snap.forEach(function (d) { docs[d.id] = d.data().data || {}; });

  if (docs[COMMON_DOC]) {
    // Основной сценарий: склад лежит в одном документе 'common'
    data = docs[COMMON_DOC];
    migrated = false;
  } else if (Object.keys(docs).length) {
    // Миграция со старой версии (склады по локализациям):
    // по каждой позиции берём максимальное из значений
    data = {};
    Object.keys(docs).forEach(function (id) {
      Object.keys(docs[id]).forEach(function (mk) {
        Object.keys(docs[id][mk]).forEach(function (s) {
          const v = Number(docs[id][mk][s]) || 0;
          if (v > (data[mk] && data[mk][s] || 0)) {
            data[mk] = data[mk] || {};
            data[mk][s] = v;
          }
        });
      });
    });
    migrated = true;
    if (canEdit) saveCommon();
  }

  loaded = true;
  render();
}, function (err) {
  loaded = true;
  toast('Ошибка загрузки: ' + err.code);
  render();
});

let saveTimer = null;
function saveCommon() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(function () {
    db.collection('inventory').doc(COMMON_DOC).set({ data: data })
      .catch(function (e) { toast('Не удалось сохранить: ' + e.code); });
  }, 400);
}

function setQty(mod, size, v) {
  data[mod] = data[mod] || {};
  data[mod][size] = Math.max(0, v);
  saveCommon();
}

function removeSize(mod, size) {
  if (data[mod]) {
    delete data[mod][size];
    saveCommon();
  }
}

/* ================= Авторизация ================= */

function authErr(code) {
  const m = {
    'auth/wrong-password': 'Неверный пароль.',
    'auth/user-not-found': 'Пользователь не найден. Нажмите «Создать аккаунт».',
    'auth/invalid-credential': 'Неверная почта или пароль.',
    'auth/email-already-in-use': 'Аккаунт уже создан — войдите.',
    'auth/weak-password': 'Пароль должен быть не короче 6 символов.',
    'auth/invalid-email': 'Некорректная почта.',
    'auth/operation-not-allowed': 'Вход по почте не включён в Firebase Console.',
    'auth/network-request-failed': 'Нет связи с сервером.'
  };
  return m[code] || 'Ошибка входа: ' + code;
}

function renderAuth() {
  const u = auth.currentUser;
  authBtn.textContent = u ? 'Выйти (' + u.email + ')' : 'Войти редактору';
}

auth.onAuthStateChanged(function (u) {
  canEdit = !!(u && u.email && u.email.toLowerCase() === EDITOR_EMAIL);
  if (canEdit) overlay.classList.remove('show');
  renderAuth();
  render();
  if (canEdit && loaded && migrated) saveCommon(); // зафиксировать миграцию
  if (u) {
    toast(canEdit
      ? 'Вошли как редактор — можно менять количества'
      : 'Вошли как ' + u.email + ' — только просмотр');
  }
});

authBtn.addEventListener('click', function () {
  const u = auth.currentUser;
  if (u) {
    if (canEdit || confirm('Выйти из аккаунта ' + u.email + '?')) {
      auth.signOut();
    }
  } else {
    overlay.classList.add('show');
    authMsg.textContent = '';
  }
});
document.getElementById('btnCancel').onclick = function () { overlay.classList.remove('show'); };
document.getElementById('btnLogin').onclick = function () {
  auth.signInWithEmailAndPassword(
    document.getElementById('emailIn').value.trim(),
    document.getElementById('passIn').value
  ).catch(function (e) { authMsg.textContent = authErr(e.code); });
};
document.getElementById('btnSignup').onclick = function () {
  auth.createUserWithEmailAndPassword(
    document.getElementById('emailIn').value.trim(),
    document.getElementById('passIn').value
  ).catch(function (e) { authMsg.textContent = authErr(e.code); });
};

/* ================= Рендер ================= */

function renderTabs() {
  let h = '';
  Object.keys(LOCALIZATIONS).forEach(function (k) {
    h += '<button data-loc="' + k + '"' + (k === currentLoc ? ' class="active"' : '') + '>'
      + esc(LOCALIZATIONS[k].name) + '</button>';
  });
  tabs.innerHTML = h;
}

tabs.addEventListener('click', function (e) {
  const b = e.target.closest('button');
  if (!b) return;
  currentLoc = b.dataset.loc;
  localStorage.setItem('loc', currentLoc);
  render();
});

function rowHtml(mk, s, q, custom) {
  const cls = q ? 'row' : 'row dim';
  if (canEdit) {
    const del = custom
      ? '<button class="del" data-act="del" data-mod="' + esc(mk) + '" data-size="' + esc(s) + '" title="Удалить размер">✕</button>'
      : '';
    return '<div class="' + cls + '"><span class="size">' + esc(s) + '</span>'
      + '<span class="ctl">'
      + '<button data-act="dec" data-mod="' + esc(mk) + '" data-size="' + esc(s) + '">−</button>'
      + '<input type="number" min="0" inputmode="numeric" value="' + q + '" data-mod="' + esc(mk) + '" data-size="' + esc(s) + '">'
      + '<button data-act="inc" data-mod="' + esc(mk) + '" data-size="' + esc(s) + '">+</button>'
      + del + '</span></div>';
  }
  return '<div class="row"><span class="size">' + esc(s) + '</span>'
    + '<span class="badge' + (q ? '' : ' zero') + '">' + q + '</span></div>';
}

function moduleHtml(mk, mod, f) {
  const stock = data[mk] || {};
  const catalog = allSizes(mod);
  const inCatalog = {};
  catalog.forEach(function (s) { inCatalog[s] = true; });
  const custom = sortSizes(Object.keys(stock).filter(function (s) { return !inCatalog[s]; }));

  let total = 0, shown = false, h = '';
  h += '<section class="mod"><h3>' + esc(mod.name) + '</h3>';

  if (canEdit) {
    // Редактор: видны все размеры каталога + добавленные
    mod.groups.forEach(function (g) {
      let rows = '';
      g.sizes.forEach(function (s) {
        if (f && s.toLowerCase().indexOf(f) === -1) return;
        const q = qty(mk, s);
        total += q;
        rows += rowHtml(mk, s, q, false);
      });
      if (rows) {
        h += (g.name ? '<div class="group">' + esc(g.name) + '</div>' : '') + '<div class="rows">' + rows + '</div>';
        shown = true;
      }
    });
    let crows = '';
    custom.forEach(function (s) {
      if (f && s.toLowerCase().indexOf(f) === -1) return;
      const q = qty(mk, s);
      total += q;
      crows += rowHtml(mk, s, q, true);
    });
    if (crows) {
      h += '<div class="group">Добавленные вручную</div><div class="rows">' + crows + '</div>';
      shown = true;
    }
    h += '<div class="sum">Всего: ' + total + '</div>';
    h += '<div class="addrow">'
      + '<input type="text" placeholder="Новый размер, например φ24-130mm" data-add="' + esc(mk) + '">'
      + '<button data-act="add" data-mod="' + esc(mk) + '">Добавить</button>'
      + '</div>';
    return h + '</section>';
  }

  // Просмотр: только ненулевые размеры
  mod.groups.forEach(function (g) {
    let rows = '';
    g.sizes.forEach(function (s) {
      if (f && s.toLowerCase().indexOf(f) === -1) return;
      const q = qty(mk, s);
      if (q > 0) {
        total += q;
        rows += rowHtml(mk, s, q, false);
      }
    });
    if (rows) {
      h += (g.name ? '<div class="group">' + esc(g.name) + '</div>' : '') + '<div class="rows">' + rows + '</div>';
      shown = true;
    }
  });
  let crows = '';
  custom.forEach(function (s) {
    if (f && s.toLowerCase().indexOf(f) === -1) return;
    const q = qty(mk, s);
    if (q > 0) {
      total += q;
      crows += rowHtml(mk, s, q, false);
    }
  });
  if (crows) {
    h += '<div class="rows">' + crows + '</div>';
    shown = true;
  }

  if (shown) {
    h += '<div class="sum">Всего: ' + total + '</div></section>';
  } else {
    h += '<div class="none">Нет в наличии</div></section>';
  }
  return h;
}

function render() {
  renderTabs();
  if (!loaded) {
    content.innerHTML = '<div class="empty">Загрузка...</div>';
    return;
  }
  const f = filterEl.value.trim().toLowerCase();

  let html = '<div class="modeinfo ' + (canEdit ? 'editor' : 'view') + '">'
    + (canEdit && auth.currentUser
      ? 'Режим редактора — ' + esc(auth.currentUser.email)
      : 'Режим просмотра (редактор не вошёл)')
    + '</div>';

  let any = false;
  LOCALIZATIONS[currentLoc].modules.forEach(function (mk) {
    html += moduleHtml(mk, MODULES[mk], f);
    const stock = data[mk] || {};
    Object.keys(stock).forEach(function (s) {
      if ((Number(stock[s]) || 0) > 0) any = true;
    });
  });

  if (!canEdit && !any) {
    html += '<div class="empty big">Нет в наличии</div>';
  }

  content.innerHTML = html;
}

/* ================= Действия редактора ================= */

content.addEventListener('click', function (e) {
  const b = e.target.closest('button');
  if (!b || !canEdit) return;
  const act = b.dataset.act, mod = b.dataset.mod, size = b.dataset.size;

  if (act === 'inc') {
    setQty(mod, size, qty(mod, size) + 1);
    render();
  } else if (act === 'dec') {
    setQty(mod, size, qty(mod, size) - 1);
    render();
  } else if (act === 'del') {
    if (confirm('Удалить размер ' + size + '?')) {
      removeSize(mod, size);
      render();
    }
  } else if (act === 'add') {
    const inp = b.parentNode.querySelector('input');
    const newSize = inp.value.trim();
    if (!newSize) return;
    if ((data[mod] && data[mod][newSize] !== undefined) || allSizes(MODULES[mod]).indexOf(newSize) !== -1) {
      toast('Такой размер уже есть');
      return;
    }
    setQty(mod, newSize, 0);
    inp.value = '';
    render();
  }
});

content.addEventListener('change', function (e) {
  if (!e.target.matches('input[type=number]') || !canEdit) return;
  let v = parseInt(e.target.value, 10);
  if (isNaN(v) || v < 0) v = 0;
  setQty(e.target.dataset.mod, e.target.dataset.size, v);
  render();
});

content.addEventListener('keydown', function (e) {
  if (e.key === 'Enter' && e.target.matches('.addrow input')) {
    e.preventDefault();
    e.target.parentNode.querySelector('button').click();
  }
});

filterEl.addEventListener('input', render);

/* ================= Старт ================= */

renderTabs();
render();
