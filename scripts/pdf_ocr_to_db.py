import sqlite3
import re
import pytesseract
from pdf2image import convert_from_path
from PIL import Image

PDF_PATH = 'd:/ReactProjects/OptikOkuma/src/utils/fen_bilimler_kazanim.pdf'
DB_PATH = 'd:/ReactProjects/OptikOkuma/src/services/okuma.db'

# PDF'i görsellere çevir ve OCR ile metin çıkar
def extract_text_from_pdf(pdf_path):
    images = convert_from_path(pdf_path)
    text = ''
    for i, img in enumerate(images):
        page_text = pytesseract.image_to_string(img, lang='tur')
        text += page_text + '\n'
        print(f'Sayfa {i+1} OCR tamamlandı.')
    with open('d:/ReactProjects/OptikOkuma/scripts/pdf_ocr_text_dump.txt', 'w', encoding='utf-8') as f:
        f.write(text)
    return text

# Kazanımları ayıkla ve veritabanına ekle
def extract_and_insert_achievements(text, db_path):
    achievements = re.findall(r'Kazan[ıi]m\s*\d+\s*[:\-]\s*(.+)', text)
    conn = sqlite3.connect(db_path)
    c = conn.cursor()
    c.execute('''CREATE TABLE IF NOT EXISTS achievements (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        lesson TEXT NOT NULL,
        grade INTEGER NOT NULL
    )''')
    for ach in achievements:
        c.execute('INSERT INTO achievements (name, lesson, grade) VALUES (?, ?, ?)', (ach.strip(), 'Fen Bilimleri', 8))
    conn.commit()
    conn.close()
    print(f'{len(achievements)} kazanım veritabanına eklendi.')

if __name__ == '__main__':
    text = extract_text_from_pdf(PDF_PATH)
    extract_and_insert_achievements(text, DB_PATH)
