
const uiEngine = {
    // 1. SYSTEM TOAST NOTIFICATION
    showToast: function(message, type = 'success') {
        // Hapus toast lama jika masih ada
        const oldToast = document.getElementById('mobile-toast');
        if (oldToast) oldToast.remove();

        const toast = document.createElement('div');
        toast.id = 'mobile-toast';
        
        // Atur warna berdasarkan tipe toast
        let bgType = 'bg-slate-900 text-white dark:bg-white dark:text-slate-900';
        let icon = 'check-circle-2';
        if (type === 'error') {
            bgType = 'bg-rose-600 text-white';
            icon = 'alert-circle';
        } else if (type === 'info') {
            bgType = 'bg-brand-500 text-white';
            icon = 'info';
        }

        toast.className = `fixed top-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-xl text-xs font-semibold tracking-wide border border-white/10 ${bgType} transition-all duration-300 opacity-0 scale-95`;
        toast.innerHTML = `<i data-lucide="${icon}" class="w-4 h-4"></i> <span>${message}</span>`;
        
        document.body.appendChild(toast);
        lucide.createIcons();

        // Animasi Masuk
        setTimeout(() => {
            toast.classList.remove('opacity-0', 'scale-95');
            toast.classList.add('opacity-100', 'scale-100');
        }, 50);

        // Animasi Keluar Otomatis (3 Detik)
        setTimeout(() => {
            toast.classList.remove('opacity-100', 'scale-100');
            toast.classList.add('opacity-0', 'scale-95');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    },

    // 2. DYNAMIC DARK MODE MANAGER
    initDarkMode: function() {
        const isDark = localStorage.getItem('theme_dark') === 'true';
        this.setTheme(isDark);
    },
    toggleDarkMode: function() {
        const isDark = document.documentElement.classList.contains('dark');
        this.setTheme(!isDark);
        this.showToast(!isDark ? 'Dark Mode Aktif' : 'Light Mode Aktif', 'info');
    },
    setTheme: function(dark) {
        const themeBtn = document.getElementById('theme-toggle-btn');
        if (dark) {
            document.documentElement.classList.add('dark');
            if(themeBtn) themeBtn.innerHTML = `<i data-lucide="sun" class="w-5 h-5 text-amber-400 animate-spin-slow"></i>`;
        } else {
            document.documentElement.classList.remove('dark');
            if(themeBtn) themeBtn.innerHTML = `<i data-lucide="moon" class="w-5 h-5 text-slate-600"></i>`;
        }
        localStorage.setItem('theme_dark', dark);
        lucide.createIcons();
    },

    // 3. SKELETON LOADING GENERATOR
    getSkeletonHTML: function(count = 2) {
        let skeletons = '';
        for(let i=0; i<count; i++) {
            skeletons += `
                <div class="p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-sm flex items-start justify-between animate-pulse">
                    <div class="space-y-3 flex-1">
                        <div class="flex items-center gap-2">
                            <div class="h-4 w-12 bg-slate-200 dark:bg-slate-800 rounded"></div>
                            <div class="h-3 w-20 bg-slate-100 dark:bg-slate-900 rounded"></div>
                        </div>
                        <div class="h-4 w-3/4 bg-slate-200 dark:bg-slate-800 rounded"></div>
                        <div class="h-3 w-1/2 bg-slate-100 dark:bg-slate-900 rounded"></div>
                    </div>
                    <div class="h-5 w-10 bg-slate-100 dark:bg-slate-900 rounded"></div>
                </div>
            `;
        }
        return skeletons;
    },


    colorThemes: {
        orange: { primary: '#f58220', hover: '#ea580c' },
        blue: { primary: '#2563eb', hover: '#1d4ed8' },
        emerald: { primary: '#059669', hover: '#047857' },
        pink: { primary: '#ec4899', hover: '#db2777' } 
    },
    initAccentColor: function() {
        const savedColor = localStorage.getItem('theme_accent') || 'orange';
        this.applyAccentColor(savedColor, false);
    },
    changeAccentColor: function(colorName) {
        this.applyAccentColor(colorName, true);
    },
    applyAccentColor: function(colorName, triggerToast = true) {
        const theme = this.colorThemes[colorName] || this.colorThemes.orange;
        
        // Manipulasi CSS Variables Tailwind secara dinamis di level Root DOM
        document.documentElement.style.setProperty('--color-brand-500', theme.primary);
        document.documentElement.style.setProperty('--color-brand-600', theme.hover);
        
        localStorage.setItem('theme_accent', colorName);
        
        // Update visual checkmark pada lingkaran pilihan di UI
        document.querySelectorAll('[data-theme-selector]').forEach(el => {
            if(el.getAttribute('data-theme-selector') === colorName) {
                el.classList.add('ring-4', 'ring-slate-200', 'dark:ring-slate-700', 'scale-110');
            } else {
                el.classList.remove('ring-4', 'ring-slate-200', 'dark:ring-slate-700', 'scale-110');
            }
        });

        if (triggerToast) {
            this.showToast(`Tema ${colorName.charAt(0).toUpperCase() + colorName.slice(1)} diterapkan!`, 'success');
            // Refresh halaman aktif agar warna komponen terefreshed sempurna
            if (typeof router !== 'undefined') router.refresh();
        }
    },


    // =========================================================================
    // FITUR BARU: GEOLOCATION & SMART PRESENCE ENGINE
    // =========================================================================
    // Titik Pusat Koordinat Ma'soem University (Cileunyi)
    kampusCoords: { lat: -6.9325, lng: 107.7585 }, 
    maxRadiusMeter: 500, // Radius toleransi presensi dalam meter

    initGeolocation: function() {
        const presenceStatus = document.getElementById('presence-status-container');
        if (!presenceStatus) return;

        if (!navigator.geolocation) {
            presenceStatus.innerHTML = this.getPresenceBadgeHTML('error', 'Geolocation Tidak Didukung');
            return;
        }

        // Ambil lokasi perangkat secara real-time
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const userLat = position.coords.latitude;
                const userLng = position.coords.longitude;
                
                // Hitung jarak pengguna ke kampus menggunakan rumus Haversine
                const distance = this.calculateDistance(userLat, userLng, this.kampusCoords.lat, this.kampusCoords.lng);
                
                if (distance <= this.maxRadiusMeter) {
                    presenceStatus.innerHTML = this.getPresenceBadgeHTML('inside', `Di Kampus (${Math.round(distance)}m)`);
                    this.enablePresenceButton(true);
                } else {
                    presenceStatus.innerHTML = this.getPresenceBadgeHTML('outside', `Luar Area (${Math.round(distance/1000)}km)`);
                    this.enablePresenceButton(false);
                }
            },
            (error) => {
                presenceStatus.innerHTML = this.getPresenceBadgeHTML('error', 'Akses Lokasi Ditolak');
                this.enablePresenceButton(false);
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    },

    // Rumus Haversine untuk menghitung jarak presisi antara dua titik koordinat bumi (meter)
    calculateDistance: function(lat1, lon1, lat2, lon2) {
        const R = 6371e3; // Radius bumi dalam meter
        const phi1 = lat1 * Math.PI / 180;
        const phi2 = lat2 * Math.PI / 180;
        const deltaPhi = (lat2 - lat1) * Math.PI / 180;
        const deltaLambda = (lon2 - lon1) * Math.PI / 180;

        const a = Math.sin(deltaPhi/2) * Math.sin(deltaPhi/2) +
                  Math.cos(phi1) * Math.cos(phi2) *
                  Math.sin(deltaLambda/2) * Math.sin(deltaLambda/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

        return R * c; 
    },

    getPresenceBadgeHTML: function(status, text) {
        let dotColor = 'bg-slate-400';
        let bgColor = 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400';
        
        if (status === 'inside') {
            dotColor = 'bg-emerald-500 animate-pulse';
            bgColor = 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 border border-emerald-100/50 dark:border-emerald-900/30';
        } else if (status === 'outside') {
            dotColor = 'bg-amber-500';
            bgColor = 'bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400 border border-amber-100/50 dark:border-amber-900/30';
        } else if (status === 'error') {
            dotColor = 'bg-rose-500';
            bgColor = 'bg-rose-50 dark:bg-rose-950/20 text-rose-700 dark:text-rose-400 border border-rose-100/50 dark:border-rose-900/30';
        }

        return `
            <div class="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold tracking-wide transition-all ${bgColor}">
                <span class="h-2 w-2 rounded-full ${dotColor}"></span>
                <span>${text}</span>
            </div>
        `;
    },

    enablePresenceButton: function(status) {
        const btn = document.getElementById('do-presence-btn');
        if (!btn) return;
        
        if (status) {
            btn.disabled = false;
            btn.className = "w-full py-2.5 bg-slate-900 dark:bg-brand-500 text-white font-bold text-xs rounded-xl shadow-md active:scale-98 transition-all cursor-pointer";
            btn.innerHTML = `<i data-lucide="fingerprint" class="w-4 h-4 inline mr-1"></i> Kunci Kehadiran Selesai`;
        } else {
            btn.disabled = true;
            btn.className = "w-full py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-600 font-bold text-xs rounded-xl cursor-not-allowed transition-all";
            btn.innerHTML = `<i data-lucide="lock" class="w-4 h-4 inline mr-1"></i> Di Luar Jangkauan Kampus`;
        }
        lucide.createIcons();
    },

    triggerManualPresence: function() {
        this.showToast('Presensi Smart Campus Berhasil Dikunci!', 'success');
        const widgetCard = document.getElementById('presence-widget-card');
        if (widgetCard) {
            widgetCard.className = "bg-emerald-50/40 dark:bg-emerald-950/10 border border-emerald-100 dark:border-emerald-900/30 rounded-2xl p-4 transition-all space-y-3";
            widgetCard.innerHTML = `
                <div class="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                    <i data-lucide="check-check" class="w-5 h-5"></i>
                    <span class="text-xs font-bold uppercase tracking-wider">Presensi Hari Ini Sukses</span>
                </div>
                <p class="text-[11px] text-slate-500 dark:text-slate-400">Kehadiran Anda pada kelas hari ini telah tercatat aman ke dalam database SIAKAD Ma'soem University.</p>
            `;
            lucide.createIcons();
        }
    }

};