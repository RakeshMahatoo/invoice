let products = [];
let allInvoices = [];
let serialNumber = 1;
let invoiceToDelete = null;
let editingInvoiceId = null;
let editingProductIndex = null;
let filteredInvoices = [];

// Initialize
window.onload = function() {
    loadShopData();
    loadSettings();
    loadAllInvoices();
    updateDashboard();
    document.getElementById('invoiceDate').valueAsDate = new Date();
};

// Tab switching
function switchTab(e, tabName) {
    e.preventDefault();
    
    const tabs = document.querySelectorAll('.tab-content');
    tabs.forEach(tab => tab.classList.remove('active'));
    
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => link.classList.remove('active'));
    
    document.getElementById(tabName).classList.add('active');
    if (event.target.closest('.nav-link')) {
        event.target.closest('.nav-link').classList.add('active');
    }

    if (tabName === 'invoices') {
        document.getElementById('invoiceSearchInput').value = '';
        filteredInvoices = [];
        displayAllInvoices();
    }
}

function switchSubTab(e, tabName) {
    e.preventDefault();
    
    const parent = e.target.closest('.card');
    const tabs = parent.querySelectorAll('.tab-content');
    tabs.forEach(tab => tab.classList.remove('active'));
    
    const buttons = parent.querySelectorAll('.tab-button');
    buttons.forEach(btn => btn.classList.remove('active'));
    
    parent.querySelector(`#${tabName}`).classList.add('active');
    e.target.classList.add('active');
}

// Search function
function searchInvoices() {
    const searchInput = document.getElementById('invoiceSearchInput').value.toLowerCase().trim();
    
    if (!searchInput) {
        displayAllInvoices();
        document.getElementById('searchResultsCount').textContent = '';
        return;
    }

    filteredInvoices = allInvoices.filter(invoice => {
        if (invoice.invoiceNumber.toLowerCase().includes(searchInput)) {
            return true;
        }

        if (invoice.customerName.toLowerCase().includes(searchInput)) {
            return true;
        }

        if (invoice.data && invoice.data.customerContact && 
            invoice.data.customerContact.includes(searchInput)) {
            return true;
        }

        if (invoice.data && invoice.data.products) {
            for (let product of invoice.data.products) {
                if (product.description.toLowerCase().includes(searchInput) ||
                    product.hsnCode.toLowerCase().includes(searchInput)) {
                    return true;
                }
            }
        }

        return false;
    });

    displaySearchResults();
}

// Display search results
function displaySearchResults() {
    const tbody = document.getElementById('allInvoicesTable');
    tbody.innerHTML = '';

    const searchCount = filteredInvoices.length;
    document.getElementById('searchResultsCount').textContent = 
        `Found ${searchCount} invoice${searchCount !== 1 ? 's' : ''}`;

    if (filteredInvoices.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; color: var(--text-secondary);">No matching invoices found.</td></tr>';
        return;
    }

    filteredInvoices.forEach(invoice => {
        const badgeClass = invoice.paymentStatus === 'Paid' ? 'badge-paid' : 'badge-unpaid';
        const badgeIcon = invoice.paymentStatus === 'Paid' ? 'fa-check-circle' : 'fa-clock';
        
        let productNames = '';
        if (invoice.data && invoice.data.products) {
            productNames = invoice.data.products
                .map(p => p.description)
                .slice(0, 2)
                .join(', ');
            if (invoice.data.products.length > 2) {
                productNames += ` +${invoice.data.products.length - 2} more`;
            }
        }

        tbody.innerHTML += `
            <tr title="Products: ${productNames}">
                <td><strong>${invoice.invoiceNumber}</strong></td>
                <td>${invoice.customerName}</td>
                <td>${invoice.data?.customerContact || 'N/A'}</td>
                <td>₹${invoice.finalTotal.toFixed(2)}</td>
                <td>${new Date(invoice.invoiceDate).toLocaleDateString('en-GB')}</td>
                <td>
                    <div class="status-dropdown">
                        <button class="status-btn ${badgeClass}" onclick="toggleStatusDropdown(event, ${invoice.id})">
                            <i class="fas ${badgeIcon}"></i> ${invoice.paymentStatus}
                            <i class="fas fa-chevron-down" style="font-size: 0.7em;"></i>
                        </button>
                        <div class="status-dropdown-content">
                            <button class="status-option paid" onclick="changePaymentStatus(${invoice.id}, 'Paid'); this.closest('.status-dropdown-content').classList.remove('show');">
                                <i class="fas fa-check-circle"></i> Paid
                            </button>
                            <button class="status-option unpaid" onclick="changePaymentStatus(${invoice.id}, 'Unpaid'); this.closest('.status-dropdown-content').classList.remove('show');">
                                <i class="fas fa-clock"></i> Unpaid
                            </button>
                        </div>
                    </div>
                </td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-warning btn-small" onclick="editInvoice(${invoice.id})" title="Edit Invoice">
                            <i class="fas fa-edit"></i> Edit
                        </button>
                        <button class="btn btn-primary btn-small" onclick="downloadInvoicePDF(${invoice.id})" title="Download PDF">
                            <i class="fas fa-download"></i> Download
                        </button>
                        <button class="btn btn-danger btn-small" onclick="openDeleteModal(${invoice.id})" title="Delete Invoice">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                    </div>
                </td>
            </tr>
        `;
    });
}

// Reset search
function resetSearch() {
    document.getElementById('invoiceSearchInput').value = '';
    filteredInvoices = [];
    document.getElementById('searchResultsCount').textContent = '';
    displayAllInvoices();
}

