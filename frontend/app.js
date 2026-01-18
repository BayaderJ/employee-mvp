const API_URL = 'http://localhost:8000/api';

// ===== DASHBOARD FUNCTIONS =====
async function loadDashboardData(employeeId) {
    try {
        const response = await fetch(`${API_URL}/employees/${employeeId}`);
        const employee = await response.json();
        
        // Update employee name in header
        document.getElementById('employee-name').textContent = 
            `${employee.profile.firstName} - ${employee.profile.position}`;
        
        // Load all sections
        loadPerformanceSummary(employee);
        loadActionableInsights(employee);
        loadPerformanceGoals(employee);
        loadTasks(employee);
        loadLeaveBalance(employee);
        loadTraining(employee);
        loadAttendance(employee);
        loadGamification(employee);
        
    } catch (error) {
        console.error('Error loading dashboard data:', error);
        alert('حدث خطأ في تحميل البيانات');
    }
}

function loadPerformanceSummary(employee) {
    // Performance Rating
    const rating = employee.performance.currentRating;
    document.getElementById('performance-rating').textContent = rating.toFixed(1);
    document.getElementById('performance-trend').textContent = 
        employee.performance.trend === 'Improving' ? 'تحسن' : 
        employee.performance.trend === 'Declining' ? 'تراجع' : 'مستقر';
    document.getElementById('performance-trend').className = 
        'metric-trend ' + (employee.performance.trend === 'Improving' ? 'up' : 'down');
    
    const nextReviewDate = new Date(employee.performance.nextReviewDate);
    document.getElementById('next-review').textContent = 
        `المراجعة القادمة: ${nextReviewDate.toLocaleDateString('ar-SA')}`;
    
    // Goals Progress
    const goalsProgress = employee.performanceGoals.overallProgress;
    document.getElementById('goals-progress').textContent = `${goalsProgress}%`;
    document.getElementById('goals-bar').style.width = `${goalsProgress}%`;
    
    // Tasks Completion
    const tasksCompletion = employee.tasks.completionRate;
    document.getElementById('tasks-completion').textContent = `${tasksCompletion}%`;
    document.getElementById('tasks-bar').style.width = `${tasksCompletion}%`;
    
    // Training Compliance
    const trainingCompliance = employee.training.mandatory.complianceRate;
    document.getElementById('training-compliance').textContent = `${trainingCompliance}%`;
    document.getElementById('training-bar').style.width = `${trainingCompliance}%`;
}

function loadActionableInsights(employee) {
    const container = document.getElementById('insights-container');
    const insights = employee.actionableInsights || [];
    
    if (insights.length === 0) {
        container.innerHTML = '<p>لا توجد توصيات حالياً - استمر في الأداء الممتاز!</p>';
        return;
    }
    
    // Show urgent alerts separately
    const urgentInsights = insights.filter(i => i.category === 'Urgent');
    if (urgentInsights.length > 0) {
        const alertsDiv = document.getElementById('urgent-alerts');
        alertsDiv.classList.remove('hidden');
        alertsDiv.innerHTML = '<h3>إجراءات عاجلة</h3>' + 
            urgentInsights.map(insight => `
                <div class="alert-item">
                    <strong>${insight.message}</strong><br>
                    <span style="font-size: 0.9em; color: var(--neutral-medium);">
                        الإجراء: ${insight.action}
                    </span>
                </div>
            `).join('');
    }
    
    container.innerHTML = insights.map(insight => `
        <div class="insight-card ${insight.category === 'Urgent' ? 'urgent' : ''}">
            <div class="insight-header">
                <span class="insight-category">${insight.category}</span>
            </div>
            <div class="insight-message">${insight.message}</div>
            <div class="insight-action">
                <strong>الإجراء المقترح:</strong> ${insight.action}<br>
                <strong>الأثر:</strong> ${insight.impact}
            </div>
        </div>
    `).join('');
}

