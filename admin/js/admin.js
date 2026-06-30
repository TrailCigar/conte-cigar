const API_BASE = '/api';

let currentUser = null;
let contentData = null;

async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem('authToken');
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });

  if (response.status === 401 || response.status === 403) {
    logout();
    throw new Error('会话已过期，请重新登录');
  }

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || '请求失败');
  }
  return data;
}

function showToast(message, type = 'success') {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);

  setTimeout(() => toast.remove(), 3000);
}

function switchTab(tabId) {
  document.querySelectorAll('.nav-tab').forEach(tab => tab.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));

  document.querySelector(`[data-tab="${tabId}"]`).classList.add('active');
  document.getElementById(tabId).classList.add('active');
}

async function loadContent() {
  try {
    contentData = await apiRequest('/content');
    renderAllSections();
  } catch (err) {
    showToast('加载内容失败: ' + err.message, 'error');
  }
}

function renderAllSections() {
  if (!contentData) return;

  renderSiteInfo();
  renderProducts();
  renderHeritage();
  renderCraft();
  renderContact();
  renderHeroImages();
}

function renderSiteInfo() {
  const site = contentData.site;
  document.getElementById('siteTitle').value = site.title || '';
  document.getElementById('siteTagline').value = site.tagline || '';
  document.getElementById('siteDescription').value = site.description || '';
}

function renderProducts() {
  const container = document.getElementById('productsList');
  container.innerHTML = '';

  contentData.products.forEach((product, index) => {
    const html = `
      <div class="product-card">
        <h3>${product.name || '产品 ' + (index + 1)}</h3>
        <div class="form-group">
          <label>产品名称</label>
          <input type="text" id="product_${index}_name" value="${product.name || ''}">
        </div>
        <div class="form-group">
          <label>副标题</label>
          <input type="text" id="product_${index}_subtitle" value="${product.subtitle || ''}">
        </div>
        <div class="form-group">
          <label>产品描述</label>
          <textarea id="product_${index}_description">${product.description || ''}</textarea>
        </div>
        <div class="form-group">
          <label>图片URL</label>
          <input type="text" id="product_${index}_image" value="${product.image || ''}">
          <div class="image-upload-area" onclick="document.getElementById('product_${index}_file').click()">
            <input type="file" id="product_${index}_file" accept="image/*" onchange="handleImageUpload(this, 'product_${index}_image')">
            <p>点击上传图片</p>
            ${product.image ? `<img src="${product.image}" class="image-preview">` : ''}
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>茄衣</label>
            <input type="text" id="product_${index}_wrapper" value="${product.specs?.wrapper || ''}">
          </div>
          <div class="form-group">
            <label>茄套</label>
            <input type="text" id="product_${index}_binder" value="${product.specs?.binder || ''}">
          </div>
          <div class="form-group">
            <label>茄芯</label>
            <input type="text" id="product_${index}_filler" value="${product.specs?.filler || ''}">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>醇化时间</label>
            <input type="text" id="product_${index}_aging" value="${product.specs?.aging || ''}">
          </div>
          <div class="form-group">
            <label>浓郁度</label>
            <input type="text" id="product_${index}_strength" value="${product.specs?.strength || ''}">
          </div>
          <div class="form-group">
            <label>尺寸</label>
            <input type="text" id="product_${index}_size" value="${product.specs?.size || ''}">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>开场风味</label>
            <input type="text" id="product_${index}_opening" value="${product.flavor?.opening || ''}">
          </div>
          <div class="form-group">
            <label>中段风味</label>
            <input type="text" id="product_${index}_mid" value="${product.flavor?.mid || ''}">
          </div>
          <div class="form-group">
            <label>余韵风味</label>
            <input type="text" id="product_${index}_finish" value="${product.flavor?.finish || ''}">
          </div>
        </div>
        <button class="save-btn" onclick="saveProduct('${product.id}')">保存产品</button>
      </div>
    `;
    container.innerHTML += html;
  });
}

