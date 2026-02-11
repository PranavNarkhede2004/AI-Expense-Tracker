const axios = require('axios');

// @desc    Get budget prediction from ML service
// @route   POST /api/ai/predict
// @access  Private
const getPrediction = async (req, res) => {
    try {
        const { expenses, category_expenses } = req.body;

        // Call Python ML Service
        const response = await axios.post(`${process.env.ML_API_URL}/predict`, {
            expenses,
            category_expenses
        });

        res.status(200).json(response.data);
    } catch (error) {
        console.error('ML Service Error:', error.message);
        res.status(500).json({ message: 'AI Service Unavailable', error: error.message });
    }
};

// @desc    Get spending insights
// @route   GET /api/ai/insights
// @access  Private
const getInsights = async (req, res) => {
    try {
        // In a real app, we might send user data to the ML service here
        // For now, just a simple proxy or mock
        // const response = await axios.get(`${process.env.ML_API_URL}/insights`);

        // Mock response for now if ML not ready
        res.status(200).json({
            message: "AI Insights",
            insight: "Your spending on food is 20% higher than last month."
        });
    } catch (error) {
        console.error('ML Service Error:', error.message);
        res.status(500).json({ message: 'AI Service Unavailable' });
    }
};

module.exports = {
    getPrediction,
    getInsights
};
