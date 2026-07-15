const mongoose = require('mongoose');

const AnswerSchema = new mongoose.Schema({
    questionText: { type: String, required: true },
    dimension: { type: String, required: true },
    value: { type: Number, required: true },
    reverse: { type: Boolean, default: false }
});

const AssessmentSchema = new mongoose.Schema({
    studentName: { type: String, required: true },
    studentAge: { type: Number, required: true },
    studentGrade: { type: String, required: true },
    studentSchool: { type: String, required: true },
    scores: {
        Confidence: { type: Number, required: true },
        Awareness: { type: Number, required: true },
        Logic: { type: Number, required: true },
        Empathy: { type: Number, required: true },
        Drive: { type: Number, required: true }
    },
    percentages: {
        Confidence: { type: Number, required: true },
        Awareness: { type: Number, required: true },
        Logic: { type: Number, required: true },
        Empathy: { type: Number, required: true },
        Drive: { type: Number, required: true }
    },
    primaryArchetype: { type: String, required: true },
    secondaryArchetype: { type: String, required: true },
    answers: [AnswerSchema],
    createdAt: { type: Date, default: Date.now }
}, { collection: 'assessments' });

module.exports = mongoose.model('Assessment', AssessmentSchema);
