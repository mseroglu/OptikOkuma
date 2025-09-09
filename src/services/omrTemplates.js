import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';

// OMR Form şablonu oluşturucu - İdeal Optik Şablonu kullanan
export class OMRTemplateGenerator {
  
  // İdeal Optik şablonu boyutları ve koordinatları
  static TEMPLATE_IMAGE_PATH = '../../../assets/img/ideal optik.png';
  static FORM_WIDTH = 794;  // pixels
  static FORM_HEIGHT = 1123; // pixels
  static MARGIN = 50;
  static FRAME_THICKNESS = 4;
  
  // İdeal Optik şablonuna göre güncellenmiş koordinatlar
  // Bu koordinatlar gerçek şablonunuza göre ayarlanmalıdır
  static FRAME_MARKERS = {
    TOP_LEFT: { x: 20, y: 20, size: 15 },
    TOP_RIGHT: { x: 774, y: 20, size: 15 },
    BOTTOM_LEFT: { x: 20, y: 1103, size: 15 },
    BOTTOM_RIGHT: { x: 774, y: 1103, size: 15 }
  };
  
  // İdeal Optik şablonundaki öğrenci numarası alanı koordinatları
  static STUDENT_ID_AREA = {
    x: 100,
    y: 100,
    width: 200,
    height: 120,
    digits: 4,
    options: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
  };
  
  // İdeal Optik şablonundaki soru alanları
  static QUESTION_AREAS = {
    10: {
      startX: 100,
      startY: 250,
      questionWidth: 300,
      questionHeight: 40,
      choiceWidth: 50,
      choiceHeight: 30,
      columns: 1,
      questionsPerColumn: 10
    },
    20: {
      startX: 100,
      startY: 250,
      questionWidth: 250,
      questionHeight: 35,
      choiceWidth: 45,
      choiceHeight: 25,
      columns: 2,
      questionsPerColumn: 10,
      columnSpacing: 300
    }
  };

