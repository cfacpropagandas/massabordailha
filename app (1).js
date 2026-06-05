let cart = [];
const deliveryFee = 7.00;
const wppNumber = "5591985138046"; 

// LocalStorage States
let userProfile = JSON.parse(localStorage.getItem('massabor_profile')) || null;
let pastOrders = JSON.parse(localStorage.getItem('massabor_orders')) || [];

// DOM Elements
const cartModal = document.getElementById('cartModal');
const profileModal = document.getElementById('profileModal');
const historyModal = document.getElementById('historyModal');
const adminModal = document.getElementById('adminModal');

const floatingCart = document.getElementById('floatingCart');
const checkoutBtn = document.getElementById('checkoutBtn');
const displayAddress = document.getElementById('displayAddress');
const confirmAddressCheck = document.getElementById('confirmAddressCheck');
const selectPayment = document.getElementById('paymentMethod');

// --- PERFIL E CADASTRO ---
function updateAddressDisplay() {
    if (userProfile && userProfile.street && userProfile.bairro) {
        displayAddress.innerText = `${userProfile.street} - Bairro: ${userProfile.bairro}`;
    } else {
        displayAddress.innerText = "Faça o cadastro no Perfil primeiro";
    }
}
updateAddressDisplay(); // Init

document.getElementById('navProfileBtn').addEventListener('click', () => {
    if (userProfile) {
        document.getElementById('regName').value = userProfile.name || '';
        document.getElementById('regPhone').value = userProfile.phone || '';
        document.getElementById('regEmail').value = userProfile.email || '';
        document.getElementById('regStreet').value = userProfile.street || '';
        document.getElementById('regBairro').value = userProfile.bairro || '';
        document.getElementById('regRef').value = userProfile.ref || '';
    }
    profileModal.classList.add('open');
});
document.getElementById('closeProfile').addEventListener('click', () => profileModal.classList.remove('open'));

document.getElementById('saveProfileBtn').addEventListener('click', () => {
    const profile = {
        name: document.getElementById('regName').value.trim(),
        phone: document.getElementById('regPhone').value.trim(),
        email: document.getElementById('regEmail').value.trim(),
        street: document.getElementById('regStreet').value.trim(),
        bairro: document.getElementById('regBairro').value,
        ref: document.getElementById('regRef').value.trim()
    };
    
    if(!profile.name || !profile.phone || !profile.street || !profile.bairro) {
        alert("Preencha Nome, WhatsApp, Rua e selecione um Bairro.");
        return;
    }
    
    // O "arquivo" de armazenamento do cliente
    localStorage.setItem('massabor_profile', JSON.stringify(profile));
    userProfile = profile;
    updateAddressDisplay();
    alert("Cadastro salvo com sucesso!");
    profileModal.classList.remove('open');
});

// --- CARRINHO E CHECKOUT ---
function addToCart(id, name, price) {
    const existing = cart.find(item => item.id === id);
    if (existing) existing.qty += 1; else cart.push({ id, name, price, qty: 1 });
    updateCartUI();
}

function changeQty(id, delta) {
    const item = cart.find(item => item.id === id);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) cart = cart.filter(i => i.id !== id);
    updateCartUI();
}

function updateCartUI() {
    const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
    if (totalItems > 0) {
        floatingCart.classList.add('visible');
        document.getElementById('cartBadge').innerText = totalItems;
    } else {
        floatingCart.classList.remove('visible');
        cartModal.classList.remove('open'); 
    }

    const container = document.getElementById('cartItems');
    container.innerHTML = '';
    let subtotal = 0;

    cart.forEach(item => {
        subtotal += item.price * item.qty;
        const div = document.createElement('div');
        div.className = 'cart-item';
        div.innerHTML = `
            <div class="cart-item-info"><h4>${item.name}</h4><p>R$ ${(item.price * item.qty).toFixed(2).replace('.', ',')}</p></div>
            <div class="cart-controls"><button onclick="changeQty('${item.id}', -1)">-</button><span>${item.qty}</span><button onclick="changeQty('${item.id}', 1)">+</button></div>
        `;
        container.appendChild(div);
    });

    document.getElementById('subtotal').innerText = `R$ ${subtotal.toFixed(2).replace('.', ',')}`;
    
    if (cart.length > 0) {
        const total = subtotal + deliveryFee;
        document.getElementById('total').innerText = `R$ ${total.toFixed(2).replace('.', ',')}`;
        checkoutBtn.disabled = false;
    } else {
        document.getElementById('total').innerText = `R$ 0,00`;
        checkoutBtn.disabled = true;
    }
}

