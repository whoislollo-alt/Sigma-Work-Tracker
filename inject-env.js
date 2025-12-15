// inject-env.js
// Questo script viene eseguito durante il build di Netlify
// e sostituisce i placeholder con le variabili d'ambiente

const fs = require('fs');

console.log('🔧 Iniettando variabili d\'ambiente...');

// Leggi il template
let configTemplate = fs.readFileSync('config.template.js', 'utf8');

// Sostituisci i placeholder con le variabili d'ambiente
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error('❌ ERRORE: Variabili d\'ambiente mancanti!');
    console.error('   Configura SUPABASE_URL e SUPABASE_KEY nelle impostazioni Netlify');
    process.exit(1);
}

configTemplate = configTemplate.replace('__SUPABASE_URL__', supabaseUrl);
configTemplate = configTemplate.replace('__SUPABASE_KEY__', supabaseKey);

// Scrivi il file config.js finale
fs.writeFileSync('config.js', configTemplate);

console.log('✅ Config generato con successo!');
console.log('   URL:', supabaseUrl);
console.log('   Key:', supabaseKey.substring(0, 20) + '...');
