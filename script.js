// Default fallback questions if nothing is in localStorage
const fallbackQuestions = [
    {
        text: "كيف يمكن تطوير التفكير الناقد؟",
        options: ["طرح الأسئلة", "التقليد الأعمى", "التسرع", "تجاهل المعلومات"],
        correctIndex: 0
    },
    {
        text: "عند مواجهة مشكلة، ماذا نفعل؟",
        options: ["نحللها", "نهرب منها", "نتجاهلها", "نتركها للآخرين"],
        correctIndex: 0
    }
];

let questions = [];
let currentQuestionIndex = 0;
let score = 0;
let timerInterval;
let timeLeft = 15;
const QUESTION_TIME = 15;

// Audio Context for sound synthesis
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playSound(type) {
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    if (type === 'correct') {
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(523.25, audioCtx.currentTime); // C5
        oscillator.frequency.setValueAtTime(659.25, audioCtx.currentTime + 0.1); // E5
        oscillator.frequency.setValueAtTime(783.99, audioCtx.currentTime + 0.2); // G5
        
        gainNode.gain.setValueAtTime(0.5, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);
        oscillator.start(audioCtx.currentTime);
        oscillator.stop(audioCtx.currentTime + 0.5);
    } else if (type === 'wrong') {
        oscillator.type = 'sawtooth';
        oscillator.frequency.setValueAtTime(150, audioCtx.currentTime);
        oscillator.frequency.linearRampToValueAtTime(100, audioCtx.currentTime + 0.3);
        
        gainNode.gain.setValueAtTime(0.5, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);
        oscillator.start(audioCtx.currentTime);
        oscillator.stop(audioCtx.currentTime + 0.4);
    }
}

// DOM Elements
const startScreen = document.getElementById('start-screen');
const quizScreen = document.getElementById('quiz-screen');
const resultScreen = document.getElementById('result-screen');

const startBtn = document.getElementById('start-btn');
const nextBtn = document.getElementById('next-btn');
const restartBtn = document.getElementById('restart-btn');

const questionText = document.getElementById('question-text');
const optionsContainer = document.getElementById('options-container');
const scoreDisplay = document.getElementById('score');
const timeText = document.getElementById('time-text');
const timerPath = document.getElementById('timer-path');
const timerSvg = document.querySelector('.timer');
const progressFill = document.getElementById('progress-fill');

const characterImg = document.getElementById('character');
const feedbackMessage = document.getElementById('feedback-message');

document.addEventListener('DOMContentLoaded', () => {
    // Initialize Game
    startBtn.addEventListener('click', startGame);
    nextBtn.addEventListener('click', loadNextQuestion);
    restartBtn.addEventListener('click', resetGame);
});

const QUIZ_VERSION = '2.0';

function startGame() {
    // Check version to force update if needed
    const savedVersion = localStorage.getItem('quiz_version');
    if (savedVersion !== QUIZ_VERSION) {
        localStorage.removeItem('quiz_questions');
        localStorage.setItem('quiz_version', QUIZ_VERSION);
    }

    // Load questions from local storage or fallback
    const saved = localStorage.getItem('quiz_questions');
    if (saved) {
        questions = JSON.parse(saved);
        if(questions.length === 0) questions = fallbackQuestions;
    } else {
        questions = fallbackQuestions;
    }

    // Shuffle questions optionally (skipping for now to maintain order)
    
    currentQuestionIndex = 0;
    score = 0;
    scoreDisplay.innerText = score;
    
    startScreen.classList.remove('active');
    quizScreen.classList.add('active');
    
    loadQuestion();
}

function loadQuestion() {
    // Reset state for new question
    resetUIState();
    
    const currentQ = questions[currentQuestionIndex];
    questionText.innerText = currentQ.text;
    
    // Update progress bar
    const progressPercent = ((currentQuestionIndex) / questions.length) * 100;
    progressFill.style.width = `${progressPercent}%`;

    // Create Options
    optionsContainer.innerHTML = '';
    currentQ.options.forEach((opt, index) => {
        const btn = document.createElement('button');
        btn.className = 'option-btn';
        btn.innerText = opt;
        btn.onclick = () => handleAnswer(index);
        optionsContainer.appendChild(btn);
    });

    startTimer();
}

