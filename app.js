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

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(item => item.classList.remove('active'));
      tab.classList.add('active');

      const tabName = tab.dataset.tab;
      const isProdutos = tabName === 'produtos';

      produtosPanel.classList.toggle('active', isProdutos);
      canalPanel.classList.toggle('active', !isProdutos);

      notice.textContent = isProdutos
        ? 'GRAVADO • Clique na imagem para abrir o produto'
        : 'GRAVADO • Links oficiais do canal';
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
  content.innerHTML = products.map((product) => {
    const productUrl = escapeHtml(product.productUrl);
    const videoUrl = String(product.videoUrl || '').trim();
    const safeVideoUrl = escapeHtml(videoUrl);
    const title = escapeHtml(product.title);
    const subtitle = escapeHtml(product.subtitle || product.productName || 'Detalhe visto no vídeo.');
    const imageUrl = escapeHtml(product.imageUrl);
    const shareTitle = escapeHtml(product.title || 'Produto do Críticas no Grave');

    return `
      <article class="card">
        <a class="poster" href="${productUrl}" target="_blank" rel="noopener noreferrer" aria-label="Abrir produto: ${title}">
          <img src="${imageUrl}" alt="${title}" loading="lazy">
          <span class="poster-tag">Ver produto</span>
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
                  : `<button class="mini-button youtube" type="button" disabled style="opacity:.45; cursor:not-allowed;">Sem vídeo</button>`
              }
            </div>
          </div>
        </div>
      </article>
    `;
  }).join('');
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

setupTabs();
loadProductsJsonp();
