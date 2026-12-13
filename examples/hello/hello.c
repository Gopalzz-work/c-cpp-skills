// SPDX-License-Identifier: GPL-2.0-only WITH Linux-syscall-note
#include <stdio.h>

int main(void)
{
    const int result = 2 + 3;
    if (result != 5) {
        return 1;
    }
    return puts("2 + 3 = 5") < 0 ? 1 : 0;
}