function loadPerformanceGoals(employee) {
    const quarterInfo = `${employee.performanceGoals.quarter} - التقدم الإجمالي: ${employee.performanceGoals.overallProgress}%`;
    document.getElementById('quarter-info').textContent = quarterInfo;
    
    const container = document.getElementById('goals-container');
    const goals = employee.performanceGoals.goals;
    
    container.innerHTML = goals.map(goal => `
        <div class="goal-card ${goal.status === 'At Risk' ? 'at-risk' : ''}">
            <div class="goal-header">
                <div class="goal-title">${goal.title}</div>
                <div class="goal-status ${goal.status === 'On Track' ? 'on-track' : 'at-risk'}">
                    ${goal.status === 'On Track' ? 'على المسار' : 
                      goal.status === 'At Risk' ? 'معرض للخطر' : 'متجاوز'}
                </div>
            </div>
            <div class="goal-meta">
                الفئة: ${goal.category} | الوزن: ${goal.weight}% | 
                تاريخ الاستحقاق: ${new Date(goal.dueDate).toLocaleDateString('ar-SA')} 
                (${goal.daysRemaining} يوم متبقي)
            </div>
            <div class="goal-progress">
                <div class="goal-progress-label">
                    <span>التقدم</span>
                    <span>${goal.progress}%</span>
                </div>
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${goal.progress}%"></div>
                </div>
            </div>
            <div class="key-results">
                <div class="key-results-title">النتائج الرئيسية:</div>
                ${goal.keyResults.map(kr => `
                    <div class="key-result ${kr.completed ? 'completed' : ''}">
                        <div class="key-result-checkbox"></div>
                        <span>${kr.description}</span>
                    </div>
                `).join('')}
            </div>
        </div>
    `).join('');
}

function loadTasks(employee) {
    // Update stats
    document.getElementById('total-tasks').textContent = employee.tasks.totalAssigned;
    document.getElementById('completed-tasks').textContent = employee.tasks.completed;
    document.getElementById('inprogress-tasks').textContent = employee.tasks.inProgress;
    document.getElementById('overdue-tasks').textContent = employee.tasks.overdue;
    
    const container = document.getElementById('tasks-container');
    const tasks = employee.tasks.activeTasks;
    
    if (tasks.length === 0) {
        container.innerHTML = '<p>لا توجد مهام نشطة حالياً</p>';
        return;
    }
    
    container.innerHTML = tasks.map(task => `
        <div class="task-card ${task.status === 'Overdue' ? 'overdue' : 
                                 task.status === 'In Progress' ? 'in-progress' : ''}">
            <div class="task-header">
                <div class="task-title">${task.title}</div>
                <div class="task-priority ${task.priority.toLowerCase()}">
                    ${task.priority === 'Critical' ? 'حرج' : 
                      task.priority === 'High' ? 'عالي' : 'متوسط'}
                </div>
            </div>
            <div class="task-meta">
                الحالة: ${task.status === 'Overdue' ? 'متأخر' : 
                          task.status === 'In Progress' ? 'قيد التنفيذ' : 'لم يبدأ'} | 
                تاريخ الاستحقاق: ${new Date(task.dueDate).toLocaleDateString('ar-SA')}<br>
                الوقت المقدر: ${task.hoursEstimated}س | المستهلك: ${task.hoursSpent}س
            </div>
        </div>
    `).join('');
}

