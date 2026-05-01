/* ============================================
   SHOPHUB - E-COMMERCE APPLICATION
   Vanilla JavaScript (ES6+)
   ============================================ */

// ============================================
// CONSTANTS
// ============================================

const API_BASE = 'https://dummyjson.com';
const CART_STORAGE_KEY = 'shophub_cart';
const ITEMS_PER_PAGE = 12;

// ============================================
// STATE MANAGEMENT
// ============================================

let appState = {
    allProducts: [],
    filteredProducts: [],
    cart: [],
    currentPage: 1,
    selectedCategory: '',
    searchTerm: '',
};

// ============================================
// INITIALIZATION
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    loadCart();
    updateCartCount();
    initializeApp();
});

async function initializeApp() {
    const page = getCurrentPage();
    
    if (page === 'index.html' || page === '') {
        await initHomePage();
    } else if (page === 'product.html') {
        await initProductPage();
    } else if (page === 'cart.html') {
        initCartPage();
    }
}

function getCurrentPage() {
    return window.location.pathname.split('/').pop() || 'index.html';
}

// ============================================
// HOME PAGE
// ============================================

async function initHomePage() {
    setupEventListeners();
    await fetchAllProducts();
    await fetchCategories();
    displayProducts(appState.allProducts.slice(0, ITEMS_PER_PAGE));
    setupPagination();
}

function setupEventListeners() {
    const searchInput = document.getElementById('searchInput');
    const searchBtn = document.getElementById('searchBtn');
    const categoryFilter = document.getElementById('categoryFilter');
    const clearFiltersBtn = document.getElementById('clearFilters');

    if (searchInput) {
        searchInput.addEventListener('keyup', handleSearch);
    }

    if (searchBtn) {
        searchBtn.addEventListener('click', handleSearch);
    }

    if (categoryFilter) {
        categoryFilter.addEventListener('change', handleCategoryFilter);
    }

    if (clearFiltersBtn) {
        clearFiltersBtn.addEventListener('click', clearFilters);
    }
}

async function fetchAllProducts() {
    try {
        showLoading(true);
        const response = await fetch(`${API_BASE}/products?limit=200`);
        
        if (!response.ok) throw new Error('Failed to fetch products');
        
        const data = await response.json();
        appState.allProducts = data.products || [];
        appState.filteredProducts = [...appState.allProducts];
        
        showLoading(false);
    } catch (error) {
        console.error('Error fetching products:', error);
        showError(true);
        showLoading(false);
    }
}

async function fetchCategories() {
    try {
        const response = await fetch(`${API_BASE}/products/categories`);
        
        if (!response.ok) throw new Error('Failed to fetch categories');
        
        const categories = await response.json();
        populateCategoryFilter(categories);
    } catch (error) {
        console.error('Error fetching categories:', error);
    }
}

function populateCategoryFilter(categories) {
    const select = document.getElementById('categoryFilter');
    
    if (!select) return;

    categories.forEach(category => {
        const option = document.createElement('option');
        option.value = category;
        option.textContent = category.charAt(0).toUpperCase() + category.slice(1);
        select.appendChild(option);
    });
}

function handleSearch(e) {
    if (e.type === 'keyup' && e.key !== 'Enter') return;

    appState.searchTerm = document.getElementById('searchInput').value.toLowerCase().trim();
    appState.currentPage = 1;
    filterAndDisplayProducts();
}

function handleCategoryFilter(e) {
    appState.selectedCategory = e.target.value;
    appState.currentPage = 1;
    filterAndDisplayProducts();
}

function filterAndDisplayProducts() {
    appState.filteredProducts = appState.allProducts.filter(product => {
        const matchesSearch = product.title.toLowerCase().includes(appState.searchTerm);
        const matchesCategory = !appState.selectedCategory || product.category === appState.selectedCategory;
        return matchesSearch && matchesCategory;
    });

    appState.currentPage = 1;

    if (appState.filteredProducts.length === 0) {
        showEmpty(true);
        showLoadMore(false);
    } else {
        showEmpty(false);
        displayProducts(appState.filteredProducts.slice(0, ITEMS_PER_PAGE));
        setupPagination();
    }
}

