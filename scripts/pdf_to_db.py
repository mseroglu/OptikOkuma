import sqlite3
import re
from PyPDF2 import PdfReader

PDF_PATH = 'd:/ReactProjects/OptikOkuma/src/utils/fen_bilimler_kazanim.pdf'
DB_PATH = 'd:/ReactProjects/OptikOkuma/src/services/okuma.db'

# PDF'ten kazanım verilerini çıkar
def extract_achievements_from_pdf(pdf_path):
    reader = PdfReader(pdf_path)
    text = ''
    for page in reader.pages:
        page_text = page.extract_text()
        if page_text:
            text += page_text + '\n'
    with open('d:/ReactProjects/OptikOkuma/scripts/pdf_text_dump.txt', 'w', encoding='utf-8') as f:
        f.write(text)
    print('PDF metni pdf_text_dump.txt dosyasına kaydedildi.')
    # "Kazanım 1: ..." gibi satırları ayıkla
    achievements = re.findall(r'Kazanım\s*\d+\s*[:\-]\s*(.+)', text)
    return [a.strip() for a in achievements]

# Kazanımları veritabanına ekle
def insert_achievements_to_db(achievements, db_path):
    conn = sqlite3.connect(db_path)
    c = conn.cursor()
    c.execute('''CREATE TABLE IF NOT EXISTS achievements (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        lesson TEXT NOT NULL,
        grade INTEGER NOT NULL
    )''')
    for ach in achievements:
        c.execute('INSERT INTO achievements (name, lesson, grade) VALUES (?, ?, ?)', (ach, 'Fen Bilimleri', 8))
    conn.commit()
    conn.close()

if __name__ == '__main__':
    achievements = extract_achievements_from_pdf(PDF_PATH)
    print('Kazanımlar:', achievements)
    insert_achievements_to_db(achievements, DB_PATH)
    print('Veritabanına eklendi.')
