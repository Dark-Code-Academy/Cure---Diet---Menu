// ============================================
// Cure Diet - main.js (النسخة النهائية المفتوحة + دعم الآيفون)
// ============================================

console.log('✅ main.js loaded!');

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

console.log('✅ Firebase initialized');

// ============================================================
// ===== Constants =====
// ============================================================

const PHONE_NUMBER = '96566473580'; // تأكد أن الرقم بدون + وبدون مسافات
const DAYS_AR = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];

const MEAL_TYPES = [
    { id: 'breakfast', label: 'الفطور', icon: '🍳' },
    { id: 'lunch', label: 'الغداء', icon: '🍗' },
    { id: 'dinner', label: 'العشاء', icon: '🌙' },
    { id: 'snack', label: 'السناك', icon: '🍰' },
    { id: 'salad', label: 'السلطة', icon: '🥗' }
];

// ============================================================
// ===== Global Variables =====
// ============================================================

let menus = [];
let days = [];
let meals = [];
let currentMenuId = null;
let currentDayId = null;
let selectedMeals = {};
let selectedWeek = null;

// ============================================================
// ===== حساب تواريخ الأسبوع (داخلي فقط للأرشيف) =====
// ============================================================

function getCurrentWeekSaturday() {
    const today = new Date();
    const currentDay = today.getDay();
    const saturday = new Date(today);

    if (currentDay === 6) {
        saturday.setHours(0, 0, 0, 0);
        return saturday;
    }

    const daysToSaturday = currentDay + 1;
    saturday.setDate(today.getDate() - daysToSaturday);
    saturday.setHours(0, 0, 0, 0);
    return saturday;
}

function getWeekDates(weekOffset) {
    const saturday = getCurrentWeekSaturday();
    saturday.setDate(saturday.getDate() + (weekOffset * 7));

    const weekDates = [];
    for (let i = 0; i < 7; i++) {
        const date = new Date(saturday);
        date.setDate(saturday.getDate() + i);
        weekDates.push(date);
    }
    return weekDates;
}

function formatDateFull(date) {
    const d = String(date.getDate()).padStart(2, '0');
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const y = date.getFullYear();
    return d + '/' + m + '/' + y;
}

function getCurrentWeekInfo() {
    const dates = getWeekDates(0);
    return {
        week_number: 1,
        week_name: 'الأسبوع الحالي',
        start_date: formatDateFull(dates[0]),
        end_date: formatDateFull(dates[6]),
        is_current: true
    };
}

// ============================================================
// ===== Load Data from Firebase =====
// ============================================================

async function loadMenus() {
    try {
        const snapshot = await db.collection('menus').get();
        menus = [];
        snapshot.forEach(function(doc) {
            menus.push({ id: doc.id, name: doc.data().name, icon: doc.data().icon });
        });
        return menus;
    } catch (error) {
        return [];
    }
}

async function loadDays(menuId) {
    try {
        const snapshot = await db.collection('days').where('menu_id', '==', menuId).get();
        days = [];
        snapshot.forEach(function(doc) {
            days.push({ id: doc.id, day_name: doc.data().day_name });
        });
        return days;
    } catch (error) {
        return [];
    }
}

async function loadMeals(dayId) {
    try {
        const snapshot = await db.collection('meals').where('day_id', '==', dayId).get();
        meals = [];
        snapshot.forEach(function(doc) {
            meals.push({ id: doc.id, meal_type: doc.data().meal_type, option_name: doc.data().option_name });
        });
        return meals;
    } catch (error) {
        return [];
    }
}

// ============================================================
// ===== Render Functions =====
// ============================================================

async function renderMenus() {
    var container = document.getElementById('menusContainer');
    if (!container) return;

    container.innerHTML = '<div class="text-center py-5"><div class="spinner-border text-primary" role="status"></div><p class="mt-2">جاري تحميل المنيوات...</p></div>';
    await loadMenus();
    container.innerHTML = '';

    if (menus.length === 0) {
        container.innerHTML = '<div class="text-center py-5"><p class="text-muted">لا توجد منيوات حالياً</p></div>';
        return;
    }

    for (var m = 0; m < menus.length; m++) {
        var menu = menus[m];
        var col = document.createElement('div');
        col.className = 'col-6 col-md-3';
        col.innerHTML = '<div class="menu-btn" onclick="selectMenu(\'' + menu.id + '\')"><div class="icon">' + (menu.icon || '📋') + '</div><div class="name">' + menu.name + '</div></div>';
        container.appendChild(col);
    }

    document.getElementById('stepMenus').style.display = 'block';
    document.getElementById('stepDays').style.display = 'none';
    document.getElementById('stepMeals').style.display = 'none';
    document.getElementById('breadcrumbTitle').textContent = 'اختر المنيو';
    document.getElementById('stepCounter').textContent = 'الخطوة 1 من 3';
    document.getElementById('btnBack').style.display = 'none';
}