function renderHeritage() {
  const heritage = contentData.heritage;
  document.getElementById('heritageTitle').value = heritage.title || '';
  document.getElementById('heritageSubtitle').value = heritage.subtitle || '';

  const sectionsContainer = document.getElementById('heritageSections');
  sectionsContainer.innerHTML = '';

  heritage.sections.forEach((section, index) => {
    const html = `
      <div class="edit-section">
        <h3>板块 ${index + 1} - ${section.year}</h3>
        <div class="form-row">
          <div class="form-group">
            <label>年份</label>
            <input type="text" id="heritage_${index}_year" value="${section.year || ''}">
          </div>
          <div class="form-group">
            <label>标题</label>
            <input type="text" id="heritage_${index}_title" value="${section.title || ''}">
          </div>
        </div>
        <div class="form-group">
          <label>内容</label>
          <textarea id="heritage_${index}_content">${section.content || ''}</textarea>
        </div>
        <button class="save-btn" onclick="saveHeritageSection(${index})">保存板块</button>
      </div>
    `;
    sectionsContainer.innerHTML += html;
  });
}

function renderCraft() {
  const craft = contentData.craft;
  document.getElementById('craftTitle').value = craft.title || '';
  document.getElementById('craftSubtitle').value = craft.subtitle || '';

  const sectionsContainer = document.getElementById('craftSections');
  sectionsContainer.innerHTML = '';

  craft.sections.forEach((section, index) => {
    const html = `
      <div class="edit-section">
        <h3>板块 ${index + 1}</h3>
        <div class="form-group">
          <label>标题</label>
          <input type="text" id="craft_${index}_title" value="${section.title || ''}">
        </div>
        <div class="form-group">
          <label>内容</label>
          <textarea id="craft_${index}_content">${section.content || ''}</textarea>
        </div>
        <div class="form-group">
          <label>图片URL</label>
          <input type="text" id="craft_${index}_image" value="${section.image || ''}">
          <div class="image-upload-area" onclick="document.getElementById('craft_${index}_file').click()">
            <input type="file" id="craft_${index}_file" accept="image/*" onchange="handleImageUpload(this, 'craft_${index}_image')">
            <p>点击上传图片</p>
            ${section.image ? `<img src="${section.image}" class="image-preview">` : ''}
          </div>
        </div>
        <button class="save-btn" onclick="saveCraftSection(${index})">保存板块</button>
      </div>
    `;
    sectionsContainer.innerHTML += html;
  });
}

function renderContact() {
  const contact = contentData.contact;
  document.getElementById('contactHeadquarters').value = contact.headquarters || '';
  document.getElementById('contactNewYork').value = contact.newYork || '';
  document.getElementById('contactEmail').value = contact.email || '';
  document.getElementById('contactVipEmail').value = contact.vipEmail || '';
  document.getElementById('contactPhone').value = contact.phone || '';
  document.getElementById('contactNyPhone').value = contact.nyPhone || '';
}

