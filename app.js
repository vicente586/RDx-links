const DEFAULT_PRODUCT_ORDER = ['Rutas', 'Vitrinas', 'Estaciones', 'Contenidos'];
const DEFAULT_REGION_ORDER = ['Araucanía', 'Magallanes', 'Santiago', 'Norte'];

const PRODUCT_ICONS = {
  Rutas: '<svg viewBox="0 0 24 24" class="h-4 w-4"><path d="M3 17l4-8 4 4 4-6 4 10" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path></svg>',
  Vitrinas: '<svg viewBox="0 0 24 24" class="h-4 w-4"><rect x="2" y="7" width="20" height="14" rx="2" stroke="currentColor" fill="none" stroke-width="1.8"></rect><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path></svg>',
  Estaciones: '<svg viewBox="0 0 24 24" class="h-4 w-4"><circle cx="12" cy="12" r="3" stroke="currentColor" fill="none" stroke-width="1.8"></circle><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path></svg>',
  Contenidos: '<svg viewBox="0 0 24 24" class="h-4 w-4"><rect x="2" y="3" width="20" height="14" rx="2" stroke="currentColor" fill="none" stroke-width="1.8"></rect><path d="M8 21h8M12 17v4" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path></svg>',
};

const ACTION_ICONS = {
  up: '<svg viewBox="0 0 24 24" class="h-3.5 w-3.5"><path d="M12 5l-5 5M12 5l5 5M12 5v14" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path></svg>',
  down: '<svg viewBox="0 0 24 24" class="h-3.5 w-3.5"><path d="M12 19l-5-5M12 19l5-5M12 5v14" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path></svg>',
  left: '<svg viewBox="0 0 24 24" class="h-3.5 w-3.5"><path d="M5 12l5-5M5 12l5 5M5 12h14" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path></svg>',
  right: '<svg viewBox="0 0 24 24" class="h-3.5 w-3.5"><path d="M19 12l-5-5M19 12l-5 5M5 12h14" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path></svg>',
  plus: '<svg viewBox="0 0 24 24" class="h-3.5 w-3.5"><path d="M12 5v14M5 12h14" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path></svg>',
  trash: '<svg viewBox="0 0 24 24" class="h-3.5 w-3.5"><path d="M4 7h16M10 11v6M14 11v6M9 7V5h6v2m-7 0l1 12h6l1-12" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path></svg>',
  edit: '<svg viewBox="0 0 24 24" class="h-3.5 w-3.5"><path d="M4 20h4l10-10a1.7 1.7 0 0 0 0-2.4l-1.6-1.6a1.7 1.7 0 0 0-2.4 0L4 16v4zM13 7l4 4" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path></svg>',
};

const app = document.getElementById('app');
const status = document.getElementById('status');
const updated = document.getElementById('updated');
const editActions = document.getElementById('edit-actions');
const buttons = {
  edit: document.getElementById('btn-edit'),
  save: document.getElementById('btn-save'),
  cancel: document.getElementById('btn-cancel'),
};
const modal = {
  root: document.getElementById('modal'),
  title: document.getElementById('modal-title'),
  subtitle: document.getElementById('modal-subtitle'),
  name: document.getElementById('modal-name'),
  url: document.getElementById('modal-url'),
  save: document.getElementById('modal-save'),
  cancel: document.getElementById('modal-cancel'),
  del: document.getElementById('modal-delete'),
};

let state = {};
let productOrder = [...DEFAULT_PRODUCT_ORDER];
let regionOrderByProduct = {};
let updatedAt = '';
let editMode = false;
let modalState = null;

const esc = (s) => String(s)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const setStatus = (text) => {
  status.textContent = text;
};

const normalizeLinks = (list) => (Array.isArray(list) ? list : [])
  .map((item) => ({ name: String(item && item.name || '').trim(), url: String(item && item.url || '').trim() }))
  .filter((item) => item.name && item.url);

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function formatDate(iso) {
  if (!iso) return '-';
  const date = new Date(`${iso}T00:00:00`);
  return new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
}

