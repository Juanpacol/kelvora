//! Prints the OpenAPI document. Save it as contracts/openapi.json.

fn main() {
    print!("{}", kelvora_api::openapi_json());
}
