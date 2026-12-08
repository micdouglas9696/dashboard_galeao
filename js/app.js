/**
 * SESCINC SBGL Dashboard — Main Application Controller
 * Coordinates navigation, data loading, upload, and chart rendering
 */
(function () {
  'use strict';

  window.SESCINC = window.SESCINC || {};

  /* ── Detail Modal (global function for chart click handlers) ── */
  let activeDetailRecords = [];
  let activeDetailConfig = {};

  function detailValue(value) {
    return value === 0 || value === false ? String(value) : (value == null || value === '' ? '—' : String(value));
  }

  function normalizedSearch(value) {
    return String(value == null ? '' : value).toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  function addDetailField(parent, labelText, value) {
    const field = document.createElement('div');
    field.className = 'detail-record-field';
    const label = document.createElement('span');
    label.className = 'detail-record-label';
    label.textContent = labelText;
    const strong = document.createElement('strong');
    strong.textContent = detailValue(value);
    field.appendChild(label);
    field.appendChild(strong);
    parent.appendChild(field);
  }

  function appendRecordCard(listEl, record, type) {
    const li = document.createElement('li');
    li.className = 'detail-record-card';

    const header = document.createElement('div');
    header.className = 'detail-record-header';
    if (type === 'tr') {
      const cci = document.createElement('span');
      cci.className = 'detail-record-cci';
      cci.textContent = record.cci || 'CCI não informado';
      header.appendChild(cci);
      const vehicle = document.createElement('span');
      vehicle.className = 'detail-record-vehicle';
      vehicle.textContent = 'Viatura: ' + (record.viatura || 'não informada');
      header.appendChild(vehicle);
    } else {
      const name = document.createElement('span');
      name.className = 'detail-record-name';
      name.textContent = detailValue(record.nome);
      header.appendChild(name);

      const identity = document.createElement('span');
      identity.className = 'detail-record-identity';
      identity.textContent = [record.equipe, record.funcao].filter(Boolean).join(' • ') || 'Equipe/função não informadas';
      header.appendChild(identity);
    }

    const badge = document.createElement('span');
    badge.className = 'badge ' + (record.badgeClass || 'badge-muted');
    badge.textContent = detailValue(record.displayResultado || record.resultado || record.status);
    header.appendChild(badge);
    li.appendChild(header);

    const grid = document.createElement('div');
    grid.className = 'detail-record-grid ' + (type === 'taf' ? 'detail-record-grid--taf' : 'detail-record-grid--tpepr');
    if (type === 'taf') {
      addDetailField(grid, 'Mês', record.mes);
      addDetailField(grid, 'Idade', record.idade);
      addDetailField(grid, 'Flexão', record.flexao);
      addDetailField(grid, 'Abdominal', record.abdominal);
      addDetailField(grid, 'Barra', record.barra);
      addDetailField(grid, 'Corrida', record.corrida);
      addDetailField(grid, 'Resultado', record.displayResultado || record.resultado);
      addDetailField(grid, 'Status', record.status === 'nr' ? 'Não Realizado' : (record.status === 'ferias' ? 'Férias' : 'Realizado'));
      addDetailField(grid, 'Motivo', record.motivo);
    } else if (type === 'tpepr') {
      addDetailField(grid, 'Mês', record.mes);
      addDetailField(grid, 'Tempo', record.tempoFormatted);
      addDetailField(grid, 'Resultado', record.displayResultado || record.resultado);
      addDetailField(grid, 'Status', record.status === 'nr' ? 'Não Realizado' : (record.status === 'ferias' ? 'Férias' : 'Realizado'));
      addDetailField(grid, 'Motivo', record.motivo);
    } else {
      addDetailField(grid, 'Período', record.periodo);
      addDetailField(grid, 'Equipe', record.equipe);
      addDetailField(grid, 'Cabeceira', record.cabeceira);
      addDetailField(grid, 'Tempo de resposta', record.tempo);
    }
    li.appendChild(grid);

    if (type === 'tr' && (record.motivo || record.observacao)) {
      const note = document.createElement('div');
      note.className = 'detail-record-observation';
      note.textContent = (record.motivo ? 'Motivo: ' + record.motivo : 'Observação: ' + record.observacao);
      li.appendChild(note);
    }
    listEl.appendChild(li);
  }

  function renderDetailModalRecords(query) {
    const overlay = document.getElementById('detail-modal');
    const countEl = document.getElementById('detail-modal-count');
    const listEl = document.getElementById('detail-modal-list');
    if (!overlay || !countEl || !listEl) return;

    const config = activeDetailConfig;
    const type = config.type || 'plain';
    const records = activeDetailRecords.filter(function (record) {
      if (!query) return true;
      return normalizedSearch(type === 'plain' ? record : [record.nome, record.equipe, record.funcao, record.cci, record.viatura, record.cabeceira, record.periodo].join(' ')).indexOf(query) >= 0;
    });
    const noun = config.singular || 'bombeiro';
    countEl.textContent = records.length + ' ' + noun + (records.length !== 1 ? (config.pluralSuffix || 's') : '');
    listEl.classList.toggle('detail-modal-list--records', type !== 'plain');
    listEl.innerHTML = '';
    if (type === 'plain') {
      records.slice().sort(function (a, b) { return String(a).localeCompare(String(b), 'pt-BR'); }).forEach(function (item) {
        const li = document.createElement('li');
        li.textContent = String(item);
        listEl.appendChild(li);
      });
    } else {
      records.forEach(function (record) { appendRecordCard(listEl, record, type); });
    }
    if (!records.length) {
      const empty = document.createElement('li');
      empty.className = 'detail-modal-empty';
      empty.textContent = query ? 'Nenhum registro corresponde à busca.' : 'Nenhum registro encontrado.';
      listEl.appendChild(empty);
    }
  }

  window.SESCINC.showDetailModal = function (title, items, options) {
    const overlay = document.getElementById('detail-modal');
    const titleEl = document.getElementById('detail-modal-title');
    const searchEl = document.getElementById('detail-modal-search');
    const modalEl = overlay ? overlay.querySelector('.detail-modal') : null;
    if (!overlay || !titleEl) return;

    activeDetailRecords = Array.isArray(items) ? items : [];
    activeDetailConfig = options || {};
    titleEl.textContent = title;
    const isRichDetail = ['tr', 'taf', 'tpepr'].indexOf(activeDetailConfig.type) >= 0;
    if (modalEl) modalEl.classList.toggle('detail-modal--wide', isRichDetail);
    if (searchEl) {
      searchEl.value = '';
      searchEl.style.display = isRichDetail || activeDetailConfig.type !== 'plain' ? '' : 'none';
    }
    renderDetailModalRecords('');

    overlay.style.display = 'flex';
    if (searchEl && isRichDetail) searchEl.focus();
  };

  function setupDetailModal() {
    const overlay = document.getElementById('detail-modal');
    const closeBtn = document.getElementById('detail-modal-close');
    const searchEl = document.getElementById('detail-modal-search');
    if (!overlay) return;
    function close() { overlay.style.display = 'none'; }
    if (closeBtn) closeBtn.addEventListener('click', close);
    if (searchEl) searchEl.addEventListener('input', function () { renderDetailModalRecords(normalizedSearch(searchEl.value.trim())); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && overlay.style.display !== 'none') close(); });
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) close();
    });
  }

  /* ── Constants ── */

  const STORAGE_KEYS = {
    TAF: 'sescinc_taf',
    TPEPR: 'sescinc_tpepr',
    TR: 'sescinc_tr',
    TEORICA: 'sescinc_teorica',
    ACTUATION: 'sescinc_actuation',
    taf: 'sescinc_taf',
    tpepr: 'sescinc_tpepr',
    tr: 'sescinc_tr',
    teorica: 'sescinc_teorica',
    actuation: 'sescinc_actuation'
  };

  const SECTION_TITLES = {
    overview: 'Visão Geral',
    taf: 'TAF',
    tpepr: 'TP-EPR',
    tr: 'Tempo Resposta',
    teorica: 'Avaliação Teórica',
    actuation: 'Atuação SESCINC',
    upload: 'Upload de Planilha',
    manual: 'Entrada Manual'
  };

  let currentSection = 'overview';
  let currentCabeceira = 'all';
  let currentMonthFilters = { overview: ['todos'], taf: ['todos'], tpepr: ['todos'], tr: ['todos'], teorica: ['todos'], actuation: ['todos'] };
  let allData = { taf: [], tpepr: [], tr: [], teorica: [], actuation: [] };

  /* ── Storage helpers ── */

  function loadStorage(key) {
    if (window.SESCINC.Storage && window.SESCINC.Storage.load) {
      return window.SESCINC.Storage.load(key);
    }
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function saveStorage(key, data) {
    if (window.SESCINC.Storage && window.SESCINC.Storage.save) {
      window.SESCINC.Storage.save(key, data);
      return;
    }
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
      console.error('[App] Save error:', e);
    }
  }

  function showToast(msg, type) {
    if (window.SESCINC.Export && window.SESCINC.Export.showToast) {
      window.SESCINC.Export.showToast(msg, type);
    }
  }

  /* ── Data loading ── */

  function loadData() {
    // Check storage version to force re-seed after adding November 2026 TP-EPR data (v18)
    const dbVersion = localStorage.getItem('sescinc_db_version');
    if (dbVersion !== '18') {
      console.log('[App] Local storage outdated. Forcing re-seed to version 18 (official November 2026 TP-EPR data).');
      localStorage.clear();
      localStorage.setItem('sescinc_db_version', '18');
    }

    let tafData = loadStorage(STORAGE_KEYS.TAF);
    let tpeprData = loadStorage(STORAGE_KEYS.TPEPR);
    let trData = loadStorage(STORAGE_KEYS.TR);
    let teoricaData = loadStorage(STORAGE_KEYS.TEORICA);
    let actuationData = loadStorage(STORAGE_KEYS.ACTUATION);

    // Ensure they have 'records' array
    const isTafEmpty = !tafData || !tafData.records || tafData.records.length === 0;
    const isTpeprEmpty = !tpeprData || !tpeprData.records || tpeprData.records.length === 0;
    const isTrEmpty = !trData || !trData.records || trData.records.length === 0;
    const isTeoricaEmpty = !teoricaData || !teoricaData.records || teoricaData.records.length === 0;
    const isActuationEmpty = !actuationData || !actuationData.records || actuationData.records.length === 0;

    if (isTafEmpty || isTpeprEmpty || isTrEmpty || isTeoricaEmpty || isActuationEmpty) {
      console.log('[App] Seeding missing datasets from initial data');
      const seed = window.SESCINC.SeedData || {};
      if (isTafEmpty && seed.taf) { saveStorage(STORAGE_KEYS.TAF, seed.taf); tafData = seed.taf; }
      if (isTpeprEmpty && seed.tpepr) { saveStorage(STORAGE_KEYS.TPEPR, seed.tpepr); tpeprData = seed.tpepr; }
      if (isTrEmpty && seed.tr) { saveStorage(STORAGE_KEYS.TR, seed.tr); trData = seed.tr; }
      if (isTeoricaEmpty && seed.teorica) { saveStorage(STORAGE_KEYS.TEORICA, seed.teorica); teoricaData = seed.teorica; }
      if (isActuationEmpty && seed.actuation) { saveStorage(STORAGE_KEYS.ACTUATION, seed.actuation); actuationData = seed.actuation; }
    }

    allData = {
      taf: (tafData && tafData.records) ? tafData.records.map(function(r) {
        if (!r.mes) r.mes = 'Junho';
        if (r.status === 'nr') {
          r.resultado = 'Não Realizado';
        } else if (r.status === 'ferias') {
          r.resultado = 'Férias';
        } else if (r.resultado) {
          const s = String(r.resultado).trim().toLowerCase();
          if (s === 'satisfatório' || s === 'satisfatorio' || s === 'apto' || s === 'acop - a' || s === 'acop a' || s === 'acop-a') r.resultado = 'ACOP - A';
          else if (s === 'em evolução' || s === 'em evolucao') r.resultado = 'Em evolução';
          else if (s === 'bom' || s === 'insatisfatório' || s === 'insatisfatorio' || s === 'insatisfeita' || s === 'inapto' || s === 'acop - b' || s === 'acop b' || s === 'acop-b') r.resultado = 'ACOP - B';
          else if (s.indexOf('permuta') >= 0 || s === 'nr' || s.indexOf('não realizado') >= 0 || s.indexOf('nao realizado') >= 0) {
            r.resultado = 'Não Realizado';
            r.status = 'nr';
          }
        }
        return r;
      }) : [],
      tpepr: (tpeprData && tpeprData.records) ? tpeprData.records.map(function(r) {
        if (!r.mes) r.mes = 'Junho';
        if (r.status === 'nr') {
          r.resultado = 'Não Realizado';
        } else if (r.status === 'ferias') {
          r.resultado = 'Férias';
        } else if (r.resultado) {
          const s = String(r.resultado).trim().toLowerCase();
          if (s === 'excelente' || s === 'satisfatório' || s === 'satisfatorio' || s === 'acop - a' || s === 'acop a' || s === 'acop-a') r.resultado = 'ACOP - A';
          else if (s === 'bom' || s === 'acop - b' || s === 'acop b' || s === 'acop-b') r.resultado = 'ACOP - B';
          else if (s === 'insatisfatório' || s === 'insatisfatorio' || s === 'ruim' || s === 'insatisfeita' || s === 'em evolução' || s === 'em evolucao') r.resultado = 'Em evolução';
          else if (s.indexOf('permuta') >= 0 || s === 'nr' || s.indexOf('não realizado') >= 0 || s.indexOf('nao realizado') >= 0) {
            r.resultado = 'Não Realizado';
            r.status = 'nr';
          }
        }
        return r;
      }) : [],
      tr: (trData && trData.records) ? trData.records : [],
      teorica: (teoricaData && teoricaData.records) ? teoricaData.records.map(function(r) {
        if (!r.mes) r.mes = 'Junho';
        return r;
      }) : [],
      actuation: (actuationData && actuationData.records) ? actuationData.records : []
    };

    window.SESCINC.AppData = allData;

    // Build colaborador map if possible
    buildColaboradorMap();

    // Update upload timestamps display
    updateUploadTimestamps({
      taf: tafData,
      tpepr: tpeprData,
      tr: trData,
      teorica: teoricaData
    });

    console.log('[App] Data loaded:', {
      taf: allData.taf.length,
      tpepr: allData.tpepr.length,
      tr: allData.tr.length,
      teorica: allData.teorica.length
    });

    return allData;
  }

  function buildColaboradorMap() {
    const map = {};

    // Build from TAF (has equipe + nome)
    allData.taf.forEach(r => {
      if (r.nome && r.equipe) {
        map[r.nome.toLowerCase()] = { equipe: r.equipe, funcao: r.funcao };
      }
    });

    // Build from TPEPR
    allData.tpepr.forEach(r => {
      if (r.nome && r.equipe) {
        map[r.nome.toLowerCase()] = map[r.nome.toLowerCase()] || { equipe: r.equipe, funcao: r.funcao };
      }
    });

    window.SESCINC._colaboradorMap = map;
  }

  function updateUploadTimestamps(datasets) {
    ['taf', 'tpepr', 'tr', 'teorica'].forEach(key => {
      const el = document.getElementById('upload-date-' + key);
      if (el) {
        const ds = datasets[key];
        if (ds && ds.uploadedAt) {
          el.textContent = new Date(ds.uploadedAt).toLocaleDateString('pt-BR') + ' ' +
                           new Date(ds.uploadedAt).toLocaleTimeString('pt-BR');
        } else {
          el.textContent = 'Nenhum dado';
        }
      }
    });
  }

  /* ── Navigation ── */
  function navigate(section) {
    console.log('[App] Navigating to:', section);
    currentSection = section;

    // Update body class for styling section-specific filters
    document.body.setAttribute('data-section', section);

    // Hide all sections and remove active class
    document.querySelectorAll('.dashboard-section').forEach(el => {
      el.classList.remove('active');
      el.style.display = ''; // Clear inline styles
    });

    // Show target section and add active class
    const target = document.getElementById('section-' + section);
    if (target) {
      target.classList.add('active');
    }

    // Update active nav item
    document.querySelectorAll('.nav-item').forEach(item => {
      item.classList.toggle('active', item.dataset.section === section);
    });

    // Update header title
    const headerTitle = document.getElementById('header-section-title');
    if (headerTitle) headerTitle.textContent = SECTION_TITLES[section] || section;

    // Update filters for this section
    if (window.SESCINC.Filters && window.SESCINC.Filters.updateForSection) {
      window.SESCINC.Filters.updateForSection(section);
    }

    // Render charts
    renderSection(section);
  }

  /* ── Rendering ── */

  function renderSection(section) {
    const data = loadData();

    // Get filtered data
    let filtered;
    if (section === 'overview') {
      const Filters = window.SESCINC.Filters;
      let taf = Filters ? Filters.filterRecords(data.taf, 'overview') : data.taf;
      let tpepr = Filters ? Filters.filterRecords(data.tpepr, 'overview') : data.tpepr;
      let tr = Filters ? Filters.filterRecords(data.tr, 'overview') : data.tr;
      let teorica = Filters ? Filters.filterRecords(data.teorica, 'overview') : data.teorica;
      // Apply month filter for overview
      if (currentMonthFilters.overview && !currentMonthFilters.overview.includes('todos')) {
        taf = filterByMonth(taf, 'overview');
        tpepr = filterByMonth(tpepr, 'overview');
        tr = filterByMonth(tr, 'overview');
        teorica = filterByMonth(teorica, 'overview');
      }
      filtered = { taf, tpepr, tr, teorica };
    } else {
      const Filters = window.SESCINC.Filters;
      let sectionData = data[section] || [];
      sectionData = Filters ? Filters.filterRecords(sectionData, section) : sectionData;
      // Apply month filter for TAF, TPEPR, TR and Teorica
      if ((section === 'taf' || section === 'tpepr' || section === 'tr' || section === 'teorica') && currentMonthFilters[section] && !currentMonthFilters[section].includes('todos')) {
        sectionData = filterByMonth(sectionData, section);
      }
      filtered = sectionData;
    }

    const Charts = window.SESCINC.Charts || {};

    switch (section) {
      case 'overview':
        if (Charts.Overview) {
          Charts.Overview.destroy();
          Charts.Overview.render(filtered);
        }
        // Animate KPIs
        animateKPIs('overview');
        break;

      case 'taf':
        if (Charts.TAF) {
          Charts.TAF.destroy();
          Charts.TAF.render(filtered);
        }
        animateKPIs('taf');
        break;

      case 'tpepr':
        if (Charts.TPEPR) {
          Charts.TPEPR.destroy();
          Charts.TPEPR.render(filtered);
        }
        animateKPIs('tpepr');
        break;

      case 'tr':
        if (Charts.TR) {
          Charts.TR.destroy();
          Charts.TR.render(filtered, currentCabeceira);
        }
        animateKPIs('tr');
        break;

      case 'teorica':
        if (Charts.Teorica) {
          Charts.Teorica.destroy();
          Charts.Teorica.render(filtered);
        }
        animateKPIs('teorica');
        break;

      case 'actuation':
        if (window.SESCINC.ActuationCharts) {
          window.SESCINC.ActuationCharts.render(data.actuation);
        }
        break;

      default:
        break;
    }
  }

  function refresh() {
    console.log('[App] Refreshing current section:', currentSection);
    renderSection(currentSection);
  }

  /* ── Number animation ── */

  function animateValue(element, start, end, duration, suffix) {
    if (!element) return;
    if (element._animRafId) {
      cancelAnimationFrame(element._animRafId);
      element._animRafId = null;
    }
    suffix = suffix || '';
    const range = end - start;
    if (range === 0) {
      element.textContent = end + suffix;
      return;
    }

    const startTime = performance.now();
    const isFloat = String(end).includes('.');

    function step(timestamp) {
      const progress = Math.max(0, Math.min((timestamp - startTime) / duration, 1));
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = start + range * eased;

      if (isFloat) {
        element.textContent = current.toFixed(1) + suffix;
      } else {
        element.textContent = Math.round(current) + suffix;
      }

      if (progress < 1) {
        element._animRafId = requestAnimationFrame(step);
      } else {
        element._animRafId = null;
      }
    }

    element._animRafId = requestAnimationFrame(step);
  }

  function animateKPIs(section) {
    const scope = section ? (document.getElementById('section-' + section) || document) : document;
    const kpiValues = scope.querySelectorAll('.kpi-value');

    // Cancel any in-flight animations first so values like 0 or mm:ss are never overwritten
    kpiValues.forEach(el => {
      if (el._animRafId) {
        cancelAnimationFrame(el._animRafId);
        el._animRafId = null;
      }
    });

    // Update progress bars using the final target values before starting count-up
    updateKPIProgressBars(scope);

    kpiValues.forEach(el => {
      const text = el.textContent.trim();
      if (text.includes(':')) return; // Preserve formatted durations such as "02:02"
      const suffix = text.includes('%') ? '%' : '';
      const numStr = text.replace('%', '').replace(',', '.');
      const num = parseFloat(numStr);
      if (!isNaN(num) && num > 0) {
        animateValue(el, 0, num, 800, suffix);
      }
    });
  }

  function injectKPIProgressBars() {
    document.querySelectorAll('.kpi-card').forEach(card => {
      if (!card.querySelector('.kpi-progress')) {
        const progress = document.createElement('div');
        progress.className = 'kpi-progress';
        const progressBar = document.createElement('div');
        progressBar.className = 'kpi-progress-bar';
        progress.appendChild(progressBar);
        card.appendChild(progress);
      }
    });
  }

  function updateKPIProgressBars(scope) {
    (scope || document).querySelectorAll('.kpi-card').forEach(card => {
      const valEl = card.querySelector('.kpi-value');
      const bar = card.querySelector('.kpi-progress-bar');
      if (!valEl || !bar) return;
      
      const text = valEl.textContent.trim();
      if (text === '—' || text === '0' || text === '0%' || text.includes(':')) {
        bar.style.width = '0%';
        return;
      }
      
      const parentGrid = card.parentElement;
      let pct = 0;
      
      if (text.includes('%')) {
        pct = parseFloat(text.replace('%', ''));
      } else {
        const num = parseFloat(text.replace(',', '.'));
        if (!isNaN(num)) {
          if (card.id.includes('teo') || card.id.includes('teorica')) {
            if (num <= 100) pct = num;
          } else {
            const totalEl = parentGrid.querySelector('[id$="-total"] .kpi-value');
            if (totalEl) {
              const totalText = totalEl.textContent.trim();
              const total = parseFloat(totalText);
              if (total > 0) {
                pct = (num / total) * 100;
              } else {
                pct = Math.min((num / 100) * 100, 100);
              }
            } else {
              pct = Math.min((num / 100) * 100, 100);
            }
          }
        }
      }
      
      // Color scheme customization
      if (card.id.includes('insat') || card.id.includes('ruim')) {
        bar.style.background = 'var(--accent-red)';
        bar.style.boxShadow = '0 0 8px var(--accent-red)';
      } else if (card.id.includes('sat') || card.id.includes('exc') || card.id.includes('meta')) {
        bar.style.background = 'var(--accent-green)';
        bar.style.boxShadow = '0 0 8px var(--accent-green)';
      } else if (card.id.includes('bom')) {
        bar.style.background = 'var(--accent-amber)';
        bar.style.boxShadow = '0 0 8px var(--accent-amber)';
      } else {
        bar.style.background = 'linear-gradient(90deg, var(--accent-blue), var(--accent-cyan))';
        bar.style.boxShadow = '0 0 8px var(--accent-cyan)';
      }
      
      if (!isNaN(pct)) {
        bar.style.width = Math.min(Math.max(pct, 0), 100) + '%';
      }
    });
  }

  function setupRealtimeClock() {
    const clock = document.getElementById('realtime-clock');
    if (!clock) return;
    function update() {
      const now = new Date();
      const dateStr = now.toLocaleDateString('pt-BR');
      const timeStr = now.toLocaleTimeString('pt-BR');
      clock.textContent = `${dateStr} ${timeStr}`;
    }
    update();
    setInterval(update, 1000);
  }

  /* ── Upload handling ── */

  function setupUpload() {
    const dropZone = document.getElementById('upload-drop-zone');
    const fileInput = document.getElementById('upload-file-input');
    const confirmBtn = document.getElementById('upload-confirm');
    const cancelBtn = document.getElementById('upload-cancel');

    if (dropZone) {
      dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropZone.classList.add('drag-over');
      });

      dropZone.addEventListener('dragleave', (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropZone.classList.remove('drag-over');
      });

      dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropZone.classList.remove('drag-over');
        const files = e.dataTransfer.files;
        if (files.length) handleUploadFile(files[0]);
      });

      dropZone.addEventListener('click', () => {
        if (fileInput) fileInput.click();
      });
    }

    if (fileInput) {
      fileInput.addEventListener('change', (e) => {
        if (e.target.files.length) handleUploadFile(e.target.files[0]);
      });
    }

    if (confirmBtn) {
      confirmBtn.addEventListener('click', confirmUpload);
    }

    if (cancelBtn) {
      cancelBtn.addEventListener('click', cancelUpload);
    }
  }

  let pendingUpload = null;

  function handleUploadFile(file) {
    console.log('[App] Processing upload file:', file.name);

    if (typeof XLSX === 'undefined') {
      showToast('Biblioteca XLSX não está carregada.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = function (e) {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });

        // Detect type
        let detectedType = null;
        if (window.SESCINC.Parsers && window.SESCINC.Parsers.detectType) {
          detectedType = window.SESCINC.Parsers.detectType(workbook);
        }

        const typeLabel = document.getElementById('upload-type-label');
        if (typeLabel) {
          const typeNames = { taf: 'TAF', tpepr: 'TP-EPR', tr: 'TR', teorica: 'Teórica' };
          typeLabel.textContent = detectedType
            ? `Tipo detectado: ${typeNames[detectedType] || detectedType}`
            : 'Tipo não identificado';
          typeLabel.className = detectedType ? 'upload-type-detected' : 'upload-type-unknown';
        }

        if (!detectedType) {
          showToast('Não foi possível identificar o tipo da planilha.', 'error');
          return;
        }

        // Parse data
        let parsed = null;
        if (window.SESCINC.Parsers) {
          const parserMap = {
            taf: (wb, fName) => {
              const recs = window.SESCINC.Parsers.TAF ? window.SESCINC.Parsers.TAF.parse(wb, fName) : [];
              return { records: recs };
            },
            tpepr: (wb, fName) => {
              const recs = window.SESCINC.Parsers.TPEPR ? window.SESCINC.Parsers.TPEPR.parse(wb, fName) : [];
              return { records: recs };
            },
            tr: (wb, fName) => {
              const recs = window.SESCINC.Parsers.TR ? window.SESCINC.Parsers.TR.parse(wb, fName) : [];
              return { records: recs };
            },
            teorica: (wb, fName) => {
              const recs = window.SESCINC.Parsers.Teorica ? window.SESCINC.Parsers.Teorica.parse(wb, null, fName) : [];
              return { records: recs };
            }
          };
          const parser = parserMap[detectedType];
          if (parser) parsed = parser(workbook, file.name);
        }

        if (!parsed || !parsed.records || !parsed.records.length) {
          showToast('Nenhum registro encontrado na planilha.', 'error');
          return;
        }

        // Store pending
        pendingUpload = {
          type: detectedType,
          data: parsed,
          fileName: file.name
        };

        // Show preview
        showUploadPreview(pendingUpload);

      } catch (err) {
        console.error('[App] Upload parse error:', err);
        showToast('Erro ao processar a planilha: ' + err.message, 'error');
      }
    };

    reader.readAsArrayBuffer(file);
  }

  function showUploadPreview(upload) {
    const preview = document.getElementById('upload-preview');
    if (!preview) return;

    const typeNames = { taf: 'TAF', tpepr: 'TP-EPR', tr: 'TR', teorica: 'Teórica' };
    const records = upload.data.records;

    let sampleHtml = '';
    const sampleRecords = records.slice(0, 3);

    if (upload.type === 'taf') {
      sampleHtml = sampleRecords.map(r =>
        `<div class="preview-record">${r.nome} — ${r.equipe} — ${r.resultado}</div>`
      ).join('');
    } else if (upload.type === 'tpepr') {
      sampleHtml = sampleRecords.map(r =>
        `<div class="preview-record">${r.nome} — ${r.equipe} — ${r.tempoFormatted} — ${r.resultado}</div>`
      ).join('');
    } else if (upload.type === 'tr') {
      sampleHtml = sampleRecords.map(r =>
        `<div class="preview-record">${r.cabeceira || '—'} — ${r.equipe} — ${r.mes} — ${r.cci} — ${r.tempoFormatted}</div>`
      ).join('');
    } else if (upload.type === 'teorica') {
      sampleHtml = sampleRecords.map(r =>
        `<div class="preview-record">${r.nome} — ${r.funcao} — Nota: ${r.nota}</div>`
      ).join('');
    }

    preview.innerHTML = `
      <div class="preview-header">
        <h4>Pré-visualização — ${typeNames[upload.type]}</h4>
        <p class="text-muted">${records.length} registros encontrados em "${upload.fileName}"</p>
      </div>
      <div class="preview-sample">
        <p class="text-muted text-sm">Amostra:</p>
        ${sampleHtml}
        ${records.length > 3 ? `<p class="text-muted text-sm">... e mais ${records.length - 3} registros</p>` : ''}
      </div>
    `;
    preview.style.display = '';

    const confirmBtn = document.getElementById('upload-confirm');
    const cancelBtn = document.getElementById('upload-cancel');
    if (confirmBtn) confirmBtn.style.display = '';
    if (cancelBtn) cancelBtn.style.display = '';
  }

  function confirmUpload() {
    if (!pendingUpload) return;

    const { type, data } = pendingUpload;
    const storageKey = STORAGE_KEYS[type.toUpperCase()] || STORAGE_KEYS[type];
    if (!storageKey) {
      showToast('Erro interno: chave de armazenamento não encontrada.', 'error');
      return;
    }

    // Enrich teórica with equipe data from colaborador map
    if (type === 'teorica' && window.SESCINC._colaboradorMap) {
      const map = window.SESCINC._colaboradorMap;
      data.records.forEach(r => {
        if (!r.equipe && r.nome) {
          const info = map[r.nome.toLowerCase()];
          if (info) {
            r.equipe = info.equipe;
            if (!r.funcao && info.funcao) r.funcao = info.funcao;
          }
        }
      });
    }

    data.uploadedAt = new Date().toISOString();
    saveStorage(storageKey, data);

    console.log('[App] Upload confirmed:', type, data.records.length, 'records');
    showToast(`${data.records.length} registros importados com sucesso!`, 'success');

    // Clean up preview
    cancelUpload();

    // Navigate to that section's dashboard
    const sectionMap = { taf: 'taf', tpepr: 'tpepr', tr: 'tr', teorica: 'teorica' };
    navigate(sectionMap[type] || 'overview');
  }

  function cancelUpload() {
    pendingUpload = null;
    const preview = document.getElementById('upload-preview');
    if (preview) { preview.innerHTML = ''; preview.style.display = 'none'; }

    const confirmBtn = document.getElementById('upload-confirm');
    const cancelBtn = document.getElementById('upload-cancel');
    if (confirmBtn) confirmBtn.style.display = 'none';
    if (cancelBtn) cancelBtn.style.display = 'none';

    const typeLabel = document.getElementById('upload-type-label');
    if (typeLabel) { typeLabel.textContent = ''; typeLabel.className = ''; }

    const fileInput = document.getElementById('upload-file-input');
    if (fileInput) fileInput.value = '';
  }

  /* ── Sidebar ── */

  function setupSidebar() {
    // Nav items
    document.querySelectorAll('.nav-item').forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        const section = item.dataset.section;
        if (section) navigate(section);
      });
    });

    // Sidebar toggle
    const toggleBtn = document.getElementById('sidebar-toggle');
    const sidebar = document.getElementById('sidebar');
    if (toggleBtn && sidebar) {
      toggleBtn.addEventListener('click', () => {
        sidebar.classList.toggle('collapsed');
      });
    }
  }

  /* ── Export buttons ── */

  function setupExportButtons() {
    document.querySelectorAll('.btn-export-pdf').forEach(btn => {
      btn.addEventListener('click', () => {
        const sectionId = 'section-' + currentSection;
        if (window.SESCINC.Export) window.SESCINC.Export.toPDF(sectionId);
      });
    });

    document.querySelectorAll('.btn-export-png').forEach(btn => {
      btn.addEventListener('click', () => {
        const sectionId = 'section-' + currentSection;
        if (window.SESCINC.Export) window.SESCINC.Export.toPNG(sectionId);
      });
    });
  }

  /* ── Cabeceira tabs ── */

  function setupCabeceiraTabs() {
    document.querySelectorAll('.cabeceira-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.cabeceira-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        currentCabeceira = tab.dataset.cabeceira || 'all';

        if (currentSection === 'tr') {
          renderSection('tr');
        }
      });
    });
  }

  /* ── TR Equipe tabs ── */

  function setupTrEquipeTabs() {
    document.querySelectorAll('.tr-equipe-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.tr-equipe-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        const equipe = tab.dataset.equipe || 'todas';

        // Sincronizar com os checkboxes do painel de filtros lateral
        const container = document.getElementById('filter-equipe-list');
        if (container) {
          const checkboxes = container.querySelectorAll('input[type="checkbox"]');
          checkboxes.forEach(cb => {
            if (equipe === 'todas') {
              cb.checked = true;
            } else {
              cb.checked = (cb.value === equipe);
            }
          });
        }

        // Executar a aplicação de filtros
        if (window.SESCINC.Filters && window.SESCINC.Filters.apply) {
          window.SESCINC.Filters.apply();
        }
      });
    });
  }

  function syncTrEquipeTabs(selectedEquipes) {
    const tabs = document.querySelectorAll('.tr-equipe-tab');
    if (!tabs.length) return;

    tabs.forEach(tab => {
      const eq = tab.dataset.equipe;
      if (eq === 'todas') {
        const allChecked = selectedEquipes.length === 5; // ALFA, BRAVO, CHARLIE, DELTA, FOLGUISTA
        if (allChecked) {
          tab.classList.add('active');
        } else {
          tab.classList.remove('active');
        }
      } else {
        if (selectedEquipes.length === 1 && selectedEquipes[0] === eq) {
          tab.classList.add('active');
        } else {
          tab.classList.remove('active');
        }
      }
    });
  }

  /* ── Month filter tabs ── */

  function setupMonthFilters() {
    document.addEventListener('click', function (e) {
      const tab = e.target.closest('.month-tab');
      if (!tab) return;

      const section = tab.dataset.section;
      const month = tab.dataset.month; // e.g. 'Janeiro' or 'todos'
      if (!section || !month) return;

      const container = tab.closest('.month-filter-container');
      if (!container) return;

      // Ensure currentMonthFilters[section] is initialized as array
      if (!Array.isArray(currentMonthFilters[section])) {
        currentMonthFilters[section] = [currentMonthFilters[section] || 'todos'];
      }

      let selected = currentMonthFilters[section];

      if (month === 'todos') {
        // Toggle on "Todos", toggle off everything else
        container.querySelectorAll('.month-tab').forEach(t => {
          if (t.dataset.month === 'todos') t.classList.add('active');
          else t.classList.remove('active');
        });
        currentMonthFilters[section] = ['todos'];
      } else {
        // Toggle the clicked month
        if (selected.includes('todos')) {
          // If "Todos" was active, remove it and add this month
          selected = [month];
          const todosTab = container.querySelector('.month-tab[data-month="todos"]');
          if (todosTab) todosTab.classList.remove('active');
          tab.classList.add('active');
        } else {
          // Toggle month in array
          const idx = selected.indexOf(month);
          if (idx >= 0) {
            selected.splice(idx, 1);
            tab.classList.remove('active');
          } else {
            selected.push(month);
            tab.classList.add('active');
          }
        }

        // If no months are active, fallback to "Todos"
        if (selected.length === 0) {
          selected = ['todos'];
          const todosTab = container.querySelector('.month-tab[data-month="todos"]');
          if (todosTab) todosTab.classList.add('active');
        }
        currentMonthFilters[section] = selected;
      }

      // Sync TR month tabs with the sidebar checkbox group
      if (section === 'tr') {
        const checkboxContainer = document.getElementById('filter-mes-list');
        if (checkboxContainer) {
          const checkboxes = checkboxContainer.querySelectorAll('input[type="checkbox"]');
          checkboxes.forEach(cb => {
            if (currentMonthFilters.tr.includes('todos')) {
              cb.checked = true;
            } else {
              cb.checked = currentMonthFilters.tr.includes(cb.value);
            }
          });

          if (window.SESCINC.Filters && window.SESCINC.Filters.apply) {
            window.SESCINC.Filters.apply();
            return;
          }
        }
      }

      renderSection(currentSection);
    });
  }

  function syncTrMonthTabs(selectedMonths) {
    const trFilterContainer = document.getElementById('tr-month-filter');
    if (!trFilterContainer) return;

    const MONTHS_LIST = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
    const allChecked = selectedMonths.length === 0 || selectedMonths.length === MONTHS_LIST.length;

    trFilterContainer.querySelectorAll('.month-tab').forEach(tab => {
      const m = tab.dataset.month;
      if (m === 'todos') {
        if (allChecked) tab.classList.add('active');
        else tab.classList.remove('active');
      } else {
        if (!allChecked && selectedMonths.includes(m)) {
          tab.classList.add('active');
        } else {
          tab.classList.remove('active');
        }
      }
    });

    currentMonthFilters.tr = allChecked ? ['todos'] : selectedMonths;
  }

  function filterByMonth(records, section) {
    const months = currentMonthFilters[section];
    const isTodos = !months || !months.length || months.includes('todos');

    const MONTHS_MAP = {
      'Janeiro': 0, 'Fevereiro': 1, 'Março': 2, 'Abril': 3,
      'Maio': 4, 'Junho': 5, 'Julho': 6, 'Agosto': 7,
      'Setembro': 8, 'Outubro': 9, 'Novembro': 10, 'Dezembro': 11
    };
    
    let filtered = records;

    if (!isTodos) {
      const targetIndices = months.map(m => MONTHS_MAP[m]).filter(idx => idx !== undefined);
      filtered = records.filter(r => {
        if (r.mes && months.includes(r.mes)) return true;
        if (r.mesIndex !== undefined && targetIndices.includes(r.mesIndex)) return true;
        if (r.mes && months.map(m => m.toLowerCase()).includes(r.mes.toLowerCase())) return true;
        return false;
      });
    }

    // Deduplicate records that have a 'nome' property (individuals)
    // We only want to count each person once (their most recent record in the selection)
    if (filtered.length > 0 && filtered[0].nome !== undefined) {
      const latestByName = {};
      
      filtered.forEach(r => {
        const name = (r.nome || '').trim().toUpperCase();
        if (!name) return;
        
        const rMonthStr = r.mes || 'Janeiro';
        const rMonthIdx = MONTHS_MAP[rMonthStr] !== undefined ? MONTHS_MAP[rMonthStr] : -1;
        
        if (!latestByName[name]) {
          latestByName[name] = { record: r, monthIdx: rMonthIdx };
        } else {
          // Keep the one with the highest month index
          if (rMonthIdx > latestByName[name].monthIdx) {
            latestByName[name] = { record: r, monthIdx: rMonthIdx };
          }
        }
      });
      
      return Object.values(latestByName).map(item => item.record);
    }

    return filtered;
  }

  /* ── Age chart expand / collapse ── */

  function setupAgeExpandCollapse() {
    const expandBtn = document.getElementById('btn-expand-age');
    const collapseBtn = document.getElementById('btn-collapse-age');
    const detailCard = document.getElementById('tafIdadeDetailCard');

    if (expandBtn && detailCard) {
      expandBtn.addEventListener('click', function () {
        detailCard.style.display = '';
        detailCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    if (collapseBtn && detailCard) {
      collapseBtn.addEventListener('click', function () {
        detailCard.style.display = 'none';
      });
    }
  }

  /* ── Theme Switcher (#DFEEEE Light Mode / Dark Mode) ── */

  function initTheme() {
    const savedTheme = localStorage.getItem('sescinc_theme') || 'light';
    applyTheme(savedTheme);

    const toggleBtn = document.getElementById('theme-toggle-btn');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', function () {
        const current = document.documentElement.getAttribute('data-theme') || 'light';
        const next = current === 'light' ? 'dark' : 'light';
        applyTheme(next);
      });
    }
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('sescinc_theme', theme);

    if (typeof Chart !== 'undefined') {
      const isDark = theme !== 'light';
      Chart.defaults.color = isDark ? '#9ca3af' : '#475569';
      Chart.defaults.borderColor = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)';
    }

    const toggleBtn = document.getElementById('theme-toggle-btn');
    if (toggleBtn) {
      const icon = toggleBtn.querySelector('.theme-icon');
      const label = toggleBtn.querySelector('.theme-label');
      if (theme === 'light') {
        if (icon) icon.textContent = '🌙';
        if (label) label.textContent = 'Modo Escuro';
      } else {
        if (icon) icon.textContent = '☀️';
        if (label) label.textContent = 'Modo Claro';
      }
    }

    if (typeof renderSection === 'function' && currentSection) {
      renderSection(currentSection);
    }
  }

  /* ── Init ── */

  function init() {
    console.log('[App] ═══════════════════════════════════════');
    console.log('[App] SESCINC SBGL Dashboard — Initializing');
    console.log('[App] ═══════════════════════════════════════');

    // Initialize Theme Switcher
    initTheme();

    // Set Chart.js defaults
    if (typeof Chart !== 'undefined') {
      Chart.defaults.color = '#94a3b8';
      Chart.defaults.borderColor = 'rgba(255,255,255,0.08)';
      Chart.defaults.font.family = 'Inter';
      console.log('[App] Chart.js defaults configured');
    }

    // Initialize sub-modules
    if (window.SESCINC.Filters) {
      window.SESCINC.Filters.init();
      console.log('[App] Filters initialized');
    }

    if (window.SESCINC.ManualEntry) {
      window.SESCINC.ManualEntry.init();
      console.log('[App] ManualEntry initialized');
    }

    // Setup UI event handlers
    setupSidebar();
    setupUpload();
    setupExportButtons();
    setupCabeceiraTabs();
    setupTrEquipeTabs();
    setupMonthFilters();
    setupDetailModal();
    setupAgeExpandCollapse();

    // Hook up reset database button
    const resetBtn = document.getElementById('btn-reset-db');
    if (resetBtn) {
      resetBtn.addEventListener('click', (e) => {
        e.preventDefault();
        if (confirm('Tem certeza de que deseja resetar todo o sistema e recarregar os dados das planilhas originais?')) {
          localStorage.clear();
          location.reload();
        }
      });
    }

    // Inject high-tech telemetry elements
    injectKPIProgressBars();
    setupRealtimeClock();

    // Load data and render default section
    loadData();
    navigate('overview');

    console.log('[App] Dashboard ready');
  }

  function setMonthFilter(section, month) {
    currentMonthFilters[section] = month;
  }

  /* ── Expose public API ── */

  window.SESCINC.App = {
    init,
    navigate,
    refresh,
    loadData,
    setMonthFilter,
    syncTrEquipeTabs,
    syncTrMonthTabs
  };

  // Auto-init when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    // Small delay to ensure all other modules are loaded
    setTimeout(init, 0);
  }
})();
