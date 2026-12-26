(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };

  var SAMPLE = [
    'Unnamed: 0,name,city,orders',
    '0,Ana,Lisbon,12',
    '1,Ben,Berlin,7',
    '2,Cara,Milan,19',
    '3,Dan,Rome,4'
  ].join('\n');

  var state = { rows: null, output: null, fileName: 'data.csv', chosen: [] };

  function toCSV(rows) {
    return '\uFEFF' + rows.map(function (row) {
      return row.map(function (cell) {
        var s = String(cell == null ? '' : cell);
        return /[",\r\n]/.test(s) || /^[+=@]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }).join(',');
    }).join('\r\n') + '\r\n';
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function load(text, name) {
    var rows = INDEXDROP.parseCsv(text);
    if (!rows.length) { alert('That file is empty.'); return; }
    state.rows = rows;
    if (name) state.fileName = name;
    var junk = INDEXDROP.findJunk(rows);
    state.chosen = junk.filter(function (item) { return item.sure; })
      .map(function (item) { return item.column; });
    buildControls(junk);
    $('workspace').classList.remove('hidden');
    $('result').classList.remove('hidden');
    render();
    $('workspace').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function buildControls(junk) {
    var head = INDEXDROP.headerNames(state.rows);
    var box = $('columns');
    box.innerHTML = '';
    head.forEach(function (name, index) {
      var found = junk.filter(function (item) { return item.column === index; })[0];
      var label = document.createElement('label');
      label.className = 'inline';
      label.innerHTML = '<input type="checkbox" value="' + index + '"' +
        (state.chosen.indexOf(index) > -1 ? ' checked' : '') + '> ' + escapeHtml(name) +
        (found ? ' <span class="muted small">(' + escapeHtml(found.reason) + ')</span>' : '');
      box.appendChild(label);
    });
    $('nothing').classList.toggle('hidden', junk.length > 0);
  }

  function render() {
    if (!state.rows) return;
    var out = INDEXDROP.dropColumns(state.rows, state.chosen);
    if (out.reason) {
      $('summary').innerHTML = '<span class="warn">' + escapeHtml(out.reason) + '</span>';
      $('preview').innerHTML = '';
      $('download').disabled = true;
      state.output = null;
      return;
    }

    var columnCount = INDEXDROP.headerNames(state.rows).length;
    var summary = 'Kept <span class="count">' + out.keptColumns + '</span> of <span class="count">' +
      columnCount + '</span> ' + (columnCount === 1 ? 'column' : 'columns');
    if (out.dropped.length) {
      summary += ', dropping ' + out.dropped.map(function (name) { return '<span class="mono">' + escapeHtml(name) + '</span>'; }).join(', ') + '.';
    } else {
      summary += ', dropping nothing.';
    }
    $('summary').innerHTML = summary;

    var rows = out.rows;
    var html = '<tr>' + (rows[0] || []).map(function (name) { return '<th>' + escapeHtml(name) + '</th>'; }).join('') + '</tr>';
    var limit = Math.min(rows.length, 11);
    for (var r = 1; r < limit; r++) {
      html += '<tr>' + rows[r].map(function (cell) { return '<td class="mono">' + escapeHtml(cell) + '</td>'; }).join('') + '</tr>';
    }
    $('preview').innerHTML = html;
    $('more').textContent = rows.length > limit ? 'Showing the first ' + (limit - 1) + ' rows. The download has all of them.' : '';
    state.output = toCSV(rows);
    $('download').disabled = false;
  }

  // Reads a file as text. UTF-8 first, and only when the bytes are not valid UTF-8 does it
  // fall back: Windows-1256 when the high bytes look Arabic, Windows-1252 otherwise.
  // Reads a file as text. The sniffing lives in core.js so it can be tested: UTF-8
  // first, then the UTF-16 byte order marks Excel writes, then the code-page guess.
  function readFileText(file, done) {
    var reader = new FileReader();
    reader.onload = function () {
      var result = INDEXDROP.decodeBytes(new Uint8Array(reader.result));
      done(result.text, result.encoding);
    };
    reader.readAsArrayBuffer(file);
  }

  function showEncoding(encoding) {
    var note = $('encoding-note');
    if (!note) return;
    if (encoding === 'utf-8') {
      note.textContent = '';
      note.classList.add('hidden');
      return;
    }
    note.textContent = 'Read as ' + encoding + '. If the text looks wrong, save the file as CSV UTF-8 and load it again.';
    note.classList.remove('hidden');
  }

  $('drop').addEventListener('click', function () { $('file').click(); });
  $('drop').addEventListener('dragover', function (e) { e.preventDefault(); $('drop').classList.add('hot'); });
  $('drop').addEventListener('dragleave', function () { $('drop').classList.remove('hot'); });
  $('drop').addEventListener('drop', function (e) {
    e.preventDefault();
    $('drop').classList.remove('hot');
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      var file = e.dataTransfer.files[0];
      readFileText(file, function (text, encoding) { showEncoding(encoding); load(text, file.name); });
    }
  });
  $('file').addEventListener('change', function () {
    if (!this.files || !this.files[0]) return;
    var file = this.files[0];
    readFileText(file, function (text, encoding) { showEncoding(encoding); load(text, file.name); });
  });
  $('sample').addEventListener('click', function () { load(SAMPLE, 'sample-export.csv'); });
  $('paste-toggle').addEventListener('click', function () { $('paste-wrap').classList.toggle('hidden'); });
  $('paste-go').addEventListener('click', function () {
    if (!$('paste').value.trim()) return;
    load($('paste').value, 'pasted.csv');
  });
  $('columns').addEventListener('change', function () {
    state.chosen = Array.prototype.slice.call($('columns').querySelectorAll('input:checked'))
      .map(function (input) { return Number(input.value); });
    render();
  });

  $('download').addEventListener('click', function () {
    if (!state.output) return;
    var blob = new Blob([state.output], { type: 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = state.fileName.replace(/\.(csv|txt)$/i, '') + '-no-index.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  });

  $('reset').addEventListener('click', function () {
    state.rows = null;
    state.output = null;
    state.chosen = [];
    $('workspace').classList.add('hidden');
    $('result').classList.add('hidden');
    $('paste').value = '';
    $('file').value = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
})();
