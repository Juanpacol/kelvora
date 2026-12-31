use std::{fs, path::PathBuf};

use axum::{Router, http::StatusCode, routing::post};
use kelvora_domain::InvoiceData;

use super::*;

/// A local server that always gives the same answer after a delay.
async fn reader(status: StatusCode, body: String, delay: Duration) -> MuseSparkReader {
    let app = Router::new().route(
        "/chat/completions",
        post(move || async move {
            tokio::time::sleep(delay).await;
            (status, body)
        }),
    );
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let url = format!("http://{}", listener.local_addr().unwrap());
    tokio::spawn(async move { axum::serve(listener, app).await.unwrap() });
    MuseSparkReader::new(&url, "test-key".into(), Duration::from_millis(500)).unwrap()
}

fn completion(content: &str) -> String {
    json!({
        "model": MODEL,
        "choices": [{ "message": { "content": content } }],
        "usage": { "prompt_tokens": 3000, "completion_tokens": 700 }
    })
    .to_string()
}

fn answer(is_invoice: bool) -> String {
    json!({
        "is_invoice": is_invoice,
        "supplier_name": "Imaginary Supplies",
        "supplier_tax_id": "US-00-0000000",
        "invoice_number": "A-1",
        "issue_date": "2026-01-15",
        "total": "1234.56",
        "currency": "USD",
        "bank_account": null
    })
    .to_string()
}

async fn read(status: StatusCode, body: String) -> Result<(ExtractedInvoice, ReadInfo), AppError> {
    reader(status, body, Duration::ZERO)
        .await
        .read(b"%PDF")
        .await
}

#[tokio::test]
async fn a_good_answer_gives_the_fields_and_how_they_were_read() {
    let (invoice, info) = read(StatusCode::OK, completion(&answer(true)))
        .await
        .unwrap();
    assert_eq!(invoice.total.as_deref(), Some("1234.56"));
    assert_eq!(invoice.bank_account, None);
    assert_eq!(info.model, MODEL);
    assert_eq!(info.prompt_version, PROMPT_VERSION);
    assert_eq!((info.input_tokens, info.output_tokens), (3000, 700));
}