async function renderDays(menuId) {
    var container = document.getElementById('daysContainer');
    if (!container) return;

    container.innerHTML = '<div class="text-center py-5"><div class="spinner-border text-primary" role="status"></div><p class="mt-2">جاري تحميل الأيام...</p></div>';
    await loadDays(menuId);
    container.innerHTML = '';

    if (days.length === 0) {
        container.innerHTML = '<div class="text-center py-5"><p class="text-muted">لا توجد أيام لهذا المنيو</p></div>';
        return;
    }

    var weekDays = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];

    for (var d = 0; d < weekDays.length; d++) {
        var dayName = weekDays[d];
        var dayObj = null;

        for (var j = 0; j < days.length; j++) {
            if (days[j].day_name === dayName) {
                dayObj = days[j];
                break;
            }
        }

        if (!dayObj) continue;

        var col = document.createElement('div');
        col.className = 'col-4 col-md-2';
        // ✅ عرض كل الأيام مفتوحة بدون أي قفل أو تاريخ
        col.innerHTML = '<div class="day-btn" onclick="selectDay(\'' + dayObj.id + '\')"><span class="day-name">' + dayName + '</span></div>';
        container.appendChild(col);
    }

    document.getElementById('stepDays').style.display = 'block';
    document.getElementById('stepMeals').style.display = 'none';
}

async function renderMeals(dayId) {
    var container = document.getElementById('mealsContainer');
    if (!container) return;

    container.innerHTML = '<div class="text-center py-5"><div class="spinner-border text-primary" role="status"></div><p class="mt-2">جاري تحميل الوجبات...</p></div>';
    await loadMeals(dayId);
    container.innerHTML = '';

    var dayName = '';
    for (var i = 0; i < days.length; i++) {
        if (days[i].id === dayId) {
            dayName = days[i].day_name;
            break;
        }
    }

    for (var mt = 0; mt < MEAL_TYPES.length; mt++) {
        var mealType = MEAL_TYPES[mt];
        var options = [];
        for (var ml = 0; ml < meals.length; ml++) {
            if (meals[ml].meal_type === mealType.id) {
                options.push(meals[ml].option_name);
            }
        }

        var col = document.createElement('div');
        col.className = 'col-12 col-md-6 col-lg-4';
        var optionsHTML = '<option value="">-- اختر الصنف --</option>';
        for (var opt = 0; opt < options.length; opt++) {
            optionsHTML += '<option value="' + options[opt] + '">' + options[opt] + '</option>';
        }

        // ✅ إزالة أي قفل عن الوجبات
        col.innerHTML = '<div class="meal-card"><div class="card-header"><span><span class="meal-icon">' + mealType.icon + '</span> ' + mealType.label + '</span><span class="meal-status" id="status-' + mealType.id + '">⏳ لم يتم</span></div><div class="card-body"><select class="form-select" id="select-' + mealType.id + '" onchange="updateMeal(\'' + mealType.id + '\')">' + optionsHTML + '</select></div></div>';
        container.appendChild(col);
    }

    document.getElementById('stepDays').style.display = 'none';
    document.getElementById('stepMeals').style.display = 'block';
    document.getElementById('breadcrumbTitle').textContent = 'اختر وجباتك - ' + dayName;
    document.getElementById('stepCounter').textContent = 'الخطوة 3 من 3';
    document.getElementById('btnBack').style.display = 'inline-block';

    updateSummary();
    updateSubmitButton();
}

// ============================================================
// ===== Selection Functions =====
// ============================================================

