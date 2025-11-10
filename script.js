// Global variables
let vegetables = [];
let cart = [];
let currentEditingVegetableId = null;

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

// Mobile menu functions
function toggleMobileMenu() {
    const sidebar = document.getElementById('sidebar');
    sidebar.classList.toggle('active');
}

function closeMobileMenu() {
    const sidebar = document.getElementById('sidebar');
    sidebar.classList.remove('active');
}

// Close mobile menu when clicking outside
document.addEventListener('click', function(event) {
    const sidebar = document.getElementById('sidebar');
    const toggle = document.querySelector('.mobile-menu-toggle');
    
    if (window.innerWidth <= 768) {
        if (!sidebar.contains(event.target) && !toggle.contains(event.target)) {
            closeMobileMenu();
        }
    }
});

function initializeApp() {
    // Set current date
    document.getElementById('current-date').textContent = new Date().toLocaleDateString('en-US', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    });
    
    // Set default date for daily report
    document.getElementById('daily-report-date').value = new Date().toISOString().split('T')[0];
    
    // Set default month for monthly report
    const now = new Date();
    document.getElementById('monthly-report-month').value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    
    // Navigation
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', function(e) {
            e.preventDefault();
            const page = this.getAttribute('data-page');
            showPage(page);
        });
    });
    
    // Load initial data
    loadVegetables();
    loadInvoices();
    loadDashboard();
    
    // Vegetable form submission
    document.getElementById('vegetable-form').addEventListener('submit', function(e) {
        e.preventDefault();
        saveVegetable();
    });
}

// Navigation
function showPage(pageName) {
    document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    
    document.getElementById(pageName).classList.add('active');
    document.querySelector(`[data-page="${pageName}"]`).classList.add('active');
    
    // Load data when switching pages
    if (pageName === 'vegetables') {
        loadVegetables();
    } else if (pageName === 'billing') {
        loadVegetablesForBilling();
    } else if (pageName === 'invoices') {
        loadInvoices();
    } else if (pageName === 'dashboard') {
        loadDashboard();
    }
}

// Dashboard
async function loadDashboard() {
    try {
        // Load today's sales
        const today = new Date().toISOString().split('T')[0];
        const dailyResponse = await fetch(`/api/reports/daily?date=${today}`);
        const dailyData = await dailyResponse.json();
        
        document.getElementById('today-sales').textContent = `₹${dailyData.total_sales.toFixed(2)}`;
        document.getElementById('today-transactions').textContent = dailyData.total_transactions;
        
        // Load monthly sales
        const now = new Date();
        const monthlyResponse = await fetch(`/api/reports/monthly?year=${now.getFullYear()}&month=${now.getMonth() + 1}`);
        const monthlyData = await monthlyResponse.json();
        
        document.getElementById('month-sales').textContent = `₹${monthlyData.total_sales.toFixed(2)}`;
        
        // Load total vegetables
        const vegResponse = await fetch('/api/vegetables');
        const vegData = await vegResponse.json();
        document.getElementById('total-vegetables').textContent = vegData.length;
    } catch (error) {
        console.error('Error loading dashboard:', error);
    }
}

// Vegetables CRUD
async function loadVegetables() {
    try {
        const response = await fetch('/api/vegetables');
        vegetables = await response.json();
        displayVegetables();
    } catch (error) {
        console.error('Error loading vegetables:', error);
    }
}

