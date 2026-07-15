// State & Engine Management
class AssessmentEngine {
    constructor() {
        this.dimensions = { Confidence: 0, Awareness: 0, Logic: 0, Empathy: 0, Drive: 0 };
        // 6 questions per dimension, max value 5 (Totally Like Me) -> max score 30 per dimension
        this.maxPerDimension = 30; 
    }

    record(dimension, value, reverse) {
        let finalValue = value;
        if (reverse) {
            finalValue = 6 - value; 
        }
        this.dimensions[dimension] += finalValue;
    }

    reset() {
        Object.keys(this.dimensions).forEach(k => this.dimensions[k] = 0);
    }

    calculateProfile() {
        let percentages = {};
        Object.keys(this.dimensions).forEach(dim => {
            percentages[dim] = Math.round((this.dimensions[dim] / this.maxPerDimension) * 100);
        });

        const sorted = Object.keys(this.dimensions).sort((a, b) => this.dimensions[b] - this.dimensions[a]);
        
        return {
            raw: this.dimensions,
            percentages: percentages,
            primary: sorted[0],
            secondary: sorted[1],
            ranked: sorted
        };
    }
}

const engine = new AssessmentEngine();

const state = {
    student: { name: '', age: '', grade: '', school: '' },
    currentQuestionIndex: 0,
    answers: [],
    shuffledQuestions: [],
    selectedOption: null
};

const questionBank = [
    // Confidence
    { text: "I find it easy to express my ideas clearly in group discussions.", dimension: "Confidence", reverse: false },
    { text: "I feel comfortable taking the lead in team projects.", dimension: "Confidence", reverse: false },
    { text: "I speak up when I disagree with an opinion, even if others agree.", dimension: "Confidence", reverse: false },
    { text: "I often doubt my ability to succeed when taking on new tasks.", dimension: "Confidence", reverse: true },
    { text: "I am generally unfazed when presenting in front of an audience.", dimension: "Confidence", reverse: false },
    { text: "I tend to avoid situations where I might be the center of attention.", dimension: "Confidence", reverse: true },

    // Awareness
    { text: "I take time to reflect on my mistakes and learn from them.", dimension: "Awareness", reverse: false },
    { text: "I easily recognize how my mood affects my behavior.", dimension: "Awareness", reverse: false },
    { text: "I understand my personal strengths and areas for improvement.", dimension: "Awareness", reverse: false },
    { text: "I often act on impulse without considering how I'm feeling.", dimension: "Awareness", reverse: true },
    { text: "I seek feedback from others to understand how I come across.", dimension: "Awareness", reverse: false },
    { text: "I rarely think about how my actions impact the people around me.", dimension: "Awareness", reverse: true },

    // Logic
    { text: "I prefer to map out a clear plan before starting a complex project.", dimension: "Logic", reverse: false },
    { text: "I rely on facts and data rather than intuition to make important decisions.", dimension: "Logic", reverse: false },
    { text: "I enjoy breaking down complex problems into smaller, manageable parts.", dimension: "Logic", reverse: false },
    { text: "I often make choices based on my gut feeling rather than facts.", dimension: "Logic", reverse: true },
    { text: "I carefully weigh the pros and cons before making a choice.", dimension: "Logic", reverse: false },
    { text: "I find it tedious to structure my daily tasks and prefer to just wing it.", dimension: "Logic", reverse: true },

    // Empathy
    { text: "I can easily sense when a friend or classmate is feeling stressed.", dimension: "Empathy", reverse: false },
    { text: "I actively listen to others without interrupting or judging.", dimension: "Empathy", reverse: false },
    { text: "I naturally put myself in others' shoes to understand their perspective.", dimension: "Empathy", reverse: false },
    { text: "I struggle to relate to people who have different views from my own.", dimension: "Empathy", reverse: true },
    { text: "People often come to me for comfort or advice when they are upset.", dimension: "Empathy", reverse: false },
    { text: "I sometimes accidentally say things that hurt others' feelings.", dimension: "Empathy", reverse: true },

    // Drive
    { text: "I push myself to learn new skills even when they are challenging.", dimension: "Drive", reverse: false },
    { text: "I set long-term goals and stay committed to them despite obstacles.", dimension: "Drive", reverse: false },
    { text: "I do not give up easily when faced with a difficult academic task.", dimension: "Drive", reverse: false },
    { text: "I tend to lose motivation when I don't see immediate results.", dimension: "Drive", reverse: true },
    { text: "I constantly look for ways to improve my performance.", dimension: "Drive", reverse: false },
    { text: "I often do the bare minimum required to pass a class or finish a task.", dimension: "Drive", reverse: true }
];

