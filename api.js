/* global lucide, uiEngine, router */

const apiEngine = {

    fetchWeather: async function() {
        const miniWidget = document.getElementById('mini-weather-widget');
        if (!miniWidget) return;

        // Koordinat Default: Lingkungan Kampus Ma'soem University (Cileunyi)
        let lat = -6.9325;
        let lon = 107.7585;
        let locationLabel = "Cileunyi";

        // Fungsi internal untuk menembak API cuaca berdasarkan koordinat yang ditentukan
        const getWeatherFromAPI = async (latitude, longitude, label) => {
            const response = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true`);
            if (!response.ok) throw new Error('Network error');
            const data = await response.json();
            const temp = Math.round(data.current_weather.temperature);
            
            miniWidget.innerHTML = `
                <i data-lucide="cloud-sun" class="w-4 h-4 text-brand-500"></i>
                <span class="cursor-pointer" title="Klik untuk refresh cuaca">
                    ${label}: ${temp}°C
                </span>
            `;
            lucide.createIcons();
        };

        // Menggunakan Geolocation API perangkat untuk mendeteksi lokasi terkini pengguna
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                async (position) => {
                    // Jika izin lokasi diberikan, pakai lokasi asli user saat ini
                    lat = position.coords.latitude;
                    lon = position.coords.longitude;
                    locationLabel = "Lokasi Anda";
                    
                    try {
                        await getWeatherFromAPI(lat, lon, locationLabel);
                    } catch (e) {
                        this.handleWeatherError();
                    }
                },
                async (error) => {
                    // Jika izin ditolak/gagal, otomatis pakai koordinat Kampus Ma'soem University
                    console.log("Menggunakan cuaca default lingkungan kampus Ma'soem University.");
                    try {
                        await getWeatherFromAPI(lat, lon, locationLabel);
                    } catch (e) {
                        this.handleWeatherError();
                    }
                },
                { timeout: 5000 }
            );
        } else {
            // Browser tidak mendukung Geolocation, langsung panggil cuaca kampus
            try {
                await getWeatherFromAPI(lat, lon, locationLabel);
            } catch (e) {
                this.handleWeatherError();
            }
        }
    },

    // Fungsi pembantu jika terjadi error total (misal offline)
    handleWeatherError: function() {
        const miniWidget = document.getElementById('mini-weather-widget');
        if (miniWidget) {
            miniWidget.innerHTML = `<span><i data-lucide="cloud-off" class="w-4 h-4 inline text-rose-500"></i> Offline</span>`;
            lucide.createIcons();
        }
    }, 

    fetchQuote: async function() {
        const quoteContainer = document.getElementById('api-quote-container');
        try {
            // Beri jeda buatan 600ms agar mata pengguna sempat melihat cantiknya efek Skeleton Loading
            await new Promise(resolve => setTimeout(resolve, 600));

            const response = await fetch('https://dummyjson.com/quotes/random');
            if (!response.ok) throw new Error('Failed to fetch quote');
            const data = await response.json();
            
            if (quoteContainer) {
                quoteContainer.innerHTML = `
                    <div class="bg-brand-50 dark:bg-orange-950/20 border border-brand-100 dark:border-orange-900/30 p-4 rounded-xl shadow-sm space-y-1 transition-colors">
                        <p class="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400 flex items-center gap-1">
                            <i data-lucide="quote" class="w-3.5 h-3.5"></i> Motivation Quote
                        </p>
                        <p class="text-sm italic text-slate-700 dark:text-slate-300 font-medium">"${data.quote}"</p>
                        <p class="text-[11px] text-slate-400 dark:text-slate-500 text-right">— ${data.author}</p>
                    </div>
                `;
                lucide.createIcons();
            }
        } catch (error) {
            if (quoteContainer) {
                quoteContainer.innerHTML = `
                    <div class="bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-4 rounded-xl text-xs text-slate-400 dark:text-slate-500 italic">
                        "Tetap fokus, kelola energimu, dan selesaikan misi akademikmu hari ini!"
                    </div>
                `;
            }
        }
    },

    fetchGitHubRepos: async function(username) {
        const repoContainer = document.getElementById('github-repos-list');
        if (!repoContainer) return;

        try {
            // Tembak GitHub API untuk mengambil repositori yang diurutkan berdasarkan update terbaru
            const response = await fetch(`https://api.github.com/users/${username}/repos?sort=updated&per_page=3`);
            if (!response.ok) throw new Error('GitHub user tidak ditemukan');
            
            const repos = await response.json();
            let htmlContent = '';

            if (repos.length === 0) {
                repoContainer.innerHTML = `<p class="text-xs text-slate-400 italic">Tidak ada repositori publik.</p>`;
                return;
            }

            repos.forEach(repo => {
                // Sembunyikan deskripsi null agar layout tetap minimalis
                const description = repo.description ? repo.description : 'No description available.';
                const language = repo.language ? repo.language : 'Web';
                
                htmlContent += `
                    <a href="${repo.html_url}" target="_blank" class="block p-3 bg-slate-50 dark:bg-slate-900 hover:bg-brand-50 dark:hover:bg-orange-950/10 border border-slate-100 dark:border-slate-800/50 rounded-xl group transition-all">
                        <div class="flex items-center justify-between">
                            <span class="text-xs font-bold text-slate-800 dark:text-slate-200 group-hover:text-brand-600 dark:group-hover:text-brand-400 flex items-center gap-1.5 truncate">
                                <i data-lucide="folder-git-2" class="w-3.5 h-3.5 text-slate-400"></i> ${repo.name}
                            </span>
                            <div class="flex items-center gap-2 text-[10px] text-slate-400">
                                <span class="flex items-center gap-0.5"><i data-lucide="star" class="w-2.5 h-2.5 text-amber-400 fill-amber-400"></i> ${repo.stargazers_count}</span>
                                <i data-lucide="external-link" class="w-3 h-3 text-slate-300"></i>
                            </div>
                        </div>
                        <p class="text-[11px] text-slate-400 dark:text-slate-500 mt-1 line-clamp-1">${description}</p>
                        <div class="flex items-center gap-2 mt-2">
                            <span class="inline-block w-2 h-2 rounded-full bg-brand-500"></span>
                            <span class="text-[10px] font-medium text-slate-500 dark:text-slate-400">${language}</span>
                        </div>
                    </a>
                `;
            });

            repoContainer.innerHTML = htmlContent;
            lucide.createIcons(); // Memicu ulang render ikon di dalam list repo baru

        } catch (error) {
            repoContainer.innerHTML = `
                <div class="text-center p-2 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                    <p class="text-[11px] text-slate-400 italic">Gagal memuat repositori dari GitHub API.</p>
                </div>
            `;
        }
    }
};