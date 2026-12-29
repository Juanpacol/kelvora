use std::{env, sync::Arc};

use aws_lambda_events::sqs::SqsEvent;
use kelvora_application::process_invoice::ProcessInvoice;
use kelvora_dsql::DsqlRepository;
use kelvora_muse_spark::MuseSparkReader;
use kelvora_s3::S3Storage;
use kelvora_worker::handle;
use lambda_runtime::{Error, LambdaEvent, run, service_fn};

/// Lambda starts the program once and then sends it many events, so the
/// connections are created here and shared.
#[tokio::main]
async fn main() -> Result<(), Error> {
    tracing_subscriber::fmt().json().init();
    let endpoint = setting("DSQL_ENDPOINT")?;
    let bucket = setting("INVOICE_BUCKET")?;
    let key_param = setting("MUSE_SPARK_KEY_PARAM")?;
    let process = ProcessInvoice {
        repository: Arc::new(DsqlRepository::connect(&endpoint).await?),
        storage: Arc::new(S3Storage::connect(&bucket).await),
        reader: Arc::new(MuseSparkReader::connect(&key_param).await?),
    };
    let process = &process;
    run(service_fn(move |event: LambdaEvent<SqsEvent>| {
        handle(event.payload, process)
    }))
    .await
}

fn setting(name: &str) -> Result<String, Error> {
    env::var(name).map_err(|_| format!("set {name}").into())
}
