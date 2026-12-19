# Additional Features Implementation TODO

## 1. Fix PDF Download Error
- [x] Remove Unicode emojis from adaptive feedback in app.py
- [x] Ensure all PDF text uses plain ASCII characters

## 2. Database Changes
- [x] Add `submitted` column to meals table in init_db.py
- [x] Add migration for existing databases in app.py

## 3. Backend API Changes (app.py)
- [x] Check if day is submitted before adding a meal
- [x] Create POST /api/users/<user_id>/submit-day endpoint
- [x] Create helper function to check if day is submitted
- [x] Update delete_meal to check submission status

## 4. Frontend UI (index.html)
- [x] Add "Submit Day" button in meals section
- [x] Add "Day Locked" status indicator

## 5. Frontend Logic (app.js)
- [x] Add submitDay() function
- [x] Disable Add Food button when day is submitted
- [x] Show confirmation messages after submission
- [x] Auto-advance to next day
- [x] Check submission status on daily summary load

## 6. Styling (style.css)
- [x] Add styles for submit day button
- [x] Add styles for day locked indicator
- [x] Add disabled button styles