function startTimer() {
    timeLeft = QUESTION_TIME;
    updateTimerDisplay();
    timerSvg.classList.remove('warning');
    
    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        timeLeft--;
        updateTimerDisplay();
        
        if(timeLeft <= 5) {
            timerSvg.classList.add('warning');
        }

        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            handleTimeOut();
        }
    }, 1000);
}

function updateTimerDisplay() {
    timeText.innerText = timeLeft;
    // Calculate dashoffset (283 is the max circumference)
    const offset = 283 - (timeLeft / QUESTION_TIME) * 283;
    timerPath.style.strokeDashoffset = offset;
}

function handleAnswer(selectedIndex) {
    clearInterval(timerInterval);
    const currentQ = questions[currentQuestionIndex];
    const isCorrect = selectedIndex === currentQ.correctIndex;
    
    const buttons = optionsContainer.querySelectorAll('.option-btn');
    
    // Disable all buttons
    buttons.forEach(btn => btn.disabled = true);

    if (isCorrect) {
        // Correct Answer Logic
        score++;
        scoreDisplay.innerText = score;
        buttons[selectedIndex].classList.add('correct');
        showFeedback(true, "إجابة صحيحة! أحسنت 🥳");
        playSound('correct');
        triggerConfetti();
    } else {
        // Wrong Answer Logic
        buttons[selectedIndex].classList.add('wrong');
        buttons[currentQ.correctIndex].classList.add('correct');
        showFeedback(false, `خطأ! الإجابة الصحيحة هي: ${currentQ.options[currentQ.correctIndex]}`);
        playSound('wrong');
        changeMascotToSmart();
    }

    nextBtn.classList.remove('hidden');
}

function handleTimeOut() {
    const currentQ = questions[currentQuestionIndex];
    const buttons = optionsContainer.querySelectorAll('.option-btn');
    buttons.forEach(btn => btn.disabled = true);
    
    buttons[currentQ.correctIndex].classList.add('correct');
    showFeedback(false, `انتهى الوقت! الإجابة الصحيحة هي: ${currentQ.options[currentQ.correctIndex]}`);
    playSound('wrong');
    changeMascotToSmart();
    
    nextBtn.classList.remove('hidden');
}

function showFeedback(isSuccess, message) {
    feedbackMessage.innerText = message;
    feedbackMessage.className = isSuccess ? 'success' : 'error';
    feedbackMessage.classList.remove('hidden');
}

function changeMascotToSmart() {
    characterImg.src = 'assets/fish_correct.png';
    characterImg.alt = 'السمكة الذكية تشرح الإجابة';
    characterImg.style.transform = 'scale(1.1)';
}

function triggerConfetti() {
    if (window.confetti) {
        var duration = 2000;
        var end = Date.now() + duration;

        (function frame() {
            confetti({
                particleCount: 5,
                angle: 60,
                spread: 55,
                origin: { x: 0 },
                colors: ['#4fc3f7', '#ffb74d', '#ffffff']
            });
            confetti({
                particleCount: 5,
                angle: 120,
                spread: 55,
                origin: { x: 1 },
                colors: ['#4fc3f7', '#ffb74d', '#ffffff']
            });

            if (Date.now() < end) {
                requestAnimationFrame(frame);
            }
        }());
    }
}

function loadNextQuestion() {
    currentQuestionIndex++;
    if (currentQuestionIndex < questions.length) {
        loadQuestion();
    } else {
        showResults();
    }
}

function resetUIState() {
    feedbackMessage.classList.add('hidden');
    feedbackMessage.className = 'hidden';
    nextBtn.classList.add('hidden');
    
    // Reset mascot
    characterImg.src = 'assets/fish_ask.png';
    characterImg.alt = 'السمكة الفضولية';
    characterImg.style.transform = 'scale(1)';
}

function showResults() {
    quizScreen.classList.remove('active');
    resultScreen.classList.add('active');
    
    document.getElementById('final-score').innerText = score;
    document.getElementById('total-questions').innerText = questions.length;
    
    // Trigger big confetti for finishing
    if(score === questions.length && window.confetti) {
        confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 }
        });
        playSound('correct');
    }
}

function resetGame() {
    resultScreen.classList.remove('active');
    startGame();
}
