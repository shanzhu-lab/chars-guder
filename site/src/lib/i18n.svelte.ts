import type { Problem, ProblemKey } from './check';
import { types, type Block } from './model';
import { steps } from './place';

export type Lang = 'de' | 'en';

function initial(): Lang {
	try {
		const stored = localStorage.getItem('chars-guder:lang');
		if (stored === 'de' || stored === 'en') return stored;
	} catch {
		return 'de';
	}
	return navigator.language.startsWith('de') ? 'de' : 'en';
}

/** The language of the interface. Guder's prose and the data stay German in either. */
export const locale = $state<{ lang: Lang }>({ lang: initial() });

/** Change the language, and keep the choice in the browser. */
export function setLang(lang: Lang): void {
	locale.lang = lang;
	try {
		localStorage.setItem('chars-guder:lang', lang);
	} catch {
		return;
	}
}

/** Every text of the interface in the language chosen. */
export function strings(): Strings {
	return locale.lang === 'de' ? de : en;
}

const AROUND = '⿴⿵⿶⿷⿼⿸⿹⿺⿽';

function placeName(l: Words, path: string): string {
	if (path === '') return l.whole;
	return steps(path)
		.map(({ op, index }) =>
			AROUND.includes(op)
				? `${index === 0 ? l.outside : l.inside} (${l.ops[op]})`
				: (l.sides[op]?.[index] ?? `${op}${index}`)
		)
		.join(' › ');
}

function kindOf(l: Words, block: Block): string | null {
	const out: string[] = [];
	const named = (kind: string) =>
		types(kind)
			.filter((t): t is string => !!t)
			.map((t) => `${t} ${l.type[t as keyof typeof l.type] ?? ''}`.trim())
			.join(' + ');
	if (typeof block.kind === 'string') out.push(named(block.kind));
	else if (block.kind) {
		out.push(`${named(block.kind.long)} (${l.longForm})`);
		if (block.kind.short) out.push(`${l.shortForm}: ${named(block.kind.short)}`);
	}
	if (block.picture) out.push(`${l.shows} „${block.picture.meaning}“${block.picture.certain === false ? '?' : ''}`);
	if (block.loan) {
		const word = [block.loan.pinyin?.join('/'), block.loan.meaning && `„${block.loan.meaning}“`]
			.filter(Boolean)
			.join(' ');
		out.push(
			`${block.loan.phonetic ? l.lentBySound : l.lent}${word ? ` ${l.lentFor} ${word}` : ''}` +
				`${block.loan.later ? `, ${l.later} ${block.loan.later}` : ''}${block.loan.certain === false ? '?' : ''}`
		);
	}
	return out.length ? out.join(' · ') : null;
}

function role(l: Words, value: string): string {
	const letters = value.replace('?', '');
	return [...letters].map((r) => l.roles[r as 'S' | 'P' | 'K'] ?? r).join(' & ') + (value.endsWith('?') ? '?' : '');
}

interface Words {
	whole: string;
	outside: string;
	inside: string;
	sides: Record<string, string[]>;
	ops: Record<string, string>;
	type: Record<'象形' | '指事' | '會意' | '形聲', string>;
	longForm: string;
	shortForm: string;
	shows: string;
	lent: string;
	lentBySound: string;
	lentFor: string;
	later: string;
	roles: Record<'S' | 'P' | 'K', string>;
}

const deWords: Words = {
	ops: {
		'⿰': 'links und rechts',
		'⿱': 'oben und unten',
		'⿲': 'links, Mitte, rechts',
		'⿳': 'oben, Mitte, unten',
		'⿴': 'ringsum umschlossen',
		'⿵': 'von oben umschlossen',
		'⿶': 'von unten umschlossen',
		'⿷': 'von links umschlossen',
		'⿼': 'von rechts umschlossen',
		'⿸': 'von oben links umschlossen',
		'⿹': 'von oben rechts umschlossen',
		'⿺': 'von unten links umschlossen',
		'⿽': 'von unten rechts umschlossen',
		'⿻': 'überlagert',
		'㇯': 'ein Teil weggelassen',
		'⿾': 'gespiegelt',
		'⿿': 'gedreht'
	},
	whole: 'ganzes Zeichen',
	outside: 'außen',
	inside: 'innen',
	sides: {
		'⿰': ['links', 'rechts'],
		'⿱': ['oben', 'unten'],
		'⿲': ['links', 'Mitte', 'rechts'],
		'⿳': ['oben', 'Mitte', 'unten'],
		'⿻': ['überlagert, erster Teil', 'überlagert, zweiter Teil'],
		'㇯': ['Ganzes', 'weggelassener Teil'],
		'⿾': ['gespiegelt'],
		'⿿': ['gedreht']
	},
	type: {
		象形: 'Piktogramm',
		指事: 'Ideogramm',
		會意: 'Zusammensetzung nach der Bedeutung',
		形聲: 'Laut-Bedeutungs-Zeichen'
	},
	longForm: 'Langzeichen',
	shortForm: 'Kurzzeichen',
	shows: 'zeigt',
	lent: 'entlehnt',
	lentBySound: 'phonetisch entlehnt',
	lentFor: 'für',
	later: 'später',
	roles: { S: 'Signifikum', P: 'Phonetikum', K: 'Komponente' }
};

