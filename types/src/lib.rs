//! The types of the chars-guder dataset: Andreas Guder's Etymographien of the
//! 2,420 most frequent Chinese characters, with the readings, components,
//! places and strokes read from his prose, and his list of the most
//! important Signifika.
//!
//! [`read_characters`] reads `characters.json` and [`read_signifika`]
//! `signifika.json` of a build, and each rejects a file of another
//! [`SCHEMA`].

use std::collections::BTreeMap;
use std::fmt;
use std::path::{Path, PathBuf};

use schemars::JsonSchema;
use serde::de::DeserializeOwned;
use serde::{Deserialize, Serialize};

/// The schema version this crate reads and writes, the major version of the
/// releases that hold it.
pub const SCHEMA: u32 = 1;

/// `characters.json`: one entry per character, in the order of their
/// frequency.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema)]
#[serde(deny_unknown_fields)]
pub struct Characters {
    pub meta: CharactersMeta,
    /// Every entry, by rank, the most frequent character first.
    pub characters: Vec<Character>,
}

/// Where `characters.json` comes from, under which license, and what the
/// build changed.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema)]
#[serde(deny_unknown_fields)]
pub struct CharactersMeta {
    /// The schema version of the file. A reader rejects a file of another.
    pub schema: u32,
    /// The address of Guder's page.
    pub source: String,
    /// The day the page was saved, as `YYYY-MM-DD`.
    pub fetched: String,
    /// The author of the page.
    pub author: String,
    /// The license of the file, as an SPDX expression.
    pub license: String,
    /// The credit and every change the build made, as CC BY-SA 4.0 asks.
    pub notice: String,
    /// How many entries there are.
    pub count: u32,
    /// The corpus the frequency ranks follow.
    pub corpus: String,
    /// The file of Ideographic Description Sequences the places of the parts
    /// were first found in.
    pub ids: IdsSource,
}

/// A file of Ideographic Description Sequences.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema)]
#[serde(deny_unknown_fields)]
pub struct IdsSource {
    /// Its address.
    pub source: String,
    /// The day of the file, as `YYYY-MM-DD`.
    pub date: String,
    /// The version of Unicode it follows.
    pub unicode: String,
    /// Its author.
    pub author: String,
}

/// The strokes of each component in one glyph, parallel to the components:
/// indices into the strokes of the glyph in chars-makemeahanzi, in stroke
/// order, or null for a component without strokes there.
pub type ComponentStrokes = Vec<Option<Vec<u32>>>;

/// One character and Guder's explanation of it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Character {
    /// The frequency rank, Guder's Nr., from 1.
    pub rank: u32,
    /// The simplified headword.
    pub char: char,
    /// The traditional glyph, where it differs.
    pub traditional: Option<char>,
    /// The readings of the headword, as Guder gives them.
    pub readings: Vec<Reading>,
    /// The pinyin of the readings, for search.
    pub pinyin: Vec<String>,
    /// The components, Guder's in his order, with those the review adds and
    /// the parts only the glyph shows.
    pub components: Vec<Component>,
    /// The parts of the components, where Guder names some.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub subcomponents: Vec<Subcomponent>,
    /// Where each component sits in the glyph.
    pub ids: Ids,
    /// The strokes of each component in today's glyph. Null where
    /// chars-makemeahanzi lacks the glyph.
    pub strokes: Option<ComponentStrokes>,
    /// The same in the traditional glyph. Null where the entry has no
    /// traditional glyph or chars-makemeahanzi lacks it.
    pub strokes_long: Option<ComponentStrokes>,
    /// The same in each other form a part stands in, keyed by its glyph,
    /// where chars-makemeahanzi has it.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub strokes_in: Option<BTreeMap<char, ComponentStrokes>>,
    /// Which of the 六書 the glyph's make-up is.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub kind: Option<Kind>,
    /// The word the glyph first wrote, where it is borrowed (假借).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub loan: Option<Loan>,
    /// What a pictogram (象形) shows.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub picture: Option<Picture>,
    /// The ranks Guder's prose refers to, some beyond the list.
    pub refs: Vec<u32>,
    /// Guder's prose, his slips set right.
    pub text: String,
}