// Load shop data
function loadShopData() {
    const shopData = JSON.parse(localStorage.getItem('shopkeeperData') || '{}');
    if (Object.keys(shopData).length > 0) {
        document.getElementById('shopName').value = shopData.shopName || '';
        document.getElementById('gstNumber').value = shopData.gstNumber || '';
        document.getElementById('contactNumber').value = shopData.contactNumber || '';
        document.getElementById('shopAddress').value = shopData.shopAddress || '';
        document.getElementById('termsOfDelivery').value = shopData.termsOfDelivery || '';
        document.getElementById('stateCode').value = shopData.stateCode || '';
    }
}

// Save shop data
function saveShopData() {
    const shopData = {
        shopName: document.getElementById('shopName').value,
        gstNumber: document.getElementById('gstNumber').value,
        contactNumber: document.getElementById('contactNumber').value,
        shopAddress: document.getElementById('shopAddress').value,
        termsOfDelivery: document.getElementById('termsOfDelivery').value,
        stateCode: document.getElementById('stateCode').value
    };
    localStorage.setItem('shopkeeperData', JSON.stringify(shopData));
}

// Edit invoice
function editInvoice(invoiceId) {
    const invoice = allInvoices.find(inv => inv.id === invoiceId);
    if (!invoice) {
        showAlert('error', 'Invoice not found');
        return;
    }

    editingInvoiceId = invoiceId;
    products = JSON.parse(JSON.stringify(invoice.data.products));
    serialNumber = Math.max(...products.map(p => p.slNo)) + 1 || 1;

    document.getElementById('shopName').value = invoice.data.shopName;
    document.getElementById('gstNumber').value = invoice.data.gstNumber;
    document.getElementById('contactNumber').value = invoice.data.contactNumber;
    document.getElementById('shopAddress').value = invoice.data.shopAddress;
    document.getElementById('stateCode').value = invoice.data.stateCode;
    document.getElementById('termsOfDelivery').value = invoice.data.termsOfDelivery;

    document.getElementById('invoiceNumber').value = invoice.data.invoiceNumber;
    document.getElementById('invoiceDate').value = invoice.data.invoiceDate;
    document.getElementById('customerName').value = invoice.data.customerName;
    document.getElementById('customerContact').value = invoice.data.customerContact;
    document.getElementById('customerMobile').value = invoice.data.customerMobile;
    document.getElementById('customerState').value = invoice.data.customerState;
    document.getElementById('customerAddress').value = invoice.data.customerAddress;

    document.getElementById('cgstRate').value = invoice.data.cgstRate || 9;
    document.getElementById('sgstRate').value = invoice.data.sgstRate || 9;

    displayProducts();
    calculateTotals();

    document.getElementById('createPageTitle').textContent = 'Edit Invoice';
    document.getElementById('createPageSubtitle').textContent = `Editing Invoice #${invoiceId}`;
    document.getElementById('mainActionBtn').innerHTML = '<i class="fas fa-save"></i> Save Changes';
    document.getElementById('mainActionBtn').onclick = () => openSaveModal();

    document.getElementById('editModeBadge').classList.add('show');

    const createTab = document.querySelector('[onclick="switchTab(event, \'create\')"]');
    if (createTab) {
        switchTab({ preventDefault: () => {} }, 'create');
        createTab.classList.add('active');
    }

    showAlert('success', 'Invoice loaded for editing');
}

// Handle main action
function handleMainAction() {
    if (editingInvoiceId) {
        openSaveModal();
    } else {
        generateInvoice();
    }
}

// Edit product
function editProduct(index) {
    const product = products[index];
    document.getElementById('productDescription').value = product.description;
    document.getElementById('hsnCode').value = product.hsnCode;
    document.getElementById('quantity').value = product.quantity;
    document.getElementById('rate').value = product.rate;
    editingProductIndex = index;
    
    document.getElementById('addProductBtn').style.display = 'none';
    document.getElementById('updateProductBtn').style.display = 'inline-flex';
    document.getElementById('cancelEditBtn').style.display = 'inline-flex';
    document.getElementById('editProductBadge').classList.add('show');
    
    showAlert('success', 'Editing product - Update details and click "Save Product"');
}

// Update product
function updateProduct() {
    if (editingProductIndex === null) {
        addProduct();
        return;
    }

    const description = document.getElementById('productDescription').value;
    const hsnCode = document.getElementById('hsnCode').value;
    const quantity = parseFloat(document.getElementById('quantity').value);
    const rate = parseFloat(document.getElementById('rate').value);

    if (!description || !hsnCode || !quantity || !rate) {
        showAlert('error', 'Please fill all product fields');
        return;
    }

    const amount = quantity * rate;
    products[editingProductIndex] = {
        slNo: products[editingProductIndex].slNo,
        description,
        hsnCode,
        quantity,
        rate,
        amount
    };

    displayProducts();
    calculateTotals();
    cancelEditProduct();
    showAlert('success', 'Product updated successfully!');
}

// Cancel edit product
function cancelEditProduct() {
    document.getElementById('productDescription').value = '';
    document.getElementById('hsnCode').value = '';
    document.getElementById('quantity').value = '';
    document.getElementById('rate').value = '';
    editingProductIndex = null;

    document.getElementById('addProductBtn').style.display = 'inline-flex';
    document.getElementById('updateProductBtn').style.display = 'none';
    document.getElementById('cancelEditBtn').style.display = 'none';
    document.getElementById('editProductBadge').classList.remove('show');
}