function uniqueOrdered(base, extras = []) {
  const seen = new Set();
  const output = [];
  [...base, ...extras].forEach((item) => {
    if (!item || seen.has(item)) return;
    seen.add(item);
    output.push(item);
  });
  return output;
}

function buildDocument() {
  return {
    updatedAt: updatedAt || todayISO(),
    products: productOrder.map((product) => ({
      name: product,
      regions: getRegionOrder(product).map((region) => ({
        name: region,
        links: linksOf(product, region),
      })),
    })),
  };
}

function normalizeStore(data) {
  if (!data || typeof data !== 'object') return {};

  updatedAt = String(data.updatedAt || '').trim();

  const out = {};
  const products = [];
  const regionOrders = {};

  if (Array.isArray(data.products)) {
    for (const productEntry of data.products) {
      const product = String(productEntry && productEntry.name || '').trim();
      if (!product) continue;
      products.push(product);
      out[product] = {};
      regionOrders[product] = [];
      const regions = Array.isArray(productEntry && productEntry.regions) ? productEntry.regions : [];
      for (const regionEntry of regions) {
        const region = String(regionEntry && regionEntry.name || '').trim();
        if (!region) continue;
        regionOrders[product].push(region);
        out[product][region] = normalizeLinks(regionEntry && regionEntry.links);
      }
    }
  } else {
    const source = data.products && typeof data.products === 'object' ? data.products : data;
    const looksNested = Object.values(source).some((value) => value && typeof value === 'object' && !Array.isArray(value));

    if (looksNested) {
      for (const [product, regionMap] of Object.entries(source)) {
        products.push(product);
        out[product] = {};
        regionOrders[product] = [];
        for (const [region, links] of Object.entries(regionMap || {})) {
          regionOrders[product].push(region);
          out[product][region] = normalizeLinks(links);
        }
      }
    } else {
      for (const [key, links] of Object.entries(source)) {
        const [product, region] = key.split('|');
        if (!product || !region) continue;
        products.push(product);
        if (!out[product]) out[product] = {};
        if (!regionOrders[product]) regionOrders[product] = [];
        regionOrders[product].push(region);
        out[product][region] = normalizeLinks(links);
      }
    }
  }

  if (Array.isArray(data.productOrder)) {
    productOrder = uniqueOrdered(data.productOrder, products);
  } else if (Array.isArray(data.products)) {
    productOrder = uniqueOrdered([], products);
  } else {
    productOrder = uniqueOrdered(DEFAULT_PRODUCT_ORDER, products);
  }

  productOrder.forEach((product) => {
    if (!out[product]) out[product] = {};
    const savedOrder = data.regionOrderByProduct && data.regionOrderByProduct[product];
    let baseOrder = [];
    if (Array.isArray(savedOrder)) {
      baseOrder = savedOrder;
    } else if (Array.isArray(data.products)) {
      baseOrder = regionOrders[product] || [];
    } else if (Array.isArray(data.regionOrder)) {
      baseOrder = data.regionOrder;
    } else {
      baseOrder = DEFAULT_REGION_ORDER;
    }
    regionOrderByProduct[product] = Array.isArray(data.products)
      ? uniqueOrdered([], baseOrder)
      : uniqueOrdered(baseOrder, regionOrders[product] || []);
    regionOrderByProduct[product].forEach((region) => {
      if (!out[product][region]) out[product][region] = [];
    });
  });

  return out;
}

function linksOf(product, region) {
  return state[product] && state[product][region] ? state[product][region] : [];
}

function getRegionOrder(product) {
  if (Array.isArray(regionOrderByProduct[product])) return regionOrderByProduct[product];
  return [...DEFAULT_REGION_ORDER];
}

function loadData() {
  if (window.__rdxData) return Promise.resolve(normalizeStore(window.__rdxData));
  return fetch('links.json', { cache: 'no-store' })
    .then((res) => {
      if (!res.ok) throw new Error('No se pudo cargar links.json');
      return res.json();
    })
    .then(normalizeStore);
}

