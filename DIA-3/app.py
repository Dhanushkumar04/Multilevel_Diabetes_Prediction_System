from flask import Flask, render_template, request, jsonify, send_file
import sqlite3
import os
from datetime import datetime, timedelta
from fpdf import FPDF
import json

app = Flask(__name__)
DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'diabetes_tracker.db')

if not os.path.exists(DB_PATH):
    from init_db import init_db as init_tracker_db
    init_tracker_db()

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def ensure_daily_logs_table():
    """Migrate existing DB to include daily_logs table."""
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='daily_logs'")
    if not c.fetchone():
        c.execute('''
            CREATE TABLE daily_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                date TEXT NOT NULL,
                calories REAL NOT NULL,
                sugar REAL NOT NULL,
                carbs REAL NOT NULL,
                fiber REAL NOT NULL,
                UNIQUE(user_id, date),
                FOREIGN KEY (user_id) REFERENCES users(id)
            )
        ''')
        conn.commit()
    conn.close()

def ensure_submitted_column():
    """Migrate existing DB to include submitted column on meals."""
    conn = get_db()
    c = conn.cursor()
    try:
        c.execute("SELECT submitted FROM meals LIMIT 1")
    except sqlite3.OperationalError:
        c.execute("ALTER TABLE meals ADD COLUMN submitted INTEGER DEFAULT 0")
        conn.commit()
    conn.close()

def calculate_bmi(weight, height_cm):
    height_m = height_cm / 100
    return round(weight / (height_m ** 2), 2)

def get_bmi_category(bmi):
    if bmi < 18.5:
        return "Underweight"
    elif bmi <= 24.9:
        return "Normal"
    else:
        return "Overweight"

def get_hba1c_status(hba1c):
    if hba1c < 5.7:
        return "Normal", "normal"
    elif hba1c <= 6.4:
        return "Prediabetes", "warning"
    elif hba1c <= 7.0:
        return "Diabetes", "danger"
    else:
        return "Poor Control", "critical"

def calculate_targets(weight, height, hba1c, user_id=None):
    bmi = calculate_bmi(weight, height)
    bmi_cat = get_bmi_category(bmi)
    
    # Calorie target
    if bmi_cat == "Overweight":
        calories = (22 * weight) - 300
    elif bmi_cat == "Normal":
        calories = 22 * weight
    else:
        calories = (22 * weight) + 200
    
    calories = round(calories, 0)
    
    # Macro distribution based on HbA1c
    if hba1c < 5.7:
        carbs_pct, protein_pct, fat_pct = 0.50, 0.20, 0.30
    elif hba1c <= 6.4:
        carbs_pct, protein_pct, fat_pct = 0.45, 0.25, 0.30
    elif hba1c <= 7.0:
        carbs_pct, protein_pct, fat_pct = 0.40, 0.30, 0.30
    else:
        carbs_pct, protein_pct, fat_pct = 0.35, 0.35, 0.30
    
    protein_g = round((calories * protein_pct) / 4, 1)
    carbs_g = round((calories * carbs_pct) / 4, 1)
    fat_g = round((calories * fat_pct) / 9, 1)
    
    # Sugar limit
    if hba1c < 5.7:
        sugar_limit = round(calories * 0.10 / 4, 1)
    elif hba1c <= 6.4:
        sugar_limit = round(calories * 0.07 / 4, 1)
    elif hba1c <= 7.0:
        sugar_limit = round(calories * 0.05 / 4, 1)
    else:
        sugar_limit = round(calories * 0.02 / 4, 1)
    
    fiber_target = 30  # 25-40g, using 30 as target
    
    base_targets = {
        "bmi": bmi,
        "bmi_category": bmi_cat,
        "calories": calories,
        "protein_target": protein_g,
        "carbs_target": carbs_g,
        "fat_target": fat_g,
        "sugar_limit": sugar_limit,
        "fiber_target": fiber_target,
        "carbs_pct": carbs_pct,
        "protein_pct": protein_pct,
        "fat_pct": fat_pct
    }
    
    if user_id:
        return apply_adaptive_adjustments(user_id, base_targets)
    
    return base_targets