// Add product
function addProduct() {
    const description = document.getElementById('productDescription').value;
    const hsnCode = document.getElementById('hsnCode').value;
    const quantity = parseFloat(document.getElementById('quantity').value);
    const rate = parseFloat(document.getElementById('rate').value);

    if (!description || !hsnCode || !quantity || !rate) {
        showAlert('error', 'Please fill all product fields');
        return;
    }

    const amount = quantity * rate;
    products.push({
        slNo: serialNumber++,
        description,
        hsnCode,
        quantity,
        rate,
        amount
    });

    displayProducts();
    calculateTotals();
    
    document.getElementById('productDescription').value = '';
    document.getElementById('hsnCode').value = '';
    document.getElementById('quantity').value = '';
    document.getElementById('rate').value = '';
    
    showAlert('success', 'Product added successfully');
}

// Display products
function displayProducts() {
    const tbody = document.getElementById('productsTableBody');
    tbody.innerHTML = '';

    products.forEach((product, index) => {
        tbody.innerHTML += `
            <tr>
                <td>${product.slNo}</td>
                <td>${product.description}</td>
                <td>${product.hsnCode}</td>
                <td>${product.quantity}</td>
                <td>₹${product.rate.toFixed(2)}</td>
                <td>₹${product.amount.toFixed(2)}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-warning btn-small" onclick="editProduct(${index})" title="Edit Product">
                            <i class="fas fa-edit"></i> Edit
                        </button>
                        <button class="btn btn-danger btn-small" onclick="removeProduct(${index})" title="Delete Product">
                            <i class="fas fa-trash"></i> Remove
                        </button>
                    </div>
                </td>
            </tr>
        `;
    });

    document.getElementById('productsTable').style.display = products.length > 0 ? 'table' : 'none';
}

// Remove product
function removeProduct(index) {
    products.splice(index, 1);
    displayProducts();
    calculateTotals();
    showAlert('success', 'Product removed successfully');
}

// Calculate totals
// function calculateTotals() {
//     const subtotal = products.reduce((sum, p) => sum + p.amount, 0);
//     const cgstRate = parseFloat(document.getElementById('cgstRate').value) || 0;
//     const sgstRate = parseFloat(document.getElementById('sgstRate').value) || 0;
    
//     const cgst = (subtotal * cgstRate) / 100;
//     const sgst = (subtotal * sgstRate) / 100;
//     const grandTotal = subtotal + cgst + sgst;

//     document.getElementById('subtotalDisplay').textContent = subtotal.toFixed(2);
//     document.getElementById('cgstDisplay').textContent = cgst.toFixed(2);
//     document.getElementById('sgstDisplay').textContent = sgst.toFixed(2);
//     document.getElementById('grandTotalDisplay').textContent = grandTotal.toFixed(2);
// }

// Calculate totals
function calculateTotals() {
    // 1. Get the Grand Total first (Sum of all products, since inputs are now Final Price)
    const grandTotal = products.reduce((sum, p) => sum + p.amount, 0);

    // 2. Get Tax Rates
    const cgstRate = parseFloat(document.getElementById('cgstRate').value) || 0;
    const sgstRate = parseFloat(document.getElementById('sgstRate').value) || 0;
    const totalTaxRate = cgstRate + sgstRate;

    // 3. Back-calculate the Basic Amount (Taxable Value)
    // Formula: Basic = Total / (1 + (TaxRate / 100))
    const basicAmount = grandTotal / (1 + (totalTaxRate / 100));

    // 4. Calculate Tax Amounts based on the Basic Amount
    const cgst = basicAmount * (cgstRate / 100);
    const sgst = basicAmount * (sgstRate / 100);

    // 5. Update the Display
    // Note: 'subtotalDisplay' will now show the Basic (Taxable) Amount
    document.getElementById('subtotalDisplay').textContent = basicAmount.toFixed(2);
    document.getElementById('cgstDisplay').textContent = cgst.toFixed(2);
    document.getElementById('sgstDisplay').textContent = sgst.toFixed(2);
    document.getElementById('grandTotalDisplay').textContent = grandTotal.toFixed(2);
}



// Add this function to script.js
function loadSettings() {
    const settings = JSON.parse(localStorage.getItem('shopSettings') || '{}');
    
    if (Object.keys(settings).length > 0) {
        document.getElementById('settingsShopName').value = settings.shopName || '';
        document.getElementById('settingsGstNumber').value = settings.gstNumber || '';
        document.getElementById('settingsContactNumber').value = settings.contactNumber || '';
        document.getElementById('settingsStateCode').value = settings.stateCode || '';
        document.getElementById('settingsAddress').value = settings.address || '';
    }
}

// Number to words
function numberToWords(num) {
    const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
    const teens = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    const thousands = ['', 'Thousand', 'Lakh', 'Crore'];

    if (num === 0) return 'Zero';

    function convertHundreds(n) {
        let result = '';
        if (n >= 100) {
            result += ones[Math.floor(n / 100)] + ' Hundred ';
            n %= 100;
        }
        if (n >= 20) {
            result += tens[Math.floor(n / 10)] + ' ';
            n %= 10;
        } else if (n >= 10) {
            result += teens[n - 10] + ' ';
            n = 0;
        }
        result += ones[n];
        return result.trim();
    }

    let word = '';
    let groupIndex = 0;

    while (num > 0) {
        let group = num % (groupIndex === 0 ? 1000 : 100);
        
        if (groupIndex === 0) {
            group = num % 1000;
        } else {
            group = num % 100;
        }

        if (group > 0) {
            let groupWord = convertHundreds(group);
            if (groupIndex > 0) word = thousands[groupIndex] + ' ' + word;
            word = groupWord + ' ' + word;
        }

        if (groupIndex === 0) {
            num = Math.floor(num / 1000);
        } else {
            num = Math.floor(num / 100);
        }
        groupIndex++;
    }

    return word.trim() + ' Rupees Only';
}

