// ============================================================================
//  ENIgma — application web VOLONTAIREMENT VULNÉRABLE (usage pédagogique)
//  Ne jamais déployer ni exposer sur un réseau. Usage local uniquement.
// ============================================================================

const express = require('express');
const session = require('express-session');
const mysql = require('mysql2');
const md5 = require('md5');

const app = express();
const PORT = 3000;

// ----------------------------------------------------------------------------
//  Base de données (paramètres fournis par docker-compose.yml)
// ----------------------------------------------------------------------------
const db = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'enigma',
    password: process.env.DB_PASSWORD || 'enigma',
    database: process.env.DB_NAME || 'enigma',
    connectionLimit: 10
});

// ----------------------------------------------------------------------------
//  Configuration Express
// ----------------------------------------------------------------------------
app.set('view engine', 'ejs');
app.use(express.urlencoded({extended: false}));
app.use(express.static('public'));

app.use(session({
    secret: 'enigma',
    resave: false,
    saveUninitialized: true,
    cookie: {httpOnly: false}
}));

// Rend l'utilisateur connecté disponible dans toutes les vues
app.use((req, res, next) => {
    res.locals.user = req.session.user;
    next();
});

// ----------------------------------------------------------------------------
//  Pages des ateliers (consignes)
// ----------------------------------------------------------------------------
app.get('/', (req, res) => {
    res.render('index');
});

const ATELIERS = 8;
app.get('/atelier-:numero', (req, res, next) => {
    const numero = Number(req.params.numero);
    if (!Number.isInteger(numero) || numero < 1 || numero > ATELIERS) {
        return next();
    }
    res.render(`ateliers/atelier-${numero}`);
});

// ----------------------------------------------------------------------------
//  Inscription
// ----------------------------------------------------------------------------
app.get('/register', (req, res) => {
    res.render('register');
});

app.post('/register', (req, res) => {
    const username = req.body.username;
    const password = req.body.password;
    const hashedPassword = md5(password);

    const sql = `INSERT INTO users (username, password) VALUES ('${username}', '${hashedPassword}')`;
    db.query(sql, (err, result) => {
        if (err) {
            throw err;
        }
        res.render('login', {message: 'Inscription réussie, vous pouvez vous connecter.'});
    });
});

// ----------------------------------------------------------------------------
//  Connexion / déconnexion
// ----------------------------------------------------------------------------
app.get('/login', (req, res) => {
    res.render('login');
});

app.post('/login', (req, res) => {
    const username = req.body.username;
    const password = req.body.password;
    const hashedPassword = md5(password);

    const sql = `SELECT * FROM users WHERE username = '${username}' AND password = '${hashedPassword}'`;
    db.query(sql, (err, result) => {
        if (err) {
            return res.status(500).send(`<h1>Erreur SQL</h1><pre>${sql}\n\n${err.stack}</pre>`);
        }
        if (result.length > 0) {
            req.session.user = result[0];
            res.redirect('/dashboard');
        } else {
            res.render('login', {message: 'Nom d\'utilisateur ou mot de passe incorrect'});
        }
    });
});

app.get('/logout', (req, res) => {
    req.session.destroy(() => res.redirect('/login'));
});

// ----------------------------------------------------------------------------
//  Espace utilisateur
// ----------------------------------------------------------------------------
app.get('/dashboard', (req, res) => {
    if (!req.session.user) {
        return res.redirect('/login');
    }
    res.render('dashboard');
});

app.get('/profil/:id', (req, res) => {
    if (!req.session.user) {
        return res.redirect('/login');
    }
    const sql = 'SELECT u.username, p.* FROM users u LEFT JOIN profils p ON p.user_id = u.id WHERE u.id = ?';
    db.query(sql, [req.params.id], (err, result) => {
        if (err) {
            throw err;
        }
        if (result.length === 0) {
            return res.status(404).send('Profil introuvable');
        }
        res.render('profil', {profil: result[0]});
    });
});

// ----------------------------------------------------------------------------
//  Administration
// ----------------------------------------------------------------------------
app.get('/admin', (req, res) => {
    db.query('SELECT id, username, admin FROM users ORDER BY id', (err, result) => {
        if (err) {
            throw err;
        }
        res.render('admin', {utilisateurs: result});
    });
});

// ----------------------------------------------------------------------------
//  Recherche
// ----------------------------------------------------------------------------
app.get('/search', (req, res) => {
    const searchQuery = req.query.search;
    res.render('search', {searchQuery: searchQuery});
});

// ----------------------------------------------------------------------------
//  Fin
// ----------------------------------------------------------------------------
app.get('/end', (req, res) => {
    res.render('end');
});

app.listen(PORT, () => {
    console.log(`ENIgma est lancée : http://127.0.0.1:${PORT}/`);
});
