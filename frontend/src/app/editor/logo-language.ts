import { HighlightStyle, StreamLanguage, syntaxHighlighting } from '@codemirror/language';
import { tags } from '@lezer/highlight';
import { PRIMITIVES } from '../logo/primitives';

const KEYWORDS = new Set(['TO', 'END']);

/** Coloration syntaxique Logo pour CodeMirror (mode « stream », sans grammaire Lezer). */
export const logoLanguage = StreamLanguage.define<{ afterTo: boolean }>({
  name: 'logo',
  startState: () => ({ afterTo: false }),
  token(stream, state) {
    if (stream.eatSpace()) return null;
    if (stream.match(';')) {
      stream.skipToEnd();
      return 'comment';
    }
    if (stream.match(/^[[\]]/)) return 'squareBracket';
    if (stream.match(/^[()]/)) return 'paren';
    if (stream.match(/^-?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?(?=[\s[\]()+\-*/=<>;]|$)/i)) return 'number';
    if (stream.match(/^(<=|>=|<>|[+\-*/=<>])/)) return 'operator';
    if (stream.match(/^"[^\s[\]()]*/)) return 'string';
    if (stream.match(/^:[^\s[\]()+\-*/=<>;]+/)) return 'variableName';

    const word = stream.match(/^[^\s[\]()+\-*/=<>;]+/) as RegExpMatchArray | null;
    if (!word) {
      stream.next();
      return null;
    }
    const upper = word[0].toUpperCase();
    if (state.afterTo) {
      state.afterTo = false;
      return 'definition';
    }
    if (KEYWORDS.has(upper)) {
      state.afterTo = upper === 'TO';
      return 'keyword';
    }
    if (PRIMITIVES.has(upper)) return 'builtin';
    return 'name';
  },
  languageData: {
    commentTokens: { line: ';' },
    closeBrackets: { brackets: ['[', '('] },
  },
  tokenTable: {
    builtin: tags.standard(tags.name),
    definition: tags.definition(tags.function(tags.name)),
  },
});

/** Couleurs adaptées au fond sombre de l'éditeur. */
export const logoHighlight = syntaxHighlighting(
  HighlightStyle.define([
    { tag: tags.comment, color: '#6f7d99', fontStyle: 'italic' },
    { tag: tags.keyword, color: '#ff7ab2', fontWeight: '600' },
    { tag: tags.standard(tags.name), color: '#5fd4ff' },
    { tag: tags.definition(tags.function(tags.name)), color: '#ffd166', fontWeight: '600' },
    { tag: tags.name, color: '#e6e9f2' },
    { tag: tags.number, color: '#ffab70' },
    { tag: tags.string, color: '#9ee493' },
    { tag: tags.variableName, color: '#c3a6ff' },
    { tag: tags.operator, color: '#ff9e64' },
    { tag: [tags.squareBracket, tags.paren], color: '#8b9bc3' },
  ]),
);