/// A reading of the headword.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema)]
#[serde(deny_unknown_fields)]
pub struct Reading {
    /// The pinyin, with tone marks.
    pub pinyin: String,
    /// The meaning Guder gives it, where one can be cut from the prose.
    pub gloss: Option<String>,
}

/// The role of a part.
#[derive(
    Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash, Serialize, Deserialize, JsonSchema,
)]
#[serde(rename_all = "lowercase")]
pub enum Role {
    /// It gives the meaning.
    Signifikum,
    /// It gives the sound.
    Phonetikum,
    /// It is a part, with no role given.
    Komponente,
}

/// In which form of the character a part is to be seen.
#[derive(
    Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash, Serialize, Deserialize, JsonSchema,
)]
#[serde(rename_all = "lowercase")]
pub enum Form {
    /// In the glyph as printed today.
    Heute,
    /// In the traditional glyph alone.
    Traditionell,
    /// In an older form alone.
    Historisch,
    /// In the Japanese form alone.
    Japanisch,
}

/// A component of a character.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema)]
#[serde(deny_unknown_fields)]
#[expect(
    clippy::struct_excessive_bools,
    reason = "each flag is a field of the dataset"
)]
pub struct Component {
    /// Its glyph, null where Guder gives it by its meaning alone.
    pub char: Option<char>,
    /// Its roles, Guder's in his order, or the review's where he gives none.
    pub roles: Vec<Role>,
    /// False where Guder hedges.
    pub certain: bool,
    /// The form of the character it is seen in.
    pub form: Form,
    /// The meaning Guder gives it.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub meaning: Option<String>,
    /// The reading Guder gives it.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub reading: Option<String>,
    /// The full character behind a reduced form (氵 for 水).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub full: Option<char>,
    /// An older glyph of it.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub older: Option<char>,
    /// Its traditional glyph.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub long: Option<char>,
    /// Another glyph Guder gives it with „auch“.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub variant: Option<String>,
    /// Another thing Guder says the part may be, in words.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub alternative: Option<String>,
    /// The review's glyph for a part Guder gives by its meaning alone.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub glyph: Option<char>,
    /// Where a part only the glyph shows sits, as paths of the IDS.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub ids: Option<Vec<String>>,
    /// True for a part the review adds, which Guder does not list.
    #[serde(default, skip_serializing_if = "is_false")]
    pub extra: bool,
    /// True where the review puts its parts in its pill.
    #[serde(default, skip_serializing_if = "is_false")]
    pub fold: bool,
    /// True where its pill goes last, as a part added later.
    #[serde(default, skip_serializing_if = "is_false")]
    pub late: bool,
}

/// A part of a component.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Subcomponent {
    /// Its glyph, null where Guder gives it by its meaning alone.
    pub char: Option<char>,
    /// Its roles, Guder's in his order, or the review's where he gives none.
    pub roles: Vec<Role>,
    /// False where Guder hedges.
    pub certain: bool,
    /// The form of the character it is seen in.
    pub form: Form,
    /// The meaning Guder gives it.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub meaning: Option<String>,
    /// The reading Guder gives it.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub reading: Option<String>,
    /// The full character behind a reduced form.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub full: Option<char>,
    /// An older glyph of it.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub older: Option<char>,
    /// Its traditional glyph.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub long: Option<char>,
    /// Another glyph Guder gives it with „auch“.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub variant: Option<String>,
    /// The glyph of the component it is a part of.
    pub parent: char,
    /// The index of that component in `components`.
    pub of: u32,
    /// Its strokes in today's glyph, among those of its component.
    pub strokes: Option<Vec<u32>>,
    /// Its strokes in the traditional glyph.
    pub strokes_long: Option<Vec<u32>>,
}

