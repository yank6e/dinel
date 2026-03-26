document.addEventListener('DOMContentLoaded', () => {
    const tg = window.Telegram?.WebApp;
  
    // Проверяем Telegram WebApp
    if (!tg) {
      console.log("Приложение запущено вне Telegram");
    }
  
    // Кнопка "Назад"
    if (tg?.BackButton) {
      tg.BackButton.show();
      tg.BackButton.onClick(() => {
        window.location.href = "/index.html";
      });
    }
  
    // Загружаем и рендерим корзину
    window.loadCart();
    renderCart();
  });
  
  function renderCart() {
    const cartItemsContainer = document.getElementById('cart-items');
    const totalPriceElement = document.getElementById('total-price');
    
    if (!cartItemsContainer || !totalPriceElement) return;
    
    cartItemsContainer.innerHTML = '';
    
    if (window.cart.length === 0) {
      cartItemsContainer.innerHTML = '<p class="empty-cart">Ваша корзина пуста 😔</p>';
      totalPriceElement.textContent = '0 ₽';
      
      // Скрываем кнопку оформления, если корзина пуста
      const checkoutBtn = document.querySelector('.checkout-btn');
      if (checkoutBtn) checkoutBtn.style.display = 'none';
      return;
    } else {
      // Показываем кнопку оформления
      const checkoutBtn = document.querySelector('.checkout-btn');
      if (checkoutBtn) checkoutBtn.style.display = 'block';
    }
    
    let totalPrice = 0;
    
    window.cart.forEach(item => {
      const itemTotal = item.price * item.quantity;
      totalPrice += itemTotal;
      
      const cartItem = document.createElement('div');
      cartItem.className = 'cart-item';
      cartItem.innerHTML = `
        <img src="/assets/${item.image}" alt="${item.name}" loading="lazy">
        <div class="item-details">
          <div class="item-name-price">
            <span class="item-name">${item.name}</span>
            <span class="item-price">${item.price} ₽</span>
          </div>
          <div class="item-controls">
            <div class="quantity-controls">
              <button class="quantity-btn minus" data-id="${item.id}" data-delta="-1">−</button>
              <span class="quantity">${item.quantity}</span>
              <button class="quantity-btn plus" data-id="${item.id}" data-delta="1">+</button>
            </div>
            <button class="remove-item" data-id="${item.id}">Удалить</button>
          </div>
        </div>
      `;
      cartItemsContainer.appendChild(cartItem);
    });
    
    totalPriceElement.textContent = `${totalPrice} ₽`;
    
    // Навешиваем обработчики на кнопки
    attachCartEventListeners();
  }
  
  function attachCartEventListeners() {
    document.querySelectorAll('.quantity-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const itemId = parseInt(e.target.dataset.id);
        const delta = parseInt(e.target.dataset.delta);
        window.changeQuantity(itemId, delta);
      });
    });

    document.querySelectorAll('.remove-item').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const itemId = parseInt(e.target.dataset.id);
        window.removeItem(itemId);
      });
    });
  }