  /**
   * İdeal Optik şablonunu kullanan HTML içeriği oluşturur
   */
  static async generateIdealOptikHTMLTemplate(questionCount, examName = 'Sınav', examDate = new Date().toLocaleDateString('tr-TR')) {
    try {
      // Basit text-based template oluştur (daha güvenilir)
      return this.generateHTMLTemplate(questionCount, examName, examDate);
    } catch (error) {
      console.error('İdeal Optik HTML template oluşturma hatası:', error);
      // Fallback olarak standart template kullan
      return this.generateHTMLTemplate(questionCount, examName, examDate);
    }
  }
  static generateHTMLTemplate(questionCount, examName = 'Sınav', examDate = new Date().toLocaleDateString('tr-TR')) {
    const config = this.QUESTION_AREAS[questionCount];
    if (!config) {
      throw new Error(`Desteklenmeyen soru sayısı: ${questionCount}`);
    }

    const htmlContent = `
    <!DOCTYPE html>
    <html lang="tr">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>OMR Şablon - ${examName}</title>
        <style>
            @page {
                size: A4;
                margin: 10mm;
            }
            
            body {
                font-family: Arial, sans-serif;
                margin: 0;
                padding: 0;
                background: white;
                position: relative;
                width: 210mm;
                height: 297mm;
            }
            
            .form-container {
                width: 100%;
                height: 100%;
                position: relative;
                border: 3px solid black;
                box-sizing: border-box;
                padding: 15mm;
            }
            
            /* Köşe işaretleri */
            .corner-marker {
                position: absolute;
                width: 6mm;
                height: 6mm;
                background: black;
            }
            
            .corner-top-left { top: 5mm; left: 5mm; }
            .corner-top-right { top: 5mm; right: 5mm; }
            .corner-bottom-left { bottom: 5mm; left: 5mm; }
            .corner-bottom-right { bottom: 5mm; right: 5mm; }
            
            .corner-line {
                position: absolute;
                background: black;
            }
            
            .corner-line-h { height: 2px; width: 10mm; }
            .corner-line-v { width: 2px; height: 10mm; }
            
            .corner-top-left-h { top: 8mm; left: 12mm; }
            .corner-top-left-v { top: 12mm; left: 8mm; }
            .corner-top-right-h { top: 8mm; right: 12mm; }
            .corner-top-right-v { top: 12mm; right: 8mm; }
            .corner-bottom-left-h { bottom: 8mm; left: 12mm; }
            .corner-bottom-left-v { bottom: 12mm; left: 8mm; }
            .corner-bottom-right-h { bottom: 8mm; right: 12mm; }
            .corner-bottom-right-v { bottom: 12mm; right: 8mm; }
            
            .header {
                text-align: center;
                margin-bottom: 20px;
                border-bottom: 2px solid black;
                padding-bottom: 10px;
            }
            
            .title {
                font-size: 24px;
                font-weight: bold;
                margin: 0 0 5px 0;
            }
            
            .subtitle {
                font-size: 14px;
                margin: 0;
                color: #333;
            }
            
            .student-id-section {
                margin: 20px 0;
                border: 2px solid black;
                padding: 10px;
                display: inline-block;
            }
            
            .student-id-title {
                font-weight: bold;
                margin-bottom: 10px;
                font-size: 12px;
            }
            
            .student-id-grid {
                display: flex;
                gap: 0;
            }
            
            .digit-column {
                flex: 1;
                border-right: 1px solid black;
                text-align: center;
                padding: 5px;
            }
            
            .digit-column:last-child {
                border-right: none;
            }
            
            .digit-header {
                font-size: 10px;
                font-weight: bold;
                margin-bottom: 5px;
                border-bottom: 1px solid #ccc;
                padding-bottom: 3px;
            }
            
            .digit-option {
                display: flex;
                align-items: center;
                justify-content: space-between;
                padding: 3px 5px;
                border-bottom: 1px solid #eee;
                font-size: 11px;
            }
            
            .bubble {
                width: 12px;
                height: 12px;
                border: 2px solid black;
                border-radius: 50%;
                display: inline-block;
            }
            
            .questions-section {
                margin-top: 20px;
            }
            
            .questions-title {
                font-weight: bold;
                font-size: 14px;
                margin-bottom: 15px;
            }
            
            .questions-grid {
                display: flex;
                gap: 30px;
            }
            
            .questions-column {
                flex: 1;
            }
            
            .question-row {
                display: flex;
                align-items: center;
                margin-bottom: 8px;
                padding: 5px 0;
                border-bottom: 1px solid #ddd;
            }
            
            .question-number {
                width: 25px;
                font-weight: bold;
                font-size: 12px;
            }
            
            .question-choices {
                display: flex;
                gap: 15px;
                margin-left: 10px;
            }
            
            .choice {
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 3px;
            }
            
            .choice-letter {
                font-size: 11px;
                font-weight: bold;
            }
            
            .choice-bubble {
                width: 14px;
                height: 14px;
                border: 2px solid black;
                border-radius: 50%;
            }
            
            .instructions {
                position: absolute;
                bottom: 30mm;
                left: 15mm;
                right: 15mm;
                font-size: 11px;
            }
            
            .instructions-title {
                font-weight: bold;
                margin-bottom: 10px;
            }
            
            .instruction-list {
                display: flex;
                justify-content: space-between;
            }
            
            .instruction-column {
                flex: 1;
            }
            
            .instruction-item {
                margin-bottom: 5px;
            }
            
            .example {
                display: flex;
                align-items: center;
                gap: 10px;
                margin-top: 10px;
            }
            
            .example-correct .bubble {
                background: black;
            }
        </style>
    </head>
    <body>
        <div class="form-container">
            <!-- Köşe işaretleri -->
            <div class="corner-marker corner-top-left"></div>
            <div class="corner-marker corner-top-right"></div>
            <div class="corner-marker corner-bottom-left"></div>
            <div class="corner-marker corner-bottom-right"></div>
            
            <!-- Köşe çizgileri -->
            <div class="corner-line corner-line-h corner-top-left-h"></div>
            <div class="corner-line corner-line-v corner-top-left-v"></div>
            <div class="corner-line corner-line-h corner-top-right-h"></div>
            <div class="corner-line corner-line-v corner-top-right-v"></div>
            <div class="corner-line corner-line-h corner-bottom-left-h"></div>
            <div class="corner-line corner-line-v corner-bottom-left-v"></div>
            <div class="corner-line corner-line-h corner-bottom-right-h"></div>
            <div class="corner-line corner-line-v corner-bottom-right-v"></div>
            
            <!-- Başlık -->
            <div class="header">
                <h1 class="title">${examName}</h1>
                <p class="subtitle">OMR Cevap Formu - ${questionCount} Soru</p>
                <p class="subtitle">Tarih: ${examDate}</p>
            </div>
            
            <!-- Öğrenci Numarası Alanı -->
            <div class="student-id-section">
                <div class="student-id-title">ÖĞRENCI NUMARASI (4 basamak):</div>
                <div class="student-id-grid">
                    ${this.generateStudentIdHTML()}
                </div>
            </div>
            
            <!-- Sorular Alanı -->
            <div class="questions-section">
                <div class="questions-title">CEVAPLAR:</div>
                <div class="questions-grid">
                    ${this.generateQuestionsHTML(questionCount)}
                </div>
            </div>
            
            <!-- Talimatlar -->
            <div class="instructions">
                <div class="instructions-title">DOLDURMA TALİMATLARI:</div>
                <div class="instruction-list">
                    <div class="instruction-column">
                        <div class="instruction-item">1. Sadece kurşun kalem kullanın</div>
                        <div class="instruction-item">2. Daireleri tamamen karartın</div>
                        <div class="instruction-item">3. Silgi kullanırken formu yırtmayın</div>
                        <div class="instruction-item">4. Her soru için tek seçenek işaretleyin</div>
                    </div>
                    <div class="instruction-column">
                        <div class="example">
                            <span>DOĞRU DOLDURMA:</span>
                            <div class="example-correct"><div class="bubble"></div></div>
                        </div>
                        <div class="example">
                            <span>YANLIŞ DOLDURMA:</span>
                            <div><div class="bubble"></div></div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </body>
    </html>
    `;

    return htmlContent;
  }

