// js/orders.js
// Runs only on orders.html. Loads the logged-in user's order history.

(function () {
  const ordersRoot = document.getElementById('orders-root');
  if (!ordersRoot) return;

  const listEl = document.getElementById('orders-list');

  function money(n) {
    return `₹${Number(n).toFixed(2)}`;
  }

  function statusClass(status) {
    if (status === 'pending') return 'pending';
    if (status === 'cancelled') return 'cancelled';
    return '';
  }

  async function loadOrders() {
    try {
      const res = await fetch('/api/orders', { credentials: 'include' });
      if (!res.ok) {
        listEl.innerHTML = '<div class="empty-state">Could not load your orders.</div>';
        return;
      }
      const data = await res.json();
      const orders = data.orders || [];

      if (orders.length === 0) {
        listEl.innerHTML = `
          <div class="empty-state">
            You haven't placed any orders yet.<br>
            <a href="shop.html" class="btn btn-primary btn-sm" style="margin-top:14px;">Start shopping</a>
          </div>`;
        return;
      }

      listEl.innerHTML = orders.map((o) => `
        <div class="order-card">
          <div class="order-head">
            <span class="order-id">Order #${o.id}</span>
            <span class="order-status ${statusClass(o.order_status)}">${o.order_status}</span>
          </div>
          <div class="order-items-list">
            ${o.items.map((it) => `
              <div>
                <span>${it.quantity} × ${it.product_name}</span>
                <span>${money(it.subtotal)}</span>
              </div>
            `).join('')}
          </div>
          <div class="order-total">Total: ${money(o.total_amount)}</div>
        </div>
      `).join('');
    } catch (err) {
      listEl.innerHTML = '<div class="empty-state">Could not reach the server.</div>';
    }
  }

  (async () => {
    const user = await requireSession();
    if (user) loadOrders();
  })();
})();

