// js/shop.js
// Runs only on shop.html. Loads the product catalogue from the App tier,
// manages an in-memory cart, and posts the order to /api/orders.

(function () {
  const shopRoot = document.getElementById('shop-root');
  if (!shopRoot) return;

  const FRUIT_EMOJI = {
    mango: '🥭', apple: '🍎', banana: '🍌', cherry: '🍒',
    orange: '🍊', papaya: '🍈', grapes: '🍇', pineapple: '🍍'
  };
  function emojiFor(name) {
    const key = Object.keys(FRUIT_EMOJI).find((k) => name.toLowerCase().includes(k));
    return FRUIT_EMOJI[key] || '🍓';
  }

  let products = [];
  const cart = {}; // { product_id: quantity }

  const productGrid = document.getElementById('product-grid');
  const cartItemsEl = document.getElementById('cart-items');
  const cartTotalEl = document.getElementById('cart-total-amount');
  const placeOrderBtn = document.getElementById('place-order-btn');
  const checkoutForm = document.getElementById('checkout-form');
  const checkoutMsg = document.getElementById('checkout-msg');

  function money(n) {
    return `₹${Number(n).toFixed(2)}`;
  }

  function renderProducts() {
    if (products.length === 0) {
      productGrid.innerHTML = '<div class="empty-state">No fruit available right now.</div>';
      return;
    }
    productGrid.innerHTML = products.map((p) => {
      const qty = cart[p.id] || 0;
      const lowStock = p.stock_quantity <= 5 && p.stock_quantity > 0;
      const outOfStock = p.stock_quantity <= 0;
      return `
        <div class="product-card">
          <div class="product-thumb">${emojiFor(p.name)}</div>
          <div class="product-body">
            <h3>${p.name}</h3>
            <p class="desc">${p.description || ''}</p>
            <div class="product-price">${money(p.price)} <span class="unit">/ ${p.unit}</span></div>
            <div class="product-stock ${lowStock ? 'low' : ''}">
              ${outOfStock ? 'Out of stock' : lowStock ? `Only ${p.stock_quantity} left` : 'In stock'}
            </div>
            <div class="qty-row">
              <button type="button" class="qty-btn" data-action="dec" data-id="${p.id}" ${outOfStock ? 'disabled' : ''}>−</button>
              <span class="qty-val" id="qty-${p.id}">${qty}</span>
              <button type="button" class="qty-btn" data-action="inc" data-id="${p.id}" ${outOfStock ? 'disabled' : ''}>+</button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderCart() {
    const entries = Object.entries(cart).filter(([, qty]) => qty > 0);
    if (entries.length === 0) {
      cartItemsEl.innerHTML = '<div class="cart-empty">Your cart is empty. Add some fruit!</div>';
      cartTotalEl.textContent = money(0);
      placeOrderBtn.disabled = true;
      return;
    }

    let total = 0;
    cartItemsEl.innerHTML = entries.map(([id, qty]) => {
      const p = products.find((x) => String(x.id) === String(id));
      if (!p) return '';
      const subtotal = p.price * qty;
      total += subtotal;
      return `
        <div class="cart-item">
          <div>
            <div class="name">${p.name}</div>
            <div class="meta">${qty} × ${money(p.price)}</div>
          </div>
          <div>${money(subtotal)}</div>
        </div>
      `;
    }).join('');
    cartTotalEl.textContent = money(total);
    placeOrderBtn.disabled = false;
  }

  productGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('.qty-btn');
    if (!btn) return;
    const id = btn.dataset.id;
    const product = products.find((p) => String(p.id) === String(id));
    if (!product) return;

    const current = cart[id] || 0;
    if (btn.dataset.action === 'inc') {
      if (current < product.stock_quantity) cart[id] = current + 1;
    } else {
      cart[id] = Math.max(0, current - 1);
    }
    document.getElementById(`qty-${id}`).textContent = cart[id] || 0;
    renderCart();
  });

  async function loadProducts() {
    try {
      const res = await fetch('/api/products');
      const data = await res.json();
      products = data.products || [];
      renderProducts();
      renderCart();
    } catch (err) {
      productGrid.innerHTML = '<div class="empty-state">Could not load products. Please refresh.</div>';
    }
  }

  checkoutForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const items = Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([product_id, quantity]) => ({ product_id: Number(product_id), quantity }));

    if (items.length === 0) {
      checkoutMsg.className = 'form-msg error';
      checkoutMsg.textContent = 'Your cart is empty.';
      return;
    }

    const payload = {
      items,
      shipping_address: document.getElementById('shipping_address').value.trim(),
      contact_phone: document.getElementById('contact_phone').value.trim(),
      payment_method: document.getElementById('payment_method').value
    };

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (!res.ok) {
        checkoutMsg.className = 'form-msg error';
        checkoutMsg.textContent = data.error || 'Could not place order.';
        return;
      }

      // Order placed — clear cart and send the user to their order history
      Object.keys(cart).forEach((k) => delete cart[k]);
      window.location.href = 'orders.html';
    } catch (err) {
      checkoutMsg.className = 'form-msg error';
      checkoutMsg.textContent = 'Could not reach the server. Please try again.';
    }
  });

  // Require a valid session, then load products
  (async () => {
    const user = await requireSession();
    if (user) loadProducts();
  })();
})();

