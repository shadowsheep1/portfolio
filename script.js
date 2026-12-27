document.addEventListener('DOMContentLoaded', () => {
    // --- Configuration ---
    const GITHUB_USER = 'shadowsheep1';
    const STACKOVERFLOW_USER_ID = '4677951';
    const GITHUB_API_URL = `https://api.github.com/users/${GITHUB_USER}`;
    // New Search API URLs (no auth needed for public data counts)
    const GITHUB_SEARCH_PRS_URL = `https://api.github.com/search/issues?q=author:${GITHUB_USER}+type:pr&per_page=1`; // Only need total_count
    const GITHUB_SEARCH_ISSUES_URL = `https://api.github.com/search/issues?q=author:${GITHUB_USER}+type:issue&per_page=1`; // Only need total_count
    // Stack Overflow URL remains the same
    const STACKOVERFLOW_API_URL = `https://api.stackexchange.com/2.3/users/${STACKOVERFLOW_USER_ID}?site=stackoverflow`;

    // --- DOM Elements ---
    // Header elements
    const avatarElement = document.getElementById('avatar');
    const bioElement = document.getElementById('bio');
    const locationElement = document.getElementById('location');
    const githubLinkElement = document.getElementById('github-link');
    const stackoverflowLinkElement = document.getElementById('stackoverflow-link');
    // Footer element
    const yearElement = document.getElementById('year');
    // Theme toggle
    const themeToggleButton = document.getElementById('theme-toggle');
    const docElement = document.documentElement;

    // GitHub Stats Elements
    const ghStatsDetailsElement = document.getElementById('gh-stats-details');
    const ghPRElement = document.getElementById('gh-prs'); // New
    const ghIssuesElement = document.getElementById('gh-issues'); // New
    // Optional Gist element if you uncomment it in HTML
    // const ghGistsElement = document.getElementById('gh-gists');

    // Stack Overflow Elements
    const soDetailsElement = document.getElementById('so-details');

    // Set current year in footer
    yearElement.textContent = new Date().getFullYear();

    // --- Theme Handling (Same as before) ---
    function applyTheme(theme) {
        if (theme === 'dark') {
            docElement.classList.add('dark-mode');
        } else {
            docElement.classList.remove('dark-mode');
        }
        localStorage.setItem('theme', theme);
    }
    themeToggleButton.addEventListener('click', () => {
        const currentTheme = docElement.classList.contains('dark-mode') ? 'dark' : 'light';
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        applyTheme(newTheme);
    });
    // Initial theme applied by inline script

    // --- Helper Function for API Fetching (Same as before) ---
    async function fetchData(url) {
        // Add Accept header for Search API - good practice
        const headers = { 'Accept': 'application/vnd.github.v3+json' };
        const response = await fetch(url, { headers: headers, cache: "no-cache" });
        if (!response.ok) {
             // Log Rate Limit info if available
            console.error(`Rate Limit Remaining: ${response.headers.get('X-RateLimit-Remaining')}`);
            console.error(`Rate Limit Reset: ${new Date(response.headers.get('X-RateLimit-Reset') * 1000)}`);
            throw new Error(`HTTP error! Status: ${response.status} fetching ${url}`);
        }
        return await response.json();
    }

    // --- Data Processing Functions ---

    // Process GitHub Profile Data (Header Only now)
    const processGithubProfileHeader = (data) => {
        if (data.avatar_url) {
            avatarElement.src = data.avatar_url;
            avatarElement.classList.remove('loading');
        } else {
             avatarElement.style.display = 'none'; // Hide if no avatar
             avatarElement.classList.remove('loading');
        }
        bioElement.textContent = data.bio || 'Bio not available on GitHub.';
        bioElement.classList.remove('loading');

        locationElement.textContent = data.location || '';
        if (!data.location) {
            locationElement.style.display = 'none';
        } else {
             locationElement.style.display = 'block';
        }
        locationElement.classList.remove('loading');

        githubLinkElement.href = data.html_url;

        // Optional: Update Gist count if you added it to HTML
        // if (ghGistsElement && data.public_gists !== undefined) {
        //     ghGistsElement.textContent = data.public_gists;
        //     ghGistsElement.classList.remove('loading');
        // }
    };

    // Process GitHub PR Count
    const processGithubPRs = (data) => {
        ghPRElement.textContent = data.total_count !== undefined ? data.total_count.toLocaleString() : '-';
        ghPRElement.classList.remove('loading');
    };

    // Process GitHub Issues Count
    const processGithubIssues = (data) => {
        ghIssuesElement.textContent = data.total_count !== undefined ? data.total_count.toLocaleString() : '-';
        ghIssuesElement.classList.remove('loading');
    };

    // Process Stack Overflow Data (Same as before)
    const processStackOverflowProfile = (data) => {
        soDetailsElement.classList.remove('loading');
        soDetailsElement.innerHTML = ''; // Clear loading message

        if (!data || !data.items || data.items.length === 0) {
            soDetailsElement.innerHTML = '<p class="error">Could not load Stack Overflow data.</p>';
            stackoverflowLinkElement.href = `https://stackoverflow.com/users/${STACKOVERFLOW_USER_ID}`; // Fallback link
            return;
        }

        const user = data.items[0];
        stackoverflowLinkElement.href = user.link; // Update main SO link

        soDetailsElement.innerHTML = `
            <div class="stat-item">
                <span class="stat-value">${user.reputation.toLocaleString()}</span>
                <span class="stat-label">Reputation</span>
            </div>
            <div class="stat-item">
                <span class="stat-value">
                    <span title="Gold Badges">🥇 ${user.badge_counts.gold}</span>
                    <span title="Silver Badges">🥈 ${user.badge_counts.silver}</span>
                    <span title="Bronze Badges">🥉 ${user.badge_counts.bronze}</span>
                </span>
                <span class="stat-label">Badges</span>
            </div>
            <p class="so-link">
                View full profile: <a href="${user.link}" target="_blank" rel="noopener noreferrer">${user.display_name}</a>
            </p>
        `;
    };

    // --- Error Handling Function (Refined) ---
    const displayError = (targetElementOrSelector, message) => {
        let element = typeof targetElementOrSelector === 'string'
            ? document.querySelector(targetElementOrSelector)
            : targetElementOrSelector;

        if (!element) return; // Target not found

        element.classList.remove('loading');

        // Special handling for stats containers to clear loading items
        if (element.id === 'gh-stats-details' || element.id === 'so-details') {
            // Clear only loading spans within stat items if container exists
             element.querySelectorAll('.stat-value.loading').forEach(span => {
                 span.textContent = 'Error';
                 span.classList.remove('loading');
                 span.classList.add('error-value'); // Optional: Style error values differently
             });
             // Add a general error message if needed, maybe above the items
             // let errorMsg = element.querySelector('.error');
             // if (!errorMsg) {
             //     errorMsg = document.createElement('p');
             //     errorMsg.className = 'error';
             //     element.prepend(errorMsg); // Add message at the start
             // }
             // errorMsg.textContent = message;

        } else if (element === bioElement.parentElement) { // Header details container
            avatarElement.classList.remove('loading'); avatarElement.style.display = 'none';
            bioElement.textContent = message; bioElement.classList.add('error'); bioElement.classList.remove('loading');
            locationElement.textContent = ''; locationElement.classList.remove('loading');

        } else { // General case
             element.innerHTML = `<p class="error">${message}</p>`;
        }

        // Ensure parent container loading state is also removed if the whole section fails
        if(element.id === 'gh-stats-details' || element.id === 'so-details') {
             element.classList.remove('loading');
        }
    };
    // Optional: Add CSS for .error-value if you want specific styling
    // .stat-value.error-value { color: var(--error-text); font-size: 1.2rem; font-style: normal; }


    // --- Initial Data Fetching ---
    // Fetch Header Info, PR Count, Issue Count, SO Info concurrently
    Promise.allSettled([
        fetchData(GITHUB_API_URL),            // For header info (avatar, bio, location, gists?)
        fetchData(GITHUB_SEARCH_PRS_URL),     // For PR count
        fetchData(GITHUB_SEARCH_ISSUES_URL),  // For Issue count
        fetchData(STACKOVERFLOW_API_URL)      // For Stack Overflow stats
    ]).then(results => {

        // Track if any GitHub fetch failed to update the stats container state
        let githubStatsFetchFailed = false;

        // 1. GitHub Profile Header
        const githubProfileResult = results[0];
        if (githubProfileResult.status === 'fulfilled') {
            processGithubProfileHeader(githubProfileResult.value);
        } else {
            console.error('GitHub Profile fetch failed:', githubProfileResult.reason);
            displayError(bioElement.parentElement, 'Could not load GitHub profile header.');
            // If header fails, likely stats will fail too, mark it
             githubStatsFetchFailed = true;
        }

        // 2. GitHub PRs
        const githubPRsResult = results[1];
        if (githubPRsResult.status === 'fulfilled') {
            processGithubPRs(githubPRsResult.value);
        } else {
            console.error('GitHub PRs fetch failed:', githubPRsResult.reason);
            ghPRElement.textContent = 'Error'; // Indicate error on the specific stat
            ghPRElement.classList.remove('loading');
            githubStatsFetchFailed = true;
        }

        // 3. GitHub Issues
        const githubIssuesResult = results[2];
        if (githubIssuesResult.status === 'fulfilled') {
            processGithubIssues(githubIssuesResult.value);
        } else {
            console.error('GitHub Issues fetch failed:', githubIssuesResult.reason);
            ghIssuesElement.textContent = 'Error'; // Indicate error on the specific stat
            ghIssuesElement.classList.remove('loading');
            githubStatsFetchFailed = true;
        }

        // After processing individual GitHub stats, remove loading class from container IF no errors occurred
        if (!githubStatsFetchFailed) {
             ghStatsDetailsElement.classList.remove('loading');
        } else {
             // Optionally display a general error in the stats container if any part failed
             // displayError('#gh-stats-details', 'Could not load all GitHub stats.');
             ghStatsDetailsElement.classList.remove('loading'); // Still remove container loading even on partial error
        }


        // 4. Stack Overflow Profile
        const stackOverflowResult = results[3];
        if (stackOverflowResult.status === 'fulfilled') {
            processStackOverflowProfile(stackOverflowResult.value);
        } else {
            console.error('Stack Overflow fetch failed:', stackOverflowResult.reason);
            displayError(soDetailsElement, 'Could not load Stack Overflow data.');
        }
    });

}); // End DOMContentLoaded