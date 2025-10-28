document.addEventListener('DOMContentLoaded', () => {

    // --- Login Check ---
    if (localStorage.getItem('isLoggedIn') !== 'true') {
        window.location.href = 'login.html';
        return; 
    }
    
    // --- STATE ---
    let allCourses = [];
    let userProgress = {};
    let enrolledCourseIds = [];
    let userEmail = '';
    let currentFilters = {
        search: '',
        category: 'all',
        difficulty: 'all'
    };
    let discoverSearchTerm = ''; 
    let currentCourseId = null; 
    
    const PROGRESS_KEY = 'eLearningProgress';
    const ENROLLED_KEY = 'eLearningEnrolled'; 

    // --- DOM SELECTORS ---
    const courseGrid = document.getElementById('course-grid');
    const dashboardView = document.getElementById('dashboard-view');
    const courseDetailsView = document.getElementById('course-details-view');
    const backToDashboardButton = document.getElementById('back-to-dashboard');
    const searchBar = document.getElementById('search-bar');
    const filterCategory = document.getElementById('filter-category');
    const filterDifficulty = document.getElementById('filter-difficulty');
    const discoverAllBtn = document.getElementById('discover-all-btn'); // <-- ADDED THIS
    const navLinks = document.querySelectorAll('.nav-link');
    const mainViews = document.querySelectorAll('.main-view');
    const discoverView = document.getElementById('discover-view');
    const discoverGrid = document.getElementById('discover-grid');
    const profileView = document.getElementById('profile-view');
    const logoutButton = document.getElementById('logout-button');
    const discoverSearchBar = document.getElementById('discover-search-bar');
    const analyticsCompleted = document.getElementById('analytics-completed');
    const analyticsInProgress = document.getElementById('analytics-in-progress');
    const analyticsTotalHours = document.getElementById('analytics-total-hours');
    const profileStatsCompleted = document.getElementById('profile-stats-completed');
    const profileStatsInProgress = document.getElementById('profile-stats-inprogress');
    const profileStatsHours = document.getElementById('profile-stats-hours');
    const profileName = document.getElementById('profile-name');
    const profileEmail = document.getElementById('profile-email');
    const detailsTitle = document.getElementById('details-title');
    const detailsDesc = document.getElementById('details-description');
    const detailsInstructor = document.getElementById('details-instructor');
    const detailsCategory = document.getElementById('details-category');
    const detailsDifficulty = document.getElementById('details-difficulty');
    const detailsProgressBar = document.getElementById('details-progress-bar');
    const detailsProgressText = document.getElementById('details-progress-text');
    const lessonListContainer = document.getElementById('lesson-list-container');

    // Certificate Selectors
    const getCertificateBtn = document.getElementById('get-certificate-btn');
    const certificateModal = document.getElementById('certificate-modal');
    const modalCloseBtn = document.getElementById('modal-close-btn');
    const certUserName = document.getElementById('cert-user-name');
    const certCourseName = document.getElementById('cert-course-name');
    const certDate = document.getElementById('cert-date');
    const certificateDownloadBtn = document.getElementById('certificate-download-btn'); // NEW

    // Video Modal Selectors
    const videoModal = document.getElementById('video-modal');
    const videoModalCloseBtn = document.getElementById('video-modal-close-btn');
    const videoPlayerContainer = document.getElementById('video-player-container');

    // NEW: Profile Certificate List Selectors
    const profileCertificateList = document.getElementById('profile-certificate-list');
    const noCertificatesMsg = document.getElementById('no-certificates-msg');


    // --- INITIALIZATION ---
    function initializeApp() {
        loadUserData(); 
        loadProgress();
        loadEnrolledCourses();
        fetchCourses();
        setupEventListeners();
    }

    function loadUserData() {
        userEmail = localStorage.getItem('userEmail') || 'user@gmail.com';
        renderProfileInfo(); 
    }

    function loadProgress() {
        const savedProgress = localStorage.getItem(PROGRESS_KEY);
        if (savedProgress) {
            userProgress = JSON.parse(savedProgress);
        }
    }

    function saveProgress() {
        localStorage.setItem(PROGRESS_KEY, JSON.stringify(userProgress));
    }

    function loadEnrolledCourses() {
        const savedEnrolled = localStorage.getItem(ENROLLED_KEY);
        if (savedEnrolled) {
            enrolledCourseIds = JSON.parse(savedEnrolled);
        }
    }

    function saveEnrolledCourses() {
        localStorage.setItem(ENROLLED_KEY, JSON.stringify(enrolledCourseIds));
    }

    async function fetchCourses() {
        try {
            const response = await fetch('courses.json');
            if (!response.ok) throw new Error('Network response was not ok');
            allCourses = await response.json();
            
            initializeProgressState();
            renderDashboard();
            renderAnalytics();

        } catch (error) {
            console.error('Error fetching courses:', error);
            courseGrid.innerHTML = '<p class="error">Could not load courses. Please try again later.</p>';
        }
    }

    function initializeProgressState() {
        allCourses.forEach(course => {
            if (!userProgress[course.id]) {
                userProgress[course.id] = {};
            }
            course.modules.forEach(module => {
                module.lessons.forEach(lesson => {
                    if (userProgress[course.id][lesson.lessonId] === undefined) {
                        userProgress[course.id][lesson.lessonId] = false;
                    }
                });
            });
        });
        saveProgress();
    }

    // --- RENDER FUNCTIONS ---
    
    function renderDashboard() {
        courseGrid.innerHTML = '';
        const enrolledCourses = allCourses.filter(c => enrolledCourseIds.includes(c.id));
        const filteredCourses = getFilteredCourses(enrolledCourses); 

        if (filteredCourses.length === 0) {
            courseGrid.innerHTML = '<p>No enrolled courses match your criteria. Visit "Discover" to add more!</p>';
            return;
        }

        filteredCourses.forEach(course => {
            const { completed, total, percent } = calculateCourseProgress(course.id);
            const isCompleted = percent === 100;

            const courseCard = document.createElement('article');
            courseCard.className = 'course-card';
            courseCard.dataset.courseId = course.id;

            courseCard.innerHTML = `
                <img src="${course.thumbnail}" alt="${course.title}" class="course-card-thumbnail">
                <div class="course-card-content">
                    <h3 class="course-card-title">${course.title}</h3>
                    <p class="course-card-desc">${course.description}</p>
                    <div class="progress-bar-container">
                        <div class="progress-bar" style="width: ${percent}%;"></div>
                    </div>
                    <div class="course-card-footer">
                        <span class="badge badge-${course.difficulty.toLowerCase()}">${course.difficulty}</span>
                        ${isCompleted 
                            ? '<span class="badge badge-completed"><i class="fas fa-check"></i> Completed</span>' 
                            : `<span>${completed} / ${total} Lessons</span>`
                        }
                    </div>
                </div>
            `;
            courseGrid.appendChild(courseCard);
        });
    }

    function renderDiscoverGrid() {
        discoverGrid.innerHTML = '';
        
        const searchTerm = discoverSearchTerm.toLowerCase();
        const filteredCourses = allCourses.filter(course => 
            course.title.toLowerCase().includes(searchTerm) ||
            course.description.toLowerCase().includes(searchTerm)
        );
        
        if (filteredCourses.length === 0) {
            discoverGrid.innerHTML = '<p>No courses match your search.</p>';
            return;
        }

        filteredCourses.forEach(course => {
            const isEnrolled = enrolledCourseIds.includes(course.id);

            const courseCard = document.createElement('article');
            courseCard.className = 'course-card';
            courseCard.dataset.courseId = course.id;

            courseCard.innerHTML = `
                <img src="${course.thumbnail}" alt="${course.title}" class="course-card-thumbnail">
                <div class="course-card-content">
                    <h3 class="course-card-title">${course.title}</h3>
                    <p class="course-card-desc">${course.description}</p>
                    <div class="course-card-footer">
                        <span class="badge badge-${course.difficulty.toLowerCase()}">${course.difficulty}</span>
                        <span>By ${course.instructor}</span>
                    </div>
                    <div class="discover-card-actions">
                        <button class="enroll-btn" data-course-id="${course.id}" ${isEnrolled ? 'disabled' : ''}>
                            ${isEnrolled ? 'Enrolled' : 'Enroll Now'}
                        </button>
                    </div>
                </div>
            `;
            discoverGrid.appendChild(courseCard);
        });
    }

    function renderAnalytics() {
        let completedCount = 0;
        let inProgressCount = 0;
        let totalMinutes = 0;

        const enrolledCourses = allCourses.filter(c => enrolledCourseIds.includes(c.id));

        enrolledCourses.forEach(course => {
            const { completed, total, percent } = calculateCourseProgress(course.id);
            if (percent === 100) completedCount++;
            else if (percent > 0) inProgressCount++;
            const progress = userProgress[course.id];
            course.modules.forEach(module => {
                module.lessons.forEach(lesson => {
                    if (progress[lesson.lessonId]) {
                        totalMinutes += lesson.duration;
                    }
                });
            });
        });

        const formattedTime = formatDuration(totalMinutes);
        analyticsCompleted.textContent = completedCount;
        analyticsInProgress.textContent = inProgressCount;
        analyticsTotalHours.textContent = formattedTime;
        profileStatsCompleted.textContent = completedCount;
        profileStatsInProgress.textContent = inProgressCount;
        profileStatsHours.textContent = formattedTime;
    }
    
    function renderProfileInfo() {
        if (profileName && profileEmail) {
            const namePart = userEmail.split('@')[0];
            const displayName = namePart.charAt(0).toUpperCase() + namePart.slice(1);
            profileName.textContent = displayName;
            profileEmail.textContent = userEmail;
        }
    }

    // NEW: Function to render the certificate list in the profile
    function renderProfileCertificates() {
        profileCertificateList.innerHTML = '';
        const completedCourses = [];

        enrolledCourseIds.forEach(courseId => {
            const { percent } = calculateCourseProgress(courseId);
            if (percent === 100) {
                const course = allCourses.find(c => c.id === courseId);
                if (course) {
                    completedCourses.push(course);
                }
            }
        });

        if (completedCourses.length === 0) {
            noCertificatesMsg.classList.remove('hidden');
        } else {
            noCertificatesMsg.classList.add('hidden');
            completedCourses.forEach(course => {
                const li = document.createElement('li');
                li.className = 'certificate-item';
                li.innerHTML = `
                    <i class="fas fa-award cert-item-icon"></i>
                    <span class="cert-item-title">${course.title}</span>
                    <button class="view-cert-btn" data-course-id="${course.id}">View</button>
                `;
                profileCertificateList.appendChild(li);
            });
        }
    }

    // MODIFIED: Now renders profile info AND certificates
    function renderProfile() {
        renderProfileInfo();
        renderProfileCertificates();
    }

    function renderCourseDetails(courseId) {
        currentCourseId = courseId; 
        const course = allCourses.find(c => c.id === courseId);
        if (!course) return;

        detailsTitle.textContent = course.title;
        detailsDesc.textContent = course.description;
        detailsInstructor.textContent = `By ${course.instructor}`;
        detailsCategory.textContent = course.category;
        detailsCategory.className = `badge badge-${course.category.toLowerCase()}`;
        detailsDifficulty.textContent = course.difficulty;
        detailsDifficulty.className = `badge badge-${course.difficulty.toLowerCase()}`;
        
        updateDetailsProgress(courseId);

        lessonListContainer.innerHTML = '';
        course.modules.forEach(module => {
            const moduleElement = document.createElement('div');
            moduleElement.className = 'module';
            
            let moduleLessonsHtml = '';
            module.lessons.forEach(lesson => {
                const isCompleted = userProgress[course.id][lesson.lessonId];
                const isVideo = lesson.type === 'video';
                
                moduleLessonsHtml += `
                    <div class="lesson-item ${isCompleted ? 'completed' : ''} ${isVideo ? 'video-lesson' : ''}" 
                         ${isVideo ? `data-video-id="${lesson.videoId}"` : ''}>
                        <div class="lesson-item-left">
                            <input type="checkbox" 
                                   data-course-id="${course.id}" 
                                   data-lesson-id="${lesson.lessonId}" 
                                   ${isCompleted ? 'checked' : ''}>
                            <i class="${getLessonIcon(lesson.type)}"></i>
                            <label>${lesson.title}</label>
                        </div>
                        <span class="lesson-duration">${lesson.duration} min</span>
                    </div>
                `;
            });

            moduleElement.innerHTML = `
                <div class="module-header">
                    <h4>${module.title}</h4>
                    <span class="module-progress"></span>
                    <i class="fas fa-chevron-down module-toggle-icon"></i>
                </div>
                <div class="lesson-list">
                    ${moduleLessonsHtml}
                </div>
            `;
            lessonListContainer.appendChild(moduleElement);
        });
    }

    // --- LOGIC & HELPERS ---

    function getFilteredCourses(coursesToFilter) {
        return coursesToFilter.filter(course => {
            const matchesSearch = course.title.toLowerCase().includes(currentFilters.search) || 
                                  course.description.toLowerCase().includes(currentFilters.search);
            const matchesCategory = currentFilters.category === 'all' || course.category === currentFilters.category;
            const matchesDifficulty = currentFilters.difficulty === 'all' || course.difficulty === currentFilters.difficulty;
            return matchesSearch && matchesCategory && matchesDifficulty;
        });
    }

    function calculateCourseProgress(courseId) {
        const progress = userProgress[courseId];
        if (!progress) return { completed: 0, total: 0, percent: 0 };
        const total = Object.keys(progress).length;
        const completed = Object.values(progress).filter(Boolean).length;
        const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
        return { completed, total, percent };
    }
    
    function updateDetailsProgress(courseId) {
        const { completed, total, percent } = calculateCourseProgress(courseId);
        detailsProgressBar.style.width = `${percent}%`;
        detailsProgressText.textContent = `${percent}% Complete (${completed} / ${total})`;
        
        if (percent === 100) {
            getCertificateBtn.classList.remove('hidden');
        } else {
            getCertificateBtn.classList.add('hidden');
        }
    }
    
    function updateDashboardCardProgress(courseId) {
        const card = courseGrid.querySelector(`.course-card[data-course-id="${courseId}"]`);
        if (!card) return;
        const { completed, total, percent } = calculateCourseProgress(courseId);
        const isCompleted = percent === 100;
        const progressBar = card.querySelector('.progress-bar');
        const footer = card.querySelector('.course-card-footer');
        if (progressBar) progressBar.style.width = `${percent}%`;
        if (footer) {
            const progressText = footer.querySelector('span:last-child');
            if (isCompleted) {
                progressText.innerHTML = '<span class="badge badge-completed"><i class="fas fa-check"></i> Completed</span>';
            } else {
                progressText.innerHTML = `<span>${completed} / ${total} Lessons</span>`;
            }
        }
    }

    function showCourseDetails(courseId) {
        renderCourseDetails(courseId);
        mainViews.forEach(view => view.classList.add('hidden'));
        courseDetailsView.classList.remove('hidden');
        window.scrollTo(0, 0);
    }

    function showView(viewId) {
        mainViews.forEach(view => view.classList.add('hidden'));
        courseDetailsView.classList.add('hidden');
        
        const targetView = document.getElementById(viewId);
        if (targetView) {
            targetView.classList.remove('hidden');
        }
        
        navLinks.forEach(link => {
            link.classList.toggle('active', link.dataset.viewTarget === viewId);
        });
        
        if (viewId === 'dashboard-view') {
            renderDashboard();
            renderAnalytics(); 
        } else if (viewId === 'discover-view') {
            renderDiscoverGrid();
        } else if (viewId === 'profile-view') {
            renderProfile(); // This now renders info AND certificates
            renderAnalytics(); 
        }
    }
    
    function formatDuration(totalMinutes) {
        const hours = Math.floor(totalMinutes / 60);
        const minutes = totalMinutes % 60;
        return `${hours}h ${minutes}m`;
    }

    function getLessonIcon(type) {
        switch (type) {
            case 'video': return 'fas fa-play-circle';
            case 'reading': return 'fas fa-book-open';
            case 'quiz': return 'fas fa-question-circle';
            case 'project': return 'fas fa-file-code';
            default: return 'fas fa-check-circle';
        }
    }
    
    function showCertificate() {
        // Note: currentCourseId must be set before calling this
        const course = allCourses.find(c => c.id === currentCourseId);
        if (!course) return;

        const namePart = userEmail.split('@')[0];
        const displayName = namePart.charAt(0).toUpperCase() + namePart.slice(1);
        certUserName.textContent = displayName;
        
        certCourseName.textContent = course.title;
        
        const today = new Date();
        certDate.textContent = today.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        
        certificateModal.classList.remove('hidden');
    }
    
    function closeCertificate() {
        certificateModal.classList.add('hidden');
    }
    
    // NEW: Function to handle certificate download
    function handleCertificateDownload() {
        window.print();
    }

    // Video Player Functions
    function showVideoPlayer(videoId) {
        videoPlayerContainer.innerHTML = `
            <iframe 
                src="https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0" 
                frameborder="0" 
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                allowfullscreen>
            </iframe>
        `;
        videoModal.classList.remove('hidden');
    }

    function closeVideoPlayer() {
        videoPlayerContainer.innerHTML = ''; // Stops the video
        videoModal.classList.add('hidden');
    }

    // --- EVENT HANDLERS ---
    
    function handleFilterChange() {
        currentFilters.search = searchBar.value.toLowerCase();
        currentFilters.category = filterCategory.value;
        currentFilters.difficulty = filterDifficulty.value;
        renderDashboard();
    }
    
    function handleDiscoverSearch() {
        discoverSearchTerm = discoverSearchBar.value;
        renderDiscoverGrid();
    }

    function handleLessonToggle(event) {
        const target = event.target;
        
        // Handle module accordion click
        const moduleHeader = target.closest('.module-header');
        if (moduleHeader) {
            const list = moduleHeader.nextElementSibling;
            moduleHeader.classList.toggle('open');
            list.classList.toggle('open');
            return; // Stop further execution
        }

        // Handle lesson checkbox click
        if (target.matches('input[type="checkbox"]')) {
            const { courseId, lessonId } = target.dataset;
            const isChecked = target.checked;
            
            userProgress[courseId][lessonId] = isChecked;
            saveProgress();

            target.closest('.lesson-item').classList.toggle('completed', isChecked);
            updateDetailsProgress(courseId);
            updateDashboardCardProgress(courseId);
            renderAnalytics();
            return; // Stop further execution
        }
        
        // Handle video lesson click
        const videoLesson = target.closest('.lesson-item.video-lesson');
        if (videoLesson) {
            const videoId = videoLesson.dataset.videoId;
            if (videoId) {
                showVideoPlayer(videoId);
            }
        }
    }

    function handleNavClick(e) {
        e.preventDefault();
        const viewId = e.currentTarget.dataset.viewTarget;
        showView(viewId);
    }
    
    function handleEnrollClick(e) {
        const target = e.target;
        if (!target.classList.contains('enroll-btn')) return;
        
        const courseId = target.dataset.courseId;
        if (courseId && !enrolledCourseIds.includes(courseId)) {
            enrolledCourseIds.push(courseId);
            saveEnrolledCourses();
            target.textContent = 'Enrolled';
            target.disabled = true;
            renderAnalytics();
        }
    }
    
    function handleDashboardCardClick(e) {
        const card = e.target.closest('.course-card');
        if (card) {
            showCourseDetails(card.dataset.courseId);
        }
    }
    
    // NEW: Handler for "View" button on profile certificate list
    function handleViewCertificateClick(e) {
        const target = e.target;
        if (target.classList.contains('view-cert-btn')) {
            const courseId = target.dataset.courseId;
            if (courseId) {
                currentCourseId = courseId; // Set the global ID
                showCertificate(); // Re-use the existing function
            }
        }
    }
    
    function logout() {
        localStorage.removeItem('isLoggedIn');
        localStorage.removeItem(PROGRESS_KEY);
        localStorage.removeItem(ENROLLED_KEY);
        localStorage.removeItem('userEmail');
        window.location.href = 'login.html';
    }

    // MODIFIED: Added listeners for new features
    function setupEventListeners() {
        // Search & Filter
        searchBar.addEventListener('input', handleFilterChange);
        filterCategory.addEventListener('change', handleFilterChange);
        filterDifficulty.addEventListener('change', handleFilterChange);
        discoverSearchBar.addEventListener('input', handleDiscoverSearch);

        // --- ADDED THIS EVENT LISTENER ---
        discoverAllBtn.addEventListener('click', (e) => {
            e.preventDefault();
            showView('discover-view');
        });
        // --- END OF ADDITION ---

        // Navigation
        navLinks.forEach(link => link.addEventListener('click', handleNavClick));
        logoutButton.addEventListener('click', logout);
        
        // Course Grids & Details
        courseGrid.addEventListener('click', handleDashboardCardClick);
        discoverGrid.addEventListener('click', handleEnrollClick);
        backToDashboardButton.addEventListener('click', () => showView('dashboard-view'));
        lessonListContainer.addEventListener('click', handleLessonToggle);
        
        // NEW: Profile Certificate List Listener
        profileCertificateList.addEventListener('click', handleViewCertificateClick);
        
        // Certificate Modal
        getCertificateBtn.addEventListener('click', showCertificate);
        modalCloseBtn.addEventListener('click', closeCertificate);
        certificateModal.addEventListener('click', (e) => {
            if (e.target === certificateModal) closeCertificate();
        });
        certificateDownloadBtn.addEventListener('click', handleCertificateDownload); // NEW
        
        // Video Modal
        videoModalCloseBtn.addEventListener('click', closeVideoPlayer);
        videoModal.addEventListener('click', (e) => {
            if (e.target === videoModal) closeVideoPlayer();
        });
    }

    // --- START THE APP ---
    initializeApp();
});