function shuffleArray(array) {
    let newArr = [...array];
    for (let i = newArr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
    }
    return newArr;
}

// DOM Elements
const views = {
    landing: document.getElementById('landing-view'),
    assessment: document.getElementById('assessment-view'),
    loading: document.getElementById('loading-view'),
    report: document.getElementById('report-view')
};

const form = document.getElementById('student-info-form');
const questionText = document.getElementById('question-text');
const dimensionTag = document.getElementById('dimension-tag');
const questionCounter = document.getElementById('question-counter');
const progressBar = document.getElementById('progress-bar');
const optionsGrid = document.getElementById('options-grid');
const btnNext = document.getElementById('btn-next');
const btnDownload = document.getElementById('btn-download');

let polarChartInstance = null;

// Navigation
function switchView(viewName) {
    Object.values(views).forEach(v => {
        v.classList.remove('active');
        v.classList.remove('fade-in');
    });
    views[viewName].classList.add('active');
    void views[viewName].offsetWidth; 
    views[viewName].classList.add('fade-in');
}

// Event Listeners
form.addEventListener('submit', (e) => {
    e.preventDefault();
    state.student.name = document.getElementById('student-name').value;
    state.student.age = document.getElementById('student-age').value;
    state.student.grade = document.getElementById('student-class').value;
    state.student.school = document.getElementById('student-school').value;
    startAssessment();
});

document.getElementById('btn-restart').addEventListener('click', () => {
    state.currentQuestionIndex = 0;
    state.answers = [];
    engine.reset();
    switchView('landing');
});

btnNext.addEventListener('click', () => {
    if (state.selectedOption !== null) {
        const q = state.shuffledQuestions[state.currentQuestionIndex];
        engine.record(q.dimension, state.selectedOption, q.reverse);
        state.answers.push({ value: state.selectedOption, dimension: q.dimension, reverse: q.reverse });
        
        if (state.currentQuestionIndex < state.shuffledQuestions.length - 1) {
            state.currentQuestionIndex++;
            renderQuestion();
        } else {
            finishAssessment();
        }
    }
});