def save_daily_log(user_id, date, totals):
    """Upsert daily aggregate totals into daily_logs."""
    conn = get_db()
    c = conn.cursor()
    c.execute('''
        INSERT INTO daily_logs (user_id, date, calories, sugar, carbs, fiber)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id, date) DO UPDATE SET
            calories = excluded.calories,
            sugar = excluded.sugar,
            carbs = excluded.carbs,
            fiber = excluded.fiber
    ''', (user_id, date, totals['calories'], totals['sugar'], totals['carbs'], totals['fiber']))
    conn.commit()
    conn.close()

def get_recent_logs(user_id, days=3):
    """Fetch last N days of daily_logs, excluding today."""
    conn = get_db()
    c = conn.cursor()
    today = datetime.now().strftime('%Y-%m-%d')
    c.execute('''
        SELECT * FROM daily_logs
        WHERE user_id = ? AND date < ?
        ORDER BY date DESC
        LIMIT ?
    ''', (user_id, today, days))
    logs = [dict(row) for row in c.fetchall()]
    conn.close()
    return logs

def is_day_submitted(user_id, date):
    """Check if any meal for the given day has been submitted."""
    conn = get_db()
    c = conn.cursor()
    c.execute('''
        SELECT submitted FROM meals
        WHERE user_id = ? AND date = ? AND submitted = 1
        LIMIT 1
    ''', (user_id, date))
    result = c.fetchone()
    conn.close()
    return result is not None

def apply_adaptive_adjustments(user_id, base_targets):
    """
    Apply gradual adaptive corrections based on last 3 days of behavior.
    Returns adjusted targets with metadata.
    """
    logs = get_recent_logs(user_id, days=3)
    
    adjusted = dict(base_targets)
    adaptive_meta = {
        "active": False,
        "base_targets": base_targets,
        "adjustments": {},
        "feedback": [],
        "days_analyzed": len(logs)
    }
    
    if not logs:
        adjusted["adaptive"] = adaptive_meta
        return adjusted
    
    # Calculate average deviations
    calorie_deviations = []
    sugar_deviations = []
    
    for log in logs:
        cal_dev = (log['calories'] - base_targets['calories']) / base_targets['calories'] if base_targets['calories'] > 0 else 0
        sugar_dev = (log['sugar'] - base_targets['sugar_limit']) / base_targets['sugar_limit'] if base_targets['sugar_limit'] > 0 else 0
        calorie_deviations.append(cal_dev)
        sugar_deviations.append(sugar_dev)
    
    avg_cal_dev = sum(calorie_deviations) / len(calorie_deviations)
    avg_sugar_dev = sum(sugar_deviations) / len(sugar_deviations)
    
    adaptive_meta["active"] = True
    
    # Determine behavior pattern
    exceeded_calories = avg_cal_dev > 0.05  # >5% over target
    exceeded_sugar = avg_sugar_dev > 0.05
    well_controlled = avg_cal_dev < -0.05 and avg_sugar_dev < 0.05
    
    # Apply gradual corrections
    if exceeded_calories:
        # Reduce calories gradually, max 15%
        reduction = min(0.15, avg_cal_dev * 0.5)
        new_calories = base_targets['calories'] * (1 - reduction)
        # Safe minimum: 1200 kcal
        new_calories = max(1200, new_calories)
        adjusted['calories'] = round(new_calories, 0)
        adaptive_meta["adjustments"]["calories"] = f"-{round(reduction * 100, 1)}%"
        adaptive_meta["feedback"].append(f"WARNING: You exceeded calories for {len(logs)} days -- reducing target slightly")
    elif well_controlled:
        # Slightly increase calories (+5%)
        adjusted['calories'] = round(base_targets['calories'] * 1.05, 0)
        adaptive_meta["adjustments"]["calories"] = "+5%"
        adaptive_meta["feedback"].append("OK: Good control -- targets stabilized, calories slightly relaxed")
    else:
        adaptive_meta["feedback"].append("OK: Targets stabilized")
    
    if exceeded_sugar:
        # Reduce sugar limit gradually, max 20%
        reduction = min(0.20, avg_sugar_dev * 0.6)
        new_sugar = base_targets['sugar_limit'] * (1 - reduction)
        adjusted['sugar_limit'] = round(new_sugar, 1)
        adaptive_meta["adjustments"]["sugar"] = f"-{round(reduction * 100, 1)}%"
        adaptive_meta["feedback"].append(f"WARNING: You exceeded sugar for {len(logs)} days -- reducing limit slightly")
    
    # Recalculate macros proportionally if calories changed
    if adjusted['calories'] != base_targets['calories']:
        ratio = adjusted['calories'] / base_targets['calories']
        adjusted['protein_target'] = round(base_targets['protein_target'] * ratio, 1)
        adjusted['carbs_target'] = round(base_targets['carbs_target'] * ratio, 1)
        adjusted['fat_target'] = round(base_targets['fat_target'] * ratio, 1)
    
    adjusted["adaptive"] = adaptive_meta
    return adjusted

