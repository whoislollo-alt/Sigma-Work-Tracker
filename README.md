# ☕ Work Tracker - Netlify con Environment Variables

Versione che usa le **Environment Variables di Netlify** per proteggere le credenziali.

## 🎯 Come Funziona

Durante il **build di Netlify**:
1. Netlify esegue `inject-env.js`
2. Lo script legge `config.template.js`
3. Sostituisce `__SUPABASE_URL__` e `__SUPABASE_KEY__` con le variabili d'ambiente
4. Genera `config.js` con i valori reali
5. Deploy completo

## 🚀 Setup Netlify (10 minuti)

### 1. Configura Supabase

Esegui `setup.sql` nel SQL Editor di Supabase per creare il database.

### 2. Ottieni le Credenziali

Da Supabase Dashboard:
- **Project Settings** → **API**
- Copia:
  - **Project URL** (es: `https://xxxxx.supabase.co`)
  - **anon/public key** (la chiave pubblica)

### 3. Configura Environment Variables su Netlify

#### Metodo A: Netlify UI

1. Vai su **Netlify Dashboard** → Il tuo sito
2. **Site settings** → **Environment variables**
3. Clicca **Add a variable**
4. Aggiungi:
   - **Key**: `SUPABASE_URL`
   - **Value**: `https://xxxxx.supabase.co`
   - **Scopes**: Tutte (Production, Deploy previews, Branch deploys)
5. Clicca **Add a variable** di nuovo
6. Aggiungi:
   - **Key**: `SUPABASE_KEY`
   - **Value**: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`
   - **Scopes**: Tutte

7. **Trigger un nuovo deploy** per applicare le variabili

#### Metodo B: Netlify CLI

```bash
# Installa Netlify CLI
npm install -g netlify-cli

# Login
netlify login

# Link al sito
netlify link

# Aggiungi variabili
netlify env:set SUPABASE_URL "https://xxxxx.supabase.co"
netlify env:set SUPABASE_KEY "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."

# Verifica
netlify env:list

# Deploy
netlify deploy --prod
```

### 4. Deploy

#### Con Git (Consigliato)

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin <your-repo-url>
git push -u origin main
```

Poi su Netlify:
- **Add new site** → **Import an existing project**
- Connetti il repository
- Le variabili d'ambiente sono già configurate
- Deploy automatico! 🎉

#### Con Netlify CLI

```bash
netlify deploy --prod
```

#### Con Drag & Drop

⚠️ Non funziona! Il drag & drop bypassa il build, quindi le variabili non vengono iniettate.

## 💻 Sviluppo Locale

Per testare in locale, modifica `config.js` con i tuoi valori:

```javascript
const SUPABASE_CONFIG = {
    url: 'https://xxxxx.supabase.co',
    key: 'eyJhbGci...'
};
```

Poi apri `index.html` o:

```bash
python -m http.server 8080
```

**Nota**: Il file `config.js` è nel `.gitignore` quindi non verrà committato.

## 📁 Struttura File

```
├── index.html              # Frontend
├── app.js                 # Logica applicazione
├── config.template.js     # Template con placeholder
├── config.js              # File locale (gitignore)
├── inject-env.js          # Script per iniettare variabili
├── netlify.toml           # Configurazione build Netlify
├── setup.sql              # Script database Supabase
├── .gitignore             # Esclude config.js
└── README.md
```

## 🔧 Come Funziona `inject-env.js`

```javascript
// Legge questo:
const SUPABASE_CONFIG = {
    url: '__SUPABASE_URL__',
    key: '__SUPABASE_KEY__'
};

// Sostituisce con le variabili d'ambiente
// Scrive questo:
const SUPABASE_CONFIG = {
    url: 'https://xxxxx.supabase.co',
    key: 'eyJhbGci...'
};
```

## 🔍 Verifica Build

Controlla i log del build su Netlify:

```
🔧 Iniettando variabili d'ambiente...
✅ Config generato con successo!
   URL: https://xxxxx.supabase.co
   Key: eyJhbGciOiJIUzI1NiI...
```

### ⚠️ Errore "Secrets scanning found secrets"

Se vedi questo errore:
```
Secret env var "SUPABASE_KEY"'s value detected:
  found value at line 6 in config.js
```

**È NORMALE!** Il file `netlify.toml` include già la soluzione:
```toml
[build.environment]
  SECRETS_SCAN_OMIT_PATHS = "config.js"
```

Questo dice a Netlify di ignorare `config.js` durante la scansione dei segreti, perché:
- È il file che contiene le credenziali di proposito
- La `anon key` di Supabase è pubblica e sicura
- Row Level Security protegge i dati

Se vedi errori:
```
❌ ERRORE: Variabili d'ambiente mancanti!
```

→ Controlla di aver configurato correttamente le variabili su Netlify.

## 🆘 Troubleshooting

### "Config mancante" dopo il deploy

**Causa**: Le variabili d'ambiente non sono configurate o il build non è stato eseguito.

**Soluzione**:
1. Vai su Netlify → Site settings → Environment variables
2. Verifica che `SUPABASE_URL` e `SUPABASE_KEY` esistano
3. Fai un nuovo deploy: Deploys → Trigger deploy → Clear cache and deploy

### Build fallito

**Errore**: `Cannot find module 'fs'`

**Soluzione**: Node.js è incluso di default su Netlify, non serve installare nulla.

**Errore**: `config.template.js not found`

**Soluzione**: Assicurati che `config.template.js` sia committato su git.

### Funziona in locale ma non su Netlify

**Causa**: Stai usando `config.js` locale invece delle variabili d'ambiente.

**Soluzione**: 
- Assicurati che `config.js` sia nel `.gitignore`
- Verifica che le variabili siano configurate su Netlify
- Controlla i log del build

## 🔐 Sicurezza

### ✅ Vantaggi di questo metodo:

- Le credenziali NON sono nel codice sorgente
- Le credenziali NON sono su git
- Facile cambiare le credenziali senza rifare il deploy
- Team diversi possono usare variabili diverse

### ℹ️ Nota sulla "anon key"

La `anon key` di Supabase è pubblica e sicura da esporre:
- Row Level Security protegge i dati
- È progettata per essere usata nel frontend
- Non è una chiave segreta

Ma usare le environment variables è comunque una best practice per:
- Separare configurazione dal codice
- Gestire ambienti diversi (dev/staging/prod)
- Facilità di rotazione delle chiavi

## 🎨 Vantaggi di questo Setup

✅ Credenziali sicure e separate dal codice  
✅ Build automatico con git push  
✅ Facile cambiare credenziali senza toccare il codice  
✅ Best practice per progetti professionali  
✅ Supporta ambienti multipli (dev/prod)  

## 📚 Funzionalità App

- ✅ Autenticazione (registrazione/login)
- ✅ Orari di entrata
- ✅ Contatore caffè
- ✅ Statistiche avanzate
- ✅ Sincronizzazione multi-dispositivo
- ✅ Export/Import backup

## 🔄 Aggiornare le Variabili

Se devi cambiare le credenziali:

1. Netlify UI → Environment variables → Modifica
2. Trigger deploy → Clear cache and deploy
3. ✅ Fatto!

Non serve toccare il codice.