floatingCart.addEventListener('click', () => {
    updateAddressDisplay();
    confirmAddressCheck.checked = false; // reseta checkbox ao abrir
    cartModal.classList.add('open');
});
document.getElementById('closeCart').addEventListener('click', () => cartModal.classList.remove('open'));

checkoutBtn.addEventListener('click', () => {
    if (cart.length === 0) return;
    
    if (!userProfile || !userProfile.bairro) {
        alert("Por favor, atualize o seu cadastro com as novas opções de Bairro antes de finalizar.");
        cartModal.classList.remove('open');
        profileModal.classList.add('open');
        return;
    }

    if (!confirmAddressCheck.checked) {
        alert("Por favor, confirme se o endereço de entrega está correto marcando a caixinha acima do botão de finalizar.");
        return;
    }

    const payment = selectPayment.value;
    let subtotal = 0;
    let orderDesc = "";
    
    cart.forEach(item => {
        subtotal += item.price * item.qty;
        orderDesc += `${item.qty}x ${item.name}\n`;
    });
    const total = subtotal + deliveryFee;

    // Salvar Pedido no Histórico (Arquivo do Servidor)
    const newOrder = {
        date: new Date().toLocaleString('pt-BR'),
        items: orderDesc,
        total: total,
        payment: payment,
        // Dados do cliente embutidos para impressão
        clientName: userProfile.name,
        clientPhone: userProfile.phone,
        clientStreet: userProfile.street,
        clientBairro: userProfile.bairro,
        clientRef: userProfile.ref
    };
    pastOrders.unshift(newOrder); // Adiciona no início
    localStorage.setItem('massabor_orders', JSON.stringify(pastOrders));

    // Mensagem WhatsApp
    let text = `*NOVO PEDIDO - MASSABOR DA ILHA* 🍝\n\n`;
    text += `*DADOS DO CLIENTE:*\n`;
    text += `Nome: ${userProfile.name}\n`;
    text += `WhatsApp: ${userProfile.phone}\n`;
    text += `Rua/Número: ${userProfile.street}\n`;
    text += `Bairro: *${userProfile.bairro}*\n`;
    text += `Referência: ${userProfile.ref}\n\n`;
    
    text += `*RESUMO DO PEDIDO:*\n`;
    cart.forEach(item => {
        text += `${item.qty}x ${item.name} - R$ ${(item.price * item.qty).toFixed(2).replace('.', ',')}\n`;
    });
    text += `\n*Subtotal:* R$ ${subtotal.toFixed(2).replace('.', ',')}\n`;
    text += `*Taxa de Entrega:* R$ ${deliveryFee.toFixed(2).replace('.', ',')} (Mosqueiro)\n`;
    text += `*TOTAL DA COMPRA: R$ ${total.toFixed(2).replace('.', ',')}*\n\n`;
    
    if (payment.includes("Mercado Pago")) {
        text += `*Forma de Pagamento:* ${payment}\n`;
        text += `_⚠️ Aguardando envio do link de pagamento do Mercado Pago para finalização._\n\n`;
    } else {
        text += `*Forma de Pagamento:* ${payment}\n\n`;
    }
    
    cart = [];
    updateCartUI();
    cartModal.classList.remove('open');

    const encodedText = encodeURIComponent(text);
    window.open(`https://wa.me/${wppNumber}?text=${encodedText}`, '_blank');
});

// --- HISTÓRICO DE PEDIDOS ---
document.getElementById('navHistoryBtn').addEventListener('click', () => {
    const container = document.getElementById('historyListContainer');
    container.innerHTML = '';

    if (pastOrders.length === 0) {
        container.innerHTML = `<div class="empty-msg">Você ainda não fez nenhum pedido conosco.</div>`;
    } else {
        pastOrders.forEach(order => {
            container.innerHTML += `
                <div class="history-card">
                    <div class="history-date">${order.date}</div>
                    <div class="history-items">${order.items.replace(/\n/g, '<br>')}</div>
                    <div class="history-total">Total: R$ ${order.total.toFixed(2).replace('.', ',')}</div>
                    <div style="font-size:11px; color:#aaa; margin-top:5px;">Pgto: ${order.payment}</div>
                </div>
            `;
        });
    }
    historyModal.classList.add('open');
});
document.getElementById('closeHistory').addEventListener('click', () => historyModal.classList.remove('open'));

// Função antiga de admin no celular agora avisa que existe um painel real
let clickCount = 0;
document.getElementById('logoAdminTrigger').addEventListener('click', () => {
    clickCount++;
    if(clickCount >= 3) {
        clickCount = 0;
        alert("O Painel de Administração agora é um sistema separado para Notebooks. Acesse o arquivo 'admin.html' no seu computador para imprimir cupons fiscais e gerenciar clientes!");
    }
    setTimeout(() => clickCount = 0, 2000);
});