@app.route('/')
def index():
    ensure_daily_logs_table()
    ensure_submitted_column()
    return render_template('index.html')

@app.route('/api/users', methods=['POST'])
def create_user():
    data = request.json
    conn = get_db()
    c = conn.cursor()
    c.execute('''
        INSERT INTO users (name, age, height, weight, hba1c)
        VALUES (?, ?, ?, ?, ?)
    ''', (data['name'], data['age'], data['height'], data['weight'], data['hba1c']))
    user_id = c.lastrowid
    conn.commit()
    conn.close()
    return jsonify({"id": user_id, "message": "User created"})

@app.route('/api/users/<int:user_id>')
def get_user(user_id):
    conn = get_db()
    c = conn.cursor()
    c.execute('SELECT * FROM users WHERE id = ?', (user_id,))
    user = c.fetchone()
    conn.close()
    if not user:
        return jsonify({"error": "User not found"}), 404
    
    user_dict = dict(user)
    targets = calculate_targets(user['weight'], user['height'], user['hba1c'], user_id=user_id)
    status, status_class = get_hba1c_status(user['hba1c'])
    user_dict['targets'] = targets
    user_dict['hba1c_status'] = status
    user_dict['status_class'] = status_class
    return jsonify(user_dict)

@app.route('/api/users/<int:user_id>', methods=['PUT'])
def update_user(user_id):
    data = request.json
    conn = get_db()
    c = conn.cursor()
    c.execute('''
        UPDATE users SET name=?, age=?, height=?, weight=?, hba1c=? WHERE id=?
    ''', (data['name'], data['age'], data['height'], data['weight'], data['hba1c'], user_id))
    conn.commit()
    conn.close()
    return jsonify({"message": "User updated"})

@app.route('/api/foods/search')
def search_foods():
    query = request.args.get('q', '').lower()
    conn = get_db()
    c = conn.cursor()
    if query:
        c.execute('''
            SELECT * FROM foods 
            WHERE LOWER(name) LIKE ? 
            ORDER BY name LIMIT 20
        ''', (f'%{query}%',))
    else:
        c.execute('SELECT * FROM foods ORDER BY name LIMIT 20')
    foods = [dict(row) for row in c.fetchall()]
    conn.close()
    return jsonify(foods)

@app.route('/api/foods/<int:food_id>')
def get_food(food_id):
    conn = get_db()
    c = conn.cursor()
    c.execute('SELECT * FROM foods WHERE id = ?', (food_id,))
    food = c.fetchone()
    conn.close()
    return jsonify(dict(food) if food else {})

@app.route('/api/meals', methods=['POST'])
def add_meal():
    data = request.json
    
    # Check if day is already submitted
    if is_day_submitted(data['user_id'], data['date']):
        return jsonify({"error": "Day already submitted"}), 403
    
    conn = get_db()
    c = conn.cursor()
    c.execute('''
        INSERT INTO meals (user_id, date, meal_type, food_id, quantity, submitted)
        VALUES (?, ?, ?, ?, ?, 0)
    ''', (data['user_id'], data['date'], data['meal_type'], data['food_id'], data['quantity']))
    conn.commit()
    conn.close()
    return jsonify({"message": "Meal added"})

