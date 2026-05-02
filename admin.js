const defaultQuestions = [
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

document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const loginScreen = document.getElementById('login-screen');
    const dashboardScreen = document.getElementById('dashboard-screen');
    const passwordInput = document.getElementById('admin-password');
    const loginBtn = document.getElementById('login-btn');
    const loginError = document.getElementById('login-error');
    
    const questionForm = document.getElementById('question-form');
    const questionsList = document.getElementById('questions-list');
    const loadDefaultsBtn = document.getElementById('load-defaults-btn');
    const cancelEditBtn = document.getElementById('cancel-edit-btn');
    const formTitle = document.getElementById('form-title');
    const editIndexInput = document.getElementById('edit-index');

    const QUIZ_VERSION = '2.0';
    const savedVersion = localStorage.getItem('quiz_version');
    if (savedVersion !== QUIZ_VERSION) {
        localStorage.removeItem('quiz_questions');
        localStorage.setItem('quiz_version', QUIZ_VERSION);
    }

    let questions = JSON.parse(localStorage.getItem('quiz_questions')) || [];

    // Login Logic
    loginBtn.addEventListener('click', () => {
        if (passwordInput.value === 'admin123') {
            loginScreen.classList.remove('active');
            dashboardScreen.classList.add('active');
            renderQuestions();
        } else {
            loginError.classList.remove('hidden');
        }
    });

    passwordInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') loginBtn.click();
    });

    // Render Questions List
    function renderQuestions() {
        questionsList.innerHTML = '';
        if (questions.length === 0) {
            questionsList.innerHTML = '<p style="text-align: center; opacity: 0.7;">لا توجد أسئلة حالياً. قم بإضافة أسئلة أو تحميل الأسئلة الافتراضية.</p>';
            return;
        }

        questions.forEach((q, index) => {
            const item = document.createElement('div');
            item.className = 'question-item';
            item.innerHTML = `
                <div class="q-info">
                    <h4>${index + 1}. ${q.text}</h4>
                    <span style="font-size: 0.8rem; color: var(--correct);">الإجابة: ${q.options[q.correctIndex]}</span>
                </div>
                <div class="q-actions">
                    <button class="btn primary-btn btn-small" onclick="editQuestion(${index})">تعديل</button>
                    <button class="btn secondary-btn btn-small" style="background: var(--wrong);" onclick="deleteQuestion(${index})">حذف</button>
                </div>
            `;
            questionsList.appendChild(item);
        });
    }

    // Save / Update Question
    questionForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const qText = document.getElementById('q-text').value;
        const options = [
            document.getElementById('q-opt-0').value,
            document.getElementById('q-opt-1').value,
            document.getElementById('q-opt-2').value,
            document.getElementById('q-opt-3').value
        ];
        const correctIndex = parseInt(document.querySelector('input[name="correct-option"]:checked').value);
        
        const editIndex = parseInt(editIndexInput.value);

        if (editIndex > -1) {
            // Update
            questions[editIndex] = { text: qText, options, correctIndex };
            resetForm();
        } else {
            // Add new
            questions.push({ text: qText, options, correctIndex });
        }

        saveToLocalStorage();
        renderQuestions();
        questionForm.reset();
        document.querySelector('input[name="correct-option"][value="0"]').checked = true;
    });

    // Load Default Questions
    loadDefaultsBtn.addEventListener('click', () => {
        if(confirm('هل أنت متأكد من تحميل الأسئلة الافتراضية؟ هذا سيضيف أسئلة جديدة إلى القائمة الحالية.')) {
            questions = [...questions, ...defaultQuestions];
            saveToLocalStorage();
            renderQuestions();
        }
    });

    // Edit Question (Exposed to window for onclick inline)
    window.editQuestion = (index) => {
        const q = questions[index];
        document.getElementById('q-text').value = q.text;
        document.getElementById('q-opt-0').value = q.options[0];
        document.getElementById('q-opt-1').value = q.options[1];
        document.getElementById('q-opt-2').value = q.options[2];
        document.getElementById('q-opt-3').value = q.options[3];
        document.querySelector(`input[name="correct-option"][value="${q.correctIndex}"]`).checked = true;
        
        editIndexInput.value = index;
        formTitle.innerText = "تعديل السؤال";
        cancelEditBtn.classList.remove('hidden');
        document.getElementById('dashboard-screen').scrollIntoView({behavior: 'smooth'});
    };

    // Cancel Edit
    cancelEditBtn.addEventListener('click', () => {
        resetForm();
    });

    function resetForm() {
        questionForm.reset();
        editIndexInput.value = -1;
        formTitle.innerText = "إضافة سؤال جديد";
        cancelEditBtn.classList.add('hidden');
        document.querySelector('input[name="correct-option"][value="0"]').checked = true;
    }

    // Delete Question
    window.deleteQuestion = (index) => {
        if(confirm('هل أنت متأكد من حذف هذا السؤال؟')) {
            questions.splice(index, 1);
            saveToLocalStorage();
            renderQuestions();
            if(parseInt(editIndexInput.value) === index) {
                resetForm();
            }
        }
    };

    function saveToLocalStorage() {
        localStorage.setItem('quiz_questions', JSON.stringify(questions));
    }
});
