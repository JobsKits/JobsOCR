// JobsOCR · Created by Jobs.
use jobs_ocr::{Options, jobs_ocr_install_ort_api, pixels::Gray, recognize};
use std::{env, error::Error, path::Path};

unsafe extern "system" {
    fn OrtGetApiBase() -> *const ort::sys::OrtApiBase;
}

fn main() -> Result<(), Box<dyn Error>> {
    let args: Vec<_> = env::args_os().skip(1).collect();
    let [image, models] = &args[..] else {
        return Err("usage: jobs-ocr-example <image> <models>".into());
    };
    // The linked library retains ownership of the API table for the entire process.
    unsafe {
        let base = OrtGetApiBase().as_ref().ok_or("missing ONNX Runtime")?;
        let api = (base.GetApi)(17);
        if api.is_null() || jobs_ocr_install_ort_api(api.cast()) != 0 {
            return Err("ONNX Runtime API v17 unavailable".into());
        }
    }

    let rgba = image::open(image)?.to_rgba8();
    let width = rgba.width() as usize;
    let gray = Gray::rgba(rgba.as_raw(), width, rgba.height() as usize, width * 4)?;
    let result = recognize(gray, Path::new(models), Options::default())?;
    println!("{}", result.text);
    Ok(())
}