@app.route('/api/meals/<int:meal_id>', methods=['DELETE'])
def delete_meal(meal_id):
    conn = get_db()
    c = conn.cursor()
    
    # Get meal info to check submission status
    c.execute('SELECT * FROM meals WHERE id = ?', (meal_id,))
    meal = c.fetchone()
    if not meal:
        conn.close()
        return jsonify({"error": "Meal not found"}), 404
    
    if meal['submitted']:
        conn.close()
        return jsonify({"error": "Day already submitted"}), 403
    
    c.execute('DELETE FROM meals WHERE id = ?', (meal_id,))
    conn.commit()
    conn.close()
    return jsonify({"message": "Meal deleted"})

@app.route('/api/users/<int:user_id>/meals')
def get_user_meals(user_id):
    date = request.args.get('date', datetime.now().strftime('%Y-%m-%d'))
    conn = get_db()
    c = conn.cursor()
    c.execute('''
        SELECT m.*, f.name as food_name, f.calories as food_calories,
               f.protein as food_protein, f.carbs as food_carbs,
               f.fat as food_fat, f.fiber as food_fiber, f.sugar as food_sugar
        FROM meals m
        JOIN foods f ON m.food_id = f.id
        WHERE m.user_id = ? AND m.date = ?
        ORDER BY m.meal_type
    ''', (user_id, date))
    meals = [dict(row) for row in c.fetchall()]
    
    # Check if day is submitted
    submitted = is_day_submitted(user_id, date)
    
    conn.close()
    return jsonify({"meals": meals, "submitted": submitted})