const enWords: Words = {
	ops: {
		'⿰': 'left and right',
		'⿱': 'top and bottom',
		'⿲': 'left, middle, right',
		'⿳': 'top, middle, bottom',
		'⿴': 'enclosed all round',
		'⿵': 'enclosed from above',
		'⿶': 'enclosed from below',
		'⿷': 'enclosed from the left',
		'⿼': 'enclosed from the right',
		'⿸': 'enclosed from the upper left',
		'⿹': 'enclosed from the upper right',
		'⿺': 'enclosed from the lower left',
		'⿽': 'enclosed from the lower right',
		'⿻': 'overlaid',
		'㇯': 'a part left out',
		'⿾': 'mirrored',
		'⿿': 'rotated'
	},
	whole: 'whole glyph',
	outside: 'outside',
	inside: 'inside',
	sides: {
		'⿰': ['left', 'right'],
		'⿱': ['top', 'bottom'],
		'⿲': ['left', 'middle', 'right'],
		'⿳': ['top', 'middle', 'bottom'],
		'⿻': ['overlaid, first part', 'overlaid, second part'],
		'㇯': ['whole', 'part left out'],
		'⿾': ['mirrored'],
		'⿿': ['rotated']
	},
	type: { 象形: 'pictogram', 指事: 'ideogram', 會意: 'compound by meaning', 形聲: 'sound and meaning compound' },
	longForm: 'traditional form',
	shortForm: 'simplified form',
	shows: 'shows',
	lent: 'borrowed',
	lentBySound: 'borrowed for its sound',
	lentFor: 'for',
	later: 'later',
	roles: { S: 'Signific', P: 'Phonetic', K: 'Component' }
};