function renderHeroImages() {
  if (!contentData || !contentData.images) return;

  const images = contentData.images;
  const heroFields = [
    { key: 'logo', urlId: 'logoImageUrl', previewId: 'logoImagePreview', placeholderId: 'logoImagePlaceholder' },
    { key: 'hero', urlId: 'heroImageUrl', previewId: 'heroImagePreview', placeholderId: 'heroImagePlaceholder' },
    { key: 'heritageHero', urlId: 'heritageHeroImageUrl', previewId: 'heritageHeroImagePreview', placeholderId: 'heritageHeroImagePlaceholder' },
    { key: 'craftHero', urlId: 'craftHeroImageUrl', previewId: 'craftHeroImagePreview', placeholderId: 'craftHeroImagePlaceholder' },
    { key: 'collectionsHero', urlId: 'collectionsHeroImageUrl', previewId: 'collectionsHeroImagePreview', placeholderId: 'collectionsHeroImagePlaceholder' },
    { key: 'contactHero', urlId: 'contactHeroImageUrl', previewId: 'contactHeroImagePreview', placeholderId: 'contactHeroImagePlaceholder' },
    { key: 'introVisual', urlId: 'introVisualImageUrl', previewId: 'introVisualImagePreview', placeholderId: 'introVisualImagePlaceholder' },
    { key: 'craftPreview1', urlId: 'craftPreview1ImageUrl', previewId: 'craftPreview1ImagePreview', placeholderId: 'craftPreview1ImagePlaceholder' },
    { key: 'craftPreview2', urlId: 'craftPreview2ImageUrl', previewId: 'craftPreview2ImagePreview', placeholderId: 'craftPreview2ImagePlaceholder' }
  ];

  heroFields.forEach(field => {
    const urlInput = document.getElementById(field.urlId);
    const previewImg = document.getElementById(field.previewId);
    const placeholder = document.getElementById(field.placeholderId);

    if (images[field.key]) {
      urlInput.value = images[field.key];
      previewImg.src = images[field.key];
      previewImg.style.display = 'block';
      if (placeholder) placeholder.style.display = 'none';
    }
  });

  renderCarouselSlides();
}

function renderCarouselSlides() {
  const container = document.getElementById('carouselSlidesContainer');
  const slides = contentData.images?.carousel || [];
  
  if (slides.length === 0) {
    container.innerHTML = '<p style="color: var(--text-light);">暂无轮播幻灯片。点击"添加新幻灯片"创建一个。</p>';
    return;
  }
  
  container.innerHTML = slides.map((slide, index) => `
    <div class="carousel-slide-item" data-index="${index}">
      <div class="carousel-slide-header">
        <h3>幻灯片 ${index + 1}</h3>
        <div class="carousel-slide-actions">
          <button class="move-btn" onclick="moveCarouselSlide(${index}, -1)" ${index === 0 ? 'disabled' : ''}>↑</button>
          <button class="move-btn" onclick="moveCarouselSlide(${index}, 1)" ${index === slides.length - 1 ? 'disabled' : ''}>↓</button>
          <button class="delete-btn" onclick="deleteCarouselSlide(${index})">删除</button>
        </div>
      </div>
      
      <div class="image-upload-area" onclick="document.getElementById('carouselImageFile-${index}').click()" style="margin-bottom: 15px;">
        <input type="file" id="carouselImageFile-${index}" accept="image/*" onchange="handleCarouselImageUpload(this, ${index})">
        <img id="carouselImagePreview-${index}" src="${slide.image}" class="image-preview" style="${slide.image ? 'display: block;' : 'display: none;'}">
        <p id="carouselImagePlaceholder-${index}" style="${slide.image ? 'display: none;' : ''}">点击上传幻灯片图片</p>
      </div>
      
      <input type="hidden" id="carouselImageUrl-${index}" value="${slide.image || ''}">
      
      <div style="margin-bottom: 10px;">
        <label>标题:</label>
        <input type="text" id="carouselTitle-${index}" value="${slide.title || ''}" placeholder="幻灯片标题" style="width: 100%; padding: 8px; margin-top: 5px;">
      </div>
      
      <div style="margin-bottom: 10px;">
        <label>副标题:</label>
        <input type="text" id="carouselSubtitle-${index}" value="${slide.subtitle || ''}" placeholder="幻灯片副标题" style="width: 100%; padding: 8px; margin-top: 5px;">
      </div>
      
      <div style="margin-bottom: 10px;">
        <label>按钮文字:</label>
        <input type="text" id="carouselButtonText-${index}" value="${slide.buttonText || ''}" placeholder="行动号召按钮文字" style="width: 100%; padding: 8px; margin-top: 5px;">
      </div>
      
      <div style="margin-bottom: 10px;">
        <label>按钮链接:</label>
        <input type="text" id="carouselButtonLink-${index}" value="${slide.buttonLink || '#'}" placeholder="URL或锚点 (如: #products)" style="width: 100%; padding: 8px; margin-top: 5px;">
      </div>
      
      <button class="save-btn" onclick="saveCarouselSlide(${index})" style="width: 100%;">保存幻灯片</button>
    </div>
  `).join('');
}