@app.route('/api/users/<int:user_id>/summary')
def get_daily_summary(user_id):
    date = request.args.get('date', datetime.now().strftime('%Y-%m-%d'))
    conn = get_db()
    c = conn.cursor()
    
    # Get user
    c.execute('SELECT * FROM users WHERE id = ?', (user_id,))
    user = c.fetchone()
    if not user:
        conn.close()
        return jsonify({"error": "User not found"}), 404
    
    targets = calculate_targets(user['weight'], user['height'], user['hba1c'], user_id=user_id)
    
    # Get meals with nutrition
    c.execute('''
        SELECT m.*, f.calories, f.protein, f.carbs, f.fat, f.fiber, f.sugar
        FROM meals m
        JOIN foods f ON m.food_id = f.id
        WHERE m.user_id = ? AND m.date = ?
    ''', (user_id, date))
    
    total_calories = 0
    total_protein = 0
    total_carbs = 0
    total_fat = 0
    total_fiber = 0
    total_sugar = 0
    
    meal_breakdown = {"Breakfast": [], "Lunch": [], "Dinner": [], "Snacks": []}
    
    for row in c.fetchall():
        qty = row['quantity'] / 100.0  # nutrition per 100g
        cal = round(row['calories'] * qty, 1)
        pro = round(row['protein'] * qty, 1)
        carb = round(row['carbs'] * qty, 1)
        fat = round(row['fat'] * qty, 1)
        fib = round(row['fiber'] * qty, 1)
        sug = round(row['sugar'] * qty, 1)
        
        total_calories += cal
        total_protein += pro
        total_carbs += carb
        total_fat += fat
        total_fiber += fib
        total_sugar += sug
        
        meal_data = dict(row)
        meal_data['calc_calories'] = cal
        meal_data['calc_protein'] = pro
        meal_data['calc_carbs'] = carb
        meal_data['calc_fat'] = fat
        meal_data['calc_fiber'] = fib
        meal_data['calc_sugar'] = sug
        
        if row['meal_type'] in meal_breakdown:
            meal_breakdown[row['meal_type']].append(meal_data)
    
    conn.close()
    
    totals = {
        "calories": round(total_calories, 1),
        "protein": round(total_protein, 1),
        "carbs": round(total_carbs, 1),
        "fat": round(total_fat, 1),
        "fiber": round(total_fiber, 1),
        "sugar": round(total_sugar, 1)
    }
    
    # Save daily log for adaptive tracking
    save_daily_log(user_id, date, totals)
    
    # Check if day is submitted
    submitted = is_day_submitted(user_id, date)
    
    # Smart feedback
    feedback = []
    warnings = []
    
    if total_sugar > targets['sugar_limit']:
        warnings.append(f"Sugar exceeded! ({round(total_sugar, 1)}g / {targets['sugar_limit']}g)")
    
    if total_carbs > targets['carbs_target']:
        warnings.append(f"Carbs exceeded! ({round(total_carbs, 1)}g / {targets['carbs_target']}g)")
    
    if total_fiber < targets['fiber_target']:
        feedback.append(f"Consider more fiber. Current: {round(total_fiber, 1)}g, Target: {targets['fiber_target']}g")
    
    if total_calories > targets['calories']:
        warnings.append(f"Calories exceeded! ({round(total_calories, 0)} / {targets['calories']})")
    
    # Add adaptive feedback
    adaptive = targets.get('adaptive', {})
    if adaptive.get('active'):
        for msg in adaptive.get('feedback', []):
            if msg not in feedback and msg not in warnings:
                feedback.append(msg)
    
    return jsonify({
        "date": date,
        "targets": targets,
        "totals": totals,
        "submitted": submitted,
        "percentages": {
            "calories": min(100, round(total_calories / targets['calories'] * 100, 1)) if targets['calories'] > 0 else 0,
            "protein": min(100, round(total_protein / targets['protein_target'] * 100, 1)) if targets['protein_target'] > 0 else 0,
            "carbs": min(100, round(total_carbs / targets['carbs_target'] * 100, 1)) if targets['carbs_target'] > 0 else 0,
            "fat": min(100, round(total_fat / targets['fat_target'] * 100, 1)) if targets['fat_target'] > 0 else 0,
            "fiber": min(100, round(total_fiber / targets['fiber_target'] * 100, 1)) if targets['fiber_target'] > 0 else 0,
            "sugar": min(100, round(total_sugar / targets['sugar_limit'] * 100, 1)) if targets['sugar_limit'] > 0 else 0
        },
        "meal_breakdown": meal_breakdown,
        "feedback": feedback,
        "warnings": warnings,
        "adaptive": adaptive
    })

@app.route('/api/users/<int:user_id>/submit-day', methods=['POST'])
def submit_day(user_id):
    data = request.json
    date = data.get('date', datetime.now().strftime('%Y-%m-%d'))
    
    # Check if already submitted
    if is_day_submitted(user_id, date):
        return jsonify({"error": "Day already submitted"}), 403
    
    # Get daily summary to store in daily_logs
    conn = get_db()
    c = conn.cursor()
    
    c.execute('SELECT * FROM users WHERE id = ?', (user_id,))
    user = c.fetchone()
    if not user:
        conn.close()
        return jsonify({"error": "User not found"}), 404
    
    # Calculate totals
    c.execute('''
        SELECT f.calories, f.protein, f.carbs, f.fat, f.fiber, f.sugar, m.quantity
        FROM meals m
        JOIN foods f ON m.food_id = f.id
        WHERE m.user_id = ? AND m.date = ?
    ''', (user_id, date))
    
    total_calories = 0
    total_sugar = 0
    total_carbs = 0
    total_fiber = 0
    
    for row in c.fetchall():
        qty = row['quantity'] / 100.0
        total_calories += row['calories'] * qty
        total_sugar += row['sugar'] * qty
        total_carbs += row['carbs'] * qty
        total_fiber += row['fiber'] * qty
    
    totals = {
        "calories": round(total_calories, 1),
        "sugar": round(total_sugar, 1),
        "carbs": round(total_carbs, 1),
        "fiber": round(total_fiber, 1)
    }
    
    # Store in daily_logs
    save_daily_log(user_id, date, totals)
    
    # Mark all meals for this day as submitted
    c.execute('''
        UPDATE meals SET submitted = 1
        WHERE user_id = ? AND date = ?
    ''', (user_id, date))
    conn.commit()
    conn.close()
    
    return jsonify({
        "message": "Day submitted successfully",
        "totals": totals,
        "date": date
    })

