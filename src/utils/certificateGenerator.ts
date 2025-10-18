
import jsPDF from 'jspdf'
import QRCode from 'qrcode'

interface CertificateData {
  studentName: string
  courseName: string
  teacherName: string
  completionDate: Date
  grade?: number
  courseId: string
  studentId: string
}

interface CertificateOptions {
  template?: 'modern' | 'classic' | 'minimal'
  includeGrade?: boolean
  includeQR?: boolean
  customLogo?: string
  customColors?: {
    primary: string
    secondary: string
    accent: string
  }
}

export class CertificateGenerator {
  private static readonly CERTIFICATE_WIDTH = 297 // A4 landscape width in mm
  private static readonly CERTIFICATE_HEIGHT = 210 // A4 landscape height in mm
  
  static async generateCertificate(
    data: CertificateData,
    options: CertificateOptions = {}
  ): Promise<{
    pdf: jsPDF
    qrCodeDataUrl?: string
    verificationToken: string
  }> {
    const {
      template = 'modern',
      includeGrade = true,
      includeQR = true,
      customColors = {
        primary: '#1e40af',
        secondary: '#64748b',
        accent: '#f59e0b'
      }
    } = options

    // Generate verification token
    const verificationToken = this.generateVerificationToken(data)
    
    // Create PDF
    const pdf = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4'
    })

    // Generate QR code if requested
    let qrCodeDataUrl: string | undefined
    if (includeQR) {
      const verificationUrl = `${window.location.origin}/verify/${verificationToken}`
      qrCodeDataUrl = await QRCode.toDataURL(verificationUrl, {
        width: 200,
        margin: 1,
        color: {
          dark: customColors.primary,
          light: '#ffffff'
        }
      })
    }

    // Apply template
    switch (template) {
      case 'modern':
        this.applyModernTemplate(pdf, data, options, qrCodeDataUrl, customColors)
        break
      case 'classic':
        this.applyClassicTemplate(pdf, data, options, qrCodeDataUrl, customColors)
        break
      case 'minimal':
        this.applyMinimalTemplate(pdf, data, options, qrCodeDataUrl, customColors)
        break
    }

    return {
      pdf,
      qrCodeDataUrl,
      verificationToken
    }
  }

  private static applyModernTemplate(
    pdf: jsPDF,
    data: CertificateData,
    options: CertificateOptions,
    qrCodeDataUrl?: string,
    colors = { primary: '#1e40af', secondary: '#64748b', accent: '#f59e0b' }
  ): void {
    const { width, height } = { width: this.CERTIFICATE_WIDTH, height: this.CERTIFICATE_HEIGHT }
    
    // Background gradient effect (simulated with rectangles)
    pdf.setFillColor(240, 248, 255) // Light blue background
    pdf.rect(0, 0, width, height, 'F')
    
    // Header decoration
    pdf.setFillColor(30, 64, 175) // Primary color
    pdf.rect(0, 0, width, 20, 'F')
    
    // Title
    pdf.setTextColor(255, 255, 255)
    pdf.setFontSize(24)
    pdf.setFont('helvetica', 'bold')
    pdf.text('CERTIFICATE OF COMPLETION', width / 2, 12, { align: 'center' })
    
    // Main content area
    pdf.setTextColor(0, 0, 0)
    pdf.setFontSize(16)
    pdf.setFont('helvetica', 'normal')
    pdf.text('This is to certify that', width / 2, 50, { align: 'center' })
    
    // Student name (prominent)
    pdf.setFontSize(28)
    pdf.setFont('helvetica', 'bold')
    pdf.setTextColor(30, 64, 175)
    pdf.text(data.studentName, width / 2, 70, { align: 'center' })
    
    // Course completion text
    pdf.setFontSize(16)
    pdf.setFont('helvetica', 'normal')
    pdf.setTextColor(0, 0, 0)
    pdf.text('has successfully completed the course', width / 2, 90, { align: 'center' })
    
    // Course name
    pdf.setFontSize(20)
    pdf.setFont('helvetica', 'bold')
    pdf.setTextColor(245, 158, 11) // Accent color
    pdf.text(data.courseName, width / 2, 110, { align: 'center' })
    
    // Grade if included
    if (options.includeGrade && data.grade !== undefined) {
      pdf.setFontSize(14)
      pdf.setFont('helvetica', 'normal')
      pdf.setTextColor(100, 116, 139)
      pdf.text(`Final Grade: ${data.grade}%`, width / 2, 125, { align: 'center' })
    }
    
    // Date and teacher
    pdf.setFontSize(12)
    pdf.setTextColor(100, 116, 139)
    const dateStr = data.completionDate.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
    pdf.text(`Completed on ${dateStr}`, width / 2, 145, { align: 'center' })
    pdf.text(`Instructor: ${data.teacherName}`, width / 2, 155, { align: 'center' })
    
    // QR Code
    if (qrCodeDataUrl) {
      pdf.addImage(qrCodeDataUrl, 'PNG', width - 50, height - 50, 40, 40)
      pdf.setFontSize(8)
      pdf.setTextColor(100, 116, 139)
      pdf.text('Scan to verify', width - 30, height - 5, { align: 'center' })
    }
    
    // Footer decoration
    pdf.setFillColor(30, 64, 175)
    pdf.rect(0, height - 10, width, 10, 'F')
    
    // Verification text
    pdf.setFontSize(8)
    pdf.setTextColor(100, 116, 139)
    pdf.text('This certificate can be verified at our official website', 20, height - 15)
  }

  private static applyClassicTemplate(
    pdf: jsPDF,
    data: CertificateData,
    options: CertificateOptions,
    qrCodeDataUrl?: string,
    colors = { primary: '#1e40af', secondary: '#64748b', accent: '#f59e0b' }
  ): void {
    const { width, height } = { width: this.CERTIFICATE_WIDTH, height: this.CERTIFICATE_HEIGHT }
    
    // Classic border
    pdf.setDrawColor(0, 0, 0)
    pdf.setLineWidth(2)
    pdf.rect(10, 10, width - 20, height - 20)
    
    pdf.setLineWidth(0.5)
    pdf.rect(15, 15, width - 30, height - 30)
    
    // Decorative corners (simplified)
    pdf.setFillColor(0, 0, 0)
    pdf.circle(25, 25, 3, 'F')
    pdf.circle(width - 25, 25, 3, 'F')
    pdf.circle(25, height - 25, 3, 'F')
    pdf.circle(width - 25, height - 25, 3, 'F')
    
    // Title
    pdf.setTextColor(0, 0, 0)
    pdf.setFontSize(28)
    pdf.setFont('times', 'bold')
    pdf.text('Certificate of Achievement', width / 2, 50, { align: 'center' })
    
    // Decorative line
    pdf.setDrawColor(0, 0, 0)
    pdf.setLineWidth(1)
    pdf.line(width / 2 - 60, 55, width / 2 + 60, 55)
    
    // Content
    pdf.setFontSize(14)
    pdf.setFont('times', 'normal')
    pdf.text('This certifies that', width / 2, 75, { align: 'center' })
    
    pdf.setFontSize(24)
    pdf.setFont('times', 'bold')
    pdf.text(data.studentName, width / 2, 95, { align: 'center' })
    
    pdf.setFontSize(14)
    pdf.setFont('times', 'normal')
    pdf.text('has successfully completed', width / 2, 110, { align: 'center' })
    
    pdf.setFontSize(18)
    pdf.setFont('times', 'bold')
    pdf.text(data.courseName, width / 2, 125, { align: 'center' })
    
    // Date and signature area
    const dateStr = data.completionDate.toLocaleDateString()
    pdf.setFontSize(12)
    pdf.setFont('times', 'normal')
    pdf.text(`Date: ${dateStr}`, 50, height - 40)
    pdf.text(`Instructor: ${data.teacherName}`, width - 100, height - 40)
    
    // Signature lines
    pdf.setDrawColor(0, 0, 0)
    pdf.setLineWidth(0.5)
    pdf.line(40, height - 50, 120, height - 50)
    pdf.line(width - 120, height - 50, width - 40, height - 50)
    
    // QR Code
    if (qrCodeDataUrl) {
      pdf.addImage(qrCodeDataUrl, 'PNG', width / 2 - 15, height - 70, 30, 30)
    }
  }

  private static applyMinimalTemplate(
    pdf: jsPDF,
    data: CertificateData,
    options: CertificateOptions,
    qrCodeDataUrl?: string,
    colors = { primary: '#1e40af', secondary: '#64748b', accent: '#f59e0b' }
  ): void {
    const { width, height } = { width: this.CERTIFICATE_WIDTH, height: this.CERTIFICATE_HEIGHT }
    
    // Clean background
    pdf.setFillColor(255, 255, 255)
    pdf.rect(0, 0, width, height, 'F')
    
    // Simple top line
    pdf.setDrawColor(30, 64, 175)
    pdf.setLineWidth(3)
    pdf.line(30, 30, width - 30, 30)
    
    // Title
    pdf.setTextColor(30, 64, 175)
    pdf.setFontSize(32)
    pdf.setFont('helvetica', 'light')
    pdf.text('CERTIFICATE', width / 2, 60, { align: 'center' })
    
    // Student name
    pdf.setTextColor(0, 0, 0)
    pdf.setFontSize(24)
    pdf.setFont('helvetica', 'bold')
    pdf.text(data.studentName, width / 2, 90, { align: 'center' })
    
    // Course
    pdf.setFontSize(16)
    pdf.setFont('helvetica', 'normal')
    pdf.text(`completed ${data.courseName}`, width / 2, 110, { align: 'center' })
    
    // Date
    pdf.setFontSize(12)
    pdf.setTextColor(100, 116, 139)
    const dateStr = data.completionDate.toLocaleDateString()
    pdf.text(dateStr, width / 2, 130, { align: 'center' })
    
    // Bottom line
    pdf.setDrawColor(30, 64, 175)
    pdf.setLineWidth(1)
    pdf.line(30, height - 30, width - 30, height - 30)
    
    // QR Code (smaller for minimal design)
    if (qrCodeDataUrl) {
      pdf.addImage(qrCodeDataUrl, 'PNG', width - 60, height - 60, 25, 25)
    }
  }

  private static generateVerificationToken(data: CertificateData): string {
    // Generate a unique token based on certificate data
    const tokenData = `${data.studentId}-${data.courseId}-${data.completionDate.getTime()}`
    return btoa(tokenData).replace(/[^a-zA-Z0-9]/g, '').substring(0, 16)
  }

  static async downloadCertificate(
    data: CertificateData,
    options?: CertificateOptions
  ): Promise<string> {
    const { pdf, verificationToken } = await this.generateCertificate(data, options)
    
    // Generate filename
    const filename = `certificate-${data.studentName.replace(/\s+/g, '-')}-${data.courseName.replace(/\s+/g, '-')}.pdf`
    
    // Download the PDF
    pdf.save(filename)
    
    return verificationToken
  }

  static async getCertificateBlob(
    data: CertificateData,
    options?: CertificateOptions
  ): Promise<{ blob: Blob; verificationToken: string }> {
    const { pdf, verificationToken } = await this.generateCertificate(data, options)
    
    const blob = new Blob([pdf.output('blob')], { type: 'application/pdf' })
    
    return { blob, verificationToken }
  }

  static validateVerificationToken(
    token: string,
    data: CertificateData
  ): boolean {
    const expectedToken = this.generateVerificationToken(data)
    return token === expectedToken
  }
}

// Utility functions for easy use
export const generateCourseCertificate = async (
  studentName: string,
  courseName: string,
  teacherName: string,
  grade?: number
): Promise<string> => {
  const certificateData: CertificateData = {
    studentName,
    courseName,
    teacherName,
    completionDate: new Date(),
    grade,
    courseId: 'course-' + Date.now(),
    studentId: 'student-' + Date.now()
  }

  return CertificateGenerator.downloadCertificate(certificateData, {
    template: 'modern',
    includeGrade: grade !== undefined,
    includeQR: true
  })
}

export const createCertificateForLMS = async (
  courseId: string,
  studentId: string,
  studentName: string,
  courseName: string,
  teacherName: string,
  finalGrade: number
): Promise<{ verificationToken: string; pdfBlob: Blob }> => {
  const certificateData: CertificateData = {
    studentName,
    courseName,
    teacherName,
    completionDate: new Date(),
    grade: finalGrade,
    courseId,
    studentId
  }

  const { blob, verificationToken } = await CertificateGenerator.getCertificateBlob(
    certificateData,
    {
      template: 'modern',
      includeGrade: true,
      includeQR: true
    }
  )

  return {
    verificationToken,
    pdfBlob: blob
  }
}