  /**
   * Öğrenci numarası HTML'i oluşturur
   */
  static generateStudentIdHTML() {
    const { digits, options } = this.STUDENT_ID_AREA;
    let html = '';
    
    for (let digit = 0; digit < digits; digit++) {
      html += `
        <div class="digit-column">
          <div class="digit-header">${digit + 1}. Basamak</div>
      `;
      
      for (let option = 0; option < options.length; option++) {
        html += `
          <div class="digit-option">
            <span>${options[option]}</span>
            <div class="bubble"></div>
          </div>
        `;
      }
      
      html += '</div>';
    }
    
    return html;
  }

  /**
   * Sorular HTML'i oluşturur
   */
  static generateQuestionsHTML(questionCount) {
    const config = this.QUESTION_AREAS[questionCount];
    const choices = ['A', 'B', 'C', 'D', 'E'];
    let html = '';
    
    for (let col = 0; col < config.columns; col++) {
      html += '<div class="questions-column">';
      
      for (let qInCol = 0; qInCol < config.questionsPerColumn; qInCol++) {
        const questionNum = (col * config.questionsPerColumn) + qInCol + 1;
        if (questionNum > questionCount) break;
        
        html += `
          <div class="question-row">
            <div class="question-number">${questionNum}.</div>
            <div class="question-choices">
        `;
        
        for (let i = 0; i < choices.length; i++) {
          html += `
            <div class="choice">
              <div class="choice-letter">${choices[i]}</div>
              <div class="choice-bubble"></div>
            </div>
          `;
        }
        
        html += '</div></div>';
      }
      
      html += '</div>';
    }
    
    return html;
  }

  /**
   * SVG şablonu oluşturur (legacy method)
   */
  static generateTemplate(questionCount, examName = 'Sınav', examDate = new Date().toLocaleDateString('tr-TR')) {
    const config = this.QUESTION_AREAS[questionCount];
    if (!config) {
      throw new Error(`Desteklenmeyen soru sayısı: ${questionCount}`);
    }

    const svgContent = `
      <svg width="${this.FORM_WIDTH}" height="${this.FORM_HEIGHT}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <style>
            .frame { fill: none; stroke: black; stroke-width: ${this.FRAME_THICKNESS}; }
            .marker { fill: black; }
            .title { font-family: Arial, sans-serif; font-size: 24px; font-weight: bold; text-anchor: middle; }
            .subtitle { font-family: Arial, sans-serif; font-size: 14px; text-anchor: middle; }
            .label { font-family: Arial, sans-serif; font-size: 12px; font-weight: bold; }
            .number { font-family: Arial, sans-serif; font-size: 10px; text-anchor: middle; }
            .choice { font-family: Arial, sans-serif; font-size: 12px; font-weight: bold; text-anchor: middle; }
            .bubble { fill: none; stroke: black; stroke-width: 1.5; }
            .grid { fill: none; stroke: #ccc; stroke-width: 0.5; }
          </style>
        </defs>
        
        ${this.generateFrame()}
        ${this.generateHeader(examName, examDate, questionCount)}
        ${this.generateStudentIdArea()}
        ${this.generateQuestionAreas(questionCount)}
        ${this.generateInstructions()}
      </svg>
    `;

    return svgContent;
  }