function renderUpdatedAt() {
  updated.textContent = `Última actualización: ${formatDate(updatedAt)}`;
}

function moveItem(list, from, to) {
  if (to < 0 || to >= list.length || from === to) return list;
  const copy = [...list];
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);
  return copy;
}

function moveProduct(product, direction) {
  const index = productOrder.indexOf(product);
  if (index < 0) return;
  productOrder = moveItem(productOrder, index, index + direction);
  updatedAt = todayISO();
  render();
  setStatus('Orden actualizado.');
}

function moveRegion(product, region, direction) {
  const list = getRegionOrder(product);
  const index = list.indexOf(region);
  if (index < 0) return;
  regionOrderByProduct[product] = moveItem(list, index, index + direction);
  updatedAt = todayISO();
  render();
  setStatus('Orden actualizado.');
}

function deleteProduct(product) {
  productOrder = productOrder.filter((item) => item !== product);
  delete state[product];
  delete regionOrderByProduct[product];
  updatedAt = todayISO();
  render();
  setStatus('Bloque eliminado.');
}

function deleteRegion(product, region) {
  if (state[product] && state[product][region]) {
    delete state[product][region];
  }
  if (regionOrderByProduct[product]) {
    regionOrderByProduct[product] = regionOrderByProduct[product].filter((item) => item !== region);
  }
  updatedAt = todayISO();
  render();
  setStatus('Bloque eliminado.');
}