function addCarouselSlide() {
  const slides = contentData.images?.carousel || [];
  const newSlide = {
    id: Date.now(),
    image: '',
    title: '新幻灯片',
    subtitle: '幻灯片副标题',
    buttonText: '了解更多',
    buttonLink: '#'
  };
  
  if (!contentData.images) {
    contentData.images = {};
  }
  if (!contentData.images.carousel) {
    contentData.images.carousel = [];
  }
  
  contentData.images.carousel.push(newSlide);
  saveCarouselData();
  renderCarouselSlides();
  showToast('新幻灯片已添加！');
}

function deleteCarouselSlide(index) {
  if (!confirm('确定要删除此幻灯片吗？')) return;
  
  contentData.images.carousel.splice(index, 1);
  saveCarouselData();
  renderCarouselSlides();
  showToast('幻灯片已删除！');
}

function moveCarouselSlide(index, direction) {
  const slides = contentData.images.carousel;
  const newIndex = index + direction;
  
  if (newIndex < 0 || newIndex >= slides.length) return;
  
  const temp = slides[index];
  slides[index] = slides[newIndex];
  slides[newIndex] = temp;
  
  saveCarouselData();
  renderCarouselSlides();
  showToast('幻灯片顺序已更新！');
}

async function saveCarouselSlide(index) {
  const slide = contentData.images.carousel[index];
  
  slide.title = document.getElementById(`carouselTitle-${index}`).value;
  slide.subtitle = document.getElementById(`carouselSubtitle-${index}`).value;
  slide.buttonText = document.getElementById(`carouselButtonText-${index}`).value;
  slide.buttonLink = document.getElementById(`carouselButtonLink-${index}`).value;
  slide.image = document.getElementById(`carouselImageUrl-${index}`).value;
  
  await saveCarouselData();
  showToast('幻灯片已保存！');
}

async function saveCarouselData() {
  try {
    await apiRequest('/content/images/carousel', {
      method: 'PUT',
      body: JSON.stringify({ carousel: contentData.images.carousel })
    });
  } catch (err) {
    console.error('保存轮播失败:', err);
    showToast('保存轮播失败: ' + err.message, 'error');
  }
}

async function handleCarouselImageUpload(input, index) {
  const file = input.files[0];
  if (!file) return;
  
  const formData = new FormData();
  formData.append('image', file);
  
  try {
    const response = await fetch(`${API_BASE}/upload/image`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      },
      body: formData
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || '上传失败');
    }
    
    const data = await response.json();
    if (data.url) {
      document.getElementById(`carouselImageUrl-${index}`).value = data.url;
      const previewImg = document.getElementById(`carouselImagePreview-${index}`);
      if (previewImg) {
        previewImg.src = data.url;
        previewImg.style.display = 'block';
      }
      const placeholder = document.getElementById(`carouselImagePlaceholder-${index}`);
      if (placeholder) placeholder.style.display = 'none';
      
      contentData.images.carousel[index].image = data.url;
      await saveCarouselData();
      
      showToast('图片上传并已保存！');
    }
  } catch (err) {
    console.error('上传错误:', err);
    showToast('图片上传失败: ' + err.message, 'error');
  }
}