function selectMenu(menuId) {
    currentMenuId = menuId;
    currentDayId = null;
    selectedMeals = {};
    selectedWeek = getCurrentWeekInfo(); // تعيين الأسبوع الحالي في الخلفية

    document.getElementById('stepMenus').style.display = 'none';
    document.getElementById('stepDays').style.display = 'block';
    document.getElementById('stepMeals').style.display = 'none';

    var menuName = '';
    for (var m = 0; m < menus.length; m++) {
        if (menus[m].id === menuId) { menuName = menus[m].name; break; }
    }
    document.getElementById('breadcrumbTitle').textContent = 'اختر اليوم - ' + menuName;
    document.getElementById('stepCounter').textContent = 'الخطوة 2 من 3';
    document.getElementById('btnBack').style.display = 'inline-block';

    renderDays(currentMenuId);
}

function selectDay(dayId) {
    currentDayId = dayId;
    selectedMeals = {};
    renderMeals(dayId);
}

function updateMeal(mealId) {
    var select = document.getElementById('select-' + mealId);
    if (!select) return;
    var value = select.value;
    var status = document.getElementById('status-' + mealId);

    if (value) {
        selectedMeals[mealId] = value;
        if (status) { status.textContent = '✅ تم الاختيار'; status.className = 'meal-status done'; }
    } else {
        delete selectedMeals[mealId];
        if (status) { status.textContent = '⏳ لم يتم'; status.className = 'meal-status'; }
    }

    updateSummary();
    updateSubmitButton();
}

// ============================================================
// ===== Summary and Submit =====
// ============================================================

function updateSummary() {
    var container = document.getElementById('orderSummary');
    if (!container) return;

    var mealLabels = { breakfast: 'الفطور', lunch: 'الغداء', dinner: 'العشاء', snack: 'السناك', salad: 'السلطة' };
    var mealIcons = { breakfast: '🍳', lunch: '🍗', dinner: '🌙', snack: '🍰', salad: '🥗' };

    var html = '';
    for (var i = 0; i < MEAL_TYPES.length; i++) {
        var meal = MEAL_TYPES[i];
        var value = selectedMeals[meal.id] || '';
        var isSelected = value !== '';
        html += '<div class="summary-item ' + (isSelected ? '' : 'missing') + '"><span class="label">' + mealIcons[meal.id] + ' ' + mealLabels[meal.id] + '</span><span class="value ' + (isSelected ? '' : 'text-danger') + '">' + (isSelected ? value : '❌ لم يختار') + '</span></div>';
    }

    var menuName = '';
    for (var m = 0; m < menus.length; m++) {
        if (menus[m].id === currentMenuId) { menuName = menus[m].name; break; }
    }
    var dayName = '';
    for (var d = 0; d < days.length; d++) {
        if (days[d].id === currentDayId) { dayName = days[d].day_name; break; }
    }

    html += '<div class="summary-item"><span class="label">📋 المنيو</span><span class="value">' + menuName + '</span></div>';
    html += '<div class="summary-item" style="border-bottom: none;"><span class="label">📅 اليوم</span><span class="value">' + dayName + '</span></div>';

    var nameInput = document.getElementById('customer_name');
    var name = nameInput ? nameInput.value || 'لم يكتب بعد' : 'لم يكتب بعد';
    html += '<div class="summary-item" style="border-top: 2px solid #e9ecef; margin-top: 6px; padding-top: 8px;"><span class="label">👤 الاسم</span><span class="value">' + name + '</span></div>';

    container.innerHTML = html;
}

function updateSubmitButton() {
    var btn = document.getElementById('submitOrder');
    var hint = document.getElementById('submitHint');
    if (!btn) return;

    var allSelected = true;
    for (var i = 0; i < MEAL_TYPES.length; i++) {
        if (!selectedMeals[MEAL_TYPES[i].id]) { allSelected = false; break; }
    }
    var nameInput = document.getElementById('customer_name');
    var name = nameInput ? nameInput.value.trim() : '';

    if (allSelected && name) {
        btn.disabled = false;
        if (hint) { hint.textContent = '✅ جاهز للإرسال'; hint.className = 'text-success small mt-2'; }
    } else {
        btn.disabled = true;
        if (hint) { hint.textContent = 'يرجى اختيار جميع الوجبات وكتابة الاسم'; hint.className = 'text-muted small mt-2'; }
    }
}