const de = {
	...deWords,
	title: 'Etymographien korrigieren',
	search: 'Zeichen suchen',
	searchHint: 'Zeichen: 字, zi, Schriftzeichen, 393 …',
	settings: 'Einstellungen',
	otherLanguage: 'Switch to English',
	light: 'Helles Design',
	dark: 'Dunkles Design',
	loading: 'Lädt …',
	failed: 'Die Daten konnten nicht geladen werden. Bitte lade die Seite neu.',
	noEntry: (rank: number) => `Nr. ${rank} gibt es in Guders Liste nicht.`,
	creditProse: 'Etymographien:',
	creditStrokes: 'Strichdaten:',
	source: 'Quelltext und Daten',

	listTitle: 'Etymographien korrigieren',
	listIntro:
		'Hier kannst du Fehler in den Daten zu Andreas Guders Etymographien melden: Tippfehler im Text, falsche Bedeutungen, Komponenten, Rollen oder Striche. Wähle ein Zeichen, ändere, was nicht stimmt, und sende den Vorschlag ab. Er wird geprüft, bevor er übernommen wird.',
	more: (n: number) => `${n} weitere anzeigen`,
	noResults: 'Kein Zeichen gefunden.',

	colEntry: 'Vorschau der Korrekturen',
	toc: 'Inhaltsverzeichnis',
	colEdit: 'Eintrag bearbeiten',
	addPart: 'Komponente hinzufügen',
	factsTitle: 'Lesungen und Typ',
	editReadings: 'Lesungen bearbeiten',
	editKind: 'Typ bearbeiten',
	noReadings: 'keine Lesung',
	noKind: 'kein Typ',
	otherForm: 'andere Form',

	partTitle: 'Komponente bearbeiten',
	moveUp: 'Nach vorn',
	moveDown: 'Nach hinten',
	removePart: 'Komponente entfernen',
	remove: 'Entfernen',
	cancel: 'Abbrechen',
	apply: 'Übernehmen',
	secWhat: 'Was es ist und tut',
	secEvidence: 'Wo Guder es sagt',
	secForms: 'Formen und Herkunft',
	secMore: 'Anmerkung und Anzeige',
	hedged: 'Guder ist sich nicht sicher („wohl“, „könnte“, „?“)',
	onlyMeaning: 'Guder nennt nur die Bedeutung, kein Zeichen',
	markEvidence: 'Stelle im Text markieren',
	addEvidence: 'Weitere Stelle anfügen',
	useAsEvidence: 'Als Beleg verwenden',
	markNow: 'Markiere jetzt im Text die Worte, mit denen Guder diese Komponente beschreibt.',
	strokeLabel: (k: number) => `Strich ${k + 1}`,
	strokesChosen: (n: number, of: number) => `${n} von ${of} gewählt`,
	strokesStill: (glyph: string) => `Striche, die es in ${glyph} noch zeigen`,
	noOutlines: 'Für dieses Zeichen gibt es keine Strichdaten.',
	inLong: (glyph: string) => `Die Komponente steht auch im Langzeichen ${glyph}`,
	inForm: (glyph: string) => `Die Komponente steht auch in der Form ${glyph}`,
	noParent: 'des Zeichens selbst',
	addOther: 'Form hinzufügen',
	inside: 'in',

	role: (value: string) => role(deWords, value),
	kindOf: (block: Block) => kindOf(deWords, block),
	placeName: (path: string) => placeName(deWords, path),
	form: {
		heute: 'heutiges Zeichen',
		traditionell: 'nur Langzeichen',
		historisch: 'historische Form',
		japanisch: 'japanische Form'
	},
	formShort: { traditionell: 'Langz.', historisch: 'hist.', japanisch: 'jap.' },
	flags: {
		review: 'Die Rolle stammt aus der Durchsicht, Guder nennt keine',
		fold: 'Die Teile dieser Komponente werden in ihrem Etikett zusammengefasst',
		late: 'Diese Komponente wird nach allen anderen gezeigt'
	},
	fields: {
		char: 'Zeichen',
		glyph: 'Zeichen laut Durchsicht',
		as: 'Gestalt in diesem Zeichen',
		role: 'Rolle',
		form: 'Gehört zu',
		full: 'Vollform',
		long: 'Langform',
		older: 'Ältere Form',
		variant: 'Variante',
		alternative: 'Alternative Deutung',
		from: 'Geht zurück auf',
		meaning: 'Bedeutung',
		reading: 'Lesung',
		note: 'Anmerkung',
		parent: 'Ist Teil',
		at: 'Platzierung',
		strokes: 'Striche',
		trad: 'Im Langzeichen',
		'trad.as': 'Gestalt im Langzeichen',
		in: 'In einer anderen Form des Zeichens',
		evidence: 'Beleg'
	},
	help: {
		char: 'Ein einzelnes Zeichen, wie es in Guders Text steht. Die Zeichen aus dem Text stehen zur Auswahl.',
		glyph: 'Das Zeichen, das mit der Bedeutung gemeint ist, wenn Guder es nicht nennt (又 für „Hand“).',
		as: 'Die Gestalt, in der es hier steht (亻 für 人).',
		meaning: 'Was die Komponente in diesem Eintrag bedeutet, in Guders Worten.',
		reading: 'Pinyin, wie es im Text zwischen Schrägstrichen steht. Mehrere mit / trennen.',
		evidence:
			'Die Worte aus Guders Text, die das sagen, Zeichen für Zeichen. Ausgelassenes steht als … Lass das Feld leer, wenn Guder die Komponente nicht nennt.',
		form: 'In welcher Form des Zeichens die Komponente steht.',
		parent: 'Wähle die Komponente, zu der dieser Teil gehört (比 in 皆).',
		full: 'Die volle Form einer verkürzten Komponente (辵 für 辶).',
		long: 'Ihre Form im Langzeichen (門 für 门).',
		older: 'Eine ältere Form, aus der sie entstanden ist.',
		variant: 'Eine zweite Form an derselben Stelle. Mehrere mit / trennen.',
		alternative: 'Eine andere Deutung in Worten.',
		from: 'Das Zeichen, auf das sie zurückgeht, wenn es nicht die ältere Form ist (肉 für 月).',
		note: 'Ein kurzer Hinweis, der beim Etikett steht.',
		in: 'Eine andere Lang- oder alte Form, in der diese Komponente steht (髮 bei 发), mit ihren Strichen dort.',
		'trad.as': 'Nur ausfüllen, wenn sie dort anders aussieht als ihre Langform.'
	},

	placesTitle: 'Platzierung der Komponenten',
	placesHint:
		'Wähle eine Komponente und klicke in den Zeichen ihre Striche und die Stelle an, an der sie sitzt. In der Reihenfolge der Liste stehen die Komponenten im Eintrag.',
	placeNone: 'nicht platziert',
	placeElsewhere: (glyph: string) => `Diese Komponente steht nicht im heutigen Zeichen ${glyph}.`,
	placeHint: 'Klicke auf die Stelle, an der die Komponente sitzt.',
	placeEmpty: 'Dieses Zeichen ist noch nicht unterteilt. Lege unten eine Aufteilung an.',
	placeWider: 'größer',
	placeDivide: 'unterteilen',
	placeNew: 'Neue Aufteilung',
	placeWhole: 'Ganzes Zeichen',
	placeHow: (place: string) => `Wie ist „${place}“ aufgeteilt?`,
	operator: (op: string) => deWords.ops[op] ?? op,

	proseTitle: 'Guders Text',
	proseHint: 'Guders Text. Markiere eine Stelle, um einen Tippfehler zu korrigieren.',
	printedAs: (printed: string) => `gedruckt: „${printed}“`,
	fixSlip: 'Tippfehler korrigieren',
	fixTo: 'Richtig ist:',
	fixHint: 'Nur Versehen korrigieren: Tippfehler, Leerzeichen, falsche Nr. Alte Rechtschreibung bleibt.',
	patches: 'Korrekturen am Text',
	patchFailed: 'passt nicht mehr genau einmal in den Text',

	readingsTitle: 'Bedeutung der Lesungen',
	readingsHint: 'Die Bedeutung wird aus dem Text gelesen. Trage nur etwas ein, wenn sie dort falsch abgeschnitten ist.',
	noGloss: 'keine Bedeutung im Text',
	laterTitle: 'Weitere Lesungen',
	laterHint: 'Eine Lesung, die Guder erst später im Text nennt. Sie muss dort als /pinyin/ „Bedeutung“ stehen.',
	addReading: 'Lesung hinzufügen',
	pinyin: 'Pinyin',
	gloss: 'Bedeutung',
	kindTitle: 'Typ des Zeichens',
	kindHint:
		'Wie das Zeichen gebildet ist. Mit einem Phonetikum ist es ein Laut-Bedeutungs-Zeichen. Der Haupttyp steht zuerst.',
	addKind: 'Typ hinzufügen',
	removeKind: (type: string) => `${type} entfernen`,
	kindOfLong: (glyph: string) => `Der Typ gilt für das Langzeichen ${glyph}`,
	kindOfShort: (glyph: string) => `Eigener Typ des Kurzzeichens ${glyph}`,
	pictureTitle: 'Bild',
	pictureMeaning: 'Was das Piktogramm zeigt',
	loanTitle: 'Entlehnung',
	loanIs: 'Das Zeichen schrieb zuerst ein anderes Wort (假借)',
	loanPhonetic: 'Wegen des Klangs entlehnt',
	loanMeaning: 'Was das Wort bedeutete',
	loanPinyin: 'Wie es gelesen wurde (mehrere mit Komma)',
	loanLater: 'Zeichen, das später dafür geschrieben wurde',

	sendTitle: 'Änderungen senden',
	send: 'Senden',
	nothingChanged: 'Noch nichts geändert.',
	changesTitle: (n: number) => (n === 0 ? 'Änderungen' : n === 1 ? '1 Änderung' : `${n} Änderungen`),
	problemsTitle: 'Noch zu klären',
	problemsHint:
		'Diese Angaben passen noch nicht zusammen. Klicke eine an, um sie zu beheben, oder sende den Vorschlag per E-Mail.',
	license:
		'Dein Vorschlag wird öffentlich und geht unter der Lizenz CC BY-SA 4.0 in die Daten ein, unter der auch Guders Text steht.',
	viaGithub: 'Mit GitHub-Konto vorschlagen',
	viaMail: 'Per E-Mail senden',
	reset: 'Alle verwerfen',
	githubIntro:
		'GitHub legt für dich eine Kopie des Projekts an und schlägt die Korrektur von dort vor. Das sind vier Klicks:',
	githubOpen: 'Auf GitHub öffnen',
	githubCopy: 'Die Korrektur ist zu lang für einen Link. Kopiere zuerst ihren Text:',
	githubPaste: 'und füge den Text dort in das große Feld ein.',
	githubCommit: 'Klicke dort auf den grünen Knopf „Commit changes…“.',
	githubPropose: 'Klicke im Fenster auf „Propose changes“.',
	githubCreate: 'Klicke auf „Create pull request“. Fertig.',
	githubAfter:
		'Auf der Seite des Vorschlags erscheint kurz darauf ein Bild der Änderung, und du siehst dort, wenn er angenommen ist.',
	mailIntro:
		'Dein Mailprogramm öffnet sich mit der Korrektur als Text. Lass ihn, wie er ist. Eine Anmerkung kannst du darüber schreiben.',
	mailOpen: 'E-Mail öffnen',
	mailAfter: 'Öffnet sich nichts? Kopiere den Text und sende ihn an gh@adrianhill.de.',
	copyText: 'Text kopieren',
	copied: 'Kopiert',
	copyLink: 'Link kopieren',
	copyLinkHint: 'Ein Link, der diese Korrektur zeigt, zum Weitergeben oder Aufheben.',

	correctionOf: (rank: number) => `Korrektur zu Nr. ${rank}`,
	stale: 'Der Eintrag wurde seit dieser Korrektur geändert. Sie muss neu gemacht werden.',
	before: 'Vorher',
	after: 'Nachher',
	editFurther: 'Weiter bearbeiten',

	fieldName: (field: string): string =>
		({
			added: 'hinzugefügt',
			removed: 'entfernt',
			order: 'Reihenfolge',
			patch: 'Text',
			glosses: 'Bedeutung der Lesungen',
			readings: 'Weitere Lesungen',
			kind: 'Typ',
			loan: 'Entlehnung',
			picture: 'Bild',
			review: 'Rolle aus der Durchsicht',
			extra: 'Von der Durchsicht ergänzt',
			visible: 'Nur im Zeichen zu sehen',
			fold: 'Teile zusammengefasst',
			late: 'Zuletzt gezeigt'
		})[field] ??
		(de.fields as Record<string, string>)[field] ??
		field,
	problem: (p: Problem): string => deProblems[p.key](...p.args)
};