async function saveSiteInfo() {
  const btn = document.querySelector('#siteTab .save-btn');
  btn.disabled = true;
  btn.innerHTML = '<span class="loading-spinner"></span>保存中...';

  try {
    const data = {
      title: document.getElementById('siteTitle').value,
      tagline: document.getElementById('siteTagline').value,
      description: document.getElementById('siteDescription').value
    };

    await apiRequest('/content/site', {
      method: 'PUT',
      body: JSON.stringify(data)
    });

    showToast('网站信息保存成功！');
  } catch (err) {
    showToast('保存失败: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '保存网站信息';
  }
}

async function saveProduct(productId) {
  const productIndex = contentData.products.findIndex(p => p.id === productId);
  if (productIndex === -1) return;

  const btn = event.target;
  btn.disabled = true;
  btn.innerHTML = '<span class="loading-spinner"></span>保存中...';

  try {
    const data = {
      name: document.getElementById(`product_${productIndex}_name`).value,
      subtitle: document.getElementById(`product_${productIndex}_subtitle`).value,
      description: document.getElementById(`product_${productIndex}_description`).value,
      image: document.getElementById(`product_${productIndex}_image`).value,
      specs: {
        wrapper: document.getElementById(`product_${productIndex}_wrapper`).value,
        binder: document.getElementById(`product_${productIndex}_binder`).value,
        filler: document.getElementById(`product_${productIndex}_filler`).value,
        aging: document.getElementById(`product_${productIndex}_aging`).value,
        strength: document.getElementById(`product_${productIndex}_strength`).value,
        size: document.getElementById(`product_${productIndex}_size`).value
      },
      flavor: {
        opening: document.getElementById(`product_${productIndex}_opening`).value,
        mid: document.getElementById(`product_${productIndex}_mid`).value,
        finish: document.getElementById(`product_${productIndex}_finish`).value
      }
    };

    await apiRequest(`/content/products/${productId}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });

    showToast('产品保存成功！');
  } catch (err) {
    showToast('保存失败: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '保存产品';
  }
}

async function saveHeritageSection(index) {
  const btn = event.target;
  btn.disabled = true;
  btn.innerHTML = '<span class="loading-spinner"></span>保存中...';

  try {
    const data = {
      year: document.getElementById(`heritage_${index}_year`).value,
      title: document.getElementById(`heritage_${index}_title`).value,
      content: document.getElementById(`heritage_${index}_content`).value
    };

    await apiRequest(`/content/heritage/section/${index}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });

    showToast('品牌编年史板块保存成功！');
  } catch (err) {
    showToast('保存失败: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '保存板块';
  }
}

async function saveCraftSection(index) {
  const btn = event.target;
  btn.disabled = true;
  btn.innerHTML = '<span class="loading-spinner"></span>保存中...';

  try {
    const data = {
      title: document.getElementById(`craft_${index}_title`).value,
      content: document.getElementById(`craft_${index}_content`).value,
      image: document.getElementById(`craft_${index}_image`).value
    };

    await apiRequest(`/content/craft/section/${index}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });

    showToast('工艺哲学板块保存成功！');
  } catch (err) {
    showToast('保存失败: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '保存板块';
  }
}

async function saveContact() {
  const btn = document.querySelector('#contactTab .save-btn');
  btn.disabled = true;
  btn.innerHTML = '<span class="loading-spinner"></span>保存中...';

  try {
    const data = {
      headquarters: document.getElementById('contactHeadquarters').value,
      newYork: document.getElementById('contactNewYork').value,
      email: document.getElementById('contactEmail').value,
      vipEmail: document.getElementById('contactVipEmail').value,
      phone: document.getElementById('contactPhone').value,
      nyPhone: document.getElementById('contactNyPhone').value
    };

    await apiRequest('/content/contact', {
      method: 'PUT',
      body: JSON.stringify(data)
    });

    showToast('联系方式保存成功！');
  } catch (err) {
    showToast('保存失败: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '保存联系方式';
  }
}

async function handleImageUpload(input, targetInputId) {
  const file = input.files[0];
  if (!file) return;

  const formData = new FormData();
  formData.append('image', file);

  try {
    const response = await fetch(`${API_BASE}/upload/image`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      },
      body: formData
    });

    const data = await response.json();
    if (data.url) {
      document.getElementById(targetInputId).value = data.url;
      showToast('图片上传成功！');
    }
  } catch (err) {
    showToast('图片上传失败: ' + err.message, 'error');
  }
}

async function handleLogoUpload(fileInput) {
  const file = fileInput.files[0];
  if (!file) {
    showToast('请选择要上传的图片文件', 'error');
    return;
  }

  const formData = new FormData();
  formData.append('image', file);

  const token = localStorage.getItem('authToken');
  if (!token) {
    showToast('请先登录', 'error');
    return;
  }

  showToast('正在上传Logo图片...', 'success');

  fetch(`${API_BASE}/upload/image`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`
    },
    body: formData
  })
  .then(response => {
    if (!response.ok) {
      throw new Error('上传失败，请重试');
    }
    return response.json();
  })
  .then(data => {
    if (data.url) {
      document.getElementById('logoImageUrl').value = data.url;
      document.getElementById('logoImagePreview').src = data.url;
      document.getElementById('logoImagePreview').style.display = 'block';
      document.getElementById('logoImagePlaceholder').style.display = 'none';
      showToast('Logo图片上传成功！', 'success');
    } else {
      showToast('上传失败：服务器未返回图片地址', 'error');
    }
  })
  .catch(err => {
    console.error('Logo上传错误:', err);
    showToast('Logo上传失败: ' + err.message, 'error');
  });
}