// Generate invoice
function generateInvoice() {
    if (products.length === 0) {
        showAlert('error', 'Please add at least one product');
        return;
    }

    saveShopData();

    const shopName = document.getElementById('shopName').value;
    const gstNumber = document.getElementById('gstNumber').value;
    const contactNumber = document.getElementById('contactNumber').value;
    const shopAddress = document.getElementById('shopAddress').value;
    const stateCode = document.getElementById('stateCode').value;
    const termsOfDelivery = document.getElementById('termsOfDelivery').value;

    const invoiceNumber = document.getElementById('invoiceNumber').value;
    const invoiceDate = document.getElementById('invoiceDate').value;
    const customerName = document.getElementById('customerName').value;
    const customerContact = document.getElementById('customerContact').value;
    const customerMobile = document.getElementById('customerMobile').value;
    const customerState = document.getElementById('customerState').value;
    const customerAddress = document.getElementById('customerAddress').value;

    const cgstRate = parseFloat(document.getElementById('cgstRate').value) || 0;
    const sgstRate = parseFloat(document.getElementById('sgstRate').value) || 0;

    const subtotal = parseFloat(document.getElementById('subtotalDisplay').textContent);
    const cgst = parseFloat(document.getElementById('cgstDisplay').textContent);
    const sgst = parseFloat(document.getElementById('sgstDisplay').textContent);
    const grandTotal = parseFloat(document.getElementById('grandTotalDisplay').textContent);
    const roundOff = Math.round(grandTotal) - grandTotal;
    const finalTotal = Math.round(grandTotal);

    const amountInWords = numberToWords(finalTotal);

    const invoice = {
        id: Date.now(),
        invoiceNumber,
        customerName,
        finalTotal,
        invoiceDate,
        paymentStatus: 'Unpaid',
        data: {
            shopName, gstNumber, contactNumber, shopAddress, stateCode, termsOfDelivery,
            invoiceNumber, invoiceDate, customerName, customerContact, customerMobile, customerState, customerAddress,
            products: JSON.parse(JSON.stringify(products)), subtotal, cgst, sgst, roundOff, finalTotal, amountInWords, cgstRate, sgstRate
        }
    };

    allInvoices.push(invoice);
    localStorage.setItem('invoices', JSON.stringify(allInvoices));
    
    displayInvoicePreview();
    updateDashboard();
    
    document.getElementById('invoiceGeneratedModal').classList.add('active');
}

// Open save modal
function openSaveModal() {
    if (products.length === 0) {
        showAlert('error', 'Please add at least one product');
        return;
    }
    document.getElementById('saveModal').classList.add('active');
}

// Confirm save
function confirmSave() {
    closeModal('saveModal');
    saveInvoiceChanges();
}

// Save invoice changes
function saveInvoiceChanges() {
    saveShopData();

    const shopName = document.getElementById('shopName').value;
    const gstNumber = document.getElementById('gstNumber').value;
    const contactNumber = document.getElementById('contactNumber').value;
    const shopAddress = document.getElementById('shopAddress').value;
    const stateCode = document.getElementById('stateCode').value;
    const termsOfDelivery = document.getElementById('termsOfDelivery').value;

    const invoiceNumber = document.getElementById('invoiceNumber').value;
    const invoiceDate = document.getElementById('invoiceDate').value;
    const customerName = document.getElementById('customerName').value;
    const customerContact = document.getElementById('customerContact').value;
    const customerMobile = document.getElementById('customerMobile').value;
    const customerState = document.getElementById('customerState').value;
    const customerAddress = document.getElementById('customerAddress').value;

    const cgstRate = parseFloat(document.getElementById('cgstRate').value) || 0;
    const sgstRate = parseFloat(document.getElementById('sgstRate').value) || 0;

    const subtotal = parseFloat(document.getElementById('subtotalDisplay').textContent);
    const cgst = parseFloat(document.getElementById('cgstDisplay').textContent);
    const sgst = parseFloat(document.getElementById('sgstDisplay').textContent);
    const grandTotal = parseFloat(document.getElementById('grandTotalDisplay').textContent);
    const roundOff = Math.round(grandTotal) - grandTotal;
    const finalTotal = Math.round(grandTotal);

    const amountInWords = numberToWords(finalTotal);

    const invoice = allInvoices.find(inv => inv.id === editingInvoiceId);
    if (invoice) {
        invoice.customerName = customerName;
        invoice.finalTotal = finalTotal;
        invoice.invoiceDate = invoiceDate;
        invoice.data = {
            shopName, gstNumber, contactNumber, shopAddress, stateCode, termsOfDelivery,
            invoiceNumber, invoiceDate, customerName, customerContact, customerMobile, customerState, customerAddress,
            products: JSON.parse(JSON.stringify(products)), subtotal, cgst, sgst, roundOff, finalTotal, amountInWords, cgstRate, sgstRate
        };
        localStorage.setItem('invoices', JSON.stringify(allInvoices));
        updateDashboard();
        displayInvoicePreview();
        showAlert('success', 'Invoice updated successfully!');
    }
}

