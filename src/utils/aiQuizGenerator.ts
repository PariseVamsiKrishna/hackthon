
interface QuizQuestion {
  question: string
  type: 'mcq' | 'tf'
  options?: string[]
  answer: string | string[]
  explanation?: string
}

interface QuizGeneratorOptions {
  difficulty: 'easy' | 'medium' | 'hard'
  questionCount: number
  topics?: string[]
  questionTypes?: ('mcq' | 'tf')[]
}

interface AIProvider {
  name: string
  generateQuiz: (content: string, options: QuizGeneratorOptions) => Promise<QuizQuestion[]>
}

// Mock OpenAI provider for demonstration
class OpenAIProvider implements AIProvider {
  name = 'OpenAI'

  async generateQuiz(content: string, options: QuizGeneratorOptions): Promise<QuizQuestion[]> {
    // This would integrate with actual OpenAI API
    // For demo purposes, return mock data
    await new Promise(resolve => setTimeout(resolve, 1000)) // Simulate API delay
    
    const questions: QuizQuestion[] = []
    
    for (let i = 0; i < options.questionCount; i++) {
      if (i % 2 === 0) {
        // MCQ question
        questions.push({
          question: `What is the main concept discussed in section ${i + 1} of the content?`,
          type: 'mcq',
          options: [
            'Option A: First concept',
            'Option B: Second concept', 
            'Option C: Third concept',
            'Option D: Fourth concept'
          ],
          answer: 'Option B: Second concept',
          explanation: 'This concept is emphasized throughout the content section.'
        })
      } else {
        // True/False question
        questions.push({
          question: `The content suggests that modern web development requires understanding of React hooks.`,
          type: 'tf',
          options: ['True', 'False'],
          answer: 'True',
          explanation: 'React hooks are fundamental to modern React development patterns.'
        })
      }
    }
    
    return questions
  }
}

// Keyword-based fallback provider
class KeywordProvider implements AIProvider {
  name = 'Keyword Fallback'

  async generateQuiz(content: string, options: QuizGeneratorOptions): Promise<QuizQuestion[]> {
    const keywords = this.extractKeywords(content)
    const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 20)
    
    const questions: QuizQuestion[] = []
    
    for (let i = 0; i < Math.min(options.questionCount, keywords.length); i++) {
      const keyword = keywords[i]
      const relevantSentence = sentences.find(s => 
        s.toLowerCase().includes(keyword.toLowerCase())
      ) || sentences[i % sentences.length]

      if (i % 2 === 0 && options.questionTypes?.includes('mcq')) {
        // Generate MCQ
        questions.push({
          question: `Which of the following best describes "${keyword}"?`,
          type: 'mcq',
          options: [
            `${keyword} is a fundamental concept`,
            `${keyword} is an advanced technique`,
            `${keyword} is rarely used`,
            `${keyword} is deprecated`
          ],
          answer: `${keyword} is a fundamental concept`,
          explanation: `Based on the context: "${relevantSentence.trim()}"`
        })
      } else if (options.questionTypes?.includes('tf')) {
        // Generate True/False
        questions.push({
          question: `The content mentions that ${keyword} is an important topic.`,
          type: 'tf',
          options: ['True', 'False'],
          answer: 'True',
          explanation: `Referenced in: "${relevantSentence.trim()}"`
        })
      }
    }
    
    return questions
  }

  private extractKeywords(content: string): string[] {
    const words = content.toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 3)

    const stopWords = new Set([
      'that', 'with', 'have', 'this', 'will', 'your', 'from', 'they', 'know',
      'want', 'been', 'good', 'much', 'some', 'time', 'very', 'when', 'come',
      'here', 'just', 'like', 'long', 'make', 'many', 'over', 'such', 'take',
      'than', 'them', 'well', 'were', 'what'
    ])

    const wordFreq = new Map<string, number>()
    words.forEach(word => {
      if (!stopWords.has(word)) {
        wordFreq.set(word, (wordFreq.get(word) || 0) + 1)
      }
    })

    return Array.from(wordFreq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([word]) => word)
  }
}

// Quiz generator class with provider pattern
export class AIQuizGenerator {
  private providers: AIProvider[] = [
    new OpenAIProvider(),
    new KeywordProvider()
  ]
  
  private currentProvider: AIProvider

  constructor(providerName?: string) {
    this.currentProvider = this.providers.find(p => p.name === providerName) || this.providers[1]
  }

  async generateQuiz(
    content: string, 
    options: QuizGeneratorOptions = {
      difficulty: 'medium',
      questionCount: 5,
      questionTypes: ['mcq', 'tf']
    }
  ): Promise<QuizQuestion[]> {
    try {
      if (!content || content.trim().length < 100) {
        throw new Error('Content too short for quiz generation')
      }

      const questions = await this.currentProvider.generateQuiz(content, options)
      
      if (questions.length === 0) {
        throw new Error('No questions generated')
      }

      return this.validateAndFormatQuestions(questions)
    } catch (error) {
      console.error('Quiz generation failed:', error)
      
      // Fallback to keyword provider if current provider fails
      if (this.currentProvider.name !== 'Keyword Fallback') {
        console.log('Falling back to keyword-based generation')
        this.currentProvider = this.providers.find(p => p.name === 'Keyword Fallback')!
        return this.generateQuiz(content, options)
      }
      
      throw new Error('Quiz generation failed with all providers')
    }
  }

  private validateAndFormatQuestions(questions: QuizQuestion[]): QuizQuestion[] {
    return questions.map(q => ({
      question: q.question.trim(),
      type: q.type,
      options: q.type === 'mcq' ? (q.options || []) : ['True', 'False'],
      answer: q.answer,
      explanation: q.explanation || 'No explanation provided'
    })).filter(q => q.question.length > 10)
  }

  switchProvider(providerName: string): boolean {
    const provider = this.providers.find(p => p.name === providerName)
    if (provider) {
      this.currentProvider = provider
      return true
    }
    return false
  }

  getAvailableProviders(): string[] {
    return this.providers.map(p => p.name)
  }

  getCurrentProvider(): string {
    return this.currentProvider.name
  }
}

// Utility functions
export const generateQuizFromText = async (
  text: string,
  options?: Partial<QuizGeneratorOptions>
): Promise<QuizQuestion[]> => {
  const generator = new AIQuizGenerator()
  return generator.generateQuiz(text, {
    difficulty: 'medium',
    questionCount: 5,
    questionTypes: ['mcq', 'tf'],
    ...options
  })
}

export const generateQuizFromCourseContent = async (
  courseId: string,
  materials: Array<{ title: string; content?: string; url?: string }>,
  options?: Partial<QuizGeneratorOptions>
): Promise<QuizQuestion[]> => {
  // Extract text content from materials
  const textContent = materials
    .map(material => material.content || material.title)
    .join('\n\n')

  if (textContent.length < 100) {
    throw new Error('Insufficient content for quiz generation')
  }

  return generateQuizFromText(textContent, options)
}

// Export for testing
export { OpenAIProvider, KeywordProvider }