async function saveLogo() {
  const url = document.getElementById('logoImageUrl').value.trim();

  if (!url) {
    showToast('请先上传Logo图片或输入图片URL', 'error');
    return;
  }

  const token = localStorage.getItem('authToken');
  if (!token) {
    showToast('请先登录', 'error');
    return;
  }

  showToast('正在保存Logo设置...', 'success');

  fetch(`${API_BASE}/content/images/logo`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ url: url })
  })
  .then(response => {
    if (!response.ok) {
      throw new Error('保存失败，请重试');
    }
    return response.json();
  })
  .then(data => {
    if (contentData && contentData.images) {
      contentData.images.logo = url;
    }
    showToast('Logo保存成功！', 'success');
  })
  .catch(err => {
    console.error('保存Logo错误:', err);
    showToast('保存失败: ' + err.message, 'error');
  });
}

async function loadImageGallery() {
  try {
    const images = await apiRequest('/upload/images');
    const container = document.getElementById('imageGallery');
    container.innerHTML = '';

    images.forEach(img => {
      const html = `
        <div class="gallery-item">
          <img src="${img.url}" alt="${img.filename}">
          <button class="delete-btn" onclick="deleteImage('${img.filename}')">×</button>
        </div>
      `;
      container.innerHTML += html;
    });
  } catch (err) {
    console.error('加载图片失败:', err);
  }
}

async function deleteImage(filename) {
  if (!confirm('确定要删除此图片吗？')) return;

  try {
    await apiRequest(`/upload/${filename}`, { method: 'DELETE' });
    showToast('图片删除成功！');
    loadImageGallery();
  } catch (err) {
    showToast('删除图片失败: ' + err.message, 'error');
  }
}

function logout() {
  localStorage.removeItem('authToken');
  localStorage.removeItem('user');
  window.location.href = '/ingo/login';
}

async function initDashboard() {
  const token = localStorage.getItem('authToken');
  const userStr = localStorage.getItem('user');

  if (!token || !userStr) {
    window.location.href = '/ingo/login';
    return;
  }

  try {
    currentUser = JSON.parse(userStr);
    document.getElementById('userDisplayName').textContent = currentUser.username;

    await loadContent();
    await loadImageGallery();
  } catch (err) {
    console.error('Init error:', err);
    logout();
  }
}

document.addEventListener('DOMContentLoaded', initDashboard);