/// Where the components sit in the glyph, parallel to `components`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Ids {
    /// The slots of each component in the glyph of its form, as paths of
    /// the IDS, null where it is not to be told apart.
    pub slots: Vec<Option<Vec<String>>>,
    /// The slots of each component in the traditional glyph. Null as a
    /// whole where the entry has no traditional glyph.
    pub long_slots: Option<Vec<Option<Vec<String>>>>,
    /// The glyph each component stands as in the traditional glyph.
    pub long_glyphs: Option<Vec<Option<char>>>,
    /// For a component the traditional glyph lacks, the other long form
    /// that has it.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub long_in: Option<Vec<Option<char>>>,
    /// For a historical component, the older form of the character that
    /// holds it.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub hist_in: Option<Vec<Option<char>>>,
    /// The glyph of a component Guder names by its meaning alone.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub glyphs: Option<Vec<Option<char>>>,
    /// The glyph a component is shown coming from.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub from: Option<Vec<Option<char>>>,
}

/// One of the four types of a glyph's make-up among the 六書.
#[derive(
    Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash, Serialize, Deserialize, JsonSchema,
)]
pub enum KindType {
    /// A pictogram.
    #[serde(rename = "象形")]
    Pictogram,
    /// A simple ideogram.
    #[serde(rename = "指事")]
    Ideogram,
    /// A compound ideogram.
    #[serde(rename = "會意")]
    Compound,
    /// A phonogram, a Signifikum with a Phonetikum.
    #[serde(rename = "形聲")]
    Phonogram,
}

/// The type of a glyph's make-up.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, JsonSchema)]
#[serde(deny_unknown_fields)]
pub struct Kind {
    /// The type.
    #[serde(rename = "type")]
    pub kind: KindType,
    /// A second type it is as well (會意兼形聲).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub also: Option<KindType>,
    /// True where the type is the traditional glyph's.
    #[serde(default, skip_serializing_if = "is_false")]
    pub long: bool,
    /// The type of the short form, beside the traditional glyph's.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub short: Option<KindType>,
}

/// The word a borrowed glyph first wrote.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema)]
#[serde(deny_unknown_fields)]
pub struct Loan {
    /// True where it is borrowed for its sound.
    pub phonetic: bool,
    /// How the word was read.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub pinyin: Option<Vec<String>>,
    /// What the word meant.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub meaning: Option<String>,
    /// The glyph written for the word later.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub later: Option<String>,
    /// False where Guder hedges.
    #[serde(default = "yes", skip_serializing_if = "is_true")]
    pub certain: bool,
}

/// What a pictogram shows.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema)]
#[serde(deny_unknown_fields)]
pub struct Picture {
    /// What it shows.
    pub meaning: String,
    /// False where Guder hedges.
    #[serde(default = "yes", skip_serializing_if = "is_true")]
    pub certain: bool,
}

/// `signifika.json`: Guder's list of the most important Signifika.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema)]
#[serde(deny_unknown_fields)]
pub struct Signifika {
    pub meta: SignifikaMeta,
    /// One entry per row of his table.
    pub signifika: Vec<Signifikum>,
}

/// Where `signifika.json` comes from, under which license, and what the
/// build changed.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema)]
#[serde(deny_unknown_fields)]
pub struct SignifikaMeta {
    /// The schema version of the file. A reader rejects a file of another.
    pub schema: u32,
    /// The address of Guder's page.
    pub source: String,
    /// The day the page was saved, as `YYYY-MM-DD`.
    pub fetched: String,
    /// The author of the page.
    pub author: String,
    /// The license of the file, as an SPDX expression.
    pub license: String,
    /// The credit and every change the build made, as CC BY-SA 4.0 asks.
    pub notice: String,
    /// How many entries there are.
    pub count: u32,
}

