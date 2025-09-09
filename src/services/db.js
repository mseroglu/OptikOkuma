import * as SQLite from 'expo-sqlite';

export const db = SQLite.openDatabase('okuma.db');

export function initializeDatabase() {
  db.transaction(tx => {
    // Okullar
    tx.executeSql(`CREATE TABLE IF NOT EXISTS schools (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL
    );`);
    // Sınıflar
    tx.executeSql(`CREATE TABLE IF NOT EXISTS classes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      grade INTEGER NOT NULL,
      school_id INTEGER NOT NULL,
      FOREIGN KEY (school_id) REFERENCES schools(id)
    );`);
    // Öğrenciler
    tx.executeSql(`CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      class_id INTEGER NOT NULL,
      FOREIGN KEY (class_id) REFERENCES classes(id)
    );`);
    // Sınavlar
    tx.executeSql(`CREATE TABLE IF NOT EXISTS exams (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      lesson TEXT NOT NULL,
      grade INTEGER NOT NULL,
      class_id INTEGER NOT NULL,
      date TEXT,
      FOREIGN KEY (class_id) REFERENCES classes(id)
    );`);
    // Kazanımlar
    tx.executeSql(`CREATE TABLE IF NOT EXISTS achievements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      lesson TEXT NOT NULL,
      grade INTEGER NOT NULL
    );`);
    // Sorular
    tx.executeSql(`CREATE TABLE IF NOT EXISTS questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      text TEXT NOT NULL,
      achievement_id INTEGER NOT NULL,
      FOREIGN KEY (achievement_id) REFERENCES achievements(id)
    );`);
    // Sınav-soru eşleştirme
    tx.executeSql(`CREATE TABLE IF NOT EXISTS exam_questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      exam_id INTEGER NOT NULL,
      question_id INTEGER NOT NULL,
      FOREIGN KEY (exam_id) REFERENCES exams(id),
      FOREIGN KEY (question_id) REFERENCES questions(id)
    );`);
    // Öğrenci cevapları
    tx.executeSql(`CREATE TABLE IF NOT EXISTS student_answers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      exam_id INTEGER NOT NULL,
      question_id INTEGER NOT NULL,
      is_correct INTEGER NOT NULL,
      FOREIGN KEY (student_id) REFERENCES students(id),
      FOREIGN KEY (exam_id) REFERENCES exams(id),
      FOREIGN KEY (question_id) REFERENCES questions(id)
    );`);
    // Örnek veri
    tx.executeSql(`INSERT INTO schools (name) VALUES ('Örnek Ortaokul');`);
    tx.executeSql(`INSERT INTO classes (name, grade, school_id) VALUES ('8-A', 8, 1);`);
    tx.executeSql(`INSERT INTO students (name, class_id) VALUES ('Ali Veli', 1);`);
    tx.executeSql(`INSERT INTO exams (name, lesson, grade, class_id, date) VALUES ('Fen Bilimleri 1. Sınav', 'Fen Bilimleri', 8, 1, '2025-09-10');`);
    tx.executeSql(`INSERT INTO achievements (name, lesson, grade) VALUES ('Madde ve Özellikleri', 'Fen Bilimleri', 8);`);
    tx.executeSql(`INSERT INTO achievements (name, lesson, grade) VALUES ('Enerji Dönüşümleri', 'Fen Bilimleri', 8);`);
    tx.executeSql(`INSERT INTO questions (text, achievement_id) VALUES ('Su hangi sıcaklıkta kaynar?', 1);`);
    tx.executeSql(`INSERT INTO questions (text, achievement_id) VALUES ('Enerji dönüşümü nedir?', 2);`);
    tx.executeSql(`INSERT INTO exam_questions (exam_id, question_id) VALUES (1, 1);`);
    tx.executeSql(`INSERT INTO exam_questions (exam_id, question_id) VALUES (1, 2);`);
    tx.executeSql(`INSERT INTO student_answers (student_id, exam_id, question_id, is_correct) VALUES (1, 1, 1, 0);`);
    tx.executeSql(`INSERT INTO student_answers (student_id, exam_id, question_id, is_correct) VALUES (1, 1, 2, 1);`);
  },
  (err) => { console.log('DB Error:', err); },
  () => { console.log('Veritabanı başarıyla oluşturuldu ve örnek veriler eklendi.'); }
  );
}
import * as SQLite from 'expo-sqlite';

let databaseInstance;

export function getDatabase() {
  if (!databaseInstance) {
    databaseInstance = SQLite.openDatabaseSync('optik.db');
  }
  return databaseInstance;
}

export function executeSqlAsync(db, sql, params = []) {
  try {
    const result = db.execSync(sql, params);
    return { rows: { _array: result } };
  } catch (error) {
    throw error;
  }
}

export async function initializeDatabase() {
  const db = getDatabase();
  
  db.execSync(`
    CREATE TABLE IF NOT EXISTS answer_keys (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      exam_name TEXT NOT NULL,
      num_questions INTEGER NOT NULL,
      key_json TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
  `);

  db.execSync(`
    CREATE TABLE IF NOT EXISTS student_scans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id TEXT NOT NULL,
      exam_name TEXT NOT NULL,
      answers_json TEXT NOT NULL,
      captured_image_uri TEXT,
      created_at INTEGER NOT NULL
    );
  `);

  // Öğrenci tablosu - 4 basamaklı numara, ad, soyad, sınıf, şube
  db.execSync(`
    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_number TEXT NOT NULL UNIQUE,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      class_name TEXT NOT NULL,
      section TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
  `);
}

export async function insertAnswerKey(examName, numQuestions, keyArray) {
  const db = getDatabase();
  const createdAt = Date.now();
  const keyJson = JSON.stringify(keyArray);
  db.runSync(
    'INSERT INTO answer_keys (exam_name, num_questions, key_json, created_at) VALUES (?, ?, ?, ?)',
    [examName, numQuestions, keyJson, createdAt]
  );
}

