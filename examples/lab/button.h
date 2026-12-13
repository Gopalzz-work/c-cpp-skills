// SPDX-License-Identifier: GPL-2.0-only WITH Linux-syscall-note
#ifndef LAB_BUTTON_H
#define LAB_BUTTON_H

static unsigned pressed(unsigned ticks)
{
#ifdef DEMO_MUTATION
    return ticks > 128U ? 1U : 0U;
#else
    return ticks >= 128U ? 1U : 0U;
#endif
}

#endif