function goBack() {
    if (document.getElementById('stepMeals').style.display !== 'none') {
        document.getElementById('stepMeals').style.display = 'none';
        document.getElementById('stepDays').style.display = 'block';
        document.getElementById('breadcrumbTitle').textContent = 'اختر اليوم';
        document.getElementById('stepCounter').textContent = 'الخطوة 2 من 3';
    } else if (document.getElementById('stepDays').style.display !== 'none') {
        document.getElementById('stepDays').style.display = 'none';
        document.getElementById('stepMenus').style.display = 'block';
        document.getElementById('breadcrumbTitle').textContent = 'اختر المنيو';
        document.getElementById('stepCounter').textContent = 'الخطوة 1 من 3';
        document.getElementById('btnBack').style.display = 'none';
    }
}

async function submitOrder() {
    var nameInput = document.getElementById('customer_name');
    var name = nameInput ? nameInput.value.trim() : '';

    var allSelected = true;
    for (var i = 0; i < MEAL_TYPES.length; i++) {
        if (!selectedMeals[MEAL_TYPES[i].id]) { allSelected = false; break; }
    }

    if (!allSelected || !name) {
        alert('يرجى اختيار جميع الوجبات وكتابة الاسم');
        return;
    }

    var menuName = '';
    for (var m = 0; m < menus.length; m++) {
        if (menus[m].id === currentMenuId) { menuName = menus[m].name; break; }
    }
    var dayName = '';
    for (var d = 0; d < days.length; d++) {
        if (days[d].id === currentDayId) { dayName = days[d].day_name; break; }
    }

    // حساب التاريخ للحفظ في فايربيز فقط
    var startParts = selectedWeek.start_date.split('/');
    var startDate = new Date(startParts[2], startParts[1] - 1, startParts[0]);
    var dayIndex = DAYS_AR.indexOf(dayName);
    var selectedDate = new Date(startDate);
    selectedDate.setDate(startDate.getDate() + dayIndex);
    var orderDate = formatDateFull(selectedDate);

    try {
        await db.collection('orders').add({
            menu: menuName,
            day: dayName,
            order_date: orderDate,
            customer_name: name,
            breakfast: selectedMeals.breakfast || '',
            lunch: selectedMeals.lunch || '',
            dinner: selectedMeals.dinner || '',
            snack: selectedMeals.snack || '',
            salad: selectedMeals.salad || '',
            status: 'جديد',
            timestamp: new Date().toLocaleString('ar-EG', { timeZone: 'Asia/Kuwait' }),
            createdAt: new Date()
        });
    } catch (error) {
        console.error('❌ Error saving order:', error);
    }

    // ✅ رسالة الواتساب بنفس التنسيق المطلوب (بدون تواريخ)
    var message = '( يوم ' + dayName + ' )\n';
    message += 'الاسم : ' + name + '\n';
    message += 'الفطار : ' + (selectedMeals.breakfast || '') + '\n';
    message += 'الغداء : ' + (selectedMeals.lunch || '') + '\n';
    message += 'العشاء : ' + (selectedMeals.dinner || '') + '\n';
    message += 'الاسناك : ' + (selectedMeals.snack || '') + '\n';
    message += 'السلطة : ' + (selectedMeals.salad || '');

    var url = 'https://wa.me/' + PHONE_NUMBER + '?text=' + encodeURIComponent(message);

    // ✅ طريقة فتح الواتساب المتوافقة مع الآيفون والأندرويد
    var link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    alert('✅ تم إرسال الطلب بنجاح!');

    currentMenuId = null;
    currentDayId = null;
    selectedMeals = {};
    selectedWeek = null;
    if (nameInput) nameInput.value = '';
    document.getElementById('submitOrder').disabled = true;
    renderMenus();
}

// ============================================================
// ===== Event Listeners =====
// ============================================================

document.addEventListener('DOMContentLoaded', function() {
    var nameInput = document.getElementById('customer_name');
    if (nameInput) {
        nameInput.addEventListener('input', function() {
            updateSummary();
            updateSubmitButton();
        });
    }
    renderMenus();
});

window.selectMenu = selectMenu;
window.selectDay = selectDay;
window.updateMeal = updateMeal;
window.goBack = goBack;
window.submitOrder = submitOrder;