#[tokio::test]
async fn a_wrong_shape_or_another_kind_of_file_is_unreadable() {
    for body in [
        completion("not JSON"),
        completion(r#"{"total":"1.00"}"#),
        completion(&answer(false)),
        "{}".to_owned(),
    ] {
        let result = read(StatusCode::OK, body).await;
        assert_eq!(result.unwrap_err(), AppError::Unreadable);
    }
}

#[tokio::test]
async fn a_rate_limit_and_other_errors_can_be_tried_again() {
    for status in [
        StatusCode::TOO_MANY_REQUESTS,
        StatusCode::UNAUTHORIZED,
        StatusCode::INTERNAL_SERVER_ERROR,
    ] {
        let result = read(status, String::new()).await;
        assert!(matches!(result, Err(AppError::Unavailable(_))), "{status}");
    }
}

#[tokio::test]
async fn a_slow_answer_can_be_tried_again() {
    let reader = reader(
        StatusCode::OK,
        completion(&answer(true)),
        Duration::from_secs(5),
    )
    .await;
    let result = reader.read(b"%PDF").await;
    assert!(matches!(result, Err(AppError::Unavailable(_))));
}

#[tokio::test]
#[ignore = "calls the real API with MUSE_SPARK_API_KEY"]
async fn every_fixture_is_read_as_expected() {
    let key = std::env::var("MUSE_SPARK_API_KEY").expect("MUSE_SPARK_API_KEY is not set");
    let reader = MuseSparkReader::new(BASE_URL, key, TIMEOUT).unwrap();
    let folder = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../../../fixtures");
    let mut tested = 0;
    let mut wrong = Vec::new();
    for entry in fs::read_dir(folder).unwrap() {
        let path = entry.unwrap().path();
        if path.extension().is_none_or(|extension| extension != "pdf") {
            continue;
        }
        let expected: Value =
            serde_json::from_str(&fs::read_to_string(path.with_extension("json")).unwrap())
                .unwrap();
        let result = reader.read(&fs::read(&path).unwrap()).await;
        let right = match (&expected["data"], result) {
            (Value::Null, result) => matches!(result, Err(AppError::Unreadable)),
            (data, Ok((got, _))) => {
                let field = |name: &str| data[name].as_str().map(str::to_owned);
                let expected = ExtractedInvoice {
                    supplier_name: field("supplier_name"),
                    supplier_tax_id: field("supplier_tax_id"),
                    invoice_number: field("invoice_number"),
                    issue_date: field("issue_date"),
                    total: field("total"),
                    currency: field("currency"),
                    bank_account: field("bank_account"),
                };
                InvoiceData::from_extracted(&got) == InvoiceData::from_extracted(&expected)
            }
            (_, Err(_)) => false,
        };
        if !right {
            wrong.push(path.file_stem().unwrap().to_owned());
        }
        tested += 1;
    }
    assert_eq!(tested, 13);
    assert!(wrong.is_empty(), "wrong: {wrong:?}");
}

const FIELDS: [&str; 7] = [
    "supplier_name",
    "supplier_tax_id",
    "invoice_number",
    "issue_date",
    "total",
    "currency",
    "bank_account",
];

/// Spaces and punctuation do not matter in tax IDs and accounts.
fn comparable(field: &str, value: Option<&str>) -> Option<String> {
    let value = value?.trim();
    Some(match field {
        "supplier_tax_id" | "bank_account" => value
            .chars()
            .filter(char::is_ascii_alphanumeric)
            .collect::<String>()
            .to_uppercase(),
        "total" => value
            .parse::<f64>()
            .map_or_else(|_| value.to_owned(), |total| format!("{total:.2}")),
        _ => value.to_owned(),
    })
}

/// Prints how well the originals and the hard copies are read. The copies are
/// made with scripts/make-eval-set.py. It does not fail when a field is wrong.
/// OLLAMA_MODEL measures a local model instead of Muse Spark.
#[tokio::test]
#[ignore = "calls a model: MUSE_SPARK_API_KEY or OLLAMA_MODEL"]
async fn evaluation_report() {
    let reader: Box<dyn InvoiceReader> = match std::env::var("OLLAMA_MODEL") {
        Ok(model) => Box::new(kelvora_ollama::OllamaReader::new(model).unwrap()),
        Err(_) => {
            let key = std::env::var("MUSE_SPARK_API_KEY").expect("MUSE_SPARK_API_KEY is not set");
            Box::new(MuseSparkReader::new(BASE_URL, key, TIMEOUT).unwrap())
        }
    };
    let folder = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../../../fixtures");
    // EVAL_FOLDER adds a folder outside the repository, with a JSON next to each PDF.
    let extra = std::env::var("EVAL_FOLDER").map(PathBuf::from).ok();
    let mut files: Vec<_> = [folder.clone(), folder.join("evals"), folder.join("complex")]
        .iter()
        .chain(&extra)
        .filter_map(|folder| fs::read_dir(folder).ok())
        .flatten()
        .map(|entry| entry.unwrap().path())
        .filter(|path| path.extension().is_some_and(|extension| extension == "pdf"))
        .collect();
    files.sort();

    // Correct fields, fields, seconds and tokens of each kind of copy.
    let mut totals = std::collections::BTreeMap::new();
    for path in files {
        let stem = path.file_stem().unwrap().to_str().unwrap();
        let (name, kind) = stem.split_once('.').unwrap_or((stem, "original"));
        // EVAL_ONLY=complex reads only the files with that in their path.
        if std::env::var("EVAL_ONLY").is_ok_and(|only| !path.to_string_lossy().contains(&only)) {
            continue;
        }
        let beside = path.with_file_name(format!("{name}.json"));
        let json = fs::read_to_string(if beside.exists() {
            beside
        } else {
            folder.join(format!("{name}.json"))
        })
        .unwrap();
        let data = serde_json::from_str::<Value>(&json).unwrap()["data"].clone();
        if data.is_null() {
            continue;
        }
        let start = std::time::Instant::now();
        let result = reader.read(&fs::read(&path).unwrap()).await;
        let seconds = start.elapsed().as_secs_f64();
        // The harder invoices and those of EVAL_FOLDER are counted apart.
        let group = match path.parent() {
            Some(parent) if parent.ends_with("complex") => "complex",
            parent if parent == extra.as_deref() => "other folder",
            _ => kind,
        };
        let total = totals.entry(group.to_owned()).or_insert((0, 0, 0.0, 0));
        total.1 += FIELDS.len();
        total.2 += seconds;
        let (got, info) = match result {
            Ok(answer) => answer,
            Err(error) => {
                println!("{stem}: {error}");
                continue;
            }
        };
        total.3 += info.input_tokens + info.output_tokens;
        let got = [
            got.supplier_name,
            got.supplier_tax_id,
            got.invoice_number,
            got.issue_date,
            got.total,
            got.currency,
            got.bank_account,
        ];
        for (field, value) in FIELDS.iter().zip(got) {
            let expected = data[*field].as_str();
            if comparable(field, expected) == comparable(field, value.as_deref()) {
                total.0 += 1;
            } else {
                println!("{stem}: {field} expected {expected:?}, read {value:?}");
            }
        }
    }
    for (kind, (correct, fields, seconds, tokens)) in totals {
        let files = fields / FIELDS.len();
        println!(
            "{kind}: {correct} of {fields} fields, {:.1} seconds and {} tokens per file",
            seconds / files as f64,
            tokens as usize / files
        );
    }
}
