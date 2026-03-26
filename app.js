// ============================================
// Dinel - Доставка еды (Telegram Web App)
// ============================================

(function() {
    'use strict';

    // 1. Инициализация Telegram WebApp
    const tg = window.Telegram?.WebApp || null;
    
    if (tg) {
        tg.expand();
        tg.enableClosingConfirmation();
        tg.BackButton?.hide();
    }

    // 2. Данные меню (в реальном проекте загружать с сервера)
    const menuData = {
        burgers: [
            { id: 1, name: 'Чизбургер', price: 250, image: 'burger.jpeg' },
            { id: 2, name: 'Бургер с беконом', price: 320, image: 'burger.jpeg' }
        ],
        pizza: [
            { id: 3, name: 'Маргарита', price: 450, image: 'pizza.jpeg' },
            { id: 4, name: 'Пепперони', price: 550, image: 'pizza.jpeg' }
        ],
        sushi: [
            { id: 5, name: 'Филадельфия', price: 380, image: 'sushi.jpg' },
            { id: 6, name: 'Калифорния', price: 350, image: 'sushi.jpg' }
        ]
    };

    // 3. Управление корзиной
    let cart = [];
    
    function loadCart() {
        try {
            cart = JSON.parse(localStorage.getItem('dinelCart')) || [];
        } catch (e) {
            console.error('Ошибка загрузки корзины:', e);
            cart = [];
        }
    }

    function saveCart() {
        localStorage.setItem('dinelCart', JSON.stringify(cart));
        updateCartCount();
    }

    function addToCart(itemId, category) {
        const items = menuData[category];
        if (!items) {
            showError('Категория не найдена');
            return;
        }

        const item = items.find(i => i.id === itemId);
        if (!item) {
            showError('Товар не найден');
            return;
        }

        const existingItem = cart.find(i => i.id === itemId);
        
        if (existingItem) {
            existingItem.quantity += 1;
        } else {
            cart.push({ ...item, quantity: 1 });
        }
        
        saveCart();
        
        if (tg) {
            tg.showPopup({ 
                title: '✓ Добавлено', 
                message: `${item.name} добавлен в корзину`,
                buttons: [{ type: 'ok' }]
            });
        }
    }

    function changeQuantity(itemId, delta) {
        const item = cart.find(i => i.id === itemId);
        if (!item) return;

        item.quantity += delta;
        
        if (item.quantity <= 0) {
            removeItem(itemId);
            return;
        }

        saveCart();
        renderCartIfVisible();
    }

    function removeItem(itemId) {
        cart = cart.filter(i => i.id !== itemId);
        saveCart();
        renderCartIfVisible();
        
        if (tg) {
            tg.showPopup({ 
                title: 'Удалено', 
                message: 'Товар удален из корзины',
                buttons: [{ type: 'ok' }]
            });
        }
    }

    function clearCart() {
        cart = [];
        saveCart();
    }

    function getTotalPrice() {
        return cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    }

    function getItemCount() {
        return cart.reduce((sum, item) => sum + item.quantity, 0);
    }

    // Рендеринг корзины если мы на странице корзины
    function renderCartIfVisible() {
        const cartItemsContainer = document.getElementById('cart-items');
        const totalPriceElement = document.getElementById('total-price');
        
        if (!cartItemsContainer) return; // Мы не на странице корзины

        cartItemsContainer.innerHTML = '';
        
        if (cart.length === 0) {
            cartItemsContainer.innerHTML = '<p class="empty-cart">Ваша корзина пуста 😔</p>';
            if (totalPriceElement) totalPriceElement.textContent = '0 ₽';
            return;
        }
        
        let totalPrice = 0;
        
        cart.forEach(item => {
            const itemTotal = item.price * item.quantity;
            totalPrice += itemTotal;
            
            const cartItem = document.createElement('div');
            cartItem.className = 'cart-item';
            cartItem.innerHTML = `
                <img src="/assets/${item.image}" alt="${item.name}">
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
        
        if (totalPriceElement) {
            totalPriceElement.textContent = `${totalPrice} ₽`;
        }

        // Навешиваем обработчики на новые кнопки
        attachCartEventListeners();
    }

    function attachCartEventListeners() {
        document.querySelectorAll('.quantity-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const itemId = parseInt(e.target.dataset.id);
                const delta = parseInt(e.target.dataset.delta);
                changeQuantity(itemId, delta);
            });
        });

        document.querySelectorAll('.remove-item').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const itemId = parseInt(e.target.dataset.id);
                removeItem(itemId);
            });
        });
    }

    // 4. Навигация
    function openCategory(category) {
        const validCategories = ['burgers', 'pizza', 'sushi'];
        if (!validCategories.includes(category)) {
            showError('Неверная категория');
            return;
        }
        window.location.href = `/menu/index.html?category=${encodeURIComponent(category)}`;
    }

    function openCart() {
        window.location.href = '/cart/index.html';
    }

    function goBack() {
        if (tg?.BackButton) {
            tg.BackButton.onClick(() => {
                window.history.back();
            });
        } else {
            window.history.back();
        }
    }

    // 5. Оформление заказа
    async function sendOrderToBot() {
        if (cart.length === 0) {
            showAlert('Ваша корзина пуста!');
            return;
        }

        const totalPrice = getTotalPrice();
        const itemCount = getItemCount();
        
        let orderText = `🛒 *Новый заказ*\n\n`;
        orderText += `Товары (${itemCount} шт.):\n`;
        
        cart.forEach(item => {
            orderText += `• ${item.name} × ${item.quantity} — ${item.price * item.quantity} ₽\n`;
        });
        
        orderText += `\n💰 *Итого: ${totalPrice} ₽*`;

        try {
            if (tg && tg.initData) {
                // Отправка через Telegram Bot API
                await fetch('https://YOUR_BOT_API/sendOrder', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        initData: tg.initData,
                        order: cart,
                        total: totalPrice
                    })
                });
                
                tg.showPopup({
                    title: '✓ Заказ оформлен!',
                    message: `Ваш заказ на сумму ${totalPrice} ₽ принят. Менеджер свяжется с вами.`,
                    buttons: [{ type: 'ok' }]
                });
                
                clearCart();
                setTimeout(() => {
                    window.location.href = '/index.html';
                }, 1500);
            } else {
                // Fallback для тестирования
                console.log('Заказ:', orderText);
                alert(`Заказ оформлен!\n\n${orderText}`);
                clearCart();
                window.location.href = '/index.html';
            }
        } catch (error) {
            console.error('Ошибка оформления заказа:', error);
            showAlert('Ошибка при оформлении заказа. Попробуйте позже.');
        }
    }

    // 6. Утилиты
    function showAlert(message) {
        if (tg) {
            tg.showAlert(message);
        } else {
            alert(message);
        }
    }

    function showError(message) {
        console.error(message);
        showAlert(message);
    }

    function updateCartCount() {
        const countElement = document.getElementById('cart-count');
        if (countElement) {
            countElement.textContent = getItemCount();
        }
    }

    // Экспорт функций в глобальную область видимости
    window.menuData = menuData;
    window.cart = cart;
    window.tg = tg;
    window.loadCart = loadCart;
    window.saveCart = saveCart;
    window.addToCart = addToCart;
    window.changeQuantity = changeQuantity;
    window.removeItem = removeItem;
    window.clearCart = clearCart;
    window.getTotalPrice = getTotalPrice;
    window.getItemCount = getItemCount;
    window.openCategory = openCategory;
    window.openCart = openCart;
    window.goBack = goBack;
    window.sendOrderToBot = sendOrderToBot;
    window.updateCartCount = updateCartCount;
    window.showAlert = showAlert;
    window.renderCartIfVisible = renderCartIfVisible;

    // 7. Инициализация при загрузке DOM
    document.addEventListener('DOMContentLoaded', () => {
        loadCart();
        updateCartCount();
        
        if (tg) {
            tg.setHeaderColor('#ff6b00');
            tg.setBackgroundColor('#f5f5f5');
            
            // Настройка MainButton для корзины
            if (window.location.pathname.includes('/cart/')) {
                tg.MainButton.setText(`Оформить заказ — ${getTotalPrice()} ₽`);
                tg.MainButton.show();
                tg.MainButton.onClick(sendOrderToBot);
            }
        }

        // Делегирование событий для кнопок навигации
        document.body.addEventListener('click', (e) => {
            const categoryBtn = e.target.closest('.category-btn');
            if (categoryBtn) {
                const category = categoryBtn.dataset.category;
                if (category) openCategory(category);
            }

            const cartBtn = e.target.closest('#cart-btn');
            if (cartBtn) {
                openCart();
            }

            const checkoutBtn = e.target.closest('#checkout-btn');
            if (checkoutBtn) {
                sendOrderToBot();
            }
        });

        // Если мы на странице корзины, рендерим её
        if (document.getElementById('cart-items')) {
            renderCartIfVisible();
        }
    });

})();