btnDownload.addEventListener('click', () => {
    const element = document.getElementById('pdf-content-area');
    element.classList.add('pdf-export-mode');
    
    const opt = {
        margin:       10,
        filename:     `Vidyaloop-Report-${state.student.name.replace(/s+/g, '-')}.pdf`,
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { scale: 2, useCORS: true },
        jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    html2pdf().set(opt).from(element).save().then(() => {
        element.classList.remove('pdf-export-mode');
    });
});

// Assessment Logic
function startAssessment() {
    state.currentQuestionIndex = 0;
    state.answers = [];
    state.shuffledQuestions = shuffleArray(questionBank);
    engine.reset();
    switchView('assessment');
    renderQuestion();
}

function renderQuestion() {
    state.selectedOption = null;
    btnNext.disabled = true;
    
    const q = state.shuffledQuestions[state.currentQuestionIndex];
    
    const qContainer = document.getElementById('question-container');
    qContainer.classList.remove('fade-in');
    void qContainer.offsetWidth;
    qContainer.classList.add('fade-in');

    questionText.textContent = q.text;
    dimensionTag.textContent = `Growth Focus ${Math.floor(state.currentQuestionIndex / 6) + 1}`;
    questionCounter.textContent = `Question ${state.currentQuestionIndex + 1} of ${state.shuffledQuestions.length}`;
    
    const progress = ((state.currentQuestionIndex) / state.shuffledQuestions.length) * 100;
    progressBar.style.width = `${progress}%`;

    optionsGrid.innerHTML = '';
    const optionLabels = [
        { label: "Not Like Me", value: 1 },
        { label: "A Little Like Me", value: 2 },
        { label: "Sometimes Like Me", value: 3 },
        { label: "Mostly Like Me", value: 4 },
        { label: "Totally Like Me", value: 5 }
    ];
    
    optionLabels.forEach((opt) => {
        const btn = document.createElement('button');
        btn.className = 'option-btn';
        
        const circle = document.createElement('div');
        circle.className = 'option-circle';
        
        const textSpan = document.createElement('span');
        textSpan.textContent = opt.label;
        
        btn.appendChild(circle);
        btn.appendChild(textSpan);

        btn.addEventListener('click', () => {
            const allBtns = optionsGrid.querySelectorAll('.option-btn');
            allBtns.forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
            
            state.selectedOption = opt.value;
            btnNext.disabled = false;
        });
        
        optionsGrid.appendChild(btn);
    });
}

// Processing & Report
// Global Configuration Constants for Reports
const displayNames = {
    Confidence: "Confidence & Expression",
    Awareness: "Self-Awareness",
    Logic: "Decision-Making Style",
    Empathy: "Emotional Balance",
    Drive: "Drive & Motivation"
};

const dimIcons = {
    Confidence: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#39B6FF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>`,
    Awareness: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#39B6FF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>`,
    Logic: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#39B6FF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>`,
    Empathy: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#39B6FF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`,
    Drive: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#39B6FF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`
};

const dimensionData = {
    Confidence: {
        strengths: [
            "Speaks confidently and expresses ideas openly.",
            "Comfortable in groups, discussions, and social settings.",
            "Takes initiative in conversations and collaborative activities."
        ],
        growth: [
            "May occasionally dominate conversations without realizing it.",
            "Can become overconfident in familiar or comfortable settings.",
            "May need to slow down and make space for quieter voices."
        ],
        advice: "Continue using confidence positively while strengthening listening, patience, and leadership communication. Confident expression becomes more powerful when it also helps others feel heard and included.",
        actions: [
            "Practice active listening during your next group discussion.",
            "Invite a quieter peer to share their thoughts.",
            "Reflect on a time when listening would have been better than speaking."
        ]
    },
    Awareness: {
        strengths: [
            "Clearly understands personal strengths and improvement areas.",
            "Reflects thoughtfully on actions, emotions, and decisions.",
            "Shows emotional understanding and personal clarity."
        ],
        growth: [
            "May occasionally overanalyze situations or personal mistakes.",
            "Can become overly self-critical during setbacks or failures.",
            "May place high expectations on personal growth or performance."
        ],
        advice: "Strong self-awareness is a powerful foundation for growth and leadership. The next step is learning how to balance reflection with confident action and trust in real-world situations.",
        actions: [
            "Continue journaling or reflecting on important experiences and decisions.",
            "Use self-awareness to improve communication and relationships with others.",
            "Focus on balancing reflection with confident action and experimentation."
        ]
    },
    Logic: {
        strengths: [
            "Makes independent and thoughtful decisions.",
            "Handles challenges and uncertainty with confidence.",
            "Takes responsibility for actions and outcomes."
        ],
        growth: [
            "May occasionally become overly confident in personal judgment.",
            "Can take on too much responsibility during group situations.",
            "May feel frustrated when others struggle to make decisions quickly."
        ],
        advice: "Strong decision-making is a valuable life skill. The next stage of growth involves balancing confidence with flexibility, collaboration, and emotional awareness.",
        actions: [
            "Practice collaborative decision-making during group activities or projects.",
            "Continue improving problem-solving skills through real-world challenges.",
            "Focus on balancing confidence with patience, flexibility, and active listening."
        ]
    },
    Empathy: {
        strengths: [
            "Can manage emotions effectively in many situations.",
            "Shows the ability to recover from setbacks with time and support.",
            "Understands emotional reactions to some extent."
        ],
        growth: [
            "Emotional reactions may increase under pressure or uncertainty.",
            "Sometimes struggles to stay calm during frustration or disappointment.",
            "Emotional consistency varies depending on stress levels."
        ],
        advice: "Building stronger emotional balance requires learning how to pause, reflect, and respond thoughtfully during stressful moments. Healthy emotional habits can improve resilience over time.",
        actions: [
            "Identify situations that commonly trigger stress or emotional reactions.",
            "Practice pausing and thinking before reacting emotionally.",
            "Develop routines that improve emotional stability, such as sleep, exercise, or reflection."
        ]
    },
    Drive: {
        strengths: [
            "Shows strong ambition and willingness to take on new challenges.",
            "Maintains motivation even when tasks become difficult.",
            "Constantly looks for ways to improve and grow."
        ],
        growth: [
            "May risk burnout by pushing too hard without rest.",
            "Can become ... burnouts.", // wait, checking exact content from line 421-423:
            "May risk burnout by pushing too hard without rest.",
            "Can become impatient if results don't happen immediately.",
            "Sometimes prioritizes goals over personal well-being."
        ],
        advice: "High drive is an excellent engine for success. The key to long-term achievement is pacing yourself, celebrating small wins, and recognizing that rest is a part of productivity.",
        actions: [
            "Break your biggest goal into small, daily achievable steps.",
            "Schedule mandatory downtime to recharge your energy.",
            "Reflect on how far you've come instead of just looking at what's next."
        ]
    }
};

// Processing & Report
async function saveAssessmentToBackend(profile, answers, generatedReportText) {
    const payload = {
        studentName: state.student.name,
        studentAge: state.student.age,
        studentGrade: state.student.grade,
        studentSchool: state.student.school,
        scores: profile.raw,
        percentages: profile.percentages,
        primaryArchetype: profile.primary,
        secondaryArchetype: profile.secondary,
        answers: answers,
        generatedReportText: generatedReportText
    };

    try {
        const response = await fetch('http://localhost:5000/api/assessments', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errData = await response.json();
            throw new Error(errData.error || 'Failed to save assessment');
        }

        const data = await response.json();
        console.log('Assessment saved to database:', data);
    } catch (err) {
        console.error('Error saving assessment to database:', err);
    }
}

function finishAssessment() {
    switchView('loading');
    
    const firstName = state.student.name.split(' ')[0];
    document.getElementById('loading-personalized-text').textContent = 
        `Analyzing 30 psychological markers to map your unique traits, ${firstName}...`;

    const profile = engine.calculateProfile();
    const answersToSave = state.shuffledQuestions.map((q, idx) => ({
        questionText: q.text,
        dimension: q.dimension,
        value: state.answers[idx].value,
        reverse: q.reverse
    }));

    // Compile generated report texts
    const overallAnalysis = `${firstName}'s responses show a development pattern driven by ${displayNames[profile.primary]}. The strongest area appears to be ${displayNames[profile.ranked[0]]}. The first growth priority is ${displayNames[profile.ranked[4]]}. This report should be read as a practical growth map, not a fixed label. The fastest improvement will come from choosing one focus area, practicing one action step daily, and checking progress weekly.`;

    const encouragementNote = `${firstName}, this report is a growth guide, not a fixed judgment. Your strengths show what already supports you, and your growth areas show where small consistent actions can make a real difference. Keep practicing, stay patient with yourself, and celebrate steady improvement.`;

    const dimensionTexts = profile.ranked.map((dimKey) => {
        const dimName = displayNames[dimKey];
        const data = dimensionData[dimKey];
        const score = profile.raw[dimKey];
        const d = getScoreDetails(score, engine.maxPerDimension);

        let summaryText = `${firstName}'s ${dimName} score is ${score}/30, placing this dimension in the ${d.level.toUpperCase()} range. `;
        if (d.level === 'High') summaryText += `This area is showing as a clear strength and can support progress in other dimensions.`;
        else if (d.level === 'Medium') summaryText += `This area shows a workable foundation, but consistency will make the biggest difference.`;
        else summaryText += `This area requires active attention and development to support your overall growth.`;

        return {
            dimension: dimKey,
            displayName: dimName,
            score: score,
            level: d.level,
            tag: d.tag,
            summaryText: summaryText,
            strengths: data.strengths,
            growthAreas: data.growth,
            advice: data.advice,
            actionSteps: data.actions
        };
    });

    const generatedReportText = {
        overallAnalysis,
        encouragementNote,
        dimensionTexts
    };

    saveAssessmentToBackend(profile, answersToSave, generatedReportText);

    setTimeout(() => {
        generateReport();
        switchView('report');
    }, 2500);
}

function getScoreDetails(score, max) {
    const pct = Math.round((score / max) * 100);
    if (score >= 22) return { level: 'High', tag: 'Standout', tagColor: '#39B6FF', pct, barWidth: `${pct}%` };
    if (score >= 15) return { level: 'Medium', tag: 'Emerging', tagColor: '#F5A623', pct, barWidth: `${pct}%` };
    return { level: 'Low', tag: 'Focus Area', tagColor: '#E74C3C', pct, barWidth: `${pct}%` };
}

function circleGauge(pct, color, size) {
    const r = (size - 10) / 2;
    const c = 2 * Math.PI * r;
    const offset = c - (pct / 100) * c;
    return `<svg class="rpt-gauge" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
        <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="#E8EDF2" stroke-width="8"/>
        <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${color}" stroke-width="8"
            stroke-dasharray="${c}" stroke-dashoffset="${offset}" stroke-linecap="round"
            transform="rotate(-90 ${size/2} ${size/2})"/>
        <text x="${size/2}" y="${size/2 + 2}" text-anchor="middle" dominant-baseline="middle"
            font-size="${size * 0.28}" font-weight="800" fill="${color}">${pct}%</text>
    </svg>`;
}

function generateReport() {
    const firstName = state.student.name.split(' ')[0] || "Student";
    const profile = engine.calculateProfile();


    const container = document.getElementById('report-pages-container');
    container.innerHTML = '';

    // ─── PAGE: COVER ───────────────────────────────────────
    const gaugesHtml = profile.ranked.map(dk => {
        const d = getScoreDetails(profile.raw[dk], engine.maxPerDimension);
        return `<div class="rpt-gauge-item">
            ${circleGauge(d.pct, d.tagColor, 100)}
            <span class="rpt-gauge-label">${displayNames[dk]}</span>
        </div>`;
    }).join('');

    const barsHtml = profile.ranked.map(dk => {
        const sc = profile.raw[dk]; const d = getScoreDetails(sc, engine.maxPerDimension);
        return `<div class="rpt-bar-row">
            <div class="rpt-bar-label">${displayNames[dk]}</div>
            <div class="rpt-bar-track"><div class="rpt-bar-fill" style="width:${d.barWidth};background:${d.tagColor};"></div></div>
            <div class="rpt-bar-val">${sc}<span>/30</span></div>
        </div>`;
    }).join('');

    container.insertAdjacentHTML('beforeend', `
    <div class="rpt-page page-break">
        <div class="rpt-topbar"><img src="./logo.png" class="rpt-logo-sm" alt="VL"><span>www.vidyaloop.com</span></div>
        <div class="rpt-cover-hero">
            <h1>Personality Assessment Report</h1>
            <p class="rpt-cover-sub">Building <strong style="color:#39B6FF;">INDIA's</strong> future, One student at a time.</p>
        </div>
        <div class="rpt-profile-row">
            <div class="rpt-profile-item"><span>Name</span><strong>${state.student.name}</strong></div>
            <div class="rpt-profile-item"><span>Class</span><strong>${state.student.grade || '-'}</strong></div>
            <div class="rpt-profile-item"><span>Age</span><strong>${state.student.age || '-'}</strong></div>
            <div class="rpt-profile-item"><span>School</span><strong>${state.student.school || '-'}</strong></div>
        </div>
        <div class="rpt-section-box">
            <h3 class="rpt-sh">DIMENSION SCORE MAP</h3>
            <div class="rpt-gauges-row">${gaugesHtml}</div>
        </div>
        <div class="rpt-section-box">
            <h3 class="rpt-sh">SCORE BREAKDOWN</h3>
            ${barsHtml}
        </div>
    </div>`);

    // ─── PAGES: 5 DIMENSIONS ────────────────────────────────
    profile.ranked.forEach((dimKey, index) => {
        const dimName = displayNames[dimKey];
        const data = dimensionData[dimKey];
        const score = profile.raw[dimKey];
        const d = getScoreDetails(score, engine.maxPerDimension);
        const icon = dimIcons[dimKey];

        let summaryText = `${firstName}'s ${dimName} score is ${score}/30, placing this dimension in the ${d.level.toUpperCase()} range. `;
        if (d.level === 'High') summaryText += `This area is showing as a clear strength and can support progress in other dimensions.`;
        else if (d.level === 'Medium') summaryText += `This area shows a workable foundation, but consistency will make the biggest difference.`;
        else summaryText += `This area requires active attention and development to support your overall growth.`;

        container.insertAdjacentHTML('beforeend', `
        <div class="rpt-page page-break">
            <div class="rpt-topbar"><img src="./logo.png" class="rpt-logo-sm" alt="VL"><span>Dimension ${index+1} of 5</span></div>
            <div class="rpt-dim-hero">
                <div class="rpt-dim-hero-left">
                    <div class="rpt-dim-icon-box">${icon}</div>
                    <div>
                        <h2 class="rpt-dim-name">${dimName}</h2>
                        <span class="rpt-tag" style="background:${d.tagColor};">${d.tag}</span>
                    </div>
                </div>
                <div class="rpt-dim-hero-right">
                    ${circleGauge(d.pct, d.tagColor, 120)}
                </div>
            </div>

            <div class="rpt-section-box rpt-summary-box">
                <h3 class="rpt-sh">SUMMARY</h3>
                <p>${summaryText}</p>
                <div class="rpt-mini-bar-wrap">
                    <div class="rpt-mini-bar-track"><div class="rpt-mini-bar-fill" style="width:${d.barWidth};background:${d.tagColor};"></div></div>
                    <span class="rpt-mini-bar-label">${score}/30</span>
                </div>
            </div>

            <div class="rpt-two-col">
                <div class="rpt-col-card rpt-str-card">
                    <h3 class="rpt-sh rpt-sh-green">STRENGTHS</h3>
                    <ul>${data.strengths.map(s=>`<li>${s}</li>`).join('')}</ul>
                </div>
                <div class="rpt-col-card rpt-grw-card">
                    <h3 class="rpt-sh rpt-sh-orange">GROWTH AREAS</h3>
                    <ul>${data.growth.map(s=>`<li>${s}</li>`).join('')}</ul>
                </div>
            </div>

            <div class="rpt-section-box rpt-advice-box">
                <h3 class="rpt-sh">IMPROVEMENT ADVICE</h3>
                <p>${data.advice}</p>
            </div>

            <div class="rpt-section-box rpt-action-box">
                <h3 class="rpt-sh">ACTION STEPS</h3>
                <div class="rpt-action-steps">
                    ${data.actions.map((a,i) => `<div class="rpt-action-step"><span class="rpt-step-num">${i+1}</span><span>${a}</span></div>`).join('')}
                </div>
            </div>
        </div>`);
    });

    // ─── PAGE: FINAL SNAPSHOT ───────────────────────────────
    container.insertAdjacentHTML('beforeend', `
    <div class="rpt-page page-break">
        <div class="rpt-topbar"><img src="./logo.png" class="rpt-logo-sm" alt="VL"><span>Final Page</span></div>
        <div class="rpt-dim-hero" style="margin-bottom:2rem;">
            <div><h2 class="rpt-dim-name" style="font-size:1.8rem;">Overall Personality Snapshot</h2></div>
        </div>

        <div class="rpt-section-box">
            <h3 class="rpt-sh">OVERALL ANALYSIS</h3>
            <p>${firstName}'s responses show a development pattern driven by ${displayNames[profile.primary]}. The strongest area appears to be ${displayNames[profile.ranked[0]]}. The first growth priority is ${displayNames[profile.ranked[4]]}. This report should be read as a practical growth map, not a fixed label. The fastest improvement will come from choosing one focus area, practicing one action step daily, and checking progress weekly.</p>
        </div>

        <div class="rpt-two-col">
            <div class="rpt-col-card rpt-str-card">
                <h3 class="rpt-sh rpt-sh-green">STRONGEST AREAS</h3>
                <ul>
                    <li>${displayNames[profile.ranked[0]]}</li>
                    <li>${displayNames[profile.ranked[1]]}</li>
                    <li>${displayNames[profile.ranked[2]]}</li>
                </ul>
            </div>
            <div class="rpt-col-card rpt-grw-card">
                <h3 class="rpt-sh rpt-sh-orange">GROWTH AREAS</h3>
                <ul>
                    <li>${displayNames[profile.ranked[3]]}</li>
                    <li>${displayNames[profile.ranked[4]]}</li>
                </ul>
            </div>
        </div>

        <div class="rpt-section-box">
            <h3 class="rpt-sh">RECOMMENDED FOCUS AREAS</h3>
            <div class="rpt-action-steps">
                <div class="rpt-action-step"><span class="rpt-step-num">1</span><span>Practice one small habit daily for ${displayNames[profile.ranked[4]]}, such as a 5-minute reflection or calming exercise.</span></div>
                <div class="rpt-action-step"><span class="rpt-step-num">2</span><span>Use your strength in ${displayNames[profile.ranked[0]]} to support weaker areas instead of treating each dimension separately.</span></div>
                <div class="rpt-action-step"><span class="rpt-step-num">3</span><span>Review your progress weekly and choose one realistic action step to repeat consistently before adding a new goal.</span></div>
            </div>
        </div>

        <div class="rpt-section-box rpt-encourage-box">
            <h3 class="rpt-sh">FINAL ENCOURAGEMENT NOTE</h3>
            <p>${firstName}, this report is a growth guide, not a fixed judgment. Your strengths show what already supports you, and your growth areas show where small consistent actions can make a real difference. Keep practicing, stay patient with yourself, and celebrate steady improvement.</p>
        </div>

        <div class="rpt-footer">
            <img src="./logo.png" class="rpt-logo-sm" alt="VL">
            <span>Building <strong style="color:#39B6FF;">INDIA's</strong> future, One student at a time. &bull; www.vidyaloop.com</span>
        </div>
    </div>`);
}
