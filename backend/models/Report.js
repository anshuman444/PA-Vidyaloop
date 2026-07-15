const mongoose = require('mongoose');

const DimensionTextSchema = new mongoose.Schema({
    dimension: { type: String, required: true },
    displayName: { type: String, required: true },
    score: { type: Number, required: true },
    level: { type: String, required: true },
    tag: { type: String, required: true },
    summaryText: { type: String, required: true },
    strengths: [{ type: String }],
    growthAreas: [{ type: String }],
    advice: { type: String, required: true },
    actionSteps: [{ type: String }]
});

const ReportSchema = new mongoose.Schema({
    assessmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Assessment', required: true },
    studentName: { type: String, required: true },
    studentAge: { type: Number, required: true },
    studentGrade: { type: String, required: true },
    studentSchool: { type: String, required: true },
    overallAnalysis: { type: String, required: true },
    encouragementNote: { type: String, required: true },
    dimensionTexts: [DimensionTextSchema],
    createdAt: { type: Date, default: Date.now }
}, { collection: 'reports' });

module.exports = mongoose.model('Report', ReportSchema);
