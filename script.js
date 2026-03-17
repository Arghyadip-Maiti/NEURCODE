// State
let expenses = JSON.parse(localStorage.getItem('yearlyExpenses')) || {};
const YEARS = [2026, 2027, 2028, 2029, 2030];
let currentYear = 2026;

const defaultCategories = ['Food', 'Rent', 'Electricity', 'Internet', 'Grocery', 'Stationary', 'Travel', 'Others'];
let userCategories = JSON.parse(localStorage.getItem('userCategories')) || defaultCategories;

// DOM Elements
const yearList = document.getElementById('year-list');
const yearView = document.getElementById('year-view');
const monthView = document.getElementById('month-view');
const appTitle = document.getElementById('app-title');
const appSubtitle = document.getElementById('app-subtitle');

// Modal Elements
const dayModal = document.getElementById('day-modal');
const modalOverlay = document.getElementById('modal-overlay');
const closeModalBtn = document.getElementById('close-modal');
const modalDateTitle = document.getElementById('modal-date-title');
const dayTotalDisplay = document.getElementById('day-total-display');
const expenseList = document.getElementById('expense-list');
const addExpenseForm = document.getElementById('add-expense-form');
const expenseNameInput = document.getElementById('expense-name');
const expenseCategoryInput = document.getElementById('expense-category');
const expenseAmountInput = document.getElementById('expense-amount');
const expenseNameSuggestions = document.getElementById('expense-name-suggestions');

const openTagsBtn = document.getElementById('open-tags-btn');
const tagsModal = document.getElementById('tags-modal');
const closeTagsModalBtn = document.getElementById('close-tags-modal');
const addTagForm = document.getElementById('add-tag-form');
const newTagNameInput = document.getElementById('new-tag-name');
const tagsList = document.getElementById('tags-list');

const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
];

// Current Selection State
let selectedMonthIndex = null; // 0 to 11
let selectedDay = null; // 1 to 31

// Initialization
function init() {
    renderYearSidebar();
    renderYearView();
    appTitle.textContent = `Overview, ${currentYear}`;
    populateCategoryDropdown();
    populateExpenseSuggestions();
}

function populateCategoryDropdown() {
    expenseCategoryInput.innerHTML = '<option value="" disabled selected>Select category</option>';
    userCategories.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat;
        option.textContent = cat;
        expenseCategoryInput.appendChild(option);
    });
}

// Data Handling
function getMonthKey(monthIdx) {
    return `${currentYear}-${monthIdx}`;
}

function getMonthExpenses(monthIdx) {
    const key = getMonthKey(monthIdx);
    return expenses[key] || {};
}

function getDayExpenses(monthIdx, day) {
    const monthData = getMonthExpenses(monthIdx);
    return monthData[day] || [];
}

function getMonthTotal(monthIdx) {
    const monthData = getMonthExpenses(monthIdx);
    let total = 0;
    for (let day in monthData) {
        total += monthData[day].reduce((sum, exp) => sum + exp.amount, 0);
    }
    return total;
}

function getDayTotal(monthIdx, day) {
    const dayData = getDayExpenses(monthIdx, day);
    return dayData.reduce((sum, exp) => sum + exp.amount, 0);
}

function saveExpense(monthIdx, day, expenseObj) {
    const key = getMonthKey(monthIdx);
    if (!expenses[key]) expenses[key] = {};
    if (!expenses[key][day]) expenses[key][day] = [];
    
    expenses[key][day].push(expenseObj);
    updateLocalStorage();
    populateExpenseSuggestions();
}

function deleteExpense(monthIdx, day, expenseId) {
    const key = getMonthKey(monthIdx);
    if (expenses[key] && expenses[key][day]) {
        expenses[key][day] = expenses[key][day].filter(exp => exp.id !== expenseId);
        updateLocalStorage();
        populateExpenseSuggestions();
    }
}

function updateLocalStorage() {
    localStorage.setItem('yearlyExpenses', JSON.stringify(expenses));
}

function populateExpenseSuggestions() {
    const uniqueNames = new Set();
    for (const yearMonth in expenses) {
        for (const day in expenses[yearMonth]) {
            expenses[yearMonth][day].forEach(exp => {
                if (exp.name) uniqueNames.add(exp.name.trim());
            });
        }
    }
    
    expenseNameSuggestions.innerHTML = '';
    uniqueNames.forEach(name => {
        const option = document.createElement('option');
        option.value = name;
        expenseNameSuggestions.appendChild(option);
    });
}

// Formatting
function formatMoney(amount) {
    // Format to Indian Rupee (INR)
    return amount.toLocaleString('en-IN', { style: 'currency', currency: 'INR' });
}