function render() {
  app.innerHTML = productOrder.map((product) => `
    <section class="pt-8 first:pt-0">
      <div class="mb-4 flex items-center justify-between gap-3">
        <div class="flex items-center gap-2">
          <span class="text-zinc-500">${PRODUCT_ICONS[product] || ''}</span>
          <h2 class="text-base font-semibold tracking-tight">${esc(product)}</h2>
        </div>
        ${editMode ? `
          <div class="flex items-center gap-1 rounded-full border border-zinc-200 bg-white p-1 text-zinc-500">
            <button
              class="inline-flex h-7 w-7 items-center justify-center rounded-full hover:bg-zinc-50 hover:text-zinc-900"
              data-action="move-product-up"
              data-product="${esc(product)}"
              title="Mover producto arriba"
              aria-label="Mover producto arriba"
            >${ACTION_ICONS.up}</button>
            <button
              class="inline-flex h-7 w-7 items-center justify-center rounded-full hover:bg-zinc-50 hover:text-zinc-900"
              data-action="move-product-down"
              data-product="${esc(product)}"
              title="Mover producto abajo"
              aria-label="Mover producto abajo"
            >${ACTION_ICONS.down}</button>
            <button
              class="inline-flex h-7 w-7 items-center justify-center rounded-full text-red-500 hover:bg-red-50 hover:text-red-700"
              data-action="delete-product"
              data-product="${esc(product)}"
              title="Eliminar producto"
              aria-label="Eliminar producto"
            >${ACTION_ICONS.trash}</button>
          </div>
        ` : ''}
      </div>
      <div class="grid gap-2 md:grid-cols-2 xl:grid-cols-4">
        ${getRegionOrder(product).map((region) => {
          const list = linksOf(product, region);
          return `
            <div class="space-y-2">
              <div class="flex items-center justify-between gap-3">
                <span class="inline-flex min-w-7 items-center justify-center rounded-full border border-zinc-200 px-2 py-1 text-[11px] text-zinc-400">
                  ${list.length}
                </span>
                ${editMode ? `
                  <div class="flex items-center gap-1 rounded-full border border-zinc-200 bg-white p-1 text-zinc-500">
                    <button
                      class="inline-flex h-7 w-7 items-center justify-center rounded-full hover:bg-zinc-50 hover:text-zinc-900"
                      data-action="open-add-link"
                      data-product="${esc(product)}"
                      data-region="${esc(region)}"
                      title="Agregar link"
                      aria-label="Agregar link"
                    >${ACTION_ICONS.plus}</button>
                    <button
                      class="inline-flex h-7 w-7 items-center justify-center rounded-full hover:bg-zinc-50 hover:text-zinc-900"
                      data-action="move-region-left"
                      data-product="${esc(product)}"
                      data-region="${esc(region)}"
                      title="Mover región a la izquierda"
                      aria-label="Mover región a la izquierda"
                    >${ACTION_ICONS.left}</button>
                    <button
                      class="inline-flex h-7 w-7 items-center justify-center rounded-full hover:bg-zinc-50 hover:text-zinc-900"
                      data-action="move-region-right"
                      data-product="${esc(product)}"
                      data-region="${esc(region)}"
                      title="Mover región a la derecha"
                      aria-label="Mover región a la derecha"
                    >${ACTION_ICONS.right}</button>
                    <button
                      class="inline-flex h-7 w-7 items-center justify-center rounded-full text-red-500 hover:bg-red-50 hover:text-red-700"
                      data-action="delete-region"
                      data-product="${esc(product)}"
                      data-region="${esc(region)}"
                      title="Eliminar región"
                      aria-label="Eliminar región"
                    >${ACTION_ICONS.trash}</button>
                  </div>
                ` : ''}
              </div>
              <article class="min-h-[255px] rounded-2xl border border-zinc-200 bg-white p-4">
                <h3 class="mb-4 text-sm font-medium text-zinc-800">${esc(region)}</h3>
                <ul class="space-y-1.5">
                  ${list.length ? list.map((link, index) => `
                    <li class="group">
                      <div class="flex items-start gap-2">
                        <span class="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600"></span>
                        <a class="min-w-0 flex-1 break-words text-sm leading-5 text-brand-600 hover:underline" href="${esc(link.url)}" target="_blank" rel="noreferrer noopener" title="${esc(link.url)}">${esc(link.name)}</a>
                      </div>
                      ${editMode ? `
                        <div class="mt-1 flex items-center gap-2 pl-4 text-[11px] text-zinc-400 opacity-100 md:opacity-0 md:group-hover:opacity-100">
                          <button class="inline-flex items-center gap-1 hover:text-zinc-900" data-action="edit-link" data-product="${esc(product)}" data-region="${esc(region)}" data-index="${index}" title="Editar link" aria-label="Editar link">${ACTION_ICONS.edit}<span>Editar</span></button>
                          <button class="inline-flex items-center gap-1 hover:text-zinc-900" data-action="delete-link" data-product="${esc(product)}" data-region="${esc(region)}" data-index="${index}" title="Eliminar link" aria-label="Eliminar link">${ACTION_ICONS.trash}<span>Eliminar</span></button>
                        </div>
                      ` : ''}
                    </li>
                  `).join('') : '<li class="text-sm text-zinc-400">Sin links.</li>'}
                </ul>
              </article>
            </div>
          `;
        }).join('')}
      </div>
    </section>
  `).join('');
}