type Messages = Record<ProblemKey, (...args: string[]) => string>;

const deProblems: Messages = {
	patchMatch: (wrong) => `Die Textkorrektur „${wrong}“ passt nicht genau einmal in den Text.`,
	brokenRef: (near) => `Ein Verweis im Text ist nicht als „Nr.123“ geschrieben: „${near}“.`,
	readingMissing: (py, gloss) => `Im Text steht nicht /${py}/ „${gloss}“.`,
	glossReading: (py) => `Das Zeichen hat keine Lesung ${py}.`,
	kind: () => 'Der Typ ist unvollständig.',
	pictureMeaning: () => 'Das Bild braucht eine Beschreibung.',
	unknownKeys: (keys) => `Unbekannte Angaben: ${keys}.`,
	role: () => 'Wähle eine Rolle.',
	form: () => 'Unbekannte Form.',
	oneGlyph: () =>
		'Trage genau ein Zeichen ein. Mehrere Zeichen gehören in eine Komponente ohne Zeichen, mit Anmerkung.',
	paths: () => 'Die Platzierung ist ungültig oder doppelt gewählt.',
	tradWithoutLong: () => 'Das Zeichen hat kein Langzeichen.',
	strokeRanges: () => 'Die Striche sind ungültig.',
	noOutlines: (glyph) => `Für ${glyph} gibt es keine Strichdaten, also auch keine Striche zu wählen.`,
	strokeCount: (glyph, n) => `${glyph} hat nur ${n} Striche.`,
	visibleNeeds: () => 'Eine Komponente, deren Zeichen nicht in Guders Text steht, muss im Zeichen platziert sein.',
	evidence: () => 'Der Beleg steht nicht Zeichen für Zeichen im Text. Markiere die Stelle neu.',
	extraGlyph: () => 'Eine ergänzte Komponente braucht ein Zeichen.',
	meaningNeeded: () => 'Ohne Zeichen braucht die Komponente eine Bedeutung.',
	glyphNotInProse: (glyph) => `${glyph} steht nicht in Guders Text.`,
	headword: () => 'Das Zeichen selbst kann nur Komponente seines Langzeichens sein.',
	glyphIsReviews: () => '„Zeichen laut Durchsicht“ gilt nur für Komponenten, die Guder ohne Zeichen nennt.',
	notInProse: (value) => `${value} steht nicht in Guders Text.`,
	sameAsChar: () => 'Das ist dasselbe Zeichen wie die Komponente.',
	readingNotInProse: (reading) => `Im Text steht nicht /${reading}/.`,
	twice: () => 'Dieses Zeichen ist schon eine Komponente. Ein Zeichen ist eine Komponente mit allen ihren Rollen.',
	inStray: (glyph) => `${glyph} ist nicht die Form einer älteren oder nur im Langzeichen stehenden Komponente.`,
	parent: (glyph) => `${glyph} ist keine Komponente dieses Eintrags.`
};

