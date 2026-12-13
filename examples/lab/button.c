// SPDX-License-Identifier: GPL-2.0-only WITH Linux-syscall-note
#include "button.h"
#include <stdio.h>
#include <string.h>

static const char *state(unsigned ticks)
{
    return pressed(ticks) ? "on" : "off";
}

int main(int argc, char *argv[])
{
    if (argc == 1) {
        return printf("%s,%s,%s\n", state(127), state(128), state(129)) < 0 ? 1 : 0;
    }
    if (argc != 2 || !*argv[1] || strlen(argv[1]) > 5U) {
        return 2;
    }
    unsigned ticks = 0;
    for (size_t i = 0; i < 5U && argv[1][i]; ++i) {
        char c = argv[1][i];
        if (c < '0' || c > '9') {
            return 2;
        }
        ticks = ticks * 10U + (unsigned)(c - '0');
    }
    return puts(state(ticks)) < 0 ? 1 : 0;
}
