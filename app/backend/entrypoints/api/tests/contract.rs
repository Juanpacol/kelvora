mod common;

use axum::http::StatusCode;
use common::{json, send};
use kelvora_contracts::{ErrorBody, ErrorCode};

#[tokio::test]
async fn unknown_routes_answer_not_found() {
    let response = send("GET", "/other").await;
    assert_eq!(response.status(), StatusCode::NOT_FOUND);
    assert_eq!(json::<ErrorBody>(response).await.code, ErrorCode::NotFound);
}

#[test]
fn openapi_file_matches_the_code() {
    let file = include_str!("../../../contracts/openapi.json");
    assert!(
        file == kelvora_api::openapi_json(),
        "contracts/openapi.json is out of date. Run: \
         cargo run -p kelvora-api --bin openapi > contracts/openapi.json"
    );
}