export type Strings = typeof de;

const enProblems: Messages = {
	patchMatch: (wrong) => `The fix of the text “${wrong}” does not match the text exactly once.`,
	brokenRef: (near) => `A reference in the text is not written as “Nr.123”: “${near}”.`,
	readingMissing: (py, gloss) => `The text does not have /${py}/ „${gloss}“.`,
	glossReading: (py) => `The character has no reading ${py}.`,
	kind: () => 'The type is incomplete.',
	pictureMeaning: () => 'The picture needs a description.',
	unknownKeys: (keys) => `Unknown fields: ${keys}.`,
	role: () => 'Choose a role.',
	form: () => 'Unknown form.',
	oneGlyph: () => 'Enter exactly one glyph. Several glyphs belong in a component without a glyph, with a note.',
	paths: () => 'The placement is invalid or chosen twice.',
	tradWithoutLong: () => 'The character has no traditional form.',
	strokeRanges: () => 'The strokes are invalid.',
	noOutlines: (glyph) => `There are no stroke outlines for ${glyph}, so no strokes to choose.`,
	strokeCount: (glyph, n) => `${glyph} has only ${n} strokes.`,
	visibleNeeds: () => "A component whose glyph is not in Guder's text has to be placed in the glyph.",
	evidence: () => 'The quote is not in the text character for character. Mark the passage again.',
	extraGlyph: () => 'An added component needs a glyph.',
	meaningNeeded: () => 'Without a glyph the component needs a meaning.',
	glyphNotInProse: (glyph) => `${glyph} is not in Guder's text.`,
	headword: () => 'The character itself can only be a component of its traditional form.',
	glyphIsReviews: () => '“Glyph given by the review” is only for components Guder names without a glyph.',
	notInProse: (value) => `${value} is not in Guder's text.`,
	sameAsChar: () => 'This is the same glyph as the component.',
	readingNotInProse: (reading) => `The text does not have /${reading}/.`,
	twice: () => 'This glyph is a component already. One glyph is one component with all its roles.',
	inStray: (glyph) => `${glyph} is not the form of an older component or of one in the traditional form alone.`,
	parent: (glyph) => `${glyph} is no component of this entry.`
};