  /**
   * Çerçeve ve köşe işaretlerini oluşturur
   */
  static generateFrame() {
    const { TOP_LEFT, TOP_RIGHT, BOTTOM_LEFT, BOTTOM_RIGHT } = this.FRAME_MARKERS;
    
    return `
      <!-- Ana çerçeve -->
      <rect x="${this.MARGIN}" y="${this.MARGIN}" 
            width="${this.FORM_WIDTH - 2 * this.MARGIN}" 
            height="${this.FORM_HEIGHT - 2 * this.MARGIN}" 
            class="frame"/>
      
      <!-- Köşe işaretleri (frame detection için) -->
      <rect x="${TOP_LEFT.x}" y="${TOP_LEFT.y}" width="${TOP_LEFT.size}" height="${TOP_LEFT.size}" class="marker"/>
      <rect x="${TOP_RIGHT.x}" y="${TOP_RIGHT.y}" width="${TOP_RIGHT.size}" height="${TOP_RIGHT.size}" class="marker"/>
      <rect x="${BOTTOM_LEFT.x}" y="${BOTTOM_LEFT.y}" width="${BOTTOM_LEFT.size}" height="${BOTTOM_LEFT.size}" class="marker"/>
      <rect x="${BOTTOM_RIGHT.x}" y="${BOTTOM_RIGHT.y}" width="${BOTTOM_RIGHT.size}" height="${BOTTOM_RIGHT.size}" class="marker"/>
      
      <!-- Köşe işaret çizgileri -->
      <line x1="${TOP_LEFT.x + TOP_LEFT.size}" y1="${TOP_LEFT.y + TOP_LEFT.size/2}" 
            x2="${TOP_LEFT.x + TOP_LEFT.size + 10}" y2="${TOP_LEFT.y + TOP_LEFT.size/2}" stroke="black" stroke-width="2"/>
      <line x1="${TOP_LEFT.x + TOP_LEFT.size/2}" y1="${TOP_LEFT.y + TOP_LEFT.size}" 
            x2="${TOP_LEFT.x + TOP_LEFT.size/2}" y2="${TOP_LEFT.y + TOP_LEFT.size + 10}" stroke="black" stroke-width="2"/>
            
      <line x1="${TOP_RIGHT.x}" y1="${TOP_RIGHT.y + TOP_RIGHT.size/2}" 
            x2="${TOP_RIGHT.x - 10}" y2="${TOP_RIGHT.y + TOP_RIGHT.size/2}" stroke="black" stroke-width="2"/>
      <line x1="${TOP_RIGHT.x + TOP_RIGHT.size/2}" y1="${TOP_RIGHT.y + TOP_RIGHT.size}" 
            x2="${TOP_RIGHT.x + TOP_RIGHT.size/2}" y2="${TOP_RIGHT.y + TOP_RIGHT.size + 10}" stroke="black" stroke-width="2"/>
            
      <line x1="${BOTTOM_LEFT.x + BOTTOM_LEFT.size}" y1="${BOTTOM_LEFT.y + BOTTOM_LEFT.size/2}" 
            x2="${BOTTOM_LEFT.x + BOTTOM_LEFT.size + 10}" y2="${BOTTOM_LEFT.y + BOTTOM_LEFT.size/2}" stroke="black" stroke-width="2"/>
      <line x1="${BOTTOM_LEFT.x + BOTTOM_LEFT.size/2}" y1="${BOTTOM_LEFT.y}" 
            x2="${BOTTOM_LEFT.x + BOTTOM_LEFT.size/2}" y2="${BOTTOM_LEFT.y - 10}" stroke="black" stroke-width="2"/>
            
      <line x1="${BOTTOM_RIGHT.x}" y1="${BOTTOM_RIGHT.y + BOTTOM_RIGHT.size/2}" 
            x2="${BOTTOM_RIGHT.x - 10}" y2="${BOTTOM_RIGHT.y + BOTTOM_RIGHT.size/2}" stroke="black" stroke-width="2"/>
      <line x1="${BOTTOM_RIGHT.x + BOTTOM_RIGHT.size/2}" y1="${BOTTOM_RIGHT.y}" 
            x2="${BOTTOM_RIGHT.x + BOTTOM_RIGHT.size/2}" y2="${BOTTOM_RIGHT.y - 10}" stroke="black" stroke-width="2"/>
    `;
  }

