// ============================================
// Cure Diet - Reports JavaScript (بدون أسابيع أو تواريخ)
// ============================================

// ===== Firebase Configuration =====
const firebaseConfig = {
    apiKey: "AIzaSyC4RGoo0fCWYgliOiC2NR5-hKmUaUhjPWI",
    authDomain: "menu-cdd1d.firebaseapp.com",
    projectId: "menu-cdd1d",
    storageBucket: "menu-cdd1d.firebasestorage.app",
    messagingSenderId: "901844363431",
    appId: "1:901844363431:web:4cec46b053a0a7f878d382",
    measurementId: "G-569LE65Q2Z"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// ============================================================
// ===== المتغيرات العامة =====
// ============================================================

let allOrders = [];
let filteredOrders = [];
let selectedOrders = new Set();
let menusList = [];

// ============================================================
// ===== جلب البيانات =====
// ============================================================

async function loadReports() {
    console.log('📡 Loading reports...');
    const tbody = document.getElementById('ordersTable');
    tbody.innerHTML = `
        <tr>
            <td colspan="13" class="text-center py-5">
                <div class="spinner-border text-primary" role="status"></div>
                <p class="mt-2">جاري تحميل الطلبات...</p>
            </td>
        </tr>
    `;
    
    try {
        const menusSnapshot = await db.collection('menus').get();
        menusList = [];
        menusSnapshot.forEach(doc => {
            menusList.push({ id: doc.id, name: doc.data().name });
        });
        populateMenuFilter();
        
        const ordersSnapshot = await db.collection('orders')
            .orderBy('timestamp', 'desc')
            .get();
        
        allOrders = [];
        ordersSnapshot.forEach(doc => {
            const data = doc.data();
            allOrders.push({
                id: doc.id,
                ...data
            });
        });
        
        console.log('📊 Orders loaded:', allOrders.length);
        selectedOrders.clear();
        applyFilters();
        
    } catch (error) {
        console.error('❌ Error loading reports:', error);
        tbody.innerHTML = `
            <tr>
                <td colspan="13" class="text-center py-5 text-danger">
                    ⚠️ خطأ في تحميل البيانات: ${error.message}
                    <br>
                    <button class="btn btn-primary btn-sm mt-2" onclick="loadReports()">🔄 إعادة المحاولة</button>
                </td>
            </tr>
        `;
    }
}

// ============================================================
// ===== populate Menu Filter =====
// ============================================================

function populateMenuFilter() {
    const select = document.getElementById('filterMenu');
    if (!select) return;
    select.innerHTML = '<option value="">كل المنيوات</option>';
    menusList.forEach(menu => {
        select.innerHTML += `<option value="${menu.name}">${menu.name}</option>`;
    });
}

// ============================================================
// ===== apply Filters =====
// ============================================================

function applyFilters() {
    const searchName = document.getElementById('searchName').value.toLowerCase().trim();
    const filterMenu = document.getElementById('filterMenu').value;
    const filterStatus = document.getElementById('filterStatus').value;
    
    filteredOrders = allOrders.filter(order => {
        if (searchName && !(order.customer_name || '').toLowerCase().includes(searchName)) {
            return false;
        }
        if (filterMenu && order.menu !== filterMenu) {
            return false;
        }
        if (filterStatus && order.status !== filterStatus) {
            return false;
        }
        return true;
    });
    
    renderTable();
    updateStats();
}

// ============================================================
// ===== render Table =====
// ============================================================

function renderTable() {
    const tbody = document.getElementById('ordersTable');
    document.getElementById('ordersCount').textContent = filteredOrders.length + ' طلب';
    document.getElementById('selectedCount').textContent = selectedOrders.size + ' محدد';
    
    if (filteredOrders.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="13" class="text-center py-5 text-muted">
                    📭 لا توجد طلبات تطابق معايير البحث
                </td>
            </tr>
        `;
        return;
    }
    
    let html = '';
    filteredOrders.forEach((order, index) => {
        const isChecked = selectedOrders.has(order.id) ? 'checked' : '';
        
        html += `
            <tr>
                <td>
                    <input type="checkbox" class="order-checkbox" data-id="${order.id}" ${isChecked} onchange="toggleOrder('${order.id}')">
                </td>
                <td>${index + 1}</td>
                <td style="font-size:11px;color:#6c757d;">${order.timestamp || order.createdAt || '-'}</td>
                <td><strong>${order.menu || '-'}</strong></td>
                <td><strong>${order.day || '-'}</strong></td>
                <td><strong>${order.customer_name || '-'}</strong></td>
                <td>${order.breakfast || '-'}</td>
                <td>${order.lunch || '-'}</td>
                <td>${order.dinner || '-'}</td>
                <td>${order.snack || '-'}</td>
                <td>${order.salad || '-'}</td>
                <td>
                    <select class="form-select form-select-sm" style="width:100px;font-size:12px;" onchange="updateStatus('${order.id}', this.value)">
                        <option value="جديد" ${order.status === 'جديد' ? 'selected' : ''}>جديد</option>
                        <option value="مكتمل" ${order.status === 'مكتمل' ? 'selected' : ''}>مكتمل</option>
                        <option value="ملغي" ${order.status === 'ملغي' ? 'selected' : ''}>ملغي</option>
                    </select>
                </td>
                <td>
                    <button class="delete-btn" onclick="deleteSingleOrder('${order.id}')" title="حذف">🗑</button>
                </td>
            </tr>
        `;
    });
    tbody.innerHTML = html;
}

// ============================================================
// ===== update Stats =====
// ============================================================

function updateStats() {
    document.getElementById('totalOrders').textContent = allOrders.length;
    
    const uniqueCustomers = new Set(allOrders.map(o => o.customer_name).filter(Boolean));
    document.getElementById('totalCustomers').textContent = uniqueCustomers.size;
    
    const uniqueMenus = new Set(allOrders.map(o => o.menu).filter(Boolean));
    document.getElementById('totalMenus').textContent = uniqueMenus.size;
    
    const newOrders = allOrders.filter(o => o.status === 'جديد');
    document.getElementById('newOrders').textContent = newOrders.length;
    
    const completedOrders = allOrders.filter(o => o.status === 'مكتمل');
    document.getElementById('completedOrders').textContent = completedOrders.length;
    
    // ✅ إحصائيات الوجبات
    updateMealsStats();
}

// ============================================================
// ===== إحصائيات الوجبات =====
// ============================================================

function updateMealsStats() {
    const container = document.getElementById('mealsStatsRow');
    const countBadge = document.getElementById('totalMealsCount');
    if (!container) return;
    
    const mealsCount = {};
    let totalMeals = 0;
    
    const mealFields = [
        { field: 'breakfast', label: 'الفطور', icon: '🍳' },
        { field: 'lunch', label: 'الغداء', icon: '🍗' },
        { field: 'dinner', label: 'العشاء', icon: '🌙' },
        { field: 'snack', label: 'السناك', icon: '🍰' },
        { field: 'salad', label: 'السلطة', icon: '🥗' }
    ];
    
    filteredOrders.forEach(order => {
        mealFields.forEach(mf => {
            const value = order[mf.field];
            if (value && value.trim() !== '' && value !== '-') {
                const key = mf.field + '::' + value.trim();
                if (!mealsCount[key]) {
                    mealsCount[key] = {
                        field: mf.field,
                        mealType: mf.label,
                        icon: mf.icon,
                        name: value.trim(),
                        count: 0
                    };
                }
                mealsCount[key].count++;
                totalMeals++;
            }
        });
    });
    
    const mealsArray = Object.values(mealsCount).sort((a, b) => b.count - a.count);
    
    if (countBadge) countBadge.textContent = totalMeals + ' وجبة';
    
    if (mealsArray.length === 0) {
        container.innerHTML = `
            <div class="col-12 text-center py-4 text-muted">
                📭 لا توجد وجبات لعرضها
            </div>
        `;
        return;
    }
    
    let html = '';
    mealsArray.forEach(meal => {
        html += `
            <div class="col-6 col-md-4 col-lg-3">
                <div class="meal-stat-card">
                    <div class="meal-stat-header">
                        <span class="meal-type-label">${meal.icon} ${meal.mealType}</span>
                    </div>
                    <div class="meal-stat-body">
                        <div class="meal-stat-name">${meal.name}</div>
                        <div class="meal-stat-count">${meal.count}</div>
                        <div class="meal-stat-label">مرة</div>
                    </div>
                </div>
            </div>
        `;
    });
    container.innerHTML = html;
}

// ============================================================
// ===== دوال التحديد =====
// ============================================================

function toggleOrder(id) {
    if (selectedOrders.has(id)) {
        selectedOrders.delete(id);
    } else {
        selectedOrders.add(id);
    }
    document.getElementById('selectedCount').textContent = selectedOrders.size + ' محدد';
}

function toggleSelectAll() {
    const checked = document.getElementById('selectAllCheckbox').checked;
    if (checked) {
        filteredOrders.forEach(order => selectedOrders.add(order.id));
    } else {
        selectedOrders.clear();
    }
    renderTable();
}

// ============================================================
// ===== دوال الحذف =====
// ============================================================

async function deleteSingleOrder(id) {
    if (!confirm('⚠️ هل أنت متأكد من حذف هذا الطلب؟')) return;
    
    try {
        await db.collection('orders').doc(id).delete();
        showToast('✅ تم حذف الطلب بنجاح', 'success');
        loadReports();
    } catch (error) {
        console.error('❌ Error:', error);
        showToast('❌ خطأ في الحذف: ' + error.message, 'error');
    }
}

async function deleteSelectedOrders() {
    if (selectedOrders.size === 0) {
        showToast('⚠️ لم تختار أي طلبات للحذف', 'warning');
        return;
    }
    
    if (!confirm(`⚠️ هل أنت متأكد من حذف ${selectedOrders.size} طلب/طلبات؟`)) return;
    
    try {
        let count = 0;
        for (const id of selectedOrders) {
            await db.collection('orders').doc(id).delete();
            count++;
        }
        selectedOrders.clear();
        showToast(`✅ تم حذف ${count} طلب بنجاح`, 'success');
        loadReports();
    } catch (error) {
        console.error('❌ Error:', error);
        showToast('❌ خطأ في الحذف: ' + error.message, 'error');
    }
}

async function deleteFilteredOrders() {
    if (filteredOrders.length === 0) {
        showToast('⚠️ لا توجد طلبات مظهرة للحذف', 'warning');
        return;
    }
    
    if (!confirm(`⚠️ هل أنت متأكد من حذف ${filteredOrders.length} طلب/طلبات (المظهرة)؟`)) return;
    
    try {
        let count = 0;
        for (const order of filteredOrders) {
            await db.collection('orders').doc(order.id).delete();
            count++;
        }
        selectedOrders.clear();
        showToast(`✅ تم حذف ${count} طلب بنجاح`, 'success');
        loadReports();
    } catch (error) {
        console.error('❌ Error:', error);
        showToast('❌ خطأ في الحذف: ' + error.message, 'error');
    }
}

async function deleteAllOrders() {
    if (allOrders.length === 0) {
        showToast('⚠️ لا توجد طلبات للحذف', 'warning');
        return;
    }
    
    if (!confirm(`⚠️ هل أنت متأكد من حذف ${allOrders.length} طلب/طلبات (جميع الطلبات)؟`)) return;
    
    try {
        let count = 0;
        for (const order of allOrders) {
            await db.collection('orders').doc(order.id).delete();
            count++;
        }
        selectedOrders.clear();
        showToast(`✅ تم حذف ${count} طلب بنجاح`, 'success');
        loadReports();
    } catch (error) {
        console.error('❌ Error:', error);
        showToast('❌ خطأ في الحذف: ' + error.message, 'error');
    }
}

// ============================================================
// ===== تحديث حالة الطلب =====
// ============================================================

async function updateStatus(id, status) {
    try {
        await db.collection('orders').doc(id).update({ status: status });
        showToast('✅ تم تحديث الحالة', 'success');
        loadReports();
    } catch (error) {
        console.error('❌ Error:', error);
        showToast('❌ خطأ في التحديث: ' + error.message, 'error');
    }
}

// ============================================================
// ===== Export CSV =====
// ============================================================

function exportCSV() {
    if (filteredOrders.length === 0) {
        showToast('⚠️ لا توجد بيانات لتصديرها', 'warning');
        return;
    }
    
    const headers = ['وقت الطلب', 'المنيو', 'اليوم', 'العميل', 'الفطور', 'الغداء', 'العشاء', 'السناك', 'السلطة', 'الحالة'];
    const rows = filteredOrders.map(order => [
        order.timestamp || order.createdAt || '',
        order.menu || '',
        order.day || '',
        order.customer_name || '',
        order.breakfast || '',
        order.lunch || '',
        order.dinner || '',
        order.snack || '',
        order.salad || '',
        order.status || 'جديد'
    ]);
    
    let csv = headers.join(',') + '\n';
    rows.forEach(row => {
        csv += row.map(cell => `"${cell}"`).join(',') + '\n';
    });
    
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `طلبات_كيور_دايت_${new Date().toLocaleDateString()}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
    
    showToast('📥 تم تصدير البيانات بنجاح', 'success');
}

// ============================================================
// ===== Toast Messages =====
// ============================================================

function showToast(text, type = 'success') {
    const container = document.getElementById('toastContainer') || createToastContainer();
    const toast = document.createElement('div');
    toast.className = `toast-custom ${type}`;
    const icons = { success: '✅', error: '❌', warning: '⚠️' };
    toast.innerHTML = `<span>${icons[type] || '📌'}</span><span>${text}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(100px)';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function createToastContainer() {
    const container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container';
    document.body.appendChild(container);
    return container;
}

// ============================================================
// ===== التشغيل عند التحميل =====
// ============================================================

document.addEventListener('DOMContentLoaded', function() {
    console.log('✅ reports.js loaded');
    loadReports();
});

// ===== جعل الدوال متاحة عالمياً =====
window.loadReports = loadReports;
window.applyFilters = applyFilters;
window.exportCSV = exportCSV;
window.deleteSingleOrder = deleteSingleOrder;
window.deleteSelectedOrders = deleteSelectedOrders;
window.deleteFilteredOrders = deleteFilteredOrders;
window.deleteAllOrders = deleteAllOrders;
window.toggleOrder = toggleOrder;
window.toggleSelectAll = toggleSelectAll;
window.updateStatus = updateStatus;

console.log('✅ All reports functions defined!');

// ============================================================
// ===== فتح/قفل إحصائيات الوجبات =====
// ============================================================

function toggleMealsStats() {
    const row = document.getElementById('mealsStatsRow');
    const arrow = document.getElementById('mealsStatsArrow');
    
    if (!row || !arrow) return;
    
    if (row.style.display === 'none' || row.style.display === '') {
        row.style.display = 'flex';
        arrow.textContent = '▲';
    } else {
        row.style.display = 'none';
        arrow.textContent = '▼';
    }
}
