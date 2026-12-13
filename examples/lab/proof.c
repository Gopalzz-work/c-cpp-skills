// SPDX-License-Identifier: GPL-2.0-only WITH Linux-syscall-note
#include "button.h"
#include <assert.h>

int main(void)
{
    unsigned active = 0;
    for (unsigned ticks = 127; ticks <= 129; ++ticks) {
        if (pressed(ticks)) {
            ++active;
        }
    }
    /*@ assert active == 2; */
    assert(active == 2U);
    return 0;
}