// Display invoice preview
function displayInvoicePreview() {
    const cgstRate = parseFloat(document.getElementById('cgstRate').value) || 0;
    const sgstRate = parseFloat(document.getElementById('sgstRate').value) || 0;

    const subtotal = parseFloat(document.getElementById('subtotalDisplay').textContent);
    const cgst = parseFloat(document.getElementById('cgstDisplay').textContent);
    const sgst = parseFloat(document.getElementById('sgstDisplay').textContent);
    const grandTotal = parseFloat(document.getElementById('grandTotalDisplay').textContent);
    const roundOff = Math.round(grandTotal) - grandTotal;
    const finalTotal = Math.round(grandTotal);

    const amountInWords = numberToWords(finalTotal);

    let productsHTML = '';
    products.forEach(product => {
        productsHTML += `
            <tr>
                <td>${product.slNo}</td>
                <td>${product.description}</td>
                <td>${product.hsnCode}</td>
                <td>${product.quantity}</td>
                <td>₹${product.rate.toFixed(2)}</td>
                <td>₹${product.amount.toFixed(2)}</td>
            </tr>
        `;
    });

    const shopName = document.getElementById('shopName').value;
    const gstNumber = document.getElementById('gstNumber').value;
    const contactNumber = document.getElementById('contactNumber').value;
    const shopAddress = document.getElementById('shopAddress').value;
    const stateCode = document.getElementById('stateCode').value;
    const termsOfDelivery = document.getElementById('termsOfDelivery').value;

    const invoiceNumber = document.getElementById('invoiceNumber').value;
    const invoiceDate = document.getElementById('invoiceDate').value;
    const customerName = document.getElementById('customerName').value;
    const customerContact = document.getElementById('customerContact').value;
    const customerMobile = document.getElementById('customerMobile').value;
    const customerState = document.getElementById('customerState').value;
    const customerAddress = document.getElementById('customerAddress').value;

    const invoiceHTML = `
        <div class="invoice-print" style="padding: 20px; font-size: 11px;">
            <div class="invoice-header-print">
                <h2>TAX INVOICE</h2>
                <h3>${shopName}</h3>
                <p>${shopAddress}</p>
                <p>GST: ${gstNumber} | Contact: ${contactNumber}</p>
            </div>

            <div class="invoice-details-print">
                <div class="invoice-section-print">
                    <h3>Invoice Details</h3>
                    <p><strong>Invoice No:</strong> ${invoiceNumber}</p>
                    <p><strong>Date:</strong> ${new Date(invoiceDate).toLocaleDateString('en-GB')}</p>
                    <p><strong>State Code:</strong> ${stateCode}</p>
                    <p><strong>Terms:</strong> ${termsOfDelivery || 'N/A'}</p>
                </div>
                <div class="invoice-section-print">
                    <h3>Customer Details</h3>
                    <p><strong>Name:</strong> ${customerName}</p>
                    <p><strong>Contact:</strong> ${customerContact}</p>
                    <p><strong>Mobile:</strong> ${customerMobile || 'N/A'}</p>
                    <p><strong>State:</strong> ${customerState}</p>
                    <p><strong>Address:</strong> ${customerAddress}</p>
                </div>
            </div>

            <h3 style="margin: 10px 0 5px 0; border-bottom: 1px solid #000; padding-bottom: 3px;">Order Details</h3>
            <table class="invoice-table-print">
                <thead>
                    <tr>
                        <th style="width: 8%;">Sl</th>
                        <th style="width: 35%;">Description</th>
                        <th style="width: 10%;">HSN</th>
                        <th style="width: 10%; text-align: right;">Qty</th>
                        <th style="width: 15%; text-align: right;">Rate</th>
                        <th style="width: 15%; text-align: right;">Amount</th>
                    </tr>
                </thead>
                <tbody>
                    ${productsHTML}
                </tbody>
            </table>

            <table class="invoice-amount-table" style="width: 50%; margin-top: 8px;">
                <tr>
                    <td class="label">Subtotal</td>
                    <td class="value">₹${subtotal.toFixed(2)}</td>
                </tr>
                <tr>
                    <td class="label">CGST (${cgstRate}%)</td>
                    <td class="value">₹${cgst.toFixed(2)}</td>
                </tr>
                <tr>
                    <td class="label">SGST (${sgstRate}%)</td>
                    <td class="value">₹${sgst.toFixed(2)}</td>
                </tr>
                <tr>
                    <td class="label">Round Off</td>
                    <td class="value">₹${roundOff.toFixed(2)}</td>
                </tr>
                <tr class="total-row">
                    <td class="label">Grand Total</td>
                    <td class="value">₹${finalTotal}</td>
                </tr>
            </table>

            <div class="amount-words-print">
                Amount in Words: ${amountInWords}
            </div>

            <div class="invoice-signatures-print">
                <div class="signature-box-print">
                    <div class="signature-line-print">Customer Signature</div>
                </div>
                <div class="signature-box-print">
                    <div class="signature-line-print">Authorised Signatory</div>
                </div>
            </div>
        </div>
    `;

    document.getElementById('invoicePreview').innerHTML = invoiceHTML;
    document.getElementById('invoicePreview').classList.add('active');

    setTimeout(() => {
        document.getElementById('invoicePreview').scrollIntoView({ behavior: 'smooth' });
    }, 100);
}