function clearFilters() {
    appState.searchTerm = '';
    appState.selectedCategory = '';
    appState.currentPage = 1;

    document.getElementById('searchInput').value = '';
    document.getElementById('categoryFilter').value = '';

    appState.filteredProducts = [...appState.allProducts];
    displayProducts(appState.filteredProducts.slice(0, ITEMS_PER_PAGE));
    showEmpty(false);
    setupPagination();
}

function displayProducts(products) {
    const grid = document.getElementById('productsGrid');
    
    if (!grid) return;

    grid.innerHTML = '';

    products.forEach(product => {
        const card = createProductCard(product);
        grid.appendChild(card);
    });
}

function createProductCard(product) {
    const card = document.createElement('div');
    card.className = 'product-card';
    
    const rating = (product.rating || 0).toFixed(1);
    const stars = '⭐'.repeat(Math.floor(rating));

    card.innerHTML = `
        <img src="${product.thumbnail}" alt="${product.title}" class="product-image" onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22100%22 height=%22100%22%3E%3Crect fill=%22%23f0f0f0%22 width=%22100%22 height=%22100%22/%3E%3C/svg%3E'">
        <div class="product-info">
            <h3 class="product-title">${product.title}</h3>
            <div class="product-meta">
                <div>
                    <div class="product-price">$${product.price.toFixed(2)}</div>
                </div>
                <div class="product-rating">
                    <span class="stars">${stars}</span>
                    <span>${rating}</span>
                </div>
            </div>
            <button class="product-button" onclick="addToCart(${product.id}, '${escapeHtml(product.title)}', ${product.price}, '${product.thumbnail}')">
                Add to Cart
            </button>
        </div>
    `;

    card.addEventListener('click', (e) => {
        if (e.target.classList.contains('product-button')) return;
        navigateToProduct(product.id);
    });

    return card;
}

function navigateToProduct(productId) {
    window.location.href = `product.html?id=${productId}`;
}

function setupPagination() {
    const totalPages = Math.ceil(appState.filteredProducts.length / ITEMS_PER_PAGE);
    const loadMoreBtn = document.getElementById('loadMoreBtn');
    const container = document.getElementById('loadMoreContainer');

    if (totalPages > 1 && appState.currentPage < totalPages) {
        showLoadMore(true);
        
        if (loadMoreBtn) {
            loadMoreBtn.onclick = () => {
                appState.currentPage++;
                const start = (appState.currentPage - 1) * ITEMS_PER_PAGE;
                const end = appState.currentPage * ITEMS_PER_PAGE;
                const grid = document.getElementById('productsGrid');
                
                appState.filteredProducts.slice(start, end).forEach(product => {
                    grid.appendChild(createProductCard(product));
                });

                if (appState.currentPage >= totalPages) {
                    showLoadMore(false);
                }
            };
        }
    } else {
        showLoadMore(false);
    }
}

// ============================================
// PRODUCT PAGE
// ============================================

async function initProductPage() {
    const productId = getProductIdFromURL();
    
    if (!productId) {
        window.location.href = 'index.html';
        return;
    }

    await fetchAndDisplayProduct(productId);
}

function getProductIdFromURL() {
    const params = new URLSearchParams(window.location.search);
    return params.get('id');
}

async function fetchAndDisplayProduct(productId) {
    try {
        showLoading(true);
        const response = await fetch(`${API_BASE}/products/${productId}`);
        
        if (!response.ok) throw new Error('Product not found');
        
        const product = await response.json();
        displayProductDetail(product);
        showLoading(false);
    } catch (error) {
        console.error('Error fetching product:', error);
        showError(true);
        showLoading(false);
    }
}