function displayVegetables() {
    const tbody = document.getElementById('vegetables-table-body');
    tbody.innerHTML = '';
    
    if (vegetables.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 40px;">No vegetables found. Add your first vegetable!</td></tr>';
        return;
    }
    
    vegetables.forEach(veg => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${veg.id}</td>
            <td>${veg.name}</td>
            <td>₹${veg.price_per_kg.toFixed(2)}</td>
            <td>${veg.stock_quantity} ${veg.unit}</td>
            <td>${veg.unit}</td>
            <td>${veg.category || '-'}</td>
            <td>
                <div class="action-buttons">
                    <button class="btn btn-edit btn-sm" onclick="editVegetable(${veg.id})">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button class="btn btn-delete btn-sm" onclick="deleteVegetable(${veg.id})">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </div>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function openVegetableModal(vegetableId = null) {
    const modal = document.getElementById('vegetable-modal');
    const form = document.getElementById('vegetable-form');
    const title = document.getElementById('modal-title');
    
    if (vegetableId) {
        const vegetable = vegetables.find(v => v.id === vegetableId);
        if (vegetable) {
            document.getElementById('vegetable-id').value = vegetable.id;
            document.getElementById('veg-name').value = vegetable.name;
            document.getElementById('veg-price').value = vegetable.price_per_kg;
            document.getElementById('veg-stock').value = vegetable.stock_quantity;
            document.getElementById('veg-unit').value = vegetable.unit;
            document.getElementById('veg-category').value = vegetable.category || '';
            title.textContent = 'Edit Vegetable';
            currentEditingVegetableId = vegetableId;
        }
    } else {
        form.reset();
        document.getElementById('vegetable-id').value = '';
        title.textContent = 'Add Vegetable';
        currentEditingVegetableId = null;
    }
    
    modal.classList.add('active');
}

function closeVegetableModal() {
    document.getElementById('vegetable-modal').classList.remove('active');
    document.getElementById('vegetable-form').reset();
    currentEditingVegetableId = null;
}

async function saveVegetable() {
    const id = document.getElementById('vegetable-id').value;
    const data = {
        name: document.getElementById('veg-name').value,
        price_per_kg: parseFloat(document.getElementById('veg-price').value),
        stock_quantity: parseFloat(document.getElementById('veg-stock').value),
        unit: document.getElementById('veg-unit').value,
        category: document.getElementById('veg-category').value
    };
    
    try {
        let response;
        if (id) {
            response = await fetch(`/api/vegetables/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
        } else {
            response = await fetch('/api/vegetables', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
        }
        
        if (response.ok) {
            closeVegetableModal();
            loadVegetables();
            if (document.getElementById('billing').classList.contains('active')) {
                loadVegetablesForBilling();
            }
            loadDashboard();
        } else {
            const error = await response.json();
            alert('Error: ' + error.error);
        }
    } catch (error) {
        console.error('Error saving vegetable:', error);
        alert('Error saving vegetable');
    }
}

function editVegetable(id) {
    openVegetableModal(id);
}

async function deleteVegetable(id) {
    if (!confirm('Are you sure you want to delete this vegetable?')) {
        return;
    }
    
    try {
        const response = await fetch(`/api/vegetables/${id}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            loadVegetables();
            if (document.getElementById('billing').classList.contains('active')) {
                loadVegetablesForBilling();
            }
            loadDashboard();
        } else {
            alert('Error deleting vegetable');
        }
    } catch (error) {
        console.error('Error deleting vegetable:', error);
        alert('Error deleting vegetable');
    }
}

// Billing
async function loadVegetablesForBilling() {
    try {
        const response = await fetch('/api/vegetables');
        vegetables = await response.json();
        displayVegetablesForBilling();
    } catch (error) {
        console.error('Error loading vegetables:', error);
    }
}

function displayVegetablesForBilling() {
    const grid = document.getElementById('vegetables-grid');
    grid.innerHTML = '';
    
    vegetables.forEach(veg => {
        const card = document.createElement('div');
        card.className = 'vegetable-card';
        card.onclick = () => addToCart(veg);
        card.innerHTML = `
            <h4>${veg.name}</h4>
            <div class="price">₹${veg.price_per_kg.toFixed(2)}/${veg.unit}</div>
            <div class="stock">Stock: ${veg.stock_quantity} ${veg.unit}</div>
        `;
        grid.appendChild(card);
    });
}

function searchVegetables() {
    const searchTerm = document.getElementById('vegetable-search').value.toLowerCase();
    const cards = document.querySelectorAll('.vegetable-card');
    
    cards.forEach(card => {
        const name = card.querySelector('h4').textContent.toLowerCase();
        if (name.includes(searchTerm)) {
            card.style.display = 'block';
        } else {
            card.style.display = 'none';
        }
    });
}

function addToCart(vegetable) {
    const existingItem = cart.find(item => item.vegetable_id === vegetable.id);
    
    if (existingItem) {
        if (existingItem.quantity + 0.5 <= vegetable.stock_quantity) {
            existingItem.quantity += 0.5;
        } else {
            alert('Not enough stock available');
            return;
        }
    } else {
        if (vegetable.stock_quantity > 0) {
            cart.push({
                vegetable_id: vegetable.id,
                vegetable_name: vegetable.name,
                unit_price: vegetable.price_per_kg,
                quantity: 0.5,
                unit: vegetable.unit
            });
        } else {
            alert('This vegetable is out of stock');
            return;
        }
    }
    
    updateCart();
}

function updateCart() {
    const cartItems = document.getElementById('cart-items');
    cartItems.innerHTML = '';
    
    if (cart.length === 0) {
        cartItems.innerHTML = '<p class="empty-cart">Cart is empty</p>';
        document.getElementById('cart-total').textContent = '₹0.00';
        return;
    }
    
    let total = 0;
    
    cart.forEach((item, index) => {
        const totalPrice = item.quantity * item.unit_price;
        total += totalPrice;
        
        const cartItem = document.createElement('div');
        cartItem.className = 'cart-item';
        cartItem.innerHTML = `
            <div class="cart-item-info">
                <h4>${item.vegetable_name}</h4>
                <p>₹${item.unit_price.toFixed(2)}/${item.unit}</p>
            </div>
            <div class="cart-item-controls">
                <div class="quantity-control">
                    <button onclick="updateQuantity(${index}, -0.5)">-</button>
                    <span>${item.quantity} ${item.unit}</span>
                    <button onclick="updateQuantity(${index}, 0.5)">+</button>
                </div>
            </div>
            <div class="cart-item-price">₹${totalPrice.toFixed(2)}</div>
            <button class="btn btn-delete btn-sm" onclick="removeFromCart(${index})">
                <i class="fas fa-trash"></i>
            </button>
        `;
        cartItems.appendChild(cartItem);
    });
    
    document.getElementById('cart-total').textContent = `₹${total.toFixed(2)}`;
}

function updateQuantity(index, change) {
    const item = cart[index];
    const vegetable = vegetables.find(v => v.id === item.vegetable_id);
    
    const newQuantity = item.quantity + change;
    
    if (newQuantity <= 0) {
        removeFromCart(index);
        return;
    }
    
    if (newQuantity > vegetable.stock_quantity) {
        alert('Not enough stock available');
        return;
    }
    
    item.quantity = newQuantity;
    updateCart();
}

function removeFromCart(index) {
    cart.splice(index, 1);
    updateCart();
}

async function processBilling() {
    if (cart.length === 0) {
        alert('Cart is empty');
        return;
    }
    
    const customerName = document.getElementById('customer-name').value || 'Walk-in Customer';
    const total = cart.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);
    
    const invoiceData = {
        customer_name: customerName,
        total_amount: total,
        payment_method: 'cash',
        payment_status: 'completed',
        items: cart.map(item => ({
            vegetable_id: item.vegetable_id,
            quantity: item.quantity,
            unit_price: item.unit_price,
            total_price: item.quantity * item.unit_price
        }))
    };
    
    try {
        const response = await fetch('/api/invoices', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(invoiceData)
        });
        
        if (response.ok) {
            const invoice = await response.json();
            
            // Generate QR code
            await generateQRCode(invoice);
            
            // Clear cart
            cart = [];
            updateCart();
            document.getElementById('customer-name').value = '';
            
            alert(`Invoice ${invoice.invoice_number} generated successfully!`);
            
            // Show QR code modal
            showQRModal(invoice.total_amount);
            
            // Reload data
            loadVegetablesForBilling();
            loadInvoices();
            loadDashboard();
        } else {
            const error = await response.json();
            alert('Error: ' + error.error);
        }
    } catch (error) {
        console.error('Error processing billing:', error);
        alert('Error processing billing');
    }
}

async function generateQRCode(invoice) {
    const qrData = `Amount: ₹${invoice.total_amount}\nInvoice: ${invoice.invoice_number}\nDate: ${invoice.date}`;
    
    try {
        const response = await fetch('/api/qrcode', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ data: qrData })
        });
        
        if (response.ok) {
            const result = await response.json();
            document.getElementById('qr-code-container').innerHTML = `<img src="${result.qr_code}" alt="QR Code" style="max-width: 300px;">`;
        }
    } catch (error) {
        console.error('Error generating QR code:', error);
    }
}

