// SPDX-License-Identifier: GPL-2.0-only WITH Linux-syscall-note
#include "verify.h"
#include <stdio.h>
#include <string.h>

static bool parse(Json *j, const char *input)
{
    return (bool)(copy(j->text, sizeof j->text, input) && decode(j));
}

static bool parser(Json *j)
{
    const char *bad[] = {"", "[1,]", "true false", "{\"a\":1,\"a\":2}",
                         "01", "1e", "\"\\q\"", "[}", "{\"x\" 2}", "[-]",
                         "\"\\u0000\"", "{\"a\":1,}", "[1 2]"};
    for (size_t i = 0; i < sizeof bad / sizeof bad[0]; ++i) {
        if (parse(j, bad[i])) {
            return false;
        }
    }
    return (bool)(parse(j, "{\"a\":[true,null,1.2e-4,{\"b\":\"x\\\\y\"}]}")
        && field(j, 1, "a") != 0);
}

static bool evidence(Json *j)
{
    Board b = {.flash = 444, .ram = 9};
    char detail[CAP] = {0};
    const char *data = "{\"success\":true,\"builder_result\":{\"executable_sections_size\":"
                       "[{\"name\":\"text\",\"size\":444},{\"name\":\"data\",\"size\":9}]}}";
    if (!parse(j, data) || !budget(j, &b, detail)) {
        return false;
    }
    b.ram = 8;
    if (budget(j, &b, detail)) {
        return false;
    }
    b.ram = 9;
    b.flash = 443;
    return (bool)(!budget(j, &b, detail)
        && parse(j, "{\"success\":true,\"builder_result\":{}}") && !budget(j, &b, detail)
        && parse(j, "{\"data\":[{\"totals\":{\"lines\":{\"count\":10,\"covered\":9}}}]}")
        && lines(j, 90, detail) && !lines(j, 91, detail)
        && parse(j, "{\"data\":[]}") && !lines(j, 0, detail));
}

static bool runtime(void)
{
    return (bool)(passed("100% tests passed, 0 tests failed out of 2\n")
        && passed("100% tests passed out of 1\r\n")
        && !passed("100% tests passed out of 0")
        && !passed("***Skipped\n100% tests passed out of 1")
        && !passed("runtime error: overflow\n100% tests passed out of 1")
        && !passed("WARNING: ThreadSanitizer: race\n100% tests passed out of 1")
        && !passed("ERROR: AddressSanitizer\n100% tests passed out of 1")
        && !fuzzed("Done 100 runs in 0 second(s)", 100)
        && !fuzzed("#100 DONE cov: 0\nDone 100 runs in 0 second(s)", 100)
        && !fuzzed("#10 DONE cov: 2\nDone 10 runs in 0 second(s)", 100)
        && !fuzzed("#11 DONE cov: 1\nDone 100 runs in 0 second(s)", 100)
        && !fuzzed("NOTDONE cov: 2\nDone 100 runs in 0 second(s)", 100)
        && fuzzed("#100 DONE cov: 2\nDone 100 runs in 0 second(s)", 100));
}

static bool flags(void)
{
    bool feedback = false;
    return (bool)(instrument("-fsanitize=address,undefined -fno-omit-frame-pointer -fno-sanitize-recover=all", ASAN, &feedback)
        && !instrument("cc -fsanitize=thread -fno-sanitize=all -fno-omit-frame-pointer", TSAN, &feedback)
        && !instrument("cc -fsanitize=address", NORMAL, &feedback)
        && !instrument("cc -fcoverage-mapping", COVER, &feedback)
        && !instrument("cc @flags", NORMAL, &feedback)
        && instrument("cc -I/tmp/coverage -c /tmp/coverage/a.c", NORMAL, &feedback)
        && !instrument("cc -fsanitize=thread -fsanitize=address -fno-omit-frame-pointer", TSAN, &feedback)
        && instrument("cc -O1", FUZZ, &feedback) && !feedback
        && instrument("cc -fsanitize=fuzzer,address,undefined", FUZZ, &feedback) && feedback);
}

static bool bounds(Json *j)
{
    Path out = {0};
    if (!decimal(out, UINT64_MAX, 1) || strcmp(out, "18446744073709551615") != 0) {
        return false;
    }
    for (size_t i = 0; i < CAP - 1U; ++i) {
        out[i] = 'x';
    }
    out[CAP - 1U] = '\0';
    if (append(out, "y")) {
        return false;
    }
    for (size_t i = 0; i < MAX_INPUT_BYTES; ++i) {
        j->text[i] = ' ';
    }
    j->text[MAX_INPUT_BYTES] = '\0';
    j->text[MAX_INPUT_BYTES - 1U] = '1';
    if (!decode(j)) {
        return false;
    }
    j->text[MAX_INPUT_BYTES - 1U] = '-';
    return (bool)!decode(j);
}

int main(void)
{
    static Json j;
    if (!parser(&j)) {
        return 1;
    }
    if (!evidence(&j)) {
        return 2;
    }
    if (!runtime()) {
        return 3;
    }
    if (!flags()) {
        return 4;
    }
    return bounds(&j) ? 0 : 5;
}