// Generate PDF content
function generatePDFContent(invoice) {
    const cgstRate = invoice.data.cgstRate || 0;
    const sgstRate = invoice.data.sgstRate || 0;

    const productsHTML = invoice.data.products.map(p => `
        <tr>
            <td>${p.slNo}</td>
            <td>${p.description}</td>
            <td>${p.hsnCode}</td>
            <td style="text-align: right;">${p.quantity}</td>
            <td style="text-align: right;">₹${p.rate.toFixed(2)}</td>
            <td style="text-align: right;">₹${p.amount.toFixed(2)}</td>
        </tr>
    `).join('');

    return `
        <div class="invoice-print" style="padding: 20px; font-size: 11px;">
            <div class="invoice-header-print">
                <h2>TAX INVOICE</h2>
                <h3>${invoice.data.shopName}</h3>
                <p>${invoice.data.shopAddress}</p>
                <p>GST: ${invoice.data.gstNumber} | Contact: ${invoice.data.contactNumber}</p>
            </div>

            <div class="invoice-details-print">
                <div class="invoice-section-print">
                    <h3>Invoice Details</h3>
                    <p><strong>Invoice No:</strong> ${invoice.data.invoiceNumber}</p>
                    <p><strong>Date:</strong> ${new Date(invoice.data.invoiceDate).toLocaleDateString('en-GB')}</p>
                    <p><strong>State Code:</strong> ${invoice.data.stateCode}</p>
                    <p><strong>Terms:</strong> ${invoice.data.termsOfDelivery || 'N/A'}</p>
                </div>
                <div class="invoice-section-print">
                    <h3>Customer Details</h3>
                    <p><strong>Name:</strong> ${invoice.data.customerName}</p>
                    <p><strong>Contact:</strong> ${invoice.data.customerContact}</p>
                    <p><strong>Mobile:</strong> ${invoice.data.customerMobile || 'N/A'}</p>
                    <p><strong>State:</strong> ${invoice.data.customerState}</p>
                    <p><strong>Address:</strong> ${invoice.data.customerAddress}</p>
                </div>
            </div>

            <h3 style="margin: 10px 0 5px 0; border-bottom: 1px solid #000; padding-bottom: 3px;">Order Details</h3>
            <table class="invoice-table-print">
                <thead>
                    <tr>
                        <th style="width: 8%;">Sl</th>
                        <th style="width: 35%;">Description</th>
                        <th style="width: 10%;">HSN</th>
                        <th style="width: 10%; text-align: right;">Qty</th>
                        <th style="width: 15%; text-align: right;">Rate</th>
                        <th style="width: 15%; text-align: right;">Amount</th>
                    </tr>
                </thead>
                <tbody>
                    ${productsHTML}
                </tbody>
            </table>

            <table class="invoice-amount-table" style="width: 50%; margin-top: 8px;">
                <tr>
                    <td class="label">Subtotal</td>
                    <td class="value">₹${invoice.data.subtotal.toFixed(2)}</td>
                </tr>
                <tr>
                    <td class="label">CGST (${cgstRate}%)</td>
                    <td class="value">₹${invoice.data.cgst.toFixed(2)}</td>
                </tr>
                <tr>
                    <td class="label">SGST (${sgstRate}%)</td>
                    <td class="value">₹${invoice.data.sgst.toFixed(2)}</td>
                </tr>
                <tr>
                    <td class="label">Round Off</td>
                    <td class="value">₹${invoice.data.roundOff.toFixed(2)}</td>
                </tr>
                <tr class="total-row">
                    <td class="label">Grand Total</td>
                    <td class="value">₹${invoice.data.finalTotal}</td>
                </tr>
            </table>

            <div class="amount-words-print">
                Amount in Words: ${invoice.data.amountInWords}
            </div>

            <div class="invoice-signatures-print">
                <div class="signature-box-print">
                    <div class="signature-line-print">Customer Signature</div>
                </div>
                <div class="signature-box-print">
                    <div class="signature-line-print">Authorised Signatory</div>
                </div>
            </div>
        </div>
    `;
}

// Download invoice PDF
function downloadInvoicePDF(invoiceId) {
    const invoice = allInvoices.find(inv => inv.id === invoiceId);
    if (!invoice) {
        showAlert('error', 'Invoice not found');
        return;
    }

    const tempDiv = document.createElement('div');
    tempDiv.style.position = 'absolute';
    tempDiv.style.left = '-9999px';
    tempDiv.innerHTML = generatePDFContent(invoice);
    tempDiv.style.padding = '0';
    tempDiv.style.background = 'white';
    tempDiv.style.width = '210mm';
    tempDiv.style.fontFamily = 'Arial, sans-serif';
    document.body.appendChild(tempDiv);

    html2canvas(tempDiv, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        width: 210 * 3.78,
        height: 297 * 3.78
    }).then(canvas => {
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF('p', 'mm', 'a4');
        const imgData = canvas.toDataURL('image/png');
        const imgWidth = 210;
        const imgHeight = 297;

        pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
        pdf.save(`Invoice_${invoice.invoiceNumber}.pdf`);
        document.body.removeChild(tempDiv);
        showAlert('success', 'PDF downloaded successfully!');
    }).catch(err => {
        console.error('Error generating PDF:', err);
        document.body.removeChild(tempDiv);
        showAlert('error', 'Error generating PDF. Please try again.');
    });
}

// Toggle status dropdown
function toggleStatusDropdown(event, invoiceId) {
    event.stopPropagation();
    const dropdown = event.target.closest('.status-dropdown').querySelector('.status-dropdown-content');
    dropdown.classList.toggle('show');
}

// Change payment status
function changePaymentStatus(invoiceId, status) {
    const invoice = allInvoices.find(inv => inv.id === invoiceId);
    if (invoice) {
        invoice.paymentStatus = status;
        localStorage.setItem('invoices', JSON.stringify(allInvoices));
        updateDashboard();
        
        if (document.getElementById('invoiceSearchInput').value) {
            searchInvoices();
        } else {
            displayAllInvoices();
        }
        
        showAlert('success', `Invoice marked as ${status}`);
    }
}

