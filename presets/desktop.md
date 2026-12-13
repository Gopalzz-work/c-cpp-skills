## Desktop

Prefer RAII and explicit ownership in C++. Test shutdown and error paths.
Run the normal build and tests, then clang-tidy. Use a separate ASan + UBSan host build.
For threaded code, run TSan in another build. Never combine TSan with ASan.