function loadLeaveBalance(employee) {
    const annual = employee.leaveBalance.annualLeave;
    const sick = employee.leaveBalance.sickLeave;
    
    // Annual leave
    document.getElementById('annual-entitled').textContent = annual.entitled;
    document.getElementById('annual-taken').textContent = annual.taken;
    document.getElementById('annual-available').textContent = annual.available;
    
    // Sick leave
    document.getElementById('sick-entitled').textContent = sick.entitled;
    document.getElementById('sick-used').textContent = sick.used;
    document.getElementById('sick-remaining').textContent = sick.remaining;
    
    // Upcoming leave
    const upcomingDiv = document.getElementById('upcoming-leave');
    const upcoming = employee.leaveBalance.upcomingLeave;
    
    if (upcoming.length === 0) {
        upcomingDiv.innerHTML = '<p style="color: var(--neutral-medium); margin-top: 15px;">لا توجد إجازات مجدولة</p>';
    } else {
        upcomingDiv.innerHTML = '<h3>الإجازات المجدولة</h3>' + 
            upcoming.map(leave => `
                <div class="leave-request">
                    <strong>${leave.type}</strong><br>
                    من ${new Date(leave.startDate).toLocaleDateString('ar-SA')} 
                    إلى ${new Date(leave.endDate).toLocaleDateString('ar-SA')}<br>
                    ${leave.days} أيام - الحالة: ${leave.status === 'Approved' ? 'موافق عليها' : 'قيد المراجعة'}
                </div>
            `).join('');
    }
}

function loadTraining(employee) {
    const mandatory = employee.training.mandatory;
    document.getElementById('mandatory-training').textContent = 
        `${mandatory.completed} / ${mandatory.total}`;
    
    document.getElementById('certifications-count').textContent = 
        employee.training.certifications.length;
    
    // Active courses
    const coursesDiv = document.getElementById('active-courses');
    const courses = employee.training.activeCourses;
    
    if (courses.length === 0) {
        coursesDiv.innerHTML = '<p>لا توجد دورات نشطة</p>';
    } else {
        coursesDiv.innerHTML = courses.map(course => `
            <div class="course-card ${course.type === 'Mandatory' ? 'mandatory' : ''}">
                <div class="course-header">
                    <div class="course-title">${course.title}</div>
                    <div class="course-type ${course.type.toLowerCase()}">
                        ${course.type === 'Mandatory' ? 'إلزامية' : 'اختيارية'}
                    </div>
                </div>
                <div class="course-meta">
                    التقدم: ${course.progress}% | 
                    الموعد النهائي: ${new Date(course.deadline).toLocaleDateString('ar-SA')} 
                    (${course.daysRemaining} يوم متبقي) | ${course.hours} ساعة
                </div>
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${course.progress}%"></div>
                </div>
            </div>
        `).join('');
    }
    
    // Certifications
    const certsDiv = document.getElementById('certifications-list');
    const certs = employee.training.certifications;
    
    certsDiv.innerHTML = certs.map(cert => `
        <div class="certification-card">
            <div class="certification-name">${cert.name}</div>
            <div class="certification-date">
                تاريخ الحصول: ${new Date(cert.obtained).toLocaleDateString('ar-SA')}
                ${cert.expires ? `<br>تنتهي في: ${new Date(cert.expires).toLocaleDateString('ar-SA')}` : ''}
            </div>
        </div>
    `).join('');
}

function loadAttendance(employee) {
    const thisMonth = employee.attendance.thisMonth;
    
    document.getElementById('punctuality-score').textContent = `${thisMonth.punctualityScore}%`;
    document.getElementById('punctuality-bar').style.width = `${thisMonth.punctualityScore}%`;
    document.getElementById('late-days').textContent = thisMonth.lateDays;
    document.getElementById('absent-days').textContent = thisMonth.absentDays;
    
    // Recent incidents
    const incidentsDiv = document.getElementById('attendance-incidents');
    const incidents = employee.attendance.recentIncidents;
    
    if (incidents.length === 0) {
        incidentsDiv.innerHTML = '<p style="color: var(--success); margin-top: 15px;">لا توجد حوادث حضور - أحسنت!</p>';
    } else {
        incidentsDiv.innerHTML = '<h3 style="margin-top: 20px;">الحوادث الأخيرة</h3>' +
            incidents.map(incident => `
                <div class="incident-card">
                    ${new Date(incident.date).toLocaleDateString('ar-SA')} - 
                    ${incident.type === 'Late Arrival' ? 'تأخير' : 'غياب'} 
                    (${incident.minutes} دقيقة)
                    ${incident.reason ? ` - السبب: ${incident.reason}` : ''}
                </div>
            `).join('');
    }
}

