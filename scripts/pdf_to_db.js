const fs = require('fs');
const pdfParse = require('pdf-parse');
const sqlite3 = require('sqlite3').verbose();

// PDF dosya yolu ve veritabanı yolu
const PDF_PATH = './fen_bilimleri.pdf';
const DB_PATH = '../src/services/okuma.db';

// PDF'ten kazanım verilerini çıkaran fonksiyon
async function extractAchievementsFromPDF(pdfPath) {
    const dataBuffer = fs.readFileSync(pdfPath);
    const pdfData = await pdfParse(dataBuffer);
    // Burada PDF içeriğinden kazanımları regex ile ayıklayın
    // Örnek: "Kazanım 1: ..." gibi
    const achievements = [];
    const regex = /Kazanım\s*\d+\s*[:\-]\s*(.+)/g;
    let match;
    while ((match = regex.exec(pdfData.text)) !== null) {
        achievements.push(match[1].trim());
    }
    return achievements;
}

// Kazanımları veritabanına ekleyen fonksiyon
function insertAchievementsToDB(achievements, dbPath) {
    const db = new sqlite3.Database(dbPath);
    db.serialize(() => {
        db.run(`CREATE TABLE IF NOT EXISTS achievements (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            lesson TEXT NOT NULL,
            grade INTEGER NOT NULL
        )`);
        const stmt = db.prepare('INSERT INTO achievements (name, lesson, grade) VALUES (?, ?, ?)');
        achievements.forEach((ach, idx) => {
            stmt.run(ach, 'Fen Bilimleri', 8); // 8. sınıf örneği
        });
        stmt.finalize();
    });
    db.close();
}

// Ana akış
(async () => {
    const achievements = await extractAchievementsFromPDF(PDF_PATH);
    console.log('Kazanımlar:', achievements);
    insertAchievementsToDB(achievements, DB_PATH);
    console.log('Veritabanına eklendi.');
})();
