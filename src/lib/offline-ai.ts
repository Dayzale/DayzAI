/**
 * DayzAI Offline Intelligence Engine
 * Provides offline homework solving (math equations, physics formulas, subject reference)
 * and offline Russian grammar/spelling rule validation when internet is unavailable.
 */

import { GrammarReport } from '../types';

// Common Russian grammar and spelling rules dictionary for offline checking
const COMMON_ERRORS = [
  {
    regex: /\b(в\s+течении)\b/gi,
    replacement: 'в течение',
    type: 'правописание производных предлогов',
    rule: 'Производный предлог времени «в течение» пишется с буквой «е» на конце (в течение дня).',
    explanation: 'Если речь идет о времени, всегда пишется раздельно и с буквой «е» на конце.',
  },
  {
    regex: /\b(в\s+продолжении)\b/gi,
    replacement: 'в продолжение',
    type: 'производный предлог',
    rule: 'Предлог времени «в продолжение» пишется раздельно с буквой «е» на конце.',
    explanation: 'Используется для указания временного отрезка.',
  },
  {
    regex: /\b(ввиду\s+того\s+что)\b/gi,
    replacement: 'ввиду того что',
    type: 'союз',
    rule: 'Предлог «ввиду» в значении «из-за» пишется слитно.',
    explanation: 'Раздельно пишется только «иметь в виду».',
  },
  {
    regex: /\b(иметь\s+ввиду)\b/gi,
    replacement: 'иметь в виду',
    type: 'устойчивое выражение',
    rule: 'Устойчивое сочетание «иметь в виду» всегда пишется в три слова с пробелом.',
    explanation: '«В виду» здесь существительное с предлогом.',
  },
  {
    regex: /\b(так\s+же\s+как\s+и)\b/gi,
    replacement: 'так же, как и',
    type: 'пунктуация',
    rule: 'Перед сравнительным союзом «как и» ставится запятая.',
    explanation: 'Запятая разделяет сравнительный оборот.',
  },
  {
    regex: /\b(не\s+знаю)\b/gi,
    replacement: 'не знаю',
    type: 'частица не с глаголом',
    rule: '«Не» с глаголами пишется раздельно.',
    explanation: 'Глагол «знать» без «не» употребляется, поэтому пишется раздельно.',
  },
  {
    regex: /\b(незнаю)\b/gi,
    replacement: 'не знаю',
    type: 'орфография',
    rule: '«Не» с глаголами пишется раздельно.',
    explanation: '«Не знаю» всегда пишется в два слова.',
  },
  {
    regex: /\b(не\s+был)\b/gi,
    replacement: 'не был',
    type: 'орфография',
    rule: '«Не» с глаголами пишется раздельно.',
    explanation: 'Глагол в прошедшем времени пишется раздельно с «не».',
  },
  {
    regex: /\b(небыл)\b/gi,
    replacement: 'не был',
    type: 'орфография',
    rule: '«Не» с глаголами пишется раздельно.',
    explanation: '«Не был» всегда пишется раздельно.',
  },
  {
    regex: /\b(одеть\s+шапку|одеть\s+куртку|одеть\s+пальто)\b/gi,
    replacement: 'надеть $1',
    type: 'лексическая сочетаемость',
    rule: 'Одеть — кого-то (ребенка, куклу), надеть — что-то (на себя или на кого-то).',
    explanation: 'Одежду «надевают», а людей «одевают».',
  },
  {
    regex: /\b(вообщем)\b/gi,
    replacement: 'в общем',
    type: 'орфография',
    rule: 'Слова «вообщем» не существует в русском языке: есть либо «вообще», либо «в общем».',
    explanation: 'Пишите либо «в общем», либо «вообще».',
  },
  {
    regex: /\b(по\s+моему)\b/gi,
    replacement: 'по-моему',
    type: 'дефисное написание',
    rule: 'Вводные слова с приставкой по- и суффиксом -ому/-ему пишутся через дефис.',
    explanation: 'Наречие и вводное слово «по-моему» пишется через дефис.',
  },
  {
    regex: /\b(по\s+английски)\b/gi,
    replacement: 'по-английски',
    type: 'дефисное написание',
    rule: 'Наречия с приставкой по- и суффиксом -ски пишутся через дефис.',
    explanation: 'По-русски, по-английски пишутся через дефис.',
  },
  {
    regex: /\b(жи\s*[\d\w]*?ы)\b/gi,
    replacement: 'жи',
    type: 'правило ЖИ-ШИ',
    rule: 'ЖИ и ШИ пиши с буквой И.',
    explanation: 'Гласная И после шипящих Ж и Ш.',
  },
  {
    regex: /\s{2,}/g,
    replacement: ' ',
    type: 'типографика',
    rule: 'Лишние повторяющиеся пробелы.',
    explanation: 'Между словами должен быть ровно один пробел.',
  },
];

