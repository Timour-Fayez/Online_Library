var STORAGE_SUFFIX = '_onlineLibrary';

function _tableKey(table) {
  return table + STORAGE_SUFFIX;
}

function _counterKey(table) {
  return 'nextId_' + table + STORAGE_SUFFIX;
}

function _read(table) {
  try {
    var raw = localStorage.getItem(_tableKey(table));
    if (raw === null) return [];
    var data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch (err) {
    return [];
  }
}

function _write(table, rows) {
  try {
    localStorage.setItem(_tableKey(table), JSON.stringify(rows));
    return true;
  } catch (err) {
    return false;
  }
}

function _nextId(table, rows) {
  var maxId = 0;
  rows.forEach(function (row) {
    var n = Number(row.id);
    if (Number.isFinite(n) && n > maxId) maxId = n;
  });
  var counter = 0;
  try {
    counter = parseInt(localStorage.getItem(_counterKey(table)), 10);
  } catch (err) {
    counter = 0;
  }
  if (!Number.isFinite(counter) || counter < 1) counter = 1;
  var id = Math.max(counter, maxId + 1);
  try {
    localStorage.setItem(_counterKey(table), String(id + 1));
  } catch (err) {

  }
  return id;
}

function getAll(table) {
  return _read(table);
}

function getById(table, id) {
  var rows = _read(table);
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i].id) === String(id)) return rows[i];
  }
  return null;
}

function insert(table, record) {
  var rows = _read(table);
  var row = Object.assign({}, record, { id: _nextId(table, rows) });
  rows.push(row);
  return _write(table, rows) ? row : null;
}

function update(table, id, changes) {
  var rows = _read(table);
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i].id) === String(id)) {
      rows[i] = Object.assign({}, rows[i], changes, { id: rows[i].id });
      return _write(table, rows) ? rows[i] : null;
    }
  }
  return null;
}

function remove(table, id) {
  var rows = _read(table);
  var left = rows.filter(function (row) {
    return String(row.id) !== String(id);
  });
  if (left.length === rows.length) return false;
  return _write(table, left);
}

function find(table, predicate) {
  return _read(table).filter(predicate);
}