function getDaysInMonth(year, monthIndex) {
    return new Date(year, monthIndex + 1, 0).getDate();
}

// Rendering Sidebar
function renderYearSidebar() {
    yearList.innerHTML = '';
    YEARS.forEach(year => {
        const li = document.createElement('li');
        li.innerHTML = `<i class="ph ph-calendar-blank"></i> ${year}`;
        if (year === currentYear) {
            li.classList.add('active');
        }
        li.addEventListener('click', () => {
            currentYear = year;
            renderYearSidebar();
            goBackToYearView();
        });
        yearList.appendChild(li);
    });
}

// Rendering Views
let pieChartInstance = null;

function renderExpenseBreakdown(monthIdx) {
    const expenseBreakdown = document.getElementById('expense-breakdown');
    if (monthIdx === null) {
        expenseBreakdown.classList.add('hidden');
        return;
    }
    
    let totalsByTag = {};
    const mData = getMonthExpenses(monthIdx);
    for (let d in mData) {
        mData[d].forEach(exp => {
            totalsByTag[exp.category] = (totalsByTag[exp.category] || 0) + exp.amount;
        });
    }
    
    const tags = Object.keys(totalsByTag).sort((a,b) => totalsByTag[b] - totalsByTag[a]);
    
    if (tags.length === 0) {
        expenseBreakdown.classList.add('hidden');
        return;
    }
    
    expenseBreakdown.classList.remove('hidden');
    let tagsHtml = `<div style="font-family: var(--font-heading); font-size: 1.1rem; margin-bottom: 0.8rem; color: var(--text-secondary);">Spending Breakdown</div><div style="display: flex; gap: 1rem; flex-wrap: wrap;">`;
    tags.forEach(tag => {
        let tagClass = getCategoryClass(tag);
        tagsHtml += `<div style="display: flex; align-items: center; gap: 0.5rem; background: var(--card-bg); padding: 0.5rem 0.8rem; border-radius: var(--radius-md); border: 1px solid var(--border-color); box-shadow: var(--shadow-sm);"><span class="category-tag ${tagClass}" style="margin: 0;"><i class="ph ph-tag"></i> ${tag}</span><span style="font-weight: 600; color: var(--text-primary); font-size: 0.95rem;">${formatMoney(totalsByTag[tag])}</span></div>`;
    });
    tagsHtml += `</div>`;
    
    expenseBreakdown.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; width: 100%; flex-wrap: wrap; gap: 2rem;">
            <div style="flex: 1; min-width: 250px;">
                ${tagsHtml}
            </div>
            <div style="width: 140px; height: 140px; flex-shrink: 0; position: relative; cursor: pointer;">
                <canvas id="expense-pie-chart"></canvas>
            </div>
        </div>
    `;
    
    // Render Chart.js
    const ctx = document.getElementById('expense-pie-chart');
    if (!ctx) return;
    
    if (pieChartInstance) {
        pieChartInstance.destroy();
    }
    
    const chartData = tags.map(tag => totalsByTag[tag]);
    const chartColors = tags.map(tag => getCategoryColor(tag));
    
    pieChartInstance = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: tags,
            datasets: [{
                data: chartData,
                backgroundColor: chartColors,
                borderWidth: 3,
                borderColor: '#fdfbf7', // Var(--bg-color)
                hoverOffset: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: 'rgba(255, 255, 255, 0.96)',
                    titleColor: '#4a4a4a',
                    bodyColor: '#4a4a4a',
                    bodyFont: {
                        family: "'Nunito', sans-serif",
                        size: 13,
                        weight: '600'
                    },
                    borderColor: '#e8e5df',
                    borderWidth: 1,
                    padding: 12,
                    boxPadding: 4,
                    usePointStyle: true,
                    callbacks: {
                        label: function(context) {
                            let label = context.label || '';
                            if (label) {
                                label += ': ';
                            }
                            if (context.parsed !== null) {
                                let total = context.chart._metasets[context.datasetIndex].total;
                                let percentage = ((context.parsed / total) * 100).toFixed(1);
                                label += `${percentage}%`;
                            }
                            return label;
                        }
                    }
                }
            }
        }
    });
}

function renderYearView() {
    yearView.innerHTML = '';
    const expenseBreakdown = document.getElementById('expense-breakdown');
    if (expenseBreakdown) expenseBreakdown.classList.add('hidden');
    
    months.forEach((month, index) => {
        const total = getMonthTotal(index);
        
        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `
            <div class="card-title">${month}</div>
            <div class="card-amount ${total > 0 ? 'active' : ''}">${formatMoney(total)}</div>
        `;
        
        card.addEventListener('click', () => openMonthView(index));
        yearView.appendChild(card);
    });
}

function openMonthView(monthIdx) {
    selectedMonthIndex = monthIdx;
    
    // Update Header
    appTitle.textContent = `${months[monthIdx]} ${currentYear}`;
    const total = getMonthTotal(monthIdx);
    appSubtitle.innerHTML = `Total Monthly Spendings: <span style="font-weight: 700; color: var(--danger); font-size: 1.15em;">${formatMoney(total)}</span>`;
    
    // Toggle Views
    yearView.classList.add('hidden');
    monthView.classList.remove('hidden');
    
    renderMonthView(monthIdx);
}

function renderMonthView(monthIdx) {
    monthView.innerHTML = '';
    renderExpenseBreakdown(monthIdx);
    
    const daysInMonth = getDaysInMonth(currentYear, monthIdx);
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    
    for (let day = 1; day <= daysInMonth; day++) {
        const dayTotal = getDayTotal(monthIdx, day);
        const dayExps = getDayExpenses(monthIdx, day);
        const dateObj = new Date(currentYear, monthIdx, day);
        const dayName = dayNames[dateObj.getDay()];
        
        let entriesHTML = '';
        if (dayExps.length > 0) {
            entriesHTML = '<div class="day-card-entries">';
            dayExps.forEach(exp => {
                const catClass = getCategoryClass(exp.category);
                entriesHTML += `
                    <div class="day-card-entry">
                        <div class="day-card-entry-left">
                            <span class="day-card-entry-name" title="${exp.name}">${exp.name}</span>
                            <span class="category-tag ${catClass}" style="transform: scale(0.85); transform-origin: left center; margin: 0; padding: 0.1rem 0.4rem;">
                                ${exp.category}
                            </span>
                        </div>
                        <span class="day-card-entry-amount">${formatMoney(exp.amount)}</span>
                    </div>
                `;
            });
            entriesHTML += '</div>';
        } else {
            entriesHTML = '';
        }
        
        const card = document.createElement('div');
        card.className = 'card day-card';
        card.innerHTML = `
            <div class="card-title" style="margin-bottom: 0; display: flex; justify-content: space-between; width: 100%; align-items: center;">
                <span>${day}</span>
                <span style="font-size: 0.9em; opacity: 0.7; font-weight: normal;">${dayName}</span>
            </div>
            ${entriesHTML}
            <div class="card-amount ${dayTotal > 0 ? 'has-expense' : ''}" style="margin-top: auto; font-size: 1rem;">
                ${dayTotal > 0 ? 'Total: ' + formatMoney(dayTotal) : ''}
            </div>
        `;
        
        // Click on the card opens modal for the day
        card.addEventListener('click', (e) => {
            openDayModal(day);
            // Focus on expense name input
            setTimeout(() => expenseNameInput.focus(), 100);
        });
        
        monthView.appendChild(card);
    }
}

function goBackToYearView() {
    selectedMonthIndex = null;
    appTitle.textContent = `Overview, ${currentYear}`;
    appSubtitle.textContent = "Select a month to view details";
    
    yearView.classList.remove('hidden');
    monthView.classList.add('hidden');
    
    renderYearView();
}

// Modal Handling
function openDayModal(day) {
    selectedDay = day;
    
    // Update text
    modalDateTitle.textContent = `${months[selectedMonthIndex]} ${day}, ${currentYear}`;
    
    renderDayExpenses();
    
    // Show modal
    dayModal.classList.remove('hidden');
    modalOverlay.classList.remove('hidden');
    
    // Reset form
    addExpenseForm.reset();
}

function closeDayModal() {
    dayModal.classList.add('hidden');
    modalOverlay.classList.add('hidden');
    selectedDay = null;
    
    // Refresh the month view to reflect new totals
    if (selectedMonthIndex !== null) {
        renderMonthView(selectedMonthIndex);
        
        const total = getMonthTotal(selectedMonthIndex);
        appSubtitle.innerHTML = `Total Monthly Spendings: <span style="font-weight: 700; color: var(--danger); font-size: 1.15em;">${formatMoney(total)}</span>`;
    }
}

const pastelClasses = ['cat-food', 'cat-rent', 'cat-electricity', 'cat-internet', 'cat-grocery', 'cat-stationary', 'cat-travel', 'cat-others'];
const pastelColorsHex = ['#d4a373', '#a3b18a', '#e9c46a', '#8ab17d', '#2a9d8f', '#e76f51', '#6d98ba', '#9c89b8'];

function getCategoryColor(category) {
    let index = userCategories.indexOf(category);
    if (index === -1) index = 0; // fallback
    return pastelColorsHex[index % pastelColorsHex.length];
}

function getCategoryClass(category) {
    let index = userCategories.indexOf(category);
    if (index === -1) index = 0; // fallback
    return pastelClasses[index % pastelClasses.length];
}

function getCategoryIcon(category) {
    return 'ph-tag'; // clean, generic tag shape for user tags
}

function renderDayExpenses() {
    const exps = getDayExpenses(selectedMonthIndex, selectedDay);
    const dayTotal = getDayTotal(selectedMonthIndex, selectedDay);
    
    dayTotalDisplay.textContent = formatMoney(dayTotal);
    expenseList.innerHTML = '';
    
    if (exps.length === 0) {
        expenseList.innerHTML = `
            <div class="empty-state">
                <i class="ph ph-wind"></i>
                <p>No entries yet... A quiet day.</p>
            </div>
        `;
        return;
    }
    
    exps.forEach(exp => {
        const li = document.createElement('li');
        li.innerHTML = `
            <div class="expense-info">
                <span class="expense-name">${exp.name}</span>
                <span class="category-tag ${getCategoryClass(exp.category)}">
                    <i class="ph ${getCategoryIcon(exp.category)}"></i> ${exp.category}
                </span>
            </div>
            <div class="expense-right">
                <span class="expense-amount">${formatMoney(exp.amount)}</span>
                <button class="delete-btn" onclick="handleDeleteExpense('${exp.id}')">
                    <i class="ph ph-trash"></i>
                </button>
            </div>
        `;
        expenseList.appendChild(li);
    });
}

// Global scope for onclick attribute
window.handleDeleteExpense = function(expenseId) {
    if(confirm("Gently remove this entry?")) {
        deleteExpense(selectedMonthIndex, selectedDay, expenseId);
        renderDayExpenses();
    }
}

// Event Listeners
closeModalBtn.addEventListener('click', closeDayModal);
modalOverlay.addEventListener('click', (e) => {
    closeDayModal();
    closeTagsModal();
});

// Tags Modal logic
function openTagsModal() {
    renderTagsList();
    tagsModal.classList.remove('hidden');
    modalOverlay.classList.remove('hidden');
}

function closeTagsModal() {
    tagsModal.classList.add('hidden');
    if (dayModal.classList.contains('hidden')) {
        modalOverlay.classList.add('hidden');
    }
}

function renderTagsList() {
    tagsList.innerHTML = '';
    userCategories.forEach(cat => {
        const li = document.createElement('li');
        li.innerHTML = `
            <div class="expense-info">
                <span class="category-tag ${getCategoryClass(cat)}">
                    <i class="ph ph-tag"></i> ${cat}
                </span>
            </div>
            <button class="delete-btn" onclick="handleDeleteCategory('${cat.replace(/'/g, "\\'")}')">
                <i class="ph ph-trash"></i>
            </button>
        `;
        tagsList.appendChild(li);
    });
}

window.handleDeleteCategory = function(cat) {
    if(confirm(`Gently remove the tag "${cat}"?`)) {
        userCategories = userCategories.filter(c => c !== cat);
        localStorage.setItem('userCategories', JSON.stringify(userCategories));
        populateCategoryDropdown();
        renderTagsList();
        
        // Refresh views to keep styles up to date
        if (selectedMonthIndex !== null) {
            renderMonthView(selectedMonthIndex);
            if (selectedDay !== null && !dayModal.classList.contains('hidden')) {
                renderDayExpenses();
            }
        }
    }
}

addTagForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const newTag = newTagNameInput.value.trim();
    if (newTag && !userCategories.includes(newTag)) {
        userCategories.push(newTag);
        localStorage.setItem('userCategories', JSON.stringify(userCategories));
        populateCategoryDropdown();
        renderTagsList();
        newTagNameInput.value = '';
    }
});

openTagsBtn.addEventListener('click', openTagsModal);
closeTagsModalBtn.addEventListener('click', closeTagsModal);

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        if (!dayModal.classList.contains('hidden')) closeDayModal();
        if (!tagsModal.classList.contains('hidden')) closeTagsModal();
    }
});

addExpenseForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const newExpense = {
        id: Date.now().toString(),
        name: expenseNameInput.value.trim(),
        category: expenseCategoryInput.value,
        amount: parseFloat(expenseAmountInput.value)
    };
    
    saveExpense(selectedMonthIndex, selectedDay, newExpense);
    
    // Reset form and re-render day view
    addExpenseForm.reset();
    renderDayExpenses();
    expenseNameInput.focus();
});

// Start the app
init();

