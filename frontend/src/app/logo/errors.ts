/** Position dans un source Logo (lignes et colonnes comptées à partir de 1). */
export interface SourcePos {
  readonly line: number;
  readonly col: number;
  /** Source d'origine : `program` (l'éditeur) ou `console`. */
  readonly origin: string;
}

/** Erreur Logo, avec un message en français destiné à l'utilisateur. */
export class LogoError extends Error {
  constructor(
    message: string,
    readonly pos?: SourcePos,
  ) {
    super(message);
    this.name = 'LogoError';
  }

  /** Message suivi de la ligne quand elle est connue : « … (ligne 3) ». */
  describe(): string {
    return this.pos ? `${this.message} (ligne ${this.pos.line})` : this.message;
  }
}