function showQRModal(amount) {
    document.getElementById('qr-amount').textContent = amount.toFixed(2);
    document.getElementById('qr-modal').classList.add('active');
}

function closeQRModal() {
    document.getElementById('qr-modal').classList.remove('active');
}

// Invoices
async function loadInvoices() {
    try {
        const response = await fetch('/api/invoices');
        const invoices = await response.json();
        displayInvoices(invoices);
    } catch (error) {
        console.error('Error loading invoices:', error);
    }
}

function displayInvoices(invoices) {
    const tbody = document.getElementById('invoices-table-body');
    tbody.innerHTML = '';
    
    if (invoices.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 40px;">No invoices found</td></tr>';
        return;
    }
    
    invoices.forEach(invoice => {
        const row = document.createElement('tr');
        const date = new Date(invoice.date).toLocaleDateString();
        row.innerHTML = `
            <td>${invoice.invoice_number}</td>
            <td>${date}</td>
            <td>${invoice.customer_name}</td>
            <td>₹${invoice.total_amount.toFixed(2)}</td>
            <td>${invoice.payment_method}</td>
                            <td>
                                <div class="action-buttons">
                                    <button class="btn btn-primary btn-sm" onclick="downloadInvoicePDF(${invoice.id}, event)" type="button">
                                        <i class="fas fa-download"></i> PDF
                                    </button>
                                </div>
                            </td>
        `;
        tbody.appendChild(row);
    });
}