// Open delete modal
function openDeleteModal(invoiceId) {
    invoiceToDelete = invoiceId;
    document.getElementById('deleteModal').classList.add('active');
}

// Close modal
function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

// Confirm delete
function confirmDelete() {
    if (invoiceToDelete) {
        allInvoices = allInvoices.filter(inv => inv.id !== invoiceToDelete);
        localStorage.setItem('invoices', JSON.stringify(allInvoices));
        updateDashboard();
        closeModal('deleteModal');
        
        if (document.getElementById('invoiceSearchInput').value) {
            searchInvoices();
        } else {
            displayAllInvoices();
        }
        
        showAlert('success', 'Invoice deleted successfully!');
    }
}

// Go to invoices tab
function goToInvoicesTab() {
    closeModal('invoiceGeneratedModal');
    switchTab({ preventDefault: () => {} }, 'invoices');
    const invoicesTab = document.querySelector('[onclick="switchTab(event, \'invoices\')"]');
    if (invoicesTab) {
        invoicesTab.classList.add('active');
    }
}

// Reset form
function resetForm() {
    products = [];
    serialNumber = 1;
    editingInvoiceId = null;
    editingProductIndex = null;

    document.getElementById('createPageTitle').textContent = 'Create New Invoice';
    document.getElementById('createPageSubtitle').textContent = 'Fill in the details below to generate a professional invoice.';
    document.getElementById('mainActionBtn').innerHTML = '<i class="fas fa-file-pdf"></i> Generate Invoice';
    document.getElementById('mainActionBtn').onclick = () => handleMainAction();

    document.getElementById('editModeBadge').classList.remove('show');
    document.getElementById('productDescription').value = '';
    document.getElementById('hsnCode').value = '';
    document.getElementById('quantity').value = '';
    document.getElementById('rate').value = '';
    document.getElementById('invoiceNumber').value = '';
    document.getElementById('customerName').value = '';
    document.getElementById('customerContact').value = '';
    document.getElementById('customerMobile').value = '';
    document.getElementById('customerState').value = '';
    document.getElementById('customerAddress').value = '';
    document.getElementById('invoicePreview').classList.remove('active');
    
    document.getElementById('addProductBtn').style.display = 'inline-flex';
    document.getElementById('updateProductBtn').style.display = 'none';
    document.getElementById('cancelEditBtn').style.display = 'none';
    document.getElementById('editProductBadge').classList.remove('show');
    
    displayProducts();
    calculateTotals();
}

// Load all invoices
function loadAllInvoices() {
    allInvoices = JSON.parse(localStorage.getItem('invoices') || '[]');
    displayAllInvoices();
}

// Display all invoices
function displayAllInvoices() {
    const tbody = document.getElementById('allInvoicesTable');
    tbody.innerHTML = '';

    if (allInvoices.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; color: var(--text-secondary);">No invoices found.</td></tr>';
        return;
    }

    allInvoices.forEach(invoice => {
        const badgeClass = invoice.paymentStatus === 'Paid' ? 'badge-paid' : 'badge-unpaid';
        const badgeIcon = invoice.paymentStatus === 'Paid' ? 'fa-check-circle' : 'fa-clock';
        tbody.innerHTML += `
            <tr>
                <td><strong>${invoice.invoiceNumber}</strong></td>
                <td>${invoice.customerName}</td>
                <td>${invoice.data?.customerContact || 'N/A'}</td>
                <td>₹${invoice.finalTotal.toFixed(2)}</td>
                <td>${new Date(invoice.invoiceDate).toLocaleDateString('en-GB')}</td>
                <td>
                    <div class="status-dropdown">
                        <button class="status-btn ${badgeClass}" onclick="toggleStatusDropdown(event, ${invoice.id})">
                            <i class="fas ${badgeIcon}"></i> ${invoice.paymentStatus}
                            <i class="fas fa-chevron-down" style="font-size: 0.7em;"></i>
                        </button>
                        <div class="status-dropdown-content">
                            <button class="status-option paid" onclick="changePaymentStatus(${invoice.id}, 'Paid'); this.closest('.status-dropdown-content').classList.remove('show');">
                                <i class="fas fa-check-circle"></i> Paid
                            </button>
                            <button class="status-option unpaid" onclick="changePaymentStatus(${invoice.id}, 'Unpaid'); this.closest('.status-dropdown-content').classList.remove('show');">
                                <i class="fas fa-clock"></i> Unpaid
                            </button>
                        </div>
                    </div>
                </td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-warning btn-small" onclick="editInvoice(${invoice.id})" title="Edit Invoice">
                            <i class="fas fa-edit"></i> Edit
                        </button>
                        <button class="btn btn-primary btn-small" onclick="downloadInvoicePDF(${invoice.id})" title="Download PDF">
                            <i class="fas fa-download"></i> Download
                        </button>
                        <button class="btn btn-danger btn-small" onclick="openDeleteModal(${invoice.id})" title="Delete Invoice">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                    </div>
                </td>
            </tr>
        `;
    });
    
    document.getElementById('searchResultsCount').textContent = '';
}

