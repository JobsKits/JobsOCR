// JobsOCR · Created by Jobs.
#include "JobsOCRHost.h"
#include "print_text.h"

int main(int argc, char **argv) {
    if (argc != 3) {
        fputs("usage: ocr-c <image> <models>\n", stderr);
        return 2;
    }
    char *result = jobs_ocr_host_file(argv[1], argv[2], NULL);
    int status = print_text(result);
    if (result) jobs_ocr_host_free(result);
    return status;
}