function displayProductDetail(product) {
    const container = document.getElementById('productDetail');
    
    if (!container) return;

    const rating = (product.rating || 0).toFixed(1);
    const stars = '⭐'.repeat(Math.floor(rating));
    const discount = product.discountPercentage ? Math.round(product.discountPercentage) : 0;

    let imagesHTML = '';
    if (product.images && product.images.length > 0) {
        imagesHTML = `
            <div class="product-images">
                <img src="${product.images[0]}" alt="${product.title}" class="main-image" id="mainImage">
                ${product.images.length > 1 ? `
                    <div class="thumbnail-images">
                        ${product.images.map((img, idx) => `
                            <img src="${img}" alt="Product image ${idx + 1}" class="thumbnail ${idx === 0 ? 'active' : ''}" onclick="changeImage(this)">
                        `).join('')}
                    </div>
                ` : ''}
            </div>
        `;
    }

    container.innerHTML = `
        ${imagesHTML}
        <div class="product-details">
            <h1>${product.title}</h1>
            <div class="product-details-meta">
                <div class="price-badge">$${product.price.toFixed(2)}</div>
                <div class="rating-badge">
                    <span>${stars}</span>
                    <span>${rating}</span>
                </div>
                ${discount > 0 ? `<div class="discount-badge">${discount}% OFF</div>` : ''}
            </div>
            <p class="product-description">${product.description || ''}</p>
            <div class="product-details-actions">
                <div class="qty-control">
                    <button class="qty-btn" onclick="decrementQty()">−</button>
                    <input type="number" id="qtyInput" class="qty-input" value="1" min="1" max="99">
                    <button class="qty-btn" onclick="incrementQty()">+</button>
                </div>
                <button class="btn-primary add-to-cart-btn" onclick="addToCartDetail(${product.id}, '${escapeHtml(product.title)}', ${product.price}, '${product.thumbnail}')">
                    Add to Cart
                </button>
            </div>
            <div style="margin-top: 28px; padding-top: 28px; border-top: 1px solid var(--border-color); color: var(--text-light);">
                <p><strong>Stock:</strong> ${product.stock || 'Available'}</p>
                <p><strong>SKU:</strong> ${product.sku || 'N/A'}</p>
                <p><strong>Category:</strong> ${product.category || 'N/A'}</p>
                <p><strong>Brand:</strong> ${product.brand || 'N/A'}</p>
            </div>
        </div>
    `;

    container.classList.remove('hidden');
}

function changeImage(thumbnail) {
    const mainImage = document.getElementById('mainImage');
    const allThumbnails = document.querySelectorAll('.thumbnail');
    
    if (mainImage) {
        mainImage.src = thumbnail.src;
    }
    
    allThumbnails.forEach(t => t.classList.remove('active'));
    thumbnail.classList.add('active');
}

function incrementQty() {
    const input = document.getElementById('qtyInput');
    input.value = Math.min(parseInt(input.value) + 1, 99);
}

function decrementQty() {
    const input = document.getElementById('qtyInput');
    input.value = Math.max(parseInt(input.value) - 1, 1);
}

function addToCartDetail(productId, title, price, image) {
    const qty = parseInt(document.getElementById('qtyInput').value);
    addToCart(productId, title, price, image, qty);
}

// ============================================
// CART MANAGEMENT
// ============================================

function addToCart(productId, title, price, image, qty = 1) {
    const existingItem = appState.cart.find(item => item.id === productId);

    if (existingItem) {
        existingItem.quantity += qty;
    } else {
        appState.cart.push({
            id: productId,
            title: title,
            price: price,
            image: image,
            quantity: qty
        });
    }

    saveCart();
    updateCartCount();
    showToast(`${title} added to cart!`, 'success');
}

function removeFromCart(productId) {
    appState.cart = appState.cart.filter(item => item.id !== productId);
    saveCart();
    updateCartCount();
    initCartPage();
}

function updateCartItemQuantity(productId, quantity) {
    const item = appState.cart.find(item => item.id === productId);
    
    if (item) {
        item.quantity = Math.max(1, quantity);
        saveCart();
        updateCartCount();
        initCartPage();
    }
}

function saveCart() {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(appState.cart));
}

function loadCart() {
    const saved = localStorage.getItem(CART_STORAGE_KEY);
    appState.cart = saved ? JSON.parse(saved) : [];
}

function updateCartCount() {
    const count = appState.cart.reduce((total, item) => total + item.quantity, 0);
    const badge = document.getElementById('cartCount');
    
    if (badge) {
        badge.textContent = count;
    }
}

// ============================================
// CART PAGE
// ============================================

