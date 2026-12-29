use std::io::Write;
use std::path::{Path, PathBuf};
use std::process::ExitCode;

use serde::Serialize;
use serde::de::DeserializeOwned;

fn main() -> ExitCode {
    match run(&std::env::args().skip(1).collect::<Vec<_>>()) {
        Ok(()) => ExitCode::SUCCESS,
        Err(err) => {
            let _ = writeln!(std::io::stderr(), "chars-guder-builder: {err}");
            ExitCode::FAILURE
        }
    }
}

fn run(args: &[String]) -> Result<(), String> {
    match args {
        [command, flag, dir] if command == "schema" && flag == "--out" => schema(Path::new(dir)),
        [command, flag, dir] if command == "check" && flag == "--result" => check(Path::new(dir)),
        _ => Err("usage: chars-guder-builder schema --out DIR\n       \
                  chars-guder-builder check --result DIR"
            .to_owned()),
    }
}

fn schemas() -> Result<[(&'static str, String); 2], String> {
    Ok([
        ("characters", json(&chars_guder::characters_schema())?),
        ("signifika", json(&chars_guder::signifika_schema())?),
    ])
}

fn schema(out: &Path) -> Result<(), String> {
    std::fs::create_dir_all(out).map_err(|err| format!("creating {}: {err}", out.display()))?;
    for (name, schema) in schemas()? {
        let path = out.join(format!("{name}.schema.json"));
        std::fs::write(&path, schema)
            .map_err(|err| format!("writing {}: {err}", path.display()))?;
    }
    Ok(())
}

fn check(result: &Path) -> Result<(), String> {
    same::<chars_guder::Characters>(&result.join("characters.json"), |path| {
        chars_guder::read_characters(path)
    })?;
    same::<chars_guder::Signifika>(&result.join("signifika.json"), |path| {
        chars_guder::read_signifika(path)
    })?;
    for (name, schema) in schemas()? {
        let path = result.join(format!("schema/{name}.schema.json"));
        let text = std::fs::read_to_string(&path)
            .map_err(|err| format!("reading {}: {err}", path.display()))?;
        if text != schema {
            return Err(format!(
                "{} is not the schema of the types crate",
                path.display()
            ));
        }
    }
    Ok(())
}

fn same<T: Serialize + DeserializeOwned>(
    path: &PathBuf,
    read: impl Fn(&PathBuf) -> Result<T, chars_guder::Error>,
) -> Result<(), String> {
    let typed = read(path).map_err(|err| err.to_string())?;
    let text = std::fs::read(path).map_err(|err| format!("reading {}: {err}", path.display()))?;
    let as_read: serde_json::Value =
        serde_json::from_slice(&text).map_err(|err| err.to_string())?;
    let as_typed = serde_json::to_value(&typed).map_err(|err| err.to_string())?;
    if as_read != as_typed {
        return Err(format!(
            "{} says more or less than its types: a field the types leave out, or a null or \
             default the builder writes where the types leave the field out",
            path.display()
        ));
    }
    Ok(())
}

fn json(value: &impl Serialize) -> Result<String, String> {
    serde_json::to_string_pretty(value)
        .map(|text| text + "\n")
        .map_err(|err| err.to_string())
}
