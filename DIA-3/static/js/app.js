// Diabetes Diet Tracker - Frontend Logic
let currentUser = null;
let currentUserId = localStorage.getItem('userId');
let selectedFood = null;
let currentDate = new Date().toISOString().split('T')[0];
let isCurrentDaySubmitted = false;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('current-date-display').textContent = formatDate(currentDate);
    document.getElementById('date-picker').value = currentDate;
    document.getElementById('report-date').value = currentDate;
    
    if (currentUserId) {
        loadUser(currentUserId);
    }
    
    // Setup form
    document.getElementById('setup-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const data = {
            name: document.getElementById('name').value,
            age: parseInt(document.getElementById('age').value),
            height: parseFloat(document.getElementById('height').value),
            weight: parseFloat(document.getElementById('weight').value),
            hba1c: parseFloat(document.getElementById('hba1c').value)
        };
        
        try {
            const res = await fetch('./api/users', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            const result = await res.json();
            currentUserId = result.id;
            localStorage.setItem('userId', currentUserId);
            loadUser(currentUserId);
        } catch (err) {
            alert('Error creating profile: ' + err.message);
        }
    });
    
    // Profile form
    document.getElementById('profile-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const data = {
            name: document.getElementById('edit-name').value,
            age: parseInt(document.getElementById('edit-age').value),
            height: parseFloat(document.getElementById('edit-height').value),
            weight: parseFloat(document.getElementById('edit-weight').value),
            hba1c: parseFloat(document.getElementById('edit-hba1c').value)
        };
        
        try {
            await fetch(`./api/users/${currentUserId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            closeProfileModal();
            loadUser(currentUserId);
        } catch (err) {
            alert('Error updating profile: ' + err.message);
        }
    });
    
    // Food search
    const searchInput = document.getElementById('food-search');
    let searchTimeout;
    searchInput.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        const query = e.target.value.trim();
        if (query.length < 2) {
            document.getElementById('food-suggestions').classList.remove('active');
            return;
        }
        searchTimeout = setTimeout(() => searchFoods(query), 300);
    });
    
    // Close suggestions on outside click
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.search-box') && !e.target.closest('.suggestions-list')) {
            document.getElementById('food-suggestions').classList.remove('active');
        }
    });
});

// Load user
async function loadUser(userId) {
    try {
        const res = await fetch(`./api/users/${userId}`);
        const user = await res.json();
        currentUser = user;
        
        // Switch to dashboard
        document.getElementById('setup-screen').classList.remove('active');
        document.getElementById('dashboard-screen').classList.add('active');
        
        // Update sidebar
        document.getElementById('user-name').textContent = user.name;
        document.getElementById('user-age').textContent = user.age + ' yrs';
        document.getElementById('user-bmi').textContent = user.targets.bmi;
        document.getElementById('user-hba1c').textContent = user.hba1c + '%';
        
        const badge = document.getElementById('hba1c-badge');
        badge.className = 'status-badge ' + user.status_class;
        document.getElementById('hba1c-status').textContent = user.hba1c_status;
        
        // Update targets
        document.getElementById('target-calories').textContent = Math.round(user.targets.calories) + ' kcal';
        document.getElementById('target-protein').textContent = user.targets.protein_target + 'g';
        document.getElementById('target-carbs').textContent = user.targets.carbs_target + 'g';
        document.getElementById('target-fat').textContent = user.targets.fat_target + 'g';
        document.getElementById('target-sugar').textContent = user.targets.sugar_limit + 'g';
        document.getElementById('target-fiber').textContent = user.targets.fiber_target + 'g';
        
        // Render adaptive status
        renderAdaptiveStatus(user.targets);
        
        // Load daily summary
        loadDailySummary();
    } catch (err) {
        console.error('Error loading user:', err);
        localStorage.removeItem('userId');
    }
}

function renderAdaptiveStatus(targets) {
    const adaptive = targets.adaptive || {};
    const card = document.getElementById('adaptive-card');
    const feedbackEl = document.getElementById('adaptive-feedback');
    const adjustmentsEl = document.getElementById('adaptive-adjustments');
    
    if (!adaptive.active) {
        card.style.display = 'none';
        return;
    }
    
    card.style.display = 'block';
    
    // Render feedback messages
    feedbackEl.innerHTML = '';
    if (adaptive.feedback && adaptive.feedback.length > 0) {
        adaptive.feedback.forEach(msg => {
            const div = document.createElement('div');
            div.className = 'adaptive-msg';
            div.textContent = msg;
            feedbackEl.appendChild(div);
        });
    }
    
    // Render adjustments
    adjustmentsEl.innerHTML = '';
    if (adaptive.adjustments && Object.keys(adaptive.adjustments).length > 0) {
        const adjTitle = document.createElement('div');
        adjTitle.className = 'adjustments-title';
        adjTitle.textContent = 'Adjustments:';
        adjustmentsEl.appendChild(adjTitle);
        
        for (const [key, val] of Object.entries(adaptive.adjustments)) {
            const div = document.createElement('div');
            div.className = 'adjustment-item';
            div.innerHTML = `<span class="adj-key">${key}</span><span class="adj-val">${val}</span>`;
            adjustmentsEl.appendChild(div);
        }
    }
}

// Load daily summary
async function loadDailySummary() {
    if (!currentUserId) return;
    
    try {
        const res = await fetch(`./api/users/${currentUserId}/summary?date=${currentDate}`);
        const data = await res.json();
        
        // Update progress bars
        updateProgress('cal', data.totals.calories, data.targets.calories);
        updateProgress('prot', data.totals.protein, data.targets.protein_target);
        updateProgress('carb', data.totals.carbs, data.targets.carbs_target);
        updateProgress('fat', data.totals.fat, data.targets.fat_target);
        updateProgress('fib', data.totals.fiber, data.targets.fiber_target);
        updateProgress('sug', data.totals.sugar, data.targets.sugar_limit, true);
        
        // Render meal items
        renderMeals(data.meal_breakdown);
        
        // Show alerts
        showAlerts(data.feedback, data.warnings);
        
        // Update adaptive status from summary (in case it changed)
        if (data.adaptive) {
            renderAdaptiveStatus({ adaptive: data.adaptive });
        }
        
        // Update submission status
        isCurrentDaySubmitted = data.submitted;
        updateSubmissionUI();
    } catch (err) {
        console.error('Error loading summary:', err);
    }
}

function updateSubmissionUI() {
    const addFoodBtn = document.getElementById('add-food-btn');
    const submitDayBtn = document.getElementById('submit-day-btn');
    const dayLockedBadge = document.getElementById('day-locked-badge');
    
    if (isCurrentDaySubmitted) {
        addFoodBtn.disabled = true;
        addFoodBtn.classList.add('disabled');
        submitDayBtn.disabled = true;
        submitDayBtn.classList.add('disabled');
        submitDayBtn.innerHTML = '<i class="fas fa-lock"></i> Day Submitted';
        dayLockedBadge.style.display = 'inline-flex';
    } else {
        addFoodBtn.disabled = false;
        addFoodBtn.classList.remove('disabled');
        submitDayBtn.disabled = false;
        submitDayBtn.classList.remove('disabled');
        submitDayBtn.innerHTML = '<i class="fas fa-check-circle"></i> Submit Day';
        dayLockedBadge.style.display = 'none';
    }
}

async function submitDay() {
    if (!currentUserId) return;
    if (isCurrentDaySubmitted) {
        alert('Day already submitted');
        return;
    }
    
    if (!confirm('Are you sure you want to submit today\'s tracking? This will lock editing and move to the next day.')) {
        return;
    }
    
    try {
        const res = await fetch(`./api/users/${currentUserId}/submit-day`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ date: currentDate })
        });
        
        const result = await res.json();
        
        if (res.ok) {
            // Show success message
            const container = document.getElementById('alerts-container');
            const alert = document.createElement('div');
            alert.className = 'alert alert-success';
            alert.innerHTML = `<i class="fas fa-check-circle"></i> Day submitted successfully! Tracking for next day started.`;
            container.prepend(alert);
            
            // Move to next day
            const nextDate = new Date(currentDate);
            nextDate.setDate(nextDate.getDate() + 1);
            currentDate = nextDate.toISOString().split('T')[0];
            document.getElementById('current-date-display').textContent = formatDate(currentDate);
            document.getElementById('date-picker').value = currentDate;
            
            // Reset submission status for new day
            isCurrentDaySubmitted = false;
            updateSubmissionUI();
            
            // Load new day's summary
            loadDailySummary();
        } else {
            alert(result.error || 'Error submitting day');
        }
    } catch (err) {
        alert('Error submitting day: ' + err.message);
    }
}

function updateProgress(key, current, target, isSugar = false) {
    const pct = target > 0 ? Math.min(100, (current / target) * 100) : 0;
    document.getElementById(`prog-${key}-text`).textContent = `${Math.round(current)} / ${Math.round(target)}`;
    document.getElementById(`prog-${key}-bar`).style.width = pct + '%';
    
    if (isSugar && pct > 100) {
        document.getElementById(`prog-${key}-bar`).style.background = '#c0392b';
    }
}

function renderMeals(mealBreakdown) {
    // Reset all meal containers
    ['Breakfast', 'Lunch', 'Dinner', 'Snacks'].forEach(type => {
        const container = document.getElementById(`meal-items-${type}`);
        container.innerHTML = '';
        let totalCal = 0;
        
        const meals = mealBreakdown[type] || [];
        meals.forEach(meal => {
            totalCal += meal.calc_calories;
            const item = document.createElement('div');
            item.className = 'meal-item';
            item.innerHTML = `
                <div class="meal-item-info">
                    <div class="meal-item-name">${meal.food_name}</div>
                    <div class="meal-item-details">${meal.quantity}g · ${Math.round(meal.calc_calories)} kcal · P:${Math.round(meal.calc_protein)}g C:${Math.round(meal.calc_carbs)}g</div>
                </div>
                <div class="meal-item-actions">
                    <button class="btn-delete" onclick="deleteMeal(${meal.id})" title="Remove" ${isCurrentDaySubmitted ? 'disabled' : ''}>
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            `;
            container.appendChild(item);
        });
        
        document.getElementById(`meal-cal-${type}`).textContent = Math.round(totalCal) + ' kcal';
    });
}

function showAlerts(feedback, warnings) {
    const container = document.getElementById('alerts-container');
    container.innerHTML = '';
    
    warnings.forEach(msg => {
        const alert = document.createElement('div');
        alert.className = 'alert alert-danger';
        alert.innerHTML = `<i class="fas fa-exclamation-triangle"></i> ${msg}`;
        container.appendChild(alert);
    });
    
    feedback.forEach(msg => {
        const alert = document.createElement('div');
        alert.className = 'alert alert-success';
        alert.innerHTML = `<i class="fas fa-lightbulb"></i> ${msg}`;
        container.appendChild(alert);
    });
}

// Food search
async function searchFoods(query) {
    try {
        const res = await fetch(`./api/foods/search?q=${encodeURIComponent(query)}`);
        const foods = await res.json();
        
        const suggestions = document.getElementById('food-suggestions');
        suggestions.innerHTML = '';
        
        if (foods.length === 0) {
            suggestions.innerHTML = '<div class="suggestion-item">No foods found</div>';
        } else {
            foods.forEach(food => {
                const item = document.createElement('div');
                item.className = 'suggestion-item';
                item.textContent = food.name;
                item.onclick = () => selectFood(food);
                suggestions.appendChild(item);
            });
        }
        
        suggestions.classList.add('active');
    } catch (err) {
        console.error('Search error:', err);
    }
}

function selectFood(food) {
    selectedFood = food;
    document.getElementById('food-search').value = food.name;
    document.getElementById('food-suggestions').classList.remove('active');
    
    document.getElementById('selected-food-name').textContent = food.name;
    document.getElementById('info-cal').textContent = Math.round(food.calories);
    document.getElementById('info-prot').textContent = food.protein + 'g';
    document.getElementById('info-carb').textContent = food.carbs + 'g';
    document.getElementById('info-fat').textContent = food.fat + 'g';
    document.getElementById('info-fib').textContent = food.fiber + 'g';
    document.getElementById('info-sug').textContent = food.sugar + 'g';
    
    document.getElementById('selected-food-info').style.display = 'block';
}

async function addFoodToMeal() {
    if (!selectedFood) return;
    
    if (isCurrentDaySubmitted) {
        alert('Day already submitted');
        return;
    }
    
    const quantity = parseFloat(document.getElementById('food-quantity').value);
    if (!quantity || quantity <= 0) {
        alert('Please enter a valid quantity');
        return;
    }
    
    const mealType = document.getElementById('meal-type-select').value;
    
    try {
        const res = await fetch('./api/meals', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                user_id: currentUserId,
                date: currentDate,
                meal_type: mealType,
                food_id: selectedFood.id,
                quantity: quantity
            })
        });
        
        if (res.ok) {
            closeAddFoodModal();
            loadDailySummary();
        } else {
            const err = await res.json();
            alert(err.error || 'Error adding food');
        }
    } catch (err) {
        alert('Error adding food: ' + err.message);
    }
}

async function deleteMeal(mealId) {
    if (!confirm('Remove this item?')) return;
    
    if (isCurrentDaySubmitted) {
        alert('Day already submitted');
        return;
    }
    
    try {
        const res = await fetch(`./api/meals/${mealId}`, { method: 'DELETE' });
        if (res.ok) {
            loadDailySummary();
        } else {
            const err = await res.json();
            alert(err.error || 'Error removing item');
        }
    } catch (err) {
        alert('Error removing item: ' + err.message);
    }
}

// Modals
function showAddFoodModal() {
    if (isCurrentDaySubmitted) {
        alert('Day already submitted');
        return;
    }
    selectedFood = null;
    document.getElementById('food-search').value = '';
    document.getElementById('food-suggestions').classList.remove('active');
    document.getElementById('selected-food-info').style.display = 'none';
    document.getElementById('food-quantity').value = '100';
    document.getElementById('add-food-modal').classList.add('active');
}

function closeAddFoodModal() {
    document.getElementById('add-food-modal').classList.remove('active');
}

function showProfileModal() {
    if (!currentUser) return;
    document.getElementById('edit-name').value = currentUser.name;
    document.getElementById('edit-age').value = currentUser.age;
    document.getElementById('edit-height').value = currentUser.height;
    document.getElementById('edit-weight').value = currentUser.weight;
    document.getElementById('edit-hba1c').value = currentUser.hba1c;
    document.getElementById('profile-modal').classList.add('active');
}

function closeProfileModal() {
    document.getElementById('profile-modal').classList.remove('active');
}

function showReportsModal() {
    document.getElementById('reports-modal').classList.add('active');
}

function closeReportsModal() {
    document.getElementById('reports-modal').classList.remove('active');
}

function showDatePicker() {
    document.getElementById('date-modal').classList.add('active');
}

function closeDateModal() {
    document.getElementById('date-modal').classList.remove('active');
}

function changeDate() {
    const newDate = document.getElementById('date-picker').value;
    if (newDate) {
        currentDate = newDate;
        document.getElementById('current-date-display').textContent = formatDate(currentDate);
        closeDateModal();
        loadDailySummary();
    }
}

function generateReport() {
    const type = document.getElementById('report-type').value;
    const date = document.getElementById('report-date').value;
    
    if (!date) {
        alert('Please select a date');
        return;
    }
    
    window.open(`./api/users/${currentUserId}/report?type=${type}&date=${date}`, '_blank');
    closeReportsModal();
}

// Utilities
function formatDate(dateStr) {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

// Close modals on escape
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeAddFoodModal();
        closeProfileModal();
        closeReportsModal();
        closeDateModal();
    }
});

// Close modal on background click
document.querySelectorAll('.modal').forEach(modal => {
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.remove('active');
        }
    });
});