const en: Strings = {
	...enWords,
	title: 'Correct the Etymographien',
	search: 'Search characters',
	searchHint: 'Character: 字, zi, 393 …',
	settings: 'Settings',
	otherLanguage: 'Auf Deutsch umschalten',
	light: 'Light theme',
	dark: 'Dark theme',
	loading: 'Loading …',
	failed: 'The data could not be loaded. Please reload the page.',
	noEntry: (rank) => `There is no Nr. ${rank} in Guder's list.`,
	creditProse: 'Etymographien:',
	creditStrokes: 'Stroke data:',
	source: 'Source code and data',

	listTitle: 'Correct the Etymographien',
	listIntro:
		"Here you can report errors in the data of Andreas Guder's Etymographien: typos in the text, wrong meanings, components, roles or strokes. Choose a character, change what is wrong and send the proposal. It is reviewed before it is taken over. Guder's text and the meanings are German.",
	more: (n) => `Show ${n} more`,
	noResults: 'No character found.',

	colEntry: 'Preview of fixes',
	toc: 'Contents',
	colEdit: 'Edit the entry',
	addPart: 'Add a component',
	factsTitle: 'Readings and type',
	editReadings: 'Edit the readings',
	editKind: 'Edit the type',
	noReadings: 'no reading',
	noKind: 'no type',
	otherForm: 'other form',

	partTitle: 'Edit the component',
	moveUp: 'Move forward',
	moveDown: 'Move back',
	removePart: 'Remove the component',
	remove: 'Remove',
	cancel: 'Cancel',
	apply: 'Apply',
	secWhat: 'What it is and does',
	secEvidence: 'Where Guder says so',
	secForms: 'Forms and origin',
	secMore: 'Note and display',
	hedged: 'Guder is not sure („wohl“, „könnte“, „?“)',
	onlyMeaning: 'Guder gives only the meaning, no glyph',
	markEvidence: 'Mark the passage in the text',
	addEvidence: 'Add another passage',
	useAsEvidence: 'Use as the quote',
	markNow: 'Now select in the text the words with which Guder describes this component.',
	strokeLabel: (k) => `Stroke ${k + 1}`,
	strokesChosen: (n, of) => `${n} of ${of} chosen`,
	strokesStill: (glyph) => `Strokes that still show it in ${glyph}`,
	noOutlines: 'There are no stroke outlines for this glyph.',
	inLong: (glyph) => `The component is in the traditional form ${glyph} as well`,
	inForm: (glyph) => `The component is in the form ${glyph} as well`,
	noParent: 'of the character itself',
	addOther: 'Add the form',
	inside: 'in',

	role: (value) => role(enWords, value),
	kindOf: (block) => kindOf(enWords, block),
	placeName: (path) => placeName(enWords, path),
	form: {
		heute: "today's glyph",
		traditionell: 'traditional form only',
		historisch: 'historical form',
		japanisch: 'Japanese form'
	},
	formShort: { traditionell: 'trad.', historisch: 'hist.', japanisch: 'jap.' },
	flags: {
		review: "The role is the review's, Guder gives none",
		fold: 'The parts of this component are summed up in its label',
		late: 'This component is shown after all others'
	},
	fields: {
		char: 'Glyph',
		glyph: 'Glyph given by the review',
		as: 'Shape in this character',
		role: 'Role',
		form: 'Belongs to',
		full: 'Full form',
		long: 'Traditional form',
		older: 'Older form',
		variant: 'Variant',
		alternative: 'Alternative reading of it',
		from: 'Goes back to',
		meaning: 'Meaning',
		reading: 'Reading',
		note: 'Note',
		parent: 'Is a part',
		at: 'Placement',
		strokes: 'Strokes',
		trad: 'In the traditional form',
		'trad.as': 'Shape in the traditional form',
		in: 'In another form of the character',
		evidence: 'Quote'
	},
	help: {
		char: "One glyph, as it stands in Guder's text. The glyphs of the text are offered.",
		glyph: 'The glyph that is meant where Guder does not name it (又 for „Hand“).',
		as: 'The shape it has here (亻 for 人).',
		meaning: "What the component means in this entry, in Guder's German words.",
		reading: 'Pinyin as the text has it between slashes. Separate several with /.',
		evidence:
			"The words of Guder's text that say so, character for character. What is left out is written … Leave it empty where Guder does not name the component.",
		form: 'Which form of the character has the component.',
		parent: 'Choose the component this part belongs to (比 in 皆).',
		full: 'The full form of a reduced component (辵 for 辶).',
		long: 'Its shape in the traditional form (門 for 门).',
		older: 'An older form it came from.',
		variant: 'A second form in the same place. Separate several with /.',
		alternative: 'Another reading of it, in words.',
		from: 'The glyph it goes back to, where that is not the older form (肉 for 月).',
		note: 'A short remark shown with the label.',
		in: 'Another traditional or old form that has this component (髮 for 发), with its strokes there.',
		'trad.as': 'Fill in only where it looks different there from its traditional form.'
	},

	placesTitle: 'Placement of the components',
	placesHint:
		'Choose a component and click its strokes and the place where it sits in the glyphs. The entry shows the components in the order of the list.',
	placeNone: 'not placed',
	placeElsewhere: (glyph) => `This component is not in today's glyph ${glyph}.`,
	placeHint: 'Click the place where the component sits.',
	placeEmpty: 'This glyph is not divided yet. Add a division below.',
	placeWider: 'larger',
	placeDivide: 'divide',
	placeNew: 'New division',
	placeWhole: 'Whole glyph',
	placeHow: (place) => `How is “${place}” divided?`,
	operator: (op) => enWords.ops[op] ?? op,

	proseTitle: "Guder's text",
	proseHint: "Guder's text. Select a passage to fix a typo.",
	printedAs: (printed) => `printed: “${printed}”`,
	fixSlip: 'Fix a typo',
	fixTo: 'It should read:',
	fixHint: 'Fix slips only: typos, spaces, a wrong Nr. Old spelling stays.',
	patches: 'Fixes of the text',
	patchFailed: 'no longer matches the text exactly once',

	readingsTitle: 'Meaning of the readings',
	readingsHint: 'The meaning is read from the text. Enter one only where it is cut wrongly there.',
	noGloss: 'no meaning in the text',
	laterTitle: 'Further readings',
	laterHint: 'A reading Guder gives only later in the text. It has to stand there as /pinyin/ „meaning“.',
	addReading: 'Add a reading',
	pinyin: 'Pinyin',
	gloss: 'Meaning',
	kindTitle: 'Type of the character',
	kindHint: 'How the character is made. With a phonetic it is a sound and meaning compound. The main type comes first.',
	addKind: 'Add a type',
	removeKind: (type) => `Remove ${type}`,
	kindOfLong: (glyph) => `The type is that of the traditional form ${glyph}`,
	kindOfShort: (glyph) => `Type of the simplified form ${glyph} itself`,
	pictureTitle: 'Picture',
	pictureMeaning: 'What the pictogram shows',
	loanTitle: 'Loan',
	loanIs: 'The glyph first wrote another word (假借)',
	loanPhonetic: 'Borrowed for its sound',
	loanMeaning: 'What the word meant',
	loanPinyin: 'How it was read (several with commas)',
	loanLater: 'Glyph written for it later',

	sendTitle: 'Send the changes',
	send: 'Send',
	nothingChanged: 'Nothing changed yet.',
	changesTitle: (n) => (n === 0 ? 'Changes' : n === 1 ? '1 change' : `${n} changes`),
	problemsTitle: 'Still to settle',
	problemsHint: 'These do not fit together yet. Click one to set it right, or send the proposal by email.',
	license: "Your proposal becomes public and enters the data under CC BY-SA 4.0, the license of Guder's text.",
	viaGithub: 'Propose with a GitHub account',
	viaMail: 'Send by email',
	reset: 'Discard all',
	githubIntro:
		'GitHub makes a copy of the project for you and proposes the correction from there. It takes four clicks:',
	githubOpen: 'Open on GitHub',
	githubCopy: 'The correction is too long for a link. Copy its text first:',
	githubPaste: 'and paste the text into the large field there.',
	githubCommit: 'Click the green button “Commit changes…” there.',
	githubPropose: 'Click “Propose changes” in the dialog.',
	githubCreate: 'Click “Create pull request”. Done.',
	githubAfter:
		'A picture of the change appears on the page of the proposal shortly after, and you see there when it is accepted.',
	mailIntro: 'Your mail program opens with the correction as text. Leave it as it is. You can write a remark above it.',
	mailOpen: 'Open the email',
	mailAfter: 'Nothing opens? Copy the text and send it to gh@adrianhill.de.',
	copyText: 'Copy the text',
	copied: 'Copied',
	copyLink: 'Copy a link',
	copyLinkHint: 'A link that shows this correction, to pass on or to keep.',

	correctionOf: (rank) => `Correction of Nr. ${rank}`,
	stale: 'The entry has changed since this correction. It has to be made again.',
	before: 'Before',
	after: 'After',
	editFurther: 'Go on editing',

	fieldName: (field) =>
		({
			added: 'added',
			removed: 'removed',
			order: 'Order',
			patch: 'Text',
			glosses: 'Meaning of the readings',
			readings: 'Further readings',
			kind: 'Type',
			loan: 'Loan',
			picture: 'Picture',
			review: "Role is the review's",
			extra: 'Added by the review',
			visible: 'Only seen in the glyph',
			fold: 'Parts summed up',
			late: 'Shown last'
		})[field] ??
		(en.fields as Record<string, string>)[field] ??
		field,
	problem: (p) => enProblems[p.key](...p.args)
};
