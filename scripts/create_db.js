const fs = require('fs');
const sqlite3 = require('sqlite3').verbose();

const DB_PATH = 'src/services/okuma.db';
const SQL_PATH = 'scripts/db_schema.sql';

function runSqlFile(dbPath, sqlPath) {
    const db = new sqlite3.Database(dbPath);
    const sql = fs.readFileSync(sqlPath, 'utf-8');
    db.exec(sql, (err) => {
        if (err) {
            console.error('SQL error:', err.message);
        } else {
            console.log('Veritabanı başarıyla oluşturuldu ve veri eklendi.');
        }
        db.close();
    });
}

runSqlFile(DB_PATH, SQL_PATH);
