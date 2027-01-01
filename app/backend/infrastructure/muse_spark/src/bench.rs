//! Runs the test bench of scripts/make-fraud-bench.py: the model reads each PDF
//! and the rules of the app check it against the history of its supplier.

use std::{collections::BTreeMap, fs, path::PathBuf};

use chrono::DateTime;
use kelvora_domain::{
    ExtractedInvoice, Flag, FraudLimits, InvoiceData, InvoiceId, InvoiceStatus, PastInvoice,
    SupplierHistory, fraud::check_fraud,
};

use super::*;

fn extracted(data: &Value) -> ExtractedInvoice {
    let field = |name: &str| data[name].as_str().map(str::to_owned);
    ExtractedInvoice {
        supplier_name: field("supplier_name"),
        supplier_tax_id: field("supplier_tax_id"),
        invoice_number: field("invoice_number"),
        issue_date: field("issue_date"),
        total: field("total"),
        currency: field("currency"),
        bank_account: field("bank_account"),
    }
}

fn saved(data: &ExtractedInvoice) -> Value {
    json!({
        "supplier_name": data.supplier_name,
        "supplier_tax_id": data.supplier_tax_id,
        "invoice_number": data.invoice_number,
        "issue_date": data.issue_date,
        "total": data.total,
        "currency": data.currency,
        "bank_account": data.bank_account,
    })
}

/// The names of the flags, as the app would raise them. Like the app, it finds
/// the history by the tax ID that was read.
fn flags(data: &InvoiceData, history: &Value) -> Vec<&'static str> {
    let invoices = history
        .as_array()
        .unwrap()
        .iter()
        .enumerate()
        .map(|(index, old)| PastInvoice {
            id: InvoiceId::random(),
            data: InvoiceData::from_extracted(&extracted(old)).expect("valid history"),
            status: InvoiceStatus::Approved,
            decided_at: DateTime::from_timestamp(index as i64, 0),
        })
        .filter(|old| old.data.supplier_tax_id == data.supplier_tax_id)
        .collect();
    let history = SupplierHistory {
        version: 1,
        invoices,
    };
    let mut names: Vec<_> = check_fraud(data, &history, FraudLimits::default())
        .iter()
        .map(|flag| match flag {
            Flag::Duplicate { .. } => "duplicate",
            Flag::BankAccountChange { .. } => "bank_account_change",
            Flag::UnusualAmount { .. } => "unusual_amount",
        })
        .collect();
    names.sort_unstable();
    names
}

/// The values that the rules use and that were read wrong.
fn misread(read: &InvoiceData, truth: &InvoiceData) -> Vec<&'static str> {
    [
        ("tax ID", read.supplier_tax_id == truth.supplier_tax_id),
        ("number", read.invoice_number == truth.invoice_number),
        ("date", read.issue_date == truth.issue_date),
        ("total", read.total.minor_units == truth.total.minor_units),
        ("currency", read.total.currency == truth.total.currency),
        ("account", read.bank_account == truth.bank_account),
    ]
    .into_iter()
    .filter_map(|(name, right)| (!right).then_some(name))
    .collect()
}

/// Prints what was detected. OLLAMA_MODEL measures a local model instead of
/// Muse Spark. Readings are kept, so a change of a rule does not call the model.
#[tokio::test]
#[ignore = "calls a model: MUSE_SPARK_API_KEY or OLLAMA_MODEL"]
async fn fraud_bench() {
    let folder = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../../../fixtures/bench");
    let cases = fs::read_to_string(folder.join("cases.json"))
        .expect("run python3 scripts/make-fraud-bench.py first");
    let cases: Vec<Value> = serde_json::from_str(&cases).unwrap();
    let local = std::env::var("OLLAMA_MODEL").ok();
    // A new prompt version reads everything again.
    let (name, version) = match &local {
        Some(model) => (model.as_str(), kelvora_ollama::PROMPT_VERSION),
        None => (MODEL, PROMPT_VERSION),
    };
    let readings = folder.join(format!("readings-{}-{version}", name.replace(':', "-")));
    fs::create_dir_all(&readings).unwrap();
    let reader: Box<dyn InvoiceReader> = match &local {
        Some(model) => Box::new(kelvora_ollama::OllamaReader::new(model.clone()).unwrap()),
        None => {
            let key = std::env::var("MUSE_SPARK_API_KEY").unwrap_or_default();
            Box::new(MuseSparkReader::new(BASE_URL, key, TIMEOUT).unwrap())
        }
    };

    // Right results and results, by set, group and kind of copy.
    let mut totals: BTreeMap<(&str, &str, &str), (usize, usize)> = BTreeMap::new();
    let mut unread = 0;
    for case in &cases {
        let truth = InvoiceData::from_extracted(&extracted(&case["data"])).expect("valid case");
        let mut expected: Vec<&str> = case["flags"]
            .as_array()
            .unwrap()
            .iter()
            .map(|flag| flag.as_str().unwrap())
            .collect();
        expected.sort_unstable();
        // What the rules do when every value is read right.
        let perfect = flags(&truth, &case["history"]);
        for file in case["files"].as_array().unwrap() {
            let file = file.as_str().unwrap();
            let kept = readings.join(file).with_extension("json");
            let value: Value = match fs::read_to_string(&kept) {
                Ok(text) => serde_json::from_str(&text).unwrap(),
                Err(_) => {
                    let value = match reader.read(&fs::read(folder.join(file)).unwrap()).await {
                        Ok((data, _)) => saved(&data),
                        Err(AppError::Unreadable) => Value::Null,
                        // Not kept, so the next run tries again.
                        Err(error) => {
                            println!("{file}: {error}");
                            unread += 1;
                            continue;
                        }
                    };
                    fs::write(&kept, value.to_string()).unwrap();
                    value
                }
            };
            let read = InvoiceData::from_extracted(&extracted(&value));
            let got = read.as_ref().map(|data| flags(data, &case["history"]));
            let right = got.as_ref() == Some(&expected);

            let copy = match file.split('.').nth(1) {
                Some("scan") => "scan",
                Some("photo") => "photo",
                _ => "original",
            };
            let set = if case["held_out"] == true {
                "held out"
            } else {
                "tuning"
            };
            let group = match case["group"].as_str().unwrap() {
                "fraud" => "fraud",
                "legit" => "legit",
                _ => "miss",
            };
            for key in [
                (set, group, "all"),
                ("all", group, copy),
                ("all", group, "all"),
            ] {
                let total = totals.entry(key).or_default();
                total.0 += usize::from(right);
                total.1 += 1;
            }
            let wrong = read.as_ref().map(|data| misread(data, &truth));
            if !right {
                let cause = if perfect != expected {
                    "rule"
                } else {
                    "reading"
                };
                println!(
                    "{file} [{}] {cause}: expected {expected:?}, got {got:?}, misread {wrong:?}",
                    case["kind"].as_str().unwrap()
                );
            } else if wrong.as_ref().is_some_and(|fields| !fields.is_empty()) {
                println!("{file}: right flags, but misread {wrong:?}");
            }
        }
    }
    println!("{name}, prompt {version}. Files not read: {unread}");
    for ((set, group, copy), (right, all)) in totals {
        println!("{set} {group} {copy}: {right} of {all}");
    }
}