  /**
   * Başlık alanını oluşturur
   */
  static generateHeader(examName, examDate, questionCount) {
    return `
      <!-- Başlık -->
      <text x="${this.FORM_WIDTH/2}" y="80" class="title">${examName}</text>
      <text x="${this.FORM_WIDTH/2}" y="100" class="subtitle">OMR Cevap Formu - ${questionCount} Soru</text>
      <text x="${this.FORM_WIDTH/2}" y="115" class="subtitle">Tarih: ${examDate}</text>
      
      <!-- Ayırıcı çizgi -->
      <line x1="${this.MARGIN + 20}" y1="130" x2="${this.FORM_WIDTH - this.MARGIN - 20}" y2="130" 
            stroke="black" stroke-width="1"/>
    `;
  }

  /**
   * Öğrenci numarası kodlama alanını oluşturur
   */
  static generateStudentIdArea() {
    const { x, y, width, height, digits, options } = this.STUDENT_ID_AREA;
    const digitWidth = width / digits;
    const optionHeight = height / options.length;
    
    let studentIdSvg = `
      <!-- Öğrenci Numarası Alanı -->
      <text x="${x}" y="${y - 10}" class="label">ÖĞRENCI NUMARASI (4 basamak):</text>
      <rect x="${x}" y="${y}" width="${width}" height="${height}" class="frame"/>
    `;
    
    // Her basamak için
    for (let digit = 0; digit < digits; digit++) {
      const digitX = x + (digit * digitWidth);
      
      // Basamak başlığı
      studentIdSvg += `
        <text x="${digitX + digitWidth/2}" y="${y - 20}" class="number">${digit + 1}. Basamak</text>
        <line x1="${digitX}" y1="${y}" x2="${digitX}" y2="${y + height}" stroke="black" stroke-width="1"/>
      `;
      
      // Her rakam seçeneği için
      for (let option = 0; option < options.length; option++) {
        const optionY = y + (option * optionHeight);
        const bubbleX = digitX + digitWidth/2 - 8;
        const bubbleY = optionY + optionHeight/2 - 8;
        
        studentIdSvg += `
          <text x="${digitX + 5}" y="${optionY + optionHeight/2 + 4}" class="choice">${options[option]}</text>
          <circle cx="${bubbleX + 8}" cy="${bubbleY + 8}" r="8" class="bubble"/>
          <line x1="${digitX}" y1="${optionY}" x2="${digitX + digitWidth}" y2="${optionY}" class="grid"/>
        `;
      }
    }
    
    return studentIdSvg;
  }