@app.route('/api/users/<int:user_id>/report')
def generate_report(user_id):
    report_type = request.args.get('type', 'daily')
    date_str = request.args.get('date', datetime.now().strftime('%Y-%m-%d'))
    
    conn = get_db()
    c = conn.cursor()
    c.execute('SELECT * FROM users WHERE id = ?', (user_id,))
    user = c.fetchone()
    if not user:
        conn.close()
        return jsonify({"error": "User not found"}), 404
    
    targets = calculate_targets(user['weight'], user['height'], user['hba1c'], user_id=user_id)
    status, _ = get_hba1c_status(user['hba1c'])
    
    if report_type == 'daily':
        start_date = end_date = date_str
        title = f"Daily Report - {date_str}"
    elif report_type == 'weekly':
        end = datetime.strptime(date_str, '%Y-%m-%d')
        start = end - timedelta(days=6)
        start_date = start.strftime('%Y-%m-%d')
        end_date = end.strftime('%Y-%m-%d')
        title = f"Weekly Report ({start_date} to {end_date})"
    else:  # monthly
        end = datetime.strptime(date_str, '%Y-%m-%d')
        start = end - timedelta(days=29)
        start_date = start.strftime('%Y-%m-%d')
        end_date = end.strftime('%Y-%m-%d')
        title = f"Monthly Report ({start_date} to {end_date})"
    
    c.execute('''
        SELECT m.date, f.calories, f.protein, f.carbs, f.fat, f.fiber, f.sugar, m.quantity
        FROM meals m
        JOIN foods f ON m.food_id = f.id
        WHERE m.user_id = ? AND m.date BETWEEN ? AND ?
        ORDER BY m.date
    ''', (user_id, start_date, end_date))
    
    daily_data = {}
    total_calories = 0
    total_protein = 0
    total_carbs = 0
    total_fat = 0
    total_fiber = 0
    total_sugar = 0
    count = 0
    
    for row in c.fetchall():
        qty = row['quantity'] / 100.0
        d = row['date']
        if d not in daily_data:
            daily_data[d] = {"calories": 0, "protein": 0, "carbs": 0, "fat": 0, "fiber": 0, "sugar": 0}
        
        daily_data[d]['calories'] += row['calories'] * qty
        daily_data[d]['protein'] += row['protein'] * qty
        daily_data[d]['carbs'] += row['carbs'] * qty
        daily_data[d]['fat'] += row['fat'] * qty
        daily_data[d]['fiber'] += row['fiber'] * qty
        daily_data[d]['sugar'] += row['sugar'] * qty
        
        total_calories += row['calories'] * qty
        total_protein += row['protein'] * qty
        total_carbs += row['carbs'] * qty
        total_fat += row['fat'] * qty
        total_fiber += row['fiber'] * qty
        total_sugar += row['sugar'] * qty
        count += 1
    
    conn.close()
    
    days = len(daily_data) if daily_data else 1
    
    report_data = {
        "title": title,
        "user": dict(user),
        "targets": targets,
        "hba1c_status": status,
        "daily_data": daily_data,
        "averages": {
            "calories": round(total_calories / days, 1),
            "protein": round(total_protein / days, 1),
            "carbs": round(total_carbs / days, 1),
            "fat": round(total_fat / days, 1),
            "fiber": round(total_fiber / days, 1),
            "sugar": round(total_sugar / days, 1)
        },
        "totals": {
            "calories": round(total_calories, 1),
            "protein": round(total_protein, 1),
            "carbs": round(total_carbs, 1),
            "fat": round(total_fat, 1),
            "fiber": round(total_fiber, 1),
            "sugar": round(total_sugar, 1)
        }
    }
    
    # Generate PDF
    pdf = FPDF()
    pdf.add_page()
    pdf.set_font('Arial', 'B', 16)
    pdf.cell(0, 10, title, ln=True, align='C')
    pdf.ln(5)
    
    pdf.set_font('Arial', 'B', 12)
    pdf.cell(0, 10, f"Patient: {user['name']} | Age: {user['age']} | HbA1c: {user['hba1c']}% ({status})", ln=True)
    pdf.cell(0, 10, f"BMI: {targets['bmi']} ({targets['bmi_category']})", ln=True)
    pdf.ln(5)
    
    pdf.set_font('Arial', 'B', 14)
    pdf.cell(0, 10, "Nutrition Targets", ln=True)
    pdf.set_font('Arial', '', 11)
    pdf.cell(0, 8, f"Daily Calories: {targets['calories']} kcal", ln=True)
    pdf.cell(0, 8, f"Protein: {targets['protein_target']}g | Carbs: {targets['carbs_target']}g | Fat: {targets['fat_target']}g", ln=True)
    pdf.cell(0, 8, f"Sugar Limit: {targets['sugar_limit']}g | Fiber Target: {targets['fiber_target']}g", ln=True)
    
    # Adaptive info
    adaptive = targets.get('adaptive', {})
    if adaptive.get('active'):
        pdf.ln(3)
        pdf.set_font('Arial', 'B', 12)
        pdf.cell(0, 10, "Adaptive Adjustments", ln=True)
        pdf.set_font('Arial', '', 11)
        for msg in adaptive.get('feedback', []):
            pdf.cell(0, 6, msg, ln=True)
    
    pdf.ln(5)
    
    pdf.set_font('Arial', 'B', 14)
    pdf.cell(0, 10, f"Summary ({report_type})", ln=True)
    pdf.set_font('Arial', '', 11)
    pdf.cell(0, 8, f"Average Calories: {report_data['averages']['calories']} kcal/day", ln=True)
    pdf.cell(0, 8, f"Average Protein: {report_data['averages']['protein']}g/day", ln=True)
    pdf.cell(0, 8, f"Average Carbs: {report_data['averages']['carbs']}g/day", ln=True)
    pdf.cell(0, 8, f"Average Fat: {report_data['averages']['fat']}g/day", ln=True)
    pdf.cell(0, 8, f"Average Fiber: {report_data['averages']['fiber']}g/day", ln=True)
    pdf.cell(0, 8, f"Average Sugar: {report_data['averages']['sugar']}g/day", ln=True)
    pdf.ln(5)
    
    if daily_data:
        pdf.set_font('Arial', 'B', 14)
        pdf.cell(0, 10, "Daily Breakdown", ln=True)
        pdf.set_font('Arial', 'B', 10)
        pdf.cell(35, 8, "Date", 1)
        pdf.cell(30, 8, "Calories", 1)
        pdf.cell(25, 8, "Protein", 1)
        pdf.cell(25, 8, "Carbs", 1)
        pdf.cell(20, 8, "Fat", 1)
        pdf.cell(25, 8, "Fiber", 1)
        pdf.cell(25, 8, "Sugar", 1)
        pdf.ln()
        
        pdf.set_font('Arial', '', 9)
        for d, vals in sorted(daily_data.items()):
            pdf.cell(35, 8, str(d), 1)
            pdf.cell(30, 8, str(round(vals['calories'], 1)), 1)
            pdf.cell(25, 8, str(round(vals['protein'], 1)), 1)
            pdf.cell(25, 8, str(round(vals['carbs'], 1)), 1)
            pdf.cell(20, 8, str(round(vals['fat'], 1)), 1)
            pdf.cell(25, 8, str(round(vals['fiber'], 1)), 1)
            pdf.cell(25, 8, str(round(vals['sugar'], 1)), 1)
            pdf.ln()
    
    import tempfile
    file_path = os.path.join(tempfile.gettempdir(), f"report_{user_id}_{report_type}.pdf")
    pdf.output(file_path)
    return send_file(file_path, as_attachment=True)

if __name__ == '__main__':
    app.run(debug=True, port=5000)