export async function listAnswerKeys() {
  const db = getDatabase();
  const result = db.getAllSync('SELECT * FROM answer_keys ORDER BY created_at DESC');
  return result || [];
}

export async function getAnswerKeyByExamName(examName) {
  const db = getDatabase();
  const result = db.getFirstSync('SELECT * FROM answer_keys WHERE exam_name = ? LIMIT 1', [examName]);
  return result || null;
}

export async function insertStudentScan(studentId, examName, answersArray, imageUri) {
  const db = getDatabase();
  const createdAt = Date.now();
  const answersJson = JSON.stringify(answersArray);
  db.runSync(
    'INSERT INTO student_scans (student_id, exam_name, answers_json, captured_image_uri, created_at) VALUES (?, ?, ?, ?, ?)',
    [studentId, examName, answersJson, imageUri || null, createdAt]
  );
}

export async function listStudentScansByExam(examName) {
  const db = getDatabase();
  const result = db.getAllSync('SELECT * FROM student_scans WHERE exam_name = ? ORDER BY created_at DESC', [examName]);
  return result || [];
}

export function compareAnswers(referenceKeyArray, studentAnswersArray) {
  const wrongIndexes = [];
  const count = Math.min(referenceKeyArray.length, studentAnswersArray.length);
  for (let i = 0; i < count; i += 1) {
    if (referenceKeyArray[i] !== studentAnswersArray[i]) {
      wrongIndexes.push(i);
    }
  }
  return wrongIndexes;
}

// Öğrenci yönetimi fonksiyonları

// Öğrenci ekleme
export async function insertStudent(studentNumber, firstName, lastName, className, section) {
  const db = getDatabase();
  const now = Date.now();
  
  // 4 basamaklı numara kontrolü
  if (!studentNumber || studentNumber.length !== 4 || !/^\d{4}$/.test(studentNumber)) {
    throw new Error('Öğrenci numarası 4 basamaklı olmalıdır');
  }
  
  try {
    db.runSync(
      'INSERT INTO students (student_number, first_name, last_name, class_name, section, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [studentNumber, firstName.trim(), lastName.trim(), className.trim(), section.trim(), now, now]
    );
  } catch (error) {
    if (error.message.includes('UNIQUE constraint failed')) {
      throw new Error('Bu öğrenci numarası zaten kayıtlı');
    }
    throw error;
  }
}

// Öğrenci güncelleme
export async function updateStudent(id, studentNumber, firstName, lastName, className, section) {
  const db = getDatabase();
  const now = Date.now();
  
  // 4 basamaklı numara kontrolü
  if (!studentNumber || studentNumber.length !== 4 || !/^\d{4}$/.test(studentNumber)) {
    throw new Error('Öğrenci numarası 4 basamaklı olmalıdır');
  }
  
  try {
    const result = db.runSync(
      'UPDATE students SET student_number = ?, first_name = ?, last_name = ?, class_name = ?, section = ?, updated_at = ? WHERE id = ?',
      [studentNumber, firstName.trim(), lastName.trim(), className.trim(), section.trim(), now, id]
    );
    
    if (result.changes === 0) {
      throw new Error('Öğrenci bulunamadı');
    }
  } catch (error) {
    if (error.message.includes('UNIQUE constraint failed')) {
      throw new Error('Bu öğrenci numarası başka bir öğrenci tarafından kullanılıyor');
    }
    throw error;
  }
}

// Öğrenci silme
export async function deleteStudent(id) {
  const db = getDatabase();
  const result = db.runSync('DELETE FROM students WHERE id = ?', [id]);
  
  if (result.changes === 0) {
    throw new Error('Öğrenci bulunamadı');
  }
}

// Tüm öğrencileri listeleme
export async function listStudents() {
  const db = getDatabase();
  const result = db.getAllSync('SELECT * FROM students ORDER BY class_name, section, student_number');
  return result || [];
}

// Sınıfa göre öğrenci listeleme
export async function listStudentsByClass(className, section = null) {
  const db = getDatabase();
  
  if (section) {
    const result = db.getAllSync(
      'SELECT * FROM students WHERE class_name = ? AND section = ? ORDER BY student_number',
      [className, section]
    );
    return result || [];
  } else {
    const result = db.getAllSync(
      'SELECT * FROM students WHERE class_name = ? ORDER BY section, student_number',
      [className]
    );
    return result || [];
  }
}

// Öğrenci numarasına göre öğrenci bulma
export async function getStudentByNumber(studentNumber) {
  const db = getDatabase();
  const result = db.getFirstSync('SELECT * FROM students WHERE student_number = ? LIMIT 1', [studentNumber]);
  return result || null;
}

// ID'ye göre öğrenci bulma
export async function getStudentById(id) {
  const db = getDatabase();
  const result = db.getFirstSync('SELECT * FROM students WHERE id = ? LIMIT 1', [id]);
  return result || null;
}

// Sınıf ve şube listesi
export async function getClassSections() {
  const db = getDatabase();
  const result = db.getAllSync(
    'SELECT DISTINCT class_name, section FROM students ORDER BY class_name, section'
  );
  return result || [];
}

// Öğrenci istatistikleri
export async function getStudentStats() {
  const db = getDatabase();
  
  const totalStudents = db.getFirstSync('SELECT COUNT(*) as count FROM students')?.count || 0;
  
  const classCounts = db.getAllSync(
    'SELECT class_name, section, COUNT(*) as count FROM students GROUP BY class_name, section ORDER BY class_name, section'
  );
  
  return {
    totalStudents,
    classCounts: classCounts || []
  };
}