function loadGamification(employee) {
    const gam = employee.gamification;
    
    // Level and points
    document.getElementById('current-level').textContent = gam.currentLevel;
    document.getElementById('total-points').textContent = gam.totalPoints;
    
    // Streaks
    document.getElementById('ontime-streak').textContent = gam.streaks.onTimeDays;
    document.getElementById('tasks-streak').textContent = gam.streaks.taskCompletionDays;
    document.getElementById('training-streak').textContent = gam.streaks.trainingHours;
    
    // Next milestones
    const milestonesDiv = document.getElementById('next-milestones');
    milestonesDiv.innerHTML = gam.milestones.next.map(milestone => `
        <div class="milestone-card">
            <div class="milestone-title">${milestone.title}</div>
            <div style="margin-top: 10px;">
                التقدم: ${milestone.progress} / ${milestone.target}
            </div>
            <div class="milestone-progress-bar">
                <div class="milestone-progress-fill" 
                     style="width: ${(milestone.progress / milestone.target) * 100}%"></div>
            </div>
        </div>
    `).join('');
    
    // Badges
    const badgesDiv = document.getElementById('badges-list');
    badgesDiv.innerHTML = gam.badges.map(badge => `
        <div class="badge-item">${badge}</div>
    `).join('');
}

// ===== CHAT FUNCTIONS =====
async function sendMessage() {
    const input = document.getElementById('chat-input');
    const messagesContainer = document.getElementById('chat-messages');
    const query = input.value.trim();
    
    if (!query) return;
    
    const employeeId = sessionStorage.getItem('employeeId');
    if (!employeeId) {
        alert('يرجى تسجيل الدخول أولاً');
        window.location.href = '/';
        return;
    }
    
    // Display user message
    const userMsgDiv = document.createElement('div');
    userMsgDiv.className = 'user-message';
    userMsgDiv.innerHTML = `
        <div class="message-avatar">أنت</div>
        <div class="message-content">${query}</div>
    `;
    messagesContainer.appendChild(userMsgDiv);
    
    // Clear input and reset height
    input.value = '';
    input.style.height = 'auto';
    
    // Scroll to bottom
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
    
    // Show loading
    const loadingDiv = document.createElement('div');
    loadingDiv.className = 'bot-message';
    loadingDiv.id = 'loading-message';
    loadingDiv.innerHTML = `
        <div class="message-avatar">مساعد</div>
        <div class="message-content">جاري التفكير...</div>
    `;
    messagesContainer.appendChild(loadingDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
    
    try {
        const response = await fetch(`${API_URL}/chat`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                query: query,
                employee_id: employeeId
            })
        });
        
        const data = await response.json();
        
        // Remove loading
        document.getElementById('loading-message').remove();
        
        // Display bot response
        const botMsgDiv = document.createElement('div');
        botMsgDiv.className = 'bot-message';
        botMsgDiv.innerHTML = `
            <div class="message-avatar">مساعد</div>
            <div class="message-content">${data.answer}</div>
        `;
        messagesContainer.appendChild(botMsgDiv);
        
        // Scroll to bottom
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
        
    } catch (error) {
        console.error('Error sending message:', error);
        
        // Remove loading
        const loading = document.getElementById('loading-message');
        if (loading) loading.remove();
        
        // Show error
        const errorDiv = document.createElement('div');
        errorDiv.className = 'bot-message';
        errorDiv.innerHTML = `
            <div class="message-avatar">مساعد</div>
            <div class="message-content" style="color: var(--danger);">
                عذراً، حدث خطأ. تأكد من تشغيل الخادم وإعداد AWS Bedrock بشكل صحيح.
            </div>
        `;
        messagesContainer.appendChild(errorDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }
}

// ===== UTILITY FUNCTIONS =====
function handleLogout() {
    sessionStorage.removeItem('employeeId');
    window.location.href = '/';
}