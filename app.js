/* ═══════════════════════════════════════════
   ARSENAL — Críticas no Grave
   App Logic (preserved + enhanced)
   ═══════════════════════════════════════════ */

const content = document.getElementById('content');
const toastEl = document.getElementById('toast');

function escapeHtml(value) {
  return String(value || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function toast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  setTimeout(() => toastEl.classList.remove('show'), 1800);
}

function setupTabs() {
  const tabs = document.querySelectorAll('.tab');
  const produtosPanel = document.getElementById('produtosPanel');
  const canalPanel = document.getElementById('canalPanel');
  const notice = document.querySelector('.notice');
  const indicator = document.getElementById('tabIndicator');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(item => item.classList.remove('active'));
      tab.classList.add('active');

      const tabName = tab.dataset.tab;
      const isProdutos = tabName === 'produtos';

      produtosPanel.classList.toggle('active', isProdutos);
      canalPanel.classList.toggle('active', !isProdutos);

      // Slide the indicator
      if (indicator) {
        indicator.classList.toggle('right', !isProdutos);
      }

      // Update notice text
      notice.innerHTML = isProdutos
        ? '<span class="notice-dot"></span>GRAVADO • Clique na imagem para abrir o produto'
        : '<span class="notice-dot"></span>GRAVADO • Links oficiais do canal';
    });
  });
}

async function shareProduct(url, title) {
  const text = title ? `${title}\n${url}` : url;

  try {
    if (navigator.share) {
      await navigator.share({ title: title || 'Produto', text, url });
      return;
    }

    await navigator.clipboard.writeText(url);
    toast('Link do produto copiado.');
  } catch (err) {
    try {
      await navigator.clipboard.writeText(url);
      toast('Link do produto copiado.');
    } catch (copyErr) {
      toast('Não foi possível copiar o link.');
    }
  }
}

function renderProducts(data) {
  const products = (data && data.products) ? data.products : [];

  if (!products.length) {
    content.className = 'empty';
    content.innerHTML = 'Nenhum item publicado ainda.';
    return;
  }

  content.className = 'grid';
  content.innerHTML = products.map((product, index) => {
    const productUrl = escapeHtml(product.productUrl);
    const videoUrl = String(product.videoUrl || '').trim();
    const safeVideoUrl = escapeHtml(videoUrl);
    const title = escapeHtml(product.title);
    const subtitle = escapeHtml(product.subtitle || product.productName || 'Detalhe visto no vídeo.');
    const imageUrl = escapeHtml(product.imageUrl);
    const shareTitle = escapeHtml(product.title || 'Produto do Críticas no Grave');

    // Stagger animation delay per card
    const delay = Math.min(index * 0.08, 0.5);

    return `
      <article class="card" style="animation-delay:${delay}s">
        <a class="poster" href="${productUrl}" target="_blank" rel="noopener noreferrer" aria-label="Abrir produto: ${title}">
          <img src="${imageUrl}" alt="${title}" loading="lazy">
          <span class="poster-tag">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
            Ver produto
          </span>
        </a>

        <div class="body">
          <h2 class="title">${title}</h2>
          <p class="subtitle">${subtitle}</p>

          <div class="buttons">
            <a class="button" href="${productUrl}" target="_blank" rel="noopener noreferrer">Abrir produto</a>

            <div class="two-buttons">
              <button class="mini-button" type="button" onclick="shareProduct('${productUrl}', '${shareTitle}')">Compartilhar</button>
              ${
                videoUrl
                  ? `<a class="mini-button youtube" href="${safeVideoUrl}" target="_blank" rel="noopener noreferrer">Ver vídeo</a>`
                  : `<button class="mini-button youtube" type="button" disabled style="opacity:.35; cursor:not-allowed;">Sem vídeo</button>`
              }
            </div>
          </div>
        </div>
      </article>
    `;
  }).join('');

  // Initialize background slideshow with product images
  const imageUrls = products
    .map(p => p.imageUrl)
    .filter(url => url && url.trim());
  if (imageUrls.length) {
    initBackgroundSlideshow(imageUrls);
  }
}

function renderError(error) {
  content.className = 'empty';
  content.innerHTML = 'Erro ao carregar o ARSENAL. Tente novamente em alguns instantes.';
  console.error(error);
}

function loadProductsJsonp() {
  const apiUrl = window.ARSENAL_CONFIG && window.ARSENAL_CONFIG.apiUrl;

  if (!apiUrl) {
    renderError(new Error('API_URL não configurada.'));
    return;
  }

  const callbackName = 'arsenalCallback_' + Date.now() + '_' + Math.floor(Math.random() * 100000);

  window[callbackName] = function(data) {
    try {
      renderProducts(data);
    } finally {
      delete window[callbackName];
      const oldScript = document.getElementById(callbackName);
      if (oldScript) oldScript.remove();
    }
  };

  const script = document.createElement('script');
  script.id = callbackName;
  script.src = apiUrl + '?api=products&callback=' + encodeURIComponent(callbackName);
  script.onerror = function() {
    delete window[callbackName];
    renderError(new Error('Falha ao carregar JSONP.'));
  };

  document.body.appendChild(script);
}

/* ── Background Slideshow ──────────────── */
function initBackgroundSlideshow(imageUrls) {
  const container = document.getElementById('bgSlideshow');
  if (!container || !imageUrls.length) return;

  let currentIndex = 0;
  const imgs = [];

  // Create img elements for each product image
  imageUrls.forEach((url, i) => {
    const img = document.createElement('img');
    img.className = 'bg-slideshow-img';
    img.src = url;
    img.alt = '';
    img.loading = i === 0 ? 'eager' : 'lazy';
    // Insert before the overlay div
    container.insertBefore(img, container.firstChild);
    imgs.push(img);
  });

  // Activate the first image after a short delay for smooth entrance
  setTimeout(() => {
    if (imgs[0]) imgs[0].classList.add('active');
  }, 300);

  // Only start cycling if there are multiple images
  if (imgs.length <= 1) return;

  setInterval(() => {
    // Remove active from current
    imgs[currentIndex].classList.remove('active');

    // Reset transform for next smooth zoom
    const prev = imgs[currentIndex];
    prev.style.transition = 'opacity 2s ease';
    setTimeout(() => {
      prev.style.transition = 'opacity 2s ease, transform 12s ease';
      prev.style.transform = 'scale(1.08)';
    }, 2100);

    // Move to next
    currentIndex = (currentIndex + 1) % imgs.length;

    // Reset the next image's scale before showing
    const next = imgs[currentIndex];
    next.style.transition = 'none';
    next.style.transform = 'scale(1.08)';

    // Force reflow then animate
    void next.offsetHeight;
    next.style.transition = 'opacity 2s ease, transform 12s ease';
    next.classList.add('active');
  }, 10000);
}

setupTabs();
loadProductsJsonp();