async function downloadInvoicePDF(id, event) {
    try {
        // Show loading state
        let btn = null;
        let originalText = '';
        if (event && event.target) {
            btn = event.target.closest('button');
            if (btn) {
                originalText = btn.innerHTML;
                btn.disabled = true;
                btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Downloading...';
            }
        }
        
        // Fetch the PDF
        const response = await fetch(`/api/invoices/${id}/pdf`);
        
        if (!response.ok) {
            throw new Error('Failed to generate PDF');
        }
        
        // Get the blob
        const blob = await response.blob();
        
        // Create download link
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `invoice_${id}.pdf`;
        document.body.appendChild(link);
        link.click();
        
        // Cleanup
        window.URL.revokeObjectURL(url);
        document.body.removeChild(link);
        
        // Reset button
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = originalText;
        }
    } catch (error) {
        console.error('Error downloading PDF:', error);
        alert('Error downloading invoice PDF. Please try again.');
        
        // Reset button on error
        if (event && event.target) {
            const btn = event.target.closest('button');
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = '<i class="fas fa-download"></i> PDF';
            }
        }
    }
}

// Reports
async function loadDailyReport() {
    const date = document.getElementById('daily-report-date').value;
    if (!date) {
        alert('Please select a date');
        return;
    }
    
    try {
        const response = await fetch(`/api/reports/daily?date=${date}`);
        const data = await response.json();
        displayDailyReport(data);
    } catch (error) {
        console.error('Error loading daily report:', error);
    }
}

function displayDailyReport(data) {
    const content = document.getElementById('report-content');
    
    let html = `
        <div class="report-section">
            <h3>Daily Sales Report - ${new Date(data.date).toLocaleDateString()}</h3>
            <div class="report-stats">
                <div class="report-stat">
                    <h4>Total Sales</h4>
                    <p>₹${data.total_sales.toFixed(2)}</p>
                </div>
                <div class="report-stat">
                    <h4>Total Transactions</h4>
                    <p>${data.total_transactions}</p>
                </div>
            </div>
        </div>
    `;
    
    if (Object.keys(data.items_sold).length > 0) {
        html += `
            <div class="report-section">
                <h3>Items Sold</h3>
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Vegetable</th>
                                <th>Quantity</th>
                                <th>Revenue</th>
                            </tr>
                        </thead>
                        <tbody>
        `;
        
        Object.entries(data.items_sold).forEach(([name, info]) => {
            html += `
                <tr>
                    <td>${name}</td>
                    <td>${info.quantity.toFixed(2)}</td>
                    <td>₹${info.revenue.toFixed(2)}</td>
                </tr>
            `;
        });
        
        html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }
    
    content.innerHTML = html;
}

async function loadMonthlyReport() {
    const monthInput = document.getElementById('monthly-report-month').value;
    if (!monthInput) {
        alert('Please select a month');
        return;
    }
    
    const [year, month] = monthInput.split('-');
    
    try {
        const response = await fetch(`/api/reports/monthly?year=${year}&month=${month}`);
        const data = await response.json();
        displayMonthlyReport(data);
    } catch (error) {
        console.error('Error loading monthly report:', error);
    }
}

function displayMonthlyReport(data) {
    const content = document.getElementById('report-content');
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 
                       'July', 'August', 'September', 'October', 'November', 'December'];
    
    let html = `
        <div class="report-section">
            <h3>Monthly Sales Report - ${monthNames[data.month - 1]} ${data.year}</h3>
            <div class="report-stats">
                <div class="report-stat">
                    <h4>Total Sales</h4>
                    <p>₹${data.total_sales.toFixed(2)}</p>
                </div>
                <div class="report-stat">
                    <h4>Total Transactions</h4>
                    <p>${data.total_transactions}</p>
                </div>
                <div class="report-stat">
                    <h4>Average Daily Sales</h4>
                    <p>₹${(data.total_sales / Object.keys(data.daily_sales).length).toFixed(2)}</p>
                </div>
            </div>
        </div>
    `;
    
    if (Object.keys(data.items_sold).length > 0) {
        html += `
            <div class="report-section">
                <h3>Items Sold</h3>
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Vegetable</th>
                                <th>Total Quantity</th>
                                <th>Total Revenue</th>
                            </tr>
                        </thead>
                        <tbody>
        `;
        
        Object.entries(data.items_sold).forEach(([name, info]) => {
            html += `
                <tr>
                    <td>${name}</td>
                    <td>${info.quantity.toFixed(2)}</td>
                    <td>₹${info.revenue.toFixed(2)}</td>
                </tr>
            `;
        });
        
        html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }
    
    content.innerHTML = html;
}