  /**
   * Soru alanlarını oluşturur
   */
  static generateQuestionAreas(questionCount) {
    const config = this.QUESTION_AREAS[questionCount];
    const choices = ['A', 'B', 'C', 'D', 'E'];
    let questionsSvg = `
      <!-- Sorular Alanı -->
      <text x="${config.startX}" y="${config.startY - 20}" class="label">CEVAPLAR:</text>
    `;
    
    for (let col = 0; col < config.columns; col++) {
      const colX = config.startX + (col * (config.questionWidth + config.columnSpacing));
      
      for (let qInCol = 0; qInCol < config.questionsPerColumn; qInCol++) {
        const questionNum = (col * config.questionsPerColumn) + qInCol + 1;
        if (questionNum > questionCount) break;
        
        const questionY = config.startY + (qInCol * config.questionHeight);
        
        // Soru numarası
        questionsSvg += `
          <text x="${colX}" y="${questionY + 20}" class="label">${questionNum}.</text>
        `;
        
        // Seçenekler
        for (let i = 0; i < choices.length; i++) {
          const choiceX = colX + 30 + (i * config.choiceWidth);
          const bubbleX = choiceX + config.choiceWidth/2 - 10;
          const bubbleY = questionY + config.choiceHeight/2 - 10;
          
          questionsSvg += `
            <text x="${choiceX + config.choiceWidth/2}" y="${questionY + 15}" class="choice">${choices[i]}</text>
            <circle cx="${bubbleX + 10}" cy="${bubbleY + 10}" r="10" class="bubble"/>
          `;
        }
        
        // Soru ayırıcı çizgi
        questionsSvg += `
          <line x1="${colX}" y1="${questionY + config.questionHeight - 5}" 
                x2="${colX + config.questionWidth}" y2="${questionY + config.questionHeight - 5}" 
                class="grid"/>
        `;
      }
    }
    
    return questionsSvg;
  }

  /**
   * Kullanım talimatlarını oluşturur
   */
  static generateInstructions() {
    const instructionY = this.FORM_HEIGHT - 150;
    
    return `
      <!-- Talimatlar -->
      <text x="${this.MARGIN + 20}" y="${instructionY}" class="label">DOLDURMAM TALİMATLARI:</text>
      <text x="${this.MARGIN + 20}" y="${instructionY + 20}" class="subtitle">1. Sadece kurşun kalem kullanın</text>
      <text x="${this.MARGIN + 20}" y="${instructionY + 35}" class="subtitle">2. Daireleri tamamen karartın</text>
      <text x="${this.MARGIN + 20}" y="${instructionY + 50}" class="subtitle">3. Silgi kullanırken formu yırtmayın</text>
      <text x="${this.MARGIN + 20}" y="${instructionY + 65}" class="subtitle">4. Her soru için tek seçenek işaretleyin</text>
      
      <!-- Örnek doldurma -->
      <text x="${this.MARGIN + 300}" y="${instructionY}" class="label">DOĞRU DOLDURMA:</text>
      <circle cx="${this.MARGIN + 350}" cy="${instructionY + 20}" r="10" class="marker"/>
      <text x="${this.MARGIN + 370}" y="${instructionY + 25}" class="subtitle">●</text>
      
      <text x="${this.MARGIN + 450}" y="${instructionY}" class="label">YANLIŞ DOLDURMA:</text>
      <circle cx="${this.MARGIN + 500}" cy="${instructionY + 20}" r="10" class="bubble"/>
      <text x="${this.MARGIN + 520}" y="${instructionY + 25}" class="subtitle">○</text>
    `;
  }

  /**
   * İdeal Optik şablonunu kullanarak PDF oluşturur
   */
  static async generateIdealOptikPDFTemplate(questionCount, examName = 'Sınav') {
    try {
      console.log('İdeal Optik PDF generation started for:', questionCount, 'questions', 'examName:', examName);
      
      // İdeal Optik HTML içeriğini oluştur
      const htmlContent = await this.generateIdealOptikHTMLTemplate(questionCount, examName);
      console.log('İdeal Optik HTML content generated, length:', htmlContent.length);
      
      // PDF oluştur
      const { uri } = await Print.printToFileAsync({
        html: htmlContent,
        base64: false,
        width: 595, // A4 width in points
        height: 842, // A4 height in points
        margins: {
          left: 0,
          right: 0,
          top: 0,
          bottom: 0
        }
      });
      
      console.log('İdeal Optik PDF generated successfully at:', uri);
      
      // Dosya varlığını kontrol et
      const fileInfo = await FileSystem.getInfoAsync(uri);
      if (!fileInfo.exists) {
        throw new Error('PDF file was not created properly');
      }
      
      return { success: true, uri };
      
    } catch (error) {
      console.error('İdeal Optik PDF generation error:', error);
      // Fallback olarak standart PDF oluşturmayı dene
      console.log('Falling back to standard PDF generation...');
      return await this.generatePDFTemplate(questionCount, examName);
    }
  }
  static async generatePDFTemplate(questionCount, examName = 'Sınav') {
    try {
      console.log('PDF generation started for:', questionCount, 'questions', 'examName:', examName);
      
      // Generate HTML content first
      const htmlContent = this.generateHTMLTemplate(questionCount, examName);
      console.log('HTML content generated, length:', htmlContent.length);
      
      // Check if Print is available
      if (!Print) {
        throw new Error('expo-print is not available');
      }
      
      console.log('Starting PDF generation with expo-print...');
      const { uri } = await Print.printToFileAsync({
        html: htmlContent,
        base64: false,
        width: 595, // A4 width in points
        height: 842, // A4 height in points
        margins: {
          left: 28,
          right: 28,
          top: 28,
          bottom: 28
        }
      });
      
      console.log('PDF generated successfully at:', uri);
      
      // Verify file exists
      const fileInfo = await FileSystem.getInfoAsync(uri);
      console.log('PDF file info:', fileInfo);
      
      if (!fileInfo.exists) {
        throw new Error('PDF file was not created properly');
      }
      
      return { success: true, uri };
      
    } catch (error) {
      console.error('PDF generation error details:', {
        message: error.message,
        stack: error.stack,
        questionCount,
        examName
      });
      return { success: false, error: error.message };
    }
  }

