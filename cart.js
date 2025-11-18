// cart helper for all pages
(function () {
    const CART_KEY = 'lk_cart';

    // build a placeholder data URI (SVG) at runtime if not already provided by page scripts
    const defaultSvg = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300'><rect fill='%23f4f4f4' width='100%' height='100%'/><text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' fill='%23999' font-family='Arial' font-size='20'>No image</text></svg>";
    const DEFAULT_PLACEHOLDER = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(defaultSvg);
    const PLACEHOLDER = window.PLACEHOLDER_DATA_URI || DEFAULT_PLACEHOLDER;

    function formatPHP(v) {
        return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 0 }).format(v);
    }

    function readCart() {
        try {
            return JSON.parse(localStorage.getItem(CART_KEY) || '[]');
        } catch {
            return [];
        }
    }

    function writeCart(cart) {
        localStorage.setItem(CART_KEY, JSON.stringify(cart));
        updateBadge();
    }

    function updateBadge() {
        const count = readCart().reduce((s, i) => s + (i.qty || 1), 0);
        const el = document.getElementById('cart-count');
        if (el) el.textContent = count > 0 ? count : '';
    }

    window.addToCart = function (item) {
        const cart = readCart();
        const idx = cart.findIndex(i => i.id === item.id);
        if (idx >= 0) {
            cart[idx].qty = (cart[idx].qty || 1) + (item.qty || 1);
        } else {
            cart.push(Object.assign({ qty: 1 }, item));
        }
        writeCart(cart);
        alert(`${item.name} added to cart.`);
    };

    // new: add to cart then navigate to checkout
    window.addToCartAndCheckout = function (item) {
        // reuse addToCart to update storage/badge
        window.addToCart(item);
        // give storage/badge a moment, then go to checkout
        setTimeout(function () { window.location.href = 'checkout.html'; }, 120);
    };

    window.getCart = readCart;
    window.saveCart = writeCart;
    window.formatPHP = formatPHP;

    // expose render helpers for cart page
    window.renderCartPage = function (container) {
        const cart = readCart();
        if (!container) return;
        container.innerHTML = '';
        if (cart.length === 0) {
            container.innerHTML = '<p>Your cart is empty. <a href="lowkicks.html">Continue shopping</a></p>';
            updateBadge();
            return;
        }
        let subtotal = 0;
        cart.forEach((it, i) => {
            const line = document.createElement('div');
            line.className = 'cart-item';
            const price = Number(it.price || 0);
            const qty = Number(it.qty || 1);
            subtotal += price * qty;

            // build nodes instead of raw innerHTML so we can set onerror reliably
            const img = document.createElement('img');
            img.src = it.img || PLACEHOLDER;
            img.alt = it.name || '';
            img.onerror = function(){ this.onerror = null; this.src = PLACEHOLDER; this.style.objectFit = 'contain'; };

            const meta = document.createElement('div');
            meta.className = 'meta';
            meta.innerHTML = `<strong>${it.name}</strong>
                              <div>${formatPHP(price)} each</div>
                              <div>Qty: <input type="number" min="1" value="${qty}" data-idx="${i}" class="qty-input"></div>
                              <button data-idx="${i}" class="remove-btn">Remove</button>`;

            line.appendChild(img);
            line.appendChild(meta);
            container.appendChild(line);
        });
        const footer = document.createElement('div');
        footer.className = 'cart-footer';
        footer.innerHTML = `<strong>Subtotal: ${formatPHP(subtotal)}</strong>
            <div><a href="checkout.html" class="btn">Proceed to Checkout</a></div>`;
        container.appendChild(footer);

        // events
        container.querySelectorAll('.remove-btn').forEach(b => {
            b.addEventListener('click', e => {
                const i = Number(e.currentTarget.dataset.idx);
                const c = readCart();
                c.splice(i, 1);
                writeCart(c);
                renderCartPage(container);
            });
        });
        container.querySelectorAll('.qty-input').forEach(inp => {
            inp.addEventListener('change', e => {
                const val = Math.max(1, Number(e.currentTarget.value || 1));
                const i = Number(e.currentTarget.dataset.idx);
                const c = readCart();
                c[i].qty = val;
                writeCart(c);
                renderCartPage(container);
            });
        });

        updateBadge();
    };

    window.clearCart = function () {
        localStorage.removeItem(CART_KEY);
        updateBadge();
    };

    // initialize badge on load
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', updateBadge);
    } else {
        updateBadge();
    }
})();