function download(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadJson() {
  download('links.json', JSON.stringify(buildDocument(), null, 2), 'application/json;charset=utf-8');
  setStatus('Cambios descargados.');
}

async function exportHtml() {
  let appJs = '';
  try {
    appJs = await fetch('app.js', { cache: 'no-store' }).then((res) => res.text());
  } catch (error) {
    appJs = '';
  }

  const doc = buildDocument();
  const html = document.documentElement.outerHTML
    .replace('</head>', `<script>window.__rdxData = ${JSON.stringify(doc)};<\/script></head>`)
    .replace('<script src="app.js"></script>', appJs ? `<script>${appJs.replace(/<\/script>/g, '<\\/script>')}<\/script>` : '<script>console.error("No se pudo incrustar app.js");<\/script>');

  download('rdx-links.html', html, 'text/html;charset=utf-8');
  setStatus('HTML descargado.');
}

function openModal(mode, product, region, index = null) {
  modalState = { mode, product, region, index };
  const list = linksOf(product, region);
  const link = index !== null ? list[index] : { name: '', url: '' };

  modal.title.textContent = mode === 'edit' ? 'Editar link' : 'Agregar link';
  modal.subtitle.textContent = `${product} · bloque ${region}`;
  modal.name.value = link.name || '';
  modal.url.value = link.url || '';
  if (mode !== 'edit') {
    modal.del.classList.add('hidden');
  } else {
    modal.del.classList.remove('hidden');
  }
  modal.root.classList.remove('hidden');
  modal.root.classList.add('flex');
  setTimeout(() => modal.name.focus(), 0);
}

function closeModal() {
  modal.root.classList.add('hidden');
  modal.root.classList.remove('flex');
  modalState = null;
}

function saveModal() {
  if (!modalState) return;
  const name = modal.name.value.trim();
  const url = modal.url.value.trim();
  if (!name || !url) {
    setStatus('Completa nombre y URL.');
    return;
  }

  if (!state[modalState.product]) state[modalState.product] = {};
  if (!state[modalState.product][modalState.region]) state[modalState.product][modalState.region] = [];
  const list = state[modalState.product][modalState.region];

  if (modalState.index === null) {
    list.push({ name, url });
  } else {
    list[modalState.index] = { name, url };
  }

  updatedAt = todayISO();
  render();
  renderUpdatedAt();
  closeModal();
  setStatus('Cambios listos.');
}

function deleteModal() {
  if (!modalState || modalState.index === null) return;
  const list = state[modalState.product] && state[modalState.product][modalState.region] ? state[modalState.product][modalState.region] : [];
  list.splice(modalState.index, 1);
  updatedAt = todayISO();
  render();
  renderUpdatedAt();
  closeModal();
  setStatus('Link eliminado.');
}

function toggleEditMode(force) {
  editMode = typeof force === 'boolean' ? force : !editMode;
  buttons.edit.textContent = editMode ? 'Ver' : 'Editar';
  editActions.classList.toggle('hidden', !editMode);
  render();
  if (editMode) setStatus('Modo edición.');
  else setStatus('Listo.');
}

document.addEventListener('click', (event) => {
  const actionEl = event.target.closest('[data-action]');
  const action = actionEl && actionEl.dataset ? actionEl.dataset.action : null;
  if (!actionEl || !action) return;

  const { product, region, index } = actionEl.dataset;

  if (action === 'open-add-link') openModal('add', product, region);
  if (action === 'edit-link') openModal('edit', product, region, Number(index));
  if (action === 'delete-link') {
    const list = state[product] && state[product][region] ? state[product][region] : [];
    list.splice(Number(index), 1);
    updatedAt = todayISO();
    render();
    renderUpdatedAt();
    setStatus('Link eliminado.');
  }
  if (action === 'move-product-up') moveProduct(product, -1);
  if (action === 'move-product-down') moveProduct(product, 1);
  if (action === 'delete-product') deleteProduct(product);
  if (action === 'move-region-left') moveRegion(product, region, -1);
  if (action === 'move-region-right') moveRegion(product, region, 1);
  if (action === 'delete-region') deleteRegion(product, region);
});

buttons.edit.addEventListener('click', () => toggleEditMode());
buttons.save.addEventListener('click', downloadJson);
buttons.cancel.addEventListener('click', () => toggleEditMode(false));
modal.save.addEventListener('click', saveModal);
modal.cancel.addEventListener('click', closeModal);
modal.del.addEventListener('click', deleteModal);
modal.root.addEventListener('click', (event) => {
  if (event.target === modal.root) closeModal();
});

(async function boot() {
  try {
    setStatus('Cargando datos...');
    state = await loadData();
    render();
    renderUpdatedAt();
    setStatus('Listo.');
  } catch (error) {
    console.error(error);
    setStatus('No se pudieron cargar los datos.');
    app.innerHTML = '<div class="rounded-3xl border border-zinc-200 bg-white p-5 text-sm text-zinc-500">No fue posible cargar el JSON.</div>';
  }
})();