/// One row of the table of Signifika.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema)]
#[serde(deny_unknown_fields)]
pub struct Signifikum {
    /// Its number in the table.
    pub id: u32,
    /// The group of the table it stands in.
    pub group: String,
    /// What it means.
    pub meaning: String,
    /// Its forms, one per line of the row (氵 / 水).
    pub forms: Vec<SignifikumForm>,
    /// The characters Guder names in brackets.
    pub named: Vec<String>,
    /// Older forms the prose uses for it (艸 for 艹).
    pub aliases: Vec<String>,
    /// The word fields it gives.
    pub fields: String,
}

/// One form of a Signifikum.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema)]
#[serde(deny_unknown_fields)]
pub struct SignifikumForm {
    /// The glyph of the form.
    pub glyph: String,
    /// Its name.
    pub name: String,
    /// How many characters Guder counts with it.
    pub count: u32,
    /// The examples he gives.
    pub examples: Vec<String>,
    /// Its number among the Kangxi radicals.
    pub radical: u32,
}

#[expect(
    clippy::trivially_copy_pass_by_ref,
    reason = "serde's skip_serializing_if passes a reference"
)]
fn is_false(value: &bool) -> bool {
    !value
}

#[expect(
    clippy::trivially_copy_pass_by_ref,
    reason = "serde's skip_serializing_if passes a reference"
)]
fn is_true(value: &bool) -> bool {
    *value
}

fn yes() -> bool {
    true
}

/// The JSON Schema of `characters.json`.
pub fn characters_schema() -> schemars::Schema {
    schemars::schema_for!(Characters)
}

/// The JSON Schema of `signifika.json`.
pub fn signifika_schema() -> schemars::Schema {
    schemars::schema_for!(Signifika)
}

/// Reads `characters.json` at `path`.
///
/// # Errors
///
/// When the file cannot be read, holds another schema version than
/// [`SCHEMA`], or is not a file of this schema.
pub fn read_characters(path: impl AsRef<Path>) -> Result<Characters, Error> {
    read(path.as_ref())
}

/// Reads `signifika.json` at `path`.
///
/// # Errors
///
/// When the file cannot be read, holds another schema version than
/// [`SCHEMA`], or is not a file of this schema.
pub fn read_signifika(path: impl AsRef<Path>) -> Result<Signifika, Error> {
    read(path.as_ref())
}

fn read<T: DeserializeOwned>(path: &Path) -> Result<T, Error> {
    let at = |kind| Error {
        path: path.to_path_buf(),
        kind,
    };
    let bytes = std::fs::read(path).map_err(|err| at(ErrorKind::Io(err)))?;
    match serde_json::from_slice::<Probe>(&bytes) {
        Ok(Probe {
            meta: ProbeMeta { schema },
        }) if schema == SCHEMA => {}
        Ok(Probe {
            meta: ProbeMeta { schema },
        }) => return Err(at(ErrorKind::Schema(Some(schema)))),
        Err(err) if err.is_data() => return Err(at(ErrorKind::Schema(None))),
        Err(err) => return Err(at(ErrorKind::Json(err))),
    }
    serde_json::from_slice(&bytes).map_err(|err| at(ErrorKind::Json(err)))
}

#[derive(Deserialize)]
struct Probe {
    meta: ProbeMeta,
}

#[derive(Deserialize)]
struct ProbeMeta {
    schema: u32,
}

/// Why a file could not be read.
#[derive(Debug)]
pub struct Error {
    path: PathBuf,
    kind: ErrorKind,
}

#[derive(Debug)]
enum ErrorKind {
    Io(std::io::Error),
    Schema(Option<u32>),
    Json(serde_json::Error),
}

impl fmt::Display for Error {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        let path = self.path.display();
        match &self.kind {
            ErrorKind::Io(err) => write!(f, "reading {path}: {err}"),
            ErrorKind::Schema(Some(found)) => write!(
                f,
                "{path} holds schema {found}, and this reader reads schema {SCHEMA}, \
                 the one of the chars-guder releases {SCHEMA}.x.y"
            ),
            ErrorKind::Schema(None) => write!(
                f,
                "{path} names no schema in `meta.schema`, and this reader reads schema \
                 {SCHEMA}, the one of the chars-guder releases {SCHEMA}.x.y"
            ),
            ErrorKind::Json(err) => write!(f, "{path} is no chars-guder file: {err}"),
        }
    }
}