function initCartPage() {
    const cartContainer = document.getElementById('cartContainer');
    const emptyCart = document.getElementById('emptyCart');
    const cartSummary = document.getElementById('cartSummary');

    if (!cartContainer) return;

    if (appState.cart.length === 0) {
        cartContainer.classList.add('hidden');
        emptyCart.classList.remove('hidden');
        cartSummary.classList.add('hidden');
    } else {
        cartContainer.classList.remove('hidden');
        emptyCart.classList.add('hidden');
        cartSummary.classList.remove('hidden');
        
        displayCartItems();
        updateCartSummary();
    }
}

function displayCartItems() {
    const container = document.getElementById('cartContainer');
    
    if (!container) return;

    container.innerHTML = appState.cart.map(item => `
        <div class="cart-item">
            <img src="${item.image}" alt="${item.title}" class="cart-item-image">
            <div>
                <h3>${item.title}</h3>
                <p class="cart-item-price">$${item.price.toFixed(2)}</p>
            </div>
            <div class="cart-item-qty">
                <button class="qty-btn-sm" onclick="updateCartItemQuantity(${item.id}, ${item.quantity - 1})">−</button>
                <input type="number" class="qty-sm" value="${item.quantity}" min="1" onchange="updateCartItemQuantity(${item.id}, parseInt(this.value))">
                <button class="qty-btn-sm" onclick="updateCartItemQuantity(${item.id}, ${item.quantity + 1})">+</button>
            </div>
            <div class="cart-item-total">$${(item.price * item.quantity).toFixed(2)}</div>
            <button class="remove-btn" onclick="removeFromCart(${item.id})">🗑️</button>
        </div>
    `).join('');
}

function updateCartSummary() {
    const subtotal = appState.cart.reduce((total, item) => total + (item.price * item.quantity), 0);
    const shipping = subtotal > 100 ? 0 : 10;
    const total = subtotal + shipping;

    const subtotalEl = document.getElementById('subtotal');
    const shippingEl = document.getElementById('shipping');
    const totalEl = document.getElementById('total');

    if (subtotalEl) subtotalEl.textContent = `$${subtotal.toFixed(2)}`;
    if (shippingEl) shippingEl.textContent = shipping === 0 ? 'Free' : `$${shipping.toFixed(2)}`;
    if (totalEl) totalEl.textContent = `$${total.toFixed(2)}`;

    // Checkout button functionality
    const checkoutBtn = document.querySelector('.btn-checkout');
    if (checkoutBtn) {
        checkoutBtn.onclick = () => {
            showToast('Thank you for your purchase!', 'success');
            appState.cart = [];
            saveCart();
            updateCartCount();
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1500);
        };
    }
}

// ============================================
// UI HELPERS
// ============================================

function showLoading(show) {
    const loading = document.getElementById('loading');
    const products = document.getElementById('productsGrid') || document.getElementById('productDetail');
    
    if (!loading) return;

    if (show) {
        loading.style.display = 'block';
        if (products) products.style.display = 'none';
    } else {
        loading.style.display = 'none';
        if (products) products.style.display = '';
    }
}

function showEmpty(show) {
    const empty = document.getElementById('emptyState');
    const grid = document.getElementById('productsGrid');
    
    if (!empty || !grid) return;

    if (show) {
        empty.classList.remove('hidden');
        grid.innerHTML = '';
    } else {
        empty.classList.add('hidden');
    }
}

function showLoadMore(show) {
    const container = document.getElementById('loadMoreContainer');
    
    if (!container) return;

    if (show) {
        container.classList.remove('hidden');
    } else {
        container.classList.add('hidden');
    }
}

function showError(show) {
    const error = document.getElementById('errorState');
    
    if (!error) return;

    if (show) {
        error.classList.remove('hidden');
    } else {
        error.classList.add('hidden');
    }
}

function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    
    if (!toast) return;

    toast.textContent = message;
    toast.className = `toast show ${type}`;

    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ============================================
// SEARCH FUNCTIONALITY (Event delegation)
// ============================================

document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.id === 'searchInput') {
        handleSearch({ type: 'keyup', key: 'Enter' });
    }
});
