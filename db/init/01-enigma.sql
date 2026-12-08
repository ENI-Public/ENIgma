-- ============================================================================
--  ENIgma — base de données de l'application VOLONTAIREMENT VULNÉRABLE
--  Données entièrement fictives. Exécuté automatiquement au premier démarrage
--  du conteneur MySQL (docker-entrypoint-initdb.d).
-- ============================================================================

SET NAMES utf8mb4;

DROP TABLE IF EXISTS profils;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
    id       INT          NOT NULL AUTO_INCREMENT,
    username VARCHAR(255) NOT NULL,
    password VARCHAR(255) NOT NULL,
    admin    TINYINT(1)   NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    UNIQUE KEY uk_users_username (username)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_general_ci;

CREATE TABLE profils (
    user_id     INT          NOT NULL,
    nom_complet VARCHAR(255) NULL,
    email       VARCHAR(255) NULL,
    telephone   VARCHAR(30)  NULL,
    adresse     VARCHAR(255) NULL,
    note        VARCHAR(500) NULL,
    PRIMARY KEY (user_id),
    CONSTRAINT fk_profils_users FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_general_ci;

-- Mots de passe hachés en MD5 (sans sel)
INSERT INTO users (id, username, password, admin) VALUES
    (1, 'admin',      '21232f297a57a5a743894a0e4a801fc3', 1),
    (2, 'Hashington', '30af4038e04d13e7db5a45ca1e7892ce', 0);

INSERT INTO profils (user_id, nom_complet, email, telephone, adresse, note) VALUES
    (1, 'Ada Ministrateur', 'admin@enigma.example', '01 23 45 67 89', '1 rue de l''Exemple, 44000 Nantes',
     'Accès complet à la console d''administration.'),
    (2, 'George Hashington', 'g.hashington@enigma.example', '06 12 34 56 78', '42 avenue Fictive, 35000 Rennes',
     'Client premium — carte de fidélité n° 0042-1337.');

ALTER TABLE users AUTO_INCREMENT = 3;