  /**
   * PDF şablonunu kaydeder ve paylaşır (İdeal Optik şablonu kullanarak)
   */
  static async savePDFTemplate(questionCount, examName = 'Sınav') {
    try {
      // İdeal Optik şablonunu kullanarak PDF oluştur
      const result = await this.generateIdealOptikPDFTemplate(questionCount, examName);
      
      if (!result.success) {
        return { success: false, error: result.error };
      }
      
      const fileName = `Ideal_Optik_${questionCount}_Questions_${examName.replace(/\s+/g, '_')}.pdf`;
      const destinationUri = FileSystem.documentDirectory + fileName;
      
      // PDF dosyasını kopyala
      await FileSystem.copyAsync({
        from: result.uri,
        to: destinationUri
      });
      
      console.log('İdeal Optik PDF saved to:', destinationUri);
      
      // Dosyayı paylaş
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(destinationUri, {
          mimeType: 'application/pdf',
          dialogTitle: 'İdeal Optik OMR Şablonu Kaydet'
        });
      }
      
      return { 
        success: true, 
        fileUri: destinationUri, 
        fileName,
        templateType: 'ideal-optik'
      };
      
    } catch (error) {
      console.error('İdeal Optik şablon kaydetme hatası:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * PDF önizlemesi için URI döndürür (İdeal Optik şablonu kullanarak)
   */
  static async previewPDFTemplate(questionCount, examName = 'Sınav') {
    try {
      console.log('İdeal Optik PDF preview oluşturuluyor:', questionCount, 'questions');
      
      // İdeal Optik şablonunu kullanarak PDF oluştur
      const result = await this.generateIdealOptikPDFTemplate(questionCount, examName);
      
      if (result.success) {
        return { 
          success: true, 
          uri: result.uri,
          templateType: 'ideal-optik'
        };
      } else {
        return { success: false, error: result.error };
      }
      
    } catch (error) {
      console.error('İdeal Optik PDF preview error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Basit metin önizlemesi oluşturur (fallback)
   */
  static generateTextPreview(questionCount, examName = 'Sınav') {
    const config = this.QUESTION_AREAS[questionCount];
    if (!config) {
      throw new Error(`Desteklenmeyen soru sayısı: ${questionCount}`);
    }

    let preview = `===== OMR ŞABLON ÖNİZLEMESİ =====\n\n`;
    preview += `Sınav Adı: ${examName}\n`;
    preview += `Soru Sayısı: ${questionCount}\n`;
    preview += `Tarih: ${new Date().toLocaleDateString('tr-TR')}\n\n`;
    
    preview += `ÖĞRENCI NUMARASI (4 basamak):\n`;
    for (let digit = 0; digit < 4; digit++) {
      preview += `${digit + 1}. Basamak: [0] [1] [2] [3] [4] [5] [6] [7] [8] [9]\n`;
    }
    
    preview += `\nCEVAPLAR:\n`;
    for (let i = 1; i <= questionCount; i++) {
      preview += `${i.toString().padStart(2, '0')}. [A] [B] [C] [D] [E]\n`;
    }
    
    preview += `\n===== ÖZELİKLER =====\n`;
    preview += `\u2022 4 basamaklı öğrenci numarası kodlama\n`;
    preview += `\u2022 Köşe işaretleri ile otomatik kırpma\n`;
    preview += `\u2022 Optimize edilmiş OMR bubble tasarımı\n`;
    preview += `\u2022 A4 boyutunda yazdırılabilir format\n`;
    
    return preview;
  }

  /**
   * İdeal Optik şablonunun gerçek koordinatlarını kalibre eder
   * Bu fonksiyon, gerçek şablon görüntüsüne göre koordinatları ayarlamak için kullanılır
   * 
   * KALIBRASYON TALIMATLARI:
   * 1. assets/img/ideal optik.png dosyanızı inceleyin
   * 2. Öğrenci numarası alanının piksel koordinatlarını ölçün
   * 3. Soru alanlarının başlangıç koordinatlarını ve boyutlarını ölçün
   * 4. Köşe işaretlerinin konumlarını belirleyin
   * 5. Aşağıdaki koordinatları gerçek şablonunuza göre güncelleyin
   */
  static calibrateIdealOptikCoordinates() {
    // İdeal Optik şablonunuza özel koordinatlar
    // Bu koordinatlar gerçek şablonunuza göre ayarlanmalıdır
    
    console.log('İdeal Optik koordinatları kalibre ediliyor...');
    
    // TODO: Gerçek şablonunuzun koordinatlarına göre bu değerleri güncelleyin
    this.STUDENT_ID_AREA = {
      x: 120,  // şablonunuzdaki öğrenci no alanının x koordinatı
      y: 180,  // şablonunuzdaki öğrenci no alanının y koordinatı
      width: 180,
      height: 100,
      digits: 4,
      options: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
    };
    
    // Soru alanlarını şablonunuza göre ayarlayın
    this.QUESTION_AREAS = {
      10: {
        startX: 100,    // İlk sorunun x koordinatı
        startY: 300,    // İlk sorunun y koordinatı
        questionWidth: 350,
        questionHeight: 35,
        choiceWidth: 60,
        choiceHeight: 30,
        columns: 1,
        questionsPerColumn: 10
      },
      20: {
        startX: 80,     // İlk sorunun x koordinatı
        startY: 300,    // İlk sorunun y koordinatı
        questionWidth: 280,
        questionHeight: 32,
        choiceWidth: 50,
        choiceHeight: 28,
        columns: 2,
        questionsPerColumn: 10,
        columnSpacing: 280  // Sütunlar arası mesafe
      }
    };
    
    // Çerçeve işaretlerini de şablonunuza göre ayarlayın
    this.FRAME_MARKERS = {
      TOP_LEFT: { x: 30, y: 30, size: 12 },
      TOP_RIGHT: { x: 764, y: 30, size: 12 },
      BOTTOM_LEFT: { x: 30, y: 1093, size: 12 },
      BOTTOM_RIGHT: { x: 764, y: 1093, size: 12 }
    };
    
    console.log('İdeal Optik koordinatları kalibre edildi');
  }
  /**
   * İdeal Optik şablonu bilgilerini döndürür
   */
  static getTemplateInfo() {
    return {
      templateName: 'İdeal Optik Şablonu',
      templatePath: 'assets/img/ideal optik.png',
      version: '1.0.0',
      supportedQuestions: [10, 20],
      features: [
        '4 basamaklı öğrenci numarası kodlama',
        'Köşe işaretleri ile otomatik kırpma',
        'Optimize edilmiş OMR bubble tasarımı',
        'A4 boyutunda yazdırılabilir format',
        'Frame detection destekli'
      ],
      calibrationRequired: true,
      calibrationNote: 'Koordinatlar gerçek şablonunuza göre ayarlanmalıdır'
    };
  }

  /**
   * Frame detection için koordinatları döndürür
   */
  static getFrameDetectionCoordinates() {
    // İdeal Optik şablonu için koordinatları kalibre et
    this.calibrateIdealOptikCoordinates();
    
    return {
      markers: this.FRAME_MARKERS,
      formSize: {
        width: this.FORM_WIDTH,
        height: this.FORM_HEIGHT
      },
      studentIdArea: this.STUDENT_ID_AREA,
      questionAreas: this.QUESTION_AREAS,
      templateType: 'ideal-optik'
    };
  }
}

export default OMRTemplateGenerator;