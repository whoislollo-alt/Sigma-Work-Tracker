
// Inizializza Supabase usando la configurazione da config.js
let supabase;
try {
    if (typeof SUPABASE_CONFIG === 'undefined') {
        console.error('Config mancante! Crea il file config.js');
        document.getElementById('configWarning').style.display = 'block';
    } else {
        supabase = window.supabase.createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.key);
    }
} catch (error) {
    console.error('Errore inizializzazione Supabase:', error);
}

        // Stato dell'applicazione
        let coffeeCount = 0;
        let currentUser = null;
        let entries = [];
        let payments = [];

        // Inizializza l'applicazione
        async function init() {
            if (!supabase) {
                return;
            }

            // Verifica sessione esistente
            const { data: { session } } = await supabase.auth.getSession();
            
            if (session) {
                currentUser = session.user;
                await loadData();
                showMainApp();
            } else {
                showAuthTab();
            }
        }

        function showAuthTab() {
            document.getElementById('authTab').style.display = 'block';
            document.getElementById('mainApp').style.display = 'none';
        }

        function showMainApp() {
            document.getElementById('authTab').style.display = 'none';
            document.getElementById('mainApp').style.display = 'block';
            updateCurrentDate();
            loadTodayData();
            loadHistory();
        }

        function toggleAuthForm() {
            const loginForm = document.getElementById('loginForm');
            const registerForm = document.getElementById('registerForm');
            
            if (loginForm.style.display === 'none') {
                loginForm.style.display = 'block';
                registerForm.style.display = 'none';
            } else {
                loginForm.style.display = 'none';
                registerForm.style.display = 'block';
            }
        }

        async function register() {
            const email = document.getElementById('registerEmail').value;
            const password = document.getElementById('registerPassword').value;

            if (!email || !password) {
                showToast('⚠️ Compila tutti i campi!', '#ef4444');
                return;
            }

            if (password.length < 8) {
                showToast('⚠️ Password minimo 8 caratteri!', '#ef4444');
                return;
            }

            try {
                const { data, error } = await supabase.auth.signUp({
                    email: email,
                    password: password,
                });

                if (error) throw error;

                if (data.user && !data.session) {
                    showToast('✅ Controlla la tua email per confermare!', '#10b981');
                } else {
                    currentUser = data.user;
                    showToast('✅ Registrazione completata!', '#10b981');
                    await loadData();
                    showMainApp();
                }
            } catch (error) {
                showToast(`❌ ${error.message}`, '#ef4444');
            }
        }

        async function login() {
            const email = document.getElementById('loginEmail').value;
            const password = document.getElementById('loginPassword').value;

            if (!email || !password) {
                showToast('⚠️ Compila tutti i campi!', '#ef4444');
                return;
            }

            try {
                const { data, error } = await supabase.auth.signInWithPassword({
                    email: email,
                    password: password,
                });

                if (error) throw error;

                currentUser = data.user;
                showToast('✅ Login effettuato!', '#10b981');
                await loadData();
                showMainApp();
            } catch (error) {
                showToast(`❌ ${error.message}`, '#ef4444');
            }
        }

        async function logout() {
            await supabase.auth.signOut();
            currentUser = null;
            entries = [];
            payments = [];
            coffeeCount = 0;
            showToast('👋 Logout effettuato', '#10b981');
            showAuthTab();
        }

        async function loadData() {
            if (!currentUser) return;

            // Carica entries
            const { data: entriesData, error: entriesError } = await supabase
                .from('entries')
                .select('*')
                .eq('user_id', currentUser.id)
                .order('date', { ascending: false });

            if (entriesError) {
                console.error('Errore caricamento entries:', entriesError);
            } else {
                entries = entriesData || [];
            }

            // Carica payments
            const { data: paymentsData, error: paymentsError } = await supabase
                .from('payments')
                .select('*')
                .eq('user_id', currentUser.id)
                .order('date', { ascending: false });

            if (paymentsError) {
                console.error('Errore caricamento payments:', paymentsError);
            } else {
                payments = paymentsData || [];
            }
        }

        function updateCurrentDate() {
            const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
            const dateStr = new Date().toLocaleDateString('it-IT', options);
            document.getElementById('currentDate').textContent = dateStr;
        }

        function incrementCoffee() {
            coffeeCount++;
            document.getElementById('coffeeCount').textContent = coffeeCount;
            saveCoffeeCount();
        }

        function decrementCoffee() {
            if (coffeeCount > 0) {
                coffeeCount--;
                document.getElementById('coffeeCount').textContent = coffeeCount;
                saveCoffeeCount();
            }
        }

        async function saveCoffeeCount() {
            if (!currentUser) return;

            const today = new Date().toISOString().split('T')[0];
            const entryTime = document.getElementById('entryTime').value;

            try {
                const { error } = await supabase
                    .from('entries')
                    .upsert({
                        user_id: currentUser.id,
                        date: today,
                        entry_time: entryTime || null,
                        coffees: coffeeCount,
                        timestamp: new Date().getTime()
                    }, {
                        onConflict: 'user_id,date'
                    });

                if (error) throw error;

                await loadData();
                loadHistory();
            } catch (error) {
                showToast(`❌ ${error.message}`, '#ef4444');
            }
        }

        async function saveEntry() {
            if (!currentUser) return;

            const entryTime = document.getElementById('entryTime').value;
            
            if (!entryTime) {
                showToast('⚠️ Inserisci un orario di entrata!', '#ef4444');
                return;
            }

            const today = new Date().toISOString().split('T')[0];

            try {
                const { error } = await supabase
                    .from('entries')
                    .upsert({
                        user_id: currentUser.id,
                        date: today,
                        entry_time: entryTime,
                        coffees: coffeeCount,
                        timestamp: new Date().getTime()
                    }, {
                        onConflict: 'user_id,date'
                    });

                if (error) throw error;

                showToast('✅ Orario di entrata salvato!', '#10b981');
                await loadData();
                loadHistory();
            } catch (error) {
                showToast(`❌ ${error.message}`, '#ef4444');
            }
        }

        function loadTodayData() {
            const today = new Date().toISOString().split('T')[0];
            const todayEntry = entries.find(e => e.date === today);
            
            if (todayEntry) {
                document.getElementById('entryTime').value = todayEntry.entry_time || '';
                coffeeCount = todayEntry.coffees || 0;
                document.getElementById('coffeeCount').textContent = coffeeCount;
            } else {
                const now = new Date();
                const hours = String(now.getHours()).padStart(2, '0');
                const minutes = String(now.getMinutes()).padStart(2, '0');
                document.getElementById('entryTime').value = `${hours}:${minutes}`;
                coffeeCount = 0;
                document.getElementById('coffeeCount').textContent = coffeeCount;
            }
        }

        function loadHistory() {
            const container = document.getElementById('historyContainer');
            
            if (entries.length === 0) {
                container.innerHTML = '<p style="color: #999; text-align: center; padding: 20px;">Nessuna entry salvata</p>';
                return;
            }

            container.innerHTML = entries.slice(0, 10).map((entry) => {
                const date = new Date(entry.date);
                const dateStr = date.toLocaleDateString('it-IT', { 
                    weekday: 'short', 
                    day: 'numeric', 
                    month: 'short' 
                });
                
                let details = '';
                if (entry.entry_time) {
                    details += `🕐 ${entry.entry_time}`;
                }
                if (entry.coffees > 0) {
                    if (details) details += ' • ';
                    details += `☕ ${entry.coffees} caffè`;
                }
                if (!details) {
                    details = '<span style="color: #999;">Nessun dato</span>';
                }
                
                return `
                    <div class="history-item">
                        <div>
                            <div class="history-date">${dateStr}</div>
                            <div class="history-details">
                                ${details}
                            </div>
                        </div>
                        <button class="btn-delete" onclick="deleteEntry('${entry.date}')">🗑️</button>
                    </div>
                `;
            }).join('');
        }

        async function deleteEntry(date) {
            if (!currentUser) return;

            if (!confirm('Sei sicuro di voler eliminare questa entry?')) {
                return;
            }

            try {
                const { error } = await supabase
                    .from('entries')
                    .delete()
                    .eq('user_id', currentUser.id)
                    .eq('date', date);

                if (error) throw error;

                showToast('🗑️ Entry eliminata', '#ef4444');
                
                await loadData();
                loadHistory();
                
                const today = new Date().toISOString().split('T')[0];
                if (date === today) {
                    loadTodayData();
                }
            } catch (error) {
                showToast(`❌ ${error.message}`, '#ef4444');
            }
        }

        function showTab(tabName) {
            document.querySelectorAll('.nav-tab').forEach(tab => {
                tab.classList.remove('active');
            });
            document.querySelectorAll('.tab-content').forEach(content => {
                content.classList.remove('active');
            });

            if (tabName === 'home') {
                document.querySelector('.nav-tab:first-child').classList.add('active');
                document.getElementById('homeTab').classList.add('active');
            } else if (tabName === 'stats') {
                document.querySelector('.nav-tab:last-child').classList.add('active');
                document.getElementById('statsTab').classList.add('active');
                calculateStats();
            }
        }

        function calculateStats() {
            const validEntries = entries.filter(e => e.entry_time);
            
            if (validEntries.length > 0) {
                let totalMinutes = 0;
                validEntries.forEach(entry => {
                    const [hours, minutes] = entry.entry_time.split(':').map(Number);
                    totalMinutes += hours * 60 + minutes;
                });
                const avgMinutes = Math.round(totalMinutes / validEntries.length);
                const avgHours = Math.floor(avgMinutes / 60);
                const avgMins = avgMinutes % 60;
                document.getElementById('avgEntryTime').textContent = 
                    `${String(avgHours).padStart(2, '0')}:${String(avgMins).padStart(2, '0')}`;
            } else {
                document.getElementById('avgEntryTime').textContent = '--:--';
            }

            const lateEntries = validEntries.filter(entry => {
                const [hours, minutes] = entry.entry_time.split(':').map(Number);
                const totalMins = hours * 60 + minutes;
                const limitMins = 9 * 60 + 5;
                return totalMins > limitMins;
            });
            document.getElementById('lateCount').textContent = lateEntries.length;

            const totalCoffees = entries.reduce((sum, e) => sum + (e.coffees || 0), 0);
            const totalPaid = payments.reduce((sum, p) => sum + p.coffees, 0);
            const unpaidCoffees = totalCoffees - totalPaid;
            const unpaidCost = unpaidCoffees * 0.3;
            
            document.getElementById('unpaidCoffees').textContent = unpaidCoffees;
            document.getElementById('unpaidCost').textContent = `€ ${unpaidCost.toFixed(2)}`;

            const totalPaidCost = totalPaid * 0.3;
            document.getElementById('totalPaidCoffees').textContent = totalPaid;
            document.getElementById('totalPaidCost').textContent = `€ ${totalPaidCost.toFixed(2)}`;
        }

        async function payCoffees() {
            if (!currentUser) return;

            const totalCoffees = entries.reduce((sum, e) => sum + (e.coffees || 0), 0);
            const totalPaid = payments.reduce((sum, p) => sum + p.coffees, 0);
            const unpaidCoffees = totalCoffees - totalPaid;

            if (unpaidCoffees <= 0) {
                showToast('✅ Non hai caffè da pagare!', '#10b981');
                return;
            }

            const cost = (unpaidCoffees * 0.3).toFixed(2);
            if (!confirm(`Vuoi pagare ${unpaidCoffees} caffè per un totale di € ${cost}?`)) {
                return;
            }

            try {
                const { error } = await supabase
                    .from('payments')
                    .insert({
                        user_id: currentUser.id,
                        date: new Date().toISOString().split('T')[0],
                        coffees: unpaidCoffees,
                        amount: parseFloat(cost),
                        timestamp: new Date().getTime()
                    });

                if (error) throw error;

                showToast(`✅ Pagamento di € ${cost} registrato!`, '#10b981');
                await loadData();
                calculateStats();
            } catch (error) {
                showToast(`❌ ${error.message}`, '#ef4444');
            }
        }

        function exportData() {
            if (entries.length === 0 && payments.length === 0) {
                showToast('⚠️ Nessun dato da esportare!', '#ef4444');
                return;
            }

            const exportData = {
                version: '1.0',
                exportDate: new Date().toISOString(),
                entries: entries,
                payments: payments
            };

            const jsonString = JSON.stringify(exportData, null, 2);
            const blob = new Blob([jsonString], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `work-tracker-backup-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);

            showToast('✅ Dati esportati con successo!', '#10b981');
        }

        async function importData(event) {
            if (!currentUser) return;

            const file = event.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = async function(e) {
                try {
                    const importedData = JSON.parse(e.target.result);
                    
                    if (!importedData.entries || !Array.isArray(importedData.entries)) {
                        throw new Error('Formato file non valido');
                    }

                    if (!confirm(`Importare ${importedData.entries.length} entry e ${importedData.payments?.length || 0} pagamenti?`)) {
                        showToast('❌ Importazione annullata', '#ef4444');
                        return;
                    }

                    // Importa entries
                    for (const entry of importedData.entries) {
                        await supabase
                            .from('entries')
                            .upsert({
                                user_id: currentUser.id,
                                date: entry.date,
                                entry_time: entry.entry_time,
                                coffees: entry.coffees,
                                timestamp: entry.timestamp
                            }, {
                                onConflict: 'user_id,date'
                            });
                    }

                    // Importa payments
                    if (importedData.payments) {
                        for (const payment of importedData.payments) {
                            await supabase
                                .from('payments')
                                .insert({
                                    user_id: currentUser.id,
                                    date: payment.date,
                                    coffees: payment.coffees,
                                    amount: payment.amount,
                                    timestamp: payment.timestamp
                                });
                        }
                    }

                    await loadData();
                    loadTodayData();
                    loadHistory();
                    calculateStats();

                    showToast(`✅ Importazione completata!`, '#10b981');
                } catch (error) {
                    showToast('❌ Errore: file non valido!', '#ef4444');
                }
            };
            
            reader.readAsText(file);
            event.target.value = '';
        }

        function showToast(message, color) {
            const toast = document.getElementById('toast');
            toast.textContent = message;
            toast.style.background = color;
            toast.classList.add('show');
            
            setTimeout(() => {
                toast.classList.remove('show');
            }, 3000);
        }

        // Inizializza l'app
        init();

