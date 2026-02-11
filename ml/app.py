from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd
import numpy as np
from sklearn.linear_model import LinearRegression

app = Flask(__name__)
CORS(app)

@app.route('/', methods=['GET'])
def home():
    return jsonify({"message": "ML Service is running"})

@app.route('/predict', methods=['POST'])
def predict():
    try:
        data = request.json
        expenses = data.get('expenses', [])  # Monthly totals for regression
        category_expenses = data.get('category_expenses', {}) # Category breakdown for tips

        # 1. Budget Prediction (Linear Regression)
        if not expenses or len(expenses) < 2:
            predicted_budget = 0
            prediction_msg = "Not enough data to predict. Need at least 2 months of data."
        else:
            # Prepare data: X = Month Index, y = Expense Amount
            X = np.array(range(len(expenses))).reshape(-1, 1)
            y = np.array(expenses).reshape(-1, 1)

            model = LinearRegression()
            model.fit(X, y)

            # Predict for next month
            next_month_index = np.array([[len(expenses)]])
            predicted_budget = model.predict(next_month_index)[0][0]
            prediction_msg = "Prediction successful"

        # 2. Smart Insights (Rule-based)
        problems = []
        tips = []
        savings_suggestion = "Aim to save at least 20% of your income."
        budget_recommendation = "Follow the 50-30-20 rule: 50% Needs, 30% Wants, 20% Savings."

        if category_expenses:
            total_expense = sum(category_expenses.values())
            
            if total_expense > 0:
                for category, amount in category_expenses.items():
                    percent = (amount / total_expense) * 100
                    
                    if category == 'Food' and percent > 30:
                        problems.append(f"High spending on Food ({int(percent)}%).")
                        tips.append("Try meal prepping for the week to reduce food costs.")
                    elif category == 'Rent' and percent > 40:
                         problems.append(f"Rent is {int(percent)}% of total expenses.")
                         tips.append("Consider if downsizing or sharing is an option.")
                    elif category == 'Shopping' and percent > 20:
                        problems.append(f"Shopping consumes {int(percent)}%.")
                        tips.append("Implement a 24-hour rule before buying non-essentials.")
                    elif category == 'Travel' and percent > 15:
                        problems.append(f"Travel expenses are high ({int(percent)}%).")
                        tips.append("Book tickets in advance to save money.")
                    elif category == 'Entertainment' and percent > 15:
                        problems.append(f"Entertainment is {int(percent)}%.")
                        tips.append("Look for free community events.")
                
                # General fallback if no specific problems
                if len(problems) == 0:
                    tips.append("Your spending is well-balanced. Great job!")
                    
                # Savings Logic
                if total_expense > 50000:
                     savings_suggestion = "You could save ₹5,000 by cutting discretionary spending."
                else:
                     savings_suggestion = "Try to put ₹2,000 into a recurring deposit."

        else:
             tips.append("Add more transaction details to get personalized insights.")

        return jsonify({
            "predicted_budget": round(predicted_budget if predicted_budget > 0 else 0, 2),
            "prediction_message": prediction_msg,
            "problems": problems[:3],
            "tips": tips[:3],
            "savings": savings_suggestion,
            "budgetAdvice": budget_recommendation
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/insights', methods=['GET'])
def insights():
    # In a real app, we would process user data here.
    # For now, return a random helpful tip.
    tips = [
        "Try to save 20% of your income this month.",
        "Your food expenses are higher than usual.",
        "Consider investing your savings for better returns.",
        "Track your daily small expenses, they add up!"
    ]
    import random
    return jsonify({
        "insight": random.choice(tips)
    })

if __name__ == '__main__':
    app.run(port=5001, debug=True)
