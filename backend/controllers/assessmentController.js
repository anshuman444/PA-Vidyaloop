const Assessment = require('../models/Assessment');
const Report = require('../models/Report');

/**
 * @desc    Save a new assessment result and its generated report texts
 * @route   POST /api/assessments
 * @access  Public
 */
const saveAssessment = async (req, res) => {
    try {
        const {
            studentName,
            studentAge,
            studentGrade,
            studentSchool,
            scores,
            percentages,
            primaryArchetype,
            secondaryArchetype,
            answers,
            generatedReportText
        } = req.body;

        // Validation
        if (!studentName || !studentAge || !studentGrade || !studentSchool) {
            return res.status(400).json({ error: 'Missing required student info fields' });
        }
        if (!scores || !percentages || !primaryArchetype || !secondaryArchetype) {
            return res.status(400).json({ error: 'Missing assessment score mapping data' });
        }

        // Save raw assessment data
        const newAssessment = new Assessment({
            studentName,
            studentAge: Number(studentAge),
            studentGrade,
            studentSchool,
            scores,
            percentages,
            primaryArchetype,
            secondaryArchetype,
            answers
        });

        const savedAssessment = await newAssessment.save();

        // Save generated report texts if present
        let savedReport = null;
        if (generatedReportText) {
            const newReport = new Report({
                assessmentId: savedAssessment._id,
                studentName,
                studentAge: Number(studentAge),
                studentGrade,
                studentSchool,
                overallAnalysis: generatedReportText.overallAnalysis,
                encouragementNote: generatedReportText.encouragementNote,
                dimensionTexts: generatedReportText.dimensionTexts
            });
            savedReport = await newReport.save();
        }

        res.status(201).json({
            message: 'Assessment and report saved successfully',
            assessment: savedAssessment,
            report: savedReport
        });
    } catch (error) {
        console.error('Error saving assessment & report:', error);
        res.status(500).json({ error: 'Internal server error while saving assessment data' });
    }
};

/**
 * @desc    Get all stored assessments
 * @route   GET /api/assessments
 * @access  Public
 */
const getAllAssessments = async (req, res) => {
    try {
        const assessments = await Assessment.find().sort({ createdAt: -1 });
        res.status(200).json(assessments);
    } catch (error) {
        console.error('Error fetching assessments:', error);
        res.status(500).json({ error: 'Internal server error while fetching assessments' });
    }
};

module.exports = {
    saveAssessment,
    getAllAssessments
};