// Update dashboard
function updateDashboard() {
    const tbody = document.getElementById('recentInvoicesTable');
    tbody.innerHTML = '';

    if (allInvoices.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: var(--text-secondary);">No invoices yet. Create your first invoice!</td></tr>';
    } else {
        const recent = allInvoices.slice(-5).reverse();
        recent.forEach(invoice => {
            const badgeClass = invoice.paymentStatus === 'Paid' ? 'badge-paid' : 'badge-unpaid';
            const badgeIcon = invoice.paymentStatus === 'Paid' ? 'fa-check-circle' : 'fa-clock';
            tbody.innerHTML += `
                <tr>
                    <td><strong>${invoice.invoiceNumber}</strong></td>
                    <td>${invoice.customerName}</td>
                    <td>₹${invoice.finalTotal.toFixed(2)}</td>
                    <td>${new Date(invoice.invoiceDate).toLocaleDateString('en-GB')}</td>
                    <td>
                        <div class="status-dropdown">
                            <button class="status-btn ${badgeClass}" onclick="toggleStatusDropdown(event, ${invoice.id})">
                                <i class="fas ${badgeIcon}"></i> ${invoice.paymentStatus}
                                <i class="fas fa-chevron-down" style="font-size: 0.7em;"></i>
                            </button>
                            <div class="status-dropdown-content">
                                <button class="status-option paid" onclick="changePaymentStatus(${invoice.id}, 'Paid'); this.closest('.status-dropdown-content').classList.remove('show');">
                                    <i class="fas fa-check-circle"></i> Paid
                                </button>
                                <button class="status-option unpaid" onclick="changePaymentStatus(${invoice.id}, 'Unpaid'); this.closest('.status-dropdown-content').classList.remove('show');">
                                    <i class="fas fa-clock"></i> Unpaid
                                </button>
                            </div>
                        </div>
                    </td>
                    <td>
                        <div class="action-buttons">
                            <button class="btn btn-warning btn-small" onclick="editInvoice(${invoice.id})" title="Edit Invoice">
                                <i class="fas fa-edit"></i> Edit
                            </button>
                            <button class="btn btn-primary btn-small" onclick="downloadInvoicePDF(${invoice.id})" title="Download PDF">
                                <i class="fas fa-download"></i> Download
                            </button>
                            <button class="btn btn-danger btn-small" onclick="openDeleteModal(${invoice.id})" title="Delete Invoice">
                                <i class="fas fa-trash"></i> Delete
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        });
    }

    document.getElementById('totalInvoices').textContent = allInvoices.length;
    
    const paidRevenue = allInvoices
        .filter(inv => inv.paymentStatus === 'Paid')
        .reduce((sum, inv) => sum + inv.finalTotal, 0);
    document.getElementById('totalRevenue').textContent = '₹' + paidRevenue.toFixed(2);
    
    const paidCount = allInvoices.filter(inv => inv.paymentStatus === 'Paid').length;
    const unpaidCount = allInvoices.filter(inv => inv.paymentStatus === 'Unpaid').length;
    
    document.getElementById('paidInvoices').textContent = paidCount;
    document.getElementById('unpaidInvoices').textContent = unpaidCount;
}

// Show alert
function showAlert(type, message) {
    const alert = document.getElementById(type === 'success' ? 'successAlert' : 'errorAlert');
    alert.querySelector('span').textContent = message;
    alert.classList.add('show');
    setTimeout(() => alert.classList.remove('show'), 4000);
}

// Save settings
// function saveSettings() {
//     const settings = {
//         shopName: document.getElementById('settingsShopName').value,
//         gstNumber: document.getElementById('settingsGstNumber').value,
//         contactNumber: document.getElementById('settingsContactNumber').value,
//         stateCode: document.getElementById('settingsStateCode').value,
//         address: document.getElementById('settingsAddress').value
//     };
//     localStorage.setItem('shopSettings', JSON.stringify(settings));
//     showAlert('success', 'Settings saved successfully!');
// }

function saveSettings() {
    // 1. Get values from Settings form
    const settings = {
        shopName: document.getElementById('settingsShopName').value,
        gstNumber: document.getElementById('settingsGstNumber').value,
        contactNumber: document.getElementById('settingsContactNumber').value,
        stateCode: document.getElementById('settingsStateCode').value,
        address: document.getElementById('settingsAddress').value
    };

    // 2. Save to 'shopSettings' (So they stay in the Settings tab)
    localStorage.setItem('shopSettings', JSON.stringify(settings));

    // 3. Save to 'shopkeeperData' (So they appear in the Create Invoice tab)
    // Note: We map 'address' to 'shopAddress' because the keys are different
    const shopkeeperData = {
        shopName: settings.shopName,
        gstNumber: settings.gstNumber,
        contactNumber: settings.contactNumber,
        shopAddress: settings.address, 
        stateCode: settings.stateCode,
        termsOfDelivery: "" // Optional: keep blank or preserve existing
    };
    localStorage.setItem('shopkeeperData', JSON.stringify(shopkeeperData));

    // 4. Update the Create Invoice inputs immediately (if they are empty)
    document.getElementById('shopName').value = settings.shopName;
    document.getElementById('gstNumber').value = settings.gstNumber;
    document.getElementById('contactNumber').value = settings.contactNumber;
    document.getElementById('shopAddress').value = settings.address;
    document.getElementById('stateCode').value = settings.stateCode;

    showAlert('success', 'Settings saved and defaults applied!');
}

// Close modal when clicking outside
window.onclick = function(event) {
    const deleteModal = document.getElementById('deleteModal');
    const saveModal = document.getElementById('saveModal');
    const invoiceGeneratedModal = document.getElementById('invoiceGeneratedModal');
    if (event.target === deleteModal) {
        closeModal('deleteModal');
    }
    if (event.target === saveModal) {
        closeModal('saveModal');
    }
    if (event.target === invoiceGeneratedModal) {
        closeModal('invoiceGeneratedModal');
    }
}
