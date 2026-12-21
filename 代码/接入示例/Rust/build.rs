use std::{env, fs};

fn main() {
    println!("cargo:rerun-if-env-changed=JOBS_ORT_LIBRARY");
    let input =
        env::var_os("JOBS_ORT_LIBRARY").expect("set JOBS_ORT_LIBRARY to the ORT link library");
    let library = fs::canonicalize(input).expect("cannot resolve ONNX Runtime library");
    assert!(library.is_file(), "expected a link library");
    println!("cargo:rerun-if-changed={}", library.display());
    println!("cargo:rustc-link-arg={}", library.display());
    if matches!(
        env::var("CARGO_CFG_TARGET_OS").as_deref(),
        Ok("macos" | "linux")
    ) {
        println!(
            "cargo:rustc-link-arg=-Wl,-rpath,{}",
            library.parent().unwrap().display()
        );
    }
}