impl std::error::Error for Error {
    fn source(&self) -> Option<&(dyn std::error::Error + 'static)> {
        match &self.kind {
            ErrorKind::Io(err) => Some(err),
            ErrorKind::Json(err) => Some(err),
            ErrorKind::Schema(_) => None,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn file(name: &str, text: &str) -> PathBuf {
        let path =
            std::env::temp_dir().join(format!("chars-guder-{}-{name}.json", std::process::id()));
        std::fs::write(&path, text).unwrap();
        path
    }

    const META: &str = r#""source":"s","fetched":"2026-10-17","author":"a","license":"CC-BY-SA-4.0","notice":"n","count":1,"corpus":"c","ids":{"source":"s","date":"d","unicode":"u","author":"a"}"#;

    const YOU: &str = r#"{"rank":8,"char":"有","traditional":null,"readings":[{"pinyin":"yǒu","gloss":"haben, besitzen"}],"pinyin":["yǒu"],"components":[{"char":null,"roles":["signifikum","phonetikum"],"certain":true,"form":"heute","meaning":"Hand","reading":"yòu","glyph":"又"},{"char":"月","roles":["signifikum"],"certain":true,"form":"heute","full":"肉","meaning":"Fleisch","reading":"ròu"}],"ids":{"slots":[["⿸0"],["⿸1"]],"longSlots":null,"longGlyphs":null,"from":[null,"肉"]},"strokes":[[0,1],[2,3,4,5]],"strokesLong":null,"kind":{"type":"會意","also":"形聲"},"refs":[],"text":"有 …"}"#;

    #[test]
    fn reads_an_entry_and_writes_it_back_alike() {
        let text = format!(r#"{{"meta":{{"schema":1,{META}}},"characters":[{YOU}]}}"#);
        let characters = read_characters(file("dataset", &text)).unwrap();
        let entry = &characters.characters[0];
        assert_eq!(entry.components[0].glyph, Some('又'));
        assert_eq!(
            entry.kind,
            Some(Kind {
                kind: KindType::Compound,
                also: Some(KindType::Phonogram),
                long: false,
                short: None,
            })
        );
        assert_eq!(
            serde_json::to_value(&characters).unwrap(),
            serde_json::from_str::<serde_json::Value>(&text).unwrap()
        );
    }

    #[test]
    fn a_flag_is_written_only_where_it_differs() {
        let picture: Picture = serde_json::from_str(r#"{"meaning":"Krümel"}"#).unwrap();
        assert!(picture.certain);
        let hedged: Picture =
            serde_json::from_str(r#"{"meaning":"Flamme","certain":false}"#).unwrap();
        assert_eq!(
            serde_json::to_string(&hedged).unwrap(),
            r#"{"meaning":"Flamme","certain":false}"#
        );
    }

    #[test]
    fn rejects_another_schema_before_reading_further() {
        let err =
            read_characters(file("schema-2", r#"{"meta":{"schema":2},"entries":[]}"#)).unwrap_err();
        assert!(matches!(err.kind, ErrorKind::Schema(Some(2))), "{err}");
        assert!(err.to_string().contains("releases 1.x.y"), "{err}");
    }

    #[test]
    fn rejects_a_file_without_schema() {
        let err = read_signifika(file("no-schema", r#"{"signifika":[]}"#)).unwrap_err();
        assert!(matches!(err.kind, ErrorKind::Schema(None)), "{err}");
    }

    #[test]
    fn rejects_unknown_fields() {
        let text = format!(
            r#"{{"meta":{{"schema":1,{META}}},"characters":[{}]}}"#,
            YOU.replace(r#""rank":8"#, r#""rank":8,"tone":3"#)
        );
        let err = read_characters(file("unknown-field", &text)).unwrap_err();
        assert!(matches!(err.kind, ErrorKind::Json(_)), "{err}");
    }
}