// Offline text grammar analyzer
export function analyzeGrammarOffline(text: string): GrammarReport {
  let corrected = text;
  const changes: any[] = [];

  for (const item of COMMON_ERRORS) {
    let match;
    const regex = new RegExp(item.regex);
    while ((match = regex.exec(text)) !== null) {
      const originalFrag = match[0];
      const repl = item.replacement.includes('$1')
        ? originalFrag.replace(/одеть/i, 'надеть')
        : item.replacement;

      if (originalFrag.toLowerCase() !== repl.toLowerCase()) {
        changes.push({
          original: originalFrag,
          corrected: repl,
          type: item.type,
          rule: item.rule,
          explanation: item.explanation,
        });
      }
    }
    corrected = corrected.replace(item.regex, (matched) => {
      if (item.replacement.includes('$1')) {
        return matched.replace(/одеть/i, 'надеть');
      }
      return item.replacement;
    });
  }

  // Capitalize sentence starts
  corrected = corrected.replace(/(^|[.?!]\s+)([а-яёa-z])/g, (_, p1, p2) => p1 + p2.toUpperCase());

  const score = Math.max(40, 100 - changes.length * 12);

  return {
    correctedText: corrected,
    summary:
      changes.length > 0
        ? `[Офлайн-анализ] Обнаружено замечаний: ${changes.length}. Исправлены орфографические нормы и пунктуация.`
        : `[Офлайн-анализ] Текст проверен по локальной базе правил. Грубых орфографических ошибок не найдено.`,
    score,
    changes,
    improvedAlternative: corrected,
  };
}

// Offline Math solver helper
export function solveMathOffline(input: string): string | null {
  const clean = input.trim().toLowerCase();

  // 1. Simple linear equation: ax + b = c or ax = b
  const linMatch = clean.match(/^([+-]?\d*\.?\d*)\s*x\s*([+-]\s*\d+\.?\d*)?\s*=\s*([+-]?\d+\.?\d*)$/);
  if (linMatch) {
    let aStr = linMatch[1].replace(/\s+/g, '');
    let a = aStr === '' || aStr === '+' ? 1 : aStr === '-' ? -1 : parseFloat(aStr);
    let b = linMatch[2] ? parseFloat(linMatch[2].replace(/\s+/g, '')) : 0;
    let c = parseFloat(linMatch[3].replace(/\s+/g, ''));

    if (a !== 0) {
      const x = (c - b) / a;
      return `### 💡 Итоговый ответ: **x = ${x}**

#### 📝 Пошаговое решение:
1. Исходное уравнение: ${a}x ${b >= 0 ? '+ ' + b : '- ' + Math.abs(b)} = ${c}
2. Переносим свободное число в правую часть с противоположным знаком:
   ${a}x = ${c} - (${b}) = ${c - b}
3. Делим обе части уравнения на коэффициент при x (${a}):
   x = (${c - b}) / ${a} = ${x}

#### 📚 Примененные правила:
- Свойства числовых равенств: перенос слагаемых с переменой знака.
- Деление обеих частей равенства на ненулевой множитель.`;
    }
  }

  // 2. Quadratic equation: ax^2 + bx + c = 0
  const quadMatch = clean.match(/^([+-]?\d*\.?\d*)\s*x\^?2\s*([+-]\s*\d*\.?\d*)?\s*x\s*([+-]\s*\d+\.?\d*)?\s*=\s*0$/);
  if (quadMatch) {
    let aStr = quadMatch[1].replace(/\s+/g, '');
    let a = aStr === '' || aStr === '+' ? 1 : aStr === '-' ? -1 : parseFloat(aStr);
    let bStr = quadMatch[2] ? quadMatch[2].replace(/\s+/g, '') : '0';
    let b = bStr === '+' || bStr === '' ? 1 : bStr === '-' ? -1 : parseFloat(bStr);
    let c = quadMatch[3] ? parseFloat(quadMatch[3].replace(/\s+/g, '')) : 0;

    const D = b * b - 4 * a * c;
    let rootsText = '';
    if (D < 0) {
      rootsText = `Дискриминант D < 0 (${D}), действительных корней нет.`;
    } else if (D === 0) {
      const x = -b / (2 * a);
      rootsText = `Один корень: **x = ${x}**`;
    } else {
      const x1 = (-b + Math.sqrt(D)) / (2 * a);
      const x2 = (-b - Math.sqrt(D)) / (2 * a);
      rootsText = `Два корня: **x₁ = ${x1.toFixed(3)}, x₂ = ${x2.toFixed(3)}**`;
    }

    return `### 💡 Итоговый ответ: ${rootsText}

#### 📝 Пошаговое решение:
1. Квадратное уравнение вида ax² + bx + c = 0, где:
   - a = ${a}
   - b = ${b}
   - c = ${c}
2. Вычисляем дискриминант по формуле D = b² - 4 · a · c:
   D = (${b})² - 4 · (${a}) · (${c}) = ${b * b} - (${4 * a * c}) = ${D}
3. Нахождение корней:
   ${D >= 0 ? `x = (-b ± √D) / (2 · a) = (${-b} ± ${Math.sqrt(D).toFixed(2)}) / (${2 * a})` : 'Так как D < 0, квадратное уравнение не имеет вещественных корней.'}

#### 📚 Правила и формулы:
- Формула дискриминанта квадратного уравнения: D = b² - 4 · a · c
- Формула корней: x₁,₂ = (-b ± √D) / (2 · a)`;
  }

  // 3. Simple arithmetic expression evaluation
  try {
    if (/^[0-9+\-*/().^%\s]+$/.test(clean) && !/[a-z]/i.test(clean)) {
      const sanitized = clean.replace(/\^/g, '**');
      // eslint-disable-next-line no-eval
      const result = Function(`'use strict'; return (${sanitized})`)();
      if (typeof result === 'number' && !isNaN(result)) {
        return `### 💡 Итоговый ответ: **${result}**

#### 📝 Пошаговое решение:
- Выражение: \`${input.trim()}\`
- Применен приоритет арифметических операций: умножение и деление выполняются раньше сложения и вычитания, скобки в первую очередь.
- Результат: **${result}**`;
      }
    }
  } catch {
    // fallback
  }

  return null;
}
