import sqlite3
import csv
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, 'diabetes_tracker.db')
CSV_PATH = os.path.join(BASE_DIR, 'Anuvaad_INDB_2024.11.csv')

def init_db():
    if os.path.exists(DB_PATH):
        os.remove(DB_PATH)
    
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    
    # Users table
    c.execute('''
        CREATE TABLE users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            age INTEGER NOT NULL,
            height REAL NOT NULL,
            weight REAL NOT NULL,
            hba1c REAL NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # Foods table
    c.execute('''
        CREATE TABLE foods (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            food_code TEXT,
            name TEXT NOT NULL,
            calories REAL NOT NULL,
            protein REAL NOT NULL,
            carbs REAL NOT NULL,
            fat REAL NOT NULL,
            fiber REAL NOT NULL,
            sugar REAL NOT NULL
        )
    ''')
    
    # Meals table
    c.execute('''
        CREATE TABLE meals (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            date TEXT NOT NULL,
            meal_type TEXT NOT NULL,
            food_id INTEGER NOT NULL,
            quantity REAL NOT NULL,
            submitted INTEGER DEFAULT 0,
            FOREIGN KEY (user_id) REFERENCES users(id),
            FOREIGN KEY (food_id) REFERENCES foods(id)
        )
    ''')
    
    # Daily logs table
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
    
    # Import CSV
    print("Importing food database from CSV...")
    with open(CSV_PATH, 'r', encoding='utf-8-sig') as f:
        reader = csv.DictReader(f)
        count = 0
        for row in reader:
            try:
                name = row.get('food_name', '').strip()
                if not name:
                    continue
                calories = float(row.get('energy_kcal', 0) or 0)
                protein = float(row.get('protein_g', 0) or 0)
                carbs = float(row.get('carb_g', 0) or 0)
                fat = float(row.get('fat_g', 0) or 0)
                fiber = float(row.get('fibre_g', 0) or 0)
                sugar = float(row.get('freesugar_g', 0) or 0)
                food_code = row.get('food_code', '')
                
                c.execute('''
                    INSERT INTO foods (food_code, name, calories, protein, carbs, fat, fiber, sugar)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                ''', (food_code, name, calories, protein, carbs, fat, fiber, sugar))
                count += 1
            except Exception as e:
                print(f"Error importing row {count}: {e}")
                continue
        
        conn.commit()
        print(f"Imported {count} foods into database.")
    
    conn.close()
    print("Database initialized successfully.")

if __name__ == '__main__':
    init_db()

