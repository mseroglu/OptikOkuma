-- Kazanımlar tablosu
CREATE TABLE IF NOT EXISTS achievements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    lesson TEXT NOT NULL,
    grade INTEGER NOT NULL
);

-- Sorular tablosu
CREATE TABLE IF NOT EXISTS questions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    text TEXT NOT NULL,
    achievement_id INTEGER NOT NULL,
    FOREIGN KEY (achievement_id) REFERENCES achievements(id)
);

-- Öğrenci cevapları tablosu
CREATE TABLE IF NOT EXISTS student_answers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    question_id INTEGER NOT NULL,
    is_correct INTEGER NOT NULL, -- 0: yanlış, 1: doğru
    FOREIGN KEY (question_id) REFERENCES questions(id)
);

-- Örnek veri ekleme
INSERT INTO achievements (name, lesson, grade) VALUES ('Madde ve Özellikleri', 'Fen Bilimleri', 8);
INSERT INTO achievements (name, lesson, grade) VALUES ('Enerji Dönüşümleri', 'Fen Bilimleri', 8);

INSERT INTO questions (text, achievement_id) VALUES ('Su hangi sıcaklıkta kaynar?', 1);
INSERT INTO questions (text, achievement_id) VALUES ('Enerji dönüşümü nedir?', 2);

INSERT INTO student_answers (student_id, question_id, is_correct) VALUES (101, 1, 0);
INSERT INTO student_answers (student_id, question_id, is_correct) VALUES (101, 2, 1);

-- Yanlış yapılan kazanımların raporu için örnek sorgu
SELECT a.name AS kazanım, COUNT(sa.id) AS yanlis_sayisi
FROM student_answers sa
JOIN questions q ON sa.question_id = q.id
JOIN achievements a ON q.achievement_id = a.id
WHERE sa.is_correct = 0
GROUP BY a.id;
