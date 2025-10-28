document.addEventListener('DOMContentLoaded', () => {
    // Redirect if already logged in
    if (localStorage.getItem('isLoggedIn') === 'true') {
        window.location.href = 'index.html';
        return;
    }

    // Form and Toggle Selectors
    const loginForm = document.getElementById('login-form');
    const signupForm = document.getElementById('signup-form');
    const showSignup = document.getElementById('show-signup');
    const showLogin = document.getElementById('show-login');

    // Error Message Selectors
    const loginError = document.getElementById('login-error');
    const signupError = document.getElementById('signup-error');

    // --- Toggle Forms ---
    showSignup.addEventListener('click', (e) => {
        e.preventDefault();
        loginForm.classList.add('hidden');
        signupForm.classList.remove('hidden');
    });

    showLogin.addEventListener('click', (e) => {
        e.preventDefault();
        signupForm.classList.add('hidden');
        loginForm.classList.remove('hidden');
    });

    // --- Validation Helper ---
    function isValidGmail(email) {
        return email.toLowerCase().endsWith('@gmail.com');
    }

    // --- Form Handlers ---
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        loginError.classList.add('hidden');
        const email = document.getElementById('login-email').value;

        if (!isValidGmail(email)) {
            loginError.textContent = 'Please enter a valid @gmail.com address.';
            loginError.classList.remove('hidden');
            return;
        }

        // --- Demo Login Success ---
        // In a real app, you'd validate credentials.
        localStorage.setItem('isLoggedIn', 'true');
        localStorage.setItem('userEmail', email); // Save the email
        window.location.href = 'index.html';
    });

    signupForm.addEventListener('submit', (e) => {
        e.preventDefault();
        signupError.classList.add('hidden');
        const email = document.getElementById('signup-email').value;

        if (!isValidGmail(email)) {
            signupError.textContent = 'Sign up requires a valid @gmail.com address.';
            signupError.classList.remove('hidden');
            return;
        }
        
        // --- Demo Signup Success ---
        // In a real app, you'd create the user.
        localStorage.setItem('isLoggedIn', 'true');
        localStorage.setItem('userEmail', email); // Save the email
        window.location.href = 'index.html';
    });
});